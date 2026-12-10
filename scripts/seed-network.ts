// Seeds the Forever Forward Learning Network.
// Run AFTER applying migrations 019, 020, 021 and 022:
//
//   npx tsx scripts/seed-network.ts
//   npx tsx scripts/seed-network.ts --admin=you@example.com
//   npx tsx scripts/seed-network.ts --demo        (local testing only)
//   npx tsx scripts/seed-network.ts --sync        (update the two courses in place)
//
// What it creates:
//   - the host org "Forever Forward"
//   - the shared, audience-neutral lesson library (everything in
//     network-content/lessons.ts and lessons-future.ts), each lesson with its
//     quiz and, where the content has one, its glossary
//   - 3 hand-written versions of "How Your Home Gets Online" (so the lesson
//     engine can be shown before an AI key is configured)
//   - two published, shared signature courses built from those lessons:
//       "The Father Forward Project" and "Tech Ready Youth"
//     each with chapters (objectives, hours and a facilitator guide where the
//     content has them), a pre-test, a post-test (the course's own second
//     form, or the pre-test again when it has none) and a final exam
//   - both courses offered free and self-paced to Forever Forward members
//
// Stable keys: lessons, chapters, steps and questions are matched by the
// `key` in their content file (saved as seed_key), so content can be reworded
// or retitled and --sync updates the same rows. Rows from before keys existed
// are matched once (lessons by title, questions by position) and stamped.
//
// --admin=<email>  makes an existing member (by email) an admin of the host org.
// --partners       adds Boyz II Excellence and Eve's Garden of Wellness with
//                  their own courses, written through the partner save path
// --demo           adds a partner org, three test logins, wall posts, a
//                  discussion, and calendar events. Do not use in production.
//
// Idempotent: everything is looked up before it is inserted. Rows that exist
// are left alone, so edits made in the app are never overwritten, except with
// --sync, which rewrites the two Forever Forward courses (chapters, steps,
// sponsors, tests) and the shared lessons from the content files. Members'
// progress, journals and past test answers are kept: steps and questions are
// matched by their stable keys and updated in place.

import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { resolve } from "path";
import { LESSONS, VARIANTS, type SeedQuestion } from "./network-content/lessons";
import { FUTURE_LESSONS } from "./network-content/lessons-future";
import { TEEN_VARIANTS } from "./network-content/lessons-teen";
import { FATHER_FORWARD } from "./network-content/father-forward";
import { TECH_READY_YOUTH } from "./network-content/tech-ready-youth";
import { PRESS_START } from "./network-content/press-start";
import { ESPORTS_LESSONS } from "./network-content/lessons-esports";
import { FACILITATOR_COURSE } from "./network-content/facilitator-course";
import type { SigChapter, SigCourse, SigItem } from "./network-content/signature";
import { SAMPLE_SPONSORS, SAMPLE_SPONSOR_SLOTS } from "./network-content/sponsors";
import { BOYZ_II_EXCELLENCE } from "./network-content/partners/boyz-ii-excellence";
import { EVES_GARDEN } from "./network-content/partners/eves-garden";
import type { PartnerOrg } from "./network-content/partners/types";
import { isKnownStandard } from "./network-content/standards";
import {
  cleanGlossary,
  questionKey,
  syncQuestions,
  writeCourse,
  writeLesson,
  writeNewCourse,
  writeOffering,
  type QuestionInput,
  type WriteCtx,
} from "../lib/network/course-write";
import type { AdminClient } from "../lib/supabase/admin";
import type { GlossaryEntry } from "../lib/network/types";

config({ path: resolve(process.cwd(), ".env.local") });

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  { auth: { autoRefreshToken: false, persistSession: false } }
);

/** Shared password for the --demo test logins. Local testing only. */
const DEMO_PASSWORD = "demo-password-123";

const COURSES: SigCourse[] = [FATHER_FORWARD, TECH_READY_YOUTH, FACILITATOR_COURSE, PRESS_START];
const ALL_LESSONS = [...LESSONS, ...FUTURE_LESSONS, ...ESPORTS_LESSONS];

const args = process.argv.slice(2);
const DEMO = args.includes("--demo");
const SYNC = args.includes("--sync");
const PARTNERS = args.includes("--partners");

const PARTNER_ORGS: PartnerOrg[] = [BOYZ_II_EXCELLENCE, EVES_GARDEN];
/** Each partner's own logo, served from its own site. Swap for an uploaded copy any time in Site & branding. */
const PARTNER_LOGOS: Record<string, string> = {
  "boyz-ii-excellence": "https://boyz-ii-excellence.vercel.app/assets/logo-mark.svg",
  // Eve's Garden's tree mark is drawn in the same deep green as its header, so
  // it can't show there. Its admin can upload a light version in Site & branding.
};
/** Local test logins for each partner (--demo). */
const PARTNER_DEMO: Record<string, { admin: [string, string]; member: [string, string] }> = {
  "boyz-ii-excellence": { admin: ["admin@boyz.test", "Andre Coleman"], member: ["member@boyz.test", "Jaylen Brooks"] },
  "eves-garden": { admin: ["admin@eve.test", "Imani Grant"], member: ["member@eve.test", "Destiny Ross"] },
};
const ADMIN_EMAIL = args.find((a) => a.startsWith("--admin="))?.slice("--admin=".length).trim().toLowerCase();

const tally: Record<string, { created: number; skipped: number }> = {};
function count(what: string, created: boolean) {
  tally[what] ??= { created: 0, skipped: 0 };
  tally[what][created ? "created" : "skipped"] += 1;
}

function fail(step: string, error: { message: string } | null | undefined): never {
  throw new Error(`${step}: ${error?.message ?? "unknown error"}`);
}

/* --------------------------------------------------------------------------
 * Orgs
 * ------------------------------------------------------------------------ */

