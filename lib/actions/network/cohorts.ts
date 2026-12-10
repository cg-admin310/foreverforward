"use server";

// Classes (cohorts) inside an offering: the class itself, its learners, its
// sessions and attendance, and the class dashboard.
//
// Who can do what:
// - Org admins (and Forever Forward staff) run every class in their org.
// - The offering's instructor (net_offerings.instructor_id) runs every class
//   of that offering.
// - A class's own instructor runs that class and nothing else: an instructor
//   of class A never sees class B's learners, sessions or attendance.
// Every action checks this before it reads or writes anything about a class.

import { revalidatePath } from "next/cache";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { authorizeOrg, NOT_ALLOWED } from "@/lib/network/access";
import { findOrCreateMemberAccount } from "@/lib/network/accounts";
import { setLearnerStep } from "@/lib/actions/network/learning";
import { orgPath } from "@/lib/network/constants";
import { csvDocument, fetchIn, testPercent } from "@/lib/network/reporting";
import { ADULT_AGE, MIN_AGE, ageOn, requestGuardianConsent, siteOrigin } from "@/lib/network/safety";
import {
  CLASS_LIST_MAX,
  DEFAULT_TIMEZONE,
  EMAIL_RE,
  SCHEDULE_NOTE_MAX,
  STUCK_DAYS,
  STUCK_FAILED_FINALS,
  isAttendanceStatus,
  isCohortStatus,
  isPacing,
  isTimeZone,
  lockedChapterIds,
  newJoinCode,
  type AddOutcome,
  type AddRowResult,
  type AddToClassResult,
  type AttendanceMark,
  type AttendanceSheet,
  type ChapterState,
  type ClassDashboard,
  type ClassInput,
  type ClassListData,
  type ClassListEntry,
  type ClassSummary,
  type LearnerRow,
  type SessionInput,
  type SessionRow,
  type SessionStepsChapter,
  type TeacherOption,
  type WaitingReason,
} from "@/lib/network/cohorts";
import type { ActionResult, AttendanceStatus, NetCohort, OrgMemberStatus } from "@/lib/network/types";

/* --------------------------------------------------------------------------
 * Access
 * ------------------------------------------------------------------------ */

type TeachAccess = NonNullable<Awaited<ReturnType<typeof authorizeOrg>>>;

interface OfferingRow {
  id: string;
  org_id: string;
  course_id: string;
  instructor_id: string | null;
  price_cents: number;
}

interface ClassContext {
  access: TeachAccess;
  db: AdminClient;
  cohort: NetCohort;
  offering: OfferingRow;
  /** Runs every class of this offering (org admin, staff, or the offering's instructor). */
  leads: boolean;
  me: string;
}

async function offeringIn(db: AdminClient, orgId: string, offeringId: string): Promise<OfferingRow | null> {
  const { data } = await db
    .from("net_offerings")
    .select("id, org_id, course_id, instructor_id, price_cents")
    .eq("id", offeringId)
    .eq("org_id", orgId)
    .maybeSingle();
  return (data as OfferingRow | null) ?? null;
}

/** The class, if the signed-in person may run it. */
async function classContext(orgId: string, classId: string): Promise<ClassContext | null> {
  if (typeof classId !== "string" || !classId) return null;
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return null;
  const db = createAdminClient();
  const { data: cohort } = await db.from("net_cohorts").select("*").eq("id", classId).eq("org_id", orgId).maybeSingle();
  if (!cohort) return null;
  const offering = await offeringIn(db, orgId, (cohort as NetCohort).offering_id);
  if (!offering) return null;
  const me = access.viewer.member.id;
  const leads = access.isAdmin || offering.instructor_id === me;
  if (!leads && (cohort as NetCohort).instructor_id !== me) return null;
  return { access, db, cohort: cohort as NetCohort, offering, leads, me };
}

/** Active admins and instructors of the org: who can be given a class. */
async function teachersOf(db: AdminClient, orgId: string): Promise<TeacherOption[]> {
  const { data: rows } = await db
    .from("net_org_members")
    .select("member_id")
    .eq("org_id", orgId)
    .eq("status", "active")
    .in("role", ["admin", "instructor"]);
  const ids = ((rows ?? []) as { member_id: string }[]).map((r) => r.member_id);
  if (ids.length === 0) return [];
  const { data: members } = await db
    .from("members")
    .select("id, full_name, email, facilitator_trained_at")
    .in("id", ids);
  return ((members ?? []) as { id: string; full_name: string | null; email: string; facilitator_trained_at: string | null }[])
    .map((m) => ({ id: m.id, name: m.full_name || m.email, trained: !!m.facilitator_trained_at }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

/** May this person be named a class's instructor? */
async function canInstruct(db: AdminClient, access: TeachAccess, orgId: string, memberId: string): Promise<boolean> {
  if (memberId === access.viewer.member.id) return true; // the caller already has teach rights here
  const { data } = await db
    .from("net_org_members")
    .select("role, status")
    .eq("org_id", orgId)
    .eq("member_id", memberId)
    .maybeSingle();
  return !!data && data.status === "active" && (data.role === "admin" || data.role === "instructor");
}

async function nameMap(db: AdminClient, ids: (string | null | undefined)[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter((id): id is string => !!id))];
  if (unique.length === 0) return new Map();
  const { data } = await db.from("members").select("id, full_name, email").in("id", unique);
  return new Map(
    ((data ?? []) as { id: string; full_name: string | null; email: string }[]).map((m) => [m.id, m.full_name || m.email])
  );
}

function revalidateClass(slug: string) {
  revalidatePath(orgPath(slug), "layout");
}

/* --------------------------------------------------------------------------
 * Classes
 * ------------------------------------------------------------------------ */

/** The classes of one offering the caller can see, plus who can teach them. */
export async function listClasses(orgId: string, offeringId: string): Promise<ActionResult<ClassListData>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const offering = await offeringIn(db, orgId, offeringId);
  if (!offering) return { success: false, error: "That course isn't in your catalog." };
  const me = access.viewer.member.id;
  const leads = access.isAdmin || offering.instructor_id === me;

  let query = db.from("net_cohorts").select("*").eq("offering_id", offeringId).eq("org_id", orgId);
  if (!leads) query = query.eq("instructor_id", me);
  const [{ data: cohorts }, { data: course }, teachers] = await Promise.all([
    query.order("starts_on", { ascending: false, nullsFirst: true }).order("created_at", { ascending: false }),
    db.from("net_courses").select("id, title, game_mode").eq("id", offering.course_id).maybeSingle(),
    teachersOf(db, orgId),
  ]);
  const list = (cohorts ?? []) as NetCohort[];
  const ids = list.map((c) => c.id);
  const [{ data: enrolled }, { data: events }, names] = await Promise.all([
    ids.length ? db.from("net_enrollments").select("cohort_id").in("cohort_id", ids) : Promise.resolve({ data: [] }),
    ids.length ? db.from("net_events").select("cohort_id").in("cohort_id", ids) : Promise.resolve({ data: [] }),
    nameMap(db, list.map((c) => c.instructor_id)),
  ]);
  const tally = (rows: unknown) => {
    const map = new Map<string, number>();
    for (const r of (rows ?? []) as { cohort_id: string }[]) map.set(r.cohort_id, (map.get(r.cohort_id) ?? 0) + 1);
    return map;
  };
  const learners = tally(enrolled);
  const sessions = tally(events);

  const classes: ClassSummary[] = list.map((c) => ({
    id: c.id,
    name: c.name,
    startsOn: c.starts_on,
    endsOn: c.ends_on,
    instructorId: c.instructor_id,
    instructorName: c.instructor_id ? names.get(c.instructor_id) ?? null : null,
    learnerCount: learners.get(c.id) ?? 0,
    sessionCount: sessions.get(c.id) ?? 0,
    status: c.status,
    joinCode: c.join_code,
  }));
  return {
    success: true,
    data: {
      offeringId,
      courseId: offering.course_id,
      courseTitle: (course?.title as string | undefined) ?? "Course",
      classes,
      teachers,
      canAssignInstructor: leads,
      me,
      gameMode: !!course?.game_mode,
    },
  };
}

/** How many classes of each offering the caller can see, for the Courses page. */
export async function countClasses(orgId: string): Promise<ActionResult<Record<string, number>>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const me = access.viewer.member.id;
  const [{ data: cohorts }, { data: offerings }] = await Promise.all([
    db.from("net_cohorts").select("offering_id, instructor_id").eq("org_id", orgId),
    db.from("net_offerings").select("id, instructor_id").eq("org_id", orgId),
  ]);
  const leadOf = new Set(
    ((offerings ?? []) as { id: string; instructor_id: string | null }[])
      .filter((o) => access.isAdmin || o.instructor_id === me)
      .map((o) => o.id)
  );
  const out: Record<string, number> = {};
  for (const c of (cohorts ?? []) as { offering_id: string; instructor_id: string | null }[]) {
    if (!leadOf.has(c.offering_id) && c.instructor_id !== me) continue;
    out[c.offering_id] = (out[c.offering_id] ?? 0) + 1;
  }
  return { success: true, data: out };
}

