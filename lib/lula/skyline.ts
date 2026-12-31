// Skyline Run: vault across the rooftops and fly over the city, in one race.
//
// No pictures in here, just the course and how a player moves on it, so a script
// can race it too (scripts/check-skyline.ts). The speeds, steering and forgiveness
// are the Full Sync game's own, from its chases.
//
// A place on the course is three numbers: s is how far along, u is how far to
// your right, and h is how high your feet are above the roof line.

import { rng } from "./math";

export type Part = "run" | "fly";
export type Kind = "low" | "bar" | "wall" | "gap" | "pad" | "chip" | "ring" | "beam" | "mast" | "pod";
export interface Thing {
  kind: Kind;
  s: number;
  u: number;
  h: number;
  /** Half as wide as it is. For a ring or a pod, how big around. */
  w: number;
  /** How long it is, along the course. */
  len: number;
}
export interface Course {
  first: Part;
  /** Where running and flying trade places. */
  turn: number;
  end: number;
  things: Thing[];
  /** Where the flying part goes through the data hall. */
  hall: [number, number];
  /** Every 2 meters: where the middle of the course is, and which way it faces. */
  line: { x: number; z: number; yaw: number }[];
}

export const RUN = 19;
export const FLY = 26;
export const ROAD = 4.9;
export const SKY = { side: 8.5, low: 0.8, high: 11.5 };
const RUN_LONG = 640;
const FLY_LONG = 1020;
/** Clear space around the start, the finish and the change. */
const CLEAR = 46;
/** Past the finish, so there's somewhere to slow down. */
export const AFTER = 90;
const LANE = 3.2;

/** The same number always makes the same course. Even numbers run first, odd ones fly first. */
export const firstPart = (seed: number): Part => (seed % 2 ? "fly" : "run");
export const seedFor = (first: Part, seed: number) => (firstPart(seed) === first ? seed : seed ^ 1);
export const partAt = (c: Course, s: number): Part => (s < c.turn === (c.first === "run") ? "run" : "fly");

export function makeCourse(seed: number): Course {
  const r = rng(seed);
  const first = firstPart(seed);
  const [turn, end] = [first === "run" ? RUN_LONG : FLY_LONG, RUN_LONG + FLY_LONG];
  const things: Thing[] = [];
  const add = (kind: Kind, s: number, u: number, h: number, w: number, len = 0.8) => things.push({ kind, s, u, h, w, len });
  const pick = <T,>(list: T[]) => list[Math.floor(r() * list.length)];
  const side = () => (r() < 0.5 ? -1 : 1);

  const runFrom = first === "run" ? 0 : turn;
  let was = "";
  // A new shape every second and a half or so. The first few are one idea each.
  const learn = ["low", "bar", "gap", "walls"];
  for (let s = runFrom + CLEAR, n = 0; s < runFrom + RUN_LONG - CLEAR; n++) {
    let what = learn[n] ?? pick(["low", "low", "bar", "gap", "walls", "split", "pads", "double"]);
    if (what === was) what = "low";
    was = what;
    if (what === "low") {
      add("low", s, 0, 0, ROAD + 0.4);
      for (const k of [-1, 0, 1]) add("chip", s + k * 2.2, 0, 2.1 - Math.abs(k) * 0.4, 0.5);
    } else if (what === "bar") add("bar", s, 0, 1.45, ROAD + 0.4);
    else if (what === "gap") add("gap", s, 0, 0, ROAD, 7 + r() * 2.5);
    else if (what === "walls") {
      const a = side() * LANE;
      add("wall", s, a, 0, 1.7, 3);
      add("wall", s, 0, 0, 1.6, 3);
      for (let k = 0; k < 4; k++) add("chip", s - 3 + k * 2.4, -a, 1, 0.5);
    } else if (what === "split") {
      // A wall one way, something to vault the other.
      const a = side();
      add("wall", s, a * 2.7, 0, 2.4, 3);
      add("low", s, -a * 2.5, 0, 2.5);
      add("pad", s + 5, -a * 2.5, 0, 1.3, 3);
    } else if (what === "pads") {
      const a = side() * LANE;
      add("pad", s - 4, a, 0, 1.3, 3);
      for (let k = 0; k < 5; k++) add("chip", s + k * 2.4, a, 1, 0.5);
    } else {
      // Vault, then slide.
      add("low", s, 0, 0, ROAD + 0.4);
      s += 19;
      add("bar", s, 0, 1.45, ROAD + 0.4);
    }
    s += 27 + r() * 9;
  }

  const flyFrom = first === "fly" ? 0 : turn;
  const hall: [number, number] = [flyFrom + 430, flyFrom + 660];
  let [u, h] = [0, 5];
  for (let s = flyFrom + CLEAR + 14, n = 0; s < flyFrom + FLY_LONG - CLEAR - 24; n++) {
    const inside = s > hall[0] - 12 && s < hall[1] + 12;
    const reach = inside ? 6 : 7;
    // The next ring is never farther than anybody can get to.
    u = Math.max(-reach, Math.min(reach, u + (r() * 2 - 1) * 9));
    h = Math.max(2.4, Math.min(9.6, h + (r() * 2 - 1) * 5.5));
    add("ring", s, u, h, 2.3);
    for (const k of [-3, -2, 2, 3]) if (r() < 0.6) add("chip", s + k * 3, u, h, 0.6);
    // Something in the way beside the ring, never in it.
    const door = Math.abs(s - hall[0]) < 16 || Math.abs(s - hall[1]) < 16;
    if (n > 0 && !door) {
      const what = pick(["beam", "mast", "pods", "pods", "none"]);
      const at = s + 1;
      if (what === "beam") add("beam", at, 0, h > 6 ? h - 4.4 : h + 4.4, SKY.side + 3, 1.6);
      else if (what === "mast") {
        const a = u > 0 ? u - 4.6 : u + 4.6;
        add("mast", at, a, 0, 0.9, 1.8);
      } else if (what === "pods") for (let k = 0; k < 3; k++) {
        const [a, b] = [(r() * 2 - 1) * 8, 1.5 + r() * 9];
        if (Math.hypot(a - u, b - h) > 4.8) add("pod", at + (k - 1) * 5, a, b, 1.35, 2.6);
      }
    }
    s += 38 + r() * 10;
  }
  things.sort((a, b) => a.s - b.s);

  // The bends. It never turns far enough to cross itself.
  const [p, q] = [r() * 6, r() * 6];
  const line: Course["line"] = [];
  let [x, z] = [0, 0];
  for (let s = -60; s <= end + AFTER + 260; s += 2) {
    const ease = Math.min(1, Math.max(0, s / 60));
    const yaw = (0.42 * Math.sin(s / 170 + p) + 0.2 * Math.sin(s / 71 + q) - 0.42 * Math.sin(p) - 0.2 * Math.sin(q)) * ease;
    line.push({ x, z, yaw });
    x += Math.sin(yaw) * 2;
    z += Math.cos(yaw) * 2;
  }
  return { first, turn, end, things, hall, line };
}

