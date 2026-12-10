// XR practice: the rules shared by the headset endpoints (/api/xr/*), the
// instructor actions and the Headsets tab. Safe to import in the browser:
// nothing here touches the database or Node APIs.
//
// The headset app (the Forever Forward data-center simulator for Quest) is
// built against a mock of these endpoints (forever-forward-lab/mock/server.js).
// The names, limits and error codes below match that mock exactly; change
// them together or the headset stops understanding the site.

/** Seconds. Headsets poll every 3 s; there is no background process, so all of these are checked when data is read. */
export const XR_LIMITS = {
  /** How long a pairing code lasts. */
  code: 10 * 60,
  /** How long a headset's pairing lasts. Headsets belong to the org and stay paired between classes. */
  token: 30 * 24 * 60 * 60,
  /** Seen within this long: shown as online. */
  online: 12,
  /** Unseen this long: a running job is interrupted and the headset is free again. */
  lost: 120,
  /** After the app says bye: time for its stopped result to arrive. */
  byeGrace: 10,
  /** After Stop: time for the result before the job ends without one. */
  stopGrace: 20,
  /** "Seen" is written at most this often (headsets poll every 3 s). */
  seenEvery: 5,
  /** A headset left with a learner, nothing running and not seen this long goes back to the org. */
  idleRelease: 8 * 60 * 60,
  /** Each Watch, or Keep watching. */
  watch: 10 * 60,
  /** Watching ends when the page stops asking for pictures this long (tab closed or hidden). */
  watchIdle: 20,
} as const;

/** New pairing codes one address may ask for in ten minutes. */
export const XR_CODE_CAP = 30;

/** Largest lab picture the headset may send. */
export const XR_VIEW_MAX_BYTES = 400 * 1024;

/** No look-alikes (0/O, 1/I/L, 2/Z, 5/S, 8/B). */
export const XR_CODE_ALPHABET = "ACDEFGHJKMNPQRTUVWXY34679";
export const XR_CODE_LENGTH = 6;

/** The jobs an instructor can start, in the order they're offered. The headset knows each by its module name. */
export const XR_SCENARIOS: readonly { module: string; label: string }[] = [
  { module: "drive_swap", label: "The drive swap (stage 2)" },
  { module: "lab_power", label: "Power up the rack" },
  { module: "lab_cabling", label: "Cable the network" },
  { module: "lab_helpdesk", label: "Helpdesk tickets" },
  { module: "lab_patching", label: "Patch the office drops" },
  { module: "lab_hw_swap", label: "Hardware swap: power supply and memory" },
  { module: "lab_console", label: "Console: guest VLAN" },
  { module: "lab_server_out", label: "Server out: fix it, rack it again" },
  { module: "lab_storage", label: "Storage: replace a failed drive" },
];

/** Every module name the headset accepts (the list above plus older names). */
export const XR_MODULES: ReadonlySet<string> = new Set([
  "drive_swap", "bench", "network", "help_desk", "print_farm",
  "lab_power", "lab_cabling", "lab_helpdesk", "lab_patching", "lab_hw_swap", "lab_console", "lab_server_out", "lab_storage",
]);

/** Mistakes the headset may report. Keep in step with the app's FFTypes.h. */
export const XR_ERROR_CODES: ReadonlySet<string> = new Set([
  "wrong_drive", "skipped_locate", "closed_early", "not_seated", "skipped_backup_check", "ignored_alert",
  "powered_pull", "unlabelled_cable", "wrong_port",
]);

/** Plain words for each mistake, for the Results list. */
export const XR_ERROR_LABELS: Record<string, string> = {
  wrong_drive: "Pulled the wrong drive",
  skipped_locate: "Skipped the locate light",
  closed_early: "Closed the ticket too early",
  not_seated: "Part not seated",
  skipped_backup_check: "Skipped the backup check",
  ignored_alert: "Ignored an alert",
  powered_pull: "Pulled a part with the power on",
  unlabelled_cable: "Left a cable unlabelled",
  wrong_port: "Used the wrong port",
};

/** The org's switch (net_orgs.xr_enabled). False until migration 026 is applied (the column is missing). */
export function xrEnabled(org: unknown): boolean {
  return !!(org && typeof org === "object" && (org as { xr_enabled?: unknown }).xr_enabled === true);
}

export function scenarioLabel(module: string): string {
  return XR_SCENARIOS.find((s) => s.module === module)?.label ?? module;
}

export type XrTurnStatus =
  | "in_progress"
  | "awaiting_confirmation"
  | "confirmed"
  | "discarded"
  | "interrupted"
  | "stopped";
export type XrControl = "run" | "pause" | "stop";
export type XrTheme = "ember" | "orbit";

export function isXrControl(v: unknown): v is XrControl {
  return v === "run" || v === "pause" || v === "stop";
}

/** Tech Ready Youth (a game-mode course) gets the orbit look; Father Forward and the rest get ember. */
export function themeFor(gameMode: boolean): XrTheme {
  return gameMode ? "orbit" : "ember";
}

/** The only part of a learner the headset ever sees. */
export function firstNameOf(fullName: string | null | undefined): string {
  const first = (fullName ?? "").trim().split(/\s+/)[0] ?? "";
  return first.slice(0, 40) || "Learner";
}

