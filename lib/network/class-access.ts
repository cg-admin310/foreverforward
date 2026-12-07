// Who may run a class, for code outside lib/actions/network/cohorts.ts (whose
// own check is private to that file). Same rule:
// - org admins (and Forever Forward staff) run every class in their org;
// - the offering's instructor runs every class of that offering;
// - a class's own instructor runs that class and nothing else.
// Server only.

import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { authorizeOrg } from "@/lib/network/access";
import type { NetCohort } from "@/lib/network/types";

export type TeachAccess = NonNullable<Awaited<ReturnType<typeof authorizeOrg>>>;

export interface ClassAccess {
  access: TeachAccess;
  db: AdminClient;
  cohort: NetCohort;
  offering: { id: string; course_id: string; instructor_id: string | null };
  /** The signed-in member's id. */
  me: string;
}

export async function classAccess(orgId: unknown, classId: unknown): Promise<ClassAccess | null> {
  if (typeof orgId !== "string" || !orgId || typeof classId !== "string" || !classId) return null;
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return null;
  const db = createAdminClient();
  const { data: cohort } = await db.from("net_cohorts").select("*").eq("id", classId).eq("org_id", orgId).maybeSingle();
  if (!cohort) return null;
  const { data: offering } = await db
    .from("net_offerings")
    .select("id, course_id, instructor_id")
    .eq("id", (cohort as NetCohort).offering_id)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!offering) return null;
  const me = access.viewer.member.id;
  const leads = access.isAdmin || offering.instructor_id === me;
  if (!leads && (cohort as NetCohort).instructor_id !== me) return null;
  return { access, db, cohort: cohort as NetCohort, offering, me };
}
