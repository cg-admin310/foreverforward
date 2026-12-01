"use server";

// Outcomes for grant reports. The numbers come from lib/network/outcomes-core.ts
// (one SQL function behind every page, CSV and PDF); these actions decide who
// may see which view:
// - an organization's own view (admins of that org, and Forever Forward
//   staff): its learners' names in the follow-up list and CSV, and adult
//   survey comments;
// - the network view (staff only): counts and averages, nobody named, no
//   comments.
// Also here: 30/90-day follow-up forms (org admins) and the step feedback
// report with its per-course switch (staff).

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeOrg, authorizeStaff, NOT_ALLOWED } from "@/lib/network/access";
import {
  EMPTY_STATS,
  cleanFilters,
  completedLearnerPage,
  computeOutcomes,
  outcomeComments,
  outcomeFilterOptions,
  outcomesBreakdown,
  type BreakdownStats,
  type FilterOptions,
  type FollowupAnswers,
  type OutcomeFilters,
  type OutcomesReport,
} from "@/lib/network/outcomes-core";
import { NETWORK_BASE } from "@/lib/network/constants";
import { fetchIn } from "@/lib/network/reporting";
import type { ActionResult } from "@/lib/network/types";

const failed = (err: unknown, fallback: string) => ({
  success: false as const,
  error: err instanceof Error ? err.message : fallback,
});

/* --------------------------------------------------------------------------
 * Network view (Forever Forward staff)
 * ------------------------------------------------------------------------ */

/** Kept for the per-org and per-course tables on the staff page. */
export type OutcomeStats = BreakdownStats;

export interface OrgOutcome {
  id: string;
  name: string;
  isHost: boolean;
  paused: boolean;
  stats: OutcomeStats;
  courses: { offeringId: string; title: string; stats: OutcomeStats }[];
}

export interface CourseOutcome {
  courseId: string;
  title: string;
  ownerName: string | null;
  /** How many organizations offer it. */
  orgCount: number;
  stats: OutcomeStats;
}

export interface NetworkOutcomes {
  filters: OutcomeFilters;
  report: OutcomesReport;
  total: OutcomeStats;
  orgs: OrgOutcome[];
  courses: CourseOutcome[];
  options: FilterOptions;
}

export async function getNetworkOutcomes(input?: OutcomeFilters): Promise<ActionResult<NetworkOutcomes>> {
  if (!(await authorizeStaff())) return NOT_ALLOWED;
  const db = createAdminClient();
  const filters = cleanFilters(input);

  try {
    const [report, breakdown, options, orgsRes, offeringsRes] = await Promise.all([
      computeOutcomes(db, filters),
      outcomesBreakdown(db, filters),
      outcomeFilterOptions(db, { orgId: filters.orgId, courseId: filters.courseId, staff: true }),
      db.from("net_orgs").select("id, name, is_host, status"),
      db.from("net_offerings").select("id, org_id, course_id").limit(5000),
    ]);
    const orgs = (orgsRes.data ?? []) as { id: string; name: string; is_host: boolean; status: string }[];
    const offerings = (offeringsRes.data ?? []) as { id: string; org_id: string; course_id: string }[];
    const courseIds = [...new Set(offerings.map((o) => o.course_id))];
    const courseRows = await fetchIn<{ id: string; org_id: string; title: string }>(courseIds, (chunk, from, to) =>
      db.from("net_courses").select("id, org_id, title").in("id", chunk).order("id").range(from, to)
    );
    const courseById = new Map(courseRows.map((c) => [c.id, c]));
    const orgName = new Map(orgs.map((o) => [o.id, o.name]));

    const statsFor = (grp: string, match: (r: (typeof breakdown)[number]) => boolean) =>
      breakdown.find((r) => r.grp === grp && match(r))?.stats ?? EMPTY_STATS;

    // With a filter, only the orgs, offerings and courses it touches are listed.
    const filtered = !!(filters.orgId || filters.courseId || filters.offeringId || filters.cohortId);
    const visibleOffering = (o: { id: string; org_id: string; course_id: string }) =>
      (!filters.orgId || o.org_id === filters.orgId) &&
      (!filters.courseId || o.course_id === filters.courseId) &&
      (!filters.offeringId || o.id === filters.offeringId) &&
      (!filtered || breakdown.some((r) => r.grp === "offering" && r.offeringId === o.id));
    const byEnrollments = (a: { title: string; stats: OutcomeStats }, b: { title: string; stats: OutcomeStats }) =>
      b.stats.inReport - a.stats.inReport || a.title.localeCompare(b.title);

    const orgRows: OrgOutcome[] = orgs
      .filter((o) => !filtered || breakdown.some((r) => r.grp === "org" && r.orgId === o.id))
      .map((o) => ({
        id: o.id,
        name: o.name,
        isHost: o.is_host,
        paused: o.status !== "active",
        stats: statsFor("org", (r) => r.orgId === o.id),
        courses: offerings
          .filter((off) => off.org_id === o.id && visibleOffering(off))
          .map((off) => ({
            offeringId: off.id,
            title: courseById.get(off.course_id)?.title ?? "Untitled course",
            stats: statsFor("offering", (r) => r.offeringId === off.id),
          }))
          .sort(byEnrollments),
      }))
      .sort((a, b) => Number(b.isHost) - Number(a.isHost) || a.name.localeCompare(b.name));

    const orgCount = new Map<string, number>();
    offerings.filter(visibleOffering).forEach((o) => orgCount.set(o.course_id, (orgCount.get(o.course_id) ?? 0) + 1));
    const courseRowsOut: CourseOutcome[] = [...orgCount.keys()]
      .map((courseId) => {
        const c = courseById.get(courseId);
        return {
          courseId,
          title: c?.title ?? "Untitled course",
          ownerName: c ? orgName.get(c.org_id) ?? null : null,
          orgCount: orgCount.get(courseId) ?? 0,
          stats: statsFor("course", (r) => r.courseId === courseId),
        };
      })
      .sort(byEnrollments);

    return {
      success: true,
      data: {
        filters,
        report,
        total: statsFor("total", () => true),
        orgs: orgRows,
        courses: courseRowsOut,
        options,
      },
    };
  } catch (err) {
    return failed(err, "Could not load outcomes.");
  }
}

