import "server-only";
// When each kid last got points for a class, a tutoring session or a book
// report. Those count as looking after their planet, on the day they happened.

import type { createAdminClient } from "@/lib/supabase/admin";

export async function lastCredited(db: ReturnType<typeof createAdminClient>, ids: string[]): Promise<(id: string) => number> {
  // Picks up anything new first, so a parent sees it before their kid next signs in.
  const rows = await Promise.all(
    ids.map(async (id) => {
      await db.rpc("lula_credit_sync", { p_member: id });
      const { data } = await db.from("lula_credits").select("at").eq("member_id", id).order("at", { ascending: false }).limit(1).maybeSingle();
      return [id, data ? Math.min(Date.parse(data.at), Date.now()) : 0] as const;
    })
  );
  const last = new Map(rows);
  return (id) => last.get(id) ?? 0;
}
