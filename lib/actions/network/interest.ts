"use server";

// The waiting list for classes. While self sign-up is closed, people say
// they're interested in a course's next class (its date may still be "to be
// announced"); the organization's admins and instructors see the list in
// Manage > Classes and add people to a class, which sends the usual invite.
//
// The same table keeps "I want the next step" from learners who finished a
// course (net_interest.kind = 'next_step', migration 031): the org's admins
// see them in Manage > Classes, and the class's instructor on the class page.

import { EMAIL_SITE_URL } from "@/lib/site";
import { SLOW_DOWN, underLimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import { authorizeOrg, getOrgBySlug, NOT_ALLOWED } from "@/lib/network/access";
import { orgPath } from "@/lib/network/constants";
import { isMissing } from "@/lib/network/missing";
import { FACILITATOR_COURSE_SLUG } from "@/lib/network/learning-rules";
import { generateEmailTemplate, sendEmail } from "@/lib/resend";
import { CONTACT_INFO } from "@/lib/constants";
import { addToClass } from "@/lib/actions/network/cohorts";
import { classAccess } from "@/lib/network/class-access";
import type { AddRowResult } from "@/lib/network/cohorts";
import type { ActionResult } from "@/lib/network/types";
import type {
  InterestCourse,
  InterestInput,
  InterestRow,
  InterestStatus,
  NextStepRow,
  UpcomingClass,
} from "@/lib/network/interest";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const clean = (s: string | undefined | null, max: number) => (s ?? "").trim().replace(/\s+/g, " ").slice(0, max);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* --------------------------------------------------------------------------
 * Upcoming classes (public)
 * ------------------------------------------------------------------------ */

/** The org's active courses and their classes that haven't started yet. Used by the public page. */
export async function loadInterestCourses(orgId: string): Promise<InterestCourse[]> {
  const db = createAdminClient();
  const { data: offerings } = await db
    .from("net_offerings")
    .select("id, course_id")
    .eq("org_id", orgId)
    .eq("status", "active");
  const offs = (offerings ?? []) as { id: string; course_id: string }[];
  if (offs.length === 0) return [];
  const { data: courses } = await db
    .from("net_courses")
    .select("id, slug, title, summary, audience")
    .eq("status", "published")
    .neq("slug", FACILITATOR_COURSE_SLUG)
    .in("id", [...new Set(offs.map((o) => o.course_id))]);
  const courseById = new Map(
    ((courses ?? []) as { id: string; slug: string; title: string; summary: string | null; audience: string | null }[]).map(
      (c) => [c.id, c]
    )
  );
  const upcoming = await upcomingClasses(
    db,
    offs.map((o) => o.id)
  );
  return offs
    .flatMap((o) => {
      const c = courseById.get(o.course_id);
      if (!c) return [];
      return [
        {
          offeringId: o.id,
          courseSlug: c.slug,
          title: c.title,
          summary: c.summary,
          audience: c.audience,
          upcoming: upcoming.get(o.id) ?? [],
        },
      ];
    })
    .sort((a, b) => a.title.localeCompare(b.title));
}

/** Planned or running classes that start today or later, or have no date yet. Test classes are left out. */
async function upcomingClasses(db: AdminClient, offeringIds: string[]): Promise<Map<string, UpcomingClass[]>> {
  const out = new Map<string, UpcomingClass[]>();
  if (offeringIds.length === 0) return out;
  const today = new Date().toISOString().slice(0, 10);
  const first = await db
    .from("net_cohorts")
    .select("id, offering_id, name, starts_on, schedule_note, status, is_test")
    .in("offering_id", offeringIds)
    .in("status", ["planned", "active"]);
  let data: unknown[] | null = first.data;
  if (isMissing(first.error)) {
    // Migration 027 (is_test) isn't applied yet.
    ({ data } = await db
      .from("net_cohorts")
      .select("id, offering_id, name, starts_on, schedule_note, status")
      .in("offering_id", offeringIds)
      .in("status", ["planned", "active"]));
  }
  const rows = (data ?? []) as {
    id: string;
    offering_id: string;
    name: string;
    starts_on: string | null;
    schedule_note: string | null;
    is_test?: boolean;
  }[];
  for (const r of rows) {
    if (r.is_test) continue;
    if (r.starts_on && r.starts_on < today) continue;
    const list = out.get(r.offering_id) ?? [];
    list.push({ id: r.id, name: r.name, startsOn: r.starts_on, scheduleNote: r.schedule_note });
    out.set(r.offering_id, list);
  }
  // Dated classes first (soonest first), then "to be announced".
  for (const list of out.values()) {
    list.sort((a, b) => (a.startsOn ?? "9999").localeCompare(b.startsOn ?? "9999") || a.name.localeCompare(b.name));
  }
  return out;
}

/* --------------------------------------------------------------------------
 * Getting on the list (anyone)
 * ------------------------------------------------------------------------ */

export async function submitInterest(input: InterestInput): Promise<ActionResult> {
  if (input.website) return { success: true }; // the hidden field only bots fill in
  // The daily limit below counts the typed email, so a script could change it each time. This one counts the visitor.
  if (!(await underLimit("net-interest", 10))) return { success: false, error: SLOW_DOWN };
  const org = await getOrgBySlug(clean(input.orgSlug, 80));
  if (!org || org.status !== "active") return { success: false, error: "This organization isn't taking names right now." };

  const fullName = clean(input.fullName, 120);
  const email = clean(input.email, 200).toLowerCase();
  const phone = clean(input.phone, 40);
  const learnerFirstName = clean(input.learnerFirstName, 60);
  const note = (input.note ?? "").trim().slice(0, 1000);
  const forTeen = !!input.forTeen;
  if (fullName.length < 2) return { success: false, error: "Enter your name." };
  if (!EMAIL.test(email)) return { success: false, error: "Enter an email address we can reach you at." };
  if (forTeen && learnerFirstName.length < 1) return { success: false, error: "Enter your teen's first name." };
  if (!UUID.test(input.offeringId ?? "")) return { success: false, error: "Pick a course." };

  const db = createAdminClient();
  const { data: offering } = await db
    .from("net_offerings")
    .select("id, course_id")
    .eq("id", input.offeringId)
    .eq("org_id", org.id)
    .eq("status", "active")
    .maybeSingle();
  if (!offering) return { success: false, error: "That course isn't offered here right now." };

  let classId: string | null = null;
  if (input.classId && UUID.test(input.classId)) {
    const upcoming = (await upcomingClasses(db, [offering.id])).get(offering.id) ?? [];
    classId = upcoming.some((c) => c.id === input.classId) ? input.classId : null;
  }

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await db
    .from("net_interest")
    .select("id", { count: "exact", head: true })
    .eq("org_id", org.id)
    .eq("email", email)
    .gte("created_at", since);
  if (isMissing(countError)) return { success: false, error: "The waiting list isn't open yet. Call or email us instead." };
  if ((count ?? 0) >= 3) return { success: false, error: "You're already on the list. We'll be in touch." };

  const { error } = await db.from("net_interest").insert({
    org_id: org.id,
    offering_id: offering.id,
    cohort_id: classId,
    full_name: fullName,
    email,
    phone: phone || null,
    for_teen: forTeen,
    learner_first_name: forTeen ? learnerFirstName : null,
    note: note || null,
  });
  if (error) return { success: false, error: "That didn't send. Try again in a minute." };

  const { data: course } = await db.from("net_courses").select("title").eq("id", offering.course_id).maybeSingle();
  const courseTitle = (course?.title as string | undefined) ?? "a course";
  const origin = EMAIL_SITE_URL;

  // Tell the organization. Best effort: the name is saved either way.
  try {
    const to = (org.contact_email as string | null | undefined) ?? null;
    if (to && EMAIL.test(to)) {
      await sendEmail({
        to,
        subject: `New on the waiting list: ${courseTitle}`,
        html: generateEmailTemplate({
          heading: "Someone wants a seat in your next class",
          body: `<p>${escapeHtml(fullName)} (${escapeHtml(email)}) is interested in ${escapeHtml(courseTitle)}${
            forTeen ? ` for their teen, ${escapeHtml(learnerFirstName)}` : ""
          }.</p>`,
          ctaText: "See the waiting list",
          ctaUrl: `${origin}${orgPath(org.slug, "manage/classes")}`,
        }),
        text: `${fullName} (${email}) is interested in ${courseTitle}. See the waiting list: ${origin}${orgPath(org.slug, "manage/classes")}`,
        replyTo: email,
      });
    }
  } catch {
    // Email is optional here.
  }
  // Tell them it arrived. Nothing they typed goes in it except the course name we looked up.
  try {
    await sendEmail({
      to: email,
      subject: `You're on the list for ${courseTitle}`,
      html: generateEmailTemplate({
        heading: "You're on the list",
        body: `<p>Thanks for your interest in ${escapeHtml(courseTitle)} with ${escapeHtml(org.name)}. When the next class is set, we'll email you an invitation with everything you need to start.</p><p>Questions? Call ${CONTACT_INFO.phone} or email <a href="mailto:${CONTACT_INFO.email}">${CONTACT_INFO.email}</a>.</p>`,
      }),
      text: `Thanks for your interest in ${courseTitle} with ${org.name}. When the next class is set, we'll email you an invitation with everything you need to start.\n\nQuestions? Call ${CONTACT_INFO.phone} or email ${CONTACT_INFO.email}.`,
      replyTo: CONTACT_INFO.email,
    });
  } catch {
    // Saved either way.
  }
  revalidatePath(orgPath(org.slug, "manage/classes"));
  return { success: true };
}

/* --------------------------------------------------------------------------
 * The list (admins and instructors)
 * ------------------------------------------------------------------------ */

export async function listInterest(orgId: string): Promise<ActionResult<InterestRow[]>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data, error } = await db
    .from("net_interest")
    .select("*")
    .eq("org_id", orgId)
    .neq("status", "removed")
    .order("created_at", { ascending: false })
    .limit(300);
  if (isMissing(error)) return { success: true, data: [] };
  if (error) return { success: false, error: "Couldn't load the waiting list." };
  const rows = ((data ?? []) as { kind?: string | null }[]).filter((r) => (r.kind ?? "class") === "class") as {
    id: string;
    offering_id: string;
    cohort_id: string | null;
    full_name: string;
    email: string;
    phone: string | null;
    for_teen: boolean;
    learner_first_name: string | null;
    note: string | null;
    status: InterestStatus;
    created_at: string;
  }[];
  const offeringIds = [...new Set(rows.map((r) => r.offering_id))];
  const classIds = [...new Set(rows.map((r) => r.cohort_id).filter((x): x is string => !!x))];
  const [{ data: offs }, { data: classes }] = await Promise.all([
    offeringIds.length
      ? db.from("net_offerings").select("id, course_id").in("id", offeringIds)
      : Promise.resolve({ data: [] as { id: string; course_id: string }[] }),
    classIds.length
      ? db.from("net_cohorts").select("id, name").in("id", classIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);
  const courseIds = [...new Set(((offs ?? []) as { course_id: string }[]).map((o) => o.course_id))];
  const { data: courses } = courseIds.length
    ? await db.from("net_courses").select("id, title").in("id", courseIds)
    : { data: [] as { id: string; title: string }[] };
  const titleByCourse = new Map(((courses ?? []) as { id: string; title: string }[]).map((c) => [c.id, c.title]));
  const titleByOffering = new Map(
    ((offs ?? []) as { id: string; course_id: string }[]).map((o) => [o.id, titleByCourse.get(o.course_id) ?? "Course"])
  );
  const className = new Map(((classes ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]));
  return {
    success: true,
    data: rows.map((r) => ({
      id: r.id,
      offeringId: r.offering_id,
      courseTitle: titleByOffering.get(r.offering_id) ?? "Course",
      classId: r.cohort_id,
      className: r.cohort_id ? className.get(r.cohort_id) ?? null : null,
      fullName: r.full_name,
      email: r.email,
      phone: r.phone,
      forTeen: r.for_teen,
      learnerFirstName: r.learner_first_name,
      note: r.note,
      status: r.status,
      createdAt: r.created_at,
    })),
  };
}

/**
 * Adds someone from the waiting list to a class: the same path as adding a
 * class list (an invite email for new people). For a teen, the instructor
 * gives the teen's own name and email; a parent or guardian is then asked as usual.
 */
export async function addInterestToClass(
  orgId: string,
  interestId: string,
  classId: string,
  person: { fullName: string; email: string }
): Promise<ActionResult<AddRowResult>> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: row } = await db
    .from("net_interest")
    .select("id, offering_id, status")
    .eq("id", interestId)
    .eq("org_id", orgId)
    .maybeSingle();
  if (!row) return { success: false, error: "That person isn't on the waiting list anymore." };
  const { data: cohort } = await db.from("net_cohorts").select("offering_id").eq("id", classId).eq("org_id", orgId).maybeSingle();
  if (!cohort) return { success: false, error: "Pick a class." };
  if (cohort.offering_id !== row.offering_id) return { success: false, error: "That class is for a different course." };

  const res = await addToClass(orgId, classId, [{ fullName: person.fullName, email: person.email }]);
  if (!res.success || !res.data) return { success: false, error: res.error ?? "Couldn't add them." };
  const result = res.data.rows[0];
  if (!result) return { success: false, error: "Couldn't add them." };
  if (result.outcome !== "skipped") {
    const { data: member } = await db.from("members").select("id").eq("email", person.email.trim().toLowerCase()).maybeSingle();
    const { data: enrollment } = member
      ? await db.from("net_enrollments").select("id").eq("offering_id", row.offering_id).eq("member_id", member.id).maybeSingle()
      : { data: null };
    await db
      .from("net_interest")
      .update({
        status: "added",
        cohort_id: classId,
        enrollment_id: (enrollment?.id as string | undefined) ?? null,
        handled_by: access.viewer.member.id,
        handled_at: new Date().toISOString(),
      })
      .eq("id", interestId);
  }
  revalidatePath(orgPath(access.org.slug, "manage/classes"));
  return { success: true, data: result };
}

