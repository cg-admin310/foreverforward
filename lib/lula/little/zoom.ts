// Zoom Crew: a kart race for kindergarten to 3rd grade. Three cups, three
// races each, against three other racers. The rules live here, away from the
// drawing, so the check can prove every race can be finished, every question
// has one right answer, and right answers are what win the race.
//
// Racing is the fun. The work is what makes you fast, and it is answered in
// different ways so a race never feels like a worksheet:
// - boost lanes: stop at the line, pick the lane with the answer, and go
// - ramps: the same choice, but the right ramp flies you over the water
// - tokens: drive into the numbers of a count, or the words of a sentence, in order
// - pit stop: read the pit pass out loud (or tap its words) to fill the tank
// - the last sprint of a cup: three questions in a row, passing a racer each time
//
// Nobody crashes out and nothing counts down. A wrong lane is a soft bump and
// that lane closes. The car waits at the line for as long as it takes.

import { shuffle } from "./games";
import { fillAsk, fillOf, hearAsk, hearOf, LEVELS, linesOf, PASSWORDS, popCount, popLine, problem, vocabOf, wordAsk, type Count, type Grade, type Pops, type Problem } from "./hop";

export const ZOOM = { id: "zoom-crew", name: "Zoom Crew", href: "/lula/little/zoom-crew", bucket: "math", skill: "Adding, taking away, multiplying and skip counting" } as const;
type Rand = () => number;

export const RACERS = [
  { id: "kit", name: "Kit", what: "A cheetah", color: "#FF8A1F" },
  { id: "pip", name: "Pip", what: "A penguin", color: "#2E9BFF" },
  { id: "bram", name: "Bram", what: "A bear", color: "#E5383B" },
] as const;
export type RacerId = (typeof RACERS)[number]["id"];
/** The champion everybody is chasing. Never playable. */
export const CHAMP = { id: "rook", name: "Rook", what: "A raccoon", color: "#8B5CF6" } as const;

/** `tune` is which of the shared songs plays. */
export const CUPS = [
  { id: "sun", name: "Sunny Cup", tune: "hills" },
  { id: "jungle", name: "Jungle Cup", tune: "lava" },
  { id: "night", name: "Night Cup", tune: "dock" },
] as const;
export type CupId = (typeof CUPS)[number]["id"];

/* The track */

export type How = "arch" | "ramp";
export type Bit =
  /** Open road, this long: bolts to grab, cones to dodge, a boost strip now and then. */
  | ["road", number]
  /** A number question. Pick the lane with the answer. */
  | ["gate", How]
  /** A word question, answered the same ways. */
  | ["word", How]
  /** Tokens to drive into, in order: a count, or the words of a sentence. */
  | ["pick", "count" | "line"]
  /** Read the pit pass. */
  | ["pit"]
  /** Three number questions in a row, at the end of a cup. */
  | ["sprint"];
export type StopType = "gate" | "word" | "pick" | "pit" | "sprint";
const STOPS: readonly string[] = ["gate", "word", "pick", "pit", "sprint"];

export interface Race {
  id: string;
  cup: CupId;
  name: string;
  /** Said before the race. Short enough for a six-year-old to listen to. */
  story: string;
  count: Record<Grade, Count>;
  bits: Bit[];
}
const R = (n: number): Bit => ["road", n];
const GA: Bit = ["gate", "arch"], GR: Bit = ["gate", "ramp"], WA: Bit = ["word", "arch"], WR: Bit = ["word", "ramp"], PC: Bit = ["pick", "count"], PL: Bit = ["pick", "line"], PIT: Bit = ["pit"], SP: Bit = ["sprint"];
/** What to count by in each grade, then where each count starts. */
const by = (k: number, k1: number, k2: number, f: number, f1: number, f2: number, k3: number, f3 = k3): Record<Grade, Count> => ({ 0: { by: k, from: f }, 1: { by: k1, from: f1 }, 2: { by: k2, from: f2 }, 3: { by: k3, from: f3 } });

