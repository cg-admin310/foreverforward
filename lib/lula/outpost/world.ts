// Planet Tessel, around the LULA Outpost: the shape of the ground, where things
// are, and what blocks your way. Meters, with the outpost's plaza at 0, 0.

import { rng } from "@/lib/lula/math";
import type { JobId } from "./jobs";

export const PLANET = "Tessel";
export const LAND = 300;
export const SIZE = 760;
export const WATER = -2.2;

export interface Site {
  id: "hub" | JobId;
  name: string;
  x: number;
  z: number;
  /** How high the flat ground is, and how far it goes. */
  y: number;
  r: number;
  color: string;
}
export const SITES: Site[] = [
  { id: "hub", name: "LULA Outpost", x: 0, z: 0, y: 0, r: 40, color: "#FFC93C" },
  { id: "cable", name: "Learning Dome", x: 82, z: 62, y: 2, r: 22, color: "#6F9BFF" },
  { id: "printer", name: "The Foundry", x: -84, z: -62, y: 3, r: 22, color: "#FF8A5C" },
  { id: "solar", name: "Sunfield", x: 118, z: -98, y: 5, r: 34, color: "#FFC93C" },
  { id: "aqua", name: "Blue Basin Farm", x: -132, z: 78, y: 0.6, r: 24, color: "#19C3A6" },
  { id: "server", name: "Data Hall", x: 12, z: -165, y: 6, r: 24, color: "#8FB4FF" },
  { id: "ev", name: "Rover Port", x: 182, z: 26, y: 3, r: 26, color: "#C9F23C" },
  { id: "dish", name: "Relay Ridge", x: -72, z: -222, y: 30, r: 22, color: "#FFFFFF" },
  { id: "arm", name: "Assembly Bay", x: -196, z: -66, y: 8, r: 24, color: "#FF8FC0" },
  { id: "panel", name: "Power House", x: 96, z: 184, y: 6, r: 22, color: "#FF6B4A" },
  { id: "drone", name: "Drone Nest", x: -64, z: 196, y: 17, r: 22, color: "#B79CFF" },
];
export const site = (id: Site["id"]) => SITES.find((s) => s.id === id)!;
export const LAKE = { x: -190, z: 132, r: 62 };

