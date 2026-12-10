/**
 * Content checks for the Forever Forward signature courses. No database, no
 * network: it reads the content files and fails if anything breaks the rules
 * the courses are written to (see docs/ROUND_THREE_STATUS.md and
 * docs/ART_DIRECTION.md). Run it after every content change:
 *
 *   npm run check:content
 *
 * Exits 1 with a list of problems, or 0 with a short summary.
 */
import { LESSONS, VARIANTS, type SeedLesson, type SeedQuestion } from "./network-content/lessons";
import { FUTURE_LESSONS } from "./network-content/lessons-future";
import { TEEN_LESSON_BODIES, TEEN_VARIANTS } from "./network-content/lessons-teen";
import { FATHER_FORWARD } from "./network-content/father-forward";
import { TECH_READY_YOUTH } from "./network-content/tech-ready-youth";
import { PRESS_START } from "./network-content/press-start";
import { ESPORTS_LESSONS } from "./network-content/lessons-esports";
import type { SigCourse } from "./network-content/signature";
import { ALL_FIGURES, CAREER_ROLES, TECH_PLUS } from "./network-content/career-facts";
import { isKnownStandard } from "../lib/network/standards";
import { DEFAULT_STYLE, TEEN_STANDARD_LENS } from "../lib/network/constants";
import { XR_MODULES } from "../lib/network/xr";
import { getAllProgramSlugs } from "../lib/data/programs";
import { getAllUmbrellaSlugs } from "../lib/data/umbrellas";

const problems: string[] = [];
const warnings: string[] = [];
let checks = 0;
function expect(ok: boolean, what: string) {
  checks += 1;
  if (!ok) problems.push(what);
}
function warn(ok: boolean, what: string) {
  if (!ok) warnings.push(what);
}

/* --------------------------------------------------------------------------
 * Reading helpers
 * ------------------------------------------------------------------------ */

/** Markdown down to the sentences a reader reads: no code, tables, markup or links' addresses. */
function prose(md: string): string {
  return md
    .replace(/```[\s\S]*?```/g, " ")
    .split("\n")
    .filter((l) => !/^\s*\|/.test(l))
    .join("\n")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,4}\s.*$/gm, " ")
    .replace(/^\s*>\s?\[![A-Z]+\]\s*/gm, "")
    .replace(/[*_`>#]/g, " ");
}

function paragraphs(md: string): string[] {
  return md
    .replace(/```[\s\S]*?```/g, "\n\n")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p && !/^(#{1,4}\s|\||```)/.test(p) && !/^\s*([-*•]|\d+[.)])\s/.test(p));
}

const words = (text: string) => text.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));

function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (!w) return 0;
  if (w.length <= 3) return 1;
  const trimmed = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "");
  const groups = trimmed.match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups ? groups.length : 1);
}

/** Flesch-Kincaid grade level of a passage (approximate, like every FK tool). */
function gradeLevel(text: string): number {
  const sentences = text.split(/[.!?]+(?:\s|$)/).filter((s) => words(s).length > 0);
  const ws = words(text);
  if (sentences.length === 0 || ws.length === 0) return 0;
  const syl = ws.reduce((n, w) => n + syllables(w), 0);
  return 0.39 * (ws.length / sentences.length) + 11.8 * (syl / ws.length) - 15.59;
}

/* --------------------------------------------------------------------------
 * Quizzes and tests
 * ------------------------------------------------------------------------ */

type KeyedQuestion = SeedQuestion & { key?: string; objective?: string };

