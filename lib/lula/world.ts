// The Center's map: a neighborhood you can run and fly around (district.ts), and the places you can walk into.
// Each place has its own floor plan. Meters, with the middle of each at 0, 0.

import { GAMES } from "./catalog";
import { HALF, SKYLINE, SOLIDS, type Solid } from "./district";
import { BEFORE } from "./museum";
import { MIDWAY } from "./midway";

export const THEATERS = ["t1", "t2", "t3", "t4"] as const;
export type TheaterId = (typeof THEATERS)[number];
export type Area = "plaza" | "arcade" | "cabinets" | "mall" | "theater" | "museum" | TheaterId;
export const isTheater = (a: string): a is TheaterId => (THEATERS as readonly string[]).includes(a);
export const AREA_NAMES: Record<Area, string> = { plaza: "The plaza", arcade: "LULA Arcade", cabinets: "The game room", mall: "The mall", theater: "The theater", museum: "The museum", t1: "Theater 1", t2: "Theater 2", t3: "Theater 3", t4: "Theater 4" };
/** "Kind Otter is ..." */
export const WHERE: Record<string, string> = { plaza: "on the plaza", arcade: "in the arcade", cabinets: "in the game room", mall: "at the mall", theater: "in the theater lobby", museum: "at the museum", t1: "in Theater 1", t2: "in Theater 2", t3: "in Theater 3", t4: "in Theater 4", outpost: "in the valley" };

export interface Spot {
  /** "door:arcade", "play:hoops", "cab:hover-dash", "shop:top", "rewards", "art:3", "maker:lawson", "seat:4", "times" */
  id: string;
  /** On the button when you're close. */
  verb: string;
  x: number;
  z: number;
  r: number;
  /** Which way you face when you use it. */
  face: number;
  /** No gold ring on the floor. */
  quiet?: boolean;
}
export interface Plan {
  /** How far you can walk from the middle, each way. */
  w: number;
  d: number;
  start: { x: number; z: number; face: number };
  /** Center x, center z, half width, half depth, height, and how high its bottom is. */
  solid: Solid[];
  spots: Spot[];
}
const [N, E, S, W] = [Math.PI, Math.PI / 2, 0, -Math.PI / 2];
const out = (z: number, x = 0): Spot => ({ id: "door:plaza", verb: "Back to the plaza", x, z, r: 2, face: S });

/* The plaza */
export const EDGE = HALF;
/** As high as you can fly here: well over the rooftops. */
export const CEILING = SKYLINE;
/** Where each race starts, on the plaza. */
export const RACES: { id: string; name: string; x: number; z: number; face: number; color: string }[] = [
  { id: "street-dash", name: "Street Dash", x: 15.5, z: -8.5, face: 2.15, color: "#FFC93C" },
  { id: "sky-dash", name: "Sky Dash", x: -15.5, z: -8.5, face: -2.15, color: "#5CF2E0" },
  { id: "skyline-run", name: "Skyline Run", x: 15.5, z: 8.5, face: 1, color: "#FF8A5C" },
];
export const BENCHES: [number, number, number][] = [[-9, -9, Math.PI / 4], [9, -9, -Math.PI / 4], [-9, 9, -Math.PI / 4], [9, 9, Math.PI / 4]];

/* The arcade */
export const STATIONS: Record<string, { x: number; z: number }> = Object.fromEntries(MIDWAY.map((g, i) => [g.id, { x: -16 + i * 8, z: -1 }]));

/* The game room: a cabinet for each game, along three walls */
export interface Cabinet {
  id: string;
  x: number;
  z: number;
  face: number;
}
/** The back wall holds nine. The rest stand on the floor in front, with the middle left open. There is room for six there. */
const FLOOR = [-4.5, 4.5, -7.5, 7.5, -10.5, 10.5];
export const CABINETS: Cabinet[] = GAMES.filter((g) => !g.outside).map((g, i) => ({ id: g.id, x: i < 9 ? -12 + i * 3 : FLOOR[i - 9], z: i < 9 ? -9 : -2.5, face: N }));
/** Where cabinets for player-made games go. */
export const MADE_SPOTS: Omit<Cabinet, "id">[] = [-5, -1.5, 2, 5.5].flatMap((z) => [{ x: -14.4, z, face: W }, { x: 14.4, z, face: E }]);
export const cabSpot = (c: Cabinet, verb: string): Spot => ({ id: `cab:${c.id}`, verb, x: c.x - Math.sin(c.face) * 1.9, z: c.z - Math.cos(c.face) * 1.9, r: 1.5, face: c.face });

/* Theaters: three rows of six, with an aisle */
export const SEATS = [0, 1, 2].flatMap((row) => [-5.4, -3.9, -2.4, 2.4, 3.9, 5.4].map((x) => ({ x, z: 0.6 + row * 2.6, y: row * 0.35 })));
const theater: Plan = {
  w: 8.4,
  d: 9.4,
  start: { x: 0, z: 6.4, face: N },
  solid: [],
  spots: [{ ...out(9), id: "door:theater", verb: "Back to the lobby" }, ...SEATS.map((s, i): Spot => ({ id: `seat:${i}`, verb: "Sit here", x: s.x, z: s.z, r: 1.15, face: N, quiet: true }))],
};