const DAY_RE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Saves the "listed" switch on its own, so a class still saves on a database
 * that doesn't have the column yet (migration 026). Returns an error message
 * only when the switch was turned on and couldn't be saved.
 */
async function saveListed(db: AdminClient, orgId: string, classId: string, listed: boolean | undefined): Promise<string | null> {
  if (listed === undefined) return null;
  const { error } = await db.from("net_cohorts").update({ listed }).eq("id", classId).eq("org_id", orgId);
  if (!error) return null;
  const missingColumn = error.code === "42703" || error.code === "PGRST204" || /listed/i.test(error.message);
  if (missingColumn && !listed) return null;
  return missingColumn
    ? "The class saved, but listing classes publicly isn't switched on yet. Ask Forever Forward to finish the setup."
    : error.message;
}

async function uniqueCodeWrite(
  write: (code: string) => Promise<{ error: { code?: string; message: string } | null }>
): Promise<{ code?: string; error?: string }> {
  for (let i = 0; i < 8; i++) {
    const code = newJoinCode(i < 6 ? 4 : 5);
    const { error } = await write(code);
    if (!error) return { code };
    const clash = error.code === "23505" && /join_code/i.test(error.message);
    if (!clash) return { error: error.message };
  }
  return { error: "Could not make a join code. Try again." };
}

/** Creates a class (input.offeringId, no id) or updates one (input.id). */
export async function saveClass(orgId: string, input: ClassInput): Promise<ActionResult<{ id: string; joinCode: string | null }>> {
  const name = (input.name ?? "").trim();
  if (name.length < 2) return { success: false, error: "Give the class a name." };
  const startsOn = input.startsOn || null;
  const endsOn = input.endsOn || null;
  if ((startsOn && !DAY_RE.test(startsOn)) || (endsOn && !DAY_RE.test(endsOn))) {
    return { success: false, error: "Pick the dates from the calendar." };
  }
  if (startsOn && endsOn && endsOn < startsOn) return { success: false, error: "The end date has to be on or after the start." };
  const timezone = (input.timezone ?? "").trim() || DEFAULT_TIMEZONE;
  if (!isTimeZone(timezone)) return { success: false, error: "Pick a time zone." };
  const scheduleNote = (input.scheduleNote ?? "").trim();
  if (scheduleNote.length > SCHEDULE_NOTE_MAX) {
    return { success: false, error: `Keep the schedule note under ${SCHEDULE_NOTE_MAX} characters.` };
  }
  if (!isPacing(input.pacing)) return { success: false, error: "Choose how chapters open." };
  if (!isCohortStatus(input.status)) return { success: false, error: "Choose the class's status." };

  const fields = {
    name: name.slice(0, 80),
    starts_on: startsOn,
    ends_on: endsOn,
    timezone,
    schedule_note: scheduleNote || null,
    pacing: input.pacing,
    show_leaderboard: input.showLeaderboard !== false,
    status: input.status,
  };

  if (input.id) {
    const ctx = await classContext(orgId, input.id);
    if (!ctx) return NOT_ALLOWED;
    // Only someone who leads the course can hand a class to another instructor.
    const instructorId = ctx.leads ? input.instructorId || null : ctx.cohort.instructor_id;
    if (instructorId !== ctx.cohort.instructor_id) {
      if (instructorId && !(await canInstruct(ctx.db, ctx.access, orgId, instructorId))) {
        return { success: false, error: "The instructor has to be an admin or instructor of your organization." };
      }
    }
    const { error } = await ctx.db
      .from("net_cohorts")
      .update({ ...fields, instructor_id: instructorId })
      .eq("id", ctx.cohort.id)
      .eq("org_id", orgId);
    if (error) return { success: false, error: error.message };
    const listedError = await saveListed(ctx.db, orgId, ctx.cohort.id, input.listed);
    revalidateClass(ctx.access.org.slug);
    revalidatePath("/network");
    if (listedError) return { success: false, error: listedError };
    return { success: true, data: { id: ctx.cohort.id, joinCode: ctx.cohort.join_code } };
  }

  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  if (!input.offeringId) return { success: false, error: "Pick the course this class is for." };
  const db = createAdminClient();
  const offering = await offeringIn(db, orgId, input.offeringId);
  if (!offering) return { success: false, error: "That course isn't in your catalog." };
  const me = access.viewer.member.id;
  const leads = access.isAdmin || offering.instructor_id === me;
  // Instructors who don't lead the course can start a class of their own.
  const instructorId = leads ? input.instructorId || null : me;
  if (instructorId && !(await canInstruct(db, access, orgId, instructorId))) {
    return { success: false, error: "The instructor has to be an admin or instructor of your organization." };
  }
  const { data: course } = await db.from("net_courses").select("version").eq("id", offering.course_id).maybeSingle();

  let createdId = "";
  const made = await uniqueCodeWrite(async (code) => {
    const { data, error } = await db
      .from("net_cohorts")
      .insert({
        ...fields,
        offering_id: offering.id,
        org_id: orgId,
        instructor_id: instructorId,
        join_code: code,
        course_version: (course?.version as string | null | undefined) ?? null,
      })
      .select("id")
      .single();
    if (data) createdId = data.id as string;
    return { error };
  });
  if (made.error || !createdId) return { success: false, error: made.error ?? "Could not create the class." };
  const listedError = await saveListed(db, orgId, createdId, input.listed);
  revalidateClass(access.org.slug);
  revalidatePath("/network");
  if (listedError) return { success: false, error: listedError };
  return { success: true, data: { id: createdId, joinCode: made.code ?? null } };
}

/** Marks a class closed. Its learners keep their progress and stay enrolled. */
export async function closeClass(orgId: string, classId: string): Promise<ActionResult> {
  const ctx = await classContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const { error } = await ctx.db.from("net_cohorts").update({ status: "closed" }).eq("id", classId).eq("org_id", orgId);
  if (error) return { success: false, error: error.message };
  revalidateClass(ctx.access.org.slug);
  return { success: true };
}

/** A fresh join code; the old one stops working. */
export async function regenerateJoinCode(orgId: string, classId: string): Promise<ActionResult<{ joinCode: string }>> {
  const ctx = await classContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const made = await uniqueCodeWrite(async (code) => {
    const { error } = await ctx.db.from("net_cohorts").update({ join_code: code }).eq("id", classId).eq("org_id", orgId);
    return { error };
  });
  if (made.error || !made.code) return { success: false, error: made.error ?? "Could not make a new code." };
  revalidateClass(ctx.access.org.slug);
  return { success: true, data: { joinCode: made.code } };
}

/* --------------------------------------------------------------------------
 * Learners
 * ------------------------------------------------------------------------ */

const OUTCOMES: AddOutcome[] = ["added", "moved", "invited", "link", "waiting", "already", "skipped"];

/**
 * Adds a pasted or uploaded class list. For each person: find or create their
 * account (new people get an invite email, or a one-time link when it can't
 * be sent), make sure they can be a member under the youth-safety rules, and
 * enroll them in the offering in this class (or move their self-paced
 * enrollment into it).
 */
