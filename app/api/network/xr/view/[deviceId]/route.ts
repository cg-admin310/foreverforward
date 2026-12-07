import type { NextRequest } from "next/server";
import { XR_VIEW_BUCKET, noStore, nowIso, secondsSince, xrClassContext } from "@/lib/network/xr-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/network/xr/view/<deviceId>?org=<orgId>&class=<classId> (signed-in instructor)
 * The latest picture of the virtual lab from a headset being watched, as image/jpeg,
 * with X-Frame-Age (seconds). 404 when there's nothing to show yet.
 * Each ask keeps watching alive; when the page stops asking, watching ends by itself.
 */
export async function GET(request: NextRequest, { params }: { params: Promise<{ deviceId: string }> }) {
  const { deviceId } = await params;
  const q = request.nextUrl.searchParams;
  const ctx = await xrClassContext(q.get("org"), q.get("class"));
  if (!ctx) return noStore({ error: "You don't have access to do that." }, 403);
  const { db } = ctx;

  const { data: turn } = await db
    .from("net_xr_turns")
    .select("id")
    .eq("device_id", deviceId)
    .eq("cohort_id", ctx.cohort.id)
    .eq("status", "in_progress")
    .eq("watch", true)
    .maybeSingle();
  if (!turn) return noStore({ error: "no_view" }, 404);
  await db.from("net_xr_turns").update({ view_fetched_at: nowIso() }).eq("id", turn.id);

  const { data: device } = await db.from("net_xr_devices").select("view_at").eq("id", deviceId).maybeSingle();
  if (!device?.view_at) return noStore({ error: "no_view" }, 404);
  const { data: file } = await db.storage.from(XR_VIEW_BUCKET).download(`${deviceId}.jpg`);
  if (!file) return noStore({ error: "no_view" }, 404);

  return new Response(Buffer.from(await file.arrayBuffer()), {
    status: 200,
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "no-store",
      "X-Frame-Age": String(Math.round(secondsSince(device.view_at))),
    },
  });
}