function checkQuestions(where: string, questions: KeyedQuestion[], opts: { count?: [number, number]; needObjective?: Set<string> }) {
  const [min, max] = opts.count ?? [1, 99];
  expect(questions.length >= min && questions.length <= max, `${where}: has ${questions.length} questions (want ${min}–${max})`);
  const keys = new Set<string>();
  const positions = [0, 0, 0, 0];
  for (const [i, q] of questions.entries()) {
    const label = `${where} q${i + 1}`;
    expect(!!q.key, `${label}: has no key`);
    if (q.key) {
      expect(!keys.has(q.key), `${label}: key "${q.key}" is used twice`);
      keys.add(q.key);
    }
    expect(q.options.length === 4, `${label}: has ${q.options.length} options (want 4)`);
    expect(q.correct_index >= 0 && q.correct_index < q.options.length, `${label}: correct_index is out of range`);
    expect(!!q.explanation && q.explanation.trim().length > 20, `${label}: explanation is missing or too short`);
    positions[q.correct_index] = (positions[q.correct_index] ?? 0) + 1;
    if (opts.needObjective) {
      expect(!!q.objective && opts.needObjective.has(q.objective), `${label}: objective "${q.objective ?? ""}" isn't one of this course's objectives`);
    }
    const lengths = q.options.map((o) => o.length);
    const longest = Math.max(...lengths);
    warn(
      !(lengths[q.correct_index] === longest && lengths.filter((l) => l === longest).length === 1 && longest > 1.6 * Math.min(...lengths)),
      `${label}: the right answer is by far the longest option`
    );
  }
  const cap = Math.max(2, Math.ceil(questions.length * 0.3));
  expect(
    positions.every((n) => n <= cap),
    `${where}: right answers bunch up in one position (${positions.join("/")} across A/B/C/D)`
  );
  return keys;
}

/* --------------------------------------------------------------------------
 * Lessons
 * ------------------------------------------------------------------------ */

const ALL_LESSONS: (SeedLesson & { glossary?: { term: string; meaning: string }[] })[] = [...LESSONS, ...FUTURE_LESSONS, ...ESPORTS_LESSONS];
const lessonKeys = new Set<string>();

