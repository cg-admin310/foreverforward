// The partner save path: lessons, courses and offerings, with every rule a
// partner admin's builder enforces. The builder's server actions call these
// after checking who's asking; the seed script calls them directly to create
// partner organizations' starter content, so it follows the same rules.
//
// Not a server action module: nothing here checks the session. Callers must.

import { MAX_SPONSOR_SLOTS, slugify } from "@/lib/network/constants";
import type { AdminClient } from "@/lib/supabase/admin";
import type { ActionResult, CourseStatus, Delivery, GlossaryEntry, ItemKind, QuestionKind } from "@/lib/network/types";

/** Who is writing: the org, whether it's the host (Forever Forward), and the member doing it. */
export interface WriteCtx {
  orgId: string;
  isHost: boolean;
  memberId: string | null;
}

const DENIED = { success: false as const, error: "You don't have access to do that." };

export interface QuestionInput {
  prompt: string;
  options: string[];
  correct_index: number;
  explanation?: string | null;
  /** Stable key within one quiz or test form ("q1"). Only syncQuestions uses it. */
  key?: string;
  /** The chapter objective this question checks ("connected.2"). Only syncQuestions uses it. */
  objective?: string | null;
}

export interface LessonInput {
  id?: string;
  title: string;
  topic: string;
  summary: string;
  body: string;
  keyPoints: string[];
  estMinutes: number | null;
  isShared: boolean;
  status: "draft" | "published";
  questions: QuestionInput[];
  /** The lesson's stable key in the content files. Left as it is when not given. */
  seedKey?: string;
  /** Terms the lesson introduces. Left as it is when not given. */
  glossary?: GlossaryEntry[];
  /**
   * "replace" (the default, what the lesson editor does) deletes the quiz and
   * writes it again. "sync" updates questions in place by key, so their ids
   * survive (see syncQuestions).
   */
  questionMode?: "replace" | "sync";
}

export interface CourseSaveInput {
  title: string;
  summary: string;
  audience: string;
  coverImageUrl: string | null;
  estMinutes: number | null;
  passThreshold: number;
  isShared: boolean;
  status: CourseStatus;
  items: { id?: string; kind: ItemKind; title: string; body: string; lessonId: string | null; sponsorId?: string | null }[];
  tests: Record<"pretest" | "posttest" | "final", QuestionInput[]>;
}

export interface OfferingInput {
  courseId: string;
  delivery: Delivery;
  priceCents: number;
  startsOn: string | null;
  endsOn: string | null;
  scheduleNote: string;
  status: "active" | "inactive";
  showLeaderboard?: boolean;
}

export function cleanQuestions(input: QuestionInput[]): { rows?: QuestionInput[]; error?: string } {
  const rows: QuestionInput[] = [];
  for (const [i, q] of input.entries()) {
    const prompt = (q.prompt ?? "").trim();
    const options = (q.options ?? []).map((o) => (o ?? "").trim());
    const filled = options.filter(Boolean);
    if (!prompt && filled.length === 0) continue; // an untouched blank question
    if (!prompt) return { error: `Question ${i + 1} needs a question.` };
    if (filled.length < 2) return { error: `Question ${i + 1} needs at least two answers.` };
    if (!options[q.correct_index]) return { error: `Mark the right answer for question ${i + 1}.` };
    const correctText = options[q.correct_index];
    const row: QuestionInput = {
      prompt,
      options: filled,
      correct_index: filled.indexOf(correctText),
      explanation: q.explanation?.trim() || null,
    };
    if (typeof q.key === "string" && q.key.trim()) row.key = q.key.trim();
    if (typeof q.objective === "string" && q.objective.trim()) row.objective = q.objective.trim();
    rows.push(row);
  }
  return { rows };
}

/** Cleans a glossary: trimmed, blanks dropped, one entry per term (first wins). */
export function cleanGlossary(input: GlossaryEntry[] | null | undefined): GlossaryEntry[] {
  const seen = new Set<string>();
  const out: GlossaryEntry[] = [];
  for (const g of Array.isArray(input) ? input : []) {
    const term = typeof g?.term === "string" ? g.term.trim() : "";
    const meaning = typeof g?.meaning === "string" ? g.meaning.trim() : "";
    if (!term || !meaning || seen.has(term.toLowerCase())) continue;
    seen.add(term.toLowerCase());
    out.push({ term, meaning });
  }
  return out;
}