/** "Thomas F." for the roster on the Headsets tab. */
export function shortName(fullName: string | null | undefined): string {
  const parts = (fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Learner";
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

export interface XrResultBody {
  done: boolean;
  errors: string[];
  hintsUsed: number;
  seconds: number;
}

/** Checks a result from the headset. Returns the error code to send back, or null when it's good. */
export function validateResult(b: unknown): string | null {
  if (!b || typeof b !== "object" || Array.isArray(b)) return "bad_json";
  const r = b as Record<string, unknown>;
  if (typeof r.done !== "boolean") return "done_must_be_boolean";
  if (!Array.isArray(r.errors) || r.errors.some((e) => typeof e !== "string" || !XR_ERROR_CODES.has(e))) {
    return "unknown_error_code";
  }
  if (!Number.isInteger(r.hintsUsed) || (r.hintsUsed as number) < 0) return "bad_hints";
  if (!Number.isInteger(r.seconds) || (r.seconds as number) < 0 || (r.seconds as number) > 24 * 3600) {
    return "bad_seconds";
  }
  if ("memberId" in r || "fullName" in r) return "no_member_data_allowed";
  return null;
}

/* --------------------------------------------------------------------------
 * What the Headsets tab receives (GET /api/network/xr/state).
 * ------------------------------------------------------------------------ */

export interface XrDeviceView {
  id: string;
  name: string;
  online: boolean;
  /** The app said bye. */
  left: boolean;
  unseenSeconds: number;
  currentTurnId: string | null;
  /** The learner (enrollment) it's assigned to in this class. */
  assignedEnrollmentId: string | null;
}

/** An org headset not assigned to anyone: can be assigned in a class. */
export interface XrFreeDevice {
  id: string;
  name: string;
  online: boolean;
  /** When it was last handed back, and whether that was in this class (Give out picks it first). */
  returnedAt: string | null;
  returnedHere: boolean;
}

/** An org headset that's with a learner in another class. */
export interface XrElsewhereDevice {
  id: string;
  name: string;
  className: string;
}

/** A learner's headset practice in this class, counted in full (net_xr_class_summary). */
export interface XrLearnerSummary {
  enrollmentId: string;
  /** Confirmed jobs. */
  jobs: number;
  /** Confirmed jobs they finished. */
  finished: number;
  /** Results waiting for the instructor. */
  waiting: number;
  /** Their latest result (confirmed or waiting). */
  last: (XrResultBody & { at: string }) | null;
}

/** A headset on the org's Headsets page. */
export interface XrOrgDevice {
  id: string;
  name: string;
  online: boolean;
  left: boolean;
  unseenSeconds: number;
  running: boolean;
  /** Who has it now: first name and class name. */
  assignedTo: { firstName: string; className: string; classId: string; courseId: string } | null;
}

export interface XrTurnView {
  id: string;
  deviceId: string | null;
  enrollmentId: string;
  firstName: string;
  module: string;
  stage: number;
  status: XrTurnStatus;
  control: XrControl;
  watch: boolean;
  watchSecondsLeft: number;
  watchEndReason: string | null;
  /** First name of the instructor who pressed Watch, and whether that's the viewer. */
  watchedBy: string | null;
  watchedByMe: boolean;
  endReason: string | null;
  result: XrResultBody | null;
  /** The result came after the headset was paired again, or after the job had ended. */
  late: "reconnected" | "after_end" | null;
  playedSeconds: number;
  startedAt: string;
  endedAt: string | null;
}

export interface XrState {
  /** Headsets assigned to learners in this class. */
  devices: XrDeviceView[];
  /** The org's headsets nobody has right now. */
  free: XrFreeDevice[];
  /** Running jobs and results to confirm, then the most recent others. */
  turns: XrTurnView[];
  /** Enrollments in this class that have signed the current headset agreement. */
  signed: string[];
  /** Learners under 18 whose parent or guardian hasn't said yes for this org: no headset until they do. */
  needsGuardian: string[];
  /** Headsets that are with learners in other classes. */
  elsewhere: XrElsewhereDevice[];
  /** Per learner, counted in full. */
  summary: XrLearnerSummary[];
}

/* --------------------------------------------------------------------------
 * The headset-use agreement a learner signs before a headset is assigned to
 * them. Changing the wording: bump the version, and everyone signs again.
 * ------------------------------------------------------------------------ */

export const XR_AGREEMENT_VERSION = "2026-12-v1";

export const XR_AGREEMENT_POINTS: readonly string[] = [
  "I'll play only in the space my instructor sets up, clear of furniture, walls and other people.",
  "I'll stop and take the headset off if I feel dizzy, sick, or my eyes or head hurt, and tell my instructor.",
  "I'll handle the headset and controllers with care: no food or drink nearby, and I'll keep the lenses out of direct sun.",
  "The headset belongs to the program. It stays in class, and I'll hand it back when my instructor asks.",
  "I'll tell my instructor straight away if anything gets damaged or stops working.",
  "I understand my instructor may watch the virtual lab while I work. Only the virtual lab is shared: never the room or the camera, and nothing is recorded.",
];
