"use server";

// How far kids came in an educator's courses.

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { alertStaff } from "@/lib/email/notify";
import { testsProblem } from "@/lib/lula/course-tests";
import { KID_LENS, OTHER_STYLES } from "@/lib/lula/styles";
import { orgOf, schoolOfOrg, type School } from "@/lib/lula/school";
import { getLulaPlayer } from "@/lib/lula/server";
import { createAdminClient } from "@/lib/supabase/admin";

export interface GrowthRow {
  id: string;
  title: string;
  org: string;
  school: School;
  status: string;
  thisQuarter: boolean;
  /** Kids who took both checks. */
  both: number;
  /** Average scores out of 100. Null until enough kids have finished to keep any one kid private. */
  all: { before: number; after: number } | null;
  /** The third who started lowest. */
  low: { before: number; after: number; count: number } | null;
}
const ENOUGH = 5;
const LOW_ENOUGH = 3;

export async function courseGrowth(): Promise<GrowthRow[]> {
  const me = await getLulaPlayer();
  if (!me?.canTeach) return [];
  const db = createAdminClient();
  const { data: courses } = await db.from("net_courses").select("id, title, status, created_at, org:net_orgs!inner(slug)").in("org.slug", me.teaches.map(orgOf)).eq("created_by", me.memberId).order("created_at", { ascending: false }).limit(60);
  if (!courses?.length) return [];
  const { data: enrolled } = await db.from("net_enrollments").select("id, offering:net_offerings!inner(course_id)").in("offering.course_id", courses.map((c) => c.id)).limit(2000);
  const courseOf = new Map((enrolled ?? []).map((e) => [e.id as string, (e.offering as unknown as { course_id: string }).course_id]));
  const scores = new Map<string, { before?: number; after?: number }>();
  const ids = [...courseOf.keys()];
  for (let i = 0; i < ids.length; i += 150) {
    const { data } = await db.from("net_attempts").select("enrollment_id, kind, score, total").in("enrollment_id", ids.slice(i, i + 150)).in("kind", ["pretest", "posttest"]).order("created_at");
    for (const a of data ?? []) {
      if (!a.total) continue;
      const s = scores.get(a.enrollment_id) ?? {};
      const pct = (100 * a.score) / a.total;
      // The first check before, and the first one after. Retakes don't count as growth.
      if (a.kind === "pretest") s.before ??= pct;
      else s.after ??= pct;
      scores.set(a.enrollment_id, s);
    }
  }
  const now = new Date();
  const quarter = Date.UTC(now.getUTCFullYear(), Math.floor(now.getUTCMonth() / 3) * 3, 1);
  const avg = (n: number[]) => Math.round(n.reduce((a, b) => a + b, 0) / n.length);
  return courses.map((c) => {
    const pairs = [...scores].flatMap(([id, s]) => (courseOf.get(id) === c.id && s.before !== undefined && s.after !== undefined ? [{ b: s.before, a: s.after }] : [])).sort((x, y) => x.b - y.b);
    const low = pairs.slice(0, Math.floor(pairs.length / 3));
    return {
      id: c.id,
      title: c.title,
      org: (c.org as unknown as { slug: string }).slug,
      school: schoolOfOrg((c.org as unknown as { slug: string }).slug)!,
      status: c.status,
      thisQuarter: Date.parse(c.created_at) >= quarter,
      both: pairs.length,
      all: pairs.length >= ENOUGH ? { before: avg(pairs.map((p) => p.b)), after: avg(pairs.map((p) => p.a)) } : null,
      low: low.length >= LOW_ENOUGH ? { before: avg(low.map((p) => p.b)), after: avg(low.map((p) => p.a)), count: low.length } : null,
    };
  });
}

/* The lessons page */

