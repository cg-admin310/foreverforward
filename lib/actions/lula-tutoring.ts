"use server";

// What a tutor does: take on students, plan and run sessions, and choose what
// happens to a month's pay.

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { alertStaff, deliver } from "@/lib/email/notify";
import * as mail from "@/lib/email/lula-tutoring";
import { logActivity } from "@/lib/lula/activity";
import { bucket, BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { CONTACT } from "@/lib/lula/contact";
import { planLesson, type SessionPlan } from "@/lib/lula/session-plan";
import { MakerError } from "@/lib/lula/course-maker";
import { orgOf, gradeName } from "@/lib/lula/school";
import { dropFromPlans, emailOf, kidProgress, pairingsOf, parentOf, PAY_COLS, SESSION_COLS, toPay, toSession, tutorMe, type KidProgress, type Pairing, type TutorMe } from "@/lib/lula/tutoring";
import { hoursText, LA, money, monthText, THANKS, WENT, WHY, whenText, type PayMonth, type Place, type Session } from "@/lib/lula/tutoring-shared";
import { engineEnabled } from "@/lib/network/engine";
import { addDays, zonedParts, zonedToUtcIso } from "@/lib/network/cohorts";
import { myStudents } from "@/lib/actions/lula-notes";

type Result<T = null> = { success: true; data: T } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });
const ok = { success: true as const, data: null };
const AGAIN = "That didn't save. Try again.";
const NOT_YOU = "Sign in as a LULA educator to do that.";
const NOT_YET = "This opens once Forever Forward approves your profile.";
const Id = z.uuid();
const ids = BUCKETS.map((b) => b.id) as [BucketId, ...BucketId[]];
const words = (max: number) => z.string().trim().max(max).refine((s) => !CONTACT.test(s), "Leave out links, phone numbers, emails and social accounts. Families reach you through Forever Forward.");
const refresh = () => {
  revalidatePath("/lula", "layout");
  revalidatePath("/learning-network/lula", "layout");
};

async function approved(): Promise<TutorMe | string> {
  const me = await tutorMe();
  return !me ? NOT_YOU : me.tutor.status !== "approved" ? NOT_YET : me;
}
const where = (me: TutorMe, place: Place) => (place === "video" ? "It's on video. The link is on your family page." : `It's in person, at ${me.tutor.meet_place}.`);
const monthOf = (iso: string) => zonedParts(iso, LA).date.slice(0, 7);

/* What the studio shows */

export interface Teaching {
  name: string;
  status: string;
  slug: string;
  places: Place[];
  link: string;
  students: Pairing[];
  /** Kids in this educator's classes who they don't tutor yet. */
  inClass: { id: string; name: string }[];
  live: Session | null;
  upcoming: Session[];
  /** Planned, the time has passed, and nobody started it. */
  open: Session[];
  recent: Session[];
  thisMonth: { minutes: number; waiting: number; cents: number | null };
  allTime: { minutes: number; kids: number; given: number };
  thanks: { kid: string; text: string; at: string }[];
  months: PayMonth[];
}

