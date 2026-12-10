// XR practice, server side: tokens, the timers, the class check and the
// state the Headsets tab shows. Used by the headset endpoints (/api/xr/*),
// the instructor actions (lib/actions/network/xr.ts) and the instructor
// routes under /api/network/xr/. Never import this from a client component.
//
// This hosting has no background process, so nothing runs on a timer: every
// read of a class or a headset first ends whatever is no longer really
// running (sweep), exactly as the mock does every 2 s.

import { createHash, randomBytes, randomInt, randomUUID } from "crypto";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { authorizeOrg } from "@/lib/network/access";
import { classAccess } from "@/lib/network/class-access";
import { ADULT_AGE, ageOn } from "@/lib/network/safety";
import type { NetCohort } from "@/lib/network/types";
import {
  XR_CODE_ALPHABET,
  XR_CODE_LENGTH,
  XR_AGREEMENT_VERSION,
  XR_LIMITS,
  firstNameOf,
  themeFor,
  xrEnabled,
  type XrControl,
  type XrLearnerSummary,
  type XrOrgDevice,
  type XrState,
  type XrTheme,
  type XrTurnStatus,
  type XrTurnView,
} from "@/lib/network/xr";

export const XR_VIEW_BUCKET = "xr-view";

/* --------------------------------------------------------------------------
 * Rows
 * ------------------------------------------------------------------------ */

export interface XrDeviceRow {
  id: string;
  code: string | null;
  code_expires_at: string | null;
  requester_hash: string | null;
  org_id: string | null;
  cohort_id: string | null;
  name: string | null;
  token_hash: string | null;
  token_pickup: string | null;
  token_expires_at: string | null;
  paired_by: string | null;
  paired_at: string | null;
  last_seen_at: string | null;
  left_at: string | null;
  session_ended_at: string | null;
  view_at: string | null;
  assigned_enrollment_id: string | null;
  assigned_at: string | null;
  assigned_by: string | null;
  /** 029: the headset this one took over when it was paired again. */
  replaced_device_id?: string | null;
  /** 029: when, and from which class, it was last handed back. */
  returned_at?: string | null;
  returned_cohort_id?: string | null;
  created_at: string;
}

export interface XrTurnRow {
  id: string;
  device_id: string | null;
  org_id: string;
  cohort_id: string;
  enrollment_id: string;
  first_name: string;
  module: string;
  stage: number;
  theme: XrTheme;
  status: XrTurnStatus;
  control: XrControl;
  end_reason: string | null;
  paused_at: string | null;
  paused_seconds: number;
  stop_at: string | null;
  watch: boolean;
  watch_until: string | null;
  view_fetched_at: string | null;
  watch_end_reason: string | null;
  done: boolean | null;
  errors: string[] | null;
  hints_used: number | null;
  seconds: number | null;
  result_at: string | null;
  started_by: string | null;
  started_at: string;
  ended_at: string | null;
  confirmed_by: string | null;
  confirmed_at: string | null;
  /** 029: the headset the job started on, when that headset was paired again. */
  previous_device_id?: string | null;
  result_late?: "reconnected" | "after_end" | null;
  watched_by?: string | null;
}

/* --------------------------------------------------------------------------
 * Small helpers
 * ------------------------------------------------------------------------ */

export const nowIso = () => new Date().toISOString();
export const isoIn = (seconds: number) => new Date(Date.now() + seconds * 1000).toISOString();

/** Whole seconds since a stored time (Infinity when there is none). */
export function secondsSince(iso: string | null | undefined): number {
  if (!iso) return Infinity;
  const t = Date.parse(iso);
  return Number.isNaN(t) ? Infinity : (Date.now() - t) / 1000;
}

export function newCode(): string {
  let c = "";
  for (let i = 0; i < XR_CODE_LENGTH; i++) c += XR_CODE_ALPHABET[randomInt(XR_CODE_ALPHABET.length)];
  return c;
}

