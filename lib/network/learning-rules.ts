// Rules the course player and the learning server actions share: how many
// times a test can be taken, how long to wait between final exam tries, time
// caps, the end-of-course survey questions, and date helpers that work in a
// class's own timezone.
//
// Plain module (not a server action file, no React): safe to import from
// server actions, server components and client components alike. The imports
// below are types only.

import type { PlayerModule, PlayerStep } from "@/lib/actions/network/learning";
import type { CourseTier, SponsorView, StageTheme } from "@/lib/network/types";

/* --------------------------------------------------------------------------
 * Tests
 * ------------------------------------------------------------------------ */

/** The pre-test and the post-test can each be submitted once per enrollment. */
export const ONE_TIME_TESTS = ["pretest", "posttest"] as const;

/** Failed final exam tries allowed before a wait is needed between tries. */
export const FINAL_FREE_FAILS = 2;

/** The wait before the next final exam try, once the free tries are used. */
export const FINAL_COOLDOWN_MS = 10 * 60 * 1000;

/**
 * When the next final exam try may start, from the member's final attempts so
 * far (oldest first or any order). Null when they can try now, or have passed.
 */
export function finalRetryAt(attempts: { passed: boolean; created_at: string | null }[]): string | null {
  if (attempts.some((a) => a.passed)) return null;
  const failed = attempts
    .map((a) => (a.created_at ? Date.parse(a.created_at) : NaN))
    .filter((t) => Number.isFinite(t))
    .sort((a, b) => a - b);
  if (failed.length < FINAL_FREE_FAILS) return null;
  return new Date(failed[failed.length - 1] + FINAL_COOLDOWN_MS).toISOString();
}

/** A chapter objective the member missed on the final exam. */
export interface MissedObjective {
  key: string;
  text: string;
  chapterTitle: string;
  /** The chapter (net_course_modules id), so the player can send them there. */
  chapterId: string;
}

/* --------------------------------------------------------------------------
 * Classes and resuming
 * ------------------------------------------------------------------------ */

/** A class of an offering that a member can join (planned or active). */
export interface OpenClass {
  id: string;
  name: string;
  startsOn: string | null;
  endsOn: string | null;
  scheduleNote: string | null;
  /** First name only. */
  instructorFirstName: string | null;
  status: "planned" | "active";
}

/** "about 6 hours", "about 1.5 hours", "about 40 minutes". */
export function hoursText(minutes: number): string {
  if (minutes < 60) return `about ${minutes} minutes`;
  const hours = Math.round((minutes / 60) * 2) / 2;
  return `about ${hours} hour${hours === 1 ? "" : "s"}`;
}

/** Where a member left off: their most recent course in progress. */
export interface ResumePoint {
  enrollmentId: string;
  courseTitle: string;
  chapterTitle: string | null;
  stepTitle: string | null;
  /** The player's step key (#hash) to open at, when there is one. */
  stepKey: string | null;
  percent: number;
}

/** What present mode needs for a course the presenter isn't enrolled in. */
export interface PresentationData {
  /** Set when the presenter is enrolled after all: open their own player instead. */
  enrollmentId: string | null;
  orgId: string;
  title: string;
  tier: CourseTier;
  stageTheme: StageTheme | null;
  modules: PlayerModule[];
  sponsors: Record<number, SponsorView>;
  steps: PlayerStep[];
}

/* --------------------------------------------------------------------------
 * Time on task
 * ------------------------------------------------------------------------ */

/** Longest time counted for one step, in seconds (the database caps it too). */
export const STEP_SECONDS_CAP = 30 * 60;

/** Longest time counted for one test attempt, in seconds. */
export const TEST_SECONDS_CAP = 2 * 60 * 60;

/** A whole number of seconds between 0 and `cap`, or null when it isn't a number. */
export function clampSeconds(value: unknown, cap: number): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return Math.min(cap, Math.max(0, Math.round(value)));
}

/* --------------------------------------------------------------------------
 * End-of-course survey and step feedback
 * ------------------------------------------------------------------------ */

export interface SurveyQuestion {
  id: string;
  text: string;
}

/** Rated 1 to 5. The ids are stored in net_surveys.ratings: never rename them. */
export const SURVEY_QUESTIONS: SurveyQuestion[] = [
  { id: "worth_time", text: "The course was worth my time" },
  { id: "can_use", text: "I can use what I learned" },
  { id: "clear", text: "The lessons were clear" },
  { id: "recommend", text: "I'd tell a friend to take it" },
];

export const SURVEY_COMMENT_MAX = 2000;
export const FEEDBACK_COMMENT_MAX = 1000;

/* --------------------------------------------------------------------------
 * The facilitator course
 * ------------------------------------------------------------------------ */

/**
 * Forever Forward's course for people who lead its courses. Finishing it (the
 * host org's course with this slug) marks the member as a trained facilitator.
 * Same value as FACILITATOR_COURSE_SLUG in scripts/network-content.
 */
export const FACILITATOR_COURSE_SLUG = "leading-a-forever-forward-course";

/* --------------------------------------------------------------------------
 * Dates in a class's timezone
 * ------------------------------------------------------------------------ */

/** Offerings without a class keep their dates in Los Angeles time. */
export const DEFAULT_TIMEZONE = "America/Los_Angeles";

function zone(timeZone: string | null | undefined): string {
  if (!timeZone) return DEFAULT_TIMEZONE;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone });
    return timeZone;
  } catch {
    return DEFAULT_TIMEZONE;
  }
}

/** The calendar date (YYYY-MM-DD) at `at` in `timeZone`. */
export function dateIn(timeZone: string | null | undefined, at: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: zone(timeZone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(at);
}

/** "Tue, Dec 9, 6:00 PM PST": when something opens, in the class's timezone. */
export function formatOpens(iso: string, timeZone: string | null | undefined): string {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: zone(timeZone),
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  }).format(new Date(iso));
}
