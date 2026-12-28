// The five games you play with your own avatar on the arcade floor. Just the
// rules and the physics: no drawing, so they can be tested. Each game's space
// starts at the player's feet, and -z is away from them. Meters and seconds.

export interface MidwayGame {
  id: "hoops" | "pins" | "bowling" | "skeet" | "hockey";
  name: string;
  price: number;
  line: string;
  /** What to do, on a keyboard or with a finger. */
  how: string;
  color: string;
}
/** Rooms send these by number, so only add to the end. */
export const MIDWAY: MidwayGame[] = [
  { id: "hoops", name: "Hot Shot Hoops", price: 10, line: "Ten shots. The last two count double.", how: "Tap or press Space when the bar is in the green.", color: "#FF6B4A" },
  { id: "pins", name: "Knock 'Em Down", price: 10, line: "Three racks of six. Two throws at each.", how: "Aim with your finger, the mouse or the arrow keys. Tap or press Space to throw.", color: "#FFC93C" },
  { id: "bowling", name: "Five-Frame Bowl", price: 20, line: "Five frames, scored like the real thing.", how: "Line up, tap to set your spot, then tap again when the arrow points where you want it.", color: "#19C3A6" },
  { id: "skeet", name: "Disc Skeet", price: 15, line: "Your drone lights up flying discs. Sixteen go up.", how: "Aim with your finger, the mouse or the arrow keys. Tap or press Space to flash. You get 24.", color: "#6F9BFF" },
  { id: "hockey", name: "Air Hockey", price: 15, line: "First to five beats the house bot.", how: "Move your paddle with your finger, the mouse or the arrow keys. Guard your side.", color: "#FF8FC0" },
];
export const midway = (id: string) => MIDWAY.find((g) => g.id === id);

/** What the player is doing right now. x and y run from -1 to 1. */
export interface Input {
  x: number;
  y: number;
  tap: boolean;
}
export interface Game {
  /** One slice of time. Reads `input.tap` once and clears it. */
  step: (dt: number, input: Input) => void;
  score: number;
  /** One line for the top of the screen. */
  status: string;
  over: boolean;
  /** How it ended, for the last screen. */
  note: string;
  /** Goes up each time something lands, so the page can make a sound: 1 good, -1 miss. */
  beat: number;
  last: 1 | -1;
}
const took = (i: Input) => {
  const t = i.tap;
  i.tap = false;
  return t;
};
const lim = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));

/* ---------- Hoops ---------- */