/** The rules every lesson body is written to, whoever it is written for. Returns its word count. */
function checkLessonBody(where: string, body: string): number {
  const count = words(prose(body)).length;
  expect(count >= 350 && count <= 700, `${where}: ${count} words (want 350–700)`);
  expect(/^##\s+Try it\b/m.test(body), `${where}: no "## Try it" section`);
  expect(/^##\s+Remember this\b/m.test(body), `${where}: no "## Remember this" section`);
  expect(/No device handy\?/.test(body), `${where}: the Try it has no "No device handy?" line`);
  expect(!/^##\s/.test(body.trim()), `${where}: starts with a heading instead of a hook`);
  const grade = gradeLevel(prose(body));
  expect(grade <= 8.5, `${where}: reads at about grade ${grade.toFixed(1)} (want 8 or below)`);
  for (const p of paragraphs(body)) {
    const n = words(p).length;
    expect(n <= 60, `${where}: a paragraph runs ${n} words (max 60): "${p.slice(0, 60)}…"`);
  }
  return count;
}

for (const lesson of ALL_LESSONS) {
  const where = `Lesson "${lesson.title}"`;
  expect(!lessonKeys.has(lesson.key), `${where}: key "${lesson.key}" is used twice`);
  lessonKeys.add(lesson.key);
  const count = checkLessonBody(where, lesson.body);
  expect(lesson.key_points.length >= 4 && lesson.key_points.length <= 7, `${where}: ${lesson.key_points.length} key points (want 4–7)`);
  expect((lesson.glossary?.length ?? 0) >= 4, `${where}: glossary has ${lesson.glossary?.length ?? 0} terms (want 4 or more)`);
  const minutes = Math.round(count / 150 + 4);
  warn(Math.abs(lesson.est_minutes - minutes) <= 2, `${where}: est_minutes is ${lesson.est_minutes}, the text suggests about ${minutes}`);
  checkQuestions(`${where} quiz`, lesson.questions as KeyedQuestion[], { count: [5, 5] });
}

for (const v of VARIANTS) {
  expect(lessonKeys.has(v.lessonKey), `Authored version ${v.style}/${v.lens}: points at unknown lesson "${v.lessonKey}"`);
  expect(/^##\s+Try it\b/m.test(v.body) && /^##\s+Remember this\b/m.test(v.body), `Authored version ${v.style}/${v.lens}: missing Try it or Remember this`);
}

/* --------------------------------------------------------------------------
 * Teen versions (lessons-teen.ts): what a learner under 18 reads by default.
 * Each one has to keep the original's shape and teach the same things,
 * because the lesson quiz is shared with adults.
 * ------------------------------------------------------------------------ */

const TEEN_STOP = new Set(
  "about above after again against along already another around because before being below between cannot could different does during every everything first found other others should since their there these thing things those through under until using usually where which while whose would called means often instead rather together without".split(" ")
);

/** Words, numbers and short all-capital names (CPU, DNS) in a passage, lower-cased. */
function termsIn(text: string): Set<string> {
  const out = new Set<string>();
  for (const m of text.matchAll(/[A-Za-z0-9][A-Za-z0-9,./+-]*[A-Za-z0-9]|[A-Za-z0-9]/g)) {
    const raw = m[0];
    const isNumber = /\d/.test(raw);
    const isAcronym = /^[A-Z][A-Z0-9-]{1,}$/.test(raw);
    if (isNumber || isAcronym || raw.length >= 6) out.add(raw.toLowerCase());
  }
  return out;
}

/** Fenced blocks (code, flow pictures) and table rows: these have to match the original exactly. */
const fenced = (md: string) => md.match(/```[\s\S]*?```/g) ?? [];
const tableRows = (md: string) => md.split("\n").filter((l) => /^\s*\|/.test(l));
const headings = (md: string) => md.split("\n").filter((l) => /^##\s/.test(l));
const boldTerms = (md: string) => new Set([...md.matchAll(/\*\*([^*]+)\*\*/g)].map((m) => m[1].toLowerCase()));

const teenLessonKeys = new Set<string>();
for (const ch of TECH_READY_YOUTH.chapters) {
  for (const item of ch.items) if (item.kind === "lesson") teenLessonKeys.add(item.lessonKey);
}
for (const key of teenLessonKeys) {
  expect(!!TEEN_LESSON_BODIES[key], `Teen versions: Tech Ready Youth uses lesson "${key}", which has no teen version in lessons-teen.ts`);
}
expect(TEEN_VARIANTS.length === Object.keys(TEEN_LESSON_BODIES).length, "Teen versions: the seed rows don't match the written versions");
for (const v of TEEN_VARIANTS) {
  expect(v.style === DEFAULT_STYLE && v.lens === TEEN_STANDARD_LENS, `Teen version "${v.lessonKey}": should be seeded as ${DEFAULT_STYLE}/${TEEN_STANDARD_LENS}`);
}

for (const [key, body] of Object.entries(TEEN_LESSON_BODIES)) {
  const where = `Teen version "${key}"`;
  const lesson = ALL_LESSONS.find((l) => l.key === key);
  expect(!!lesson, `${where}: there is no lesson with that key`);
  if (!lesson) continue;
  warn(teenLessonKeys.has(key), `${where}: no step in Tech Ready Youth uses this lesson`);

  // The same rules as any lesson: length, sections, reading level, paragraph length.
  const count = checkLessonBody(where, body);
  const original = words(prose(lesson.body)).length;
  expect(Math.abs(count - original) <= original * 0.2, `${where}: ${count} words against the original's ${original} (keep within 20%)`);

  // The same shape: sections, tables and code exactly as the original has them.
  expect(headings(body).length === headings(lesson.body).length, `${where}: ${headings(body).length} sections, the original has ${headings(lesson.body).length}`);
  expect(JSON.stringify(fenced(body)) === JSON.stringify(fenced(lesson.body)), `${where}: a code or picture block differs from the original`);
  expect(tableRows(body).length === tableRows(lesson.body).length, `${where}: its tables have a different number of rows from the original`);
  for (const link of lesson.body.match(/\]\([^)]+\)/g) ?? []) expect(body.includes(link), `${where}: the original's link ${link.slice(2, -1)} is missing`);
  expect((body.match(/\]\([^)]+\)/g) ?? []).length === (lesson.body.match(/\]\([^)]+\)/g) ?? []).length, `${where}: has a link the original doesn't`);

  // The same key terms: every bold term, every glossary term the original uses,
  // and every number, short name and long word that a key point shares with the original text.
  const teenBold = boldTerms(body);
  for (const term of boldTerms(lesson.body)) expect(teenBold.has(term), `${where}: the key term "${term}" is no longer bold`);
  const lower = body.toLowerCase();
  for (const g of lesson.glossary ?? []) {
    if (lesson.body.toLowerCase().includes(g.term.toLowerCase())) expect(lower.includes(g.term.toLowerCase()), `${where}: never uses the glossary term "${g.term}"`);
  }
  const originalTerms = termsIn(prose(lesson.body) + " " + tableRows(lesson.body).join(" "));
  const teenTerms = termsIn(prose(body) + " " + tableRows(body).join(" "));
  for (const [i, point] of lesson.key_points.entries()) {
    const missing = [...termsIn(point)].filter((t) => !TEEN_STOP.has(t) && originalTerms.has(t) && !teenTerms.has(t));
    expect(missing.length === 0, `${where}: key point ${i + 1} relies on ${missing.map((t) => `"${t}"`).join(", ")}, which the teen version never says`);
  }

  // Voice: nothing shouted, nothing cute.
  const bangs = (text: string) => (prose(text).match(/!/g) ?? []).length;
  expect(bangs(body) <= bangs(lesson.body), `${where}: has an exclamation mark the original doesn't`);
  expect(!/\boops\b/i.test(body), `${where}: says "oops"`);
}

