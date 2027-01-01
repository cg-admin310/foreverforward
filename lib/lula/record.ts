// What a player has done, read from their save. The kid's own page, their
// parent's page and their tutor's page all show this same list.

import { ACADEMY } from "./academy";
import type { BucketId } from "./buckets";
import { GAMES } from "./catalog";
import { COOL } from "./little/full-sync";
import { CLUB } from "./little/club";
import { FACTORY } from "./little/factory";
import { DECK_GAMES } from "./little/deck/deck";
import { LITTLE, littleGame } from "./little/games";
import { deckBook } from "./little/deck/books";
import { book } from "./little/library";
import { littleClass } from "./little/classes";
import { wordLevel, type WordLevel } from "./little/word-list";
import { BESSIE } from "./little/bessie";
import { RESCUE } from "./little/rescue";
import { STORE } from "./little/store";
import { HOP } from "./little/hop";
import { ZOOM } from "./little/zoom";
import { WEATHER } from "./little/weather";
import { levelIn, SKILLS, type SkillId, type SkillLevel } from "./little/skills";
import { mood, type Mood } from "./planet";
import { jobsDone, type LulaSave } from "./save";
import { isTrackId, trackName, type Tracks } from "./tracks/track";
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
export interface RecordWord {
  word: string;
  /** From a spelling game, not a book. */
  spelled: boolean;
  level: WordLevel;
  help: number;
  missed: number;
  right: number;
  at: number;
}
/** Something they started and haven't finished. */
export interface RecordStart {
  title: string;
  where: string;
  at: number;
}
export interface TrackRecord {
  /** The latest first. */
  words: RecordWord[];
  unfinished: RecordStart[];
  tracks: Tracks;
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

/** Games with their own page that can be left half done. */
const BIG = [HOP, ZOOM];
function unfinished(save: LulaSave): RecordStart[] {
  return Object.entries(save.starts).flatMap(([key, [at, reached, of]]): RecordStart[] => {
    if (!reached) return [];
    const [kind, id, n] = key.split(":");
    const title = kind === "t" ? isTrackId(id) && `${trackName(id)} track` : kind === "b" ? book(id)?.title : kind === "c" ? deckBook(id)?.title : kind === "g" ? (littleGame(id) ?? BIG.find((g) => g.id === id))?.name : littleClass(id)?.lessons[Number(n)]?.t;
    const where = kind === "t" ? `Got to step ${reached} of ${of} that day` : kind === "c" ? `Read ${reached} of ${of} chapters` : kind === "g" ? (littleGame(id) ? `Finished ${reached} of ${of} turns` : `Answered ${reached} of ${of} questions, then stopped`) : `Got to page ${reached} of ${of}`;
    return title ? [{ title, where, at }] : [];
  }).sort((a, b) => b.at - a.at).slice(0, 12);
}
const score = (n: number) => (n >= 0 ? n : null);

export function trackRecord(save: LulaSave, classes: RecordCourse[] = []): TrackRecord {
  const own = ACADEMY.flatMap((c): RecordCourse[] => {
    const [before, after] = save.checks[c.id] ?? [-1, -1];
    return before < 0 && after < 0 ? [] : [{ title: c.name, before: score(before), after: score(after), percent: null, done: after >= 0 }];
  });
  return {
    courses: [...classes, ...own].sort((a, b) => Number(b.done) - Number(a.done)),
    tracks: save.tracks, history: save.history, points: save.points,
    words: Object.entries(save.words).map(([id, c]) => ({ word: id.slice(2), spelled: id[0] === "s", level: wordLevel(c), help: c[0], missed: c[1], right: c[2], at: c[5] })).sort((a, b) => b.at - a.at || a.word.localeCompare(b.word)),
    unfinished: unfinished(save),
    games: [...GAMES.filter((g) => !g.fun), ...LITTLE, ...DECK_GAMES, { ...COOL, bucket: "science" as const }, FACTORY, RESCUE, STORE, CLUB, WEATHER, BESSIE, HOP, ZOOM, ...WONDERS.map((w) => ({ id: wonderKey(w.id), name: w.q, skill: w.skill, bucket: w.bucket })), ...EXHIBITS.map((e) => ({ id: makerKey(e.id), name: `${e.name}: ${e.title}`, skill: e.skill, bucket: e.bucket }))]
      .map((g) => ({ name: g.name, skill: g.skill, bucket: g.bucket, plays: save.plays[g.id] ?? 0 }))
      .filter((g) => g.plays > 0)
      .sort((a, b) => b.plays - a.plays),
    skills: (Object.keys(save.skills) as SkillId[]).map((id) => ({ name: SKILLS[id].name, did: SKILLS[id].did, level: levelIn(save.skills[id]!), came: save.skills[id]![0], alone: save.skills[id]![1] })),
    jobs: jobsDone(save),
    planet: mood(save, Date.now()),
  };
}
