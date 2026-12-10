// "Put the steps in order": the city, the missions, the instruction cards
// and the robot that follows them. Pure logic and data, no React, so both
// views and the controller run the exact same program the exact same way.
//
// The city is a 6 by 6 grid. Columns are lettered A to F from the left,
// rows numbered 1 to 6 from the back, so a tile reads like a map square
// ("C3"). x is the column (0 to 5), y is the row (0 to 5).

export const SIZE = 6;
export const REPEAT_TIMES = 3;
/** The most top-level cards a program can hold. */
export const MAX_CARDS = 12;
/** The most cards a Repeat card can hold. */
export const MAX_INSIDE = 2;
/** A runaway program stops here (it can't happen with REPEAT_TIMES 3, but stays safe). */
const MAX_FRAMES = 80;

/* ----------------------------------------------------------------------------
 * The city
 * ------------------------------------------------------------------------- */

/** 0 north (toward row 1), 1 east, 2 south, 3 west. */
export type Dir = 0 | 1 | 2 | 3;
export const DX = [0, 1, 0, -1] as const;
export const DY = [-1, 0, 1, 0] as const;

export type Terrain = "road" | "building" | "park" | "cones";
export type Blocker = Exclude<Terrain, "road"> | "edge";

export interface Cell {
  x: number;
  y: number;
}

export type MissionId = "sequence" | "loop" | "decision" | "bug";

export interface Mission {
  id: MissionId;
  /** Six rows of six: "." road, "#" building, "T" park, "X" road closed with cones. */
  map: string[];
  start: Cell & { dir: Dir };
  /** Where the packages wait, and how many. */
  depot: Cell & { count: number };
  /** Delivery doors, in the order they're numbered. Each sits on a road tile. */
  doors: Cell[];
  /** A mission that only counts when the program uses this kind of card. */
  needs?: "repeat" | "ifBlocked";
  /** The program the mission opens with (empty, or a bugged one to fix). */
  starter: Card[];
}

export function terrainAt(map: string[], x: number, y: number): Terrain | "edge" {
  if (x < 0 || y < 0 || x >= SIZE || y >= SIZE) return "edge";
  const ch = map[y]?.[x];
  return ch === "#" ? "building" : ch === "T" ? "park" : ch === "X" ? "cones" : "road";
}

export function cellName(x: number, y: number): string {
  return `${"ABCDEF"[x] ?? "?"}${y + 1}`;
}

/** What a tile is, for the inspector: terrain plus what's on it. */
export type TileKind = Terrain | "depot" | "door" | "start";

export function tileKind(m: Mission, x: number, y: number): TileKind {
  const t = terrainAt(m.map, x, y);
  if (t !== "road") return t === "edge" ? "road" : t;
  if (m.doors.some((d) => d.x === x && d.y === y)) return "door";
  if (m.depot.x === x && m.depot.y === y) return "depot";
  if (m.start.x === x && m.start.y === y) return "start";
  return "road";
}

/** The building a door belongs to: the first neighbor that's a building, checked N, E, S, W. */
export function doorSide(m: Mission, door: Cell): Dir {
  for (const d of [0, 1, 2, 3] as Dir[]) {
    if (terrainAt(m.map, door.x + DX[d], door.y + DY[d]) === "building") return d;
  }
  return 0;
}

/* ----------------------------------------------------------------------------
 * Cards
 * ------------------------------------------------------------------------- */

export type BasicKind = "forward" | "left" | "right" | "pickup" | "dropoff" | "ifBlocked";
export type CardKind = BasicKind | "repeat";

export interface BasicCard {
  id: string;
  kind: BasicKind;
}
export interface RepeatCard {
  id: string;
  kind: "repeat";
  body: BasicCard[];
}
export type Card = BasicCard | RepeatCard;

export const BASIC_KINDS: BasicKind[] = ["forward", "left", "right", "pickup", "dropoff", "ifBlocked"];
export const CARD_KINDS: CardKind[] = ["forward", "left", "right", "pickup", "dropoff", "repeat", "ifBlocked"];

let idCounter = 0;
/** A fresh card id. Call from event handlers only. */
export function newId(): string {
  idCounter += 1;
  return `c${idCounter}`;
}

export function makeCard(kind: CardKind): Card {
  if (kind === "repeat") return { id: newId(), kind, body: [{ id: newId(), kind: "forward" }] };
  return { id: newId(), kind };
}

