import "server-only";
// A draft plan for one tutoring session. The tutor edits it and decides.

import { z } from "zod";
import { ask, READERS } from "@/lib/lula/course-maker";
import type { School } from "@/lib/lula/school";

const Shape = z.object({
  aim: z.string(),
  warm_up: z.string(),
  work: z.array(z.object({ minutes: z.number().int(), what: z.string() })),
  practice: z.array(z.object({ ask: z.string(), answer: z.string() })),
  last_check: z.object({ ask: z.string(), answer: z.string() }),
});
export type SessionPlan = z.infer<typeof Shape>;

export async function planLesson(r: { subject: string; minutes: number; voice: string; students: { grade: string; school: School; goal: string; missed: string[]; recent: string[] }[] }): Promise<SessionPlan> {
  return ask(
    Shape,
    `Plan one ${r.minutes}-minute tutoring session in ${r.subject} for ${r.students.length === 1 ? "one kid" : `a group of ${r.students.length} kids`}. The tutor will read it, change it and run it.

${r.students.map((s, i) => `<student number="${i + 1}">\nGrade: ${s.grade}\nGoal the tutor set: ${s.goal || "None yet"}\nHow the last sessions went, newest first: ${s.recent.join(", ") || "This is the first one"}\nQuestions they got wrong on a check:\n${s.missed.map((m) => `- ${m}`).join("\n") || "None on record"}\n</student>`).join("\n")}
<how_the_tutor_teaches>${r.voice || "Not described"}</how_the_tutor_teaches>

${READERS[r.students[0].school]}

The aim is one sentence: what the kid can do by the end. The warm-up is something they can already win at. The work is two to four steps the tutor does with them, with minutes that fit inside the session, starting from what they got wrong. Then four practice questions that go from easier to harder, with answers, and one last question that shows whether it stuck. Say what to do, in plain words the tutor can use out loud.`,
    8000
  );
}
