// The pieces every math week is made from. A problem always carries its own
// worked steps, so a miss can show how, and the first day can show one done.

export type Rng = () => number;
/** The same seed always makes the same problems. */
export function rng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const seedOf = (text: string) => [...text].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
export const int = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export const one = <T,>(r: Rng, list: readonly T[]) => list[Math.floor(r() * list.length)];
export function mix<T>(r: Rng, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export type Model =
  | { t: "dots"; a: number; b?: number; cross?: number }
  | { t: "line"; from: number; to: number; step: number; start: number; hops: number; by: number }
  | { t: "blocks"; h: number; t10: number; o: number }
  | { t: "clock"; h: number; m: number }
  | { t: "coins"; list: number[] }
  | { t: "bars"; rows: [string, number][] }
  | { t: "shape"; sides: number }
  | { t: "parts"; of: number; on: number }
  | { t: "array"; rows: number; cols: number }
  | { t: "rods"; a: [string, number]; b: [string, number] }
  | { t: "graph"; m: number; b: number }
  | { t: "triangle"; a: string; b: string; c: string };

export interface Problem {
  ask: string;
  /** How the voice says it, when the symbols would come out wrong. */
  say?: string;
  model?: Model;
  /** What counts as right. Typed in when there are no choices. */
  answer: string;
  choices?: string[];
  why: string[];
}
export type Gen = (r: Rng) => Problem;
export interface MathUnit {
  skill: string;
  teach: string;
  gen: Gen;
  /** The same math in a story. */
  story: Gen;
}

const WORDS: [RegExp, string][] = [[/−/g, " minus "], [/×/g, " times "], [/÷/g, " divided by "], [/=/g, " equals "], [/\+/g, " plus "], [/_/g, " blank "], [/¢/g, " cents"]];
export const aloud = (p: Problem) => p.say ?? WORDS.reduce((s, [a, b]) => s.replace(a, b), p.ask).replace(/\s+/g, " ");
/** The right one and the best wrong ones, with no repeats. */
export function choose(r: Rng, answer: string, wrong: (string | number)[]): string[] {
  const rest = [...new Set(wrong.map(String))].filter((w) => w !== answer).slice(0, 3);
  return mix(r, [answer, ...rest]);
}
export const near = (r: Rng, n: number, by = 1) => mix(r, [n + by, n - by, n + 2 * by, n - 2 * by].filter((x) => x >= 0));
export const neg = (n: number) => (n < 0 ? `−${-n}` : `${n}`);
/** " + 5" or " − 5" */
export const plus = (n: number) => (n < 0 ? ` − ${-n}` : ` + ${n}`);
/** "x", "−x" or "3x" */
export const times = (n: number, x = "x") => (n === 1 ? x : n === -1 ? `−${x}` : `${neg(n)}${x}`);
export const NAMES = ["Ana", "Ben", "Cam", "Dee", "Eli", "Fay", "Gus", "Ida", "Jo", "Kai", "Lena", "Max", "Nia", "Omar", "Rosa", "Theo"];
export const THINGS = ["shells", "stickers", "marbles", "books", "grapes", "cards", "rocks", "beads"];