/* --------------------------------------------------------------------------
 * An organization's own view (its admins, and staff)
 * ------------------------------------------------------------------------ */

export interface OrgOutcomes {
  filters: OutcomeFilters;
  report: OutcomesReport;
  /** Survey comments from adult learners only. Never names anyone. */
  comments: { courseTitle: string; comment: string; createdAt: string }[];
  options: FilterOptions;
  collectsDemographics: boolean;
}

export async function getOrgOutcomes(orgId: string, input?: OutcomeFilters): Promise<ActionResult<OrgOutcomes>> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  // The org is always this one, whatever was asked for.
  const filters = cleanFilters({ ...input, orgId: access.org.id });
  try {
    const [report, comments, options] = await Promise.all([
      computeOutcomes(db, filters),
      outcomeComments(db, { ...filters, orgId: access.org.id }),
      outcomeFilterOptions(db, { orgId: access.org.id, courseId: filters.courseId, staff: false }),
    ]);
    return {
      success: true,
      data: { filters, report, comments, options, collectsDemographics: !!access.org.collect_demographics },
    };
  } catch (err) {
    return failed(err, "Could not load outcomes.");
  }
}

/* --------------------------------------------------------------------------
 * Follow-ups at 30 and 90 days
 * ------------------------------------------------------------------------ */

export interface FollowupLearner {
  enrollmentId: string;
  name: string;
  courseTitle: string;
  className: string | null;
  completedAt: string | null;
  /** 18 or older with a birth date on file. Everyone else is treated as a minor: fill from program records only. */
  adult: boolean;
  fu30: FollowupAnswers | null;
  fu90: FollowupAnswers | null;
  /** Finished at least 30 / 90 days ago. */
  due30: boolean;
  due90: boolean;
  /** Notes are shown on the form only, never in the CSV or PDF. */
  note30: string | null;
  note90: string | null;
}

export interface FollowupPage {
  rows: FollowupLearner[];
  total: number;
  page: number;
  pageSize: number;
}

const FOLLOWUP_PAGE = 25;
const DAY_MS = 24 * 60 * 60 * 1000;

