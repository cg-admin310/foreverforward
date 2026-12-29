"use server";

import { randomBytes } from "crypto";
import { revalidatePath } from "next/cache";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { authorizeOrg, getViewer, NOT_ALLOWED } from "@/lib/network/access";
import { classAccess } from "@/lib/network/class-access";
import { engineEnabled, parseEngineRequest } from "@/lib/network/engine";
import { DEFAULT_LENS, DEFAULT_STYLE, lensLabel, orgPath } from "@/lib/network/constants";
import { ageOn, ADULT_AGE, MIN_AGE } from "@/lib/network/safety";
import { isTeenClass } from "@/lib/data/learning-network";
import { isLulaOrg } from "@/lib/lula/school";
import { lockedChapterIds, normalizeJoinCode } from "@/lib/network/cohorts";
import { frameworkLabel } from "@/lib/network/standards";
import { headsetJobCounts, headsetModulesOf, labCountsFinished, type LabResult } from "@/lib/network/evidence";
import { xrEnabled } from "@/lib/network/xr";
import {
  DEFAULT_TIMEZONE,
  FACILITATOR_COURSE_SLUG,
  ONE_TIME_TESTS,
  STEP_SECONDS_CAP,
  TEST_SECONDS_CAP,
  clampSeconds,
  dateIn,
  finalRetryAt,
  formatOpens,
  type MissedObjective,
  type OpenClass,
  type PresentationData,
  type ResumePoint,
} from "@/lib/network/learning-rules";
import {
  BOSS_PAR_SECONDS,
  CAREER_LADDERS,
  MAX_TASKS_PER_SCENE,
  XP,
  levelFor,
  partForChapter,
  type ChapterProgress,
  type GameState,
  type LadderRung,
  type LeaderRow,
  type XpGain,
} from "@/lib/network/game";
import type {
  ActionResult,
  CourseTier,
  Delivery,
  LearnerPrefs,
  LearnerQuestion,
  NetCohort,
  NetCourse,
  NetCourseItem,
  NetCourseModule,
  NetEnrollment,
  NetOffering,
  NetQuestion,
  ObjectiveScores,
  QuestionKind,
  SponsorView,
  StageTheme,
} from "@/lib/network/types";

/* --------------------------------------------------------------------------
 * Catalog
 * ------------------------------------------------------------------------ */

export interface CatalogCourse {
  offeringId: string;
  courseId: string;
  title: string;
  summary: string | null;
  audience: string | null;
  coverImageUrl: string | null;
  estMinutes: number | null;
  delivery: Delivery;
  priceCents: number;
  startsOn: string | null;
  endsOn: string | null;
  scheduleNote: string | null;
  providedBy: string | null;
  tier: CourseTier;
  tagline: string | null;
  stepCount: number;
  enrollment: Pick<NetEnrollment, "id" | "percent" | "status" | "access"> | null;
  /** The learner has a completion certificate for this course (download it from /api/network/certificate/<enrollmentId>). */
  hasCertificate: boolean;
}

async function catalogFor(
  db: AdminClient,
  orgId: string,
  memberId: string,
  offeringId?: string
): Promise<CatalogCourse[]> {
  let query = db.from("net_offerings").select("*").eq("org_id", orgId).eq("status", "active");
  if (offeringId) query = query.eq("id", offeringId);
  const { data: offerings } = await query.order("created_at");
  const offs = (offerings ?? []) as NetOffering[];
  if (offs.length === 0) return [];

  const courseIds = offs.map((o) => o.course_id);
  const [{ data: courses }, { data: items }, { data: enrollments }, { data: orgs }] = await Promise.all([
    db.from("net_courses").select("*").in("id", courseIds).eq("status", "published"),
    db.from("net_course_items").select("course_id").in("course_id", courseIds),
    db
      .from("net_enrollments")
      .select("id, offering_id, percent, status, access")
      .eq("member_id", memberId)
      .in("offering_id", offs.map((o) => o.id)),
    db.from("net_orgs").select("id, name, is_host"),
  ]);
  const courseById = new Map(((courses ?? []) as NetCourse[]).map((c) => [c.id, c]));
  // Forever Forward's own courses are free everywhere they're offered.
  const hostIds = new Set(((orgs ?? []) as { id: string; is_host: boolean }[]).filter((o) => o.is_host).map((o) => o.id));
  const steps = new Map<string, number>();
  ((items ?? []) as { course_id: string }[]).forEach((r) =>
    steps.set(r.course_id, (steps.get(r.course_id) ?? 0) + 1)
  );
  const mine = new Map(
    ((enrollments ?? []) as (Pick<NetEnrollment, "id" | "percent" | "status" | "access"> & {
      offering_id: string;
    })[]).map((e) => [e.offering_id, e])
  );
  const orgName = new Map(((orgs ?? []) as { id: string; name: string }[]).map((o) => [o.id, o.name]));
  const enrollmentIds = [...mine.values()].map((e) => e.id);
  const { data: certs } = enrollmentIds.length
    ? await db.from("net_certificates").select("enrollment_id").in("enrollment_id", enrollmentIds)
    : { data: [] };
  const certified = new Set(((certs ?? []) as { enrollment_id: string }[]).map((c) => c.enrollment_id));

  return offs
    .filter((o) => courseById.has(o.course_id))
    .map((o) => {
      const c = courseById.get(o.course_id)!;
      const e = mine.get(o.id);
      return {
        offeringId: o.id,
        courseId: c.id,
        title: c.title,
        summary: c.summary,
        audience: c.audience,
        coverImageUrl: c.cover_image_url,
        estMinutes: c.est_minutes,
        delivery: o.delivery,
        priceCents: hostIds.has(c.org_id) ? 0 : o.price_cents,
        startsOn: o.starts_on,
        endsOn: o.ends_on,
        scheduleNote: o.schedule_note,
        providedBy: c.org_id === orgId ? null : orgName.get(c.org_id) ?? null,
        tier: c.tier ?? "standard",
        tagline: c.tagline ?? null,
        stepCount: steps.get(c.id) ?? 0,
        enrollment: e ? { id: e.id, percent: e.percent, status: e.status, access: e.access } : null,
        hasCertificate: !!e && certified.has(e.id),
      };
    });
}

export async function getCatalog(orgId: string): Promise<ActionResult<CatalogCourse[]>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  return { success: true, data: await catalogFor(createAdminClient(), orgId, access.viewer.member.id) };
}

export interface OfferingDetail extends CatalogCourse {
  outline: { kind: "segment" | "lesson"; title: string }[];
  chapters: { title: string; summary: string | null; lessons: string[] }[];
  hasPretest: boolean;
  hasPosttest: boolean;
  hasFinal: boolean;
  passThreshold: number;
  stageTheme: StageTheme | null;
  planTitle: string | null;
  awardsCertificate: boolean;
  nextStepLabel: string | null;
  lessonCount: number;
  /** Classes of this offering a member can join. Empty when it doesn't run as classes. */
  classes: OpenClass[];
  /** The class the member is in, when they're in one. */
  myClass: { id: string; name: string; scheduleNote: string | null } | null;
  /** Self-paced time: the chapters' contact minutes added up, else the course's estimate. */
  selfPacedMinutes: number | null;
  /** How many chapter objectives the course has. */
  objectiveCount: number;
  /** The course slug for its public syllabus page, when the syllabus is public. */
  syllabusSlug: string | null;
  /** Headset jobs the learner finished and an instructor confirmed, in a class with headset practice. Null otherwise. */
  headsetJobs: number | null;
}

/** First word of a name, or null. */
function firstName(full: string | null | undefined): string | null {
  return (full ?? "").trim().split(/\s+/).filter(Boolean)[0] ?? null;
}

/** Classes a member can join in one offering. Empty if there are none (or classes aren't set up yet). */
async function openClassesFor(db: AdminClient, offeringId: string): Promise<OpenClass[]> {
  const { data, error } = await db
    .from("net_cohorts")
    .select("id, name, starts_on, ends_on, schedule_note, instructor_id, status")
    .eq("offering_id", offeringId)
    .in("status", ["planned", "active"])
    .order("starts_on", { ascending: true, nullsFirst: false });
  if (error || !data) return [];
  const rows = data as Pick<NetCohort, "id" | "name" | "starts_on" | "ends_on" | "schedule_note" | "instructor_id" | "status">[];
  const instructorIds = [...new Set(rows.map((r) => r.instructor_id).filter((id): id is string => !!id))];
  const { data: people } = instructorIds.length
    ? await db.from("members").select("id, full_name").in("id", instructorIds)
    : { data: [] };
  const nameOf = new Map(((people ?? []) as { id: string; full_name: string | null }[]).map((m) => [m.id, m.full_name]));
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    startsOn: r.starts_on,
    endsOn: r.ends_on,
    scheduleNote: r.schedule_note,
    instructorFirstName: r.instructor_id ? firstName(nameOf.get(r.instructor_id)) : null,
    status: r.status === "active" ? "active" : "planned",
  }));
}

/** Chapter contact minutes added up; the course's own estimate when no chapter has any. */
function selfPacedMinutesOf(modules: { contact_minutes?: number | null }[], estMinutes: number | null): number | null {
  const known = modules
    .map((m) => m.contact_minutes)
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n > 0);
  if (known.length) return known.reduce((a, b) => a + b, 0);
  return typeof estMinutes === "number" && estMinutes > 0 ? estMinutes : null;
}

function objectivesOf(module: { objectives?: unknown }): { key: string; text: string }[] {
  if (!Array.isArray(module.objectives)) return [];
  return (module.objectives as { key?: unknown; text?: unknown }[])
    .filter((o) => typeof o?.key === "string" && typeof o?.text === "string")
    .map((o) => ({ key: o.key as string, text: o.text as string }));
}

