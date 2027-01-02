"use server";

// Parent and guardian accounts on LULA, and the kids attached to them.

import { sharedKids, type Can } from "@/lib/lula/adults";
import { lastCredited } from "@/lib/lula/credited";
import { health } from "@/lib/lula/planet";
import { finished, jobKey } from "@/lib/lula/little/weather";
import { solved } from "@/lib/lula/little/club";
import { saved } from "@/lib/lula/little/rescue";
import { daysDone } from "@/lib/lula/little/store";
import type { Points } from "@/lib/lula/buckets";
import { createHash, randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { after } from "next/server";
import { z } from "zod";
import { adultInvited, adultJoined, confirmParentEmail, parentChecked, permissionChanged } from "@/lib/email/lula";
import { getAuthUser } from "@/lib/auth";
import { alertStaff, deliver } from "@/lib/email/notify";
import { BUCKETS } from "@/lib/lula/buckets";
import { laDay } from "@/lib/lula/day";
import { standing, type Standing } from "@/lib/lula/level";
import { cleanUsername, isKidEmail, KID_MAX_AGE, KID_MIN_AGE, kidEmail, INVITE_DAYS, meetSide, DECK_ROOMS, MAX_ADULTS, MAX_KIDS, SWITCHES, USERNAME, type Switch } from "@/lib/lula/family";
import { getOpen } from "@/lib/lula/open";
import type { Open } from "@/lib/lula/open-names";
import { getLulaReviewer } from "@/lib/lula/reviewer";
import { trackRecord, type TrackRecord } from "@/lib/lula/record";
import { cleanSave, jobsDone } from "@/lib/lula/save";
import { playerName } from "@/lib/lula/catalog";
import type { ActivityKind } from "@/lib/lula/activity";
import { LULA_ORGS, orgOf, schoolOf, type School } from "@/lib/lula/school";
import { isTrackId, LENGTHS, levelOf as trackLevel, levelsFor, startTrack, trackName, type Length, type Track, type TrackId } from "@/lib/lula/tracks/track";
import { parentOf } from "@/lib/lula/parents";
import { getLulaPlayer } from "@/lib/lula/server";
import { getOrgBySlug, getViewer } from "@/lib/network/access";
import { findOrCreateMemberAccount } from "@/lib/network/accounts";
import { SLOW_DOWN, underLimit } from "@/lib/rate-limit";
import { ADULT_AGE, ageOn } from "@/lib/network/safety";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";

type Result<T = null> = { success: true; data: T } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });
const ok = { success: true as const, data: null };
const AGAIN = "That didn't save. Try again.";
const hash = (t: string) => createHash("sha256").update(t).digest("hex");
const refresh = () => {
  revalidatePath("/lula", "layout");
  revalidatePath("/learning-network/lula");
};

/* What the page shows */

/** Everything it takes to draw a kid's planet. */
export interface KidPlanet {
  /** The number that makes this kid's own hills and sea. */
  seed: number;
  points: Points;
  credits: number;
  health: number;
  owned: string[];
  bots: string[];
  found: string[];
  store: string;
  days: number;
  club: string;
  cases: number;
  weather: string[];
  sky: string;
}
/** Another grown-up on a kid's account, or one who's been invited. */
export interface KidAdult {
  id: string;
  name: string;
  email: string;
  can: Can;
  /** "talk": another parent or guardian we still need to talk with. "old": the invite ran out. */
  state: "invited" | "old" | "talk" | "yes";
}
export interface FamilyKid {
  id: string;
  /** "own": they made the account. "manage": another parent or guardian. "see": following along. */
  role: "own" | Can;
  /** Following along until we've talked with them. After that they can change things too. */
  soon: boolean;
  /** The parent who made the account, when that's somebody else. */
  from: string | null;
  /** We've talked with the parent who made the account. */
  talked: boolean;
  planet: KidPlanet;
  /** The other grown-ups. Only for the parent who made the account. */
  adults: KidAdult[];
  name: string;
  /** Null for a teen who signs in with their own email. */
  username: string | null;
  grade: number;
  school: School;
  /** What they did, newest first. */
  activity: { kind: ActivityKind; line: string; at: string }[];
  /** From their educators. */
  notes: { from: string; body: string; at: string }[];
  switches: Record<Switch, boolean>;
  /** Real-life prizes: they can ask, and a parent answers each one. */
  prizes: boolean;
  /** Sprig may listen on devices that can't do it by themselves. */
  listen: boolean;
  /** 13 to 17: friends and voice can be switched on. */
  teen: boolean;
  /** In Sky Deck and old enough: rooms with other Sky Deck kids can be switched on. */
  deck: boolean;
  standing: Standing;
  points: { name: string; color: string; n: number }[];
  jobs: number;
  record: TrackRecord;
  /** They've signed in and made their player. */
  started: boolean;
  /** Their friends here, by player name. */
  friends: { id: string; name: string }[];
  games: { title: string; status: "review" | "approved" | "changes" }[];
}
export interface Family {
  name: string;
  email: string;
  verified: boolean;
  checked: boolean;
  weekly: boolean;
  /** What LULA itself has open. Closed beats every switch here. */
  open: Open;
  kids: FamilyKid[];
  /** Teens who listed this email as their parent or guardian and aren't attached yet. */
  asking: { id: string; name: string }[];
  /** Parents who invited this email to one of their kids. */
  invites: { id: string; from: string; kid: string; can: Can }[];
}

const FIRST = (n: string | null) => (n ?? "").trim().split(/\s+/)[0] || "Your kid";

