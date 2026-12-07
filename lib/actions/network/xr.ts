"use server";

// XR practice: what an instructor does on a class's Headsets tab. Pair and
// manage the class's Quest headsets, start a job for a learner on the roster,
// pause / resume / stop / watch it, and confirm or discard the result.
//
// Who can do what: the same people who run the class (see cohorts.ts), and
// only while the org has XR practice switched on. Every action checks both
// before it reads or writes anything. The headset only ever gets a learner's
// first name.

import { XR_LIMITS, XR_MODULES, firstNameOf, isXrControl } from "@/lib/network/xr";
import {
  forgetDevice,
  hashToken,
  isOnline,
  isoIn,
  newToken,
  newTurnId,
  nowIso,
  pauseSoFar,
  stopWatching,
  sweep,
  xrClassContext,
  type XrClassContext,
  type XrDeviceRow,
  type XrTurnRow,
} from "@/lib/network/xr-server";
import { revalidatePath } from "next/cache";
import { authorizeStaff, NOT_ALLOWED } from "@/lib/network/access";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ActionResult } from "@/lib/network/types";

const fail = (error: string) => ({ success: false as const, error });
const ok = <T,>(data?: T): ActionResult<T> => ({ success: true, data });

async function classDevice(ctx: XrClassContext, deviceId: unknown): Promise<XrDeviceRow | null> {
  if (typeof deviceId !== "string" || !deviceId) return null;
  const { data } = await ctx.db
    .from("net_xr_devices")
    .select("*")
    .eq("id", deviceId)
    .eq("cohort_id", ctx.cohort.id)
    .not("token_hash", "is", null)
    .is("session_ended_at", null)
    .maybeSingle();
  return (data as XrDeviceRow | null) ?? null;
}

async function classTurn(ctx: XrClassContext, turnId: unknown): Promise<XrTurnRow | null> {
  if (typeof turnId !== "string" || !turnId) return null;
  const { data } = await ctx.db
    .from("net_xr_turns")
    .select("*")
    .eq("id", turnId)
    .eq("cohort_id", ctx.cohort.id)
    .maybeSingle();
  return (data as XrTurnRow | null) ?? null;
}

/** A learner in this class: their enrollment and the first name the headset may show. */
async function classLearner(ctx: XrClassContext, enrollmentId: unknown): Promise<{ id: string; firstName: string } | null> {
  if (typeof enrollmentId !== "string" || !enrollmentId) return null;
  const { data } = await ctx.db
    .from("net_enrollments")
    .select("id, member_id")
    .eq("id", enrollmentId)
    .eq("cohort_id", ctx.cohort.id)
    .maybeSingle();
  if (!data) return null;
  const { data: member } = await ctx.db.from("members").select("full_name").eq("id", data.member_id).maybeSingle();
  return { id: data.id, firstName: firstNameOf(member?.full_name) };
}

/* --------------------------------------------------------------------------
 * Headsets
 * ------------------------------------------------------------------------ */

/**
 * Pairs the headset showing `code` with this class. `replaces` is an offline
 * headset of this class that this one takes over (it keeps that one's name).
 */
export async function pairHeadset(
  orgId: string,
  classId: string,
  code: string,
  replaces?: string | null
): Promise<ActionResult<{ deviceId: string; name: string }>> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const { db } = ctx;
  const clean = String(code ?? "").replace(/[\s-]/g, "").toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(clean)) return fail("Type the 6 letters and numbers the headset shows.");

  const { data } = await db
    .from("net_xr_devices")
    .select("*")
    .eq("code", clean)
    .is("token_hash", null)
    .gt("code_expires_at", nowIso())
    .maybeSingle();
  const d = data as XrDeviceRow | null;
  if (!d) return fail("No headset is showing that code. Check it, or press Pair again on the headset for a new one.");

  let name: string | null = null;
  if (replaces) {
    const old = await classDevice(ctx, replaces);
    if (!old) return fail("That headset isn't in this class any more.");
    if (isOnline(old)) return fail("That headset is still connected. Pick one that's offline to replace.");
    name = old.name;
    await forgetDevice(db, old.id);
  }
  if (!name) {
    const { data: names } = await db
      .from("net_xr_devices")
      .select("name")
      .eq("cohort_id", ctx.cohort.id)
      .is("session_ended_at", null);
    let n = 1;
    for (const row of names ?? []) {
      const m = /^Headset (\d+)$/.exec(row.name ?? "");
      if (m) n = Math.max(n, Number(m[1]) + 1);
    }
    name = `Headset ${n}`;
  }

  const token = newToken();
  const at = nowIso();
  const { data: paired } = await db
    .from("net_xr_devices")
    .update({
      code: null,
      code_expires_at: null,
      org_id: ctx.orgId,
      cohort_id: ctx.cohort.id,
      name,
      token_hash: hashToken(token),
      token_pickup: token,
      token_expires_at: isoIn(XR_LIMITS.token),
      paired_by: ctx.me,
      paired_at: at,
      last_seen_at: at,
      left_at: null,
      session_ended_at: null,
    })
    .eq("id", d.id)
    .is("token_hash", null)
    .select("id");
  if (!paired || paired.length === 0) return fail("That code was just used. Press Pair again on the headset for a new one.");
  return ok({ deviceId: d.id, name });
}

