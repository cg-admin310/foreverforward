"use server";

// The learner error log (net_client_errors, migration 022): the browser tells
// us when a save fails, a lesson doesn't load or an interactive crashes, and
// staff read it at /learning-network/errors. Types live in
// lib/network/client-errors.ts; this file exports async functions only.

import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeStaff, getViewer, NOT_ALLOWED } from "@/lib/network/access";
import {
  CLIENT_ERROR_KINDS,
  type ClientErrorInput,
  type ClientErrorKind,
  type ClientErrorRow,
  type ClientErrorSummary,
} from "@/lib/network/client-errors";
import type { ActionResult } from "@/lib/network/types";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_PER_MINUTE = 20;
const LIST_LIMIT = 200;
const SUMMARY_DAYS = 7;
const PAGE = 1000; // Supabase's default row cap per request.
const MAX_PAGES = 10;

const TEST_STEP_LABEL: Record<string, string> = {
  pretest: "Pre-test",
  final: "Final exam",
  posttest: "Post-test",
};

function clean(value: unknown, max: number): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim().slice(0, max);
  return text || null;
}

function uuidOrNull(value: unknown): string | null {
  return typeof value === "string" && UUID.test(value) ? value : null;
}

function kindOf(value: unknown): ClientErrorKind {
  return (CLIENT_ERROR_KINDS as readonly unknown[]).includes(value) ? (value as ClientErrorKind) : "other";
}

