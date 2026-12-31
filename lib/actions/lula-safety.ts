"use server";

// Staff side of rooms: what players reported.

import { revalidatePath } from "next/cache";
import { getLulaReviewer } from "@/lib/lula/reviewer";
import { createAdminClient } from "@/lib/supabase/admin";

type Result = { success: true } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });

export interface RoomReport {
  id: string;
  room: string;
  about: string;
  /** The account it's about, when they picked one player in a room. */
  aboutWho: string | null;
  reason: "mean" | "private" | "unsafe" | "other";
  by: string;
  inRoom: string[];
  at: string;
  handled: boolean;
  /** What friends typed, when the report was about messages. */
  words: { by: string; body: string; at: string }[];
}

export async function loadReports(): Promise<RoomReport[]> {
  if (!(await getLulaReviewer())) return [];
  const db = createAdminClient();
  const { data } = await db.from("lula_reports").select("*").order("created_at", { ascending: false }).limit(50);
  const rows = data ?? [];
  const ids = [...new Set(rows.flatMap((r) => [r.reporter_id as string | null, r.about_id as string | null, ...((r.members ?? []) as string[])]).filter((x): x is string => !!x))];
  const { data: people } = ids.length ? await db.from("members").select("id, full_name").in("id", ids) : { data: [] };
  const names = new Map((people ?? []).map((m) => [m.id as string, (m.full_name as string | null)?.trim() || "No name yet"]));
  const name = (id: string | null) => (id && names.get(id)) || "Someone who left";
  return rows.map((r) => ({ id: r.id, room: r.room_code, about: r.about, aboutWho: r.about_id ? name(r.about_id) : null, reason: r.reason, by: name(r.reporter_id), inRoom: ((r.members ?? []) as string[]).map(name), at: r.created_at, handled: !!r.handled_at, words: ((r.words ?? []) as { by: string; body: string; at: string }[]).map((w) => ({ ...w, by: name(w.by) })) }));
}

export async function handleReport(id: string): Promise<Result> {
  if (!(await getLulaReviewer())) return no("Only Forever Forward staff can do that.");
  const { error } = await createAdminClient().from("lula_reports").update({ handled_at: new Date().toISOString() }).eq("id", id);
  revalidatePath("/learning-network/lula");
  return error ? no("That didn't save.") : { success: true };
}
