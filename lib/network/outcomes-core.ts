// Outcomes for grant reports: the one place the numbers are worked out.
// The org outcomes page, the staff outcomes page, the CSV and the one-page PDF
// all call computeOutcomes / outcomeLearnerRows below, and both of those read
// the same SQL (net_outcomes and net_outcome_learners, migration 022 part F),
// so a number on the page, in the PDF and summed from the CSV always agree.
//
// Server only, and not a server action module: these take the service-role
// client and check nothing. Callers check who is asking first.
//
// What each number means (shown to people as OUTCOME_DEFINITIONS below):
//
// - Learners in this report: enrollments matching the filters that signed up
//   on or before the end date and had not finished before the start date.
//   With no dates, every enrollment (including anyone waiting for a paid
//   course to open). Someone in two courses counts once in each.
// - People: the same, counting each person once.
// - Enrolled: signed up within the dates.
// - Active, 30 days: any progress, quiz or test in the 30 days before today
//   (always today, not the date range).
// - Completed: finished every step, with a completion date within the dates.
//   Finishes with no recorded date count only when no dates are chosen.
// - Completion rate: completed divided by learners in this report.
// - Certificates: issued within the dates.
// - Attended hours: minutes marked present or late at sessions that started
//   within the dates (the session's contact minutes when none were marked),
//   in hours. Sessions held: sessions within the dates where at least one
//   learner was marked present or late.
// - Time on task: time on steps finished within the dates (each step capped
//   at 30 minutes) plus time on tests taken within the dates (each capped at
//   an hour), in hours. Never added to attended hours.
// - Took both tests (paired): learners with a pre-test and a post-test. The
//   first pre-test and the first post-test count. Averages, gain and "gained"
//   use only paired learners, so each person is compared with themselves.
// - Gain: post-test percent minus pre-test percent, in percentage points.
// - Per objective: the same, per objective, from the questions tagged with it;
//   pre and post only from learners who answered that objective on both.
//   Final: average on that objective in each taker's latest final exam.
// - Final exam: takers, share of takers who passed at least once, and average
//   tries per taker.
// - Survey: number of learners who answered, and the average (1 to 5) of each
//   rating. Comments appear only on the organization's own page and CSV, and
//   only from learners who were 18 or older when they wrote them.
// - Follow-ups: forms recorded at 30 and 90 days after finishing, and how many
//   said yes to each question. "Due" counts learners who finished at least 30
//   (or 90) days ago.
// - Age bands: each person's age when they signed up, from the birth date on
//   file. Groups of 1 to 4 show as "fewer than 5"; if only one band is hidden,
//   the next smallest is hidden too (the bands add up to People), and with
//   fewer than 5 people every band is hidden.
// - Who chose to answer (adults only): optional answers from members 18 or
//   older, in organizations that ask. Groups of 1 to 4 show as "fewer than 5";
//   zip codes with fewer than 5 people are grouped as "Other zip codes".
// - Before dates were kept: finishes and steps from before November 2026 have
//   no date. They are counted here and left out of time-based figures.
// - Practice and proof (net_outcome_practice, migration 031), over the same
//   learners: headset jobs they finished that an instructor confirmed; how
//   many passed every task of their course's hands-on check (of those whose
//   course has one); labs finished and labs skipped (a skipped lab finished
//   later counts as finished; labs done before skips were recorded count as
//   finished); and how many asked for the course's next step. Not limited by
//   the dates beyond who is in the report.

import { SURVEY_QUESTIONS } from "@/lib/network/learning-rules";
import type { AdminClient } from "@/lib/supabase/admin";
import { csvDocument, fetchAll, fetchIn, isoDay, type CsvCell } from "@/lib/network/reporting";
import { DEMOGRAPHIC_QUESTIONS, demoLabel } from "@/lib/network/demographics";
import { weekSeries, type WeekPoint } from "@/lib/network/progress-shared";

/* --------------------------------------------------------------------------
 * Filters
 * ------------------------------------------------------------------------ */