export async function getOfferingDetail(
  orgId: string,
  offeringId: string
): Promise<ActionResult<OfferingDetail>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const [course] = await catalogFor(db, orgId, access.viewer.member.id, offeringId);
  if (!course) return { success: false, error: "This course isn't available." };

  const [{ data: items }, { data: questions }, { data: row }, { data: modules }] = await Promise.all([
    db
      .from("net_course_items")
      .select("kind, title, lesson_id, module_id")
      .eq("course_id", course.courseId)
      .order("position"),
    db.from("net_questions").select("kind").eq("course_id", course.courseId),
    db.from("net_courses").select("*").eq("id", course.courseId).single(),
    db.from("net_course_modules").select("*").eq("course_id", course.courseId).order("position"),
  ]);
  const moduleRows = (modules ?? []) as NetCourseModule[];
  const [classes, mine] = await Promise.all([
    openClassesFor(db, offeringId),
    course.enrollment
      ? db.from("net_enrollments").select("*").eq("id", course.enrollment.id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);
  const myCohortId = ((mine.data ?? null) as NetEnrollment | null)?.cohort_id ?? null;
  // Headset practice counts toward the course: show how many jobs were confirmed.
  const headsetJobs =
    course.enrollment && myCohortId && xrEnabled(access.org)
      ? (await headsetJobCounts(db, [course.enrollment.id])).get(course.enrollment.id) ?? 0
      : null;
  let myClass: OfferingDetail["myClass"] = null;
  if (myCohortId) {
    const { data: cohort } = await db
      .from("net_cohorts")
      .select("id, name, schedule_note")
      .eq("id", myCohortId)
      .maybeSingle();
    if (cohort) myClass = { id: cohort.id as string, name: cohort.name as string, scheduleNote: (cohort.schedule_note as string | null) ?? null };
  }
  const itemList = (items ?? []) as {
    kind: NetCourseItem["kind"];
    title: string;
    lesson_id: string | null;
    module_id: string | null;
  }[];
  const lessonIds = itemList.map((i) => i.lesson_id).filter((id): id is string => !!id);
  const { data: lessons } = lessonIds.length
    ? await db.from("net_lessons").select("id, title").in("id", lessonIds)
    : { data: [] };
  const lessonTitle = new Map(((lessons ?? []) as { id: string; title: string }[]).map((l) => [l.id, l.title]));
  const kinds = new Set(((questions ?? []) as { kind: string }[]).map((q) => q.kind));
  const c = row as NetCourse | null;

  return {
    success: true,
    data: {
      ...course,
      outline: itemList
        .filter((i) => i.kind === "segment" || i.kind === "lesson")
        .map((i) => ({
          kind: i.kind as "segment" | "lesson",
          title: i.title || (i.lesson_id ? lessonTitle.get(i.lesson_id) ?? "Lesson" : "Section"),
        })),
      chapters: moduleRows.map((m) => ({
        title: m.title,
        summary: m.summary,
        lessons: itemList
          .filter((i) => i.module_id === m.id && i.kind === "lesson" && i.lesson_id)
          .map((i) => i.title || lessonTitle.get(i.lesson_id!) || "Lesson"),
      })),
      hasPretest: kinds.has("pretest"),
      hasPosttest: kinds.has("posttest"),
      hasFinal: kinds.has("final"),
      passThreshold: c?.pass_threshold ?? 70,
      stageTheme: c?.stage_theme ?? null,
      planTitle: c?.plan_title ?? null,
      awardsCertificate: c?.awards_certificate ?? false,
      nextStepLabel: c?.next_step_label ?? null,
      lessonCount: itemList.filter((i) => i.kind === "lesson").length,
      classes,
      myClass,
      selfPacedMinutes: selfPacedMinutesOf(moduleRows, c?.est_minutes ?? null),
      objectiveCount: moduleRows.reduce((n, m) => n + objectivesOf(m).length, 0),
      syllabusSlug: c?.public_syllabus ? c.slug : null,
      headsetJobs,
    },
  };
}

type Joinable = Pick<NetCohort, "id" | "name" | "offering_id" | "org_id" | "status">;

const CLASS_CODE_MISMATCH = "That class code doesn't match a class for this course. Check it with your instructor and try again.";
const CLASS_CLOSED = "That class has ended, so it isn't taking new people. Ask your instructor about the next one, or start at your own pace.";

/**
 * A class by its join code, within an org and optionally one offering, in
 * any status (callers turn away closed ones with CLASS_CLOSED). Codes are
 * matched the way the class tools store them (normalizeJoinCode: "ff 7kq2"
 * finds "FF-7KQ2"); anything else is tried as typed, ignoring case.
 */
async function classByCode(db: AdminClient, orgId: string, code: string, offeringId?: string): Promise<Joinable | null> {
  const typed = (code ?? "").trim();
  const normalized = normalizeJoinCode(typed);
  const lookups: string[] = [];
  if (normalized) lookups.push(normalized);
  // Older or hand-made codes: letters, numbers and dashes only, so ilike (no % or _) is an exact, case-blind match.
  if (/^[A-Za-z0-9-]{3,40}$/.test(typed)) lookups.push(typed);
  for (const value of lookups) {
    let query = db.from("net_cohorts").select("id, name, offering_id, org_id, status").eq("org_id", orgId);
    query = value === normalized ? query.eq("join_code", value) : query.ilike("join_code", value);
    if (offeringId) query = query.eq("offering_id", offeringId);
    const { data, error } = await query.limit(1);
    if (!error && data?.length) return data[0] as Joinable;
  }
  return null;
}

const joinable = (c: Joinable) => c.status === "planned" || c.status === "active";

type Enrolled = { enrollmentId: string; access: "active" | "awaiting_payment"; className: string | null };

/**
 * Signs the member up for an offering, into `cohort` when one is given
 * (self-paced otherwise). Already enrolled self-paced and joining a class:
 * moves them into the class. Already in a different class: says so.
 */
async function enrollInto(
  db: AdminClient,
  access: NonNullable<Awaited<ReturnType<typeof authorizeOrg>>>,
  offeringId: string,
  cohort: Joinable | null
): Promise<ActionResult<Enrolled>> {
  const orgId = access.org.id;
  const memberId = access.viewer.member.id;

  const { data: offering } = await db
    .from("net_offerings")
    .select("id, org_id, course_id, price_cents, status")
    .eq("id", offeringId)
    .maybeSingle();
  if (!offering || offering.org_id !== orgId || offering.status !== "active") {
    return { success: false, error: "This course isn't open for enrollment." };
  }
  const { data: course } = await db
    .from("net_courses")
    .select("slug, status, org_id")
    .eq("id", offering.course_id)
    .maybeSingle();
  if (course?.status !== "published") return { success: false, error: "This course isn't open for enrollment." };
  const { data: owner } = await db.from("net_orgs").select("is_host").eq("id", course.org_id).maybeSingle();
  const freeEverywhere = !!owner?.is_host;

  // In Lula, Tech Ready Youth and Press Start are for ages 13 to 18, taught as
  // a class. Nobody starts one alone, and the younger kids at a school can't join.
  if (isLulaOrg(access.org.slug) && isTeenClass(course.slug) && !access.canTeach) {
    const born = access.viewer.member.date_of_birth;
    const age = born ? ageOn(born) : null;
    if (age === null || age < MIN_AGE) return { success: false, error: "This class is for ages 13 to 18. There's plenty more in Lula until then." };
    if (!cohort) return { success: false, error: "This one is taught as a class. Your teacher adds you when the next one opens." };
  }

  const { data: existing } = await db
    .from("net_enrollments")
    .select("*")
    .eq("offering_id", offeringId)
    .eq("member_id", memberId)
    .maybeSingle();
  if (existing) {
    const row = existing as NetEnrollment;
    const current = row.cohort_id ?? null;
    if (cohort && current && current !== cohort.id) {
      return {
        success: false,
        error: "You're already in a class for this course. Ask your instructor if you need to switch.",
      };
    }
    if (cohort && !current) {
      const { error } = await db.from("net_enrollments").update({ cohort_id: cohort.id }).eq("id", row.id);
      if (error) return { success: false, error: "We couldn't add you to that class. Try again." };
      revalidatePath(orgPath(access.org.slug), "layout");
    }
    return { success: true, data: { enrollmentId: row.id, access: row.access, className: cohort?.name ?? null } };
  }

  // Paid courses wait for the org to confirm payment. Staff and the org's
  // own team get straight in.
  const needsPayment = offering.price_cents > 0 && !access.canTeach && !freeEverywhere;
  const row: Record<string, unknown> = {
    offering_id: offeringId,
    org_id: orgId,
    member_id: memberId,
    access: needsPayment ? "awaiting_payment" : "active",
  };
  if (cohort) row.cohort_id = cohort.id;
  const { data, error } = await db.from("net_enrollments").insert(row).select("id, access").single();
  if (error || !data) return { success: false, error: "We couldn't sign you up. Try again." };
  revalidatePath(orgPath(access.org.slug), "layout");
  return { success: true, data: { enrollmentId: data.id, access: data.access, className: cohort?.name ?? null } };
}

/**
 * Signs the member up for an offering. With `cohortId` (a planned or active
 * class of this offering) or `joinCode` (any case), into that class;
 * otherwise at their own pace.
 */
export async function enroll(
  orgId: string,
  offeringId: string,
  opts?: { cohortId?: string; joinCode?: string }
): Promise<ActionResult<Enrolled>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();

  let cohort: Joinable | null = null;
  if (opts?.cohortId) {
    const { data } = await db
      .from("net_cohorts")
      .select("id, name, offering_id, org_id, status")
      .eq("id", opts.cohortId)
      .maybeSingle();
    const found = data as Joinable | null;
    if (!found || found.offering_id !== offeringId || found.org_id !== orgId) {
      return { success: false, error: "That class isn't part of this course." };
    }
    if (!joinable(found)) return { success: false, error: CLASS_CLOSED };
    cohort = found;
  } else if (opts?.joinCode) {
    cohort = await classByCode(db, orgId, opts.joinCode, offeringId);
    if (!cohort) return { success: false, error: CLASS_CODE_MISMATCH };
    if (!joinable(cohort)) return { success: false, error: CLASS_CLOSED };
  }
  return enrollInto(db, access, offeringId, cohort);
}

/**
 * Joins a class by its code. A member already taking the course at their own
 * pace is moved into the class (their progress comes with them); a member not
 * signed up yet is signed up into it.
 */
export async function joinClassByCode(orgId: string, code: string): Promise<ActionResult<Enrolled>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  if (!(code ?? "").trim()) return { success: false, error: "Enter your class code." };
  const db = createAdminClient();
  const cohort = await classByCode(db, orgId, code);
  if (!cohort) return { success: false, error: "That code doesn't match a class here. Check it with your instructor and try again." };
  if (!joinable(cohort)) return { success: false, error: CLASS_CLOSED };
  return enrollInto(db, access, cohort.offering_id, cohort);
}

/* --------------------------------------------------------------------------
 * Learner preferences
 * ------------------------------------------------------------------------ */

export interface LearnerProfile extends LearnerPrefs {
  occupation: string | null;
  isSet: boolean;
}

async function profileFor(db: AdminClient, memberId: string): Promise<LearnerProfile> {
  const { data } = await db
    .from("net_learner_profiles")
    .select("occupation, style, lens, lens_label")
    .eq("member_id", memberId)
    .maybeSingle();
  if (!data) {
    return { occupation: null, style: DEFAULT_STYLE, lens: DEFAULT_LENS, lensLabel: null, isSet: false };
  }
  return {
    occupation: data.occupation,
    style: data.style,
    lens: data.lens,
    lensLabel: data.lens_label,
    isSet: true,
  };
}

export async function getLearnerProfile(): Promise<ActionResult<LearnerProfile>> {
  const viewer = await getViewer();
  if (!viewer) return NOT_ALLOWED;
  return { success: true, data: await profileFor(createAdminClient(), viewer.member.id) };
}

export async function saveLearnerProfile(input: {
  occupation?: string;
  style: string;
  lens: string;
  lensLabel?: string | null;
}): Promise<ActionResult<LearnerPrefs>> {
  const viewer = await getViewer();
  if (!viewer) return NOT_ALLOWED;
  const req = parseEngineRequest(input);
  if (!req) return { success: false, error: "Pick a learning style and a topic you know well." };
  const db = createAdminClient();
  const row: Record<string, unknown> = {
    member_id: viewer.member.id,
    style: req.style,
    lens: req.lens,
    lens_label: req.lensLabel,
    updated_at: new Date().toISOString(),
  };
  if (input.occupation !== undefined) row.occupation = input.occupation.trim().slice(0, 80) || null;
  const { error } = await db.from("net_learner_profiles").upsert(row, { onConflict: "member_id" });
  if (error) return { success: false, error: error.message };
  return { success: true, data: { style: req.style, lens: req.lens, lensLabel: req.lensLabel } };
}

/** Remembers how a member wants one lesson to read (and optionally all lessons). */
export async function saveLessonChoice(
  lessonId: string,
  input: { style: string; lens: string; lensLabel?: string | null },
  makeDefault: boolean
): Promise<ActionResult<LearnerPrefs>> {
  const viewer = await getViewer();
  if (!viewer) return NOT_ALLOWED;
  const req = parseEngineRequest(input);
  if (!req) return { success: false, error: "Pick a learning style and a topic you know well." };
  const db = createAdminClient();
  const now = new Date().toISOString();
  const { error } = await db.from("net_lesson_choices").upsert(
    {
      member_id: viewer.member.id,
      lesson_id: lessonId,
      style: req.style,
      lens: req.lens,
      lens_label: req.lensLabel,
      updated_at: now,
    },
    { onConflict: "member_id,lesson_id" }
  );
  if (error) return { success: false, error: error.message };
  if (makeDefault) {
    await db.from("net_learner_profiles").upsert(
      {
        member_id: viewer.member.id,
        style: req.style,
        lens: req.lens,
        lens_label: req.lensLabel,
        updated_at: now,
      },
      { onConflict: "member_id" }
    );
  }
  return { success: true, data: { style: req.style, lens: req.lens, lensLabel: req.lensLabel } };
}

/* --------------------------------------------------------------------------
 * Course player
 * ------------------------------------------------------------------------ */

export interface TestScore {
  score: number;
  total: number;
  passed: boolean;
}

export interface PlayerModule {
  id: string;
  title: string;
  summary: string | null;
  coverImageUrl: string | null;
  coverScene: string | null;
  /** Only sent to the org's admins and instructors. */
  facilitatorNotes: string | null;
  sponsorSlot: number | null;
  /** Set while the chapter is waiting for its class session: "Tue, Dec 9, 6:00 PM PST". */
  opensLabel: string | null;
}

/** `opensLabel` is set when the step's chapter hasn't opened yet for this member's class. */
type StepBase = { key: string; moduleId: string | null; done: boolean; opensLabel: string | null };

export type PlayerStep =
  | (StepBase & {
      type: "pretest" | "posttest" | "final";
      title: string;
      questions: LearnerQuestion[];
      last: TestScore | null;
      /** Final exam: when the next try may start, if there's a wait. */
      retryAt: string | null;
      /** Final exam, not passed yet: what the last try missed. */
      missed: MissedObjective[] | null;
    })
  | (StepBase & {
      type: "segment";
      itemId: string;
      title: string;
      body: string;
      role: "open" | "return" | null;
      imageUrl: string | null;
    })
  | (StepBase & {
      type: "lesson";
      itemId: string;
      lessonId: string;
      title: string;
      summary: string | null;
      estMinutes: number | null;
      questions: LearnerQuestion[];
      last: TestScore | null;
      choice: LearnerPrefs | null;
    })
  | (StepBase & {
      type: "reflection";
      itemId: string;
      title: string;
      prompt: string;
      answer: string;
      savedAt: string | null;
      /** Set for a one-tap reflection: the options to pick from. */
      quick: string[] | null;
    })
  | (StepBase & {
      type: "action";
      itemId: string;
      title: string;
      body: string;
      checklist: string[];
      checked: number[];
      accepted: boolean;
      /** A short question the learner answers to show they did it (null: none). Ticking one item also counts. */
      proofPrompt: string | null;
      /** Their answer to proofPrompt so far. Their instructor can see it. */
      answer: string;
      /** A mission meant to be done with a child or another family member. */
      together: boolean;
    })
  | (StepBase & {
      type: "interactive";
      itemId: string;
      title: string;
      body: string;
      scene: string;
      sceneConfig: Record<string, unknown>;
      sponsorSlot: number | null;
    })
  | (StepBase & { type: "sponsor"; itemId: string; title: string; slot: number; sponsor: SponsorView });

