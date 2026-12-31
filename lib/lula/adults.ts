import "server-only";
// The other grown-ups a kid's parent invited. The parent who made the account is
// on lula_kids itself.

import type { AdminClient } from "@/lib/supabase/admin";

export type Can = "see" | "manage";

/** Kids another parent shared with this adult. Empty until migration 047 has run. */
export async function sharedKids(db: AdminClient, adultId: string): Promise<{ kid: string; can: Can }[]> {
  const { data } = await db.from("lula_kid_adults").select("kid_id, can").eq("adult_id", adultId).eq("status", "yes").order("created_at");
  return (data ?? []).map((r) => ({ kid: r.kid_id as string, can: r.can as Can }));
}

/** Only the ones this adult may change things for. That takes our talk with them too. */
export async function managedKids(db: AdminClient, adultId: string, talked: boolean): Promise<string[]> {
  return talked ? (await sharedKids(db, adultId)).filter((k) => k.can === "manage").map((k) => k.kid) : [];
}

/** Where to write to a kid's other parents or guardians. */
export async function otherParents(db: AdminClient, kidId: string): Promise<{ email: string; name: string }[]> {
  const { data: rows } = await db.from("lula_kid_adults").select("adult_id").eq("kid_id", kidId).eq("status", "yes").eq("can", "manage");
  if (!rows?.length) return [];
  const { data } = await db.from("lula_parents").select("verified_email, member:members!inner(full_name)").in("member_id", rows.map((r) => r.adult_id as string)).not("verified_at", "is", null).not("checked_at", "is", null);
  return (data ?? []).filter((p) => p.verified_email).map((p) => ({ email: p.verified_email as string, name: (p.member as unknown as { full_name: string | null }).full_name ?? "" }));
}