async function ensureOrg(row: Record<string, unknown> & { slug: string }): Promise<string> {
  const { data: existing } = await supabase.from("net_orgs").select("id").eq("slug", row.slug).maybeSingle();
  if (existing) {
    count("orgs", false);
    return existing.id as string;
  }
  const { data, error } = await supabase.from("net_orgs").insert(row).select("id").single();
  if (error || !data) fail(`create org ${row.slug}`, error);
  count("orgs", true);
  return data.id as string;
}

/* --------------------------------------------------------------------------
 * Lessons, quizzes, authored versions
 * ------------------------------------------------------------------------ */

/**
 * A content question as the save functions take it. `key` and `objective` are
 * being added to SeedQuestion in lessons.ts; they are read loosely here so
 * this works with questions that have them and questions that don't. A
 * question with no key is keyed by its place: "q1", "q2", ...
 */
function questionInputs(questions: SeedQuestion[] | undefined): QuestionInput[] {
  return (questions ?? []).map((q) => {
    const extra = q as unknown as { key?: unknown; objective?: unknown };
    const row: QuestionInput = {
      prompt: q.prompt,
      options: q.options,
      correct_index: q.correct_index,
      explanation: q.explanation ?? null,
    };
    if (typeof extra.key === "string" && extra.key.trim()) row.key = extra.key.trim();
    if (typeof extra.objective === "string" && extra.objective.trim()) row.objective = extra.objective.trim();
    return row;
  });
}

/** A lesson's glossary, or an empty list. (`glossary` is being added to SeedLesson; read loosely.) */
function lessonGlossary(lesson: unknown): GlossaryEntry[] {
  return cleanGlossary((lesson as { glossary?: GlossaryEntry[] }).glossary);
}

/**
 * With --sync, brings an existing shared lesson up to date with its content
 * file: title, text, key points, minutes, glossary and quiz. It goes through
 * the same save a lesson editor uses, so versions the lesson engine wrote from
 * the old text are cleared when the text or key points change. The quiz is
 * updated in place by question key, so question ids (and past answers that
 * point at them) survive. A lesson that already matches is left alone.
 */
async function syncLesson(hostId: string, id: string, lesson: (typeof ALL_LESSONS)[number]) {
  const [{ data: row }, { data: quiz }] = await Promise.all([
    supabase
      .from("net_lessons")
      .select("title, topic, summary, body, key_points, est_minutes, glossary")
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("net_questions")
      .select("seed_key, objective_key, prompt, options, correct_index, explanation")
      .eq("lesson_id", id)
      .eq("kind", "lesson")
      .order("position"),
  ]);
  const questions = questionInputs(lesson.questions);
  const glossary = lessonGlossary(lesson);
  // Compared as [term, meaning] pairs, so the order of keys in stored JSON doesn't matter.
  const pairs = (list: GlossaryEntry[]) => list.map((g) => [g.term, g.meaning]);
  const want = {
    lesson: [lesson.title, lesson.topic, lesson.summary, lesson.body, lesson.key_points, lesson.est_minutes, pairs(glossary)],
    quiz: questions.map((q, i) => [questionKey(q, i), q.objective ?? null, q.prompt, q.options, q.correct_index, q.explanation ?? null]),
  };
  const have = {
    lesson: [row?.title, row?.topic, row?.summary, row?.body, row?.key_points ?? [], row?.est_minutes, pairs(cleanGlossary(row?.glossary))],
    quiz: (quiz ?? []).map((q) => [q.seed_key ?? null, q.objective_key ?? null, q.prompt, q.options, q.correct_index, q.explanation ?? null]),
  };
  if (JSON.stringify(want) === JSON.stringify(have)) return;
  const res = await writeLesson(supabase as unknown as AdminClient, { orgId: hostId, isHost: true, memberId: null }, {
    id,
    title: lesson.title,
    topic: lesson.topic,
    summary: lesson.summary,
    body: lesson.body,
    keyPoints: lesson.key_points,
    estMinutes: lesson.est_minutes,
    isShared: true,
    status: "published",
    questions,
    seedKey: lesson.key,
    glossary,
    questionMode: "sync",
  });
  if (!res.success) fail(`update lesson "${lesson.title}"`, { message: res.error ?? "unknown error" });
  count("lessons updated", true);
}

async function ensureLessons(hostId: string): Promise<Map<string, string>> {
  const idByKey = new Map<string, string>();
  for (const lesson of ALL_LESSONS) {
    // By its stable key first. A lesson seeded before keys existed is found
    // once by its title and stamped, so it can be retitled from then on.
    const { data: keyed, error: keyedError } = await supabase
      .from("net_lessons")
      .select("id")
      .eq("org_id", hostId)
      .eq("seed_key", lesson.key)
      .maybeSingle();
    if (keyedError) fail(`look up lesson ${lesson.key} (is migration 022 applied?)`, keyedError);

    let id = keyed?.id as string | undefined;
    if (!id) {
      const { data: titled } = await supabase
        .from("net_lessons")
        .select("id")
        .eq("org_id", hostId)
        .eq("title", lesson.title)
        .is("seed_key", null)
        .order("created_at")
        .limit(1)
        .maybeSingle();
      if (titled) {
        id = titled.id as string;
        const { error } = await supabase.from("net_lessons").update({ seed_key: lesson.key }).eq("id", id);
        if (error) fail(`stamp lesson key ${lesson.key}`, error);
        count("lesson keys stamped", true);
      }
    }

    if (!id) {
      const { data, error } = await supabase
        .from("net_lessons")
        .insert({
          org_id: hostId,
          seed_key: lesson.key,
          title: lesson.title,
          topic: lesson.topic,
          summary: lesson.summary,
          body: lesson.body,
          key_points: lesson.key_points,
          est_minutes: lesson.est_minutes,
          glossary: lessonGlossary(lesson),
          is_shared: true,
          status: "published",
        })
        .select("id")
        .single();
      if (error || !data) fail(`create lesson "${lesson.title}"`, error);
      id = data.id as string;
      count("lessons", true);
    } else {
      count("lessons", false);
      if (SYNC) await syncLesson(hostId, id, lesson);
    }
    idByKey.set(lesson.key, id);

    // A lesson with no quiz yet gets one. An existing quiz is only touched by
    // --sync (in syncLesson), so edits made in the app are kept.
    const { count: existingQuestions } = await supabase
      .from("net_questions")
      .select("id", { count: "exact", head: true })
      .eq("lesson_id", id);
    if ((existingQuestions ?? 0) === 0 && (lesson.questions ?? []).length > 0) {
      const qError = await syncQuestions(
        supabase as unknown as AdminClient,
        { kind: "lesson", lessonId: id },
        questionInputs(lesson.questions)
      );
      if (qError) fail(`quiz for "${lesson.title}"`, { message: qError });
      count("lesson quizzes", true);
    } else {
      count("lesson quizzes", false);
    }
  }
  return idByKey;
}