export async function replaceQuestions(
  db: AdminClient,
  scope: { kind: QuestionKind; lessonId?: string; courseId?: string },
  rows: QuestionInput[]
): Promise<string | null> {
  let del = db.from("net_questions").delete().eq("kind", scope.kind);
  del = scope.kind === "lesson" ? del.eq("lesson_id", scope.lessonId!) : del.eq("course_id", scope.courseId!);
  const { error: delError } = await del;
  if (delError) return delError.message;
  if (rows.length === 0) return null;
  const { error } = await db.from("net_questions").insert(
    rows.map((q, i) => ({
      kind: scope.kind,
      lesson_id: scope.kind === "lesson" ? scope.lessonId : null,
      course_id: scope.kind === "lesson" ? null : scope.courseId,
      position: i,
      prompt: q.prompt,
      options: q.options,
      correct_index: q.correct_index,
      explanation: q.explanation ?? null,
    }))
  );
  return error?.message ?? null;
}

/** The key a question is matched by: its own, or "q<n>" by its place in the list. */
export function questionKey(q: Pick<QuestionInput, "key">, position: number): string {
  return (typeof q.key === "string" && q.key.trim()) || `q${position + 1}`;
}

/**
 * Brings one quiz or test form in line with `rows` without replacing it:
 * questions are matched by `seed_key` and updated in place, so their ids (and
 * the past answers that point at them) survive a rewording. New keys are
 * inserted; rows whose key is no longer in `rows` are deleted.
 *
 * Rows saved before keys existed (seed_key NULL) are matched once, by
 * position, and stamped with the key. Any of those left over are deleted.
 *
 * Used by the seed for Forever Forward's lesson quizzes and course tests.
 * The builders keep using replaceQuestions. Returns an error message, or null.
 */
export async function syncQuestions(
  db: AdminClient,
  scope: { kind: QuestionKind; lessonId?: string; courseId?: string },
  rows: QuestionInput[]
): Promise<string | null> {
  const ownerId = scope.kind === "lesson" ? scope.lessonId : scope.courseId;
  if (!ownerId) return "A question set needs a lesson or a course.";

  const keys = rows.map((q, i) => questionKey(q, i));
  const repeated = keys.find((k, i) => keys.indexOf(k) !== i);
  if (repeated) return `Two questions share the key "${repeated}".`;

  let find = db
    .from("net_questions")
    .select("id, seed_key, position, prompt, options, correct_index, explanation, objective_key")
    .eq("kind", scope.kind);
  find = scope.kind === "lesson" ? find.eq("lesson_id", ownerId) : find.eq("course_id", ownerId);
  const { data: found, error: findError } = await find.order("position").order("id");
  if (findError) return findError.message;

  interface Existing {
    id: string;
    seed_key: string | null;
    position: number;
    prompt: string;
    options: unknown;
    correct_index: number;
    explanation: string | null;
    objective_key: string | null;
  }
  const existing = (found ?? []) as Existing[];
  const byKey = new Map<string, Existing>();
  const unkeyed: Existing[] = [];
  const spare: Existing[] = [];
  for (const row of existing) {
    if (!row.seed_key) unkeyed.push(row);
    else if (byKey.has(row.seed_key)) spare.push(row);
    else byKey.set(row.seed_key, row);
  }

  const kept = new Set<string>();
  const inserts: Record<string, unknown>[] = [];
  for (const [position, q] of rows.entries()) {
    const key = keys[position];
    const want = {
      seed_key: key,
      position,
      prompt: q.prompt,
      options: q.options,
      correct_index: q.correct_index,
      explanation: q.explanation ?? null,
      objective_key: q.objective ?? null,
    };
    // A row with this key; failing that, the keyless row sitting in this place.
    let match = byKey.get(key);
    if (!match) {
      const at = unkeyed.findIndex((r) => r.position === position && !kept.has(r.id));
      if (at >= 0) match = unkeyed[at];
    }
    if (!match) {
      inserts.push({
        ...want,
        kind: scope.kind,
        lesson_id: scope.kind === "lesson" ? ownerId : null,
        course_id: scope.kind === "lesson" ? null : ownerId,
      });
      continue;
    }
    kept.add(match.id);
    const same =
      match.seed_key === want.seed_key &&
      match.position === want.position &&
      match.prompt === want.prompt &&
      JSON.stringify(match.options ?? []) === JSON.stringify(want.options) &&
      match.correct_index === want.correct_index &&
      (match.explanation ?? null) === want.explanation &&
      (match.objective_key ?? null) === want.objective_key;
    if (same) continue;
    const { error } = await db.from("net_questions").update(want).eq("id", match.id);
    if (error) return error.message;
  }

  if (inserts.length) {
    const { error } = await db.from("net_questions").insert(inserts);
    if (error) return error.message;
  }

  // Last, so a failure above never leaves a quiz short.
  const gone = [...unkeyed, ...spare, ...byKey.values()].filter((r) => !kept.has(r.id)).map((r) => r.id);
  if (gone.length) {
    const { error } = await db.from("net_questions").delete().in("id", gone);
    if (error) return error.message;
  }
  return null;
}

