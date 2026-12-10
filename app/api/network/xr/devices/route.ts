import type { NextRequest } from "next/server";
import { loadOrgDevices, noStore, xrOrgContext } from "@/lib/network/xr-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/network/xr/devices?org=<orgId> (signed-in admin or instructor)
 * The org's headsets and who has each one, and whether the viewer may remove (un-pair) one
 * (org admins only). The org's Headsets page asks every few seconds.
 */
export async function GET(request: NextRequest) {
  const ctx = await xrOrgContext(request.nextUrl.searchParams.get("org"));
  if (!ctx) return noStore({ error: "You don't have access to do that." }, 403);
  return noStore({ devices: await loadOrgDevices(ctx.db, ctx.orgId), canRemove: ctx.isAdmin });
}
