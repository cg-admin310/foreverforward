// Types for the Forever Forward Learning Network (migrations 019 to 022, net_* tables).
//
// Fields added by migration 022 are optional here, so code written before it
// keeps compiling. In the database they are nullable or have a default.

export type OrgJoinMode = "open" | "approval";
export type OrgStatus = "active" | "suspended";
export type OrgRole = "admin" | "instructor" | "member";
export type OrgMemberStatus = "active" | "pending" | "disabled";

export interface NetOrg {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  about: string | null;
  logo_url: string | null;
  hero_image_url: string | null;
  primary_color: string;
  accent_color: string;
  website_url: string | null;
  contact_email: string | null;
  landing_headline: string | null;
  landing_body: string | null;
  landing_points: string[];
  join_mode: OrgJoinMode;
  is_host: boolean;
  /** Teens 13 to 17 may join, with a parent or guardian's consent. */
  serves_minors: boolean;
  /** Who can start posts and discussions. Members can always comment and report. */
  who_can_post: "everyone" | "leaders";
  /** Ask adult members the optional demographic questions (022). Never asked of anyone under 18. */
  collect_demographics?: boolean;
  status: OrgStatus;
  created_at: string;
  updated_at: string;
}

export interface NetOrgMember {
  id: string;
  org_id: string;
  member_id: string;
  role: OrgRole;
  status: OrgMemberStatus;
  created_at: string;
}

export interface NetLesson {
  id: string;
  org_id: string;
  title: string;
  topic: string;
  summary: string | null;
  body: string;
  key_points: string[];
  est_minutes: number | null;
  is_shared: boolean;
  status: "draft" | "published";
  /** The lesson's stable key in the content files (022). Null for lessons written in the app. */
  seed_key?: string | null;
  /** Terms this lesson introduces (022). */
  glossary?: GlossaryEntry[];
  created_at: string;
  updated_at: string;
}

export type CourseStatus = "draft" | "published" | "archived";

export interface NetCourse {
  id: string;
  org_id: string;
  title: string;
  slug: string;
  summary: string | null;
  audience: string | null;
  cover_image_url: string | null;
  est_minutes: number | null;
  pass_threshold: number;
  is_shared: boolean;
  status: CourseStatus;
  tier: CourseTier;
  tagline: string | null;
  accent_color: string | null;
  stage_theme: StageTheme | null;
  plan_title: string | null;
  awards_certificate: boolean;
  game_mode: boolean;
  next_step_label: string | null;
  next_step_url: string | null;
  /** What the course lines up with (022). */
  alignment?: CourseAlignment | null;
  /** The syllabus can be read without signing in (022). */
  public_syllabus?: boolean;
  version?: string | null;
  /** Newest first (022). */
  changelog?: CourseChangelogEntry[];
  /** Ask "Was this step clear?" after each step (022). */
  collect_step_feedback?: boolean;
  /** The live hands-on check an instructor marks in the last session (031). Null when the course has none. */
  hands_on_check?: HandsOnCheck | null;
  created_at: string;
  updated_at: string;
}

/** "signature" courses are Forever Forward's own format; only the host org can own one. */
export type CourseTier = "standard" | "signature";
export type StageTheme = "ember" | "orbit";

export type ItemKind = "segment" | "lesson" | "reflection" | "action" | "interactive" | "sponsor";
/** Signature-only step kinds. */
export const SIGNATURE_KINDS: ItemKind[] = ["reflection", "action", "interactive"];

export interface NetCourseModule {
  id: string;
  course_id: string;
  position: number;
  title: string;
  summary: string | null;
  cover_image_url: string | null;
  cover_scene: string | null;
  facilitator_notes: string | null;
  sponsor_slot: number | null;
  seed_key: string | null;
  /** What a learner can do after this chapter (022). */
  objectives?: CourseObjective[];
  /** Time on task when taken self-paced, in minutes (022). */
  contact_minutes?: number | null;
  /** Length of one instructor-led session of this chapter, in minutes (022). */
  led_minutes?: number | null;
  /** The facilitator guide, with the chapter's glossary inside it as `glossary` (022). */
  guide?: ChapterGuide | null;
}

