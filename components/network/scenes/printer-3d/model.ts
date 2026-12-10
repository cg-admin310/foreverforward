// 3D printing as data: four small objects, how a slicer cuts each one into
// layers and plans a path for every layer, and what the settings cost in time
// and plastic.
//
// Everything is in millimeters, on a typical consumer FDM printer printing PLA:
// - A 0.4 mm nozzle lays a line of plastic about 0.45 mm wide.
// - Every layer gets two outline walls; the infill pattern fills the inside.
// - Walls print slower than infill (about 25 vs 45 mm/s once acceleration on
//   short moves is counted), and every layer change costs a few seconds.
// - PLA weighs about 1.24 g per cubic centimeter; filament is 1.75 mm across.
// - Overhangs leaning out more than about 45 degrees need supports.
//
// Estimates are rounded and labeled "about": real slicers add solid top and
// bottom layers, travel moves and warm-up, so their numbers differ a little.

import { COPY } from "./copy";

export type ObjectId = "stand" | "keychain" | "gear" | "arch";
/** The parts of the printer a learner can tap to find out what they do. */
export type PartId = "nozzle" | "bed" | "spool" | "screen";
export const PART_IDS: PartId[] = ["nozzle", "bed", "spool", "screen"];
/** Typical temperatures for PLA, in degrees Celsius. */
export const NOZZLE_C = 200;
export const BED_C = 60;
export const ROOM_C = 25;
export type LayerHeight = 0.1 | 0.2 | 0.3;
export type Infill = 10 | 20 | 50 | 100;
export type Stage = "model" | "sliced" | "printer";

export interface Settings {
  layerHeight: LayerHeight;
  infill: Infill;
  supports: boolean;
}

export const LAYER_HEIGHTS: LayerHeight[] = [0.1, 0.2, 0.3];
export const INFILLS: Infill[] = [10, 20, 50, 100];
export const DEFAULT_SETTINGS: Settings = { layerHeight: 0.2, infill: 20, supports: false };

export const LINE_W = 0.45;
const WALLS = 2;
const WALL_SPEED = 25;
const INFILL_SPEED = 45;
const LAYER_SECONDS = 4;
const PLA_DENSITY = 1.24;
const FILAMENT_AREA = Math.PI * 0.875 * 0.875;
/** How far infill stops short of the outline: the two walls. */
const INSET = WALLS * LINE_W;

export type Pt = [number, number];
/** A line the nozzle draws: x1, y1, x2, y2. */
export type Seg = [number, number, number, number];

/** A solid piece of a layer. Rects draw as boxes; shapes are extruded outlines with holes. */
export type Solid =
  | { kind: "rect"; x0: number; y0: number; x1: number; y1: number }
  | { kind: "shape"; outer: Pt[]; holes: Pt[][] };

/** One horizontal cut through the object. */
export interface Section {
  /** Every boundary: outlines counter-clockwise, holes clockwise. */
  loops: Pt[][];
  solids: Solid[];
}

export interface SupportColumn {
  x: number;
  y: number;
  /** Top of the column, just under the part. */
  h: number;
}

export interface PrintObject {
  id: ObjectId;
  name: string;
  /** For the middle of a sentence. */
  short: string;
  blurb: string;
  size: { w: number; d: number; h: number };
  /** Real layers are too thin to see at this size; the picture groups this many (at 0.1 mm). */
  bandEvery: number;
  section: (z: number) => Section;
  /** Columns a slicer would add under steep overhangs. Empty when nothing needs them. */
  supports: SupportColumn[];
}

/* ----------------------------------------------------------------------------
 * Geometry helpers
 * ------------------------------------------------------------------------- */

const rectLoop = (x0: number, y0: number, x1: number, y1: number): Pt[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];

export function signedArea(loop: Pt[]): number {
  let a = 0;
  for (let i = 0; i < loop.length; i++) {
    const [x1, y1] = loop[i];
    const [x2, y2] = loop[(i + 1) % loop.length];
    a += x1 * y2 - x2 * y1;
  }
  return a / 2;
}