/**
 * Hand-written lesson versions: the sample style and lens versions, and the
 * teen version of every lesson Tech Ready Youth uses (plain style, lens
 * "general~teen"), which a learner under 18 reads by default. Each is matched
 * on (lesson, style, lens, shared) and updated in place, so running the seed
 * again never adds a second copy. A version staff blocked stays blocked.
 */
async function ensureVariants(lessonIds: Map<string, string>) {
  for (const v of [...VARIANTS, ...TEEN_VARIANTS]) {
    const lessonId = lessonIds.get(v.lessonKey);
    if (!lessonId) throw new Error(`variant points at unknown lesson "${v.lessonKey}"`);
    const { data: existing } = await supabase
      .from("net_lesson_variants")
      .select("id")
      .eq("lesson_id", lessonId)
      .eq("style", v.style)
      .eq("lens", v.lens)
      .is("owner_member_id", null)
      .maybeSingle();
    // Authored versions are shared (no owner). Update in place, or add.
    const row = { lesson_id: lessonId, style: v.style, lens: v.lens, lens_label: v.lens_label, body: v.body, source: "authored" };
    const { error } = existing
      ? await supabase.from("net_lesson_variants").update(row).eq("id", existing.id)
      : await supabase.from("net_lesson_variants").insert(row);
    if (error) fail(`variant ${v.style}/${v.lens}`, error);
    count("authored lesson versions", !existing);
  }
}

/* --------------------------------------------------------------------------
 * Courses + offerings
 * ------------------------------------------------------------------------ */

/** Finds a row by its seed key, then updates it or inserts it. Returns its id. */
async function upsertByKey(
  table: "net_course_modules" | "net_course_items",
  courseId: string,
  seedKey: string,
  row: Record<string, unknown>
): Promise<string> {
  const { data: existing } = await supabase
    .from(table)
    .select("id")
    .eq("course_id", courseId)
    .eq("seed_key", seedKey)
    .maybeSingle();
  if (existing) {
    const { error } = await supabase.from(table).update(row).eq("id", existing.id);
    if (error) fail(`update ${table} ${seedKey}`, error);
    return existing.id as string;
  }
  const { data, error } = await supabase
    .from(table)
    .insert({ ...row, course_id: courseId, seed_key: seedKey })
    .select("id")
    .single();
  if (error || !data) fail(`insert ${table} ${seedKey}`, error);
  return data.id as string;
}

function itemRow(item: SigItem, lessonIds: Map<string, string>): Record<string, unknown> {
  const base = {
    title: "",
    body: null,
    role: null,
    lesson_id: null,
    scene: null,
    scene_config: {},
    checklist: [],
    sponsor_slot: null,
    image_url: null,
  };
  switch (item.kind) {
    case "segment":
      return { ...base, kind: "segment", role: item.role, title: item.title, body: item.body, image_url: item.imageUrl ?? null };
    case "lesson": {
      const lessonId = lessonIds.get(item.lessonKey);
      if (!lessonId) throw new Error(`step ${item.key} points at unknown lesson "${item.lessonKey}"`);
      return { ...base, kind: "lesson", lesson_id: lessonId };
    }
    case "interactive": {
      // Headset jobs that can stand in for this lab ride along in its config
      // (read by the headset crediting in learning.ts). Without them the
      // config is stored exactly as before.
      const modules = (item.headsetModules ?? []).filter((m) => typeof m === "string" && m.trim().length > 0);
      const sceneConfig = modules.length ? { ...(item.config ?? {}), headsetModules: modules } : item.config ?? {};
      return { ...base, kind: "interactive", title: item.title, body: item.body, scene: item.scene, scene_config: sceneConfig };
    }
    case "reflection":
      return { ...base, kind: "reflection", title: item.title, body: item.prompt, scene_config: item.quick ? { quick: item.quick } : {} };
    case "action": {
      // The proof question and the "do it together" tag live in the step's
      // config. A mission without them stores an empty config, as before.
      const config: Record<string, unknown> = {};
      if (item.proofPrompt?.trim()) config.proofPrompt = item.proofPrompt.trim();
      if (item.together) config.together = true;
      return { ...base, kind: "action", title: item.title, body: item.body, checklist: item.checklist, scene_config: config };
    }
    case "sponsor":
      return { ...base, kind: "sponsor", sponsor_slot: item.slot };
  }
}

/**
 * The chapter columns migration 022 added, from whatever the content has.
 * A chapter without objectives, hours or a guide gets the empty defaults.
 * The chapter's glossary is kept inside its guide, as `guide.glossary`.
 */