export interface PlayerData {
  enrollmentId: string;
  orgId: string;
  orgName: string;
  course: {
    title: string;
    audience: string | null;
    passThreshold: number;
    tier: CourseTier;
    tagline: string | null;
    stageTheme: StageTheme | null;
    gameMode: boolean;
    planTitle: string | null;
    awardsCertificate: boolean;
    nextStep: { label: string; url: string } | null;
    /** Set when the course belongs to another org (e.g. Forever Forward). */
    madeBy: string | null;
    /** Forever Forward's facilitator course: finishing it marks the member as a trained facilitator. */
    facilitatorCourse: boolean;
    /** Ask "Was this clear?" under lessons and sections. */
    collectStepFeedback: boolean;
  };
  delivery: Delivery;
  /** The class's schedule note when the member is in a class, else the offering's. */
  scheduleNote: string | null;
  /** The member's class, when they're in one. */
  cohort: { id: string; name: string } | null;
  /** 18 or older (or, with no birth date on file, a member of an adults-only org). Only adults are asked for comments. */
  isAdult: boolean;
  /** "Was this clear?" answers so far, by item id. */
  stepFeedback: Record<string, boolean>;
  /** The end-of-course survey, if they've answered it. */
  survey: { ratings: Record<string, number>; comment: string | null } | null;
  /** Why the course can't be opened yet, if it can't. */
  locked: { reason: "payment"; priceCents: number } | { reason: "not_started"; startsOn: string } | null;
  modules: PlayerModule[];
  sponsors: Record<number, SponsorView>;
  steps: PlayerStep[];
  percent: number;
  status: "in_progress" | "completed";
  prefs: LearnerPrefs & { isSet: boolean };
  engineOn: boolean;
  pretestScore: TestScore | null;
  /** The after-the-course score (its own step, or the post-test share of the last sitting). */
  posttestScore: TestScore | null;
  canTeach: boolean;
  /** For admins and instructors: sponsors they can preview scenes with. */
  previewSponsors: SponsorView[] | null;
  certificateCode: string | null;
  /** Game-mode courses: points, level, chapter badges and the class leaderboard. */
  game: (GameState & { leaderboard: LeaderRow[] | null }) | null;
  /** Courses with a career ladder: each rung lights as its chapter is finished. */
  ladder: LadderRung[] | null;
  /** They already pressed "I want the next step" for this enrollment. */
  nextStepAsked: boolean;
}

interface ResponseRow {
  item_id: string;
  body: string;
  checked: number[];
  accepted: boolean;
  completed_at: string | null;
  updated_at: string;
}

interface Loaded {
  enrollment: NetEnrollment;
  offering: NetOffering;
  offeringOrgName: string;
  course: NetCourse;
  courseOrgName: string;
  /** The course belongs to the host org (Forever Forward). */
  courseByHost: boolean;
  modules: NetCourseModule[];
  items: NetCourseItem[];
  courseQuestions: NetQuestion[];
  lessonQuestions: NetQuestion[];
  attempts: {
    kind: QuestionKind;
    lesson_id: string | null;
    score: number;
    total: number;
    passed: boolean;
    created_at: string | null;
    answers: Record<string, number> | null;
  }[];
  responses: Map<string, ResponseRow>;
  /** The member's class, when they're in one. */
  cohort: NetCohort | null;
  /** The class's sessions and the chapters each covers (only for classes paced by session). */
  sessions: { starts_at: string; module_ids: string[] }[];
}

const SPONSOR_FIELDS_BEFORE_023 =
  "id, name, logo_url, logo_on_dark_url, primary_color, accent_color, font, message, link_url, business_type, is_sample";
const SPONSOR_FIELDS = `${SPONSOR_FIELDS_BEFORE_023}, video_url`;

/**
 * Sponsors as members see them. Migration 023 adds video_url; until it's
 * applied, read them without it (no video shows).
 */
async function readSponsors(
  query: (fields: string) => PromiseLike<{ data: unknown; error: { code?: string; message?: string } | null }>
): Promise<SponsorView[]> {
  const first = await query(SPONSOR_FIELDS);
  if (!first.error) return (first.data ?? []) as SponsorView[];
  if (!isMissing(first.error)) return [];
  const plain = await query(SPONSOR_FIELDS_BEFORE_023);
  return (plain.data ?? []) as SponsorView[];
}

/** The sponsors filling a course's slots, keyed by slot number. */
async function sponsorsFor(db: AdminClient, courseId: string): Promise<Record<number, SponsorView>> {
  const { data: slots } = await db.from("net_course_sponsors").select("slot, sponsor_id").eq("course_id", courseId);
  const list = (slots ?? []) as { slot: number; sponsor_id: string }[];
  if (list.length === 0) return {};
  const ids = list.map((s) => s.sponsor_id);
  const sponsors = await readSponsors((fields) => db.from("net_sponsors").select(fields).in("id", ids));
  const byId = new Map(sponsors.map((s) => [s.id, s]));
  const out: Record<number, SponsorView> = {};
  for (const s of list) {
    const sponsor = byId.get(s.sponsor_id);
    if (sponsor) out[s.slot] = sponsor;
  }
  return out;
}

async function loadEnrollment(
  db: AdminClient,
  orgId: string,
  memberId: string,
  enrollmentId: string
): Promise<Loaded | null> {
  const { data: enrollment } = await db
    .from("net_enrollments")
    .select("*")
    .eq("id", enrollmentId)
    .eq("org_id", orgId)
    .eq("member_id", memberId)
    .maybeSingle();
  if (!enrollment) return null;
  return loadAround(db, enrollment as NetEnrollment, true);
}

/**
 * For a teacher presenting a course they aren't enrolled in: everything a
 * player needs, with an empty stand-in enrollment (nothing done, no class, no
 * answers). Never written anywhere.
 */
async function loadForPresenting(db: AdminClient, orgId: string, memberId: string, offeringId: string): Promise<Loaded | null> {
  const stand: NetEnrollment = {
    id: "",
    offering_id: offeringId,
    org_id: orgId,
    member_id: memberId,
    access: "active",
    status: "in_progress",
    completed_item_ids: [],
    percent: 0,
    last_activity_at: null,
    completed_at: null,
    cohort_id: null,
    created_at: "",
  };
  return loadAround(db, stand, false);
}

/** The offering, course, steps and (with `history`) the member's answers and test tries around one enrollment. */
async function loadAround(db: AdminClient, enrollment: NetEnrollment, history: boolean): Promise<Loaded | null> {
  const enrollmentId = enrollment.id;
  const { data: offering } = await db
    .from("net_offerings")
    .select("*")
    .eq("id", enrollment.offering_id)
    .maybeSingle();
  if (!offering) return null;
  const { data: course } = await db.from("net_courses").select("*").eq("id", offering.course_id).maybeSingle();
  if (!course) return null;

  const [{ data: items }, { data: modules }, { data: orgs }] = await Promise.all([
    db.from("net_course_items").select("*").eq("course_id", course.id).order("position"),
    db.from("net_course_modules").select("*").eq("course_id", course.id).order("position"),
    db.from("net_orgs").select("id, name, is_host").in("id", [offering.org_id, course.org_id]),
  ]);
  const hostIds = new Set(((orgs ?? []) as { id: string; is_host: boolean }[]).filter((o) => o.is_host).map((o) => o.id));

  // The member's class, and (when it opens chapters by session) its sessions.
  let cohort: NetCohort | null = null;
  let sessions: Loaded["sessions"] = [];
  const cohortId = enrollment.cohort_id ?? null;
  if (cohortId) {
    const { data } = await db.from("net_cohorts").select("*").eq("id", cohortId).maybeSingle();
    cohort = (data as NetCohort | null) ?? null;
    if (cohort?.pacing === "by_session") {
      const { data: events } = await db.from("net_events").select("starts_at, module_ids").eq("cohort_id", cohort.id);
      sessions = ((events ?? []) as { starts_at: string; module_ids: unknown }[]).map((e) => ({
        starts_at: e.starts_at,
        module_ids: Array.isArray(e.module_ids) ? e.module_ids.filter((id): id is string => typeof id === "string") : [],
      }));
    }
  }
  const itemList = ((items ?? []) as NetCourseItem[]).map((it) => ({
    ...it,
    checklist: Array.isArray(it.checklist) ? it.checklist : [],
    scene_config: it.scene_config && typeof it.scene_config === "object" ? it.scene_config : {},
  }));
  const lessonIds = itemList.map((i) => i.lesson_id).filter((id): id is string => !!id);
  const orgName = new Map(((orgs ?? []) as { id: string; name: string }[]).map((o) => [o.id, o.name]));

  const [{ data: courseQuestions }, { data: lessonQuestions }, { data: attempts }, { data: responses }] =
    await Promise.all([
      db.from("net_questions").select("*").eq("course_id", course.id).order("position"),
      lessonIds.length
        ? db.from("net_questions").select("*").in("lesson_id", lessonIds).order("position")
        : Promise.resolve({ data: [] }),
      history
        ? db
            .from("net_attempts")
            .select("kind, lesson_id, score, total, passed, created_at, answers")
            .eq("enrollment_id", enrollmentId)
            .order("created_at")
        : Promise.resolve({ data: [] }),
      history
        ? db
            .from("net_responses")
            .select("item_id, body, checked, accepted, completed_at, updated_at")
            .eq("enrollment_id", enrollmentId)
        : Promise.resolve({ data: [] }),
    ]);

  return {
    enrollment: {
      ...enrollment,
      completed_item_ids: Array.isArray(enrollment.completed_item_ids) ? enrollment.completed_item_ids : [],
    },
    offering: offering as NetOffering,
    offeringOrgName: orgName.get(offering.org_id) ?? "",
    course: course as NetCourse,
    courseOrgName: orgName.get(course.org_id) ?? "",
    courseByHost: hostIds.has(course.org_id),
    modules: (modules ?? []) as NetCourseModule[],
    items: itemList,
    courseQuestions: (courseQuestions ?? []) as NetQuestion[],
    lessonQuestions: (lessonQuestions ?? []) as NetQuestion[],
    attempts: (attempts ?? []) as Loaded["attempts"],
    responses: new Map(
      ((responses ?? []) as ResponseRow[]).map((r) => [
        r.item_id,
        { ...r, checked: Array.isArray(r.checked) ? r.checked : [] },
      ])
    ),
    cohort,
    sessions,
  };
}

function lockFor(loaded: Loaded, canTeach: boolean): PlayerData["locked"] {
  if (loaded.enrollment.access === "awaiting_payment") {
    return { reason: "payment", priceCents: loaded.offering.price_cents };
  }
  if (canTeach) return null;
  // Start dates are calendar days where the class meets: compare in its
  // timezone (Los Angeles for an offering without classes), not in UTC.
  const now = new Date();
  const c = loaded.cohort;
  if (c?.starts_on && c.starts_on > dateIn(c.timezone, now)) {
    return { reason: "not_started", startsOn: c.starts_on };
  }
  if (
    !c &&
    loaded.offering.delivery === "instructor_led" &&
    loaded.offering.starts_on &&
    loaded.offering.starts_on > dateIn(DEFAULT_TIMEZONE, now)
  ) {
    return { reason: "not_started", startsOn: loaded.offering.starts_on };
  }
  return null;
}

/**
 * Chapters not open yet for this member: in a class paced by session, a
 * chapter opens when the first session covering it starts. Chapters no
 * session covers are open. Teachers are never locked out. Keyed by chapter
 * id, with when it opens.
 */
function chapterLocks(loaded: Loaded, canTeach: boolean): Map<string, string> {
  const locks = new Map<string, string>();
  if (canTeach || !loaded.cohort) return locks;
  // The same rule the class dashboard uses, so its "locked" squares match the player.
  const locked = lockedChapterIds(loaded.cohort.pacing, loaded.sessions, new Date());
  for (const id of locked) {
    let earliest: number | null = null;
    for (const s of loaded.sessions) {
      const at = Date.parse(s.starts_at);
      if (s.module_ids.includes(id) && Number.isFinite(at) && (earliest === null || at < earliest)) earliest = at;
    }
    if (earliest !== null) locks.set(id, new Date(earliest).toISOString());
  }
  return locks;
}

/**
 * When a step opens, if it's locked: a chapter step by its chapter; the final
 * exam and post-test once every chapter is open; the pre-test never.
 */
function stepOpensAt(
  locks: Map<string, string>,
  step: { moduleId: string | null } | { test: QuestionKind; lessonModuleId?: string | null }
): string | null {
  if (locks.size === 0) return null;
  if ("test" in step) {
    if (step.test === "pretest") return null;
    if (step.test === "lesson") return step.lessonModuleId ? locks.get(step.lessonModuleId) ?? null : null;
    // The final exam and the post-test cover the whole course.
    let latest: string | null = null;
    for (const at of locks.values()) if (!latest || at > latest) latest = at;
    return latest;
  }
  return step.moduleId ? locks.get(step.moduleId) ?? null : null;
}

function notOpenYet(loaded: Loaded, opensAt: string) {
  return {
    success: false as const,
    error: `This chapter isn't open yet. It opens ${formatOpens(opensAt, loaded.cohort?.timezone)}.`,
  };
}

/** Sponsor pages are shown but never counted: they aren't learning. */
const counts = (item: NetCourseItem) => item.kind !== "sponsor";

/** What "done" means for a course, in one place. */
function progressOf(loaded: Loaded) {
  const done = new Set(loaded.enrollment.completed_item_ids);
  const counted = loaded.items.filter(counts);
  const has = (kind: QuestionKind) => loaded.courseQuestions.some((q) => q.kind === kind);
  const last = (kind: QuestionKind, lessonId?: string) => {
    const hits = loaded.attempts.filter(
      (a) => a.kind === kind && (kind !== "lesson" || a.lesson_id === lessonId)
    );
    return hits.length ? hits[hits.length - 1] : null;
  };
  const pretestDone = !has("pretest") || !!last("pretest");
  const finalDone = !has("final") || loaded.attempts.some((a) => a.kind === "final" && a.passed);
  const posttestDone = !has("posttest") || !!last("posttest");

  const total = counted.length + (has("pretest") ? 1 : 0) + (has("final") ? 1 : 0) + (has("posttest") ? 1 : 0);
  const complete =
    counted.filter((i) => done.has(i.id)).length +
    (has("pretest") && pretestDone ? 1 : 0) +
    (has("final") && finalDone ? 1 : 0) +
    (has("posttest") && posttestDone ? 1 : 0);
  const allDone = total > 0 && complete === total;
  return {
    done,
    has,
    last,
    pretestDone,
    finalDone,
    posttestDone,
    percent: total ? Math.round((complete / total) * 100) : 0,
    allDone,
  };
}