export async function loadTeaching(): Promise<Teaching | null> {
  const me = await tutorMe();
  if (!me) return null;
  const now = Date.now();
  const [students, classes, { data: ahead }, { data: past }, { data: sums }, { data: pay }, { data: fund }] = await Promise.all([
    pairingsOf(me.db, me.id, me.teaches),
    myStudents(),
    me.db.from("lula_sessions").select(SESSION_COLS).eq("tutor_id", me.id).in("status", ["planned", "live"]).order("starts_at").limit(100),
    me.db.from("lula_sessions").select(SESSION_COLS).eq("tutor_id", me.id).in("status", ["done", "missed"]).order("starts_at", { ascending: false }).limit(60),
    me.db.from("lula_sessions").select("minutes, counted, began_at, rate_cents, kids:lula_session_kids(kid_id, came)").eq("tutor_id", me.id).eq("status", "done").neq("counted", "no").limit(5000),
    me.db.from("lula_pay").select(PAY_COLS).eq("tutor_id", me.id).order("month", { ascending: false }).limit(60),
    me.db.from("lula_fund").select("hourly_cents").maybeSingle(),
  ]);
  const plans = (ahead ?? []).map(toSession);
  const done = (past ?? []).map(toSession);
  const month = monthOf(new Date().toISOString());
  const all = (sums ?? []) as { minutes: number; counted: string; began_at: string; rate_cents: number | null; kids: { kid_id: string; came: boolean }[] }[];
  const mine = all.filter((s) => monthOf(s.began_at) === month);
  const counted = mine.filter((s) => s.counted === "ok");
  const rate = me.tutor.hourly_cents ?? (fund?.hourly_cents as number | null | undefined) ?? null;
  const months = ((pay ?? []) as Parameters<typeof toPay>[0][]).map(toPay);
  const taken = new Set(students.map((s) => s.kid));
  return {
    name: me.name,
    status: me.tutor.status,
    slug: me.tutor.slug,
    places: [...(me.tutor.meet_link ? (["video"] as const) : []), ...(me.tutor.meet_place ? (["in_person"] as const) : [])],
    link: me.tutor.meet_link,
    students,
    inClass: classes.filter((c) => !taken.has(c.id)).map((c) => ({ id: c.id, name: c.name })),
    live: plans.find((s) => s.status === "live") ?? null,
    upcoming: plans.filter((s) => s.status === "planned" && Date.parse(s.startsAt) + s.planned * 60_000 >= now),
    open: plans.filter((s) => s.status === "planned" && Date.parse(s.startsAt) + s.planned * 60_000 < now),
    recent: done,
    thisMonth: {
      minutes: counted.reduce((n, s) => n + s.minutes, 0),
      waiting: mine.filter((s) => s.counted === "waiting").reduce((n, s) => n + s.minutes, 0),
      cents: rate === null && counted.some((s) => s.rate_cents === null) ? null : rate === null && !counted.length ? null : Math.round(counted.reduce((n, s) => n + s.minutes * (s.rate_cents ?? rate ?? 0), 0) / 60),
    },
    allTime: { minutes: all.filter((s) => s.counted === "ok").reduce((n, s) => n + s.minutes, 0), kids: new Set(all.filter((s) => s.counted === "ok").flatMap((s) => s.kids.filter((k) => k.came).map((k) => k.kid_id))).size, given: months.filter((m) => m.choice === "give" && m.settledAt).reduce((n, m) => n + m.cents, 0) },
    thanks: done.flatMap((s) => s.kids.flatMap((k) => (k.thanks === null ? [] : [{ kid: k.name, text: THANKS[k.thanks] ?? "", at: s.startsAt }]))).slice(0, 6),
    months,
  };
}

/* Students */

export async function answerParent(id: string, yes: boolean): Promise<Result> {
  const me = await approved();
  if (typeof me === "string") return no(me);
  if (!(await pairingsOf(me.db, me.id, me.teaches)).some((s) => s.id === id && s.status === "asked")) return no("We couldn't find that request.");
  const { data } = await me.db.from("lula_tutoring").update({ status: yes === true ? "active" : "declined" }).eq("id", id).eq("tutor_id", me.id).eq("status", "asked").select("kid_id").maybeSingle();
  if (!data) return no(AGAIN);
  after(async () => {
    const p = await parentOf(me.db, data.kid_id);
    if (p) await deliver(p.email, mail.pairAnswer({ ...p, from: me.name, yes: yes === true }), { tag: "lula-tutoring" });
  });
  refresh();
  return ok;
}