export async function listFollowups(
  orgId: string,
  input?: OutcomeFilters,
  page = 0
): Promise<ActionResult<FollowupPage>> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const filters = cleanFilters({ ...input, orgId: access.org.id });
  const pageNo = Number.isInteger(page) && page >= 0 && page < 10_000 ? page : 0;
  try {
    const { rows, total } = await completedLearnerPage(db, filters, pageNo, FOLLOWUP_PAGE);
    const ids = rows.map((r) => r.enrollment_id);
    const [members, courses, classes, notes] = await Promise.all([
      rows.length
        ? db.from("members").select("id, full_name").in("id", [...new Set(rows.map((r) => r.member_id))])
        : { data: [] },
      rows.length ? db.from("net_courses").select("id, title").in("id", [...new Set(rows.map((r) => r.course_id))]) : { data: [] },
      rows.some((r) => r.cohort_id)
        ? db
            .from("net_cohorts")
            .select("id, name")
            .in("id", [...new Set(rows.map((r) => r.cohort_id).filter((x): x is string => !!x))])
        : { data: [] },
      ids.length ? db.from("net_followups").select("enrollment_id, checkpoint, note").in("enrollment_id", ids) : { data: [] },
    ]);
    const nameById = new Map(((members.data ?? []) as { id: string; full_name: string | null }[]).map((m) => [m.id, m.full_name]));
    const titleById = new Map(((courses.data ?? []) as { id: string; title: string }[]).map((c) => [c.id, c.title]));
    const classById = new Map(((classes.data ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]));
    const noteFor = new Map(
      ((notes.data ?? []) as { enrollment_id: string; checkpoint: number; note: string | null }[]).map((n) => [
        `${n.enrollment_id}:${n.checkpoint}`,
        n.note,
      ])
    );
    const now = Date.now();
    return {
      success: true,
      data: {
        page: pageNo,
        pageSize: FOLLOWUP_PAGE,
        total,
        rows: rows.map((r) => ({
          enrollmentId: r.enrollment_id,
          name: nameById.get(r.member_id) || "Member",
          courseTitle: titleById.get(r.course_id) ?? "Course",
          className: r.cohort_id ? classById.get(r.cohort_id) ?? null : null,
          completedAt: r.completed_at,
          adult: r.is_adult,
          fu30: r.fu30,
          fu90: r.fu90,
          due30: !!r.completed_at && now - new Date(r.completed_at).getTime() >= 30 * DAY_MS,
          due90: !!r.completed_at && now - new Date(r.completed_at).getTime() >= 90 * DAY_MS,
          note30: noteFor.get(`${r.enrollment_id}:30`) ?? null,
          note90: noteFor.get(`${r.enrollment_id}:90`) ?? null,
        })),
      },
    };
  } catch (err) {
    return failed(err, "Could not load follow-ups.");
  }
}

export interface FollowupInput {
  enrollmentId: string;
  checkpoint: 30 | 90;
  inTraining: boolean | null;
  credential: string;
  employedIt: boolean | null;
  inSchool: boolean | null;
  note: string;
}

const triState = (v: unknown): boolean | null => (v === true ? true : v === false ? false : null);

/** Saves (or replaces) one learner's 30 or 90 day follow-up. Org admins only. */
export async function saveFollowup(orgId: string, input: FollowupInput): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  if (input?.checkpoint !== 30 && input?.checkpoint !== 90) return { success: false, error: "Pick 30 or 90 days." };
  const db = createAdminClient();
  const { data: enrollment } = await db
    .from("net_enrollments")
    .select("id, org_id, status")
    .eq("id", String(input.enrollmentId ?? ""))
    .maybeSingle();
  if (!enrollment || enrollment.org_id !== access.org.id) return { success: false, error: "That learner isn't in your organization." };
  if (enrollment.status !== "completed") return { success: false, error: "Follow-ups are for learners who finished." };

  const { error } = await db.from("net_followups").upsert(
    {
      enrollment_id: enrollment.id,
      checkpoint: input.checkpoint,
      in_training: triState(input.inTraining),
      credential: String(input.credential ?? "").trim().slice(0, 200) || null,
      employed_it: triState(input.employedIt),
      in_school: triState(input.inSchool),
      note: String(input.note ?? "").trim().slice(0, 1000) || null,
      recorded_by: access.viewer.member.id,
      recorded_at: new Date().toISOString(),
    },
    { onConflict: "enrollment_id,checkpoint" }
  );
  if (error) return { success: false, error: error.message };
  revalidatePath(`${NETWORK_BASE}/${access.org.slug}/manage/outcomes`);
  return { success: true };
}

/* --------------------------------------------------------------------------
 * Step feedback (staff): "Was this step clear?"
 * ------------------------------------------------------------------------ */

export interface StepFeedbackRow {
  itemId: string;
  title: string;
  chapter: string | null;
  /** Null when the step has since been removed. */
  position: number | null;
  answers: number;
  clear: number;
  /** 0 to 100. */
  clearShare: number;
  /** From learners who were 18 or older when they wrote them. */
  comments: { clear: boolean; comment: string; createdAt: string }[];
}

export interface StepFeedbackCourse {
  courseId: string;
  title: string;
  ownerName: string | null;
  collecting: boolean;
  answers: number;
  steps: StepFeedbackRow[];
}

