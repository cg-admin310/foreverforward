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
// passed in. `DEFAULT_WORLD` is the layout the practice missions were designed
// around. The challenge has its own short list, `CHALLENGE_LAYOUTS`.

import { COPY, QUOTED } from "./copy";

export type SensorKind = "distance" | "line" | "light" | "bump";
/** The five sensors on the robot, one per condition a rule can check. */
export type SensorId = "distance" | "lineLeft" | "lineRight" | "light" | "bump";
export const SENSOR_IDS: SensorId[] = ["distance", "lineLeft", "lineRight", "light", "bump"];
/** The two things on the mat that can be moved. */
export type Movable = "block" | "lamp";
export type ConditionId = "close" | "lineLeft" | "lineRight" | "light" | "lightLeft" | "lightRight" | "bump";
export type ActionId = "forward" | "left" | "right" | "stop" | "back";
export type MissionId = "wall" | "line" | "light" | "challenge";

/** A rule starts with both halves unchosen. Until both are picked, the robot skips it. */
export interface Rule {
  when: ConditionId | null;
  then: ActionId | null;
}

export interface Program {
  rules: Rule[];
  otherwise: ActionId;
}

export const MAX_RULES = 4;

/**
 * `mid` is the wording for the middle of a sentence, and `read` is what the
 * sensor read when the rule fired. The words live in copy.ts.
 */