/** Offers to tutor a kid who's already in one of their classes. The parent decides. */
export async function offerToTutor(kidId: string, area: BucketId): Promise<Result> {
  const me = await approved();
  if (typeof me === "string") return no(me);
  if (!ids.includes(area) || !(await myStudents()).some((s) => s.id === kidId)) return no("They aren't in one of your classes.");
  const { data: had } = await me.db.from("lula_tutoring").select("id, status, updated_at").eq("tutor_id", me.id).eq("kid_id", kidId).maybeSingle();
  if (had && ["asked", "invited", "active"].includes(had.status)) return no("You've already asked, or you already tutor them.");
  if (had?.status === "declined" && Date.now() - Date.parse(had.updated_at) < 30 * 86_400_000) return no("Their parent said not right now. You can ask again in a month.");
  const { error } = await me.db.from("lula_tutoring").upsert({ tutor_id: me.id, kid_id: kidId, status: "invited", bucket: area }, { onConflict: "tutor_id,kid_id" });
  if (error) return no(AGAIN);
  after(async () => {
    const p = await parentOf(me.db, kidId);
    if (p) await deliver(p.email, mail.tutorInvite({ ...p, from: me.name }), { tag: "lula-tutoring" });
  });
  refresh();
  return ok;
}

/** Says the same thing whether or not that address has an account. */
export async function inviteFamily(address: string): Promise<Result> {
  const me = await approved();
  if (typeof me === "string") return no(me);
  const r = z.email().max(200).safeParse(String(address).trim().toLowerCase());
  if (!r.success || r.data.endsWith(".invalid")) return no("Enter their parent or guardian's email.");
  const { data: had } = await me.db.from("lula_tutor_invites").select("created_at").eq("tutor_id", me.id).eq("email", r.data).maybeSingle();
  if (had && Date.now() - Date.parse(had.created_at) < 7 * 86_400_000) return no("You invited them this week. Give them a few days.");
  const { count } = await me.db.from("lula_tutor_invites").select("email", { count: "exact", head: true }).eq("tutor_id", me.id).gte("created_at", new Date(Date.now() - 86_400_000).toISOString());
  if ((count ?? 0) >= 15) return no("That's a lot of invitations for one day. Come back tomorrow.");
  const { error } = await me.db.from("lula_tutor_invites").upsert({ tutor_id: me.id, email: r.data, created_at: new Date().toISOString() }, { onConflict: "tutor_id,email" });
  if (error) return no(AGAIN);
  if (!(await deliver(r.data, mail.familyInvite({ from: me.name }), { tag: "lula-tutoring" }))) {
    await me.db.from("lula_tutor_invites").delete().eq("tutor_id", me.id).eq("email", r.data);
    return no("The email didn't go out. Check the address and try again.");
  }
  return ok;
}

export async function saveGoal(id: string, goal: string, area: BucketId): Promise<Result> {
  const me = await approved();
  if (typeof me === "string") return no(me);
  const g = words(300).safeParse(goal);
  if (!g.success) return no(g.error.issues[0].message);
  if (!ids.includes(area)) return no(AGAIN);
  const { data } = await me.db.from("lula_tutoring").update({ goal: g.data, bucket: area }).eq("id", id).eq("tutor_id", me.id).eq("status", "active").select("id").maybeSingle();
  refresh();
  return data ? ok : no(AGAIN);
}

export async function endTutoring(id: string): Promise<Result> {
  const me = await tutorMe();
  if (!me) return no(NOT_YOU);
  const end = (from: string) => me.db.from("lula_tutoring").update({ status: "ended" }).eq("id", id).eq("tutor_id", me.id).eq("status", from).select("kid_id").maybeSingle();
  if ((await end("invited")).data) return refresh(), ok;
  const { data } = await end("active");
  if (!data) return no(AGAIN);
  await dropFromPlans(me.db, me.id, data.kid_id);
  after(() => alertStaff({ tag: "lula-tutoring", subject: `LULA: ${me.name} stopped tutoring a student`, heading: "A student needs a new tutor.", summary: `${me.name} ended tutoring with one of their students.`, rows: [], adminPath: "/learning-network/lula/tutoring", todo: "Check in with the family and match them with somebody else." }));
  refresh();
  return ok;
}

