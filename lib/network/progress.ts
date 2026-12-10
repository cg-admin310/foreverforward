// Progress, in one place: what a learner has done (the per-learner record an
// instructor prints, and the learner's own "My progress"), and what a class
// has done together (the roll-up on the class Overview, the shareable class
// CSV and the one-page class summary). All of them are built from the same
// rows by the same code, so they always agree.
//
// Server only, and not a server action module: these take the service-role
// client and check nothing. Callers check who is asking first
// (lib/actions/network/progress.ts and the /api/network/progress routes).
//
// What is never read here: reflections and journal text. Mission answers are
// read (they are proof the mission was done, and the learner is told their
// instructor can see them), by asking only for the course's mission steps.
//
// Everything works before migrations 027 and 030 are applied: the parts they
// add read as "nothing recorded yet".

import type { AdminClient } from "@/lib/supabase/admin";
import { DEFAULT_TIMEZONE, isTimeZone } from "@/lib/network/cohorts";
import { handsOnCheckOf, handsOnMarks, type LabResult } from "@/lib/network/evidence";
import { csvDocument, fetchIn, isoDay, testPercent, type CsvCell } from "@/lib/network/reporting";
import { ADULT_AGE, ageOn } from "@/lib/network/safety";
import { XR_ERROR_LABELS, scenarioLabel } from "@/lib/network/xr";
import type { AttendanceStatus, ObjectiveScores } from "@/lib/network/types";
import {
  firstAndInitial,
  weekSeries,
  type ClassRollup,
  type LabState,
  type ProgressBundle,
  type ProgressRecord,
} from "@/lib/network/progress-shared";

export * from "@/lib/network/progress-shared";

/* --------------------------------------------------------------------------
 * Small helpers
 * ------------------------------------------------------------------------ */

const firstName = (full: string | null | undefined) => (full ?? "").trim().split(/\s+/)[0] || null;

/** Under 18 by birth date. With no birth date on file, a minor when the org takes teens. */
function isMinor(dateOfBirth: string | null | undefined, servesMinors: boolean): boolean {
  if (dateOfBirth) {
    const age = ageOn(dateOfBirth);
    return age === null || age < ADULT_AGE;
  }
  return servesMinors;
}

const roundPct = (a: { score: number; total: number } | undefined): number | null => {
  if (!a) return null;
  const p = testPercent(a);
  return p === null ? null : Math.round(p);
};

const average = (values: number[]): number | null =>
  values.length ? values.reduce((a, b) => a + b, 0) / values.length : null;

const share = (part: number, whole: number): number | null => (whole > 0 ? (part / whole) * 100 : null);

/** Rows for a list of ids, or nothing when the table or a column isn't there yet. */
async function optionalIn<T>(ids: string[], page: Parameters<typeof fetchIn<T>>[1]): Promise<T[] | null> {
  try {
    return await fetchIn<T>(ids, page);
  } catch {
    return null;
  }
}

/* --------------------------------------------------------------------------
 * Loading
 * ------------------------------------------------------------------------ */

interface EnrollmentRow {
  id: string;
  member_id: string;
  offering_id: string;
  cohort_id: string | null;
  status: "in_progress" | "completed";
  percent: number;
  completed_item_ids: string[] | null;
  last_activity_at: string | null;
  completed_at: string | null;
  created_at: string;
}

interface CompletionRow {
  enrollment_id: string;
  item_id: string;
  seconds: number | null;
  completed_at: string | null;
  passed_by?: string | null;
  lab_result?: string | null;
}

interface AttemptRow {
  enrollment_id: string;
  kind: "pretest" | "posttest" | "final";
  score: number;
  total: number;
  passed: boolean;
  seconds: number | null;
  created_at: string;
  objective_scores?: ObjectiveScores | null;
}

interface TurnRow {
  enrollment_id: string;
  module: string;
  done: boolean | null;
  errors: string[] | null;
  hints_used: number | null;
  seconds: number | null;
  confirmed_at: string | null;
  ended_at: string | null;
  started_at: string;
}

export interface ProgressScope {
  org: { id: string; name: string; serves_minors?: boolean | null };
  courseId: string;
  /** Every learner of this class, with the class's sessions and attendance. */
  cohortId?: string | null;
  /** Or just these enrollments (they must belong to the org; checked here too). */
  enrollmentIds?: string[];
}

/**
 * Everything about the learners in scope. With `cohortId`, the whole class;
 * with `enrollmentIds`, those enrollments (attendance then comes from each
 * one's own class, when they share one).
 */
