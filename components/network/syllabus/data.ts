// Server-only loaders for the syllabus, the facilitator guide and their PDFs.
// Each one decides who may see a course before anything is loaded:
//
// - Public syllabus: a published Forever Forward (host-owned) signature course
//   with net_courses.public_syllabus = true. Anything else is "not found".
// - Facilitator guide and worksheets: Forever Forward staff, or an active
//   admin or instructor of an organization that owns or offers the course.
//
// Not a "use server" module: plain async helpers called from server
// components and route handlers. Never import this from a client component.

import { cache } from "react";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { loadSyllabus, type Syllabus } from "@/lib/network/syllabus";
import { PALETTES } from "@/components/network/scenes/theme";
import type { StageTheme } from "@/lib/network/types";
import type { Viewer } from "@/lib/network/access";

/* --------------------------------------------------------------------------
 * Look
 * ------------------------------------------------------------------------ */

export interface StageLook {
  theme: StageTheme;
  /** Cover band. */
  stage: string;
  /** The one accent line. */
  signal: string;
  /** Text on the stage color. */
  onStage: string;
  /** Muted text on the stage color. */
  mutedOnStage: string;
}

export function stageLook(theme: string | null | undefined): StageLook {
  const t: StageTheme = theme === "orbit" ? "orbit" : "ember";
  const p = PALETTES[t];
  return { theme: t, stage: p.bg, signal: p.signal, onStage: p.text, mutedOnStage: p.muted };
}

/** Until a credentialed reviewer signs off, the syllabus says so, in place of "Mapping reviewed by: ...". */
export const REVIEWER_PENDING = "Review by a credentialed California CTE teacher is in progress.";

/* --------------------------------------------------------------------------
 * What a syllabus or guide needs beyond loadSyllabus
 * ------------------------------------------------------------------------ */

export interface SampleScene {
  scene: string;
  label: string;
  config: Record<string, unknown>;
  stepKey: string | null;
}

export interface CourseExtras {
  look: StageLook;
  nextStepLabel: string | null;
  nextStepUrl: string | null;
  /** Who reviewed the mapping, from net_courses.alignment.reviewedBy. Null until someone fills it in. */
  reviewer: string | null;
  /** The organization that owns the course. */
  ownerName: string;
  ownerContactEmail: string | null;
  /** One interactive from the course, for the public page. Null when it has none. */
  sample: SampleScene | null;
}

export interface LoadedCourse {
  syllabus: Syllabus;
  extras: CourseExtras;
}

const SLUG = /^[a-z0-9][a-z0-9-]{0,79}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isCourseId(value: string): boolean {
  return UUID.test(value);
}

async function hostOrgIds(db: AdminClient): Promise<string[]> {
  const { data, error } = await db.from("net_orgs").select("id").eq("is_host", true);
  if (error) throw new Error(`syllabus: ${error.message}`);
  return ((data ?? []) as { id: string }[]).map((o) => o.id);
}

async function loadExtras(db: AdminClient, syllabus: Syllabus): Promise<CourseExtras> {
  const [courseRes, ownerRes] = await Promise.all([
    db
      .from("net_courses")
      .select("stage_theme, next_step_label, next_step_url, alignment")
      .eq("id", syllabus.course.id)
      .maybeSingle(),
    db.from("net_orgs").select("name, contact_email").eq("id", syllabus.course.orgId).maybeSingle(),
  ]);
  if (courseRes.error) throw new Error(`syllabus: ${courseRes.error.message}`);
  const row = (courseRes.data ?? {}) as {
    stage_theme?: string | null;
    next_step_label?: string | null;
    next_step_url?: string | null;
    alignment?: unknown;
  };
  const owner = (ownerRes.data ?? null) as { name?: string; contact_email?: string | null } | null;

  const rawAlignment = row.alignment && typeof row.alignment === "object" ? (row.alignment as Record<string, unknown>) : {};
  const reviewedBy = typeof rawAlignment.reviewedBy === "string" ? rawAlignment.reviewedBy.trim() : "";

  // The first interactive step in course order is the sample.
  const step = [...syllabus.chapters.flatMap((c) => c.steps), ...syllabus.otherSteps].find(
    (s) => s.kind === "interactive" && !!s.scene
  );
  let sample: SampleScene | null = null;
  if (step?.scene) {
    const { data } = await db.from("net_course_items").select("scene_config").eq("id", step.id).maybeSingle();
    const raw = (data as { scene_config?: unknown } | null)?.scene_config;
    const config = raw && typeof raw === "object" && !Array.isArray(raw) ? (raw as Record<string, unknown>) : {};
    // A sample is for looking around: no timed challenge.
    sample = { scene: step.scene, label: step.sceneLabel ?? step.title, config: { ...config, challenge: false }, stepKey: step.key };
  }

  const url = (row.next_step_url ?? "").trim();
  return {
    look: stageLook(row.stage_theme),
    nextStepLabel: (row.next_step_label ?? "").trim() || null,
    // Only site paths and web links; nothing else ends up in an href.
    nextStepUrl: url.startsWith("/") || /^https?:\/\//i.test(url) ? url : null,
    reviewer: reviewedBy || null,
    ownerName: owner?.name ?? "Forever Forward",
    ownerContactEmail: owner?.contact_email ?? null,
    sample,
  };
}