/** A copy of a program with fresh ids, so a starter can be loaded more than once. */
export function cloneProgram(program: Card[]): Card[] {
  return program.map((c) =>
    c.kind === "repeat" ? { id: newId(), kind: "repeat", body: c.body.map((b) => ({ id: newId(), kind: b.kind })) } : { id: newId(), kind: c.kind }
  );
}

/** Every card, counting the ones inside a Repeat. */
export function cardCount(program: Card[]): number {
  return program.reduce((n, c) => n + 1 + (c.kind === "repeat" ? c.body.length : 0), 0);
}

/** The same cards in the same order, ids aside (a starter, still as written). */
export function sameCards(a: Card[], b: Card[]): boolean {
  return (
    a.length === b.length &&
    a.every((c, i) => {
      const d = b[i];
      if (c.kind !== d.kind) return false;
      if (c.kind !== "repeat" || d.kind !== "repeat") return true;
      return c.body.length === d.body.length && c.body.every((x, j) => x.kind === d.body[j].kind);
    })
  );
}

export function uses(program: Card[], kind: CardKind): boolean {
  return program.some((c) => c.kind === kind || (c.kind === "repeat" && c.body.some((b) => b.kind === kind)));
}

/** Ready-made programs, written as card kinds. Ids are given by position (see `program`). */
const s = (kind: BasicKind): BasicCard => ({ id: "", kind });
const loop = (...body: BasicKind[]): RepeatCard => ({ id: "", kind: "repeat", body: body.map(s) });

/** Gives a ready-made program fixed ids, unique within it, so it can be used as state directly. */
function program(prefix: string, cards: Card[]): Card[] {
  return cards.map((c, i) =>
    c.kind === "repeat"
      ? { id: `${prefix}${i}`, kind: "repeat", body: c.body.map((b, j) => ({ id: `${prefix}${i}.${j}`, kind: b.kind })) }
      : { id: `${prefix}${i}`, kind: c.kind }
  );
}

/* ----------------------------------------------------------------------------
 * Missions
 * ------------------------------------------------------------------------- */

const MAP_STRAIGHT = ["##.###", "##.#TT", "....TT", "##.##.", "TT.##.", "TT...."];
const MAP_ROW = ["####TT", "......", "###.##", "TTT.##", "TTT...", "###.##"];
const MAP_CLOSED = ["#.####", "#X####", "T....#", "T.##T#", "T.##TT", "#.##TT"];

export const MISSIONS: Mission[] = [
  {
    // Forward, Pick up, Forward x3, Drop off.
    id: "sequence",
    map: MAP_STRAIGHT,
    start: { x: 2, y: 5, dir: 0 },
    depot: { x: 2, y: 4, count: 1 },
    doors: [{ x: 2, y: 1 }],
    starter: [],
  },
  {
    // Pick up, Repeat 3 times: [Forward, Drop off].
    id: "loop",
    map: MAP_ROW,
    start: { x: 0, y: 1, dir: 1 },
    depot: { x: 0, y: 1, count: 3 },
    doors: [
      { x: 1, y: 1 },
      { x: 2, y: 1 },
      { x: 3, y: 1 },
    ],
    needs: "repeat",
    starter: [],
  },
  {
    // Forward, Pick up, Repeat 3 times: [If blocked: turn right, Forward], Forward, Forward, Drop off.
    id: "decision",
    map: MAP_CLOSED,
    start: { x: 1, y: 5, dir: 0 },
    depot: { x: 1, y: 4, count: 1 },
    doors: [{ x: 4, y: 2 }],
    needs: "ifBlocked",
    starter: [],
  },
  {
    // The "Turn left" should be "Turn right" (or the If card): it drives into the park.
    id: "bug",
    map: MAP_CLOSED,
    start: { x: 1, y: 5, dir: 0 },
    depot: { x: 1, y: 4, count: 1 },
    doors: [{ x: 4, y: 2 }],
    starter: program("bug-", [s("forward"), s("pickup"), s("forward"), s("forward"), s("left"), s("forward"), s("forward"), s("forward"), s("dropoff")]),
  },
];

export const MISSION_BY_ID = Object.fromEntries(MISSIONS.map((m) => [m.id, m])) as Record<MissionId, Mission>;

/** Bugged programs for the challenge. Each has exactly one card that says the wrong thing. */
export interface BugCase {
  id: string;
  mission: MissionId;
  program: Card[];
  /** The card that's wrong (its place, and its place inside a Repeat), for the hint. */
  wrong: { card: number; inner: number | null };
}

