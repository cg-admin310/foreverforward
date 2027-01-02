"use server";

// Friends, and what they type to each other. The rules live in the database
// (migration 048): friends only, ages 13 to 17 (Sky Deck kids have set phrases only, migration 053), one school, and both parents'
// switches on, and typing open on LULA (052). Every message is also checked against words.ts first.

import { after } from "next/server";
import { alertStaff } from "@/lib/email/notify";
import { logActivity } from "@/lib/lula/activity";
import { playerName } from "@/lib/lula/catalog";
import type { Look } from "@/lib/lula/catalog";
import type { DroneLook } from "@/lib/lula/drone";
import { MEET_TEXT, type Meet } from "@/lib/lula/family";
import { tellParent } from "@/lib/lula/parents";
import { getOpen } from "@/lib/lula/open";
import { CLOSED, type Open } from "@/lib/lula/open-names";
import { cleanSave } from "@/lib/lula/save";
import { getLulaPlayer } from "@/lib/lula/server";
import { JOB_IDS } from "@/lib/lula/outpost/jobs";
import type { CrewJob } from "@/lib/lula/room";
import { WHERE } from "@/lib/lula/world";
import { cleanMessage, sounding, stopMessage } from "@/lib/lula/words";
import { createAdminClient } from "@/lib/supabase/admin";

type Result = { success: true } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });
const ok = { success: true as const };
const AGAIN = "That didn't work. Try again.";
const isId = (x: unknown): x is string => typeof x === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(x);

export interface Pal {
  id: string;
  /** friends, or who's waiting on whom. "blocked" is somebody you blocked. */
  kind: "friends" | "sent" | "asking" | "blocked";
  name: string;
  look: Look;
  drone: DroneLook;
  /** Theirs in the room you're both in. */
  handle: string | null;
  canType: boolean;
  canTalk: boolean;
  unread: number;
}
export interface Pals {
  /** Whether they may meet friends, as of now. A parent can change it while they play. */
  meet: Meet;
  /** Your own handle in this room. */
  me: string | null;
  /** What LULA itself has open. Closed beats every parent's switch. */
  open: Open;
  /** Your parent switched messages on. */
  canType: boolean;
  /** Your parent switched voice on. */
  canTalk: boolean;
  list: Pal[];
  /** Friends asking you to come where they are, right now. */
  calls: Call[];
}
export interface Call {
  /** The friendship, like a Pal's id. */
  id: string;
  code: string;
  /** An area of the Center, or "outpost". */
  place: string;
  job: CrewJob | null;
  /** When they called, so a new call isn't mistaken for one you answered. */
  at: string;
}
export interface Message {
  id: number;
  mine: boolean;
  body: string;
  at: string;
}

async function teen() {
  const p = await getLulaPlayer();
  return p?.meet === "ok" ? p : null;
}

/** Null when it didn't load. An empty list when friends are switched off. */
export async function loadPals(code: string | null): Promise<Pals | null> {
  const p = await getLulaPlayer();
  if (!p) return null;
  if (p.meet !== "ok") return { meet: p.meet, me: null, open: CLOSED, canType: false, canTalk: false, list: [], calls: [] };
  const room = typeof code === "string" && /^[A-HJ-NP-Z2-9]{6}$/.test(code) ? code : "";
  const db = createAdminClient();
  const [{ data, error }, mine, calls, open] = await Promise.all([db.rpc("lula_friend_list", { p_member: p.memberId, p_code: room }), // This also says you're still here, which holds your place in a full room.
    room ? db.from("lula_room_members").update({ seen_at: new Date().toISOString() }).eq("code", room).eq("member_id", p.memberId).is("left_at", null).select("handle").maybeSingle() : null, db.rpc("lula_calls_for", { p_member: p.memberId }), getOpen()]);
  if (error) return null;
  type Row = { id: string; kind: Pal["kind"]; save: unknown; handle: string | null; can_type: boolean; can_talk: boolean; unread: number };
  return {
    meet: "ok",
    me: (mine?.data?.handle as string | undefined) ?? null,
    open,
    canType: p.canType,
    canTalk: p.canTalk,
    list: (data as Row[]).map((r) => {
      const s = cleanSave(r.save);
      return { id: r.id, kind: r.kind, name: playerName(s.name), look: s.look, drone: s.drone, handle: r.handle, canType: r.can_type, canTalk: r.can_talk, unread: r.can_type ? r.unread : 0 };
    }),
    calls: ((calls.data ?? []) as { id: string; code: string; place: string; job: string; seed: number; began: number; at: string }[]).filter((c) => Object.hasOwn(WHERE, c.place)).map((c) => ({ id: c.id, code: c.code, place: c.place, at: c.at, job: (JOB_IDS as string[]).includes(c.job) ? { job: c.job, seed: Number(c.seed), at: Number(c.began) } : null })),
  };
}

