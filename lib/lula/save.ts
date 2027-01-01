// The shape of a player's save, and the rules for reading one we don't trust
// (an old version, an edited one, or one sent from a browser).

import { laDay } from "./day";
import { cleanGoals, mergeGoals, type Goals } from "./goals";
import { historyOf, type Attempt } from "./learning";
import { cleanReaders, mergeReaders, type Readers } from "./readers";
import { cleanTracks, mergeTracks, type Tracks } from "./tracks/track";
import { BUCKETS, NO_POINTS, type Points } from "./buckets";
import { START_POINTS, type Wallet } from "./wallet";
import { DRONE_BODIES, DRONE_COLORS, DRONE_GLOWS, DRONE_NAMES, START_DRONE, type DroneLook } from "./drone";
import { BASES, everyday, PLAYERS, teenOf } from "./players";
import { JOB_IDS } from "./outpost/jobs";
import { cleanBots } from "./little/factory";
import { cleanHouse } from "./little/club";
import { cleanSky } from "./little/weather";
import { cleanShop } from "./little/store";
import { cleanSkills, mergeSkills, type Skills } from "./little/skills";
import { cleanStarts, cleanWords, mergeStarts, mergeWords, type Starts, type Words } from "./little/word-list";
import { BOTTOMS, EXTRAS, HAIR, JETS, NAME_A, NAME_B, SHOES, SKIN, START_LOOK, TOPS, type Look } from "./catalog";

export interface LulaSave extends Wallet {
  /** Which planet is theirs. The number makes its hills, sea and colors, and never changes. 0 is not picked yet. */
  land: number;
  points: Points;
  best: Record<string, number>;
  /** Projects and explores that already paid out. */
  done: string[];
  /** Project id -> which steps are ticked. */
  steps: Record<string, number[]>;
  look: Look;
  /** Which player they picked, out of PLAYERS. */
  hero: number;
  name: [number, number];
  drone: DroneLook;
  /** When they last changed any of those, so the newest pick wins on every device. */
  styled: number;
  /** When they last learned something. Their planet wilts after a while without it. */
  learned: number;
  /** They've made their player and drone. */
  made: boolean;
  /** Outpost jobs: how many times each one is finished. */
  jobs: Record<string, number>;
  /** Completed reads by mode and best first answers per book. */
  history: Attempt[];
  readers: Readers;
  reading: Record<string, number>;
  /** Games: how many times each one was played to the end. */
  plays: Record<string, number>;
  /** Course id -> [before, after], out of 100. -1 means not taken. */
  checks: Record<string, [number, number]>;
  /** Things they bought: "top:3" is from the mall, "world:3" is on their planet. */
  owned: string[];
  /** Robots they built and named at the factory, newest last. */
  bots: string[];
  /** Their store: its paint and its name. Empty until they open one. */
  store: string;
  /** Their detective club: its color and its badge. Empty until they join. */
  club: string;
  /** The weather over their planet, picked at the Weather Machine. */
  sky: string;
  /** What a younger kid can do, seen in how they play. */
  skills: Skills;
  /** Words from books and spelling games, and how each one is going. */
  words: Words;
  /** Books, games and lessons they've started, and how far they got. */
  starts: Starts;
  /** The reward they're saving for. */
  goals: Goals;
  /** Daily reading, spelling and math tracks, and how each one is going. */
  tracks: Tracks;
  /** What the wallet took in today, and which day that was. */
  dayEarned: number;
  day: number;
}

export const EMPTY_SAVE: LulaSave = { land: 0, points: NO_POINTS, best: {}, done: [], steps: {}, look: START_LOOK, hero: 0, name: [0, 0], drone: START_DRONE, styled: 0, learned: 0, made: false, jobs: {}, history: [], readers: {}, reading: {}, plays: {}, checks: {}, owned: [], bots: [], store: "", club: "", sky: "", skills: {}, words: {}, starts: {}, goals: {}, tracks: {}, earned: START_POINTS, credits: 0, spent: 0, held: 0, dayEarned: 0, day: 0 };

