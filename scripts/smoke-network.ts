/**
 * Learning network smoke test.
 *
 *   npx tsx scripts/smoke-network.ts                 # content + pages on http://localhost:3000
 *   npx tsx scripts/smoke-network.ts --base https://4everforward.net
 *   npx tsx scripts/smoke-network.ts --no-http       # content checks only
 *
 * Read-only. Uses the service role key from .env.local to check that what's in
 * the database can actually be taken (every step points at something real,
 * every quiz has a right answer, Forever Forward courses stay free), then
 * requests the public pages signed out and checks that private pages and
 * downloads refuse a stranger. Exits 1 if anything fails.
 *
 * Signature courses that have chapter objectives (migration 022) get more
 * checks: every chapter has objectives and hours, every test question is
 * keyed and tied to an objective, the pre-test and post-test cover the same
 * objectives, every objective is tested, and every standards code is in the
 * registry. A course with no objectives yet skips them.
 */
import { readFileSync } from "fs";
import { resolve } from "path";
import { createClient } from "@supabase/supabase-js";
import { config } from "dotenv";
import { isKnownStandard } from "../lib/network/standards";

config({ path: resolve(process.cwd(), ".env.local"), quiet: true });

const args = process.argv.slice(2);
const baseAt = args.indexOf("--base");
const BASE = (baseAt >= 0 && args[baseAt + 1] ? args[baseAt + 1] : "http://localhost:3000").replace(/\/$/, "");
const HTTP = !args.includes("--no-http");

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const failures: string[] = [];
let passed = 0;
function check(ok: boolean, what: string) {
  if (ok) passed += 1;
  else failures.push(what);
}