export async function addToClass(
  orgId: string,
  classId: string,
  rows: ClassListEntry[]
): Promise<ActionResult<AddToClassResult>> {
  const ctx = await classContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  if (ctx.cohort.status === "closed") return { success: false, error: "This class is closed. Reopen it to add people." };
  if (!Array.isArray(rows) || rows.length === 0) return { success: false, error: "Add at least one name and email." };
  if (rows.length > CLASS_LIST_MAX * 3) return { success: false, error: `Add up to ${CLASS_LIST_MAX} people at a time.` };

  const results: AddRowResult[] = [];
  const todo: ClassListEntry[] = [];
  const seen = new Set<string>();
  for (const raw of rows) {
    const fullName = String(raw?.fullName ?? "").replace(/\s+/g, " ").trim().slice(0, 120);
    const email = String(raw?.email ?? "").trim().toLowerCase();
    if (!email && !fullName) continue;
    if (!EMAIL_RE.test(email)) {
      results.push({ fullName, email, outcome: "skipped", note: "That email address doesn't look right." });
    } else if (seen.has(email)) {
      results.push({ fullName, email, outcome: "skipped", note: "Listed twice. Added once." });
    } else {
      seen.add(email);
      todo.push({ fullName, email });
    }
  }
  if (todo.length > CLASS_LIST_MAX) {
    return { success: false, error: `That's ${todo.length} people. Add up to ${CLASS_LIST_MAX} at a time, then add the rest.` };
  }

  const { db, access, offering } = ctx;
  const org = access.org;
  const inviteRedirect = `${await siteOrigin()}${orgPath(org.slug, "reset-password")}`;
  // Learners never pay at a partner's class: whoever runs the class (admin or
  // instructor) adds them with full access, even when the course has a price.
  const enrollAccess = "active" as const;

  const { data: otherClasses } = await db.from("net_cohorts").select("id, name").eq("offering_id", offering.id);
  const classNames = new Map(((otherClasses ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]));

  for (const { fullName, email } of todo) {
    const base = { fullName, email };
    try {
      const { data: existing } = await db
        .from("members")
        .select("id, full_name, date_of_birth, guardian_name, guardian_email")
        .eq("email", email)
        .maybeSingle();

      // Their place in this course first, so nothing is changed for someone we're going to skip.
      let enrollment: { id: string; cohort_id: string | null } | null = null;
      if (existing) {
        const { data: e } = await db
          .from("net_enrollments")
          .select("id, cohort_id")
          .eq("offering_id", offering.id)
          .eq("member_id", existing.id)
          .maybeSingle();
        enrollment = (e as { id: string; cohort_id: string | null } | null) ?? null;
        if (enrollment?.cohort_id === classId) {
          results.push({ ...base, outcome: "already", note: "Already in this class." });
          continue;
        }
        if (enrollment?.cohort_id) {
          const other = classNames.get(enrollment.cohort_id) ?? "another class";
          results.push({ ...base, outcome: "skipped", note: `Already in ${other}. Remove them there first.` });
          continue;
        }
      }

      let memberId: string;
      let outcome: AddOutcome | null = null;
      let note = "";
      let inviteLink: string | undefined;

      if (!existing) {
        // New to the network: an invite to set a password. Their date of
        // birth isn't known yet, so they join the org (and are age-checked)
        // when they first sign in.
        const account = await findOrCreateMemberAccount(db, {
          email,
          fullName: fullName || undefined,
          inviteRedirect,
        });
        if (!account.memberId) {
          results.push({ ...base, outcome: "skipped", note: account.error ?? "Could not create their account." });
          continue;
        }
        memberId = account.memberId;
        if (account.created) {
          if (account.inviteLink) {
            outcome = "link";
            inviteLink = account.inviteLink;
            note = "We couldn't email their invite. Send them this one-time link.";
          } else {
            outcome = "invited";
            note = "Invite emailed. They're in the class once they set a password and join.";
          }
        }
      } else {
        memberId = existing.id as string;
      }

      if (!outcome) {
        const { data: staff } = await db.from("users").select("id, is_active").eq("id", memberId).maybeSingle();
        const isStaff = !!staff && staff.is_active !== false;
        const { data: membership } = await db
          .from("net_org_members")
          .select("id, status")
          .eq("org_id", orgId)
          .eq("member_id", memberId)
          .maybeSingle();
        const standing = (membership?.status as OrgMemberStatus | undefined) ?? null;

        if (isStaff || standing === "active") {
          // Nothing to change.
        } else if (standing === "disabled") {
          results.push({ ...base, outcome: "skipped", note: "Their membership is turned off. Turn it back on under Members first." });
          continue;
        } else if (standing === "pending") {
          outcome = "waiting";
          note = "Added. They're still waiting for approval or a guardian's OK before they can sign in.";
        } else {
          const dob = (existing?.date_of_birth as string | null | undefined) ?? null;
          const age = dob ? ageOn(dob) : null;
          if (age === null) {
            outcome = "waiting";
            note = "Added. They have an account but haven't joined your site yet. Ask them to sign in there.";
          } else if (age < MIN_AGE) {
            results.push({ ...base, outcome: "skipped", note: `Under ${MIN_AGE}, so they can't have an account.` });
            continue;
          } else if (age < ADULT_AGE) {
            if (!org.serves_minors) {
              results.push({ ...base, outcome: "skipped", note: "Under 18, and your organization isn't set up for teens." });
              continue;
            }
            const guardianName = ((existing?.guardian_name as string | null) ?? "").trim();
            const guardianEmail = ((existing?.guardian_email as string | null) ?? "").trim().toLowerCase();
            if (guardianName.length < 2 || !EMAIL_RE.test(guardianEmail)) {
              outcome = "waiting";
              note = "Added. Under 18: they'll be asked for a parent or guardian's email when they sign in.";
            } else {
              const { data: consent } = await db
                .from("net_guardian_consents")
                .select("status")
                .eq("org_id", orgId)
                .eq("member_id", memberId)
                .maybeSingle();
              const confirmed = consent?.status === "confirmed";
              const { error } = await db
                .from("net_org_members")
                .insert({ org_id: orgId, member_id: memberId, role: "member", status: confirmed ? "active" : "pending" });
              if (error) {
                results.push({ ...base, outcome: "skipped", note: error.message });
                continue;
              }
              if (!confirmed) {
                const sent = await requestGuardianConsent(db, {
                  orgId,
                  orgName: org.name,
                  memberId,
                  memberName: (existing?.full_name as string | null) || fullName || "Your teen",
                  guardianName,
                  guardianEmail,
                });
                outcome = "waiting";
                note = sent.emailed
                  ? "Added. Under 18: we emailed their parent or guardian, and they're in once the guardian agrees."
                  : "Added. Under 18: we couldn't email their guardian. Record a signed consent form under Members.";
              }
            }
          } else {
            const { error } = await db
              .from("net_org_members")
              .insert({ org_id: orgId, member_id: memberId, role: "member", status: "active" });
            if (error) {
              results.push({ ...base, outcome: "skipped", note: error.message });
              continue;
            }
          }
        }
      }

      if (enrollment) {
        const { error } = await db
          .from("net_enrollments")
          .update({ cohort_id: classId, access: enrollAccess })
          .eq("id", enrollment.id)
          .is("cohort_id", null);
        if (error) {
          results.push({ ...base, outcome: "skipped", note: error.message });
          continue;
        }
        results.push({
          ...base,
          outcome: outcome ?? "moved",
          note: outcome ? note : "Moved from self-paced into this class. Their progress is kept.",
          inviteLink,
        });
      } else {
        const { error } = await db.from("net_enrollments").insert({
          offering_id: offering.id,
          org_id: orgId,
          member_id: memberId,
          access: enrollAccess,
          cohort_id: classId,
        });
        if (error) {
          results.push({ ...base, outcome: "skipped", note: error.message });
          continue;
        }
        results.push({
          ...base,
          outcome: outcome ?? "added",
          note: outcome ? note : "Added.",
          inviteLink,
        });
      }
    } catch {
      results.push({ ...base, outcome: "skipped", note: "Something went wrong with this one. Try them again." });
    }
  }

  const counts = Object.fromEntries(OUTCOMES.map((o) => [o, 0])) as Record<AddOutcome, number>;
  for (const r of results) counts[r.outcome] += 1;
  const links = results.filter((r) => r.inviteLink);
  const linksCsv = links.length
    ? csvDocument(
        ["Name", "Email", "Invite link"],
        links.map((r) => [r.fullName, r.email, r.inviteLink ?? ""])
      )
    : null;

  revalidateClass(org.slug);
  return { success: true, data: { rows: results, counts, linksCsv } };
}