/* --------------------------------------------------------------------------
 * Game layer (game-mode signature courses only). See lib/network/game.ts.
 * ------------------------------------------------------------------------ */

function chapterProgress(loaded: Loaded): ChapterProgress[] {
  const done = new Set(loaded.enrollment.completed_item_ids);
  return loaded.modules.map((m, i) => {
    const steps = loaded.items.filter((it) => it.module_id === m.id && counts(it));
    return {
      id: m.id,
      title: m.title,
      done: steps.length > 0 && steps.every((it) => done.has(it.id)),
      part: loaded.course.game_mode ? partForChapter(i) : null,
    };
  });
}

async function xpTotal(db: AdminClient, enrollmentId: string): Promise<number> {
  const { data } = await db.from("net_xp_events").select("points").eq("enrollment_id", enrollmentId);
  return ((data ?? []) as { points: number }[]).reduce((sum, r) => sum + r.points, 0);
}

async function gameState(db: AdminClient, loaded: Loaded): Promise<GameState> {
  const { data } = await db.from("net_xp_events").select("points, reason").eq("enrollment_id", loaded.enrollment.id);
  const events = (data ?? []) as { points: number; reason: string }[];
  const xp = events.reduce((sum, r) => sum + r.points, 0);
  const reasons = new Set(events.map((r) => r.reason));
  // Each timed challenge, in course order, with the chapter it ends and how
  // it went. A step without a chapter has no machine part to light.
  const order = new Map(loaded.modules.map((m, i) => [m.id, i]));
  const challenges = loaded.items
    .filter(
      (it) =>
        it.kind === "interactive" &&
        !!it.module_id &&
        order.has(it.module_id) &&
        (it.scene_config as Record<string, unknown> | null)?.challenge === true
    )
    .map((it) => ({
      itemId: it.id,
      chapterId: it.module_id!,
      cleared: reasons.has(`boss:${it.id}`),
      fast: reasons.has(`boss-fast:${it.id}`),
    }));
  return { xp, level: levelFor(xp), chapters: chapterProgress(loaded), challenges };
}

interface Grant {
  reason: string;
  points: number;
  badge?: { title: string; part: string | null };
}

/** The chapter badge, if this step just finished its chapter. */
function chapterGrant(loaded: Loaded, itemId: string): Grant | null {
  const item = loaded.items.find((i) => i.id === itemId);
  if (!item?.module_id) return null;
  const index = loaded.modules.findIndex((m) => m.id === item.module_id);
  const chapter = chapterProgress(loaded)[index];
  if (!chapter?.done) return null;
  return {
    reason: `chapter:${chapter.id}`,
    points: XP.chapter,
    badge: { title: chapter.title, part: chapter.part?.label ?? null },
  };
}

/**
 * Awards points, each reason at most once per enrollment (a unique index
 * enforces it), and reports what changed so the player can celebrate it.
 */
async function award(db: AdminClient, loaded: Loaded, grants: (Grant | null)[]): Promise<XpGain | null> {
  if (!loaded.course.game_mode) return null;
  const before = await xpTotal(db, loaded.enrollment.id);
  let points = 0;
  let badge: XpGain["badge"] = null;
  for (const g of grants) {
    if (!g || g.points <= 0) continue;
    const { data } = await db
      .from("net_xp_events")
      .upsert(
        { enrollment_id: loaded.enrollment.id, member_id: loaded.enrollment.member_id, reason: g.reason.slice(0, 120), points: g.points },
        { onConflict: "enrollment_id,reason", ignoreDuplicates: true }
      )
      .select("id");
    if (data && data.length > 0) {
      points += g.points;
      if (g.badge) badge = g.badge;
    }
  }
  if (points === 0) return null;
  const game = await gameState(db, loaded);
  const was = levelFor(before);
  return {
    points,
    levelUp: game.level.level > was.level ? { level: game.level.level, title: game.level.title } : null,
    badge,
    game,
  };
}

/**
 * One class's standings: first name and last initial only, never more. A
 * member in a class is ranked with that class; a member taking it at their
 * own pace, with everyone else at their own pace in the offering.
 */
async function leaderboardFor(db: AdminClient, loaded: Loaded): Promise<LeaderRow[] | null> {
  if (!loaded.course.game_mode || loaded.offering.show_leaderboard === false) return null;
  if (loaded.cohort && loaded.cohort.show_leaderboard === false) return null;
  let query = db.from("net_enrollments").select("id, member_id").eq("offering_id", loaded.offering.id);
  // Only filter by class once the column exists (migration 022), so the board keeps working before it.
  if (Object.prototype.hasOwnProperty.call(loaded.enrollment, "cohort_id")) {
    const cohortId = loaded.enrollment.cohort_id ?? null;
    query = cohortId ? query.eq("cohort_id", cohortId) : query.is("cohort_id", null);
  }
  const { data: enrollments } = await query;
  const list = (enrollments ?? []) as { id: string; member_id: string }[];
  if (list.length === 0) return [];
  const [{ data: events }, { data: members }] = await Promise.all([
    db.from("net_xp_events").select("enrollment_id, points").in("enrollment_id", list.map((e) => e.id)),
    db.from("members").select("id, full_name").in("id", list.map((e) => e.member_id)),
  ]);
  const totals = new Map<string, number>();
  for (const e of (events ?? []) as { enrollment_id: string; points: number }[]) {
    totals.set(e.enrollment_id, (totals.get(e.enrollment_id) ?? 0) + e.points);
  }
  const nameOf = new Map(((members ?? []) as { id: string; full_name: string | null }[]).map((m) => [m.id, m.full_name]));
  const short = (full: string | null | undefined) => {
    const parts = (full ?? "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "Classmate";
    return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
  };
  const rows = list
    .map((e) => ({ name: short(nameOf.get(e.member_id)), xp: totals.get(e.id) ?? 0, you: e.id === loaded.enrollment.id }))
    .sort((a, b) => b.xp - a.xp)
    .map((r, i) => ({ ...r, rank: i + 1 }));
  const top = rows.slice(0, 10);
  const me = rows.find((r) => r.you);
  return me && !top.includes(me) ? [...top, me] : top;
}

function ladderFor(loaded: Loaded): LadderRung[] | null {
  const def = CAREER_LADDERS[loaded.course.slug];
  if (!def || loaded.course.game_mode) return null;
  const chapters = chapterProgress(loaded);
  return def.map((r) => {
    const index = loaded.modules.findIndex((m) => m.seed_key === r.chapterKey);
    return { title: r.title, does: r.does, lit: index >= 0 && !!chapters[index]?.done };
  });
}

function certificateCode(): string {
  const hex = randomBytes(6).toString("hex").toUpperCase();
  return `FF-${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}`;
}

/** Shown when a step, answer or test couldn't be written. */
const NOT_SAVED = { success: false as const, error: "That didn't save. Check your connection and try again." };

/** PostgREST and Postgres codes for "that function / table / column isn't there" (a migration not applied yet). */
const MISSING_CODES = new Set(["PGRST202", "PGRST204", "42883", "42P01", "42703"]);
function isMissing(error: { code?: string; message?: string } | null): boolean {
  if (!error) return false;
  if (error.code && MISSING_CODES.has(error.code)) return true;
  return /schema cache|does not exist/i.test(error.message ?? "");
}

/** The fallback below is logged once per server process, not once per step. */
let completeItemFallbackLogged = false;

/** How a certificate names a framework. Others use the registry's short name (frameworkLabel). */
const CERTIFICATE_PHRASE: Record<string, string> = {
  techplus: "CompTIA Tech+ exam areas",
  cacte: "the California CTE ICT standards",
};

/** "Aligned to CompTIA Tech+ exam areas and the California CTE ICT standards". Null when the course isn't aligned to anything. */
function alignmentNote(course: NetCourse): string | null {
  const raw: unknown = course.alignment?.frameworks;
  const frameworks: unknown[] = Array.isArray(raw) ? raw : [];
  const labels = [
    ...new Set(
      frameworks
        .filter((f): f is string => typeof f === "string" && f.trim().length > 0)
        .map((f) => f.trim().toLowerCase())
        .map((id) => CERTIFICATE_PHRASE[id] ?? frameworkLabel(id))
    ),
  ];
  if (!labels.length) return null;
  const list =
    labels.length === 1
      ? labels[0]
      : labels.length === 2
        ? `${labels[0]} and ${labels[1]}`
        : `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
  return `Aligned to ${list}`;
}

/** Contact hours for a certificate: the chapters' contact minutes (else the course estimate) in hours, one decimal. */
function contactHours(loaded: Loaded): number | null {
  const minutes = selfPacedMinutesOf(loaded.modules, loaded.course.est_minutes);
  return minutes ? Math.round(minutes / 6) / 10 : null;
}

/** Issues the certificate once (a second call changes nothing). */
async function issueCertificate(db: AdminClient, loaded: Loaded): Promise<void> {
  const { data: member } = await db
    .from("members")
    .select("full_name, email")
    .eq("id", loaded.enrollment.member_id)
    .maybeSingle();
  const base = {
    enrollment_id: loaded.enrollment.id,
    member_id: loaded.enrollment.member_id,
    code: certificateCode(),
    member_name: (member?.full_name as string | null)?.trim() || "Member",
    course_title: loaded.course.title,
    org_name: loaded.offeringOrgName,
  };
  const { error } = await db.from("net_certificates").upsert(
    {
      ...base,
      course_id: loaded.course.id,
      contact_hours: contactHours(loaded),
      alignment_note: alignmentNote(loaded.course),
    },
    { onConflict: "enrollment_id", ignoreDuplicates: true }
  );
  // Before migration 022 the certificate has no course, hours or note columns: issue it without them.
  if (isMissing(error)) {
    await db.from("net_certificates").upsert(base, { onConflict: "enrollment_id", ignoreDuplicates: true });
  }
}

/** Finishing Forever Forward's facilitator course marks the member as trained (once; the first date stays). */
async function markFacilitatorTrained(db: AdminClient, loaded: Loaded): Promise<void> {
  if (!isFacilitatorCourse(loaded)) return;
  await db
    .from("members")
    .update({ facilitator_trained_at: new Date().toISOString() })
    .eq("id", loaded.enrollment.member_id)
    .is("facilitator_trained_at", null);
}

function isFacilitatorCourse(loaded: Loaded): boolean {
  return loaded.courseByHost && loaded.course.slug === FACILITATOR_COURSE_SLUG;
}

/**
 * Saves progress. Finishing is permanent: adding steps to a course later
 * never takes a completion (or a certificate) away from someone.
 *
 * `adding` is the step this call finishes, with the seconds spent on it.
 * net_complete_item() records it in one go (a dated row in
 * net_item_completions, and the id added to the enrollment's list), so two
 * tabs finishing steps at once can't drop each other's. Percent and status
 * are then worked out from the fresh list. Before migration 022 the function
 * isn't there, so the list is merged here instead: read it fresh, add the
 * step, write the union.
 *
 * Returns null when the row couldn't be read or written, so callers can tell
 * the member it didn't save instead of moving them on.
 */
async function writeProgress(
  db: AdminClient,
  loaded: Loaded,
  adding: { itemId: string; seconds?: number | null } | null
): Promise<{ percent: number; completed: boolean } | null> {
  let added: string[] = [];
  let mergeHere = false;
  if (adding) {
    const item = loaded.items.find((i) => i.id === adding.itemId);
    const { data, error } = await db.rpc("net_complete_item", {
      p_enrollment: loaded.enrollment.id,
      p_item: adding.itemId,
      p_module: item?.module_id ?? null,
      p_seconds: clampSeconds(adding.seconds, STEP_SECONDS_CAP),
    });
    if (error) {
      if (!isMissing(error)) return null;
      if (!completeItemFallbackLogged) {
        completeItemFallbackLogged = true;
        console.warn(
          `[learning] net_complete_item() isn't available (${error.code ?? "no code"}: ${error.message}). ` +
            "Saving finished steps the old way until migration 022 is applied."
        );
      }
      mergeHere = true;
      added = [adding.itemId];
    } else {
      // Null means the enrollment row is gone.
      if (!Array.isArray(data)) return null;
      added = (data as unknown[]).filter((id): id is string => typeof id === "string");
    }
  }

  const { data: fresh, error: readError } = await db
    .from("net_enrollments")
    .select("completed_item_ids, status, completed_at")
    .eq("id", loaded.enrollment.id)
    .maybeSingle();
  if (readError || !fresh) return null;
  const freshIds = (Array.isArray(fresh.completed_item_ids) ? fresh.completed_item_ids : []) as string[];
  loaded.enrollment.completed_item_ids = [...new Set([...freshIds, ...added])];
  // Another tab may have finished the course since `loaded` was read.
  if (fresh.status === "completed") {
    loaded.enrollment.status = "completed";
    loaded.enrollment.completed_at = (fresh.completed_at as string | null) ?? loaded.enrollment.completed_at;
  }

  const p = progressOf(loaded);
  const now = new Date().toISOString();
  const wasComplete = loaded.enrollment.status === "completed";
  const completed = wasComplete || p.allDone;
  const update: Record<string, unknown> = {
    percent: completed ? 100 : p.percent,
    status: completed ? "completed" : "in_progress",
    completed_at: completed ? loaded.enrollment.completed_at ?? now : null,
    last_activity_at: now,
  };
  // With the database function the list is already written; writing it again could drop another tab's step.
  if (mergeHere) update.completed_item_ids = loaded.enrollment.completed_item_ids;
  const { error: writeError } = await db.from("net_enrollments").update(update).eq("id", loaded.enrollment.id);
  if (writeError) return null;

  if (completed) {
    if (loaded.course.awards_certificate) await issueCertificate(db, loaded);
    await markFacilitatorTrained(db, loaded);
  }
  return { percent: completed ? 100 : p.percent, completed };
}

