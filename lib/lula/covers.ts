// Course covers, drawn for LULA with the twelve teens from the player picker.
// The originals and how they were cut are in Design/LULA_Courses_01.

const at = (id: string) => `/images/lula/courses/${id}.webp`;
export const courseCover = (id: string) => at(id);
export const QUESTION_ART = at("question");

/** Each path borrows the cover that fits it best. */
const PATH_ART: Record<string, string> = {
  "m-math": "chance-risk",
  "m-words": "who-wants-what",
  "m-science": "stopping-power",
  "m-talk": "talk-your-way-in",
  "m-mind": "run-your-brain",
  "h-math": "paycheck",
  "h-words": "argue-data",
  "h-science": "family-code",
  "h-talk": "talk-your-way-in",
  "h-mind": "good-call",
};
export const pathCover = (id: string) => at(PATH_ART[id] ?? "question");