/** A spot on the course, out in the world. */
export function place(c: Course, s: number, u: number, out: { x: number; z: number; yaw: number }) {
  const f = Math.max(0, Math.min(c.line.length - 1.001, (s + 60) / 2));
  const i = Math.floor(f);
  const [a, b, k] = [c.line[i], c.line[i + 1], f - i];
  out.yaw = a.yaw + (b.yaw - a.yaw) * k;
  out.x = a.x + (b.x - a.x) * k - Math.cos(out.yaw) * u;
  out.z = a.z + (b.z - a.z) * k + Math.sin(out.yaw) * u;
  return out;
}

export interface Keys {
  /** Left and right, down and up: -1 to 1. */
  x: number;
  y: number;
  jump: boolean;
  slide: boolean;
  boost: boolean;
}
export type Beat = "jump" | "lift" | "vault" | "slide" | "bump" | "fall" | "chip" | "ring" | "pad" | "takeoff" | "land" | "done" | "caught";
export interface Runner {
  s: number;
  u: number;
  h: number;
  speed: number;
  vu: number;
  vh: number;
  part: Part;
  /** Off the roof, and whether the second jump is spent. */
  air: boolean;
  lift: boolean;
  /** Seconds since each thing happened. */
  slide: number;
  vault: number;
  surge: number;
  bump: number;
  fall: number;
  jumpAsk: number;
  slideAsk: number;
  /** 0 to 1. Chips and rings fill it, boosting spends it. */
  power: number;
  boosting: boolean;
  t: number;
  done: boolean;
  chips: number;
  rings: number;
  bumps: number;
  used: Set<Thing>;
  /** How far the runaway is, when there is one. */
  prey: number | null;
  caught: number;
  held: { jump: boolean; slide: boolean };
}
const LONG_AGO = 99;
export const newRunner = (c: Course, chase: boolean): Runner => ({
  s: 0, u: 0, h: c.first === "fly" ? 3 : 0, speed: 0, vu: 0, vh: 0, part: c.first, air: false, lift: false,
  slide: LONG_AGO, vault: LONG_AGO, surge: LONG_AGO, bump: LONG_AGO, fall: LONG_AGO, jumpAsk: LONG_AGO, slideAsk: LONG_AGO,
  power: 0.35, boosting: false, t: 0, done: false, chips: 0, rings: 0, bumps: 0, used: new Set(), prey: chase ? 48 : null, caught: 0, held: { jump: false, slide: false },
});