export interface StudentPage {
  student: Pairing;
  progress: KidProgress;
  sessions: Session[];
  /** Open courses of this kid's school they aren't taking yet. */
  courses: { id: string; title: string }[];
}
export async function loadStudent(kidId: string): Promise<StudentPage | null> {
  const me = await tutorMe();
  if (!me || me.tutor.status !== "approved" || !Id.safeParse(kidId).success) return null;
  const student = (await pairingsOf(me.db, me.id, me.teaches)).find((s) => s.kid === kidId && s.status === "active");
  if (!student) return null;
  const [progress, { data: mine }, { data: open }] = await Promise.all([
    kidProgress(me.db, kidId),
    me.db.from("lula_session_kids").select("session_id").eq("kid_id", kidId).limit(500),
    me.db.from("net_offerings").select("course:net_courses!inner(id, title, status), org:net_orgs!inner(slug)").eq("org.slug", orgOf(student.school)).eq("course.status", "published").eq("status", "active").limit(200),
  ]);
  const { data: rows } = mine?.length ? await me.db.from("lula_sessions").select(SESSION_COLS).eq("tutor_id", me.id).in("id", mine.map((m) => m.session_id)).in("status", ["planned", "done", "missed"]).order("starts_at", { ascending: false }).limit(60) : { data: [] };
  const taking = new Set(progress.classes.map((c) => c.courseId));
  // Only this kid's part of a group session.
  const sessions = (rows ?? []).map(toSession).map((s) => ({ ...s, kids: s.kids.filter((k) => k.id === kidId) }));
  return { student, progress, sessions, courses: ((open ?? []) as unknown as { course: { id: string; title: string } }[]).map((o) => o.course).filter((c) => !taking.has(c.id)) };
}

/** Puts a student in a course Forever Forward has opened. */
export async function giveCourse(kidId: string, courseId: string): Promise<Result> {
  const me = await approved();
  if (typeof me === "string") return no(me);
  const page = await loadStudent(kidId);
  if (!page?.courses.some((c) => c.id === courseId)) return no("That course isn't open to them.");
  const { data: off } = await me.db.from("net_offerings").select("id, org_id, org:net_orgs!inner(slug)").eq("course_id", courseId).eq("org.slug", orgOf(page.student.school)).eq("status", "active").maybeSingle();
  if (!off) return no(AGAIN);
  const { data: member } = await me.db.from("net_org_members").select("status").eq("org_id", off.org_id).eq("member_id", kidId).maybeSingle();
  if (member?.status !== "active") return no("Their classes aren't open yet. Ask Forever Forward.");
  const { error } = await me.db.from("net_enrollments").insert({ offering_id: off.id, org_id: off.org_id, member_id: kidId, access: "active" });
  if (error && error.code !== "23505") return no(AGAIN);
  after(() => logActivity(kidId, [{ kind: "educator", line: `${me.name} gave them a course: ${page.courses.find((c) => c.id === courseId)!.title}` }]));
  refresh();
  return ok;
}

/* Sessions */

const Kids = z.array(Id).min(1, "Pick at least one student.").max(12);
const Day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a day.");
const Time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Pick a time.");
const Base = z.object({ kids: Kids, minutes: z.number().int().min(10, "Sessions are at least 10 minutes.").max(240, "Sessions are 4 hours at most."), place: z.enum(["video", "in_person"]), bucket: z.enum(ids) });
const Plan = Base.extend({ date: Day, time: Time, plan: words(3000), weeks: z.number().int().min(1).max(10) });
const Past = Base.extend({ date: Day, time: Time, did: words(1000).refine((s) => s.length >= 10, "Say what you worked on. Their parent reads this."), from: Id.nullable().default(null) });

