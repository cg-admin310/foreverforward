// Eastbank: the part of the city the Center sits in. It's across the river from
// Downtown, at the first stop on the train line, right where the green runs out and
// the new ground is still being made. (The name and the spot are working picks.)
//
// This is the plan everything is built from: what you see, what you bump into, both
// race tracks, and the map (scripts/draw-district.ts). Change it here and all four
// change together. Meters. x goes east, z goes south, and the plaza is at 0, 0.

import { rng } from "./math";
import { AFTER, layFly, layRun, roadAt, type Course, type Thing } from "./skyline";

/** Half as far as you can walk, each way. */
export const HALF = 118;
/** As high as you can fly. */
export const SKYLINE = 44;
/** x, z, half width, half depth, top, and how high the bottom is when there's room underneath. */
export type Solid = [number, number, number, number, number, number?];

export type Style = "homes" | "shops" | "works" | "tower" | "hub";
export interface Building {
  x: number;
  z: number;
  /** Half as wide and as deep as it is. A tower is round, and w is how big around. */
  w: number;
  d: number;
  h: number;
  style: Style;
  /** Which way its front faces. */
  face: "n" | "e" | "s" | "w";
  sign?: string;
  tint: number;
}
type Rect = [x0: number, z0: number, x1: number, z1: number];

/* ---------- Streets and alleys ---------- */
export interface Street {
  name: string;
  r: Rect;
  alley?: boolean;
}
export const STREETS: Street[] = [
  { name: "Sunline Street", r: [-HALF, -62, HALF, -50] },
  { name: "South Street", r: [-HALF, 60, HALF, 72] },
  { name: "River Street", r: [-64, -HALF, -52, HALF] },
  { name: "Market Street", r: [48, -HALF, 60, HALF] },
  { name: "Back Alley", r: [-52, -93.4, 48, -86.6], alley: true },
  { name: "Canal Alley", r: [84.2, -50, 91.8, 60], alley: true },
  { name: "Link Alley", r: [26.6, 72, 33.4, 92], alley: true },
  { name: "Lantern Lane", r: [-52, 91.5, 33.4, 100.5], alley: true },
];
/** The river comes in along the west side. You can't walk on it, but you can fly over it. */
export const RIVER: Rect = [-HALF - 300, -50, -98, 60];
export const PARK: Rect = [-98, -50, -64, 60];