export async function getStepFeedbackReport(): Promise<ActionResult<StepFeedbackCourse[]>> {
  if (!(await authorizeStaff())) return NOT_ALLOWED;
  const db = createAdminClient();
  try {
    const [report, comments, coursesRes] = await Promise.all([
      db.rpc("net_step_feedback_report", { p_course: null }),
      db.rpc("net_step_feedback_comments", { p_course: null, p_limit: 1000 }),
      db.from("net_courses").select("id, org_id, title, status, collect_step_feedback").neq("status", "archived").order("title"),
    ]);
    if (report.error) throw new Error(report.error.message);
    if (comments.error) throw new Error(comments.error.message);
    const counts = (report.data ?? []) as { course_id: string; item_id: string; answers: number; clear: number }[];
    const notes = (comments.data ?? []) as { course_id: string; item_id: string; clear: boolean; comment: string; created_at: string }[];
    const courses = (coursesRes.data ?? []) as { id: string; org_id: string; title: string; collect_step_feedback?: boolean }[];

    const itemIds = [...new Set(counts.map((c) => c.item_id))];
    const [itemsRes, orgsRes] = await Promise.all([
      fetchIn<{ id: string; title: string; position: number; module_id: string | null; lesson_id: string | null }>(
        itemIds,
        (chunk, from, to) =>
          db
            .from("net_course_items")
            .select("id, title, position, module_id, lesson_id")
            .in("id", chunk)
            .order("id")
            .range(from, to)
      ),
      db.from("net_orgs").select("id, name"),
    ]);
    const items = itemsRes;
    const moduleIds = [...new Set(items.map((i) => i.module_id).filter((x): x is string => !!x))];
    const lessonIds = [...new Set(items.filter((i) => !i.title && i.lesson_id).map((i) => i.lesson_id as string))];
    const [modules, lessons] = await Promise.all([
      fetchIn<{ id: string; title: string }>(moduleIds, (chunk, from, to) =>
        db.from("net_course_modules").select("id, title").in("id", chunk).order("id").range(from, to)
      ),
      fetchIn<{ id: string; title: string }>(lessonIds, (chunk, from, to) =>
        db.from("net_lessons").select("id, title").in("id", chunk).order("id").range(from, to)
      ),
    ]);
    const itemById = new Map(items.map((i) => [i.id, i]));
    const moduleTitle = new Map(modules.map((m) => [m.id, m.title]));
    const lessonTitle = new Map(lessons.map((m) => [m.id, m.title]));
    const orgName = new Map(((orgsRes.data ?? []) as { id: string; name: string }[]).map((o) => [o.id, o.name]));

    const out: StepFeedbackCourse[] = courses
      .map((c) => {
        const steps: StepFeedbackRow[] = counts
          .filter((r) => r.course_id === c.id)
          .map((r) => {
            const item = itemById.get(r.item_id);
            const answers = Number(r.answers) || 0;
            const clear = Number(r.clear) || 0;
            return {
              itemId: r.item_id,
              title: item ? item.title || (item.lesson_id ? lessonTitle.get(item.lesson_id) ?? "Lesson" : "Step") : "A step that was removed",
              chapter: item?.module_id ? moduleTitle.get(item.module_id) ?? null : null,
              position: item ? item.position : null,
              answers,
              clear,
              clearShare: answers ? (clear / answers) * 100 : 0,
              comments: notes
                .filter((n) => n.course_id === c.id && n.item_id === r.item_id)
                .slice(0, 20)
                .map((n) => ({ clear: n.clear, comment: n.comment, createdAt: n.created_at })),
            };
          })
          // Worst first; ties go to the step more people answered.
          .sort((a, b) => a.clearShare - b.clearShare || b.answers - a.answers);
        return {
          courseId: c.id,
          title: c.title,
          ownerName: orgName.get(c.org_id) ?? null,
          collecting: !!c.collect_step_feedback,
          answers: steps.reduce((sum, s) => sum + s.answers, 0),
          steps,
        };
      })
      .sort((a, b) => Number(b.collecting) - Number(a.collecting) || b.answers - a.answers || a.title.localeCompare(b.title));
    return { success: true, data: out };
  } catch (err) {
    return failed(err, "Could not load step feedback.");
  }
}

/** Turns "Was this step clear?" on or off for one course (pilots). Staff only. */
export async function setCourseStepFeedback(courseId: string, enabled: boolean): Promise<ActionResult> {
  if (!(await authorizeStaff())) return NOT_ALLOWED;
  const db = createAdminClient();
  const { error } = await db
    .from("net_courses")
    .update({ collect_step_feedback: enabled === true })
    .eq("id", String(courseId ?? ""));
  if (error) return { success: false, error: error.message };
  revalidatePath("/learning-network/feedback");
  revalidatePath(NETWORK_BASE, "layout");
  return { success: true };
}