export interface OutcomeFilters {
  orgId?: string;
  courseId?: string;
  offeringId?: string;
  cohortId?: string;
  /** YYYY-MM-DD, UTC, included. */
  from?: string;
  /** YYYY-MM-DD, UTC, included. */
  to?: string;
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function cleanId(v: unknown): string | undefined {
  return typeof v === "string" && UUID_RE.test(v) ? v.toLowerCase() : undefined;
}

function cleanDay(v: unknown): string | undefined {
  if (typeof v !== "string") return undefined;
  const m = DAY_RE.exec(v);
  if (!m) return undefined;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== v ? undefined : v;
}

/** Keeps only well-formed ids and real dates, and puts the dates in order. */
export function cleanFilters(input: Partial<Record<keyof OutcomeFilters, unknown>> | null | undefined): OutcomeFilters {
  const f: OutcomeFilters = {
    orgId: cleanId(input?.orgId),
    courseId: cleanId(input?.courseId),
    offeringId: cleanId(input?.offeringId),
    cohortId: cleanId(input?.cohortId),
    from: cleanDay(input?.from),
    to: cleanDay(input?.to),
  };
  if (f.from && f.to && f.from > f.to) [f.from, f.to] = [f.to, f.from];
  return f;
}

type ParamSource = URLSearchParams | Record<string, string | string[] | undefined>;

function param(source: ParamSource, key: string): string | undefined {
  if (source instanceof URLSearchParams) return source.get(key) ?? undefined;
  const v = source[key];
  return Array.isArray(v) ? v[0] : v;
}

/** Filters from a URL: ?org=&course=&offering=&class=&from=&to= */
export function filtersFromParams(source: ParamSource): OutcomeFilters {
  return cleanFilters({
    orgId: param(source, "org"),
    courseId: param(source, "course"),
    offeringId: param(source, "offering"),
    cohortId: param(source, "class"),
    from: param(source, "from"),
    to: param(source, "to"),
  });
}

/** The URL query for a set of filters (no leading "?"). */
export function filtersToQuery(f: OutcomeFilters, extra: Record<string, string> = {}): string {
  const q = new URLSearchParams();
  if (f.orgId) q.set("org", f.orgId);
  if (f.courseId) q.set("course", f.courseId);
  if (f.offeringId) q.set("offering", f.offeringId);
  if (f.cohortId) q.set("class", f.cohortId);
  if (f.from) q.set("from", f.from);
  if (f.to) q.set("to", f.to);
  for (const [k, v] of Object.entries(extra)) q.set(k, v);
  return q.toString();
}

function rpcArgs(f: OutcomeFilters) {
  return {
    p_org: f.orgId ?? null,
    p_course: f.courseId ?? null,
    p_offering: f.offeringId ?? null,
    p_cohort: f.cohortId ?? null,
    p_from: f.from ?? null,
    p_to: f.to ?? null,
  };
}

/* --------------------------------------------------------------------------
 * Small numbers
 * ------------------------------------------------------------------------ */

/** Groups of 1 to 4 people are never shown as a number. */
export const SMALL_GROUP = 5;
export const FEWER_THAN_5 = "fewer than 5";

/** Null for 1 to 4 (shown as "fewer than 5"). The SQL already does this; this is a second lock. */
export function suppress(n: number | null | undefined): number | null {
  if (n === null || n === undefined || !Number.isFinite(n)) return null;
  return n > 0 && n < SMALL_GROUP ? null : n;
}

/**
 * For groups that add up to a total shown elsewhere (age bands add up to
 * People): one hidden group could be worked out by subtraction, so a second
 * one is hidden too. With fewer than 5 people in all, every group is hidden.
 */
export function protectTotals(items: CountItem[], total: number): CountItem[] {
  if (total > 0 && total < SMALL_GROUP) return items.map((i) => ({ ...i, count: null }));
  if (items.filter((i) => i.count === null).length !== 1) return items;
  let smallest = -1;
  items.forEach((i, n) => {
    if (i.count !== null && i.count > 0 && (smallest < 0 || i.count < (items[smallest].count ?? 0))) smallest = n;
  });
  return items.map((i, n) => (n === smallest ? { ...i, count: null } : i));
}

/** "fewer than 5" or the count. */
export function groupCount(n: number | null): string {
  return n === null ? FEWER_THAN_5 : n.toLocaleString("en-US");
}

/* --------------------------------------------------------------------------
 * The report
 * ------------------------------------------------------------------------ */

export interface ObjectiveOutcome {
  courseId: string;
  courseTitle: string;
  key: string;
  text: string | null;
  chapter: string | null;
  /** Learners who answered this objective on both tests. */
  paired: number;
  pre: number | null;
  post: number | null;
  gain: number | null;
  finalTakers: number;
  final: number | null;
}

export interface FollowupOutcome {
  checkpoint: 30 | 90;
  /** Learners who finished at least this many days ago. */
  due: number;
  recorded: number;
  inTraining: number;
  credential: number;
  employedIt: number;
  inSchool: number;
}

export interface CountItem {
  answer: string;
  label: string;
  /** Null means 1 to 4: show "fewer than 5". */
  count: number | null;
}

export interface OutcomesReport {
  filters: OutcomeFilters;
  generatedAt: string;
  learners: {
    inReport: number;
    people: number;
    enrolled: number;
    active30: number;
    completed: number;
    /** 0 to 100, or null with nobody in the report. */
    completionRate: number | null;
    certificates: number;
  };
  hours: {
    attendedHours: number;
    learnersAttended: number;
    sessionsHeld: number;
    taskHours: number;
  };
  tests: {
    paired: number;
    avgPre: number | null;
    avgPost: number | null;
    /** Percentage points. */
    avgGain: number | null;
    /** Share (0 to 100) of paired learners whose post-test beat their pre-test. */
    gainedShare: number | null;
  };
  objectives: ObjectiveOutcome[];
  finalExam: { takers: number; passRate: number | null; avgAttempts: number | null };
  survey: { responses: number; items: { key: string; label: string; responses: number; average: number | null }[] };
  followups: FollowupOutcome[];
  ageBands: CountItem[];
  /** Null when no organization in the report asks the optional questions. */
  demographics: {
    respondents: number | null;
    questions: { key: string; label: string; items: CountItem[] }[];
  } | null;
  undated: { completions: number; steps: number };
  /** Null until migration 031 is applied. */
  practice: {
    headsetJobs: number;
    headsetLearners: number;
    handsOnOffered: number;
    handsOnPassed: number;
    labsTotal: number;
    labsFinished: number;
    labsSkipped: number;
    nextStepAsked: number;
  } | null;
  /** Attendance rate and the week-by-week line. Null when they couldn't be worked out. */
  trend: OutcomesTrend | null;
}

export interface OutcomesTrend {
  /** Marks taken at sessions held within the dates, and how many were present or late. */
  attendanceMarks: number;
  attendancePresent: number;
  /** 0 to 100, or null with no marks. */
  attendanceRate: number | null;
  /** UTC weeks starting Monday. Null when the report covers too many learners to draw it. */
  weeks: WeekPoint[] | null;
}

const num = (v: unknown): number => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
};
const numOrNull = (v: unknown): number | null => {
  if (v === null || v === undefined) return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
};
const share = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : null);