export async function uniqueCourseSlug(db: AdminClient, orgId: string, title: string): Promise<string> {
  const root = slugify(title) || "course";
  let candidate = root;
  for (let i = 2; i < 40; i++) {
    const { data } = await db
      .from("net_courses")
      .select("id")
      .eq("org_id", orgId)
      .eq("slug", candidate)
      .maybeSingle();
    if (!data) return candidate;
    candidate = `${root}-${i}`;
  }
  return `${root}-${Date.now()}`;
}

export async function writeLesson(db: AdminClient, ctx: WriteCtx, input: LessonInput): Promise<ActionResult<{ id: string }>> {
  const orgId = ctx.orgId;
  const title = input.title.trim();
  if (title.length < 2) return { success: false, error: "Give the lesson a title." };
  const cleaned = cleanQuestions(input.questions);
  if (!cleaned.rows) return { success: false, error: cleaned.error };

  const row: Record<string, unknown> & { body: string; key_points: string[] } = {
    title: title.slice(0, 160),
    topic: input.topic || "general",
    summary: input.summary.trim() || null,
    body: input.body,
    key_points: input.keyPoints.map((p) => p.trim()).filter(Boolean).slice(0, 12),
    est_minutes: input.estMinutes && input.estMinutes > 0 ? Math.round(input.estMinutes) : null,
    is_shared: ctx.isHost ? !!input.isShared : false,
    status: input.status === "draft" ? "draft" : "published",
  };
  // Only written when the caller sends them, so the lesson editor (which
  // doesn't) never clears a seeded lesson's key or glossary.
  if (input.seedKey?.trim()) row.seed_key = input.seedKey.trim();
  if (input.glossary !== undefined) row.glossary = cleanGlossary(input.glossary);

  let id = input.id;
  if (id) {
    const { data: existing } = await db
      .from("net_lessons")
      .select("org_id, body, key_points")
      .eq("id", id)
      .maybeSingle();
    if (!existing || existing.org_id !== orgId) return DENIED;
    const { error } = await db.from("net_lessons").update(row).eq("id", id);
    if (error) return { success: false, error: error.message };
    // Rewrites were made from the old text, so they are stale now.
    const changed =
      existing.body !== row.body ||
      JSON.stringify(existing.key_points ?? []) !== JSON.stringify(row.key_points);
    if (changed) {
      await db.from("net_lesson_variants").delete().eq("lesson_id", id).eq("source", "ai");
    }
  } else {
    const { data, error } = await db
      .from("net_lessons")
      .insert({ ...row, org_id: orgId, created_by: ctx.memberId })
      .select("id")
      .single();
    if (error || !data) return { success: false, error: error?.message ?? "Could not save the lesson." };
    id = data.id as string;
  }

  const qError =
    input.questionMode === "sync"
      ? await syncQuestions(db, { kind: "lesson", lessonId: id }, cleaned.rows)
      : await replaceQuestions(db, { kind: "lesson", lessonId: id }, cleaned.rows);
  if (qError) return { success: false, error: qError };
  return { success: true, data: { id: id! } };
}