export const RACES: Race[] = [
  { id: "beach-dash", cup: "sun", name: "Beach Dash", story: "Rook has won every cup. Not this year! Start your engine.", count: by(1, 2, 5, 1, 2, 5, 3), bits: [R(150), GA, R(130), WA, R(140), PIT, R(130), GR, R(110)] },
  { id: "palm-run", cup: "sun", name: "Palm Run", story: "The road bends by the sea. Grab bolts and take the right ramp.", count: by(1, 2, 5, 3, 2, 15, 3), bits: [R(130), GA, R(120), PC, R(120), WR, R(130), PIT, R(120), GR, R(100)] },
  { id: "sunny-final", cup: "sun", name: "Sunny Final", story: "Last race of the Sunny Cup. Pass them all in the sprint!", count: by(1, 5, 10, 6, 5, 40, 4), bits: [R(130), GR, R(120), WA, R(120), PIT, R(120), PC, R(130), SP, R(90)] },
  { id: "vine-road", cup: "jungle", name: "Vine Road", story: "The jungle is muddy and fast. Watch for cones.", count: by(1, 10, 2, 8, 10, 22, 6), bits: [R(130), GR, R(120), PC, R(120), PIT, R(130), WA, R(120), GA, R(100)] },
  { id: "mud-rush", cup: "jungle", name: "Mud Rush", story: "Build the sentence, fill the tank, and fly over the river.", count: by(1, 2, 10, 11, 10, 60, 7), bits: [R(120), PL, R(120), GA, R(120), PIT, R(120), WR, R(120), PC, R(120), GR, R(100)] },
  { id: "jungle-final", cup: "jungle", name: "Jungle Final", story: "Rook is just ahead. Win the Jungle Cup in the sprint!", count: by(10, 5, 100, 10, 20, 100, 25), bits: [R(130), GA, R(120), WR, R(120), PIT, R(120), PL, R(130), SP, R(90)] },
  { id: "neon-mile", cup: "night", name: "Neon Mile", story: "The city lights are on. Race under the stars.", count: by(1, 10, 5, 14, 30, 55, 8), bits: [R(130), WA, R(120), GR, R(120), PIT, R(120), PC, R(120), GA, R(100)] },
  { id: "star-bridge", cup: "night", name: "Star Bridge", story: "A long bridge and a lot of bolts. Keep your eyes open.", count: by(10, 2, 10, 10, 30, 120, 9), bits: [R(120), PC, R(120), PIT, R(120), WA, R(120), GA, R(120), PL, R(120), GR, R(100)] },
  { id: "night-final", cup: "night", name: "Night Final", story: "This is it. Beat Rook and the Night Cup is yours!", count: by(1, 5, 100, 16, 45, 200, 25, 100), bits: [R(120), GR, R(120), PC, R(120), WA, R(120), PIT, R(120), PL, R(130), SP, R(90)] },
];
/** What a race practices, for reports. */
const SKILL: Record<Grade, string[]> = {
  0: ["Adding within 5, one more, and what comes next", "Adding and taking away within 5", "Adding within 10 and taking away within 5"],
  1: ["Adding and taking away within 10", "Adding within 20, doubles and making ten", "Adding and taking away within 20"],
  2: ["Adding and taking away within 20", "Adding and taking away tens and ones, equal groups", "Adding and taking away two-digit numbers, equal groups"],
  3: ["Multiplying by 2, 5 and 10, adding and taking away within 1,000, rounding", "Multiplying, dividing, rounding and missing factors", "Multiplying and dividing up to 9 times 9, multiplying by tens"],
};
const countName = (c: Count) => (c.by === 1 ? `counting up from ${c.from}` : `counting by ${c.by}s`);
export function skillOf(race: Race, g: Grade) {
  const counts = race.bits.some(([b, how]) => b === "pick" && how === "count");
  return `${SKILL[g][CUPS.findIndex((c) => c.id === race.cup)]}${counts ? `, ${countName(race.count[g])}` : ""}`;
}
export const raceKey = (g: Grade, id: string) => `zoom:${g}:${id}`;
/** A cup's first race is always open. After that, finish one to open the next. */
export const isOpen = (i: number, g: Grade, done: readonly string[]) => i % 3 === 0 || done.includes(raceKey(g, RACES[i - 1].id));
/** Five for each number question on the first try, and five for finishing. Where you place pays nothing. */
export const points = (right: number) => right * 5 + 5;
export function sizeOf(race: Race) {
  const n = (b: string, how?: string) => race.bits.filter(([bit, arg]) => bit === b && (!how || arg === how)).length;
  return { math: n("gate") + n("sprint") * 3 + n("pick", "count"), words: n("word") + n("pick", "line"), pits: n("pit") };
}