export const CONDITIONS: { id: ConditionId; label: string; mid: string; read: string; sensor: SensorKind }[] = [
  { id: "close", ...COPY.conditions.close, sensor: "distance" },
  { id: "lineLeft", ...COPY.conditions.lineLeft, sensor: "line" },
  { id: "lineRight", ...COPY.conditions.lineRight, sensor: "line" },
  { id: "light", ...COPY.conditions.light, sensor: "light" },
  { id: "lightLeft", ...COPY.conditions.lightLeft, sensor: "light" },
  { id: "lightRight", ...COPY.conditions.lightRight, sensor: "light" },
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

/** The layout the practice missions were designed around. */
export const DEFAULT_WORLD: World = { block: OBSTACLE, light: LIGHT };

/** What the robot can run into. */
export type Thing = "wall" | "block";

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
  closeAt: QUOTED.closeCm / 100,
  beamSpread: 0.12,
  /** Line sensors look straight down, a little ahead of the wheels. */
  lineAhead: 0.1,
  lineSide: 0.045,
  /**
   * The light sensor reads 0 to 100: brightest facing the lamp, falling away
   * as the robot turns from it (the hood) and a little with distance. Every
   * light rule fires on that number, the one the learner is shown: at
   * `lightSees` or more it "sees the light", and from `lightSide` up to that
   * it can tell which side is brighter.
   */
  lightSees: QUOTED.lightSees,
  lightSide: QUOTED.lightSide,
  /** How sharply the hood cuts the reading as the robot turns away: cos(angle) to this power. */
  lightHood: 4,
  /** Points of brightness lost per meter from the lamp. */
  lightFalloff: 2,
  /** What it reads with no lamp in view. */
  lightFloor: 3,
  /** For drawing only: about how far either side of straight ahead it still reads `lightSees`. */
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
  /** What that nearest thing is. */
  ahead: Thing | null;
  close: boolean;
  lineLeft: boolean;
  lineRight: boolean;
  /** Brightness the light sensor reads, 0 to 100. */
  brightness: number;
  /** Reading `lightSees` or more. */
  light: boolean;
  /** Reading between `lightSide` and `lightSees`, with the lamp off to that side. */
  lightLeft: boolean;
  lightRight: boolean;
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

/** What a circle at (x, y) is touching, if anything. */
function touching(x: number, y: number, r: number, world: World): Thing | null {
  if (circleHitsRect(x, y, r, world.block)) return "block";
  for (const s of WALLS) if (circleHitsRect(x, y, r, s)) return "wall";
  return null;
}

const circleHits = (x: number, y: number, r: number, world: World) => touching(x, y, r, world) !== null;

/** True if the straight path between two points passes through the block. */
function blocked(ax: number, ay: number, bx: number, by: number, block: Rect): boolean {
  const len = Math.hypot(bx - ax, by - ay);
  if (len < 1e-9) return false;
  const t = rayRect(ax, ay, (bx - ax) / len, (by - ay) / len, block);
  return t < len;
}

/** True if the block is between a spot on the mat and the lamp. */
export function lampHidden(x: number, y: number, world: World): boolean {
  return blocked(x, y, world.light.x, world.light.y, world.block);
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
  let what: Thing | null = null;
  for (const [bx, by] of spots.beams) {
    for (const s of WALLS) {
      const t = rayRect(bx, by, dx, dy, s);
      if (t < nearest) {
        nearest = t;
        what = "wall";
      }
    }
    const t = rayRect(bx, by, dx, dy, world.block);
    if (t < nearest) {
      nearest = t;
      what = "block";
    }
  }
  const distance = nearest <= ROBOT.range ? nearest : null;

  const lx = world.light.x - p.x;
  const ly = world.light.y - p.y;
  const lightDist = Math.hypot(lx, ly);
  // Positive when the lamp is to the robot's left.
  const bearing = wrapAngle(Math.atan2(ly, lx) - p.heading);
  const clear = !lampHidden(p.x, p.y, world);
  const facing = Math.max(0, Math.cos(bearing));
  const brightness = clear
    ? Math.round(Math.max(ROBOT.lightFloor, Math.min(100, facing ** ROBOT.lightHood * (100 - lightDist * ROBOT.lightFalloff))))
    : ROBOT.lightFloor;
  // Everything a light rule checks comes from the number on the readout.
  const light = brightness >= ROBOT.lightSees;
  const side = !light && brightness >= ROBOT.lightSide;

  return {
    distance,
    ahead: distance === null ? null : what,
    close: distance !== null && distance < ROBOT.closeAt,
    lineLeft: distToLine(...spots.lineLeft) < LINE_HALF,
    lineRight: distToLine(...spots.lineRight) < LINE_HALF,
    brightness,
    light,
    lightLeft: side && bearing > 0,
    lightRight: side && bearing <= 0,
    bump: circleHits(p.x, p.y, ROBOT.radius + 0.006, world),
  };
}

/**
 * The first finished rule whose condition is true wins; otherwise the default.
 * -1 means "otherwise". A rule with a half still unchosen is skipped.
 */
export function decide(program: Program, r: Readings): { action: ActionId; rule: number } {
  for (let i = 0; i < program.rules.length; i++) {
    const { when, then } = program.rules[i];
    if (when && then && r[when]) return { action: then, rule: i };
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
    // Out in the middle of the mat, where the whole run is easy to watch. The
    // wall starts just out of the distance sensor's range.
    start: { x: 1.2, y: 1.2, heading: Math.PI },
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

const blockAt = (x: number, y: number): Rect => ({ x0: x - BLOCK_HALF, y0: y - BLOCK_HALF, x1: x + BLOCK_HALF, y1: y + BLOCK_HALF });

/**
 * The challenge's layouts: one is picked for each attempt. In every one the
 * lamp is out in the middle of the mat, well away from the walls and the tape
 * (so a robot that only follows a wall or the line never gets to it), and the
 * block hides it from where the robot starts (so turning on the spot can't
 * find it).
 */
export const CHALLENGE_LAYOUTS: World[] = [
  { block: blockAt(0.9, 1.1), light: { x: 1.5, y: 1.5 } },
  { block: blockAt(1.1, 1.4), light: { x: 1.8, y: 1.6 } },
  { block: blockAt(1.5, 1.3), light: { x: 2.1, y: 1.6 } },
  { block: blockAt(1.3, 1.1), light: { x: 2.4, y: 1.6 } },
];

/** A small, fast, seeded random number generator (mulberry32). */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A layout and start seen in a mirror, left to right: the walls are the same, so it plays just as fairly. */
function mirrored(world: World, start: Pose): { world: World; start: Pose } {
  return {
    world: {
      block: { x0: ARENA.w - world.block.x1, y0: world.block.y0, x1: ARENA.w - world.block.x0, y1: world.block.y1 },
      light: { x: ARENA.w - world.light.x, y: world.light.y },
    },
    start: { x: ARENA.w - start.x, y: start.y, heading: wrapAngle(Math.PI - start.heading) },
  };
}

/** Every challenge round there is: each layout as drawn, and in a mirror with the robot starting in the other corner. */
const CHALLENGE_ROUNDS: { world: World; start: Pose }[] = (() => {
  const all = CHALLENGE_LAYOUTS.flatMap((world) => [{ world, start: MISSIONS.challenge.start }, mirrored(world, MISSIONS.challenge.start)]);
  const rand = seeded(6061);
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
})();

/**
 * The challenge for a round (1, 2, 3...; 0 shows the first): where the lamp
 * and the block are, and where the robot starts. Rounds walk through a fixed
 * shuffle of the layouts and their mirror images, so two rounds in a row are
 * never the same. Every one is checked solvable: the block hides the lamp from
 * the start, and a program of a distance rule that turns, two light rules
 * that turn toward the brighter side and "otherwise drive forward" reaches it.
 */
export function challengeRound(round: number): { world: World; mission: Mission } {
  const pick = CHALLENGE_ROUNDS[Math.max(0, round - 1) % CHALLENGE_ROUNDS.length];
  return { world: pick.world, mission: { ...MISSIONS.challenge, start: pick.start } };
}

/** What a challenge program still needs, first thing first, for the hint. Null when it has it all. */
export type Missing = "close" | "closeTurn" | "lightLeft" | "lightRight" | "otherwise";

export function missingRule(program: Program): Missing | null {
  const finished = program.rules.filter((r) => r.when && r.then);
  const close = finished.find((r) => r.when === "close");
  if (!close) return "close";
  if (close.then !== "left" && close.then !== "right") return "closeTurn";
  if (!finished.some((r) => r.when === "lightLeft" && r.then === "left")) return "lightLeft";
  if (!finished.some((r) => r.when === "lightRight" && r.then === "right")) return "lightRight";
  if (program.otherwise !== "forward") return "otherwise";
  return null;
}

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
 * The lamp's shadow
 * ------------------------------------------------------------------------- */

/** Cuts a polygon down to the part on one side of a straight wall: x (axis 0) or y (axis 1) at `at`, keeping the `sign` side. */
function keepSide(poly: [number, number][], axis: 0 | 1, at: number, sign: 1 | -1): [number, number][] {
  const inside = (p: [number, number]) => (p[axis] - at) * sign >= 0;
  const out: [number, number][] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    if (inside(p)) out.push(p);
    if (inside(p) !== inside(q)) {
      const t = (at - p[axis]) / (q[axis] - p[axis]);
      out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]);
    }
  }
  return out;
}

