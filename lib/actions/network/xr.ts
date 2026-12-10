"use server";

// XR practice: the Forever Forward data-center simulator on Quest headsets.
//
// Headsets belong to an organization. An admin or instructor pairs one once
// (it stays paired), then in a class assigns it to a learner who has signed
// the headset agreement, starts jobs for them on it, pauses / stops / watches,
// confirms the results, and hands it back.
//
// Who can do what: org headsets, the org's admins and instructors; a class's
// headsets and jobs, the people who run that class (lib/network/class-access.ts);
// the agreement, the learner themself. Removing (un-pairing) a headset is for
// org admins only. All of it only while the org has XR practice switched on.
// The headset only ever gets a learner's first name. A learner under 18 also
// needs their parent or guardian's yes for the org before a headset is theirs.

import { revalidatePath } from "next/cache";
import { authorizeOrg, authorizeStaff, NOT_ALLOWED } from "@/lib/network/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { creditHeadsetJob } from "@/lib/actions/network/learning";
import {
  XR_AGREEMENT_VERSION,
  XR_LIMITS,
  XR_MODULES,
  firstNameOf,
  isXrControl,
  xrEnabled,
} from "@/lib/network/xr";
import {
  forgetDevice,
  guardianMissing,
  hashToken,
  isOnline,
  isoIn,
  newToken,
  newTurnId,
  nowIso,
  pauseSoFar,
  releaseDevice,
  removeView,
  runningTurn,
  stopWatching,
  sweep,
  xrClassContext,
  xrOrgContext,
  type XrClassContext,
  type XrDeviceRow,
  type XrTurnRow,
} from "@/lib/network/xr-server";
import type { ActionResult } from "@/lib/network/types";

const fail = (error: string) => ({ success: false as const, error });
const ok = <T,>(data?: T): ActionResult<T> => ({ success: true, data });

async function orgDevice(db: XrClassContext["db"], orgId: string, deviceId: unknown): Promise<XrDeviceRow | null> {
  if (typeof deviceId !== "string" || !deviceId) return null;
  const { data } = await db
    .from("net_xr_devices")
    .select("*")
    .eq("id", deviceId)
    .eq("org_id", orgId)
    .not("token_hash", "is", null)
    .maybeSingle();
  return (data as XrDeviceRow | null) ?? null;
}

async function classTurn(ctx: XrClassContext, turnId: unknown): Promise<XrTurnRow | null> {
  if (typeof turnId !== "string" || !turnId) return null;
  const { data } = await ctx.db.from("net_xr_turns").select("*").eq("id", turnId).eq("cohort_id", ctx.cohort.id).maybeSingle();
  return (data as XrTurnRow | null) ?? null;
}

interface ClassLearner {
  id: string;
  memberId: string;
  firstName: string;
  dateOfBirth: string | null;
}

/** A learner in this class: their enrollment and the first name the headset may show. */
async function classLearner(ctx: XrClassContext, enrollmentId: unknown): Promise<ClassLearner | null> {
  if (typeof enrollmentId !== "string" || !enrollmentId) return null;
  const { data } = await ctx.db
    .from("net_enrollments")
    .select("id, member_id")
    .eq("id", enrollmentId)
    .eq("cohort_id", ctx.cohort.id)
    .maybeSingle();
  if (!data) return null;
  const { data: member } = await ctx.db.from("members").select("full_name, date_of_birth").eq("id", data.member_id).maybeSingle();
  return {
    id: data.id,
    memberId: data.member_id,
    firstName: firstNameOf(member?.full_name),
    dateOfBirth: (member?.date_of_birth as string | null | undefined) ?? null,
  };
}

async function hasSigned(db: XrClassContext["db"], enrollmentId: string): Promise<boolean> {
  const { data } = await db
    .from("net_xr_agreements")
    .select("id")
    .eq("enrollment_id", enrollmentId)
    .eq("version", XR_AGREEMENT_VERSION)
    .maybeSingle();
  return !!data;
}