const int = (v: unknown, max: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);
const ID = /^[a-z0-9:-]{1,40}$/;
const rec = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export function cleanSave(input: unknown): LulaSave {
  const s = rec(input);
  const points = rec(s.points);
  const look = rec(s.look);
  const drone = rec(s.drone);
  const name = Array.isArray(s.name) ? s.name : [];
  const owned = Array.isArray(s.owned) ? [...new Set(s.owned.filter((d): d is string => typeof d === "string" && /^(top|bottom|shoes|extra|jet|world|suit):\d{1,2}$/.test(d)))].slice(0, 200) : [];
  const picked = int(s.hero, PLAYERS.length - 1);
  // Older saves had no player, so their name picks one.
  const hero = s.hero === undefined ? int(name[0], 999) % BASES.length : everyday(picked);
  const kit = {
    skin: int(look.skin, SKIN.length - 1),
    hair: int(look.hair, HAIR.length - 1),
    top: int(look.top, TOPS.length - 1),
    bottom: int(look.bottom, BOTTOMS.length - 1),
    shoes: int(look.shoes, SHOES.length - 1),
    extra: int(look.extra, EXTRAS.length - 1),
    jet: int(look.jet, JETS.length - 1),
  };
  const teen = int(look.teen, PLAYERS.length);
  return {
    land: int(s.land, 999_999_999),
    points: Object.fromEntries(BUCKETS.map((b) => [b.id, int(points[b.id], 1_000_000)])) as Points,
    best: Object.fromEntries(Object.entries(rec(s.best)).filter(([k]) => ID.test(k)).slice(0, 120).map(([k, v]) => [k, int(v, 1_000_000)])),
    done: Array.isArray(s.done) ? [...new Set(s.done.filter((d): d is string => typeof d === "string" && ID.test(d)))].slice(0, 400) : [],
    steps: Object.fromEntries(
      Object.entries(rec(s.steps)).filter(([k]) => ID.test(k)).slice(0, 80).map(([k, v]) => [k, Array.isArray(v) ? [...new Set(v.map((n) => int(n, 20)))].slice(0, 20) : []])
    ),
    look: s.look ? { ...kit, teen: look.teen === undefined ? teenOf(kit, picked) && hero + 1 : teen && everyday(teen - 1) + 1 } : START_LOOK,
    hero,
    name: [int(name[0], NAME_A.length - 1), int(name[1], NAME_B.length - 1)],
    drone: s.drone
      ? {
          body: int(drone.body, DRONE_BODIES.length - 1),
          color: int(drone.color, DRONE_COLORS.length - 1),
          glow: int(drone.glow, DRONE_GLOWS.length - 1),
          name: int(drone.name, DRONE_NAMES.length - 1),
        }
      : START_DRONE,
    styled: int(s.styled, 9_999_999_999_999),
    learned: int(s.learned, 9_999_999_999_999),
    made: s.made === true,
    jobs: Object.fromEntries(Object.entries(rec(s.jobs)).filter(([k]) => (JOB_IDS as string[]).includes(k)).map(([k, v]) => [k, int(v, 9999)])),
    history: historyOf(s.history),
    readers: cleanReaders(s.readers),
    reading: Object.fromEntries(Object.entries(rec(s.reading)).filter(([k]) => /^(me|sprig|best):[a-z0-9-]{1,32}$/.test(k)).slice(0, 120).map(([k, v]) => [k, int(v, 99999)])),
    plays: Object.fromEntries(Object.entries(rec(s.plays)).filter(([k]) => ID.test(k)).slice(0, 160).map(([k, v]) => [k, int(v, 99_999)])),
    checks: Object.fromEntries(
      Object.entries(rec(s.checks)).filter(([k, v]) => ID.test(k) && Array.isArray(v)).slice(0, 40).map(([k, v]) => {
        const [a, b] = v as unknown[];
        const score = (n: unknown) => (typeof n === "number" && n >= 0 ? int(n, 100) : -1);
        return [k, [score(a), score(b)] as [number, number]];
      })
    ),
    owned,
    bots: cleanBots(s.bots),
    store: cleanShop(s.store),
    club: cleanHouse(s.club),
    sky: cleanSky(s.sky),
    skills: cleanSkills(s.skills),
    words: cleanWords(s.words),
    starts: cleanStarts(s.starts),
    goals: cleanGoals(s.goals),
    tracks: cleanTracks(s.tracks),
    earned: typeof s.earned === "number" ? int(s.earned, 10_000_000) : START_POINTS,
    credits: int(s.credits, 10_000_000),
    spent: int(s.spent, 10_000_000),
    held: int(s.held, 10_000_000),
    dayEarned: int(s.dayEarned, 100_000),
    day: int(s.day, 99991231),
  };
}

