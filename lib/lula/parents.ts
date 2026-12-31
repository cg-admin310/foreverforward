import "server-only";
// Writing to a kid's parent or guardian.

import { deliver } from "@/lib/email/notify";
import { educatorNote, kidReported } from "@/lib/email/lula";
import { createAdminClient } from "@/lib/supabase/admin";
import { otherParents } from "./adults";

export async function parentOf(kidId: string) {
  const { data } = await createAdminClient().from("lula_kids").select("kid:members!inner(full_name), parent:lula_parents!inner(verified_email, verified_at, member:members!inner(full_name))").eq("kid_id", kidId).maybeSingle();
  const p = data?.parent as unknown as { verified_email: string; verified_at: string | null; member: { full_name: string | null } } | null;
  if (!p?.verified_at || !p.verified_email) return null;
  return { email: p.verified_email, name: p.member.full_name ?? "", kid: (data!.kid as unknown as { full_name: string | null }).full_name?.trim().split(/\s+/)[0] || "Your kid" };
}

/** The parent who made the account, and any other parent or guardian we've talked with. */
async function everyParent(kidId: string) {
  const p = await parentOf(kidId);
  return p ? [p, ...(await otherParents(createAdminClient(), kidId)).map((o) => ({ ...o, kid: p.kid }))] : [];
}

/** Their kid told us about a problem in a room. */
export async function tellParent(kidId: string, what: string): Promise<void> {
  for (const p of await everyParent(kidId)) await deliver(p.email, kidReported({ ...p, what }), { tag: "lula-report-parent" });
}
export async function sendNoteHome(kidId: string, from: string, body: string): Promise<void> {
  for (const p of await everyParent(kidId)) await deliver(p.email, educatorNote({ ...p, from, body }), { tag: "lula-note" });
}
