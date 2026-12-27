"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { testsProblem } from "@/lib/lula/course-tests";
import { isLulaOrg } from "@/lib/lula/school";
import { authorizeOrg, NOT_ALLOWED } from "@/lib/network/access";
import { orgPath } from "@/lib/network/constants";
import {
  uniqueCourseSlug,
  writeCourse,
  writeLesson,
  writeNewCourse,
  writeOffering,
  type CourseSaveInput,
  type LessonInput,
  type OfferingInput,
  type WriteCtx,
} from "@/lib/network/course-write";
import type {
  ActionResult,
  CourseStatus,
  NetCourse,
  NetCourseItem,
  NetLesson,
  NetOffering,
  NetQuestion,
} from "@/lib/network/types";

function ctxOf(orgId: string, access: { org: { is_host: boolean }; viewer: { member: { id: string } } }): WriteCtx {
  return { orgId, isHost: access.org.is_host, memberId: access.viewer.member.id };
}

/* --------------------------------------------------------------------------
 * Questions (shared by lesson quizzes and course tests)
 * ------------------------------------------------------------------------ */




/* --------------------------------------------------------------------------
 * Lesson library
 * ------------------------------------------------------------------------ */

export interface LessonRow {
  id: string;
  title: string;
  topic: string;
  summary: string | null;
  estMinutes: number | null;
  status: string;
  isShared: boolean;
  owned: boolean;
  ownerName: string | null;
  questionCount: number;
  usedIn: number;
}

async function lessonsFor(db: AdminClient, orgId: string): Promise<LessonRow[]> {
  const { data } = await db
    .from("net_lessons")
    .select("id, org_id, title, topic, summary, est_minutes, status, is_shared")
    .or(`org_id.eq.${orgId},and(is_shared.eq.true,status.eq.published)`)
    .order("topic")
    .order("title");
  const lessons = (data ?? []) as {
    id: string;
    org_id: string;
    title: string;
    topic: string;
    summary: string | null;
    est_minutes: number | null;
    status: string;
    is_shared: boolean;
  }[];
  if (lessons.length === 0) return [];
  const ids = lessons.map((l) => l.id);
  const foreign = [...new Set(lessons.filter((l) => l.org_id !== orgId).map((l) => l.org_id))];
  const [{ data: qs }, { data: items }, { data: owners }] = await Promise.all([
    db.from("net_questions").select("lesson_id").in("lesson_id", ids),
    db.from("net_course_items").select("lesson_id").in("lesson_id", ids),
    foreign.length
      ? db.from("net_orgs").select("id, name").in("id", foreign)
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);
  const tally = (rows: { lesson_id: string }[] | null) => {
    const map = new Map<string, number>();
    (rows ?? []).forEach((r) => map.set(r.lesson_id, (map.get(r.lesson_id) ?? 0) + 1));
    return map;
  };
  const qCount = tally(qs as { lesson_id: string }[] | null);
  const used = tally(items as { lesson_id: string }[] | null);
  const ownerName = new Map(((owners ?? []) as { id: string; name: string }[]).map((o) => [o.id, o.name]));
  return lessons.map((l) => ({
    id: l.id,
    title: l.title,
    topic: l.topic,
    summary: l.summary,
    estMinutes: l.est_minutes,
    status: l.status,
    isShared: l.is_shared,
    owned: l.org_id === orgId,
    ownerName: l.org_id === orgId ? null : ownerName.get(l.org_id) ?? null,
    questionCount: qCount.get(l.id) ?? 0,
    usedIn: used.get(l.id) ?? 0,
  }));
}

export async function listLessons(orgId: string): Promise<ActionResult<LessonRow[]>> {
  if (!(await authorizeOrg(orgId, "teacher"))) return NOT_ALLOWED;
  return { success: true, data: await lessonsFor(createAdminClient(), orgId) };
}

export interface LessonDetail {
  lesson: NetLesson;
  questions: NetQuestion[];
  owned: boolean;
  canShare: boolean;
}

export async function getLesson(orgId: string, lessonId: string): Promise<ActionResult<LessonDetail>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: lesson } = await db.from("net_lessons").select("*").eq("id", lessonId).maybeSingle();
  const l = lesson as NetLesson | null;
  if (!l || (l.org_id !== orgId && !(l.is_shared && l.status === "published"))) {
    return { success: false, error: "Lesson not found." };
  }
  const { data: questions } = await db
    .from("net_questions")
    .select("*")
    .eq("lesson_id", lessonId)
    .order("position");
  return {
    success: true,
    data: {
      lesson: { ...l, key_points: Array.isArray(l.key_points) ? l.key_points : [] },
      questions: (questions ?? []) as NetQuestion[],
      owned: l.org_id === orgId,
      canShare: access.org.is_host,
    },
  };
}


