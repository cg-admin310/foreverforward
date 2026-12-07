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

  for (const t of turns) {
    const ending = endingFor(t, t.device_id ? byId.get(t.device_id) : undefined);
    if (ending) {
      await endTurn(db, t, ending.status, ending.reason);
      continue;
    }
    if (t.watch && secondsSince(t.watch_until) > 0) {
      await stopWatching(db, t, "Watching ended after 10 minutes.");
    } else if (t.watch && secondsSince(t.view_fetched_at) > XR_LIMITS.watchIdle) {
      await stopWatching(db, t, "Watching ended: the page stopped showing it.");
    }
  }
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
  const seen = { last_seen_at: nowIso(), left_at: null, token_pickup: null };
  await db.from("net_xr_devices").update(seen).eq("id", row.id);
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { net_orgs, ...device } = row;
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
}

/**
 * The class, if the signed-in person may run it (lib/network/class-access.ts)
 * AND the org has XR practice switched on.
 */
export async function xrClassContext(orgId: unknown, classId: unknown): Promise<XrClassContext | null> {
  const ctx = await classAccess(orgId, classId);
  if (!ctx || !xrEnabled(ctx.access.org)) return null;
  const { data: course } = await ctx.db.from("net_courses").select("game_mode").eq("id", ctx.offering.course_id).maybeSingle();
  return { db: ctx.db, cohort: ctx.cohort, orgId: ctx.cohort.org_id, me: ctx.me, theme: themeFor(!!course?.game_mode) };
}

export interface XrOrgContext {
  db: AdminClient;
  orgId: string;
  me: string;
}

/** The org's headsets: its admins and instructors, while XR practice is on. */
export async function xrOrgContext(orgId: unknown): Promise<XrOrgContext | null> {
  if (typeof orgId !== "string" || !orgId) return null;
  const access = await authorizeOrg(orgId, "teacher");
  if (!access || !xrEnabled(access.org)) return null;
  return { db: createAdminClient(), orgId, me: access.viewer.member.id };
}

/* --------------------------------------------------------------------------
 * What the pages show
 * ------------------------------------------------------------------------ */

const pairedOnly = (d: XrDeviceRow) => !!d.token_hash && !d.session_ended_at;

/** Everything the class's Headsets tab shows. */
export async function loadXrState(db: AdminClient, cohortId: string, orgId: string): Promise<XrState> {
  await sweep(db, { cohortId });
  const [{ data: deviceRows }, { data: turnRows }, { data: enrollments }] = await Promise.all([
    db.from("net_xr_devices").select("*").eq("org_id", orgId).order("paired_at", { ascending: true }),
    db.from("net_xr_turns").select("*").eq("cohort_id", cohortId).order("started_at", { ascending: false }).limit(200),
    db.from("net_enrollments").select("id").eq("cohort_id", cohortId),
  ]);
  const enrollmentIds = (enrollments ?? []).map((e) => e.id as string);
  const { data: agreements } = enrollmentIds.length
    ? await db.from("net_xr_agreements").select("enrollment_id").eq("version", XR_AGREEMENT_VERSION).in("enrollment_id", enrollmentIds)
    : { data: [] as { enrollment_id: string }[] };

  const devices = ((deviceRows ?? []) as XrDeviceRow[]).filter(pairedOnly);
  const turns = (turnRows ?? []) as XrTurnRow[];
  const runningOn = new Map(turns.filter((t) => t.status === "in_progress" && t.device_id).map((t) => [t.device_id!, t.id]));
  return {
    devices: devices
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
    free: devices
      .filter((d) => !d.assigned_enrollment_id)
      .map((d) => ({ id: d.id, name: d.name ?? "Headset", online: isOnline(d) })),
    turns: turns.map(turnView),
    signed: (agreements ?? []).map((a) => a.enrollment_id as string),
  };
}

/** Every headset of the org, for its Headsets page. */
export async function loadOrgDevices(db: AdminClient, orgId: string): Promise<XrOrgDevice[]> {
  await sweep(db, { orgId });
  const { data: rows } = await db.from("net_xr_devices").select("*").eq("org_id", orgId).order("paired_at", { ascending: true });
  const devices = ((rows ?? []) as XrDeviceRow[]).filter(pairedOnly);
  const enrollmentIds = devices.map((d) => d.assigned_enrollment_id).filter((id): id is string => !!id);
  const [{ data: running }, { data: enrollments }] = await Promise.all([
    db.from("net_xr_turns").select("device_id").eq("org_id", orgId).eq("status", "in_progress"),
    enrollmentIds.length
      ? db.from("net_enrollments").select("id, member_id, cohort_id").in("id", enrollmentIds)
      : Promise.resolve({ data: [] as { id: string; member_id: string; cohort_id: string | null }[] }),
  ]);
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
  const runningOn = new Set((running ?? []).map((r) => r.device_id as string));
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

export function turnView(t: XrTurnRow): XrTurnView {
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
    endReason: t.end_reason,
    result: t.result_at
      ? { done: !!t.done, errors: t.errors ?? [], hintsUsed: t.hints_used ?? 0, seconds: t.seconds ?? 0 }
      : null,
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
