// Fly with Bessie: the French words, the flying lesson and the air show.
//
// What's true: no flying school in the United States would teach Bessie Coleman,
// so she learned French, sailed to France in November 1920, and earned her
// license on June 15, 1921. In her hometown she wouldn't fly until everybody could
// come in through the same gate. The seats inside were still kept apart.
// What's ours: the teacher's calls, the rings, and who came to this show.
//
// Sources: womenshistory.org and airandspace.si.edu, both on Bessie Coleman.

import type { SkillId } from "./skills";

export const BESSIE = { id: "bessie", name: "Fly with Bessie", href: "/lula/little/fly-with-bessie", bucket: "words", skill: "Learning words in a new language by listening" } as const;

export type Way = "up" | "down" | "left" | "right";
export type Band = "k2" | "35";
export interface Word {
  way: Way;
  fr: string;
  /** How it sounds to somebody who reads English. */
  sounds: string;
  en: string;
}
export const WORDS: Word[] = [
  { way: "up", fr: "Monte", sounds: "mohnt", en: "Go up" },
  { way: "down", fr: "Descends", sounds: "day-sahn", en: "Go down" },
  { way: "left", fr: "À gauche", sounds: "ah gohsh", en: "To the left" },
  { way: "right", fr: "À droite", sounds: "ah drwaht", en: "To the right" },
];
export const word = (w: Way) => WORDS.find((x) => x.way === w)!;
export const STEP: Record<Way, [number, number]> = { up: [0, 1], down: [0, -1], left: [-1, 0], right: [1, 0] };

export type Call = Way[];
/** What the teacher says. The second half of a pair is in small letters, the way French writes it. */
export const spoken = (c: Call) => c.map((w, i) => (i ? word(w).fr.toLowerCase() : word(w).fr)).join(", puis ") + " !";
export const sounds = (c: Call) => c.map((w) => word(w).sounds).join(", pwee ");
export const meaning = (c: Call) => c.map((w, i) => (i ? word(w).en.toLowerCase() : word(w).en)).join(", then ");

type Rand = () => number;
function shuffle<T>(list: readonly T[], r: Rand): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
const ALL = WORDS.map((w) => w.way);

/** Every word comes up at least once alone, and the same call never comes twice in a row. */
export function lesson(band: Band, r: Rand = Math.random): Call[] {
  const first = shuffle(ALL, r);
  if (band === "k2") {
    const more = shuffle(ALL, r);
    if (more[0] === first[3]) more.reverse();
    return [...first, ...more.slice(0, 2)].map((w) => [w]);
  }
  // Older kids get two words, then four pairs. Each word starts one pair, and nobody goes up then straight down.
  const across: Way[] = r() < 0.5 ? ["left", "right"] : ["right", "left"];
  const high: Way[] = r() < 0.5 ? ["up", "down"] : ["down", "up"];
  const pairs: Call[] = [[high[0], across[0]], [across[1], high[0]], [high[1], across[1]], [across[0], high[1]]];
  return [[first[0]], [first[1]], ...shuffle(pairs, r)];
}
/** K to 2nd sees the picture for each new word. Older kids go by ear, and can ask for it. */
export const showsPicture = (band: Band, turn: number) => band === "k2" && turn < 2;

/** `alone` is how many calls they got without a miss or a peek. */
export function learned(band: Band, calls: number, alone: number): [SkillId, boolean][] {
  const good = alone >= calls - 1;
  return band === "k2" ? [["language", good], ["arrows", good]] : [["language", good], ["follow", good]];
}
export const flightKey = (b: Band) => `bessie:${b}`;

/* ---------- the air show ---------- */

export type Trick = "loop" | "roll" | "eight" | "dive";
export const TRICKS: { id: Trick; name: string; cheer: string }[] = [
  { id: "loop", name: "Loop", cheer: "All the way over! That's a loop." },
  { id: "eight", name: "Figure eight", cheer: "Look at the ribbon. You drew an eight!" },
  { id: "dive", name: "Dive", cheer: "Down low, then right back up. They felt the wind!" },
  { id: "roll", name: "Roll", cheer: "Wing over wing! That's a roll." },
];

