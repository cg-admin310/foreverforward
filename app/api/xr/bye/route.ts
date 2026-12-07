import { createAdminClient } from "@/lib/supabase/admin";
import { headsetFor, noStore, nowIso } from "@/lib/network/xr-server";

export const dynamic = "force-dynamic";

/**
 * POST /api/xr/bye (headset, Bearer token): the app is closing.
 * -> { ok: true }; 401 bad_token
 * A running job gets 10 s for its stopped result, then ends as interrupted.
 */
export async function POST(request: Request) {
  const db = createAdminClient();
  const device = await headsetFor(db, request);
  if (!device) return noStore({ error: "bad_token" }, 401);
  const at = nowIso();
  await db.from("net_xr_devices").update({ left_at: at, last_seen_at: at }).eq("id", device.id);
  return noStore({ ok: true });
}