export const newDeviceId = () => randomUUID();
export const newTurnId = () => "t-" + randomBytes(9).toString("base64url");
export const newToken = () => randomBytes(24).toString("base64url");
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** A one-way hash of the asking address, kept only to cap new pairing codes. */
export function requesterHash(request: Request): string {
  const h = request.headers;
  const who = h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "anon";
  return createHash("sha256").update("xr-pair:" + who).digest("hex").slice(0, 32);
}

export function isOnline(d: Pick<XrDeviceRow, "left_at" | "last_seen_at">): boolean {
  return !d.left_at && secondsSince(d.last_seen_at) <= XR_LIMITS.online;
}

/** Played time: start to end (or now), minus every pause. */
export function playedSeconds(t: XrTurnRow): number {
  const end = t.ended_at ? Date.parse(t.ended_at) : Date.now();
  const pausing = t.paused_at ? Math.max(0, (end - Date.parse(t.paused_at)) / 1000) : 0;
  const total = (end - Date.parse(t.started_at)) / 1000 - (t.paused_seconds ?? 0) - pausing;
  return Math.max(0, Math.round(total));
}

/** Seconds of the current pause, to fold into paused_seconds when it ends. */
export function pauseSoFar(t: Pick<XrTurnRow, "paused_at">): number {
  return t.paused_at ? Math.max(0, Math.round(secondsSince(t.paused_at))) : 0;
}

/* --------------------------------------------------------------------------
 * Watch pictures (best effort: a failure here never blocks anything else)
 * ------------------------------------------------------------------------ */

export async function removeView(db: AdminClient, deviceId: string | null): Promise<void> {
  if (!deviceId) return;
  try {
    await db.storage.from(XR_VIEW_BUCKET).remove([`${deviceId}.jpg`]);
    await db.from("net_xr_devices").update({ view_at: null }).eq("id", deviceId);
  } catch {
    // The picture is overwritten or removed next time; nothing depends on it.
  }
}

/* --------------------------------------------------------------------------
 * Turn lifecycle
 * ------------------------------------------------------------------------ */

/** Ends a running turn. Only acts if it is still running, so two callers can't end it twice. */
export async function endTurn(
  db: AdminClient,
  t: XrTurnRow,
  status: XrTurnStatus,
  reason: string | null
): Promise<boolean> {
  const { data } = await db
    .from("net_xr_turns")
    .update({
      status,
      end_reason: reason,
      ended_at: nowIso(),
      paused_at: null,
      paused_seconds: (t.paused_seconds ?? 0) + pauseSoFar(t),
      watch: false,
    })
    .eq("id", t.id)
    .eq("status", "in_progress")
    .select("id");
  const ended = (data ?? []).length > 0;
  if (ended && t.watch) await removeView(db, t.device_id);
  return ended;
}

export async function stopWatching(db: AdminClient, t: XrTurnRow, reason: string): Promise<void> {
  if (!t.watch) return;
  await db
    .from("net_xr_turns")
    .update({ watch: false, watch_end_reason: reason, watch_until: null })
    .eq("id", t.id);
  t.watch = false;
  t.watch_end_reason = reason;
  await removeView(db, t.device_id);
}

/** Why a running turn should end now, or null if it is still really running. */
function endingFor(t: XrTurnRow, d: XrDeviceRow | undefined): { status: XrTurnStatus; reason: string } | null {
  if (!d) return { status: "interrupted", reason: "The headset was removed." };
  if (d.session_ended_at) return { status: "interrupted", reason: "The class session ended." };
  if (d.assigned_enrollment_id !== t.enrollment_id) return { status: "interrupted", reason: "The headset was handed back." };
  const unseen = secondsSince(d.last_seen_at);
  if (d.left_at && unseen > XR_LIMITS.byeGrace) return { status: "interrupted", reason: "The app was closed on the headset." };
  if (unseen > XR_LIMITS.lost) return { status: "interrupted", reason: "The headset stopped responding." };
  if (t.control === "stop" && secondsSince(t.stop_at) > XR_LIMITS.stopGrace) {
    return { status: "stopped", reason: "Stopped. The headset sent no result." };
  }
  return null;
}