async function check(me: TutorMe, kids: string[], place: Place): Promise<string | null> {
  if (place === "video" ? !me.tutor.meet_link : !me.tutor.meet_place) return "Forever Forward hasn't set that up for you yet. Write to us and we will.";
  const mine = new Set((await pairingsOf(me.db, me.id, me.teaches)).filter((s) => s.status === "active").map((s) => s.kid));
  return kids.every((k) => mine.has(k)) ? null : "One of those kids isn't your student right now.";
}
async function addSession(me: TutorMe, row: Record<string, unknown>, kids: Record<string, unknown>[]): Promise<{ id: string } | { error: string; code?: string }> {
  const { data, error } = await me.db.from("lula_sessions").insert({ ...row, tutor_id: me.id }).select("id").single();
  if (error) return { error: error.message, code: error.code };
  const { error: e } = await me.db.from("lula_session_kids").insert(kids.map((k) => ({ ...k, session_id: data.id })));
  if (e) {
    await me.db.from("lula_sessions").delete().eq("id", data.id);
    return { error: e.message };
  }
  return { id: data.id };
}

export async function planSession(input: unknown): Promise<Result<{ booked: number }>> {
  const me = await approved();
  if (typeof me === "string") return no(me);
  const r = Plan.safeParse(input);
  if (!r.success) return no(r.error.issues[0].message);
  const a = r.data;
  const kids = [...new Set(a.kids)];
  const bad = await check(me, kids, a.place);
  if (bad) return no(bad);
  const starts = Array.from({ length: a.weeks }, (_, i) => zonedToUtcIso(addDays(a.date, 7 * i), a.time, LA)).filter((s): s is string => !!s);
  if (starts.length !== a.weeks || Date.parse(starts[0]) < Date.now() - 10 * 60_000) return no("Pick a time that hasn't passed. For one that already happened, use Add past time.");
  if (Date.parse(starts[0]) > Date.now() + 180 * 86_400_000) return no("Pick a day in the next six months.");
  const { data: have } = await me.db.from("lula_sessions").select("starts_at, planned_minutes").eq("tutor_id", me.id).eq("status", "planned").gte("starts_at", new Date(Date.now() - 86_400_000).toISOString()).limit(500);
  const clash = starts.find((s) => (have ?? []).some((h) => Date.parse(h.starts_at) < Date.parse(s) + a.minutes * 60_000 && Date.parse(h.starts_at) + h.planned_minutes * 60_000 > Date.parse(s)));
  if (clash) return no(`You already have a session then: ${whenText(clash)}.`);
  const times: string[] = [];
  for (const s of starts) {
    const made = await addSession(me, { starts_at: s, planned_minutes: a.minutes, place: a.place, bucket: a.bucket, plan: s === starts[0] ? a.plan : "" }, kids.map((k) => ({ kid_id: k })));
    if ("error" in made) break;
    times.push(whenText(s));
  }
  if (!times.length) return no(AGAIN);
  after(async () => {
    for (const k of kids) {
      const p = await parentOf(me.db, k);
      if (p) await deliver(p.email, mail.sessionBooked({ ...p, from: me.name, times, where: where(me, a.place) }), { tag: "lula-tutoring" });
    }
  });
  refresh();
  return times.length === a.weeks ? { success: true, data: { booked: times.length } } : no(`We booked ${times.length} of ${a.weeks}. Plan the rest again.`);
}

export async function savePlan(id: string, plan: string): Promise<Result> {
  const me = await approved();
  if (typeof me === "string") return no(me);
  const p = words(3000).safeParse(plan);
  if (!p.success) return no(p.error.issues[0].message);
  const { data } = await me.db.from("lula_sessions").update({ plan: p.data }).eq("id", id).eq("tutor_id", me.id).in("status", ["planned", "live"]).select("id").maybeSingle();
  refresh();
  return data ? ok : no(AGAIN);
}

