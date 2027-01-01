"use server";

// LULA: saving a signed-in player's points, rooms friends meet in, and voice.

import { randomInt } from "node:crypto";
import { after } from "next/server";
import { alertStaff } from "@/lib/email/notify";
import { createAdminClient } from "@/lib/supabase/admin";
import { logActivity, whatsNew } from "@/lib/lula/activity";
import { tellParent } from "@/lib/lula/parents";
import { MEET_TEXT } from "@/lib/lula/family";
import { getOpen } from "@/lib/lula/open";
import { getLulaPlayer, type LulaPlayer } from "@/lib/lula/server";
import { giftsAt, levelOf, levelPoints } from "@/lib/lula/level";
import { cleanSave, mergeSaves, type LulaSave } from "@/lib/lula/save";
import { lastCredited } from "@/lib/lula/credited";
import type { Wallet } from "@/lib/lula/wallet";

type Result<T> = { success: true; data: T } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });

/** Only acknowledge a save written for the player who started it. */
export async function saveProgress(input: LulaSave, memberId: string): Promise<LulaSave | null> {
  const player = await getLulaPlayer();
  if (!player || memberId !== player.memberId) return null;
  const mine = cleanSave(input);
  const db = createAdminClient();
  const credited = (await lastCredited(db, [memberId]))(memberId);
  // updated_at is maintained by the database. If another device wrote first,
  // read its new totals and retry instead of replacing that device's progress.
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data: row, error } = await db.from("lula_progress").select("save,updated_at").eq("member_id", memberId).maybeSingle();
    if (error) return null;
    const previous = row ? cleanSave(row.save) : null;
    const merged = previous ? mergeSaves(mine, previous) : mine;
    const { data, error: walletError } = await db.rpc("lula_wallet_save", {
      p_member: memberId, p_earned: merged.earned, p_spent: mine.spent,
    }).maybeSingle();
    if (walletError || !data) return null;
    const save = cleanSave({ ...merged, ...(data as Wallet), learned: Math.max(Math.min(merged.learned, Date.now()), credited) });
    save.owned = [...new Set([...save.owned, ...giftsAt(levelOf(levelPoints(save)).level)])];
    const result = row
      ? await db.from("lula_progress").update({ save }).eq("member_id", memberId).eq("updated_at", row.updated_at).select("member_id").maybeSingle()
      : await db.from("lula_progress").insert({ member_id: memberId, save }).select("member_id").maybeSingle();
    if (result.error?.code === "23505") continue;
    if (result.error) return null;
    if (!result.data) continue;
    const news = whatsNew(previous, save);
    if (news.length) after(() => logActivity(memberId, news));
    return save;
  }
  return null;
}

const LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
/** Null when they may meet friends. */
const notYet = (p: LulaPlayer | null) => (p?.meet === "ok" ? null : no(MEET_TEXT[p?.meet ?? "account"]));

export async function openRoom(): Promise<Result<string>> {
  const player = await getLulaPlayer();
  const wait = notYet(player);
  if (!player || wait) return wait ?? no(MEET_TEXT.account);
  const db = createAdminClient();
  const hourAgo = new Date(Date.now() - 3_600_000).toISOString();
  const { count } = await db.from("lula_rooms").select("code", { count: "exact", head: true }).eq("created_by", player.memberId).gte("created_at", hourAgo);
  if ((count ?? 0) >= 6) return no("That's a lot of rooms. Use one you already made, or wait a bit.");
  const code = Array.from({ length: 6 }, () => LETTERS[randomInt(LETTERS.length)]).join("");
  const { error } = await db.from("lula_rooms").insert({ code, created_by: player.memberId, school: player.group });
  if (error) return no("The room didn't open. Try again.");
  return joinRoom(code, true);
}

export async function joinRoom(input: string, opened?: unknown): Promise<Result<string>> {
  const player = await getLulaPlayer();
  const wait = notYet(player);
  if (!player || wait) return wait ?? no(MEET_TEXT.account);
  const code = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (code.length !== 6) return no("Room codes have 6 letters and numbers.");
  const { data, error } = await createAdminClient().rpc("lula_join_room", { p_code: code, p_member: player.memberId });
  if (error) return no("Couldn't join. Try again.");
  if (data === "school") return no(player.group === "deck" ? "That room isn't a Sky Deck room. You can only join rooms other Sky Deck kids opened." : "That room is for a different school. Middle and high school each have their own.");
  if (data === "full") return no("That room is full. Eight is the limit.");
  if (data !== "ok") return no("No open room has that code. Check it with your friend. Rooms close after 4 hours.");
  after(async () => {
    const { count } = await createAdminClient().from("lula_room_members").select("member_id", { count: "exact", head: true }).eq("code", code).is("left_at", null);
    const others = (count ?? 1) - 1;
    await logActivity(player.memberId, [{ kind: "friends", line: opened === true ? "Opened a room for friends" : `Joined a friend's room${others > 0 ? ` with ${others} other player${others === 1 ? "" : "s"}` : ""}` }]);
  });
  return { success: true, data: code };
}