/** Scene keys the course player knows how to draw, read from the registry. */
function registeredScenes(): Set<string> {
  const src = readFileSync(resolve(process.cwd(), "components/network/scenes/index.tsx"), "utf8");
  const block = src.slice(src.indexOf("export const SCENES"));
  // One line per scene: `"network-map": entry("Network map", () => import("./network-map")),`
  const keys = [...block.matchAll(/^\s*"?([a-z0-9-]+)"?\s*:\s*entry\(/gm)].map((m) => m[1]);
  return new Set(keys);
}

async function all<T>(table: string, columns: string): Promise<T[]> {
  const { data, error } = await db.from(table).select(columns).limit(10000);
  if (error) throw new Error(`${table}: ${error.message}`);
  return (data ?? []) as T[];
}

interface Org { id: string; slug: string; name: string; is_host: boolean; status: string; primary_color: string | null }
interface Course { id: string; org_id: string; title: string; status: string; tier: string; awards_certificate: boolean }
interface Item { id: string; course_id: string; kind: string; title: string; lesson_id: string | null; scene: string | null; sponsor_slot: number | null; module_id: string | null }
interface Module { id: string; course_id: string; title: string }
interface Question { id: string; kind: string; lesson_id: string | null; course_id: string | null; prompt: string; options: unknown; correct_index: number }
interface Offering { id: string; org_id: string; course_id: string; price_cents: number; status: string }
interface Lesson { id: string; title: string; status: string }
// Columns from migration 022, read separately so this still runs without them.
interface ModuleExtra { id: string; course_id: string; title: string; seed_key: string | null; objectives: unknown; contact_minutes: number | null }
interface QuestionExtra { id: string; kind: string; course_id: string | null; prompt: string; seed_key: string | null; objective_key: string | null }
interface LessonExtra { id: string; org_id: string; title: string; seed_key: string | null }

/** Like all(), but answers null when the columns aren't there yet (022 not applied). */
async function allIfThere<T>(table: string, columns: string): Promise<T[] | null> {
  const { data, error } = await db.from(table).select(columns).limit(10000);
  if (error) return null;
  return (data ?? []) as T[];
}

interface Objective { key: string; standards: string[] }

function objectivesOf(value: unknown): Objective[] {
  if (!Array.isArray(value)) return [];
  return (value as { key?: unknown; standards?: unknown }[])
    .filter((o) => typeof o?.key === "string" && (o.key as string).trim().length > 0)
    .map((o) => ({
      key: (o.key as string).trim(),
      standards: Array.isArray(o.standards) ? o.standards.filter((c): c is string => typeof c === "string") : [],
    }));
}

/**
 * Objectives, hours, test coverage and standards codes, for signature courses
 * that have any chapter objectives at all.
 */
async function objectiveChecks(courses: Course[], items: Item[], hostOrgIds: Set<string>) {
  const [modules, questions, lessons] = await Promise.all([
    allIfThere<ModuleExtra>("net_course_modules", "id, course_id, title, seed_key, objectives, contact_minutes"),
    allIfThere<QuestionExtra>("net_questions", "id, kind, course_id, prompt, seed_key, objective_key"),
    allIfThere<LessonExtra>("net_lessons", "id, org_id, title, seed_key"),
  ]);
  if (!modules || !questions || !lessons) {
    console.log("  (objective checks skipped: the columns from migration 022 aren't in this database yet)\n");
    return;
  }
  const lessonById = new Map(lessons.map((l) => [l.id, l]));

  for (const course of courses.filter((c) => c.tier === "signature" && c.status === "published")) {
    const name = `"${course.title}"`;
    const chapters = modules.filter((m) => m.course_id === course.id);
    const byChapter = chapters.map((m) => ({ chapter: m, objectives: objectivesOf(m.objectives) }));
    const objectives = byChapter.flatMap((c) => c.objectives);
    if (objectives.length === 0) continue; // not written yet

    const keys = objectives.map((o) => o.key);
    const known = new Set(keys);
    check(known.size === keys.length, `${name} objective keys are all different`);
    for (const { chapter, objectives: own } of byChapter) {
      const where = `${name} chapter "${chapter.title}"`;
      check(own.length >= 1, `${where} has at least one objective`);
      check((chapter.contact_minutes ?? 0) > 0, `${where} has its self-paced minutes set`);
      for (const o of own) {
        if (chapter.seed_key) check(o.key.startsWith(`${chapter.seed_key}.`), `${where} objective ${o.key} is keyed "${chapter.seed_key}.<n>"`);
        for (const code of o.standards) check(isKnownStandard(code), `${where} objective ${o.key} uses a standards code in the registry (${code})`);
      }
    }

    const tests = questions.filter((q) => q.course_id === course.id && q.kind !== "lesson");
    for (const q of tests) {
      const where = `${name} ${q.kind} question "${q.prompt.slice(0, 50)}"`;
      check(!!q.seed_key, `${where} has a key`);
      check(!!q.objective_key && known.has(q.objective_key), `${where} is tied to an objective of this course (${q.objective_key ?? "none"})`);
    }
    const covered = (kind: string) =>
      new Set(tests.filter((q) => q.kind === kind && q.objective_key).map((q) => q.objective_key as string));
    const pre = covered("pretest");
    const post = covered("posttest");
    if (pre.size > 0 || post.size > 0) {
      const onlyPre = [...pre].filter((k) => !post.has(k));
      const onlyPost = [...post].filter((k) => !pre.has(k));
      check(
        onlyPre.length === 0 && onlyPost.length === 0,
        `${name} pre-test and post-test cover the same objectives (only in pre-test: ${onlyPre.join(", ") || "none"}; only in post-test: ${onlyPost.join(", ") || "none"})`
      );
    }
    const assessed = new Set([...covered("final"), ...post]);
    for (const key of known) {
      check(assessed.has(key), `${name} objective ${key} is checked by the final exam or the post-test`);
    }

    // Shared lessons this course uses are matched by key from here on.
    const usedLessonIds = new Set(items.filter((i) => i.course_id === course.id && i.lesson_id).map((i) => i.lesson_id!));
    for (const id of usedLessonIds) {
      const lesson = lessonById.get(id);
      if (lesson && hostOrgIds.has(lesson.org_id)) check(!!lesson.seed_key, `${name} lesson "${lesson.title}" has a seed key`);
    }
  }
}

async function content(): Promise<{ orgs: Org[]; offerings: Offering[] }> {
  const [orgs, courses, items, modules, questions, offerings, lessons] = await Promise.all([
    all<Org>("net_orgs", "id, slug, name, is_host, status, primary_color"),
    all<Course>("net_courses", "id, org_id, title, status, tier, awards_certificate"),
    all<Item>("net_course_items", "id, course_id, kind, title, lesson_id, scene, sponsor_slot, module_id"),
    all<Module>("net_course_modules", "id, course_id, title"),
    all<Question>("net_questions", "id, kind, lesson_id, course_id, prompt, options, correct_index"),
    all<Offering>("net_offerings", "id, org_id, course_id, price_cents, status"),
    all<Lesson>("net_lessons", "id, title, status"),
  ]);
  const scenes = registeredScenes();
  const orgById = new Map(orgs.map((o) => [o.id, o]));
  const lessonById = new Map(lessons.map((l) => [l.id, l]));
  const moduleById = new Map(modules.map((m) => [m.id, m]));
  const courseById = new Map(courses.map((c) => [c.id, c]));

  check(orgs.filter((o) => o.is_host).length === 1, "exactly one host org (Forever Forward)");
  check(scenes.size >= 10, `scene registry readable (found ${scenes.size})`);

  for (const course of courses.filter((c) => c.status === "published")) {
    const name = `"${course.title}"`;
    const steps = items.filter((i) => i.course_id === course.id);
    check(steps.length > 0, `${name} has steps`);
    if (course.tier === "signature") {
      check(!!orgById.get(course.org_id)?.is_host, `${name} is a signature course owned by the host org`);
    }
    for (const step of steps) {
      const where = `${name} step "${step.title || step.kind}"`;
      if (step.kind === "lesson") {
        const lesson = step.lesson_id ? lessonById.get(step.lesson_id) : undefined;
        check(!!lesson, `${where} points at a lesson that exists`);
        check(!lesson || lesson.status === "published", `${where} uses a published lesson`);
      }
      if (step.kind === "interactive") check(!!step.scene && scenes.has(step.scene), `${where} uses a known scene (${step.scene})`);
      if (step.module_id) check(moduleById.get(step.module_id)?.course_id === course.id, `${where} sits in a chapter of the same course`);
    }
    const slots = steps.filter((s) => s.kind === "sponsor");
    check(slots.length <= 4, `${name} has at most 4 sponsor pages (has ${slots.length})`);
    for (const m of modules.filter((x) => x.course_id === course.id)) {
      check(steps.some((s) => s.module_id === m.id), `${name} chapter "${m.title}" has steps`);
    }
    if (course.awards_certificate) {
      check(questions.some((q) => q.course_id === course.id && q.kind === "final"), `${name} awards a certificate, so it has a final exam`);
    }
  }

  // Lesson quizzes used by published courses, and every course test.
  const usedLessons = new Set(
    items.filter((i) => i.lesson_id && courseById.get(i.course_id)?.status === "published").map((i) => i.lesson_id!)
  );
  for (const q of questions) {
    if (q.kind === "lesson" && !usedLessons.has(q.lesson_id!)) continue;
    const options = Array.isArray(q.options) ? q.options : [];
    const where = `question "${q.prompt.slice(0, 50)}"`;
    check(options.length >= 2, `${where} has at least two choices`);
    check(q.correct_index >= 0 && q.correct_index < options.length, `${where} marks a real choice as right`);
    check(options.every((o) => typeof o === "string" && o.trim().length > 0), `${where} has no blank choices`);
  }

  for (const off of offerings.filter((o) => o.status === "active")) {
    const course = courseById.get(off.course_id);
    const org = orgById.get(off.org_id);
    const where = `${org?.name ?? "?"} offering "${course?.title ?? "?"}"`;
    check(course?.status === "published", `${where} is for a published course`);
    if (course && orgById.get(course.org_id)?.is_host) check(off.price_cents === 0, `${where} is free (Forever Forward course)`);
  }

  await objectiveChecks(courses, items, new Set(orgs.filter((o) => o.is_host).map((o) => o.id)));

  return { orgs: orgs.filter((o) => o.status === "active"), offerings: offerings.filter((o) => o.status === "active") };
}

async function get(path: string, init?: RequestInit): Promise<{ status: number; location: string; body: string }> {
  try {
    const res = await fetch(`${BASE}${path}`, { redirect: "manual", signal: AbortSignal.timeout(90_000), ...init });
    const body = await res.text().catch(() => "");
    return { status: res.status, location: res.headers.get("location") ?? "", body };
  } catch (e) {
    return { status: 0, location: e instanceof Error ? e.message : String(e), body: "" };
  }
}

/**
 * Private pages stream (they have a loading screen), so a redirect can arrive
 * as a 200 whose body only tells the browser where to go instead.
 */
function sendsToSignIn(r: { status: number; location: string; body: string }, slug: string): boolean {
  if (r.status >= 300 && r.status < 400) return /sign-in|join/.test(r.location);
  if (r.status !== 200) return false;
  const streamed = new RegExp(`NEXT_REDIRECT;(replace|push);/network/${slug}/(sign-in|join)`).test(r.body);
  const leaked = /Welcome back|My learning/.test(r.body);
  return streamed && !leaked;
}

async function pages(orgs: Org[], offerings: Offering[]) {
  const home = await get("/network");
  if (home.status === 0) {
    failures.push(`could not reach ${BASE} (${home.location}). Start the site, or pass --no-http.`);
    return;
  }
  check(home.status === 200, `/network loads (got ${home.status})`);

  for (const org of orgs) {
    for (const page of ["", "/sign-in", "/join", "/forgot-password", "/reset-password"]) {
      const path = `/network/${org.slug}${page}`;
      const r = await get(path);
      check(r.status === 200, `${path} loads signed out (got ${r.status})`);
    }
    const portal = await get(`/network/${org.slug}/home`);
    check(sendsToSignIn(portal, org.slug), `/network/${org.slug}/home sends a stranger to sign in (got ${portal.status} ${portal.location})`);
  }

  const fakeId = "00000000-0000-4000-8000-000000000000";
  const realOffering = offerings[0]?.id ?? fakeId;
  const guarded: [string, RequestInit?][] = [
    [`/api/network/report/${realOffering}`],
    [`/api/network/certificate/${fakeId}`],
    [`/api/network/plan/${fakeId}`],
    [
      "/api/network/adapt",
      {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ orgId: orgs[0]?.id ?? fakeId, lessonId: fakeId, style: "standard", lens: "general", mode: "sample" }),
      },
    ],
  ];
  for (const [path, init] of guarded) {
    const r = await get(path, init);
    check([401, 403, 404].includes(r.status), `${init?.method ?? "GET"} ${path} refuses a stranger (got ${r.status})`);
  }

  for (const path of ["/network/verify/NOT-A-CODE", "/network/guardian/not-a-real-token-0000000000"]) {
    const r = await get(path);
    check(r.status > 0 && r.status < 500, `${path} handles a bad link without crashing (got ${r.status})`);
  }
}

async function main() {
  console.log(`Learning network smoke test${HTTP ? ` against ${BASE}` : " (content only)"}\n`);
  const { orgs, offerings } = await content();
  if (HTTP) await pages(orgs, offerings);
  if (failures.length) {
    console.log(`${passed} passed, ${failures.length} failed:\n`);
    for (const f of failures) console.log(`  ✗ ${f}`);
    process.exit(1);
  }
  console.log(`All ${passed} checks passed.`);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
