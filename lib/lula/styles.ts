import "server-only";
// An educator writes a lesson once. This writes it again as a story, in
// pictures and in steps, so every kid can open the one that fits. The quiz and
// the checks stay the same. If a lesson changes, its other versions are thrown
// away (see writeLesson) and get written again.

import { READERS } from "@/lib/lula/course-maker";
import { LULA_ORGS, schoolOfOrg, type School } from "@/lib/lula/school";
import { DEFAULT_LENS, LEARNING_LENSES, LEARNING_STYLES, TEEN_STANDARD_LENS } from "@/lib/network/constants";
import { saveVariant, streamRewrite, type EngineRequest } from "@/lib/network/engine";
import type { AdminClient } from "@/lib/supabase/admin";

export const OTHER_STYLES = LEARNING_STYLES.filter((s) => s.id !== "standard").map((s) => ({ id: s.id, name: s.label }));
export const KID_LENS = TEEN_STANDARD_LENS;
const TRIES = 3;

interface Todo {
  lesson: { id: string; title: string; body: string; key_points: string[]; updated_at: string };
  style: string;
  school: School;
}
/** Versions that haven't been written. `quietFor`: skip lessons changed this recently (ms), because someone's still typing. */
export async function missingStyles(db: AdminClient, opts: { courseId?: string; quietFor?: number } = {}): Promise<Todo[]> {
  let q = db.from("net_course_items").select("lesson:net_lessons!inner(id, title, body, key_points, updated_at, org:net_orgs!inner(slug)), course:net_courses!inner(status)").eq("kind", "lesson").in("lesson.org.slug", LULA_ORGS).neq("course.status", "archived");
  if (opts.courseId) q = q.eq("course_id", opts.courseId);
  const { data } = await q.limit(1000);
  type Row = { lesson: Todo["lesson"] & { org: { slug: string } } };
  const lessons = [...new Map(((data ?? []) as unknown as Row[]).map((r) => [r.lesson.id, r.lesson])).values()].filter((l) => l.body.trim().length > 60 && Date.now() - Date.parse(l.updated_at) >= (opts.quietFor ?? 0));
  if (!lessons.length) return [];
  const have = new Set<string>();
  for (let i = 0; i < lessons.length; i += 100) {
    const ids = lessons.slice(i, i + 100).map((l) => l.id);
    const [{ data: made }, { data: tried }] = await Promise.all([
      db.from("net_lesson_variants").select("lesson_id, style").in("lesson_id", ids).eq("lens", KID_LENS).is("owner_member_id", null),
      db.from("lula_style_tries").select("lesson_id, style, tries, at").in("lesson_id", ids),
    ]);
    for (const m of made ?? []) have.add(`${m.lesson_id}:${m.style}`);
    const byId = new Map(lessons.map((l) => [l.id, l]));
    for (const t of tried ?? []) {
      const fresh = Date.parse(t.at) > Date.parse(byId.get(t.lesson_id)!.updated_at);
      // Given up on, or being written right now by somebody else.
      if (fresh && (t.tries >= TRIES || Date.now() - Date.parse(t.at) < 4 * 60_000)) have.add(`${t.lesson_id}:${t.style}`);
    }
  }
  return lessons.flatMap((l) => OTHER_STYLES.filter((s) => !have.has(`${l.id}:${s.id}`)).map((s) => ({ lesson: { ...l, key_points: Array.isArray(l.key_points) ? l.key_points : [] }, style: s.id, school: schoolOfOrg(l.org.slug)! })));
}

export async function writeStyle(db: AdminClient, t: Todo): Promise<boolean> {
  const { data: had } = await db.from("lula_style_tries").select("tries, at").eq("lesson_id", t.lesson.id).eq("style", t.style).maybeSingle();
  const tries = had && Date.parse(had.at) > Date.parse(t.lesson.updated_at) ? had.tries + 1 : 1;
  await db.from("lula_style_tries").upsert({ lesson_id: t.lesson.id, style: t.style, tries, at: new Date().toISOString() });
  const req: EngineRequest = { style: t.style, lens: DEFAULT_LENS, lensLabel: LEARNING_LENSES.find((l) => l.id === DEFAULT_LENS)!.label, audience: "teen", readers: READERS[t.school] };
  try {
    const final = await streamRewrite(t.lesson, req, "full").finalMessage();
    const body = final.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim();
    if (final.stop_reason !== "end_turn" || body.length < 60) return false;
    // The educator may have changed the lesson while this was being written.
    const { data: now } = await db.from("net_lessons").select("body").eq("id", t.lesson.id).maybeSingle();
    if (now?.body !== t.lesson.body) return false;
    await saveVariant(db, t.lesson.id, req, body, null);
    return true;
  } catch (e) {
    console.error("Lesson style failed:", t.style, e instanceof Error ? e.message : e);
    return false;
  }
}

/** Three at a time. Starts nothing new after `until`, so the request can finish. */
export async function writeStyles(db: AdminClient, todo: Todo[], until: number, onEach?: (done: number) => void): Promise<number> {
  const line = [...todo];
  let done = 0;
  let good = 0;
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (line.length && Date.now() < until) {
        if (await writeStyle(db, line.shift()!)) good++;
        onEach?.(++done);
      }
    })
  );
  return good;
}
