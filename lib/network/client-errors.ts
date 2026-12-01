// Types for the learner error log (net_client_errors, migration 022). The
// server actions are in lib/actions/network/errors.ts and the browser helper
// in lib/network/report-error.ts. Kept out of the action file, which may only
// export async functions.

export const CLIENT_ERROR_KINDS = ["save_failed", "lesson_load", "scene_crash", "other"] as const;

export type ClientErrorKind = (typeof CLIENT_ERROR_KINDS)[number];

export const CLIENT_ERROR_KIND_LABEL: Record<ClientErrorKind, string> = {
  save_failed: "Save failed",
  lesson_load: "Lesson didn't load",
  scene_crash: "Interactive failed",
  other: "Other",
};

/** What the browser sends. Everything but `kind` and `message` is optional. */
export interface ClientErrorInput {
  kind: ClientErrorKind;
  message: string;
  stepKey?: string | null;
  enrollmentId?: string | null;
  orgId?: string | null;
  /** Coarse only, like "phone / touch / 390×844". Never a user agent string. */
  device?: string | null;
  path?: string | null;
}

export interface ClientErrorRow {
  id: string;
  kind: ClientErrorKind;
  stepKey: string | null;
  /** The step's title when the key is a course step we can still find. */
  stepLabel: string | null;
  message: string;
  device: string | null;
  path: string | null;
  createdAt: string;
  /** First name and last initial only. */
  memberName: string | null;
  orgName: string | null;
}

export interface ClientErrorSummary {
  /** Newest first, at most 200. */
  rows: ClientErrorRow[];
  /** How many days the two counts below cover. */
  days: number;
  byKind: { kind: ClientErrorKind; count: number }[];
  /** Most failures first. */
  byStep: { stepKey: string; stepLabel: string | null; count: number }[];
}