function chapterExtras(course: SigCourse, chapter: SigChapter): Record<string, unknown> {
  const objectives = (chapter.objectives ?? []).map((o) => ({
    key: o.key,
    text: o.text,
    standards: o.standards ?? [],
  }));
  for (const o of objectives) {
    if (!o.key.startsWith(`${chapter.key}.`)) {
      console.warn(`  ${course.slug}: objective "${o.key}" should be keyed "${chapter.key}.<n>"`);
    }
    for (const code of o.standards) {
      if (!isKnownStandard(code)) console.warn(`  ${course.slug}: objective ${o.key} uses unknown standards code "${code}"`);
    }
  }
  const glossary = cleanGlossary(chapter.glossary);
  const guide: Record<string, unknown> = { ...(chapter.guide ?? {}) };
  if (glossary.length) guide.glossary = glossary;
  // Lab coaching is kept in the guide as written; only warn about a lab key
  // that isn't one of this chapter's steps.
  for (const c of chapter.guide?.labCoaching ?? []) {
    if (!chapter.items.some((i) => i.key === c.stepKey)) {
      console.warn(`  ${course.slug}: lab coaching points at unknown step "${c.stepKey}"`);
    }
  }
  const minutes = (n: number | undefined) => (typeof n === "number" && n > 0 ? Math.round(n) : null);
  return {
    objectives,
    contact_minutes: minutes(chapter.contactMinutes),
    led_minutes: minutes(chapter.ledMinutes),
    guide: Object.keys(guide).length ? guide : null,
  };
}

/** The course's hands-on check, trimmed, with unique task keys. Null when it has no tasks. */
function cleanHandsOnCheck(course: SigCourse): { title: string; intro: string; tasks: { key: string; text: string }[] } | null {
  const c = course.handsOnCheck;
  if (!c) return null;
  const seen = new Set<string>();
  const tasks: { key: string; text: string }[] = [];
  for (const t of c.tasks ?? []) {
    const key = (t.key ?? "").trim();
    const text = (t.text ?? "").trim();
    if (!key || !text) continue;
    if (seen.has(key)) {
      console.warn(`  ${course.slug}: hands-on task key "${key}" is used twice; the second is left out`);
      continue;
    }
    seen.add(key);
    tasks.push({ key, text });
  }
  if (!tasks.length) return null;
  return { title: (c.title ?? "").trim() || "Hands-on check", intro: (c.intro ?? "").trim(), tasks };
}

async function ensureCourse(hostId: string, course: SigCourse, lessonIds: Map<string, string>): Promise<string> {
  const settings: Record<string, unknown> = {
    title: course.title,
    summary: course.summary,
    audience: course.audience,
    est_minutes: course.est_minutes,
    tier: "signature",
    tagline: course.tagline,
    stage_theme: course.stage_theme,
    plan_title: course.plan_title,
    cover_image_url: course.cover_image_url,
    game_mode: course.game_mode,
    // Certificates (with a public verify link) are built, so both courses award one.
    awards_certificate: true,
    next_step_label: course.next_step_label,
    next_step_url: course.next_step_url,
    alignment: course.alignment ?? null,
    version: course.version ?? null,
    changelog: course.changelog ?? [],
  };
  // Staff can switch the public syllabus on in the app, so only content that
  // says one way or the other sets it.
  if (typeof course.publicSyllabus === "boolean") settings.public_syllabus = course.publicSyllabus;
  const { data: existing } = await supabase
    .from("net_courses")
    .select("id")
    .eq("org_id", hostId)
    .eq("slug", course.slug)
    .maybeSingle();

  let id = existing?.id as string | undefined;
  const isNew = !id;
  if (!id) {
    const { data, error } = await supabase
      .from("net_courses")
      .insert({ ...settings, org_id: hostId, slug: course.slug, pass_threshold: 70, is_shared: true, status: course.draft ? "draft" : "published" })
      .select("id")
      .single();
    if (error || !data) fail(`create course ${course.slug}`, error);
    id = data.id as string;
    count("courses", true);
  } else {
    count("courses", false);
    if (SYNC) {
      const { error } = await supabase.from("net_courses").update(settings).eq("id", id);
      if (error) fail(`update course ${course.slug}`, error);
    }
  }

  if (isNew || SYNC) {
    // Chapters and steps, matched by key so progress and journals survive.
    const moduleKeys: string[] = [];
    const itemKeys: string[] = [];
    let position = 0;
    for (const [i, chapter] of course.chapters.entries()) {
      const moduleId = await upsertByKey("net_course_modules", id, chapter.key, {
        position: i,
        title: chapter.title,
        summary: chapter.summary,
        cover_image_url: chapter.coverImageUrl ?? null,
        facilitator_notes: chapter.facilitatorNotes ?? null,
        sponsor_slot: chapter.sponsorSlot ?? null,
        ...chapterExtras(course, chapter),
      });
      moduleKeys.push(chapter.key);
      for (const item of chapter.items) {
        await upsertByKey("net_course_items", id, item.key, {
          ...itemRow(item, lessonIds),
          position: position++,
          module_id: moduleId,
        });
        itemKeys.push(item.key);
      }
    }

    // Steps that are no longer in the content (including round-one steps,
    // which have no key). A step someone wrote in is kept, and reported.
    const { data: rows } = await supabase.from("net_course_items").select("id, seed_key").eq("course_id", id);
    const stale = ((rows ?? []) as { id: string; seed_key: string | null }[]).filter(
      (r) => !r.seed_key || !itemKeys.includes(r.seed_key)
    );
    for (const row of stale) {
      const { error } = await supabase.from("net_course_items").delete().eq("id", row.id);
      if (error) console.warn(`  kept step ${row.seed_key ?? row.id}: members have written in it`);
    }
    const { data: mods } = await supabase.from("net_course_modules").select("id, seed_key").eq("course_id", id);
    for (const m of (mods ?? []) as { id: string; seed_key: string | null }[]) {
      if (!m.seed_key || !moduleKeys.includes(m.seed_key)) {
        await supabase.from("net_course_modules").delete().eq("id", m.id);
      }
    }
    count("course structures written", true);
  } else {
    count("course structures written", false);
  }

  const { count: questionCount } = await supabase
    .from("net_questions")
    .select("id", { count: "exact", head: true })
    .eq("course_id", id);
  // --sync brings the course's own tests up to date too, in place: a question
  // keeps its id (matched by its key), so past attempts still point at it.
  // The post-test is the course's own second form when it has one; otherwise
  // the pre-test is used again.
  if ((questionCount ?? 0) === 0 || SYNC) {
    const forms = {
      pretest: questionInputs(course.pretest),
      posttest: questionInputs(course.posttest?.length ? course.posttest : course.pretest),
      final: questionInputs(course.final),
    };
    for (const kind of ["pretest", "posttest", "final"] as const) {
      const qError = await syncQuestions(supabase as unknown as AdminClient, { kind, courseId: id }, forms[kind]);
      if (qError) fail(`${kind} for ${course.slug}`, { message: qError });
    }
    count("course test sets", true);
  } else {
    count("course test sets", false);
  }

  // The hands-on check (migration 031). Only content that has one writes it,
  // so courses without it seed exactly as before, and so does a database
  // that doesn't have the column yet (it says so and carries on).
  if (course.handsOnCheck && (isNew || SYNC)) {
    const check = cleanHandsOnCheck(course);
    if (check) {
      const { error } = await supabase.from("net_courses").update({ hands_on_check: check }).eq("id", id);
      if (error) console.warn(`  ${course.slug}: hands-on check not saved (apply migration 031): ${error.message}`);
    }
  }

  // Forever Forward's courses are free everywhere they're offered.
  await supabase.from("net_offerings").update({ price_cents: 0 }).eq("course_id", id).gt("price_cents", 0);
  return id;
}