export const BUGS: BugCase[] = [
  /* -- One package, straight up the road -- */
  // A turn where a step forward belongs: it drives into a building.
  {
    id: "turn",
    mission: "sequence",
    program: program("turn-", [s("forward"), s("pickup"), s("forward"), s("right"), s("forward"), s("dropoff")]),
    wrong: { card: 3, inner: null },
  },
  // One step too many: it drops the package on the wrong tile.
  {
    id: "extra",
    mission: "sequence",
    program: program("extra-", [s("forward"), s("pickup"), s("forward"), s("forward"), s("forward"), s("forward"), s("dropoff")]),
    wrong: { card: 5, inner: null },
  },
  // Drop off where it meant pick up: it has nothing to drop.
  {
    id: "nopick",
    mission: "sequence",
    program: program("nopick-", [s("forward"), s("dropoff"), s("forward"), s("forward"), s("forward"), s("dropoff")]),
    wrong: { card: 1, inner: null },
  },

  /* -- Three doors in a row -- */
  // Pick up where it meant drop off, so it repeats the mistake.
  { id: "inside", mission: "loop", program: program("inside-", [s("pickup"), loop("forward", "pickup")]), wrong: { card: 1, inner: 1 } },
  // The steps inside the loop are in the wrong order.
  { id: "order", mission: "loop", program: program("order-", [s("pickup"), loop("dropoff", "forward")]), wrong: { card: 1, inner: 0 } },
  // A turn inside the loop where a step forward belongs: it never reaches a door.
  { id: "loopturn", mission: "loop", program: program("loopturn-", [s("pickup"), loop("right", "dropoff")]), wrong: { card: 1, inner: 0 } },
  // It sets off before picking up, so it reaches the first door with nothing to deliver.
  { id: "loopnopick", mission: "loop", program: program("loopnopick-", [s("forward"), loop("forward", "dropoff")]), wrong: { card: 0, inner: null } },

  /* -- Road closed -- */
  // Left instead of right at the closed road.
  { id: "left", mission: "decision", program: MISSIONS[3].starter, wrong: { card: 4, inner: null } },
  // Straight on where it should turn: it drives into the road closure.
  {
    id: "cones",
    mission: "decision",
    program: program("cones-", [s("forward"), s("pickup"), s("forward"), s("forward"), s("forward"), s("forward"), s("forward"), s("forward"), s("dropoff")]),
    wrong: { card: 4, inner: null },
  },
  // A turn where the last step forward belongs: it drops the package a tile short.
  {
    id: "short",
    mission: "decision",
    program: program("short-", [s("forward"), s("pickup"), s("forward"), s("forward"), s("right"), s("forward"), s("forward"), s("right"), s("dropoff")]),
    wrong: { card: 7, inner: null },
  },
];

/**
 * The challenge for a round (1, 2, 3...; 0 shows the first): one bugged
 * program on each map, easiest map first. Each map's bugs are dealt from a
 * fixed shuffle, one per round, so two rounds in a row never share a bug.
 */
export function challengeBugs(round: number): BugCase[] {
  const r = Math.max(0, round - 1);
  return (["sequence", "loop", "decision"] as MissionId[]).map((id, k) => {
    const pool = shuffled(
      BUGS.filter((b) => b.mission === id),
      seeded(9001 + k * 7919)
    );
    return pool[r % pool.length];
  });
}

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