const strip = (q: NetQuestion): LearnerQuestion => ({ id: q.id, prompt: q.prompt, options: q.options });
const score = (a: { score: number; total: number; passed: boolean } | null): TestScore | null =>
  a ? { score: a.score, total: a.total, passed: a.passed } : null;

/**
 * A course test's questions. The post-test uses its own questions when the
 * course has any, else the pre-test's. (Whether there is a post-test step at
 * all still depends on the course having post-test questions.)
 */
function testQuestionsFor(loaded: Loaded, kind: "pretest" | "posttest" | "final"): NetQuestion[] {
  const own = loaded.courseQuestions.filter((q) => q.kind === kind);
  if (kind === "posttest" && own.length === 0) return loaded.courseQuestions.filter((q) => q.kind === "pretest");
  if (kind === "final" && mergedEnding(loaded)) return finalSitting(loaded);
  return own;
}

/** How many questions the last sitting has when the post-test is folded into the final. */
const LAST_SITTING = 20;

/**
 * Signature courses end in one sitting, not two: the post-test's own questions
 * (so the skill gain from the pre-test is measured exactly as before) plus
 * enough of the final exam's to make LAST_SITTING, picked to cover the
 * objectives the post-test covers least. The first time it's submitted, the
 * post-test's share is saved as the post-test too. A member who passed the
 * final before this change but never took the post-test gets it on its own.
 */
function mergedEnding(loaded: Loaded): boolean {
  if (loaded.course.tier !== "signature") return false;
  const post = loaded.courseQuestions.filter((q) => q.kind === "posttest");
  const fin = loaded.courseQuestions.filter((q) => q.kind === "final");
  if (!post.length || !fin.length) return false;
  const finalPassed = loaded.attempts.some((a) => a.kind === "final" && a.passed);
  const postTaken = loaded.attempts.some((a) => a.kind === "posttest");
  return !(finalPassed && !postTaken);
}

function finalSitting(loaded: Loaded): NetQuestion[] {
  const post = loaded.courseQuestions.filter((q) => q.kind === "posttest");
  const fin = loaded.courseQuestions.filter((q) => q.kind === "final");
  const room = Math.max(0, LAST_SITTING - post.length);
  const seen = new Map<string, number>();
  for (const q of post) if (q.objective_key) seen.set(q.objective_key, (seen.get(q.objective_key) ?? 0) + 1);
  const picked: NetQuestion[] = [];
  const left = [...fin];
  while (picked.length < room && left.length) {
    // The final question whose objective has the fewest questions so far; ties keep course order.
    let best = 0;
    for (let i = 1; i < left.length; i++) {
      const a = seen.get(left[i].objective_key ?? "") ?? 0;
      const b = seen.get(left[best].objective_key ?? "") ?? 0;
      if (a < b) best = i;
    }
    const [q] = left.splice(best, 1);
    picked.push(q);
    if (q.objective_key) seen.set(q.objective_key, (seen.get(q.objective_key) ?? 0) + 1);
  }
  const order = new Map(fin.map((q, i) => [q.id, i]));
  picked.sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
  return [...post, ...picked];
}

/** Every chapter objective by key, in course order, with its chapter. */
function objectiveIndex(loaded: Loaded): Map<string, { text: string; chapterTitle: string; chapterId: string; order: number }> {
  const index = new Map<string, { text: string; chapterTitle: string; chapterId: string; order: number }>();
  for (const m of loaded.modules) {
    for (const o of objectivesOf(m)) {
      if (!index.has(o.key)) index.set(o.key, { text: o.text, chapterTitle: m.title, chapterId: m.id, order: index.size });
    }
  }
  return index;
}

/** The objectives behind the questions answered wrong, each once, in course order. Untagged questions are left out. */
function missedObjectives(loaded: Loaded, questions: NetQuestion[], answers: Record<string, number>): MissedObjective[] {
  const index = objectiveIndex(loaded);
  const hits = new Map<string, { order: number; missed: MissedObjective }>();
  for (const q of questions) {
    if (answers[q.id] === q.correct_index) continue;
    const key = (q.objective_key ?? "").trim();
    const o = key ? index.get(key) : undefined;
    if (!o || hits.has(key)) continue;
    hits.set(key, {
      order: o.order,
      missed: { key, text: o.text, chapterTitle: o.chapterTitle, chapterId: o.chapterId },
    });
  }
  return [...hits.values()].sort((a, b) => a.order - b.order).map((h) => h.missed);
}

/** Right answers out of questions asked, per objective. Null when no question has an objective. */
function objectiveScores(questions: NetQuestion[], answers: Record<string, number>): ObjectiveScores | null {
  const out: ObjectiveScores = {};
  for (const q of questions) {
    const key = (q.objective_key ?? "").trim();
    if (!key) continue;
    const row = out[key] ?? { score: 0, total: 0 };
    row.total += 1;
    if (answers[q.id] === q.correct_index) row.score += 1;
    out[key] = row;
  }
  return Object.keys(out).length ? out : null;
}

/** When the next final exam try may start, or null when it can start now. */
function waitUntil(finals: { passed: boolean; created_at: string | null }[]): string | null {
  const at = finalRetryAt(finals);
  return at && Date.parse(at) > Date.now() ? at : null;
}

/** 18 or older by birth date. With no birth date on file, an adult when the org doesn't take minors. */
function isAdultMember(dateOfBirth: string | null | undefined, orgServesMinors: boolean): boolean {
  if (dateOfBirth) {
    const age = ageOn(dateOfBirth);
    return age !== null && age >= ADULT_AGE;
  }
  return !orgServesMinors;
}

/**
 * The player's steps, in the order a member takes them. `memberId` picks up
 * their saved lesson choices; `label` turns a chapter's opening time into
 * words.
 */
async function buildSteps(
  db: AdminClient,
  loaded: Loaded,
  memberId: string,
  locks: Map<string, string>,
  label: (at: string | null) => string | null,
  sponsors: Record<number, SponsorView>
): Promise<PlayerStep[]> {
  const p = progressOf(loaded);
  const signature = loaded.course.tier === "signature";
  const moduleOf = new Map(loaded.modules.map((m) => [m.id, m]));
  const steps: PlayerStep[] = [];
  const lessonIds = loaded.items.map((i) => i.lesson_id).filter((id): id is string => !!id);
  const [{ data: lessons }, { data: choices }] = await Promise.all([
    lessonIds.length
      ? db.from("net_lessons").select("id, title, summary, est_minutes").in("id", lessonIds)
      : Promise.resolve({ data: [] }),
    lessonIds.length
      ? db
          .from("net_lesson_choices")
          .select("lesson_id, style, lens, lens_label")
          .eq("member_id", memberId)
          .in("lesson_id", lessonIds)
      : Promise.resolve({ data: [] }),
  ]);
  const lessonById = new Map(
    ((lessons ?? []) as { id: string; title: string; summary: string | null; est_minutes: number | null }[]).map(
      (l) => [l.id, l]
    )
  );
  const choiceByLesson = new Map(
    ((choices ?? []) as { lesson_id: string; style: string; lens: string; lens_label: string | null }[]).map(
      (c) => [c.lesson_id, { style: c.style, lens: c.lens, lensLabel: c.lens_label }]
    )
  );
  const testStep = (kind: "pretest" | "posttest" | "final", title: string, done: boolean, moduleId: string | null) => {
    // An empty form (no questions of this kind) means no step at all.
    if (!p.has(kind)) return null;
    const questions = testQuestionsFor(loaded, kind);
    if (!questions.length) return null;
    const finals = loaded.attempts.filter((a) => a.kind === "final");
    const lastTry = p.last(kind);
    const missed =
      kind === "final" && !p.finalDone && lastTry?.answers
        ? missedObjectives(loaded, questions, lastTry.answers)
        : null;
    return {
      type: kind,
      key: kind,
      moduleId,
      title,
      questions: questions.map(strip),
      done,
      last: score(lastTry),
      retryAt: kind === "final" ? waitUntil(finals) : null,
      missed,
      opensLabel: label(stepOpensAt(locks, { test: kind })),
    } as PlayerStep;
  };

  const itemSteps: PlayerStep[] = [];
  for (const item of loaded.items) {
    const base = {
      key: item.id,
      itemId: item.id,
      moduleId: item.module_id,
      done: p.done.has(item.id),
      opensLabel: label(stepOpensAt(locks, { moduleId: item.module_id })),
    };
    switch (item.kind) {
      case "segment":
        itemSteps.push({
          ...base,
          type: "segment",
          title: item.title,
          body: item.body ?? "",
          role: item.role,
          imageUrl: item.image_url,
        });
        break;
      case "lesson": {
        const l = item.lesson_id ? lessonById.get(item.lesson_id) : undefined;
        if (!l) break; // lesson was removed from the library
        itemSteps.push({
          ...base,
          type: "lesson",
          lessonId: l.id,
          title: item.title || l.title,
          summary: l.summary,
          estMinutes: l.est_minutes,
          questions: loaded.lessonQuestions.filter((q) => q.lesson_id === l.id).map(strip),
          last: score(p.last("lesson", l.id)),
          choice: choiceByLesson.get(l.id) ?? null,
        });
        break;
      }
      case "reflection": {
        const r = loaded.responses.get(item.id);
        itemSteps.push({
          ...base,
          type: "reflection",
          title: item.title,
          prompt: item.body ?? "",
          answer: r?.body ?? "",
          savedAt: r?.updated_at ?? null,
          quick: quickOptions(item.scene_config),
        });
        break;
      }
      case "action": {
        const r = loaded.responses.get(item.id);
        const mission = missionConfig(item.scene_config);
        itemSteps.push({
          ...base,
          type: "action",
          title: item.title,
          body: item.body ?? "",
          checklist: item.checklist,
          checked: r?.checked ?? [],
          accepted: r?.accepted ?? false,
          proofPrompt: mission.proofPrompt,
          answer: r?.body ?? "",
          together: mission.together,
        });
        break;
      }
      case "interactive":
        itemSteps.push({
          ...base,
          type: "interactive",
          title: item.title,
          body: item.body ?? "",
          scene: item.scene ?? "",
          sceneConfig: item.scene_config,
          sponsorSlot: item.module_id ? moduleOf.get(item.module_id)?.sponsor_slot ?? null : null,
        });
        break;
      case "sponsor": {
        // An empty slot is simply skipped.
        const sponsor = item.sponsor_slot ? sponsors[item.sponsor_slot] : undefined;
        if (sponsor) {
          itemSteps.push({ ...base, type: "sponsor", title: `Presented by ${sponsor.name}`, slot: item.sponsor_slot!, sponsor });
        }
        break;
      }
    }
  }

  const firstModule = loaded.modules[0]?.id ?? null;
  const lastModule = loaded.modules[loaded.modules.length - 1]?.id ?? null;
  const pre = testStep(
    "pretest",
    loaded.course.game_mode ? "Baseline run" : "Before you start",
    p.pretestDone,
    signature ? firstModule : null
  );
  const fin = testStep("final", "Final exam", p.finalDone, signature ? lastModule : null);
  // Folded into the final's one sitting, the post-test has no step of its own.
  const post = mergedEnding(loaded) ? null : testStep("posttest", "After the course", p.posttestDone, signature ? lastModule : null);
  const ending = [fin, post].filter((s): s is PlayerStep => !!s);

  if (signature) {
    // The course speaks first, then checks in; the last words come after the exam.
    // "Speaks first" runs up to and including the first talk step, so a course
    // can open on a short lab (Tech Ready Youth's teaser), then its rules, and
    // only then ask the pre-test.
    const lastStep = itemSteps[itemSteps.length - 1];
    const closer = lastStep?.type === "segment" ? itemSteps.pop()! : null;
    const firstTalk = itemSteps.findIndex((s) => s.type === "segment");
    const opening = itemSteps.splice(0, firstTalk >= 0 ? firstTalk + 1 : Math.min(1, itemSteps.length));
    steps.push(...opening);
    if (pre) steps.push(pre);
    steps.push(...itemSteps, ...ending);
    if (closer) steps.push(closer);
  } else {
    if (pre) steps.push(pre);
    steps.push(...itemSteps, ...ending);
  }
  return steps;
}

/**
 * Present mode for an admin or instructor who isn't enrolled in the offering:
 * the course's steps with nothing filled in, and no enrollment made. When
 * they are enrolled, `enrollmentId` says so and the page sends them to their
 * own player instead.
 */
