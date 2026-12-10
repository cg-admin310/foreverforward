// Classes (cohorts): shared types and plain helpers. Safe to import from both
// server and client code: nothing here touches the database directly (the one
// helper that reads takes the client as an argument), and the only imports
// are types. The server actions live in lib/actions/network/cohorts.ts.

import type { AdminClient } from "@/lib/supabase/admin";
import type { AttendanceStatus, CohortPacing, CohortStatus, NetCohort } from "@/lib/network/types";

export const DEFAULT_TIMEZONE = "America/Los_Angeles";
export const CLASS_LIST_MAX = 200;
export const SCHEDULE_NOTE_MAX = 160;
/** Days without activity before an in-progress learner counts as stuck. */
export const STUCK_DAYS = 7;
/** Failed final attempts (without a pass) before a learner counts as stuck. */
export const STUCK_FAILED_FINALS = 2;

export const TIMEZONES: { id: string; label: string }[] = [
  { id: "America/Los_Angeles", label: "Pacific" },
  { id: "America/Denver", label: "Mountain" },
  { id: "America/Phoenix", label: "Arizona" },
  { id: "America/Chicago", label: "Central" },
  { id: "America/New_York", label: "Eastern" },
  { id: "America/Anchorage", label: "Alaska" },
  { id: "Pacific/Honolulu", label: "Hawaii" },
];

export const ATTENDANCE_STATUSES: AttendanceStatus[] = ["present", "late", "excused", "absent"];
export const ATTENDANCE_LABEL: Record<AttendanceStatus, string> = {
  present: "Present",
  late: "Late",
  excused: "Excused",
  absent: "Absent",
};

/* --------------------------------------------------------------------------
 * Join codes: "FF-7KQ2". No 0/O, 1/I/L, so a code read off a projector or a
 * printed card can't be mistyped.
 * ------------------------------------------------------------------------ */

export const JOIN_CODE_ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const JOIN_CODE_PREFIX = "FF";

export function newJoinCode(length = 4): string {
  const bytes = new Uint8Array(length);
  globalThis.crypto.getRandomValues(bytes);
  let out = "";
  for (const b of bytes) out += JOIN_CODE_ALPHABET[b % JOIN_CODE_ALPHABET.length];
  return `${JOIN_CODE_PREFIX}-${out}`;
}

/** What someone typed ("ff 7kq2", "FF7KQ2") as a stored code ("FF-7KQ2"), or null if it can't be one. */
export function normalizeJoinCode(input: string): string | null {
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "");
  const body = raw.startsWith(JOIN_CODE_PREFIX) ? raw.slice(JOIN_CODE_PREFIX.length) : raw;
  if (body.length < 4 || body.length > 6) return null;
  if ([...body].some((c) => !JOIN_CODE_ALPHABET.includes(c))) return null;
  return `${JOIN_CODE_PREFIX}-${body}`;
}

/* --------------------------------------------------------------------------
 * Time zones. Sessions are stored in UTC; a class plans and shows them in its
 * own time zone, whatever the viewer's browser says.
 * ------------------------------------------------------------------------ */

export function isTimeZone(tz: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone: tz }).resolvedOptions();
    return tz.length > 0;
  } catch {
    return false;
  }
}

function offsetMinutes(utcMs: number, tz: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour") % 24, get("minute"), get("second"));
  return Math.round((asUtc - utcMs) / 60000);
}

/** "2026-12-02" + "18:00" in a time zone, as a UTC ISO string. Null if the date or time isn't real. */
export function zonedToUtcIso(date: string, time: string, tz: string): string | null {
  const dm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const tm = /^(\d{2}):(\d{2})$/.exec(time);
  if (!dm || !tm) return null;
  const naive = Date.UTC(Number(dm[1]), Number(dm[2]) - 1, Number(dm[3]), Number(tm[1]), Number(tm[2]));
  if (Number.isNaN(naive)) return null;
  const zone = isTimeZone(tz) ? tz : DEFAULT_TIMEZONE;
  const first = offsetMinutes(naive, zone);
  let utc = naive - first * 60000;
  const second = offsetMinutes(utc, zone);
  if (second !== first) utc = naive - second * 60000;
  return new Date(utc).toISOString();
}

/** A UTC instant as the date ("YYYY-MM-DD") and time ("HH:MM") on the wall clock of a time zone. */
export function zonedParts(iso: string, tz: string): { date: string; time: string } {
  const zone = isTimeZone(tz) ? tz : DEFAULT_TIMEZONE;
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(iso));
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "00";
  return { date: `${get("year")}-${get("month")}-${get("day")}`, time: `${get("hour") === "24" ? "00" : get("hour")}:${get("minute")}` };
}

