// "That table, column or function isn't there yet": a migration that hasn't
// been applied in the Supabase dashboard. Code that reads or writes something
// a newer migration adds checks for this and falls back to the old shape.
// (lib/actions/network/learning.ts keeps its own copy of the same check.)

/** PostgREST and Postgres codes for "that function / table / column isn't there". */
const MISSING_CODES = new Set(["PGRST202", "PGRST204", "42883", "42P01", "42703"]);

export function isMissing(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code && MISSING_CODES.has(error.code)) return true;
  return /schema cache|does not exist/i.test(error.message ?? "");
}
