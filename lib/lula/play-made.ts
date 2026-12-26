// Plays a game made in the Game Lab. One loop, drawn on a canvas with shapes.

import { HEROES, ROWS, THEMES, type GameData } from "./maker";
import { sfx } from "./sound";

export interface Keys {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}
export interface Hud {
  level: number;
  gems: number;
  hearts: number;
}
interface Bot {
  x: number;
  y: number;
  vx: number;
  vy: number;
  kind: "p" | "c";
}
const W = 0.72;

/** Returns a function that stops it. `onEnd` gets whether they won, and the score. */
export function playMade(canvas: HTMLCanvasElement, game: GameData, keys: Keys, onHud: (h: Hud) => void, onEnd: (won: boolean, score: number) => void): () => void {
  const c = canvas.getContext("2d")!;
  const theme = THEMES[game.theme];
  const hero = HEROES[game.hero];
  const side = game.view === "side";
  let level = 0;
  let grid: string[][] = [];
  let bots: Bot[] = [];
  let hearts = game.hearts;
  let gems = 0;
  let total = 0;
  let key = false;
  let open = false;
  let quick = 1;
  let frozen = 0;
  let leap = 0;
  let secs = 0;
  let safe = 0;
  let hit = false;
  let fired = new Set<number>();
  let me = { x: 0, y: 0, vx: 0, vy: 0, ground: false, face: 1 };
  let start = { x: 1, y: 1 };
  let over = false;
  let raf = 0;
  let last = performance.now();
  let bank = 0;
  let cam = 0;
  let clock = 0;

  const at = (x: number, y: number) => (x < 0 || x >= grid[0].length ? "#" : y < 0 ? "." : y >= ROWS ? (side ? "~" : "#") : grid[y][x]);
  const solid = (t: string) => t === "#" || (t === "D" && !open);
  const hud = () => onHud({ level, gems, hearts });
  function load(n: number) {
    level = n;
    grid = game.levels[n].map((r) => [...r]);
    bots = [];
    grid.forEach((row, y) =>
      row.forEach((t, x) => {
        if (t === "S") start = { x: x + 0.14, y: y + 1 - W };
        else if (t === "p" || t === "c") bots.push({ x: x + 0.14, y: y + 1 - W, vx: 1.6, vy: 0, kind: t });
        else return;
        row[x] = ".";
      })
    );
    me = { ...start, vx: 0, vy: 0, ground: false, face: 1 };
    [key, open, quick, frozen, leap, secs, gems, hit] = [false, false, 1, 0, 0, 0, 0, false];
    fired = new Set();
    safe = 1;
    hud();
  }
  /** Moves a box and stops it at walls, one direction at a time. */
  function slide(o: { x: number; y: number }, dx: number, dy: number): [boolean, boolean] {
    const blocked = (x: number, y: number) => {
      for (const px of [x, x + W]) for (const py of [y, y + W]) if (solid(at(Math.floor(px), Math.floor(py)))) return true;
      return false;
    };
    let [bx, by] = [false, false];
    if (blocked(o.x + dx, o.y)) bx = true;
    else o.x += dx;
    if (blocked(o.x, o.y + dy)) {
      by = true;
      if (dy > 0) o.y = Math.ceil(o.y + W) - W - 0.001;
    } else o.y += dy;
    return [bx, by];
  }
  function win() {
    total += 100 + gems * 10 + hearts * 20;
    if (level + 1 < game.levels.length) {
      sfx.right();
      load(level + 1);
    } else {
      over = true;
      onEnd(true, total);
    }
  }
  function hurt() {
    if (safe > 0 || over) return;
    hearts -= 1;
    hit = true;
    safe = 1.6;
    sfx.wrong();
    if (hearts <= 0) {
      over = true;
      onEnd(false, total + gems * 10);
      return;
    }
    if (side) me.vy = -8;
    hud();
  }
  function tick(dt: number) {
    secs += dt;
    clock += dt;
    safe -= dt;
    frozen -= dt;
    const run = 3.6 + game.speed * 1.5;
    const dir = (keys.right ? 1 : 0) - (keys.left ? 1 : 0);
    if (dir) me.face = dir;
    if (side) {
      me.vx += (dir * run - me.vx) * Math.min(1, dt * 14);
      if (keys.up && me.ground) {
        me.vy = -(9.6 + (game.jump + leap) * 1.3);
        me.ground = false;
        sfx.tick();
      }
      me.vy = Math.min(16, me.vy + 26 * dt);
      const [bx, by] = slide(me, me.vx * dt, me.vy * dt);
      if (bx) me.vx = 0;
      me.ground = by && me.vy > 0;
      if (by) me.vy = 0;
      if (me.y > ROWS + 1) {
        safe = 0;
        hurt();
        if (over) return;
        Object.assign(me, start, { vx: 0, vy: 0 });
      }
    } else {
      const dy = (keys.down ? 1 : 0) - (keys.up ? 1 : 0);
      const l = Math.hypot(dir, dy) || 1;
      slide(me, (dir / l) * run * dt, (dy / l) * run * dt);
    }
    const [cx, cy] = [Math.floor(me.x + W / 2), Math.floor(me.y + W / 2)];
    const here = at(cx, cy);
    if ("okhGb^".includes(here)) {
      if (here === "o") {
        gems++;
        grid[cy][cx] = ".";
        sfx.tick();
      } else if (here === "k") {
        key = true;
        grid[cy][cx] = ".";
        sfx.right();
      } else if (here === "h") {
        hearts = Math.min(9, hearts + 1);
        grid[cy][cx] = ".";
        sfx.right();
      } else if (here === "b" && side) {
        me.vy = -19;
        sfx.tick();
      } else if (here === "^") hurt();
      if (over) return;
      hud();
      if (here === "G") return win();
    }
    if (frozen <= 0)
      for (const b of bots) {
        const v = (b.kind === "c" ? 2.1 : 1.7) * quick;
        if (side) {
          const toward = Math.abs(me.x - b.x) < 9 && Math.abs(me.y - b.y) < 4;
          if (b.kind === "c" && toward) b.vx = Math.sign(me.x - b.x) || 1;
          else b.vx = Math.sign(b.vx) || 1;
          b.vy = Math.min(14, b.vy + 26 * dt);
          const ahead = Math.floor(b.x + (b.vx > 0 ? W + 0.05 : -0.05));
          const under = at(ahead, Math.floor(b.y + W + 0.2));
          const [, by] = slide(b, 0, b.vy * dt);
          if (by) b.vy = 0;
          // Robots turn around at edges and walls. They don't fall for it.
          if (by && !solid(under)) b.vx = b.kind === "c" && toward ? 0 : -b.vx;
          else if (slide(b, b.vx * v * dt, 0)[0]) b.vx = -b.vx;
        } else if (b.kind === "c" && Math.hypot(me.x - b.x, me.y - b.y) < 8) {
          const l = Math.hypot(me.x - b.x, me.y - b.y) || 1;
          slide(b, ((me.x - b.x) / l) * v * dt, ((me.y - b.y) / l) * v * dt);
        } else if (slide(b, Math.sign(b.vx || 1) * v * dt, 0)[0]) b.vx = -Math.sign(b.vx || 1);
      }
    for (const b of bots) if (Math.abs(b.x - me.x) < 0.6 && Math.abs(b.y - me.y) < 0.6) hurt();
    if (over) return;
    for (const [i, r] of game.rules.entries()) {
      const now = r.when === "gems" ? gems >= r.n : r.when === "key" ? key : r.when === "hit" ? hit : secs >= r.n;
      if (!now || (fired.has(i) && r.when !== "hit")) continue;
      fired.add(i);
      if (r.then === "open") open = true;
      else if (r.then === "fast") quick = Math.min(3, quick + 0.6);
      else if (r.then === "freeze") frozen = 3;
      else if (r.then === "jump") leap = Math.min(3, leap + 1);
      else if (r.then === "heart") hearts = Math.min(9, hearts + 1);
      else return win();
      hud();
    }
    hit = false;
  }
  function draw() {
    const dpr = Math.min(2, devicePixelRatio || 1);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const s = h / ROWS;
    const cols = grid[0].length;
    const see = w / s;
    const want = see >= cols ? (cols - see) / 2 : Math.max(0, Math.min(cols - see, me.x - see / 2));
    cam += (want - cam) * 0.12;
    if (see >= cols) cam = want;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.fillStyle = theme.sky;
    c.fillRect(0, 0, w, h);
    c.fillStyle = theme.back;
    if (side) for (let i = -1; i < 7; i++) (c.beginPath(), c.arc(i * w * 0.24 - ((cam * s * 0.3) % (w * 0.24)), h * 1.02, w * 0.17, 0, 7), c.fill());
    c.save();
    c.scale(s, s);
    c.translate(-cam, 0);
    for (let y = 0; y < ROWS; y++)
      for (let x = Math.max(0, Math.floor(cam)); x < Math.min(cols, cam + see + 1); x++) {
        const t = grid[y][x];
        if (t !== ".") tile(c, t, x, y, theme, clock, open, side && at(x, y - 1) !== "#");
      }
    for (const b of bots) bot(c, b.x, b.y, b.kind, frozen > 0, clock);
    if (safe <= 0 || Math.floor(clock * 12) % 2) {
      c.fillStyle = hero.color;
      c.beginPath();
      c.roundRect(me.x, me.y, W, W, 0.2);
      c.fill();
      c.fillStyle = hero.face;
      for (const e of [0.24, 0.48]) (c.beginPath(), c.arc(me.x + e + me.face * 0.07, me.y + 0.3, 0.065, 0, 7), c.fill());
    }
    c.restore();
  }
  function frame(t: number) {
    bank = Math.min(0.1, bank + (t - last) / 1000);
    last = t;
    while (bank >= 1 / 120 && !over) {
      tick(1 / 120);
      bank -= 1 / 120;
    }
    draw();
    if (!over) raf = requestAnimationFrame(frame);
  }
  load(0);
  raf = requestAnimationFrame(frame);
  return () => {
    over = true;
    cancelAnimationFrame(raf);
  };
}