/** AI drafts a plan from how the kid is doing. No name, school or anything else private goes with it. */
export async function draftSessionPlan(id: string): Promise<Result<SessionPlan>> {
  const me = await approved();
  if (typeof me === "string") return no(me);
  if (!engineEnabled()) return no("The planner isn't on yet. You can write your own plan.");
  const { data: row } = await me.db.from("lula_sessions").select(`${SESSION_COLS}, ai_plans`).eq("id", id).eq("tutor_id", me.id).in("status", ["planned", "live"]).maybeSingle();
  if (!row) return no("We couldn't find that session.");
  const used = (row as unknown as { ai_plans: number }).ai_plans;
  if (used >= 5) return no("That's five drafts for this session. Edit the one you like best.");
  const s = toSession(row);
  const students = (await pairingsOf(me.db, me.id, me.teaches)).filter((k) => k.status === "active" && s.kids.some((x) => x.id === k.kid));
  if (!students.length) return no("They aren't your student right now.");
  // Counted before the model is asked, so two clicks can't both slip by.
  const { data: claimed } = await me.db.from("lula_sessions").update({ ai_plans: used + 1 }).eq("id", id).eq("ai_plans", used).select("id").maybeSingle();
  if (!claimed) return no("It's already writing one.");
  try {
    const about = await Promise.all(
      students.map(async (k) => {
        const [p, { data: last }] = await Promise.all([kidProgress(me.db, k.kid), me.db.from("lula_session_kids").select("went, session:lula_sessions!inner(tutor_id, status, starts_at)").eq("kid_id", k.kid).eq("session.tutor_id", me.id).eq("session.status", "done").limit(30)]);
        const recent = ((last ?? []) as unknown as { went: number | null; session: { starts_at: string } }[]).sort((a, b) => b.session.starts_at.localeCompare(a.session.starts_at)).slice(0, 3).map((x) => WENT.find((w) => w.n === x.went)?.name ?? "Not rated");
        return { grade: gradeName(k.grade), school: k.school, goal: k.goal, missed: p.classes.flatMap((c) => c.missed.map((m) => m.ask)).slice(0, 6), recent };
      })
    );
    return { success: true, data: await planLesson({ subject: bucket(s.bucket).name, minutes: s.planned, voice: me.tutor.how_i_teach, students: about }) };
  } catch (e) {
    if (!(e instanceof MakerError)) console.error("Session plan failed:", e);
    return no(e instanceof MakerError ? e.message : "The planner is having trouble. Try again in a minute.");
  }
}

export async function cancelSession(id: string): Promise<Result> {
  const me = await tutorMe();
  if (!me) return no(NOT_YOU);
  const { data } = await me.db.from("lula_sessions").update({ status: "canceled" }).eq("id", id).eq("tutor_id", me.id).eq("status", "planned").select("starts_at, kids:lula_session_kids(kid_id)").maybeSingle();
  if (!data) return no("That one already started, or was already canceled.");
  // Nobody needs an email about a time that has passed.
  if (Date.parse(data.starts_at) > Date.now())
    after(async () => {
      for (const k of data.kids as { kid_id: string }[]) {
        const p = await parentOf(me.db, k.kid_id);
        if (p) await deliver(p.email, mail.sessionOff({ ...p, when: whenText(data.starts_at), by: me.name, toTutor: false }), { tag: "lula-tutoring" });
      }
    });
  refresh();
  return ok;
}

const RUNNING = "Finish the session you have running first.";
/** The clock is the server's, not the browser's. */
export async function startSession(id: string): Promise<Result> {
  const me = await approved();
  if (typeof me === "string") return no(me);
  const { data: s } = await me.db.from("lula_sessions").select("starts_at, place, kids:lula_session_kids(kid_id)").eq("id", id).eq("tutor_id", me.id).eq("status", "planned").maybeSingle();
  if (!s) return no("We couldn't find that session.");
  if (Math.abs(Date.parse(s.starts_at) - Date.now()) > 12 * 3_600_000) return no("That one isn't today. Use Start now for a session that isn't planned.");
  const bad = await check(me, (s.kids as { kid_id: string }[]).map((k) => k.kid_id), s.place as Place);
  if (bad) return no(bad);
  const { data, error } = await me.db.from("lula_sessions").update({ status: "live", began_at: new Date().toISOString() }).eq("id", id).eq("status", "planned").select("id").maybeSingle();
  if (error?.code === "23505") return no(RUNNING);
  refresh();
  return data ? ok : no(AGAIN);
}
export async function startNow(input: unknown): Promise<Result> {
  const me = await approved();
  if (typeof me === "string") return no(me);
  const r = Base.safeParse(input);
  if (!r.success) return no(r.error.issues[0].message);
  const kids = [...new Set(r.data.kids)];
  const bad = await check(me, kids, r.data.place);
  if (bad) return no(bad);
  const now = new Date().toISOString();
  const made = await addSession(me, { starts_at: now, began_at: now, status: "live", planned_minutes: r.data.minutes, place: r.data.place, bucket: r.data.bucket }, kids.map((k) => ({ kid_id: k })));
  if ("error" in made) return no(made.code === "23505" ? RUNNING : AGAIN);
  refresh();
  return ok;
}