/** Why this learner can't have a headset now (signed agreement; a guardian's yes for minors), or null. */
async function notReady(ctx: XrClassContext, learner: ClassLearner): Promise<string | null> {
  if (!(await hasSigned(ctx.db, learner.id))) {
    return `${learner.firstName} hasn't signed the headset agreement yet. They sign it on their course page, under Data center practice.`;
  }
  const missing = await guardianMissing(ctx.db, ctx.orgId, ctx.servesMinors, [{ id: learner.memberId, date_of_birth: learner.dateOfBirth }]);
  if (missing.size > 0) {
    return `${learner.firstName} is under 18 and needs a parent or guardian's OK first. An admin can see where that stands on the Members page.`;
  }
  return null;
}

/**
 * Pairs the headset showing `code` with the org. With `replaces` (an offline
 * headset of the org) it takes that one's place: its name, the class and
 * learner it's with, and its jobs, a running one included, move over in one
 * step (net_xr_take_over, migration 030).
 */
async function pairWithCode(
  db: XrClassContext["db"],
  orgId: string,
  me: string,
  code: string,
  old: XrDeviceRow | null
): Promise<ActionResult<{ deviceId: string; name: string }>> {
  const clean = String(code ?? "").replace(/[\s-]/g, "").toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(clean)) return fail("Type the 6 letters and numbers the headset shows.");
  if (old && isOnline(old)) return fail("That headset is still connected. Pick one that's offline to replace.");

  const { data } = await db
    .from("net_xr_devices")
    .select("*")
    .eq("code", clean)
    .is("token_hash", null)
    .gt("code_expires_at", nowIso())
    .maybeSingle();
  const d = data as XrDeviceRow | null;
  if (!d) return fail("No headset is showing that code. Check it, or press Pair again on the headset for a new one.");

  let name = old?.name ?? null;
  if (!name) {
    const { data: names } = await db.from("net_xr_devices").select("name").eq("org_id", orgId);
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
      org_id: orgId,
      cohort_id: null,
      name,
      token_hash: hashToken(token),
      token_pickup: token,
      token_expires_at: isoIn(XR_LIMITS.token),
      paired_by: me,
      paired_at: at,
      last_seen_at: at,
      left_at: null,
      session_ended_at: null,
      assigned_enrollment_id: null,
      assigned_at: null,
      assigned_by: null,
    })
    .eq("id", d.id)
    .is("token_hash", null)
    .select("id");
  if (!paired || paired.length === 0) return fail("That code was just used. Press Pair again on the headset for a new one.");

  if (old) {
    await removeView(db, old.id);
    const { error } = await db.rpc("net_xr_take_over", { p_old: old.id, p_new: d.id });
    if (error) {
      // Before migration 030: the old way (its job ends, the new one starts unassigned).
      await forgetDevice(db, old.id);
      return ok({ deviceId: d.id, name });
    }
  }
  return ok({ deviceId: d.id, name });
}

/* --------------------------------------------------------------------------
 * The org's headsets (admins and instructors)
 * ------------------------------------------------------------------------ */

/**
 * Pairs the headset showing `code` with the organization. `replaces` is an
 * offline headset of the org that this one takes over: its name, who has it
 * and a running job carry over.
 */
export async function pairHeadset(
  orgId: string,
  code: string,
  replaces?: string | null
): Promise<ActionResult<{ deviceId: string; name: string }>> {
  const ctx = await xrOrgContext(orgId);
  if (!ctx) return NOT_ALLOWED;
  let old: XrDeviceRow | null = null;
  if (replaces) {
    old = await orgDevice(ctx.db, ctx.orgId, replaces);
    if (!old) return fail("That headset isn't on the list any more.");
  }
  return pairWithCode(ctx.db, ctx.orgId, ctx.me, code, old);
}

