// The Center's map: where things are, what blocks your way, and what you can
// do where. Meters, with the middle of the plaza at 0, 0.

export type Place = "theater" | "gallery" | "shop" | "arcade";
export interface Spot {
  id: Place;
  name: string;
  /** On the button when you're close. */
  verb: string;
  x: number;
  z: number;
  r: number;
  /** Which way you face when you jump here. */
  face: number;
}
export const SPOTS: Spot[] = [
  { id: "theater", name: "Theater", verb: "Watch the big screen", x: 0, z: -20, r: 7, face: Math.PI },
  { id: "arcade", name: "Arcade", verb: "Pick a game", x: 21, z: 0, r: 6, face: Math.PI / 2 },
  { id: "shop", name: "Shop", verb: "Change your look", x: 0, z: 21, r: 5, face: 0 },
  { id: "gallery", name: "Gallery", verb: "See the gallery", x: -21, z: 0, r: 6.5, face: -Math.PI / 2 },
];

/** Solid boxes: center x, center z, half width, half depth. */
export const SOLID: [number, number, number, number][] = [
  // Theater: the screen, its sides, and two rows of seats with an aisle.
  [0, -32, 13, 0.6], [-13, -27, 0.5, 5], [13, -27, 0.5, 5],
  [-6.2, -24, 3.6, 0.6], [6.2, -24, 3.6, 0.6], [-6.2, -21.5, 3.6, 0.6], [6.2, -21.5, 3.6, 0.6],
  // Arcade: back wall, sides, cabinets.
  [32, 0, 0.6, 12], [27, -12, 5, 0.5], [27, 12, 5, 0.5], [29.8, 0, 1.1, 10.6],
  // Gallery: back wall and sides.
  [-32, 0, 0.6, 12], [-27, -12, 5, 0.5], [-27, 12, 5, 0.5], [-27, 0, 0.8, 2.2],
  // Shop: back wall, sides, two racks.
  [0, 32, 11, 0.6], [-11, 27.5, 0.5, 4.5], [11, 27.5, 0.5, 4.5], [-7, 26.5, 2, 0.6], [7, 26.5, 2, 0.6],
  // The bucket sculpture.
  [0, 0, 3, 3],
];
export const EDGE = 37;
export const TREES: [number, number][] = [[-17, -17], [17, -17], [-17, 17], [17, 17], [-30, -24], [30, -24], [-30, 24], [30, 24], [-20, -30], [20, -30], [-20, 30], [20, 30]];
export const BENCHES: [number, number, number][] = [[-9, -9, Math.PI / 4], [9, -9, -Math.PI / 4], [-9, 9, -Math.PI / 4], [9, 9, Math.PI / 4]];
const R = 0.5;

const blocked = (x: number, z: number) =>
  SOLID.some(([cx, cz, w, d]) => Math.abs(x - cx) < w + R && Math.abs(z - cz) < d + R) || TREES.some(([tx, tz]) => Math.hypot(x - tx, z - tz) < 0.6 + R);

/** Moves as far as it can, sliding along walls. */
export function walk(x: number, z: number, dx: number, dz: number): [number, number] {
  const lim = (v: number) => Math.max(-EDGE, Math.min(EDGE, v));
  const nx = lim(x + dx);
  if (!blocked(nx, z)) x = nx;
  const nz = lim(z + dz);
  if (!blocked(x, nz)) z = nz;
  return [x, z];
}
export const near = (x: number, z: number): Spot | null => SPOTS.find((s) => Math.hypot(x - s.x, z - s.z) < s.r) ?? null;
export const spawnOK = SPOTS.every((s) => !blocked(s.x, s.z)) && !blocked(0, 8);