/** "Tue, Dec 2, 6:00 PM" in the class's time zone. */
export function formatSessionTime(iso: string, tz: string, withEnd?: string | null): string {
  const zone = isTimeZone(tz) ? tz : DEFAULT_TIMEZONE;
  const day = new Date(iso).toLocaleDateString("en-US", { timeZone: zone, weekday: "short", month: "short", day: "numeric" });
  const time = (s: string) => new Date(s).toLocaleTimeString("en-US", { timeZone: zone, hour: "numeric", minute: "2-digit" });
  return withEnd ? `${day}, ${time(iso)} to ${time(withEnd)}` : `${day}, ${time(iso)}`;
}

/** Adds days to a YYYY-MM-DD date. */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + days));
  return t.toISOString().slice(0, 10);
}

/** 0 = Sunday, for a YYYY-MM-DD date. */
export function weekdayOf(date: string): number {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/* --------------------------------------------------------------------------
 * Planning sessions: one a week, one chapter each.
 * ------------------------------------------------------------------------ */

export interface SessionDraft {
  /** Stable key for editing in a list (not a database id). */
  key: string;
  title: string;
  /** YYYY-MM-DD in the class's time zone. */
  date: string;
  /** HH:MM in the class's time zone. */
  start: string;
  minutes: number;
  location: string;
  moduleIds: string[];
  contactMinutes: number;
}

export function proposeSessions(input: {
  chapters: { id: string; title: string; ledMinutes: number | null }[];
  startsOn: string;
  /** 0 = Sunday. */
  weekday: number;
  /** HH:MM */
  time: string;
  location?: string;
}): SessionDraft[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.startsOn)) return [];
  const shift = (input.weekday - weekdayOf(input.startsOn) + 7) % 7;
  const first = addDays(input.startsOn, shift);
  return input.chapters.map((c, i) => {
    const minutes = c.ledMinutes && c.ledMinutes > 0 ? c.ledMinutes : 60;
    return {
      key: `plan-${i}-${c.id}`,
      title: `Session ${i + 1}: ${c.title}`.slice(0, 160),
      date: addDays(first, i * 7),
      start: input.time,
      minutes,
      location: input.location ?? "",
      moduleIds: [c.id],
      contactMinutes: minutes,
    };
  });
}

/* --------------------------------------------------------------------------
 * Session pacing: with pacing "by_session", a chapter opens once a session
 * that covers it has started. Chapters no session covers stay open.
 * ------------------------------------------------------------------------ */

export function lockedChapterIds(
  pacing: CohortPacing,
  sessions: { starts_at: string; module_ids?: string[] | null }[],
  now: Date = new Date()
): Set<string> {
  const locked = new Set<string>();
  if (pacing !== "by_session") return locked;
  const opened = new Set<string>();
  const covered = new Set<string>();
  for (const s of sessions) {
    const ids = Array.isArray(s.module_ids) ? s.module_ids : [];
    for (const id of ids) {
      covered.add(id);
      if (new Date(s.starts_at).getTime() <= now.getTime()) opened.add(id);
    }
  }
  for (const id of covered) if (!opened.has(id)) locked.add(id);
  return locked;
}

/** Minutes to credit for one attendance mark. */
export function creditedMinutes(
  status: AttendanceStatus,
  sessionMinutes: number | null,
  minutes?: number | null
): number {
  if (status === "absent" || status === "excused") return 0;
  const full = Math.max(0, sessionMinutes ?? 0);
  if (status === "late") {
    if (typeof minutes === "number" && Number.isFinite(minutes)) {
      return Math.max(0, Math.min(full || 600, Math.round(minutes)));
    }
    return full;
  }
  return typeof minutes === "number" && Number.isFinite(minutes) ? Math.max(0, Math.min(600, Math.round(minutes))) : full;
}

/* --------------------------------------------------------------------------
 * Class lists: "Name, email" lines pasted or uploaded as CSV.
 * ------------------------------------------------------------------------ */

export interface ClassListEntry {
  fullName: string;
  email: string;
}

export interface ParsedClassListLine extends ClassListEntry {
  line: number;
  problem: "no_email" | "bad_email" | "duplicate" | null;
}