export async function saveLesson(orgId: string, input: LessonInput): Promise<ActionResult<{ id: string }>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const res = await writeLesson(createAdminClient(), ctxOf(orgId, access), input);
  if (res.success) revalidatePath(orgPath(access.org.slug, "manage"), "layout");
  return res;
}

export async function deleteLesson(orgId: string, lessonId: string): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: lesson } = await db.from("net_lessons").select("org_id").eq("id", lessonId).maybeSingle();
  if (!lesson || lesson.org_id !== orgId) return NOT_ALLOWED;
  const { count } = await db
    .from("net_course_items")
    .select("id", { count: "exact", head: true })
    .eq("lesson_id", lessonId);
  if ((count ?? 0) > 0) {
    return {
      success: false,
      error: `This lesson is used in ${count} course step${count === 1 ? "" : "s"}. Remove it from those courses first.`,
    };
  }
  await db.from("net_lessons").delete().eq("id", lessonId);
  revalidatePath(orgPath(access.org.slug, "manage"), "layout");
  return { success: true };
}

/* --------------------------------------------------------------------------
 * Courses
 * ------------------------------------------------------------------------ */


export async function createCourse(
  orgId: string,
  input: { title: string; audience?: string; summary?: string }
): Promise<ActionResult<{ id: string }>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const res = await writeNewCourse(createAdminClient(), ctxOf(orgId, access), input);
  if (res.success) revalidatePath(orgPath(access.org.slug, "manage"), "layout");
  return res;
}

export interface BuilderItem extends NetCourseItem {
  lesson: { title: string; topic: string; summary: string | null; owned: boolean; questionCount: number } | null;
}

export interface BuilderData {
  course: NetCourse;
  items: BuilderItem[];
  tests: Record<"pretest" | "posttest" | "final", NetQuestion[]>;
  library: LessonRow[];
  offering: NetOffering | null;
  enrolledCount: number;
  canShare: boolean;
  isAdmin: boolean;
  isSignature: boolean;
  /** This organization's sponsors, for sponsor pages. */
  sponsors: { id: string; name: string; logo_url: string | null; primary_color: string }[];
  /** Which sponsor each sponsor page (by slot) shows. */
  slotSponsors: Record<number, string>;
}

export async function getCourseBuilder(orgId: string, courseId: string): Promise<ActionResult<BuilderData>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: course } = await db.from("net_courses").select("*").eq("id", courseId).maybeSingle();
  if (!course || course.org_id !== orgId) return { success: false, error: "Course not found." };

  const [{ data: items }, { data: questions }, { data: offering }, library, { data: sponsors }, { data: slots }] = await Promise.all([
    db.from("net_course_items").select("*").eq("course_id", courseId).order("position"),
    db.from("net_questions").select("*").eq("course_id", courseId).order("position"),
    db.from("net_offerings").select("*").eq("course_id", courseId).eq("org_id", orgId).maybeSingle(),
    lessonsFor(db, orgId),
    db.from("net_sponsors").select("id, name, logo_url, primary_color").eq("org_id", orgId).order("name"),
    db.from("net_course_sponsors").select("slot, sponsor_id").eq("course_id", courseId),
  ]);
  const libraryById = new Map(library.map((l) => [l.id, l]));
  let enrolledCount = 0;
  if (offering) {
    const { count } = await db
      .from("net_enrollments")
      .select("id", { count: "exact", head: true })
      .eq("offering_id", offering.id);
    enrolledCount = count ?? 0;
  }
  const qs = (questions ?? []) as NetQuestion[];
  return {
    success: true,
    data: {
      course: course as NetCourse,
      items: ((items ?? []) as NetCourseItem[]).map((it) => {
        const l = it.lesson_id ? libraryById.get(it.lesson_id) : undefined;
        return {
          ...it,
          lesson: l
            ? { title: l.title, topic: l.topic, summary: l.summary, owned: l.owned, questionCount: l.questionCount }
            : null,
        };
      }),
      tests: {
        pretest: qs.filter((q) => q.kind === "pretest"),
        posttest: qs.filter((q) => q.kind === "posttest"),
        final: qs.filter((q) => q.kind === "final"),
      },
      library,
      offering: (offering as NetOffering) ?? null,
      enrolledCount,
      canShare: access.org.is_host,
      isAdmin: access.isAdmin,
      isSignature: (course as NetCourse).tier === "signature",
      sponsors: (sponsors ?? []) as BuilderData["sponsors"],
      slotSponsors: Object.fromEntries(((slots ?? []) as { slot: number; sponsor_id: string }[]).map((r) => [r.slot, r.sponsor_id])),
    },
  };
}