/* --------------------------------------------------------------------------
 * Sample sponsors
 * ------------------------------------------------------------------------ */

async function ensureSponsors(hostId: string, courseIds: Map<string, string>) {
  const idByName = new Map<string, string>();
  for (const sp of SAMPLE_SPONSORS) {
    const row = { ...sp, org_id: hostId, is_sample: true };
    const { data: existing } = await supabase
      .from("net_sponsors")
      .select("id")
      .eq("org_id", hostId)
      .eq("name", sp.name)
      .maybeSingle();
    if (existing) {
      if (SYNC) await supabase.from("net_sponsors").update(row).eq("id", existing.id);
      idByName.set(sp.name, existing.id as string);
      count("sample sponsors", false);
      continue;
    }
    const { data, error } = await supabase.from("net_sponsors").insert(row).select("id").single();
    if (error || !data) fail(`sponsor ${sp.name}`, error);
    idByName.set(sp.name, data.id as string);
    count("sample sponsors", true);
  }

  for (const link of SAMPLE_SPONSOR_SLOTS) {
    const courseId = courseIds.get(link.courseSlug);
    const sponsorId = idByName.get(link.sponsor);
    if (!courseId || !sponsorId) continue;
    const { data: existing } = await supabase
      .from("net_course_sponsors")
      .select("id")
      .eq("course_id", courseId)
      .eq("slot", link.slot)
      .maybeSingle();
    if (existing) {
      if (SYNC) await supabase.from("net_course_sponsors").update({ sponsor_id: sponsorId }).eq("id", existing.id);
      count("sponsor slots", false);
      continue;
    }
    const { error } = await supabase
      .from("net_course_sponsors")
      .insert({ course_id: courseId, slot: link.slot, sponsor_id: sponsorId });
    if (error) fail(`sponsor slot ${link.courseSlug} ${link.slot}`, error);
    count("sponsor slots", true);
  }
}

async function ensureOffering(
  orgId: string,
  courseId: string,
  settings: Record<string, unknown> = {}
): Promise<string> {
  const { data: existing } = await supabase
    .from("net_offerings")
    .select("id")
    .eq("org_id", orgId)
    .eq("course_id", courseId)
    .maybeSingle();
  if (existing) {
    count("offerings", false);
    return existing.id as string;
  }
  const { data, error } = await supabase
    .from("net_offerings")
    .insert({
      org_id: orgId,
      course_id: courseId,
      delivery: "self_paced",
      price_cents: 0,
      status: "active",
      ...settings,
    })
    .select("id")
    .single();
  if (error || !data) fail("create offering", error);
  count("offerings", true);
  return data.id as string;
}

/* --------------------------------------------------------------------------
 * People
 * ------------------------------------------------------------------------ */

async function ensureMembership(orgId: string, memberId: string, role: "admin" | "instructor" | "member") {
  const { data: existing } = await supabase
    .from("net_org_members")
    .select("id")
    .eq("org_id", orgId)
    .eq("member_id", memberId)
    .maybeSingle();
  if (existing) {
    count("org memberships", false);
    return;
  }
  const { error } = await supabase
    .from("net_org_members")
    .insert({ org_id: orgId, member_id: memberId, role, status: "active" });
  if (error) fail("create org membership", error);
  count("org memberships", true);
}

async function attachHostAdmin(hostId: string, email: string) {
  const { data: member } = await supabase.from("members").select("id").eq("email", email).maybeSingle();
  if (!member) {
    console.log(`  --admin: no member found with email ${email}. Nothing attached.`);
    console.log("           (They need to register on the network first; this script does not create logins.)");
    return;
  }
  const { data: existing } = await supabase
    .from("net_org_members")
    .select("id")
    .eq("org_id", hostId)
    .eq("member_id", member.id)
    .maybeSingle();
  if (existing) {
    const { error } = await supabase
      .from("net_org_members")
      .update({ role: "admin", status: "active" })
      .eq("id", existing.id);
    if (error) fail("promote host admin", error);
  } else {
    const { error } = await supabase
      .from("net_org_members")
      .insert({ org_id: hostId, member_id: member.id, role: "admin", status: "active" });
    if (error) fail("attach host admin", error);
  }
  console.log(`  --admin: ${email} is an admin of Forever Forward.`);
}