const Finish = z.object({
  /** When they really stopped, if they forgot to press the button. Los Angeles time. */
  stopped: Time.nullable(),
  kids: z.array(z.object({ id: Id, came: z.boolean(), went: z.number().int().min(1).max(3).nullable(), did: words(1000) })).min(1).max(12),
});
const TWICE = "Those minutes overlap a session you already logged.";
/** Longer than planned by this much, and a person looks before it counts. */
const SLACK = 30;

async function rateOf(me: TutorMe): Promise<number | null> {
  if (me.tutor.hourly_cents !== null) return me.tutor.hourly_cents;
  const { data } = await me.db.from("lula_fund").select("hourly_cents").maybeSingle();
  return data?.hourly_cents ?? null;
}
function tellParents(me: TutorMe, kids: { id: string; went: number | null; did: string }[], minutes: number) {
  after(async () => {
    for (const k of kids) {
      await logActivity(k.id, [{ kind: "educator", line: `Tutoring with ${me.name}, ${hoursText(minutes)}: ${k.did}` }]);
      const p = await parentOf(me.db, k.id);
      if (p) await deliver(p.email, mail.sessionReport({ ...p, from: me.name, length: hoursText(minutes), did: k.did, went: WENT.find((w) => w.n === k.went)?.name ?? "" }), { tag: "lula-tutoring" });
    }
  });
}
const tellStaff = (me: TutorMe, minutes: number, why: string) =>
  after(() => alertStaff({ tag: "lula-hours", subject: `LULA hours to check: ${me.name}`, heading: "A tutoring session needs a look.", summary: `${me.name} logged ${hoursText(minutes)}. ${why}.`, rows: [], adminPath: "/learning-network/lula/tutoring", adminLabel: "Check it", todo: "It counts toward their pay once you say so." }));

export async function finishSession(id: string, input: unknown): Promise<Result<{ minutes: number; waiting: boolean }>> {
  const me = await tutorMe();
  if (!me) return no(NOT_YOU);
  const r = Finish.safeParse(input);
  if (!r.success) return no(r.error.issues[0].message);
  const { data: s } = await me.db.from("lula_sessions").select("began_at, planned_minutes, kids:lula_session_kids(kid_id)").eq("id", id).eq("tutor_id", me.id).eq("status", "live").maybeSingle();
  if (!s?.began_at) return no("That session isn't running.");
  const real = new Set((s.kids as { kid_id: string }[]).map((k) => k.kid_id));
  const kids = r.data.kids.filter((k) => real.has(k.id));
  if (new Set(kids.map((k) => k.id)).size !== real.size) return no("Mark each student.");
  const here = kids.filter((k) => k.came);
  if (here.some((k) => k.did.length < 10 || !k.went)) return no("For each student who came, say how it went and what you worked on. Their parent reads this.");
  const began = Date.parse(s.began_at);
  let end = Date.now();
  if (r.data.stopped) {
    const { date } = zonedParts(s.began_at, LA);
    let at = Date.parse(zonedToUtcIso(date, r.data.stopped, LA) ?? "");
    if (at <= began) at = Date.parse(zonedToUtcIso(addDays(date, 1), r.data.stopped, LA) ?? "");
    if (!(at > began && at <= end)) return no("Pick a time between when you started and now.");
    end = at;
  }
  const minutes = Math.max(1, Math.round((end - began) / 60_000));
  if (here.length && minutes > 720) return no("That's more than 12 hours. Put in the time you really stopped.");
  const waiting = here.length > 0 && minutes > s.planned_minutes + SLACK;
  const { data: done, error } = await me.db
    .from("lula_sessions")
    .update(here.length ? { status: "done", ended_at: new Date(Math.max(end, began + 1000)).toISOString(), minutes, rate_cents: await rateOf(me), counted: waiting ? "waiting" : "ok", why: waiting ? WHY.long : "" } : { status: "missed", ended_at: new Date().toISOString(), minutes: 0 })
    .eq("id", id)
    .eq("status", "live")
    .select("id")
    .maybeSingle();
  if (error?.code === "23P01") return no(TWICE);
  if (error || !done) return no(AGAIN);
  await Promise.all(kids.map((k) => me.db.from("lula_session_kids").update({ came: k.came, went: k.came ? k.went : null, did: k.came ? k.did : "" }).eq("session_id", id).eq("kid_id", k.id)));
  if (here.length) tellParents(me, here, minutes);
  if (waiting) tellStaff(me, minutes, WHY.long);
  refresh();
  return { success: true, data: { minutes: here.length ? minutes : 0, waiting } };
}

