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
import type { NetCohort } from "@/lib/network/types";
import {
  XR_CODE_ALPHABET,
  XR_CODE_LENGTH,
  XR_LIMITS,
  themeFor,
  xrEnabled,
  type XrControl,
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
  const unseen = secondsSince(d.last_seen_at);
  if (d.left_at && unseen > XR_LIMITS.byeGrace) return { status: "interrupted", reason: "The app was closed on the headset." };
  if (unseen > XR_LIMITS.lost) return { status: "interrupted", reason: "The headset stopped responding." };
  if (t.control === "stop" && secondsSince(t.stop_at) > XR_LIMITS.stopGrace) {
    return { status: "stopped", reason: "Stopped. The headset sent no result." };
  }
  return null;
}

/**
 * Ends what isn't really running any more, for one class or one headset:
 * lost or closed headsets, Stops with no result, watching that ran out.
 * For a class it also forgets headsets that have been offline 30 minutes.
 */
export async function sweep(db: AdminClient, scope: { cohortId: string } | { deviceId: string }): Promise<void> {
  const turnQuery = db.from("net_xr_turns").select("*").eq("status", "in_progress");
  const { data: turnRows } =
    "cohortId" in scope ? await turnQuery.eq("cohort_id", scope.cohortId) : await turnQuery.eq("device_id", scope.deviceId);
  const turns = (turnRows ?? []) as XrTurnRow[];

  let devices: XrDeviceRow[] = [];
  if ("cohortId" in scope) {
    const { data } = await db.from("net_xr_devices").select("*").eq("cohort_id", scope.cohortId);
    devices = (data ?? []) as XrDeviceRow[];
  } else {
    const { data } = await db.from("net_xr_devices").select("*").eq("id", scope.deviceId);
    devices = (data ?? []) as XrDeviceRow[];
  }
  const byId = new Map(devices.map((d) => [d.id, d]));

  const running = new Set<string>();
  for (const t of turns) {
    const ending = endingFor(t, t.device_id ? byId.get(t.device_id) : undefined);
    if (ending) {
      await endTurn(db, t, ending.status, ending.reason);
      continue;
    }
    if (t.device_id) running.add(t.device_id);
    if (t.watch && secondsSince(t.watch_until) > 0) {
      await stopWatching(db, t, "Watching ended after 10 minutes.");
    } else if (t.watch && secondsSince(t.view_fetched_at) > XR_LIMITS.watchIdle) {
      await stopWatching(db, t, "Watching ended: the page stopped showing it.");
    }
  }

  if ("cohortId" in scope) {
    for (const d of devices) {
      if (running.has(d.id)) continue;
      const offlineFor = secondsSince(d.last_seen_at ?? d.paired_at);
      if (offlineFor > XR_LIMITS.forget || (d.session_ended_at && secondsSince(d.session_ended_at) > XR_LIMITS.forget)) {
        await forgetDevice(db, d.id);
      }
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
 * The class, for instructors
 * ------------------------------------------------------------------------ */

export interface XrClassContext {
  db: AdminClient;
  cohort: NetCohort;
  orgId: string;
  me: string;
  theme: XrTheme;
}

/**
 * The class, if the signed-in person may run it AND the org has XR practice
 * switched on. Same rule as the class pages (lib/actions/network/cohorts.ts):
 * org admins and staff run every class, the offering's instructor runs every
 * class of that offering, a class's own instructor runs that class only.
 */
export async function xrClassContext(orgId: unknown, classId: unknown): Promise<XrClassContext | null> {
  if (typeof orgId !== "string" || !orgId || typeof classId !== "string" || !classId) return null;
  const access = await authorizeOrg(orgId, "teacher");
  if (!access || !xrEnabled(access.org)) return null;
  const db = createAdminClient();
  const { data: cohort } = await db.from("net_cohorts").select("*").eq("id", classId).eq("org_id", orgId).maybeSingle();
  if (!cohort) return null;
  const { data: offering } = await db
    .from("net_offerings")
    .select("id, course_id, instructor_id")
    .eq("id", (cohort as NetCohort).offering_id)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!offering) return null;
  const me = access.viewer.member.id;
  const leads = access.isAdmin || offering.instructor_id === me;
  if (!leads && (cohort as NetCohort).instructor_id !== me) return null;
  const { data: course } = await db.from("net_courses").select("game_mode").eq("id", offering.course_id).maybeSingle();
  return { db, cohort: cohort as NetCohort, orgId, me, theme: themeFor(!!course?.game_mode) };
}

/** Everything the Headsets tab shows for one class. */
export async function loadXrState(db: AdminClient, cohortId: string): Promise<XrState> {
  await sweep(db, { cohortId });
  const [{ data: deviceRows }, { data: turnRows }] = await Promise.all([
    db
      .from("net_xr_devices")
      .select("*")
      .eq("cohort_id", cohortId)
      .not("token_hash", "is", null)
      .is("session_ended_at", null)
      .order("paired_at", { ascending: true }),
    db.from("net_xr_turns").select("*").eq("cohort_id", cohortId).order("started_at", { ascending: false }).limit(200),
  ]);
  const turns = (turnRows ?? []) as XrTurnRow[];
  const runningOn = new Map(turns.filter((t) => t.status === "in_progress" && t.device_id).map((t) => [t.device_id!, t.id]));
  return {
    devices: ((deviceRows ?? []) as XrDeviceRow[]).map((d) => ({
      id: d.id,
      name: d.name ?? "Headset",
      online: isOnline(d),
      left: !!d.left_at,
      unseenSeconds: Math.round(Math.min(secondsSince(d.last_seen_at ?? d.paired_at), 999999)),
      currentTurnId: runningOn.get(d.id) ?? null,
    })),
    turns: turns.map(turnView),
  };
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