export async function writeNewCourse(
  db: AdminClient,
  ctx: WriteCtx,
  input: { title: string; audience?: string; summary?: string }
): Promise<ActionResult<{ id: string }>> {
  const orgId = ctx.orgId;
  const title = input.title.trim();
  if (title.length < 2) return { success: false, error: "Give the course a name." };
  const { data, error } = await db
    .from("net_courses")
    .insert({
      org_id: orgId,
      title: title.slice(0, 160),
      slug: await uniqueCourseSlug(db, orgId, title),
      audience: input.audience?.trim() || null,
      summary: input.summary?.trim() || null,
      created_by: ctx.memberId,
    })
    .select("id")
    .single();
  if (error || !data) return { success: false, error: error?.message ?? "Could not create the course." };
  return { success: true, data: { id: data.id as string } };
}

export async function writeCourse(
  db: AdminClient,
  ctx: WriteCtx,
  courseId: string,
  input: CourseSaveInput
): Promise<ActionResult<{ itemIds: string[] }>> {
  const orgId = ctx.orgId;
  const { data: course } = await db.from("net_courses").select("org_id, tier").eq("id", courseId).maybeSingle();
  if (!course || course.org_id !== orgId) return DENIED;
  if (course.tier === "signature") {
    return {
      success: false,
      error: "This is a Forever Forward signature course. It can't be edited in this builder.",
    };
  }

  const title = input.title.trim();
  if (title.length < 2) return { success: false, error: "Give the course a name." };
  if (input.status === "published" && input.items.length === 0) {
    return { success: false, error: "Add at least one step before publishing." };
  }

  // Every lesson step must point at a lesson this org is allowed to use.
  const lessonIds = [...new Set(input.items.filter((i) => i.kind === "lesson").map((i) => i.lessonId))];
  if (lessonIds.some((id) => !id)) return { success: false, error: "A lesson step is missing its lesson." };
  if (lessonIds.length) {
    const { data: lessons } = await db
      .from("net_lessons")
      .select("id, org_id, is_shared, status")
      .in("id", lessonIds as string[]);
    const ok = new Set(
      ((lessons ?? []) as { id: string; org_id: string; is_shared: boolean; status: string }[])
        .filter((l) => l.org_id === orgId || (l.is_shared && l.status === "published"))
        .map((l) => l.id)
    );
    if (lessonIds.some((id) => !ok.has(id as string))) {
      return { success: false, error: "One of the lessons isn't available to your organization." };
    }
  }

  // Standard courses hold sections, lessons and up to four sponsor pages. The
  // signature step kinds (reflections, missions, scenes) are Forever Forward's.
  if (input.items.some((i) => !["segment", "lesson", "sponsor"].includes(i.kind))) {
    return { success: false, error: "That kind of step isn't available in this builder." };
  }
  const sponsorSteps = input.items.filter((i) => i.kind === "sponsor");
  if (sponsorSteps.length > MAX_SPONSOR_SLOTS) {
    return { success: false, error: `A course can have up to ${MAX_SPONSOR_SLOTS} sponsor pages.` };
  }
  if (sponsorSteps.some((i) => !i.sponsorId)) return { success: false, error: "Choose a sponsor for each sponsor page." };
  const sponsorIds = sponsorSteps.map((i) => i.sponsorId as string);
  if (new Set(sponsorIds).size !== sponsorIds.length) {
    return { success: false, error: "Each sponsor can have one page in a course." };
  }
  if (sponsorIds.length) {
    const { data: owned } = await db.from("net_sponsors").select("id").eq("org_id", orgId).in("id", sponsorIds);
    if ((owned ?? []).length !== sponsorIds.length) return { success: false, error: "One of the sponsors isn't yours." };
  }

  const tests: Partial<Record<"pretest" | "posttest" | "final", QuestionInput[]>> = {};
  for (const kind of ["pretest", "posttest", "final"] as const) {
    const cleaned = cleanQuestions(input.tests[kind] ?? []);
    if (!cleaned.rows) return { success: false, error: `${testLabel(kind)}: ${cleaned.error}` };
    tests[kind] = cleaned.rows;
  }

  const { error } = await db
    .from("net_courses")
    .update({
      title: title.slice(0, 160),
      summary: input.summary.trim() || null,
      audience: input.audience.trim() || null,
      cover_image_url: input.coverImageUrl || null,
      est_minutes: input.estMinutes && input.estMinutes > 0 ? Math.round(input.estMinutes) : null,
      pass_threshold: Math.min(100, Math.max(0, Math.round(input.passThreshold || 70))),
      is_shared: ctx.isHost ? !!input.isShared : false,
      status: ["draft", "published", "archived"].includes(input.status) ? input.status : "draft",
    })
    .eq("id", courseId);
  if (error) return { success: false, error: error.message };

  // Steps: keep ids stable so members' progress survives edits and reordering.
  const { data: existing } = await db.from("net_course_items").select("id").eq("course_id", courseId);
  const existingIds = new Set(((existing ?? []) as { id: string }[]).map((r) => r.id));
  const keep = new Set<string>();
  const itemIds: string[] = [];
  // Sponsor pages take slots 1 to 4 in the order they appear.
  let nextSlot = 0;
  const slotRows: { course_id: string; slot: number; sponsor_id: string }[] = [];
  for (const [position, item] of input.items.entries()) {
    const slot = item.kind === "sponsor" ? ++nextSlot : null;
    if (slot) slotRows.push({ course_id: courseId, slot, sponsor_id: item.sponsorId as string });
    const row = {
      course_id: courseId,
      position,
      kind: item.kind,
      title: item.kind === "sponsor" ? "Sponsor" : item.title.trim().slice(0, 160),
      body: item.kind === "segment" ? item.body : null,
      lesson_id: item.kind === "lesson" ? item.lessonId : null,
      sponsor_slot: slot,
    };
    if (item.id && existingIds.has(item.id)) {
      keep.add(item.id);
      itemIds.push(item.id);
      const { error: e } = await db.from("net_course_items").update(row).eq("id", item.id);
      if (e) return { success: false, error: e.message };
    } else {
      const { data: created, error: e } = await db.from("net_course_items").insert(row).select("id").single();
      if (e || !created) return { success: false, error: e?.message ?? "Could not save a step." };
      itemIds.push(created.id as string);
    }
  }
  const gone = [...existingIds].filter((id) => !keep.has(id));
  if (gone.length) await db.from("net_course_items").delete().in("id", gone);

  await db.from("net_course_sponsors").delete().eq("course_id", courseId);
  if (slotRows.length) {
    const { error: e } = await db.from("net_course_sponsors").insert(slotRows);
    if (e) return { success: false, error: e.message };
  }

  for (const kind of ["pretest", "posttest", "final"] as const) {
    const qError = await replaceQuestions(db, { kind, courseId }, tests[kind] ?? []);
    if (qError) return { success: false, error: qError };
  }

  // The saved ids, in order, so the editor can keep editing the same rows.
  return { success: true, data: { itemIds } };
}