export function shuffled<T>(items: T[], random: () => number): T[] {
  const out = items.slice();
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/* ----------------------------------------------------------------------------
 * Running a program
 * ------------------------------------------------------------------------- */

export interface RobotState {
  x: number;
  y: number;
  dir: Dir;
  carrying: number;
  depotLeft: number;
  /** One flag per door. */
  delivered: boolean[];
}

/** Where in the program a step came from. */
export interface At {
  card: number;
  /** Index inside a Repeat card, or null. */
  inner: number | null;
  /** Which time round the Repeat, 1 to 3, or null. */
  pass: number | null;
}

export type StepEvent = "move" | "turnLeft" | "turnRight" | "pickup" | "dropoff" | "checkTurn" | "checkClear";
export type Failure = "crash" | "noPackage" | "notADoor" | "alreadyDelivered" | "emptyHands" | "unfinished" | "tooLong";
export type Outcome = "delivered" | Failure;

export interface Frame {
  at: At | null;
  kind: BasicKind | null;
  event: StepEvent | null;
  state: RobotState;
  fail: Failure | null;
  /** What it ran into, on a crash. */
  blocker?: Blocker;
  /** The tile it tried to drive onto, on a crash. */
  target?: Cell;
}

export interface Trace {
  frames: Frame[];
  outcome: Outcome;
  /** Frame index of the failing step, or null. */
  failAt: number | null;
}

const isOpen = (t: Terrain | "edge") => t === "road";

export function initialState(m: Mission): RobotState {
  return {
    x: m.start.x,
    y: m.start.y,
    dir: m.start.dir,
    carrying: 0,
    depotLeft: m.depot.count,
    delivered: m.doors.map(() => false),
  };
}

/** Runs one card against the robot. Returns the frame it produces. */
function exec(m: Mission, prev: RobotState, kind: BasicKind, at: At): Frame {
  const st: RobotState = { ...prev, delivered: prev.delivered.slice() };
  const frame = (event: StepEvent | null, fail: Failure | null = null, extra: Partial<Frame> = {}): Frame => ({
    at,
    kind,
    event,
    state: st,
    fail,
    ...extra,
  });
  switch (kind) {
    case "forward": {
      const nx = st.x + DX[st.dir];
      const ny = st.y + DY[st.dir];
      const t = terrainAt(m.map, nx, ny);
      if (!isOpen(t)) return frame(null, "crash", { blocker: t as Blocker, target: { x: nx, y: ny } });
      st.x = nx;
      st.y = ny;
      return frame("move");
    }
    case "left":
      st.dir = (((st.dir + 3) % 4) as Dir);
      return frame("turnLeft");
    case "right":
      st.dir = (((st.dir + 1) % 4) as Dir);
      return frame("turnRight");
    case "ifBlocked": {
      const t = terrainAt(m.map, st.x + DX[st.dir], st.y + DY[st.dir]);
      if (isOpen(t)) return frame("checkClear");
      st.dir = (((st.dir + 1) % 4) as Dir);
      return frame("checkTurn", null, { blocker: t as Blocker });
    }
    case "pickup":
      if (st.x !== m.depot.x || st.y !== m.depot.y || st.depotLeft === 0) return frame(null, "noPackage");
      st.carrying += st.depotLeft;
      st.depotLeft = 0;
      return frame("pickup");
    case "dropoff": {
      if (st.carrying === 0) return frame(null, "emptyHands");
      const door = m.doors.findIndex((d) => d.x === st.x && d.y === st.y);
      if (door < 0) return frame(null, "notADoor");
      if (st.delivered[door]) return frame(null, "alreadyDelivered");
      st.delivered[door] = true;
      st.carrying -= 1;
      return frame("dropoff");
    }
  }
}

export function simulate(m: Mission, program: Card[]): Trace {
  const frames: Frame[] = [{ at: null, kind: null, event: null, state: initialState(m), fail: null }];
  const step = (kind: BasicKind, at: At): boolean => {
    const f = exec(m, frames[frames.length - 1].state, kind, at);
    frames.push(f);
    return !f.fail && frames.length < MAX_FRAMES;
  };
  run: for (let i = 0; i < program.length; i++) {
    const c = program[i];
    if (c.kind === "repeat") {
      for (let pass = 1; pass <= REPEAT_TIMES; pass++) {
        for (let j = 0; j < c.body.length; j++) {
          if (!step(c.body[j].kind, { card: i, inner: j, pass })) break run;
        }
      }
    } else if (!step(c.kind, { card: i, inner: null, pass: null })) break;
  }
  const last = frames[frames.length - 1];
  if (last.fail) return { frames, outcome: last.fail, failAt: frames.length - 1 };
  if (frames.length >= MAX_FRAMES) return { frames, outcome: "tooLong", failAt: frames.length - 1 };
  const all = last.state.delivered.every(Boolean);
  return { frames, outcome: all ? "delivered" : "unfinished", failAt: null };
}

/** The tiles the robot passes through, one per frame (repeats where it only turned). */
export function pathOf(trace: Trace): Cell[] {
  return trace.frames.map((f) => ({ x: f.state.x, y: f.state.y }));
}

/** One number per move: the tile it ends on, and which move it was. A tile passed twice gets both, side by side. */
export function moveMarks(path: Cell[]): { cell: Cell; n: number; frame: number; offset: number }[] {
  const out: { cell: Cell; n: number; frame: number; offset: number }[] = [];
  const seen = new Map<string, number>();
  let n = 0;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1];
    const b = path[i];
    if (a.x === b.x && a.y === b.y) continue;
    n += 1;
    const key = `${b.x},${b.y}`;
    const k = seen.get(key) ?? 0;
    seen.set(key, k + 1);
    out.push({ cell: b, n, frame: i, offset: k });
  }
  return out;
}