export async function getPresentation(orgId: string, offeringId: string): Promise<ActionResult<PresentationData>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const memberId = access.viewer.member.id;
  const { data: mine } = await db
    .from("net_enrollments")
    .select("id")
    .eq("offering_id", offeringId)
    .eq("member_id", memberId)
    .maybeSingle();
  const loaded = await loadForPresenting(db, orgId, memberId, offeringId);
  if (!loaded || loaded.offering.org_id !== orgId) return { success: false, error: "This course isn't available." };
  const sponsors = await sponsorsFor(db, loaded.course.id);
  const steps = await buildSteps(db, loaded, memberId, new Map(), () => null, sponsors);
  return {
    success: true,
    data: {
      enrollmentId: (mine?.id as string | undefined) ?? null,
      orgId,
      title: loaded.course.title,
      tier: loaded.course.tier ?? "standard",
      stageTheme: loaded.course.stage_theme,
      modules: loaded.modules.map((m) => ({
        id: m.id,
        title: m.title,
        summary: m.summary,
        coverImageUrl: m.cover_image_url,
        coverScene: m.cover_scene,
        facilitatorNotes: m.facilitator_notes,
        sponsorSlot: m.sponsor_slot,
        opensLabel: null,
      })),
      sponsors,
      steps,
    },
  };
}

export async function getPlayer(orgId: string, enrollmentId: string): Promise<ActionResult<PlayerData>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const memberId = access.viewer.member.id;
  const loaded = await loadEnrollment(db, orgId, memberId, enrollmentId);
  if (!loaded) return { success: false, error: "We couldn't find that course in your learning." };

  const locked = lockFor(loaded, access.canTeach);
  const p = progressOf(loaded);
  const profile = await profileFor(db, memberId);
  const signature = loaded.course.tier === "signature";
  const sponsors = await sponsorsFor(db, loaded.course.id);
  const locks = chapterLocks(loaded, access.canTeach);
  const tz = loaded.cohort?.timezone;
  const label = (at: string | null) => (at ? formatOpens(at, tz) : null);

  const steps = locked ? [] : await buildSteps(db, loaded, memberId, locks, label, sponsors);

  const { data: cert } = await db
    .from("net_certificates")
    .select("code")
    .eq("enrollment_id", enrollmentId)
    .maybeSingle();
  let previewSponsors: SponsorView[] | null = null;
  if (access.canTeach && signature) {
    previewSponsors = await readSponsors((fields) =>
      db
        .from("net_sponsors")
        .select(fields)
        .or(`is_sample.eq.true,org_id.eq.${loaded.course.org_id},org_id.eq.${orgId}`)
        .order("name")
    );
  }
  const completed = loaded.enrollment.status === "completed" || p.allDone;
  const c = loaded.course;
  const collectStepFeedback = !!c.collect_step_feedback;

  // Survey and "was this clear" answers so far. These tables come with
  // migration 022; before it they read as empty.
  const [{ data: surveyRow }, { data: feedbackRows }] = await Promise.all([
    db.from("net_surveys").select("ratings, comment").eq("enrollment_id", enrollmentId).maybeSingle(),
    collectStepFeedback
      ? db.from("net_step_feedback").select("item_id, clear").eq("enrollment_id", enrollmentId)
      : Promise.resolve({ data: [] }),
  ]);
  const stepFeedback: Record<string, boolean> = {};
  for (const f of (feedbackRows ?? []) as { item_id: string; clear: boolean }[]) stepFeedback[f.item_id] = f.clear;
  const survey = surveyRow
    ? {
        ratings:
          surveyRow.ratings && typeof surveyRow.ratings === "object" ? (surveyRow.ratings as Record<string, number>) : {},
        comment: (surveyRow.comment as string | null) ?? null,
      }
    : null;

  return {
    success: true,
    data: {
      enrollmentId,
      orgId,
      orgName: loaded.offeringOrgName,
      course: {
        title: c.title,
        audience: c.audience,
        passThreshold: c.pass_threshold,
        tier: c.tier ?? "standard",
        tagline: c.tagline,
        stageTheme: c.stage_theme,
        gameMode: c.game_mode,
        planTitle: c.plan_title,
        awardsCertificate: c.awards_certificate,
        nextStep: c.next_step_label && c.next_step_url ? { label: c.next_step_label, url: c.next_step_url } : null,
        madeBy: c.org_id === orgId ? null : loaded.courseOrgName,
        facilitatorCourse: isFacilitatorCourse(loaded),
        collectStepFeedback,
      },
      delivery: loaded.offering.delivery,
      scheduleNote: loaded.cohort?.schedule_note || loaded.offering.schedule_note,
      cohort: loaded.cohort ? { id: loaded.cohort.id, name: loaded.cohort.name } : null,
      isAdult: isAdultMember(access.viewer.member.date_of_birth, access.org.serves_minors),
      stepFeedback,
      survey,
      locked,
      modules: loaded.modules.map((m) => ({
        id: m.id,
        title: m.title,
        summary: m.summary,
        coverImageUrl: m.cover_image_url,
        coverScene: m.cover_scene,
        // Notes go to the org's admins and instructors by role, whatever class (if any) their own enrollment is in.
        facilitatorNotes: access.canTeach ? m.facilitator_notes : null,
        sponsorSlot: m.sponsor_slot,
        opensLabel: label(locks.get(m.id) ?? null),
      })),
      sponsors,
      steps,
      percent: completed ? 100 : p.percent,
      status: completed ? "completed" : "in_progress",
      prefs: {
        style: profile.style,
        lens: profile.lens,
        lensLabel: profile.lensLabel ?? lensLabel(profile.lens),
        isSet: profile.isSet,
      },
      engineOn: engineEnabled(),
      pretestScore: score(p.last("pretest")),
      posttestScore: score(p.last("posttest")),
      canTeach: access.canTeach,
      previewSponsors,
      certificateCode: (cert?.code as string | undefined) ?? null,
      game: c.game_mode ? { ...(await gameState(db, loaded)), leaderboard: await leaderboardFor(db, loaded) } : null,
      ladder: ladderFor(loaded),
      nextStepAsked: await nextStepAskedFor(db, enrollmentId),
    },
  };
}

/** Whether this enrollment already asked for the next step (net_interest, kind next_step, migration 031). */
async function nextStepAskedFor(db: AdminClient, enrollmentId: string): Promise<boolean> {
  const { data, error } = await db
    .from("net_interest")
    .select("id")
    .eq("enrollment_id", enrollmentId)
    .eq("kind", "next_step")
    .limit(1);
  return !error && !!data?.length;
}

/**
 * Marks a step finished. `seconds` is the time the member spent on it with
 * the tab in view (capped at 30 minutes).
 */
/**
 * How a lab was done (net_item_completions.lab_result, migration 031).
 * "skipped" only marks a lab with nothing recorded yet; anything else
 * replaces a skip (a skipped lab finished later counts as finished), and
 * nothing replaces "finished". Before migration 031 this does nothing.
 */
async function recordLabResult(db: AdminClient, enrollmentId: string, itemId: string, result: LabResult): Promise<void> {
  const base = () => db.from("net_item_completions").update({ lab_result: result }).eq("enrollment_id", enrollmentId).eq("item_id", itemId);
  const { error } =
    result === "skipped"
      ? await base().is("lab_result", null)
      : result === "finished"
        ? await base().or("lab_result.is.null,lab_result.eq.skipped")
        : await base().or("lab_result.is.null,lab_result.eq.skipped");
  if (error && !isMissing(error)) console.warn(`[learning] lab result not saved: ${error.message}`);
}

/** A mission's proof question and "do it together" tag (its scene_config). */
function missionConfig(config: unknown): { proofPrompt: string | null; together: boolean } {
  const c = (config ?? {}) as { proofPrompt?: unknown; together?: unknown };
  const prompt = typeof c.proofPrompt === "string" ? c.proofPrompt.trim() : "";
  return { proofPrompt: prompt || null, together: c.together === true };
}

/** A proof answer this long or longer counts (a word, a number, a name). */
const PROOF_MIN_CHARS = 2;

export async function completeItem(
  orgId: string,
  enrollmentId: string,
  itemId: string,
  seconds?: number,
  /** For a lab: whether its checklist (or challenge) was finished. A skipped lab earns no points; finishing it later does. */
  opts?: { finished?: boolean }
): Promise<ActionResult<{ percent: number; completed: boolean; gain: XpGain | null }>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const loaded = await loadEnrollment(db, orgId, access.viewer.member.id, enrollmentId);
  if (!loaded || lockFor(loaded, access.canTeach)) return NOT_ALLOWED;
  const item = loaded.items.find((i) => i.id === itemId);
  if (!item) return { success: false, error: "That step isn't in this course." };
  // Journal steps finish through saveResponse, so the writing can't be skipped.
  if (item.kind === "reflection" || item.kind === "action") {
    return { success: false, error: "Save your answer to finish this step." };
  }
  const opensAt = stepOpensAt(chapterLocks(loaded, access.canTeach), { moduleId: item.module_id });
  if (opensAt) return notOpenYet(loaded, opensAt);

  const result = await writeProgress(db, loaded, { itemId, seconds });
  if (!result) return NOT_SAVED;
  const skipped = item.kind === "interactive" && opts?.finished === false;
  if (item.kind === "interactive") await recordLabResult(db, loaded.enrollment.id, itemId, skipped ? "skipped" : "finished");
  const gain = await award(db, loaded, [
    skipped ? null : { reason: `step:${itemId}`, points: XP[item.kind as keyof typeof XP] ?? 0 },
    chapterGrant(loaded, itemId),
  ]);
  revalidatePath(orgPath(access.org.slug), "layout");
  return { success: true, data: { ...result, gain } };
}

/**
 * A moment inside an interactive scene: a task done, or a boss challenge
 * beaten. Points only; it never changes progress.
 */
export async function recordSceneEvent(
  orgId: string,
  enrollmentId: string,
  itemId: string,
  event: { type: "task"; id: string } | { type: "challenge-complete"; seconds: number }
): Promise<ActionResult<{ gain: XpGain | null }>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const loaded = await loadEnrollment(db, orgId, access.viewer.member.id, enrollmentId);
  if (!loaded || lockFor(loaded, access.canTeach)) return NOT_ALLOWED;
  const item = loaded.items.find((i) => i.id === itemId);
  if (!item || item.kind !== "interactive") return { success: false, error: "That step isn't in this course." };
  if (!loaded.course.game_mode) return { success: true, data: { gain: null } };
  const opensAt = stepOpensAt(chapterLocks(loaded, access.canTeach), { moduleId: item.module_id });
  if (opensAt) return notOpenYet(loaded, opensAt);

  if (event.type === "task") {
    if (!/^[a-z0-9-]{1,40}$/.test(event.id)) return { success: false, error: "Unknown task." };
    const { count } = await db
      .from("net_xp_events")
      .select("id", { count: "exact", head: true })
      .eq("enrollment_id", enrollmentId)
      .like("reason", `task:${itemId}:%`);
    if ((count ?? 0) >= MAX_TASKS_PER_SCENE) return { success: true, data: { gain: null } };
    const gain = await award(db, loaded, [{ reason: `task:${itemId}:${event.id}`, points: XP.task }]);
    return { success: true, data: { gain } };
  }

  const challenge = (item.scene_config as Record<string, unknown>).challenge === true;
  if (!challenge) return { success: false, error: "This scene has no challenge." };
  const seconds = Number(event.seconds);
  if (!Number.isFinite(seconds) || seconds < 0) return { success: false, error: "Unknown time." };
  // The speed bonus is decided by the first clear only. Each reason is paid
  // once, so `boss:` being on record means this challenge was already cleared,
  // and a faster rerun must not add `boss-fast:` afterwards. The time comes
  // from the browser, so one too short to be a real run earns no bonus either.
  // If the lookup fails there's no bonus: the clear itself is still recorded.
  const { count: cleared } = await db
    .from("net_xp_events")
    .select("id", { count: "exact", head: true })
    .eq("enrollment_id", enrollmentId)
    .eq("reason", `boss:${itemId}`);
  const fast = cleared === 0 && seconds >= 5 && seconds <= BOSS_PAR_SECONDS;
  const gain = await award(db, loaded, [
    { reason: `boss:${itemId}`, points: XP.boss },
    fast ? { reason: `boss-fast:${itemId}`, points: XP.bossFast } : null,
  ]);
  return { success: true, data: { gain } };
}

/**
 * The discussion thread for one chapter, in the member's own org: found by
 * key, or opened on first use. Everyone in the org taking the course shares it.
 */
export async function openChapterThread(
  orgId: string,
  enrollmentId: string,
  moduleId: string
): Promise<ActionResult<{ postId: string }>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const loaded = await loadEnrollment(db, orgId, access.viewer.member.id, enrollmentId);
  if (!loaded) return NOT_ALLOWED;
  const chapter = loaded.modules.find((m) => m.id === moduleId);
  if (!chapter) return { success: false, error: "That chapter isn't in this course." };
  // A class talks among itself; everyone at their own pace shares the org-wide thread (the key it always had).
  const cohort = loaded.cohort;
  const key = `chapter:${loaded.course.id}:${chapter.id}${cohort ? `:cohort:${cohort.id}` : ""}`;
  const who = cohort ? `everyone in ${cohort.name}` : `everyone here taking ${loaded.course.title}`;

  const find = async () =>
    (await db.from("net_posts").select("id").eq("org_id", orgId).eq("thread_key", key).maybeSingle()).data as { id: string } | null;
  const existing = await find();
  if (existing) return { success: true, data: { postId: existing.id } };

  const { data, error } = await db
    .from("net_posts")
    .insert({
      org_id: orgId,
      author_id: null,
      kind: "discussion",
      thread_key: key,
      title: `${loaded.course.title}: ${chapter.title}${cohort ? ` (${cohort.name})` : ""}`.slice(0, 160),
      body: `This is the place to talk about ${chapter.title} with ${who}. What landed for you? What are you trying this week? How did the mission go?\n\nYour journal stays private. Only what you post here is shared.`,
    })
    .select("id")
    .single();
  if (error || !data) {
    // Someone else opened it a moment ago.
    const again = await find();
    if (again) return { success: true, data: { postId: again.id } };
    return { success: false, error: error?.message ?? "Could not open the discussion." };
  }
  revalidatePath(orgPath(access.org.slug, "discussions"));
  return { success: true, data: { postId: data.id as string } };
}