/* Where everything is on the road */

/** Lanes, left to right. */
export const LANES = [-2.7, 0, 2.7];
/** How far before a question the car starts to slow, where it waits, and how far apart token rows are. */
export const ZONE = { see: 75, wait: 8, row: 34, first: 62, rounds: 80 };
export const SPEED = { cruise: 24, boost: 37, tokens: 9, slow: 13 };
export interface Stop {
  type: StopType;
  how?: How | "count" | "line";
  /** Where the lanes, the first row of tokens or the pit box is. */
  at: number;
}
export interface Track {
  length: number;
  stops: Stop[];
  /** A bolt: how far along, which lane, and how high. */
  bolts: [at: number, lane: number, up: number][];
  cones: [at: number, lane: number][];
  /** Boost strips. */
  pads: [at: number, lane: number][];
  /** Little jumps, just for fun, with bolts in the air. */
  hops: number[];
}
/** The same race is laid out the same way every time, so it can be learned. */
const seeded = (seed: number): Rand => {
  let s = seed * 9301 + 49297;
  return () => (s = (s * 9301 + 49297) % 233280) / 233280;
};
export function build(race: Race): Track {
  const r = seeded(RACES.indexOf(race) + 3);
  const t: Track = { length: 0, stops: [], bolts: [], cones: [], pads: [], hops: [] };
  let d = 40;
  let lane = 1;
  let n = 0;
  for (const [bit, arg] of race.bits) {
    if (bit === "road") {
      const end = d + (arg as number);
      let z = d + 14;
      while (z < end - 26) {
        const what = n++ % 5;
        if ((what === 1 || what === 4) && end - z > 52) {
          // Cones in one or two lanes. There is always a way through, and bolts show it.
          const free = Math.floor(r() * 3);
          const two = r() < 0.45;
          for (let l = 0; l < 3; l++) if (l !== free && (two || l === (free + 1) % 3)) t.cones.push([z + 14, l]);
          for (let i = 0; i < 4; i++) t.bolts.push([z + 4 + i * 5, free, 0]);
          lane = free;
          z += 34;
        } else if (what === 3 && end - z > 56) {
          t.hops.push(z + 10);
          for (let i = 0; i < 5; i++) t.bolts.push([z + 14 + i * 3.2, 1, 2.6 - Math.abs(i - 2) * 0.7]);
          lane = 1;
          z += 44;
        } else {
          if (what === 2 || what === 4) t.pads.push([z, lane]);
          const to = (lane + (r() < 0.5 ? 1 : 2)) % 3;
          for (let i = 0; i < 5; i++) t.bolts.push([z + 6 + i * 4.5, i < 2 ? lane : to, 0]);
          lane = to;
          z += 32;
        }
      }
      d = end;
      continue;
    }
    if (!STOPS.includes(bit)) continue;
    const type = bit as StopType;
    if (type === "pick") {
      t.stops.push({ type, how: arg as "count" | "line", at: d + ZONE.first });
      d += ZONE.first + 5 * ZONE.row + 24;
    } else if (type === "sprint") {
      t.stops.push({ type, at: d + ZONE.see });
      d += ZONE.see + 2 * ZONE.rounds + 40;
    } else {
      t.stops.push({ type, how: type === "pit" ? undefined : (arg as How), at: d + ZONE.see });
      d += ZONE.see + (arg === "ramp" ? 50 : 34);
    }
  }
  t.length = d + 30;
  return t;
}

/* What a race asks */