/* --------------------------------------------------------------------------
 * Public syllabus
 * ------------------------------------------------------------------------ */

function isPublic(s: Syllabus, hosts: string[]): boolean {
  return (
    s.course.tier === "signature" &&
    s.course.status === "published" &&
    s.course.publicSyllabus &&
    hosts.includes(s.course.orgId)
  );
}

/**
 * The public syllabus for a course slug, or null when there isn't one anyone
 * may read. Cached per request, so the page and its metadata share one load.
 */
export const getPublicSyllabus = cache(async (slug: string): Promise<LoadedCourse | null> => {
  let clean: string;
  try {
    clean = decodeURIComponent(slug).trim().toLowerCase();
  } catch {
    return null;
  }
  if (!SLUG.test(clean)) return null;
  const db = createAdminClient();
  const hosts = await hostOrgIds(db);
  for (const orgId of hosts) {
    const syllabus = await loadSyllabus(db, { slug: clean, orgId });
    if (syllabus && isPublic(syllabus, hosts)) return { syllabus, extras: await loadExtras(db, syllabus) };
  }
  return null;
});

interface PublicCourseRow {
  id: string;
  org_id: string;
  slug: string;
  tier: string | null;
  status: string;
  public_syllabus: boolean | null;
}

async function publicCourses(db: AdminClient, courseIds: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const ids = [...new Set(courseIds.filter(isCourseId))];
  if (!ids.length) return out;
  const [hosts, { data }] = await Promise.all([
    hostOrgIds(db),
    db.from("net_courses").select("id, org_id, slug, tier, status, public_syllabus").in("id", ids),
  ]);
  for (const c of (data ?? []) as PublicCourseRow[]) {
    if (c.tier === "signature" && c.status === "published" && c.public_syllabus && hosts.includes(c.org_id)) {
      out.set(c.id, c.slug);
    }
  }
  return out;
}

/** Course id to slug, for the courses whose syllabus anyone may read. */
export async function publicSyllabusSlugsForCourses(courseIds: string[]): Promise<Map<string, string>> {
  try {
    return await publicCourses(createAdminClient(), courseIds);
  } catch {
    return new Map();
  }
}

/** Offering id to course slug, for course cards whose course has a public syllabus. Best effort. */
export async function publicSyllabusSlugsForOfferings(offeringIds: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  if (!offeringIds.length) return out;
  try {
    const db = createAdminClient();
    const { data } = await db.from("net_offerings").select("id, course_id").in("id", offeringIds);
    const rows = (data ?? []) as { id: string; course_id: string }[];
    const slugs = await publicCourses(db, rows.map((r) => r.course_id));
    for (const r of rows) {
      const slug = slugs.get(r.course_id);
      if (slug) out.set(r.id, slug);
    }
  } catch {
    // A missing link is better than a broken directory.
  }
  return out;
}

/* --------------------------------------------------------------------------
 * Facilitator guide and worksheets
 * ------------------------------------------------------------------------ */

/**
 * May this viewer read the course's facilitator guide? Staff always may.
 * Anyone else must be an active admin or instructor of an active organization
 * that owns the course or offers it. Pass `orgId` to check one organization.
 */
export async function canReadGuide(
  db: AdminClient,
  viewer: Viewer | null,
  courseId: string,
  orgId?: string
): Promise<boolean> {
  if (!viewer || !isCourseId(courseId)) return false;
  const { data: course } = await db.from("net_courses").select("id, org_id").eq("id", courseId).maybeSingle();
  if (!course) return false;
  if (viewer.isStaff) return true;

  let memberships = db
    .from("net_org_members")
    .select("org_id")
    .eq("member_id", viewer.member.id)
    .eq("status", "active")
    .in("role", ["admin", "instructor"]);
  if (orgId) memberships = memberships.eq("org_id", orgId);
  const { data: rows } = await memberships;
  const candidate = [...new Set(((rows ?? []) as { org_id: string }[]).map((r) => r.org_id))];
  if (!candidate.length) return false;
  const { data: active } = await db.from("net_orgs").select("id").in("id", candidate).eq("status", "active");
  const orgIds = ((active ?? []) as { id: string }[]).map((o) => o.id);
  if (!orgIds.length) return false;

  if (orgIds.includes(course.org_id as string)) return true;
  const { data: offering } = await db
    .from("net_offerings")
    .select("id")
    .eq("course_id", courseId)
    .in("org_id", orgIds)
    .limit(1);
  return !!offering && offering.length > 0;
}