/** Finds or creates a confirmed login. Returns the auth user id. */
async function ensureLogin(email: string, fullName: string): Promise<string> {
  const { data: created, error } = await supabase.auth.admin.createUser({
    email,
    password: DEMO_PASSWORD,
    email_confirm: true,
    user_metadata: { full_name: fullName, is_member: true },
  });
  if (created?.user) {
    count("test logins", true);
    return created.user.id;
  }
  // Already registered: find it.
  for (let page = 1; page <= 20; page++) {
    const { data, error: listError } = await supabase.auth.admin.listUsers({ page, perPage: 200 });
    if (listError) fail(`look up login ${email}`, listError);
    const hit = data.users.find((u) => (u.email ?? "").toLowerCase() === email);
    if (hit) {
      count("test logins", false);
      return hit.id;
    }
    if (data.users.length < 200) break;
  }
  fail(`create login ${email}`, error);
}

async function ensureDemoMember(email: string, fullName: string): Promise<string> {
  const id = await ensureLogin(email, fullName);
  const { data: existing } = await supabase.from("members").select("id").eq("id", id).maybeSingle();
  if (!existing) {
    const { error } = await supabase
      .from("members")
      .insert({ id, email, full_name: fullName, kind: "other" });
    if (error) fail(`member row for ${email}`, error);
  }
  return id;
}

async function ensureDemoStaff(email: string, fullName: string): Promise<string> {
  const id = await ensureLogin(email, fullName);
  const { data: existing } = await supabase.from("users").select("id").eq("id", id).maybeSingle();
  if (!existing) {
    const { error } = await supabase
      .from("users")
      .insert({ id, email, full_name: fullName, role: "super_admin", is_active: true });
    if (error) fail(`staff row for ${email}`, error);
  }
  return id;
}

/* --------------------------------------------------------------------------
 * Demo data (--demo)
 * ------------------------------------------------------------------------ */

function daysFromNow(days: number, hour = 0, minute = 0): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, minute, 0, 0);
  return d;
}

async function ensurePost(
  orgId: string,
  row: { author_id: string; kind: "post" | "discussion"; title?: string; body: string; pinned?: boolean }
): Promise<string> {
  let query = supabase.from("net_posts").select("id").eq("org_id", orgId).eq("kind", row.kind);
  query = row.kind === "discussion" ? query.eq("title", row.title!) : query.eq("body", row.body);
  const { data: existing } = await query.limit(1).maybeSingle();
  if (existing) {
    count(row.kind === "discussion" ? "discussions" : "wall posts", false);
    return existing.id as string;
  }
  const { data, error } = await supabase
    .from("net_posts")
    .insert({
      org_id: orgId,
      author_id: row.author_id,
      kind: row.kind,
      title: row.title ?? null,
      body: row.body,
      pinned: row.pinned ?? false,
    })
    .select("id")
    .single();
  if (error || !data) fail("create post", error);
  count(row.kind === "discussion" ? "discussions" : "wall posts", true);
  return data.id as string;
}

async function ensureComment(postId: string, authorId: string, body: string) {
  const { data: existing } = await supabase
    .from("net_comments")
    .select("id")
    .eq("post_id", postId)
    .eq("body", body)
    .limit(1)
    .maybeSingle();
  if (existing) {
    count("comments", false);
    return;
  }
  const { error } = await supabase.from("net_comments").insert({ post_id: postId, author_id: authorId, body });
  if (error) fail("create comment", error);
  count("comments", true);
}

async function ensureEvent(
  orgId: string,
  createdBy: string,
  row: { title: string; description: string; location: string; starts: Date; hours: number; offering_id?: string }
) {
  const { data: existing } = await supabase
    .from("net_events")
    .select("id")
    .eq("org_id", orgId)
    .eq("title", row.title)
    .limit(1)
    .maybeSingle();
  if (existing) {
    count("events", false);
    return;
  }
  const { error } = await supabase.from("net_events").insert({
    org_id: orgId,
    offering_id: row.offering_id ?? null,
    title: row.title,
    description: row.description,
    location: row.location,
    starts_at: row.starts.toISOString(),
    ends_at: new Date(row.starts.getTime() + row.hours * 3600_000).toISOString(),
    created_by: createdBy,
  });
  if (error) fail("create event", error);
  count("events", true);
}

/* --------------------------------------------------------------------------
 * Partner organizations (--partners)
 *
 * Each partner's lessons, courses and offerings are written through the same
 * functions a partner admin's builder uses (lib/network/course-write.ts), so
 * they follow exactly the same rules.
 * ------------------------------------------------------------------------ */