/** First name and last initial, like the leaderboard: some members are minors. */
function shortName(full: string | null | undefined): string | null {
  const parts = (full ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return null;
  return parts.length > 1 ? `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.` : parts[0];
}

/**
 * Logs one failure from a member's browser. Never throws and never reports a
 * failure of its own: a broken error log must not break the course. Works
 * (as a no-op) before migration 022 is applied.
 */
export async function reportClientError(input: ClientErrorInput): Promise<ActionResult> {
  try {
    const viewer = await getViewer();
    // Strangers are told nothing either way.
    if (!viewer) return { success: true };
    const raw = (input && typeof input === "object" ? input : {}) as Partial<Record<keyof ClientErrorInput, unknown>>;
    const db = createAdminClient();
    const memberId = viewer.member.id;

    // A page stuck in a retry loop shouldn't fill the table.
    const minuteAgo = new Date(Date.now() - 60 * 1000).toISOString();
    const { count, error: countError } = await db
      .from("net_client_errors")
      .select("id", { count: "exact", head: true })
      .eq("member_id", memberId)
      .gte("created_at", minuteAgo);
    // The table isn't there yet (022 not applied), or it can't be read.
    if (countError) return { success: true };
    if ((count ?? 0) >= MAX_PER_MINUTE) return { success: true };

    // An insert error is swallowed on purpose.
    await db.from("net_client_errors").insert({
      member_id: memberId,
      org_id: uuidOrNull(raw.orgId),
      enrollment_id: uuidOrNull(raw.enrollmentId),
      kind: kindOf(raw.kind),
      step_key: clean(raw.stepKey, 200),
      message: clean(raw.message, 500) ?? "No message",
      device: clean(raw.device, 200),
      path: clean(raw.path, 200),
    });
  } catch {
    // Nothing to do: the learner has already been told what happened.
  }
  return { success: true };
}

interface ErrorDbRow {
  id: string;
  member_id: string | null;
  org_id: string | null;
  kind: string;
  step_key: string | null;
  message: string;
  device: string | null;
  path: string | null;
  created_at: string;
}

/** The latest failures, and what failed most in the last 7 days. Staff only. */
export async function listClientErrors(): Promise<ActionResult<ClientErrorSummary>> {
  if (!(await authorizeStaff())) return NOT_ALLOWED;
  const db = createAdminClient();
  const since = new Date(Date.now() - SUMMARY_DAYS * 24 * 60 * 60 * 1000).toISOString();

  const { data, error } = await db
    .from("net_client_errors")
    .select("id, member_id, org_id, kind, step_key, message, device, path, created_at")
    .order("created_at", { ascending: false })
    .limit(LIST_LIMIT);
  if (error) {
    return {
      success: false,
      error: "The error log couldn't be loaded. If migration 022 hasn't been applied yet, apply it first.",
    };
  }
  const rows = (data ?? []) as ErrorDbRow[];

  // Counts by kind: exact, however many rows there are.
  const kindCounts = await Promise.all(
    CLIENT_ERROR_KINDS.map(async (kind) => {
      const { count } = await db
        .from("net_client_errors")
        .select("id", { count: "exact", head: true })
        .eq("kind", kind)
        .gte("created_at", since);
      return { kind, count: count ?? 0 };
    })
  );

  // Counts by step: read a page at a time and tallied here.
  const stepCounts = new Map<string, number>();
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const { data: chunk, error: chunkError } = await db
      .from("net_client_errors")
      .select("step_key")
      .gte("created_at", since)
      .not("step_key", "is", null)
      .order("created_at", { ascending: false })
      .order("id")
      .range(page * PAGE, page * PAGE + PAGE - 1);
    if (chunkError) break;
    const list = (chunk ?? []) as { step_key: string }[];
    for (const r of list) stepCounts.set(r.step_key, (stepCounts.get(r.step_key) ?? 0) + 1);
    if (list.length < PAGE) break;
  }
  const topSteps = [...stepCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12);

  // Names for what the rows point at.
  const memberIds = [...new Set(rows.map((r) => r.member_id).filter((id): id is string => !!id))];
  const orgIds = [...new Set(rows.map((r) => r.org_id).filter((id): id is string => !!id))];
  const stepIds = [
    ...new Set(
      [...rows.map((r) => r.step_key), ...topSteps.map(([key]) => key)].filter(
        (key): key is string => !!key && UUID.test(key)
      )
    ),
  ];
  const [membersRes, orgsRes, itemsRes] = await Promise.all([
    memberIds.length ? db.from("members").select("id, full_name").in("id", memberIds) : Promise.resolve({ data: [] }),
    orgIds.length ? db.from("net_orgs").select("id, name").in("id", orgIds) : Promise.resolve({ data: [] }),
    stepIds.length
      ? db.from("net_course_items").select("id, title, kind, course_id").in("id", stepIds)
      : Promise.resolve({ data: [] }),
  ]);
  const memberName = new Map(
    ((membersRes.data ?? []) as { id: string; full_name: string | null }[]).map((m) => [m.id, shortName(m.full_name)])
  );
  const orgName = new Map(((orgsRes.data ?? []) as { id: string; name: string }[]).map((o) => [o.id, o.name]));
  const items = (itemsRes.data ?? []) as { id: string; title: string | null; kind: string; course_id: string }[];
  const courseIds = [...new Set(items.map((i) => i.course_id))];
  const { data: courses } = courseIds.length
    ? await db.from("net_courses").select("id, title").in("id", courseIds)
    : { data: [] };
  const courseTitle = new Map(((courses ?? []) as { id: string; title: string }[]).map((c) => [c.id, c.title]));
  const itemLabel = new Map(
    items.map((i) => [i.id, [courseTitle.get(i.course_id), i.title || i.kind].filter(Boolean).join(": ")])
  );
  const labelOf = (key: string | null): string | null => {
    if (!key) return null;
    if (TEST_STEP_LABEL[key]) return TEST_STEP_LABEL[key];
    if (key.startsWith("scene:")) return `Interactive: ${key.slice(6)}`;
    return itemLabel.get(key) ?? null;
  };

  const out: ClientErrorRow[] = rows.map((r) => ({
    id: r.id,
    kind: kindOf(r.kind),
    stepKey: r.step_key,
    stepLabel: labelOf(r.step_key),
    message: r.message,
    device: r.device,
    path: r.path,
    createdAt: r.created_at,
    memberName: r.member_id ? memberName.get(r.member_id) ?? null : null,
    orgName: r.org_id ? orgName.get(r.org_id) ?? null : null,
  }));

  return {
    success: true,
    data: {
      rows: out,
      days: SUMMARY_DAYS,
      byKind: kindCounts,
      byStep: topSteps.map(([stepKey, count]) => ({ stepKey, stepLabel: labelOf(stepKey), count })),
    },
  };
}
