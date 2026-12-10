// One course, laid out for anything that needs to show what it teaches: the
// syllabus page, the facilitator guide, the standards table in a grant
// packet, the line on a certificate.
//
// Server only, and not a server action module: it takes the service-role
// client and checks nothing. Callers decide who may see the result (a public
// syllabus needs net_courses.public_syllabus; a guide is for staff, admins and
// instructors).

import type { AdminClient } from "@/lib/supabase/admin";
import {
  FRAMEWORK_IDS,
  STANDARDS,
  isFrameworkId,
  parseStandard,
  resolveStandard,
} from "@/lib/network/standards";
import type {
  ChapterGuide,
  CourseChangelogEntry,
  CourseTier,
  GlossaryEntry,
  ItemKind,
} from "@/lib/network/types";

/* --------------------------------------------------------------------------
 * What loadSyllabus returns
 * ------------------------------------------------------------------------ */

/** A standards code on an objective, ready to show. */
export interface SyllabusStandard {
  /** As written on the objective: "techplus:2.0". */
  code: string;
  /** Framework id: "techplus". */
  framework: string;
  /** Short framework name: "CompTIA Tech+". */
  frameworkName: string;
  /** Plain label: "Infrastructure". The code itself when it isn't in the registry. */
  label: string;
  /** False when the code isn't in the registry. */
  known: boolean;
}

export interface SyllabusObjective {
  /** "<chapterKey>.<n>" */
  key: string;
  text: string;
  standards: SyllabusStandard[];
}

export interface SyllabusStep {
  id: string;
  /** The step's seed key, when it has one. */
  key: string | null;
  kind: ItemKind;
  /** The step's own title; for a lesson step, the lesson's title. */
  title: string;
  lessonId: string | null;
  lessonTitle: string | null;
  lessonMinutes: number | null;
  /** Scene key ("network-map") for an interactive step. */
  scene: string | null;
  /** Scene name ("Network map"). */
  sceneLabel: string | null;
}

export interface SyllabusChapter {
  id: string;
  /** The chapter's seed key, when it has one. */
  key: string | null;
  position: number;
  title: string;
  summary: string | null;
  objectives: SyllabusObjective[];
  /** Time on task when taken self-paced, in minutes. */
  contactMinutes: number | null;
  /** Length of one instructor-led session, in minutes. */
  ledMinutes: number | null;
  /** The facilitator guide. Its `glossary` is the chapter's glossary. */
  guide: ChapterGuide | null;
  /** The older free-text notes, kept until every chapter has a guide. */
  facilitatorNotes: string | null;
  steps: SyllabusStep[];
}

export interface SyllabusTestForm {
  kind: "pretest" | "posttest" | "final";
  /** How many questions the form has. */
  questions: number;
  /** Objective keys this form's questions check, in course order. */
  objectives: string[];
  /** Questions with no objective. */
  untagged: number;
}

export interface SyllabusTests {
  /** Only the forms the course has. */
  forms: SyllabusTestForm[];
  /** Objective keys checked by the final exam or the post-test, in course order. */
  assessed: string[];
  /** Objective keys no final or post-test question checks. */
  notAssessed: string[];
}

export interface SyllabusFrameworkInfo {
  id: string;
  /** Full name as the publisher writes it. */
  name: string;
  /** Short name for tables and tags. */
  short: string;
  publisher: string | null;
  sourceUrl: string | null;
  /** The date the source was checked (YYYY-MM-DD). */
  checked: string | null;
  note: string | null;
  /** False when the framework isn't in the registry. */
  known: boolean;
}

export interface SyllabusStandardsRow {
  /** The part after the colon: "2.0". */
  code: string;
  /** The full code: "techplus:2.0". */
  fullCode: string;
  label: string;
  known: boolean;
  /** Keys of the objectives mapped to this code, in course order. */
  objectives: string[];
}

/** One framework's part of the standards table. */
export interface SyllabusStandardsFramework extends SyllabusFrameworkInfo {
  rows: SyllabusStandardsRow[];
}

/** net_courses.alignment with its frameworks looked up. Wording rule: "aligned to". */
export interface SyllabusAlignment {
  credential: { name: string; note: string } | null;
  frameworks: SyllabusFrameworkInfo[];
  logicModel: { inputs: string[]; activities: string[]; outputs: string[]; outcomes: string[] } | null;
}

