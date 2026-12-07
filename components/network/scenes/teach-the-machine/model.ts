// A tiny machine-learning lab: teach a computer to tell running shoes from
// basketball shoes using two things it can measure about each shoe.
//
// - x: how high the shoe comes up the ankle (0 = low-cut, 1 = high-top)
// - y: how heavy it is (0 = very light, 1 = very heavy)
//
// The "model" is a nearest-middle (nearest-centroid) classifier: it finds the
// middle of each group of examples and draws its dividing line halfway
// between them. It's about the simplest learner there is, and it shows the
// real ideas: it learns only from examples, more and better examples move the
// line to a better place, gaps in the examples become blind spots, and it
// still answers (confidently) about things it has never seen.
//
// No units, no real shoe data. Everything comes from a seeded generator so
// it's the same on every render and every device. Words come from copy.ts.

import { COPY } from "./copy";

export type Label = "run" | "hoop";
export type Kind = "run" | "hoop-high" | "hoop-low" | "custom";

export interface Shoe {
  id: string;
  label: Label;
  kind: Kind;
  /** Ankle height, 0..1. */
  x: number;
  /** Weight, 0..1. */
  y: number;
  /**
   * A tray shoe whose tag (its `label`) is wrong: it's really the other kind.
   * Teaching with it is the learner's mistake to catch.
   */
  mistagged?: boolean;
}

/**
 * The two answers, and the color each is drawn in. Both colors are well above
 * 4.5:1 against every surface of both course palettes (the lowest is about
 * 7:1, orange on the ember "raised" color); `readable()` below keeps that true
 * if a palette changes.
 */
export const LABELS: Record<Label, { name: string; plural: string; color: string }> = {
  run: { ...COPY.labels.run, color: "#5CC8FF" },
  hoop: { ...COPY.labels.hoop, color: "#FF9A3D" },
};

export const KIND_NAMES: Record<Kind, string> = COPY.kinds;

/** The groups the test is scored on, so a gap for one group can't hide in the average. */
export const GROUPS: { kind: Exclude<Kind, "custom">; name: string }[] = [
  { kind: "run", name: COPY.groups.run },
  { kind: "hoop-high", name: COPY.groups["hoop-high"] },
  { kind: "hoop-low", name: COPY.groups["hoop-low"] },
];

