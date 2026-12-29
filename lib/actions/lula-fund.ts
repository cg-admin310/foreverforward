"use server";

// Forever Forward's side of tutoring: matching, checking hours, the educator
// fund, and opening educators' courses. Money and rates are for admins only,
// and nobody checks their own hours or settles their own pay.

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { loadGifts } from "@/lib/donors";
import { deliver } from "@/lib/email/notify";
import { netCash } from "@/lib/gifts";
import * as mail from "@/lib/email/lula-tutoring";
import { BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { getLulaReviewer } from "@/lib/lula/reviewer";
import { LULA_ORGS, schoolOfOrg, type School } from "@/lib/lula/school";
import { emailOf, first, parentOf, PAY_COLS, SESSION_COLS, toPay, toSession } from "@/lib/lula/tutoring";
import { dayText, LA, type PayMonth, type Session } from "@/lib/lula/tutoring-shared";
import { testsReady } from "@/lib/lula/course-tests";
import { writeOffering } from "@/lib/network/course-write";
import { zonedParts } from "@/lib/network/cohorts";
import { createAdminClient } from "@/lib/supabase/admin";

type Result<T = null> = { success: true; data: T } | { success: false; error: string };
const no = (error: string) => ({ success: false as const, error });
const ok = { success: true as const, data: null };
const AGAIN = "That didn't save. Try again.";
const STAFF = "Only Forever Forward staff can do that.";
const ADMIN = "Only a Forever Forward admin can do that.";
const Id = z.uuid();
const refresh = () => {
  revalidatePath("/lula", "layout");
  revalidatePath("/learning-network/lula", "layout");
};
async function admin() {
  const s = await getLulaReviewer();
  return s?.role === "super_admin" ? s : null;
}

export interface FundTutor {
  id: string;
  name: string;
  status: string;
  hourlyCents: number | null;
  link: string;
  place: string;
  schools: School[];
  students: number;
  monthMinutes: number;
  allMinutes: number;
  /** Paid out plus given back this calendar year. Both are income to them. */
  yearCents: number;
}
export interface FundData {
  ready: boolean;
  admin: boolean;
  me: string;
  hourlyCents: number | null;
  /** Tutoring gifts plus money put in, minus pay sent out. Pay given back never leaves. */
  balance: number;
  /** Closed months not settled yet. */
  promised: number;
  /** Hours counted that aren't in a closed month yet, at today's rates. */
  building: number;
  given: number;
  paid: number;
  /** Paid gifts to the tutoring fund, after refunds and before card fees. Test gifts and goods don't count. */
  donated: { cents: number; gifts: number };
  moves: { id: string; cents: number; note: string; on: string }[];
  tutors: FundTutor[];
  toCheck: (Session & { tutorId: string; tutor: string })[];
  months: (PayMonth & { tutorId: string | null; tutor: string })[];
  asks: { id: string; kid: string; tutor: string; status: "asked" | "invited"; since: string }[];
  kids: { id: string; name: string; school: School; parent: string }[];
  courses: { id: string; title: string; by: string; school: School; org: string; askedAt: string }[];
  totals: { minutes: number; kids: number; sessions: number };
}

export async function loadFund(): Promise<FundData | null> {
  const staff = await getLulaReviewer();
  if (!staff) return null;
  const db = createAdminClient();
  const [fund, moves, tutors, done, waiting, pay, asks, kids, courses, seats, gifts] = await Promise.all([
    db.from("lula_fund").select("hourly_cents").maybeSingle(),
    db.from("lula_fund_moves").select("id, cents, note, on_date").order("on_date", { ascending: false }).order("created_at", { ascending: false }).limit(1000),
    db.from("lula_tutors").select("member_id, display_name, status, hourly_cents, meet_link, meet_place").order("display_name").limit(300),
    db.from("lula_sessions").select("tutor_id, minutes, rate_cents, began_at, pay_id, kids:lula_session_kids(kid_id, came)").eq("status", "done").eq("counted", "ok").order("began_at", { ascending: false }).limit(10_000),
    db.from("lula_sessions").select(`${SESSION_COLS}, tutor:lula_tutors!inner(display_name)`).eq("status", "done").eq("counted", "waiting").order("began_at").limit(200),
    db.from("lula_pay").select(`${PAY_COLS}, tutor_id, tutor_name`).order("month", { ascending: false }).limit(2000),
    db.from("lula_tutoring").select("id, tutor_id, status, updated_at, kid:lula_kids!inner(member:members!inner(full_name)), tutor:lula_tutors!inner(display_name)").in("status", ["asked", "invited", "active"]).order("updated_at").limit(1000),
    db.from("lula_kids").select("kid_id, school, member:members!inner(full_name), parent:lula_parents!inner(checked_at, member:members!inner(full_name))").not("parent.checked_at", "is", null).limit(1000),
    db.from("lula_course_checks").select("course_id, asked_at, course:net_courses!inner(title, org:net_orgs!inner(slug), by:members(full_name))").eq("status", "review").order("asked_at"),
    db.from("net_org_members").select("member_id, org:net_orgs!inner(slug)").in("role", ["admin", "instructor"]).eq("status", "active").in("org.slug", LULA_ORGS),
    loadGifts({ test: false }),
  ]);
  const toTutoring = gifts.filter((g) => g.designation === "tutoring" && g.payment_status === "succeeded" && netCash(g) > 0);
  const donated = toTutoring.reduce((n, g) => n + Math.round(netCash(g) * 100), 0);
  const base = fund.data?.hourly_cents ?? null;
  const month = zonedParts(new Date().toISOString(), LA).date.slice(0, 7);
  type Done = { tutor_id: string; minutes: number; rate_cents: number | null; began_at: string; pay_id: string | null; kids: { kid_id: string; came: boolean }[] };
  const sessions = (done.data ?? []) as Done[];
  type T = { member_id: string; display_name: string; status: string; hourly_cents: number | null; meet_link: string; meet_place: string };
  const list = (tutors.data ?? []) as T[];
  const own = new Map(list.map((t) => [t.member_id, t.hourly_cents]));
  type P = Parameters<typeof toPay>[0] & { tutor_id: string | null; tutor_name: string };
  const months = ((pay.data ?? []) as unknown as P[]).map((p) => ({ ...toPay(p), tutorId: p.tutor_id, tutor: p.tutor_name }));
  const sum = (n: number[]) => n.reduce((a, b) => a + b, 0);
  const settled = (choice: "pay" | "give") => sum(months.filter((m) => m.settledAt && m.choice === choice).map((m) => m.cents));
  type A = { id: string; tutor_id: string; status: string; updated_at: string; kid: { member: { full_name: string | null } }; tutor: { display_name: string } };
  const pairs = (asks.data ?? []) as unknown as A[];
  const where = new Map<string, School[]>();
  for (const s of (seats.data ?? []) as unknown as { member_id: string; org: { slug: string } }[]) where.set(s.member_id, [...(where.get(s.member_id) ?? []), schoolOfOrg(s.org.slug)!]);
  const paid = settled("pay");
  return {
    ready: !fund.error,
    admin: staff.role === "super_admin",
    me: staff.id,
    hourlyCents: base,
    balance: sum(((moves.data ?? []) as { cents: number }[]).map((m) => m.cents)) + donated - paid,
    promised: sum(months.filter((m) => !m.settledAt).map((m) => m.cents)),
    building: Math.round(sum(sessions.filter((s) => !s.pay_id).map((s) => s.minutes * (s.rate_cents ?? own.get(s.tutor_id) ?? base ?? 0))) / 60),
    given: settled("give"),
    paid,
    donated: { cents: donated, gifts: toTutoring.length },
    moves: ((moves.data ?? []) as { id: string; cents: number; note: string; on_date: string }[]).slice(0, 30).map((m) => ({ id: m.id, cents: m.cents, note: m.note, on: m.on_date })),
    tutors: list.map((t) => {
      const mine = sessions.filter((s) => s.tutor_id === t.member_id);
      const year = month.slice(0, 4);
      return { id: t.member_id, name: t.display_name, status: t.status, hourlyCents: t.hourly_cents, link: t.meet_link, place: t.meet_place, schools: where.get(t.member_id) ?? [], students: pairs.filter((p) => p.tutor_id === t.member_id && p.status === "active").length, monthMinutes: sum(mine.filter((s) => zonedParts(s.began_at, LA).date.startsWith(month)).map((s) => s.minutes)), allMinutes: sum(mine.map((s) => s.minutes)), yearCents: sum(months.filter((m) => m.tutorId === t.member_id && m.settledAt && zonedParts(m.settledAt, LA).date.startsWith(year)).map((m) => m.cents)) };
    }),
    toCheck: (waiting.data ?? []).map((r) => ({ ...toSession(r), tutor: (r as unknown as { tutor: { display_name: string } }).tutor.display_name })),
    months,
    asks: pairs.filter((p) => p.status !== "active").map((p) => ({ id: p.id, kid: first(p.kid.member.full_name, "A kid"), tutor: p.tutor.display_name, status: p.status as "asked" | "invited", since: dayText(p.updated_at) })),
    kids: ((kids.data ?? []) as unknown as { kid_id: string; school: School; member: { full_name: string | null }; parent: { member: { full_name: string | null } } }[]).map((k) => ({ id: k.kid_id, name: first(k.member.full_name, "A kid"), school: k.school, parent: k.parent.member.full_name ?? "" })).sort((a, b) => a.name.localeCompare(b.name)),
    courses: ((courses.data ?? []) as unknown as { course_id: string; asked_at: string; course: { title: string; org: { slug: string }; by: { full_name: string | null } | null } }[]).map((c) => ({ id: c.course_id, title: c.course.title, by: c.course.by?.full_name ?? "An educator", school: schoolOfOrg(c.course.org.slug)!, org: c.course.org.slug, askedAt: dayText(c.asked_at) })),
    totals: { minutes: sum(sessions.map((s) => s.minutes)), kids: new Set(sessions.flatMap((s) => s.kids.filter((k) => k.came).map((k) => k.kid_id))).size, sessions: sessions.length },
  };
}

/* Tutors */

const Settings = z.object({
  hourly: z.number().min(0).max(500).nullable(),
  link: z.string().trim().max(300).refine((s) => !s || /^https:\/\/\S+$/.test(s), "The video link needs to start with https://"),
  place: z.string().trim().max(160),
});
export async function setTutor(tutorId: string, input: unknown): Promise<Result> {
  const staff = await getLulaReviewer();
  if (!staff) return no(STAFF);
  const r = Settings.safeParse(input);
  if (!r.success || !Id.safeParse(tutorId).success) return no(r.error?.issues[0].message ?? AGAIN);
  const cents = r.data.hourly === null ? null : Math.round(r.data.hourly * 100);
  const db = createAdminClient();
  const { data: was } = await db.from("lula_tutors").select("hourly_cents").eq("member_id", tutorId).maybeSingle();
  if (!was) return no(AGAIN);
  if (was.hourly_cents !== cents && (staff.role !== "super_admin" || staff.id === tutorId)) return no(staff.id === tutorId ? "Somebody else has to set your rate." : ADMIN);
  const { error } = await db.from("lula_tutors").update({ hourly_cents: cents, meet_link: r.data.link, meet_place: r.data.place }).eq("member_id", tutorId);
  refresh();
  return error ? no(AGAIN) : ok;
}

/** Suggests a tutor to a family. The parent still says yes. */
export async function matchKid(kidId: string, tutorId: string, area: BucketId): Promise<Result> {
  if (!(await getLulaReviewer())) return no(STAFF);
  if (!Id.safeParse(kidId).success || !Id.safeParse(tutorId).success || !BUCKETS.some((b) => b.id === area)) return no("Pick a kid and a tutor.");
  const d = await loadFund();
  const kid = d?.kids.find((k) => k.id === kidId);
  const tutor = d?.tutors.find((t) => t.id === tutorId);
  if (!kid || !tutor || tutor.status !== "approved") return no("Pick a kid and an approved tutor.");
  if (!tutor.schools.includes(kid.school)) return no(`${tutor.name} isn't an instructor in ${kid.name}'s school yet.`);
  const db = createAdminClient();
  const { data: had } = await db.from("lula_tutoring").select("status").eq("tutor_id", tutorId).eq("kid_id", kidId).maybeSingle();
  if (had && ["active", "invited"].includes(had.status)) return no("They're already matched, or waiting for the parent.");
  const { error } = await db.from("lula_tutoring").upsert({ tutor_id: tutorId, kid_id: kidId, status: "invited", bucket: area }, { onConflict: "tutor_id,kid_id" });
  if (error) return no(AGAIN);
  after(async () => {
    const p = await parentOf(db, kidId);
    if (p) await deliver(p.email, mail.tutorInvite({ ...p, from: tutor.name }), { tag: "lula-tutoring" });
  });
  refresh();
  return ok;
}

/* Hours */

export async function checkSession(id: string, minutes: number | null): Promise<Result> {
  const staff = await getLulaReviewer();
  if (!staff) return no(STAFF);
  if (!Id.safeParse(id).success || (minutes !== null && (!Number.isInteger(minutes) || minutes < 1 || minutes > 720))) return no("Enter whole minutes, up to 12 hours.");
  const db = createAdminClient();
  const { data: s } = await db.from("lula_sessions").select("tutor_id, minutes").eq("id", id).eq("counted", "waiting").maybeSingle();
  if (!s) return no("Somebody already checked that one.");
  if (s.tutor_id === staff.id) return no("Somebody else has to check your hours.");
  if (minutes !== null && minutes > s.minutes) return no("You can count fewer minutes than they logged, not more.");
  const { data, error } = await db.from("lula_sessions").update(minutes === null ? { counted: "no", checked_by: staff.id } : { counted: "ok", minutes, checked_by: staff.id }).eq("id", id).eq("counted", "waiting").select("id").maybeSingle();
  refresh();
  return error || !data ? no(AGAIN) : ok;
}

/* The fund */

export async function setRate(hourly: number): Promise<Result> {
  const staff = await admin();
  if (!staff) return no(ADMIN);
  if (!(hourly >= 0 && hourly <= 500)) return no("Enter a rate between 0 and 500 dollars an hour.");
  const { error } = await createAdminClient().from("lula_fund").upsert({ id: 1, hourly_cents: Math.round(hourly * 100), updated_by: staff.id, updated_at: new Date().toISOString() });
  refresh();
  return error ? no(AGAIN) : ok;
}
const Move = z.object({ dollars: z.number().min(-1_000_000).max(1_000_000).refine((n) => Math.round(n * 100) !== 0, "Enter an amount."), note: z.string().trim().min(3, "Say where it came from.").max(200), on: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Pick a date.") });
export async function addMoney(input: unknown): Promise<Result> {
  const staff = await admin();
  if (!staff) return no(ADMIN);
  const r = Move.safeParse(input);
  if (!r.success) return no(r.error.issues[0].message);
  const { error } = await createAdminClient().from("lula_fund_moves").insert({ cents: Math.round(r.data.dollars * 100), note: r.data.note, on_date: r.data.on, made_by: staff.id });
  refresh();
  return error ? no(AGAIN) : ok;
}

/** Records what already happened: that they were paid, or that they gave it back. Moves no money. */
export async function settleMonth(id: string, how: string): Promise<Result> {
  const staff = await admin();
  if (!staff) return no(ADMIN);
  if (!Id.safeParse(id).success) return no(AGAIN);
  const db = createAdminClient();
  const { data: row } = await db.from("lula_pay").select("tutor_id, choice, settled_at").eq("id", id).maybeSingle();
  if (!row?.choice || row.settled_at) return no("They haven't chosen yet, or it's already done.");
  if (row.tutor_id === staff.id) return no("Somebody else has to settle your pay.");
  const say = how.trim().slice(0, 200);
  if (row.choice === "pay" && say.length < 3) return no("Say how you paid them, like check 1042.");
  const at = new Date().toISOString();
  // The choice is checked again here, in case they changed it a second ago.
  const { data } = await db.from("lula_pay").update({ settled_at: at, settled_by: staff.id, how: row.choice === "pay" ? say : "" }).eq("id", id).eq("choice", row.choice).is("settled_at", null).select("id, number, month, cents, choice, tutor_name").maybeSingle();
  if (!data) return no("They just changed their choice. Look again.");
  after(async () => {
    const to = row.tutor_id ? await emailOf(db, row.tutor_id) : null;
    if (to) await deliver(to.email, data.choice === "pay" ? mail.paidOut({ name: to.name, month: data.month, cents: data.cents, how: say }) : mail.gaveBack({ name: data.tutor_name, month: data.month, cents: data.cents, date: dayText(at), number: data.number, id: data.id }), { tag: "lula-pay" });
  });
  refresh();
  return ok;
}

/* Courses */

/** Opens an educator's course to their school, or sends it back with a note. */
export async function answerCourse(courseId: string, open: boolean, note: string): Promise<Result> {
  const staff = await getLulaReviewer();
  if (!staff) return no(STAFF);
  if (!Id.safeParse(courseId).success) return no(AGAIN);
  const say = note.trim().slice(0, 1000);
  if (!open && say.length < 5) return no("Say what to change.");
  const db = createAdminClient();
  const { data: c } = await db.from("net_courses").select("id, title, org_id, created_by, check:lula_course_checks!inner(status)").eq("id", courseId).maybeSingle();
  if (!c) return no(AGAIN);
  if (open) {
    const bad = await testsReady(db, courseId);
    if (bad) return no(bad);
    const { error } = await db.from("net_courses").update({ status: "published" }).eq("id", courseId);
    if (error) return no(AGAIN);
    const r = await writeOffering(db, { orgId: c.org_id, isHost: false, memberId: staff.id }, { courseId, delivery: "self_paced", priceCents: 0, startsOn: null, endsOn: null, scheduleNote: "", status: "active", showLeaderboard: false });
    if (!r.success) return no(r.error ?? AGAIN);
    if (c.created_by) await db.from("net_offerings").update({ instructor_id: c.created_by }).eq("org_id", c.org_id).eq("course_id", courseId);
  }
  const { error } = await db.from("lula_course_checks").update({ status: open ? "open" : "changes", note: open ? "" : say, checked_by: staff.id }).eq("course_id", courseId);
  if (error) return no(AGAIN);
  after(async () => {
    const to = c.created_by ? await emailOf(db, c.created_by) : null;
    if (to) await deliver(to.email, mail.courseAnswer({ name: to.name, title: c.title, open, note: say }), { tag: "lula-course" });
  });
  refresh();
  return ok;
}