export const HOOP = { z: -4.6, y: 3.05, r: 0.34 };
const FROM = { y: 2.1, z: -0.3 };
const G = 9.8;
const ANGLE = (56 * Math.PI) / 180;
/** The speed that drops it dead center. */
const PERFECT = (() => {
  const [dx, dy] = [FROM.z - HOOP.z, HOOP.y - FROM.y];
  return Math.sqrt((G * dx * dx) / (2 * Math.cos(ANGLE) ** 2 * (dx * Math.tan(ANGLE) - dy)));
})();
/** Where on the bar the perfect shot is, and how far off still goes in. */
export const SWEET = 0.68;
export const GREEN = 0.07;
const speedAt = (p: number) => PERFECT * (1 + (p - SWEET) * 0.34);
export class Hoops implements Game {
  score = 0;
  status = "";
  over = false;
  note = "";
  beat = 0;
  last: 1 | -1 = 1;
  shot = 0;
  made = 0;
  streak = 0;
  /** The bar, 0 to 1. */
  bar = 0;
  ball: { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; in: boolean; hit: boolean } | null = null;
  private t = 0;
  constructor() {
    this.say();
  }
  private say() {
    this.status = this.shot >= 10 ? "" : `Shot ${this.shot + 1} of 10${this.shot >= 8 ? ". Double points" : ""}`;
  }
  step(dt: number, input: Input) {
    if (this.over) return;
    const b = this.ball;
    if (!b) {
      this.t += dt * (0.75 + this.shot * 0.05);
      const k = this.t % 2;
      this.bar = k < 1 ? k : 2 - k;
      if (took(input)) {
        const v = speedAt(this.bar);
        this.ball = { x: 0, y: FROM.y, z: FROM.z, vx: 0, vy: v * Math.sin(ANGLE), vz: -v * Math.cos(ANGLE), age: 0, in: false, hit: false };
      }
      return;
    }
    input.tap = false;
    // Small steps, so a fast ball can't pass through the rim.
    for (let left = dt; left > 0; left -= 0.008) {
      const h = Math.min(left, 0.008);
      const was = b.y;
      b.vy -= G * h;
      b.x += b.vx * h;
      b.y += b.vy * h;
      b.z += b.vz * h;
      const off = Math.hypot(b.x, b.z - HOOP.z);
      if (!b.in && b.vy < 0 && was >= HOOP.y && b.y < HOOP.y) {
        if (off < HOOP.r * 0.8) {
          b.in = true;
          b.vx *= 0.2;
          b.vz *= 0.2;
        } else if (off < HOOP.r + 0.2 && !b.hit) {
          // Off the rim: up a little and away from the middle.
          b.hit = true;
          b.y = HOOP.y;
          b.vy = 2.2;
          b.vz = (b.z > HOOP.z ? 1 : -1) * 1.1;
          b.vx = this.shot % 2 ? 0.7 : -0.7;
        }
      }
      // The backboard.
      if (b.z < HOOP.z - 0.5 && b.vz < 0 && b.y > HOOP.y - 0.2 && b.y < HOOP.y + 1.1 && Math.abs(b.x) < 0.95) b.vz *= -0.45;
      if (b.y < 0.16 && b.vy < 0) {
        b.y = 0.16;
        b.vy *= -0.5;
      }
    }
    b.age += dt;
    if (b.age > 1.9) {
      const double = this.shot >= 8 ? 2 : 1;
      if (b.in) {
        this.streak++;
        this.made++;
        this.score += (2 + (this.streak >= 3 ? 1 : 0)) * double;
      } else this.streak = 0;
      this.last = b.in ? 1 : -1;
      this.beat++;
      this.shot++;
      this.ball = null;
      this.say();
      if (this.shot >= 10) {
        this.over = true;
        this.note = `You made ${this.made} of 10. Three in a row adds a point to each shot after.`;
      }
    }
  }
}

/* ---------- Knock 'em down ---------- */