function loopLength(loop: Pt[]): number {
  let l = 0;
  for (let i = 0; i < loop.length; i++) {
    const [x1, y1] = loop[i];
    const [x2, y2] = loop[(i + 1) % loop.length];
    l += Math.hypot(x2 - x1, y2 - y1);
  }
  return l;
}

function circle(cx: number, cy: number, r: number, n: number, clockwise: boolean): Pt[] {
  return Array.from({ length: n }, (_, i) => {
    const a = ((clockwise ? -i : i) / n) * Math.PI * 2;
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r] as Pt;
  });
}

function roundedRect(w: number, d: number, r: number): Pt[] {
  const pts: Pt[] = [];
  const corners: [number, number, number][] = [
    [w / 2 - r, -d / 2 + r, -Math.PI / 2],
    [w / 2 - r, d / 2 - r, 0],
    [-w / 2 + r, d / 2 - r, Math.PI / 2],
    [-w / 2 + r, -d / 2 + r, Math.PI],
  ];
  for (const [cx, cy, a0] of corners) {
    for (let i = 0; i <= 5; i++) {
      const a = a0 + (i / 5) * (Math.PI / 2);
      pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  }
  return pts;
}

const rectSection = (rects: [number, number, number, number][]): Section => ({
  loops: rects.map(([x0, y0, x1, y1]) => rectLoop(x0, y0, x1, y1)),
  solids: rects.map(([x0, y0, x1, y1]) => ({ kind: "rect" as const, x0, y0, x1, y1 })),
});

/* ----------------------------------------------------------------------------
 * Block letters for the keychain (3 wide, 5 tall)
 * ------------------------------------------------------------------------- */

const FONT: Record<string, string[]> = {
  A: [".#.", "#.#", "###", "#.#", "#.#"],
  B: ["##.", "#.#", "##.", "#.#", "##."],
  C: [".##", "#..", "#..", "#..", ".##"],
  D: ["##.", "#.#", "#.#", "#.#", "##."],
  E: ["###", "#..", "##.", "#..", "###"],
  F: ["###", "#..", "##.", "#..", "#.."],
  G: [".##", "#..", "#.#", "#.#", ".##"],
  H: ["#.#", "#.#", "###", "#.#", "#.#"],
  I: ["###", ".#.", ".#.", ".#.", "###"],
  J: ["..#", "..#", "..#", "#.#", ".#."],
  K: ["#.#", "#.#", "##.", "#.#", "#.#"],
  L: ["#..", "#..", "#..", "#..", "###"],
  M: ["#.#", "###", "###", "#.#", "#.#"],
  N: ["##.", "#.#", "#.#", "#.#", "#.#"],
  O: [".#.", "#.#", "#.#", "#.#", ".#."],
  P: ["##.", "#.#", "##.", "#..", "#.."],
  Q: [".#.", "#.#", "#.#", "##.", ".##"],
  R: ["##.", "#.#", "##.", "#.#", "#.#"],
  S: [".##", "#..", ".#.", "..#", "##."],
  T: ["###", ".#.", ".#.", ".#.", ".#."],
  U: ["#.#", "#.#", "#.#", "#.#", "###"],
  V: ["#.#", "#.#", "#.#", "#.#", ".#."],
  W: ["#.#", "#.#", "###", "###", "#.#"],
  X: ["#.#", "#.#", ".#.", "#.#", "#.#"],
  Y: ["#.#", "#.#", ".#.", ".#.", ".#."],
  Z: ["###", "..#", ".#.", "#..", "###"],
};

function glyph(ch: string): boolean[][] {
  const rows = FONT[ch] ?? FONT.F;
  return rows.map((row) => row.split("").map((c) => c === "#"));
}

/** The first letters of the brand's first two words, or FF. */
export function initialsOf(name: string): string {
  const letters = name
    .split(/\s+/)
    .map((w) => w.replace(/[^A-Za-z]/g, "").charAt(0).toUpperCase())
    .filter((c) => c >= "A" && c <= "Z");
  return letters.slice(0, 2).join("") || "FF";
}

/**
 * Turns filled pixels into outline loops (for the toolpath) and row strips
 * (for drawing). Each filled cell contributes the edges it doesn't share with
 * a filled neighbor; those edges are chained into closed loops.
 */
function pixelSection(cells: Set<string>, size: number, ox: number, oy: number): Section {
  const has = (i: number, j: number) => cells.has(`${i},${j}`);
  const edges = new Map<string, Pt[]>();
  const add = (a: Pt, b: Pt) => {
    const k = `${a[0]},${a[1]}`;
    const list = edges.get(k) ?? [];
    list.push(b);
    edges.set(k, list);
  };
  let count = 0;
  for (const key of cells) {
    const [i, j] = key.split(",").map(Number);
    if (!has(i, j - 1)) add([i, j], [i + 1, j]);
    if (!has(i + 1, j)) add([i + 1, j], [i + 1, j + 1]);
    if (!has(i, j + 1)) add([i + 1, j + 1], [i, j + 1]);
    if (!has(i - 1, j)) add([i, j + 1], [i, j]);
    count++;
  }
  const loops: Pt[][] = [];
  let guard = count * 8 + 8;
  for (const [startKey, list] of edges) {
    while (list.length && guard-- > 0) {
      const start = startKey.split(",").map(Number) as Pt;
      let prev = start;
      let cur = list.shift()!;
      const loop: Pt[] = [start];
      while (!(cur[0] === start[0] && cur[1] === start[1]) && guard-- > 0) {
        loop.push(cur);
        const out = edges.get(`${cur[0]},${cur[1]}`) ?? [];
        if (!out.length) break;
        // Where two cells touch only at a corner, keep to the tightest left turn
        // so each cell's outline stays its own loop.
        const din: Pt = [cur[0] - prev[0], cur[1] - prev[1]];
        let best = 0;
        let bestScore = -Infinity;
        out.forEach((n, idx) => {
          const dout: Pt = [n[0] - cur[0], n[1] - cur[1]];
          const cross = din[0] * dout[1] - din[1] * dout[0];
          const dot = din[0] * dout[0] + din[1] * dout[1];
          const score = cross > 0 ? 2 : dot > 0 ? 1 : 0;
          if (score > bestScore) {
            bestScore = score;
            best = idx;
          }
        });
        prev = cur;
        cur = out.splice(best, 1)[0];
      }
      // Drop points in the middle of straight runs.
      const simple = loop.filter((p, k) => {
        const a = loop[(k - 1 + loop.length) % loop.length];
        const b = loop[(k + 1) % loop.length];
        return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) !== 0;
      });
      if (simple.length >= 3) loops.push(simple.map(([i, j]) => [ox + i * size, oy + j * size] as Pt));
    }
  }
  const solids: Solid[] = [];
  const rows = new Map<number, number[]>();
  for (const key of cells) {
    const [i, j] = key.split(",").map(Number);
    rows.set(j, [...(rows.get(j) ?? []), i]);
  }
  for (const [j, is] of rows) {
    is.sort((a, b) => a - b);
    let runStart = is[0];
    for (let k = 1; k <= is.length; k++) {
      if (k === is.length || is[k] !== is[k - 1] + 1) {
        solids.push({ kind: "rect", x0: ox + runStart * size, y0: oy + j * size, x1: ox + (is[k - 1] + 1) * size, y1: oy + (j + 1) * size });
        if (k < is.length) runStart = is[k];
      }
    }
  }
  return { loops, solids };
}

