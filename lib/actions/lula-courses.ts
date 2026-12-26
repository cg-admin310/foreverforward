"use server";

// How far kids came in an educator's courses.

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