export const AGE_BAND_LABEL: Record<string, string> = {
  "13-15": "13 to 15",
  "16-17": "16 to 17",
  "18-24": "18 to 24",
  "25-44": "25 to 44",
  "45+": "45 and older",
  unknown: "No birth date on file",
};

/** "overall_useful" -> "Overall useful". Survey questions are keyed by id. */
export function surveyLabel(key: string): string {
  const known = SURVEY_QUESTIONS.find((q) => q.id === key);
  if (known) return known.text;
  const words = key.replace(/[_-]+/g, " ").trim();
  return words ? words[0].toUpperCase() + words.slice(1) : key;
}

type Raw = Record<string, unknown>;

async function courseTitles(db: AdminClient, ids: string[]): Promise<Map<string, string>> {
  const unique = [...new Set(ids.filter(Boolean))];
  if (unique.length === 0) return new Map();
  const { data } = await db.from("net_courses").select("id, title").in("id", unique);
  return new Map(((data ?? []) as { id: string; title: string }[]).map((c) => [c.id, c.title]));
}

/** Every number on the outcomes page and in the PDF, for one set of filters. */
export async function computeOutcomes(db: AdminClient, filters: OutcomeFilters): Promise<OutcomesReport> {
  const f = cleanFilters(filters);
  const { data, error } = await db.rpc("net_outcomes", rpcArgs(f));
  if (error) throw new Error(error.message);
  const raw = (data ?? {}) as Raw;
  const l = (raw.learners ?? {}) as Raw;
  const t = (raw.tests ?? {}) as Raw;

  const inReport = num(l.inReport);
  const completed = num(l.completed);
  const finalTakers = num(l.finalTakers);
  const paired = num(t.paired);

  const objRaw = Array.isArray(raw.objectives) ? (raw.objectives as Raw[]) : [];
  const titles = await courseTitles(db, objRaw.map((o) => String(o.courseId ?? "")));
  const objectives: ObjectiveOutcome[] = objRaw.map((o) => ({
    courseId: String(o.courseId ?? ""),
    courseTitle: titles.get(String(o.courseId ?? "")) ?? "Course",
    key: String(o.key ?? ""),
    text: typeof o.text === "string" ? o.text : null,
    chapter: typeof o.chapter === "string" ? o.chapter : null,
    paired: num(o.paired),
    pre: numOrNull(o.pre),
    post: numOrNull(o.post),
    gain: numOrNull(o.gain),
    finalTakers: num(o.finalTakers),
    final: numOrNull(o.final),
  }));

  const fuRaw = Array.isArray(raw.followups) ? (raw.followups as Raw[]) : [];
  const followups: FollowupOutcome[] = ([30, 90] as const).map((cp) => {
    const r = fuRaw.find((x) => num(x.checkpoint) === cp) ?? {};
    return {
      checkpoint: cp,
      due: num(cp === 30 ? l.due30 : l.due90),
      recorded: num(r.recorded),
      inTraining: num(r.inTraining),
      credential: num(r.credential),
      employedIt: num(r.employedIt),
      inSchool: num(r.inSchool),
    };
  });

  const bandsRaw = Array.isArray(raw.ageBands) ? (raw.ageBands as Raw[]) : [];
  const ageBands = protectTotals(
    bandsRaw.map((b) => ({
      answer: String(b.band ?? ""),
      label: AGE_BAND_LABEL[String(b.band ?? "")] ?? String(b.band ?? ""),
      count: suppress(numOrNull(b.count)),
    })),
    num(l.people)
  );

  const demoRaw = (raw.demographics ?? {}) as Raw;
  const answers = (demoRaw.answers ?? {}) as Record<string, Raw[] | undefined>;
  const demographics = demoRaw.collecting
    ? {
        respondents: suppress(numOrNull(demoRaw.respondents)),
        questions: DEMOGRAPHIC_QUESTIONS.map((q) => ({
          key: q.key,
          label: q.label,
          items: (answers[q.key] ?? []).map((a) => {
            const answer = String(a.answer ?? "");
            return { answer, label: demoLabel(q.options, answer), count: suppress(numOrNull(a.count)) };
          }),
        })),
      }
    : null;

  const surveyRaw = Array.isArray(raw.survey) ? (raw.survey as Raw[]) : [];

  // Practice and proof (031). Missing function: leave the section out.
  const practiceRes = await db.rpc("net_outcome_practice", rpcArgs(f));
  const pr = !practiceRes.error && practiceRes.data && typeof practiceRes.data === "object" ? (practiceRes.data as Raw) : null;
  const practice = pr
    ? {
        headsetJobs: num(pr.headsetJobs),
        headsetLearners: num(pr.headsetLearners),
        handsOnOffered: num(pr.handsOnOffered),
        handsOnPassed: num(pr.handsOnPassed),
        labsTotal: num(pr.labsTotal),
        labsFinished: num(pr.labsFinished),
        labsSkipped: num(pr.labsSkipped),
        nextStepAsked: num(pr.nextStepAsked),
      }
    : null;

  return {
    filters: f,
    generatedAt: new Date().toISOString(),
    learners: {
      inReport,
      people: num(l.people),
      enrolled: num(l.enrolled),
      active30: num(l.active30),
      completed,
      completionRate: share(completed, inReport),
      certificates: num(l.certificates),
    },
    hours: {
      attendedHours: num(l.attendedMinutes) / 60,
      learnersAttended: num(l.learnersAttended),
      sessionsHeld: num(raw.sessionsHeld),
      taskHours: num(l.taskSeconds) / 3600,
    },
    tests: {
      paired,
      avgPre: numOrNull(t.avgPre),
      avgPost: numOrNull(t.avgPost),
      avgGain: numOrNull(t.avgGain),
      gainedShare: share(num(t.gained), paired),
    },
    objectives,
    finalExam: {
      takers: finalTakers,
      passRate: share(num(l.finalPassed), finalTakers),
      avgAttempts: numOrNull(l.finalAvgAttempts),
    },
    survey: {
      responses: num(l.surveyResponses),
      items: surveyRaw.map((s) => ({
        key: String(s.key ?? ""),
        label: surveyLabel(String(s.key ?? "")),
        responses: num(s.responses),
        average: numOrNull(s.average),
      })),
    },
    followups,
    ageBands,
    demographics,
    undated: { completions: num(l.completedNoDate), steps: num(l.undatedSteps) },
    practice,
    trend: await outcomesTrend(db, f).catch(() => null),
  };
}