/* ----------------------------------------------------------------------------
 * The four objects
 * ------------------------------------------------------------------------- */

// The arch: 50 mm wide, 15 deep, 32 tall, with a round opening 30 mm across.
const ARCH = { halfW: 25, halfD: 7.5, h: 32, r: 15, spring: 8 };
/** Past this far from the middle, the arch's underside leans less than 45 degrees and holds itself up. */
export const ARCH_SUPPORT_X = ARCH.r / Math.SQRT2;
/** Height where the underside starts leaning out more than 45 degrees. */
export const ARCH_FAIL_Z = ARCH.spring + ARCH_SUPPORT_X;
/** How far the worst of the underside droops without supports, in mm. */
export const SAG_MM = 4;

export const archUnderside = (x: number) => ARCH.spring + Math.sqrt(Math.max(0, ARCH.r * ARCH.r - x * x));

function archOpening(z: number): number {
  if (z < ARCH.spring) return ARCH.r;
  const dz = z - ARCH.spring;
  return dz >= ARCH.r ? 0 : Math.sqrt(ARCH.r * ARCH.r - dz * dz);
}

const SUPPORT_CELL = 3 * 4.5;
const SUPPORT_DENSITY = 0.15;
export const SUPPORT_SIZE = 1.4;

export function makeObjects(initials: string): Record<ObjectId, PrintObject> {
  // Keychain letters, centered in the space right of the key ring hole.
  const px = 2.2;
  const chars = initials.slice(0, 2).split("");
  const cols = chars.length * 4 - 1;
  const cells = new Set<string>();
  chars.forEach((ch, n) => {
    const g = glyph(ch);
    g.forEach((row, r) =>
      row.forEach((on, c) => {
        if (on) cells.add(`${n * 4 + c},${4 - r}`);
      })
    );
  });
  const letters = pixelSection(cells, px, 4 - (cols * px) / 2, -2.5 * px);
  const slabOuter = roundedRect(50, 18, 4);
  const ringHole = circle(-19, 0, 2.5, 20, true);

  // A spur gear: 12 teeth, 30 mm across, with a 6 mm hole for a shaft.
  const gearOuter: Pt[] = [];
  const teeth = 12;
  const p = (Math.PI * 2) / teeth;
  const polar = (r: number, a: number): Pt => [Math.cos(a) * r, Math.sin(a) * r];
  for (let k = 0; k < teeth; k++) {
    const c = k * p;
    gearOuter.push(polar(12.4, c - 0.3 * p), polar(15, c - 0.14 * p), polar(15, c + 0.14 * p), polar(12.4, c + 0.3 * p), polar(12.4, c + 0.5 * p));
  }
  const gearHole = circle(0, 0, 3, 20, true);

  const archColumns: SupportColumn[] = [];
  for (const x of [-9, -6, -3, 0, 3, 6, 9]) {
    for (const y of [-4.5, 0, 4.5]) archColumns.push({ x, y, h: archUnderside(x) - 0.3 });
  }

  return {
    stand: {
      id: "stand",
      name: COPY.objects.stand.name,
      short: COPY.objects.stand.short,
      blurb: COPY.objects.stand.blurb,
      size: { w: 70, d: 60, h: 62 },
      bandEvery: 11,
      supports: [],
      section: (z) => {
        if (z < 5) return rectSection([[-35, -30, 35, 30]]);
        const c = 2 - (z - 5) * 0.45;
        const back: [number, number, number, number] = [c - 3, -30, c + 3, 30];
        return rectSection(z < 14 ? [back, [20, -30, 26, 30]] : [back]);
      },
    },
    keychain: {
      id: "keychain",
      name: COPY.objects.keychain.name,
      short: COPY.objects.keychain.short,
      blurb: COPY.objects.keychain.blurb(initials.slice(0, 2)),
      size: { w: 50, d: 18, h: 5 },
      bandEvery: 1,
      supports: [],
      section: (z) =>
        z < 3
          ? { loops: [slabOuter, ringHole], solids: [{ kind: "shape", outer: slabOuter, holes: [ringHole] }] }
          : letters,
    },
    gear: {
      id: "gear",
      name: COPY.objects.gear.name,
      short: COPY.objects.gear.short,
      blurb: COPY.objects.gear.blurb,
      size: { w: 30, d: 30, h: 8 },
      bandEvery: 2,
      supports: [],
      section: () => ({ loops: [gearOuter, gearHole], solids: [{ kind: "shape", outer: gearOuter, holes: [gearHole] }] }),
    },
    arch: {
      id: "arch",
      name: COPY.objects.arch.name,
      short: COPY.objects.arch.short,
      blurb: COPY.objects.arch.blurb,
      size: { w: 50, d: 15, h: 32 },
      bandEvery: 6,
      supports: archColumns,
      section: (z) => {
        const w = archOpening(z);
        const { halfW, halfD } = ARCH;
        return rectSection(w > 0.05 ? [[-halfW, -halfD, -w, halfD], [w, -halfD, halfW, halfD]] : [[-halfW, -halfD, halfW, halfD]]);
      },
    },
  };
}