export async function renameHeadset(orgId: string, classId: string, deviceId: string, name: string): Promise<ActionResult> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const d = await classDevice(ctx, deviceId);
  if (!d) return fail("That headset isn't in this class any more.");
  const clean = String(name ?? "").trim().slice(0, 30);
  if (!clean) return fail("Give the headset a name.");
  await ctx.db.from("net_xr_devices").update({ name: clean }).eq("id", d.id);
  return ok();
}

/** Removes a headset from the class. Its running job is interrupted; it will show a new pairing code. */
export async function forgetHeadset(orgId: string, classId: string, deviceId: string): Promise<ActionResult> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const d = await classDevice(ctx, deviceId);
  if (!d) return ok(); // already gone
  await forgetDevice(ctx.db, d.id);
  return ok();
}

/** Ends the class session: running jobs are interrupted and every headset stops asking for work. */
export async function endXrSession(orgId: string, classId: string): Promise<ActionResult> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const { db } = ctx;
  const at = nowIso();
  await db
    .from("net_xr_devices")
    .update({ session_ended_at: at, token_pickup: null })
    .eq("cohort_id", ctx.cohort.id)
    .is("session_ended_at", null);
  await sweep(db, { cohortId: ctx.cohort.id });
  return ok();
}

/* --------------------------------------------------------------------------
 * Jobs
 * ------------------------------------------------------------------------ */

export async function startTurn(
  orgId: string,
  classId: string,
  input: { deviceId: string; enrollmentId: string; module: string; stage?: number }
): Promise<ActionResult<{ turnId: string }>> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const { db } = ctx;
  const job = String(input?.module ?? "drive_swap");
  if (!XR_MODULES.has(job)) return fail("Pick a job from the list.");
  const stage = Number(input?.stage ?? 2);
  if (!Number.isInteger(stage) || stage < 1 || stage > 3) return fail("Pick a stage from 1 to 3.");

  const learner = await classLearner(ctx, input?.enrollmentId);
  if (!learner) return fail("That learner isn't in this class.");
  await sweep(db, { cohortId: ctx.cohort.id });
  const d = await classDevice(ctx, input?.deviceId);
  if (!d) return fail("That headset isn't in this class any more. Pair it again.");
  if (!isOnline(d)) return fail("That headset isn't responding. Check it's on, awake and on the Wi-Fi.");

  const id = newTurnId();
  const { error } = await db.from("net_xr_turns").insert({
    id,
    device_id: d.id,
    org_id: ctx.orgId,
    cohort_id: ctx.cohort.id,
    enrollment_id: learner.id,
    first_name: learner.firstName,
    module: job,
    stage,
    theme: ctx.theme,
    started_by: ctx.me,
    started_at: nowIso(),
  });
  if (error) {
    // The database allows one running job per headset, so two clicks can't start two.
    if (error.code === "23505") return fail("That headset is already running a job. Stop it first, or pick another headset.");
    return fail("Couldn't start the job. Try again.");
  }
  return ok({ turnId: id });
}

