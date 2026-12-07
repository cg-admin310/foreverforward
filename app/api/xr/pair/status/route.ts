import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { noStore, nowIso, secondsSince, type XrDeviceRow } from "@/lib/network/xr-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/xr/pair/status?device=<deviceId> (headset, no sign-in)
 * -> { status: "pending" } | { status: "paired", token, expiresInSeconds }
 *    404 unknown_device, 410 code_expired
 * The token is handed over here until the headset first uses it (then only its hash is left).
 */
export async function GET(request: NextRequest) {
  const deviceId = request.nextUrl.searchParams.get("device") ?? "";
  if (!deviceId) return noStore({ error: "unknown_device" }, 404);
  const db = createAdminClient();
  const { data } = await db.from("net_xr_devices").select("*").eq("id", deviceId).maybeSingle();
  const d = data as XrDeviceRow | null;
  if (!d) return noStore({ error: "unknown_device" }, 404);

  if (!d.token_hash) {
    if (secondsSince(d.code_expires_at) > 0) return noStore({ error: "code_expired" }, 410);
    return noStore({ status: "pending" });
  }
  // Paired, but the token was already collected and used: this headset has to pair again.
  if (!d.token_pickup) return noStore({ error: "unknown_device" }, 404);

  await db.from("net_xr_devices").update({ last_seen_at: nowIso() }).eq("id", d.id);
  const left = Math.max(0, Math.round(-secondsSince(d.token_expires_at)));
  return noStore({ status: "paired", token: d.token_pickup, expiresInSeconds: left });
}