export async function loadProgress(db: AdminClient, scope: ProgressScope): Promise<ProgressBundle | null> {
  const { org, courseId } = scope;
  const [{ data: course }, { data: modules }, { data: items }, { data: questions }] = await Promise.all([
    db.from("net_courses").select("*").eq("id", courseId).maybeSingle(),
    db.from("net_course_modules").select("*").eq("course_id", courseId).order("position"),
    db
      .from("net_course_items")
      .select("id, module_id, kind, title, position, checklist, scene_config")
      .eq("course_id", courseId)
      .order("position"),
    db.from("net_questions").select("kind").eq("course_id", courseId).in("kind", ["pretest", "posttest", "final"]),
  ]);
  if (!course) return null;

  let enrollmentQuery = db
    .from("net_enrollments")
    .select("id, member_id, offering_id, cohort_id, status, percent, completed_item_ids, last_activity_at, completed_at, created_at")
    .eq("org_id", org.id);
  if (scope.cohortId) enrollmentQuery = enrollmentQuery.eq("cohort_id", scope.cohortId);
  else if (scope.enrollmentIds?.length) enrollmentQuery = enrollmentQuery.in("id", scope.enrollmentIds.slice(0, 150));
  else return null;
  const { data: enrollmentRows } = await enrollmentQuery.order("created_at").limit(1000);
  const enrollments = (enrollmentRows ?? []) as EnrollmentRow[];
  const ids = enrollments.map((e) => e.id);
  const memberIds = enrollments.map((e) => e.member_id);

  // The class: the one asked for, or the one every enrollment in scope shares.
  const sharedCohort = scope.cohortId ?? (enrollments.length && enrollments.every((e) => e.cohort_id === enrollments[0].cohort_id) ? enrollments[0].cohort_id : null);
  const { data: cohort } = sharedCohort
    ? await db.from("net_cohorts").select("id, name, timezone").eq("id", sharedCohort).eq("org_id", org.id).maybeSingle()
    : { data: null };
  const timezone = (cohort?.timezone as string | undefined) && isTimeZone(cohort!.timezone as string) ? (cohort!.timezone as string) : DEFAULT_TIMEZONE;
  const { data: eventRows } = cohort
    ? await db
        .from("net_events")
        .select("id, title, starts_at, contact_minutes")
        .eq("cohort_id", cohort.id as string)
        .eq("org_id", org.id)
        .order("starts_at")
    : { data: [] };
  const events = (eventRows ?? []) as { id: string; title: string; starts_at: string; contact_minutes: number | null }[];

  type ItemRow = { id: string; module_id: string | null; kind: string; title: string; checklist: unknown; scene_config: unknown };
  const itemList = ((items ?? []) as ItemRow[]).filter((i) => i.kind !== "sponsor");
  const moduleList = (modules ?? []) as { id: string; title: string; objectives?: unknown }[];
  const moduleTitle = new Map(moduleList.map((m) => [m.id, m.title]));
  const labs = itemList.filter((i) => i.kind === "interactive");
  const missions = itemList.filter((i) => i.kind === "action");
  const missionIds = missions.map((i) => i.id);

  const [members, completions, attempts, marks, responses, certificates, turns, asks, checkMarks] = await Promise.all([
    fetchIn<{ id: string; full_name: string | null; date_of_birth: string | null }>(memberIds, (chunk, from, to) =>
      db.from("members").select("id, full_name, date_of_birth").in("id", chunk).order("id").range(from, to)
    ),
    (async (): Promise<CompletionRow[]> => {
      // Newest shape first; each fallback drops what a later migration added.
      for (const columns of [
        "enrollment_id, item_id, seconds, completed_at, passed_by, lab_result",
        "enrollment_id, item_id, seconds, completed_at, passed_by",
        "enrollment_id, item_id, seconds, completed_at",
      ]) {
        const rows = await optionalIn<CompletionRow>(ids, (chunk, from, to) =>
          db.from("net_item_completions").select(columns).in("enrollment_id", chunk).order("id").range(from, to)
        );
        if (rows) return rows;
      }
      return [];
    })(),
    (async (): Promise<AttemptRow[]> => {
      for (const columns of [
        "enrollment_id, kind, score, total, passed, seconds, created_at, objective_scores",
        "enrollment_id, kind, score, total, passed, created_at",
      ]) {
        const rows = await optionalIn<AttemptRow>(ids, (chunk, from, to) =>
          db
            .from("net_attempts")
            .select(columns)
            .in("enrollment_id", chunk)
            .in("kind", ["pretest", "posttest", "final"])
            .order("created_at")
            .order("id")
            .range(from, to)
        );
        if (rows) return rows;
      }
      return [];
    })(),
    optionalIn<{ event_id: string; enrollment_id: string; status: AttendanceStatus; minutes: number | null }>(
      events.map((e) => e.id),
      (chunk, from, to) =>
        db.from("net_attendance").select("event_id, enrollment_id, status, minutes").in("event_id", chunk).order("id").range(from, to)
    ),
    // Mission steps only: a reflection's text is never asked for.
    missionIds.length
      ? optionalIn<{ enrollment_id: string; item_id: string; body: string | null; checked: number[] | null }>(ids, (chunk, from, to) =>
          db
            .from("net_responses")
            .select("enrollment_id, item_id, body, checked")
            .in("enrollment_id", chunk)
            .in("item_id", missionIds)
            .order("enrollment_id")
            .order("item_id")
            .range(from, to)
        )
      : Promise.resolve([]),
    optionalIn<{ enrollment_id: string; code: string; issued_at: string }>(ids, (chunk, from, to) =>
      db.from("net_certificates").select("enrollment_id, code, issued_at").in("enrollment_id", chunk).order("id").range(from, to)
    ),
    optionalIn<TurnRow>(ids, (chunk, from, to) =>
      db
        .from("net_xr_turns")
        .select("enrollment_id, module, done, errors, hints_used, seconds, confirmed_at, ended_at, started_at")
        .in("enrollment_id", chunk)
        .eq("status", "confirmed")
        .order("started_at", { ascending: false })
        .order("id")
        .range(from, to)
    ),
    optionalIn<{ enrollment_id: string }>(ids, (chunk, from, to) =>
      db
        .from("net_interest")
        .select("enrollment_id")
        .in("enrollment_id", chunk)
        .eq("kind", "next_step")
        .neq("status", "removed")
        .order("id")
        .range(from, to)
    ),
    handsOnMarks(db, ids),
  ]);

  const check = handsOnCheckOf((course as { hands_on_check?: unknown }).hands_on_check);
  const checkerIds = [
    ...new Set([...checkMarks.values()].flatMap((m) => [...m.values()].map((x) => x.checkedBy).filter((x): x is string => !!x))),
  ];
  const checkers = checkerIds.length
    ? await fetchIn<{ id: string; full_name: string | null }>(checkerIds, (chunk, from, to) =>
        db.from("members").select("id, full_name").in("id", chunk).order("id").range(from, to)
      )
    : [];
  const checkerName = new Map(checkers.map((p) => [p.id, firstName(p.full_name)]));

  const memberById = new Map(members.map((m) => [m.id, m]));
  const completionsBy = new Map<string, CompletionRow[]>();
  for (const c of completions) completionsBy.set(c.enrollment_id, [...(completionsBy.get(c.enrollment_id) ?? []), c]);
  const attemptsBy = new Map<string, AttemptRow[]>();
  for (const a of attempts) attemptsBy.set(a.enrollment_id, [...(attemptsBy.get(a.enrollment_id) ?? []), a]);
  const inScope = new Set(ids);
  const allMarks = (marks ?? []).filter((m) => inScope.has(m.enrollment_id));
  // Held: a session where anyone in the class was marked present or late (the outcomes report counts the same way).
  const heldIds = new Set((marks ?? []).filter((m) => m.status === "present" || m.status === "late").map((m) => m.event_id));
  const heldEvents = events.filter((e) => heldIds.has(e.id));
  const markOf = new Map(allMarks.map((m) => [`${m.event_id}:${m.enrollment_id}`, m]));
  const sessionMinutes = new Map(events.map((e) => [e.id, e.contact_minutes]));
  const responseOf = new Map((responses ?? []).map((r) => [`${r.enrollment_id}:${r.item_id}`, r]));
  const certOf = new Map((certificates ?? []).map((c) => [c.enrollment_id, c]));
  const turnsBy = new Map<string, TurnRow[]>();
  for (const t of turns ?? []) turnsBy.set(t.enrollment_id, [...(turnsBy.get(t.enrollment_id) ?? []), t]);
  const asked = new Set((asks ?? []).map((a) => a.enrollment_id));

  // Objectives by key, in course order.
  const objectiveIndex = new Map<string, { text: string; chapter: string }>();
  for (const m of moduleList) {
    for (const o of Array.isArray(m.objectives) ? (m.objectives as { key?: unknown; text?: unknown }[]) : []) {
      if (typeof o?.key === "string" && typeof o?.text === "string" && !objectiveIndex.has(o.key)) {
        objectiveIndex.set(o.key, { text: o.text, chapter: m.title });
      }
    }
  }

  const records: ProgressRecord[] = enrollments.map((e) => {
    const m = memberById.get(e.member_id);
    const minor = isMinor(m?.date_of_birth, !!org.serves_minors);
    const mine = completionsBy.get(e.id) ?? [];
    const rowOf = new Map(mine.map((c) => [c.item_id, c]));
    const done = new Set([...(Array.isArray(e.completed_item_ids) ? e.completed_item_ids : []), ...rowOf.keys()]);

    const chapters = moduleList.map((mod) => {
      const steps = itemList.filter((i) => i.module_id === mod.id);
      return { id: mod.id, title: mod.title, done: steps.filter((i) => done.has(i.id)).length, total: steps.length };
    });

    const tries = attemptsBy.get(e.id) ?? [];
    const pre = tries.find((a) => a.kind === "pretest");
    const posts = tries.filter((a) => a.kind === "posttest");
    const post = posts[posts.length - 1];
    const finals = tries.filter((a) => a.kind === "final");
    const prePct = roundPct(pre);
    const postPct = roundPct(post);
    const objectiveKeys = [...objectiveIndex.keys()].filter((k) => pre?.objective_scores?.[k] || post?.objective_scores?.[k]);

    let attendedMinutes = 0;
    const tally = { present: 0, late: 0, excused: 0, absent: 0, notMarked: 0 };
    const sessions = heldEvents.map((ev) => {
      const mark = markOf.get(`${ev.id}:${e.id}`);
      if (!mark) tally.notMarked += 1;
      else tally[mark.status] += 1;
      return { id: ev.id, title: ev.title, startsAt: ev.starts_at, status: mark?.status ?? null };
    });
    for (const mark of allMarks) {
      if (mark.enrollment_id !== e.id || (mark.status !== "present" && mark.status !== "late")) continue;
      attendedMinutes += mark.minutes ?? sessionMinutes.get(mark.event_id) ?? 0;
    }
    const taskSeconds =
      mine.reduce((n, c) => n + (c.seconds ?? 0), 0) + tries.reduce((n, a) => n + (a.seconds ?? 0), 0);

    const labRows = labs.map((lab) => {
      const row = rowOf.get(lab.id);
      let state: LabState = "not_done";
      if (done.has(lab.id)) {
        const r = (row?.lab_result ?? null) as LabResult | null;
        state = r === "skipped" ? "skipped" : r === "headset" ? "headset" : r === "passed" || row?.passed_by ? "passed" : "finished";
      }
      return { id: lab.id, title: lab.title, chapter: lab.module_id ? moduleTitle.get(lab.module_id) ?? null : null, state };
    });

    const missionRows = missions.map((mission) => {
      const r = responseOf.get(`${e.id}:${mission.id}`);
      const prompt = (mission.scene_config as { proofPrompt?: unknown } | null)?.proofPrompt;
      const proofPrompt = typeof prompt === "string" && prompt.trim() ? prompt.trim() : null;
      return {
        id: mission.id,
        title: mission.title,
        chapter: mission.module_id ? moduleTitle.get(mission.module_id) ?? null : null,
        done: done.has(mission.id),
        ticked: Array.isArray(r?.checked) ? r!.checked!.length : 0,
        of: Array.isArray(mission.checklist) ? mission.checklist.length : 0,
        proofPrompt,
        answer: proofPrompt ? (r?.body ?? "").trim() : "",
      };
    });

    const myCheck = checkMarks.get(e.id);
    const handsOn = check
      ? (() => {
          const tasks = check.tasks.map((t) => {
            const mark = myCheck?.get(t.key);
            return {
              key: t.key,
              text: t.text,
              passed: mark ? mark.passed : null,
              by: mark?.checkedBy ? checkerName.get(mark.checkedBy) ?? null : null,
              at: mark?.checkedAt ?? null,
            };
          });
          const passed = tasks.filter((t) => t.passed).length;
          return { title: check.title, tasks, passed, allPassed: passed === tasks.length };
        })()
      : null;

    const jobs = (turnsBy.get(e.id) ?? []).map((t) => ({
      label: scenarioLabel(t.module),
      at: t.confirmed_at ?? t.ended_at ?? t.started_at,
      finished: t.done === true,
      seconds: Math.max(0, t.seconds ?? 0),
      mistakes: (t.errors ?? []).map((code) => XR_ERROR_LABELS[code] ?? code),
      hints: Math.max(0, t.hints_used ?? 0),
    }));

    const cert = certOf.get(e.id);
    return {
      enrollmentId: e.id,
      name: minor ? firstAndInitial(m?.full_name) : m?.full_name?.trim() || "Learner",
      minor,
      status: e.status,
      percent: typeof e.percent === "number" ? e.percent : 0,
      enrolledAt: e.created_at,
      completedAt: e.completed_at,
      lastActivityAt: e.last_activity_at,
      chapters,
      chaptersDone: chapters.filter((c) => c.total > 0 && c.done === c.total).length,
      attendedMinutes,
      taskMinutes: Math.round(taskSeconds / 60),
      attendance: { held: heldEvents.length, ...tally, sessions },
      tests: {
        pre: prePct,
        post: postPct,
        gain: prePct !== null && postPct !== null ? postPct - prePct : null,
        final: finals.length
          ? {
              best: finals.reduce<number | null>((best, a) => {
                const p = roundPct(a);
                return p !== null && (best === null || p > best) ? p : best;
              }, null),
              passed: finals.some((a) => a.passed),
              attempts: finals.length,
            }
          : null,
      },
      objectives: objectiveKeys.map((key) => ({
        key,
        text: objectiveIndex.get(key)!.text,
        chapter: objectiveIndex.get(key)!.chapter,
        pre: pre?.objective_scores?.[key] ?? null,
        post: post?.objective_scores?.[key] ?? null,
      })),
      labs: labRows,
      labsFinished: labRows.filter((l) => l.state !== "not_done" && l.state !== "skipped").length,
      labsSkipped: labRows.filter((l) => l.state === "skipped").length,
      missions: missionRows,
      missionsDone: missionRows.filter((x) => x.done).length,
      handsOn,
      headset: {
        jobs,
        finished: jobs.filter((j) => j.finished).length,
        seconds: jobs.reduce((n, j) => n + j.seconds, 0),
        mistakes: jobs.reduce((n, j) => n + j.mistakes.length, 0),
        hints: jobs.reduce((n, j) => n + j.hints, 0),
      },
      certificate: cert ? { code: cert.code, issuedAt: cert.issued_at } : null,
      nextStepAsked: asked.has(e.id),
    };
  });
  records.sort((a, b) => a.name.localeCompare(b.name));

  /* ---- The class together ---- */

  const paired = records.filter((r) => r.tests.pre !== null && r.tests.post !== null);
  const present = allMarks.filter((m) => m.status === "present" || m.status === "late").length;
  const heldMarks = allMarks.filter((m) => heldIds.has(m.event_id)).length;
  const labsTotal = labs.length * records.length;
  const labsFinished = records.reduce((n, r) => n + r.labsFinished, 0);
  const startOf = new Map(events.map((e) => [e.id, e.starts_at]));
  const active: { who: string; at: string }[] = [];
  const stepTimes: string[] = [];
  for (const c of completions) {
    if (!c.completed_at) continue;
    active.push({ who: c.enrollment_id, at: c.completed_at });
    stepTimes.push(c.completed_at);
  }
  for (const a of attempts) active.push({ who: a.enrollment_id, at: a.created_at });
  for (const m of allMarks) {
    const at = startOf.get(m.event_id);
    if (at && (m.status === "present" || m.status === "late")) active.push({ who: m.enrollment_id, at });
  }
  for (const t of turns ?? []) active.push({ who: t.enrollment_id, at: t.confirmed_at ?? t.ended_at ?? t.started_at });
  const idleSince = Date.now() - 14 * 86_400_000;

  const rollup: ClassRollup = {
    learners: records.length,
    completed: records.filter((r) => r.status === "completed").length,
    completionRate: share(records.filter((r) => r.status === "completed").length, records.length),
    avgPercent: average(records.map((r) => r.percent)),
    certificates: records.filter((r) => r.certificate).length,
    paired: paired.length,
    avgPre: average(paired.map((r) => r.tests.pre as number)),
    avgPost: average(paired.map((r) => r.tests.post as number)),
    avgGain: average(paired.map((r) => r.tests.gain as number)),
    gained: paired.filter((r) => (r.tests.gain as number) > 0).length,
    sessionsHeld: heldEvents.length,
    attendanceMarks: heldMarks,
    attendancePresent: present,
    attendanceRate: share(present, heldMarks),
    attendedHours: records.reduce((n, r) => n + r.attendedMinutes, 0) / 60,
    taskHours: records.reduce((n, r) => n + r.taskMinutes, 0) / 60,
    labsTotal,
    labsFinished,
    labsSkipped: records.reduce((n, r) => n + r.labsSkipped, 0),
    labsFinishedRate: share(labsFinished, labsTotal),
    missionsTotal: missions.length * records.length,
    missionsDone: records.reduce((n, r) => n + r.missionsDone, 0),
    handsOnPassed: check ? records.filter((r) => r.handsOn?.allPassed).length : null,
    headsetJobs: records.reduce((n, r) => n + r.headset.jobs.length, 0),
    headsetLearners: records.filter((r) => r.headset.jobs.length > 0).length,
    nextStepAsked: records.filter((r) => r.nextStepAsked).length,
    inactive14: records.filter(
      (r) => r.status !== "completed" && new Date(r.lastActivityAt ?? r.enrolledAt).getTime() < idleSince
    ).length,
    weeks: weekSeries(
      timezone,
      heldEvents.map((e) => e.starts_at),
      active,
      stepTimes
    ),
  };

  const kinds = new Set(((questions ?? []) as { kind: string }[]).map((q) => q.kind));
  return {
    orgName: org.name,
    course: { id: course.id as string, title: course.title as string },
    className: (cohort?.name as string | undefined) ?? null,
    timezone,
    hasPretest: kinds.has("pretest"),
    hasPosttest: kinds.has("posttest"),
    hasFinal: kinds.has("final"),
    generatedAt: new Date().toISOString(),
    records,
    rollup,
  };
}

