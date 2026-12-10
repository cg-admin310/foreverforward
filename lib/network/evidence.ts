// What a learner actually did, beyond "every step is ticked": labs finished
// (and skipped), headset jobs an instructor confirmed, and the hands-on
// check. Read by the certificate, the public verify page, the class tools and
// the learner's course page, so they all say the same thing.
//
// Server only, and not a server action module: these take the service-role
// client and check nothing. Callers check who is asking first.
//
// Everything here works before migration 031 is applied: the parts it adds
// read as "nothing recorded yet".

import type { AdminClient } from "@/lib/supabase/admin";
import { isMissing } from "@/lib/network/missing";
import type { HandsOnCheck } from "@/lib/network/types";

/** net_item_completions.lab_result (031). NULL: recorded before skips were kept. */
export type LabResult = "finished" | "skipped" | "headset" | "passed";

/** A lab counts as finished unless it was skipped (and not finished since). */
export function labCountsFinished(result: string | null | undefined): boolean {
  return result !== "skipped";
}

/** The course's hands-on check, cleaned. Null when it has none (or no tasks). */
export function handsOnCheckOf(raw: unknown): HandsOnCheck | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const r = raw as { title?: unknown; intro?: unknown; tasks?: unknown };
  const tasks = (Array.isArray(r.tasks) ? r.tasks : [])
    .map((t) => {
      const x = (t ?? {}) as { key?: unknown; text?: unknown };
      return { key: typeof x.key === "string" ? x.key.trim() : "", text: typeof x.text === "string" ? x.text.trim() : "" };
    })
    .filter((t) => t.key && t.text);
  if (!tasks.length) return null;
  return {
    title: typeof r.title === "string" && r.title.trim() ? r.title.trim() : "Hands-on check",
    intro: typeof r.intro === "string" ? r.intro.trim() : "",
    tasks,
  };
}

/** Headset job modules a lab step can stand in for (its scene_config.headsetModules). */
export function headsetModulesOf(sceneConfig: unknown): string[] {
  const raw = (sceneConfig as { headsetModules?: unknown } | null)?.headsetModules;
  return Array.isArray(raw) ? raw.filter((m): m is string => typeof m === "string" && m.length > 0) : [];
}

export interface HandsOnStatus {
  tasks: number;
  passed: number;
  /** Every task of the course's check is passed. */
  allPassed: boolean;
  /** First name of whoever marked the last task passed, when all are passed. */
  confirmedBy: string | null;
  /** When the last task was marked passed. */
  passedAt: string | null;
}

export interface LearnerEvidence {
  labsTotal: number;
  labsFinished: number;
  labsSkipped: number;
  /** Lab step id -> how it was done; missing when not done. */
  labResults: Map<string, LabResult | null>;
  /** Headset jobs the learner finished and an instructor confirmed. */
  headsetJobs: number;
  /** Null when the course has no hands-on check. */
  handsOn: HandsOnStatus | null;
}

const firstName = (full: string | null | undefined) => (full ?? "").trim().split(/\s+/)[0] || null;

/** Headset jobs finished and confirmed, per enrollment. */
export async function headsetJobCounts(db: AdminClient, enrollmentIds: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  if (!enrollmentIds.length) return out;
  for (let i = 0; i < enrollmentIds.length; i += 200) {
    const chunk = enrollmentIds.slice(i, i + 200);
    const { data, error } = await db
      .from("net_xr_turns")
      .select("enrollment_id")
      .in("enrollment_id", chunk)
      .eq("status", "confirmed")
      .eq("done", true)
      .limit(5000);
    if (error) return out; // no headset tables yet
    for (const r of (data ?? []) as { enrollment_id: string }[]) out.set(r.enrollment_id, (out.get(r.enrollment_id) ?? 0) + 1);
  }
  return out;
}

/** The hands-on check marks for some enrollments: enrollment -> task key -> mark. */
export async function handsOnMarks(
  db: AdminClient,
  enrollmentIds: string[]
): Promise<Map<string, Map<string, { passed: boolean; checkedBy: string | null; checkedAt: string }>>> {
  const out = new Map<string, Map<string, { passed: boolean; checkedBy: string | null; checkedAt: string }>>();
  if (!enrollmentIds.length) return out;
  for (let i = 0; i < enrollmentIds.length; i += 200) {
    const chunk = enrollmentIds.slice(i, i + 200);
    const { data, error } = await db
      .from("net_hands_on_checks")
      .select("enrollment_id, task_key, passed, checked_by, checked_at")
      .in("enrollment_id", chunk)
      .limit(5000);
    if (error) return out; // migration 031 not applied
    for (const r of (data ?? []) as {
      enrollment_id: string;
      task_key: string;
      passed: boolean;
      checked_by: string | null;
      checked_at: string;
    }[]) {
      const m = out.get(r.enrollment_id) ?? new Map();
      m.set(r.task_key, { passed: r.passed, checkedBy: r.checked_by, checkedAt: r.checked_at });
      out.set(r.enrollment_id, m);
    }
  }
  return out;
}