/** Above this many learners the week-by-week line is left out (too many rows to read for one page). */
const TREND_WEEKS_MAX_LEARNERS = 400;
/** Above this many learners the attendance rate is left out too. */
const TREND_MAX_LEARNERS = 5000;

/**
 * Attendance rate, and sessions held against learners active week by week,
 * for the same learners and dates as the rest of the report. Read from the
 * tables the report already uses (no extra SQL function), so it works on any
 * database the report works on.
 */
export async function outcomesTrend(db: AdminClient, filters: OutcomeFilters): Promise<OutcomesTrend | null> {
  const f = cleanFilters(filters);
  const learners = await outcomeLearnerRows(db, f, { comments: false });
  const ids = learners.map((r) => r.enrollment_id);
  if (ids.length === 0 || ids.length > TREND_MAX_LEARNERS) return null;

  const fromIso = f.from ? `${f.from}T00:00:00.000Z` : null;
  const toEndIso = f.to ? new Date(Date.parse(`${f.to}T00:00:00Z`) + 86_400_000).toISOString() : null;
  const inRange = (iso: string | null | undefined): iso is string =>
    !!iso && (!fromIso || iso >= fromIso) && (!toEndIso || iso < toEndIso);

  const marks = await fetchIn<{ event_id: string; enrollment_id: string; status: string }>(ids, (chunk, from, to) =>
    db.from("net_attendance").select("event_id, enrollment_id, status").in("enrollment_id", chunk).order("id").range(from, to)
  );
  const events = await fetchIn<{ id: string; starts_at: string }>(
    marks.map((m) => m.event_id),
    (chunk, from, to) => db.from("net_events").select("id, starts_at").in("id", chunk).order("id").range(from, to)
  );
  const startOf = new Map(events.filter((e) => inRange(e.starts_at)).map((e) => [e.id, e.starts_at]));
  const attended = (m: { status: string }) => m.status === "present" || m.status === "late";
  // Held: a session within the dates where anyone was marked present or late.
  const held = new Set(marks.filter((m) => startOf.has(m.event_id) && attended(m)).map((m) => m.event_id));
  const heldMarks = marks.filter((m) => held.has(m.event_id));
  const present = heldMarks.filter(attended).length;

  let weeks: WeekPoint[] | null = null;
  if (ids.length <= TREND_WEEKS_MAX_LEARNERS) {
    const [steps, tests] = await Promise.all([
      fetchIn<{ enrollment_id: string; completed_at: string | null }>(ids, (chunk, from, to) =>
        db
          .from("net_item_completions")
          .select("enrollment_id, completed_at")
          .in("enrollment_id", chunk)
          .not("completed_at", "is", null)
          .order("id")
          .range(from, to)
      ),
      fetchIn<{ enrollment_id: string; created_at: string }>(ids, (chunk, from, to) =>
        db.from("net_attempts").select("enrollment_id, created_at").in("enrollment_id", chunk).order("id").range(from, to)
      ),
    ]);
    const active: { who: string; at: string }[] = [];
    const stepTimes: string[] = [];
    for (const c of steps) {
      if (!inRange(c.completed_at)) continue;
      active.push({ who: c.enrollment_id, at: c.completed_at });
      stepTimes.push(c.completed_at);
    }
    for (const a of tests) if (inRange(a.created_at)) active.push({ who: a.enrollment_id, at: a.created_at });
    for (const m of heldMarks) if (attended(m)) active.push({ who: m.enrollment_id, at: startOf.get(m.event_id) as string });
    weeks = weekSeries(
      "UTC",
      [...held].map((id) => startOf.get(id) as string),
      active,
      stepTimes
    );
  }

  return {
    attendanceMarks: heldMarks.length,
    attendancePresent: present,
    attendanceRate: share(present, heldMarks.length),
    weeks,
  };
}