export interface SyllabusCourse {
  id: string;
  orgId: string;
  slug: string;
  title: string;
  tagline: string | null;
  summary: string | null;
  audience: string | null;
  tier: CourseTier;
  status: string;
  version: string | null;
  /** Newest first, as stored. */
  changelog: CourseChangelogEntry[];
  /** Self-paced time: the chapters' contact minutes added up, or the course's own estimate when no chapter has any. */
  selfPacedMinutes: number | null;
  /** Instructor-led time: the chapters' session minutes added up. Null when no chapter has any. */
  ledMinutes: number | null;
  passThreshold: number;
  awardsCertificate: boolean;
  planTitle: string | null;
  publicSyllabus: boolean;
  /** Shared with the network. Unshared: Forever Forward teaches it first, partners can't yet. */
  shared: boolean;
  alignment: SyllabusAlignment | null;
}

export interface Syllabus {
  course: SyllabusCourse;
  /** In order. Empty for a course with no chapters. */
  chapters: SyllabusChapter[];
  /** Steps that sit outside any chapter (every step of a standard course). */
  otherSteps: SyllabusStep[];
  tests: SyllabusTests;
  /** Lesson and chapter glossaries merged: one entry per term, A to Z. */
  glossary: GlossaryEntry[];
  /** Framework, then code, then the objectives mapped to it. */
  standards: SyllabusStandardsFramework[];
}

/* --------------------------------------------------------------------------
 * Scene names
 * ------------------------------------------------------------------------ */

// The scene registry (components/network/scenes/index.tsx) is a client module
// that pulls in three.js, so it can't be read here. These are the same names.
// A scene missing from this list gets a name made from its key.
const SCENE_LABELS: Record<string, string> = {
  "network-map": "Network map",
  "message-journey": "Where a request goes",
  orbit: "Internet from orbit",
  "plug-in-bench": "The plug-in bench",
  "speed-lab": "The speed lab",
  "teach-the-machine": "Teach the machine",
  "next-word": "What comes next",
  "spot-the-fake": "Spot the fake",
  "fast-forward": "Fast Forward",
  "read-it": "Read It",
  "real-or-not": "Real or Not",
  "say-it": "Say It",
  "side-by-side": "Side by Side",
  "the-month": "The Month",
  "subnet-it": "Subnet It",
  "go-live": "Go Live",
  robot: "Sense, think, act",
  "printer-3d": "Layer by layer",
  "exploded-computer": "Inside a computer",
  "data-center": "Inside a data center",
  "code-steps": "Put the steps in order",
  "data-table": "Ask the table",
};

export function sceneLabel(scene: string): string {
  if (SCENE_LABELS[scene]) return SCENE_LABELS[scene];
  const words = scene.replace(/[-_]+/g, " ").trim();
  return words ? words.charAt(0).toUpperCase() + words.slice(1) : scene;
}

/* --------------------------------------------------------------------------
 * Reading stored JSON without trusting its shape
 * ------------------------------------------------------------------------ */

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === "string" && v.trim().length > 0) : [];
}

function minutes(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.round(value) : null;
}

function glossaryOf(value: unknown): GlossaryEntry[] {
  if (!Array.isArray(value)) return [];
  const out: GlossaryEntry[] = [];
  for (const g of value as { term?: unknown; meaning?: unknown }[]) {
    const term = typeof g?.term === "string" ? g.term.trim() : "";
    const meaning = typeof g?.meaning === "string" ? g.meaning.trim() : "";
    if (term && meaning) out.push({ term, meaning });
  }
  return out;
}

function objectivesOf(value: unknown): SyllabusObjective[] {
  if (!Array.isArray(value)) return [];
  const out: SyllabusObjective[] = [];
  for (const o of value as { key?: unknown; text?: unknown; standards?: unknown }[]) {
    if (typeof o?.key !== "string" || typeof o?.text !== "string") continue;
    out.push({
      key: o.key,
      text: o.text,
      standards: strings(o.standards).map((code) => {
        const { framework, frameworkName, label, known } = resolveStandard(code);
        return { code, framework, frameworkName, label, known };
      }),
    });
  }
  return out;
}