/**
 * Ends what isn't really running any more, for one class, one org or one
 * headset: lost or closed headsets, headsets handed back, Stops with no
 * result, watching that ran out. Headsets themselves stay paired to the org.
 */
export async function sweep(
  db: AdminClient,
  scope: { cohortId: string } | { orgId: string } | { deviceId: string }
): Promise<void> {
  const turnQuery = db.from("net_xr_turns").select("*").eq("status", "in_progress");
  const { data: turnRows } =
    "cohortId" in scope
      ? await turnQuery.eq("cohort_id", scope.cohortId)
      : "orgId" in scope
        ? await turnQuery.eq("org_id", scope.orgId)
        : await turnQuery.eq("device_id", scope.deviceId);
  const turns = (turnRows ?? []) as XrTurnRow[];
  if (turns.length === 0) return;

  const deviceIds = [...new Set(turns.map((t) => t.device_id).filter((id): id is string => !!id))];
  const { data } = deviceIds.length
    ? await db.from("net_xr_devices").select("*").in("id", deviceIds)
    : { data: [] as XrDeviceRow[] };
  const byId = new Map(((data ?? []) as XrDeviceRow[]).map((d) => [d.id, d]));

  for (const t of turns) await settleTurn(db, t, t.device_id ? byId.get(t.device_id) : undefined);
}

/**
 * Ends one running turn if it isn't really running any more, or ends its
 * watching when that ran out. `d` is the headset it runs on (undefined: gone).
 */
export async function settleTurn(db: AdminClient, t: XrTurnRow, d: XrDeviceRow | undefined): Promise<void> {
  let ending = endingFor(t, d);
  if (ending && !d) {
    // The headset may just have been paired again: the job moved with it (net_xr_take_over).
    const { data: now } = await db.from("net_xr_turns").select("device_id").eq("id", t.id).maybeSingle();
    if (now && now.device_id && now.device_id !== t.device_id) ending = null;
    if (!ending) return;
  }
  if (ending) {
    await endTurn(db, t, ending.status, ending.reason);
    return;
  }
  if (t.watch && secondsSince(t.watch_until) > 0) {
    await stopWatching(db, t, "Watching ended after 10 minutes.");
  } else if (t.watch && secondsSince(t.view_fetched_at) > XR_LIMITS.watchIdle) {
    await stopWatching(db, t, "Watching ended: the page stopped showing it.");
  }
}

/**
 * Takes a headset back from whoever has it: their running job (if any) is
 * interrupted. It stays paired to the org, and remembers where it came back
 * from so Give out in that class offers it first.
 */
export async function releaseDevice(db: AdminClient, d: XrDeviceRow, reason: string): Promise<void> {
  const t = await runningTurn(db, d.id);
  if (t) await endTurn(db, t, "interrupted", reason);
  await db
    .from("net_xr_devices")
    .update({
      assigned_enrollment_id: null,
      assigned_at: null,
      assigned_by: null,
      cohort_id: null,
      returned_at: nowIso(),
      returned_cohort_id: d.cohort_id,
    })
    .eq("id", d.id);
}

/**
 * Hands back headsets left with a learner that have had nothing running and
 * haven't been seen for XR_LIMITS.idleRelease (a class forgot to). Run when
 * the org's headsets are read; the sweep has already ended lost jobs.
 */
export async function releaseIdle(db: AdminClient, devices: XrDeviceRow[], running: Set<string>): Promise<boolean> {
  let any = false;
  for (const d of devices) {
    if (!d.assigned_enrollment_id || running.has(d.id)) continue;
    if (secondsSince(d.last_seen_at ?? d.paired_at) <= XR_LIMITS.idleRelease) continue;
    if (secondsSince(d.assigned_at) <= XR_LIMITS.idleRelease) continue;
    await releaseDevice(db, d, "The headset went back to the organization after a long time unused.");
    d.assigned_enrollment_id = null;
    d.returned_cohort_id = d.cohort_id;
    d.cohort_id = null;
    d.returned_at = nowIso();
    any = true;
  }
  return any;
}