export async function renameHeadset(orgId: string, deviceId: string, name: string): Promise<ActionResult> {
  const ctx = await xrOrgContext(orgId);
  if (!ctx) return NOT_ALLOWED;
  const d = await orgDevice(ctx.db, ctx.orgId, deviceId);
  if (!d) return fail("That headset isn't on the list any more.");
  const clean = String(name ?? "").trim().slice(0, 30);
  if (!clean) return fail("Give the headset a name.");
  await ctx.db.from("net_xr_devices").update({ name: clean }).eq("id", d.id);
  return ok();
}

/** Removes (un-pairs) a headset. Org admins only. Its running job is interrupted; it will show a new pairing code. */
export async function forgetHeadset(orgId: string, deviceId: string): Promise<ActionResult> {
  const ctx = await xrOrgContext(orgId);
  if (!ctx || !ctx.isAdmin) return NOT_ALLOWED;
  const d = await orgDevice(ctx.db, ctx.orgId, deviceId);
  if (!d) return ok(); // already gone
  await forgetDevice(ctx.db, d.id);
  return ok();
}

/** Takes a headset back from whichever class has it, without un-pairing it. Its running job ends. */
export async function takeBackHeadset(orgId: string, deviceId: string): Promise<ActionResult> {
  const ctx = await xrOrgContext(orgId);
  if (!ctx) return NOT_ALLOWED;
  const d = await orgDevice(ctx.db, ctx.orgId, deviceId);
  if (!d || !d.assigned_enrollment_id) return ok(); // already back
  await releaseDevice(ctx.db, d, "The headset was taken back on the Headsets page.");
  return ok();
}

/* --------------------------------------------------------------------------
 * Headsets in a class (the people who run the class)
 * ------------------------------------------------------------------------ */

/** Gives an org headset to a learner in this class. They must have signed the headset agreement (and, under 18, have a guardian's OK). */
export async function assignHeadset(orgId: string, classId: string, deviceId: string, enrollmentId: string): Promise<ActionResult> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const d = await orgDevice(ctx.db, ctx.orgId, deviceId);
  if (!d) return fail("That headset isn't on the list any more. Pair it again.");
  if (d.assigned_enrollment_id && d.cohort_id !== ctx.cohort.id) return fail("Another class has that headset. Ask them to hand it back.");
  if (await runningTurn(ctx.db, d.id)) return fail("That headset is running a job. Stop it first.");
  const learner = await classLearner(ctx, enrollmentId);
  if (!learner) return fail("That learner isn't in this class.");
  const why = await notReady(ctx, learner);
  if (why) return fail(why);
  return giveTo(ctx, d, learner);
}

/** Puts a headset with a learner (one update: the database allows one headset per learner). */
async function giveTo(ctx: XrClassContext, d: XrDeviceRow, learner: ClassLearner): Promise<ActionResult> {
  const { data: holding } = await ctx.db
    .from("net_xr_devices")
    .select("id, name")
    .eq("assigned_enrollment_id", learner.id)
    .neq("id", d.id)
    .maybeSingle();
  if (holding) return fail(`${learner.firstName} already has ${holding.name ?? "a headset"}. Hand that one back first.`);

  let q = ctx.db
    .from("net_xr_devices")
    .update({ assigned_enrollment_id: learner.id, assigned_at: nowIso(), assigned_by: ctx.me, cohort_id: ctx.cohort.id })
    .eq("id", d.id);
  // Only if nobody else changed who has it in the meantime.
  q = d.assigned_enrollment_id ? q.eq("assigned_enrollment_id", d.assigned_enrollment_id) : q.is("assigned_enrollment_id", null);
  const { data, error } = await q.select("id");
  if (error) {
    if (error.code === "23505") return fail(`${learner.firstName} already has a headset. Hand that one back first.`);
    return fail("Couldn't give out the headset. Try again.");
  }
  if (!data || data.length === 0) return fail("Someone else just changed who has that headset. Check the list and try again.");
  return ok();
}

