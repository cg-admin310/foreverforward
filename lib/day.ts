// Plain calendar days ("2027-02-10"), the way the database keeps a cohort's
// first and last day. `new Date("2027-02-10")` is midnight in London, which is
// still February 9 in Los Angeles, so never show or compare a day that way.

import { EVENT_TIMEZONE } from "@/lib/event-time";

const DAY = 24 * 60 * 60 * 1000;
const midnight = (day: string) => Date.parse(`${day.slice(0, 10)}T00:00:00Z`);

/** Today's date in Los Angeles. */
export const todayInLA = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: EVENT_TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** "Feb 10, 2027" */
export function dayLabel(
  day: string,
  options: Intl.DateTimeFormatOptions = { month: "short", day: "numeric", year: "numeric" }
): string {
  return new Date(midnight(day)).toLocaleDateString("en-US", { ...options, timeZone: "UTC" });
}

interface Dated {
  start_date: string;
  end_date?: string | null;
}

/** Both the first and the last day count as active. */
export function cohortStatus(cohort: Dated, today = todayInLA()): "active" | "upcoming" | "completed" {
  if (midnight(cohort.start_date) > midnight(today)) return "upcoming";
  if (cohort.end_date && midnight(cohort.end_date) < midnight(today)) return "completed";
  return "active";
}

/** Which week it is in, from 1 on the first day. 0 before it starts. */
export function cohortWeek(cohort: Dated, totalWeeks: number, today = todayInLA()): number {
  const days = Math.round((midnight(today) - midnight(cohort.start_date)) / DAY);
  return days < 0 ? 0 : Math.min(Math.floor(days / 7) + 1, totalWeeks);
}

export interface CohortDates extends Dated {
  total_weeks?: number | null;
}

/**
 * Where someone is in their program. It comes from their cohort's dates: the week and percent saved
 * on the person were set once at sign-up and never changed, so they always read "Week 1, 0%".
 */
export function programProgress(
  status: string | null | undefined,
  cohort: CohortDates | null | undefined,
  today = todayInLA()
): { label: string; percent: number | null } {
  if (status === "completed") return { label: "Completed", percent: 100 };
  if (status === "withdrawn") return { label: "Withdrew", percent: null };
  if (status === "applicant") return { label: "Applied", percent: null };
  if (!cohort) return { label: "No cohort yet", percent: null };
  const total = cohort.total_weeks || 8;
  const week = cohortWeek(cohort, total, today);
  if (week === 0) return { label: "Not started", percent: 0 };
  return { label: `Week ${week} of ${total}`, percent: Math.round((week / total) * 100) };
}