/**
 * The patch of mat the block hides from the lamp, as a polygon in meters:
 * from anywhere inside it, the robot can't see the light. Empty if there's
 * nothing to draw.
 */
export function lampShadow(world: World): [number, number][] {
  const { x: lx, y: ly } = world.light;
  const b = world.block;
  const c = blockCenter(world);
  const toward = Math.atan2(c.y - ly, c.x - lx);
  // The two corners of the block that stick out furthest either side, seen from the lamp.
  let lo: [number, number] = [b.x0, b.y0];
  let hi = lo;
  let loAngle = Infinity;
  let hiAngle = -Infinity;
  for (const p of [[b.x0, b.y0], [b.x1, b.y0], [b.x1, b.y1], [b.x0, b.y1]] as [number, number][]) {
    const a = wrapAngle(Math.atan2(p[1] - ly, p[0] - lx) - toward);
    if (a < loAngle) {
      loAngle = a;
      lo = p;
    }
    if (a > hiAngle) {
      hiAngle = a;
      hi = p;
    }
  }
  // From those corners, straight away from the lamp to well past the walls...
  const reach = ARENA.w + ARENA.h;
  const away = (p: [number, number]): [number, number] => {
    const d = Math.hypot(p[0] - lx, p[1] - ly) || 1;
    return [p[0] + ((p[0] - lx) / d) * reach, p[1] + ((p[1] - ly) / d) * reach];
  };
  // ...then trimmed to the mat, one wall at a time.
  let poly: [number, number][] = [lo, hi, away(hi), away(lo)];
  poly = keepSide(poly, 0, 0, 1);
  poly = keepSide(poly, 0, ARENA.w, -1);
  poly = keepSide(poly, 1, 0, 1);
  poly = keepSide(poly, 1, ARENA.h, -1);
  return poly.length >= 3 ? poly : [];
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
  /** The first thing it ran into, if it has run into anything. */
  touched: Thing | null;
  stillTicks: number;
  /** Kinds of sensor whose rules fired at least once this run. */
  fired: SensorKind[];
  /** How many trips around the loop each rule fired on, by its place in the program. */
  ruleTicks: number[];
  /** The highest the light sensor has read this run. */
  brightest: number;
  /** The last place it made real progress from, and when it was there. */
  anchor: { x: number; y: number; tick: number };
  /** The rules (-1 for "otherwise") that have been in charge since then. */
  spotRules: number[];
  /** Where it's been, a point every few ticks. */
  trail: [number, number][];
  outcome: Outcome | null;
}

