"use server";

// Manage > Classes: every class the signed-in person runs, across courses.
// Admins and staff see every class; an instructor sees the classes they teach
// and every class of a course they lead.

import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeOrg, NOT_ALLOWED } from "@/lib/network/access";
import { isMissing } from "@/lib/network/missing";
import type { ActionResult, CohortStatus } from "@/lib/network/types";

export interface MyClass {
  id: string;
  name: string;
  status: CohortStatus;
  startsOn: string | null;
  endsOn: string | null;
  isTest: boolean;
  courseId: string;
  courseTitle: string;
  offeringId: string;
  instructorName: string | null;
  learners: number;
}

export interface MyCourse {
  offeringId: string;
  courseId: string;
  title: string;
}

export async function listMyClasses(orgId: string): Promise<ActionResult<{ classes: MyClass[]; courses: MyCourse[] }>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const me = access.viewer.member.id;

  const { data: offs } = await db.from("net_offerings").select("id, course_id, instructor_id, status").eq("org_id", orgId);
  const offerings = (offs ?? []) as { id: string; course_id: string; instructor_id: string | null; status: string }[];
  if (offerings.length === 0) return { success: true, data: { classes: [], courses: [] } };
  const { data: courseRows } = await db
    .from("net_courses")
    .select("id, title")
    .in("id", [...new Set(offerings.map((o) => o.course_id))]);
  const titles = new Map(((courseRows ?? []) as { id: string; title: string }[]).map((c) => [c.id, c.title]));

  const first = await db
    .from("net_cohorts")
    .select("id, offering_id, name, status, starts_on, ends_on, instructor_id, is_test")
    .eq("org_id", orgId);
  let rows: unknown[] | null = first.data;
  if (isMissing(first.error)) {
    ({ data: rows } = await db
      .from("net_cohorts")
      .select("id, offering_id, name, status, starts_on, ends_on, instructor_id")
      .eq("org_id", orgId));
  }
  const cohorts = (rows ?? []) as {
    id: string;
    offering_id: string;
    name: string;
    status: CohortStatus;
    starts_on: string | null;
    ends_on: string | null;
    instructor_id: string | null;
    is_test?: boolean;
  }[];

  const offeringById = new Map(offerings.map((o) => [o.id, o]));
  const mine = cohorts.filter((c) => {
    if (access.isAdmin) return true;
    const o = offeringById.get(c.offering_id);
    return c.instructor_id === me || o?.instructor_id === me;
  });

  const counts = new Map<string, number>();
  if (mine.length) {
    const { data: enr } = await db
      .from("net_enrollments")
      .select("cohort_id")
      .in(
        "cohort_id",
        mine.map((c) => c.id)
      );
    for (const e of (enr ?? []) as { cohort_id: string }[]) counts.set(e.cohort_id, (counts.get(e.cohort_id) ?? 0) + 1);
  }
  const instructorIds = [...new Set(mine.map((c) => c.instructor_id).filter((x): x is string => !!x))];
  const { data: people } = instructorIds.length
    ? await db.from("members").select("id, full_name, email").in("id", instructorIds)
    : { data: [] as { id: string; full_name: string | null; email: string }[] };
  const names = new Map(
    ((people ?? []) as { id: string; full_name: string | null; email: string }[]).map((p) => [p.id, p.full_name || p.email])
  );

  const order: Record<CohortStatus, number> = { active: 0, planned: 1, closed: 2 };
  const classes: MyClass[] = mine
    .flatMap((c) => {
      const o = offeringById.get(c.offering_id);
      if (!o) return [];
      return [
        {
          id: c.id,
          name: c.name,
          status: c.status,
          startsOn: c.starts_on,
          endsOn: c.ends_on,
          isTest: !!c.is_test,
          courseId: o.course_id,
          courseTitle: titles.get(o.course_id) ?? "Course",
          offeringId: o.id,
          instructorName: c.instructor_id ? names.get(c.instructor_id) ?? null : null,
          learners: counts.get(c.id) ?? 0,
        },
      ];
    })
    .sort(
      (a, b) =>
        order[a.status] - order[b.status] ||
        (a.startsOn ?? "9999").localeCompare(b.startsOn ?? "9999") ||
        a.name.localeCompare(b.name)
    );

  // Courses the caller can start a class in: every active offering for admins; their own for instructors
  // (instructors can also start their own class in any course, as on Manage > Courses).
  const courses: MyCourse[] = offerings
    .filter((o) => o.status === "active")
    .map((o) => ({ offeringId: o.id, courseId: o.course_id, title: titles.get(o.course_id) ?? "Course" }))
    .sort((a, b) => a.title.localeCompare(b.title));

  return { success: true, data: { classes, courses } };
}