/** The signed-in parent's own row, or null. */
async function me() {
  const [viewer, login] = await Promise.all([getViewer().catch(() => null), getAuthUser().catch(() => null)]);
  // The address they sign in with, not the one on their profile: a teen gets connected by it.
  if (!viewer?.member.is_active || !login?.email) return null;
  const db = createAdminClient();
  const { data: row } = await db.from("lula_parents").select("phone, token_hash, token_sent_at, verified_at, verified_email, checked_at, weekly").eq("member_id", viewer.member.id).maybeSingle();
  if (row && row.verified_email !== login.email.toLowerCase()) row.verified_at = null;
  return row ? { db, id: viewer.member.id, name: viewer.member.full_name ?? "", email: login.email.toLowerCase(), row } : null;
}
/** Consents a teen started with this parent's email. Only shown once the email is confirmed. */
async function askingFor(db: AdminClient, email: string) {
  // Matched exactly, in code: an email can hold characters a pattern match would read as wildcards.
  const { data } = await db.from("net_guardian_consents").select("member_id, member:members!inner(full_name), org:net_orgs!inner(slug)").in("org.slug", LULA_ORGS).in("status", ["waiting", "confirmed"]).eq("guardian_email", email);
  if (!data?.length) return [];
  const { data: taken } = await db.from("lula_kids").select("kid_id").in("kid_id", data.map((d) => d.member_id));
  const gone = new Set((taken ?? []).map((t) => t.kid_id as string));
  return [...new Map(data.map((d) => [d.member_id, d])).values()].filter((d) => !gone.has(d.member_id)).map((d) => ({ id: d.member_id as string, name: FIRST((d.member as unknown as { full_name: string | null }).full_name) }));
}

/** Each kid's friends. All of them, even while a switch has a friendship on hold. */
async function friendsOf(db: AdminClient, ids: string[]) {
  const { data } = ids.length ? await db.from("lula_friends").select("id, a, b").eq("status", "friends").or(`a.in.(${ids.join()}),b.in.(${ids.join()})`).order("since", { ascending: false }) : { data: null };
  const pairs = (data ?? []) as { id: string; a: string; b: string }[];
  const { data: saves } = pairs.length ? await db.from("lula_progress").select("member_id, save").in("member_id", [...new Set(pairs.flatMap((f) => [f.a, f.b]))]) : { data: null };
  const name = (id: string) => playerName(cleanSave(saves?.find((s) => s.member_id === id)?.save).name);
  return (kid: string) => pairs.filter((f) => f.a === kid || f.b === kid).map((f) => ({ id: f.id, name: name(f.a === kid ? f.b : f.a) }));
}

const KID = "*, member:members!inner(full_name, date_of_birth), parent:lula_parents!inner(checked_at, member:members!inner(full_name))";
const inviteFresh = () => new Date(Date.now() - INVITE_DAYS * 86_400_000).toISOString();

/** Invites waiting for this email. Only asked for once the email is confirmed. */
async function invitesFor(db: AdminClient, email: string): Promise<Family["invites"]> {
  const { data } = await db.from("lula_kid_adults").select("id, kid_id, can").eq("email", email).eq("status", "invited").gte("sent_at", inviteFresh()).order("created_at");
  if (!data?.length) return [];
  const { data: kids } = await db.from("lula_kids").select(KID).in("kid_id", data.map((d) => d.kid_id as string));
  return data.flatMap((d) => {
    const k = kids?.find((x) => x.kid_id === d.kid_id) as unknown as { member: { full_name: string | null }; parent: { member: { full_name: string | null } } } | undefined;
    return k ? [{ id: d.id as string, from: k.parent.member.full_name ?? "A parent", kid: FIRST(k.member.full_name), can: d.can as Can }] : [];
  });
}
/** The other grown-ups on each of these kids, and open invites. */
async function adultsOf(db: AdminClient, ids: string[]) {
  const { data } = ids.length ? await db.from("lula_kid_adults").select("id, kid_id, adult_id, email, name, can, status, sent_at").in("kid_id", ids).neq("status", "ended").order("created_at") : { data: null };
  const rows = data ?? [];
  const joined = rows.flatMap((r) => (r.adult_id ? [r.adult_id as string] : []));
  const { data: talked } = joined.length ? await db.from("lula_parents").select("member_id").in("member_id", joined).not("checked_at", "is", null) : { data: null };
  return (kid: string): KidAdult[] =>
    rows.filter((r) => r.kid_id === kid).map((r) => ({
      id: r.id, name: r.name, email: r.email, can: r.can,
      state: r.status === "invited" ? (Date.parse(r.sent_at) < Date.parse(inviteFresh()) ? "old" : "invited") : r.can === "manage" && !talked?.some((t) => t.member_id === r.adult_id) ? "talk" : "yes",
    }));
}