/** A robot that is still within this many meters of where it was this long ago is getting nowhere. */
const STALL_RADIUS = 0.03;
const STALL_TICKS = Math.round(HZ * 1.5);
/** How far from the tape counts as having lost the line. */
const LINE_LOST = 0.3;

export function startState(mission: Mission, world: World = DEFAULT_WORLD): SimState {
  const pose = { ...mission.start };
  const readings = sense(pose, world);
  return {
    pose,
    readings,
    action: "stop",
    rule: -1,
    ticks: 0,
    traveled: 0,
    touched: null,
    stillTicks: 0,
    fired: [],
    ruleTicks: [],
    brightest: readings.brightness,
    anchor: { x: pose.x, y: pose.y, tick: 0 },
    spotRules: [],
    trail: [[pose.x, pose.y]],
    outcome: null,
  };
}

/* -- Saying how a run ended, from what happened in it -- */

const CONDITION_OF = Object.fromEntries(CONDITIONS.map((c) => [c.id, c])) as Record<ConditionId, (typeof CONDITIONS)[number]>;
const ACTION_MID = Object.fromEntries(ACTIONS.map((a) => [a.id, a.mid])) as Record<ActionId, string>;

const sentences = (...parts: (string | false | null)[]) => parts.filter(Boolean).join(" ");

/** Why it did what it did on its last trip around the loop: the rule that fired and what its sensor read. */
function why(s: SimState, program: Program): string {
  const when = s.rule >= 0 ? program.rules[s.rule]?.when : null;
  return when
    ? COPY.outcomes.whyRule(s.rule + 1, CONDITION_OF[when].read, ACTION_MID[s.action])
    : COPY.outcomes.whyDefault(ACTION_MID[s.action]);
}

/** Which rules fired over the whole run, and on how many trips around the loop. */
function tally(s: SimState, program: Program): string {
  const out = COPY.outcomes;
  const items: string[] = [];
  s.ruleTicks.forEach((count, i) => {
    if (count > 0) items.push(items.length ? out.firedNext(i + 1, count) : out.firedFirst(i + 1, count));
  });
  return items.length ? out.fired(out.list(items), s.ticks) : out.firedNone(s.ticks, ACTION_MID[program.otherwise]);
}

/** The first finished rule that reads this kind of sensor: its place in the program, or -1. */
const ruleFor = (program: Program, kind: SensorKind) =>
  program.rules.findIndex((r) => r.when !== null && r.then !== null && SENSOR_OF[r.when] === kind);

/** It ran into something in a mission where that ends the run. */
function touchOutcome(s: SimState, m: Mission, program: Program, hit: Thing): Outcome {
  const out = COPY.outcomes;
  const thing = out.things[hit];
  const inCharge = s.rule >= 0 ? program.rules[s.rule]?.when : null;
  const distanceRule = ruleFor(program, "distance");
  // The distance rule that did fire at some point, if one did.
  const firedRule = program.rules.findIndex((r, i) => r.when !== null && SENSOR_OF[r.when] === "distance" && (s.ruleTicks[i] ?? 0) > 0);
  const firedThen = firedRule >= 0 ? program.rules[firedRule].then : null;
  let tip: string;
  if (inCharge && SENSOR_OF[inCharge] === "distance") tip = out.notClear(thing);
  else if (s.action === "back") tip = out.backedIn;
  else if (distanceRule < 0) tip = out.noDistanceRule(thing);
  else if (firedRule < 0 || !firedThen) tip = out.distanceNeverFired(distanceRule + 1);
  else tip = out.distanceFiredAnyway(firedRule + 1, ACTION_MID[firedThen]);
  return {
    ok: false,
    title: m.id === "wall" ? out.hitTitle(thing) : out.touchedTitle(thing),
    detail: sentences(out.touchedAfter(thing, (s.ticks / HZ).toFixed(1)), why(s, program), tip),
  };
}