/** Takes a learner out of the class. Their enrollment goes back to self-paced; progress is kept. */
export async function removeFromClass(orgId: string, classId: string, enrollmentId: string): Promise<ActionResult> {
  const ctx = await classContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const { data, error } = await ctx.db
    .from("net_enrollments")
    .update({ cohort_id: null })
    .eq("id", enrollmentId)
    .eq("org_id", orgId)
    .eq("cohort_id", classId)
    .select("id");
  if (error) return { success: false, error: error.message };
  if (!data || data.length === 0) return { success: false, error: "They aren't in this class." };
  revalidateClass(ctx.access.org.slug);
  return { success: true };
}

/* --------------------------------------------------------------------------
 * Sessions
 * ------------------------------------------------------------------------ */

const MAX_SESSION_MINUTES = 600;

type SessionRowInsert = {
  org_id: string;
  offering_id: string;
  cohort_id: string;
  title: string;
  description: string | null;
  location: string | null;
  starts_at: string;
  ends_at: string | null;
  module_ids: string[];
  contact_minutes: number | null;
};

async function chapterMinutes(db: AdminClient, courseId: string): Promise<Map<string, number | null>> {
  const { data } = await db.from("net_course_modules").select("id, led_minutes").eq("course_id", courseId);
  return new Map(((data ?? []) as { id: string; led_minutes: number | null }[]).map((m) => [m.id, m.led_minutes]));
}

function cleanSession(
  ctx: ClassContext,
  chapters: Map<string, number | null>,
  input: SessionInput
): { row: SessionRowInsert } | { error: string } {
  const title = (input?.title ?? "").trim();
  if (title.length < 2) return { error: "Give the session a name." };
  const starts = new Date(input.startsAt);
  if (!input.startsAt || Number.isNaN(starts.getTime())) return { error: "Pick a date and start time." };
  const ends = input.endsAt ? new Date(input.endsAt) : null;
  if (ends && (Number.isNaN(ends.getTime()) || ends < starts)) return { error: "The end time has to be after the start." };
  const moduleIds = [...new Set(Array.isArray(input.moduleIds) ? input.moduleIds : [])].filter(
    (id): id is string => typeof id === "string" && chapters.has(id)
  );
  let contact: number | null = null;
  if (typeof input.contactMinutes === "number" && Number.isFinite(input.contactMinutes)) {
    contact = Math.max(0, Math.min(MAX_SESSION_MINUTES, Math.round(input.contactMinutes)));
  } else if (ends) {
    contact = Math.min(MAX_SESSION_MINUTES, Math.round((ends.getTime() - starts.getTime()) / 60000));
  } else {
    // No end time and no minutes: the chapters' suggested session length.
    const sum = moduleIds.reduce((total, id) => total + (chapters.get(id) ?? 0), 0);
    contact = sum > 0 ? Math.min(MAX_SESSION_MINUTES, sum) : null;
  }
  if (contact === null) {
    return { error: "Add an end time or the minutes to credit, so attending counts toward their hours." };
  }
  return {
    row: {
      org_id: ctx.cohort.org_id,
      offering_id: ctx.cohort.offering_id,
      cohort_id: ctx.cohort.id,
      title: title.slice(0, 160),
      description: (input.description ?? "").trim().slice(0, 2000) || null,
      location: (input.location ?? "").trim().slice(0, 200) || null,
      starts_at: starts.toISOString(),
      ends_at: ends ? ends.toISOString() : null,
      module_ids: moduleIds,
      contact_minutes: contact,
    },
  };
}

/**
 * After a session's length changes, the minutes credited on its attendance
 * marks follow it: present gets the new length, late keeps what was entered
 * (cut to the new length), and a late mark that had the whole old length gets
 * the whole new one. Returns an error message, or null.
 */
async function recreditSession(
  db: AdminClient,
  eventId: string,
  oldFull: number | null,
  full: number | null
): Promise<string | null> {
  const { data: marks, error } = await db
    .from("net_attendance")
    .select("enrollment_id, status, minutes")
    .eq("event_id", eventId);
  if (error) return error.message;
  const list = (marks ?? []) as { enrollment_id: string; status: AttendanceStatus; minutes: number | null }[];
  if (list.length === 0) return null;
  const length = Math.max(0, full ?? 0);
  const changes: { enrollment_id: string; minutes: number }[] = [];
  for (const m of list) {
    let minutes: number;
    if (m.status === "absent" || m.status === "excused") minutes = 0;
    else if (m.status === "present") minutes = length;
    else if (m.minutes === null || (oldFull !== null && m.minutes === oldFull)) minutes = length;
    else minutes = Math.min(m.minutes, length || MAX_SESSION_MINUTES);
    if (minutes !== m.minutes) changes.push({ enrollment_id: m.enrollment_id, minutes });
  }
  for (const c of changes) {
    const { error: e } = await db
      .from("net_attendance")
      .update({ minutes: c.minutes })
      .eq("event_id", eventId)
      .eq("enrollment_id", c.enrollment_id);
    if (e) return e.message;
  }
  return null;
}

/** Adds or changes one session of a class. */
export async function saveSession(orgId: string, classId: string, input: SessionInput): Promise<ActionResult<{ id: string }>> {
  const ctx = await classContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const chapters = await chapterMinutes(ctx.db, ctx.offering.course_id);
  const clean = cleanSession(ctx, chapters, input);
  if ("error" in clean) return { success: false, error: clean.error };
  if (input.id) {
    const { data: was } = await ctx.db
      .from("net_events")
      .select("contact_minutes")
      .eq("id", input.id)
      .eq("org_id", orgId)
      .eq("cohort_id", classId)
      .maybeSingle();
    const { data, error } = await ctx.db
      .from("net_events")
      .update(clean.row)
      .eq("id", input.id)
      .eq("org_id", orgId)
      .eq("cohort_id", classId)
      .select("id");
    if (error) return { success: false, error: error.message };
    if (!data || data.length === 0) return { success: false, error: "That session is gone." };
    const recount = await recreditSession(
      ctx.db,
      input.id,
      (was?.contact_minutes as number | null | undefined) ?? null,
      clean.row.contact_minutes
    );
    if (recount) return { success: false, error: `The session saved, but its attendance hours didn't update: ${recount}` };
    revalidateClass(ctx.access.org.slug);
    return { success: true, data: { id: input.id } };
  }
  const { data, error } = await ctx.db
    .from("net_events")
    .insert({ ...clean.row, created_by: ctx.me })
    .select("id")
    .single();
  if (error || !data) return { success: false, error: error?.message ?? "Could not save the session." };
  revalidateClass(ctx.access.org.slug);
  return { success: true, data: { id: data.id as string } };
}

/** Adds several new sessions at once (the "Plan sessions" helper). */
export async function saveSessions(orgId: string, classId: string, inputs: SessionInput[]): Promise<ActionResult<{ count: number }>> {
  const ctx = await classContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  if (!Array.isArray(inputs) || inputs.length === 0) return { success: false, error: "There are no sessions to add." };
  if (inputs.length > 60) return { success: false, error: "Add up to 60 sessions at a time." };
  const chapters = await chapterMinutes(ctx.db, ctx.offering.course_id);
  const rows: SessionRowInsert[] = [];
  for (const [i, input] of inputs.entries()) {
    const clean = cleanSession(ctx, chapters, input);
    if ("error" in clean) return { success: false, error: `Session ${i + 1}: ${clean.error}` };
    rows.push(clean.row);
  }
  const { error } = await ctx.db.from("net_events").insert(rows.map((r) => ({ ...r, created_by: ctx.me })));
  if (error) return { success: false, error: error.message };
  revalidateClass(ctx.access.org.slug);
  return { success: true, data: { count: rows.length } };
}

/** Removes a session and its attendance marks. */
export async function deleteSession(orgId: string, sessionId: string): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: event } = await db.from("net_events").select("id, cohort_id").eq("id", sessionId).eq("org_id", orgId).maybeSingle();
  if (!event?.cohort_id) return { success: false, error: "That session is gone." };
  const ctx = await classContext(orgId, event.cohort_id as string);
  if (!ctx) return NOT_ALLOWED;
  const { error } = await ctx.db.from("net_events").delete().eq("id", sessionId).eq("org_id", orgId).eq("cohort_id", ctx.cohort.id);
  if (error) return { success: false, error: error.message };
  revalidateClass(ctx.access.org.slug);
  return { success: true };
}

/* --------------------------------------------------------------------------
 * Attendance
 * ------------------------------------------------------------------------ */