export async function loadFamily(): Promise<Family | null> {
  const p = await me();
  if (!p) return null;
  const shared = p.row.verified_at ? await sharedKids(p.db, p.id) : [];
  const [{ data: made }, { data: more }] = await Promise.all([
    p.db.from("lula_kids").select(KID).eq("parent_id", p.id).order("created_at"),
    shared.length ? p.db.from("lula_kids").select(KID).in("kid_id", shared.map((s) => s.kid)).neq("parent_id", p.id).order("created_at") : { data: null },
  ]);
  const links = [...(made ?? []), ...(more ?? [])];
  const ids = links.map((l) => l.kid_id as string);
  const [saves, games, activity, notes, classes, asking, credited, friends, invites, adults, open] = await Promise.all([
    ids.length ? p.db.from("lula_progress").select("member_id, save").in("member_id", ids) : null,
    ids.length ? p.db.from("lula_games").select("member_id, title, status").in("member_id", ids).neq("status", "removed").order("created_at", { ascending: false }).limit(60) : null,
    // Per kid, so one busy kid can't push another off the page.
    Promise.all(ids.map((id) => p.db.from("lula_activity").select("kind, line, at").eq("kid_id", id).order("at", { ascending: false }).limit(60))),
    ids.length ? p.db.from("lula_notes").select("kid_id, from_name, body, created_at").in("kid_id", ids).order("created_at", { ascending: false }).limit(60) : null,
    ids.length ? p.db.from("net_enrollments").select("member_id, percent, status, attempts:net_attempts(kind, score, total, created_at), offering:net_offerings!inner(course:net_courses!inner(title), org:net_orgs!inner(slug))").in("member_id", ids).in("offering.org.slug", LULA_ORGS).limit(200) : null,
    p.row.verified_at ? askingFor(p.db, p.email) : [],
    lastCredited(p.db, ids),
    friendsOf(p.db, ids),
    p.row.verified_at ? invitesFor(p.db, p.email) : [],
    adultsOf(p.db, (made ?? []).map((l) => l.kid_id as string)),
    getOpen(),
  ]);
  return {
    name: p.name,
    email: p.email,
    verified: !!p.row.verified_at,
    checked: !!p.row.checked_at,
    open,
    asking,
    invites,
    weekly: p.row.weekly,
    kids: links.map((l, i) => {
      const m = l.member as unknown as { full_name: string | null; date_of_birth: string | null };
      const age = m.date_of_birth ? ageOn(m.date_of_birth) : null;
      const kept = cleanSave(saves?.data?.find((s) => s.member_id === l.kid_id)?.save);
      const save = { ...kept, learned: Math.max(kept.learned, credited(l.kid_id)) };
      const parent = l.parent as unknown as { checked_at: string | null; member: { full_name: string | null } };
      const own = l.parent_id === p.id;
      const can = shared.find((x) => x.kid === l.kid_id)?.can ?? "see";
      const role = own ? "own" : can === "manage" && p.row.checked_at ? "manage" : "see";
      // Someone following along sees how they're doing. Who they know, and how they sign in, stays with their parents.
      const all = role !== "see";
      return {
        id: l.kid_id,
        role,
        soon: !own && can === "manage" && role === "see",
        from: own ? null : parent.member.full_name || "Their parent",
        talked: !!parent.checked_at,
        planet: { seed: save.land, points: save.points, credits: save.credits, health: health(save.learned, Date.now()), owned: save.owned, bots: save.bots, found: saved(save.done).map((c) => c.id), store: save.store, days: daysDone(save.done), club: save.club, cases: solved(save.done).length, weather: finished(save.done).map(jobKey), sky: save.sky },
        adults: own ? adults(l.kid_id) : [],
        name: FIRST(m.full_name),
        username: all ? l.username : null,
        grade: l.grade,
        school: l.school,
        activity: ((activity[i].data ?? []) as FamilyKid["activity"]).filter((a) => all || a.kind !== "friends"),
        notes: (notes?.data ?? []).filter((n) => n.kid_id === l.kid_id).map((n) => ({ from: n.from_name, body: n.body, at: n.created_at })),
        started: save.made,
        friends: all ? friends(l.kid_id) : [],
        record: trackRecord(save, (classes?.data ?? []).filter((c) => c.member_id === l.kid_id).map((c) => {
          // The first check before and the first one after, like their educators see. Retakes don't count as growth.
          const tests = (c.attempts as unknown as { kind: string; score: number; total: number; created_at: string }[]).filter((t) => t.total > 0).sort((a, b) => a.created_at.localeCompare(b.created_at));
          const pct = (t?: { score: number; total: number }) => (t ? Math.round((100 * t.score) / t.total) : null);
          return { title: (c.offering as unknown as { course: { title: string } }).course.title, before: pct(tests.find((t) => t.kind === "pretest")), after: pct(tests.find((t) => t.kind === "posttest")), last: pct(tests.at(-1)), percent: Math.round(Number(c.percent ?? 0)), done: c.status === "completed" };
        })),
        switches: { games: l.games, friends: l.friends, messages: !!l.messages, voice: l.voice },
        prizes: !!l.prizes,
        listen: !!l.listen,
        teen: meetSide(age, l.grade) === "teen",
        deck: meetSide(age, l.grade) === "deck",
        standing: standing(save, laDay(Date.now())),
        points: BUCKETS.map((b) => ({ name: b.name, color: b.color, n: save.points[b.id] })),
        jobs: jobsDone(save),
        games: (games?.data ?? []).filter((g) => g.member_id === l.kid_id).map((g) => ({ title: g.title, status: g.status })),
      };
    }),
  };
}

/* Setting up */

const NOT_ADULT = "lula_not_adult";
const Setup = z.object({
  name: z.string().trim().min(2, "Your name, please.").max(120),
  phone: z.string().trim().max(40),
  birthDate: z.string(),
  agree: z.literal(true, "Check the box to say you're their parent or guardian."),
  /** Hidden from people. Anything here means a bot. */
  website: z.string(),
  email: z.string().trim().max(200),
  password: z.string().max(200),
  /** They came from a parent's invite. Only changes what the next page says first. */
  invited: z.boolean().default(false),
});

async function sendConfirm(db: AdminClient, id: string, name: string, email: string, invited: boolean) {
  const token = randomBytes(24).toString("base64url");
  await db.from("lula_parents").update({ token_hash: hash(token), token_sent_at: new Date().toISOString() }).eq("member_id", id);
  return deliver(email, confirmParentEmail({ name, token, invited }), { tag: "lula-confirm" });
}

/** Makes the parent's account, or adds this to the account they're signed in with. `signIn`: a new login was made. */
export async function setUpParent(input: unknown): Promise<Result<{ emailed: boolean; signIn: boolean }>> {
  const r = Setup.safeParse(input);
  if (!r.success) return no(r.error.issues[0].message);
  const a = r.data;
  if (a.website) return no(AGAIN);
  const jar = await cookies();
  const age = ageOn(a.birthDate);
  if (age === null || age > 110) return no("Enter your date of birth as a real date.");
  // We check the date and don't keep it. Trying again with another year won't work for a day.
  if (age < ADULT_AGE || jar.get(NOT_ADULT)) {
    jar.set(NOT_ADULT, "1", { httpOnly: true, sameSite: "lax", secure: true, maxAge: 86_400, path: "/" });
    return no("This account is for a parent or guardian. Ask yours to set it up. You can still play everything that's open.");
  }
  const db = createAdminClient();
  const viewer = await getViewer().catch(() => null);
  let id = viewer?.member.id;
  let email = (viewer && (await getAuthUser())?.email?.toLowerCase()) || "";
  if (viewer) {
    const { data: kid } = await db.from("lula_kids").select("kid_id").eq("kid_id", viewer.member.id).maybeSingle();
    const known = viewer.member.date_of_birth ? ageOn(viewer.member.date_of_birth) : null;
    if (kid || (known !== null && known < ADULT_AGE)) return no("This account belongs to a kid. A parent or guardian needs to use their own.");
  } else {
    if (!z.email().safeParse(a.email).success || a.email.toLowerCase().endsWith(".invalid")) return no("Enter an email you can check right now.");
    // One visitor first, so a single script can't use up the whole site's hour and lock every family out.
    if (!(await underLimit("lula-signup", 5))) return no(SLOW_DOWN);
    // A flood of new accounts means a script, not families.
    const { count } = await db.from("lula_parents").select("member_id", { count: "exact", head: true }).gte("created_at", new Date(Date.now() - 3_600_000).toISOString());
    if ((count ?? 0) >= 60) return no("A lot of people are signing up right now. Try again in an hour.");
    const made = await findOrCreateMemberAccount(db, { email: a.email, fullName: a.name, password: a.password });
    if (!made.memberId) return no(made.error ?? AGAIN);
    if (!made.created) return no("That email already has an account with us. Sign in first, then set this up.");
    id = made.memberId;
    email = a.email.toLowerCase();
    await db.from("members").update({ kind: "guardian", phone: a.phone || null }).eq("id", id);
  }
  const { error } = await db.from("lula_parents").upsert({ member_id: id!, phone: a.phone }, { onConflict: "member_id", ignoreDuplicates: true });
  if (error) return no(AGAIN);
  const emailed = await sendConfirm(db, id!, a.name, email, a.invited);
  refresh();
  return { success: true, data: { emailed, signIn: !viewer } };
}