/**
 * Next learner: hands this class's headset from its current learner straight
 * to another signed learner, in one step. Refused while a job is running.
 */
export async function nextLearner(orgId: string, classId: string, deviceId: string, enrollmentId: string): Promise<ActionResult> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const d = await orgDevice(ctx.db, ctx.orgId, deviceId);
  if (!d || d.cohort_id !== ctx.cohort.id || !d.assigned_enrollment_id) return fail("That headset isn't with this class any more.");
  if (await runningTurn(ctx.db, d.id)) return fail("A job is still running on that headset. Stop it or wait for its result first.");
  if (d.assigned_enrollment_id === enrollmentId) return ok();
  const learner = await classLearner(ctx, enrollmentId);
  if (!learner) return fail("That learner isn't in this class.");
  const why = await notReady(ctx, learner);
  if (why) return fail(why);
  return giveTo(ctx, d, learner);
}

/**
 * A headset in this class restarted and shows a new pairing code: pair the
 * new code as this headset, without leaving the class. Same as pairing it
 * "as the headset it replaces" on the org's Headsets page.
 */
export async function pairAgainInClass(
  orgId: string,
  classId: string,
  deviceId: string,
  code: string
): Promise<ActionResult<{ deviceId: string; name: string }>> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const old = await orgDevice(ctx.db, ctx.orgId, deviceId);
  if (!old || old.cohort_id !== ctx.cohort.id) return fail("That headset isn't with this class any more.");
  return pairWithCode(ctx.db, ctx.orgId, ctx.me, code, old);
}

/** Takes a headset back from a learner in this class. It stays paired to the org. */
export async function handBackHeadset(orgId: string, classId: string, deviceId: string): Promise<ActionResult> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const d = await orgDevice(ctx.db, ctx.orgId, deviceId);
  if (!d || d.cohort_id !== ctx.cohort.id) return ok(); // already back
  await releaseDevice(ctx.db, d, "The headset was handed back.");
  return ok();
}

/** End of class: running jobs stop and every headset in this class is handed back. */
export async function endXrSession(orgId: string, classId: string): Promise<ActionResult> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const { data } = await ctx.db.from("net_xr_devices").select("*").eq("cohort_id", ctx.cohort.id);
  for (const d of (data ?? []) as XrDeviceRow[]) await releaseDevice(ctx.db, d, "The class session ended.");
  return ok();
}

/* --------------------------------------------------------------------------
 * Jobs
 * ------------------------------------------------------------------------ */

/** Starts a job on a headset, for the learner it's assigned to. */
export async function startTurn(
  orgId: string,
  classId: string,
  input: { deviceId: string; module: string; stage?: number }
): Promise<ActionResult<{ turnId: string }>> {
  const ctx = await xrClassContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const { db } = ctx;
  const job = String(input?.module ?? "drive_swap");
  if (!XR_MODULES.has(job)) return fail("Pick a job from the list.");
  const stage = Number(input?.stage ?? 2);
  if (!Number.isInteger(stage) || stage < 1 || stage > 3) return fail("Pick a stage from 1 to 3.");

  await sweep(db, { cohortId: ctx.cohort.id });
  const d = await orgDevice(db, ctx.orgId, input?.deviceId);
  if (!d || d.cohort_id !== ctx.cohort.id || !d.assigned_enrollment_id) return fail("Assign that headset to a learner first.");
  if (!isOnline(d)) return fail("That headset isn't responding. Check it's on, awake and on the Wi-Fi.");
  const learner = await classLearner(ctx, d.assigned_enrollment_id);
  if (!learner) return fail("That learner isn't in this class any more. Hand the headset back.");
  const why = await notReady(ctx, learner);
  if (why) return fail(why);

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
    if (error.code === "23505") return fail("That headset is already running a job. Stop it first.");
    return fail("Couldn't start the job. Try again.");
  }
  return ok({ turnId: id });
}