export interface NetCourseItem {
  id: string;
  course_id: string;
  position: number;
  kind: ItemKind;
  title: string;
  body: string | null;
  lesson_id: string | null;
  module_id: string | null;
  image_url: string | null;
  role: "open" | "return" | null;
  checklist: string[];
  scene: string | null;
  scene_config: Record<string, unknown>;
  sponsor_slot: number | null;
  seed_key: string | null;
}

export type BusinessType = "store" | "restaurant" | "office" | "clinic" | "warehouse" | "school";

export interface NetSponsor {
  id: string;
  org_id: string;
  name: string;
  logo_url: string | null;
  logo_on_dark_url: string | null;
  primary_color: string;
  accent_color: string;
  font: string;
  message: string | null;
  link_url: string | null;
  /** A YouTube or Vimeo link as entered (migration 023). Missing before that migration runs. */
  video_url?: string | null;
  business_type: BusinessType;
  is_sample: boolean;
}

/** What a member sees of a sponsor. */
export type SponsorView = Pick<
  NetSponsor,
  | "id"
  | "name"
  | "logo_url"
  | "logo_on_dark_url"
  | "primary_color"
  | "accent_color"
  | "font"
  | "message"
  | "link_url"
  | "video_url"
  | "business_type"
  | "is_sample"
>;

export type QuestionKind = "lesson" | "pretest" | "posttest" | "final";

export interface NetQuestion {
  id: string;
  kind: QuestionKind;
  lesson_id: string | null;
  course_id: string | null;
  position: number;
  prompt: string;
  options: string[];
  correct_index: number;
  explanation: string | null;
  /** "q1", "q2", ... within one lesson quiz or one course test form (022). */
  seed_key?: string | null;
  /** The chapter objective this question checks (022). */
  objective_key?: string | null;
}

/** A question as a learner sees it: no answer key. */
export type LearnerQuestion = Pick<NetQuestion, "id" | "prompt" | "options">;

export type Delivery = "self_paced" | "instructor_led";

export interface NetOffering {
  id: string;
  org_id: string;
  course_id: string;
  delivery: Delivery;
  price_cents: number;
  starts_on: string | null;
  ends_on: string | null;
  schedule_note: string | null;
  instructor_id: string | null;
  /** Game-mode courses: show this class's leaderboard to its members. */
  show_leaderboard: boolean;
  status: "active" | "inactive";
  created_at: string;
}

export interface NetEnrollment {
  id: string;
  offering_id: string;
  org_id: string;
  member_id: string;
  access: "active" | "awaiting_payment";
  status: "in_progress" | "completed";
  completed_item_ids: string[];
  percent: number;
  last_activity_at: string | null;
  completed_at: string | null;
  /** The class this member is in, when the offering runs as classes (022). */
  cohort_id?: string | null;
  /** When the member was last sent a reminder (022). */
  last_reminded_at?: string | null;
  created_at: string;
}

export interface Attachment {
  url: string;
  name: string;
  type: string;
}

export interface NetPost {
  id: string;
  org_id: string;
  author_id: string | null;
  kind: "post" | "discussion";
  title: string | null;
  body: string;
  attachments: Attachment[];
  pinned: boolean;
  created_at: string;
}

export interface NetComment {
  id: string;
  post_id: string;
  author_id: string | null;
  body: string;
  created_at: string;
}

export interface NetEvent {
  id: string;
  org_id: string;
  offering_id: string | null;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  /** The class this event is a session of (022). */
  cohort_id?: string | null;
  /** Ids of the chapters this session covers (022). */
  module_ids?: string[];
  /** Instructional time to credit for attending, in minutes (022). */
  contact_minutes?: number | null;
}