export async function resendConfirm(invited = false): Promise<Result> {
  const p = await me();
  if (!p) return no("Sign in first.");
  if (p.row.verified_at) return ok;
  if (p.row.token_sent_at && Date.now() - Date.parse(p.row.token_sent_at) < 60_000) return no("We just sent one. Give it a minute, and check your spam folder.");
  return (await sendConfirm(p.db, p.id, p.name, p.email, invited === true)) ? ok : no("The email didn't go out. Try again soon, or write to hello@4everforward.net.");
}

/** Needs the link and the signed-in account it was made for, so nobody can confirm an account they didn't make. */
export async function confirmEmail(token: string): Promise<Result> {
  const p = await me();
  if (!p) return no("Sign in with the parent account you made, then open the link again.");
  if (p.row.verified_at) return ok;
  const fresh = p.row.token_sent_at && Date.now() - Date.parse(p.row.token_sent_at) < 86_400_000;
  if (!p.row.token_hash || typeof token !== "string" || p.row.token_hash !== hash(token) || !fresh) return no("That link is old or was replaced by a newer one. Send a new one below.");
  const { error } = await p.db.from("lula_parents").update({ verified_at: new Date().toISOString(), verified_email: p.email, token_hash: null }).eq("member_id", p.id);
  refresh();
  return error ? no(AGAIN) : ok;
}

/* Kids */

const Id = z.uuid();
const Password = z.string().min(8, "Pick a password with at least 8 characters.").max(72);
const Grade = z.number().int().min(0, "Pick their grade.").max(12);
const Switches = z.object({ games: z.boolean(), friends: z.boolean(), messages: z.boolean(), voice: z.boolean() });
const NewKid = z.object({
  name: z.string().trim().min(2, "What should we call them?").max(40),
  birthDate: z.string(),
  grade: Grade,
  username: z.string(),
  password: Password,
  switches: Switches,
  listen: z.boolean().default(false),
  agree: z.literal(true, "Check the box to give your permission."),
});
/** Nobody can say a new yes to something that's closed on LULA. A yes from before stays theirs to keep or take back. */
const whileClosed = (s: z.infer<typeof Switches>, open: Open, side: Side, had: { friends?: boolean; messages?: boolean; voice?: boolean } = {}) => ({ ...s, friends: s.friends && (side !== "deck" || open.deck || !!had.friends), messages: s.messages && (open.messages || !!had.messages), voice: s.voice && (open.voice || !!had.voice) });
type Side = ReturnType<typeof meetSide>;
/** Sky Deck kids can have rooms, and never typing or voice. */
const allowed = (s: z.infer<typeof Switches>, side: Side, school: School, teen = side === "teen") => ({ games: school !== "elementary" && s.games, friends: side !== null && s.friends, messages: teen && s.friends && s.messages, voice: teen && s.friends && s.voice });
const named = (x: (typeof SWITCHES)[number], side: Side) => (x.id === "friends" && side === "deck" ? DECK_ROOMS.name : x.name);
const saidYes = (s: Record<Switch, boolean>, side: Side, first?: string) => [...(first ? [first] : []), ...SWITCHES.filter((x) => s[x.id]).map((x) => named(x, side))];

async function verified() {
  const p = await me();
  return p?.row.verified_at ? p : null;
}
const FIRST_CONFIRM = "Confirm your email first.";

/** Their class site standing: open once we've talked with the parent, waiting until then. */
async function joinClasses(db: AdminClient, p: { name: string; email: string; row: { checked_at: string | null } }, kid: string, school: School): Promise<boolean> {
  const org = await getOrgBySlug(orgOf(school));
  if (!org) return false;
  // One school at a time. Their work in the old one is kept.
  const { data: rest } = await db.from("net_org_members").select("id, org:net_orgs!inner(slug)").eq("member_id", kid).eq("role", "member").in("org.slug", LULA_ORGS.filter((o) => o !== org.slug));
  if (rest?.length) await db.from("net_org_members").delete().in("id", rest.map((r) => r.id));
  const now = new Date().toISOString();
  const { data: had } = await db.from("net_org_members").select("id, status").eq("org_id", org.id).eq("member_id", kid).maybeSingle();
  const status = p.row.checked_at ? "active" : "pending";
  const [a, b] = await Promise.all([
    db.from("net_guardian_consents").upsert({ org_id: org.id, member_id: kid, guardian_name: p.name || p.email, guardian_email: p.email, token: randomBytes(24).toString("base64url"), status: "confirmed", confirmed_by: "guardian", confirmed_at: now, updated_at: now }, { onConflict: "org_id,member_id" }),
    !had ? db.from("net_org_members").insert({ org_id: org.id, member_id: kid, role: "member", status }) : had.status === "pending" ? db.from("net_org_members").update({ status }).eq("id", had.id) : Promise.resolve({ error: null }),
  ]);
  return !a.error && !b.error;
}
function tellStaff(p: { name: string; email: string; row: { phone: string; checked_at: string | null } }, second = false) {
  if (p.row.checked_at) return;
  after(() =>
    alertStaff({ tag: "lula-family", subject: `LULA: ${p.name} wants to talk`, heading: "A LULA parent is ready to talk.", summary: second ? `${p.name} was invited as another parent or guardian. They can follow along now. They can change things after we've talked with them.` : `${p.name} set up a parent account and added a kid. Their kid can sign in and start now. Classes, tutoring, prizes, friends, messages and voice stay off until we've talked with them.`, rows: [["Email", p.email], ["Phone", p.row.phone]], adminPath: "/learning-network/lula", adminLabel: "Open LULA", replyTo: p.email, todo: "Call or write to them, make sure they're the parent or guardian, then mark it done." })
  );
}

