"use server";

// Staff review of lesson-engine versions (net_lesson_variants) and how much
// the engine is used. Staff can read any version, block it so it's never
// served again, or delete it so the next request writes a fresh one.
// Private versions (a member's own typed-in topic) are shown, but never who
// they belong to.

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeStaff, NOT_ALLOWED } from "@/lib/network/access";
import { lensLabel, styleLabel } from "@/lib/network/constants";
import type { ActionResult } from "@/lib/network/types";

const PAGE_SIZE = 50;
const REVIEW_PATH = "/learning-network/versions";

export interface VersionRow {
  id: string;
  lessonId: string;
  lessonTitle: string;
  styleLabel: string;
  lensLabel: string;
  isPrivate: boolean;
  source: "ai" | "authored";
  blocked: boolean;
  createdAt: string;
}

export interface LessonRewriteCount {
  lessonId: string;
  title: string;
  rewrites: number;
}

export interface VersionsOverview {
  versions: VersionRow[];
  page: number;
  hasMore: boolean;
  /** Engine requests across the network in the last 24 hours. */
  requestsToday: number;
  /** Of those, how many called the model (the rest came from the cache). */
  rewritesToday: number;
  /** Lessons rewritten most often by the model in the last 7 days. */
  topLessons: LessonRewriteCount[];
}

interface VariantDbRow {
  id: string;
  lesson_id: string;
  style: string;
  lens: string;
  lens_label: string | null;
  owner_member_id: string | null;
  source: "ai" | "authored";
  blocked: boolean;
  created_at: string;
  lesson: { title: string } | { title: string }[] | null;
}

function lessonTitleOf(row: VariantDbRow): string {
  const lesson = Array.isArray(row.lesson) ? row.lesson[0] : row.lesson;
  return lesson?.title ?? "Deleted lesson";
}

function toRow(row: VariantDbRow): VersionRow {
  return {
    id: row.id,
    lessonId: row.lesson_id,
    lessonTitle: lessonTitleOf(row),
    styleLabel: styleLabel(row.style),
    lensLabel: lensLabel(row.lens, row.lens_label),
    isPrivate: !!row.owner_member_id,
    source: row.source,
    blocked: row.blocked === true,
    createdAt: row.created_at,
  };
}

const VARIANT_COLUMNS =
  "id, lesson_id, style, lens, lens_label, owner_member_id, source, blocked, created_at, lesson:net_lessons(title)";

export async function getVersionsOverview(page = 1): Promise<ActionResult<VersionsOverview>> {
  if (!(await authorizeStaff())) return NOT_ALLOWED;
  const db = createAdminClient();
  const current = Number.isFinite(page) && page >= 1 ? Math.floor(page) : 1;
  const from = (current - 1) * PAGE_SIZE;
  const now = Date.now();
  const dayAgo = new Date(now - 24 * 60 * 60 * 1000).toISOString();
  const weekAgo = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();

  const [versionsRes, requestsRes, rewritesRes, weekRes] = await Promise.all([
    db
      .from("net_lesson_variants")
      .select(VARIANT_COLUMNS)
      .order("created_at", { ascending: false })
      // One extra row tells us whether there's a next page.
      .range(from, from + PAGE_SIZE),
    db.from("net_engine_usage").select("id", { count: "exact", head: true }).gte("created_at", dayAgo),
    db
      .from("net_engine_usage")
      .select("id", { count: "exact", head: true })
      .eq("cached", false)
      .gte("created_at", dayAgo),
    db
      .from("net_engine_usage")
      .select("lesson_id")
      .eq("cached", false)
      .gte("created_at", weekAgo)
      .not("lesson_id", "is", null)
      .limit(10000),
  ]);
  if (versionsRes.error) return { success: false, error: "Could not load lesson versions." };

  const rows = (versionsRes.data ?? []) as VariantDbRow[];
  const hasMore = rows.length > PAGE_SIZE;

  const counts = new Map<string, number>();
  for (const r of (weekRes.data ?? []) as { lesson_id: string }[]) {
    counts.set(r.lesson_id, (counts.get(r.lesson_id) ?? 0) + 1);
  }
  const top = [...counts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const titles = new Map<string, string>();
  if (top.length) {
    const { data: lessons } = await db
      .from("net_lessons")
      .select("id, title")
      .in(
        "id",
        top.map(([id]) => id)
      );
    for (const l of (lessons ?? []) as { id: string; title: string }[]) titles.set(l.id, l.title);
  }

  return {
    success: true,
    data: {
      versions: rows.slice(0, PAGE_SIZE).map(toRow),
      page: current,
      hasMore,
      requestsToday: requestsRes.count ?? 0,
      rewritesToday: rewritesRes.count ?? 0,
      topLessons: top.map(([lessonId, rewrites]) => ({
        lessonId,
        title: titles.get(lessonId) ?? "Deleted lesson",
        rewrites,
      })),
    },
  };
}

export async function getVersionText(id: string): Promise<ActionResult<{ body: string }>> {
  if (!(await authorizeStaff())) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data } = await db.from("net_lesson_variants").select("body").eq("id", id).maybeSingle();
  if (!data) return { success: false, error: "That version no longer exists." };
  return { success: true, data: { body: data.body as string } };
}

export async function setVersionBlocked(id: string, blocked: boolean): Promise<ActionResult> {
  if (!(await authorizeStaff())) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data, error } = await db
    .from("net_lesson_variants")
    .update({ blocked })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return { success: false, error: "Could not update that version." };
  if (!data) return { success: false, error: "That version no longer exists." };
  revalidatePath(REVIEW_PATH);
  return { success: true };
}

export async function deleteVersion(id: string): Promise<ActionResult> {
  if (!(await authorizeStaff())) return NOT_ALLOWED;
  const db = createAdminClient();
  const { error } = await db.from("net_lesson_variants").delete().eq("id", id);
  if (error) return { success: false, error: "Could not delete that version." };
  revalidatePath(REVIEW_PATH);
  return { success: true };
}