export interface LearnerPrefs {
  style: string;
  lens: string;
  lensLabel: string | null;
}

export type ActionResult<T = void> = { success: boolean; data?: T; error?: string };

/* --------------------------------------------------------------------------
 * Migration 022: objectives, guides, alignment
 *
 * These mirror the content shapes in scripts/network-content/signature.ts
 * (SigObjective, SigGuide, SigAlignment). The seed copies one into the other.
 * ------------------------------------------------------------------------ */

/**
 * One thing a learner can do after a chapter. `key` is
 * "<chapter seed_key>.<n>" (for example "connected.2") and never changes.
 * `standards` are "<framework>:<code>" codes from lib/network/standards.ts.
 */
export interface CourseObjective {
  key: string;
  text: string;
  standards: string[];
}

export interface GlossaryEntry {
  term: string;
  meaning: string;
}

/** One row of a session plan. `stepKeys` are seed keys of the chapter's steps. */
export interface GuidePlanRow {
  minutes: number;
  label: string;
  stepKeys?: string[];
  how?: string;
}

export interface GuideDebrief {
  stepKey: string;
  ask: string[];
  lookFor: string;
}

/** For one lab: the usual wrong moves, and what to say when you see one. */
export interface GuideLabCoaching {
  stepKey: string;
  commonMistakes: { mistake: string; say: string }[];
}

/** net_courses.hands_on_check (031). */
export interface HandsOnCheck {
  title: string;
  intro: string;
  tasks: { key: string; text: string }[];
}

export interface GuideWorksheetPrompt {
  kind: "write" | "check" | "draw" | "match";
  text: string;
  lines?: number;
  items?: string[];
  /** Facilitator answer key: printed only on the answer-key copy, never on the learner's page. */
  answer?: string;
}

export interface GuideWorksheet {
  title: string;
  intro?: string;
  prompts: GuideWorksheetPrompt[];
}

/** net_course_modules.guide */
export interface ChapterGuide {
  materials?: string[];
  /** A 60 minute session. */
  plan60?: GuidePlanRow[];
  /** A 90 minute session. */
  plan90?: GuidePlanRow[];
  talkingPoints?: string[];
  discussion?: string[];
  debriefs?: GuideDebrief[];
  /** Per lab: common wrong moves and what to say. */
  labCoaching?: GuideLabCoaching[];
  /** Topics to handle with care. */
  sensitive?: string[];
  followUp?: string;
  notes?: string;
  worksheet?: GuideWorksheet;
  /** Terms this chapter introduces. The seed folds the chapter's glossary in here. */
  glossary?: GlossaryEntry[];
}

/** net_courses.alignment. Wording rule: "aligned to", never "approved by". */
export interface CourseAlignment {
  credential?: { name: string; note: string };
  /** Framework ids from lib/network/standards.ts. */
  frameworks: string[];
  logicModel?: { inputs: string[]; activities: string[]; outputs: string[]; outcomes: string[] };
}

export interface CourseChangelogEntry {
  version: string;
  /** YYYY-MM-DD */
  date: string;
  note: string;
}

/* --------------------------------------------------------------------------
 * Migration 022: classes, evidence, people data
 * ------------------------------------------------------------------------ */

/** 'open': every chapter is available. 'by_session': a chapter opens when its session has happened. */
export type CohortPacing = "open" | "by_session";
export type CohortStatus = "planned" | "active" | "closed";

/** One class inside an offering. */
export interface NetCohort {
  id: string;
  offering_id: string;
  org_id: string;
  name: string;
  instructor_id: string | null;
  starts_on: string | null;
  ends_on: string | null;
  timezone: string;
  schedule_note: string | null;
  pacing: CohortPacing;
  join_code: string | null;
  show_leaderboard: boolean;
  status: CohortStatus;
  /** Shown in the public "Find a class" list (migration 026). Missing before it's applied. */
  listed?: boolean;
  /** The course version this class started on. */
  course_version: string | null;
  created_at: string;
  updated_at: string;
}