/* The museum: a round hall with a planet in it. Makers to the west, art to the east, old things to the north. */
export interface Hang {
  x: number;
  z: number;
  /** Which way the picture faces. */
  turn: number;
}
const wall = (x0: number, side: 1 | -1): Hang[] => [
  { x: x0 - 5, z: -14.9, turn: 0 }, { x: x0, z: -14.9, turn: 0 }, { x: x0 + 5, z: -14.9, turn: 0 },
  { x: x0 + side * 9.4, z: -5, turn: side > 0 ? W : E }, { x: x0 + side * 9.4, z: 5, turn: side > 0 ? W : E },
  { x: x0 + 5, z: 14.9, turn: N }, { x: x0, z: 14.9, turn: N }, { x: x0 - 5, z: 14.9, turn: N },
];
export const MAKER_WALL = wall(-19, -1);
export const ART_WALL = wall(19, 1);
export const BEFORE_AT = BEFORE.map((_, i) => ({ x: (i - (BEFORE.length - 1) / 2) * 3.8, z: -12.6 }));
const hung = (h: Hang, id: string): Spot => ({ id, verb: "Look closer", x: h.x + Math.sin(h.turn) * 2.7, z: h.z + Math.cos(h.turn) * 2.7, r: 2.1, face: h.turn + Math.PI, quiet: true });