export async function saveCourse(
  orgId: string,
  courseId: string,
  input: CourseSaveInput
): Promise<ActionResult<{ itemIds: string[] }>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  if (isLulaOrg(access.org.slug) && input.status === "published") {
    const filled = (k: "pretest" | "posttest") => (input.tests[k] ?? []).filter((q) => q.prompt?.trim()).length;
    const bad = testsProblem(filled("pretest"), filled("posttest"));
    if (bad) return { success: false, error: bad };
  }
  const res = await writeCourse(createAdminClient(), ctxOf(orgId, access), courseId, input);
  if (res.success) revalidatePath(orgPath(access.org.slug), "layout");
  return res;
}


/** Copies a course (your own, or one shared with the network) into your org as a draft. */
export async function duplicateCourse(orgId: string, courseId: string): Promise<ActionResult<{ id: string }>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: source } = await db.from("net_courses").select("*").eq("id", courseId).maybeSingle();
  const src = source as NetCourse | null;
  if (!src || (src.org_id !== orgId && !(src.is_shared && src.status === "published"))) {
    return { success: false, error: "Course not found." };
  }
  if (src.tier === "signature") {
    return {
      success: false,
      error: "Forever Forward signature courses can be offered to your members, but not copied.",
    };
  }
  const title = `${src.title} (copy)`;
  const { data: copy, error } = await db
    .from("net_courses")
    .insert({
      org_id: orgId,
      title,
      slug: await uniqueCourseSlug(db, orgId, title),
      summary: src.summary,
      audience: src.audience,
      cover_image_url: src.cover_image_url,
      est_minutes: src.est_minutes,
      pass_threshold: src.pass_threshold,
      created_by: access.viewer.member.id,
    })
    .select("id")
    .single();
  if (error || !copy) return { success: false, error: error?.message ?? "Could not copy the course." };

  const [{ data: items }, { data: questions }] = await Promise.all([
    db.from("net_course_items").select("*").eq("course_id", courseId).order("position"),
    db.from("net_questions").select("*").eq("course_id", courseId).order("position"),
  ]);
  if (items?.length) {
    await db.from("net_course_items").insert(
      // Sponsor pages belong to the original course's sponsors, so they aren't copied.
      (items as NetCourseItem[]).filter((it) => it.kind === "segment" || it.kind === "lesson").map((it, position) => ({
        course_id: copy.id,
        position,
        kind: it.kind,
        title: it.title,
        body: it.body,
        lesson_id: it.lesson_id,
      }))
    );
  }
  if (questions?.length) {
    await db.from("net_questions").insert(
      (questions as NetQuestion[]).map((q) => ({
        kind: q.kind,
        course_id: copy.id,
        position: q.position,
        prompt: q.prompt,
        options: q.options,
        correct_index: q.correct_index,
        explanation: q.explanation,
      }))
    );
  }
  revalidatePath(orgPath(access.org.slug, "manage"), "layout");
  return { success: true, data: { id: copy.id } };
}