export const RACK = { z: -5, y: 1.1 };
const GAP = 0.44;
const TALL = 0.62;
export interface Pin {
  x: number;
  y: number;
  /** Seconds since it was knocked. Negative: still up. */
  down: number;
  vx: number;
  /** The two pins it stands on. */
  on: number[];
}
export const rackOf = (): Pin[] => [
  ...[-1, 0, 1].map((k) => ({ x: k * GAP, y: 0, down: -1, vx: 0, on: [] })),
  { x: -GAP / 2, y: TALL, down: -1, vx: 0, on: [0, 1] },
  { x: GAP / 2, y: TALL, down: -1, vx: 0, on: [1, 2] },
  { x: 0, y: TALL * 2, down: -1, vx: 0, on: [3, 4] },
];
/** Knocks down what a ball at x, y hits, and everything that was leaning on it. */
export function knock(pins: Pin[], x: number, y: number): number {
  const before = pins.filter((p) => p.down < 0).length;
  const fall = (i: number, vx: number) => {
    if (pins[i].down >= 0) return;
    pins[i].down = 0;
    pins[i].vx = vx;
  };
  pins.forEach((p, i) => {
    const off = p.x - x;
    if (p.down >= 0 || Math.abs(off) > 0.3 || y < p.y - 0.12 || y > p.y + TALL + 0.02) return;
    fall(i, off * 5);
    // Hit it off center and it's thrown into the one beside it.
    if (Math.abs(off) > 0.07) {
      const next = pins.findIndex((q) => q.y === p.y && Math.abs(q.x - (p.x + Math.sign(off) * GAP)) < 0.01);
      if (next >= 0) fall(next, Math.sign(off) * 2);
    }
  });
  for (let again = true; again; ) {
    again = false;
    pins.forEach((p, i) => {
      if (p.down < 0 && p.on.some((k) => pins[k].down >= 0)) {
        fall(i, p.x - x);
        again = true;
      }
    });
  }
  return before - pins.filter((p) => p.down < 0).length;
}
export class PinDown implements Game {
  score = 0;
  status = "Rack 1 of 3. Two throws";
  over = false;
  note = "";
  beat = 0;
  last: 1 | -1 = 1;
  pins = rackOf();
  rack = 0;
  throws = 0;
  aim = { x: 0, y: 1.6 };
  ball: { x: number; y: number; t: number; tx: number; ty: number } | null = null;
  private t = 0;
  private wait = 0;
  step(dt: number, input: Input) {
    if (this.over) return;
    this.t += dt;
    for (const p of this.pins) if (p.down >= 0) p.down += dt;
    // Nobody's arm is perfectly still.
    const sway = 0.11 + this.rack * 0.05;
    this.aim.x = lim(input.x * 1.5, -1.5, 1.5) + Math.sin(this.t * 2.1) * sway + Math.sin(this.t * 3.7) * sway * 0.4;
    this.aim.y = 1.75 + lim(input.y, -1, 1) * 1.1 + Math.cos(this.t * 2.6) * sway * 0.7;
    if (this.wait > 0) {
      input.tap = false;
      this.wait -= dt;
      if (this.wait <= 0) this.next();
      return;
    }
    const b = this.ball;
    if (!b) {
      if (took(input)) this.ball = { x: 0.3, y: 1.7, t: 0, tx: this.aim.x, ty: this.aim.y };
      return;
    }
    input.tap = false;
    b.t += dt / 0.4;
    if (b.t < 1) return;
    const n = knock(this.pins, b.tx, b.ty - RACK.y);
    this.ball = null;
    this.throws++;
    const left = this.pins.filter((p) => p.down < 0).length;
    this.score += n + (left === 0 ? (this.throws === 1 ? 5 : 2) : 0);
    this.last = n ? 1 : -1;
    this.beat++;
    this.status = left === 0 ? (this.throws === 1 ? "All six in one!" : "Cleared it!") : `Rack ${this.rack + 1} of 3. One throw left`;
    if (left === 0 || this.throws === 2) this.wait = 1.3;
  }
  private next() {
    this.rack++;
    this.throws = 0;
    if (this.rack === 3) {
      this.over = true;
      this.note = "Clear a rack with one throw and you get five extra. Hit low: the top ones fall by themselves.";
      return;
    }
    this.pins = rackOf();
    this.status = `Rack ${this.rack + 1} of 3. Two throws`;
  }
}

/* ---------- Bowling ---------- */