/* --------------------------------------------------------------------------
 * The shareable class CSV: one row per learner. Names of anyone under 18 are
 * first name and last initial. Never an email, a birth date, a guardian, a
 * mission answer or a reflection.
 * ------------------------------------------------------------------------ */

const hours1 = (minutes: number) => Math.round((minutes / 60) * 10) / 10;

export function classProgressCsv(bundle: ProgressBundle): string {
  const header = [
    "Learner",
    "Class",
    "Course",
    "Status",
    "Progress (%)",
    "Chapters finished",
    "Chapters",
    "Enrolled",
    "Completed on",
    "Last activity",
    "Sessions attended",
    "Sessions held",
    "Attended hours",
    "Time on task (hours)",
    "Pre-test (%)",
    "Post-test (%)",
    "Gain (points)",
    "Final exam best (%)",
    "Final exam passed",
    "Final exam tries",
    "Labs finished",
    "Labs skipped",
    "Labs",
    "Missions done",
    "Missions",
    "Hands-on tasks passed",
    "Hands-on tasks",
    "Hands-on check passed",
    "Headset jobs confirmed",
    "Headset jobs finished",
    "Headset minutes",
    "Headset mistakes",
    "Headset hints",
    "Certificate code",
    "Asked for the next step",
  ];
  const yesNo = (v: boolean) => (v ? "yes" : "no");
  const rows: CsvCell[][] = bundle.records.map((r) => [
    r.name,
    bundle.className ?? "Self-paced",
    bundle.course.title,
    r.status === "completed" ? "Completed" : "In progress",
    r.percent,
    r.chaptersDone,
    r.chapters.length,
    isoDay(r.enrolledAt),
    isoDay(r.completedAt),
    isoDay(r.lastActivityAt),
    r.attendance.present + r.attendance.late,
    r.attendance.held,
    hours1(r.attendedMinutes),
    hours1(r.taskMinutes),
    r.tests.pre,
    r.tests.post,
    r.tests.gain,
    r.tests.final?.best ?? null,
    r.tests.final ? yesNo(r.tests.final.passed) : "",
    r.tests.final?.attempts ?? 0,
    r.labsFinished,
    r.labsSkipped,
    r.labs.length,
    r.missionsDone,
    r.missions.length,
    r.handsOn ? r.handsOn.passed : "",
    r.handsOn ? r.handsOn.tasks.length : "",
    r.handsOn ? yesNo(r.handsOn.allPassed) : "",
    r.headset.jobs.length,
    r.headset.finished,
    Math.round(r.headset.seconds / 60),
    r.headset.mistakes,
    r.headset.hints,
    r.certificate?.code ?? "",
    yesNo(r.nextStepAsked),
  ]);
  return csvDocument(header, rows);
}