/** Whether every task is passed, and who marked the last one. Names are looked up by the caller. */
export function handsOnStatus(
  check: HandsOnCheck,
  marks: Map<string, { passed: boolean; checkedBy: string | null; checkedAt: string }> | undefined,
  nameOf: (memberId: string) => string | null
): HandsOnStatus {
  const passedMarks = check.tasks.map((t) => marks?.get(t.key)).filter((m) => m?.passed) as {
    passed: boolean;
    checkedBy: string | null;
    checkedAt: string;
  }[];
  const allPassed = passedMarks.length === check.tasks.length;
  const last = allPassed ? [...passedMarks].sort((a, b) => b.checkedAt.localeCompare(a.checkedAt))[0] : null;
  return {
    tasks: check.tasks.length,
    passed: passedMarks.length,
    allPassed,
    confirmedBy: last?.checkedBy ? nameOf(last.checkedBy) : null,
    passedAt: last?.checkedAt ?? null,
  };
}

/**
 * Everything above for one enrollment in one course. `completedItemIds` is
 * the enrollment's finished-steps list (a lab done before dates were kept
 * may have no completion row).
 */
export async function learnerEvidence(
  db: AdminClient,
  enrollmentId: string,
  courseId: string,
  completedItemIds: string[]
): Promise<LearnerEvidence> {
  const [{ data: items }, { data: course }, completions, jobs, marks] = await Promise.all([
    db.from("net_course_items").select("id").eq("course_id", courseId).eq("kind", "interactive"),
    db.from("net_courses").select("*").eq("id", courseId).maybeSingle(),
    (async () => {
      const first = await db.from("net_item_completions").select("item_id, lab_result").eq("enrollment_id", enrollmentId);
      if (!first.error) return (first.data ?? []) as { item_id: string; lab_result: string | null }[];
      if (!isMissing(first.error)) return [];
      const plain = await db.from("net_item_completions").select("item_id").eq("enrollment_id", enrollmentId);
      return ((plain.data ?? []) as { item_id: string }[]).map((r) => ({ item_id: r.item_id, lab_result: null }));
    })(),
    headsetJobCounts(db, [enrollmentId]),
    handsOnMarks(db, [enrollmentId]),
  ]);
  const labIds = ((items ?? []) as { id: string }[]).map((i) => i.id);
  const resultOf = new Map(completions.map((c) => [c.item_id, (c.lab_result as LabResult | null) ?? null]));
  const done = new Set(completedItemIds);
  const labResults = new Map<string, LabResult | null>();
  let finished = 0;
  let skipped = 0;
  for (const id of labIds) {
    if (!done.has(id) && !resultOf.has(id)) continue;
    const r = resultOf.get(id) ?? null;
    labResults.set(id, r);
    if (labCountsFinished(r)) finished += 1;
    else skipped += 1;
  }

  const check = handsOnCheckOf((course as { hands_on_check?: unknown } | null)?.hands_on_check);
  let handsOn: HandsOnStatus | null = null;
  if (check) {
    const mine = marks.get(enrollmentId);
    const checkerIds = [...new Set([...(mine?.values() ?? [])].map((m) => m.checkedBy).filter((x): x is string => !!x))];
    const { data: people } = checkerIds.length
      ? await db.from("members").select("id, full_name").in("id", checkerIds)
      : { data: [] as { id: string; full_name: string | null }[] };
    const names = new Map(((people ?? []) as { id: string; full_name: string | null }[]).map((p) => [p.id, firstName(p.full_name)]));
    handsOn = handsOnStatus(check, mine, (id) => names.get(id) ?? null);
  }

  return {
    labsTotal: labIds.length,
    labsFinished: finished,
    labsSkipped: skipped,
    labResults,
    headsetJobs: jobs.get(enrollmentId) ?? 0,
    handsOn,
  };
}