export const OBJECT_IDS: ObjectId[] = ["stand", "keychain", "gear", "arch"];

/* ----------------------------------------------------------------------------
 * Slicing
 * ------------------------------------------------------------------------- */

export const layerCount = (obj: PrintObject, lh: LayerHeight) => Math.max(1, Math.round(obj.size.h / lh));
const layerZ = (i: number, lh: LayerHeight) => (i + 0.5) * lh;

/** Whether this print will sag: an overhang with nothing under it. */
export const willSag = (obj: PrintObject, s: Settings) => obj.supports.length > 0 && !s.supports;
export const usesSupports = (obj: PrintObject, s: Settings) => obj.supports.length > 0 && s.supports;

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  z0: number;
  z1: number;
  /** Leans out too far with nothing underneath. */
  risk: boolean;
  /** How far it droops if printed like this, in mm. */
  drop: number;
}

export interface ShapePiece {
  outer: Pt[];
  holes: Pt[][];
  z0: number;
  z1: number;
}

/** A group of layers drawn as one slab, so layers can be seen at this size. */
export interface Band {
  index: number;
  firstLayer: number;
  lastLayer: number;
  z0: number;
  z1: number;
  boxes: Box[];
  shapes: ShapePiece[];
  supports: Box[];
}

/** Same grouping at every layer height, so thinner layers show as more slices. */
export const bandSize = (obj: PrintObject) => Math.max(1, obj.bandEvery);