export async function addKid(input: unknown): Promise<Result> {
  const p = await verified();
  if (!p) return no(FIRST_CONFIRM);
  const r = NewKid.safeParse(input);
  if (!r.success) return no(r.error.issues[0].message);
  const k = r.data;
  const age = ageOn(k.birthDate);
  if (age === null) return no("Enter their date of birth as a real date.");
  if (age < KID_MIN_AGE) return no("Check their date of birth. LULA starts in kindergarten.");
  if (age > KID_MAX_AGE) return no("LULA accounts are for kids under 18.");
  const username = cleanUsername(k.username);
  if (!USERNAME.test(username)) return no("Sign-in names are 4 to 20 letters and numbers.");
  const { count } = await p.db.from("lula_kids").select("kid_id", { count: "exact", head: true }).eq("parent_id", p.id);
  if ((count ?? 0) >= MAX_KIDS) return no(`One account can have ${MAX_KIDS} kids. Write to us if you need more.`);
  const { data: taken } = await p.db.from("lula_kids").select("kid_id").eq("username", username).maybeSingle();
  if (taken) return no("Somebody has that sign-in name. Try another.");
  const made = await findOrCreateMemberAccount(p.db, { email: kidEmail(username), fullName: k.name, password: k.password });
  if (!made.memberId || !made.created) return no("Somebody has that sign-in name. Try another.");
  const side = meetSide(age, k.grade);
  const s = allowed(whileClosed(k.switches, await getOpen(), side), side, schoolOf(k.grade));
  const { error } = await p.db.from("members").update({ kind: "youth", date_of_birth: k.birthDate, guardian_name: p.name, guardian_email: p.email }).eq("id", made.memberId);
  const linked = error ? null : await p.db.from("lula_kids").insert({ kid_id: made.memberId, parent_id: p.id, username, grade: k.grade, ...s, ...(k.listen ? { listen: true } : {}) });
  if (!linked || linked.error || !(await joinClasses(p.db, p, made.memberId, schoolOf(k.grade)))) {
    // Don't leave half an account behind.
    await p.db.auth.admin.deleteUser(made.memberId);
    return no(AGAIN);
  }
  after(() => deliver(p.email, permissionChanged({ name: p.name, kid: FIRST(k.name), what: [...saidYes(s, side, "A LULA account"), ...(k.listen ? [LISTEN_YES] : [])], account: true }), { tag: "lula-permission" }));
  tellStaff(p);
  refresh();
  return ok;
}

/** Attaches a teen who already has an account and listed this parent's email. */
export async function connectKid(kidId: string, grade: number): Promise<Result> {
  const p = await verified();
  if (!p) return no(FIRST_CONFIRM);
  const kid = (await askingFor(p.db, p.email)).find((x) => x.id === kidId);
  if (!kid || kid.id === p.id) return no("We couldn't find that request.");
  if (!Grade.safeParse(grade).success) return no("Pick their grade.");
  const { error } = await p.db.from("lula_kids").insert({ kid_id: kid.id, parent_id: p.id, grade });
  if (error || !(await joinClasses(p.db, p, kid.id, schoolOf(grade)))) return no(AGAIN);
  after(() => deliver(p.email, permissionChanged({ name: p.name, kid: kid.name, what: ["A LULA account"], account: true }), { tag: "lula-permission" }));
  tellStaff(p);
  refresh();
  return ok;
}

/** This parent's kid, or null. Another parent or guardian counts once we've talked with them. */
async function mine(kidId: string, only?: "own") {
  const p = await verified();
  if (!p || !Id.safeParse(kidId).success) return null;
  const { data } = await p.db.from("lula_kids").select("*, member:members!inner(full_name, email, date_of_birth)").eq("kid_id", kidId).maybeSingle();
  if (!data) return null;
  const own = data.parent_id === p.id;
  if (!own && (only || !p.row.checked_at || !(await sharedKids(p.db, p.id)).some((s) => s.kid === kidId && s.can === "manage"))) return null;
  const m = data.member as unknown as { full_name: string | null; email: string; date_of_birth: string | null };
  const age = m.date_of_birth ? ageOn(m.date_of_birth) : null;
  return { p, own, kid: data, email: m.email, name: FIRST(m.full_name), side: meetSide(age, data.grade) };
}
const NOT_YOURS = "We couldn't find that kid on your account.";

export async function setSwitches(kidId: string, input: unknown): Promise<Result> {
  const k = await mine(kidId);
  const r = Switches.safeParse(input);
  if (!k || !r.success) return no(NOT_YOURS);
  const s = allowed(whileClosed(r.data, await getOpen(), k.side, k.kid), k.side, k.kid.school);
  const { error } = await k.p.db.from("lula_kids").update(s).eq("kid_id", kidId);
  if (error) return no(AGAIN);
  // Switching friends off also takes them out of any room they're in.
  if (!s.friends) await k.p.db.from("lula_room_members").delete().eq("member_id", kidId);
  const fresh = SWITCHES.filter((x) => s[x.id] && !k.kid[x.id]).map((x) => named(x, k.side));
  if (fresh.length)
    after(async () => {
      await deliver(k.p.email, permissionChanged({ name: k.p.name, kid: k.name, what: fresh }), { tag: "lula-permission" });
      // The parent who made the account always hears about a yes somebody else gave.
      const main = k.own ? null : await parentOf(kidId);
      if (main) await deliver(main.email, permissionChanged({ name: main.name, kid: k.name, what: fresh, by: k.p.name }), { tag: "lula-permission" });
    });
  refresh();
  return ok;
}