export async function removeInterest(orgId: string, interestId: string): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "teacher");
  if (!access) return NOT_ALLOWED;
  const db = createAdminClient();
  const { error } = await db
    .from("net_interest")
    .update({ status: "removed", handled_by: access.viewer.member.id, handled_at: new Date().toISOString() })
    .eq("id", interestId)
    .eq("org_id", orgId);
  if (error) return { success: false, error: "That didn't save. Try again." };
  revalidatePath(orgPath(access.org.slug, "manage/classes"));
  return { success: true };
}

/* --------------------------------------------------------------------------
 * "I want the next step" (learners who finished a course)
 * ------------------------------------------------------------------------ */

/**
 * A learner who finished a course asks for its next step. Recorded once per
 * enrollment; the org's contact email hears about it, the same way as the
 * waiting list. Only for the member's own finished enrollment in a course
 * that has a next step.
 */
export async function askForNextStep(orgId: string, enrollmentId: string): Promise<ActionResult> {
  const access = await authorizeOrg(orgId, "member");
  if (!access) return NOT_ALLOWED;
  if (typeof enrollmentId !== "string" || !UUID.test(enrollmentId)) return NOT_ALLOWED;
  const db = createAdminClient();
  const me = access.viewer.member;
  const { data: e } = await db
    .from("net_enrollments")
    .select("id, offering_id, cohort_id, status")
    .eq("id", enrollmentId)
    .eq("org_id", orgId)
    .eq("member_id", me.id)
    .maybeSingle();
  if (!e) return NOT_ALLOWED;
  if (e.status !== "completed") return { success: false, error: "Finish the course first, then ask for the next step." };
  const { data: offering } = await db.from("net_offerings").select("course_id").eq("id", e.offering_id).maybeSingle();
  const { data: course } = offering
    ? await db.from("net_courses").select("title, next_step_label, next_step_url").eq("id", offering.course_id).maybeSingle()
    : { data: null };
  if (!course?.next_step_label || !course?.next_step_url) return { success: false, error: "This course has no next step yet." };

  const { data: already, error: readError } = await db
    .from("net_interest")
    .select("id")
    .eq("enrollment_id", e.id)
    .eq("kind", "next_step")
    .limit(1);
  if (isMissing(readError)) return { success: false, error: "This isn't switched on yet. Ask your instructor about the next step." };
  if (already?.length) return { success: true };

  const fullName = clean(me.full_name, 120) || "A learner";
  const email = clean(me.email, 200).toLowerCase();
  const { error } = await db.from("net_interest").insert({
    org_id: orgId,
    offering_id: e.offering_id,
    cohort_id: e.cohort_id ?? null,
    enrollment_id: e.id,
    member_id: me.id,
    kind: "next_step",
    full_name: fullName,
    email,
    note: clean(course.next_step_label as string, 200),
  });
  // A second tab got there first (one per enrollment).
  if (error && !/duplicate|unique/i.test(error.message)) return { success: false, error: "That didn't send. Try again in a minute." };
  if (error) return { success: true };

  const org = access.org;
  const courseTitle = (course.title as string | undefined) ?? "a course";
  const origin = EMAIL_SITE_URL;
  // Tell the organization. Best effort: the request is saved either way.
  try {
    const to = (org.contact_email as string | null | undefined) ?? null;
    if (to && EMAIL.test(to)) {
      await sendEmail({
        to,
        subject: `Asked for the next step: ${courseTitle}`,
        html: generateEmailTemplate({
          heading: "A learner wants the next step",
          body: `<p>${escapeHtml(fullName)}${email ? ` (${escapeHtml(email)})` : ""} finished ${escapeHtml(
            courseTitle
          )} and asked for the next step: ${escapeHtml(course.next_step_label as string)}.</p>`,
          ctaText: "See who asked",
          ctaUrl: `${origin}${orgPath(org.slug, "manage/classes")}`,
        }),
        text: `${fullName}${email ? ` (${email})` : ""} finished ${courseTitle} and asked for the next step: ${course.next_step_label}. See who asked: ${origin}${orgPath(org.slug, "manage/classes")}`,
        ...(email && EMAIL.test(email) ? { replyTo: email } : {}),
      });
    }
  } catch {
    // Email is optional here.
  }
  revalidatePath(orgPath(org.slug, "manage/classes"));
  return { success: true };
}