export function sliceBands(obj: PrintObject, s: Settings): Band[] {
  const lh = s.layerHeight;
  const n = layerCount(obj, lh);
  const g = bandSize(obj);
  const sag = willSag(obj, s);
  const bands: Band[] = [];
  for (let b = 0; b * g < n; b++) {
    const first = b * g;
    const last = Math.min(n - 1, first + g - 1);
    const z0 = first * lh;
    const z1 = (last + 1) * lh;
    const zm = (z0 + z1) / 2;
    const sec = obj.section(zm);
    const boxes: Box[] = [];
    const shapes: ShapePiece[] = [];
    for (const solid of sec.solids) {
      if (solid.kind === "shape") {
        shapes.push({ outer: solid.outer, holes: solid.holes, z0, z1 });
        continue;
      }
      const { x0, y0, x1, y1 } = solid;
      // The arch's inner overhang, cut into strips so it can droop.
      const reach = ARCH_SUPPORT_X;
      if (sag && zm > ARCH_FAIL_Z && x0 < reach && x1 > -reach) {
        const cuts = [x0, Math.max(x0, -reach), Math.min(x1, reach), x1];
        if (cuts[1] > cuts[0]) boxes.push({ x0: cuts[0], y0, x1: cuts[1], y1, z0, z1, risk: false, drop: 0 });
        if (cuts[3] > cuts[2]) boxes.push({ x0: cuts[2], y0, x1: cuts[3], y1, z0, z1, risk: false, drop: 0 });
        const steps = Math.max(1, Math.ceil((cuts[2] - cuts[1]) / 1.5));
        const w = (cuts[2] - cuts[1]) / steps;
        for (let k = 0; k < steps; k++) {
          const sx0 = cuts[1] + k * w;
          const xm = sx0 + w / 2;
          const above = zm - archUnderside(xm);
          const risk = above < 4;
          const drop = risk ? SAG_MM * (1 - (xm / reach) ** 2) * (1 - Math.max(0, above) / 4) : 0;
          boxes.push({ x0: sx0, y0, x1: sx0 + w, y1, z0, z1, risk, drop });
        }
      } else {
        boxes.push({ x0, y0, x1, y1, z0, z1, risk: false, drop: 0 });
      }
    }
    const supports: Box[] = [];
    if (usesSupports(obj, s)) {
      for (const c of obj.supports) {
        if (c.h <= z0) continue;
        const hs = SUPPORT_SIZE / 2;
        supports.push({ x0: c.x - hs, y0: c.y - hs, x1: c.x + hs, y1: c.y + hs, z0, z1: Math.min(z1, c.h), risk: false, drop: 0 });
      }
    }
    bands.push({ index: b, firstLayer: first, lastLayer: last, z0, z1, boxes, shapes, supports });
  }
  return bands;
}