const LISTEN_YES = "LULA listening when they read or spell out loud. On some devices the browser's maker, like Apple or Google, turns the sound into words";
/** Listening to them read, on devices where the sound may go to the browser's maker. */
export async function setListen(kidId: string, on: boolean): Promise<Result> {
  const k = await mine(kidId);
  if (!k || typeof on !== "boolean") return no(NOT_YOURS);
  const { error } = await k.p.db.from("lula_kids").update({ listen: on }).eq("kid_id", kidId);
  if (error) return no(AGAIN);
  if (on && !k.kid.listen)
    after(async () => {
      await deliver(k.p.email, permissionChanged({ name: k.p.name, kid: k.name, what: [LISTEN_YES] }), { tag: "lula-permission" });
      const main = k.own ? null : await parentOf(kidId);
      if (main) await deliver(main.email, permissionChanged({ name: main.name, kid: k.name, what: [LISTEN_YES], by: k.p.name }), { tag: "lula-permission" });
    });
  refresh();
  return ok;
}

/** Changes one track in a kid's save. If they're learning on another device right now, it reads again and retries. */
async function setTrack(kidId: string, id: TrackId, change: (t: Track | undefined) => Track | null): Promise<Result> {
  const k = await mine(kidId);
  if (!k) return no(NOT_YOURS);
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data: row, error } = await k.p.db.from("lula_progress").select("save,updated_at").eq("member_id", kidId).maybeSingle();
    if (error) return no(AGAIN);
    const had = cleanSave(row?.save);
    const t = change(had.tracks[id]);
    if (!t) return no("That track already changed. Refresh to see it.");
    const save = cleanSave({ ...had, tracks: { ...had.tracks, [id]: t } });
    const r = row
      ? await k.p.db.from("lula_progress").update({ save }).eq("member_id", kidId).eq("updated_at", row.updated_at).select("member_id").maybeSingle()
      : await k.p.db.from("lula_progress").insert({ member_id: kidId, save }).select("member_id").maybeSingle();
    if (r.error && r.error.code !== "23505") return no(AGAIN);
    if (r.data) {
      refresh();
      return ok;
    }
  }
  return no(AGAIN);
}
export async function startKidTrack(kidId: string, id: TrackId, len: Length): Promise<Result> {
  if (!isTrackId(id) || !LENGTHS.includes(len)) return no("Pick a track.");
  const k = await mine(kidId);
  if (!k) return no(NOT_YOURS);
  if (!levelsFor(k.kid.grade, schoolOf(k.kid.grade)).includes(trackLevel(id).id)) return no(`The ${trackName(id)} track isn't for ${k.name}'s grade.`);
  return setTrack(kidId, id, (t) => (t && !t.off && !t.after ? null : startTrack(t, len, "grown-up", Date.now())));
}
/** One track for a few kids at once. If one of them can't have it, the rest still do, and we say who. */
export async function assignTrack(kidIds: string[], id: TrackId, len: Length): Promise<Result> {
  if (!Array.isArray(kidIds) || !kidIds.length || kidIds.length > 30 || !kidIds.every((k) => typeof k === "string")) return no("Pick a kid first.");
  const said: string[] = [];
  for (const kid of new Set(kidIds)) {
    const r = await startKidTrack(kid, id, len);
    if (!r.success) said.push(r.error);
  }
  return said.length ? no(said.length < kidIds.length ? `The rest are set. ${said.join(" ")}` : said.join(" ")) : ok;
}
export async function stopKidTrack(kidId: string, id: TrackId): Promise<Result> {
  if (!isTrackId(id)) return no("Pick a track.");
  return setTrack(kidId, id, (t) => (t && !t.off ? { ...t, off: Date.now() } : null));
}

/** Real-life prizes, on or off. It takes the talk with us too, like everything that leaves the screen. */
export async function setPrizes(kidId: string, on: boolean): Promise<Result> {
  const k = await mine(kidId);
  if (!k || typeof on !== "boolean") return no(NOT_YOURS);
  if (on && !(await getOpen()).prizes) return no("Real-life prizes are closed for everyone right now.");
  const { error } = await k.p.db.from("lula_kids").update({ prizes: on }).eq("kid_id", kidId);
  if (error) return no(AGAIN);
  if (on && !k.kid.prizes)
    after(async () => {
      const what = ["Asking for real-life prizes. You still answer each one"];
      await deliver(k.p.email, permissionChanged({ name: k.p.name, kid: k.name, what }), { tag: "lula-permission" });
      const main = k.own ? null : await parentOf(kidId);
      if (main) await deliver(main.email, permissionChanged({ name: main.name, kid: k.name, what, by: k.p.name }), { tag: "lula-permission" });
    });
  refresh();
  return ok;
}

/** Ends a friendship for good. Their kid can't undo it, because the block is the parent's. */
export async function endKidFriend(kidId: string, pair: string): Promise<Result> {
  const k = await mine(kidId);
  if (!k || !Id.safeParse(pair).success) return no(NOT_YOURS);
  const { error } = await k.p.db.from("lula_friends").update({ status: "blocked", by_id: k.p.id, since: new Date().toISOString() }).eq("id", pair).or(`a.eq.${kidId},b.eq.${kidId}`);
  refresh();
  return error ? no(AGAIN) : ok;
}

/** Moving up a grade. Changing schools moves them to that school's classes, and out of any room. */
export async function setGrade(kidId: string, grade: number): Promise<Result> {
  const k = await mine(kidId, "own");
  if (!k) return no(NOT_YOURS);
  if (!Grade.safeParse(grade).success) return no("Pick their grade.");
  const school = schoolOf(grade);
  const young = school === "elementary";
  // A yes to rooms on one side isn't a yes on the other, so it starts over.
  const crossed = young !== (k.kid.school === "elementary");
  const { error } = await k.p.db.from("lula_kids").update({ grade, ...(young ? { games: false, messages: false, voice: false } : {}), ...(crossed || grade < 3 ? { friends: false, messages: false, voice: false } : {}) }).eq("kid_id", kidId).eq("parent_id", k.p.id);
  if (error) return no(AGAIN);
  if (school !== k.kid.school) {
    await k.p.db.from("lula_room_members").delete().eq("member_id", kidId);
    if (!(await joinClasses(k.p.db, k.p, kidId, school))) return no(AGAIN);
  }
  refresh();
  return ok;
}