/** Two copies of one player: keep the most of everything. The newest look wins, and `a` breaks a tie; `b`, the account, knows what is held. */
export function mergeSaves(a: LulaSave, b: LulaSave): LulaSave {
  const best = { ...a.best };
  for (const [k, v] of Object.entries(b.best)) best[k] = Math.max(best[k] ?? 0, v);
  const steps = { ...b.steps };
  for (const [k, v] of Object.entries(a.steps)) steps[k] = [...new Set([...(steps[k] ?? []), ...v])];
  const jobs = { ...a.jobs };
  for (const [k, v] of Object.entries(b.jobs)) jobs[k] = Math.max(jobs[k] ?? 0, v);
  const { readers, total, unpaid } = mergeReaders(a.readers, b.readers);
  // The account (b) keeps the first daily reward for a printed or online page.
  // Two offline tries remain visible. Retain raw device counters so a replay
  // cannot submit the losing device's contribution as new work a second time.
  const pageKey = (a: Attempt) => a.page + "/" + laDay(a.at);
  const recorded = new Map((b.history ?? []).map(h=>[h.id,h]));
  const pages = new Set((b.history ?? []).filter(h=>h.page && h.points).map(pageKey));
  const excess = {...NO_POINTS};
  const reconciled = {...NO_POINTS};
  // A device that only saw the winning attempt will otherwise add the
  // losing device's raw counter back into its own planet on the next sync.
  const known = new Set((a.history ?? []).map(h=>h.id));
  for (const h of b.history ?? []) {
    if (h.reversed && !known.has(h.id)) reconciled[h.subject] += h.reversed;
  }
  let paidTwice = 0, paidBefore = 0;
  const local = (a.history ?? []).map(h=>{
    if (!h.page || !h.points || !pages.has(pageKey(h)) || recorded.get(h.id)?.points) return h;
    if (recorded.has(h.id)) {
      reconciled[h.subject] += h.points;
      paidBefore += h.paid ?? h.points;
    } else {
      excess[h.subject] += h.points;
      paidTwice += h.paid ?? h.points;
    }
    return {...h,reversed:h.points,points:0,paid:0};
  });
  const reading: Record<string, number> = {};
  for (const k of new Set([...Object.keys(a.reading ?? {}), ...Object.keys(b.reading ?? {})])) {
    reading[k] = total(k, a.reading?.[k], b.reading?.[k]);
  }
  const plays = { ...a.plays };
  for (const [k, v] of Object.entries(b.plays)) plays[k] = Math.max(plays[k] ?? 0, v);
  if (plays["story-nook"]) plays["story-nook"] = total("plays", a.plays["story-nook"], b.plays["story-nook"]);
  const checks = { ...b.checks };
  // The first "before" score is the honest one; the best "after" counts.
  for (const [k, [x, y]] of Object.entries(a.checks)) checks[k] = [checks[k] && checks[k][0] >= 0 ? checks[k][0] : x, Math.max(y, checks[k]?.[1] ?? -1)];
  const newer = a.day >= b.day ? a : b;
  const tie = a.styled === b.styled;
  const fresh = tie ? a.look === START_LOOK && a.name[0] === 0 && a.name[1] === 0 : b.styled > a.styled;
  return cleanSave({
    // The account's planet is the one they know.
    land: b.land || a.land,
    points: Object.fromEntries(BUCKETS.map((k) => [k.id, Math.max(b.points[k.id], total(k.id === "words" ? "points" : k.id, a.points[k.id] - reconciled[k.id], b.points[k.id]) - excess[k.id])])),
    best,
    done: [...a.done, ...b.done],
    steps,
    look: fresh ? b.look : a.look,
    hero: fresh ? b.hero : a.hero,
    name: fresh ? b.name : a.name,
    drone: (tie ? a.drone === START_DRONE : fresh) ? b.drone : a.drone,
    styled: Math.max(a.styled, b.styled),
    learned: Math.max(a.learned, b.learned),
    made: a.made || b.made,
    jobs,
    history: historyOf([...local, ...(b.history ?? [])]),
    readers,
    reading,
    plays,
    checks,
    owned: [...a.owned, ...b.owned],
    bots: [...b.bots, ...a.bots],
    store: a.store || b.store,
    club: a.club || b.club,
    sky: a.sky || b.sky,
    skills: mergeSkills(a.skills, b.skills),
    words: mergeWords(a.words, b.words),
    starts: mergeStarts(a.starts, b.starts),
    goals: mergeGoals(a.goals, b.goals),
    tracks: mergeTracks(a.tracks, b.tracks),
    earned: Math.max(b.earned, Math.max(a.earned - paidBefore, b.earned + unpaid) - paidTwice),
    spent: Math.max(a.spent, b.spent),
    credits: Math.max(a.credits, b.credits),
    held: b.held,
    dayEarned: a.day === b.day ? Math.max(a.dayEarned, b.dayEarned) : newer.dayEarned,
    day: newer.day,
  });
}

export const jobsDone = (s: LulaSave) => Object.values(s.jobs).filter((n) => n > 0).length;
