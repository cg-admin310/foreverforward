// "Sense, think, act" as data and a tiny physics sim. A two-wheeled robot in
// a walled arena reads its sensors, checks the member's rules top to bottom,
// and drives its motors, thirty times a simulated second. Everything here is
// pure and deterministic: the same rules from the same start always give the
// same run, so a run can be replayed, skipped to the end, or tested.
//
// Units are meters, seconds and radians. The arena is drawn with y pointing
// up (away from the viewer), and headings turn counterclockwise from +x.
//
// The lamp and the block can be moved, so where they are is a `World` that is
// passed in. `DEFAULT_WORLD` is the layout every mission was designed around,
// and the only one the challenge uses.

import { COPY } from "./copy";

export type SensorKind = "distance" | "line" | "light" | "bump";
/** The five sensors on the robot, one per condition a rule can check. */
export type SensorId = "distance" | "lineLeft" | "lineRight" | "light" | "bump";
export const SENSOR_IDS: SensorId[] = ["distance", "lineLeft", "lineRight", "light", "bump"];
/** The two things on the mat that can be moved. */
export type Movable = "block" | "lamp";
export type ConditionId = "close" | "lineLeft" | "lineRight" | "light" | "bump";
export type ActionId = "forward" | "left" | "right" | "stop" | "back";
export type MissionId = "wall" | "line" | "light" | "challenge";

export interface Rule {
  when: ConditionId;
  then: ActionId;
}

export interface Program {
  rules: Rule[];
  otherwise: ActionId;
}

export const MAX_RULES = 4;

/** `mid` is the wording for the middle of a sentence. The words live in copy.ts. */
export const CONDITIONS: { id: ConditionId; label: string; mid: string; sensor: SensorKind }[] = [
  { id: "close", ...COPY.conditions.close, sensor: "distance" },
  { id: "lineLeft", ...COPY.conditions.lineLeft, sensor: "line" },
  { id: "lineRight", ...COPY.conditions.lineRight, sensor: "line" },
  { id: "light", ...COPY.conditions.light, sensor: "light" },
  { id: "bump", ...COPY.conditions.bump, sensor: "bump" },
];

export const ACTIONS: { id: ActionId; label: string; mid: string }[] = [
  { id: "forward", ...COPY.actions.forward },
  { id: "left", ...COPY.actions.left },
  { id: "right", ...COPY.actions.right },
  { id: "stop", ...COPY.actions.stop },
  { id: "back", ...COPY.actions.back },
];

export const SENSOR_OF: Record<ConditionId, SensorKind> = Object.fromEntries(
  CONDITIONS.map((c) => [c.id, c.sensor])
) as Record<ConditionId, SensorKind>;

/* ----------------------------------------------------------------------------
 * The arena
 * ------------------------------------------------------------------------- */

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export const ARENA = { w: 3.2, h: 2.4 };
export const WALL = 0.08;
/** Where the block and the lamp start. */
export const OBSTACLE: Rect = { x0: 1.82, y0: 1.37, x1: 2.18, y1: 1.73 };
export const LIGHT = { x: 2.85, y: 2.08 };
/** How close counts as reaching the light. */
export const LIGHT_REACH = 0.25;
/** Half the block's width: it is a 36 cm square. */
export const BLOCK_HALF = 0.18;

/** Where the movable things are. The four walls never move. */
export interface World {
  block: Rect;
  light: { x: number; y: number };
}

/** The layout the missions were designed around. The challenge always uses it. */
export const DEFAULT_WORLD: World = { block: OBSTACLE, light: LIGHT };

export const blockCenter = (w: World) => ({ x: (w.block.x0 + w.block.x1) / 2, y: (w.block.y0 + w.block.y1) / 2 });

const WALLS: Rect[] = [
  { x0: -WALL, y0: -WALL, x1: 0, y1: ARENA.h + WALL },
  { x0: ARENA.w, y0: -WALL, x1: ARENA.w + WALL, y1: ARENA.h + WALL },
  { x0: -WALL, y0: -WALL, x1: ARENA.w + WALL, y1: 0 },
  { x0: -WALL, y0: ARENA.h, x1: ARENA.w + WALL, y1: ARENA.h + WALL },
];

/** Half the width of the dark tape line. */
export const LINE_HALF = 0.025;

