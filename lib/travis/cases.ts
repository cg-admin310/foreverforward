import "server-only";
// Whose case is whose, and everything Travis and the case screen know about
// one. Every read starts from the signed-in staff member: a super admin sees
// all cases; a case manager sees the ones assigned to them (directly or
// through their cohort) and the ones nobody has taken yet.

import type { AdminClient } from "@/lib/supabase/admin";
import type { StaffUser } from "@/lib/auth";
import type { Participant } from "@/types/database";
import { loadProgress } from "@/lib/network/progress";
import { getProgramLabel } from "@/lib/travis/labels";
import { INTAKE } from "@/lib/travis/intake";
import { getSteps, mayHaveLink } from "@/lib/travis/client";
import type { CaseAppointment, CaseCourse, CaseFile, CaseRow, StaffDay } from "@/lib/travis/types";

const DAY = 86_400_000;
const QUIET_CONTACT_DAYS = 14;
const QUIET_COURSE_DAYS = 10;
const INTAKE_WAIT_DAYS = 7;
export const OPEN_STATUSES = ["applicant", "enrolled", "active", "on_hold"];

export function canUseTravis(staff: StaffUser): boolean {
  return staff.role === "super_admin" || staff.role === "case_worker";
}

type CaseParticipant = Participant & { reminders_on: boolean; intake_requested_at: string | null } & { cohort: { name: string; case_worker: string | null } | null };

const caseManagerOf = (p: CaseParticipant) => p.assigned_case_worker ?? p.cohort?.case_worker ?? null;

function canSee(staff: StaffUser, p: CaseParticipant): boolean {
  if (!canUseTravis(staff)) return false;
  if (staff.role === "super_admin") return true;
  const manager = caseManagerOf(p);
  return manager === null || manager === staff.id;
}

const SELECT = "*, cohort:cohorts!participants_cohort_id_fkey(name, case_worker)";

/** The participant, if this staff member may open the case. Otherwise null. */
export async function getCaseParticipant(db: AdminClient, staff: StaffUser, id: string): Promise<CaseParticipant | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const { data } = await db.from("participants").select(SELECT).eq("id", id).maybeSingle();
  const p = data as CaseParticipant | null;
  return p && canSee(staff, p) ? p : null;
}

const fullName = (p: { first_name: string; last_name: string }) => `${p.first_name} ${p.last_name}`.trim();
const toAppointment = (a: Record<string, unknown>): CaseAppointment => ({
  id: a.id as string,
  title: a.title as string,
  kind: a.kind as CaseAppointment["kind"],
  startsAt: a.starts_at as string,
  minutes: a.minutes as number,
  location: (a.location as string | null) ?? null,
  status: a.status as CaseAppointment["status"],
});
const daysSince = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / DAY);

/** Today's date in Los Angeles, YYYY-MM-DD. */
export function todayLA(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());
}

/** The network member behind each participant: linked, or the same email. */
async function membersFor(db: AdminClient, people: { id: string; email: string }[]): Promise<Map<string, string[]>> {
  const out = new Map<string, string[]>();
  if (!people.length) return out;
  const [linked, byEmail] = await Promise.all([
    db.from("members").select("id, email, participant_id").in("participant_id", people.map((p) => p.id)),
    db.from("members").select("id, email, participant_id").in("email", [...new Set(people.map((p) => p.email.trim().toLowerCase()))]),
  ]);
  const rows = [...(linked.data ?? []), ...(byEmail.data ?? [])] as { id: string; email: string; participant_id: string | null }[];
  for (const p of people) {
    const mine = rows.filter((m) => m.participant_id === p.id || (!m.participant_id && m.email.toLowerCase() === p.email.trim().toLowerCase()));
    if (mine.length) out.set(p.id, [...new Set(mine.map((m) => m.id))]);
  }
  return out;
}

