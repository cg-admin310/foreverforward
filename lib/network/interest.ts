// The waiting list for classes: shapes shared by the public "Get on the list"
// page and the Manage > Classes page. Client-safe (no server imports).

export interface UpcomingClass {
  id: string;
  name: string;
  /** ISO date, or null when the date is still to be announced. */
  startsOn: string | null;
  scheduleNote: string | null;
}

export interface InterestCourse {
  offeringId: string;
  courseSlug: string;
  title: string;
  summary: string | null;
  audience: string | null;
  /** Classes that haven't started yet (or have no date), soonest first. */
  upcoming: UpcomingClass[];
}

export interface InterestInput {
  orgSlug: string;
  offeringId: string;
  /** A specific upcoming class, or empty for "whichever is next". */
  classId?: string;
  fullName: string;
  email: string;
  phone?: string;
  /** A parent or guardian filling it in for a 13 to 17-year-old. */
  forTeen: boolean;
  learnerFirstName?: string;
  note?: string;
  /** Hidden field only bots fill in. */
  website?: string;
}

export type InterestStatus = "waiting" | "added" | "removed";

export interface InterestRow {
  id: string;
  offeringId: string;
  courseTitle: string;
  classId: string | null;
  className: string | null;
  fullName: string;
  email: string;
  phone: string | null;
  forTeen: boolean;
  learnerFirstName: string | null;
  note: string | null;
  status: InterestStatus;
  createdAt: string;
}

/** A learner who finished a course and pressed "I want the next step". */
export interface NextStepRow {
  id: string;
  courseTitle: string;
  classId: string | null;
  className: string | null;
  fullName: string;
  email: string;
  /** The course's next step, as it read when they asked. */
  nextStep: string | null;
  followedUp: boolean;
  createdAt: string;
}

/** "Starts Jan 12, 2027" or "Date to be announced". */
export function startsLabel(startsOn: string | null): string {
  if (!startsOn) return "Date to be announced";
  const d = new Date(`${startsOn}T12:00:00`);
  return `Starts ${d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`;
}