export const bandOfLayer = (obj: PrintObject, layer: number) => Math.floor(layer / bandSize(obj));

/** The band the overhang first fails in, or -1. */
export function failBand(bands: Band[]): number {
  return bands.findIndex((b) => b.boxes.some((x) => x.risk));
}

/* ----------------------------------------------------------------------------
 * Toolpaths
 * ------------------------------------------------------------------------- */

export interface Toolpath {
  walls: Pt[][];
  infill: Seg[];
  support: Pt[][];
  /** Everything in the order the nozzle draws it. */
  order: Seg[];
  /** Running length at the end of each segment in `order`. */
  cumulative: number[];
  length: number;
}

/**
 * Infill lines: parallel lines at the chosen spacing, clipped to the inside
 * of the outline (even-odd, so holes stay empty) and pulled in to leave room
 * for the walls. The direction flips 90 degrees every layer, like a
 * rectilinear pattern.
 */
function infillLines(loops: Pt[][], spacing: number, angle: number): Seg[] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const rot = ([x, y]: Pt): Pt => [x * cos + y * sin, -x * sin + y * cos];
  const back = (x: number, y: number): Pt => [x * cos - y * sin, x * sin + y * cos];
  const rl = loops.map((l) => l.map(rot));
  let minY = Infinity;
  let maxY = -Infinity;
  for (const l of rl) for (const [, y] of l) {
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const segs: Seg[] = [];
  let flip = false;
  for (let y = Math.ceil(minY / spacing) * spacing + spacing * 0.5; y < maxY; y += spacing) {
    const xs: number[] = [];
    for (const l of rl) {
      for (let i = 0; i < l.length; i++) {
        const [x1, y1] = l[i];
        const [x2, y2] = l[(i + 1) % l.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
      }
    }
    xs.sort((a, b) => a - b);
    const row: Seg[] = [];
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const a = xs[k] + INSET;
      const b = xs[k + 1] - INSET;
      if (b - a < 0.3) continue;
      const p = back(a, y);
      const q = back(b, y);
      row.push([p[0], p[1], q[0], q[1]]);
    }
    // Zigzag: every other row runs the other way.
    if (flip) row.reverse().forEach((s, i) => (row[i] = [s[2], s[3], s[0], s[1]]));
    segs.push(...row);
    flip = !flip;
  }
  return segs;
}

export function toolpath(obj: PrintObject, s: Settings, layer: number): Toolpath {
  const z = layerZ(layer, s.layerHeight);
  const sec = obj.section(z);
  const spacing = LINE_W / (s.infill / 100);
  const infill = infillLines(sec.loops, spacing, layer % 2 === 0 ? Math.PI / 4 : -Math.PI / 4);
  const support: Pt[][] = usesSupports(obj, s)
    ? obj.supports
        .filter((c) => c.h > z)
        .map((c) => {
          const h = SUPPORT_SIZE / 2;
          return rectLoop(c.x - h, c.y - h, c.x + h, c.y + h);
        })
    : [];
  const order: Seg[] = [];
  const loopSegs = (l: Pt[]) =>
    l.forEach((p, i) => {
      const q = l[(i + 1) % l.length];
      order.push([p[0], p[1], q[0], q[1]]);
    });
  sec.loops.forEach(loopSegs);
  order.push(...infill);
  support.forEach(loopSegs);
  const cumulative: number[] = [];
  let length = 0;
  for (const [x1, y1, x2, y2] of order) {
    length += Math.hypot(x2 - x1, y2 - y1);
    cumulative.push(length);
  }
  return { walls: sec.loops, infill, support, order, cumulative, length };
}

