// Shape of a Forever Forward signature course in the seed content.
// Every chapter and step carries a stable `key`, so re-running the seed with
// --sync updates the course in place without touching members' progress.
//
// Everything added for round three (objectives, hours, guide, glossary,
// alignment, version, post-test) is optional: a course that doesn't have it
// yet seeds exactly as before.

import type { SeedQuestion } from "./lessons";

export type SigItem =
  | { key: string; kind: "segment"; role: "open" | "return"; title: string; body: string; imageUrl?: string }
  | { key: string; kind: "lesson"; lessonKey: string }
  | {
      key: string;
      kind: "interactive";
      title: string;
      body: string;
      scene: string;
      config?: Record<string, unknown>;
      /**
       * Proving Ground headset jobs (XR_SCENARIOS module names in
       * lib/network/xr.ts) that can stand in for this lab in a class with
       * headsets: a confirmed job for the learner counts this step as done.
       */
      headsetModules?: string[];
    }
  | {
      key: string;
      kind: "reflection";
      title: string;
      prompt: string;
      /**
       * A one-tap reflection: the learner picks one of these (in their own
       * voice, 2 to 4 short options) and can add a line if they want. Leave
       * out for a written journal entry. Saved in the step's scene_config.
       */
      quick?: string[];
    }
  | {
      key: string;
      kind: "action";
      title: string;
      body: string;
      checklist: string[];
      /**
       * One short question the learner answers to show they did it (for
       * example "What did your phone say your storage was?"). A mission is
       * done with at least one item ticked or this answered.
       */
      proofPrompt?: string;
      /** A mission meant to be done with your child or another family member. */
      together?: boolean;
    }
  | { key: string; kind: "sponsor"; slot: number };

/**
 * One thing a learner can do after a chapter. `key` is "<chapterKey>.<n>"
 * (for example "connected.2") and never changes once it is in use: test
 * questions and saved scores point at it. `standards` are codes from
 * standards.ts, written "<framework>:<code>" (for example "techplus:2.0").
 */
export interface SigObjective {
  key: string;
  text: string;
  standards?: string[];
}

/** One row of a session plan: how long, what happens, which steps it uses. */
export interface SigGuidePlanRow {
  minutes: number;
  label: string;
  /** Keys of the steps (SigItem.key) this part of the session runs. */
  stepKeys?: string[];
  how?: string;
}

/** The facilitator guide for one chapter. */
export interface SigGuide {
  materials?: string[];
  /** A 60 minute session. */
  plan60?: SigGuidePlanRow[];
  /** A 90 minute session. */
  plan90?: SigGuidePlanRow[];
  talkingPoints?: string[];
  discussion?: string[];
  /** What to ask after a step, and what a good answer sounds like. */
  debriefs?: { stepKey: string; ask: string[]; lookFor: string }[];
  /** For each lab: the usual wrong moves, and what to say when you see one. */
  labCoaching?: { stepKey: string; commonMistakes: { mistake: string; say: string }[] }[];
  /** Topics to handle with care in this chapter. */
  sensitive?: string[];
  followUp?: string;
  notes?: string;
  /** A printable handout. */
  worksheet?: {
    title: string;
    intro?: string;
    prompts: { kind: "write" | "check" | "draw" | "match"; text: string; lines?: number; items?: string[]; answer?: string }[];
  };
}

/** What a course lines up with. Wording rule: "aligned to", never "approved by". */
export interface SigAlignment {
  /** An outside credential the course introduces, and an honest note about how far it goes. */
  credential?: { name: string; note: string };
  /** Framework ids from standards.ts that this course maps to. */
  frameworks: string[];
  logicModel?: { inputs: string[]; activities: string[]; outputs: string[]; outcomes: string[] };
}

export interface SigGlossaryEntry {
  term: string;
  meaning: string;
}

export interface SigChangelogEntry {
  version: string;
  /** YYYY-MM-DD */
  date: string;
  note: string;
}

export interface SigChapter {
  key: string;
  title: string;
  summary: string;
  coverImageUrl?: string;
  facilitatorNotes?: string;
  /** The sponsor slot (1-4) whose sponsor presents this chapter and themes its scenes. */
  sponsorSlot?: number;
  /** True once a chapter has been rewritten in the signature format. */
  finished?: boolean;
  /** What a learner can do after this chapter. */
  objectives?: SigObjective[];
  /** Time on task when taken self-paced, in minutes. */
  contactMinutes?: number;
  /** Length of one instructor-led session of this chapter, in minutes. */
  ledMinutes?: number;
  guide?: SigGuide;
  /** Terms this chapter introduces. Saved inside the chapter's guide, as `guide.glossary`. */
  glossary?: SigGlossaryEntry[];
  items: SigItem[];
}

export interface SigCourse {
  slug: string;
  title: string;
  tagline: string;
  summary: string;
  audience: string;
  est_minutes: number;
  stage_theme: "ember" | "orbit";
  plan_title: string;
  cover_image_url: string;
  game_mode: boolean;
  next_step_label: string;
  next_step_url: string;
  chapters: SigChapter[];
  pretest: SeedQuestion[];
  /** A second form covering the same objectives. Without one, the pre-test is reused as the post-test. */
  posttest?: SeedQuestion[];
  final: SeedQuestion[];
  alignment?: SigAlignment;
  /** For example "1.0". Shown on the syllabus and stamped on each class when it starts. */
  version?: string;
  /** Newest first. */
  changelog?: SigChangelogEntry[];
  /**
   * A short live check in the last session: the instructor watches each
   * learner do these tasks and marks them passed or not yet. Recorded in
   * outcomes and shown on the certificate when passed.
   */
  handsOnCheck?: { title: string; intro: string; tasks: { key: string; text: string }[] };
  /** Let anyone read the syllabus without signing in. Left as it is in the database when not set. */
  publicSyllabus?: boolean;
  /**
   * Seed it as a draft course: it isn't listed in the network's course
   * directory until staff publish it. Only applies when the seed first
   * creates the course; after that, staff decide in the app.
   */
  draft?: boolean;
}

/** One lesson's loop: the course talks, you see it, you learn it, it comes back to you. */
export function loop(
  key: string,
  parts: {
    open: { title: string; body: string };
    see?: { title: string; body: string; scene: string; config?: Record<string, unknown> };
    /** The library lesson. Leave out for a loop that teaches through the lab and the course's own words. */
    lesson?: string;
    back?: { title: string; body: string };
    reflect?: { title: string; prompt: string; quick?: string[] };
  }
): SigItem[] {
  const items: SigItem[] = [{ key: `${key}-open`, kind: "segment", role: "open", ...parts.open }];
  if (parts.see) items.push({ key: `${key}-see`, kind: "interactive", ...parts.see });
  if (parts.lesson) items.push({ key: `${key}-lesson`, kind: "lesson", lessonKey: parts.lesson });
  if (parts.back) items.push({ key: `${key}-back`, kind: "segment", role: "return", ...parts.back });
  if (parts.reflect) items.push({ key: `${key}-reflect`, kind: "reflection", ...parts.reflect });
  return items;
}