/** It hasn't got anywhere for a while: stopped, wedged against something, or undoing its own moves. */
function stallOutcome(s: SimState, program: Program, world: World): Outcome {
  const out = COPY.outcomes;
  if (s.action === "stop") return { ok: false, title: out.stayedPutTitle, detail: sentences(why(s, program), out.stayedPut) };
  // What it has been told to do while going nowhere, in the order it first came up.
  const acts: ActionId[] = [];
  for (const r of s.spotRules) {
    const a = r >= 0 ? program.rules[r]?.then ?? program.otherwise : program.otherwise;
    if (!acts.includes(a)) acts.push(a);
  }
  if (acts.length === 0) acts.push(s.action);
  const who = s.rule >= 0 ? out.ruleName(s.rule + 1) : out.defaultName;
  const doing = acts.length === 1 ? out.keepsTelling(who, ACTION_MID[acts[0]]) : null;
  const names = out.list(acts.map((a) => ACTION_MID[a]));
  const against = touching(s.pose.x, s.pose.y, ROBOT.radius + 0.006, world);
  if (against) {
    const thing = out.things[against];
    const turns = acts.some((a) => a === "left" || a === "right");
    return {
      ok: false,
      title: out.stuckTitle(thing),
      detail: sentences(out.stuck(thing), doing ?? out.keepsSwitching(names), turns ? out.turnOneWay : out.turnAway),
    };
  }
  return { ok: false, title: out.backAndForthTitle, detail: doing ?? out.backAndForth(names) };
}