/* --------------------------------------------------------------------------
 * Courses
 * ------------------------------------------------------------------------ */

// Program pages and the umbrella pages over them (Career Forward, Future Tech, ...).
const programSlugs = new Set([...getAllProgramSlugs(), ...getAllUmbrellaSlugs()]);

const BANNED: [RegExp, string][] = [
  [/approved by|certified by|accredited/i, "standards wording must be \"aligned to\""],
  [/prepares? you to pass/i, "say the course \"introduces\" Tech+ areas"],
  [/guarantee/i, "no guarantees about jobs or pay"],
  [/\b(empower|game-?changer|unlock your|level up your life|journey)\b/i, "a phrase on the banned list"],
  [/security path[^.]{0,120}cyber|cyber[^.]{0,120}security path/i, "Security Path is not a cybersecurity program"],
];

function courseText(course: SigCourse): { where: string; text: string }[] {
  const out: { where: string; text: string }[] = [
    { where: "summary", text: course.summary },
    { where: "tagline", text: course.tagline },
  ];
  for (const ch of course.chapters) {
    out.push({ where: `${ch.key} summary`, text: ch.summary });
    for (const item of ch.items) {
      if ("body" in item) out.push({ where: `${ch.key}/${item.key}`, text: item.body });
      if (item.kind === "reflection") out.push({ where: `${ch.key}/${item.key}`, text: item.prompt });
      // Each checklist item is its own line for the learner, so check each on its own.
      if (item.kind === "action") out.push({ where: `${ch.key}/${item.key} checklist`, text: item.checklist.join("\n\n") });
      if (item.kind === "action" && item.proofPrompt) out.push({ where: `${ch.key}/${item.key} proof question`, text: item.proofPrompt });
    }
  }
  return out;
}