export const PLANS: Record<Area, Plan> = {
  plaza: {
    w: EDGE,
    d: EDGE,
    start: { x: 0, z: 9, face: N },
    solid: SOLIDS,
    spots: [
      { id: "door:theater", verb: "Walk into the theater", x: 0, z: -21, r: 3.6, face: N },
      { id: "door:arcade", verb: "Walk into the arcade", x: 21, z: 0, r: 3.6, face: E },
      { id: "door:mall", verb: "Walk into the mall", x: 0, z: 21, r: 3.6, face: S },
      { id: "door:museum", verb: "Walk into the museum", x: -21, z: 0, r: 3.6, face: W },
      ...RACES.map((r): Spot => ({ id: `race:${r.id}`, verb: r.name, x: r.x, z: r.z, r: 2.8, face: r.face, quiet: true })),
    ],
  },
  arcade: {
    w: 21,
    d: 11,
    start: { x: 0, z: 7, face: N },
    solid: [
      // Lanes and tables behind each line, and the prize-free counter by the door.
      ...MIDWAY.map((g): [number, number, number, number, number] => [STATIONS[g.id].x, STATIONS[g.id].z - 5.6, 2.6, 5, 3]),
      [-14, 8, 3, 0.8, 1.2],
    ],
    spots: [out(10), { id: "door:cabinets", verb: "Go in the game room", x: 19.6, z: 5, r: 2.2, face: E }, ...MIDWAY.map((g): Spot => ({ id: `play:${g.id}`, verb: `Play ${g.name}`, x: STATIONS[g.id].x, z: STATIONS[g.id].z + 1.2, r: 2.4, face: N }))],
  },
  cabinets: {
    w: 15,
    d: 9.6,
    start: { x: 0, z: 6.5, face: N },
    solid: [[0, -9, 13.4, 0.9, 3], [-14.4, 0.2, 0.9, 6.6, 3], [14.4, 0.2, 0.9, 6.6, 3], ...CABINETS.slice(9).map((c): [number, number, number, number, number] => [c.x, c.z, 1.1, 0.9, 3])],
    spots: [{ ...out(9), id: "door:arcade", verb: "Back to the arcade" }],
  },
  mall: {
    w: 28,
    d: 17,
    start: { x: 0, z: 12, face: N },
    solid: [
      [-17, -15.2, 7, 2.9, 6], [0, -15.6, 6.4, 2.2, 6], [17, -15.2, 7, 2.9, 6], [-26.4, 3, 1.7, 7.4, 6], [26.4, 3, 1.7, 7.4, 6],
      // The stage, and four trees.
      [0, 0, 2.6, 2.6, 0.6], [-11.5, 9, 1.7, 1.7, 3], [11.5, 9, 1.7, 1.7, 3], [-11.5, -4.5, 1.5, 1.5, 3], [11.5, -4.5, 1.5, 1.5, 3],
    ],
    spots: [
      out(15.8),
      { id: "rewards", verb: "See the real rewards", x: 0, z: -11, r: 3, face: N },
      { id: "shop:top", verb: "Try on tops and pants", x: -17, z: -9.6, r: 3, face: N },
      { id: "shop:shoes", verb: "Try on shoes", x: 17, z: -9.6, r: 3, face: N },
      { id: "shop:extra", verb: "Try on extras", x: -21.6, z: 3, r: 2.8, face: W },
      { id: "shop:jet", verb: "See the flight trails", x: 21.6, z: 3, r: 2.8, face: E },
    ],
  },
  theater: {
    w: 14,
    d: 9.6,
    start: { x: 0, z: 6.5, face: N },
    solid: [[-10.5, 4, 2.6, 0.9, 1.3], [10.5, 4, 1.6, 1.6, 1]],
    spots: [
      out(8.8),
      { id: "times", verb: "Read the showtimes", x: 0, z: -3.4, r: 2.2, face: N },
      ...THEATERS.map((t, i): Spot => ({ id: `door:${t}`, verb: `Go in Theater ${i + 1}`, x: [-11, -6.4, 6.4, 11][i], z: -7.4, r: 1.9, face: N })),
    ],
  },
  t1: theater,
  t2: theater,
  t3: theater,
  t4: theater,
  museum: {
    w: 28,
    d: 15,
    start: { x: 0, z: 10.5, face: N },
    // Two walls with a wide way through each, the planet, the old things, and a tree with seats in each wing.
    solid: [
      [-11, -10.6, 0.45, 4.6, 6], [-11, 10.6, 0.45, 4.6, 6], [11, -10.6, 0.45, 4.6, 6], [11, 10.6, 0.45, 4.6, 6],
      [0, 0, 2.8, 2.8, 8], [-19, 0, 1.5, 1.5, 3], [19, 0, 1.5, 1.5, 3],
      ...[-22.4, -15.6, 15.6, 22.4].map((x): Solid => [x, 0, 0.4, 1.4, 0.6]),
      ...BEFORE_AT.map((b): Solid => [b.x, b.z, 1.05, 1.05, 3]),
    ],
    spots: [out(13.8)],
  },
};
export const museumSpots = (makers: string[], art: string[]): Spot[] => [...BEFORE.map((b, i): Spot => ({ id: `old:${b.id}`, verb: "Look closer", x: BEFORE_AT[i].x, z: BEFORE_AT[i].z + 2.4, r: 1.6, face: N, quiet: true })), ...makers.map((id, i) => hung(MAKER_WALL[i], `maker:${id}`)), ...art.map((id, i) => hung(ART_WALL[i], `art:${id}`))];
/** Where you stand on the plaza after walking out of a place: a few steps out, so the camera behind you has room. */
export const doorstep = (from: Area) => {
  const s = PLANS.plaza.spots.find((x) => x.id === `door:${from}`);
  return s ? { x: s.x - Math.sin(s.face) * 4.5, z: s.z - Math.cos(s.face) * 4.5, face: s.face + Math.PI } : PLANS.plaza.start;
};
/** How far back the camera can go, up to `d`, before it would be inside a building. */
export function room(area: Area, x: number, z: number, y: number, dx: number, dz: number, d: number): number {
  const inside = (t: number) => PLANS[area].solid.some(([cx, cz, w, dd, h, low = 0]) => y < h && y > low - 0.6 && Math.abs(x + dx * t - cx) < w + 1 && Math.abs(z + dz * t - cz) < dd + 1);
  let t = 2.5;
  while (t < d && !inside(t)) t += 0.25;
  return Math.min(t, d);
}
/** Where you come in, depending on where you were. */
export function enter(to: Area, from: Area) {
  if (to === "plaza") return doorstep(from);
  const back = PLANS[to].spots.find((s) => s.id === `door:${from}`);
  if (!back || from === "plaza") return PLANS[to].start;
  return isTheater(to) || to === "cabinets" ? PLANS[to].start : { x: back.x - Math.sin(back.face) * 1.5, z: back.z - Math.cos(back.face) * 1.5, face: back.face + Math.PI };
}

const R = 0.5;
const hits = (p: Plan, x: number, z: number, y: number) => p.solid.some(([cx, cz, w, d, h, low = 0]) => y < h && y + 1.8 > low && Math.abs(x - cx) < w + R && Math.abs(z - cz) < d + R);
/** Moves as far as it can, sliding along walls. Fly over something's top and it's not in the way. */
export function walk(area: Area, x: number, z: number, dx: number, dz: number, y = 0): [number, number] {
  const p = PLANS[area];
  const lim = (v: number, m: number) => Math.max(-m, Math.min(m, v));
  const nx = lim(x + dx, p.w);
  if (!hits(p, nx, z, y)) x = nx;
  const nz = lim(z + dz, p.d);
  if (!hits(p, x, nz, y)) z = nz;
  return [x, z];
}
/** The closest thing you can use from here. */
export function near(spots: Spot[], x: number, z: number): Spot | null {
  let best: Spot | null = null;
  let far = Infinity;
  for (const s of spots) {
    const d = Math.hypot(x - s.x, z - s.z);
    if (d < s.r && d < far) [best, far] = [s, d];
  }
  return best;
}