export interface Plane {
  x: number;
  y: number;
  /** Which way it's pointed, in radians. 0 is right, a quarter turn is straight up. */
  a: number;
  /** How far it's rolled over. */
  roll: number;
  trick: Trick | null;
  t: number;
  /** Which way the turns in this trick go. */
  side: 1 | -1;
  /** Where the roll started. */
  from: number;
}
export const SKY = { w: 4.3, low: 0.75, high: 4.7 };
const SPEED = 3.1;
const SPIN = 3.7;
const FULL = Math.PI * 2;
export const LONG: Record<Trick, number> = { loop: FULL / SPIN, eight: (2 * FULL) / SPIN, roll: 1.1, dive: 1.9 };
export const newPlane = (): Plane => ({ x: -SKY.w, y: 2.4, a: 0.1, roll: 0, trick: null, t: 0, side: 1, from: 0 });

/** The short way around from one angle to another. */
export const bend = (from: number, to: number) => ((((to - from + Math.PI) % FULL) + FULL) % FULL) - Math.PI;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

export function start(p: Plane, trick: Trick): Plane {
  const right = Math.cos(p.a) >= 0;
  // A loop goes up and over, whichever way the plane is headed. From up high, it goes under.
  const over = p.y < 3 ? 1 : -1;
  return { ...p, trick, t: 0, side: ((right ? 1 : -1) * over) as 1 | -1, from: p.roll };
}
/** Moves the plane. `to` is where a finger is, or the next spot it's headed. Says which trick just ended. */
export function flyOn(p: Plane, to: [number, number], dt: number): { plane: Plane; done: Trick | null } {
  let { a, roll, trick, t } = p;
  let done: Trick | null = null;
  const level = Math.cos(a) >= 0 ? 0 : Math.PI;
  if (trick) {
    const step = Math.min(dt, LONG[trick] - t);
    t += dt;
    if (trick === "loop") a += SPIN * step * p.side;
    if (trick === "eight") {
      // One circle each way.
      const half = LONG.eight / 2;
      const before = clamp(half - (t - dt), 0, step);
      a += SPIN * (before - (step - before)) * p.side;
    }
    if (trick === "roll") {
      a += clamp(bend(a, level), -SPIN * dt, SPIN * dt);
      roll = p.from + FULL * Math.min(1, t / LONG.roll);
    }
    if (trick === "dive") {
      const down = level ? Math.PI + 1.05 : -1.05;
      const goal = t < LONG.dive * 0.5 && p.y > SKY.low + 0.45 ? down : level ? Math.PI - 0.9 : 0.9;
      a += clamp(bend(a, goal), -SPIN * dt, SPIN * dt);
    }
    if (t >= LONG[trick]) [done, trick, t] = [trick, null, 0];
  } else {
    a += clamp(bend(a, Math.atan2(to[1] - p.y, to[0] - p.x)), -2.6 * dt, 2.6 * dt);
  }
  // Wheels down, unless it's in the middle of going over.
  if (trick !== "loop" && trick !== "eight" && trick !== "roll") roll += clamp(bend(roll, Math.cos(a) >= 0 ? 0 : Math.PI), -5 * dt, 5 * dt);
  const x = clamp(p.x + Math.cos(a) * SPEED * dt, -SKY.w - 0.8, SKY.w + 0.8);
  const y = clamp(p.y + Math.sin(a) * SPEED * dt, SKY.low - 0.3, SKY.high + 0.6);
  return { plane: { ...p, x, y, a, roll, trick, t }, done };
}
/** Where it wanders when nobody's steering. */
export const wander = (x: number, heading: number): [number, number] => {
  const right = Math.cos(heading) >= 0;
  if (right && x > SKY.w * 0.72) return [-SKY.w, 3.4];
  if (!right && x < -SKY.w * 0.72) return [SKY.w, 2.1];
  return [right ? SKY.w : -SKY.w, right ? 2.1 : 3.4];
};