export interface MyLesson {
  id: string;
  title: string;
  /** Which versions a kid can open besides the educator's own. */
  styles: { id: string; name: string; state: "ready" | "hidden" | "waiting" }[];
}
export interface MyCourse extends GrowthRow {
  /** Forever Forward opened it, so kids can take it. */
  open: boolean;
  lessons: MyLesson[];
  before: number;
  after: number;
  /** Where it is with Forever Forward. Null: not sent yet. */
  check: { status: "review" | "open" | "changes"; note: string } | null;
  /** Someone has taken a check, so replacing it would break their score. */
  taken: boolean;
}
export async function myCourses(): Promise<MyCourse[]> {
  const rows = await courseGrowth();
  if (!rows.length) return [];
  const db = createAdminClient();
  const ids = rows.map((r) => r.id);
  const [{ data: offs }, { data: items }, { data: qs }, { data: checks }, { data: tries }] = await Promise.all([
    db.from("net_offerings").select("course_id").in("course_id", ids).eq("status", "active"),
    db.from("net_course_items").select("course_id, lesson:net_lessons!inner(id, title, variants:net_lesson_variants(style, lens, blocked, owner_member_id))").in("course_id", ids).eq("kind", "lesson").order("position"),
    db.from("net_questions").select("course_id, kind").in("course_id", ids).in("kind", ["pretest", "posttest"]).limit(5000),
    db.from("lula_course_checks").select("course_id, status, note").in("course_id", ids),
    db.from("net_attempts").select("enrollment:net_enrollments!inner(offering:net_offerings!inner(course_id))").in("kind", ["pretest", "posttest"]).in("enrollment.offering.course_id", ids).limit(2000),
  ]);
  type Item = { course_id: string; lesson: { id: string; title: string; variants: { style: string; lens: string; blocked: boolean; owner_member_id: string | null }[] } };
  const taken = new Set(((tries ?? []) as unknown as { enrollment: { offering: { course_id: string } } }[]).map((t) => t.enrollment.offering.course_id));
  return rows.map((r) => ({
    ...r,
    open: r.status === "published" && (offs ?? []).some((o) => o.course_id === r.id),
    before: (qs ?? []).filter((q) => q.course_id === r.id && q.kind === "pretest").length,
    after: (qs ?? []).filter((q) => q.course_id === r.id && q.kind === "posttest").length,
    check: ((checks ?? []).find((c) => c.course_id === r.id) as MyCourse["check"] | undefined) ?? null,
    taken: taken.has(r.id),
    lessons: ((items ?? []) as unknown as Item[]).filter((i) => i.course_id === r.id).map(({ lesson: l }) => ({
      id: l.id,
      title: l.title,
      styles: OTHER_STYLES.map((s) => {
        const v = l.variants.find((x) => x.style === s.id && x.lens === KID_LENS && !x.owner_member_id);
        return { ...s, state: !v ? ("waiting" as const) : v.blocked ? ("hidden" as const) : ("ready" as const) };
      }),
    })),
  }));
}

type Result = { success: true } | { success: false; error: string };
const no = (error: string): Result => ({ success: false, error });

/** Sends a finished course to Forever Forward, who opens it to kids. */
export async function sendCourse(courseId: string): Promise<Result> {
  const c = (await myCourses()).find((x) => x.id === courseId);
  if (!c) return no("That course isn't yours.");
  if (!c.lessons.length) return no("Add a lesson first.");
  const bad = testsProblem(c.before, c.after);
  if (bad) return no(bad);
  if (c.open) return no("It's already open to kids.");
  if (c.check?.status === "review") return no("It's already with Forever Forward.");
  const { error } = await createAdminClient().from("lula_course_checks").upsert({ course_id: courseId, status: "review", note: "", asked_at: new Date().toISOString() });
  if (error) return no("That didn't send. Try again.");
  after(() => alertStaff({ tag: "lula-course", subject: `Lula course to read: ${c.title}`, heading: "A course is ready to open.", summary: `An educator finished ${c.title}. Kids can't take it until you open it.`, rows: [["Lessons", String(c.lessons.length)], ["School", c.school]], adminPath: "/learning-network/lula/tutoring", adminLabel: "Read it" }));
  revalidatePath("/lula", "layout");
  revalidatePath("/learning-network/lula", "layout");
  return { success: true };
}

/** One version of one of this educator's lessons, to read before kids do. */
export async function readStyle(lessonId: string, style: string): Promise<{ body: string } | null> {
  if (!(await myCourses()).some((c) => c.lessons.some((l) => l.id === lessonId))) return null;
  const { data } = await createAdminClient().from("net_lesson_variants").select("body").eq("lesson_id", lessonId).eq("style", style).eq("lens", KID_LENS).is("owner_member_id", null).maybeSingle();
  return data ? { body: data.body } : null;
}
/** "hide" keeps kids from opening it, "show" undoes that, "again" throws it away so it gets written again. */
export async function changeStyle(lessonId: string, style: string, act: "hide" | "show" | "again"): Promise<Result> {
  if (!(await myCourses()).some((c) => c.lessons.some((l) => l.id === lessonId))) return no("That lesson isn't yours.");
  const db = createAdminClient();
  const at = <T extends { eq: (a: string, b: string) => T; is: (a: string, b: null) => T }>(q: T) => q.eq("lesson_id", lessonId).eq("style", style).eq("lens", KID_LENS).is("owner_member_id", null);
  const { error } = act === "again" ? await at(db.from("net_lesson_variants").delete().eq("source", "ai")) : await at(db.from("net_lesson_variants").update({ blocked: act === "hide" }));
  if (act === "again") await db.from("lula_style_tries").delete().eq("lesson_id", lessonId).eq("style", style);
  revalidatePath("/lula/studio", "layout");
  return error ? no("That didn't save. Try again.") : { success: true };
}