/** Gives your place back, so somebody else can have it. */
export async function leaveRoom(code: string): Promise<void> {
  const player = await getLulaPlayer();
  if (!player || typeof code !== "string") return;
  await createAdminClient().from("lula_room_members").update({ left_at: new Date().toISOString() }).eq("code", code).eq("member_id", player.memberId).is("left_at", null);
}

/* Voice */

/** Is this player in this open room right now? */
async function inRoom(code: string, memberId: string) {
  const { data } = await createAdminClient().from("lula_room_members").select("code, room:lula_rooms!inner(expires_at)").eq("code", code).eq("member_id", memberId).is("left_at", null).maybeSingle();
  const room = data?.room as unknown as { expires_at: string } | null;
  return !!room && new Date(room.expires_at) > new Date();
}

/** Short-lived keys to the sound relay. Nobody gets any unless their parent switched voice on. */
export async function voicePass(code: string): Promise<Result<{ ice: RTCIceServer[]; relayOnly: boolean }>> {
  const player = await getLulaPlayer();
  const wait = notYet(player);
  if (!player || wait) return wait ?? no(MEET_TEXT.account);
  if (player.group === "deck") return no("There's no voice in Sky Deck.");
  if (!(await getOpen()).voice) return no("Voice is closed for everyone right now.");
  if (!player.canTalk) return no("Voice is off for you. Your parent or guardian can switch it on from their account.");
  if (typeof code !== "string" || !(await inRoom(code, player.memberId))) return no("Join the room first.");
  after(() => logActivity(player.memberId, [{ kind: "friends", line: "Joined voice with friends" }]));
  const { LULA_TURN_KEY_ID: key, LULA_TURN_KEY_TOKEN: token } = process.env;
  if (!key || !token) {
    // On a developer's own machine, two local browsers can reach each other directly.
    if (process.env.NODE_ENV === "development" && process.env.LULA_VOICE_LOCAL === "1") return { success: true, data: { ice: [], relayOnly: false } };
    return no("Voice isn't set up yet. You can still use the set phrases.");
  }
  const r = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${encodeURIComponent(key)}/credentials/generate-ice-servers`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ ttl: 4 * 3600 }),
    cache: "no-store",
  }).catch(() => null);
  const body = r?.ok ? ((await r.json().catch(() => null)) as { iceServers?: RTCIceServer[] } | null) : null;
  if (!body?.iceServers?.length) return no("Voice didn't connect. Try again in a minute.");
  return { success: true, data: { ice: body.iceServers, relayOnly: true } };
}

const REASONS = { mean: "Being mean", private: "Asking for private information", unsafe: "Made them feel unsafe", other: "Something else" } as const;

export async function reportRoom(code: string, reason: keyof typeof REASONS, about: string, handle?: string): Promise<Result<null>> {
  const player = await getLulaPlayer();
  if (!player || typeof code !== "string" || !(await inRoom(code, player.memberId))) return no("We couldn't find that room. Please tell a grown-up you trust.");
  if (!(reason in REASONS)) return no("Pick what happened.");
  const db = createAdminClient();
  const { data: members } = await db.from("lula_room_members").select("member_id, handle").eq("code", code);
  // Two players can have the same name, so the account comes from the handle. `about` is a player name from our own lists, or "Everyone".
  const who = String(about).replace(/[^A-Za-z ]/g, "").slice(0, 40) || "Someone in the room";
  const { error } = await db.from("lula_reports").insert({ room_code: code, reporter_id: player.memberId, members: (members ?? []).map((m) => m.member_id), about: who, about_id: members?.find((m) => m.handle === handle)?.member_id ?? null, reason });
  if (error) return no("That didn't send. Please tell a grown-up you trust.");
  after(async () => {
    await logActivity(player.memberId, [{ kind: "friends", line: `Told us about a problem in a room: ${REASONS[reason].toLowerCase()}` }]);
    await tellParent(player.memberId, REASONS[reason]);
  });
  after(() =>
    alertStaff({ tag: "lula-report", subject: "LULA: a player reported someone in a room", heading: "A LULA player needs a grown-up to look at something.", summary: `They said: ${REASONS[reason]}.`, rows: [["About", who], ["Room", code]], adminPath: "/learning-network/lula", adminLabel: "Open it", todo: "Look at this today." })
  );
  return { success: true, data: null };
}