function frameworkInfo(id: string): SyllabusFrameworkInfo {
  if (!isFrameworkId(id)) {
    return { id, name: id, short: id, publisher: null, sourceUrl: null, checked: null, note: null, known: false };
  }
  const f = STANDARDS[id];
  return {
    id,
    name: f.name,
    short: f.short,
    publisher: f.publisher,
    sourceUrl: f.sourceUrl,
    checked: f.checked,
    note: f.note ?? null,
    known: true,
  };
}

function alignmentOf(value: unknown): SyllabusAlignment | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const a = value as { credential?: unknown; frameworks?: unknown; logicModel?: unknown };
  const c = a.credential as { name?: unknown; note?: unknown } | null | undefined;
  const m = a.logicModel as Record<string, unknown> | null | undefined;
  return {
    credential:
      c && typeof c.name === "string" && c.name.trim()
        ? { name: c.name, note: typeof c.note === "string" ? c.note : "" }
        : null,
    frameworks: [...new Set(strings(a.frameworks).map((id) => id.trim().toLowerCase()))].map(frameworkInfo),
    logicModel:
      m && typeof m === "object"
        ? {
            inputs: strings(m.inputs),
            activities: strings(m.activities),
            outputs: strings(m.outputs),
            outcomes: strings(m.outcomes),
          }
        : null,
  };
}

/** Frameworks in registry order; ones the registry doesn't know go last, A to Z. */
function frameworkOrder(a: string, b: string): number {
  const ia = FRAMEWORK_IDS.indexOf(a as (typeof FRAMEWORK_IDS)[number]);
  const ib = FRAMEWORK_IDS.indexOf(b as (typeof FRAMEWORK_IDS)[number]);
  if (ia >= 0 && ib >= 0) return ia - ib;
  if (ia >= 0) return -1;
  if (ib >= 0) return 1;
  return a.localeCompare(b);
}

/* --------------------------------------------------------------------------
 * Loading
 * ------------------------------------------------------------------------ */

interface CourseRow {
  id: string;
  org_id: string;
  slug: string;
  title: string;
  tagline: string | null;
  summary: string | null;
  audience: string | null;
  tier: CourseTier | null;
  status: string;
  version: string | null;
  changelog: unknown;
  est_minutes: number | null;
  pass_threshold: number | null;
  awards_certificate: boolean | null;
  plan_title: string | null;
  public_syllabus: boolean | null;
  is_shared: boolean | null;
  alignment: unknown;
}

interface ModuleRow {
  id: string;
  seed_key: string | null;
  position: number;
  title: string;
  summary: string | null;
  objectives: unknown;
  contact_minutes: number | null;
  led_minutes: number | null;
  guide: unknown;
  facilitator_notes: string | null;
}

interface ItemRow {
  id: string;
  seed_key: string | null;
  position: number;
  kind: ItemKind;
  title: string | null;
  lesson_id: string | null;
  module_id: string | null;
  scene: string | null;
}

interface LessonRow {
  id: string;
  title: string;
  est_minutes: number | null;
  glossary: unknown;
}

interface TestQuestionRow {
  kind: string;
  objective_key: string | null;
}

const COURSE_COLUMNS =
  "id, org_id, slug, title, tagline, summary, audience, tier, status, version, changelog, est_minutes, " +
  "pass_threshold, awards_certificate, plan_title, public_syllabus, is_shared, alignment";

/**
 * Finds the course. By id, or by slug: slugs are only unique inside one
 * organization, so pass `orgId` when you know it. Without it, a Forever
 * Forward signature course with that slug wins, then the oldest match.
 */
async function findCourse(
  db: AdminClient,
  by: { courseId: string } | { slug: string; orgId?: string }
): Promise<CourseRow | null> {
  if ("courseId" in by) {
    const { data, error } = await db.from("net_courses").select(COURSE_COLUMNS).eq("id", by.courseId).maybeSingle();
    if (error) throw new Error(`syllabus: ${error.message}`);
    return (data as CourseRow | null) ?? null;
  }
  let query = db.from("net_courses").select(COURSE_COLUMNS).eq("slug", by.slug);
  if (by.orgId) query = query.eq("org_id", by.orgId);
  const { data, error } = await query.order("created_at").limit(20);
  if (error) throw new Error(`syllabus: ${error.message}`);
  const rows = (data ?? []) as unknown as CourseRow[];
  return rows.find((c) => c.tier === "signature") ?? rows[0] ?? null;
}