/* --------------------------------------------------------------------------
 * Totals by org, offering and course (staff page tables)
 * ------------------------------------------------------------------------ */

export interface BreakdownStats {
  inReport: number;
  enrolled: number;
  active30: number;
  completed: number;
  completionRate: number | null;
  certificates: number;
  paired: number;
  avgPre: number | null;
  avgPost: number | null;
  avgGain: number | null;
}

export interface BreakdownRow {
  grp: "offering" | "org" | "course" | "total";
  orgId: string | null;
  offeringId: string | null;
  courseId: string | null;
  stats: BreakdownStats;
}

export const EMPTY_STATS: BreakdownStats = {
  inReport: 0,
  enrolled: 0,
  active30: 0,
  completed: 0,
  completionRate: null,
  certificates: 0,
  paired: 0,
  avgPre: null,
  avgPost: null,
  avgGain: null,
};

export async function outcomesBreakdown(db: AdminClient, filters: OutcomeFilters): Promise<BreakdownRow[]> {
  const { data, error } = await db.rpc("net_outcomes_breakdown", rpcArgs(cleanFilters(filters)));
  if (error) throw new Error(error.message);
  return ((data ?? []) as Raw[]).map((r) => {
    const inReport = num(r.in_report);
    const completed = num(r.completed);
    return {
      grp: String(r.grp) as BreakdownRow["grp"],
      orgId: (r.org_id as string | null) ?? null,
      offeringId: (r.offering_id as string | null) ?? null,
      courseId: (r.course_id as string | null) ?? null,
      stats: {
        inReport,
        enrolled: num(r.enrolled),
        active30: num(r.active30),
        completed,
        completionRate: share(completed, inReport),
        certificates: num(r.certificates),
        paired: num(r.paired),
        avgPre: numOrNull(r.avg_pre),
        avgPost: numOrNull(r.avg_post),
        avgGain: numOrNull(r.avg_gain),
      },
    };
  });
}

/* --------------------------------------------------------------------------
 * One row per learner (the CSV, and the follow-up list)
 * ------------------------------------------------------------------------ */

export interface FollowupAnswers {
  in_training: boolean | null;
  credential: string | null;
  employed_it: boolean | null;
  in_school: boolean | null;
  recorded_at: string | null;
}

export interface LearnerRow {
  enrollment_id: string;
  member_id: string;
  org_id: string;
  offering_id: string;
  course_id: string;
  cohort_id: string | null;
  access: string;
  status: string;
  enrolled_at: string;
  completed_at: string | null;
  last_activity_at: string | null;
  enrolled_in_range: boolean;
  completed_in_range: boolean;
  active30: boolean;
  age_years: number | null;
  is_adult: boolean;
  certificate_code: string | null;
  certificate_in_range: boolean;
  pre_pct: number | null;
  post_pct: number | null;
  final_attempts: number;
  final_passed: boolean;
  final_best_pct: number | null;
  attended_minutes: number;
  sessions_attended: number;
  task_seconds: number;
  undated_steps: number;
  survey_answered: boolean;
  /** Only filled for the org's own view, and only for learners 18+ when they answered. */
  survey_comment: string | null;
  fu30: FollowupAnswers | null;
  fu90: FollowupAnswers | null;
}

const LEARNER_COLUMNS =
  "enrollment_id, member_id, org_id, offering_id, course_id, cohort_id, access, status, enrolled_at, completed_at, " +
  "last_activity_at, enrolled_in_range, completed_in_range, active30, age_years, is_adult, certificate_code, " +
  "certificate_in_range, pre_pct, post_pct, final_attempts, final_passed, final_best_pct, attended_minutes, " +
  "sessions_attended, task_seconds, undated_steps, survey_answered, survey_comment, fu30, fu90";

function toLearnerRow(r: Raw, comments: boolean): LearnerRow {
  const isAdult = r.is_adult === true;
  return {
    enrollment_id: String(r.enrollment_id),
    member_id: String(r.member_id),
    org_id: String(r.org_id),
    offering_id: String(r.offering_id),
    course_id: String(r.course_id),
    cohort_id: (r.cohort_id as string | null) ?? null,
    access: String(r.access),
    status: String(r.status),
    enrolled_at: String(r.enrolled_at),
    completed_at: (r.completed_at as string | null) ?? null,
    last_activity_at: (r.last_activity_at as string | null) ?? null,
    enrolled_in_range: r.enrolled_in_range === true,
    completed_in_range: r.completed_in_range === true,
    active30: r.active30 === true,
    age_years: numOrNull(r.age_years),
    is_adult: isAdult,
    certificate_code: (r.certificate_code as string | null) ?? null,
    certificate_in_range: r.certificate_in_range === true,
    pre_pct: numOrNull(r.pre_pct),
    post_pct: numOrNull(r.post_pct),
    final_attempts: num(r.final_attempts),
    final_passed: r.final_passed === true,
    final_best_pct: numOrNull(r.final_best_pct),
    attended_minutes: num(r.attended_minutes),
    sessions_attended: num(r.sessions_attended),
    task_seconds: num(r.task_seconds),
    undated_steps: num(r.undated_steps),
    survey_answered: r.survey_answered === true,
    // Second lock: never a comment from a minor or someone with no birth date.
    survey_comment: comments && isAdult && typeof r.survey_comment === "string" ? r.survey_comment : null,
    fu30: (r.fu30 as FollowupAnswers | null) ?? null,
    fu90: (r.fu90 as FollowupAnswers | null) ?? null,
  };
}

