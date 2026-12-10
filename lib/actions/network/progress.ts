"use server";

// Progress views (lib/network/progress.ts does the reading):
// - a class's roll-up and one learner's record, for the people who run that
//   class (lib/network/class-access.ts: its instructor, the offering's
//   instructor, org admins, Forever Forward staff);
// - a learner's own record, for that learner only.
// Every one is scoped to the org and checked before anything is read.

import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeOrg, NOT_ALLOWED } from "@/lib/network/access";
import { classAccess } from "@/lib/network/class-access";
import { loadProgress, type ClassRollup, type ProgressBundle, type ProgressRecord } from "@/lib/network/progress";
import type { ActionResult } from "@/lib/network/types";

export interface ClassProgress {
  rollup: ClassRollup;
  hasPretest: boolean;
  hasPosttest: boolean;
  generatedAt: string;
}

/** The class's numbers together, for its Overview. */
export async function getClassProgress(orgId: string, classId: string): Promise<ActionResult<ClassProgress>> {
  const ctx = await classAccess(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  try {
    const bundle = await loadProgress(ctx.db, { org: ctx.access.org, courseId: ctx.offering.course_id, cohortId: classId });
    if (!bundle) return { success: false, error: "Course not found." };
    return {
      success: true,
      data: {
        rollup: bundle.rollup,
        hasPretest: bundle.hasPretest,
        hasPosttest: bundle.hasPosttest,
        generatedAt: bundle.generatedAt,
      },
    };
  } catch {
    return { success: false, error: "Couldn't load the class's progress. Try again in a minute." };
  }
}

export interface LearnerRecord extends Omit<ProgressBundle, "records" | "rollup"> {
  record: ProgressRecord;
}

function single(bundle: ProgressBundle | null, enrollmentId: string): LearnerRecord | null {
  const record = bundle?.records.find((r) => r.enrollmentId === enrollmentId);
  if (!bundle || !record) return null;
  return {
    orgName: bundle.orgName,
    course: bundle.course,
    className: bundle.className,
    timezone: bundle.timezone,
    hasPretest: bundle.hasPretest,
    hasPosttest: bundle.hasPosttest,
    hasFinal: bundle.hasFinal,
    generatedAt: bundle.generatedAt,
    record,
  };
}

/** One learner's progress record, for the people who run their class. */
export async function getLearnerRecord(orgId: string, classId: string, enrollmentId: string): Promise<ActionResult<LearnerRecord>> {
  const ctx = await classAccess(orgId, classId);
  if (!ctx || typeof enrollmentId !== "string" || !enrollmentId) return NOT_ALLOWED;
  try {
    // The whole class is read so attendance counts the class's held sessions; only this learner's record leaves.
    const bundle = await loadProgress(ctx.db, { org: ctx.access.org, courseId: ctx.offering.course_id, cohortId: classId });
    const data = single(bundle, enrollmentId);
    return data ? { success: true, data } : NOT_ALLOWED;
  } catch {
    return { success: false, error: "Couldn't load their progress. Try again in a minute." };
  }
}

/** The signed-in member's own progress in one of their enrollments. */
export async function getMyProgress(orgId: string, enrollmentId: string): Promise<ActionResult<LearnerRecord>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access || typeof enrollmentId !== "string" || !enrollmentId) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: enrollment } = await db
    .from("net_enrollments")
    .select("id, offering_id")
    .eq("id", enrollmentId)
    .eq("org_id", orgId)
    .eq("member_id", access.viewer.member.id)
    .maybeSingle();
  if (!enrollment) return NOT_ALLOWED;
  const { data: offering } = await db
    .from("net_offerings")
    .select("course_id")
    .eq("id", enrollment.offering_id as string)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!offering) return NOT_ALLOWED;
  try {
    const bundle = await loadProgress(db, { org: access.org, courseId: offering.course_id as string, enrollmentIds: [enrollmentId] });
    const data = single(bundle, enrollmentId);
    if (!data) return NOT_ALLOWED;
    // Their own page shows their own name in full.
    const full = access.viewer.member.full_name?.trim();
    return { success: true, data: full ? { ...data, record: { ...data.record, name: full } } : data };
  } catch {
    return { success: false, error: "Couldn't load your progress. Try again in a minute." };
  }
}