export async function deleteCourse(orgId: string, courseId: string): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: course } = await db.from("net_courses").select("org_id").eq("id", courseId).maybeSingle();
  if (!course || course.org_id !== orgId) return NOT_ALLOWED;
  const { data: offerings } = await db.from("net_offerings").select("id").eq("course_id", courseId);
  const offeringIds = ((offerings ?? []) as { id: string }[]).map((o) => o.id);
  if (offeringIds.length) {
    const { count } = await db
      .from("net_enrollments")
      .select("id", { count: "exact", head: true })
      .in("offering_id", offeringIds);
    if ((count ?? 0) > 0) {
      return {
        success: false,
        error: "Members are enrolled in this course. Archive it instead so their progress is kept.",
      };
    }
  }
  await db.from("net_courses").delete().eq("id", courseId);
  revalidatePath(orgPath(access.org.slug), "layout");
  return { success: true };
}

/* --------------------------------------------------------------------------
 * Catalog management: what this org offers its members
 * ------------------------------------------------------------------------ */

export interface ManagedCourse {
  courseId: string;
  title: string;
  summary: string | null;
  audience: string | null;
  status: CourseStatus;
  owned: boolean;
  ownerName: string | null;
  isShared: boolean;
  tier: NetCourse["tier"];
  /** Forever Forward's own courses are free wherever they're offered. */
  alwaysFree: boolean;
  /** Has points and a class leaderboard (Tech Ready Youth). */
  gameMode: boolean;
  stepCount: number;
  offering: NetOffering | null;
  enrolledCount: number;
}

export interface ManageCoursesData {
  mine: ManagedCourse[];
  adopted: ManagedCourse[];
  available: ManagedCourse[];
  isAdmin: boolean;
}

export async function getManageCourses(orgId: string): Promise<ActionResult<ManageCoursesData>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();

  const [{ data: courses }, { data: offerings }] = await Promise.all([
    db
      .from("net_courses")
      .select("*")
      .or(`org_id.eq.${orgId},and(is_shared.eq.true,status.eq.published)`)
      .order("created_at", { ascending: false }),
    db.from("net_offerings").select("*").eq("org_id", orgId),
  ]);
  const courseList = (courses ?? []) as NetCourse[];
  const offeringList = (offerings ?? []) as NetOffering[];
  const offeringByCourse = new Map(offeringList.map((o) => [o.course_id, o]));
  const ids = courseList.map((c) => c.id);

  const [{ data: items }, { data: enrollments }, { data: owners }] = await Promise.all([
    ids.length
      ? db.from("net_course_items").select("course_id").in("course_id", ids)
      : Promise.resolve({ data: [] }),
    offeringList.length
      ? db.from("net_enrollments").select("offering_id").in("offering_id", offeringList.map((o) => o.id))
      : Promise.resolve({ data: [] }),
    db.from("net_orgs").select("id, name, is_host"),
  ]);
  const steps = new Map<string, number>();
  ((items ?? []) as { course_id: string }[]).forEach((r) =>
    steps.set(r.course_id, (steps.get(r.course_id) ?? 0) + 1)
  );
  const enrolled = new Map<string, number>();
  ((enrollments ?? []) as { offering_id: string }[]).forEach((r) =>
    enrolled.set(r.offering_id, (enrolled.get(r.offering_id) ?? 0) + 1)
  );
  const ownerName = new Map(((owners ?? []) as { id: string; name: string }[]).map((o) => [o.id, o.name]));
  const hostIds = new Set(((owners ?? []) as { id: string; is_host: boolean }[]).filter((o) => o.is_host).map((o) => o.id));

  const rows: ManagedCourse[] = courseList.map((c) => {
    const offering = offeringByCourse.get(c.id) ?? null;
    return {
      courseId: c.id,
      title: c.title,
      summary: c.summary,
      audience: c.audience,
      status: c.status,
      owned: c.org_id === orgId,
      ownerName: c.org_id === orgId ? null : ownerName.get(c.org_id) ?? null,
      isShared: c.is_shared,
      tier: c.tier ?? "standard",
      alwaysFree: hostIds.has(c.org_id),
      gameMode: !!c.game_mode,
      stepCount: steps.get(c.id) ?? 0,
      offering,
      enrolledCount: offering ? enrolled.get(offering.id) ?? 0 : 0,
    };
  });

  return {
    success: true,
    data: {
      mine: rows.filter((r) => r.owned),
      adopted: rows.filter((r) => !r.owned && r.offering),
      available: rows.filter((r) => !r.owned && !r.offering),
      isAdmin: access.isAdmin,
    },
  };
}


