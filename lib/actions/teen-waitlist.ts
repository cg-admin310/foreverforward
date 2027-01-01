"use server";

import { revalidatePath } from "next/cache";
import { getStaffUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { TEEN_ASKED_LOG, TEEN_TOLD, TEEN_TOLD_LOG, TEEN_WAITING } from "@/lib/teen-waitlist";

export interface TeenWaitlistRow {
  id: string;
  email: string;
  /** When they asked. Null if we only know they're on the list. */
  asked: string | null;
  told: string | null;
}
export type TeenWaitlist = { waiting: TeenWaitlistRow[]; told: TeenWaitlistRow[] };
type Result<T = void> = { success: true; data: T } | { success: false; error: string };

const ROLES = ["super_admin", "case_worker"];
const NOT_ALLOWED = "Your account can't open this list.";

/** Everyone waiting, longest first, then everyone already told. Unsubscribed people aren't on it. */
export async function listTeenWaitlist(): Promise<Result<TeenWaitlist>> {
  const staff = await getStaffUser();
  if (!ROLES.includes(staff.role)) return { success: false, error: NOT_ALLOWED };
  const db = createAdminClient();
  const [people, log] = await Promise.all([
    db
      .from("newsletter_subscribers")
      .select("id, email, source, interests, created_at")
      .eq("is_active", true)
      .overlaps("interests", [TEEN_WAITING, TEEN_TOLD]),
    db
      .from("activities")
      .select("activity_type, metadata, created_at")
      .in("activity_type", [TEEN_ASKED_LOG, TEEN_TOLD_LOG])
      .order("created_at", { ascending: true }),
  ]);
  if (people.error || log.error) {
    console.error("Loading the teen waiting list failed:", people.error ?? log.error);
    return { success: false, error: "The list didn't load. Refresh the page to try again." };
  }

  // Oldest first, so the newest date wins.
  const asked = new Map<string, string>();
  const told = new Map<string, string>();
  for (const a of log.data ?? []) {
    const ids = (a.metadata as { subscriber_ids?: string[] } | null)?.subscriber_ids ?? [];
    for (const id of ids) (a.activity_type === TEEN_TOLD_LOG ? told : asked).set(id, a.created_at);
  }

  const out: TeenWaitlist = { waiting: [], told: [] };
  for (const p of people.data ?? []) {
    const row = {
      id: p.id as string,
      email: p.email as string,
      asked: asked.get(p.id) ?? (p.source === TEEN_WAITING ? p.created_at : null),
      told: told.get(p.id) ?? null,
    };
    (p.interests?.includes(TEEN_WAITING) ? out.waiting : out.told).push(row);
  }
  // No date means they asked before we kept dates, so they go first.
  out.waiting.sort((a, b) => (a.asked ?? "").localeCompare(b.asked ?? ""));
  out.told.sort((a, b) => (b.told ?? "").localeCompare(a.told ?? ""));
  return { success: true, data: out };
}

/** Moves people to "told", or back in line. Sends nothing. */
export async function setTeenTold(ids: string[], told: boolean): Promise<Result> {
  const staff = await getStaffUser();
  if (!ROLES.includes(staff.role)) return { success: false, error: NOT_ALLOWED };
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 1000) return { success: false, error: "Pick at least one parent." };

  const [from, to] = told ? [TEEN_WAITING, TEEN_TOLD] : [TEEN_TOLD, TEEN_WAITING];
  const db = createAdminClient();
  const moved: string[] = [];
  let failed = 0;
  for (const id of ids) {
    const { data: p, error } = await db.from("newsletter_subscribers").select("interests").eq("id", id).maybeSingle();
    if (error) failed++;
    if (!p?.interests?.includes(from)) continue;
    const interests = [...(p.interests as string[]).filter((i) => i !== from && i !== to), to];
    const { error: saveError } = await db.from("newsletter_subscribers").update({ interests }).eq("id", id);
    if (saveError) failed++;
    else moved.push(id);
  }
  if (told && moved.length) {
    // One line for the whole group, so it doesn't fill the dashboard.
    const { error } = await db.from("activities").insert({
      activity_type: TEEN_TOLD_LOG,
      description: `Told ${moved.length === 1 ? "1 parent" : `${moved.length} parents`} about a teen class`,
      metadata: { subscriber_ids: moved },
      performed_by: staff.id,
    });
    if (error) console.error("Logging the teen waiting list failed:", error);
  }
  revalidatePath("/teen-waitlist");
  return failed ? { success: false, error: `${failed} didn't save. Try those again.` } : { success: true, data: undefined };
}