export async function getCaseload(db: AdminClient, staff: StaffUser): Promise<CaseRow[]> {
  if (!canUseTravis(staff)) return [];
  const { data, error } = await db.from("participants").select(SELECT).in("status", OPEN_STATUSES).order("first_name").limit(500);
  if (error) throw new Error(`caseload: ${error.message}`);
  const people = ((data ?? []) as CaseParticipant[]).filter((p) => canSee(staff, p));
  if (!people.length) return [];
  const ids = people.map((p) => p.id);

  const [{ data: checkins }, { data: appts }, { data: intakes }, members] = await Promise.all([
    db.from("checkins").select("participant_id, created_at, follow_up_needed, follow_up_date").in("participant_id", ids).order("created_at", { ascending: false }).limit(3000),
    db.from("case_appointments").select("participant_id, starts_at, status").in("participant_id", ids).in("status", ["scheduled", "done"]).order("starts_at").limit(3000),
    db.from("path_forward_intakes").select("participant_id, status, submitted_at").in("participant_id", ids),
    membersFor(db, people),
  ]);
  const memberIds = [...members.values()].flat();
  const { data: enrollments } = memberIds.length
    ? await db.from("net_enrollments").select("member_id, status, percent, last_activity_at, created_at").in("member_id", memberIds).eq("status", "in_progress")
    : { data: [] };

  const now = new Date().toISOString();
  const today = todayLA();
  type C = { participant_id: string; created_at: string; follow_up_needed: boolean | null; follow_up_date: string | null };
  type A = { participant_id: string; starts_at: string; status: string };
  type I = { participant_id: string; status: string; submitted_at: string | null };
  type E = { member_id: string; last_activity_at: string | null; created_at: string };

  const rows = people.map((p): CaseRow => {
    const mine = ((checkins ?? []) as C[]).filter((c) => c.participant_id === p.id);
    const calls = ((appts ?? []) as A[]).filter((a) => a.participant_id === p.id);
    const met = calls.filter((a) => a.status === "done").map((a) => a.starts_at);
    const lastContact = [mine[0]?.created_at, ...met].filter((x): x is string => !!x).sort().at(-1) ?? null;
    const next = calls.find((a) => a.status === "scheduled" && a.starts_at >= now)?.starts_at ?? null;
    const past = calls.filter((a) => a.status === "scheduled" && a.starts_at < now);
    const courses = ((enrollments ?? []) as E[]).filter((e) => members.get(p.id)?.includes(e.member_id));

    const attention: CaseRow["attention"] = [];
    if (p.travis_escalation_flags?.length) attention.push({ level: "urgent", key: "flag", text: "Told Travis something a person should follow up on" });
    // Only the newest check-in's follow-up still counts; a later one replaces it.
    const due = mine[0]?.follow_up_needed ? mine[0].follow_up_date : null;
    if (due && due < today) attention.push({ level: "urgent", key: "followup", text: "Follow-up is overdue" });
    else if (due === today) attention.push({ level: "soon", text: "Follow-up is due today" });
    if (past.length) attention.push({ level: "soon", key: "outcome", text: "A past appointment has no outcome yet" });
    if (caseManagerOf(p) === null) attention.push({ level: "soon", text: "No case manager yet" });
    const intake = ((intakes ?? []) as I[]).find((i) => i.participant_id === p.id);
    const sentAt = intake?.status === "submitted" ? intake.submitted_at : null;
    if (sentAt && (!lastContact || lastContact < sentAt) && !next) attention.push({ level: "soon", text: "New intake, and no call booked" });
    const asked = p.intake_requested_at;
    if (asked && !sentAt && daysSince(asked) >= INTAKE_WAIT_DAYS) attention.push({ level: "soon", text: `Intake not sent in after ${daysSince(asked)} days` });
    const active = p.status === "enrolled" || p.status === "active";
    if (active && !next) {
      const since = daysSince(lastContact ?? p.enrolled_at ?? p.created_at);
      if (since >= QUIET_CONTACT_DAYS) attention.push({ level: "soon", text: `No contact in ${since} days` });
    }
    if (courses.length) {
      const idle = Math.min(...courses.map((e) => daysSince(e.last_activity_at ?? e.created_at)));
      if (idle >= QUIET_COURSE_DAYS) attention.push({ level: "soon", text: `No course activity in ${idle} days` });
    }
    return {
      id: p.id,
      name: fullName(p),
      program: p.program,
      programLabel: getProgramLabel(p.program),
      status: p.status,
      unassigned: caseManagerOf(p) === null,
      lastContact,
      nextAppointment: next,
      attention,
    };
  });
  const rank = (r: CaseRow) => (r.attention.some((a) => a.level === "urgent") ? 0 : r.attention.length ? 1 : 2);
  return rows.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
}

export async function getCaseCourses(db: AdminClient, p: { id: string; email: string }): Promise<CaseCourse[]> {
  const memberIds = (await membersFor(db, [p])).get(p.id) ?? [];
  if (!memberIds.length) return [];
  return getMemberCourses(db, memberIds);
}