/* --------------------------------------------------------------------------
 * Journal: reflections and missions. Private to the member who wrote them.
 * ------------------------------------------------------------------------ */

/** A written journal entry of at least this many words earns its full points. */
const WRITTEN_WORDS = 12;

/** The options of a one-tap reflection, or null for a written one. */
function quickOptions(config: unknown): string[] | null {
  const quick = (config as { quick?: unknown } | null)?.quick;
  return Array.isArray(quick) && quick.length >= 2 && quick.every((o) => typeof o === "string") ? (quick as string[]) : null;
}

export async function saveResponse(
  orgId: string,
  enrollmentId: string,
  itemId: string,
  /** `seconds`: time on the step, sent when it finishes (`complete` or `accept`). */
  input: { body?: string; checked?: number[]; accept?: boolean; complete?: boolean; seconds?: number }
): Promise<ActionResult<{ percent: number; completed: boolean; stepDone: boolean; savedAt: string; gain: XpGain | null }>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const memberId = access.viewer.member.id;
  const loaded = await loadEnrollment(db, orgId, memberId, enrollmentId);
  if (!loaded || lockFor(loaded, access.canTeach)) return NOT_ALLOWED;
  const item = loaded.items.find((i) => i.id === itemId);
  if (!item || (item.kind !== "reflection" && item.kind !== "action")) {
    return { success: false, error: "That step isn't in this course." };
  }
  const opensAt = stepOpensAt(chapterLocks(loaded, access.canTeach), { moduleId: item.module_id });
  if (opensAt) return notOpenYet(loaded, opensAt);

  const existing = loaded.responses.get(itemId);
  const body = (input.body ?? existing?.body ?? "").slice(0, 8000);
  const checked = [
    ...new Set(
      (input.checked ?? existing?.checked ?? []).filter(
        (n) => Number.isInteger(n) && n >= 0 && n < item.checklist.length
      )
    ),
  ].sort((a, b) => a - b);
  const accepted = !!input.accept || (existing?.accepted ?? false);

  const finishing = !!input.complete || !!input.accept;
  if (finishing && item.kind === "reflection" && body.trim().length < 2) {
    return { success: false, error: "Write a few words first. Only you will see them." };
  }
  // A mission is done with proof: at least one item ticked, or its question
  // answered. Checked here, not only on the page.
  if (finishing && item.kind === "action" && !(existing?.accepted ?? false)) {
    const { proofPrompt } = missionConfig(item.scene_config);
    const answered = !!proofPrompt && body.trim().length >= PROOF_MIN_CHARS;
    // A mission with nothing to tick and no question has nothing to prove.
    const nothingToProve = item.checklist.length === 0 && !proofPrompt;
    if (checked.length === 0 && !answered && !nothingToProve) {
      return {
        success: false,
        error: proofPrompt
          ? "Tick at least one thing you did, or answer the question, to finish this mission."
          : "Tick at least one thing you did to finish this mission.",
      };
    }
  }
  const now = new Date().toISOString();
  const { error } = await db.from("net_responses").upsert(
    {
      enrollment_id: enrollmentId,
      member_id: memberId,
      item_id: itemId,
      body,
      checked,
      accepted,
      completed_at: finishing ? existing?.completed_at ?? now : existing?.completed_at ?? null,
    },
    { onConflict: "enrollment_id,item_id" }
  );
  if (error) return { success: false, error: error.message };

  const progress = progressOf(loaded);
  let result = { percent: progress.percent, completed: loaded.enrollment.status === "completed" };
  const alreadyDone = loaded.enrollment.completed_item_ids.includes(itemId);
  let gain: XpGain | null = null;
  // A journal entry pays for thought, not for typing two letters: a one-tap
  // answer or a short note earns the base points, and a written answer of
  // WRITTEN_WORDS or more earns the rest, whenever it gets there (an entry
  // grown later still counts, once).
  const quick = item.kind === "reflection" && quickOptions(item.scene_config) !== null;
  const wroteEnough =
    item.kind === "reflection" && !quick && body.trim().split(/\s+/).filter(Boolean).length >= WRITTEN_WORDS;
  const writingGrant = wroteEnough ? { reason: `writing:${itemId}`, points: XP.reflection - XP.quick } : null;
  if (finishing && !alreadyDone) {
    // The answer is saved by now; the step only counts once progress is too.
    const written = await writeProgress(db, loaded, { itemId, seconds: input.seconds });
    if (!written) return NOT_SAVED;
    result = written;
    gain = await award(db, loaded, [
      { reason: `step:${itemId}`, points: item.kind === "action" ? XP.action : XP.quick },
      writingGrant,
      chapterGrant(loaded, itemId),
    ]);
    revalidatePath(orgPath(access.org.slug), "layout");
  } else if (writingGrant && (alreadyDone || existing?.completed_at)) {
    gain = await award(db, loaded, [writingGrant]);
  }
  return {
    success: true,
    data: { ...result, stepDone: alreadyDone || finishing, savedAt: now, gain },
  };
}

export interface JournalEntry {
  itemId: string;
  type: "reflection" | "action";
  title: string;
  prompt: string;
  answer: string;
  checklist: string[];
  checked: number[];
  accepted: boolean;
  updatedAt: string | null;
}

export interface JournalData {
  enrollmentId: string;
  courseTitle: string;
  planTitle: string;
  memberName: string;
  chapters: { title: string; entries: JournalEntry[] }[];
}

export async function getJournal(orgId: string, enrollmentId: string): Promise<ActionResult<JournalData>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const loaded = await loadEnrollment(db, orgId, access.viewer.member.id, enrollmentId);
  if (!loaded) return { success: false, error: "We couldn't find that journal." };

  const groups = new Map<string, { title: string; entries: JournalEntry[] }>();
  const order: string[] = [];
  const moduleTitle = new Map(loaded.modules.map((m) => [m.id, m.title]));
  for (const item of loaded.items) {
    if (item.kind !== "reflection" && item.kind !== "action") continue;
    const key = item.module_id ?? "none";
    if (!groups.has(key)) {
      groups.set(key, { title: moduleTitle.get(item.module_id ?? "") ?? loaded.course.title, entries: [] });
      order.push(key);
    }
    const r = loaded.responses.get(item.id);
    groups.get(key)!.entries.push({
      itemId: item.id,
      type: item.kind,
      title: item.title,
      prompt: item.body ?? "",
      answer: r?.body ?? "",
      checklist: item.checklist,
      checked: r?.checked ?? [],
      accepted: r?.accepted ?? false,
      updatedAt: r?.updated_at ?? null,
    });
  }
  return {
    success: true,
    data: {
      enrollmentId,
      courseTitle: loaded.course.title,
      planTitle: loaded.course.plan_title || "My journal",
      memberName: access.viewer.member.full_name || access.viewer.member.email,
      chapters: order.map((k) => groups.get(k)!),
    },
  };
}

export interface GradedTest {
  score: number;
  total: number;
  passed: boolean;
  /**
   * Answers and explanations. Empty for the pre-test (so it can't be used as
   * an answer key) and for a final exam that hasn't been passed yet.
   */
  review: { id: string; correct: boolean; correctIndex: number; explanation: string | null }[];
  /** Final exam not passed: the chapter objectives to go back over. */
  missedObjectives: MissedObjective[];
  /** Final exam not passed: when the next try may start, if there's a wait. */
  retryAt: string | null;
  percent: number;
  completed: boolean;
  gain: XpGain | null;
  /** The last sitting's post-test share, when this submission saved it (the after-the-course score). */
  post?: TestScore | null;
}

/**
 * Grades and saves one try at a lesson quiz or a course test.
 *
 * - Lesson quizzes: any number of tries, answers shown.
 * - Pre-test and post-test: once each per enrollment.
 * - Final exam: until it's passed, the result is the score and the objectives
 *   to review, never the answers. After two failed tries, each new try waits
 *   10 minutes from the last one.
 *
 * `seconds` is how long the member spent on it (tab in view).
 */
export async function submitTest(
  orgId: string,
  enrollmentId: string,
  target: { kind: QuestionKind; lessonId?: string },
  answers: Record<string, number>,
  seconds?: number
): Promise<ActionResult<GradedTest>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const memberId = access.viewer.member.id;
  const loaded = await loadEnrollment(db, orgId, memberId, enrollmentId);
  if (!loaded || lockFor(loaded, access.canTeach)) return NOT_ALLOWED;

  const lessonModuleId =
    target.kind === "lesson"
      ? loaded.items.find((i) => i.kind === "lesson" && i.lesson_id === target.lessonId)?.module_id ?? null
      : null;
  const opensAt = stepOpensAt(chapterLocks(loaded, access.canTeach), { test: target.kind, lessonModuleId });
  if (opensAt) return notOpenYet(loaded, opensAt);

  const questions =
    target.kind === "lesson"
      ? loaded.lessonQuestions.filter((q) => q.lesson_id === target.lessonId)
      : testQuestionsFor(loaded, target.kind);
  if (questions.length === 0) return { success: false, error: "There are no questions here." };
  if (questions.some((q) => typeof answers[q.id] !== "number")) {
    return { success: false, error: "Answer every question first." };
  }

  const earlier = loaded.attempts.filter((a) => a.kind === target.kind);
  if ((ONE_TIME_TESTS as readonly QuestionKind[]).includes(target.kind) && earlier.length > 0) {
    return { success: false, error: "You've already taken this one, and your answers are saved. Go on to the next step." };
  }
  if (target.kind === "final") {
    const wait = waitUntil(earlier);
    if (wait) {
      const minutes = Math.max(1, Math.ceil((Date.parse(wait) - Date.now()) / 60000));
      return {
        success: false,
        error: `Take a short break first. You can try the exam again in ${minutes} minute${minutes === 1 ? "" : "s"}.`,
      };
    }
  }

  let correctCount = 0;
  const review = questions.map((q) => {
    const correct = answers[q.id] === q.correct_index;
    if (correct) correctCount += 1;
    return { id: q.id, correct, correctIndex: q.correct_index, explanation: q.explanation };
  });
  const total = questions.length;
  // Only the final exam has a pass mark. Everything else is a check-in.
  const passed =
    target.kind === "final"
      ? Math.round((correctCount / total) * 100) >= loaded.course.pass_threshold
      : true;
  // Keep only the answers to these questions.
  const kept: Record<string, number> = {};
  for (const q of questions) kept[q.id] = answers[q.id];

  const row = {
    enrollment_id: enrollmentId,
    member_id: memberId,
    kind: target.kind,
    lesson_id: target.kind === "lesson" ? target.lessonId : null,
    score: correctCount,
    total,
    passed,
    answers: kept,
  };
  const extra = {
    objective_scores: objectiveScores(questions, kept),
    seconds: clampSeconds(seconds, TEST_SECONDS_CAP),
  };
  // The last sitting holds the post-test's questions too: the first time it's
  // submitted, their share is saved as the post-test, so the gain from the
  // pre-test is measured on the same form as before.
  const postIds = new Set(loaded.courseQuestions.filter((q) => q.kind === "posttest").map((q) => q.id));
  const recordPost =
    target.kind === "final" && mergedEnding(loaded) && !loaded.attempts.some((a) => a.kind === "posttest");
  const { data: saved, error: attemptError } = await db
    .from("net_attempts")
    .insert({ ...row, ...extra })
    .select("created_at")
    .single();
  let createdAt = (saved?.created_at as string | undefined) ?? null;
  if (attemptError) {
    // Before migration 022 attempts have no objective_scores or seconds.
    if (!isMissing(attemptError)) return NOT_SAVED;
    const { data: plain, error: plainError } = await db.from("net_attempts").insert(row).select("created_at").single();
    if (plainError) return NOT_SAVED;
    createdAt = (plain?.created_at as string | undefined) ?? null;
  }
  if (recordPost) {
    const postQs = questions.filter((q) => postIds.has(q.id));
    const postAnswers: Record<string, number> = {};
    for (const q of postQs) postAnswers[q.id] = kept[q.id];
    const postScore = postQs.filter((q) => kept[q.id] === q.correct_index).length;
    const postRow = { ...row, kind: "posttest", score: postScore, total: postQs.length, passed: true, answers: postAnswers };
    const { error: postError } = await db
      .from("net_attempts")
      .insert({ ...postRow, objective_scores: objectiveScores(postQs, postAnswers), seconds: extra.seconds });
    if (postError) {
      if (!isMissing(postError)) return NOT_SAVED;
      const { error: plainPost } = await db.from("net_attempts").insert(postRow);
      if (plainPost) return NOT_SAVED;
    }
    loaded.attempts.push({
      kind: "posttest",
      lesson_id: null,
      score: postScore,
      total: postQs.length,
      passed: true,
      created_at: createdAt ?? new Date().toISOString(),
      answers: postAnswers,
    });
  }
  loaded.attempts.push({
    kind: target.kind,
    lesson_id: target.kind === "lesson" ? target.lessonId ?? null : null,
    score: correctCount,
    total,
    passed,
    created_at: createdAt ?? new Date().toISOString(),
    answers: kept,
  });
  // A test finishes no step of its own, but its result can finish the course.
  const progress = await writeProgress(db, loaded, null);
  if (!progress) return NOT_SAVED;
  const pct = Math.round((correctCount / total) * 100);
  const gain = await award(db, loaded, [
    target.kind === "pretest" ? { reason: "pretest", points: XP.pretest } : null,
    target.kind === "final" && passed ? { reason: "final", points: XP.final } : null,
    target.kind === "lesson" && pct >= 70 ? { reason: `quiz:${target.lessonId}`, points: XP.quizPass } : null,
    target.kind === "lesson" && pct === 100 ? { reason: `quiz-perfect:${target.lessonId}`, points: XP.quizPerfect } : null,
  ]);
  revalidatePath(orgPath(access.org.slug), "layout");

  // The final exam's answers stay hidden until it has been passed (now or before).
  const finalPassed = target.kind === "final" && loaded.attempts.some((a) => a.kind === "final" && a.passed);
  const hideAnswers = target.kind === "pretest" || (target.kind === "final" && !finalPassed);
  const finals = loaded.attempts.filter((a) => a.kind === "final");

  return {
    success: true,
    data: {
      score: correctCount,
      total,
      passed,
      review: hideAnswers ? [] : review,
      missedObjectives: target.kind === "final" && !passed ? missedObjectives(loaded, questions, kept) : [],
      retryAt: target.kind === "final" && !finalPassed ? waitUntil(finals) : null,
      ...progress,
      gain,
      post: recordPost ? score(loaded.attempts.find((a) => a.kind === "posttest") ?? null) : null,
    },
  };
}