/** Adds a course to this org's catalog, or changes how it is delivered. */
export async function saveOffering(orgId: string, input: OfferingInput): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const res = await writeOffering(createAdminClient(), ctxOf(orgId, access), input);
  if (res.success) revalidatePath(orgPath(access.org.slug), "layout");
  return res;
}

/* --------------------------------------------------------------------------
 * Enrollment roster for one offering
 * ------------------------------------------------------------------------ */

export interface EnrollmentRow {
  enrollmentId: string;
  name: string;
  email: string;
  access: "active" | "awaiting_payment";
  status: string;
  percent: number;
  lastActivityAt: string | null;
  pretest: string | null;
  posttest: string | null;
  /** The class they're in; null when they take it self-paced. */
  classId: string | null;
  className: string | null;
}

/**
 * Everyone enrolled in one offering. Admins and the offering's instructor see
 * every learner; other instructors see self-paced learners and their own
 * classes, never another instructor's class.
 */
export async function getOfferingRoster(
  orgId: string,
  offeringId: string
): Promise<ActionResult<EnrollmentRow[]>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: offering } = await db
    .from("net_offerings")
    .select("id, instructor_id")
    .eq("id", offeringId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!offering) return { success: false, error: "That course isn't in your catalog." };
  const me = access.viewer.member.id;
  const leads = access.isAdmin || offering.instructor_id === me;

  const [{ data: enrollments }, { data: cohorts }] = await Promise.all([
    db
      .from("net_enrollments")
      .select("id, member_id, access, status, percent, last_activity_at, cohort_id")
      .eq("offering_id", offeringId)
      .eq("org_id", orgId)
      .order("created_at", { ascending: false }),
    db.from("net_cohorts").select("id, name, instructor_id").eq("offering_id", offeringId).eq("org_id", orgId),
  ]);
  const classes = (cohorts ?? []) as { id: string; name: string; instructor_id: string | null }[];
  const className = new Map(classes.map((c) => [c.id, c.name]));
  const mine = new Set(classes.filter((c) => c.instructor_id === me).map((c) => c.id));
  const list = (
    (enrollments ?? []) as {
      id: string;
      member_id: string;
      access: "active" | "awaiting_payment";
      status: string;
      percent: number;
      last_activity_at: string | null;
      cohort_id: string | null;
    }[]
  ).filter((e) => leads || !e.cohort_id || mine.has(e.cohort_id));
  if (list.length === 0) return { success: true, data: [] };
  const [{ data: members }, { data: attempts }] = await Promise.all([
    db.from("members").select("id, full_name, email").in("id", list.map((e) => e.member_id)),
    db
      .from("net_attempts")
      .select("enrollment_id, kind, score, total, created_at")
      .in("enrollment_id", list.map((e) => e.id))
      .in("kind", ["pretest", "posttest"])
      .order("created_at"),
  ]);
  const byId = new Map(
    ((members ?? []) as { id: string; full_name: string | null; email: string }[]).map((m) => [m.id, m])
  );
  const scores = new Map<string, string>();
  ((attempts ?? []) as { enrollment_id: string; kind: string; score: number; total: number }[]).forEach(
    (a) => scores.set(`${a.enrollment_id}:${a.kind}`, `${a.score}/${a.total}`)
  );
  return {
    success: true,
    data: list.map((e) => ({
      enrollmentId: e.id,
      name: byId.get(e.member_id)?.full_name || byId.get(e.member_id)?.email || "Member",
      email: byId.get(e.member_id)?.email ?? "",
      access: e.access,
      status: e.status,
      percent: e.percent,
      lastActivityAt: e.last_activity_at,
      pretest: scores.get(`${e.id}:pretest`) ?? null,
      posttest: scores.get(`${e.id}:posttest`) ?? null,
      classId: e.cohort_id,
      className: e.cohort_id ? className.get(e.cohort_id) ?? null : null,
    })),
  };
}

/** Opens a paid course for a member (payment collected, scholarship, etc.). */
export async function grantEnrollmentAccess(orgId: string, enrollmentId: string): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { error } = await db
    .from("net_enrollments")
    .update({ access: "active" })
    .eq("id", enrollmentId)
    .eq("org_id", orgId);
  if (error) return { success: false, error: error.message };
  revalidatePath(orgPath(access.org.slug), "layout");
  return { success: true };
}
