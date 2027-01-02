// Zoom Crew, the race itself: a kart on a three-lane road that rolls over hills.
// Bolts to grab, cones to dodge, and five kinds of work that make you faster:
// answer lanes, answer ramps, tokens in order, a pit pass to read, and a sprint.
// The page around it only hears what happened.

import * as THREE from "three";
import { sfx } from "@/lib/lula/sound";
import type { Grade } from "@/lib/lula/little/hop";
import { build, CHAMP, GAIN, GRID, LANES, place, pull, RACERS, row, SPEED, ZONE, type Ask, type Race, type RacerId, type Stop } from "@/lib/lula/little/zoom";
import { bits, ease, painted, studio } from "../hop/kit";
import { banner, bend, BEND, bolt, cone, hump, kart, lane, pad, pit, river, token, world, type DriverId } from "./look";

export interface Hooks {
  onReady: () => void;
  /** 3, 2, 1, then 0 for go, then null. */
  onCount: (n: number | null) => void;
  onBolts: (n: number) => void;
  /** 1 for first place. */
  onPlace: (place: number) => void;
  /** They just got in front of this racer. */
  onPass: (name: string) => void;
  /** Which question is coming up, or null once it's behind them. A sprint has three rounds. */
  onStop: (stop: number | null, round: number) => void;
  /** Stopped at the line: pick a lane, then go. */
  onWait: (on: boolean) => void;
  onMiss: (stop: number) => void;
  onAnswer: (stop: number, round: number, first: boolean) => void;
  /** How many tokens of this stop are in, in order. */
  onPop: (stop: number, got: number) => void;
  onSolved: (stop: number) => void;
  onWin: (place: number, bolts: number) => void;
}
export interface Game {
  stop: () => void;
  /** Start the countdown. */
  go: () => void;
  pause: (on: boolean) => void;
  /** A card covers the picture: draw less, so the computer can listen. */
  rest: (on: boolean) => void;
  /** Light up the answer, for a grown-up who asked. */
  reveal: (stop: number) => void;
  steer: (dir: -1 | 1) => void;
  /** Go, at a question. A little hop anywhere else. */
  action: () => void;
  /** The pit pass was read. */
  open: (stop: number) => void;
  /** Right answers in a row: the rocket stays lit. */
  hot: (on: boolean) => void;
  bolts: number;
}
interface Live {
  s: Stop;
  ask: Ask;
  /** Where its lanes, its next row or its pit box is now. */
  at: number;
  seen: boolean;
  solved: boolean;
  missed: boolean;
  shown: boolean;
  round: number;
  /** Lanes: what each says, which are closed, and whether they said go. */
  lanes: ReturnType<typeof lane>[];
  values: string[];
  shut: boolean[];
  go: boolean;
  /** A right answer in a sprint: a moment before the next one. */
  swap: number;
  /** Tokens: the row, how far through the order, wrong ones on this step, and rows so far. */
  tokens: (THREE.Mesh | null)[];
  step: number;
  wrongs: number;
  rows: number;
  box?: ReturnType<typeof pit>;
}
interface Thing {
  at: number;
  o: THREE.Object3D;
}

