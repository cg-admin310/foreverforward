"use server";

// Games kids make: sending one in, the arcade that plays the approved ones,
// and the staff side that plays and approves them.

import { logActivity } from "@/lib/lula/activity";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { getLulaReviewer } from "@/lib/lula/reviewer";
import { createAdminClient } from "@/lib/supabase/admin";
import { alertStaff } from "@/lib/email/notify";
import { PASS, passedMaker } from "@/lib/lula/base";
import { playerName } from "@/lib/lula/catalog";
import { CONTACT } from "@/lib/lula/contact";
import { cleanGame, problems, type ArcadeGame, type GameData } from "@/lib/lula/maker";
import { getLulaPlayer } from "@/lib/lula/server";

type Result = { success: true } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });
const CARD = "id, title, how, credit";
const Id = z.uuid();

/** Empty (not an error) before migration 034 is applied. */
export async function arcadeGames(): Promise<ArcadeGame[]> {
  const { data } = await createAdminClient().from("lula_games").select(CARD).eq("status", "approved").order("reviewed_at", { ascending: false }).limit(60);
  return (data ?? []) as ArcadeGame[];
}
export async function arcadeGame(id: string): Promise<GameData | null> {
  if (!Id.safeParse(id).success) return null;
  const db = createAdminClient();
  const { data } = await db.from("lula_games").select("data").eq("id", id).eq("status", "approved").maybeSingle();
  if (!data) return null;
  after(async () => void (await db.rpc("lula_game_played", { p_id: id })));
  return cleanGame(data.data);
}

export interface MyGame extends ArcadeGame {
  status: "review" | "approved" | "changes";
  note: string | null;
  plays: number;
  /** The game itself, so fixing it starts from what they sent. */
  data: GameData | null;
}
/** `ready` says what's still needed before they can send one in. */
export async function myGames(): Promise<{ ready: "yes" | "account" | "off" | "course"; games: MyGame[] }> {
  const player = await getLulaPlayer();
  if (!player?.isMember) return { ready: "account", games: [] };
  const { data } = await createAdminClient().from("lula_games").select(`${CARD}, status, note, plays, data`).eq("member_id", player.memberId).neq("status", "removed").order("created_at", { ascending: false }).limit(30);
  return { ready: !player.canSend ? "off" : player.save && passedMaker(player.save) ? "yes" : "course", games: (data ?? []).map((g) => ({ ...g, data: cleanGame(g.data) })) as MyGame[] };
}

const words = (max: number, min: number, need: string) =>
  z.string().trim().min(min, need).max(max).refine((s) => !CONTACT.test(s), "Leave out links, phone numbers, emails and account names.");
const Send = z.object({ title: words(40, 2, "Give your game a name."), how: words(140, 0, ""), data: z.unknown(), replace: Id.nullable() });

export async function submitGame(input: unknown): Promise<Result> {
  const player = await getLulaPlayer();
  if (!player?.isMember) return no("You need a LULA account to send a game in. You can still build and play it here.");
  if (!player.canSend) return no("Sending in games is switched off for you. Your parent or guardian can switch it on.");
  if (!player.save || !passedMaker(player.save)) return no(`Pass the Make a Game course first: ${PASS} out of 100 on the last check. You can take it again any time.`);
  const r = Send.safeParse(input);
  if (!r.success) return no(r.error.issues[0]?.message ?? "Check your game and try again.");
  const data = cleanGame(r.data.data);
  if (!data) return no("Something's off with that game. Reload the page and try again.");
  const [wrong] = problems(data);
  if (wrong) return no(wrong);
  const db = createAdminClient();
  const { count } = await db.from("lula_games").select("id", { count: "exact", head: true }).eq("member_id", player.memberId).eq("status", "review");
  if (!r.data.replace && (count ?? 0) >= 3) return no("You have three games waiting already. We'll get to them soon.");
  const row = { title: r.data.title, how: r.data.how, credit: playerName(player.save.name), data, status: "review", note: null, reviewed_by: null, reviewed_at: null };
  const { data: saved, error } = r.data.replace
    ? await db.from("lula_games").update(row).eq("id", r.data.replace).eq("member_id", player.memberId).neq("status", "removed").select("id")
    : await db.from("lula_games").insert({ ...row, member_id: player.memberId }).select("id");
  if (error || !saved?.length) return no("That didn't send. Try again.");
  after(() => logActivity(player.memberId, [{ kind: "make", line: `Sent in a game they made: ${row.title}` }]));
  after(() =>
    alertStaff({ tag: "lula-game", subject: `LULA game to play: ${row.title}`, heading: "A player sent in a game.", summary: `${row.credit} made "${row.title}". Play it before kids do.`, rows: [["How to play", row.how]], adminPath: "/learning-network/lula", adminLabel: "Play and review it", todo: "Approve it, or send it back with a note." })
  );
  revalidatePath("/lula", "layout");
  return { success: true };
}

/* Staff */

export interface ReviewGame extends MyGame {
  data: GameData;
}
export async function loadGameReview(): Promise<ReviewGame[]> {
  if (!(await getLulaReviewer())) return [];
  const { data, error } = await createAdminClient().from("lula_games").select(`${CARD}, status, note, plays, data`).neq("status", "removed").order("created_at", { ascending: false }).limit(100);
  // A failed read must not look like "no games to check". A table that isn't set up yet is not a failure.
  if (error && !["42P01", "PGRST205"].includes(error.code)) throw new Error(`LULA kid-made games didn't load: ${error.message}`);
  return (data ?? []).flatMap((g) => {
    const clean = cleanGame(g.data);
    return clean ? [{ ...(g as unknown as MyGame), data: clean }] : [];
  });
}
export async function reviewGame(id: string, status: "approved" | "changes" | "removed", note: string): Promise<Result> {
  const staff = await getLulaReviewer();
  if (!staff) return no("Only Forever Forward staff can do that.");
  if (!Id.safeParse(id).success || !["approved", "changes", "removed"].includes(status)) return no("That didn't save.");
  const say = String(note).trim().slice(0, 300);
  if (status === "changes" && !say) return no("Tell them what to change.");
  const { data: done, error } = await createAdminClient().from("lula_games").update({ status, note: say || null, reviewed_by: staff.id, reviewed_at: new Date().toISOString() }).eq("id", id).select("member_id, title").maybeSingle();
  if (done) after(() => logActivity(done.member_id, [{ kind: "make", line: status === "approved" ? `Their game ${done.title} went into the arcade` : status === "changes" ? `Their game ${done.title} came back with a note` : `Their game ${done.title} was taken down` }]));
  revalidatePath("/lula", "layout");
  revalidatePath("/learning-network/lula");
  return error ? no("That didn't save.") : { success: true };
}
