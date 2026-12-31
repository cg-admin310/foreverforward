// How you move around Eastbank: run, jump, vault, slide, climb, run along walls,
// and fly. Vaults, slides and climbs happen on their own when you run at something.
// No drawing here, so scripts/check-district.ts can play it. Nobody gets hurt: a
// wall just stops you, and if you fall toward the river your armor catches you.

import { HALF, overRiver, SKYLINE, SOLIDS, type Solid } from "./district";

export interface Wish {
  /** Which way you want to go, out in the world. At most 1 long. */
  x: number;
  z: number;
  /** Sprint. */
  run: boolean;
  /** Jump was pressed since last time. */
  hop: boolean;
  /** Armor on. */
  fly: boolean;
  /** 1 up, -1 down. */
  lift: number;
  /** Barrel roll: 1 right, -1 left. */
  roll: number;
}
export type Mode = "ground" | "air" | "wall" | "climb" | "fly";
export type Beat = "jump" | "vault" | "slide" | "wall" | "kick" | "climb" | "land" | "takeoff" | "landed" | "roll";
export interface Mover {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Which way you face. */
  r: number;
  mode: Mode;
  /** Seconds left of each. */
  vault: number;
  slide: number;
  roll: number;
  rollTo: number;
  /** The wall you're on: which way is off it, and seconds left. */
  nx: number;
  nz: number;
  hold: number;
  /** Until you can catch a wall again. */
  rest: number;
  /** Climbing to here. */
  top: number;
  /** Just left the ground, so a late jump still counts. */
  ledge: number;
  /** Going up after takeoff, to here. */
  rise: number | null;
  /** 0 to 1: how far flying has wound up to top speed. */
  wind: number;
}
export const newMover = (x: number, z: number, r: number, y = 0): Mover => ({ x, y, z, vx: 0, vy: 0, vz: 0, r, mode: "ground", vault: 0, slide: 0, roll: 0, rollTo: 1, nx: 0, nz: 0, hold: 0, rest: 0, top: 0, ledge: 0, rise: null, wind: 0 });

export const SPEED = { jog: 8, sprint: 13.5, cruise: 14, fly: 27 };
export const ROLL_TIME = 0.6;
const G = 24;
const JUMP = 8.4;
const R = 0.45;
/** Steps this small aren't in the way. */
const STEP = 0.55;

/* What's near a spot, looked up by square */
const CELL = 16;
const squares = new Map<number, Solid[]>();
const key = (i: number, j: number) => i * 1000 + j;
for (const s of SOLIDS)
  for (let i = Math.floor((s[0] - s[2] - 2) / CELL); i <= Math.floor((s[0] + s[2] + 2) / CELL); i++)
    for (let j = Math.floor((s[1] - s[3] - 2) / CELL); j <= Math.floor((s[1] + s[3] + 2) / CELL); j++) {
      const k = key(i, j);
      if (!squares.has(k)) squares.set(k, []);
      squares.get(k)!.push(s);
    }
const NONE: Solid[] = [];
const around = (x: number, z: number) => squares.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? NONE;
/** What a body this tall would be inside of. */
export function inside(x: number, y: number, z: number, tall = 1.75, r = R): Solid | null {
  for (const s of around(x, z)) if (y + STEP < s[4] && y + tall > (s[5] ?? 0) && Math.abs(x - s[0]) < s[2] + r && Math.abs(z - s[1]) < s[3] + r) return s;
  return null;
}
/** The highest thing to stand on at or just above your feet. */
export function floorUnder(x: number, y: number, z: number): number {
  let top = 0;
  for (const s of around(x, z)) if (s[4] <= y + STEP + 0.01 && s[4] > top && Math.abs(x - s[0]) < s[2] + 0.3 && Math.abs(z - s[1]) < s[3] + 0.3) top = s[4];
  return top;
}
const near = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);
const lim = (v: number) => Math.max(-HALF, Math.min(HALF, v));

