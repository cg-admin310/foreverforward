// Bank Shot: a puck, four walls and some blocks. It leaves a wall at the angle it came in.
// Units are feet on a 100 by 60 table. 0 degrees points right, 90 points up.

export interface Table {
  name: string;
  from: [number, number];
  to: [number, number];
  /** Walls it has to touch before the target counts. */
  bank: number;
  blocks: [x: number, y: number, w: number, h: number][];
}
export const [TW, TH, HOLE] = [100, 60, 4];
export const TABLES: Table[] = [
  { name: "One wall", from: [15, 12], to: [85, 12], bank: 1, blocks: [[45, 0, 10, 26]] },
  { name: "Off center", from: [12, 10], to: [72, 28], bank: 1, blocks: [[38, 0, 8, 34]] },
  { name: "Low bridge", from: [10, 48], to: [88, 40], bank: 1, blocks: [[44, 26, 12, 34]] },
  { name: "Two walls", from: [10, 14], to: [88, 44], bank: 2, blocks: [[46, 22, 8, 16]] },
  { name: "The squeeze", from: [50, 8], to: [62, 40], bank: 2, blocks: [[50, 22, 24, 6]] },
];
export interface Shot {
  path: [number, number][];
  hits: number;
  end: "in" | "block" | "early" | "tired";
  /** The angle it met the first wall at, measured from the wall. */
  meet: number | null;
}
export function shoot(t: Table, deg: number): Shot {
  const a = (deg * Math.PI) / 180;
  let [x, y] = t.from;
  let [dx, dy] = [Math.cos(a), Math.sin(a)];
  const path: [number, number][] = [[x, y]];
  let hits = 0;
  let meet: number | null = null;
  const step = 0.2;
  for (let i = 0; i < 2000; i++) {
    x += dx * step;
    y += dy * step;
    const side = x <= 0 || x >= TW;
    const top = y <= 0 || y >= TH;
    if (side || top) {
      x = Math.max(0, Math.min(TW, x));
      y = Math.max(0, Math.min(TH, y));
      meet ??= Math.round((Math.asin(Math.min(1, Math.abs(side ? dx : dy))) * 180) / Math.PI);
      if (side) dx = -dx;
      if (top) dy = -dy;
      hits++;
      path.push([x, y]);
      if (hits > t.bank + 1) return { path, hits, end: "tired", meet };
    }
    if (t.blocks.some(([bx, by, w, h]) => x > bx && x < bx + w && y > by && y < by + h)) return { path: [...path, [x, y]], hits, end: "block", meet };
    if (Math.hypot(x - t.to[0], y - t.to[1]) < HOLE) return { path: [...path, [x, y]], hits, end: hits >= t.bank ? "in" : "early", meet };
  }
  return { path: [...path, [x, y]], hits, end: "tired", meet };
}