function luminance(hex: string): number {
  const n = hex.replace("#", "");
  const ch = (i: number) => {
    const c = parseInt(n.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * ch(0) + 0.7152 * ch(2) + 0.0722 * ch(4);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

/** A label's color, lightened toward white if it would ever fall under 4.5:1 on `bg`. */
export function readable(color: string, bg: string, min = 4.5): string {
  let c = color;
  for (let i = 0; i < 10 && contrast(c, bg) < min; i++) {
    const n = c.replace("#", "");
    const mix = (k: number) => Math.round(parseInt(n.slice(k, k + 2), 16) + (255 - parseInt(n.slice(k, k + 2), 16)) * 0.2);
    c = `#${[0, 2, 4].map((k) => mix(k).toString(16).padStart(2, "0")).join("")}`;
  }
  return c;
}

const RANGES: Record<Exclude<Kind, "custom">, { x: [number, number]; y: [number, number] }> = {
  run: { x: [0.05, 0.38], y: [0.06, 0.4] },
  "hoop-high": { x: [0.64, 0.95], y: [0.52, 0.92] },
  "hoop-low": { x: [0.08, 0.4], y: [0.6, 0.94] },
};

/** A small, fast, seeded random number generator (mulberry32). */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeShoe(kind: Exclude<Kind, "custom">, rand: () => number, id: string): Shoe {
  const r = RANGES[kind];
  return {
    id,
    kind,
    label: kind === "run" ? "run" : "hoop",
    x: r.x[0] + rand() * (r.x[1] - r.x[0]),
    y: r.y[0] + rand() * (r.y[1] - r.y[0]),
  };
}

/** Shoes the machine never trains on. It's graded on these. */
export const TEST_SET: Shoe[] = (() => {
  const rand = seeded(7);
  const out: Shoe[] = [];
  for (let i = 0; i < 16; i++) out.push(makeShoe("run", rand, `test-run-${i}`));
  for (let i = 0; i < 12; i++) out.push(makeShoe("hoop-high", rand, `test-high-${i}`));
  for (let i = 0; i < 12; i++) out.push(makeShoe("hoop-low", rand, `test-low-${i}`));
  return out;
})();

/** Examples where every basketball shoe is a high-top. */
export const LOPSIDED_SET: Shoe[] = (() => {
  const rand = seeded(99);
  const out: Shoe[] = [];
  for (let i = 0; i < 6; i++) out.push(makeShoe("run", rand, `lop-run-${i}`));
  for (let i = 0; i < 6; i++) out.push(makeShoe("hoop-high", rand, `lop-high-${i}`));
  return out;
})();

/**
 * The tray of shoes the member can teach with. A different (but repeatable)
 * order for each round, so a new challenge run isn't identical.
 */
export function makePool(round: number): Shoe[] {
  const rand = seeded(1000 + round * 7919);
  const kinds: Exclude<Kind, "custom">[] = [];
  for (let i = 0; i < 14; i++) kinds.push("run");
  for (let i = 0; i < 11; i++) kinds.push("hoop-high");
  for (let i = 0; i < 11; i++) kinds.push("hoop-low");
  // Shuffle (Fisher-Yates).
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  const shoes = kinds.map((k, i) => makeShoe(k, rand, `pool-${round}-${i}`));
  // A few shoes carry the wrong tag, two of them in the first tray, so
  // tapping at random teaches it something wrong: the learner checks each
  // tag against the shoe's two numbers before using it.
  for (const i of MISTAGGED_AT) {
    const s = shoes[i];
    shoes[i] = { ...s, label: s.label === "run" ? "hoop" : "run", mistagged: true };
  }
  return shoes;
}

/** Where the wrongly tagged shoes sit in a pool. */
const MISTAGGED_AT = [1, 4, 11];

/** True when every example's tag fits where it sits. */
export function allTagsRight(examples: Shoe[]): boolean {
  return examples.every((e) => !mislabeled(e));
}

export const TRAY_SIZE = 6;

/** Things the machine has never seen anything like. */
export interface Stranger {
  id: string;
  name: string;
  x: number;
  y: number;
  /** Why it fools the machine, after the guess is shown. */
  why: string;
}

export const STRANGERS: Stranger[] = [
  { id: "boot", ...COPY.strangers.boot, x: 0.93, y: 0.98 },
  { id: "flipflop", ...COPY.strangers.flipflop, x: 0.01, y: 0.02 },
];

export interface Model {
  /** Middle of the running-shoe examples. */
  run: [number, number];
  /** Middle of the basketball-shoe examples. */
  hoop: [number, number];
  /** The dividing line: n·p = c. Positive side is basketball. */
  n: [number, number];
  c: number;
}

/** Nearest-middle classifier. Needs at least one example of each kind. */
export function train(examples: Shoe[]): Model | null {
  const runs = examples.filter((e) => e.label === "run");
  const hoops = examples.filter((e) => e.label === "hoop");
  if (!runs.length || !hoops.length) return null;
  const mid = (s: Shoe[]): [number, number] => [
    s.reduce((t, e) => t + e.x, 0) / s.length,
    s.reduce((t, e) => t + e.y, 0) / s.length,
  ];
  const run = mid(runs);
  const hoop = mid(hoops);
  const n: [number, number] = [hoop[0] - run[0], hoop[1] - run[1]];
  // Two identical middles give no line at all. Nudge so there's always one.
  if (Math.hypot(n[0], n[1]) < 1e-6) n[1] = 1e-3;
  const c = (hoop[0] ** 2 + hoop[1] ** 2 - run[0] ** 2 - run[1] ** 2) / 2;
  return { run, hoop, n, c };
}

/** Signed distance from the line, in plane units. Positive means basketball. */
export function score(model: Model, x: number, y: number): number {
  return (model.n[0] * x + model.n[1] * y - model.c) / Math.hypot(model.n[0], model.n[1]);
}

export function classify(model: Model, x: number, y: number): Label {
  return score(model, x, y) > 0 ? "hoop" : "run";
}

export type Sureness = "very" | "fairly" | "not";

/** How sure it "feels": just how far from the line the point is. */
export function sureness(model: Model, x: number, y: number): Sureness {
  const d = Math.abs(score(model, x, y));
  return d > 0.15 ? "very" : d > 0.05 ? "fairly" : "not";
}

export const SURENESS_TEXT: Record<Sureness, string> = COPY.sureness;

export interface Grade {
  correct: number;
  total: number;
  /** 0..100, whole number. */
  percent: number;
  byGroup: Record<Exclude<Kind, "custom">, { correct: number; total: number }>;
  /** Ids of test shoes it got wrong. */
  wrong: Set<string>;
}

export function grade(model: Model | null): Grade | null {
  if (!model) return null;
  const byGroup = {
    run: { correct: 0, total: 0 },
    "hoop-high": { correct: 0, total: 0 },
    "hoop-low": { correct: 0, total: 0 },
  } as Grade["byGroup"];
  const wrong = new Set<string>();
  let correct = 0;
  for (const t of TEST_SET) {
    const g = byGroup[t.kind as Exclude<Kind, "custom">];
    g.total++;
    if (classify(model, t.x, t.y) === t.label) {
      correct++;
      g.correct++;
    } else {
      wrong.add(t.id);
    }
  }
  return { correct, total: TEST_SET.length, percent: Math.round((correct / TEST_SET.length) * 100), byGroup, wrong };
}

/** Where the dividing line crosses the edges of the 0..1 square, if it does. */
export function lineSegment(model: Model): [[number, number], [number, number]] | null {
  const [a, b] = model.n;
  const c = model.c;
  const pts: [number, number][] = [];
  const add = (x: number, y: number) => {
    if (x < -1e-9 || x > 1 + 1e-9 || y < -1e-9 || y > 1 + 1e-9) return;
    if (pts.some((p) => Math.abs(p[0] - x) < 1e-6 && Math.abs(p[1] - y) < 1e-6)) return;
    pts.push([Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))]);
  };
  if (Math.abs(b) > 1e-9) {
    add(0, c / b);
    add(1, (c - a) / b);
  }
  if (Math.abs(a) > 1e-9) {
    add(c / a, 0);
    add((c - b) / a, 1);
  }
  if (pts.length < 2) return null;
  return [pts[0], pts[1]];
}

/**
 * The part of the 0..1 square on one side of a line n·p = c, as a polygon
 * (clipped with one pass of Sutherland-Hodgman). Empty if none of it is.
 */
export function sidePolygon(n: [number, number], c: number, side: Label): [number, number][] {
  const sign = side === "hoop" ? 1 : -1;
  const f = (p: [number, number]) => sign * (n[0] * p[0] + n[1] * p[1] - c);
  const square: [number, number][] = [
    [0, 0],
    [1, 0],
    [1, 1],
    [0, 1],
  ];
  const out: [number, number][] = [];
  for (let i = 0; i < square.length; i++) {
    const a = square[i];
    const b = square[(i + 1) % square.length];
    const fa = f(a);
    const fb = f(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) {
      const t = fa / (fa - fb);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

/** Words for where a point sits, for announcing it: "ankle low, weight light". */
export function describe(x: number, y: number): { ankle: string; weight: string } {
  return {
    ankle: x < 1 / 3 ? COPY.ankle.low : x < 2 / 3 ? COPY.ankle.mid : COPY.ankle.high,
    weight: y < 1 / 3 ? COPY.weight.light : y < 2 / 3 ? COPY.weight.mid : COPY.weight.heavy,
  };
}

/** The example closest to a point, or null if there are none. */
export function nearest(examples: Shoe[], x: number, y: number): Shoe | null {
  let best: Shoe | null = null;
  let d = Infinity;
  for (const e of examples) {
    const de = (e.x - x) ** 2 + (e.y - y) ** 2;
    if (de < d) {
      d = de;
      best = e;
    }
  }
  return best;
}

/** Clamp a tapped point to the plane, with a little margin from the edges. */
export function clampPoint(x: number, y: number): [number, number] {
  const c = (v: number) => Math.min(0.98, Math.max(0.02, v));
  return [c(x), c(y)];
}

/**
 * True when an example is labeled against where it sits: a "running shoe"
 * placed among the basketball shoes, or the other way round. Shoes in the
 * gaps between groups could be either, so they never count.
 */
export function mislabeled(shoe: Shoe): boolean {
  const inside = (kind: Exclude<Kind, "custom">) => {
    const r = RANGES[kind];
    return shoe.x >= r.x[0] && shoe.x <= r.x[1] && shoe.y >= r.y[0] && shoe.y <= r.y[1];
  };
  const runSpot = inside("run");
  const hoopSpot = inside("hoop-high") || inside("hoop-low");
  return shoe.label === "run" ? hoopSpot && !runSpot : runSpot && !hoopSpot;
}

/**
 * The tray shoe that would help most right now: the one whose test score is
 * highest once it's added. Before there's a model, a shoe of the missing kind.
 */
export function bestNext(examples: Shoe[], tray: Shoe[]): Shoe | null {
  let best: Shoe | null = null;
  let bestScore = -Infinity;
  const has = (label: Label) => examples.some((e) => e.label === label);
  for (const s of tray) {
    // Never point at a shoe with the wrong tag.
    if (mislabeled(s)) continue;
    const g = grade(train([...examples, s]));
    const value = g ? g.percent : has(s.label) ? -1 : 0;
    if (value > bestScore) {
      bestScore = value;
      best = s;
    }
  }
  return best;
}
