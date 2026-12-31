// What a player has done, read from their save. The kid's own page, their
// parent's page and their tutor's page all show this same list.

import { ACADEMY } from "./academy";
import type { BucketId } from "./buckets";
import { GAMES } from "./catalog";
import { COOL } from "./little/full-sync";
import { CLUB } from "./little/club";
import { FACTORY } from "./little/factory";
import { DECK_GAMES } from "./little/deck/deck";
import { LITTLE } from "./little/games";
import { BESSIE } from "./little/bessie";
import { RESCUE } from "./little/rescue";
import { STORE } from "./little/store";
import { WEATHER } from "./little/weather";
import { levelIn, SKILLS, type SkillId, type SkillLevel } from "./little/skills";
import { mood, type Mood } from "./planet";
import { jobsDone, type LulaSave } from "./save";
import { EXHIBITS, makerKey } from "./museum";
import { wonderKey, WONDERS } from "./wonder";

export interface RecordCourse {
  title: string;
  /** Out of 100. Null when they haven't taken it. */
  before: number | null;
  after: number | null;
  /** How far along, when it's a class with an educator. */
  percent: number | null;
  done: boolean;
  /** Their latest quiz of any kind, for a parent to see. */
  last?: number | null;
}
export interface RecordGame {
  name: string;
  skill: string;
  bucket: BucketId;
  plays: number;
}
export interface RecordSkill {
  name: string;
  did: string;
  level: SkillLevel;
  /** How many times it came up, and how many went right the first time. */
  came: number;
  alone: number;
}
export interface TrackRecord {
  history: LulaSave["history"];
  points: LulaSave["points"];
  courses: RecordCourse[];
  /** Only the ones that teach something. */
  games: RecordGame[];
  /** What a younger kid can do, seen in how they play. Empty until there's something to see. */
  skills: RecordSkill[];
  /** Different Outpost jobs finished. */
  jobs: number;
  /** How their planet is doing: whether they've learned anything here lately. */
  planet: Mood;
}

const score = (n: number) => (n >= 0 ? n : null);

export function trackRecord(save: LulaSave, classes: RecordCourse[] = []): TrackRecord {
  const own = ACADEMY.flatMap((c): RecordCourse[] => {
    const [before, after] = save.checks[c.id] ?? [-1, -1];
    return before < 0 && after < 0 ? [] : [{ title: c.name, before: score(before), after: score(after), percent: null, done: after >= 0 }];
  });
  return {
    courses: [...classes, ...own].sort((a, b) => Number(b.done) - Number(a.done)),
    history: save.history, points: save.points,
    games: [...GAMES.filter((g) => !g.fun), ...LITTLE, ...DECK_GAMES, { ...COOL, bucket: "science" as const }, FACTORY, RESCUE, STORE, CLUB, WEATHER, BESSIE, ...WONDERS.map((w) => ({ id: wonderKey(w.id), name: w.q, skill: w.skill, bucket: w.bucket })), ...EXHIBITS.map((e) => ({ id: makerKey(e.id), name: `${e.name}: ${e.title}`, skill: e.skill, bucket: e.bucket }))]
      .map((g) => ({ name: g.name, skill: g.skill, bucket: g.bucket, plays: save.plays[g.id] ?? 0 }))
      .filter((g) => g.plays > 0)
      .sort((a, b) => b.plays - a.plays),
    skills: (Object.keys(save.skills) as SkillId[]).map((id) => ({ name: SKILLS[id].name, did: SKILLS[id].did, level: levelIn(save.skills[id]!), came: save.skills[id]![0], alone: save.skills[id]![1] })),
    jobs: jobsDone(save),
    planet: mood(save, Date.now()),
  };
}