/** Removes a headset: its running job (if any) is interrupted and its token stops working. */
export async function forgetDevice(db: AdminClient, deviceId: string): Promise<void> {
  const { data } = await db.from("net_xr_turns").select("*").eq("device_id", deviceId).eq("status", "in_progress");
  for (const t of (data ?? []) as XrTurnRow[]) await endTurn(db, t, "interrupted", "The headset was removed.");
  await removeView(db, deviceId);
  await db.from("net_xr_devices").delete().eq("id", deviceId);
}

/* --------------------------------------------------------------------------
 * Headset sign-in (Bearer token)
 * ------------------------------------------------------------------------ */

/**
 * The headset behind a request's Bearer token, or null (answer 401: pair again).
 * A good call counts as "seen", clears "the app said bye", and ends the
 * token's pickup window. A switched-off org's headsets are signed out too.
 */
export async function headsetFor(db: AdminClient, request: Request): Promise<XrDeviceRow | null> {
  const m = /^Bearer (.+)$/.exec(request.headers.get("authorization") ?? "");
  if (!m) return null;
  const { data } = await db
    .from("net_xr_devices")
    .select("*, net_orgs(xr_enabled, status)")
    .eq("token_hash", hashToken(m[1].trim()))
    .maybeSingle();
  if (!data) return null;
  const row = data as XrDeviceRow & { net_orgs: { xr_enabled: boolean; status: string } | null };
  if (secondsSince(row.token_expires_at) > 0) return null;
  if (!row.net_orgs?.xr_enabled || row.net_orgs.status !== "active") return null;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { net_orgs, ...device } = row;
  // Headsets poll every 3 s: write "seen" only when it's worth it.
  if (!row.left_at && !row.token_pickup && secondsSince(row.last_seen_at) <= XR_LIMITS.seenEvery) return device;
  const seen = { last_seen_at: nowIso(), left_at: null, token_pickup: null };
  await db.from("net_xr_devices").update(seen).eq("id", row.id);
  return { ...device, ...seen };
}

/** The turn running on a headset now, if any. */
export async function runningTurn(db: AdminClient, deviceId: string): Promise<XrTurnRow | null> {
  const { data } = await db
    .from("net_xr_turns")
    .select("*")
    .eq("device_id", deviceId)
    .eq("status", "in_progress")
    .maybeSingle();
  return (data as XrTurnRow | null) ?? null;
}