async function seedPartner(p: PartnerOrg, sharedLessons: Map<string, string>, signatureIds: Map<string, string>) {
  const orgId = await ensureOrg({
    slug: p.slug,
    name: p.name,
    tagline: p.tagline,
    about: p.about,
    primary_color: p.primary_color,
    accent_color: p.accent_color,
    website_url: p.website_url,
    logo_url: PARTNER_LOGOS[p.slug] ?? null,
    landing_headline: p.tagline,
    landing_body: p.about,
    landing_points: [p.audience_note, "Courses built by us, plus Forever Forward's tech lessons", "A private space for our members to talk and keep up"],
    join_mode: "open",
  });
  const db = supabase as unknown as AdminClient;
  const ctx: WriteCtx = { orgId, isHost: false, memberId: null };
  const must = <T,>(step: string, res: { success: boolean; error?: string; data?: T }): T => {
    if (!res.success) fail(`${p.slug}: ${step}`, { message: res.error ?? "failed" });
    return res.data as T;
  };

  // Sample sponsors, marked as samples.
  const sponsorIds = new Map<string, string>();
  for (const sp of p.sponsors) {
    const { data: existing } = await supabase.from("net_sponsors").select("id").eq("org_id", orgId).eq("name", sp.name).maybeSingle();
    if (existing) {
      sponsorIds.set(sp.key, existing.id as string);
      count("partner sponsors", false);
      continue;
    }
    const { data, error } = await supabase
      .from("net_sponsors")
      .insert({ org_id: orgId, name: sp.name, primary_color: sp.primary_color, accent_color: sp.accent_color, font: sp.font, message: sp.message, is_sample: true })
      .select("id")
      .single();
    if (error || !data) fail(`${p.slug}: sponsor ${sp.name}`, error);
    sponsorIds.set(sp.key, data.id as string);
    count("partner sponsors", true);
  }

  // Lessons: their own, plus Forever Forward's shared library.
  const lessonIds = new Map(sharedLessons);
  for (const l of p.lessons) {
    const { data: existing } = await supabase.from("net_lessons").select("id").eq("org_id", orgId).eq("title", l.title).maybeSingle();
    if (existing && !SYNC) {
      lessonIds.set(l.key, existing.id as string);
      count("partner lessons", false);
      continue;
    }
    const saved = must(`lesson ${l.title}`, await writeLesson(db, ctx, {
      id: (existing?.id as string | undefined) ?? undefined,
      title: l.title,
      topic: l.topic,
      summary: l.summary,
      body: l.body,
      keyPoints: l.key_points,
      estMinutes: l.est_minutes,
      isShared: false,
      status: "published",
      questions: l.questions.map((q) => ({ ...q, explanation: q.explanation ?? null })),
    }));
    lessonIds.set(l.key, saved.id);
    count("partner lessons", !existing);
  }

  // Courses, written step by step through the builder's save rules.
  for (const c of p.courses) {
    const { data: existing } = await supabase.from("net_courses").select("id").eq("org_id", orgId).eq("title", c.title).maybeSingle();
    let courseId = existing?.id as string | undefined;
    if (courseId && !SYNC) {
      count("partner courses", false);
    } else {
      courseId ??= must(`create ${c.title}`, await writeNewCourse(db, ctx, { title: c.title, audience: c.audience, summary: c.summary })).id;
      // Keep step ids where the kind still matches, so progress survives a --sync.
      const { data: current } = await supabase.from("net_course_items").select("id, kind").eq("course_id", courseId).order("position");
      const currentRows = (current ?? []) as { id: string; kind: string }[];
      must(`save ${c.title}`, await writeCourse(db, ctx, courseId, {
        title: c.title,
        summary: c.summary,
        audience: c.audience,
        coverImageUrl: null,
        estMinutes: c.est_minutes,
        passThreshold: c.pass_threshold,
        isShared: false,
        status: "published",
        items: c.items.map((it, i) => {
          const keep = currentRows[i]?.kind === it.kind ? currentRows[i].id : undefined;
          if (it.kind === "segment") return { id: keep, kind: "segment" as const, title: it.title, body: it.body, lessonId: null };
          if (it.kind === "lesson") {
            const lessonId = lessonIds.get(it.lesson);
            if (!lessonId) fail(`${p.slug}: ${c.title}`, { message: `unknown lesson ${it.lesson}` });
            return { id: keep, kind: "lesson" as const, title: "", body: "", lessonId };
          }
          const sponsorId = sponsorIds.get(it.sponsor);
          if (!sponsorId) fail(`${p.slug}: ${c.title}`, { message: `unknown sponsor ${it.sponsor}` });
          return { id: keep, kind: "sponsor" as const, title: "", body: "", lessonId: null, sponsorId };
        }),
        tests: { pretest: c.pretest ?? [], posttest: c.pretest ?? [], final: c.final ?? [] },
      }));
      count("partner courses", !existing);
    }
    must(`offer ${c.title}`, await writeOffering(db, ctx, {
      courseId,
      delivery: c.offering.delivery,
      priceCents: 0,
      startsOn: null,
      endsOn: null,
      scheduleNote: c.offering.schedule_note ?? "",
      status: "active",
    }));
  }

  // Forever Forward courses this partner offers its members.
  for (const o of p.offersSignature) {
    const courseId = signatureIds.get(o.slug);
    if (!courseId) continue;
    must(`offer ${o.slug}`, await writeOffering(db, ctx, {
      courseId,
      delivery: o.delivery,
      priceCents: 0,
      startsOn: null,
      endsOn: null,
      scheduleNote: o.schedule_note ?? "",
      status: "active",
      showLeaderboard: o.show_leaderboard ?? true,
    }));
  }

  if (DEMO) {
    const logins = PARTNER_DEMO[p.slug];
    if (logins) {
      const adminId = await ensureDemoMember(...logins.admin);
      const memberId = await ensureDemoMember(...logins.member);
      await ensureMembership(orgId, adminId, "admin");
      await ensureMembership(orgId, memberId, "member");
    }
  }
}