function checkCourse(course: SigCourse, maxParagraph: number) {
  const name = `"${course.title}"`;
  const objectives = new Map<string, string>();
  const stepKeys = new Set<string>();
  let total = 0;

  for (const ch of course.chapters) {
    const where = `${name} chapter "${ch.title}"`;
    const objs = ch.objectives ?? [];
    expect(objs.length >= 2 && objs.length <= 4, `${where}: ${objs.length} objectives (want 2–4)`);
    for (const o of objs) {
      expect(o.key.startsWith(`${ch.key}.`), `${where}: objective key "${o.key}" should start with "${ch.key}."`);
      expect(!objectives.has(o.key), `${where}: objective key "${o.key}" is used twice`);
      objectives.set(o.key, o.text);
      expect(!/\b(understand|know about|learn about)\b/i.test(o.text), `${where}: objective "${o.key}" isn't measurable ("${o.text}")`);
      for (const code of o.standards ?? []) expect(isKnownStandard(code), `${where}: objective "${o.key}" uses unknown standard "${code}"`);
    }
    expect((ch.contactMinutes ?? 0) > 0, `${where}: no self-paced minutes`);
    total += ch.contactMinutes ?? 0;
    expect(ch.ledMinutes === 60 || ch.ledMinutes === 90, `${where}: led session is ${ch.ledMinutes ?? "unset"} minutes (want 60 or 90)`);
    const g = ch.guide;
    expect(!!g, `${where}: no facilitator guide`);
    if (g) {
      const sum = (rows?: { minutes: number }[]) => (rows ?? []).reduce((n, r) => n + r.minutes, 0);
      expect(sum(g.plan60) === 60, `${where}: the 60-minute plan adds up to ${sum(g.plan60)}`);
      expect(sum(g.plan90) === 90, `${where}: the 90-minute plan adds up to ${sum(g.plan90)}`);
      expect((g.talkingPoints?.length ?? 0) >= 3, `${where}: fewer than 3 talking points`);
      expect((g.discussion?.length ?? 0) >= 3, `${where}: fewer than 3 discussion questions`);
      expect((g.worksheet?.prompts.length ?? 0) >= 4, `${where}: worksheet has fewer than 4 prompts`);
      const interactive = ch.items.filter((i) => i.kind === "interactive").map((i) => i.key);
      for (const k of interactive) {
        expect(!!g.debriefs?.some((d) => d.stepKey === k), `${where}: no debrief for scene step "${k}"`);
      }
      const allKeys = new Set(ch.items.map((i) => i.key));
      for (const row of [...(g.plan60 ?? []), ...(g.plan90 ?? [])]) {
        for (const k of row.stepKeys ?? []) expect(allKeys.has(k), `${where}: plan row "${row.label}" names unknown step "${k}"`);
      }
      for (const c of g.labCoaching ?? []) {
        expect(allKeys.has(c.stepKey), `${where}: lab coaching names "${c.stepKey}", which isn't a step in this chapter`);
        expect(c.commonMistakes.length > 0, `${where}: lab coaching for "${c.stepKey}" has no wrong moves`);
      }
    }
    for (const item of ch.items) {
      expect(!stepKeys.has(item.key), `${name}: step key "${item.key}" is used twice`);
      stepKeys.add(item.key);
      if (item.kind === "lesson") expect(lessonKeys.has(item.lessonKey), `${where}: step "${item.key}" uses unknown lesson "${item.lessonKey}"`);
      if (item.kind === "interactive") {
        for (const m of item.headsetModules ?? []) {
          expect(XR_MODULES.has(m), `${where}: lab "${item.key}" names unknown headset job "${m}" (see XR_SCENARIOS in lib/network/xr.ts)`);
        }
      }
      if (item.kind === "action" && item.proofPrompt !== undefined) {
        expect(item.proofPrompt.trim().length > 0, `${where}: mission "${item.key}" has an empty proof question`);
      }
    }
  }
  expect(course.est_minutes === total, `${name}: est_minutes is ${course.est_minutes} but the chapters add up to ${total}`);
  expect(!!course.version, `${name}: no version`);
  if (course.handsOnCheck) {
    const keys = course.handsOnCheck.tasks.map((t) => t.key);
    expect(keys.length > 0, `${name}: the hands-on check has no tasks`);
    expect(new Set(keys).size === keys.length, `${name}: a hands-on task key is used twice`);
    expect(keys.every((k) => /^[A-Za-z0-9][\w.-]*$/.test(k)), `${name}: hands-on task keys should be letters, numbers, dots, dashes or underscores`);
  }
  for (const code of course.alignment?.frameworks ?? []) expect(/^[a-z]+$/.test(code), `${name}: framework id "${code}" looks wrong`);

  // Tests
  const set = new Set(objectives.keys());
  checkQuestions(`${name} pre-test`, course.pretest as KeyedQuestion[], { count: [12, 12], needObjective: set });
  expect(!!course.posttest, `${name}: no separate post-test`);
  if (course.posttest) {
    checkQuestions(`${name} post-test`, course.posttest as KeyedQuestion[], { count: [12, 12], needObjective: set });
    const pre = (course.pretest as KeyedQuestion[]).map((q) => q.objective);
    const post = (course.posttest as KeyedQuestion[]).map((q) => q.objective);
    expect(JSON.stringify(pre) === JSON.stringify(post), `${name}: pre-test and post-test don't measure the same objectives in the same order`);
    const prompts = new Set(course.pretest.map((q) => q.prompt));
    expect(course.posttest.every((q) => !prompts.has(q.prompt)), `${name}: the post-test repeats a pre-test question`);
  }
  checkQuestions(`${name} final`, course.final as KeyedQuestion[], { count: [16, 20], needObjective: set });
  const finalCovers = new Set((course.final as KeyedQuestion[]).map((q) => q.objective));
  for (const key of set) expect(finalCovers.has(key), `${name}: objective "${key}" is never tested in the final`);

  // Words
  for (const { where, text } of courseText(course)) {
    for (const p of paragraphs(text)) {
      const n = words(p).length;
      expect(n <= maxParagraph, `${name} ${where}: a paragraph runs ${n} words (max ${maxParagraph})`);
    }
    for (const [re, why] of BANNED) expect(!re.test(text), `${name} ${where}: ${why}`);
    for (const m of text.matchAll(/\/programs\/([a-z0-9-]+)/g)) {
      expect(programSlugs.has(m[1]), `${name} ${where}: links to /programs/${m[1]}, which isn't in lib/data/programs.ts`);
    }
  }
  const nextSlug = /\/programs\/([a-z0-9-]+)/.exec(course.next_step_url)?.[1];
  if (nextSlug) expect(programSlugs.has(nextSlug), `${name}: next step links to unknown program "${nextSlug}"`);
  return { chapters: course.chapters.length, objectives: objectives.size, minutes: total };
}

