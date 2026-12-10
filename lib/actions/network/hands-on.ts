"use server";

// The hands-on check: in the last session the instructor watches each
// learner do the course's short list of tasks (net_courses.hands_on_check)
// and marks each one Passed or Not yet. A learner passed the check when every
// task is passed; the certificate and the verify page say so, with the first
// name of the instructor who confirmed it.
//
// Who: the people who run the class (lib/network/class-access.ts: its
// instructor, the offering's instructor, org admins). Marks are kept in
// net_hands_on_checks (migration 031), one row per learner per task.

import { revalidatePath } from "next/cache";
import { NOT_ALLOWED } from "@/lib/network/access";
import { classAccess } from "@/lib/network/class-access";
import { orgPath } from "@/lib/network/constants";
import { handsOnCheckOf, handsOnMarks } from "@/lib/network/evidence";
import { isMissing } from "@/lib/network/missing";
import type { ActionResult, HandsOnCheck } from "@/lib/network/types";

export interface HandsOnMark {
  passed: boolean;
  /** First name of who marked it. */
  by: string | null;
  at: string;
}

export interface HandsOnLearner {
  enrollmentId: string;
  name: string;
  /** Task key -> the latest mark. */
  marks: Record<string, HandsOnMark>;
  /** Every task passed. */
  passed: boolean;
}

export interface HandsOnData {
  check: HandsOnCheck;
  learners: HandsOnLearner[];
  /** False until migration 031 is applied: marks can't be saved yet. */
  ready: boolean;
}

const firstName = (full: string | null | undefined) => (full ?? "").trim().split(/\s+/)[0] || null;

/** The class's hands-on check, or null data when its course has none. */
export async function getHandsOnCheck(orgId: string, classId: string): Promise<ActionResult<HandsOnData | null>> {
  const ctx = await classAccess(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const { db } = ctx;
  const { data: course, error: courseError } = await db
    .from("net_courses")
    .select("hands_on_check")
    .eq("id", ctx.offering.course_id)
    .maybeSingle();
  if (courseError) return { success: true, data: null }; // no column before migration 031
  const check = handsOnCheckOf((course as { hands_on_check?: unknown } | null)?.hands_on_check);
  if (!check) return { success: true, data: null };

  const { data: enrollments } = await db
    .from("net_enrollments")
    .select("id, member_id, created_at")
    .eq("cohort_id", classId)
    .eq("org_id", orgId)
    .order("created_at");
  const list = (enrollments ?? []) as { id: string; member_id: string }[];
  const probe = await db.from("net_hands_on_checks").select("id").limit(1);
  const ready = !isMissing(probe.error);
  const marks = ready ? await handsOnMarks(db, list.map((e) => e.id)) : new Map();
  const memberIds = [
    ...new Set([
      ...list.map((e) => e.member_id),
      ...[...marks.values()].flatMap((m) => [...m.values()].map((x) => x.checkedBy).filter((x): x is string => !!x)),
    ]),
  ];
  const { data: people } = memberIds.length
    ? await db.from("members").select("id, full_name").in("id", memberIds)
    : { data: [] as { id: string; full_name: string | null }[] };
  const nameOf = new Map(((people ?? []) as { id: string; full_name: string | null }[]).map((p) => [p.id, p.full_name]));

  const learners: HandsOnLearner[] = list.map((e) => {
    const mine = marks.get(e.id);
    const out: Record<string, HandsOnMark> = {};
    for (const t of check.tasks) {
      const m = mine?.get(t.key);
      if (m) out[t.key] = { passed: m.passed, by: m.checkedBy ? firstName(nameOf.get(m.checkedBy)) : null, at: m.checkedAt };
    }
    return {
      enrollmentId: e.id,
      name: nameOf.get(e.member_id)?.trim() || "Learner",
      marks: out,
      passed: check.tasks.every((t) => out[t.key]?.passed),
    };
  });
  return { success: true, data: { check, learners, ready } };
}

/** Marks one task for one learner in the class: passed, or not yet. */
export async function setHandsOnTask(
  orgId: string,
  classId: string,
  enrollmentId: string,
  taskKey: string,
  passed: boolean
): Promise<ActionResult<HandsOnMark>> {
  const ctx = await classAccess(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const { db } = ctx;
  if (typeof enrollmentId !== "string" || !enrollmentId || typeof taskKey !== "string" || !taskKey) return NOT_ALLOWED;
  const { data: course } = await db.from("net_courses").select("hands_on_check").eq("id", ctx.offering.course_id).maybeSingle();
  const check = handsOnCheckOf((course as { hands_on_check?: unknown } | null)?.hands_on_check);
  if (!check || !check.tasks.some((t) => t.key === taskKey)) {
    return { success: false, error: "That task isn't part of this course's hands-on check." };
  }
  const { data: enrollment } = await db
    .from("net_enrollments")
    .select("id")
    .eq("id", enrollmentId)
    .eq("cohort_id", classId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!enrollment) return { success: false, error: "That learner isn't in this class." };

  const at = new Date().toISOString();
  const { error } = await db.from("net_hands_on_checks").upsert(
    {
      org_id: orgId,
      cohort_id: classId,
      enrollment_id: enrollmentId,
      task_key: taskKey,
      passed: !!passed,
      checked_by: ctx.me,
      checked_at: at,
    },
    { onConflict: "enrollment_id,task_key" }
  );
  if (isMissing(error)) return { success: false, error: "The hands-on check isn't set up in the database yet. Apply migration 031 first." };
  if (error) return { success: false, error: "That didn't save. Check your connection and try again." };
  const { data: me } = await db.from("members").select("full_name").eq("id", ctx.me).maybeSingle();
  revalidatePath(orgPath(ctx.access.org.slug, `manage/courses/${ctx.offering.course_id}/classes/${classId}`));
  return { success: true, data: { passed: !!passed, by: firstName(me?.full_name as string | null | undefined), at } };
}