export async function writeOffering(db: AdminClient, ctx: WriteCtx, input: OfferingInput): Promise<ActionResult> {
  const orgId = ctx.orgId;
  const { data: course } = await db
    .from("net_courses")
    .select("org_id, is_shared, status, tier")
    .eq("id", input.courseId)
    .maybeSingle();
  if (!course) return { success: false, error: "Course not found." };
  const usable = course.org_id === orgId || (course.is_shared && course.status === "published");
  const { data: owner } = await db.from("net_orgs").select("is_host").eq("id", course.org_id).maybeSingle();
  const hostOwned = !!owner?.is_host;
  if (!usable) return DENIED;
  if (input.status === "active" && course.status !== "published") {
    return { success: false, error: "Publish the course before offering it to members." };
  }
  if (input.startsOn && input.endsOn && input.endsOn < input.startsOn) {
    return { success: false, error: "The end date has to be after the start date." };
  }

  const { error } = await db.from("net_offerings").upsert(
    {
      org_id: orgId,
      course_id: input.courseId,
      delivery: input.delivery === "instructor_led" ? "instructor_led" : "self_paced",
      price_cents: hostOwned ? 0 : Math.max(0, Math.round(input.priceCents || 0)),
      starts_on: input.startsOn || null,
      ends_on: input.endsOn || null,
      schedule_note: input.scheduleNote.trim() || null,
      show_leaderboard: input.showLeaderboard !== false,
      status: input.status === "inactive" ? "inactive" : "active",
    },
    { onConflict: "org_id,course_id" }
  );
  if (error) return { success: false, error: error.message };
  return { success: true };
}

function testLabel(kind: "pretest" | "posttest" | "final"): string {
  return kind === "pretest" ? "Pre-test" : kind === "posttest" ? "Post-test" : "Final exam";
}