const ff = checkCourse(FATHER_FORWARD, 60);
const tr = checkCourse(TECH_READY_YOUTH, 50);
const ps = checkCourse(PRESS_START, 50);

/* --------------------------------------------------------------------------
 * Figures
 * ------------------------------------------------------------------------ */

const today = new Date();
for (const f of [...ALL_FIGURES, { label: "Tech+", source: TECH_PLUS.source, checked: TECH_PLUS.checked, value: "", publisher: "CompTIA" }]) {
  expect(/^https:\/\//.test(f.source), `Figure "${f.label}": source isn't an https link`);
  const age = (today.getTime() - new Date(`${f.checked}T00:00:00Z`).getTime()) / (1000 * 60 * 60 * 24 * 30.4);
  expect(Number.isFinite(age) && age <= 18, `Figure "${f.label}": last checked ${f.checked}, more than 18 months ago`);
}
expect(CAREER_ROLES.length === 3, "career-facts: expected three ladder rungs");

/* --------------------------------------------------------------------------
 * Report
 * ------------------------------------------------------------------------ */

console.log("Forever Forward content check\n");
console.log(`  ${ALL_LESSONS.length} lessons, ${Object.keys(TEEN_LESSON_BODIES).length} teen versions, ${ff.chapters + tr.chapters + ps.chapters} chapters, ${ff.objectives + tr.objectives + ps.objectives} objectives`);
console.log(`  Father Forward: about ${(ff.minutes / 60).toFixed(1)} hours of online steps`);
console.log(`  Tech Ready Youth: about ${(tr.minutes / 60).toFixed(1)} hours of online steps`);
console.log(`  Press Start: about ${(ps.minutes / 60).toFixed(1)} hours of online steps\n`);
if (warnings.length) {
  console.log(`${warnings.length} things to look at (not failures):`);
  for (const w of warnings) console.log(`  · ${w}`);
  console.log("");
}
if (problems.length) {
  console.log(`${checks - problems.length} passed, ${problems.length} failed:\n`);
  for (const p of problems) console.log(`  ✗ ${p}`);
  process.exit(1);
}
console.log(`All ${checks} checks passed.`);