export async function getMemberCourses(db: AdminClient, memberIds: string[]): Promise<CaseCourse[]> {
  const { data } = await db
    .from("net_enrollments")
    .select("id, org_id, offering:net_offerings(course_id), org:net_orgs(id, name, serves_minors)")
    .in("member_id", memberIds)
    .order("created_at", { ascending: false })
    .limit(8);
  type Row = { id: string; offering: { course_id: string } | null; org: { id: string; name: string; serves_minors: boolean } | null };
  const courses = await Promise.all(
    ((data ?? []) as unknown as Row[]).map(async (e): Promise<CaseCourse | null> => {
      if (!e.offering || !e.org) return null;
      const bundle = await loadProgress(db, { org: e.org, courseId: e.offering.course_id, enrollmentIds: [e.id] });
      const r = bundle?.records[0];
      if (!bundle || !r) return null;
      return {
        enrollmentId: e.id,
        courseId: bundle.course.id,
        title: bundle.course.title,
        orgName: e.org.name,
        percent: r.percent,
        status: r.status,
        lastActivityAt: r.lastActivityAt,
        finalPassed: r.tests.final?.passed ?? null,
        attendance: r.attendance.held ? `${r.attendance.present + r.attendance.late} of ${r.attendance.held} sessions` : null,
        chapters: r.chapters.map((c) => ({ title: c.title, done: c.done, total: c.total })),
      };
    })
  );
  return courses.filter((c): c is CaseCourse => !!c);
}

/** Path Forward plan as plain lines, whatever shape it was saved in. */
function planLines(plan: unknown): string[] {
  if (!plan || typeof plan !== "object") return [];
  const out: string[] = [];
  const label = (k: string) => k.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());
  for (const [key, value] of Object.entries(plan as Record<string, unknown>)) {
    if (typeof value === "string" && value.trim()) out.push(`${label(key)}: ${value.trim()}`);
    if (Array.isArray(value))
      for (const v of value) {
        if (typeof v === "string") out.push(`${label(key)}: ${v}`);
        else if (v && typeof v === "object") {
          const words = Object.entries(v).filter(([k, x]) => k !== "id" && (typeof x === "string" || typeof x === "boolean") && x !== "");
          if (words.length) out.push(`${label(key)}: ${words.map(([k, x]) => (typeof x === "boolean" ? `${k}: ${x ? "yes" : "no"}` : x)).join(", ")}`);
        }
      }
  }
  return out.slice(0, 40);
}

export async function getCaseFile(db: AdminClient, staff: StaffUser, id: string): Promise<CaseFile | null> {
  const p = await getCaseParticipant(db, staff, id);
  if (!p) return null;
  const managerId = caseManagerOf(p);
  const [rows, { data: checkins }, { data: appts }, courses, { data: manager }, { data: intake }, steps, { data: reminders }] = await Promise.all([
    getCaseload(db, staff),
    db.from("checkins").select("*").eq("participant_id", id).order("created_at", { ascending: false }).limit(20),
    db.from("case_appointments").select("*").eq("participant_id", id).order("starts_at", { ascending: false }).limit(20),
    getCaseCourses(db, p),
    managerId ? db.from("users").select("full_name, email").eq("id", managerId).maybeSingle() : Promise.resolve({ data: null }),
    db.from("path_forward_intakes").select("answers, status").eq("participant_id", id).maybeSingle(),
    getSteps(db, id),
    db.from("client_reminders").select("id, subject, send_at, status").eq("participant_id", id).order("send_at", { ascending: false }).limit(10),
  ]);
  const row = rows.find((r) => r.id === id) ?? {
    id,
    name: fullName(p),
    program: p.program,
    programLabel: getProgramLabel(p.program),
    status: p.status,
    unassigned: managerId === null,
    lastContact: null,
    nextAppointment: null,
    attention: [],
  };
  const sent = intake?.status === "submitted";
  // A draft is the client's own until they send it.
  const answers = (sent ? intake!.answers : {}) as Record<string, string>;
  return {
    ...row,
    email: p.email,
    phone: p.phone,
    caseManager: manager ? ((manager.full_name as string | null) ?? (manager.email as string)) : null,
    cohort: p.cohort?.name ?? null,
    week: p.current_week,
    enrolledAt: p.enrolled_at,
    employment: p.employment_status,
    experience: p.it_experience_level,
    goals: p.goals,
    barriers: p.barriers,
    certification: p.google_it_cert_status,
    intake: INTAKE.filter((q) => answers[q.id]).map((q) => ({ label: q.label, value: answers[q.id] })),
    plan: planLines(p.path_forward_plan),
    courses,
    checkins: ((checkins ?? []) as Record<string, unknown>[]).map((c) => ({
      id: c.id as string,
      type: c.checkin_type as string,
      notes: c.notes as string,
      at: c.created_at as string,
      mood: (c.mood_rating as number | null) ?? null,
      actionItems: (c.action_items as string[] | null) ?? [],
      followUp: c.follow_up_needed ? ((c.follow_up_date as string | null) ?? null) : null,
    })),
    appointments: ((appts ?? []) as Record<string, unknown>[]).map(toAppointment),
    flags: p.travis_escalation_flags ?? [],
    steps,
    reminders: (reminders ?? []).map((r) => ({ id: r.id as string, subject: r.subject as string, sendAt: r.send_at as string, status: r.status as string })),
    intakeState: sent ? "sent" : intake ? "started" : p.intake_requested_at ? "asked" : "none",
    intakeAskedAt: p.intake_requested_at,
    adult: mayHaveLink(p),
    remindersOn: p.reminders_on,
  };
}

