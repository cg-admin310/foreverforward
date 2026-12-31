// The rules behind each working invention. The numbers are real where a page
// says so, and rounded so a kid can check them.

/* West: how much wider the Earth is from center to equator than center to pole. */
export const BULGE = 21;
export const PHONE = { x: 186, y: 172 };
export const SATS = [
  { x: 40, y: 26 },
  { x: 326, y: 62 },
  { x: 214, y: 344 },
];
/** Each satellite's circle, and the best guess at where the phone is. */
export function fix(bulge: number, on: boolean[]) {
  const miss = (bulge - BULGE) * 1.9;
  const ways = SATS.map((s) => {
    const far = Math.hypot(PHONE.x - s.x, PHONE.y - s.y);
    return { far, u: [(PHONE.x - s.x) / far, (PHONE.y - s.y) / far] };
  });
  const circles = ways.map((w) => w.far + miss);
  const ready = on.every(Boolean);
  // The spot closest to all three circles at once.
  let [a, b, d, p, q] = [0, 0, 0, 0, 0];
  for (const { u } of ways) {
    a += u[0] * u[0];
    b += u[0] * u[1];
    d += u[1] * u[1];
    p += u[0] * miss;
    q += u[1] * miss;
  }
  const det = a * d - b * b;
  const dot = { x: PHONE.x + (d * p - b * q) / det, y: PHONE.y + (a * q - b * p) / det };
  return { circles, dot, off: Math.abs(bulge - BULGE), found: ready && Math.abs(bulge - BULGE) <= 1 };
}

/* Johnson: once around in 90 minutes is 4 degrees a minute. */
export const SHIP = 240;
export const DRIFT = 40;
export const MILES = 69;
export const COMPUTER_SAYS = 60;
export const landsAt = (minute: number) => minute * 4 + DRIFT;
/** Degrees past the ship. Below zero is short of it. */
export const missBy = (minute: number) => landsAt(minute) - SHIP;

/* Thomas: a curved mirror. Everything is measured from the mirror. */
export const FOCUS = 70;
/** Where the floating picture forms, and how big it is next to the real thing. Null when the light never meets. */
export function floats(far: number): { far: number; size: number } | null {
  if (far <= FOCUS * 1.05) return null;
  const to = (FOCUS * far) / (far - FOCUS);
  return { far: to, size: to / far };
}
export const HAND = 105;

/* Morgan: cars through from each road, before the clock runs out. */
export const RUSH = { need: 12, seconds: 30 };

/* Lawson: small games for a console with a paddle. The field is 160 by 100. */
export type CartId = "tennis" | "catch" | "dodge";
export interface Tv {
  things: { x: number; y: number; vx: number; vy: number }[];
  wait: number;
  score: number;
  hit: number;
}
export const CART_GOAL = 5;
export const PADDLE_Y = 90;
export const newTv = (id: CartId): Tv => ({ things: id === "tennis" ? [{ x: 50, y: 20, vx: 34, vy: 46 }] : [], wait: 0.3, score: 0, hit: 0 });
export function stepTv(id: CartId, t: Tv, me: number, dt: number, luck: number): Tv {
  let { score, wait, hit } = t;
  hit = Math.max(0, hit - dt);
  if (id === "tennis") {
    let { x, y, vx, vy } = t.things[0];
    x += vx * dt;
    y += vy * dt;
    if (x < 3 || x > 157) [x, vx] = [Math.min(157, Math.max(3, x)), -vx];
    if (y < 3) [y, vy] = [3, Math.abs(vy)];
    if (vy > 0 && y >= PADDLE_Y - 4 && y < PADDLE_Y + 3 && Math.abs(x - me) < 18) {
      [y, vy, vx] = [PADDLE_Y - 4, -Math.abs(vy), Math.max(-60, Math.min(60, vx + (x - me) * 1.6))];
      score++;
    } else if (y > 106) [x, y, vx, vy] = [20 + luck * 120, 10, luck > 0.5 ? -30 : 30, 46];
    return { things: [{ x, y, vx, vy }], wait, score, hit };
  }
  wait -= dt;
  const things = t.things.map((o) => ({ ...o, y: o.y + o.vy * dt }));
  if (wait <= 0) {
    // Half the rocks come right at you, so standing still doesn't work.
    const x = id === "dodge" && luck < 0.55 ? me : 12 + luck * 136;
    things.push({ x, y: -6, vx: 0, vy: id === "dodge" ? 54 : 52 });
    wait = id === "dodge" ? 1 : 0.9;
  }
  const left = things.filter((o) => {
    const touch = Math.abs(o.y - PADDLE_Y) < 6 && Math.abs(o.x - me) < (id === "dodge" ? 13 : 17);
    if (touch && id === "catch") return (score++, false);
    if (touch) return (([score, hit] = [Math.max(0, score - 2), 0.4]), false);
    if (o.y > 104) return (id === "dodge" && score++, false);
    return true;
  });
  return { things: left, wait, score, hit };
}