/* ---------- The two tracks ---------- */
type Way = [x: number, z: number, y?: number];
/** Joins the corners with curves, and walks along it 2 meters at a time. */
function trace(way: Way[], round: number, length: number, closed = false) {
  const pts: { x: number; z: number; y: number }[] = [];
  const n = way.length;
  const at = (i: number) => way[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n + (closed ? 1 : 0); i++) {
    const [a, b, c] = [at(i - 1), at(i), at(i + 1)];
    const [l1, l2] = [Math.hypot(b[0] - a[0], b[1] - a[1]), Math.hypot(c[0] - b[0], c[1] - b[1])];
    if (!l1 || !l2 || (closed && i === n)) {
      if (!closed) pts.push({ x: b[0], z: b[1], y: b[2] ?? 0 });
      continue;
    }
    const cut = Math.min(round, l1 / 2, l2 / 2);
    const from = [b[0] + ((a[0] - b[0]) / l1) * cut, b[1] + ((a[1] - b[1]) / l1) * cut];
    const to = [b[0] + ((c[0] - b[0]) / l2) * cut, b[1] + ((c[1] - b[1]) / l2) * cut];
    for (let k = 0; k <= 16; k++) {
      const t = k / 16;
      const m = (p: number, q: number, r: number) => p * (1 - t) ** 2 + 2 * q * t * (1 - t) + r * t * t;
      pts.push({ x: m(from[0], b[0], to[0]), z: m(from[1], b[1], to[1]), y: b[2] ?? 0 });
    }
  }
  if (closed) pts.push(pts[0]);
  const far = [0];
  for (let i = 1; i < pts.length; i++) far.push(far[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  const total = far[far.length - 1];
  const spot = (s: number) => {
    if (closed) s = ((s % total) + total) % total;
    let i = far.findIndex((d) => d > s);
    if (i < 1) i = s <= 0 ? 1 : pts.length - 1;
    const [a, b, k] = [pts[i - 1], pts[i], (s - far[i - 1]) / Math.max(0.001, far[i] - far[i - 1])];
    return { x: a.x + (b.x - a.x) * k, z: a.z + (b.z - a.z) * k, y: a.y + (b.y - a.y) * Math.max(0, Math.min(1, k)) };
  };
  const line: Course["line"] = [];
  let was = 0;
  const climbs = way.some((w) => w[2]);
  for (let s = -60; s <= length + 262; s += 2) {
    const [p, q] = [spot(s - 1.5), spot(s + 1.5)];
    let yaw = Math.atan2(q.x - p.x, q.z - p.z);
    // Keeps turning the same way instead of jumping around the circle.
    if (line.length) yaw = was + Math.atan2(Math.sin(yaw - was), Math.cos(yaw - was));
    was = yaw;
    const c = spot(s);
    line.push(climbs ? { x: c.x, z: c.z, yaw, y: c.y } : { x: c.x, z: c.z, yaw });
  }
  if (climbs) {
    // Long gentle hills in the air.
    const ys = line.map((l) => l.y!);
    line.forEach((l, i) => {
      const near = ys.slice(Math.max(0, i - 14), i + 15);
      l.y = near.reduce((a, b) => a + b, 0) / near.length;
    });
  }
  return { line, total };
}
const NEVER = 1e9;
/** How far along a line you are when you're closest to a spot. */
export const along = (line: Course["line"], x: number, z: number, from = 0) => {
  let best = from;
  let far = Infinity;
  line.forEach((l, i) => {
    const s = i * 2 - 60;
    const d = Math.hypot(l.x - x, l.z - z);
    if (s >= from && d < far - 0.01) [best, far] = [s, d];
  });
  return best;
};

/**
 * Street Dash. Down Sunline Street, along the canal, back up South Street, through
 * Lantern Lane, the long pull up River Street and through the Back Alley. Then down
 * Market Street, across the front of the theater, along the river boardwalk, and up
 * South Street to finish on the plaza.
 */
function streetDash(): Course {
  const way: Way[] = [[-108, -56], [88, -56], [88, 66], [30, 66], [30, 96], [-58, 96], [-58, -90], [54, -90], [54, -20], [-93, -20], [-93, 66], [27.5, 66], [27.5, 20], [-300, 20]];
  const start = 10;
  const { line: raw } = trace(way, 12, 1700);
  const from = start / 2;
  const line = raw.slice(from);
  const end = along(line, 7, 20);
  const things: Thing[] = [];
  const add = (kind: Thing["kind"], s: number, u: number, h: number, w: number, len = 0.8, sway?: Thing["sway"]) => void things.push({ kind, s, u, h, w, len, sway });
  const r = rng(13);
  const at = (x: number, z: number, after = 0) => along(line, x, z, after);

  // Sunline Street: wide, one idea at a time.
  layRun(add, r, 34, at(34, -56));
  // The canal: water down the middle and walls to run on.
  const canal: [number, number, number] = [at(88, -53), at(88, 60), 3.3];
  add("low", canal[0] + 14, 0, 0, 3.4);
  add("gap", canal[0] + 32, 0, 0, 3.4, 19);
  add("panel", canal[0] + 28, 1, 0, 0, 25);
  add("panel", canal[0] + 28, -1, 0, 0, 25);
  add("bar", canal[0] + 65, 0, 1.45, 3.4);
  add("gap", canal[0] + 80, 0, 0, 3.4, 21);
  add("panel", canal[0] + 76, -1, 0, 0, 27);
  add("panel", canal[0] + 76, 1, 0, 0, 27);
  // South Street, and the little alley off it.
  const south = at(74, 66, canal[1]);
  add("low", south + 6, 0, 0, 5.3);
  add("pad", south + 17, 2.4, 0, 1.3, 3);
  add("wall", south + 21, -2.6, 0, 2.4, 3);
  const link: [number, number, number] = [at(37, 66, south), at(22, 96, south), 2.7];
  // Lantern Lane: stalls to go over, awnings to go under.
  const lane: [number, number, number] = [link[1], at(-48, 96, link[1]), 4];
  add("low", lane[0] + 10, 0, 0, 4.1);
  add("bar", lane[0] + 29, 0, 1.45, 4.1);
  add("low", lane[0] + 49, 0, 0, 4.1);
  add("panel", lane[0] + 54, 1, 0, 0, 13);
  // The long stretch.
  const river = at(-58, 80, lane[1]);
  layRun(add, r, river + 6, at(-58, -70, river));
  // The last alley: up on the wall, over, under and out.
  const back: [number, number, number] = [at(-49, -90, river), at(46, -90, river), 2.9];
  add("low", back[0] + 10, 0, 0, 3);
  add("gap", back[0] + 25, 0, 0, 3, 17);
  add("panel", back[0] + 21, -1, 0, 0, 23);
  add("panel", back[0] + 21, 1, 0, 0, 23);
  add("bar", back[0] + 57, 0, 1.45, 3);
  add("low", back[0] + 77, 0, 0, 3);
  // Across the front of the theater. The way to its doors stays open.
  const plaza: [number, number, number] = [at(48, -20, back[1]), at(-48, -20, back[1]), 3.6];
  add("pad", at(54, -44, back[1]), 0, 0, 1.3, 3);
  add("bar", at(38, -20, back[1]), 0, 1.45, 3.7);
  add("low", at(16, -20, back[1]), 0, 0, 3.7);
  add("pad", at(3, -20, back[1]), 1.6, 0, 1.3, 3);
  add("low", at(-13, -20, back[1]), 0, 0, 3.7);
  add("bar", at(-35, -20, back[1]), 0, 1.45, 3.7);
  // The boardwalk, right on the river.
  const walk: [number, number, number] = [at(-93, -8, plaza[1]), at(-93, 54, plaza[1]), 4];
  add("low", walk[0] + 3, 0, 0, 4);
  add("gap", walk[0] + 20, 0, 0, 4, 8);
  add("bar", walk[0] + 43, 0, 1.45, 4);
  add("low", walk[0] + 60, 0, 0, 4);
  // South Street, all the way, then the turn for home.
  layRun(add, r, at(-78, 66, walk[1]), at(4, 66, walk[1]));
  add("pad", at(27.5, 48, walk[1]), 0, 0, 1.3, 3);
  const home: [number, number, number] = [at(25, 25, walk[1]), end + AFTER, 3.6];
  // Where the track crosses itself, the corner is kept clear.
  for (const t of [...things]) {
    if (t.kind === "gap" || t.kind === "panel") continue;
    const here = line[Math.round((t.s + 60) / 2)];
    if (line.some((l, i) => Math.abs(i * 2 - 60 - t.s) > 60 && i * 2 - 60 < end && Math.hypot(l.x - here.x, l.z - here.z) < 9)) things.splice(things.indexOf(t), 1);
  }
  for (const t of [...things]) if (t.kind === "panel") for (let k = 6; k < t.len - 4; k += 3) add("chip", t.s + k, t.u * 2.2, 2.9, 0.5);
  things.sort((a, b) => a.s - b.s);
  return { first: "run", turn: NEVER, end, things, hall: [-NEVER, -NEVER], line, narrow: [canal, link, lane, back, plaza, walk, home], shallow: true };
}

/**
 * Sky Dash. Off the plaza, up past the towers and along the train line to Downtown.
 * Along its waterfront, back low over the river, over the south side of town, and out to
 * the red ground: under the machine that's turning it green, then home. Drones cross
 * the lane the whole way.
 */
function skyDash(): Course {
  const way: Way[] = [[40, 0, 18], [-58, 0, 16], [-58, -56, 3.4], [40, -56, 3.4], [104, -56, 12], [104, -113, 25], [0, -115, 27], [-196, -113, 21], [-200, 16, 1.6], [-111, 22, 1.6], [-108, 92, 11], [30, 102, 21], [140, 124, 19], [262, 130, 7], [262, -46, 4], [170, -24, 12], [104, 2, 20]];
  const { line, total } = trace(way, 26, 2400, true);
  const end = Math.round(total);
  const things: Thing[] = [];
  const add = (kind: Thing["kind"], s: number, u: number, h: number, w: number, len = 0.8, sway?: Thing["sway"]) => void things.push({ kind, s, u, h, w, len, sway });
  layFly(add, rng(29), 60, end - 60, [-NEVER, -NEVER], true);
  // Down between the buildings on Sunline Street there's less room.
  const canyon: [number, number, number] = [along(line, -58, -34), along(line, 62, -56), 5];
  for (const t of [...things]) {
    if (t.s < canyon[0] - 12 || t.s > canyon[1] + 12) continue;
    if (t.kind === "beam" || t.kind === "mast") things.splice(things.indexOf(t), 1);
    else if (t.sway) t.sway[0] = 3.4;
    else t.u = Math.max(-2.4, Math.min(2.4, t.u));
  }
  things.sort((a, b) => a.s - b.s);
  return { first: "fly", turn: NEVER, end, things, hall: [-NEVER, -NEVER], line, narrow: [canyon] };
}
export const TRACKS = { "street-dash": streetDash(), "sky-dash": skyDash() };
export type TrackId = keyof typeof TRACKS;
export const isTrack = (id: string): id is TrackId => Object.hasOwn(TRACKS, id);
/** Everything on a line, with where it is out in the world. */
export const spots = (c: Course) => c.line.map((l, i) => ({ ...l, s: i * 2 - 60 })).filter((l) => l.s >= -20 && l.s <= c.end + AFTER);

/* ---------- Buildings ---------- */
const [street, sky] = [TRACKS["street-dash"], TRACKS["sky-dash"]];
const [STREET_LINE, SKY_LINE] = [spots(TRACKS["street-dash"]), spots(TRACKS["sky-dash"])];
const gap = (b: Pick<Building, "x" | "z" | "w" | "d">, x: number, z: number) => Math.hypot(Math.max(0, Math.abs(x - b.x) - b.w), Math.max(0, Math.abs(z - b.z) - b.d));
/** Low enough that the sky lane goes over it. */
function under(b: Building) {
  for (const l of SKY_LINE) if (gap(b, l.x, l.z) < (sky.narrow!.some(([a, z]) => l.s >= a - 2 && l.s <= z + 2) ? 0.4 : 11)) b.h = Math.min(b.h, l.y! - 2.5);
  return b;
}
const roll = rng(4);
const range = (a: number, b: number) => a + roll() * (b - a);
export const BUILDINGS: Building[] = [];
const SIGNS = ["PIP'S FIX SHOP", "NOODLE BAR", "COMET STUDIO", "SPRIG'S GREENS", "SKIM CYCLES", "CORNER PRESS", "ECHO RECORDS", "THREAD LAB", "RIVER CAFE", "PRINT HOUSE", "BOOK DROP", "THE BAKERY"];
let signs = 0;
/** A row of buildings side by side, filling a strip. */
function row([x0, z0, x1, z1]: Rect, face: Building["face"], style: Style, low: number, high: number) {
  const across = face === "n" || face === "s";
  const [a, b] = across ? [x0, x1] : [z0, z1];
  const count = Math.max(1, Math.round((b - a) / 19));
  for (let i = 0; i < count; i++) {
    const [p, q] = [a + ((b - a) * i) / count, a + ((b - a) * (i + 1)) / count];
    const at = across ? { x: (p + q) / 2, z: (z0 + z1) / 2, w: (q - p) / 2, d: (z1 - z0) / 2 } : { x: (x0 + x1) / 2, z: (p + q) / 2, w: (x1 - x0) / 2, d: (q - p) / 2 };
    const b2 = under({ ...at, h: Math.round(range(low, high) / 4) * 4 + 1, style, face, tint: Math.floor(roll() * 6), sign: style === "shops" ? SIGNS[signs++ % SIGNS.length] : undefined });
    // Where the track cuts a corner, the building pulls back.
    for (const l of STREET_LINE)
      for (let k = 0; k < 9 && gap(b2, l.x, l.z) < roadAt(street, l.s) + 0.35; k++) {
        if (across) [b2.w, b2.x] = [b2.w - 0.75, b2.x + (l.x > b2.x ? -0.75 : 0.75)];
        else [b2.d, b2.z] = [b2.d - 0.75, b2.z + (l.z > b2.z ? -0.75 : 0.75)];
      }
    if (b2.h > 4 && b2.w > 2 && b2.d > 2) BUILDINGS.push(b2);
  }
}
const tower = (x: number, z: number, w: number, h: number) => {
  const b = under({ x, z, w, d: w, h, style: "tower", face: "s", tint: Math.floor(roll() * 6) });
  if (b.h > 6 && !STREET_LINE.some((l) => gap(b, l.x, l.z) < 5.5)) BUILDINGS.push(b);
};
// North of the plaza, either side of the Back Alley.
row([-52, -86.6, 48, -76], "n", "homes", 9, 17);
row([-52, -76, 48, -62], "s", "shops", 9, 21);
row([-52, -108, 48, -93.4], "s", "homes", 9, 25);
// East, either side of the canal.
row([60, -50, 72, 60], "w", "shops", 9, 21);
row([72, -50, 84.2, 60], "e", "homes", 9, 17);
row([91.8, -50, 106, 60], "w", "works", 9, 21);
// South, around Lantern Lane.
row([-52, 72, 26.6, 82], "n", "shops", 9, 17);
row([-52, 82, 26.6, 91.5], "s", "homes", 9, 13);
row([33.4, 72, 48, HALF], "e", "homes", 9, 21);
row([-52, 100.5, 33.4, 114], "n", "shops", 9, 21);
// The corners: round garden towers with room between them.
for (const [x, z, w, h] of [[-80, -78, 9, 33], [-104, -74, 7.5, 21], [-74, -106, 8, 25], [80, -80, 9.5, 37], [106, -76, 8, 25], [76, -108, 8, 29], [-78, 88, 9, 29], [-104, 84, 8, 33], [-84, 110, 7, 21], [74, 90, 9, 33], [102, 92, 9, 25], [80, 112, 7, 17]] as const) tower(x, z, w, h);

/** The four big places on the plaza. */
export const HUBS: Record<"theater" | "arcade" | "mall" | "museum", Building> = {
  theater: { x: 0, z: -34, w: 16, d: 10, h: 13, style: "hub", face: "s", tint: 0 },
  arcade: { x: 34, z: 0, w: 10, d: 14, h: 11, style: "hub", face: "w", tint: 0 },
  mall: { x: 0, z: 40, w: 18, d: 16, h: 12, style: "hub", face: "n", tint: 0 },
  museum: { x: -35, z: 0, w: 11, d: 14, h: 9, style: "hub", face: "e", tint: 0 },
};

/** Walkways in the air, from the mall and the arcade to the roofs across the street. */
export const BRIDGES: Solid[] = [[0, 64.5, 2.4, 9.5, 11.4, 9.4], [53, 0, 9.5, 2.4, 10.4, 8.4]];
for (const b of BUILDINGS) if (gap(b, 0, 74) < 0.1 || gap(b, 62.5, 0) < 0.1) b.h = Math.max(b.h, 13);

/* ---------- What's on the street ---------- */
export interface Bed {
  x: number;
  z: number;
  w: number;
  d: number;
  /** How many trees grow in it. */
  trees: number;
}
/** Raised beds you can hop over. */
export const BEDS: Bed[] = [];
const bed = (x: number, z: number, w: number, d: number, trees = 1) => {
  if (!STREET_LINE.some((l) => gap({ x, z, w, d }, l.x, l.z) < 5.35)) BEDS.push({ x, z, w, d, trees });
};
for (const s of [-1, 1]) for (const t of [-1, 1]) (bed(s * 21.5, t * 13, 1.8, 1.5, 1), bed(s * 27, t * 27, 3.4, 1.4, 1), bed(s * 40, t * 36, 1.6, 4, 2));
// Down the inside edge of the ring of streets, and outside the plaza buildings.
for (let k = -36; k <= 40; k += 19) for (const s of [-1, 1]) (bed(k, s < 0 ? -47.5 : 58.4, 3.6, 1, 1), bed(s < 0 ? -49.8 : 46.3, k, 1, 3.6, 1));
/** The park by the river: steps, rails and walls to practice on. */
export const BLOCKS: Solid[] = [
  [-83, -36, 3, 1, 1.1], [-83, -30, 3, 1, 1.1], [-77, -9, 4, 2.4, 2.4], [-70, -9, 3, 2.4, 1.2], [-84, -9, 3, 2.4, 1.2],
  [-81, 2, 0.6, 5, 4.6], [-76.6, 2, 0.6, 5, 4.6], [-79, 11, 4, 0.5, 2.6, 1.45], [-69, 28, 2.4, 2.4, 1], [-73, 32, 2.4, 2.4, 2], [-78, 35, 2.4, 2.4, 3], [-83, 37, 2.4, 2.4, 4],
];
export const GREENHOUSES: { x: number; z: number; w: number; d: number }[] = [{ x: -77, z: 48, w: 9, d: 5.5 }, { x: -76, z: -44, w: 8, d: 4 }];

/** The race tracks' own low walls and bars are really there, in the street. */
export interface Placed extends Thing {
  x: number;
  z: number;
  yaw: number;
  y: number;
}
export const placed = (c: Course): Placed[] =>
  c.things.map((t) => {
    const f = Math.max(0, Math.min(c.line.length - 1.001, (t.s + 60) / 2));
    const [a, b, k] = [c.line[Math.floor(f)], c.line[Math.floor(f) + 1], f % 1];
    const yaw = a.yaw + (b.yaw - a.yaw) * k;
    return { ...t, yaw, y: (a.y ?? 0) + ((b.y ?? 0) - (a.y ?? 0)) * k, x: a.x + (b.x - a.x) * k - Math.cos(yaw) * t.u, z: a.z + (b.z - a.z) * k + Math.sin(yaw) * t.u };
  });
const ON_STREET = placed(TRACKS["street-dash"]);
/** A box across the street or along it. Streets only run two ways. */
const lay = (t: Placed, along: number, across: number): [number, number] => (Math.abs(Math.sin(t.yaw)) > 0.7 ? [along, across] : [across, along]);
/** Shallow water you can wade through. */
export const WATER: Rect[] = ON_STREET.filter((t) => t.kind === "gap").map((t) => {
  const [x, z] = [t.x + (Math.sin(t.yaw) * t.len) / 2, t.z + (Math.cos(t.yaw) * t.len) / 2];
  const [w, d] = lay(t, t.len / 2, t.w);
  return [x - w, z - d, x + w, z + d];
});

export const SOLIDS: Solid[] = [
  ...Object.values(HUBS).map((b): Solid => [b.x, b.z, b.w, b.d, b.h]),
  // The mall's glass roof, the museum's dome, and the fountain.
  [0, 40, 7, 14.5, 17],
  [-34, 0, 5.5, 5.5, 13],
  [0, 0, 3.4, 3.4, 5.6],
  ...BRIDGES,
  ...BUILDINGS.map((b): Solid => (b.style === "tower" ? [b.x, b.z, b.w * 0.86, b.w * 0.86, b.h] : [b.x, b.z, b.w, b.d, b.h])),
  ...BEDS.map((b): Solid => [b.x, b.z, b.w, b.d, 0.7]),
  ...BLOCKS,
  ...GREENHOUSES.map((g): Solid => [g.x, g.z, g.w, g.d, 5]),
  ...ON_STREET.flatMap((t): Solid[] => {
    if (t.kind === "low") return [[t.x, t.z, ...lay(t, 0.4, t.w), 0.94]];
    if (t.kind === "bar") return [[t.x, t.z, ...lay(t, 0.3, t.w), 2.85, 1.45]];
    if (t.kind === "wall") return [[t.x, t.z, ...lay(t, t.len / 2, t.w), 2.8]];
    return [];
  }),
];
/** The river keeps walkers on the bank. In the air you're fine. */
export const overRiver = (x: number, z: number) => x < RIVER[2] && z > RIVER[1] && z < RIVER[3];