/** What's on today and this week, and which intakes came in or are still out. */
export async function getStaffDay(db: AdminClient, staff: StaffUser): Promise<StaffDay> {
  const now = Date.now();
  const today = todayLA();
  const dayOf = (iso: string) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date(iso));
  const [{ data: appts }, { data: people }, { data: booking }] = await Promise.all([
    db
      .from("case_appointments")
      .select("*, person:participants(first_name, last_name)")
      .eq("staff_id", staff.id)
      .eq("status", "scheduled")
      .gte("starts_at", new Date(now - DAY).toISOString())
      .lt("starts_at", new Date(now + 7 * DAY).toISOString())
      .order("starts_at")
      .limit(100),
    db.from("participants").select(SELECT).in("status", OPEN_STATUSES).limit(500),
    db.from("staff_booking").select("is_on").eq("staff_id", staff.id).maybeSingle(),
  ]);
  const mine = ((people ?? []) as CaseParticipant[]).filter((p) => canSee(staff, p));
  const { data: intakes } = mine.length ? await db.from("path_forward_intakes").select("participant_id, status, submitted_at").in("participant_id", mine.map((p) => p.id)) : { data: [] };
  const sent = new Map((intakes ?? []).filter((i) => i.status === "submitted").map((i) => [i.participant_id as string, i.submitted_at as string]));
  const rows = (appts ?? []).map((a) => {
    const who = a.person as { first_name: string; last_name: string } | null;
    return { ...toAppointment(a), participantId: a.participant_id as string, name: who ? fullName(who) : "Someone" };
  });
  return {
    today: rows.filter((a) => dayOf(a.startsAt) === today),
    week: rows.filter((a) => dayOf(a.startsAt) > today),
    newIntakes: mine.filter((p) => (sent.get(p.id) ?? "") > new Date(now - 7 * DAY).toISOString()).map((p) => ({ participantId: p.id, name: fullName(p), at: sent.get(p.id)! })).sort((a, b) => b.at.localeCompare(a.at)).slice(0, 8),
    waitingIntakes: mine.filter((p) => p.intake_requested_at && !sent.has(p.id)).map((p) => ({ participantId: p.id, name: fullName(p), askedAt: p.intake_requested_at! })).sort((a, b) => a.askedAt.localeCompare(b.askedAt)).slice(0, 8),
    bookingOn: !!booking?.is_on,
  };
}

/** What a course teaches, chapter by chapter, for someone helping a learner through it. */
export async function getCourseOutline(db: AdminClient, courseId: string) {
  const [{ data: modules }, { data: items }] = await Promise.all([
    db.from("net_course_modules").select("id, title, summary, position").eq("course_id", courseId).order("position"),
    db
      .from("net_course_items")
      .select("id, module_id, kind, title, body, lesson:net_lessons(title, summary, key_points)")
      .eq("course_id", courseId)
      .order("position"),
  ]);
  type Item = {
    id: string;
    module_id: string | null;
    kind: string;
    title: string;
    body: string | null;
    lesson: { title: string; summary: string | null; key_points: string[] } | null;
  };
  const list = (items ?? []) as unknown as Item[];
  return ((modules ?? []) as { id: string; title: string; summary: string | null }[]).map((m, i) => ({
    number: i + 1,
    title: m.title,
    summary: m.summary,
    steps: list.filter((x) => x.module_id === m.id && x.kind !== "sponsor"),
  }));
}
