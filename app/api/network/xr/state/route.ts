import type { NextRequest } from "next/server";
import { loadXrState, noStore, xrClassContext } from "@/lib/network/xr-server";

export const dynamic = "force-dynamic";

/**
 * GET /api/network/xr/state?org=<orgId>&class=<classId> (signed-in instructor)
 * Headsets and jobs for one class. The Headsets tab asks every 4 s while it's open (2 s while a job runs).
 * (A route rather than a server action so polling never queues behind the tab's buttons.)
 */
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const ctx = await xrClassContext(q.get("org"), q.get("class"));
  if (!ctx) return noStore({ error: "You don't have access to do that." }, 403);
  return noStore(
    await loadXrState(ctx.db, { cohortId: ctx.cohort.id, orgId: ctx.orgId, me: ctx.me, servesMinors: ctx.servesMinors })
  );
}