/** A smooth curve through points (Catmull-Rom), sampled about every 2 cm. */
function smooth(points: [number, number][], step = 0.02): [number, number][] {
  const p = [points[0], ...points, points[points.length - 1]];
  const out: [number, number][] = [];
  for (let i = 1; i < p.length - 2; i++) {
    const [p0, p1, p2, p3] = [p[i - 1], p[i], p[i + 1], p[i + 2]];
    const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const n = Math.max(2, Math.ceil(len / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const t2 = t * t;
      const t3 = t2 * t;
      const f = (a: number, b: number, c: number, d: number) =>
        0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(points[points.length - 1]);
  return out;
}

/** The tape line on the floor: out from the start, a left bend, a right bend, then the finish. */
export const LINE: [number, number][] = smooth([
  [0.35, 0.4],
  [1.1, 0.4],
  [1.55, 0.58],
  [1.8, 0.92],
  [2.15, 1.06],
  [2.6, 0.92],
  [2.85, 0.6],
]);
export const LINE_END = LINE[LINE.length - 1];

/* ----------------------------------------------------------------------------
 * The robot
 * ------------------------------------------------------------------------- */

export const ROBOT = {
  radius: 0.12,
  speed: 0.45,
  backSpeed: 0.25,
  /** Turning spins mostly in place, creeping forward a little. */
  turnRate: 2.2,
  turnCreep: 0.3,
  /** Distance between the two drive wheels, for drawing how fast each one turns. */
  track: 0.2,
  /** Distance sensor: three beams across the front, read from the bumper. */
  range: 1.0,
  closeAt: 0.2,
  beamSpread: 0.12,
  /** Line sensors look straight down, a little ahead of the wheels. */
  lineAhead: 0.1,
  lineSide: 0.045,
  /** The light sensor is shaded, so it only sees light in front of it. */
  lightCone: (10 * Math.PI) / 180,
};

/** Thirty decisions a second. */
export const HZ = 30;
export const DT = 1 / HZ;

export interface Pose {
  x: number;
  y: number;
  heading: number;
}

export interface Readings {
  /** Meters from the bumper to the nearest thing ahead, or null if nothing within range. */
  distance: number | null;
  close: boolean;
  lineLeft: boolean;
  lineRight: boolean;
  /** Brightness the light sensor reads, 0 to 100. */
  brightness: number;
  light: boolean;
  bump: boolean;
}

/* ----------------------------------------------------------------------------
 * Geometry
 * ------------------------------------------------------------------------- */

/** Distance along a ray to a rectangle, or Infinity. 0 if it starts inside. */
function rayRect(ox: number, oy: number, dx: number, dy: number, r: Rect): number {
  let tmin = 0;
  let tmax = Infinity;
  for (const [o, d, lo, hi] of [
    [ox, dx, r.x0, r.x1],
    [oy, dy, r.y0, r.y1],
  ]) {
    if (Math.abs(d) < 1e-9) {
      if (o < lo || o > hi) return Infinity;
    } else {
      let t1 = (lo - o) / d;
      let t2 = (hi - o) / d;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return Infinity;
    }
  }
  return tmin;
}

function circleHitsRect(x: number, y: number, r: number, s: Rect): boolean {
  const cx = Math.max(s.x0, Math.min(x, s.x1));
  const cy = Math.max(s.y0, Math.min(y, s.y1));
  return (x - cx) ** 2 + (y - cy) ** 2 < r * r;
}

function circleHits(x: number, y: number, r: number, world: World): boolean {
  for (const s of WALLS) if (circleHitsRect(x, y, r, s)) return true;
  return circleHitsRect(x, y, r, world.block);
}

/** True if the straight path between two points passes through the block. */
function blocked(ax: number, ay: number, bx: number, by: number, block: Rect): boolean {
  const len = Math.hypot(bx - ax, by - ay);
  const t = rayRect(ax, ay, (bx - ax) / len, (by - ay) / len, block);
  return t < len;
}

function distToSegment(px: number, py: number, a: [number, number], b: [number, number]): number {
  const vx = b[0] - a[0];
  const vy = b[1] - a[1];
  const l2 = vx * vx + vy * vy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / l2)) : 0;
  return Math.hypot(px - (a[0] + t * vx), py - (a[1] + t * vy));
}

export function distToLine(x: number, y: number): number {
  let best = Infinity;
  for (let i = 0; i < LINE.length - 1; i++) best = Math.min(best, distToSegment(x, y, LINE[i], LINE[i + 1]));
  return best;
}

const wrapAngle = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

/** Where each sensor sits, for drawing and sensing. */
export function sensorSpots(p: Pose) {
  const c = Math.cos(p.heading);
  const s = Math.sin(p.heading);
  const at = (ahead: number, side: number): [number, number] => [p.x + c * ahead - s * side, p.y + s * ahead + c * side];
  return {
    beams: [-ROBOT.beamSpread, 0, ROBOT.beamSpread].map((side) => at(ROBOT.radius, side)),
    lineLeft: at(ROBOT.lineAhead, ROBOT.lineSide),
    lineRight: at(ROBOT.lineAhead, -ROBOT.lineSide),
    dir: [c, s] as [number, number],
  };
}

/* ----------------------------------------------------------------------------
 * Sense, think, act
 * ------------------------------------------------------------------------- */

export function sense(p: Pose, world: World = DEFAULT_WORLD): Readings {
  const spots = sensorSpots(p);
  const [dx, dy] = spots.dir;
  let nearest = Infinity;
  for (const [bx, by] of spots.beams) {
    for (const s of WALLS) nearest = Math.min(nearest, rayRect(bx, by, dx, dy, s));
    nearest = Math.min(nearest, rayRect(bx, by, dx, dy, world.block));
  }
  const distance = nearest <= ROBOT.range ? nearest : null;

  const lx = world.light.x - p.x;
  const ly = world.light.y - p.y;
  const lightDist = Math.hypot(lx, ly);
  const off = Math.abs(wrapAngle(Math.atan2(ly, lx) - p.heading));
  const clear = !blocked(p.x, p.y, world.light.x, world.light.y, world.block);
  const facing = Math.max(0, Math.cos(off));
  const brightness = clear ? Math.round(Math.max(3, Math.min(100, facing ** 6 * (100 - lightDist * 16)))) : 3;

  return {
    distance,
    close: distance !== null && distance < ROBOT.closeAt,
    lineLeft: distToLine(...spots.lineLeft) < LINE_HALF,
    lineRight: distToLine(...spots.lineRight) < LINE_HALF,
    brightness,
    light: clear && off < ROBOT.lightCone,
    bump: circleHits(p.x, p.y, ROBOT.radius + 0.006, world),
  };
}

/** The first rule whose condition is true wins; otherwise the default. -1 means "otherwise". */
export function decide(program: Program, r: Readings): { action: ActionId; rule: number } {
  for (let i = 0; i < program.rules.length; i++) {
    if (r[program.rules[i].when]) return { action: program.rules[i].then, rule: i };
  }
  return { action: program.otherwise, rule: -1 };
}

/** What each action asks of the motors: forward speed (m/s) and turning rate (radians/s, left is positive). */
export function motors(action: ActionId): { v: number; w: number } {
  switch (action) {
    case "forward":
      return { v: ROBOT.speed, w: 0 };
    case "back":
      return { v: -ROBOT.backSpeed, w: 0 };
    case "left":
      return { v: ROBOT.speed * ROBOT.turnCreep, w: ROBOT.turnRate };
    case "right":
      return { v: ROBOT.speed * ROBOT.turnCreep, w: -ROBOT.turnRate };
    case "stop":
      return { v: 0, w: 0 };
  }
}

/* ----------------------------------------------------------------------------
 * Missions
 * ------------------------------------------------------------------------- */

export interface Mission {
  id: MissionId;
  title: string;
  goal: string;
  hint: string;
  start: Pose;
  /** Seconds of battery for one run. */
  limit: number;
  /** Does touching anything end the run? */
  touchEnds: boolean;
}

export const MISSIONS: Record<MissionId, Mission> = {
  wall: {
    id: "wall",
    ...COPY.missions.wall,
    start: { x: 1.05, y: 1.9, heading: Math.PI },
    limit: 12,
    touchEnds: true,
  },
  line: {
    id: "line",
    ...COPY.missions.line,
    start: { x: 0.25, y: 0.4, heading: 0 },
    limit: 30,
    touchEnds: false,
  },
  light: {
    id: "light",
    ...COPY.missions.light,
    start: { x: 0.45, y: 2.0, heading: -Math.PI / 2 },
    limit: 25,
    touchEnds: false,
  },
  challenge: {
    id: "challenge",
    ...COPY.missions.challenge,
    start: { x: 0.35, y: 0.75, heading: Math.PI / 2 },
    limit: 30,
    touchEnds: true,
  },
};

/* ----------------------------------------------------------------------------
 * Moving the lamp and the block
 * ------------------------------------------------------------------------- */

/** Half the block's diagonal: the block treated as a circle, for keeping things apart. */
const BLOCK_REACH = BLOCK_HALF * Math.SQRT2;
/** The practice missions' start positions. Nothing may be put on top of any of them. */
const STARTS = (["wall", "line", "light"] as const).map((id) => MISSIONS[id].start);

/**
 * Puts the block or the lamp as near to (x, y) as the rules allow: inside the
 * walls, clear of where the robot starts in any mission, and clear of the
 * other one. The lamp is also kept far enough from the starts that "find the
 * light" can't be won without moving. Returns the same world, untouched, if
 * there's no room there.
 */
export function placeThing(world: World, what: Movable, x: number, y: number): World {
  const edge = what === "block" ? BLOCK_HALF + 0.03 : 0.12;
  const clamp = (v: number, max: number) => Math.max(edge, Math.min(max - edge, v));
  const startGap = (what === "block" ? BLOCK_REACH : LIGHT_REACH) + ROBOT.radius + 0.08;
  const other = what === "block" ? world.light : blockCenter(world);
  const keepOut = [...STARTS.map((s) => ({ x: s.x, y: s.y, r: startGap })), { x: other.x, y: other.y, r: BLOCK_REACH + 0.14 }];

  let px = clamp(x, ARENA.w);
  let py = clamp(y, ARENA.h);
  for (let pass = 0; pass < 4; pass++) {
    let pushed = false;
    for (const k of keepOut) {
      const dx = px - k.x;
      const dy = py - k.y;
      const d = Math.hypot(dx, dy);
      if (d >= k.r) continue;
      pushed = true;
      // Slide out to the edge of the circle, straight away from its middle.
      px = d < 1e-6 ? k.x + k.r : k.x + (dx / d) * k.r;
      py = d < 1e-6 ? k.y : k.y + (dy / d) * k.r;
    }
    const cx = clamp(px, ARENA.w);
    const cy = clamp(py, ARENA.h);
    if (!pushed && cx === px && cy === py) break;
    px = cx;
    py = cy;
  }
  // Squeezed between a wall and something else: stay put.
  if (keepOut.some((k) => Math.hypot(px - k.x, py - k.y) < k.r - 1e-6)) return world;

  const at = what === "block" ? blockCenter(world) : world.light;
  if (Math.abs(at.x - px) < 1e-9 && Math.abs(at.y - py) < 1e-9) return world;
  return what === "block"
    ? { ...world, block: { x0: px - BLOCK_HALF, y0: py - BLOCK_HALF, x1: px + BLOCK_HALF, y1: py + BLOCK_HALF } }
    : { ...world, light: { x: px, y: py } };
}

/* ----------------------------------------------------------------------------
 * Running it
 * ------------------------------------------------------------------------- */

export interface Outcome {
  ok: boolean;
  title: string;
  detail: string;
}

export interface SimState {
  pose: Pose;
  readings: Readings;
  action: ActionId;
  /** Which rule fired this tick; -1 for "otherwise". */
  rule: number;
  ticks: number;
  traveled: number;
  touched: boolean;
  stillTicks: number;
  /** Kinds of sensor whose rules fired at least once this run. */
  fired: SensorKind[];
  /** Where it's been, a point every few ticks. */
  trail: [number, number][];
  outcome: Outcome | null;
}

export function startState(mission: Mission, world: World = DEFAULT_WORLD): SimState {
  const pose = { ...mission.start };
  return {
    pose,
    readings: sense(pose, world),
    action: "stop",
    rule: -1,
    ticks: 0,
    traveled: 0,
    touched: false,
    stillTicks: 0,
    fired: [],
    trail: [[pose.x, pose.y]],
    outcome: null,
  };
}

function judge(s: SimState, m: Mission, readings: Readings, world: World): Outcome | null {
  const secs = s.ticks / HZ;
  const out = COPY.outcomes;
  if (m.touchEnds && s.touched) {
    return m.id === "wall" ? { ok: false, ...out.hitWall } : { ok: false, ...out.touched };
  }
  if (m.id === "wall" && s.stillTicks >= HZ) {
    if (s.traveled < 0.3) return { ok: false, ...out.wentNowhere };
    const gap = readings.distance !== null ? COPY.units.cm(Math.round(readings.distance * 100)) : out.stoppedInTime.short;
    return { ok: true, title: out.stoppedInTime.title, detail: out.stoppedInTime.detail(gap, HZ) };
  }
  if (m.id === "line") {
    if (Math.hypot(s.pose.x - LINE_END[0], s.pose.y - LINE_END[1]) < 0.12) {
      return { ok: true, title: out.followedLine.title, detail: out.followedLine.detail(secs.toFixed(1), s.ticks) };
    }
    if (distToLine(s.pose.x, s.pose.y) > 0.3) return { ok: false, ...out.lostLine };
  }
  if ((m.id === "light" || m.id === "challenge") && Math.hypot(s.pose.x - world.light.x, s.pose.y - world.light.y) < LIGHT_REACH) {
    return m.id === "challenge"
      ? { ok: true, title: out.challengeDone.title, detail: out.challengeDone.detail(secs.toFixed(1), s.ticks) }
      : { ok: true, title: out.foundLight.title, detail: out.foundLight.detail(secs.toFixed(1)) };
  }
  if (m.id !== "wall" && s.stillTicks >= HZ * 3) return { ok: false, ...out.stuck };
  if (secs >= m.limit) {
    return m.id === "wall"
      ? { ok: false, ...out.neverStopped }
      : { ok: false, title: out.battery.title, detail: out.battery.detail(m.limit) };
  }
  return null;
}

/** One trip around the loop: sense, think, act, then move the world forward. */
export function step(s: SimState, program: Program, m: Mission, world: World = DEFAULT_WORLD): SimState {
  if (s.outcome) return s;
  const readings = sense(s.pose, world);
  const { action, rule } = decide(program, readings);
  const { v, w } = motors(action);

  const heading = wrapAngle(s.pose.heading + w * DT);
  let x = s.pose.x + Math.cos(heading) * v * DT;
  let y = s.pose.y + Math.sin(heading) * v * DT;
  let touched = s.touched;
  if (circleHits(x, y, ROBOT.radius, world)) {
    // Move as far as it can before contact, then stop there.
    touched = true;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 8; i++) {
      const mid = (lo + hi) / 2;
      if (circleHits(s.pose.x + (x - s.pose.x) * mid, s.pose.y + (y - s.pose.y) * mid, ROBOT.radius, world)) hi = mid;
      else lo = mid;
    }
    x = s.pose.x + (x - s.pose.x) * lo;
    y = s.pose.y + (y - s.pose.y) * lo;
  }
  const moved = Math.hypot(x - s.pose.x, y - s.pose.y);
  const pose = { x, y, heading };
  const ticks = s.ticks + 1;
  const sensor = rule >= 0 ? SENSOR_OF[program.rules[rule].when] : null;
  const next: SimState = {
    pose,
    readings: sense(pose, world),
    action,
    rule,
    ticks,
    traveled: s.traveled + moved,
    touched,
    stillTicks: action === "stop" ? s.stillTicks + 1 : 0,
    fired: sensor && !s.fired.includes(sensor) ? [...s.fired, sensor] : s.fired,
    trail: ticks % 3 === 0 ? [...s.trail, [x, y]] : s.trail,
    outcome: null,
  };
  next.outcome = judge(next, m, next.readings, world);
  return next;
}