export type Ask = { type: "gate" | "word" | "sprint"; asks: Problem[] } | { type: "pick"; pops: Pops } | { type: "pit"; phrase: string };
/** `canSpeak` is whether this device can say a word out loud. Without it, nothing asks "which word do you hear?" */
export function quiz(race: Race, g: Grade, r: Rand = Math.random, canSpeak = true): Ask[] {
  const i = RACES.indexOf(race);
  const kinds = LEVELS[i].math[g];
  const codes = shuffle(r, PASSWORDS[g]), words = shuffle(r, vocabOf(g)), sets = shuffle(r, hearOf(g)), lines = shuffle(r, fillOf(g));
  const short = shuffle(r, linesOf(g)).filter((p) => !codes.slice(0, 2).includes(p) && new Set(p.toLowerCase().split(" ")).size >= 3);
  let [m, d, v, b] = [0, 0, i + 1, 0];
  const next = () => problem(kinds[m++ % kinds.length], r);
  // Word questions take turns: which one fits, what it means, which one you hear.
  const word = () => {
    const n = v++;
    return n % 3 === 2 && canSpeak ? hearAsk(sets[n % sets.length], r) : n % 3 === 1 ? fillAsk(lines[n % lines.length], r) : wordAsk(words[n % words.length], r);
  };
  return race.bits
    .filter(([bit]) => STOPS.includes(bit))
    .map(([bit, arg]): Ask => {
      if (bit === "gate") return { type: "gate", asks: [next()] };
      if (bit === "sprint") return { type: "sprint", asks: [next(), next(), next()] };
      if (bit === "word") return { type: "word", asks: [word()] };
      if (bit === "pick") return { type: "pick", pops: arg === "line" ? popLine(short[b++], r) : popCount(race.count[g], r) };
      return { type: "pit", phrase: codes[d++] };
    });
}
/** One row of tokens: the next one in order, and two that aren't. */
export function row(pops: Pops, step: number, r: Rand = Math.random): string[] {
  const right = pops.items[step];
  const rest = shuffle(r, [...new Set(pops.slots)].filter((x) => x !== right));
  // The one that comes after it is the best wrong answer, so it is always there if it can be.
  const after = pops.items[step + 1];
  const wrong = after && after !== right ? [after, ...rest.filter((x) => x !== after)] : rest;
  const fill = pops.kind === "math" ? [String(+right + 100), String(+right + 101)] : ["and", "is"];
  return shuffle(r, [right, ...[...wrong, ...fill.filter((x) => x !== right && !wrong.includes(x))].slice(0, 2)]);
}

/* Who is ahead */

/** Each other racer's lead over you, in car lengths of road, at the start. The champion starts out front. */
export const GRID = [8, 15, 22];
/** What you gain on all of them. Work on the first try is worth the most. */
export const GAIN = { first: 14, later: 3, pick: 11, pickLater: 4, pit: 10, sprint: 10, bolt: 0.12, pad: 0.5, bump: 1.5 };
/** How much of a perfect race's gain each racer is ahead by at the end. So the champion takes most of the answers right to catch. */
const LEAD = [0.5, 0.68, 0.85];
export const place = (gaps: readonly number[]) => 1 + gaps.filter((g) => g > 0).length;
export const PLACES = ["1st", "2nd", "3rd", "4th"];
/** What a racer gains who gets this share of the questions on the first try, and grabs this share of the bolts. */
function gain(race: Race, share: number, bolts: number) {
  const n = (b: string, how?: string) => race.bits.filter(([bit, arg]) => bit === b && (!how || arg === how)).length;
  return (n("gate") + n("word")) * (share * GAIN.first + (1 - share) * GAIN.later) + n("pick") * (share * GAIN.pick + (1 - share) * GAIN.pickLater) + n("pit") * GAIN.pit + n("sprint") * 3 * (share * GAIN.sprint + (1 - share) * GAIN.later) + build(race).bolts.length * bolts * GAIN.bolt;
}
/** The road between questions. The others only pull away out here: at a question they wait with you. */
export function open(race: Race): number {
  const t = build(race);
  const zone = (s: Stop) => (s.type === "pick" ? 52 + 4 * ZONE.row : s.type === "sprint" ? ZONE.see + 2 * ZONE.rounds : ZONE.see);
  return t.length - t.stops.reduce((sum, s) => sum + zone(s), 0);
}
/** How much each other racer pulls away for every car length of open road. */
export function pull(race: Race): number[] {
  const road = open(race);
  return LEAD.map((share, i) => (share * gain(race, 1, 0.6) - GRID[i]) / road);
}
/** Where that racer would finish. */
export function predict(race: Race, share: number, bolts = 0.6): number {
  const won = gain(race, share, bolts);
  return place(LEAD.map((lead) => lead * gain(race, 1, 0.6) - won));
}