export function play(canvas: HTMLCanvasElement, o: { race: Race; grade: Grade; racer: RacerId; asks: Ask[]; calm: boolean }, hooks: Hooks): Game {
  const track = build(o.race);
  let length = track.length;
  const pulls = pull(o.race);
  // You, then the two others of the crew, then the champion out front.
  const me = kart(o.racer, RACERS.find((r) => r.id === o.racer)!.color, "1");
  const others = [...RACERS.filter((r) => r.id !== o.racer), CHAMP].map((r, i) => ({ k: kart(r.id as DriverId, r.color, String(i + 2)), name: r.name as string, ahead: true, gap: GRID[i], show: GRID[i], lane: i % 3, x: LANES[i % 3], turn: 2 + i * 1.7 }));
  let hot = false;

  let [d, v, laneI, x, y, vy] = [0, 0, 1, 0, 0, 0];
  let [boost, spin, shake, owed, count, streak] = [0, 0, 0, 0, 0, 0];
  let [k, going, held, done, ready, hide, waiting, rank] = [0, false, false, 0, false, 0, false, 4];
  let clock = -1;
  let roll: number | null = null;
  const jolt = (n: number) => void (shake = o.calm ? 0 : Math.max(shake, n));

  const st = studio(canvas, frame);
  st.camera.fov = 56;
  st.camera.far = 420;
  const { far, colors } = world(st.scene, o.race.cup, length);
  const fx = bits(st.scene, 200);
  for (const r of [me, ...others.map((r) => r.k)]) st.scene.add(r.root);
  const party = (at: [number, number, number], n = 26) => fx.burst(n, at, colors, { speed: 6, up: 5, pull: 12, size: 0.14, life: 1.1 });

  // What's on the road. Everything remembers how far along it is, so it can be moved back.
  const things: Thing[] = [];
  const put = (obj: THREE.Object3D, at: number, lx = 0): Thing => {
    obj.position.x = lx;
    obj.position.z = -at;
    st.scene.add(obj);
    const thing = { at, o: obj };
    things.push(thing);
    return thing;
  };
  const bolts = track.bolts.map(([at, ln, up]) => {
    const m = bolt();
    m.position.y = 0.95 + up;
    return { t: put(m, at, LANES[ln]), ln, up, got: false };
  });
  const cones = track.cones.map(([at, ln]) => ({ t: put(cone(), at, LANES[ln]), ln, hit: 0 }));
  const pads = track.pads.map(([at, ln]) => ({ t: put(pad(), at, LANES[ln]), ln }));
  const humps = track.hops.map((at) => put(hump(), at));
  // On a tall screen the camera sits higher, so what it drives under grows to match.
  const tall: THREE.Object3D[] = [];
  const over = (o: THREE.Object3D) => (tall.push(o), o);
  put(over(banner("GO!")), 20);
  const end = put(over(banner("FINISH")), length);

  const stops: Live[] = track.stops.map((s, i) => {
    const live: Live = { s, ask: o.asks[i], at: s.at, seen: false, solved: false, missed: false, shown: false, round: 0, lanes: [], values: [], shut: [false, false, false], go: false, swap: 0, tokens: [], step: 0, wrongs: 0, rows: 0 };
    if (s.type === "pit") {
      live.box = pit();
      // A little way ahead of where they stop, so they can see it while they read.
      put(over(live.box.root), s.at + 9);
    }
    return live;
  });
  /** Everything past here moves back, when a stop needs more road than it was given. */
  function push(from: number, by: number) {
    for (const t of things)
      if (t.at > from) {
        t.at += by;
        t.o.position.z = -t.at;
      }
    for (const l of stops) if (l.at > from) l.at += by;
    length += by;
  }
  /** The three lanes of a question, in place of the ones before. */
  function dealLanes(live: Live) {
    if (!("asks" in live.ask)) return;
    const ramp = live.s.how === "ramp";
    live.values = live.ask.asks[live.round].picks.map(String);
    live.shut = [false, false, false];
    live.go = false;
    live.lanes = live.values.map((text, i) => {
      const l = lane(text, i, ramp);
      l.root.position.set(LANES[i], 0, -live.at);
      st.scene.add(bend(l.root));
      return l;
    });
    if (ramp) {
      const w = river();
      w.position.z = -(live.at + 13);
      st.scene.add(bend(w));
    }
  }
  function dealRow(live: Live) {
    if (live.ask.type !== "pick") return;
    for (const m of live.tokens) if (m) st.scene.remove(m);
    const right = live.ask.pops.items[live.step];
    live.values = row(live.ask.pops, live.step);
    // Three wrong on one step: only the right one is left, so nobody is stuck.
    live.tokens = live.values.map((text, i) => {
      if (live.wrongs >= 3 && text !== right) return null;
      const m = token(text);
      m.position.set(LANES[i], 1.5, -live.at);
      st.scene.add(bend(m));
      return m;
    });
    // More rows than the road has room for: move the rest of the race back.
    if (++live.rows > 5) push(live.at, ZONE.row);
  }
  bend(st.scene);

  function solve(i: number) {
    const live = stops[i];
    live.solved = true;
    me.cheer();
    hide = 1.5;
    hooks.onSolved(i);
  }
  const mine = () => LANES.reduce((best, lx, i) => (Math.abs(lx - x) < Math.abs(LANES[best] - x) ? i : best), 0);
  /** They drove into a lane of a question. */
  function pass(i: number, live: Live) {
    if (!("asks" in live.ask)) return;
    const at = mine();
    const q = live.ask.asks[live.round];
    if (live.values[at] === String(q.answer)) {
      sfx.right();
      live.lanes[at].right();
      for (const l of live.lanes) l.away();
      party([LANES[at], 3, -live.at]);
      jolt(0.2);
      hooks.onAnswer(i, live.round, !live.missed);
      owed += live.missed ? GAIN.later : live.ask.type === "sprint" ? GAIN.sprint : GAIN.first;
      boost = 2.3;
      if (live.s.how === "ramp") vy = 11.5;
      if (live.ask.type === "sprint" && live.round < 2) live.swap = 1.5;
      else solve(i);
    } else {
      sfx.wrong();
      live.lanes[at].close();
      live.shut[at] = true;
      live.missed = true;
      live.go = false;
      roll = live.at - ZONE.wait;
      v = 0;
      jolt(0.35);
      hooks.onMiss(i);
    }
  }
  /** They reached a row of tokens. */
  function reach(i: number, live: Live) {
    if (live.ask.type !== "pick") return;
    const at = mine();
    const items = live.ask.pops.items;
    const m = live.tokens[at];
    if (m && live.values[at] === items[live.step]) {
      sfx.note(523 * 2 ** ([0, 2, 4, 7, 9, 12][live.step] / 12));
      fx.burst(12, [LANES[at], 1.5, -live.at], ["#B48CFF", "#FFFFFF", "#FFD23F"], { speed: 4, up: 3, pull: 8, size: 0.12, life: 0.6 });
      live.wrongs = 0;
      hooks.onPop(i, ++live.step);
      if (live.step === items.length) {
        for (const tk of live.tokens) if (tk) st.scene.remove(tk);
        live.tokens = [];
        sfx.right();
        party([x, 2.5, -d - 4]);
        hooks.onAnswer(i, 0, !live.missed);
        owed += live.missed ? GAIN.pickLater : GAIN.pick;
        boost = 1.8;
        return solve(i);
      }
    } else if (m) {
      sfx.wrong();
      live.missed = true;
      live.wrongs++;
      jolt(0.25);
      hooks.onMiss(i);
    }
    live.at += ZONE.row;
    dealRow(live);
  }

  function frame(dt: number, t: number) {
    const cam = st.camera;
    const back = st.back(1.45);
    for (const o of tall) o.scale.setScalar(back);
    if (!ready) {
      ready = true;
      hooks.onReady();
    }
    if (!held) {
      // The countdown.
      if (clock > 0) {
        const was = Math.ceil(clock);
        clock -= dt * 1.05;
        const now = Math.ceil(clock);
        if (now !== was) {
          hooks.onCount(Math.max(0, now));
          if (now > 0) sfx.beep();
          else {
            sfx.win();
            going = true;
            boost = 1.2;
            hide = 1;
          }
        }
      }
      if (going) drive(dt, t);
      else {
        // On the grid, engines running.
        me.pose(dt, t, 0, 0, false);
        others.forEach((r, i) => {
          r.k.root.position.set(r.x, 0, -r.gap);
          r.k.pose(dt, t + i * 3, 0, 0, false);
        });
      }
      if (hide > 0 && (hide -= dt) <= 0) {
        hooks.onCount(null);
        if (!stops[k]?.seen) hooks.onStop(null, 0);
      }
      fx.step(dt);
    }

    // The road rolls and leans. It flattens out near a question, so the answers are easy to read.
    const calm = stops[k]?.seen || !going || done ? 0.25 : o.calm ? 0.5 : 1;
    BEND.value.x = ease(BEND.value.x, Math.sin(d * 0.0075 + o.race.name.length) * Math.sin(d * 0.0031 + 1) * 0.0008 * calm, 1.5, dt);
    BEND.value.y = ease(BEND.value.y, (-0.00022 + Math.sin(d * 0.0052 + 2) * 0.00024) * calm, 1.5, dt);

    me.root.position.set(x, y, -d);
    me.root.rotation.y = spin > 0 ? spin * 9 : 0;
    // Before the start it looks at their faces. Then it swings round behind.
    const turn = going ? 0 : clock > 0 ? Math.min(1, clock / 3.2) * 2.5 : 2.5;
    shake = Math.max(0, shake - dt * 1.6);
    const rattle = shake * 0.5;
    cam.position.set(x * 0.55 + Math.sin(turn) * 8.8 * back + (Math.random() - 0.5) * rattle, (3.9 - Math.min(1.4, turn)) * back + y * 0.35 + (Math.random() - 0.5) * rattle, -d + Math.cos(turn) * 8.8 * back);
    const ahead = 12 * (1 - Math.min(1, turn));
    cam.lookAt(x * 0.7, 1.5 + y * 0.2, -d - ahead);
    cam.rotateZ(-BEND.value.x * 110);
    const fov = 56 + THREE.MathUtils.clamp((v - SPEED.cruise) / (SPEED.boost - SPEED.cruise), 0, 1) * (o.calm ? 3 : 10);
    if (Math.abs(fov - cam.fov) > 0.05) {
      cam.fov = ease(cam.fov, fov, 4, dt);
      cam.updateProjectionMatrix();
    }
    far.position.set(cam.position.x + BEND.value.x * 46000, BEND.value.y * 26000, cam.position.z);
  }

  function drive(dt: number, t: number) {
    while (k < stops.length && stops[k].solved) k++;
    const live = stops[k];
    const from = d;
    let max = boost > 0 ? SPEED.boost : SPEED.cruise;
    let wait = false;
    if (spin > 0) max = SPEED.slow;
    if (done) max = Math.max(0, 16 - done * 9);
    else if (live) {
      const a = live.ask;
      if (!live.seen && d > live.at - (a.type === "pick" ? 52 : ZONE.see)) {
        live.seen = true;
        if (a.type === "pick") dealRow(live);
        else dealLanes(live);
        hooks.onStop(k, 0);
      }
      if (live.swap > 0 && (live.swap -= dt) <= 0) {
        // The next round of the sprint.
        live.round++;
        live.missed = live.shown = false;
        live.at += ZONE.rounds;
        dealLanes(live);
        hooks.onStop(k, live.round);
      } else if (live.seen && live.swap <= 0) {
        if (a.type === "pick") {
          // It rolls up to each row slowly enough to read it. Go means "I'm sure".
          max = live.go ? 20 : THREE.MathUtils.clamp((live.at - d) * 0.5, 2.6, o.calm ? SPEED.tokens : SPEED.cruise);
          if (d >= live.at) {
            live.go = false;
            reach(k, live);
          }
        } else if (a.type === "pit") {
          max = Math.min(max, Math.max(0, (live.at - d) * 1.2));
        } else if (live.go) {
          max = Math.min(max, 18);
          if (d >= live.at - 1.5) pass(k, live);
        } else {
          const line = live.at - ZONE.wait;
          max = Math.min(max, Math.max(0, (line - d) * 1.2));
          wait = line - d < 0.4;
        }
      }
    }
    if (wait !== waiting) hooks.onWait((waiting = wait));

    if (roll !== null) {
      // Bumped back to the line.
      d = ease(d, roll, 6, dt);
      if (Math.abs(d - roll) < 0.15) roll = null;
    } else {
      v += THREE.MathUtils.clamp(max - v, -34 * dt, (boost > 0 ? 26 : 15) * dt);
      d += v * dt;
    }
    boost -= dt;
    spin = Math.max(0, spin - dt);
    const before = x;
    x = ease(x, LANES[laneI], 11, dt);
    vy -= 28 * dt;
    y = Math.max(0, y + vy * dt);
    if (y === 0 && vy < 0) {
      if (vy < -6) jolt(0.12);
      vy = 0;
    }

    // The road.
    for (const h of humps)
      if (y < 0.1 && Math.abs(h.at - d) < 1 && v > 10) {
        vy = 9.8;
        sfx.hop();
      }
    for (const p of pads)
      if (y < 0.4 && Math.abs(p.t.at - d) < 2.6 && p.ln === mine() && boost < 1.2) {
        boost = 1.7;
        owed += GAIN.pad;
        sfx.snap();
      }
    for (const b of bolts) {
      const off = b.t.at - d;
      if (b.got || off > 130 || off < -6) continue;
      b.t.o.rotation.y = t * 3 + b.t.at;
      if (Math.abs(off) < 1.6 && Math.abs(LANES[b.ln] - x) < 1.35 && Math.abs(y - b.up) < 1.5) {
        b.got = true;
        b.t.o.visible = false;
        owed += GAIN.bolt;
        sfx.note(660 * 2 ** ((streak++ % 8) / 12));
        fx.burst(5, [LANES[b.ln], 1 + b.up, -b.t.at], ["#FFD23F", "#FFFFFF"], { speed: 3, up: 2, pull: 6, size: 0.1, life: 0.4 });
        hooks.onBolts(++count);
      }
    }
    for (const c of cones) {
      if (c.hit) {
        c.hit += dt;
        c.t.o.position.y = 0.62 + c.hit * 9 - c.hit * c.hit * 14;
        c.t.o.position.x += dt * 7 * (c.ln === 0 ? -1 : 1);
        c.t.o.rotation.x += dt * 9;
        c.t.o.visible = c.hit < 1.1;
      } else if (y < 0.7 && Math.abs(c.t.at - d) < 1.4 && Math.abs(LANES[c.ln] - x) < 1.25) {
        c.hit = 0.001;
        spin = 0.7;
        v *= 0.55;
        streak = 0;
        sfx.slip();
        jolt(0.3);
        others.forEach((r) => (r.gap += GAIN.bump));
      }
    }
    if (boost > 0 && !o.calm) fx.burst(1, [x + (Math.random() - 0.5) * 11, 0.3 + Math.random() * 3.2, -d - 26], ["#FFFFFF"], { speed: 0, up: 0, pull: 0, size: 0.09, life: 0.3 });

    // The others. They wait while you work, pull away while you race, and fall back when you earn it.
    const racing = !done && !(live?.seen && !live.solved) && roll === null;
    const take = Math.min(Math.max(0, owed), 15 * dt);
    owed -= take;
    others.forEach((r, i) => {
      r.gap = THREE.MathUtils.clamp(r.gap + (racing ? pulls[i] * Math.max(0, d - from) : 0) - take, -70, 60);
      if (!done && r.ahead !== r.gap > 0 && Math.abs(r.gap) > 0.5) {
        r.ahead = r.gap > 0;
        if (!r.ahead) hooks.onPass(r.name);
      }
      if ((r.turn -= dt) < 0) [r.turn, r.lane] = [2.5 + Math.random() * 3, Math.floor(Math.random() * 3)];
      // Nobody drives through anybody.
      if (Math.abs(r.show) < 5 && r.lane === mine()) r.lane = (mine() + 1 + (i % 2)) % 3;
      const rx = r.x;
      r.x = ease(r.x, LANES[r.lane], 4, dt);
      // One right behind you would fill the picture, so it drops out of sight as it falls back.
      // At a question, the ones ahead roll on past it, so nobody parks on an answer.
      const asking = live?.seen && !live.solved && r.gap > 0;
      r.show = ease(r.show, asking ? Math.max(r.gap, live.at - d + (live.s.how === "ramp" ? 30 : 11) + i * 4) : r.gap, asking ? 2.5 : 1.6, dt);
      const shown = r.show - 9 * THREE.MathUtils.smoothstep(-r.show, 2.4, 4.4);
      r.k.root.visible = shown < 150 && shown > -9;
      r.k.root.position.set(r.x, 0, -(d + shown) - (done ? done * (6 + i * 2) : 0));
      r.k.pose(dt, t + i * 3, done ? 12 : v, (r.x - rx) / Math.max(dt, 0.001) / 8, false);
    });
    const now = place(others.map((r) => r.gap));
    if (now !== rank && !done) hooks.onPlace((rank = now));
    me.pose(dt, t, v, (x - before) / Math.max(dt, 0.001) / 9, boost > 0 || (hot && v > 6));

    // The finish.
    if (!done && d >= end.at) {
      done = 0.001;
      sfx.win();
      me.cheer();
      for (const lx of LANES) party([lx, 4, -end.at - 6], 40);
    } else if (done) {
      const was = done;
      done += dt;
      if (was < 2 && done >= 2) hooks.onWin(rank, count);
    }
  }

  const key = (e: KeyboardEvent) => {
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    const kk = e.key.toLowerCase();
    const onButton = !!(e.target as HTMLElement | null)?.closest?.("button, input, a, [role=dialog]");
    if (kk === "arrowleft" || kk === "a") game.steer(-1);
    else if (kk === "arrowright" || kk === "d") game.steer(1);
    else if ((kk === "arrowup" || kk === "w" || kk === " " || kk === "enter") && !(onButton && (kk === " " || kk === "enter"))) game.action();
    else return;
    if (!onButton) e.preventDefault();
  };
  // A swipe on the picture steers too.
  let down: [number, number] | null = null;
  const press = (e: PointerEvent) => void (down = [e.clientX, e.clientY]);
  const lift = (e: PointerEvent) => {
    if (!down) return;
    const [dx, dy] = [e.clientX - down[0], e.clientY - down[1]];
    down = null;
    if (Math.abs(dx) > 28 && Math.abs(dx) > Math.abs(dy)) game.steer(dx > 0 ? 1 : -1);
    else if (dy < -28) game.action();
  };
  window.addEventListener("keydown", key);
  canvas.addEventListener("pointerdown", press);
  canvas.addEventListener("pointerup", lift);

  const game: Game = {
    bolts: track.bolts.length,
    stop: () => {
      window.removeEventListener("keydown", key);
      canvas.removeEventListener("pointerdown", press);
      canvas.removeEventListener("pointerup", lift);
      st.stop();
    },
    go: () => {
      if (clock < 0 && !going) {
        clock = 3.2;
        hooks.onCount(3);
        sfx.beep();
      }
    },
    pause: (on) => void (held = on),
    rest: (on) => st.rest(on),
    hot: (on) => void (hot = on),
    reveal: (i) => {
      const live = stops[i];
      if (live && !live.solved) live.missed = live.shown = true;
    },
    steer: (dir) => {
      if (!going || held || done) return;
      const to = THREE.MathUtils.clamp(laneI + dir, 0, 2);
      if (to !== laneI) sfx.tick();
      laneI = to;
    },
    action: () => {
      if (!going || held || done) return;
      const live = stops[k];
      if (live?.seen && !live.solved && live.ask.type === "pick") {
        if (!live.go) sfx.snap();
        return void (live.go = true);
      }
      if (live?.seen && !live.solved && "asks" in live.ask && live.swap <= 0) {
        if (live.go || roll !== null) return;
        if (live.shut[laneI]) return void sfx.tick();
        live.go = true;
        return void sfx.snap();
      }
      // No hopping in the pit box or in the middle of a row of tokens.
      if (y === 0 && v > 6 && !(live?.seen && !live.solved)) {
        vy = 8.6;
        sfx.hop();
      }
    },
    open: (i) => {
      const live = stops[i];
      if (!live || live.solved || live.ask.type !== "pit") return;
      live.box?.green();
      sfx.right();
      owed += GAIN.pit;
      boost = 2.5;
      solve(i);
    },
  };
  // Lanes light up and tokens bob, whoever is looking.
  const idle = setInterval(() => {
    const t = performance.now() / 1000;
    for (const live of stops) {
      if (!live.seen) continue;
      const right = "asks" in live.ask ? String(live.ask.asks[Math.min(live.round, live.ask.asks.length - 1)].answer) : live.ask.type === "pick" ? live.ask.pops.items[live.step] : "";
      const show = live.shown && !live.solved;
      live.lanes.forEach((l, i) => l.pose(0.033, t, !show ? 0 : live.values[i] === right ? 1 : -1));
      live.tokens.forEach((m, i) => {
        if (!m) return;
        m.position.y = 1.5 + Math.sin(t * 2.4 + i * 2) * 0.12;
        // Two wrong on one step and the right one starts to wave.
        const lit = live.shown || live.wrongs >= 2;
        m.scale.setScalar(lit && live.values[i] === right ? 1.2 + Math.sin(t * 8) * 0.14 : lit ? 0.7 : 1);
      });
    }
  }, 33);
  const stopAll = game.stop;
  game.stop = () => {
    clearInterval(idle);
    stopAll();
  };
  return game;
}

