// Progress: the shapes and the small pure helpers, safe to import from both
// server and client code (nothing here touches the database, and the only
// imports are types and the class date helpers). The reading is in
// lib/network/progress.ts, which is server only.

import { addDays, isTimeZone, weekdayOf, zonedParts } from "@/lib/network/cohorts";
import type { AttendanceStatus } from "@/lib/network/types";

/* --------------------------------------------------------------------------
 * Shapes
 * ------------------------------------------------------------------------ */

export type LabState = "finished" | "skipped" | "headset" | "passed" | "not_done";

export const LAB_STATE_LABEL: Record<LabState, string> = {
  finished: "Finished",
  skipped: "Skipped",
  headset: "Done on a headset",
  passed: "Passed by instructor",
  not_done: "Not done yet",
};

export interface ProgressRecord {
  enrollmentId: string;
  /** Full name for adults. First name and last initial for anyone under 18. */
  name: string;
  /** Under 18 (or no birth date on file in an org that takes teens). */
  minor: boolean;
  status: "in_progress" | "completed";
  percent: number;
  enrolledAt: string;
  completedAt: string | null;
  lastActivityAt: string | null;
  chapters: { id: string; title: string; done: number; total: number }[];
  chaptersDone: number;
  /** Minutes marked present or late at class sessions. */
  attendedMinutes: number;
  /** Self-paced minutes on steps and tests. */
  taskMinutes: number;
  attendance: {
    /** Sessions of the class where anyone was marked present. */
    held: number;
    present: number;
    late: number;
    excused: number;
    absent: number;
    /** Held sessions with no mark for this learner. */
    notMarked: number;
    sessions: { id: string; title: string; startsAt: string; status: AttendanceStatus | null }[];
  };
  tests: {
    /** Percent right, first pre-test. */
    pre: number | null;
    /** Percent right, latest post-test. */
    post: number | null;
    /** Post minus pre, in percentage points. */
    gain: number | null;
    final: { best: number | null; passed: boolean; attempts: number } | null;
  };
  /** One row per course objective that either test asked about. */
  objectives: {
    key: string;
    text: string;
    chapter: string | null;
    pre: { score: number; total: number } | null;
    post: { score: number; total: number } | null;
  }[];
  labs: { id: string; title: string; chapter: string | null; state: LabState }[];
  labsFinished: number;
  labsSkipped: number;
  missions: {
    id: string;
    title: string;
    chapter: string | null;
    done: boolean;
    ticked: number;
    of: number;
    proofPrompt: string | null;
    /** Their answer to the mission's question. Never a reflection. */
    answer: string;
  }[];
  missionsDone: number;
  /** Null when the course has no hands-on check. */
  handsOn: {
    title: string;
    tasks: { key: string; text: string; passed: boolean | null; by: string | null; at: string | null }[];
    passed: number;
    allPassed: boolean;
  } | null;
  /** Headset jobs an instructor confirmed, newest first. */
  headset: {
    jobs: { label: string; at: string; finished: boolean; seconds: number; mistakes: string[]; hints: number }[];
    finished: number;
    seconds: number;
    mistakes: number;
    hints: number;
  };
  certificate: { code: string; issuedAt: string } | null;
  nextStepAsked: boolean;
}

export interface WeekPoint {
  /** Monday of the week, YYYY-MM-DD in the class's time zone (UTC without a class). */
  week: string;
  sessionsHeld: number;
  learnersActive: number;
  stepsDone: number;
}

export interface ClassRollup {
  learners: number;
  completed: number;
  /** 0 to 100, or null with nobody in the class. */
  completionRate: number | null;
  /** Average percent of the course done. */
  avgPercent: number | null;
  certificates: number;
  /** Learners with both a pre-test and a post-test. */
  paired: number;
  avgPre: number | null;
  avgPost: number | null;
  avgGain: number | null;
  /** Of paired learners, how many scored higher after. */
  gained: number;
  sessionsHeld: number;
  /** Marks taken at held sessions, and how many were present or late. */
  attendanceMarks: number;
  attendancePresent: number;
  attendanceRate: number | null;
  attendedHours: number;
  taskHours: number;
  labsTotal: number;
  labsFinished: number;
  labsSkipped: number;
  labsFinishedRate: number | null;
  missionsTotal: number;
  missionsDone: number;
  /** Null when the course has no hands-on check. */
  handsOnPassed: number | null;
  headsetJobs: number;
  headsetLearners: number;
  nextStepAsked: number;
  /** Learners with no activity in the last 14 days who haven't finished. */
  inactive14: number;
  weeks: WeekPoint[];
}

export interface ProgressBundle {
  orgName: string;
  course: { id: string; title: string };
  /** Null for a learner taking the course at their own pace. */
  className: string | null;
  timezone: string;
  hasPretest: boolean;
  hasPosttest: boolean;
  hasFinal: boolean;
  generatedAt: string;
  records: ProgressRecord[];
  rollup: ClassRollup;
}

/* --------------------------------------------------------------------------
 * Small helpers
 * ------------------------------------------------------------------------ */

/** "Jordan Ellis" -> "Jordan E." */
export function firstAndInitial(full: string | null | undefined): string {
  const parts = (full ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Learner";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

/** Monday of the week a moment falls in, on the wall clock of a time zone. */
export function weekOf(iso: string, timezone: string): string {
  const day = zonedParts(iso, timezone).date;
  return addDays(day, -((weekdayOf(day) + 6) % 7));
}

/** At most this many weeks on the week-by-week line (the latest ones). */
export const MAX_WEEKS = 16;

/**
 * Sessions held and learners active, week by week, from the first week with
 * anything in it to the last. Weeks with nothing in between are kept (a gap
 * is information). `active` pairs are (learner key, moment).
 */
export function weekSeries(
  timezone: string,
  sessionsHeld: string[],
  active: { who: string; at: string }[],
  steps: string[]
): WeekPoint[] {
  const zone = isTimeZone(timezone) ? timezone : "UTC";
  const held = new Map<string, number>();
  const people = new Map<string, Set<string>>();
  const done = new Map<string, number>();
  for (const at of sessionsHeld) {
    const w = weekOf(at, zone);
    held.set(w, (held.get(w) ?? 0) + 1);
  }
  for (const a of active) {
    const w = weekOf(a.at, zone);
    const set = people.get(w) ?? new Set<string>();
    set.add(a.who);
    people.set(w, set);
  }
  for (const at of steps) {
    const w = weekOf(at, zone);
    done.set(w, (done.get(w) ?? 0) + 1);
  }
  const all = [...new Set([...held.keys(), ...people.keys(), ...done.keys()])].sort();
  if (all.length === 0) return [];
  const out: WeekPoint[] = [];
  for (let w = all[0]; w <= all[all.length - 1] && out.length < 520; w = addDays(w, 7)) {
    out.push({
      week: w,
      sessionsHeld: held.get(w) ?? 0,
      learnersActive: people.get(w)?.size ?? 0,
      stepsDone: done.get(w) ?? 0,
    });
  }
  return out.slice(-MAX_WEEKS);
}