/**
 * Learners who asked for the next step. With `classId`: that class only, for
 * anyone who runs it (its instructor, the offering's instructor, org admins).
 * Without: the whole org, for org admins.
 */
export async function listNextStepRequests(orgId: string, classId?: string): Promise<ActionResult<NextStepRow[]>> {
  let db: AdminClient;
  if (classId) {
    const ctx = await classAccess(orgId, classId);
    if (!ctx) return NOT_ALLOWED;
    db = ctx.db;
  } else {
    const access = await authorizeOrg(orgId, "admin");
    if (!access) return NOT_ALLOWED;
    db = createAdminClient();
  }
  let query = db
    .from("net_interest")
    .select("id, offering_id, cohort_id, full_name, email, note, status, created_at, handled_at")
    .eq("org_id", orgId)
    .eq("kind", "next_step")
    .neq("status", "removed")
    .order("created_at", { ascending: false })
    .limit(300);
  if (classId) query = query.eq("cohort_id", classId);
  const { data, error } = await query;
  if (isMissing(error)) return { success: true, data: [] };
  if (error) return { success: false, error: "Couldn't load who asked for the next step." };
  const rows = (data ?? []) as {
    id: string;
    offering_id: string;
    cohort_id: string | null;
    full_name: string;
    email: string;
    note: string | null;
    status: InterestStatus;
    created_at: string;
    handled_at: string | null;
  }[];
  const offeringIds = [...new Set(rows.map((r) => r.offering_id))];
  const classIds = [...new Set(rows.map((r) => r.cohort_id).filter((x): x is string => !!x))];
  const [{ data: offs }, { data: classes }] = await Promise.all([
    offeringIds.length
      ? db.from("net_offerings").select("id, course_id").in("id", offeringIds)
      : Promise.resolve({ data: [] as { id: string; course_id: string }[] }),
    classIds.length
      ? db.from("net_cohorts").select("id, name").in("id", classIds)
      : Promise.resolve({ data: [] as { id: string; name: string }[] }),
  ]);
  const courseIds = [...new Set(((offs ?? []) as { course_id: string }[]).map((o) => o.course_id))];
  const { data: courses } = courseIds.length
    ? await db.from("net_courses").select("id, title").in("id", courseIds)
    : { data: [] as { id: string; title: string }[] };
  const titleByCourse = new Map(((courses ?? []) as { id: string; title: string }[]).map((c) => [c.id, c.title]));
  const titleByOffering = new Map(
    ((offs ?? []) as { id: string; course_id: string }[]).map((o) => [o.id, titleByCourse.get(o.course_id) ?? "Course"])
  );
  const className = new Map(((classes ?? []) as { id: string; name: string }[]).map((c) => [c.id, c.name]));
  return {
    success: true,
    data: rows.map((r) => ({
      id: r.id,
      courseTitle: titleByOffering.get(r.offering_id) ?? "Course",
      classId: r.cohort_id,
      className: r.cohort_id ? className.get(r.cohort_id) ?? null : null,
      fullName: r.full_name,
      email: r.email,
      nextStep: r.note,
      followedUp: r.status === "added",
      createdAt: r.created_at,
    })),
  };
}

