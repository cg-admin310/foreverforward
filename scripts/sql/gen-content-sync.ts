// Generates scripts/sql/content-sync-2026-12-09-*.sql: what
// `seed-network.ts --sync` writes for the two signature courses, as SQL for
// the Supabase SQL editor (no service key needed). It follows the seed's own
// rules: the course row, chapters and steps matched by seed_key and updated in
// place (so progress, journals and past answers stay), tests updated in place
// by question key, the hands-on check, and the hand-written teen lesson
// versions. It does not touch the shared lessons, sponsors or offerings, and
// it deletes nothing.
// Run: npx tsx scripts/sql/gen-content-sync.ts
import { writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { FATHER_FORWARD } from "../network-content/father-forward";
import { TECH_READY_YOUTH } from "../network-content/tech-ready-youth";
import { TEEN_VARIANTS } from "../network-content/lessons-teen";
import type { SigChapter, SigCourse, SigItem } from "../network-content/signature";

const TAG = "$" + "t" + "$";
const DO = "$" + "sync" + "$";
const HOST = "forever-forward";

const text = (s: string | null | undefined) => {
  if (s === null || s === undefined) return "NULL";
  if (s.includes(TAG) || s.includes(DO)) throw new Error("dollar tag in text");
  return `${TAG}${s}${TAG}`;
};
const json = (v: unknown) => (v === null || v === undefined ? "NULL" : `${text(JSON.stringify(v))}::jsonb`);
const int = (n: number | null | undefined) => (typeof n === "number" ? String(Math.round(n)) : "NULL");
const bool = (b: unknown) => (b ? "true" : "false");
const key = (s: string) => {
  if (!/^[a-z0-9._~-]+$/i.test(s)) throw new Error(`odd key ${s}`);
  return `'${s}'`;
};

interface Glossary {
  term: string;
  meaning: string;
}
/** As cleanGlossary in the seed: trimmed, both parts present, one per term. */
function cleanGlossary(list: unknown): Glossary[] {
  if (!Array.isArray(list)) return [];
  const out: Glossary[] = [];
  const seen = new Set<string>();
  for (const g of list as Partial<Glossary>[]) {
    const term = typeof g?.term === "string" ? g.term.trim() : "";
    const meaning = typeof g?.meaning === "string" ? g.meaning.trim() : "";
    if (!term || !meaning || seen.has(term.toLowerCase())) continue;
    seen.add(term.toLowerCase());
    out.push({ term, meaning });
  }
  return out;
}

/** One step's columns, as itemRow in the seed. lesson_id is SQL. */
function itemCols(item: SigItem): Record<string, string> {
  const base: Record<string, string> = {
    title: text(""),
    body: "NULL",
    role: "NULL",
    lesson_id: "NULL",
    scene: "NULL",
    scene_config: json({}),
    checklist: json([]),
    sponsor_slot: "NULL",
    image_url: "NULL",
  };
  switch (item.kind) {
    case "segment":
      return { ...base, kind: "'segment'", role: text(item.role), title: text(item.title), body: text(item.body), image_url: text(item.imageUrl ?? null) };
    case "lesson":
      return {
        ...base,
        kind: "'lesson'",
        lesson_id: `(SELECT id FROM net_lessons WHERE org_id = v_host AND seed_key = ${key(item.lessonKey)})`,
      };
    case "interactive": {
      const modules = (item.headsetModules ?? []).filter((m) => typeof m === "string" && m.trim().length > 0);
      const config = modules.length ? { ...(item.config ?? {}), headsetModules: modules } : item.config ?? {};
      return { ...base, kind: "'interactive'", title: text(item.title), body: text(item.body), scene: text(item.scene), scene_config: json(config) };
    }
    case "reflection":
      return { ...base, kind: "'reflection'", title: text(item.title), body: text(item.prompt), scene_config: json(item.quick ? { quick: item.quick } : {}) };
    case "action": {
      const config: Record<string, unknown> = {};
      if (item.proofPrompt?.trim()) config.proofPrompt = item.proofPrompt.trim();
      if (item.together) config.together = true;
      return { ...base, kind: "'action'", title: text(item.title), body: text(item.body), checklist: json(item.checklist), scene_config: json(config) };
    }
    case "sponsor":
      return { ...base, kind: "'sponsor'", sponsor_slot: int(item.slot) };
  }
}

function chapterCols(chapter: SigChapter, position: number): Record<string, string> {
  const objectives = (chapter.objectives ?? []).map((o) => ({ key: o.key, text: o.text, standards: o.standards ?? [] }));
  const glossary = cleanGlossary(chapter.glossary);
  const guide: Record<string, unknown> = { ...(chapter.guide ?? {}) };
  if (glossary.length) guide.glossary = glossary;
  const minutes = (n: number | undefined) => (typeof n === "number" && n > 0 ? Math.round(n) : null);
  return {
    position: String(position),
    title: text(chapter.title),
    summary: text(chapter.summary),
    cover_image_url: text(chapter.coverImageUrl ?? null),
    facilitator_notes: text(chapter.facilitatorNotes ?? null),
    sponsor_slot: int(chapter.sponsorSlot ?? null),
    objectives: json(objectives),
    contact_minutes: int(minutes(chapter.contactMinutes)),
    led_minutes: int(minutes(chapter.ledMinutes)),
    guide: Object.keys(guide).length ? json(guide) : "NULL",
  };
}

function handsOn(course: SigCourse) {
  const c = course.handsOnCheck;
  if (!c) return null;
  const seen = new Set<string>();
  const tasks: { key: string; text: string }[] = [];
  for (const t of c.tasks ?? []) {
    const k = (t.key ?? "").trim();
    const x = (t.text ?? "").trim();
    if (!k || !x || seen.has(k)) continue;
    seen.add(k);
    tasks.push({ key: k, text: x });
  }
  if (!tasks.length) return null;
  return { title: (c.title ?? "").trim() || "Hands-on check", intro: (c.intro ?? "").trim(), tasks };
}

const set = (cols: Record<string, string>) =>
  Object.entries(cols)
    .map(([k, v]) => `${k} = ${v}`)
    .join(", ");

function upsert(table: string, seedKey: string, cols: Record<string, string>, what: string): string[] {
  const names = Object.keys(cols);
  return [
    `  UPDATE ${table} SET ${set(cols)} WHERE course_id = v_course AND seed_key = ${key(seedKey)};`,
    `  GET DIAGNOSTICS n = ROW_COUNT; IF n > 1 THEN RAISE EXCEPTION '${what}: % rows', n; END IF;`,
    `  IF n = 0 THEN INSERT INTO ${table} (course_id, seed_key, ${names.join(", ")}) VALUES (v_course, ${key(seedKey)}, ${names.map((k) => cols[k]).join(", ")}); END IF;`,
  ];
}

const head = (title: string) => [
  `-- Content sync (2026-12-09): ${title}`,
  "-- Generated by scripts/sql/gen-content-sync.ts from scripts/network-content.",
  "-- One transaction: every check must hold, or nothing changes.",
  `DO ${DO}`,
  "DECLARE v_host uuid; v_course uuid; v_mod uuid; v_lesson uuid; n int;",
  "BEGIN",
  `  SELECT id INTO v_host FROM net_orgs WHERE slug = '${HOST}';`,
  "  IF v_host IS NULL THEN RAISE EXCEPTION 'host org not found'; END IF;",
];

function courseSql(course: SigCourse): string {
  const out = head(`${course.title}, version ${course.version}`);
  out.push(
    `  SELECT id INTO v_course FROM net_courses WHERE org_id = v_host AND slug = ${key(course.slug)};`,
    `  IF v_course IS NULL THEN RAISE EXCEPTION 'course ${course.slug} not found'; END IF;`
  );
  const settings: Record<string, string> = {
    title: text(course.title),
    summary: text(course.summary),
    audience: text(course.audience),
    est_minutes: int(course.est_minutes),
    tier: "'signature'",
    tagline: text(course.tagline),
    stage_theme: text(course.stage_theme),
    plan_title: text(course.plan_title),
    cover_image_url: text(course.cover_image_url),
    game_mode: bool(course.game_mode),
    awards_certificate: "true",
    next_step_label: text(course.next_step_label),
    next_step_url: text(course.next_step_url),
    alignment: json(course.alignment ?? null),
    version: text(course.version ?? null),
    changelog: json(course.changelog ?? []),
  };
  if (typeof course.publicSyllabus === "boolean") settings.public_syllabus = bool(course.publicSyllabus);
  const check = handsOn(course);
  if (check) settings.hands_on_check = json(check);
  out.push(`  UPDATE net_courses SET ${set(settings)} WHERE id = v_course;`);

  // Every lesson a step points at must exist before anything is written.
  const lessonKeys = [...new Set(course.chapters.flatMap((c) => c.items).flatMap((i) => (i.kind === "lesson" ? [i.lessonKey] : [])))];
  for (const k of lessonKeys) {
    out.push(
      `  IF NOT EXISTS (SELECT 1 FROM net_lessons WHERE org_id = v_host AND seed_key = ${key(k)}) THEN RAISE EXCEPTION 'lesson ${k} not found'; END IF;`
    );
  }

  let position = 0;
  let steps = 0;
  course.chapters.forEach((chapter, i) => {
    out.push(...upsert("net_course_modules", chapter.key, chapterCols(chapter, i), `${course.slug} chapter ${chapter.key}`));
    out.push(`  SELECT id INTO STRICT v_mod FROM net_course_modules WHERE course_id = v_course AND seed_key = ${key(chapter.key)};`);
    for (const item of chapter.items) {
      const cols = { ...itemCols(item), position: String(position++), module_id: "v_mod" };
      out.push(...upsert("net_course_items", item.key, cols, `${course.slug} step ${item.key}`));
      steps += 1;
    }
  });
  out.push(
    `  SELECT count(*) INTO n FROM net_course_modules WHERE course_id = v_course;`,
    `  IF n <> ${course.chapters.length} THEN RAISE EXCEPTION '${course.slug}: % chapters live, expected ${course.chapters.length}', n; END IF;`,
    `  SELECT count(*) INTO n FROM net_course_items WHERE course_id = v_course;`,
    `  IF n <> ${steps} THEN RAISE EXCEPTION '${course.slug}: % steps live, expected ${steps}', n; END IF;`
  );

  const forms = {
    pretest: course.pretest,
    posttest: course.posttest?.length ? course.posttest : course.pretest,
    final: course.final,
  };
  for (const [kind, qs] of Object.entries(forms)) {
    const list = qs ?? [];
    list.forEach((q, i) => {
      const x = q as unknown as { key?: string; objective?: string };
      const k = x.key?.trim() || `q${i + 1}`;
      out.push(
        `  UPDATE net_questions SET position = ${i}, prompt = ${text(q.prompt)}, options = ${json(q.options)}, correct_index = ${q.correct_index}, explanation = ${text(q.explanation ?? null)}, objective_key = ${text(x.objective?.trim() || null)} WHERE course_id = v_course AND kind = '${kind}' AND seed_key = ${key(k)};`,
        `  GET DIAGNOSTICS n = ROW_COUNT; IF n <> 1 THEN RAISE EXCEPTION '${course.slug} ${kind} ${k}: % rows', n; END IF;`
      );
    });
    out.push(
      `  SELECT count(*) INTO n FROM net_questions WHERE course_id = v_course AND kind = '${kind}';`,
      `  IF n <> ${list.length} THEN RAISE EXCEPTION '${course.slug} ${kind}: % questions live, expected ${list.length}', n; END IF;`
    );
  }
  out.push(`END ${DO};`, "");
  return out.join("\n");
}

function variantsSql(list: typeof TEEN_VARIANTS, title: string): string {
  const out = head(title);
  for (const v of list) {
    const lens = text(v.lens);
    const style = text(v.style);
    out.push(
      `  SELECT id INTO v_lesson FROM net_lessons WHERE org_id = v_host AND seed_key = ${key(v.lessonKey)};`,
      `  IF v_lesson IS NULL THEN RAISE EXCEPTION 'lesson ${v.lessonKey} not found'; END IF;`,
      `  UPDATE net_lesson_variants SET lens_label = ${text(v.lens_label)}, body = ${text(v.body)}, source = 'authored' WHERE lesson_id = v_lesson AND style = ${style} AND lens = ${lens} AND owner_member_id IS NULL;`,
      `  GET DIAGNOSTICS n = ROW_COUNT; IF n > 1 THEN RAISE EXCEPTION 'version ${v.lessonKey}: % rows', n; END IF;`,
      `  IF n = 0 THEN INSERT INTO net_lesson_variants (lesson_id, style, lens, lens_label, body, source) VALUES (v_lesson, ${style}, ${lens}, ${text(v.lens_label)}, ${text(v.body)}, 'authored'); END IF;`
    );
  }
  out.push(`END ${DO};`, "");
  return out.join("\n");
}

const half = Math.ceil(TEEN_VARIANTS.length / 2);
const files: [string, string][] = [
  ["1-father-forward", courseSql(FATHER_FORWARD)],
  ["2-tech-ready-youth", courseSql(TECH_READY_YOUTH)],
  ["3-teen-lessons-a", variantsSql(TEEN_VARIANTS.slice(0, half), `teen lesson versions 1 to ${half}`)],
  ["4-teen-lessons-b", variantsSql(TEEN_VARIANTS.slice(half), `teen lesson versions ${half + 1} to ${TEEN_VARIANTS.length}`)],
];
for (const [name, sql] of files) {
  const file = `scripts/sql/content-sync-2026-12-09-${name}.sql`;
  writeFileSync(file, sql);
  console.log(file, sql.length, "chars, sha256", createHash("sha256").update(sql).digest("hex").slice(0, 16), "non-ascii", (sql.match(/[^\x00-\x7f]/g) ?? []).length);
}
// Keys the pre-check compares with the live rows.
for (const c of [FATHER_FORWARD, TECH_READY_YOUTH]) {
  console.log(c.slug, "chapters", c.chapters.map((x) => x.key).join(","));
  console.log(c.slug, "steps", c.chapters.flatMap((x) => x.items).map((i) => `${i.key}:${i.kind}`).join(","));
}
console.log("teen lessons", TEEN_VARIANTS.map((v) => `${v.lessonKey}/${v.style}/${v.lens}`).join(","));