/** Pause, resume ("run") or stop a running job. The headset follows within a few seconds. */
export async function setTurnControl(
  orgId: string,
  classId: string,
  turnId: string,
  control: string
): Promise<ActionResult> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  if (!isXrControl(control)) return fail("Unknown control.");
  const t = await classTurn(ctx, turnId);
  if (!t || t.status !== "in_progress") return fail("That job has already ended.");
  if (t.control === "stop") return fail("That job is already stopping.");

  const update: Partial<XrTurnRow> = { control };
  if (control === "pause" && !t.paused_at) update.paused_at = nowIso();
  if (control !== "pause" && t.paused_at) {
    update.paused_at = null;
    update.paused_seconds = (t.paused_seconds ?? 0) + pauseSoFar(t);
  }
  if (control === "stop") update.stop_at = nowIso();
  const { data } = await ctx.db
    .from("net_xr_turns")
    .update(update)
    .eq("id", t.id)
    .eq("status", "in_progress")
    .neq("control", "stop")
    .select("id");
  if (!data || data.length === 0) return fail("That job has already ended.");
  if (control === "stop") await stopWatching(ctx.db, t, "The job was stopped.");
  return ok();
}

/** Watch (or keep watching, 10 more minutes) a running job's lab view; one headset at a time. */
export async function setTurnWatch(orgId: string, classId: string, turnId: string, watch: boolean): Promise<ActionResult> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const t = await classTurn(ctx, turnId);
  if (!t || t.status !== "in_progress") return fail("That job has already ended.");
  if (!watch) {
    await stopWatching(ctx.db, t, "You stopped watching.");
    return ok();
  }
  if (t.control === "stop") return fail("That job is stopping.");
  const { data: others } = await ctx.db
    .from("net_xr_turns")
    .select("*")
    .eq("cohort_id", ctx.cohort.id)
    .eq("status", "in_progress")
    .eq("watch", true)
    .neq("id", t.id);
  for (const o of (others ?? []) as XrTurnRow[]) await stopWatching(ctx.db, o, "You started watching another headset.");
  await ctx.db
    .from("net_xr_turns")
    .update({ watch: true, watch_until: isoIn(XR_LIMITS.watch), view_fetched_at: nowIso(), watch_end_reason: null })
    .eq("id", t.id)
    .eq("status", "in_progress");
  return ok();
}

/** Accepts a result. `enrollmentId` gives it to another learner in the class ("Belongs to someone else"). */
export async function confirmTurn(
  orgId: string,
  classId: string,
  turnId: string,
  enrollmentId?: string | null
): Promise<ActionResult> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const t = await classTurn(ctx, turnId);
  if (!t || t.status !== "awaiting_confirmation") return fail("That result has already been handled.");
  const update: Record<string, unknown> = { status: "confirmed", confirmed_by: ctx.me, confirmed_at: nowIso() };
  if (enrollmentId && enrollmentId !== t.enrollment_id) {
    const learner = await classLearner(ctx, enrollmentId);
    if (!learner) return fail("That learner isn't in this class.");
    update.enrollment_id = learner.id;
    update.first_name = learner.firstName;
  }
  const { data } = await ctx.db
    .from("net_xr_turns")
    .update(update)
    .eq("id", t.id)
    .eq("status", "awaiting_confirmation")
    .select("id");
  if (!data || data.length === 0) return fail("That result has already been handled.");
  return ok();
}

/** A result that shouldn't count (wrong person, a test run). */
export async function discardTurn(orgId: string, classId: string, turnId: string): Promise<ActionResult> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const t = await classTurn(ctx, turnId);
  if (!t || t.status !== "awaiting_confirmation") return fail("That result has already been handled.");
  await ctx.db
    .from("net_xr_turns")
    .update({ status: "discarded", confirmed_by: ctx.me, confirmed_at: nowIso() })
    .eq("id", t.id)
    .eq("status", "awaiting_confirmation");
  return ok();
}

/* --------------------------------------------------------------------------
 * The org switch (Forever Forward staff)
 * ------------------------------------------------------------------------ */

/**
 * Switches XR practice on or off for an organization. Off: the Headsets tab
 * disappears, pairing is refused and the org's headsets are signed out. Jobs
 * and results already saved are kept.
 */
export async function setOrgXr(orgId: string, on: boolean): Promise<ActionResult> {
  if (!(await authorizeStaff())) return NOT_ALLOWED;
  if (typeof orgId !== "string" || !orgId) return fail("Organization not found.");
  const db = createAdminClient();
  const { data, error } = await db.from("net_orgs").update({ xr_enabled: !!on }).eq("id", orgId).select("id");
  if (error) {
    return fail(
      /xr_enabled/.test(error.message)
        ? "XR practice isn't set up in the database yet. Apply migration 026 first."
        : error.message
    );
  }
  if (!data || data.length === 0) return fail("Organization not found.");
  revalidatePath("/learning-network");
  return ok();
}