/** The course for the guide or worksheets. Check canReadGuide first. */
export async function loadGuideCourse(db: AdminClient, courseId: string): Promise<LoadedCourse | null> {
  if (!isCourseId(courseId)) return null;
  const syllabus = await loadSyllabus(db, { courseId });
  if (!syllabus) return null;
  return { syllabus, extras: await loadExtras(db, syllabus) };
}

/* --------------------------------------------------------------------------
 * Words shared by the pages and the PDFs
 * ------------------------------------------------------------------------ */

/** 95 -> "about 1.5 hours". Rounded to the nearest half hour. */
export function aboutHours(minutes: number | null): string | null {
  if (!minutes) return null;
  if (minutes < 45) return `about ${minutes} minutes`;
  const h = Math.round((minutes / 60) * 2) / 2;
  return `about ${h} ${h === 1 ? "hour" : "hours"}`;
}

/** How many instructor-led sessions: one per chapter that has a session length. */
export function sessionCount(s: Syllabus): number {
  return s.chapters.filter((c) => c.ledMinutes).length;
}

export function formLabel(kind: "pretest" | "posttest" | "final"): string {
  return kind === "pretest" ? "Pre-test" : kind === "posttest" ? "Post-test" : "Final exam";
}

/** A step as it appears in an outline chip. */
export function stepChip(step: { kind: string; title: string; sceneLabel: string | null; lessonTitle: string | null }): string | null {
  switch (step.kind) {
    case "lesson":
      return step.lessonTitle || step.title || null;
    case "interactive":
      return step.sceneLabel || step.title || null;
    case "reflection":
      return "Reflection";
    case "action":
      return "Mission";
    case "sponsor":
      return null;
    default:
      return step.title || null;
  }
}