export const SLIDE_FOR = 0.8;
export const FALL_FOR = 0.95;
const EARLY = 0.22;
const near = (v: number, to: number, rate: number, dt: number) => v + (to - v) * Math.min(1, rate * dt);
const toward = (v: number, to: number, by: number) => (v < to ? Math.min(to, v + by) : Math.max(to, v - by));
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/** One slice of time. Nothing here can hurt anybody or stop them: a bump only slows you down. */
export function step(c: Course, p: Runner, k: Keys, dt: number): Beat[] {
  const out: Beat[] = [];
  p.t += p.done ? 0 : dt;
  for (const key of ["slide", "vault", "surge", "bump", "fall", "jumpAsk", "slideAsk"] as const) p[key] += dt;
  if (k.jump && !p.held.jump) p.jumpAsk = 0;
  if (k.slide && !p.held.slide) p.slideAsk = 0;
  p.held = { jump: k.jump, slide: k.slide };

  const run = p.part === "run";
  p.boosting = k.boost && p.power > 0 && !p.done && p.fall > FALL_FOR;
  if (p.boosting) p.power = Math.max(0, p.power - dt * 0.34);
  const want = p.done ? 0 : (run ? RUN : FLY) * (p.surge < 1.1 ? 1.2 : 1) * (p.boosting ? 1.22 : 1);
  p.speed = toward(p.speed, want, dt * (p.done ? 14 : p.speed < want ? (p.bump < 1.6 ? 8 : 15) : 9));
  const from = p.s;
  p.s += p.speed * dt;

  if (p.fall < FALL_FOR) {
    // Your SOLO swings you up to the next roof. You keep moving the whole time.
    const q = p.fall / FALL_FOR;
    p.h = q < 0.45 ? -6 * (q / 0.45) ** 2 : -6 + 6.6 * ((q - 0.45) / 0.55);
    p.vu = 0;
  } else if (run) {
    const to = k.x * 11.5;
    p.vu = near(p.vu, to, Math.abs(to) > Math.abs(p.vu) ? 14 : 20, dt);
    if (p.jumpAsk < EARLY && (!p.air || !p.lift)) {
      p.jumpAsk = p.slide = LONG_AGO;
      if (!p.air) {
        [p.air, p.lift, p.vh] = [true, false, 7.4];
        const over = c.things.some((t) => t.kind === "low" && t.s > p.s && t.s < p.s + p.speed * 0.55 && Math.abs(p.u - t.u) < t.w + 0.4);
        if (over) p.vault = 0;
        out.push(over ? "vault" : "jump");
      } else {
        [p.lift, p.vh, p.vault] = [true, 7, LONG_AGO];
        out.push("lift");
      }
    }
    if (p.slideAsk < EARLY) {
      if (p.air) p.vh = Math.min(p.vh, -13);
      else {
        [p.slideAsk, p.slide] = [LONG_AGO, 0];
        out.push("slide");
      }
    }
    if (p.air) {
      p.vh -= 20 * dt;
      p.h += p.vh * dt;
      if (p.h <= 0) [p.h, p.vh, p.air, p.lift] = [0, 0, false, false];
    }
  } else {
    p.vu = near(p.vu, k.x * 17, 9, dt);
    p.vh = near(p.vh, clamp(k.y + (k.jump ? 1 : 0) - (k.slide ? 1 : 0), -1, 1) * 12, 9, dt);
    p.h = clamp(p.h + p.vh * dt, SKY.low, SKY.high);
    // Coming up on the landing, it lines you up with the roof.
    const left = c.first === "fly" ? c.turn - p.s : 999;
    if (left < 34) {
      const pull = dt * (1 + (34 - left) * 0.16);
      p.u = near(p.u, clamp(p.u, -3, 3), pull, 1);
      p.h = near(p.h, 0.8, pull, 1);
    }
  }
  const side = run ? ROAD : SKY.side;
  p.u = clamp(p.u + p.vu * dt, -side, side);
  if (Math.abs(p.u) >= side - 0.001) p.vu = 0;

  /* Changing over */
  const now = partAt(c, p.s);
  if (now !== p.part) {
    p.part = now;
    p.surge = 0;
    if (now === "fly") {
      [p.vh, p.h, p.air, p.slide, p.vault] = [9, Math.max(p.h, SKY.low), false, LONG_AGO, LONG_AGO];
      out.push("takeoff");
    } else {
      [p.air, p.lift, p.vh, p.jumpAsk, p.slideAsk] = [p.h > 0.1, true, Math.min(p.vh, -2), LONG_AGO, LONG_AGO];
      out.push("land");
    }
  }

  /* What's in the way, and what's worth getting */
  const bump = (t: Thing, away = 0) => {
    p.used.add(t);
    p.bumps++;
    p.speed = Math.min(p.speed, (run ? RUN : FLY) * 0.4);
    [p.bump, p.surge] = [0, LONG_AGO];
    if (away) p.vu = away;
    out.push("bump");
  };
  for (const t of c.things) {
    if (t.s - t.len > p.s + 2) break;
    if (t.s + t.len < from - 2 || p.used.has(t)) continue;
    const du = Math.abs(p.u - t.u);
    const crossed = from <= t.s && p.s > t.s;
    const inside = p.s > t.s - t.len / 2 && from < t.s + t.len / 2;
    const middle = p.h + 1.1;
    if (t.kind === "chip") {
      if (crossed && du < 1.25 && Math.abs((p.part === "run" ? middle : p.h) - t.h) < 1.6) {
        p.used.add(t);
        p.chips++;
        p.power = Math.min(1, p.power + 0.055);
        out.push("chip");
      }
    } else if (t.kind === "ring") {
      if (crossed && Math.hypot(p.u - t.u, p.h - t.h) < t.w + 0.35) {
        p.used.add(t);
        p.rings++;
        p.power = Math.min(1, p.power + 0.1);
        p.surge = 0.35;
        out.push("ring");
      }
    } else if (p.done || p.fall < FALL_FOR) continue;
    else if (t.kind === "pad") {
      if (inside && du < t.w + 0.3 && p.h < 0.4) {
        p.used.add(t);
        p.surge = 0;
        out.push("pad");
      }
    } else if (t.kind === "low") {
      if (!crossed || du > t.w + 0.35) continue;
      if (p.h < 0.5) {
        bump(t);
        // Stumbles over it.
        [p.air, p.lift, p.vh] = [true, true, 5];
      } else if (p.vault < 0.8) {
        // A clean vault carries you.
        p.used.add(t);
        p.surge = 0.3;
      }
    } else if (t.kind === "bar") {
      if (crossed && p.slide > SLIDE_FOR && p.h < 2.4) bump(t);
    } else if (t.kind === "wall") {
      if (inside && du < t.w + 0.35 && p.h < 2.4) bump(t, (p.u === t.u ? (t.u > 0 ? -1 : 1) : Math.sign(p.u - t.u)) * 13);
    } else if (t.kind === "gap") {
      if (p.s > t.s + 0.5 && p.s < t.s + t.len - 0.3 && p.h <= 0.02) {
        bump(t);
        // Fast enough to be across by the time you're back up.
        p.speed = Math.max(11, (t.s + t.len - p.s + 1.5) / FALL_FOR);
        [p.fall, p.air, p.lift, p.vh] = [0, true, true, 0];
        out.push("fall");
      }
    } else if (t.kind === "beam") {
      if (inside && Math.abs(p.h - t.h) < 1.25) bump(t);
    } else if (t.kind === "mast") {
      if (inside && du < t.w + 0.75) bump(t, (Math.sign(p.u - t.u) || 1) * 14);
    } else if (t.kind === "pod") {
      if (inside && Math.hypot(p.u - t.u, p.h - t.h) < t.w + 0.7) bump(t, (Math.sign(p.u - t.u) || 1) * 14);
    }
  }

  /* The runaway keeps just ahead for the first half, then it's catchable. */
  if (p.prey !== null && !p.caught && p.t > 0) {
    const gap = p.prey - p.s;
    const base = partAt(c, p.prey) === "run" ? RUN : FLY;
    const pace = p.done ? 0 : p.s < c.end * 0.55 ? clamp(1 + (36 - gap) * 0.012, 0.9, 1.3) : 1.0;
    p.prey = Math.min(c.end + 60, p.prey + base * pace * dt);
    if (p.prey - p.s < 2.5 && !p.done) {
      p.caught = p.t;
      out.push("caught");
    }
  }
  if (!p.done && p.s >= c.end) {
    p.done = true;
    out.push("done");
  }
  return out;
}

/** Best times are kept as numbers that go up, like every other score. */
const TOP = 100_000;
export const scoreFor = (t: number) => Math.max(1, TOP - Math.round(t * 100));
export const timeOf = (score: number) => (TOP - score) / 100;
export const clock = (t: number) => `${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, "0")}`;