async function sessionContext(orgId: string, sessionId: string) {
  if (typeof sessionId !== "string" || !sessionId) return null;
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return null;
  const db = createAdminClient();
  const { data: event } = await db.from("net_events").select("*").eq("id", sessionId).eq("org_id", orgId).maybeSingle();
  if (!event?.cohort_id) return null;
  const ctx = await classContext(orgId, event.cohort_id as string);
  if (!ctx) return null;
  return { ctx, event: event as EventRecord };
}

interface EventRecord {
  id: string;
  title: string;
  starts_at: string;
  ends_at: string | null;
  location: string | null;
  description: string | null;
  module_ids: string[] | null;
  contact_minutes: number | null;
  cohort_id: string;
}

function sessionRowOf(e: EventRecord, marks: { status: AttendanceStatus }[]): SessionRow {
  return {
    id: e.id,
    title: e.title,
    startsAt: e.starts_at,
    endsAt: e.ends_at,
    location: e.location,
    description: e.description,
    moduleIds: Array.isArray(e.module_ids) ? e.module_ids : [],
    contactMinutes: e.contact_minutes,
    marked: marks.length,
    present: marks.filter((m) => m.status === "present" || m.status === "late").length,
  };
}

/**
 * Marks who came to a session. Present credits the session's contact minutes
 * (unless minutes are given); late credits the minutes given; excused and
 * absent credit none.
 */
export async function markAttendance(
  orgId: string,
  sessionId: string,
  rows: AttendanceMark[]
): Promise<ActionResult<{ count: number }>> {
  const found = await sessionContext(orgId, sessionId);
  if (!found) return NOT_ALLOWED;
  const { ctx, event } = found;
  if (!Array.isArray(rows) || rows.length === 0) return { success: true, data: { count: 0 } };
  if (rows.length > 500) return { success: false, error: "Too many at once." };
  for (const r of rows) {
    if (!isAttendanceStatus(r?.status)) return { success: false, error: "Pick present, late, excused or absent." };
    if (typeof r.enrollmentId !== "string" || !r.enrollmentId) return { success: false, error: "Pick a learner." };
  }
  const ids = [...new Set(rows.map((r) => r.enrollmentId).filter((id): id is string => typeof id === "string"))];
  const { data: inClass } = await ctx.db
    .from("net_enrollments")
    .select("id")
    .eq("cohort_id", ctx.cohort.id)
    .in("id", ids.length ? ids : ["00000000-0000-0000-0000-000000000000"]);
  const allowed = new Set(((inClass ?? []) as { id: string }[]).map((e) => e.id));
  if (ids.some((id) => !allowed.has(id))) return { success: false, error: "Some of those learners aren't in this class." };

  // Older sessions may have no minutes saved: fall back to their length.
  const full =
    event.contact_minutes ??
    (event.ends_at
      ? Math.max(0, Math.min(MAX_SESSION_MINUTES, Math.round((new Date(event.ends_at).getTime() - new Date(event.starts_at).getTime()) / 60000)))
      : null);
  const now = new Date().toISOString();
  const latest = new Map<string, AttendanceMark>();
  for (const r of rows) latest.set(r.enrollmentId, r);
  const upserts = [...latest.values()].map((r) => {
    let minutes: number;
    if (r.status === "absent" || r.status === "excused") minutes = 0;
    else if (typeof r.minutes === "number" && Number.isFinite(r.minutes)) {
      minutes = Math.max(0, Math.min(full && full > 0 ? full : MAX_SESSION_MINUTES, Math.round(r.minutes)));
    } else minutes = Math.max(0, full ?? 0);
    return {
      event_id: event.id,
      enrollment_id: r.enrollmentId,
      status: r.status,
      minutes,
      marked_by: ctx.me,
      marked_at: now,
    };
  });
  const { error } = await ctx.db.from("net_attendance").upsert(upserts, { onConflict: "event_id,enrollment_id" });
  if (error) return { success: false, error: error.message };
  return { success: true, data: { count: upserts.length } };
}