/** "1 April 2026" style dates, for "checked" columns. YYYY-MM-DD in, words out. */
export function checkedDate(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

/** Father Forward (ember) shows the career ladder; Tech Ready Youth (orbit) shows next steps. */
export function leadsToCareers(look: StageLook): boolean {
  return look.theme === "ember";
}

export interface MeasureLine {
  label: string;
  text: string;
}

/** "How we measure it", for the syllabus page and PDF. Counts only: never questions or answers. */
export function measurement(s: Syllabus): MeasureLine[] {
  const out: MeasureLine[] = [];
  const pre = s.tests.forms.find((f) => f.kind === "pretest");
  const post = s.tests.forms.find((f) => f.kind === "posttest");
  const final = s.tests.forms.find((f) => f.kind === "final");
  const q = (n: number) => `${n} ${n === 1 ? "question" : "questions"}`;
  if (pre) {
    out.push({
      label: "Pre-test",
      text: `${q(pre.questions)} before the first chapter, on ${pre.objectives.length} of the course's objectives. It shows where each learner starts.`,
    });
  }
  // Signature courses end in one sitting: the post-test's questions plus enough
  // of the final's to make 20 (lib/actions/network/learning.ts, finalSitting).
  const merged = s.course.tier === "signature" && !!post && !!final;
  if (merged) {
    const extra = Math.max(0, Math.min(final.questions, 20 - post.questions));
    out.push({
      label: "Last sitting",
      text: `${q(post.questions + extra)} after the last chapter, in one sitting: the post-test's ${post.questions}${pre ? ", on the same objectives as the pre-test" : ""}, and ${extra} from the final exam. ${pre ? "Skill gain is the change from pre-test to post-test on those objectives. " : ""}The pass mark is ${s.course.passThreshold}% on the whole sitting.`,
    });
  }
  if (post && !merged) {
    out.push({
      label: "Post-test",
      text: pre
        ? `${q(post.questions)} after the last chapter, on the same objectives as the pre-test. Skill gain is the change from pre-test to post-test on those objectives.`
        : `${q(post.questions)} after the last chapter, on ${post.objectives.length} of the course's objectives.`,
    });
  }
  if (final && !merged) {
    out.push({ label: "Final exam", text: `${q(final.questions)}. The pass mark is ${s.course.passThreshold}%.` });
  }
  const total = s.chapters.reduce((n, c) => n + c.objectives.length, 0);
  if (total && (post || final)) {
    out.push({
      label: "Coverage",
      text: `${s.tests.assessed.length} of ${total} objectives are checked by the ${post && final ? "post-test or final exam" : post ? "post-test" : "final exam"}.`,
    });
  }
  if (s.course.awardsCertificate) {
    out.push({
      label: "Certificate",
      text: `Learners who finish every step${final ? " and pass the final exam" : ""} get a certificate with their name, the course, the organization that ran it, the date, the hours of instruction and a code anyone can check online.`,
    });
  }
  return out;
}

/** How the tests run with a group, for the facilitator guide. */
export function groupTesting(s: Syllabus): MeasureLine[] {
  const kinds = new Set(s.tests.forms.map((f) => f.kind));
  const out: MeasureLine[] = [];
  if (kinds.has("pretest")) {
    out.push({
      label: "Pre-test",
      text: "In the first session, before any teaching. Each learner answers on their own device. It shows where each person starts, so don't coach it.",
    });
  }
  if (s.course.tier === "signature" && kinds.has("posttest") && kinds.has("final")) {
    out.push({
      label: "Last sitting",
      text: `In the last session, after the last chapter, on each learner's own device: one sitting of about 20 questions. It holds the post-test (the same objectives as the pre-test, so the change between the two is the class's skill gain) and part of the final exam. The pass mark is ${s.course.passThreshold}%.`,
    });
  } else if (kinds.has("posttest")) {
    out.push({
      label: "Post-test",
      text: "In the last session, after the last chapter. It checks the same objectives as the pre-test, so the change between the two is the class's skill gain.",
    });
  }
  if (kinds.has("final") && !(s.course.tier === "signature" && kinds.has("posttest"))) {
    out.push({
      label: "Final exam",
      text: `At the end, on each learner's own device. The pass mark is ${s.course.passThreshold}%.`,
    });
  }
  out.push({
    label: "Keep it fair",
    text: "Don't read questions or answers aloud and don't share answers. The scores only mean something when each learner answers alone.",
  });
  return out;
}

export const FIRST_SESSION_CHECKLIST = [
  "Finish the facilitator course.",
  "Test the room's devices and Wi-Fi: open one interactive on each device.",
  "Print the worksheets, one per learner for each chapter.",
  "Decide whether to show the class leaderboard.",
  "Read the sensitive-topic notes for every chapter.",
  "Teaching learners under 18? Every facilitator in the room has cleared Live Scan and finished mandated-reporter training.",
];

/** A room check to run the day before the first session, and again if the room changes. */
export const ROOM_TECH_CHECK = [
  "Sign in on every device the class will use, as a test learner, and open chapter 1.",
  "Open one interactive on each device. If it says 3D isn't available, switch it to Diagram view: every task works there.",
  "Run a speed test with every device on the Wi-Fi at once. Write down the result.",
  "Check that the network doesn't block the Learning Network site. School and library filters sometimes do.",
  "Plug in the projector or TV and open Present mode. Read the smallest text from the back row.",
  "Count chargers and outlets. Bring a power strip.",
  "Print one set of worksheets and the answer key, in case the Wi-Fi goes down.",
];

/** What to do when something goes wrong in the room. Kept short enough to read mid-session. */
export const TROUBLESHOOTING: { problem: string; fix: string }[] = [
  { problem: "Someone can't sign in", fix: "Check they're using the email you added them with. \"Forgot password\" on the sign-in page sends them a new link." },
  { problem: "A learner isn't in the class", fix: "Add them by email in Manage, or from the waiting list. They see the course the next time they sign in." },
  { problem: "A teen is stuck at the parent OK", fix: "The parent or guardian approves from the email we sent, or resend it from Manage, then Members. A signed paper slip works too: choose Record consent there." },
  { problem: "An interactive won't load or is blank", fix: "Switch it to Diagram view. If that fails too, reload the page; progress is saved." },
  { problem: "The 3D is slow or the device gets hot", fix: "Use Diagram view on that device. Same tasks, same credit." },
  { problem: "The Wi-Fi goes down", fix: "Switch to the paper worksheets and the discussion questions. Online steps can be finished later." },
  { problem: "Not enough devices", fix: "Pair learners, one device per two, and swap who drives at each task. Or use paper for that chapter." },
  { problem: "A test score didn't save", fix: "Check the learner was signed in. If they took the pre-test on paper, enter their answers in the class's Learners tab." },
  { problem: "Something upsetting comes up", fix: "Follow the chapter's sensitive-topic note. If a minor may be at risk of harm, you are a mandated reporter: report it the same day." },
];

/** Turns a course title into a file name. */
export function fileSlug(text: string, fallback: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || fallback;
}