/**
 * Every learner in the report, oldest enrollment first. `comments` is only
 * ever true for an organization's own view.
 */
export async function outcomeLearnerRows(
  db: AdminClient,
  filters: OutcomeFilters,
  opts: { comments: boolean }
): Promise<LearnerRow[]> {
  const f = cleanFilters(filters);
  const comments = opts.comments && !!f.orgId;
  const rows = await fetchAll<Raw>((from, to) =>
    db
      .rpc("net_outcome_learners", { ...rpcArgs(f), p_comments: comments })
      .select(LEARNER_COLUMNS)
      .order("enrolled_at")
      .order("enrollment_id")
      .range(from, to)
  );
  return rows.map((r) => toLearnerRow(r, comments));
}

/** One page of finished learners, newest finish first (the follow-up list). */
export async function completedLearnerPage(
  db: AdminClient,
  filters: OutcomeFilters,
  page: number,
  pageSize: number
): Promise<{ rows: LearnerRow[]; total: number }> {
  const f = cleanFilters(filters);
  const start = Math.max(0, page) * pageSize;
  const { data, error, count } = await db
    .rpc("net_outcome_learners", { ...rpcArgs(f), p_comments: false }, { count: "exact" })
    .select(LEARNER_COLUMNS)
    .eq("status", "completed")
    .order("completed_at", { ascending: false, nullsFirst: false })
    .order("enrollment_id")
    .range(start, start + pageSize - 1);
  if (error) throw new Error(error.message);
  return { rows: ((data ?? []) as unknown as Raw[]).map((r) => toLearnerRow(r, false)), total: count ?? 0 };
}

/** Adult survey comments for one organization's own page. Never for a combined view. */
export async function outcomeComments(
  db: AdminClient,
  filters: OutcomeFilters & { orgId: string },
  limit = 100
): Promise<{ courseTitle: string; comment: string; createdAt: string }[]> {
  const f = cleanFilters(filters);
  if (!f.orgId) return [];
  const { data, error } = await db.rpc("net_outcome_comments", { ...rpcArgs(f), p_limit: limit });
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as { course_id: string; comment: string; created_at: string }[];
  const titles = await courseTitles(db, rows.map((r) => r.course_id));
  return rows.map((r) => ({ courseTitle: titles.get(r.course_id) ?? "Course", comment: r.comment, createdAt: r.created_at }));
}

/* --------------------------------------------------------------------------
 * CSV
 * ------------------------------------------------------------------------ */

const round1 = (n: number | null) => (n === null ? null : Math.round(n * 10) / 10);
const yesNo = (b: boolean | null | undefined) => (b === true ? "yes" : b === false ? "no" : "");

/** The short id printed for a learner: the first 8 characters of their enrollment. */
export const learnerId = (enrollmentId: string) => enrollmentId.slice(0, 8);

export interface CsvLookups {
  orgNames: Map<string, string>;
  courseTitles: Map<string, string>;
  classNames: Map<string, string>;
  /** Org view only. Empty for the network view. */
  memberNames: Map<string, string>;
}

/**
 * One row per learner. "org" view (an org's own report): names and adult
 * survey comments. "network" view (Forever Forward's combined export): no
 * names, no comments. Never any demographic answers, in either view.
 */