/** Both parents see it on the family page. */
async function nowFriends(pair: { id: string } | { member: string; handle: string }) {
  const db = createAdminClient();
  let f: { a: string; b: string } | null = null;
  if ("id" in pair) f = (await db.from("lula_friends").select("a, b").eq("id", pair.id).maybeSingle()).data;
  else {
    const { data } = await db.from("lula_room_members").select("member_id").eq("handle", pair.handle).maybeSingle();
    if (data) f = { a: pair.member, b: data.member_id as string };
  }
  if (!f) return;
  const { data: saves } = await db.from("lula_progress").select("member_id, save").in("member_id", [f.a, f.b]);
  const name = (id: string) => playerName(cleanSave(saves?.find((s) => s.member_id === id)?.save).name);
  await Promise.all([logActivity(f.a, [{ kind: "friends", line: `Became friends with ${name(f.b)}` }]), logActivity(f.b, [{ kind: "friends", line: `Became friends with ${name(f.a)}` }])]);
}

export async function askFriend(handle: string): Promise<{ success: true; data: "asked" | "friends" } | { success: false; error: string }> {
  const p = await teen();
  if (!p) return no(MEET_TEXT.account);
  if (!isId(handle)) return no(AGAIN);
  const { data, error } = await createAdminClient().rpc("lula_friend_ask", { p_member: p.memberId, p_handle: handle });
  if (error) return no(AGAIN);
  if (data === "asked" || data === "friends") {
    if (data === "friends") after(() => nowFriends({ member: p.memberId, handle }));
    return { success: true, data };
  }
  return no(data === "full" ? "Your friends list is full. 50 is the most." : data === "many" ? "You've asked a lot of people. Wait for some answers first." : data === "blocked" ? "You blocked them. Unblock them first." : "They left the room. You can only ask someone who's here.");
}

export async function answerFriend(id: string, yes: boolean): Promise<Result> {
  const p = await teen();
  if (!p || !isId(id)) return no(AGAIN);
  const { data, error } = await createAdminClient().rpc("lula_friend_answer", { p_member: p.memberId, p_pair: id, p_yes: yes === true });
  if (error) return no(AGAIN);
  if (data === "full") return no("One of you already has 50 friends, and that's the most.");
  if (data !== "ok") return no("They took it back.");
  if (yes === true) after(() => nowFriends({ id }));
  return ok;
}

/** Unfriend, block, take back an ask, or unblock (which is just "ended"). */
export async function endFriend(id: string, block: boolean): Promise<Result> {
  const p = await getLulaPlayer();
  if (!p || !isId(id)) return no(AGAIN);
  const { data, error } = await createAdminClient().rpc("lula_friend_end", { p_member: p.memberId, p_pair: id, p_block: block === true });
  return error || data !== "ok" ? no(AGAIN) : ok;
}

/** "Come to where I am." Only friends get it, and only while you're in that room. */
export async function callFriends(code: string, ids: string[], place: string, job: CrewJob | null): Promise<Result> {
  const p = await teen();
  if (!p) return no(MEET_TEXT.account);
  if (typeof code !== "string" || !Array.isArray(ids) || !ids.length || ids.length > 50 || !ids.every(isId) || typeof place !== "string" || !Object.hasOwn(WHERE, place)) return no(AGAIN);
  // The valley and the game room are on the teens' side.
  if (p.group === "deck" && (place === "outpost" || place === "cabinets")) return no(AGAIN);
  const on = job && place === "outpost" && (JOB_IDS as string[]).includes(job.job) && Number.isSafeInteger(job.seed) && Number.isSafeInteger(job.at) ? job : null;
  const { data, error } = await createAdminClient().rpc("lula_call_friends", { p_member: p.memberId, p_code: code, p_pairs: ids, p_place: place, p_job: on?.job ?? "", p_seed: on?.seed ?? 0, p_began: on?.at ?? 0 });
  if (error) return no(AGAIN);
  return data === "ok" ? ok : no(data === "room" ? "Your room closed. Open a new one under Friends, then call again." : MEET_TEXT.account);
}
/** Yes puts you in their room. */
export async function answerCall(id: string, yes: boolean): Promise<Result> {
  const p = await teen();
  if (!p || !isId(id)) return no(AGAIN);
  const { data, error } = await createAdminClient().rpc("lula_call_answer", { p_member: p.memberId, p_pair: id, p_yes: yes === true });
  if (error) return no(AGAIN);
  if (data !== "ok") return no(data === "full" ? "Their room is full. Eight is the limit." : "They've stopped calling. You can call them instead.");
  if (yes === true) after(() => logActivity(p.memberId, [{ kind: "friends", line: "Went to join a friend who called" }]));
  return ok;
}