export const LANE = { half: 0.8, pinZ: -8, end: -9.6 };
const BR = 0.17;
const PR = 0.09;
const STEP = 0.4;
export interface Ten {
  x: number;
  z: number;
  vx: number;
  vz: number;
  down: boolean;
  /** Seconds since it fell, for the picture. */
  fell: number;
}
export const tenPins = (): Ten[] => [0, 1, 2, 3].flatMap((row) => Array.from({ length: row + 1 }, (_, i) => ({ x: (i - row / 2) * STEP, z: LANE.pinZ - row * STEP * 0.866, vx: 0, vz: 0, down: false, fell: 0 })));
/** Real bowling scoring, for however many frames. The last frame gets its extra rolls. */
export function bowlScore(rolls: number[], frames = 5): number {
  let [total, i] = [0, 0];
  for (let f = 0; f < frames && i < rolls.length; f++) {
    const [a, b = 0, c = 0] = rolls.slice(i, i + 3);
    if (a === 10) {
      total += 10 + b + c;
      i += 1;
    } else {
      total += a + b + (a + b === 10 ? c : 0);
      i += 2;
    }
  }
  return total;
}
export class Bowling implements Game {
  score = 0;
  status = "Frame 1 of 5";
  over = false;
  note = "";
  beat = 0;
  last: 1 | -1 = 1;
  pins = tenPins();
  phase: "place" | "turn" | "roll" | "wait" = "place";
  x = 0;
  turn = 0;
  ball = { x: 0, z: 0, vx: 0, vz: 0, gutter: false };
  rolls: number[] = [];
  frame = 0;
  /** Rolls in this frame so far. */
  private mine: number[] = [];
  private t = 0;
  private up = 10;
  step(dt: number, input: Input) {
    if (this.over) return;
    this.t += dt;
    for (const p of this.pins) if (p.down) p.fell += dt;
    if (this.phase === "place") {
      this.x = lim(input.x * 0.62, -0.62, 0.62);
      this.ball = { x: this.x, z: -0.5, vx: 0, vz: 0, gutter: false };
      if (took(input)) [this.phase, this.t] = ["turn", 0];
    } else if (this.phase === "turn") {
      this.turn = Math.sin(this.t * 1.9) * 0.13;
      if (took(input)) {
        const v = 7.2;
        this.ball.vx = Math.sin(this.turn) * v;
        this.ball.vz = -Math.cos(this.turn) * v;
        [this.phase, this.t] = ["roll", 0];
      }
    } else if (this.phase === "roll") {
      input.tap = false;
      for (let left = dt; left > 0; left -= 0.004) this.move(Math.min(left, 0.004));
      if (this.t > 3.1) this.count();
    } else {
      input.tap = false;
      if (this.t > 1.1) this.set();
    }
  }
  private move(h: number) {
    const b = this.ball;
    b.x += b.vx * h;
    b.z += b.vz * h;
    if (!b.gutter && Math.abs(b.x) > LANE.half - 0.05 && b.z > LANE.end) {
      b.gutter = true;
      b.x = Math.sign(b.x) * (LANE.half + 0.12);
      b.vx = 0;
    }
    for (const p of this.pins) {
      p.x += p.vx * h;
      p.z += p.vz * h;
      const slow = Math.max(0, 1 - h * 1.6);
      p.vx *= slow;
      p.vz *= slow;
      if (!b.gutter) bump(b, p, BR + PR, 4.2);
      if (!p.down && Math.hypot(p.vx, p.vz) > 0.25) p.down = true;
    }
    for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) if (near(this.pins[i], this.pins[j])) bump(this.pins[i], this.pins[j], PR * 2 + 0.05, 1);
  }
  private count() {
    const standing = this.pins.filter((p) => !p.down).length;
    const n = this.up - standing;
    this.up = standing;
    this.rolls.push(n);
    this.mine.push(n);
    this.score = bowlScore(this.rolls);
    this.last = n ? 1 : -1;
    this.beat++;
    const first = this.mine.length === 1;
    this.status = first && n === 10 ? "Strike!" : !standing ? "Spare!" : `${n} down. ${standing} up`;
    [this.phase, this.t] = ["wait", 0];
  }
  private set() {
    const m = this.mine;
    const sum = m.reduce((a, b) => a + b, 0);
    const lastFrame = this.frame === 4;
    const done = lastFrame ? (m.length === 2 && sum < 10) || m.length === 3 : m[0] === 10 || m.length === 2;
    if (done) {
      if (lastFrame) {
        this.over = true;
        this.note = `A perfect game here is 150. A strike adds your next two rolls, and a spare adds your next one.`;
        return;
      }
      this.frame++;
      this.mine = [];
    }
    if (done || this.up === 0) {
      this.pins = tenPins();
      this.up = 10;
    } else this.pins = this.pins.map((p) => (p.down ? { ...p, x: 9, vx: 0, vz: 0 } : { ...p, vx: 0, vz: 0 }));
    this.status = `Frame ${this.frame + 1} of 5${this.mine.length ? `, roll ${this.mine.length + 1}` : ""}`;
    [this.phase, this.t, this.turn] = ["place", 0, 0];
  }
}
const near = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.abs(a.x - b.x) < 0.3 && Math.abs(a.z - b.z) < 0.3;
/** Two round things meet. `m` is how many times heavier the first one is. */
function bump(a: { x: number; z: number; vx: number; vz: number }, b: { x: number; z: number; vx: number; vz: number }, reach: number, m: number, bounce = 0.75) {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  const d = Math.hypot(dx, dz);
  if (d >= reach || d === 0) return false;
  const [nx, nz] = [dx / d, dz / d];
  const fix = reach - d;
  a.x -= (nx * fix) / (1 + m);
  a.z -= (nz * fix) / (1 + m);
  b.x += (nx * fix * m) / (1 + m);
  b.z += (nz * fix * m) / (1 + m);
  const v = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
  if (v <= 0) return false;
  const j = ((1 + bounce) * v) / (1 + m);
  a.vx -= j * nx;
  a.vz -= j * nz;
  b.vx += j * m * nx;
  b.vz += j * m * nz;
  return true;
}

/* ---------- Disc skeet ---------- */

