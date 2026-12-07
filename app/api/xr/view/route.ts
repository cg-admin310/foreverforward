import { createAdminClient } from "@/lib/supabase/admin";
import { XR_VIEW_MAX_BYTES } from "@/lib/network/xr";
import { XR_VIEW_BUCKET, headsetFor, noStore, nowIso, runningTurn } from "@/lib/network/xr-server";

export const dynamic = "force-dynamic";

/**
 * POST /api/xr/view (headset, Bearer token), body: one JPEG of the virtual lab (never the room)
 * -> 204; 409 not_watching; 400 not_a_jpeg; 413 too_large; 401 bad_token
 * Accepted only while the instructor is watching this headset. The picture
 * overwrites the last one and is removed when watching ends.
 */
export async function POST(request: Request) {
  const db = createAdminClient();
  const device = await headsetFor(db, request);
  if (!device) return noStore({ error: "bad_token" }, 401);

  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > XR_VIEW_MAX_BYTES) return noStore({ error: "too_large" }, 413);

  const t = await runningTurn(db, device.id);
  if (!t || !t.watch) return noStore({ error: "not_watching" }, 409);

  const body = Buffer.from(await request.arrayBuffer());
  if (body.length > XR_VIEW_MAX_BYTES) return noStore({ error: "too_large" }, 413);
  if (body.length < 4 || body[0] !== 0xff || body[1] !== 0xd8) return noStore({ error: "not_a_jpeg" }, 400);

  const { error } = await db.storage
    .from(XR_VIEW_BUCKET)
    .upload(`${device.id}.jpg`, body, { contentType: "image/jpeg", upsert: true, cacheControl: "0" });
  if (error) return noStore({ error: "server_error" }, 500);
  await db.from("net_xr_devices").update({ view_at: nowIso() }).eq("id", device.id);
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}
