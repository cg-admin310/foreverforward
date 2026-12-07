// The game layer for Forever Forward signature courses, as plain data so the
// server (which awards points) and the player (which shows them) agree.
//
// Tech Ready Youth turns it on (`game_mode`): points for every step, levels,
// a badge and a machine part for every chapter, boss challenges and a
// leaderboard inside one class. Points are awarded on the server and only
// once per reason, so they can't be farmed by repeating a step.
//
// The Father Forward Project has no points. It has a career ladder instead,
// which lights up rung by rung as chapters are finished.

/** Points for each kind of moment. */
// Weighted toward doing: a finished lab with its three results (30 + 3 x 10)
// is worth more than any reading step. A journal entry earns `quick` for a
// one-tap answer or a short note, and `reflection` for real writing.
export const XP = {
  segment: 5,
  lesson: 25,
  interactive: 30,
  reflection: 20,
  quick: 5,
  action: 40,
  sponsor: 0,
  pretest: 10,
  quizPass: 15,
  quizPerfect: 10,
  final: 75,
  task: 10,
  boss: 100,
  bossFast: 50,
  chapter: 50,
} as const;

/** Scene tasks that can earn points, per scene step. */
export const MAX_TASKS_PER_SCENE = 8;
/** Finish a boss challenge faster than this (seconds) for the speed bonus. */
export const BOSS_PAR_SECONDS = 90;

// One level per chapter of Tech Ready Youth, the last in chapter 6 ("The
// maker"). Each sits just under what a learner earns by the end of that
// chapter after skipping half the lab checklists and tapping every journal
// entry, so everyone levels up as a chapter ends and nobody gets two in one.
// (Doing everything well reaches each a little earlier in the same chapter.)
export const LEVELS: { at: number; title: string }[] = [
  { at: 0, title: "Starter" },
  { at: 120, title: "Tinkerer" },
  { at: 500, title: "Builder" },
  { at: 1000, title: "Maker" },
  { at: 1450, title: "Engineer" },
  { at: 1900, title: "Architect" },
  { at: 2450, title: "Future builder" },
];

export interface LevelInfo {
  level: number;
  title: string;
  at: number;
  next: number | null;
  /** 0..1 of the way to the next level. */
  progress: number;
}

export function levelFor(xp: number): LevelInfo {
  let i = 0;
  while (i + 1 < LEVELS.length && xp >= LEVELS[i + 1].at) i++;
  const at = LEVELS[i].at;
  const next = LEVELS[i + 1]?.at ?? null;
  return {
    level: i + 1,
    title: LEVELS[i].title,
    at,
    next,
    progress: next ? Math.min(1, (xp - at) / (next - at)) : 1,
  };
}

/** The machine a Tech Ready Youth member builds, one part per chapter. */
export const MACHINE_PARTS: { id: MachinePart; label: string }[] = [
  { id: "core", label: "Power core" },
  { id: "chassis", label: "Chassis and processor" },
  { id: "dish", label: "Signal dish" },
  { id: "vault", label: "Vault" },
  { id: "mind", label: "AI mind" },
  { id: "arm", label: "Maker arm" },
  { id: "thrusters", label: "Launch thrusters" },
];
export type MachinePart = "core" | "chassis" | "dish" | "vault" | "mind" | "arm" | "thrusters";

export function partForChapter(index: number): { id: MachinePart; label: string } {
  return MACHINE_PARTS[Math.min(index, MACHINE_PARTS.length - 1)];
}

/**
 * Career ladders, keyed by course slug. Each rung lights when the chapter
 * with that key is finished, one rung per chapter, in chapter order. Wording follows what the Forever Forward site
 * says about the path: help desk to network to systems engineer.
 */
export const CAREER_LADDERS: Record<string, { chapterKey: string; title: string; does: string }[]> = {
  "father-forward-project": [
    { chapterKey: "start", title: "Know the work", does: "You know what the jobs are, how the ladder goes and why you're climbing it." },
    { chapterKey: "tools", title: "Help desk", does: "The first call when something won't work. You find what's wrong and fix it, or pass it up." },
    { chapterKey: "connected", title: "Network technician", does: "Keeps the connections running: routers, switches, Wi-Fi and every cable in between." },
    { chapterKey: "protect", title: "Security and data center", does: "Protects systems and the buildings full of servers that run the cloud." },
    { chapterKey: "lead", title: "Systems engineer", does: "Designs and runs whole systems, and leads the people who keep them going." },
    { chapterKey: "path", title: "Your path forward", does: "A plan for your next 90 days, and the next class or training that fits it." },
  ],
};

export interface ChapterProgress {
  id: string;
  title: string;
  done: boolean;
  /** Tech Ready Youth: the machine part this chapter unlocks. */
  part: { id: MachinePart; label: string } | null;
}

export interface LeaderRow {
  name: string;
  xp: number;
  you: boolean;
  rank: number;
}

/**
 * One chapter's timed challenge (a scene with `challenge: true`) and how it
 * went, read from the `boss:` and `boss-fast:` points on record.
 */
export interface ChallengeProgress {
  /** The challenge's scene step. */
  itemId: string;
  /** The chapter it ends: its machine part is the one that glows. */
  chapterId: string;
  cleared: boolean;
  /** Cleared under par on the first clear: the speed bonus. */
  fast: boolean;
}

export interface GameState {
  xp: number;
  level: LevelInfo;
  chapters: ChapterProgress[];
  /** Every timed challenge in the course, in course order. */
  challenges: ChallengeProgress[];
}

/** How a machine part glows: its chapter's challenge cleared, or cleared with the speed bonus. */
export type PartGlow = "cleared" | "fast";

/**
 * Which machine parts glow. A part glows once every challenge in its chapter
 * is cleared, brighter when every one of them earned the speed bonus.
 */
export function partGlows(game: Pick<GameState, "chapters" | "challenges">): Partial<Record<MachinePart, PartGlow>> {
  const out: Partial<Record<MachinePart, PartGlow>> = {};
  for (const c of game.chapters) {
    if (!c.part) continue;
    const mine = (game.challenges ?? []).filter((x) => x.chapterId === c.id);
    if (!mine.length || !mine.every((x) => x.cleared)) continue;
    out[c.part.id] = mine.every((x) => x.fast) ? "fast" : "cleared";
  }
  return out;
}

export interface XpGain {
  points: number;
  /** Set when this gain crossed into a new level. */
  levelUp: { level: number; title: string } | null;
  /** Set when this gain finished a chapter. */
  badge: { title: string; part: string | null } | null;
  game: GameState;
}

export interface LadderRung {
  title: string;
  does: string;
  lit: boolean;
}
