import { createAdminClient } from "@/lib/supabase/admin";
import { XR_CODE_CAP, XR_LIMITS } from "@/lib/network/xr";
import { isoIn, newCode, newDeviceId, noStore, nowIso, requesterHash } from "@/lib/network/xr-server";

export const dynamic = "force-dynamic";

/**
 * POST /api/xr/pair/start (headset, no sign-in)
 * -> { deviceId, code, expiresInSeconds }
 * The headset shows the code; an instructor types it on the class's Headsets tab.
 * The only open endpoint, so new codes are capped per address and old ones cleared.
 */
export async function POST(request: Request) {
  const db = createAdminClient();
  const who = requesterHash(request);

  // Codes nobody typed in time.
  await db.from("net_xr_devices").delete().is("token_hash", null).lt("code_expires_at", nowIso());

  const { count } = await db
    .from("net_xr_devices")
    .select("id", { count: "exact", head: true })
    .eq("requester_hash", who)
    .gt("created_at", new Date(Date.now() - XR_LIMITS.code * 1000).toISOString());
  if ((count ?? 0) >= XR_CODE_CAP) return noStore({ error: "too_many_codes" }, 429);

  // A code is unique while it's waiting; on the rare clash, draw again.
  for (let attempt = 0; attempt < 5; attempt++) {
    const deviceId = newDeviceId();
    const code = newCode();
    const { error } = await db.from("net_xr_devices").insert({
      id: deviceId,
      code,
      code_expires_at: isoIn(XR_LIMITS.code),
      requester_hash: who,
    });
    if (!error) return noStore({ deviceId, code, expiresInSeconds: XR_LIMITS.code });
    if (error.code !== "23505") return noStore({ error: "server_error" }, 500);
  }
  return noStore({ error: "server_error" }, 500);
}