/**
 * Words that sound like someone may be hurting. The kids are shown who to call. This tells staff too,
 * so an adult knows: once a day for each kid, on the LULA desk and by email. Staff are told who, never
 * what was typed, because staff only read messages a player reports. No parent is emailed by the site.
 * The words can be about home, so a person decides that.
 */
async function tellStaffOfWorry(memberId: string, pair: string): Promise<void> {
  try {
    const db = createAdminClient();
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { data: told } = await db.from("lula_reports").select("id").eq("reporter_id", memberId).eq("reason", "worry").gte("created_at", since).limit(1);
    if (told?.length) return;
    const { data: f } = await db.from("lula_friends").select("a, b").eq("id", pair).maybeSingle();
    // Before database file 057 the desk can't hold this kind of report. The email still goes.
    const { error } = await db.from("lula_reports").insert({ room_code: "", reporter_id: memberId, members: f ? [f.a, f.b] : [memberId], about: "their own message", reason: "worry" });
    if (error && error.code !== "23514") console.error("Saving a worry for the LULA desk failed:", error.message);
    await alertStaff({
      tag: "lula-worry",
      subject: "LULA: a player may be hurting",
      heading: "A LULA player typed words that sound like someone may be hurting.",
      summary: "Nobody reported it. The site noticed the words in a message to a friend, and showed both of them who to call. What they typed is not in this email.",
      rows: [["When", new Date().toLocaleString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "medium", timeStyle: "short" })]],
      adminPath: "/learning-network/lula#reports",
      adminLabel: "Open the LULA desk",
      todo: error ? "Look at who this is on the LULA desk today. A person should decide whether to reach the family." : "Open the report on the LULA desk today. A person should decide whether to reach the family.",
    });
  } catch (err) {
    console.error("Telling staff about a worry failed:", err);
  }
}

export async function sendMessage(id: string, text: string): Promise<Result> {
  const p = await teen();
  if (!p || !isId(id) || typeof text !== "string") return no(AGAIN);
  if (!(await getOpen()).messages) return no("Typing is closed for everyone right now.");
  const body = cleanMessage(text.slice(0, 2000));
  const stop = stopMessage(body);
  if (stop) return no(stop);
  const { data, error } = await createAdminClient().rpc("lula_message_send", { p_member: p.memberId, p_pair: id, p_body: body });
  if (error) return no("That didn't send. Try again.");
  if (data === "ok" && sounding(body)) after(() => tellStaffOfWorry(p.memberId, id));
  return data === "ok" ? ok : no(data === "fast" ? "Slow down a little. Try again in a few seconds." : "You can't message them right now.");
}

/** Null when these two can't message any more, or it didn't load. */
export async function readMessages(id: string): Promise<Message[] | null> {
  const p = await teen();
  if (!p || !p.canType || !isId(id)) return null;
  const { data, error } = await createAdminClient().rpc("lula_message_read", { p_member: p.memberId, p_pair: id });
  return error ? null : (data as Message[]);
}

const REASONS = { mean: "Being mean", private: "Asking for private information", unsafe: "Made them feel unsafe", other: "Something else" } as const;
/** Sends us the last 40 messages, and blocks them. */
export async function reportFriend(id: string, reason: keyof typeof REASONS, about: string): Promise<Result> {
  const p = await getLulaPlayer();
  const lost = "That didn't send. Please tell a grown-up you trust.";
  if (!p || !isId(id) || !Object.hasOwn(REASONS, reason)) return no(lost);
  const who = String(about).replace(/[^A-Za-z ]/g, "").slice(0, 40) || "A friend";
  const db = createAdminClient();
  const { data, error } = await db.rpc("lula_message_report", { p_member: p.memberId, p_pair: id, p_reason: reason, p_about: who });
  if (error || data !== "ok") return no(lost);
  await db.rpc("lula_friend_end", { p_member: p.memberId, p_pair: id, p_block: true });
  after(async () => {
    await logActivity(p.memberId, [{ kind: "friends", line: `Told us about a problem with a friend: ${REASONS[reason].toLowerCase()}` }]);
    await tellParent(p.memberId, REASONS[reason]);
  });
  // The messages stay on the staff page. They don't go in an email.
  after(() => alertStaff({ tag: "lula-report", subject: "LULA: a player reported a friend", heading: "A LULA player needs a grown-up to look at something.", summary: `They said: ${REASONS[reason]}.`, rows: [["About", who]], adminPath: "/learning-network/lula", adminLabel: "Open it", todo: "Look at this today." }));
  return ok;
}
