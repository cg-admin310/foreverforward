"use server";

import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeOrg, NOT_ALLOWED } from "@/lib/network/access";
import type { ActionResult } from "@/lib/network/types";

export interface OrgOverview {
  activeMembers: number;
  pendingMembers: number;
  offeredCourses: number;
  enrollments: number;
  completions: number;
  awaitingPayment: number;
  ownCourses: number;
  ownLessons: number;
}

export async function getOrgOverview(orgId: string): Promise<ActionResult<OrgOverview>> {
  if (!(await authorizeOrg(orgId, "teacher"))) return NOT_ALLOWED;
  const db = createAdminClient();
  const count = async (table: string, filter: Record<string, string>) => {
    let query = db.from(table).select("id", { count: "exact", head: true }).eq("org_id", orgId);
    for (const [column, value] of Object.entries(filter)) query = query.eq(column, value);
    const { count: n } = await query;
    return n ?? 0;
  };
  const [activeMembers, pendingMembers, offeredCourses, enrollments, completions, awaitingPayment, ownCourses, ownLessons] =
    await Promise.all([
      count("net_org_members", { status: "active" }),
      count("net_org_members", { status: "pending" }),
      count("net_offerings", { status: "active" }),
      count("net_enrollments", {}),
      count("net_enrollments", { status: "completed" }),
      count("net_enrollments", { access: "awaiting_payment" }),
      count("net_courses", {}),
      count("net_lessons", {}),
    ]);
  return {
    success: true,
    data: { activeMembers, pendingMembers, offeredCourses, enrollments, completions, awaitingPayment, ownCourses, ownLessons },
  };
}