/** Runs to the end at once, for when motion is reduced. */
export function runToEnd(program: Program, m: Mission, world: World = DEFAULT_WORLD): SimState {
  let s = startState(m, world);
  const cap = (m.limit + 5) * HZ;
  for (let i = 0; i < cap && !s.outcome; i++) s = step(s, program, m, world);
  return s;
}

export function fmtDistance(d: number | null): string {
  return d === null ? COPY.units.nothingWithin(ROBOT.range) : COPY.units.cm(Math.round(d * 100));
}

/** What a sensor reads right now, in words, and whether that would make its rule fire. */
export function readingOf(id: SensorId, r: Readings): { text: string; on: boolean } {
  switch (id) {
    case "distance":
      return { text: fmtDistance(r.distance), on: r.close };
    case "lineLeft":
      return { text: r.lineLeft ? COPY.readout.onLine : COPY.readout.onMat, on: r.lineLeft };
    case "lineRight":
      return { text: r.lineRight ? COPY.readout.onLine : COPY.readout.onMat, on: r.lineRight };
    case "light":
      return { text: COPY.readout.brightness(r.brightness, r.light), on: r.light };
    case "bump":
      return { text: r.bump ? COPY.readout.pressed : COPY.readout.notPressed, on: r.bump };
  }
}