export type AttendanceStatus = "present" | "late" | "excused" | "absent";

export interface NetAttendance {
  id: string;
  event_id: string;
  enrollment_id: string;
  status: AttendanceStatus;
  minutes: number | null;
  marked_by: string | null;
  marked_at: string | null;
}

/** One finished step. `completed_at` is null for steps finished before dates were kept. */
export interface NetItemCompletion {
  id: string;
  enrollment_id: string;
  item_id: string;
  module_id: string | null;
  completed_at: string | null;
  /** Time on the step, capped at 1800. */
  seconds: number | null;
}

/** net_attempts.objective_scores: right answers out of questions asked, per objective key. */
export type ObjectiveScores = Record<string, { score: number; total: number }>;

export interface NetAttempt {
  id: string;
  enrollment_id: string;
  member_id: string;
  kind: QuestionKind;
  lesson_id: string | null;
  score: number;
  total: number;
  passed: boolean;
  /** Chosen option index by question id. */
  answers: Record<string, number>;
  /** Null for attempts made before objectives were tracked (022). */
  objective_scores?: ObjectiveScores | null;
  /** How long the attempt took (022). */
  seconds?: number | null;
  created_at: string;
}

export interface NetCertificate {
  id: string;
  enrollment_id: string | null;
  member_id: string | null;
  code: string;
  member_name: string;
  course_title: string;
  org_name: string;
  issued_at: string;
  /** 022 */
  course_id?: string | null;
  /** 022 */
  contact_hours?: number | null;
  /** One line printed on the certificate, "Aligned to ..." (022). */
  alignment_note?: string | null;
}

/** Optional answers from an adult member who chose to give them. */
export interface NetMemberDemographics {
  member_id: string;
  zip: string | null;
  gender: string | null;
  race_ethnicity: string[];
  veteran: string | null;
  employment_status: string | null;
  education_level: string | null;
  covered_populations: string[];
  consented_at: string;
  updated_at: string;
}

/** End-of-course survey. `ratings` holds 1 to 5 by question id. */
export interface NetSurvey {
  id: string;
  enrollment_id: string;
  ratings: Record<string, number>;
  comment: string | null;
  created_at: string;
}

export type FollowupCheckpoint = 30 | 90;

/** What happened next, 30 and 90 days after finishing. */
export interface NetFollowup {
  id: string;
  enrollment_id: string;
  checkpoint: FollowupCheckpoint;
  in_training: boolean | null;
  credential: string | null;
  employed_it: boolean | null;
  in_school: boolean | null;
  note: string | null;
  recorded_by: string | null;
  recorded_at: string | null;
}

/** "Was this step clear?" */
export interface NetStepFeedback {
  id: string;
  enrollment_id: string;
  item_id: string;
  clear: boolean;
  comment: string | null;
  created_at: string;
}

export type OrgRequestStatus = "new" | "approved" | "declined";

/** An organization asking to join the network. */
export interface NetOrgRequest {
  id: string;
  org_name: string;
  contact_name: string;
  contact_email: string;
  about: string | null;
  audience: string | null;
  expected_learners: number | null;
  agreed_at: string | null;
  status: OrgRequestStatus;
  /** A staff user (users.id), not a member. */
  reviewed_by: string | null;
  reviewed_at: string | null;
  /** The organization created from this request. */
  org_id: string | null;
  /** Who they want to lead classes (migration 028; null on older requests). */
  lead_preference?: "own" | "forever_forward" | "not_sure" | null;
  courses?: string[] | null;
  wants_headsets?: boolean | null;
  created_at: string;
}

/** Columns 022 adds to `members`. */
export interface MemberLearningFields {
  facilitator_trained_at: string | null;
  learning_reminders: boolean;
}