/** One slice of time. Says what just happened. */
export function move(m: Mover, w: Wish, dt: number): Beat[] {
  const out: Beat[] = [];
  const want = Math.hypot(w.x, w.z);
  m.vault = Math.max(0, m.vault - dt);
  m.slide = Math.max(0, m.slide - dt);
  m.roll = Math.max(0, m.roll - dt);
  m.rest = Math.max(0, m.rest - dt);

  /* Armor on, armor off */
  if (w.fly && m.mode !== "fly") {
    [m.mode, m.rise, m.wind, m.slide, m.vault] = ["fly", Math.min(SKYLINE, Math.max(m.y + 1.5, floorUnder(m.x, m.y, m.z) + 3.4)), 0, 0, 0];
    m.vy = Math.max(m.vy, 2);
  } else if (!w.fly && m.mode === "fly") [m.mode, m.rise] = ["air", null];

  if (m.mode === "fly") {
    m.wind = near(m.wind, want > 0.85 ? 1 : 0, want > 0.85 ? 0.9 : 3, dt);
    const top = SPEED.cruise + (SPEED.fly - SPEED.cruise) * m.wind;
    if (w.roll && !m.roll) {
      [m.roll, m.rollTo] = [ROLL_TIME, w.roll];
      out.push("roll");
    }
    // A roll slides you to the side of the way you face.
    const side = m.roll > ROLL_TIME * 0.35 ? 17 * m.rollTo : 0;
    m.vx = near(m.vx, w.x * top - Math.cos(m.r) * side, side ? 12 : 4.5, dt);
    m.vz = near(m.vz, w.z * top + Math.sin(m.r) * side, side ? 12 : 4.5, dt);
    if (w.lift) m.rise = null;
    const up = m.rise !== null ? 6.5 : w.lift * 10;
    m.vy = near(m.vy, up, 7, dt);
    if (m.rise !== null && m.y >= m.rise) [m.rise, m.vy] = [null, 1];
  } else if (m.mode === "climb") {
    m.y += 7.5 * dt;
    if (m.y >= m.top) {
      [m.y, m.mode, m.vy] = [m.top + 0.02, "air", 2.2];
      [m.vx, m.vz] = [-m.nx * 6.5, -m.nz * 6.5];
    }
    return out;
  } else if (m.mode === "wall") {
    m.hold -= dt;
    m.vy -= 5.5 * dt;
    const along = Math.max(8.5, Math.hypot(m.vx, m.vz) || 0);
    const go = Math.sign(m.vx * m.nz - m.vz * m.nx) || 1;
    [m.vx, m.vz] = [m.nz * go * along, -m.nx * go * along];
    const there = inside(m.x - m.nx * 0.5, m.y + 0.2, m.z - m.nz * 0.5);
    if (w.hop) {
      [m.mode, m.vy, m.rest] = ["air", JUMP, 0.18];
      [m.vx, m.vz] = [m.vx * 0.9 + m.nx * 8.5, m.vz * 0.9 + m.nz * 8.5];
      out.push("kick");
    } else if (!there || m.hold <= 0 || want < 0.2) {
      [m.mode, m.rest] = ["air", 0.35];
      m.vx += m.nx * 2.5;
      m.vz += m.nz * 2.5;
      // Run out of wall and it carries you on.
      if (!there) m.vy = Math.max(m.vy, 4);
    }
  } else {
    const ground = m.mode === "ground";
    const top = want * (w.run ? SPEED.sprint : SPEED.jog) * (m.slide ? 1.1 : 1);
    const k = ground ? (want > 0.1 ? 9 : 13) : 2.6;
    m.vx = near(m.vx, want ? (w.x / want) * top : 0, k, dt);
    m.vz = near(m.vz, want ? (w.z / want) * top : 0, k, dt);
    m.ledge = ground ? 0.12 : m.ledge - dt;
    if (w.hop && m.ledge > 0) {
      [m.mode, m.vy, m.ledge, m.slide] = ["air", JUMP, 0, 0];
      out.push("jump");
    } else if (w.hop) out.push("takeoff");
    if (m.mode === "air") m.vy = Math.max(-26, m.vy - G * dt);
    const speed = Math.hypot(m.vx, m.vz);
    if (m.mode === "ground" && speed > 2.5) {
      // Something low ahead: over it, or under it.
      const [dx, dz] = [m.vx / speed, m.vz / speed];
      const over = 0.2 + speed * 0.17;
      const low = inside(m.x + dx * over, m.y, m.z + dz * over);
      if (low) {
        const up = low[4] - m.y;
        if ((low[5] ?? 0) - m.y > 0.95) {
          if (!m.slide) out.push("slide");
          m.slide = Math.max(m.slide, 0.42);
        } else if (up <= 1.3) {
          [m.mode, m.vy, m.vault, m.ledge] = ["air", Math.sqrt(2 * G * (up + 0.4)), 0.5, 0];
          out.push("vault");
        }
      }
    }
  }

  /* Go there, sliding along whatever's in the way */
  // Still under something: stay down until you're out.
  const under = !m.slide && !m.vault && !!inside(m.x, m.y, m.z);
  if (under && m.mode === "ground") m.slide = 0.1;
  const tall = m.slide || m.vault || under ? 1.1 : 1.75;
  const wet = (x: number, z: number) => m.mode === "ground" && overRiver(x, z);
  let hit: Solid | null = null;
  const nx = lim(m.x + m.vx * dt);
  const a = inside(nx, m.y, m.z, tall);
  let [bx, bz] = [0, 0];
  if (a) [hit, bx] = [a, -Math.sign(m.vx)];
  else if (!wet(nx, m.z)) m.x = nx;
  const nz = lim(m.z + m.vz * dt);
  const b = inside(m.x, m.y, nz, tall);
  if (b) [hit, bz] = [b, -Math.sign(m.vz)];
  else if (!wet(m.x, nz)) m.z = nz;

  if (hit && m.mode !== "fly" && m.mode !== "wall") {
    const up = hit[4] - m.y;
    const [wx, wz] = bx ? [bx, 0] : [0, bz];
    const into = -(w.x * wx + w.z * wz);
    const along = Math.abs(bx ? m.vz : m.vx);
    if (into > 0.5 && up > STEP && up <= (m.mode === "air" ? 2.1 : 3.2) && !(hit[5] && hit[5] > m.y)) {
      [m.mode, m.top, m.nx, m.nz, m.slide] = ["climb", hit[4], wx, wz, 0];
      out.push("climb");
      return out;
    }
    // Along it, up in the air: that's a wall run.
    if (m.mode === "air" && !m.rest && !m.vault && along > 4.5 && up > 1.4 && want > 0.3 && m.vy > -17) {
      [m.mode, m.nx, m.nz, m.hold, m.vy] = ["wall", wx, wz, 1.35, Math.max(m.vy * 0.5, 3.1)];
      out.push("wall");
    }
    if (m.mode !== "wall") {
      if (bx) m.vx = 0;
      if (bz) m.vz = 0;
    }
  } else if (hit) {
    if (bx) m.vx *= 0.2;
    if (bz) m.vz *= 0.2;
  }

  /* Up and down */
  if (m.mode === "ground") {
    const f = floorUnder(m.x, m.y, m.z);
    if (f < m.y - 0.35) [m.mode, m.vy] = ["air", 0];
    else m.y = near(m.y, f, 22, dt);
  } else {
    let y = m.y + m.vy * dt;
    const f = floorUnder(m.x, m.y, m.z);
    // Your head on the bottom of a bridge.
    if (m.vy > 0) for (const s of around(m.x, m.z)) if (s[5] && m.y + tall - 0.05 <= s[5] && y + tall > s[5] && Math.abs(m.x - s[0]) < s[2] + 0.3 && Math.abs(m.z - s[1]) < s[3] + 0.3) [y, m.vy] = [m.y, 0];
    const water = overRiver(m.x, m.z);
    if (m.mode === "fly") {
      const low = water ? 1.1 : f + (f ? 0.05 : 0);
      if (y <= low) {
        y = low;
        m.vy = Math.max(0, m.vy);
        if (w.lift < 0 && !water) {
          [m.mode, m.y] = ["ground", f];
          out.push("landed");
          return out;
        }
      }
      if (y > SKYLINE) [y, m.vy] = [SKYLINE, Math.min(0, m.vy)];
    } else if (water && y < 1.2) {
      // Over the river: the armor comes on by itself.
      out.push("takeoff");
      m.vy = 5;
      y = m.y;
    } else if (y <= f && m.vy <= 0) {
      [y, m.vy, m.mode, m.vault] = [f, 0, "ground", 0];
      out.push("land");
    }
    m.y = y;
  }
  const speed = Math.hypot(m.vx, m.vz);
  if (speed > 0.4 && want > 0.1 && !m.roll) {
    const to = Math.atan2(m.vx, m.vz);
    m.r += Math.atan2(Math.sin(to - m.r), Math.cos(to - m.r)) * Math.min(1, dt * (m.mode === "fly" ? 9 : 13));
  }
  return out;
}

/** What friends see you doing, by number. Only add to the end. */
const ACTS = ["", "jump", "vault", "slide", "wallLeft", "wallRight", "rollLeft", "rollRight", "climb", "dive"] as const;
export type ActName = (typeof ACTS)[number];
export function actOf(m: Mover): number {
  const speed = Math.hypot(m.vx, m.vz);
  const name: ActName =
    m.mode === "fly" ? (m.roll ? (m.rollTo > 0 ? "rollRight" : "rollLeft") : speed > 17 ? "dive" : "")
    : m.mode === "wall" ? (m.nx * Math.cos(m.r) - m.nz * Math.sin(m.r) > 0 ? "wallRight" : "wallLeft")
    : m.mode === "climb" ? "climb"
    : m.vault ? "vault"
    : m.mode === "air" ? "jump"
    : m.slide ? "slide" : "";
  return ACTS.indexOf(name);
}
export const actName = (n: number): ActName => ACTS[n] ?? "";