async function seedDemo(courseIds: Map<string, string>) {
  const partnerId = await ensureOrg({
    slug: "riverside-community-center",
    name: "Riverside Community Center",
    tagline: "Classes, connection, and a place to grow, right in the neighborhood.",
    about:
      "Riverside Community Center has served families on the east side for more than thirty years. Our members' network is where you'll find our courses, class schedules, and each other.",
    primary_color: "#0F3D3E",
    accent_color: "#F2A65A",
    contact_email: "admin@riverside.test",
    landing_headline: "Learn something new with your neighbors",
    landing_body:
      "Join the Riverside members' network to take courses at your own pace or with an instructor, keep up with what's happening at the center, and talk with other members.",
    landing_points: [
      "Free and low-cost courses, online and in person",
      "A private space for members to share and ask questions",
      "One calendar for every class and event at the center",
    ],
    join_mode: "open",
  });

  const adminId = await ensureDemoMember("admin@riverside.test", "Renee Alvarez");
  const memberId = await ensureDemoMember("member@riverside.test", "Marcus Hill");
  await ensureDemoStaff("staff@foreverforward.test", "Forever Forward Staff");
  await ensureMembership(partnerId, adminId, "admin");
  await ensureMembership(partnerId, memberId, "member");

  await ensureOffering(partnerId, courseIds.get(FATHER_FORWARD.slug)!);
  const youthOffering = await ensureOffering(partnerId, courseIds.get(TECH_READY_YOUTH.slug)!, {
    delivery: "instructor_led",
    price_cents: 0,
    starts_on: daysFromNow(14).toISOString().slice(0, 10),
    schedule_note: "Tuesdays 6-7:30pm, Room 4",
  });

  await ensurePost(partnerId, {
    author_id: adminId,
    kind: "post",
    pinned: true,
    body: "Welcome to the Riverside members' network! This wall is for all of us. Introduce yourself, share what you're working on, and ask questions. Courses are under the Courses tab, and everything happening at the center is on the Calendar.",
  });
  await ensurePost(partnerId, {
    author_id: memberId,
    kind: "post",
    body: "Just finished the lesson on how home internet works and moved our router out of the closet. The back bedroom finally gets a signal. Wish I'd known that two years ago.",
  });
  await ensurePost(partnerId, {
    author_id: adminId,
    kind: "post",
    body: "Reminder: the computer lab is open for members on Saturday mornings. Bring your own laptop or use one of ours. A volunteer will be there if you get stuck on a lesson.",
  });

  const discussionId = await ensurePost(partnerId, {
    author_id: memberId,
    kind: "discussion",
    title: "Which learning style are you using for the lessons?",
    body: "I tried the sports version of the networking lesson and it clicked right away. The router as a point guard is going to stick with me. Curious what everyone else picked and whether it helped.",
  });
  await ensureComment(
    discussionId,
    adminId,
    "I've been using \"Show me.\" I need the diagrams. The side-by-side table of Wi-Fi and cable was the first time that made sense to me."
  );
  await ensureComment(
    discussionId,
    memberId,
    "Good to know. I'm going to try the diagram version on the next one and compare."
  );

  await ensureEvent(partnerId, adminId, {
    title: "New Member Welcome Night",
    description: "Meet the staff and other members, get help signing in, and pick your first course.",
    location: "Main Hall",
    starts: daysFromNow(5, 18, 30),
    hours: 1.5,
  });
  await ensureEvent(partnerId, adminId, {
    title: "Tech Ready Youth: First Session",
    description: "Kickoff for the instructor-led Tech Ready Youth course. Bring a phone or laptop if you have one.",
    location: "Room 4",
    starts: daysFromNow(14, 18, 0),
    hours: 1.5,
    offering_id: youthOffering,
  });
  await ensureEvent(partnerId, adminId, {
    title: "Saturday Open Computer Lab",
    description: "Drop in to work on your lessons with a volunteer nearby.",
    location: "Computer Lab",
    starts: daysFromNow(24, 10, 0),
    hours: 2,
  });
}

/* --------------------------------------------------------------------------
 * Main
 * ------------------------------------------------------------------------ */

async function main() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local first.");
  }
  console.log("Seeding the Learning Network...");

  const hostId = await ensureOrg({
    slug: "forever-forward",
    name: "Forever Forward",
    tagline: "The future belongs to our community.",
    about:
      "Forever Forward is a 501(c)(3) nonprofit in Greater Los Angeles. We introduce our community to the technologies shaping tomorrow and train people to use them, so our neighborhoods create the future and don't only consume it.",
    primary_color: "#1A1A1A",
    accent_color: "#C9A84C",
    contact_email: "hello@4everforward.net",
    landing_headline: "Understand the technology you use every day",
    landing_body:
      "Join the Forever Forward Learning Network to take courses built for real life. Every lesson can be explained the way you learn best: plain and simple, as a story, with diagrams, or through something you already know, like sports or your job.",
    landing_points: [
      "Free, self-paced courses on computers, the internet, AI, and staying safe online",
      "Lessons that adapt to how you learn",
      "A private community of members learning alongside you",
      "A path into Forever Forward's hands-on training programs",
    ],
    join_mode: "open",
    is_host: true,
  });

  const lessonIds = await ensureLessons(hostId);
  await ensureVariants(lessonIds);

  const courseIds = new Map<string, string>();
  for (const course of COURSES) {
    const id = await ensureCourse(hostId, course, lessonIds);
    courseIds.set(course.slug, id);
    await ensureOffering(hostId, id);
  }

  await ensureSponsors(hostId, courseIds);

  if (ADMIN_EMAIL) await attachHostAdmin(hostId, ADMIN_EMAIL);
  if (DEMO) await seedDemo(courseIds);
  if (PARTNERS) for (const p of PARTNER_ORGS) await seedPartner(p, lessonIds, courseIds);

  console.log("\nDone.");
  const width = Math.max(...Object.keys(tally).map((k) => k.length));
  for (const [what, n] of Object.entries(tally)) {
    console.log(`  ${what.padEnd(width)}  created ${n.created}, already there ${n.skipped}`);
  }
  if (DEMO) {
    console.log("\nTest logins (local only):");
    console.log("  admin@riverside.test       admin of Riverside Community Center");
    console.log("  member@riverside.test      member of Riverside Community Center");
    console.log("  staff@foreverforward.test  Forever Forward staff (network super-admin)");
    if (PARTNERS) {
      for (const [slug, l] of Object.entries(PARTNER_DEMO)) {
        console.log(`  ${l.admin[0].padEnd(26)} admin of ${slug}`);
        console.log(`  ${l.member[0].padEnd(26)} member of ${slug}`);
      }
    }
    console.log("  Password: the DEMO_PASSWORD constant near the top of scripts/seed-network.ts");
  }
}

main().catch((error) => {
  console.error("\nSeed failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