/** How many segments are finished at this fraction, and where the nozzle is. */
export function pathProgress(path: Toolpath, frac: number): { done: number; at: Pt } {
  if (!path.order.length) return { done: 0, at: [0, 0] };
  const s = Math.max(0, Math.min(1, frac)) * path.length;
  let i = 0;
  while (i < path.cumulative.length - 1 && path.cumulative[i] < s) i++;
  const [x1, y1, x2, y2] = path.order[i];
  const start = i === 0 ? 0 : path.cumulative[i - 1];
  const len = path.cumulative[i] - start || 1;
  const t = Math.max(0, Math.min(1, (s - start) / len));
  return { done: path.cumulative[i] <= s ? i + 1 : i, at: [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t] };
}

/* ----------------------------------------------------------------------------
 * Estimates
 * ------------------------------------------------------------------------- */

export interface Estimate {
  seconds: number;
  grams: number;
  meters: number;
  layers: number;
  supportSeconds: number;
  supportGrams: number;
}

export function estimate(obj: PrintObject, s: Settings): Estimate {
  const lh = s.layerHeight;
  const n = layerCount(obj, lh);
  const f = s.infill / 100;
  const withSupports = usesSupports(obj, s);
  let seconds = 0;
  let volume = 0;
  let supportSeconds = 0;
  let supportVolume = 0;
  for (let i = 0; i < n; i++) {
    const z = layerZ(i, lh);
    const sec = obj.section(z);
    let area = 0;
    let perimeter = 0;
    for (const l of sec.loops) {
      area += signedArea(l);
      perimeter += loopLength(l);
    }
    area = Math.abs(area);
    const wallLen = perimeter * WALLS;
    const wallArea = Math.min(area, wallLen * LINE_W);
    const inner = Math.max(0, area - wallArea);
    const infillLen = (inner * f) / LINE_W;
    seconds += wallLen / WALL_SPEED + infillLen / INFILL_SPEED + LAYER_SECONDS;
    volume += (wallArea + inner * f) * lh;
    if (withSupports) {
      const active = obj.supports.filter((c) => c.h > z).length;
      const len = (active * SUPPORT_CELL * SUPPORT_DENSITY) / LINE_W;
      supportSeconds += len / INFILL_SPEED;
      supportVolume += len * LINE_W * lh;
    }
  }
  const total = volume + supportVolume;
  return {
    seconds: seconds + supportSeconds,
    grams: (total / 1000) * PLA_DENSITY,
    meters: total / FILAMENT_AREA / 1000,
    layers: n,
    supportSeconds,
    supportGrams: (supportVolume / 1000) * PLA_DENSITY,
  };
}

/** `mid` is the label for the middle of a sentence. The words live in copy.ts. */
export const STRENGTH: Record<Infill, { score: number; label: string; mid: string; note: string }> = {
  10: { score: 30, ...COPY.strength[10] },
  20: { score: 45, ...COPY.strength[20] },
  50: { score: 75, ...COPY.strength[50] },
  100: { score: 100, ...COPY.strength[100] },
};

export const QUALITY: Record<LayerHeight, { label: string; finish: string; note: string }> = COPY.quality;

export function formatTime(seconds: number): string {
  const min = seconds / 60;
  if (min < 60) return COPY.units.minutes(Math.max(1, Math.round(min)));
  const total5 = Math.round(min / 5) * 5;
  const h = Math.floor(total5 / 60);
  const m = total5 % 60;
  return m ? COPY.units.hoursMinutes(h, m) : COPY.units.hours(h);
}

export function formatGrams(g: number): string {
  return COPY.units.grams(g < 10 ? Math.max(0.5, Math.round(g * 2) / 2) : Math.round(g));
}

export function formatMeters(m: number): string {
  return COPY.units.meters(m < 10 ? Math.max(0.1, Math.round(m * 10) / 10) : Math.round(m));
}

/** Seconds the sped-up print takes on screen. */
export const printSeconds = (bands: number) => Math.min(20, Math.max(8, bands * 0.4));

/* ----------------------------------------------------------------------------
 * Challenge
 * ------------------------------------------------------------------------- */

export type JobId = "gearRush" | "gearSmooth" | "archSmooth" | "archSturdy" | "stand" | "keychain";