export function noStore(body: unknown, status = 200): Response {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/* --------------------------------------------------------------------------
 * Access
 * ------------------------------------------------------------------------ */

export interface XrClassContext {
  db: AdminClient;
  cohort: NetCohort;
  orgId: string;
  me: string;
  theme: XrTheme;
  /** The org takes learners under 18 (a learner with no birth date on file then counts as one). */
  servesMinors: boolean;
}

/**
 * The class, if the signed-in person may run it (lib/network/class-access.ts)
 * AND the org has XR practice switched on.
 */
export async function xrClassContext(orgId: unknown, classId: unknown): Promise<XrClassContext | null> {
  const ctx = await classAccess(orgId, classId);
  if (!ctx || !xrEnabled(ctx.access.org)) return null;
  const { data: course } = await ctx.db.from("net_courses").select("game_mode").eq("id", ctx.offering.course_id).maybeSingle();
  return {
    db: ctx.db,
    cohort: ctx.cohort,
    orgId: ctx.cohort.org_id,
    me: ctx.me,
    theme: themeFor(!!course?.game_mode),
    servesMinors: !!ctx.access.org.serves_minors,
  };
}

export interface XrOrgContext {
  db: AdminClient;
  orgId: string;
  me: string;
  /** Org admins (and staff) may also remove (un-pair) a headset. */
  isAdmin: boolean;
}

/** The org's headsets: its admins and instructors, while XR practice is on. */
export async function xrOrgContext(orgId: unknown): Promise<XrOrgContext | null> {
  if (typeof orgId !== "string" || !orgId) return null;
  const access = await authorizeOrg(orgId, "teacher");
  if (!access || !xrEnabled(access.org)) return null;
  return { db: createAdminClient(), orgId, me: access.viewer.member.id, isAdmin: !!access.isAdmin };
}

/* --------------------------------------------------------------------------
 * Minors: a learner under 18 needs their parent or guardian's yes for the org
 * (net_guardian_consents, lib/network/safety.ts) before a headset is theirs.
 * ------------------------------------------------------------------------ */

/** Whether someone counts as under 18: by birth date, or (none on file) when the org takes teens. */
export function isMinor(dateOfBirth: string | null | undefined, servesMinors: boolean): boolean {
  if (dateOfBirth) {
    const age = ageOn(dateOfBirth);
    return age === null || age < ADULT_AGE;
  }
  return servesMinors;
}

/** Of these members, the minors whose guardian hasn't said yes for this org. */
export async function guardianMissing(
  db: AdminClient,
  orgId: string,
  servesMinors: boolean,
  members: { id: string; date_of_birth: string | null }[]
): Promise<Set<string>> {
  const minors = members.filter((m) => isMinor(m.date_of_birth, servesMinors)).map((m) => m.id);
  if (minors.length === 0) return new Set();
  const { data } = await db
    .from("net_guardian_consents")
    .select("member_id")
    .eq("org_id", orgId)
    .eq("status", "confirmed")
    .in("member_id", minors);
  const ok = new Set((data ?? []).map((c) => c.member_id as string));
  return new Set(minors.filter((id) => !ok.has(id)));
}

/* --------------------------------------------------------------------------
 * What the pages show
 * ------------------------------------------------------------------------ */

// session_ended_at is no longer set by anything (org headsets stay paired); an old row with it is left out.
const pairedOnly = (d: XrDeviceRow) => !!d.token_hash && !d.session_ended_at;

/** Recent jobs that have ended, shown under Earlier jobs. Running jobs and results to confirm are always all shown. */
const EARLIER_JOBS = 50;

export interface XrStateScope {
  cohortId: string;
  orgId: string;
  /** The instructor asking, for "Watched by". */
  me: string;
  servesMinors: boolean;
}

/** Everything the class's Headsets tab shows. */
export async function loadXrState(db: AdminClient, scope: XrStateScope): Promise<XrState> {
  const { cohortId, orgId } = scope;
  await sweep(db, { cohortId });
  const [{ data: deviceRows }, { data: activeRows }, { data: endedRows }, { data: enrollments }, { data: orgRunning }, summary] =
    await Promise.all([
      db.from("net_xr_devices").select("*").eq("org_id", orgId).order("paired_at", { ascending: true }),
      db
        .from("net_xr_turns")
        .select("*")
        .eq("cohort_id", cohortId)
        .in("status", ["in_progress", "awaiting_confirmation"])
        .order("started_at", { ascending: false }),
      db
        .from("net_xr_turns")
        .select("*")
        .eq("cohort_id", cohortId)
        .not("status", "in", "(in_progress,awaiting_confirmation)")
        .order("started_at", { ascending: false })
        .limit(EARLIER_JOBS),
      db.from("net_enrollments").select("id, member_id").eq("cohort_id", cohortId),
      db.from("net_xr_turns").select("device_id").eq("org_id", orgId).eq("status", "in_progress"),
      loadClassSummary(db, cohortId),
    ]);
  const enrollmentRows = (enrollments ?? []) as { id: string; member_id: string }[];
  const enrollmentIds = enrollmentRows.map((e) => e.id);
  const memberIds = enrollmentRows.map((e) => e.member_id);
  const [{ data: agreements }, { data: members }] = await Promise.all([
    enrollmentIds.length
      ? db.from("net_xr_agreements").select("enrollment_id").eq("version", XR_AGREEMENT_VERSION).in("enrollment_id", enrollmentIds)
      : Promise.resolve({ data: [] as { enrollment_id: string }[] }),
    memberIds.length
      ? db.from("members").select("id, date_of_birth").in("id", memberIds)
      : Promise.resolve({ data: [] as { id: string; date_of_birth: string | null }[] }),
  ]);
  const missing = await guardianMissing(db, orgId, scope.servesMinors, (members ?? []) as { id: string; date_of_birth: string | null }[]);

  const all = ((deviceRows ?? []) as XrDeviceRow[]).filter(pairedOnly);
  const runningSet = new Set((orgRunning ?? []).map((r) => r.device_id as string).filter(Boolean));
  await releaseIdle(db, all, runningSet);
  const turns = [...((activeRows ?? []) as XrTurnRow[]), ...((endedRows ?? []) as XrTurnRow[])];
  const runningOn = new Map(turns.filter((t) => t.status === "in_progress" && t.device_id).map((t) => [t.device_id!, t.id]));

  // Other classes' names, for "with another class".
  const otherClassIds = [...new Set(all.filter((d) => d.assigned_enrollment_id && d.cohort_id && d.cohort_id !== cohortId).map((d) => d.cohort_id!))];
  const watcherIds = [...new Set(turns.filter((t) => t.watch && t.watched_by).map((t) => t.watched_by!))];
  const [{ data: otherClasses }, { data: watchers }] = await Promise.all([
    otherClassIds.length
      ? db.from("net_cohorts").select("id, name").in("id", otherClassIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
    watcherIds.length
      ? db.from("members").select("id, full_name").in("id", watcherIds)
      : Promise.resolve({ data: [] as { id: string; full_name: string | null }[] }),
  ]);
  const classNameBy = new Map((otherClasses ?? []).map((c) => [c.id as string, c.name as string]));
  const watcherName = new Map((watchers ?? []).map((m) => [m.id as string, firstNameOf(m.full_name as string | null)]));

  return {
    devices: all
      .filter((d) => d.cohort_id === cohortId && d.assigned_enrollment_id)
      .map((d) => ({
        id: d.id,
        name: d.name ?? "Headset",
        online: isOnline(d),
        left: !!d.left_at,
        unseenSeconds: unseen(d),
        currentTurnId: runningOn.get(d.id) ?? null,
        assignedEnrollmentId: d.assigned_enrollment_id,
      })),
    free: all
      .filter((d) => !d.assigned_enrollment_id)
      .map((d) => ({
        id: d.id,
        name: d.name ?? "Headset",
        online: isOnline(d),
        returnedAt: d.returned_at ?? null,
        returnedHere: !!d.returned_cohort_id && d.returned_cohort_id === cohortId,
      })),
    elsewhere: all
      .filter((d) => d.assigned_enrollment_id && d.cohort_id && d.cohort_id !== cohortId)
      .map((d) => ({ id: d.id, name: d.name ?? "Headset", className: classNameBy.get(d.cohort_id!) ?? "Another class" })),
    turns: turns.map((t) => turnView(t, { me: scope.me, watcherName })),
    signed: (agreements ?? []).map((a) => a.enrollment_id as string),
    needsGuardian: enrollmentRows.filter((e) => missing.has(e.member_id)).map((e) => e.id),
    summary,
  };
}

/** Per-learner counts for one class, in full (net_xr_class_summary, migration 029). */
export async function loadClassSummary(db: AdminClient, cohortId: string): Promise<XrLearnerSummary[]> {
  const { data, error } = await db.rpc("net_xr_class_summary", { p_cohort: cohortId });
  if (error || !Array.isArray(data)) return [];
  return (
    data as {
      enrollment_id: string;
      jobs: number | string;
      finished: number | string;
      waiting: number | string;
      last_done: boolean | null;
      last_errors: string[] | null;
      last_hints: number | null;
      last_seconds: number | null;
      last_at: string | null;
    }[]
  ).map((r) => ({
    enrollmentId: r.enrollment_id,
    jobs: Number(r.jobs) || 0,
    finished: Number(r.finished) || 0,
    waiting: Number(r.waiting) || 0,
    last: r.last_at
      ? { done: !!r.last_done, errors: r.last_errors ?? [], hintsUsed: r.last_hints ?? 0, seconds: r.last_seconds ?? 0, at: r.last_at }
      : null,
  }));
}

/** Every headset of the org, for its Headsets page. */
export async function loadOrgDevices(db: AdminClient, orgId: string): Promise<XrOrgDevice[]> {
  await sweep(db, { orgId });
  const [{ data: rows }, { data: running }] = await Promise.all([
    db.from("net_xr_devices").select("*").eq("org_id", orgId).order("paired_at", { ascending: true }),
    db.from("net_xr_turns").select("device_id").eq("org_id", orgId).eq("status", "in_progress"),
  ]);
  const devices = ((rows ?? []) as XrDeviceRow[]).filter(pairedOnly);
  const runningOn = new Set((running ?? []).map((r) => r.device_id as string).filter(Boolean));
  await releaseIdle(db, devices, runningOn);
  const enrollmentIds = devices.map((d) => d.assigned_enrollment_id).filter((id): id is string => !!id);
  const { data: enrollments } = enrollmentIds.length
    ? await db.from("net_enrollments").select("id, member_id, cohort_id").in("id", enrollmentIds)
    : { data: [] as { id: string; member_id: string; cohort_id: string | null }[] };
  const memberIds = (enrollments ?? []).map((e) => e.member_id);
  const cohortIds = (enrollments ?? []).map((e) => e.cohort_id).filter((id): id is string => !!id);
  const [{ data: members }, { data: cohorts }] = await Promise.all([
    memberIds.length
      ? db.from("members").select("id, full_name").in("id", memberIds)
      : Promise.resolve({ data: [] as { id: string; full_name: string | null }[] }),
    cohortIds.length
      ? db.from("net_cohorts").select("id, name, net_offerings(course_id)").in("id", cohortIds)
      : Promise.resolve({ data: [] as { id: string; name: string; net_offerings: unknown }[] }),
  ]);
  const enrollmentBy = new Map((enrollments ?? []).map((e) => [e.id, e]));
  const nameBy = new Map((members ?? []).map((m) => [m.id, m.full_name]));
  const classBy = new Map(
    (cohorts ?? []).map((c) => {
      const o = c.net_offerings as { course_id?: string } | { course_id?: string }[] | null;
      const courseId = (Array.isArray(o) ? o[0]?.course_id : o?.course_id) ?? "";
      return [c.id, { name: c.name as string, courseId }] as const;
    })
  );
  return devices.map((d) => {
    const e = d.assigned_enrollment_id ? enrollmentBy.get(d.assigned_enrollment_id) : undefined;
    return {
      id: d.id,
      name: d.name ?? "Headset",
      online: isOnline(d),
      left: !!d.left_at,
      unseenSeconds: unseen(d),
      running: runningOn.has(d.id),
      assignedTo:
        e && e.cohort_id
          ? {
              firstName: firstNameOf(nameBy.get(e.member_id)),
              className: classBy.get(e.cohort_id)?.name ?? "Class",
              classId: e.cohort_id,
              courseId: classBy.get(e.cohort_id)?.courseId ?? "",
            }
          : null,
    };
  });
}

function unseen(d: XrDeviceRow): number {
  return Math.round(Math.min(secondsSince(d.last_seen_at ?? d.paired_at), 999999));
}

export function turnView(
  t: XrTurnRow,
  who: { me?: string; watcherName?: Map<string, string> } = {}
): XrTurnView {
  const watchedBy = t.watch && t.watched_by ? (who.watcherName?.get(t.watched_by) ?? null) : null;
  return {
    id: t.id,
    deviceId: t.device_id,
    enrollmentId: t.enrollment_id,
    firstName: t.first_name,
    module: t.module,
    stage: t.stage,
    status: t.status,
    control: t.control,
    watch: t.watch,
    watchSecondsLeft: t.watch ? Math.max(0, Math.round(-secondsSince(t.watch_until))) : 0,
    watchEndReason: t.watch_end_reason,
    watchedBy,
    // An older watch with nobody recorded counts as the viewer's own.
    watchedByMe: t.watch && (!t.watched_by || t.watched_by === who.me),
    endReason: t.end_reason,
    result: t.result_at
      ? { done: !!t.done, errors: t.errors ?? [], hintsUsed: t.hints_used ?? 0, seconds: t.seconds ?? 0 }
      : null,
    late: t.result_late ?? null,
    playedSeconds: playedSeconds(t),
    startedAt: t.started_at,
    endedAt: t.ended_at,
  };
}

/* --------------------------------------------------------------------------
 * The learner's Data center practice page
 * ------------------------------------------------------------------------ */

export interface XrPractice {
  enrollmentId: string;
  className: string;
  agreement: { signedName: string; agreedAt: string } | null;
  headset: { name: string; online: boolean } | null;
  /** Confirmed results, newest first. */
  results: { id: string; module: string; result: XrTurnView["result"]; at: string }[];
}

/**
 * Practice for one of the member's own enrollments, or null when it doesn't
 * apply: not their enrollment, not in a class, or the org hasn't switched XR
 * practice on. (The course page shows the Practice link on the same rule.)
 */
export async function loadPractice(
  db: AdminClient,
  org: { id: string },
  memberId: string,
  enrollmentId: string
): Promise<XrPractice | null> {
  if (!xrEnabled(org) || !enrollmentId) return null;
  const { data: e } = await db
    .from("net_enrollments")
    .select("id, cohort_id")
    .eq("id", enrollmentId)
    .eq("org_id", org.id)
    .eq("member_id", memberId)
    .maybeSingle();
  if (!e?.cohort_id) return null;
  const [{ data: cohort }, { data: agreement }, { data: device }, { data: turns }] = await Promise.all([
    db.from("net_cohorts").select("name").eq("id", e.cohort_id).maybeSingle(),
    db
      .from("net_xr_agreements")
      .select("signed_name, agreed_at")
      .eq("enrollment_id", e.id)
      .eq("version", XR_AGREEMENT_VERSION)
      .maybeSingle(),
    db.from("net_xr_devices").select("*").eq("assigned_enrollment_id", e.id).maybeSingle(),
    db
      .from("net_xr_turns")
      .select("*")
      .eq("enrollment_id", e.id)
      .eq("status", "confirmed")
      .order("confirmed_at", { ascending: false })
      .limit(50),
  ]);
  const d = device as XrDeviceRow | null;
  return {
    enrollmentId: e.id,
    className: (cohort?.name as string | undefined) ?? "Your class",
    agreement: agreement ? { signedName: agreement.signed_name as string, agreedAt: agreement.agreed_at as string } : null,
    headset: d ? { name: d.name ?? "Headset", online: isOnline(d) } : null,
    results: ((turns ?? []) as XrTurnRow[]).map((t) => ({
      id: t.id,
      module: t.module,
      result: turnView(t).result,
      at: t.confirmed_at ?? t.ended_at ?? t.started_at,
    })),
  };
}

/** Whether a member's enrollment gets the Data center practice page (cheap check for the course page link). */
export async function practiceApplies(
  db: AdminClient,
  org: { id: string },
  enrollmentId: string
): Promise<boolean> {
  if (!xrEnabled(org) || !enrollmentId) return false;
  const { data } = await db.from("net_enrollments").select("cohort_id").eq("id", enrollmentId).eq("org_id", org.id).maybeSingle();
  return !!data?.cohort_id;
}
