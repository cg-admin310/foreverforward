// Makes the workbook pages. The same number always makes the same page, so the
// answers match what got printed.

import { shuffle } from "./games";
import type { PicId } from "./pics";
import type { Band } from "./activities";

export function dice(seed: number) {
  let a = (seed * 2654435761) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Rand = () => number;
const int = (r: Rand, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const SIDE = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const;

export interface Maze { n: number; /** For each square: is there a wall on the right, and on the bottom? */ right: boolean[]; down: boolean[]; path: number[] }
/** One way through, and every square can be reached. */
export function maze(seed: number, band: Band): Maze {
  const r = dice(seed);
  const n = band === "k2" ? 8 : 15;
  const right = Array<boolean>(n * n).fill(true);
  const down = Array<boolean>(n * n).fill(true);
  const from = Array<number>(n * n).fill(-1);
  const stack = [0];
  from[0] = 0;
  while (stack.length) {
    const at = stack[stack.length - 1];
    const x = at % n;
    const y = (at - x) / n;
    const go = shuffle(r, [0, 1, 2, 3]).find((d) => {
      const [i, j] = [x + SIDE[d][0], y + SIDE[d][1]];
      return i >= 0 && j >= 0 && i < n && j < n && from[j * n + i] < 0;
    });
    if (go === undefined) {
      stack.pop();
      continue;
    }
    const to = at + SIDE[go][0] + SIDE[go][1] * n;
    if (go === 1) right[at] = false;
    if (go === 3) right[to] = false;
    if (go === 2) down[at] = false;
    if (go === 0) down[to] = false;
    from[to] = at;
    stack.push(to);
  }
  const path = [n * n - 1];
  while (path[0] !== 0) path.unshift(from[path[0]]);
  return { n, right, down, path };
}

const HUNT: Record<Band, string[]> = {
  k2: ["CAT", "SUN", "BEE", "FROG", "FISH", "STAR", "TREE", "MOON", "BIRD", "BOAT", "HAT", "BUS", "SEED", "RAIN"],
  g35: ["PLANET", "ROCKET", "ROBOT", "CABLE", "SCREEN", "SIGNAL", "GARDEN", "BRIDGE", "WHALE", "TURTLE", "NETWORK", "CODE", "MEMORY", "SEEDLING", "CLOUD", "BATTERY"],
};
export interface Hunt { n: number; grid: string[]; words: string[]; found: Set<number> }
export function wordHunt(seed: number, band: Band): Hunt {
  const n = band === "k2" ? 8 : 12;
  const want = band === "k2" ? 6 : 9;
  const ways = band === "k2" ? [[1, 0], [0, 1]] : [[1, 0], [0, 1], [1, 1]];
  // Now and then the words don't fit. Then it starts over with fresh dice.
  for (let go = 0; ; go++) {
    const r = dice(seed * 101 + go);
    const grid = Array<string>(n * n).fill("");
    const found = new Set<number>();
    const words = shuffle(r, HUNT[band]).slice(0, want);
    const ok = words.every((w) => {
      for (let t = 0; t < 120; t++) {
        const [dx, dy] = ways[int(r, 0, ways.length - 1)];
        const x = int(r, 0, n - 1 - dx * (w.length - 1));
        const y = int(r, 0, n - 1 - dy * (w.length - 1));
        const at = [...w].map((_, i) => (y + dy * i) * n + x + dx * i);
        if (at.some((p, i) => grid[p] && grid[p] !== w[i])) continue;
        at.forEach((p, i) => {
          grid[p] = w[i];
          found.add(p);
        });
        return true;
      }
      return false;
    });
    if (!ok) continue;
    // No vowels in between, so nothing else gets spelled by accident.
    const full = grid.map((c) => c || "BCDGHJKLMNPRSTVWZ"[int(r, 0, 16)]);
    // Each word has to be there exactly once, or a kid finds one we don't count.
    const times = (w: string) => full.flatMap((_, p) => [[1, 0], [0, 1], [1, 1]].filter(([dx, dy]) => p % n + dx * (w.length - 1) < n && Math.floor(p / n) + dy * (w.length - 1) < n && [...w].every((c, i) => full[p + i * (dx + dy * n)] === c))).length;
    if (words.every((w) => times(w) === 1)) return { n, words: words.sort(), found, grid: full };
  }
}

export const COUNT: PicId[] = ["apple", "star", "fish", "ladybug", "cookie", "flower", "shell", "frog"];
export interface Sum { pic: PicId; a: number; b: number; kind: "count" | "add" | "times" | "share"; answer: number }
export function numbers(seed: number, band: Band): Sum[] {
  const r = dice(seed);
  const pics = shuffle(r, COUNT);
  if (band === "k2") return [0, 1, 2, 3, 4, 5].map((i): Sum => {
    if (i < 3) {
      const a = int(r, 3 + i, 6 + i * 2);
      return { pic: pics[i], a, b: 0, kind: "count", answer: a };
    }
    const [a, b] = [int(r, 1, 5), int(r, 1, 5)];
    return { pic: pics[i], a, b, kind: "add", answer: a + b };
  });
  return [0, 1, 2, 3, 4, 5].map((i): Sum => {
    const [a, b] = [int(r, 2, 5), int(r, 3, 8)];
    return i < 3 ? { pic: pics[i], a, b, kind: "times", answer: a * b } : { pic: pics[i], a: a * b, b: a, kind: "share", answer: b };
  });
}

export interface Row { seen: (PicId | number)[]; next: (PicId | number)[] }
export function patterns(seed: number, band: Band): Row[] {
  const r = dice(seed);
  const row = (all: (PicId | number)[], hide: number): Row => ({ seen: all.slice(0, all.length - hide), next: all.slice(-hide) });
  const units = band === "k2" ? ["AB", "AAB", "ABC", "ABB", "AB"] : ["ABAC", "AABC"];
  const out = units.map((u) => {
    const [A, B, C] = shuffle(r, COUNT);
    const long = [...u.repeat(6)].slice(0, 8).map((k) => (k === "A" ? A : k === "B" ? B : C));
    return row(long, 2);
  });
  if (band === "k2") return out;
  const start = int(r, 2, 9);
  const step = int(r, 3, 9);
  const down = int(r, 2, 6);
  const one = int(r, 1, 3);
  return [
    ...out,
    row(Array.from({ length: 7 }, (_, i) => start + step * i), 2),
    row(Array.from({ length: 7 }, (_, i) => 60 + start - down * i), 2),
    row(Array.from({ length: 6 }, (_, i) => one * 2 ** i), 2),
  ];
}

export interface Trip { n: number; start: number; goal: number; rocks: number[]; /** 0 up, 1 right, 2 down, 3 left. One of the shortest ways. */ steps: number[] }
export function robotTrip(seed: number, band: Band): Trip {
  const n = band === "k2" ? 5 : 7;
  const count = band === "k2" ? 5 : 14;
  for (let go = 0; ; go++) {
    const r = dice(seed * 131 + go);
    const [start, goal, ...rest] = shuffle(r, Array.from({ length: n * n }, (_, i) => i));
    const rocks = rest.slice(0, count);
    const from = new Map<number, [number, number]>([[start, [-1, -1]]]);
    const line = [start];
    for (const at of line) {
      const x = at % n;
      const y = (at - x) / n;
      SIDE.forEach(([dx, dy], d) => {
        const to = (y + dy) * n + x + dx;
        if (x + dx < 0 || y + dy < 0 || x + dx >= n || y + dy >= n || rocks.includes(to) || from.has(to)) return;
        from.set(to, [at, d]);
        line.push(to);
      });
    }
    const steps: number[] = [];
    for (let at = goal; from.has(at) && at !== start; at = from.get(at)![0]) steps.unshift(from.get(at)![1]);
    if (steps.length >= (band === "k2" ? 4 : 8)) return { n, start, goal, rocks, steps };
  }
}

const TRACE: [string, PicId][] = [["cat", "cat"], ["sun", "sun"], ["bee", "bee"], ["bus", "bus"], ["fish", "fish"], ["star", "star"], ["frog", "frog"], ["tree", "tree"], ["moon", "moon"], ["bird", "bird"], ["hat", "hat"], ["boat", "boat"], ["key", "key"], ["crab", "crab"], ["seed", "seed"]];
export const traceWords = (seed: number) => shuffle(dice(seed), TRACE).slice(0, 4);

const SECRETS = ["ROBOTS NEED A PLAN", "READ ONE MORE PAGE", "THE BROKEN ONE IS A CLUE", "LOOK UP TONIGHT", "ASK A GOOD QUESTION", "SHARE WHAT YOU LEARN", "SMALL SEEDS GROW BIG", "TEST IT THEN FIX IT", "YOU CAN BUILD THAT"];
/** Every letter gets its own number, in mixed-up order. */
export function secret(seed: number) {
  const r = dice(seed);
  const text = SECRETS[int(r, 0, SECRETS.length - 1)];
  const letters = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];
  const nums = shuffle(r, letters.map((_, i) => i + 1));
  return { text, key: letters.map((l, i) => [l, nums[i]] as const) };
}