export const EMAIL_RE = /^[^@\s,;<>"]+@[^@\s,;<>"]+\.[^@\s,;<>"]+$/;

function splitCsvLine(line: string): string[] {
  const delimiter = line.includes("\t") ? "\t" : line.includes(",") ? "," : line.includes(";") ? ";" : null;
  if (!delimiter) return [line];
  const out: string[] = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quoted) {
      if (ch === '"' && line[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      out.push(cell);
      cell = "";
    } else cell += ch;
  }
  out.push(cell);
  return out;
}

/**
 * Reads a pasted list or a CSV file: one person per line, a name and an email
 * in any order ("Ana Ruiz, ana@x.org", "ana@x.org", "Ana Ruiz <ana@x.org>",
 * or first and last name in separate columns). A header row is skipped.
 */
export function parseClassList(text: string): ParsedClassListLine[] {
  const lines = text.replace(/^﻿/, "").split(/\r\n|\r|\n/);
  const seen = new Set<string>();
  const out: ParsedClassListLine[] = [];
  lines.forEach((raw, index) => {
    const line = raw.trim();
    if (!line) return;
    if (index === 0 && /e-?mail/i.test(line) && !line.includes("@")) return;
    const cells = splitCsvLine(line).map((c) => c.trim()).filter(Boolean);
    let email = "";
    const nameParts: string[] = [];
    for (const cell of cells) {
      const angled = /^(.*)<([^>]+)>\s*$/.exec(cell);
      if (!email && angled && angled[2].includes("@")) {
        email = angled[2].trim();
        if (angled[1].trim()) nameParts.push(angled[1].trim().replace(/^"|"$/g, ""));
      } else if (!email && cell.includes("@") && !/\s/.test(cell)) {
        email = cell;
      } else {
        nameParts.push(cell);
      }
    }
    const fullName = nameParts.join(" ").replace(/\s+/g, " ").slice(0, 120);
    const clean = email.toLowerCase().replace(/^mailto:/, "");
    let problem: ParsedClassListLine["problem"] = null;
    if (!clean) problem = "no_email";
    else if (!EMAIL_RE.test(clean)) problem = "bad_email";
    else if (seen.has(clean)) problem = "duplicate";
    if (!problem) seen.add(clean);
    out.push({ line: index + 1, fullName, email: clean, problem });
  });
  return out;
}

/* --------------------------------------------------------------------------
 * Who can run a class. Org admins (and Forever Forward staff, who are admins
 * everywhere) run every class; the offering's instructor runs every class of
 * that offering; a class's own instructor runs that class only.
 * ------------------------------------------------------------------------ */

export async function canRunClass(
  db: AdminClient,
  who: { isAdmin: boolean; memberId: string },
  orgId: string,
  cohortId: string
): Promise<boolean> {
  if (who.isAdmin) {
    const { data } = await db.from("net_cohorts").select("id").eq("id", cohortId).eq("org_id", orgId).maybeSingle();
    return !!data;
  }
  const { data: c } = await db
    .from("net_cohorts")
    .select("instructor_id, offering_id")
    .eq("id", cohortId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!c) return false;
  if (c.instructor_id === who.memberId) return true;
  const { data: o } = await db.from("net_offerings").select("instructor_id").eq("id", c.offering_id).maybeSingle();
  return !!o && o.instructor_id === who.memberId;
}

/* --------------------------------------------------------------------------
 * Shapes the class actions return.
 * ------------------------------------------------------------------------ */

export interface TeacherOption {
  id: string;
  name: string;
  /** Finished facilitator training. */
  trained: boolean;
}

export interface ClassSummary {
  id: string;
  name: string;
  startsOn: string | null;
  endsOn: string | null;
  instructorId: string | null;
  instructorName: string | null;
  learnerCount: number;
  sessionCount: number;
  status: CohortStatus;
  joinCode: string | null;
}

export interface ClassListData {
  offeringId: string;
  courseId: string;
  courseTitle: string;
  classes: ClassSummary[];
  teachers: TeacherOption[];
  /** May create a class for someone else and hand a class to another instructor. */
  canAssignInstructor: boolean;
  /** Who a new class is given to when the viewer can't choose. */
  me: string;
  gameMode: boolean;
}

export interface ClassInput {
  /** Leave out to create. */
  id?: string;
  /** Needed to create. */
  offeringId?: string;
  name: string;
  instructorId: string | null;
  startsOn: string | null;
  endsOn: string | null;
  timezone?: string;
  scheduleNote?: string;
  pacing: CohortPacing;
  showLeaderboard: boolean;
  status: CohortStatus;
  /** Show the class in the public "Find a class" list. */
  listed?: boolean;
}

export type AddOutcome = "added" | "moved" | "invited" | "link" | "waiting" | "already" | "skipped";

export interface AddRowResult {
  fullName: string;
  email: string;
  outcome: AddOutcome;
  /** One plain sentence about what happened or what's left to do. */
  note: string;
  /** A one-time sign-in link to send them, when the invite email couldn't go out. */
  inviteLink?: string;
}

export interface AddToClassResult {
  rows: AddRowResult[];
  counts: Record<AddOutcome, number>;
  /** "Name,Email,Invite link" for every one-time link, or null when there are none. */
  linksCsv: string | null;
}

export interface SessionInput {
  id?: string;
  title: string;
  /** UTC ISO. */
  startsAt: string;
  endsAt?: string | null;
  location?: string;
  description?: string;
  moduleIds: string[];
  /** Minutes to credit for attending. Defaults to the session's length. */
  contactMinutes?: number | null;
}

export interface SessionRow {
  id: string;
  title: string;
  startsAt: string;
  endsAt: string | null;
  location: string | null;
  description: string | null;
  moduleIds: string[];
  contactMinutes: number | null;
  /** Learners with a mark for this session. */
  marked: number;
  present: number;
}

export interface AttendanceMark {
  enrollmentId: string;
  status: AttendanceStatus;
  minutes?: number | null;
}

export interface AttendanceSheet {
  session: SessionRow;
  timezone: string;
  learners: { enrollmentId: string; name: string; status: AttendanceStatus | null; minutes: number | null }[];
}

export type ChapterState = "done" | "in_progress" | "not_started" | "locked";

/**
 * Why a learner can't get in yet:
 * - invite: they haven't opened their invite and set a password
 * - details: they've signed in but haven't finished joining (birth date, guardian)
 * - guardian: waiting for a parent or guardian to say yes
 * - guardian_declined: their parent or guardian said no
 * - approval: waiting for an admin to approve them
 * - off: an admin turned their membership off
 */
export type WaitingReason = "invite" | "details" | "guardian" | "guardian_declined" | "approval" | "off";

export const WAITING_LABEL: Record<WaitingReason, string> = {
  invite: "Invite not accepted yet",
  details: "Hasn't finished joining",
  guardian: "Needs a guardian's OK",
  guardian_declined: "Guardian said no",
  approval: "Waiting for approval",
  off: "Membership turned off",
};

/** One chapter's steps, for passing in-class steps for everyone who came. */
export interface SessionStepsChapter {
  id: string;
  title: string;
  steps: { id: string; title: string; kind: string }[];
}

export interface LearnerRow {
  enrollmentId: string;
  name: string;
  email: string;
  /** Can sign in to the org yet. False while they still need to join, or wait for a guardian or approval. */
  memberActive: boolean;
  /** Why they can't get in yet, when memberActive is false. */
  waiting: WaitingReason | null;
  /** They have never signed in, so a fresh invite link can be copied for them. */
  neverSignedIn: boolean;
  access: "active" | "awaiting_payment";
  status: "in_progress" | "completed";
  percent: number;
  chapters: ChapterState[];
  /** Percent right, first pre-test. */
  pretest: number | null;
  /** Percent right, latest post-test. */
  posttest: number | null;
  /** Post minus pre, in percentage points. */
  gain: number | null;
  final: { best: number | null; passed: boolean; attempts: number } | null;
  attendedMinutes: number;
  timeOnTaskMinutes: number;
  lastActivityAt: string | null;
  completedAt: string | null;
  stuck: boolean;
  stuckReason: string | null;
}

export interface ClassDashboard {
  cohort: NetCohort;
  orgSlug: string;
  offeringId: string;
  course: { id: string; title: string; version: string | null; gameMode: boolean; hasPretest: boolean; hasPosttest: boolean; hasFinal: boolean };
  instructorName: string | null;
  chapters: { id: string; title: string; ledMinutes: number | null }[];
  learners: LearnerRow[];
  sessions: SessionRow[];
  teachers: TeacherOption[];
  canAssignInstructor: boolean;
  /** The viewer's own enrollment in this offering, for present mode. */
  myEnrollmentId: string | null;
  /** The signed-in member's id. */
  viewerId: string;
  /** An org admin (or staff): can open the org's outcomes report. */
  viewerIsAdmin: boolean;
}

export function isPacing(v: unknown): v is CohortPacing {
  return v === "open" || v === "by_session";
}
export function isCohortStatus(v: unknown): v is CohortStatus {
  return v === "planned" || v === "active" || v === "closed";
}
export function isAttendanceStatus(v: unknown): v is AttendanceStatus {
  return v === "present" || v === "late" || v === "excused" || v === "absent";
}