type Theme = (typeof THEMES)[number];
export function tile(c: CanvasRenderingContext2D, t: string, x: number, y: number, theme: Theme, clock: number, open: boolean, grass: boolean) {
  const dot = (cx: number, cy: number, r: number, f: string) => ((c.fillStyle = f), c.beginPath(), c.arc(cx, cy, r, 0, 7), c.fill());
  const box = (a: number, b: number, w: number, h: number, f: string, r = 0) => ((c.fillStyle = f), c.beginPath(), c.roundRect(a, b, w, h, r), c.fill());
  switch (t) {
    case "#":
      box(x, y, 1.01, 1.01, theme.block);
      if (grass) box(x, y, 1.01, 0.22, theme.edge);
      break;
    case "o": {
      const k = 0.24 + Math.sin(clock * 4 + x) * 0.02;
      c.fillStyle = "#5CF2D6";
      c.strokeStyle = "#0F1E45";
      c.lineWidth = 0.05;
      c.beginPath();
      c.moveTo(x + 0.5, y + 0.5 - k * 1.2);
      c.lineTo(x + 0.5 + k, y + 0.5);
      c.lineTo(x + 0.5, y + 0.5 + k * 1.2);
      c.lineTo(x + 0.5 - k, y + 0.5);
      c.closePath();
      c.fill();
      c.stroke();
      break;
    }
    case "^":
      c.fillStyle = "#FF4B3A";
      c.beginPath();
      for (const k of [0, 1, 2]) (c.moveTo(x + k / 3, y + 1), c.lineTo(x + k / 3 + 1 / 6, y + 0.45), c.lineTo(x + (k + 1) / 3, y + 1));
      c.fill();
      break;
    case "b":
      box(x + 0.08, y + 0.7, 0.84, 0.3, "#FF8FC0", 0.08);
      box(x + 0.08, y + 0.6 + Math.sin(clock * 6) * 0.03, 0.84, 0.13, "#FFFFFF", 0.05);
      break;
    case "k":
      dot(x + 0.34, y + 0.5, 0.2, "#FFC93C");
      dot(x + 0.34, y + 0.5, 0.08, theme.sky);
      box(x + 0.48, y + 0.44, 0.4, 0.12, "#FFC93C");
      box(x + 0.74, y + 0.5, 0.1, 0.2, "#FFC93C");
      break;
    case "D":
      if (open) c.globalAlpha = 0.25;
      box(x + 0.04, y, 0.92, 1, "#8A5F43", 0.06);
      dot(x + 0.75, y + 0.52, 0.07, "#FFC93C");
      c.globalAlpha = 1;
      break;
    case "h":
      dot(x + 0.37, y + 0.42, 0.17, "#FF4B7A");
      dot(x + 0.63, y + 0.42, 0.17, "#FF4B7A");
      c.beginPath();
      c.moveTo(x + 0.215, y + 0.5);
      c.lineTo(x + 0.785, y + 0.5);
      c.lineTo(x + 0.5, y + 0.82);
      c.fill();
      break;
    case "G":
      box(x + 0.2, y, 0.1, 1, "#F3F6FF");
      c.fillStyle = "#FFC93C";
      c.beginPath();
      c.moveTo(x + 0.3, y + 0.04);
      c.lineTo(x + 0.95, y + 0.26 + Math.sin(clock * 5) * 0.03);
      c.lineTo(x + 0.3, y + 0.5);
      c.fill();
      break;
    case "S":
      box(x + 0.14, y + 0.28, W, W, "#FFC93C", 0.2);
      break;
    case "p":
    case "c":
      bot(c, x + 0.14, y + 1 - W, t, false, 0);
  }
}
function bot(c: CanvasRenderingContext2D, x: number, y: number, kind: "p" | "c", cold: boolean, clock: number) {
  c.fillStyle = cold ? "#BFE8FF" : kind === "p" ? "#8A5A34" : "#5A3B7A";
  c.beginPath();
  c.roundRect(x, y + 0.06 + Math.sin(clock * 10 + x) * 0.02, W, W - 0.06, kind === "p" ? 0.06 : 0.3);
  c.fill();
  c.fillStyle = cold ? "#0F1E45" : "#FF4B3A";
  c.fillRect(x + 0.16, y + 0.28, 0.4, 0.12);
}
