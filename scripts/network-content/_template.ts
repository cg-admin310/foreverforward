// Starter for a new Forever Forward signature course. Copy this file to
// `scripts/network-content/<your-course>.ts`, rename the export, fill it in,
// add it to COURSES in `scripts/seed-network.ts`, and follow
// docs/NEW_COURSE.md. Nothing imports this file, so it never seeds.
//
// Rules that the content check (`npm run check:content`) enforces for the
// flagship courses, and that every new course should meet:
// - 2 to 4 measurable objectives per chapter, keys "<chapterKey>.<n>",
//   tagged with codes from lib/network/standards.ts that genuinely match.
// - contactMinutes (self-paced) and ledMinutes (60 or 90) on every chapter;
//   est_minutes on the course equals the chapters' sum.
// - A facilitator guide per chapter: 60 and 90-minute plans that add up,
//   talking points, discussion questions, a debrief for every scene,
//   sensitive notes, follow-up, and a printable worksheet.
// - Pre-test and post-test: 12 questions each, different questions, the same
//   objectives in the same order. Final: 16 to 20, every objective at least once.
// - Every key (chapter, step, question) is a database id. Never rename one.

import type { SeedQuestion } from "./lessons";
import { loop, type SigCourse } from "./signature";

type Q = SeedQuestion & { key: string; objective: string };

const PRETEST: Q[] = [
  {
    key: "q1",
    objective: "first.1",
    prompt: "A situation from your learner's life, then a question about what's happening or what they'd do.",
    options: ["A plausible answer", "The right answer", "Another plausible answer", "A tempting wrong answer"],
    correct_index: 1,
    explanation: "Why the right answer is right. Why the most tempting wrong answer is wrong.",
  },
];
const POSTTEST: Q[] = [
  // Same objectives as PRETEST, in the same order, with different questions.
];
const FINAL: Q[] = [
  // At least one question per objective.
];

export const NEW_COURSE: SigCourse = {
  slug: "new-course",
  title: "Course title",
  tagline: "Short promise in a few words.",
  summary: "One or two sentences on what someone gets from this course.",
  audience: "Who it's for",
  est_minutes: 0,
  stage_theme: "ember",
  plan_title: "My Plan",
  cover_image_url: "/images/programs/ff-orientation.jpg",
  game_mode: false,
  next_step_label: "What to do next",
  next_step_url: "/programs",
  version: "1.0",
  changelog: [{ version: "1.0", date: "YYYY-MM-DD", note: "First version." }],
  publicSyllabus: false,
  alignment: {
    credential: { name: "CompTIA Tech+", note: "Introduces some Tech+ exam areas. It is not exam preparation on its own." },
    frameworks: ["techplus", "cacte"],
  },
  pretest: PRETEST,
  posttest: POSTTEST,
  final: FINAL,
  chapters: [
    {
      key: "first",
      title: "Chapter title",
      summary: "What this chapter is about, in one sentence.",
      finished: true,
      contactMinutes: 30,
      ledMinutes: 60,
      objectives: [
        { key: "first.1", text: "Explain …", standards: ["techplus:1.1"] },
        { key: "first.2", text: "Set up …", standards: [] },
      ],
      guide: {
        materials: ["A screen or projector", "Learner devices, or printed worksheets"],
        plan60: [
          { minutes: 10, label: "Open", stepKeys: ["first-open"], how: "Read the opening together on the big screen." },
          { minutes: 35, label: "Lab and lesson", stepKeys: ["first-see", "first-lesson"], how: "Pairs run the lab, then take the lesson on their own." },
          { minutes: 15, label: "Talk and mission", how: "Discussion, then read the mission out loud." },
        ],
        plan90: [
          { minutes: 15, label: "Open", stepKeys: ["first-open"] },
          { minutes: 50, label: "Lab and lesson", stepKeys: ["first-see", "first-lesson"] },
          { minutes: 25, label: "Talk and mission" },
        ],
        talkingPoints: ["…", "…", "…"],
        discussion: ["…", "…", "…"],
        debriefs: [{ stepKey: "first-see", ask: ["What did you see?", "Why did it happen?", "Where have you seen this?"], lookFor: "…" }],
        sensitive: ["Journals are private. Never ask anyone to share what they wrote."],
        followUp: "Open next session by asking who did the mission.",
        worksheet: {
          title: "Chapter title",
          intro: "Use this if you don't have a device today.",
          prompts: [
            { kind: "write", text: "…", lines: 3 },
            { kind: "check", text: "…", items: ["…", "…"] },
            { kind: "draw", text: "…" },
            { kind: "match", text: "…", items: ["term = meaning", "term = meaning"] },
          ],
        },
      },
      items: [
        ...loop("first", {
          open: { title: "Opening title", body: "The course talks to the learner about their life." },
          see: { title: "Lab title", body: "What to do in the lab.", scene: "network-map" },
          lesson: "home-gets-online",
          back: { title: "Return title", body: "What this means for them, and where it can lead." },
          reflect: { title: "Reflection title", prompt: "One question they answer in their private journal." },
        }),
        {
          key: "first-mission",
          kind: "action",
          title: "Mission title",
          body: "Something to do at home this week.",
          checklist: ["Step one", "Step two"],
        },
      ],
    },
  ],
};
