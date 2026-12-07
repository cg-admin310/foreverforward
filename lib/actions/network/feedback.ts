"use server";

// What members tell us about a course: the optional end-of-course survey and
// "Was this clear?" under lessons and sections. Nothing here ever gates
// progress or a certificate. Comments are only taken from adults (18+);
// for anyone younger the comment is dropped here, on the server.

import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { getViewer, NOT_ALLOWED } from "@/lib/network/access";
import { ADULT_AGE, ageOn } from "@/lib/network/safety";
import { FEEDBACK_COMMENT_MAX, SURVEY_COMMENT_MAX, SURVEY_QUESTIONS } from "@/lib/network/learning-rules";
import type { ActionResult } from "@/lib/network/types";

const NOT_SAVED = { success: false as const, error: "That didn't save. Check your connection and try again." };

interface Owned {
  enrollmentId: string;
  offeringId: string;
  adult: boolean;
}

/**
 * The enrollment, if it belongs to the signed-in member (and they're still an
 * active member of its org), and whether they're an adult. With no birth date
 * on file, someone in an org that doesn't take minors is treated as an adult.
 */
async function ownEnrollment(db: AdminClient, enrollmentId: string): Promise<Owned | null> {
  const viewer = await getViewer();
  if (!viewer) return null;
  const { data: e } = await db
    .from("net_enrollments")
    .select("id, org_id, offering_id, member_id")
    .eq("id", enrollmentId)
    .maybeSingle();
  if (!e || e.member_id !== viewer.member.id) return null;
  const [{ data: org }, { data: membership }] = await Promise.all([
    db.from("net_orgs").select("serves_minors, status").eq("id", e.org_id).maybeSingle(),
    db
      .from("net_org_members")
      .select("status")
      .eq("org_id", e.org_id)
      .eq("member_id", viewer.member.id)
      .maybeSingle(),
  ]);
  if (!org || org.status !== "active") return null;
  if (!viewer.isStaff && membership?.status !== "active") return null;
  const dob = viewer.member.date_of_birth;
  const age = dob ? ageOn(dob) : null;
  const adult = dob ? age !== null && age >= ADULT_AGE : !org.serves_minors;
  return { enrollmentId: e.id as string, offeringId: e.offering_id as string, adult };
}

function cleanComment(text: string | null | undefined, max: number): string | null {
  const t = (text ?? "").trim().slice(0, max);
  return t.length ? t : null;
}

/**
 * The end-of-course survey: each question rated 1 to 5 (any can be left out)
 * and, for adults, a comment. One per enrollment; sending it again replaces it.
 */
export async function saveSurvey(
  enrollmentId: string,
  input: { ratings: Record<string, number>; comment?: string | null }
): Promise<ActionResult<{ savedAt: string }>> {
  const db = createAdminClient();
  const owned = await ownEnrollment(db, enrollmentId);
  if (!owned) return NOT_ALLOWED;

  const ratings: Record<string, number> = {};
  for (const q of SURVEY_QUESTIONS) {
    const v = input?.ratings?.[q.id];
    if (typeof v === "number" && Number.isInteger(v) && v >= 1 && v <= 5) ratings[q.id] = v;
  }
  const comment = owned.adult ? cleanComment(input?.comment, SURVEY_COMMENT_MAX) : null;
  if (Object.keys(ratings).length === 0 && !comment) {
    return { success: false, error: "Pick a rating for at least one question, or skip this." };
  }

  const savedAt = new Date().toISOString();
  const { error } = await db
    .from("net_surveys")
    .upsert({ enrollment_id: owned.enrollmentId, ratings, comment, created_at: savedAt }, { onConflict: "enrollment_id" });
  if (error) return NOT_SAVED;
  return { success: true, data: { savedAt } };
}

/**
 * "Was this clear?" for one lesson or section, when the course asks it. A
 * comment is kept only after "Not really", and only from adults. One answer
 * per step; answering again replaces it.
 */
export async function saveStepFeedback(
  enrollmentId: string,
  itemId: string,
  input: { clear: boolean; comment?: string | null }
): Promise<ActionResult> {
  const db = createAdminClient();
  const owned = await ownEnrollment(db, enrollmentId);
  if (!owned) return NOT_ALLOWED;

  const { data: offering } = await db.from("net_offerings").select("course_id").eq("id", owned.offeringId).maybeSingle();
  if (!offering) return NOT_ALLOWED;
  const [{ data: course }, { data: item }] = await Promise.all([
    db.from("net_courses").select("collect_step_feedback").eq("id", offering.course_id).maybeSingle(),
    db.from("net_course_items").select("id, kind, course_id").eq("id", itemId).maybeSingle(),
  ]);
  if (!course?.collect_step_feedback) return { success: false, error: "This course isn't asking for feedback." };
  if (!item || item.course_id !== offering.course_id || (item.kind !== "lesson" && item.kind !== "segment" && item.kind !== "interactive")) {
    return { success: false, error: "That step isn't in this course." };
  }

  const clear = input?.clear === true;
  const comment = !clear && owned.adult ? cleanComment(input?.comment, FEEDBACK_COMMENT_MAX) : null;
  const { error } = await db
    .from("net_step_feedback")
    .upsert(
      { enrollment_id: owned.enrollmentId, item_id: itemId, clear, comment, created_at: new Date().toISOString() },
      { onConflict: "enrollment_id,item_id" }
    );
  if (error) return NOT_SAVED;
  return { success: true };
}