/** Marks a next-step request as followed up (or not). The class's instructor or an org admin. */
export async function setNextStepFollowedUp(
  orgId: string,
  requestId: string,
  followedUp: boolean,
  classId?: string
): Promise<ActionResult> {
  if (typeof requestId !== "string" || !UUID.test(requestId)) return NOT_ALLOWED;
  let db: AdminClient;
  let me: string;
  let slug: string;
  if (classId) {
    const ctx = await classAccess(orgId, classId);
    if (!ctx) return NOT_ALLOWED;
    db = ctx.db;
    me = ctx.me;
    slug = ctx.access.org.slug;
  } else {
    const access = await authorizeOrg(orgId, "admin");
    if (!access) return NOT_ALLOWED;
    db = createAdminClient();
    me = access.viewer.member.id;
    slug = access.org.slug;
  }
  let query = db
    .from("net_interest")
    .update({
      status: followedUp ? "added" : "waiting",
      handled_by: followedUp ? me : null,
      handled_at: followedUp ? new Date().toISOString() : null,
    })
    .eq("id", requestId)
    .eq("org_id", orgId)
    .eq("kind", "next_step");
  if (classId) query = query.eq("cohort_id", classId);
  const { data, error } = await query.select("id");
  if (error) return { success: false, error: "That didn't save. Try again." };
  if (!data?.length) return { success: false, error: "That request isn't there anymore." };
  revalidatePath(orgPath(slug, "manage/classes"));
  return { success: true };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