export async function setWeekly(on: boolean): Promise<Result> {
  const p = await verified();
  if (!p) return no(FIRST_CONFIRM);
  const { error } = await p.db.from("lula_parents").update({ weekly: on === true }).eq("member_id", p.id);
  refresh();
  return error ? no(AGAIN) : ok;
}

export async function newKidPassword(kidId: string, password: string): Promise<Result> {
  const k = await mine(kidId);
  if (!k) return no(NOT_YOURS);
  // A teen with their own email resets their own.
  if (!k.kid.username || !isKidEmail(k.email)) return no("They sign in with their own email, so they can reset it themselves.");
  const r = Password.safeParse(password);
  if (!r.success) return no(r.error.issues[0].message);
  const { error } = await k.p.db.auth.admin.updateUserById(kidId, { password: r.data });
  return error ? no(AGAIN) : ok;
}

/** Deletes an account the parent made, with everything in it. A teen's own account is only detached. */
export async function removeKid(kidId: string): Promise<Result> {
  const k = await mine(kidId, "own");
  if (!k) return no(NOT_YOURS);
  if (k.kid.username && isKidEmail(k.email)) {
    const { error } = await k.p.db.auth.admin.deleteUser(kidId);
    refresh();
    return error ? no("That didn't go through. Write to hello@4everforward.net and we'll delete it.") : ok;
  }
  const org = await getOrgBySlug(orgOf(k.kid.school));
  if (!org) return no(AGAIN);
  const now = new Date().toISOString();
  await k.p.db.from("lula_room_members").delete().eq("member_id", kidId);
  const { error } = await k.p.db.from("lula_kids").delete().eq("kid_id", kidId).eq("parent_id", k.p.id);
  if (error) return no(AGAIN);
  await k.p.db.from("net_guardian_consents").update({ status: "declined", confirmed_by: null, confirmed_at: null, updated_at: now }).eq("org_id", org.id).eq("member_id", kidId);
  await k.p.db.from("net_org_members").update({ status: "pending" }).eq("org_id", org.id).eq("member_id", kidId).eq("status", "active").eq("role", "member");
  refresh();
  return ok;
}

/* Other grown-ups */

const Invite = z.object({
  kids: z.array(Id).min(1, "Pick which kid.").max(MAX_KIDS),
  name: z.string().trim().min(2, "What's their name?").max(60),
  email: z.email("Check their email address.").max(200).transform((e) => e.toLowerCase()),
  can: z.enum(["see", "manage"]),
});
/** Asks another adult to follow along, or to be a second parent or guardian. Nothing is shared until they say yes. */
export async function inviteAdult(input: unknown): Promise<Result> {
  const p = await verified();
  if (!p) return no(FIRST_CONFIRM);
  const r = Invite.safeParse(input);
  if (!r.success) return no(r.error.issues[0].message);
  const { name, email, can } = r.data;
  const kids = [...new Set(r.data.kids)];
  if (email === p.email) return no("That's your own email. Use theirs.");
  if (email.endsWith(".invalid")) return no("Check their email address.");
  const { data: mineToo } = await p.db.from("lula_kids").select("kid_id").eq("parent_id", p.id).in("kid_id", kids);
  if (mineToo?.length !== kids.length) return no(NOT_YOURS);
  const { data: had } = await p.db.from("lula_kid_adults").select("kid_id, email, status, sent_at").in("kid_id", kids);
  for (const kid of kids) {
    const rows = (had ?? []).filter((x) => x.kid_id === kid);
    const same = rows.find((x) => x.email === email);
    if (same?.status === "yes") return no("They're already on this account.");
    if (same && Date.now() - Date.parse(same.sent_at) < 600_000) return no("You invited them a few minutes ago. Give it a little time, then try again.");
    if (rows.filter((x) => x.status !== "ended" && x !== same).length >= MAX_ADULTS) return no(`Each kid can have ${MAX_ADULTS} other grown-ups. Remove one first.`);
    // Old ones count here, so nobody can use this to email strangers all day.
    if (!same && rows.length >= MAX_ADULTS * 3) return no("That's a lot of invites. Write to hello@4everforward.net and we'll help.");
  }
  const now = new Date().toISOString();
  const { error } = await p.db.from("lula_kid_adults").upsert(kids.map((kid_id) => ({ kid_id, email, name, can, status: "invited", adult_id: null, sent_at: now })), { onConflict: "kid_id,email" });
  if (error) return no(AGAIN);
  const sent = await deliver(email, adultInvited({ name, from: p.name || "A parent", kids: kids.length, can, days: INVITE_DAYS }), { tag: "lula-invite" });
  refresh();
  return sent ? ok : no("The invite is saved, but the email didn't go out. Tell them to sign in on LULA with that email, and it'll be waiting.");
}

/** The invited adult answers. It has to be their confirmed email. */
export async function answerInvite(id: string, yes: boolean): Promise<Result> {
  const p = await verified();
  if (!p) return no(FIRST_CONFIRM);
  if (!Id.safeParse(id).success) return no(AGAIN);
  const { data, error } = await p.db
    .from("lula_kid_adults")
    .update(yes === true ? { status: "yes", adult_id: p.id } : { status: "ended" })
    .eq("id", id)
    .eq("email", p.email)
    .eq("status", "invited")
    .gte("sent_at", inviteFresh())
    .select("kid_id, name, can")
    .maybeSingle();
  if (error) return no(AGAIN);
  if (!data) return no("That invite is old or was taken back. Ask them to send a new one.");
  if (yes === true) {
    after(async () => {
      const main = await parentOf(data.kid_id);
      if (main) await deliver(main.email, adultJoined({ name: main.name, adult: p.name || data.name, kid: main.kid, can: data.can }), { tag: "lula-joined" });
    });
    if (data.can === "manage") tellStaff(p, true);
  }
  refresh();
  return ok;
}

