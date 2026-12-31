// The rules for three games on Paper Hill: Shape Shop, Put It There and Bird Band.

import { shuffle, type Step } from "./games";
import type { PicId } from "./pics";

type Rand = () => number;
const any = <T,>(r: Rand, list: readonly T[]) => list[Math.floor(r() * list.length)];

/* Shape Shop: pieces that fill a hexagon. The number is how many small triangles wide each one is. */
export const SHAPES = [
  { size: 1, name: "triangle", many: "triangles", color: "#5E9E4A" },
  { size: 2, name: "diamond", many: "diamonds", color: "#3FA7C9" },
  { size: 3, name: "trapezoid", many: "trapezoids", color: "#D9503F" },
] as const;
export interface ShapeRound { say: string; ok: (p: number[]) => boolean; why: string }
const full = (p: number[]) => p.reduce((a, b) => a + b, 0) === 6;
const only = (size: number, many: string, n: number): ShapeRound => ({ say: `Fill the shape. Use only ${many}.`, ok: (p) => full(p) && p.every((x) => x === size), why: `It takes ${n} ${many}.` });
const count = (n: number, why: string): ShapeRound => ({ say: `Fill the shape with exactly ${n} pieces.`, ok: (p) => full(p) && p.length === n, why });
export const SHAPE_ROUNDS: Record<Step, ShapeRound[]> = {
  1: [only(1, "triangles", 6), only(2, "diamonds", 3), only(3, "trapezoids", 2)],
  2: [count(2, "Two big halves make a whole."), count(3, "Three pieces, and it's full."), count(6, "Small pieces mean you need more of them.")],
  3: [count(4, "Four pieces. There's more than one way to do it."), count(5, "One diamond and four triangles."), { say: "Use one of each shape.", ok: (p) => full(p) && p.length === 3 && new Set(p).size === 3, why: "One, two and three triangles wide. That makes six." }],
  4: [{ say: "Cover one half with triangles. Cover the rest with one piece.", ok: (p) => full(p) && p.length === 4 && p.includes(3), why: "Three triangles match one trapezoid. Each side is one half." }, { say: "Cover one third with a diamond. Use triangles for the rest.", ok: (p) => full(p) && p.length === 5, why: "One diamond is one third. Four triangles are the other two thirds." }],
  5: [{ say: "Cover two thirds with diamonds. Use triangles for the rest.", ok: (p) => full(p) && p.filter((x) => x === 2).length === 2 && p.length === 4, why: "Two diamonds are two thirds. Two triangles are the last third." }, { say: "Cover one half with one piece. Use two pieces that don't match for the rest.", ok: (p) => full(p) && p.length === 3 && new Set(p).size === 3, why: "One half, one third and one sixth make a whole." }],
};
export const shapeRound = (step: Step, used: string[], r: Rand = Math.random): ShapeRound => {
  const fresh = SHAPE_ROUNDS[step].filter((x) => !used.includes(x.say));
  return any(r, fresh.length ? fresh : SHAPE_ROUNDS[step]);
};

/* Put It There: hear it, then do it. */
export const SPOTS = [
  { id: "on", say: "on the table", x: 160, y: 72 },
  { id: "under", say: "under the table", x: 160, y: 158 },
  { id: "in", say: "in the box", x: 322, y: 148 },
  { id: "shelf", say: "on the shelf", x: 322, y: 34 },
  { id: "next", say: "next to the table", x: 44, y: 158 },
] as const;
export type SpotId = (typeof SPOTS)[number]["id"];
const THINGS: PicId[] = ["apple", "hat", "book", "star", "fish", "key", "mitten", "shell", "cookie", "boat"];
export interface PutRound { say: string; tray: PicId[]; jobs: { thing: PicId; spot: SpotId }[] }
export function putRound(step: Step, r: Rand = Math.random): PutRound {
  const tray = shuffle(r, THINGS).slice(0, step === 1 ? 2 : 4);
  const n = step <= 2 ? 1 : step <= 4 ? 2 : 3;
  const spots = shuffle(r, SPOTS);
  const jobs = shuffle(r, tray).slice(0, n).map((thing, i) => ({ thing, spot: spots[i].id as SpotId }));
  const line = (j: (typeof jobs)[number]) => `put the ${j.thing} ${SPOTS.find((s) => s.id === j.spot)!.say}`;
  const big = (s: string) => s[0].toUpperCase() + s.slice(1);
  // From step 4 on, what they hear first isn't always what they do first.
  const say = n === 1 ? `${big(line(jobs[0]))}.` : step === 3 ? `First, ${line(jobs[0])}. Then ${line(jobs[1])}.` : step === 4 ? `Before you ${line(jobs[1])}, ${line(jobs[0])}.` : `First, ${line(jobs[0])}. Next, ${line(jobs[1])}. Last, ${line(jobs[2])}.`;
  return { say, tray, jobs };
}

/* Bird Band: hear a tune, play it back. */
export const BIRDS = [
  { name: "red", color: "#D9503F", hz: 392 },
  { name: "yellow", color: "#F2B93B", hz: 494 },
  { name: "green", color: "#5E9E4A", hz: 587 },
  { name: "blue", color: "#3FA7C9", hz: 784 },
] as const;
export function tune(step: Step, r: Rand = Math.random): number[] {
  const out: number[] = [];
  // Never the same bird three times running, so each note can be told apart.
  while (out.length < step + 1) {
    const n = Math.floor(r() * BIRDS.length);
    if (out.at(-1) !== n || out.at(-2) !== n) out.push(n);
  }
  return out;
}