/** Pause, resume ("run") or stop a running job. The headset follows within a few seconds. */
export async function setTurnControl(orgId: string, classId: string, turnId: string, control: string): Promise<ActionResult> {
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

/**
 * Watch (or keep watching, 10 more minutes) a running job's lab view. One
 * headset at a time per instructor: another instructor's watching is left
 * alone (the tab shows "Watched by <first name>").
 */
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
  for (const o of (others ?? []) as XrTurnRow[]) {
    if (!o.watched_by || o.watched_by === ctx.me) await stopWatching(ctx.db, o, "You started watching another headset.");
  }
  // Someone else already watching keeps their name on it; both see the same picture.
  const watchedBy = t.watch && t.watched_by ? t.watched_by : ctx.me;
  await ctx.db
    .from("net_xr_turns")
    .update({ watch: true, watch_until: isoIn(XR_LIMITS.watch), view_fetched_at: nowIso(), watch_end_reason: null, watched_by: watchedBy })
    .eq("id", t.id)
    .eq("status", "in_progress");
  return ok();
}

/** Accepts a result. `enrollmentId` gives it to another learner in the class ("Belongs to someone else"). */
export async function confirmTurn(orgId: string, classId: string, turnId: string, enrollmentId?: string | null): Promise<ActionResult> {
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
  // A finished job counts toward the course: the labs that name its module
  // are marked finished for that learner (learning.ts, creditHeadsetJob).
  // Best effort: the confirmation stands even if this doesn't save.
  if (t.done === true) {
    try {
      await creditHeadsetJob(orgId, classId, t.id);
    } catch (error) {
      console.warn(`[xr] confirmed job ${t.id} not counted toward the course: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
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
 * The learner: the headset agreement
 * ------------------------------------------------------------------------ */

/** The learner signs the headset agreement for their class (typing their name). */
export async function signXrAgreement(orgId: string, enrollmentId: string, signedName: string): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "member");
  if (!access || !xrEnabled(access.org)) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: e } = await db
    .from("net_enrollments")
    .select("id, member_id, cohort_id")
    .eq("id", enrollmentId)
    .eq("org_id", orgId)
    .eq("member_id", access.viewer.member.id)
    .maybeSingle();
  if (!e || !e.cohort_id) return NOT_ALLOWED;
  const name = String(signedName ?? "").trim().replace(/\s+/g, " ").slice(0, 120);
  if (name.length < 2) return fail("Type your full name to sign.");
  const { error } = await db.from("net_xr_agreements").upsert(
    { org_id: orgId, enrollment_id: e.id, member_id: e.member_id, version: XR_AGREEMENT_VERSION, signed_name: name, agreed_at: nowIso() },
    { onConflict: "enrollment_id,version", ignoreDuplicates: true }
  );
  if (error) return fail("That didn't save. Check your connection and try again.");
  return ok();
}

/* --------------------------------------------------------------------------
 * The org switch (Forever Forward staff)
 * ------------------------------------------------------------------------ */

/**
 * Switches XR practice on or off for an organization. Off: the Headsets tab
 * and page disappear, pairing is refused and the org's headsets are signed
 * out. Jobs, results and agreements already saved are kept.
 */
export async function setOrgXr(orgId: string, on: boolean): Promise<ActionResult> {
  if (!(await authorizeStaff())) return NOT_ALLOWED;
  if (typeof orgId !== "string" || !orgId) return fail("Organization not found.");
  const db = createAdminClient();
  const { data, error } = await db.from("net_orgs").update({ xr_enabled: !!on }).eq("id", orgId).select("id");
  if (error) {
    return fail(
      /xr_enabled/.test(error.message) ? "XR practice isn't set up in the database yet. Apply migration 026 first." : error.message
    );
  }
  if (!data || data.length === 0) return fail("Organization not found.");
  revalidatePath("/learning-network");
  return ok();
}