/* --------------------------------------------------------------------------
 * Pick up where you left off
 * ------------------------------------------------------------------------ */

/**
 * The member's most recent course in progress in this org, and the step to
 * open it at: the first step they haven't finished. Null when nothing is in
 * progress.
 */
export async function getResumePoint(orgId: string): Promise<ActionResult<ResumePoint | null>> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: rows } = await db
    .from("net_enrollments")
    .select("id, offering_id, percent, completed_item_ids, last_activity_at, created_at")
    .eq("org_id", orgId)
    .eq("member_id", access.viewer.member.id)
    .eq("status", "in_progress")
    .eq("access", "active")
    .order("last_activity_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false })
    .limit(1);
  const e = (rows ?? [])[0] as
    | { id: string; offering_id: string; percent: number; completed_item_ids: unknown }
    | undefined;
  if (!e) return { success: true, data: null };

  const { data: offering } = await db.from("net_offerings").select("course_id").eq("id", e.offering_id).maybeSingle();
  if (!offering) return { success: true, data: null };
  const [{ data: course }, { data: items }, { data: modules }] = await Promise.all([
    db.from("net_courses").select("title").eq("id", offering.course_id).maybeSingle(),
    db
      .from("net_course_items")
      .select("id, kind, title, lesson_id, module_id")
      .eq("course_id", offering.course_id)
      .order("position"),
    db.from("net_course_modules").select("id, title").eq("course_id", offering.course_id),
  ]);
  if (!course) return { success: true, data: null };

  const done = new Set(Array.isArray(e.completed_item_ids) ? (e.completed_item_ids as string[]) : []);
  const list = (items ?? []) as { id: string; kind: string; title: string | null; lesson_id: string | null; module_id: string | null }[];
  const next = list.find((i) => i.kind !== "sponsor" && !done.has(i.id)) ?? null;
  let stepTitle = next?.title?.trim() || null;
  if (next && !stepTitle && next.lesson_id) {
    const { data: lesson } = await db.from("net_lessons").select("title").eq("id", next.lesson_id).maybeSingle();
    stepTitle = (lesson?.title as string | undefined) ?? null;
  }
  const chapter = next?.module_id
    ? ((modules ?? []) as { id: string; title: string }[]).find((m) => m.id === next.module_id) ?? null
    : null;

  return {
    success: true,
    data: {
      enrollmentId: e.id,
      courseTitle: course.title as string,
      chapterTitle: chapter?.title ?? null,
      stepTitle,
      stepKey: next?.id ?? null,
      percent: typeof e.percent === "number" ? e.percent : 0,
    },
  };
}

/* --------------------------------------------------------------------------
 * Instructor overrides: pass a step for a learner, or start it over.
 * For the people who run the learner's class (lib/network/class-access.ts).
 * ------------------------------------------------------------------------ */

export interface LearnerStepsChapter {
  id: string | null;
  title: string;
  steps: {
    id: string;
    title: string;
    kind: string;
    done: boolean;
    /** Passed by an instructor rather than finished by the learner. */
    passed: boolean;
    /** Labs: how it was done (null: before this was recorded, counted as finished). */
    labResult?: LabResult | null;
    /** Missions: what they ticked, and their answer to the mission's question. */
    mission?: { ticked: number; of: number; proofPrompt: string | null; answer: string } | null;
  }[];
}

async function classEnrollment(orgId: string, classId: string, enrollmentId: string) {
  const ctx = await classAccess(orgId, classId);
  if (!ctx || typeof enrollmentId !== "string" || !enrollmentId) return null;
  const { data: enrollment } = await ctx.db
    .from("net_enrollments")
    .select("*")
    .eq("id", enrollmentId)
    .eq("org_id", orgId)
    .eq("cohort_id", classId)
    .maybeSingle();
  if (!enrollment) return null;
  const loaded = await loadAround(ctx.db, enrollment as NetEnrollment, true);
  return loaded ? { ...ctx, loaded } : null;
}

/** A learner's steps, chapter by chapter, with which are done (and which an instructor passed). */
export async function getLearnerSteps(
  orgId: string,
  classId: string,
  enrollmentId: string
): Promise<ActionResult<{ name: string; percent: number; chapters: LearnerStepsChapter[] }>> {
  const ctx = await classEnrollment(orgId, classId, enrollmentId);
  if (!ctx) return NOT_ALLOWED;
  const { db, loaded } = ctx;
  const [{ data: passedRows }, { data: member }, labRows] = await Promise.all([
    db.from("net_item_completions").select("item_id").eq("enrollment_id", enrollmentId).not("passed_by", "is", null),
    db.from("members").select("full_name").eq("id", loaded.enrollment.member_id).maybeSingle(),
    db
      .from("net_item_completions")
      .select("item_id, lab_result")
      .eq("enrollment_id", enrollmentId)
      .then((r) => (r.error ? [] : ((r.data ?? []) as { item_id: string; lab_result: LabResult | null }[]))),
  ]);
  const passed = new Set((passedRows ?? []).map((r) => r.item_id as string));
  const labResultOf = new Map(labRows.map((r) => [r.item_id, r.lab_result]));
  const done = new Set(loaded.enrollment.completed_item_ids);
  const items = loaded.items.filter(counts);
  const chapters: LearnerStepsChapter[] = loaded.modules.map((m) => ({ id: m.id, title: m.title, steps: [] }));
  const byId = new Map(chapters.map((c) => [c.id, c]));
  const loose: LearnerStepsChapter = { id: null, title: "Other steps", steps: [] };
  for (const i of items) {
    (byId.get(i.module_id ?? "") ?? loose).steps.push({
      id: i.id,
      title: i.title,
      kind: i.kind,
      done: done.has(i.id),
      passed: passed.has(i.id),
      labResult: i.kind === "interactive" && done.has(i.id) ? labResultOf.get(i.id) ?? null : undefined,
      // Missions only: never reflections, which stay private to the learner.
      mission:
        i.kind === "action"
          ? {
              ticked: loaded.responses.get(i.id)?.checked.length ?? 0,
              of: i.checklist.length,
              proofPrompt: missionConfig(i.scene_config).proofPrompt,
              answer: missionConfig(i.scene_config).proofPrompt ? loaded.responses.get(i.id)?.body ?? "" : "",
            }
          : null,
    });
  }
  if (loose.steps.length) chapters.push(loose);
  return {
    success: true,
    data: {
      name: (member?.full_name as string | null) ?? "Learner",
      percent: progressOf(loaded).percent,
      chapters: chapters.filter((c) => c.steps.length > 0),
    },
  };
}

/**
 * Passes a step for a learner (done = true: it counts as finished, marked as
 * passed by the instructor), or starts it over (done = false: it's not
 * finished any more; anything they wrote is kept for them to edit).
 */
export async function setLearnerStep(
  orgId: string,
  classId: string,
  enrollmentId: string,
  itemId: string,
  done: boolean
): Promise<ActionResult<{ percent: number }>> {
  const ctx = await classEnrollment(orgId, classId, enrollmentId);
  if (!ctx) return NOT_ALLOWED;
  const { db, loaded, me } = ctx;
  const item = loaded.items.find((i) => i.id === itemId);
  if (!item || !counts(item)) return { success: false, error: "That step isn't in this course." };

  if (done) {
    if (loaded.enrollment.completed_item_ids.includes(itemId)) {
      // A lab they skipped: passing it counts it as finished from now on.
      if (item.kind === "interactive") {
        await db.from("net_item_completions").update({ passed_by: me }).eq("enrollment_id", enrollmentId).eq("item_id", itemId).eq("lab_result", "skipped");
        await recordLabResult(db, enrollmentId, itemId, "passed");
      }
      return { success: true, data: { percent: progressOf(loaded).percent } };
    }
    const result = await writeProgress(db, loaded, { itemId, seconds: null });
    if (!result) return NOT_SAVED;
    await db.from("net_item_completions").update({ passed_by: me }).eq("enrollment_id", enrollmentId).eq("item_id", itemId);
    if (item.kind === "interactive") await recordLabResult(db, enrollmentId, itemId, "passed");
    revalidatePath(orgPath(ctx.access.org.slug), "layout");
    return { success: true, data: { percent: result.percent } };
  }

  // Start over: take the step off the finished list and recount.
  await db.from("net_item_completions").delete().eq("enrollment_id", enrollmentId).eq("item_id", itemId);
  const { data: fresh } = await db.from("net_enrollments").select("completed_item_ids").eq("id", enrollmentId).maybeSingle();
  const ids = (Array.isArray(fresh?.completed_item_ids) ? fresh.completed_item_ids : []) as string[];
  const { error } = await db
    .from("net_enrollments")
    .update({ completed_item_ids: ids.filter((id) => id !== itemId), status: "in_progress", completed_at: null })
    .eq("id", enrollmentId);
  if (error) return NOT_SAVED;
  loaded.enrollment.status = "in_progress";
  loaded.enrollment.completed_at = null;
  const result = await writeProgress(db, loaded, null);
  if (!result) return NOT_SAVED;
  revalidatePath(orgPath(ctx.access.org.slug), "layout");
  return { success: true, data: { percent: result.percent } };
}

/* --------------------------------------------------------------------------
 * Headset jobs count toward the course
 * ------------------------------------------------------------------------ */

/**
 * A headset job an instructor confirmed, and the learner finished: every lab
 * in the class's course that names the job's module (scene_config
 * .headsetModules, from the seed's `headsetModules`) counts as finished for
 * that learner, earning what a finished lab earns. Labs already finished are
 * left as they are; a skipped lab becomes finished. Only that learner's
 * enrollment in this class is touched.
 *
 * Called by confirmTurn (lib/actions/network/xr.ts) once the job is
 * confirmed. Checks everything again itself: the caller runs the class, the
 * org has headset practice switched on, and the job is confirmed, finished,
 * in this class and for that learner. Returns how many labs it counted.
 */
export async function creditHeadsetJob(orgId: string, classId: string, turnId: string): Promise<ActionResult<{ labs: number }>> {
  const ctx = await classAccess(orgId, classId);
  if (!ctx || !xrEnabled(ctx.access.org) || typeof turnId !== "string" || !turnId) return NOT_ALLOWED;
  const { db } = ctx;
  const { data: turn } = await db
    .from("net_xr_turns")
    .select("id, cohort_id, enrollment_id, module, status, done")
    .eq("id", turnId)
    .eq("cohort_id", classId)
    .maybeSingle();
  if (!turn || turn.status !== "confirmed" || turn.done !== true) return { success: true, data: { labs: 0 } };
  const loadedCtx = await classEnrollment(orgId, classId, turn.enrollment_id as string);
  if (!loadedCtx) return { success: true, data: { labs: 0 } };
  const { loaded } = loadedCtx;
  const jobModule = String(turn.module ?? "");
  const labs = loaded.items.filter((i) => i.kind === "interactive" && headsetModulesOf(i.scene_config).includes(jobModule));
  if (!labs.length) return { success: true, data: { labs: 0 } };

  const { data: rows, error: rowsError } = await db
    .from("net_item_completions")
    .select("item_id, lab_result")
    .eq("enrollment_id", loaded.enrollment.id)
    .in(
      "item_id",
      labs.map((l) => l.id)
    );
  const resultOf = new Map(
    (rowsError ? [] : ((rows ?? []) as { item_id: string; lab_result: string | null }[])).map((r) => [r.item_id, r.lab_result])
  );

  let counted = 0;
  for (const lab of labs) {
    const done = loaded.enrollment.completed_item_ids.includes(lab.id);
    // Already finished (or done before skips were recorded): nothing to do.
    if (done && labCountsFinished(resultOf.get(lab.id) ?? null)) continue;
    if (!done) {
      const written = await writeProgress(db, loaded, { itemId: lab.id, seconds: null });
      if (!written) continue;
    }
    await recordLabResult(db, loaded.enrollment.id, lab.id, "headset");
    await award(db, loaded, [{ reason: `step:${lab.id}`, points: XP.interactive }, chapterGrant(loaded, lab.id)]);
    counted += 1;
  }
  if (counted > 0) revalidatePath(orgPath(ctx.access.org.slug), "layout");
  return { success: true, data: { labs: counted } };
}