/** A print job for the challenge: what has to be printed, and what it has to be. */
export interface ChallengeGoal {
  id: JobId;
  object: ObjectId;
  /** The lowest strength score that will do (STRENGTH[infill].score). */
  minStrength: number;
  /** The thickest layers that give a fine enough finish. */
  maxLayer: LayerHeight;
  /** True when the part has overhangs: it must print without sagging. */
  noSag: boolean;
  limitSeconds: number;
  /** The quickest settings that meet every need: what the hint steers toward. */
  best: Settings;
}

const JOBS: { id: JobId; object: ObjectId; minInfill: Infill; maxLayer: LayerHeight }[] = [
  // Sturdy and fast: thick layers buy the time for infill.
  { id: "gearRush", object: "gear", minInfill: 50, maxLayer: 0.3 },
  // Sturdy and smooth: thinner layers, and the infill only as high as it must be.
  { id: "gearSmooth", object: "gear", minInfill: 50, maxLayer: 0.2 },
  // Smooth and no sag: supports on, and save the time on infill.
  { id: "archSmooth", object: "arch", minInfill: 10, maxLayer: 0.2 },
  // Sturdy and no sag: supports on, thick layers.
  { id: "archSturdy", object: "arch", minInfill: 50, maxLayer: 0.3 },
  // Everyday strength, by a deadline: thick layers.
  { id: "stand", object: "stand", minInfill: 20, maxLayer: 0.3 },
  // Crisp letters: fine layers, and no more infill than it needs.
  { id: "keychain", object: "keychain", minInfill: 20, maxLayer: 0.1 },
];

/**
 * A print job, with a deadline set between the quickest settings that meet
 * every need and the next quickest, so one trade-off works and the obvious
 * "max everything" doesn't. Deadlines of an hour or more are whole five
 * minutes, the way the time is shown.
 */
function jobGoal(objects: Record<ObjectId, PrintObject>, job: (typeof JOBS)[number]): ChallengeGoal {
  const obj = objects[job.object];
  const minStrength = STRENGTH[job.minInfill].score;
  const noSag = obj.supports.length > 0;
  const ok: { s: Settings; seconds: number }[] = [];
  for (const layerHeight of LAYER_HEIGHTS) {
    if (layerHeight > job.maxLayer) continue;
    for (const infill of INFILLS) {
      if (STRENGTH[infill].score < minStrength) continue;
      const s = { layerHeight, infill, supports: noSag };
      ok.push({ s, seconds: estimate(obj, s).seconds });
    }
  }
  ok.sort((a, b) => a.seconds - b.seconds);
  const best = ok[0];
  const next = ok[1]?.seconds ?? best.seconds * 1.5;
  const mid = (best.seconds + next) / 2 / 60;
  const step = mid >= 60 ? 5 : 1;
  const limitMin = Math.max(Math.ceil(best.seconds / 60 / step) * step, Math.floor(mid / step) * step);
  return { id: job.id, object: job.object, minStrength, maxLayer: job.maxLayer, noSag, limitSeconds: limitMin * 60, best: best.s };
}

/** A small, fast, seeded random number generator (mulberry32). */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** The jobs in a fixed shuffle, so rounds walk through all of them and two in a row are never the same. */
const JOB_ORDER = (() => {
  const order = JOBS.slice();
  const rand = seeded(4243);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
})();

/** One job by name, for "I know this. Prove it". */
export function jobById(objects: Record<ObjectId, PrintObject>, id: JobId): ChallengeGoal {
  return jobGoal(objects, JOBS.find((j) => j.id === id) ?? JOBS[0]);
}

/** The print job for a challenge round (1, 2, 3...; 0 shows the first). */
export function challengeGoal(objects: Record<ObjectId, PrintObject>, round: number): ChallengeGoal {
  return jobGoal(objects, JOB_ORDER[Math.max(0, round - 1) % JOB_ORDER.length]);
}

export function meetsGoal(obj: PrintObject, s: Settings, goal: ChallengeGoal) {
  const e = estimate(obj, s);
  return {
    strong: STRENGTH[s.infill].score >= goal.minStrength,
    smooth: s.layerHeight <= goal.maxLayer,
    held: !goal.noSag || !willSag(obj, s),
    fast: e.seconds <= goal.limitSeconds,
    estimate: e,
  };
}