export const SKY = { z: -9, w: 4.4, low: 0.8, high: 5.4 };
export interface Disc {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds since it was lit. Negative: still flying. */
  lit: number;
}
/** One disc alone, then pairs, then faster. */
export const FLIGHTS = [1, 1, 2, 1, 2, 2, 1, 2, 2, 2];
export class Skeet implements Game {
  score = 0;
  status = "Get ready";
  over = false;
  note = "";
  beat = 0;
  last: 1 | -1 = 1;
  discs: Disc[] = [];
  aim = { x: 0, y: 3 };
  flashes = 24;
  hits = 0;
  /** Where the last flash went, and when. */
  flash = { x: 0, y: 0, t: 9 };
  private flight = 0;
  private wait = 1;
  private cool = 0;
  constructor(private rand: () => number = Math.random) {}
  step(dt: number, input: Input) {
    if (this.over) return;
    this.aim.x = lim(input.x, -1, 1) * SKY.w;
    this.aim.y = SKY.low + ((lim(input.y, -1, 1) + 1) / 2) * (SKY.high - SKY.low);
    this.flash.t += dt;
    this.cool -= dt;
    for (const d of this.discs) {
      if (d.lit >= 0) d.lit += dt;
      else {
        d.vy -= 2.3 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
      }
    }
    if (took(input) && this.cool <= 0 && this.flashes > 0 && this.wait <= 0) {
      this.cool = 0.25;
      this.flashes--;
      this.flash = { ...this.aim, t: 0 };
      let hit = false;
      for (const d of this.discs)
        if (d.lit < 0 && Math.hypot(d.x - this.aim.x, d.y - this.aim.y) < 0.62) {
          d.lit = 0;
          hit = true;
          this.hits++;
          this.score += 1;
        }
      if (hit && this.discs.length === 2 && this.discs.every((d) => d.lit >= 0)) this.score += 1;
      this.last = hit ? 1 : -1;
      this.beat++;
    }
    const gone = this.discs.every((d) => d.lit > 0.4 || d.y < 0.2 || Math.abs(d.x) > SKY.w + 1.8);
    if (this.wait > 0) {
      this.wait -= dt;
      if (this.wait <= 0) this.send();
    } else if (gone) {
      this.discs = [];
      if (this.flight === FLIGHTS.length || this.flashes === 0) {
        this.over = true;
        this.note = `You lit ${this.hits} of 16. Aim where the disc is going, and get both in a pair for an extra point.`;
      } else this.wait = 0.7;
    }
    if (!this.over && this.wait <= 0) this.status = `Round ${this.flight} of ${FLIGHTS.length}. ${this.flashes} flashes`;
  }
  private send() {
    const n = FLIGHTS[this.flight++];
    const first = this.rand() < 0.5 ? -1 : 1;
    const quick = 1 + this.flight * 0.035;
    this.discs = Array.from({ length: n }, (_, i) => {
      const side = i ? -first : first;
      return { x: side * (SKY.w + 0.8), y: 1.2 + this.rand() * 0.8, vx: -side * (2.7 + this.rand() * 0.9) * quick, vy: 3 + this.rand() * 0.9, lit: -1 };
    });
  }
}

/* ---------- Air hockey ---------- */

