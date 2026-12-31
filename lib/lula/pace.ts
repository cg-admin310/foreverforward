// How often players in a room tell each other where they are. Every update goes
// to everyone, so eight people cost sixteen times what two do. Your page sends
// which way you're going, not only where you are. Friends' pages draw you along
// that path, and yours works out the same guess and speaks up when it's wrong.

/** Where a friend is. Read every frame, so it lives outside React state. */
export interface Pose {
  x: number;
  z: number;
  r: number;
  walking: boolean;
  /** Up in the air, and how high off the ground. */
  fly?: boolean;
  y?: number;
  sit?: boolean;
  /** Vaulting, sliding, rolling: a number from parkour.ts. */
  act?: number;
  /** Meters a second over the ground, how fast that turns, and meters a second up. */
  go?: number;
  turn?: number;
  up?: number;
  /** Which way they're going, when that isn't the way they face. */
  dir?: number;
  /** When it got here, in milliseconds. */
  at?: number;
}
type Spot = Pick<Pose, "x" | "z" | "r"> & { y: number };

/** Nobody is drawn further ahead than this on a guess, in seconds. */
const AHEAD = 1.3;
/** Where they should be `age` seconds after that was sent. */
export function guess(p: Pose, age: number, out: Spot = { x: 0, y: 0, z: 0, r: 0 }): Spot {
  const [t, go, w] = [Math.max(0, Math.min(AHEAD, age)), p.go ?? 0, p.turn ?? 0];
  const dir = p.dir ?? p.r;
  if (Math.abs(w) < 0.05) {
    out.x = p.x + Math.sin(dir) * go * t;
    out.z = p.z + Math.cos(dir) * go * t;
  } else {
    out.x = p.x + (go / w) * (Math.cos(dir) - Math.cos(dir + w * t));
    out.z = p.z + (go / w) * (Math.sin(dir + w * t) - Math.sin(dir));
  }
  out.y = Math.max(0, (p.y ?? 0) + (p.up ?? 0) * t);
  out.r = p.r + w * t;
  return out;
}

/** The shortest time between updates, in milliseconds, with this many others in the room. */
export const gapFor = (others: number) => 120 + Math.max(0, Math.min(5, others - 2)) * 45;
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
const SOON = 110;

/** Decides when your spot is worth sending. Give it your spot many times a second. */
export function newPacer() {
  let was: { p: Pose; t: number; dir: number | null } | null = null;
  let sent: { p: Pose; t: number } | null = null;
  const at: Spot = { x: 0, y: 0, z: 0, r: 0 };
  return {
    /** What to send now, or null. `someone`: somebody new can see you. */
    next(p: Pose, now: number, others: number, someone = false): Pose | null {
      const dt = was ? (now - was.t) / 1000 : 0;
      if (was && dt < 0.03) return null;
      const [dx, dz] = was ? [p.x - was.p.x, p.z - was.p.z] : [0, 0];
      const far = Math.hypot(dx, dz);
      const go = dt > 0 && dt < 0.5 ? far / dt : 0;
      // Faster than anyone moves means they were put somewhere else.
      const moving = go > 0.4 && go < 40;
      const dir = moving ? Math.atan2(dx, dz) : null;
      const w = dir !== null && was && was.dir !== null ? wrap(dir - was.dir) / dt : 0;
      const up = dt > 0 && dt < 0.5 ? ((p.y ?? 0) - (was!.p.y ?? 0)) / dt : 0;
      was = { p, t: now, dir };
      const full: Pose = { ...p, go: moving ? go : 0, turn: Math.abs(w) < 3 ? w : 0, up: Math.abs(up) < 25 ? up : 0, dir: dir ?? p.r };
      const send = () => ((sent = { p: full, t: now }), full);
      if (!sent) return send();
      const age = now - sent.t;
      if (age < SOON) return null;
      if (someone || p.walking !== sent.p.walking || !!p.fly !== !!sent.p.fly || !!p.sit !== !!sent.p.sit || (p.act ?? 0) !== (sent.p.act ?? 0)) return send();
      guess(sent.p, age / 1000, at);
      const off = Math.hypot(at.x - p.x, at.z - p.z) + Math.abs(at.y - (p.y ?? 0));
      // A sharp turn can't wait its turn.
      if (off > 1.3 || (age >= gapFor(others) && (off > 0.22 || Math.abs(wrap(at.r - p.r)) > 0.5))) return send();
      return age > (moving || Math.abs(up) > 0.4 ? 1000 : 5000) ? send() : null;
    },
  };
}

/** Somebody else in a race, drawn between updates. */
export interface Chased {
  s: number;
  u: number;
  h: number;
  vu: number;
  vh: number;
  heard: number;
  speed: number;
  from: number;
  /** Seconds between the last two updates. */
  gap: number;
}
export const newChased = (s: number, u: number, h: number): Chased => ({ s, u, h, vu: 0, vh: 0, heard: 0, speed: 0, from: s, gap: 0.12 });
/** About how old an update is when it gets here, in seconds. Without it, each of you looks behind the other. */
const LATE = 0.08;
const damp = (a: number, b: number, k: number, dt: number) => b + (a - b) * Math.exp(-k * dt);
export function chase(n: Chased, dist: number, pose: { u: number; h: number }, dt: number): Chased {
  n.heard += dt;
  if (dist !== n.from) {
    n.speed = Math.max(0, Math.min(40, (dist - n.from) / n.heard));
    n.gap = Math.max(0.1, Math.min(0.6, n.heard));
    [n.from, n.heard] = [dist, 0];
  }
  // Guess ahead for a moment, so they don't stop between updates.
  const to = dist + n.speed * (LATE + Math.min(0.5, n.heard));
  n.s = damp(n.s + n.speed * dt * (n.heard < 0.7 ? 1 : 0), to, 5, dt);
  // Fewer updates, gentler steering. That hides the steps.
  const k = Math.min(9, 2.4 / n.gap);
  const [u, h] = [damp(n.u, pose.u, k, dt), damp(n.h, pose.h, k * 1.2, dt)];
  [n.vu, n.vh] = [damp(n.vu, (u - n.u) / dt, 8, dt), damp(n.vh, (h - n.h) / dt, 8, dt)];
  [n.u, n.h] = [u, h];
  return n;
}