/** One session's attendance sheet: every learner in the class with their mark, if any. */
export async function getAttendance(orgId: string, sessionId: string): Promise<ActionResult<AttendanceSheet>> {
  const found = await sessionContext(orgId, sessionId);
  if (!found) return NOT_ALLOWED;
  const { ctx, event } = found;
  const [{ data: enrollments }, { data: marks }] = await Promise.all([
    ctx.db.from("net_enrollments").select("id, member_id").eq("cohort_id", ctx.cohort.id),
    ctx.db.from("net_attendance").select("enrollment_id, status, minutes").eq("event_id", event.id),
  ]);
  const list = (enrollments ?? []) as { id: string; member_id: string }[];
  const names = await nameMap(ctx.db, list.map((e) => e.member_id));
  const markOf = new Map(
    ((marks ?? []) as { enrollment_id: string; status: AttendanceStatus; minutes: number | null }[]).map((m) => [m.enrollment_id, m])
  );
  return {
    success: true,
    data: {
      session: sessionRowOf(event, [...markOf.values()]),
      timezone: ctx.cohort.timezone || DEFAULT_TIMEZONE,
      learners: list
        .map((e) => ({
          enrollmentId: e.id,
          name: names.get(e.member_id) ?? "Learner",
          status: markOf.get(e.id)?.status ?? null,
          minutes: markOf.get(e.id)?.minutes ?? null,
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
    },
  };
}

/* --------------------------------------------------------------------------
 * Class dashboard
 * ------------------------------------------------------------------------ */

interface EnrollmentRecord {
  id: string;
  member_id: string;
  access: "active" | "awaiting_payment";
  status: "in_progress" | "completed";
  percent: number;
  completed_item_ids: unknown;
  last_activity_at: string | null;
  completed_at: string | null;
  created_at: string;
}

interface AttemptRecord {
  enrollment_id: string;
  kind: "pretest" | "posttest" | "final";
  score: number;
  total: number;
  passed: boolean;
  seconds: number | null;
  created_at: string;
}

const pct = (a: { score: number; total: number } | undefined) => {
  if (!a) return null;
  const p = testPercent(a);
  return p === null ? null : Math.round(p);
};

/**
 * Why each learner who can't get in yet is waiting. Reads their sign-in
 * record only for people with no membership, to tell an unopened invite from
 * someone who signed in but hasn't finished joining.
 */
async function waitingReasons(
  db: AdminClient,
  orgId: string,
  memberIds: string[],
  standing: Map<string, OrgMemberStatus>
): Promise<Map<string, { reason: WaitingReason; neverSignedIn: boolean }>> {
  const out = new Map<string, { reason: WaitingReason; neverSignedIn: boolean }>();
  if (memberIds.length === 0) return out;
  const consents = await fetchIn<{ member_id: string; status: "waiting" | "confirmed" | "declined" }>(memberIds, (chunk, from, to) =>
    db.from("net_guardian_consents").select("member_id, status").eq("org_id", orgId).in("member_id", chunk).order("member_id").range(from, to)
  );
  const consentOf = new Map(consents.map((c) => [c.member_id, c.status]));
  const noMembership = memberIds.filter((id) => !standing.has(id)).slice(0, 100);
  const signIns = new Map<string, boolean>();
  await Promise.all(
    noMembership.map(async (id) => {
      const { data } = await db.auth.admin.getUserById(id);
      signIns.set(id, !!data?.user?.last_sign_in_at);
    })
  );
  for (const id of memberIds) {
    const status = standing.get(id);
    const consent = consentOf.get(id);
    const neverSignedIn = !status && signIns.get(id) === false;
    let reason: WaitingReason;
    if (status === "disabled") reason = "off";
    else if (status === "pending" && consent === "declined") reason = "guardian_declined";
    else if (status === "pending" && consent && consent !== "confirmed") reason = "guardian";
    else if (status === "pending") reason = "approval";
    else reason = neverSignedIn ? "invite" : "details";
    out.set(id, { reason, neverSignedIn });
  }
  return out;
}

/**
 * Everything the class page shows. Progress, tests, attendance and time only:
 * never journal text, reflections or demographics.
 */
export async function getClassDashboard(orgId: string, classId: string): Promise<ActionResult<ClassDashboard>> {
  const ctx = await classContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const { db, cohort, offering } = ctx;

  const [{ data: course }, { data: modules }, { data: items }, { data: questions }, { data: events }, { data: enrollments }, teachers, { data: mine }] =
    await Promise.all([
      db.from("net_courses").select("id, title, version, game_mode").eq("id", offering.course_id).maybeSingle(),
      db.from("net_course_modules").select("id, title, position, led_minutes").eq("course_id", offering.course_id).order("position"),
      db.from("net_course_items").select("id, module_id, kind").eq("course_id", offering.course_id),
      db.from("net_questions").select("kind").eq("course_id", offering.course_id).in("kind", ["pretest", "posttest", "final"]),
      db.from("net_events").select("*").eq("cohort_id", classId).eq("org_id", orgId).order("starts_at"),
      db
        .from("net_enrollments")
        .select("id, member_id, access, status, percent, completed_item_ids, last_activity_at, completed_at, created_at")
        .eq("cohort_id", classId)
        .eq("org_id", orgId)
        .order("created_at"),
      ctx.leads ? teachersOf(db, orgId) : Promise.resolve([] as TeacherOption[]),
      db.from("net_enrollments").select("id").eq("offering_id", offering.id).eq("member_id", ctx.me).maybeSingle(),
    ]);
  if (!course) return { success: false, error: "Course not found." };

  const chapters = ((modules ?? []) as { id: string; title: string; led_minutes: number | null }[]).map((m) => ({
    id: m.id,
    title: m.title,
    ledMinutes: m.led_minutes,
  }));
  const kinds = new Set(((questions ?? []) as { kind: string }[]).map((q) => q.kind));
  const stepsByChapter = new Map<string, string[]>();
  for (const it of (items ?? []) as { id: string; module_id: string | null; kind: string }[]) {
    if (it.kind === "sponsor" || !it.module_id) continue;
    stepsByChapter.set(it.module_id, [...(stepsByChapter.get(it.module_id) ?? []), it.id]);
  }
  const sessionEvents = (events ?? []) as EventRecord[];
  const locked = lockedChapterIds(cohort.pacing, sessionEvents);
  const list = (enrollments ?? []) as EnrollmentRecord[];
  const enrollmentIds = list.map((e) => e.id);
  const memberIds = list.map((e) => e.member_id);

  const [members, memberships, staff, completions, attempts, marks] = await Promise.all([
    fetchIn<{ id: string; full_name: string | null; email: string }>(memberIds, (chunk, from, to) =>
      db.from("members").select("id, full_name, email").in("id", chunk).order("id").range(from, to)
    ),
    fetchIn<{ member_id: string; status: OrgMemberStatus }>(memberIds, (chunk, from, to) =>
      db.from("net_org_members").select("member_id, status").eq("org_id", orgId).in("member_id", chunk).order("member_id").range(from, to)
    ),
    fetchIn<{ id: string; is_active: boolean | null }>(memberIds, (chunk, from, to) =>
      db.from("users").select("id, is_active").in("id", chunk).order("id").range(from, to)
    ),
    fetchIn<{ enrollment_id: string; item_id: string; seconds: number | null }>(enrollmentIds, (chunk, from, to) =>
      db.from("net_item_completions").select("enrollment_id, item_id, seconds").in("enrollment_id", chunk).order("id").range(from, to)
    ),
    fetchIn<AttemptRecord>(enrollmentIds, (chunk, from, to) =>
      db
        .from("net_attempts")
        .select("enrollment_id, kind, score, total, passed, seconds, created_at")
        .in("enrollment_id", chunk)
        .in("kind", ["pretest", "posttest", "final"])
        .order("created_at")
        .order("id")
        .range(from, to)
    ),
    fetchIn<{ event_id: string; enrollment_id: string; status: AttendanceStatus; minutes: number | null }>(
      sessionEvents.map((e) => e.id),
      (chunk, from, to) =>
        db.from("net_attendance").select("event_id, enrollment_id, status, minutes").in("event_id", chunk).order("id").range(from, to)
    ),
  ]);

  const memberById = new Map(members.map((m) => [m.id, m]));
  const activeMember = new Set([
    ...memberships.filter((m) => m.status === "active").map((m) => m.member_id),
    ...staff.filter((s) => s.is_active !== false).map((s) => s.id),
  ]);
  const waitingOf = await waitingReasons(
    db,
    orgId,
    memberIds.filter((id) => !activeMember.has(id)),
    new Map(memberships.map((m) => [m.member_id, m.status]))
  );
  const doneByEnrollment = new Map<string, Set<string>>();
  const secondsByEnrollment = new Map<string, number>();
  for (const c of completions) {
    const set = doneByEnrollment.get(c.enrollment_id) ?? new Set<string>();
    set.add(c.item_id);
    doneByEnrollment.set(c.enrollment_id, set);
    secondsByEnrollment.set(c.enrollment_id, (secondsByEnrollment.get(c.enrollment_id) ?? 0) + (c.seconds ?? 0));
  }
  const attemptsBy = new Map<string, AttemptRecord[]>();
  for (const a of attempts) {
    attemptsBy.set(a.enrollment_id, [...(attemptsBy.get(a.enrollment_id) ?? []), a]);
    if (a.seconds) secondsByEnrollment.set(a.enrollment_id, (secondsByEnrollment.get(a.enrollment_id) ?? 0) + a.seconds);
  }
  const sessionMinutes = new Map(sessionEvents.map((e) => [e.id, e.contact_minutes]));
  const attendedBy = new Map<string, number>();
  const marksBySession = new Map<string, { status: AttendanceStatus }[]>();
  for (const m of marks) {
    marksBySession.set(m.event_id, [...(marksBySession.get(m.event_id) ?? []), m]);
    if (m.status === "present" || m.status === "late") {
      const minutes = m.minutes ?? sessionMinutes.get(m.event_id) ?? 0;
      attendedBy.set(m.enrollment_id, (attendedBy.get(m.enrollment_id) ?? 0) + minutes);
    }
  }

  const now = Date.now();
  const learners: LearnerRow[] = list.map((e) => {
    const m = memberById.get(e.member_id);
    const done = new Set([
      ...(Array.isArray(e.completed_item_ids) ? (e.completed_item_ids as string[]) : []),
      ...(doneByEnrollment.get(e.id) ?? []),
    ]);
    const chapterStates: ChapterState[] = chapters.map((c) => {
      const steps = stepsByChapter.get(c.id) ?? [];
      const n = steps.filter((id) => done.has(id)).length;
      if (steps.length > 0 && n === steps.length) return "done";
      if (n > 0) return "in_progress";
      return locked.has(c.id) ? "locked" : "not_started";
    });
    const tries = attemptsBy.get(e.id) ?? [];
    const pre = tries.find((a) => a.kind === "pretest");
    const posts = tries.filter((a) => a.kind === "posttest");
    const post = posts[posts.length - 1];
    const finals = tries.filter((a) => a.kind === "final");
    const prePct = pct(pre);
    const postPct = pct(post);
    const passed = finals.some((a) => a.passed);
    const bestFinal = finals.reduce<number | null>((best, a) => {
      const p = pct(a);
      return p !== null && (best === null || p > best) ? p : best;
    }, null);
    const failed = finals.filter((a) => !a.passed).length;
    const lastSeen = e.last_activity_at ?? e.created_at;
    const idleDays = Math.floor((now - new Date(lastSeen).getTime()) / 86_400_000);
    // Work they could be doing now: an open chapter not finished, or, with
    // every chapter open, anything left (the final, say). Finishing everything
    // open in a by-session class isn't being stuck: the next chapter is locked.
    const openWork =
      chapterStates.some((st) => st === "not_started" || st === "in_progress") ||
      (!chapterStates.includes("locked") && e.status === "in_progress");
    let stuckReason: string | null = null;
    // Learners who can't sign in yet show why on their row instead.
    if (e.status === "in_progress" && e.access === "active" && activeMember.has(e.member_id)) {
      if (!passed && failed >= STUCK_FAILED_FINALS) stuckReason = `${failed} tries at the final without a pass`;
      else if (idleDays >= STUCK_DAYS && openWork) {
        stuckReason = e.last_activity_at ? `No activity in ${idleDays} days` : `Hasn't started in ${idleDays} days`;
      }
    }
    const waiting = activeMember.has(e.member_id) ? null : waitingOf.get(e.member_id) ?? { reason: "details" as const, neverSignedIn: false };
    return {
      enrollmentId: e.id,
      name: m?.full_name || m?.email || "Learner",
      email: m?.email ?? "",
      memberActive: activeMember.has(e.member_id),
      waiting: waiting?.reason ?? null,
      neverSignedIn: waiting?.neverSignedIn ?? false,
      access: e.access,
      status: e.status,
      percent: e.percent,
      chapters: chapterStates,
      pretest: prePct,
      posttest: postPct,
      gain: prePct !== null && postPct !== null ? postPct - prePct : null,
      final: finals.length ? { best: bestFinal, passed, attempts: finals.length } : null,
      attendedMinutes: attendedBy.get(e.id) ?? 0,
      timeOnTaskMinutes: Math.round((secondsByEnrollment.get(e.id) ?? 0) / 60),
      lastActivityAt: e.last_activity_at,
      completedAt: e.completed_at,
      stuck: !!stuckReason,
      stuckReason,
    };
  });
  learners.sort((a, b) => a.name.localeCompare(b.name));

  const instructorName = cohort.instructor_id ? (await nameMap(db, [cohort.instructor_id])).get(cohort.instructor_id) ?? null : null;

  return {
    success: true,
    data: {
      cohort,
      orgSlug: ctx.access.org.slug,
      offeringId: offering.id,
      course: {
        id: course.id as string,
        title: course.title as string,
        version: (course.version as string | null) ?? null,
        gameMode: !!course.game_mode,
        hasPretest: kinds.has("pretest"),
        hasPosttest: kinds.has("posttest"),
        hasFinal: kinds.has("final"),
      },
      instructorName,
      chapters,
      learners,
      sessions: sessionEvents.map((e) => sessionRowOf(e, marksBySession.get(e.id) ?? [])),
      teachers,
      canAssignInstructor: ctx.leads,
      myEnrollmentId: (mine?.id as string | undefined) ?? null,
      viewerId: ctx.me,
      viewerIsAdmin: ctx.access.isAdmin,
    },
  };
}

/* --------------------------------------------------------------------------
 * Helping a learner get in: a fresh invite, and the guardian's email or link.
 * For whoever runs the learner's class, not only org admins.
 * ------------------------------------------------------------------------ */

async function classLearner(orgId: string, classId: string, enrollmentId: string) {
  const ctx = await classContext(orgId, classId);
  if (!ctx || typeof enrollmentId !== "string" || !enrollmentId) return null;
  const { data: e } = await ctx.db
    .from("net_enrollments")
    .select("id, member_id")
    .eq("id", enrollmentId)
    .eq("org_id", orgId)
    .eq("cohort_id", classId)
    .maybeSingle();
  if (!e) return null;
  const memberId = e.member_id as string;
  const [{ data: member }, { data: membership }, { data: staff }] = await Promise.all([
    ctx.db.from("members").select("email, full_name").eq("id", memberId).maybeSingle(),
    ctx.db.from("net_org_members").select("status").eq("org_id", orgId).eq("member_id", memberId).maybeSingle(),
    ctx.db.from("users").select("id, is_active").eq("id", memberId).maybeSingle(),
  ]);
  if (!member) return null;
  return {
    ...ctx,
    memberId,
    email: (member.email as string).toLowerCase(),
    fullName: (member.full_name as string | null) ?? "",
    standing: (membership?.status as OrgMemberStatus | undefined) ?? null,
    isStaff: !!staff && staff.is_active !== false,
  };
}

/**
 * Sends a learner who can't sign in yet a fresh link to set their password
 * (how: "email"), or hands back a one-time link to pass on another way (how:
 * "link"). A link to copy is only for people who have never signed in, the
 * same link adding them to the class gives; anyone who has signed in before
 * only ever gets theirs by email.
 */
export async function resendClassInvite(
  orgId: string,
  classId: string,
  enrollmentId: string,
  how: "email" | "link"
): Promise<ActionResult<{ emailed: boolean; link?: string }>> {
  const l = await classLearner(orgId, classId, enrollmentId);
  if (!l) return NOT_ALLOWED;
  if (l.isStaff || l.standing === "active") {
    return { success: false, error: "They can already sign in. Send them the sign-in link from the Overview." };
  }
  if (l.standing === "disabled") {
    return { success: false, error: "Their membership is turned off. An admin can turn it back on under Members." };
  }
  const { data: found } = await l.db.auth.admin.getUserById(l.memberId);
  const user = found?.user;
  if (!user) return { success: false, error: "We couldn't find their login. Add them to the class again." };
  const neverSignedIn = !user.last_sign_in_at;
  const confirmed = !!user.email_confirmed_at;
  const redirectTo = `${await siteOrigin()}${orgPath(l.access.org.slug, "reset-password")}`;

  const oneTimeLink = async (): Promise<string | null> => {
    const type = confirmed ? "recovery" : "invite";
    const { data, error } = await l.db.auth.admin.generateLink(
      type === "invite"
        ? { type, email: l.email, options: { redirectTo, data: { full_name: l.fullName, is_member: true } } }
        : { type, email: l.email, options: { redirectTo } }
    );
    if (error || !data?.properties?.hashed_token) return null;
    return `${redirectTo}?token_hash=${encodeURIComponent(data.properties.hashed_token)}&type=${type}`;
  };

  if (how === "link") {
    if (!neverSignedIn) {
      return { success: false, error: "They've signed in before, so their link can only go by email." };
    }
    const link = await oneTimeLink();
    if (!link) return { success: false, error: "Could not make a link just now. Try again in a minute." };
    return { success: true, data: { emailed: false, link } };
  }

  const { error } = confirmed
    ? await l.db.auth.resetPasswordForEmail(l.email, { redirectTo })
    : await l.db.auth.admin.inviteUserByEmail(l.email, { redirectTo, data: { full_name: l.fullName, is_member: true } });
  if (!error) return { success: true, data: { emailed: true } };
  if (neverSignedIn) {
    const link = await oneTimeLink();
    if (link) return { success: true, data: { emailed: false, link } };
  }
  return {
    success: false,
    error: /rate|too many/i.test(error.message)
      ? "Too many emails just now. Wait a few minutes and try again."
      : "The email didn't go out. Try again in a few minutes.",
  };
}

async function waitingGuardian(orgId: string, classId: string, enrollmentId: string) {
  const l = await classLearner(orgId, classId, enrollmentId);
  if (!l) return null;
  const { data: consent } = await l.db
    .from("net_guardian_consents")
    .select("guardian_name, guardian_email, token, status")
    .eq("org_id", orgId)
    .eq("member_id", l.memberId)
    .maybeSingle();
  return { l, consent: consent && consent.status === "waiting" ? consent : null };
}

/** Sends the parent or guardian's consent email again (same address, a fresh link). */
export async function resendClassGuardianEmail(orgId: string, classId: string, enrollmentId: string): Promise<ActionResult> {
  const found = await waitingGuardian(orgId, classId, enrollmentId);
  if (!found) return NOT_ALLOWED;
  const { l, consent } = found;
  if (!consent) return { success: false, error: "There's no guardian request waiting for this learner." };
  const r = await requestGuardianConsent(l.db, {
    orgId,
    orgName: l.access.org.name,
    memberId: l.memberId,
    memberName: l.fullName,
    guardianName: consent.guardian_name as string,
    guardianEmail: consent.guardian_email as string,
  });
  if (!r.emailed) {
    return { success: false, error: "The email didn't go out. Check the guardian's email address with the learner, or ask an admin about a signed paper form." };
  }
  return { success: true };
}

/* --------------------------------------------------------------------------
 * Passing in-class steps for everyone who came to a session.
 * ------------------------------------------------------------------------ */

/** The course's chapters and their steps, plus the chapters this session covers. */
export async function getSessionSteps(
  orgId: string,
  sessionId: string
): Promise<ActionResult<{ chapters: SessionStepsChapter[]; sessionChapterIds: string[] }>> {
  const found = await sessionContext(orgId, sessionId);
  if (!found) return NOT_ALLOWED;
  const { ctx, event } = found;
  const courseId = ctx.offering.course_id;
  const [{ data: modules }, { data: items }] = await Promise.all([
    ctx.db.from("net_course_modules").select("id, title, position").eq("course_id", courseId).order("position"),
    ctx.db.from("net_course_items").select("id, module_id, kind, title, lesson_id, position").eq("course_id", courseId).order("position"),
  ]);
  const list = ((items ?? []) as { id: string; module_id: string | null; kind: string; title: string | null; lesson_id: string | null }[]).filter(
    (i) => i.kind !== "sponsor" && i.module_id
  );
  const lessonIds = [...new Set(list.filter((i) => !i.title?.trim() && i.lesson_id).map((i) => i.lesson_id as string))];
  const { data: lessons } = lessonIds.length
    ? await ctx.db.from("net_lessons").select("id, title").in("id", lessonIds)
    : { data: [] };
  const lessonTitle = new Map(((lessons ?? []) as { id: string; title: string }[]).map((x) => [x.id, x.title]));
  const chapters: SessionStepsChapter[] = ((modules ?? []) as { id: string; title: string }[]).map((m) => ({
    id: m.id,
    title: m.title,
    steps: list
      .filter((i) => i.module_id === m.id)
      .map((i) => ({ id: i.id, title: i.title?.trim() || (i.lesson_id ? lessonTitle.get(i.lesson_id) : null) || "Step", kind: i.kind })),
  }));
  return {
    success: true,
    data: {
      chapters: chapters.filter((c) => c.steps.length > 0),
      sessionChapterIds: Array.isArray(event.module_ids) ? event.module_ids : [],
    },
  };
}

/**
 * Passes the chosen steps for every learner marked present or late at this
 * session (marked as passed by an instructor). Each pass goes through the same
 * check and write as passing one step on a learner's Steps panel.
 */
export async function passStepsForAttendees(
  orgId: string,
  sessionId: string,
  itemIds: string[]
): Promise<ActionResult<{ learners: number; passed: number; failed: number }>> {
  const found = await sessionContext(orgId, sessionId);
  if (!found) return NOT_ALLOWED;
  const { ctx, event } = found;
  const ids = [...new Set(Array.isArray(itemIds) ? itemIds : [])].filter((id): id is string => typeof id === "string" && !!id);
  if (ids.length === 0) return { success: false, error: "Pick at least one step." };
  if (ids.length > 30) return { success: false, error: "Pick up to 30 steps at a time." };
  const { data: items } = await ctx.db
    .from("net_course_items")
    .select("id, kind")
    .eq("course_id", ctx.offering.course_id)
    .in("id", ids);
  const valid = ((items ?? []) as { id: string; kind: string }[]).filter((i) => i.kind !== "sponsor").map((i) => i.id);
  if (valid.length !== ids.length) return { success: false, error: "Some of those steps aren't in this course." };

  const [{ data: marks }, { data: inClass }] = await Promise.all([
    ctx.db.from("net_attendance").select("enrollment_id, status").eq("event_id", event.id).in("status", ["present", "late"]),
    ctx.db.from("net_enrollments").select("id").eq("cohort_id", ctx.cohort.id),
  ]);
  const members = new Set(((inClass ?? []) as { id: string }[]).map((e) => e.id));
  const came = ((marks ?? []) as { enrollment_id: string }[]).map((m) => m.enrollment_id).filter((id) => members.has(id));
  if (came.length === 0) return { success: false, error: "Nobody is marked present for this session yet. Take attendance first." };

  let passed = 0;
  let failed = 0;
  // One learner's steps one after another (each pass recounts their progress); learners side by side.
  await Promise.all(
    came.map(async (enrollmentId) => {
      for (const itemId of valid) {
        try {
          const r = await setLearnerStep(orgId, ctx.cohort.id, enrollmentId, itemId, true);
          if (r.success) passed += 1;
          else failed += 1;
        } catch {
          failed += 1;
        }
      }
    })
  );
  revalidateClass(ctx.access.org.slug);
  return { success: true, data: { learners: came.length, passed, failed } };
}

/* --------------------------------------------------------------------------
 * Paper pre-tests
 *
 * A learner who took the pre-test on paper (no screen on day one) still
 * counts in outcomes: the facilitator enters the letter they circled for each
 * question and the server grades it. The answer key never leaves the server.
 * Only the pre-test can be entered this way; the final stays online.
 * ------------------------------------------------------------------------ */

export interface PaperPretestForm {
  learners: { enrollmentId: string; name: string }[];
  questions: { id: string; prompt: string; options: string[] }[];
}

async function pretestQuestions(db: AdminClient, courseId: string) {
  const { data } = await db
    .from("net_questions")
    .select("id, prompt, options, correct_index, objective_key")
    .eq("course_id", courseId)
    .eq("kind", "pretest")
    .order("position");
  return ((data ?? []) as { id: string; prompt: string; options: string[]; correct_index: number; objective_key: string | null }[]).filter(
    (q) => Array.isArray(q.options) && q.options.length > 1
  );
}

/** The class's pre-test questions (no key) and the learners who haven't taken it yet. */
export async function getPaperPretest(orgId: string, classId: string): Promise<ActionResult<PaperPretestForm>> {
  const ctx = await classContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  const questions = await pretestQuestions(ctx.db, ctx.offering.course_id);
  if (!questions.length) return { success: false, error: "This course has no pre-test." };
  const { data: enrollments } = await ctx.db.from("net_enrollments").select("id, member_id").eq("cohort_id", ctx.cohort.id);
  const list = (enrollments ?? []) as { id: string; member_id: string }[];
  const { data: taken } = await ctx.db
    .from("net_attempts")
    .select("enrollment_id")
    .eq("kind", "pretest")
    .in("enrollment_id", list.length ? list.map((e) => e.id) : ["00000000-0000-0000-0000-000000000000"]);
  const done = new Set(((taken ?? []) as { enrollment_id: string }[]).map((t) => t.enrollment_id));
  const names = await nameMap(ctx.db, list.map((e) => e.member_id));
  return {
    success: true,
    data: {
      learners: list
        .filter((e) => !done.has(e.id))
        .map((e) => ({ enrollmentId: e.id, name: names.get(e.member_id) ?? "Learner" }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      questions: questions.map((q) => ({ id: q.id, prompt: q.prompt, options: q.options })),
    },
  };
}

/**
 * Saves a pre-test taken on paper. `answers` maps each question id to the
 * option picked (0 = A), or null when the learner left it blank (scored wrong).
 */
export async function recordPaperPretest(
  orgId: string,
  classId: string,
  enrollmentId: string,
  answers: Record<string, number | null>
): Promise<ActionResult<{ score: number; total: number }>> {
  const ctx = await classContext(orgId, classId);
  if (!ctx) return NOT_ALLOWED;
  if (typeof enrollmentId !== "string" || !enrollmentId || !answers || typeof answers !== "object") {
    return { success: false, error: "Pick a learner." };
  }
  const { data: enrollment } = await ctx.db
    .from("net_enrollments")
    .select("id, member_id")
    .eq("id", enrollmentId)
    .eq("cohort_id", ctx.cohort.id)
    .maybeSingle();
  if (!enrollment) return { success: false, error: "That learner isn't in this class." };
  const { data: earlier } = await ctx.db.from("net_attempts").select("id").eq("enrollment_id", enrollmentId).eq("kind", "pretest").limit(1);
  if ((earlier ?? []).length) return { success: false, error: "They already have a pre-test score. It can only be taken once." };

  const questions = await pretestQuestions(ctx.db, ctx.offering.course_id);
  if (!questions.length) return { success: false, error: "This course has no pre-test." };
  const kept: Record<string, number> = {};
  const objectives: Record<string, { score: number; total: number }> = {};
  let score = 0;
  for (const q of questions) {
    if (!(q.id in answers)) return { success: false, error: "Enter an answer for every question, or mark it blank." };
    const a = answers[q.id];
    if (a !== null && (!Number.isInteger(a) || a < 0 || a >= q.options.length)) {
      return { success: false, error: "One of those answers isn't an option." };
    }
    const right = a === q.correct_index;
    if (a !== null) kept[q.id] = a;
    if (right) score += 1;
    const key = (q.objective_key ?? "").trim();
    if (key) {
      const row = objectives[key] ?? { score: 0, total: 0 };
      row.total += 1;
      if (right) row.score += 1;
      objectives[key] = row;
    }
  }
  const row = {
    enrollment_id: enrollmentId,
    member_id: (enrollment as { member_id: string }).member_id,
    kind: "pretest",
    lesson_id: null,
    score,
    total: questions.length,
    passed: true,
    answers: kept,
  };
  const { error } = await ctx.db
    .from("net_attempts")
    .insert({ ...row, objective_scores: Object.keys(objectives).length ? objectives : null });
  if (error) {
    const { error: plain } = await ctx.db.from("net_attempts").insert(row);
    if (plain) return { success: false, error: "That didn't save. Check your connection and try again." };
  }
  revalidateClass(ctx.access.org.slug);
  return { success: true, data: { score, total: questions.length } };
}