function judge(s: SimState, m: Mission, program: Program, world: World): Outcome | null {
  const secs = s.ticks / HZ;
  const out = COPY.outcomes;
  const readings = s.readings;
  if (m.touchEnds && s.touched) return touchOutcome(s, m, program, s.touched);

  if (m.id === "wall" && s.stillTicks >= HZ) {
    if (s.traveled < 0.3) {
      const first = s.traveled < 0.005 ? out.neverMoved : out.stoppedAfter(COPY.units.cm(Math.round(s.traveled * 100)));
      return { ok: false, title: out.wentNowhereTitle, detail: sentences(first, why(s, program), out.driveFirst) };
    }
    if (readings.distance === null || !readings.ahead) {
      return {
        ok: false,
        title: out.stoppedOpenTitle,
        detail: sentences(out.stoppedOpen(COPY.units.nothingWithin(ROBOT.range)), why(s, program)),
      };
    }
    const thing = out.things[readings.ahead];
    return {
      ok: true,
      title: out.stoppedTitle(thing),
      detail: sentences(out.stopped(fmtDistance(readings.distance), thing), why(s, program)),
    };
  }

  if (m.id === "line") {
    if (Math.hypot(s.pose.x - LINE_END[0], s.pose.y - LINE_END[1]) < 0.12) {
      return { ok: true, title: out.followedLineTitle, detail: sentences(out.followedLine(secs.toFixed(1)), tally(s, program)) };
    }
    if (distToLine(s.pose.x, s.pose.y) > LINE_LOST) {
      const reads = ruleFor(program, "line") >= 0;
      return {
        ok: false,
        title: out.lostLineTitle,
        detail: sentences(out.lostLine(secs.toFixed(1), Math.round(LINE_LOST * 100)), reads ? tally(s, program) : out.noLineRule, reads && out.lineTip),
      };
    }
  }

  if ((m.id === "light" || m.id === "challenge") && Math.hypot(s.pose.x - world.light.x, s.pose.y - world.light.y) < LIGHT_REACH) {
    // Did a rule that reads the light sensor fire on the way? The challenge only counts a run where one did.
    const byLight = s.fired.includes("light");
    if (m.id === "challenge") {
      return byLight
        ? { ok: true, title: out.challengeDoneTitle, detail: sentences(out.challengeDone(secs.toFixed(1)), tally(s, program)) }
        : { ok: false, title: out.challengeBlindTitle, detail: out.challengeBlind };
    }
    return byLight
      ? { ok: true, title: out.foundLightTitle, detail: sentences(out.reachedLight(secs.toFixed(1)), tally(s, program)) }
      : { ok: true, title: out.reachedLightTitle, detail: out.reachedBlind(secs.toFixed(1)) };
  }

  if (s.ticks - s.anchor.tick >= STALL_TICKS) return stallOutcome(s, program, world);

  if (secs >= m.limit) {
    if (m.id === "wall") {
      const stopRule = program.rules.findIndex((r) => r.when !== null && r.then === "stop");
      const tip =
        stopRule < 0
          ? program.otherwise !== "stop" && out.noStopRule
          : (s.ruleTicks[stopRule] ?? 0) === 0 && out.stopNeverFired(stopRule + 1);
      return { ok: false, title: out.neverStoppedTitle, detail: sentences(out.neverStopped(m.limit), tally(s, program), tip) };
    }
    if (m.id === "line") {
      return {
        ok: false,
        title: out.batteryTitle,
        detail: sentences(out.batteryLine(m.limit), ruleFor(program, "line") < 0 ? out.noLineRule : tally(s, program)),
      };
    }
    const reads = ruleFor(program, "light") >= 0;
    return {
      ok: false,
      title: out.batteryTitle,
      detail: sentences(out.batteryLight(m.limit), reads ? out.lightPeak(s.brightest) : out.noLightRule, tally(s, program)),
    };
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
  const hit = touching(x, y, ROBOT.radius, world);
  if (hit) {
    // Move as far as it can before contact, then stop there.
    touched = touched ?? hit;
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
  const when = rule >= 0 ? program.rules[rule].when : null;
  const sensor = when ? SENSOR_OF[when] : null;
  let ruleTicks = s.ruleTicks;
  if (rule >= 0) {
    ruleTicks = program.rules.map((_, i) => s.ruleTicks[i] ?? 0);
    ruleTicks[rule] += 1;
  }
  // Has it got anywhere lately? Far enough from the anchor, and that spot becomes the new anchor.
  const progressed = Math.hypot(x - s.anchor.x, y - s.anchor.y) > STALL_RADIUS;
  const after = sense(pose, world);
  const next: SimState = {
    pose,
    readings: after,
    action,
    rule,
    ticks,
    traveled: s.traveled + moved,
    touched,
    stillTicks: action === "stop" ? s.stillTicks + 1 : 0,
    fired: sensor && !s.fired.includes(sensor) ? [...s.fired, sensor] : s.fired,
    ruleTicks,
    brightest: Math.max(s.brightest, after.brightness),
    anchor: progressed ? { x, y, tick: ticks } : s.anchor,
    spotRules: progressed ? [] : s.spotRules.includes(rule) ? s.spotRules : [...s.spotRules, rule],
    trail: ticks % 3 === 0 ? [...s.trail, [x, y]] : s.trail,
    outcome: null,
  };
  next.outcome = judge(next, m, program, world);
  return next;
}

/** Runs to the end at once, for when motion is reduced. */
export function runToEnd(program: Program, m: Mission, world: World = DEFAULT_WORLD): SimState {
  let s = startState(m, world);
  const cap = (m.limit + 5) * HZ;
  for (let i = 0; i < cap && !s.outcome; i++) s = step(s, program, m, world);
  return s;
}

/**
 * A distance reading in words. Whole centimeters, rounded down, so the number
 * shown drops under the "close" mark at the same moment the rule fires.
 */
export function fmtDistance(d: number | null): string {
  return d === null ? COPY.units.nothingWithin(ROBOT.range) : COPY.units.cm(Math.floor(d * 100));
}

/** What a sensor reads right now, in words, and whether that would make one of its rules fire. */
export function readingOf(id: SensorId, r: Readings): { text: string; on: boolean } {
  switch (id) {
    case "distance":
      return { text: fmtDistance(r.distance), on: r.close };
    case "lineLeft":
      return { text: r.lineLeft ? COPY.readout.onLine : COPY.readout.onMat, on: r.lineLeft };
    case "lineRight":
      return { text: r.lineRight ? COPY.readout.onLine : COPY.readout.onMat, on: r.lineRight };
    case "light":
      return {
        text: COPY.readout.brightness(r.brightness, r.light, r.lightLeft ? "left" : r.lightRight ? "right" : null),
        on: r.light || r.lightLeft || r.lightRight,
      };
    case "bump":
      return { text: r.bump ? COPY.readout.pressed : COPY.readout.notPressed, on: r.bump };
  }
}