export function outcomesCsv(rows: LearnerRow[], view: "org" | "network", look: CsvLookups): string {
  const org = view === "org";
  const fuCols = (cp: 30 | 90) => [
    `${cp}-day: recorded`,
    `${cp}-day: in training`,
    `${cp}-day: credential`,
    `${cp}-day: working in IT`,
    `${cp}-day: in school`,
  ];
  const header = [
    "Learner ID",
    ...(org ? ["Name"] : ["Organization"]),
    "Course",
    "Class",
    "Enrolled",
    "Enrolled in range",
    "Status",
    "Completed",
    "Completed in range",
    "Active, 30 days",
    "Last activity",
    "Pre-test (%)",
    "Post-test (%)",
    "Gain (points)",
    "Final exam tries",
    "Final exam best (%)",
    "Final exam passed",
    "Certificate code",
    "Certificate in range",
    "Sessions attended",
    "Attended hours",
    "Time on task (hours)",
    "Steps before dates were kept",
    "Survey answered",
    ...(org ? ["Survey comment (18+ only)"] : []),
    ...fuCols(30),
    ...fuCols(90),
  ];

  const fu = (a: FollowupAnswers | null): CsvCell[] =>
    a
      ? [isoDay(a.recorded_at), yesNo(a.in_training), a.credential ?? "", yesNo(a.employed_it), yesNo(a.in_school)]
      : ["", "", "", "", ""];

  const body: CsvCell[][] = rows.map((r) => {
    const gain = r.pre_pct !== null && r.post_pct !== null ? r.post_pct - r.pre_pct : null;
    return [
      learnerId(r.enrollment_id),
      org ? look.memberNames.get(r.member_id) ?? "" : look.orgNames.get(r.org_id) ?? "",
      look.courseTitles.get(r.course_id) ?? "",
      r.cohort_id ? look.classNames.get(r.cohort_id) ?? "" : "",
      isoDay(r.enrolled_at),
      yesNo(r.enrolled_in_range),
      r.status === "completed" ? "Completed" : r.access === "awaiting_payment" ? "Waiting for payment" : "In progress",
      isoDay(r.completed_at),
      yesNo(r.completed_in_range),
      yesNo(r.active30),
      isoDay(r.last_activity_at),
      round1(r.pre_pct),
      round1(r.post_pct),
      round1(gain),
      r.final_attempts || "",
      round1(r.final_best_pct),
      r.final_attempts ? yesNo(r.final_passed) : "",
      r.certificate_code ?? "",
      yesNo(r.certificate_in_range),
      r.sessions_attended,
      round1(r.attended_minutes / 60),
      round1(r.task_seconds / 3600),
      r.undated_steps,
      yesNo(r.survey_answered),
      // Minors' rows never carry a comment (also enforced in SQL and toLearnerRow).
      ...(org ? [r.is_adult ? r.survey_comment ?? "" : ""] : []),
      ...fu(r.fu30),
      ...fu(r.fu90),
    ];
  });
  return csvDocument(header, body);
}

/* --------------------------------------------------------------------------
 * Labels for filters
 * ------------------------------------------------------------------------ */

export function formatDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

export function dateRangeLabel(f: OutcomeFilters): string {
  if (f.from && f.to) return `${formatDay(f.from)} to ${formatDay(f.to)}`;
  if (f.from) return `From ${formatDay(f.from)}`;
  if (f.to) return `Through ${formatDay(f.to)}`;
  return "All dates";
}

/** "Organization: …", "Course: …", "Class: …", "Dates: …" for the top of a report. */
export async function describeFilters(db: AdminClient, f: OutcomeFilters): Promise<string[]> {
  const [org, course, offering, cohort] = await Promise.all([
    f.orgId ? db.from("net_orgs").select("name").eq("id", f.orgId).maybeSingle() : null,
    f.courseId ? db.from("net_courses").select("title").eq("id", f.courseId).maybeSingle() : null,
    f.offeringId ? db.from("net_offerings").select("course_id").eq("id", f.offeringId).maybeSingle() : null,
    f.cohortId ? db.from("net_cohorts").select("name").eq("id", f.cohortId).maybeSingle() : null,
  ]);
  let offeringTitle: string | null = null;
  if (offering?.data?.course_id) {
    const { data } = await db.from("net_courses").select("title").eq("id", offering.data.course_id).maybeSingle();
    offeringTitle = (data?.title as string | undefined) ?? null;
  }
  return [
    `Organization: ${(org?.data?.name as string | undefined) ?? "All organizations"}`,
    `Course: ${(course?.data?.title as string | undefined) ?? offeringTitle ?? "All courses"}`,
    ...(f.cohortId ? [`Class: ${(cohort?.data?.name as string | undefined) ?? "Unknown class"}`] : []),
    `Dates: ${dateRangeLabel(f)}`,
  ];
}

/** Names the CSV needs. Member names only for the org view. */
export async function csvLookups(db: AdminClient, rows: LearnerRow[], view: "org" | "network"): Promise<CsvLookups> {
  const ids = (pick: (r: LearnerRow) => string | null) => [...new Set(rows.map(pick).filter((x): x is string => !!x))];
  const byChunks = async <T>(list: string[], run: (chunk: string[]) => PromiseLike<{ data: unknown }>) => {
    const out: T[] = [];
    for (let i = 0; i < list.length; i += 150) {
      const { data } = await run(list.slice(i, i + 150));
      out.push(...((data ?? []) as T[]));
    }
    return out;
  };
  const [orgs, courses, classes, members] = await Promise.all([
    byChunks<{ id: string; name: string }>(ids((r) => r.org_id), (c) => db.from("net_orgs").select("id, name").in("id", c)),
    byChunks<{ id: string; title: string }>(ids((r) => r.course_id), (c) => db.from("net_courses").select("id, title").in("id", c)),
    byChunks<{ id: string; name: string }>(ids((r) => r.cohort_id), (c) => db.from("net_cohorts").select("id, name").in("id", c)),
    view === "org"
      ? byChunks<{ id: string; full_name: string | null }>(ids((r) => r.member_id), (c) =>
          db.from("members").select("id, full_name").in("id", c)
        )
      : Promise.resolve([] as { id: string; full_name: string | null }[]),
  ]);
  return {
    orgNames: new Map(orgs.map((o) => [o.id, o.name])),
    courseTitles: new Map(courses.map((c) => [c.id, c.title])),
    classNames: new Map(classes.map((c) => [c.id, c.name])),
    memberNames: new Map(members.map((m) => [m.id, m.full_name ?? ""])),
  };
}

