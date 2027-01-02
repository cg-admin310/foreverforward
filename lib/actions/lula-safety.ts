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
  /** "worry": nobody reported it. The site noticed words that sound like someone may be hurting. */
  reason: "mean" | "private" | "unsafe" | "other" | "worry";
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
  // The ones nobody has handled come first, so an old one can't fall off the end of the list.
  const { data, error } = await db.from("lula_reports").select("*").order("handled_at", { ascending: true, nullsFirst: true }).order("created_at", { ascending: false }).limit(50);
  // A report is about a child's safety. If the list can't be read, say so loudly (the staff error page)
  // instead of showing a desk with no reports on it. A database without the table yet just has none.
  if (error && !["42P01", "PGRST205"].includes(error.code)) throw new Error(`LULA reports didn't load: ${error.message}`);
  const rows = data ?? [];
  const ids = [...new Set(rows.flatMap((r) => [r.reporter_id as string | null, r.about_id as string | null, ...((r.members ?? []) as string[])]).filter((x): x is string => !!x))];
  const { data: people } = ids.length ? await db.from("members").select("id, full_name").in("id", ids) : { data: [] };
  const names = new Map((people ?? []).map((m) => [m.id as string, (m.full_name as string | null)?.trim() || "No name yet"]));
  const name = (id: string | null) => (id && names.get(id)) || "Someone who left";
  return rows.map((r) => ({ id: r.id, room: r.room_code, about: r.about, aboutWho: r.about_id ? name(r.about_id) : null, reason: r.reason, by: name(r.reporter_id), inRoom: ((r.members ?? []) as string[]).map(name), at: r.created_at, handled: !!r.handled_at, words: ((r.words ?? []) as { by: string; body: string; at: string }[]).map((w) => ({ ...w, by: name(w.by) })) }));
}

export async function handleReport(id: string): Promise<Result> {
  if (!(await getLulaReviewer())) return no("Only Forever Forward staff can do that.");
  const { data, error } = await createAdminClient().from("lula_reports").update({ handled_at: new Date().toISOString() }).eq("id", id).select("id");
  revalidatePath("/learning-network/lula");
  if (error) return no("That didn't save.");
  return data?.length ? { success: true } : no("That report isn't there any more. Load the page again.");
}
