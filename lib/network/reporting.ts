// Helpers for Learning Network reports: the roster CSV an org admin downloads
// (app/api/network/report/[offeringId]/route.ts) and the staff outcomes page
// (lib/actions/network/outcomes.ts). Server only.

type Page = PromiseLike<{ data: unknown; error: { message: string } | null }>;

const PAGE_SIZE = 1000; // Supabase's default row cap per request.
const ID_CHUNK = 150; // Keeps `.in(...)` filters well under URL length limits.

/**
 * Reads every row of a query, a page at a time. The query must have a stable
 * order (end it with `.order("id")`) so pages don't overlap.
 */
export async function fetchAll<T>(page: (from: number, to: number) => Page): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await page(from, from + PAGE_SIZE - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as T[];
    out.push(...rows);
    if (rows.length < PAGE_SIZE) return out;
  }
}

/** Like fetchAll, for a query filtered to a (possibly long) list of ids. */
export async function fetchIn<T>(
  ids: string[],
  page: (chunk: string[], from: number, to: number) => Page
): Promise<T[]> {
  const unique = [...new Set(ids)];
  const out: T[] = [];
  for (let i = 0; i < unique.length; i += ID_CHUNK) {
    const chunk = unique.slice(i, i + ID_CHUNK);
    out.push(...(await fetchAll<T>((from, to) => page(chunk, from, to))));
  }
  return out;
}

/** Percent of questions right, or null when a test had no questions. */
export function testPercent(a: { score: number; total: number }): number | null {
  return a.total > 0 ? (a.score / a.total) * 100 : null;
}

/** "2026-11-30" (UTC, like certificates), or "" when there's no date. */
export function isoDay(iso: string | null | undefined): string {
  return iso ? new Date(iso).toISOString().slice(0, 10) : "";
}

/* --------------------------------------------------------------------------
 * CSV
 * ------------------------------------------------------------------------ */

export type CsvCell = string | number | null | undefined;

function csvCell(value: CsvCell): string {
  if (value === null || value === undefined) return "";
  if (typeof value === "number") return Number.isFinite(value) ? String(value) : "";
  // Spreadsheet apps run cells that start with these as formulas, and names
  // are typed by members, so neutralize them.
  const text = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/** A CSV file as text: UTF-8 with a byte order mark so Excel reads accents right, CRLF line ends. */
export function csvDocument(header: string[], rows: CsvCell[][]): string {
  return "﻿" + [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n") + "\r\n";
}
