"use server";

// Staff side of LULA's off switches for typing, voice and real-life prizes.

import { revalidatePath } from "next/cache";
import { OPENABLE, type Openable } from "@/lib/lula/open-names";
import { getLulaReviewer } from "@/lib/lula/reviewer";
import { createAdminClient } from "@/lib/supabase/admin";

type Result = { success: true } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });

export interface OpenRow {
  what: Openable;
  open: boolean;
  at: string | null;
  by: string;
}
/** Null rows when the table isn't there yet. `canOpen`: only a super admin may open one. Any reviewer may close. */
export async function loadOpen(): Promise<{ rows: OpenRow[] | null; canOpen: boolean }> {
  const staff = await getLulaReviewer();
  if (!staff) return { rows: null, canOpen: false };
  const { data, error } = await createAdminClient().from("lula_open").select("what, is_open, changed_at, changed_by");
  return { rows: error ? null : (data ?? []).map((r) => ({ what: r.what as Openable, open: r.is_open, at: r.changed_at, by: r.changed_by })), canOpen: staff.role === "super_admin" };
}

export async function setOpen(what: Openable, open: boolean): Promise<Result> {
  const staff = await getLulaReviewer();
  if (!staff) return no("Only Forever Forward staff can do that.");
  if (typeof open !== "boolean" || !OPENABLE.some((o) => o.id === what)) return no("That didn't save. Try again.");
  if (open && staff.role !== "super_admin") return no("Only a super admin can open this. You can close it any time.");
  const { data, error } = await createAdminClient().from("lula_open").update({ is_open: open, changed_at: new Date().toISOString(), changed_by: staff.full_name || staff.email }).eq("what", what).select("what").maybeSingle();
  if (error || !data) return no("That didn't save, so nothing changed. Try again.");
  revalidatePath("/lula", "layout");
  revalidatePath("/learning-network/lula", "layout");
  return { success: true };
}