const hash = (x: number, z: number) => {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
function noise(x: number, z: number): number {
  const [ix, iz] = [Math.floor(x), Math.floor(z)];
  const [fx, fz] = [x - ix, z - iz];
  const [u, v] = [fx * fx * (3 - 2 * fx), fz * fz * (3 - 2 * fz)];
  const a = hash(ix, iz), b = hash(ix + 1, iz), c = hash(ix, iz + 1), d = hash(ix + 1, iz + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}
const smooth = (a: number, b: number, x: number) => {
  const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Height of the ground. Everything that stands on the planet asks this. */
export function ground(x: number, z: number): number {
  const far = Math.hypot(x, z);
  let y = noise(x * 0.018 + 7, z * 0.018 + 3) * 13 + noise(x * 0.055, z * 0.055) * 3 - 5;
  // Mountains ring the valley, so nobody needs a wall to know where it ends.
  y += smooth(LAND - 50, LAND + 60, far) * (38 + noise(x * 0.03, z * 0.03) * 58);
  const lake = Math.hypot(x - LAKE.x, z - LAKE.z);
  y = y + (-8 - y) * (1 - smooth(LAKE.r * 0.45, LAKE.r, lake));
  for (const s of SITES) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < s.r * 2.3) y = s.y + (y - s.y) * smooth(s.r, s.r * 2.3, d);
  }
  return y;
}

/** As high as a jet pack goes: a little over the tallest roof. Off the ground, not off the sea. */
export const CEILING = 21;
/** Round things you can't walk through, but can fly over: x, z, radius, height off the ground. */
const TOPS: Partial<Record<Site["id"], number>> = { cable: 7.2, printer: 9.4, solar: 4, aqua: 7, server: 7, ev: 6, dish: 14, arm: 10, panel: 10.5, drone: 15 };
export const SOLIDS: [number, number, number, number][] = [
  // The outpost: the Center's dome, two homes, the job board, the tower.
  [0, -27, 11.5, 11], [-28, 8, 6.5, 7], [28, 8, 6.5, 7], [-24, 25, 5, 6.2], [24, 25, 5, 6.2], [0, 0, 2.6, 11],
  ...SITES.filter((s) => s.id !== "hub").map((s): [number, number, number, number] => {
    const a = Math.atan2(s.x, s.z);
    return [s.x + Math.sin(a) * 9, s.z + Math.cos(a) * 9, s.id === "solar" ? 4 : 7.4, TOPS[s.id] ?? 10];
  }),
];
/** Where you stand to work on a job: on the outpost side of the building. */
export const jobSpot = (id: JobId) => {
  const s = site(id);
  const a = Math.atan2(s.x, s.z);
  return { x: s.x - Math.sin(a) * 1.5, z: s.z - Math.cos(a) * 1.5, face: a };
};
export const WORK_R = 6;
export const START = { x: -7, z: 15, face: Math.PI };
export const CENTER_DOOR = { x: 0, z: -13 };
export const BOARD = { x: 0, z: 0 };

/** `up` is how high your feet are off the ground. High enough and nothing's in the way. */
export function move(x: number, z: number, dx: number, dz: number, up = 0): [number, number] {
  x += dx;
  z += dz;
  for (const [sx, sz, r, h] of SOLIDS) {
    if (up >= h) continue;
    const d = Math.hypot(x - sx, z - sz);
    const need = r + 0.6;
    if (d < need && d > 0.001) {
      x = sx + ((x - sx) / d) * need;
      z = sz + ((z - sz) / d) * need;
    }
  }
  const far = Math.hypot(x, z);
  if (far > LAND) {
    x *= LAND / far;
    z *= LAND / far;
  }
  return [x, z];
}

/** How far off the ground the roof under you is. 0 when there isn't one. */
export function roofAt(x: number, z: number): number {
  let top = 0;
  for (const [sx, sz, r, h] of SOLIDS) if (Math.hypot(x - sx, z - sz) < r + 0.6) top = Math.max(top, h);
  return top;
}

/** Plants, rocks and crystals. Seeded, so every player sees the same planet. */
export const SCENERY = (() => {
  const r = rng(77);
  const out: { kind: 0 | 1 | 2 | 3; x: number; z: number; s: number; turn: number; tint: number }[] = [];
  for (let i = 0; i < 1500 && out.length < 780; i++) {
    const a = r() * Math.PI * 2;
    const d = 46 + Math.sqrt(r()) * 280;
    const [x, z] = [Math.sin(a) * d, Math.cos(a) * d];
    const roll = r();
    const [s, turn, tint] = [0.7 + r() * 0.9, r() * 6.28, r()];
    if (SITES.some((q) => Math.hypot(x - q.x, z - q.z) < q.r + 5)) continue;
    if (ground(x, z) < WATER + 0.5) continue;
    out.push({ kind: roll < 0.34 ? 0 : roll < 0.62 ? 1 : roll < 0.84 ? 2 : 3, x, z, s, turn, tint });
  }
  return out;
})();

/* The ground you see is a mesh of triangles. Feet have to touch that, not the
   smooth curve behind it, so this reads the same triangles. */
export const SEGS = 220;
const CELL = SIZE / SEGS;
let grid: Float32Array | null = null;
export function heights(): Float32Array {
  if (!grid) {
    grid = new Float32Array((SEGS + 1) ** 2);
    for (let j = 0; j <= SEGS; j++) for (let i = 0; i <= SEGS; i++) grid[j * (SEGS + 1) + i] = ground(i * CELL - SIZE / 2, j * CELL - SIZE / 2);
  }
  return grid;
}
export function floorAt(x: number, z: number): number {
  const g = heights();
  const [u, v] = [Math.max(0, Math.min(SEGS - 0.001, (x + SIZE / 2) / CELL)), Math.max(0, Math.min(SEGS - 0.001, (z + SIZE / 2) / CELL))];
  const [i, j] = [Math.floor(u), Math.floor(v)];
  const [fu, fv] = [u - i, v - j];
  const at = (a: number, b: number) => g[b * (SEGS + 1) + a];
  const [a, b, c, d] = [at(i, j), at(i, j + 1), at(i + 1, j + 1), at(i + 1, j)];
  return fu + fv < 1 ? a + fu * (d - a) + fv * (b - a) : c + (1 - fu) * (b - c) + (1 - fv) * (d - c);
}
/** How close you are to a road from the outpost to a job, 0 to 1. */
export function road(x: number, z: number): number {
  let best = 99;
  for (const s of SITES) {
    if (s.id === "hub") continue;
    const l = s.x * s.x + s.z * s.z;
    const t = Math.max(0, Math.min(1, (x * s.x + z * s.z) / l));
    best = Math.min(best, Math.hypot(x - s.x * t, z - s.z * t));
  }
  return 1 - Math.min(1, best / 4.5);
}