/* --------------------------------------------------------------------------
 * Filter choices
 * ------------------------------------------------------------------------ */

export interface FilterOptions {
  orgs: { id: string; name: string }[];
  courses: { id: string; title: string }[];
  classes: { id: string; name: string }[];
}

/**
 * Choices for the filter bar. For one org: the courses it offers and its
 * classes. For staff: every org, every offered course, and classes once an
 * org or course is picked.
 */
export async function outcomeFilterOptions(
  db: AdminClient,
  scope: { orgId?: string; courseId?: string; staff: boolean }
): Promise<FilterOptions> {
  let offerings = db.from("net_offerings").select("id, org_id, course_id");
  if (scope.orgId) offerings = offerings.eq("org_id", scope.orgId);
  const [{ data: offs }, orgsRes] = await Promise.all([
    offerings.limit(2000),
    scope.staff ? db.from("net_orgs").select("id, name").order("name") : Promise.resolve({ data: [] }),
  ]);
  const offeringRows = (offs ?? []) as { id: string; org_id: string; course_id: string }[];
  const courseIds = [...new Set(offeringRows.map((o) => o.course_id))];
  const courses = (
    await fetchIn<{ id: string; title: string }>(courseIds, (chunk, from, to) =>
      db.from("net_courses").select("id, title").in("id", chunk).order("id").range(from, to)
    )
  ).sort((a, b) => a.title.localeCompare(b.title));

  let classes: { id: string; name: string }[] = [];
  if (scope.orgId || scope.courseId) {
    let q = db.from("net_cohorts").select("id, name, offering_id, starts_on").order("starts_on", { ascending: false });
    if (scope.orgId) q = q.eq("org_id", scope.orgId);
    if (scope.courseId) {
      const offeringIds = offeringRows.filter((o) => o.course_id === scope.courseId).map((o) => o.id);
      q = q.in("offering_id", offeringIds.length ? offeringIds.slice(0, 100) : ["00000000-0000-0000-0000-000000000000"]);
    }
    const { data } = await q.limit(500);
    classes = ((data ?? []) as { id: string; name: string }[]).map((c) => ({ id: c.id, name: c.name }));
  }

  return {
    orgs: ((orgsRes.data ?? []) as { id: string; name: string }[]).map((o) => ({ id: o.id, name: o.name })),
    courses: courses.map((c) => ({ id: c.id, title: c.title })),
    classes,
  };
}

/* --------------------------------------------------------------------------
 * Definitions, for the "What the numbers mean" panel and the PDF
 * ------------------------------------------------------------------------ */

export const OUTCOME_DEFINITIONS: { term: string; body: string }[] = [
  {
    term: "Learners in this report",
    body: "Everyone in the chosen courses and classes who signed up by the end date and hadn't finished before the start date. Someone in two courses counts in each. People counts each person once.",
  },
  { term: "Enrolled", body: "Signed up within the dates." },
  { term: "Active, 30 days", body: "Any progress, quiz or test in the 30 days before today." },
  { term: "Completed", body: "Finished every step, with a finish date within the dates." },
  { term: "Completion rate", body: "Completed divided by learners in this report." },
  { term: "Certificates", body: "Certificates issued within the dates." },
  {
    term: "Attended hours",
    body: "Time marked present or late at class sessions within the dates. Sessions held counts sessions where anyone was marked present.",
  },
  {
    term: "Attendance rate",
    body: "Marks of present or late, out of every attendance mark taken at sessions held within the dates.",
  },
  {
    term: "Week by week",
    body: "Learners active each week (a step finished, a test taken or a session attended), and whether a session was held that week. Weeks start on Monday, UTC.",
  },
  {
    term: "Time on task",
    body: "Self-paced time on steps (up to 30 minutes each) and tests (up to an hour each) within the dates. Kept separate from attended hours.",
  },
  {
    term: "Took both tests",
    body: "Learners with a pre-test and a post-test. The first try at each counts. Averages and gain use only these learners.",
  },
  { term: "Gain", body: "Post-test score minus pre-test score, in percentage points. Gained is the share who scored higher." },
  {
    term: "Per objective",
    body: "The same, using only the questions for that objective. Final is the average on that objective in each learner's latest final exam.",
  },
  { term: "Final exam", body: "Learners who took it, the share who passed at least once, and average tries." },
  { term: "Survey", body: "Learners who answered, and the average of each rating from 1 to 5. Comments only from adults." },
  {
    term: "Follow-ups",
    body: "Forms recorded 30 and 90 days after finishing. Due counts learners who finished at least that long ago.",
  },
  {
    term: "Who was served",
    body: "Age when they signed up, from birth dates on file. Optional answers from adults, only where the organization asks. Groups under 5 show as \"fewer than 5\", and sometimes one more group is hidden so a small one can't be worked out.",
  },
  {
    term: "Practice and proof",
    body: "Headset jobs learners finished that an instructor confirmed. Hands-on check: learners who passed every task, of those whose course has one. Labs finished and skipped across everyone's labs (a lab skipped and finished later counts as finished). Asked for the next step: learners who pressed that button at the end of the course.",
  },
  {
    term: "Before dates were kept",
    body: "Steps and finishes from before November 2026 have no date. They're counted here and left out of time-based numbers.",
  },
];
