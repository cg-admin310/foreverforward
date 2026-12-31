// Two roads that cross, and somebody working the sign. Cars already past the
// line keep going, which is the whole problem.

export type Go = "h" | "v" | "none";
export interface Crossing {
  h: number[];
  v: number[];
  go: Go;
  /** Asked for, and waiting for the next car to roll past the line. */
  next: Go | null;
  through: { h: number; v: number };
  bump: boolean;
}
export const MID = 170;
export const LINE = 100;
const SPEED = 105;
const GAP = 62;
const CLOSE = 46;
const END = 380;
const TOUCH = 30;

export const startCrossing = (): Crossing => ({ h: [230, 168, 106, 44, -18, -80], v: [LINE, LINE - CLOSE, LINE - 2 * CLOSE, LINE - 3 * CLOSE], go: "h", next: null, through: { h: 0, v: 0 }, bump: false });

function roll(cars: number[], open: boolean, by: number): number[] {
  const out: number[] = [];
  for (const at of cars) {
    let to = at + by;
    if (!open && at <= LINE) to = Math.min(to, LINE);
    const ahead = out.at(-1);
    if (ahead !== undefined) to = Math.min(to, Math.max(at, ahead - CLOSE));
    out.push(to);
  }
  return out;
}

export function stepCrossing(c: Crossing, seconds: number): Crossing {
  if (c.bump) return c;
  const by = SPEED * Math.min(seconds, 0.05);
  let { go, next } = c;
  let [h, v] = [roll(c.h, go === "h", by), roll(c.v, go === "v", by)];
  // With only STOP and GO, the sign turns just as somebody has rolled through.
  if (next) {
    const [was, is] = go === "h" ? [c.h, h] : [c.v, v];
    if (is.some((p, i) => p > LINE && was[i] <= LINE)) [go, next] = [next, null];
  }
  const through = { h: c.through.h + h.filter((p) => p > END).length, v: c.through.v + v.filter((p) => p > END).length };
  const refill = (cars: number[]) => {
    const here = cars.filter((p) => p <= END);
    while (here.length < 6) here.push(Math.min(here.at(-1) ?? 0, 0) - GAP);
    return here;
  };
  [h, v] = [refill(h), refill(v)];
  const bump = h.some((x) => v.some((y) => Math.abs(x - MID) < TOUCH && Math.abs(y - MID) < TOUCH));
  return { h, v, go, next, through, bump };
}
/** Nobody is between the line and the far side. */
export const isClear = (c: Crossing) => ![...c.h, ...c.v].some((p) => p > LINE + 1 && p < MID + 50);
