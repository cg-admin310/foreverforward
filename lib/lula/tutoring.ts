import "server-only";
// Tutoring: who works with whom, sessions, and how a kid is doing. Nothing here
// checks who is asking. Callers do.

import { lastCredited } from "@/lib/lula/credited";
import { BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { trackRecord, type TrackRecord } from "@/lib/lula/record";
import { cleanSave } from "@/lib/lula/save";
import { LULA_ORGS, type School } from "@/lib/lula/school";
import { getLulaPlayer } from "@/lib/lula/server";
import { TUTOR_COLS, type Tutor } from "@/lib/lula/tutors";
import { createAdminClient, type AdminClient } from "@/lib/supabase/admin";
import type { PayMonth, Session } from "./tutoring-shared";

export const first = (n: string | null | undefined, or = "Your student") => (n ?? "").trim().split(/\s+/)[0] || or;
type Named = { full_name: string | null };

export interface TutorMe {
  db: AdminClient;
  id: string;
  name: string;
  teaches: School[];
  tutor: Tutor & { hourly_cents: number | null; meet_link: string; meet_place: string };
}
/** The signed-in educator with a profile, or null. */
export async function tutorMe(): Promise<TutorMe | null> {
  const me = await getLulaPlayer();
  if (!me?.canTeach) return null;
  const db = createAdminClient();
  const { data } = await db.from("lula_tutors").select(`${TUTOR_COLS}, hourly_cents, meet_link, meet_place`).eq("member_id", me.memberId).maybeSingle();
  const tutor = data as unknown as TutorMe["tutor"] | null;
  return tutor ? { db, id: me.memberId, name: tutor.display_name, teaches: me.teaches, tutor } : null;
}

export interface Pairing {
  id: string;
  kid: string;
  name: string;
  grade: number;
  school: School;
  status: "asked" | "invited" | "active" | "ended" | "declined";
  bucket: BucketId;
  note: string;
  goal: string;
}
/** This tutor's kids. Only ones whose parent has talked with us, in a school they teach. */
export async function pairingsOf(db: AdminClient, tutorId: string, teaches: School[]): Promise<Pairing[]> {
  const { data } = await db
    .from("lula_tutoring")
    .select("id, kid_id, status, bucket, note, goal, kid:lula_kids!inner(grade, school, member:members!inner(full_name), parent:lula_parents!inner(checked_at))")
    .eq("tutor_id", tutorId)
    .in("status", ["asked", "invited", "active"])
    .order("created_at");
  type Row = { id: string; kid_id: string; status: Pairing["status"]; bucket: BucketId; note: string; goal: string; kid: { grade: number; school: School; member: Named; parent: { checked_at: string | null } } };
  return ((data ?? []) as unknown as Row[])
    .filter((r) => r.kid.parent.checked_at && teaches.includes(r.kid.school))
    .map((r) => ({ id: r.id, kid: r.kid_id, name: first(r.kid.member.full_name), grade: r.kid.grade, school: r.kid.school, status: r.status, bucket: r.bucket, note: r.note, goal: r.goal }));
}

export const SESSION_COLS = "id, tutor_id, starts_at, planned_minutes, place, bucket, plan, status, began_at, ended_at, minutes, counted, why, kids:lula_session_kids(kid_id, came, went, did, thanks, kid:lula_kids!inner(member:members!inner(full_name)))";
export function toSession(row: unknown): Session & { tutorId: string } {
  const r = row as { id: string; tutor_id: string; starts_at: string; planned_minutes: number; place: Session["place"]; bucket: BucketId; plan: string; status: Session["status"]; began_at: string | null; ended_at: string | null; minutes: number; counted: Session["counted"]; why: string; kids: { kid_id: string; came: boolean | null; went: number | null; did: string; thanks: number | null; kid: { member: Named } }[] };
  return {
    id: r.id,
    tutorId: r.tutor_id,
    startsAt: r.starts_at,
    planned: r.planned_minutes,
    place: r.place,
    bucket: r.bucket,
    plan: r.plan,
    status: r.status,
    beganAt: r.began_at,
    endedAt: r.ended_at,
    minutes: r.minutes,
    counted: r.counted,
    why: r.why,
    kids: r.kids.map((k) => ({ id: k.kid_id, name: first(k.kid.member.full_name), came: k.came, went: k.went, did: k.did, thanks: k.thanks })),
  };
}

export const PAY_COLS = "id, number, month, minutes, cents, choice, settled_at, how";
export const toPay = (r: { id: string; number: number; month: string; minutes: number; cents: number; choice: PayMonth["choice"]; settled_at: string | null; how: string }): PayMonth => ({ id: r.id, number: r.number, month: r.month, minutes: r.minutes, cents: r.cents, choice: r.choice, settledAt: r.settled_at, how: r.how });

/** Takes a kid out of what's planned with a tutor, and cancels what's left empty. */
export async function dropFromPlans(db: AdminClient, tutorId: string, kidId: string): Promise<void> {
  const { data } = await db.from("lula_sessions").select("id, kids:lula_session_kids(kid_id)").eq("tutor_id", tutorId).eq("status", "planned");
  for (const s of (data ?? []) as { id: string; kids: { kid_id: string }[] }[]) {
    if (!s.kids.some((k) => k.kid_id === kidId)) continue;
    if (s.kids.length === 1) await db.from("lula_sessions").update({ status: "canceled" }).eq("id", s.id).eq("status", "planned");
    else await db.from("lula_session_kids").delete().eq("session_id", s.id).eq("kid_id", kidId);
  }
}

export interface KidClass {
  enrollmentId: string;
  courseId: string;
  title: string;
  percent: number;
  done: boolean;
  before: number | null;
  after: number | null;
  /** What they still got wrong, on the after check if they took it. */
  missed: { ask: string; right: string }[];
}
export interface KidProgress {
  points: { id: BucketId; name: string; color: string; n: number }[];
  record: TrackRecord;
  classes: KidClass[];
  recent: { line: string; at: string }[];
}
export async function kidProgress(db: AdminClient, kidId: string): Promise<KidProgress> {
  const [{ data: saved }, { data: rows }, { data: recent }, credited] = await Promise.all([
    db.from("lula_progress").select("save").eq("member_id", kidId).maybeSingle(),
    db.from("net_enrollments").select("id, percent, status, attempts:net_attempts(kind, score, total, answers, created_at), offering:net_offerings!inner(course:net_courses!inner(id, title), org:net_orgs!inner(slug))").eq("member_id", kidId).in("offering.org.slug", LULA_ORGS).order("created_at", { ascending: false }).limit(30),
    db.from("lula_activity").select("line, at").eq("kid_id", kidId).in("kind", ["learn", "play", "make"]).order("at", { ascending: false }).limit(8),
    lastCredited(db, [kidId]),
  ]);
  const kept = cleanSave(saved?.save);
  const save = { ...kept, learned: Math.max(kept.learned, credited(kidId)) };
  type Try = { kind: string; score: number; total: number; answers: Record<string, number>; created_at: string };
  const list = ((rows ?? []) as unknown as { id: string; percent: number; status: string; attempts: Try[]; offering: { course: { id: string; title: string } } }[]).map((e) => {
    const tries = [...e.attempts].sort((a, b) => a.created_at.localeCompare(b.created_at));
    return { e, pre: tries.find((t) => t.kind === "pretest" && t.total > 0), post: tries.find((t) => t.kind === "posttest" && t.total > 0) };
  });
  const asked = [...new Set(list.flatMap((x) => Object.keys((x.post ?? x.pre)?.answers ?? {})))].slice(0, 200);
  const { data: qs } = asked.length ? await db.from("net_questions").select("id, prompt, options, correct_index").in("id", asked) : { data: [] };
  const byId = new Map(((qs ?? []) as { id: string; prompt: string; options: string[]; correct_index: number }[]).map((q) => [q.id, q]));
  const pct = (t?: Try) => (t ? Math.round((100 * t.score) / t.total) : null);
  const classes: KidClass[] = list.map(({ e, pre, post }) => ({
      enrollmentId: e.id,
      courseId: e.offering.course.id,
      title: e.offering.course.title,
      percent: Math.round(Number(e.percent)),
      done: e.status === "completed",
      before: pct(pre),
      after: pct(post),
      missed: Object.entries((post ?? pre)?.answers ?? {}).flatMap(([id, a]) => {
        const q = byId.get(id);
        return q && q.correct_index !== a ? [{ ask: q.prompt, right: q.options[q.correct_index] ?? "" }] : [];
      }).slice(0, 8),
    }));
  return {
    points: BUCKETS.map((b) => ({ id: b.id, name: b.name, color: b.color, n: save.points[b.id] })),
    record: trackRecord(save, classes.map(({ title, before, after, percent, done }) => ({ title, before, after, percent, done }))),
    classes,
    recent: (recent ?? []) as { line: string; at: string }[],
  };
}

/** Where to write to a kid's parent. Null until they've confirmed their email. */
export async function parentOf(db: AdminClient, kidId: string): Promise<{ email: string; name: string; kid: string } | null> {
  const { data } = await db.from("lula_kids").select("kid:members!inner(full_name), parent:lula_parents!inner(verified_email, verified_at, member:members!inner(full_name))").eq("kid_id", kidId).maybeSingle();
  const p = data?.parent as unknown as { verified_email: string; verified_at: string | null; member: Named } | null;
  if (!p?.verified_at || !p.verified_email) return null;
  return { email: p.verified_email, name: p.member.full_name ?? "", kid: first((data!.kid as unknown as Named).full_name, "Your kid") };
}
export async function emailOf(db: AdminClient, memberId: string): Promise<{ email: string; name: string } | null> {
  const { data } = await db.from("members").select("email, full_name").eq("id", memberId).maybeSingle();
  return data?.email ? { email: data.email, name: data.full_name ?? "" } : null;
}