export const TABLE = { half: 1, near: -0.7, far: -4.5, y: 0.95, goal: 0.5, puck: 0.13, paddle: 0.2 };
const MID = (TABLE.near + TABLE.far) / 2;
export class Hockey implements Game {
  score = 0;
  status = "You 0, bot 0";
  over = false;
  note = "";
  beat = 0;
  last: 1 | -1 = 1;
  you = { x: 0, z: TABLE.near - 0.5, vx: 0, vz: 0 };
  bot = { x: 0, z: TABLE.far + 0.5, vx: 0, vz: 0 };
  puck = { x: 0, z: MID + 0.5, vx: 0, vz: 0 };
  goals: [number, number] = [0, 0];
  private t = 0;
  private stuck = 0;
  private was = { x: 0, z: 0 };
  private wait = 0.6;
  step(dt: number, input: Input) {
    if (this.over) return;
    input.tap = false;
    this.t += dt;
    for (let left = dt; left > 0; left -= 0.006) this.move(Math.min(left, 0.006), input);
    if (!this.over && this.t > 90) this.end();
  }
  private move(h: number, input: Input) {
    const { half, near: n, far: f, puck: r, paddle: m, goal } = TABLE;
    const go = (p: typeof this.you, tx: number, tz: number, top: number) => {
      const [dx, dz] = [tx - p.x, tz - p.z];
      const d = Math.hypot(dx, dz);
      const s = Math.min(top, d / h);
      p.vx = d ? (dx / d) * s : 0;
      p.vz = d ? (dz / d) * s : 0;
      p.x += p.vx * h;
      p.z += p.vz * h;
    };
    const p = this.puck;
    // Paddles go home before each serve, so neither one ends up past the puck.
    if (this.wait > 0) {
      this.wait -= h;
      go(this.you, 0, n - 0.35, 5);
      go(this.bot, 0, f + 0.35, 5);
      if (this.wait <= 0) p.vz = Math.sign(p.z - MID) * 0.7;
      return;
    }
    go(this.you, lim(input.x, -1, 1) * (half - m), n - m - ((lim(input.y, -1, 1) + 1) / 2) * (n - MID - m * 2), 7);
    // The bot tracks the puck, comes out to hit it, and backs up when it's yours. A little slow on purpose.
    const mineNow = p.z < MID - 0.05 && p.z > f + 0.4;
    const tz = mineNow && Math.abs(p.vz) < 2.4 ? p.z - 0.05 : f + 0.42;
    go(this.bot, lim(p.x + (mineNow && p.z < this.bot.z ? 0.35 : 0) + Math.sin(this.t * 1.7) * 0.12, -(half - m), half - m), lim(tz, f + m, MID - m), 1.15 + this.goals[0] * 0.12);
    p.x += p.vx * h;
    p.z += p.vz * h;
    const drag = 1 - h * 0.18;
    p.vx *= drag;
    p.vz *= drag;
    if (Math.abs(p.x) > half - r) {
      p.x = Math.sign(p.x) * (half - r);
      p.vx *= -0.92;
    }
    const open = Math.abs(p.x) < goal - r * 0.4;
    if (p.z > n - r && !open) [p.z, p.vz] = [n - r, -Math.abs(p.vz) * 0.92];
    if (p.z < f + r && !open) [p.z, p.vz] = [f + r, Math.abs(p.vz) * 0.92];
    bump(this.you, p, m + r, 50, 0.7);
    bump(this.bot, p, m + r, 50, 0.7);
    const v = Math.hypot(p.vx, p.vz);
    if (v > 7) [p.vx, p.vz] = [(p.vx / v) * 7, (p.vz / v) * 7];
    // Nothing gets pushed off the table, or left where nobody can reach it.
    p.x = lim(p.x, -(half - r), half - r);
    if (Math.hypot(p.x - this.was.x, p.z - this.was.z) > 0.25) [this.was, this.stuck] = [{ x: p.x, z: p.z }, 0];
    this.stuck += h;
    if (this.stuck > 1.6) {
      this.puck = { x: 0, z: MID + (p.z < MID ? 0.5 : -0.5), vx: 0, vz: 0 };
      [this.stuck, this.wait] = [0, 0.5];
      return;
    }
    if (p.z < f - r || p.z > n + r) {
      const you = p.z < f;
      this.goals[you ? 0 : 1]++;
      this.score = this.goals[0];
      this.last = you ? 1 : -1;
      this.beat++;
      this.status = `You ${this.goals[0]}, bot ${this.goals[1]}`;
      this.puck = { x: 0, z: MID + (you ? -0.5 : 0.5), vx: 0, vz: 0 };
      this.wait = 0.7;
      if (Math.max(...this.goals) === 5) this.end();
    }
  }
  private end() {
    const [a, b] = this.goals;
    this.over = true;
    this.note = a > b ? "You beat the house bot. Bank a shot off the side and it has a harder time." : a === b ? "A tie. That was close." : "The house bot got you. Stay between the puck and your goal, then hit it off the wall.";
  }
}

export const newGame = (id: MidwayGame["id"]): Game => (id === "hoops" ? new Hoops() : id === "pins" ? new PinDown() : id === "bowling" ? new Bowling() : id === "skeet" ? new Skeet() : new Hockey());
