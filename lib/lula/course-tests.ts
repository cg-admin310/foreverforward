import "server-only";
// Every Lula course is measured the same way: a check before the first lesson
// and a matching one after the last. Kids can't open one without both.

import type { AdminClient } from "@/lib/supabase/admin";

export const FEWEST = 4;
export function testsProblem(before: number, after: number): string | null {
  if (before < FEWEST || after < FEWEST) return `Kids can't take it until it has a check before and a check after, with at least ${FEWEST} questions each. You can have AI write them from your lessons.`;
  if (before !== after) return "The check before and the check after need the same number of questions, so the scores can be compared.";
  return null;
}
export async function testsReady(db: AdminClient, courseId: string): Promise<string | null> {
  const { data } = await db.from("net_questions").select("kind").eq("course_id", courseId).in("kind", ["pretest", "posttest"]);
  const n = (k: string) => (data ?? []).filter((q) => q.kind === k).length;
  return testsProblem(n("pretest"), n("posttest"));
}