/* The garage: pick who drives */

export function garage(canvas: HTMLCanvasElement, hooks: { onReady: () => void; onSpots: (across: number[]) => void }) {
  const cast = RACERS.map((r, i) => {
    const kk = kart(r.id, r.color, String(i + 1));
    kk.root.position.set((i - 1) * 3.3, 0, 0);
    return { id: r.id as RacerId, k: kk };
  });
  let picked: RacerId | null = null;
  let [ready, shape] = [false, 0];
  const v = new THREE.Vector3();
  const st = studio(canvas, (dt, t) => {
    const half = Math.tan((st.camera.fov * Math.PI) / 360);
    const D = Math.max(12.4 / 2 / (half * st.camera.aspect), 4.4 / 2 / half);
    st.camera.position.set(0, 1.6 + D * 0.12, D);
    st.camera.lookAt(0, 1, 0);
    if (shape !== st.camera.aspect) {
      shape = st.camera.aspect;
      st.camera.updateMatrixWorld();
      hooks.onSpots(cast.map((c) => (v.set(c.k.root.position.x, 0, 0).project(st.camera).x + 1) / 2));
    }
    for (const c of cast) {
      const on = picked === c.id;
      // They face the camera, turned a little so the whole kart shows.
      c.k.root.rotation.y = ease(c.k.root.rotation.y, Math.PI + (on ? Math.sin(t * 1.6) * 0.5 : 0.45 - c.k.root.position.x * 0.06), 5, dt);
      c.k.root.scale.setScalar(ease(c.k.root.scale.x, on ? 1.16 : picked ? 0.9 : 1, 8, dt));
      c.k.pose(dt, t + c.k.root.position.x, on ? 14 : 0, 0, on);
    }
    if (!ready) {
      ready = true;
      hooks.onReady();
    }
  });
  st.scene.background = painted(8, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#1B2A6B");
    g.addColorStop(0.6, "#2E7BFF");
    g.addColorStop(1, "#FFD23F");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  st.scene.add(new THREE.HemisphereLight("#FFFFFF", "#6B7AB8", 1.6));
  const sun = new THREE.DirectionalLight("#FFFFFF", 2);
  sun.position.set(-4, 8, 6);
  st.scene.add(sun);
  for (const c of cast) st.scene.add(c.k.root);
  return {
    stop: st.stop,
    pick: (id: RacerId | null) => {
      if (id && id !== picked) cast.find((c) => c.id === id)?.k.cheer();
      picked = id;
    },
  };
}