/** Does this program finish the mission, including the card it has to use? */
export function missionMet(m: Mission, program: Card[], trace: Trace): boolean {
  if (trace.outcome !== "delivered") return false;
  return !m.needs || uses(program, m.needs);
}

/* ----------------------------------------------------------------------------
 * The program as code
 * ------------------------------------------------------------------------- */

export interface CodeLine {
  text: string;
  indent: number;
  card: number;
  inner: number | null;
  /** The "for" line of a repeat. */
  header?: boolean;
}

const CALL: Record<Exclude<BasicKind, "ifBlocked">, string> = {
  forward: "move_forward()",
  left: "turn_left()",
  right: "turn_right()",
  pickup: "pick_up()",
  dropoff: "drop_off()",
};

function basicLines(kind: BasicKind, indent: number, card: number, inner: number | null): CodeLine[] {
  if (kind === "ifBlocked") {
    return [
      { text: "if road_is_blocked():", indent, card, inner },
      { text: "turn_right()", indent: indent + 1, card, inner },
    ];
  }
  return [{ text: CALL[kind], indent, card, inner }];
}

export function toCode(program: Card[]): CodeLine[] {
  const out: CodeLine[] = [];
  program.forEach((c, i) => {
    if (c.kind === "repeat") {
      out.push({ text: `for step in range(${REPEAT_TIMES}):`, indent: 0, card: i, inner: null, header: true });
      if (!c.body.length) out.push({ text: "pass", indent: 1, card: i, inner: null });
      c.body.forEach((b, j) => out.push(...basicLines(b.kind, 1, i, j)));
    } else out.push(...basicLines(c.kind, 0, i, null));
  });
  return out;
}

/** Program edits, kept here so both views change programs the same way. */
export const edit = {
  add(program: Card[], kind: CardKind): Card[] {
    if (program.length >= MAX_CARDS) return program;
    return [...program, makeCard(kind)];
  },
  remove(program: Card[], index: number): Card[] {
    return program.filter((_, i) => i !== index);
  },
  move(program: Card[], from: number, to: number): Card[] {
    if (to < 0 || to >= program.length || from === to) return program;
    const out = program.slice();
    const [c] = out.splice(from, 1);
    out.splice(to, 0, c);
    return out;
  },
  change(program: Card[], index: number, kind: CardKind): Card[] {
    return program.map((c, i) => {
      if (i !== index || c.kind === kind) return c;
      if (kind === "repeat") return { id: c.id, kind, body: c.kind === "repeat" ? c.body : [{ id: `${c.id}-in`, kind: "forward" }] };
      return { id: c.id, kind };
    });
  },
  changeInner(program: Card[], index: number, inner: number, kind: BasicKind): Card[] {
    return program.map((c, i) =>
      i === index && c.kind === "repeat" ? { ...c, body: c.body.map((b, j) => (j === inner ? { id: b.id, kind } : b)) } : c
    );
  },
  addInner(program: Card[], index: number): Card[] {
    return program.map((c, i) =>
      i === index && c.kind === "repeat" && c.body.length < MAX_INSIDE ? { ...c, body: [...c.body, { id: newId(), kind: "forward" as const }] } : c
    );
  },
  removeInner(program: Card[], index: number, inner: number): Card[] {
    return program.map((c, i) => (i === index && c.kind === "repeat" ? { ...c, body: c.body.filter((_, j) => j !== inner) } : c));
  },
  moveInner(program: Card[], index: number, from: number, to: number): Card[] {
    return program.map((c, i) => {
      if (i !== index || c.kind !== "repeat" || to < 0 || to >= c.body.length) return c;
      const body = c.body.slice();
      const [b] = body.splice(from, 1);
      body.splice(to, 0, b);
      return { ...c, body };
    });
  },
};

/** Two places in a program are the same card. */
export function sameAt(a: Pick<At, "card" | "inner"> | null | undefined, card: number, inner: number | null): boolean {
  return !!a && a.card === card && a.inner === inner;
}