/** Time they forgot to clock. It waits for Forever Forward before it counts. */
export async function addPast(input: unknown): Promise<Result> {
  const me = await approved();
  if (typeof me === "string") return no(me);
  const r = Past.safeParse(input);
  if (!r.success) return no(r.error.issues[0].message);
  const a = r.data;
  const kids = [...new Set(a.kids)];
  const bad = await check(me, kids, a.place);
  if (bad) return no(bad);
  const began = zonedToUtcIso(a.date, a.time, LA);
  const end = began ? Date.parse(began) + a.minutes * 60_000 : NaN;
  if (!began || !(end <= Date.now())) return no("Pick a time that has already ended.");
  if (Date.parse(began) < Date.now() - 45 * 86_400_000) return no("That's more than 45 days back. Write to us and we'll add it.");
  const made = await addSession(me, { starts_at: began, began_at: began, ended_at: new Date(end).toISOString(), status: "done", planned_minutes: a.minutes, minutes: a.minutes, place: a.place, bucket: a.bucket, rate_cents: await rateOf(me), counted: "waiting", why: WHY.added }, kids.map((k) => ({ kid_id: k, came: true, did: a.did })));
  if ("error" in made) return no(made.code === "23P01" ? TWICE : AGAIN);
  // It was on the calendar and never started. This replaces it.
  if (a.from) await me.db.from("lula_sessions").update({ status: "canceled" }).eq("id", a.from).eq("tutor_id", me.id).eq("status", "planned");
  tellStaff(me, a.minutes, WHY.added);
  refresh();
  return ok;
}

/* The month's pay */

export async function chooseMonth(id: string, choice: "pay" | "give"): Promise<Result> {
  const me = await tutorMe();
  if (!me || (choice !== "pay" && choice !== "give")) return no(NOT_YOU);
  const { data } = await me.db.from("lula_pay").update({ choice, chose_at: new Date().toISOString() }).eq("id", id).eq("tutor_id", me.id).is("settled_at", null).select("month, cents").maybeSingle();
  if (!data) return no("That month is already settled. Write to us if something looks wrong.");
  after(async () => {
    const who = await emailOf(me.db, me.id);
    await alertStaff({ tag: "lula-pay", subject: `LULA fund: ${me.name} chose to ${choice === "pay" ? "get paid" : "give it back"}`, heading: choice === "pay" ? "A tutor is ready to be paid." : "A tutor gave their pay back.", summary: `${me.name}, ${monthText(data.month)}, ${money(data.cents)}.`, rows: [], adminPath: "/learning-network/lula/tutoring", adminLabel: "Finish it", replyTo: who?.email, todo: choice === "pay" ? "Pay them, then mark it paid." : "Record the gift, and their receipt goes out." });
  });
  refresh();
  return ok;
}