/** The parent removes an adult, or an adult takes themself off. It stops right away. */
export async function endAdult(kidId: string, id: string | null): Promise<Result> {
  const p = await verified();
  if (!p || !Id.safeParse(kidId).success || (id !== null && !Id.safeParse(id).success)) return no(NOT_YOURS);
  const end = p.db.from("lula_kid_adults").update({ status: "ended", adult_id: null }).eq("kid_id", kidId);
  if (id !== null && !(await mine(kidId, "own"))) return no(NOT_YOURS);
  const { error } = await (id !== null ? end.eq("id", id) : end.eq("adult_id", p.id));
  refresh();
  return error ? no(AGAIN) : ok;
}

/* Staff: talking with a parent once */

export interface FamilyRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  verified: boolean;
  /** What staff wrote after talking with them. Null until then. */
  note: string | null;
  kids: { name: string; grade: number; on: string[] }[];
  /** Kids another parent shared with them. */
  shared: { name: string; can: Can }[];
}
export async function loadFamilies(): Promise<FamilyRow[]> {
  if (!(await getLulaReviewer())) return [];
  const db = createAdminClient();
  const [{ data, error }, { data: also }] = await Promise.all([db
    .from("lula_parents")
    .select("member_id, phone, verified_at, checked_at, check_note, member:members!inner(full_name, email), kids:lula_kids(*, member:members!inner(full_name))")
    .order("created_at", { ascending: false })
    .limit(300),
    db.from("lula_kid_adults").select("adult_id, can, kid_id").eq("status", "yes").limit(1000)]);
  // A failed read must not look like "no families". A table that isn't set up yet is not a failure.
  if (error && !["42P01", "PGRST205"].includes(error.code)) throw new Error(`LULA families didn't load: ${error.message}`);
  const { data: names } = also?.length ? await db.from("members").select("id, full_name").in("id", [...new Set(also.map((x) => x.kid_id as string))]) : { data: null };
  return (data ?? [])
    .map((p) => {
      const m = p.member as unknown as { full_name: string | null; email: string };
      const kids = p.kids as unknown as ({ grade: number; member: { full_name: string | null } } & Record<Switch, boolean>)[];
      return { id: p.member_id, name: m.full_name || m.email, email: m.email, phone: p.phone, verified: !!p.verified_at, note: p.checked_at ? p.check_note : null, shared: (also ?? []).filter((x) => x.adult_id === p.member_id).map((x) => ({ name: FIRST(names?.find((n) => n.id === x.kid_id)?.full_name ?? null), can: x.can as Can })), kids: kids.map((k) => ({ name: FIRST(k.member.full_name), grade: k.grade, on: SWITCHES.filter((s) => k[s.id]).map((s) => s.name) })) };
    })
    .sort((a, b) => Number(a.note !== null) - Number(b.note !== null));
}

/** Opens (or closes) classes, friends and voice for this parent's kids. */
export async function checkParent(parentId: string, note: string | null): Promise<Result> {
  const staff = await getLulaReviewer();
  if (!staff) return no("Only Forever Forward staff can do that.");
  if (!Id.safeParse(parentId).success) return no(AGAIN);
  const say = note?.trim().slice(0, 300) ?? "";
  if (note !== null && say.length < 5) return no("Write down how you talked, and how you know it's them.");
  const db = createAdminClient();
  const { data: orgs } = await db.from("net_orgs").select("id").in("slug", LULA_ORGS);
  if (!orgs?.length) return no(AGAIN);
  const { data: p, error } = await db
    .from("lula_parents")
    .update(note === null ? { checked_at: null, checked_by: staff.id, check_note: "" } : { checked_at: new Date().toISOString(), checked_by: staff.id, check_note: say })
    .eq("member_id", parentId)
    .not("verified_at", "is", null)
    .select("member:members!inner(full_name, email), kids:lula_kids(kid_id, username, member:members!inner(full_name))")
    .maybeSingle();
  if (error) return no(AGAIN);
  if (!p) return no("They need to confirm their email first.");
  const kids = p.kids as unknown as { kid_id: string; username: string | null; member: { full_name: string | null } }[];
  const ids = kids.map((k) => k.kid_id);
  if (ids.length) {
    // Only what we set: someone switched off by an admin stays off.
    const { error: e } = await db.from("net_org_members").update({ status: note === null ? "pending" : "active" }).in("org_id", orgs.map((o) => o.id)).in("member_id", ids).eq("status", note === null ? "active" : "pending").eq("role", "member");
    if (e) return no(AGAIN);
    if (note === null) await db.from("lula_room_members").delete().in("member_id", ids);
  }
  const m = p.member as unknown as { full_name: string | null; email: string };
  const also = (await sharedKids(db, parentId)).filter((k) => k.can === "manage").map((k) => k.kid);
  const { data: named } = also.length ? await db.from("members").select("full_name").in("id", also) : { data: null };
  const second = named?.length ? named.map((x) => FIRST(x.full_name)).join(" and ") : undefined;
  const open = await getOpen();
  if (note !== null) after(() => deliver(m.email, parentChecked({ name: m.full_name ?? "", second, open, kids: kids.flatMap((k) => (k.username ? [{ name: FIRST(k.member.full_name), username: k.username }] : [])) }), { tag: "lula-checked" }));
  refresh();
  return ok;
}

/** For the password page, which would otherwise ask them to join the class site. */
export async function isLulaParent(): Promise<boolean> {
  return !!(await me());
}

/** Where to go right after signing in on LULA. A kid makes their player first. "wait": a kid's account that isn't open yet. */
export async function afterSignIn(): Promise<"/lula/base" | "/lula" | "/lula/little/planet" | "/lula/me" | "/lula/family" | "/lula/studio" | "wait"> {
  const player = await getLulaPlayer();
  // Educators and staff come to teach.
  if (player?.canTeach && !player.school) return "/lula/studio";
  if (player) return player.school && !player.save?.made ? "/lula/me" : player.school === "elementary" ? "/lula/little/planet" : player.school ? "/lula/base" : "/lula";
  const viewer = await getViewer().catch(() => null);
  const { data } = viewer ? await createAdminClient().from("lula_kids").select("kid_id").eq("kid_id", viewer.member.id).maybeSingle() : { data: null };
  return data ? "wait" : "/lula/family";
}