/**
 * Everything a surface needs to show what a course teaches. Returns null when
 * the course doesn't exist. Throws when the database can't be read.
 *
 * Takes the service-role client and checks no permissions: do that first.
 */
export async function loadSyllabus(
  db: AdminClient,
  by: { courseId: string } | { slug: string; orgId?: string }
): Promise<Syllabus | null> {
  const course = await findCourse(db, by);
  if (!course) return null;

  const [modulesRes, itemsRes, questionsRes] = await Promise.all([
    db
      .from("net_course_modules")
      .select("id, seed_key, position, title, summary, objectives, contact_minutes, led_minutes, guide, facilitator_notes")
      .eq("course_id", course.id)
      .order("position"),
    db
      .from("net_course_items")
      .select("id, seed_key, position, kind, title, lesson_id, module_id, scene")
      .eq("course_id", course.id)
      .order("position"),
    db.from("net_questions").select("kind, objective_key").eq("course_id", course.id).order("position"),
  ]);
  for (const res of [modulesRes, itemsRes, questionsRes]) {
    if (res.error) throw new Error(`syllabus: ${res.error.message}`);
  }
  const modules = (modulesRes.data ?? []) as ModuleRow[];
  const items = (itemsRes.data ?? []) as ItemRow[];
  const questions = (questionsRes.data ?? []) as TestQuestionRow[];

  const lessonIds = [...new Set(items.map((i) => i.lesson_id).filter((id): id is string => !!id))];
  let lessons: LessonRow[] = [];
  if (lessonIds.length) {
    const { data, error } = await db.from("net_lessons").select("id, title, est_minutes, glossary").in("id", lessonIds);
    if (error) throw new Error(`syllabus: ${error.message}`);
    lessons = (data ?? []) as LessonRow[];
  }
  const lessonById = new Map(lessons.map((l) => [l.id, l]));

  const stepOf = (item: ItemRow): SyllabusStep => {
    const lesson = item.lesson_id ? lessonById.get(item.lesson_id) : undefined;
    const own = (item.title ?? "").trim();
    return {
      id: item.id,
      key: item.seed_key,
      kind: item.kind,
      title: own || lesson?.title || (item.kind === "sponsor" ? "Sponsor" : ""),
      lessonId: item.lesson_id,
      lessonTitle: lesson?.title ?? null,
      lessonMinutes: lesson ? minutes(lesson.est_minutes) : null,
      scene: item.scene,
      sceneLabel: item.scene ? sceneLabel(item.scene) : null,
    };
  };

  const moduleIds = new Set(modules.map((m) => m.id));
  const chapters: SyllabusChapter[] = modules.map((m) => {
    const guide =
      m.guide && typeof m.guide === "object" && !Array.isArray(m.guide) ? (m.guide as ChapterGuide) : null;
    return {
      id: m.id,
      key: m.seed_key,
      position: m.position,
      title: m.title,
      summary: m.summary,
      objectives: objectivesOf(m.objectives),
      contactMinutes: minutes(m.contact_minutes),
      ledMinutes: minutes(m.led_minutes),
      guide,
      facilitatorNotes: m.facilitator_notes,
      steps: items.filter((i) => i.module_id === m.id).map(stepOf),
    };
  });
  const otherSteps = items.filter((i) => !i.module_id || !moduleIds.has(i.module_id)).map(stepOf);

  // Hours. A course with no chapter minutes yet falls back to its own estimate.
  const sum = (values: (number | null)[]): number | null => {
    const known = values.filter((v): v is number => v !== null);
    return known.length ? known.reduce((a, b) => a + b, 0) : null;
  };
  const selfPacedMinutes = sum(chapters.map((c) => c.contactMinutes)) ?? minutes(course.est_minutes);
  const ledMinutes = sum(chapters.map((c) => c.ledMinutes));

  // Tests: what each form has, and which objectives it checks.
  const objectiveOrder = chapters.flatMap((c) => c.objectives.map((o) => o.key));
  const inCourseOrder = (keys: Iterable<string>): string[] => {
    const set = new Set(keys);
    const known = objectiveOrder.filter((k) => set.has(k));
    const extra = [...set].filter((k) => !objectiveOrder.includes(k)).sort();
    return [...new Set([...known, ...extra])];
  };
  const forms: SyllabusTestForm[] = [];
  for (const kind of ["pretest", "posttest", "final"] as const) {
    const rows = questions.filter((q) => q.kind === kind);
    if (!rows.length) continue;
    const tagged = rows.map((q) => (q.objective_key ?? "").trim()).filter(Boolean);
    forms.push({
      kind,
      questions: rows.length,
      objectives: inCourseOrder(tagged),
      untagged: rows.length - tagged.length,
    });
  }
  const assessedSet = new Set(
    forms.filter((f) => f.kind === "final" || f.kind === "posttest").flatMap((f) => f.objectives)
  );
  const tests: SyllabusTests = {
    forms,
    assessed: objectiveOrder.filter((k) => assessedSet.has(k)),
    notAssessed: objectiveOrder.filter((k) => !assessedSet.has(k)),
  };

  // Glossary: each chapter's own terms, then its lessons', in course order.
  // The first meaning given for a term is the one kept.
  const terms = new Map<string, GlossaryEntry>();
  const addTerms = (list: GlossaryEntry[]) => {
    for (const g of list) {
      const id = g.term.toLowerCase();
      if (!terms.has(id)) terms.set(id, g);
    }
  };
  const lessonTerms = (steps: SyllabusStep[]) => {
    for (const s of steps) {
      const lesson = s.lessonId ? lessonById.get(s.lessonId) : undefined;
      if (lesson) addTerms(glossaryOf(lesson.glossary));
    }
  };
  for (const c of chapters) {
    addTerms(glossaryOf(c.guide?.glossary));
    lessonTerms(c.steps);
  }
  lessonTerms(otherSteps);
  const glossary = [...terms.values()].sort((a, b) => a.term.localeCompare(b.term, "en", { sensitivity: "base" }));

  // Standards table: framework, code, label, and the objectives mapped to it.
  const alignment = alignmentOf(course.alignment);
  const byFramework = new Map<string, Map<string, SyllabusStandardsRow>>();
  for (const info of alignment?.frameworks ?? []) byFramework.set(info.id, new Map());
  for (const c of chapters) {
    for (const o of c.objectives) {
      for (const s of o.standards) {
        const parts = parseStandard(s.code);
        const frameworkId = parts?.framework || "other";
        const code = parts?.code ?? s.code;
        if (!byFramework.has(frameworkId)) byFramework.set(frameworkId, new Map());
        const rows = byFramework.get(frameworkId)!;
        if (!rows.has(code)) rows.set(code, { code, fullCode: s.code, label: s.label, known: s.known, objectives: [] });
        const row = rows.get(code)!;
        if (!row.objectives.includes(o.key)) row.objectives.push(o.key);
      }
    }
  }
  // A framework with nothing mapped to it yet is left out, so no page shows "0 standards covered".
  const standards: SyllabusStandardsFramework[] = [...byFramework.keys()].sort(frameworkOrder).flatMap((id) => {
    const rows = [...byFramework.get(id)!.values()];
    // Registry order when the framework is known, so the table reads like the publisher's.
    const order = isFrameworkId(id) ? Object.keys(STANDARDS[id].codes) : [];
    const rank = (code: string) => {
      const at = order.indexOf(code);
      return at >= 0 ? at : order.length;
    };
    rows.sort((a, b) => rank(a.code) - rank(b.code) || a.code.localeCompare(b.code, "en", { numeric: true }));
    return rows.length ? [{ ...frameworkInfo(id), rows }] : [];
  });

  const changelog = (Array.isArray(course.changelog) ? course.changelog : []).filter(
    (e): e is CourseChangelogEntry =>
      !!e && typeof e === "object" && typeof (e as CourseChangelogEntry).version === "string"
  );

  return {
    course: {
      id: course.id,
      orgId: course.org_id,
      slug: course.slug,
      title: course.title,
      tagline: course.tagline,
      summary: course.summary,
      audience: course.audience,
      tier: course.tier === "signature" ? "signature" : "standard",
      status: course.status,
      version: course.version,
      changelog,
      selfPacedMinutes,
      ledMinutes,
      passThreshold: typeof course.pass_threshold === "number" ? course.pass_threshold : 70,
      awardsCertificate: !!course.awards_certificate,
      planTitle: course.plan_title,
      publicSyllabus: !!course.public_syllabus,
      shared: course.is_shared !== false,
      alignment,
    },
    chapters,
    otherSteps,
    tests,
    glossary,
    standards,
  };
}
