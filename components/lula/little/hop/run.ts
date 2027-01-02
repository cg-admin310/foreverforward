// The game itself: running, jumping, what you can stand on, and everything
// that stops you until you do the work: blocks to bump, grumps to stomp,
// bubbles to pop in order, counting stones, password doors and the Grump King.
// The page around it only hears what happened.

import * as THREE from "three";
import { BLOCK, build, HEROES, MOVE, POP, SPRING, type Ask, type Box, type Gate, type Grade, type HeroId, type Level, type Problem } from "@/lib/lula/little/hop";
import { sfx } from "@/lib/lula/sound";
import { heldKeys } from "@/components/lula/games/stage3d";
import { grump, hero, king, type Grump, type King } from "./cast";
import { bits, ease, halo, painted, part, studio, toy } from "./kit";
import { answerBlock, backdrop, bubble, cell, cloud, door, letter, LOOKS, POOL, rocket, slab, spring, star, stone, terrain } from "./land";

export interface Hooks {
  onReady: () => void;
  onStars: (n: number) => void;
  /** Which gate they're standing at and which of its questions is up, or null between gates. */
  onGate: (gate: number | null, round: number) => void;
  onMiss: (gate: number) => void;
  /** One question answered: a block, one round with the King, or a whole bridge of stones. */
  onAnswer: (gate: number, round: number, first: boolean) => void;
  /** How many bubbles of this gate are popped, in order. */
  onPop: (gate: number, popped: number) => void;
  /** The way is open. */
  onSolved: (gate: number) => void;
  /** Which letters of the level's word they have. */
  onLetters: (found: boolean[]) => void;
  /** Star power switched on or ran out. */
  onPower: (on: boolean) => void;
  /** They fell twice in the same place, so a cloud is carrying them over. */
  onRide: () => void;
  onWin: (stars: number, bops: number) => void;
}
export interface Game {
  stop: () => void;
  /** The story has been read: let them move. */
  go: () => void;
  /** Everything stops while a grown-up helps. */
  pause: (on: boolean) => void;
  /** A card covers the picture: draw less, so the computer can listen. */
  rest: (on: boolean) => void;
  /** A grown-up asked for the answer: the right block lights up, or the wrong stones go grey. It no longer counts as a first try. */
  reveal: (gate: number) => void;
  hold: (way: "left" | "right", on: boolean) => void;
  jump: () => void;
  /** The password was right: open this door. */
  open: (gate: number) => void;
  /** Right answers in a row: sparks fly off the hero. */
  hot: (on: boolean) => void;
  /** How many stars there are to find. */
  stars: number;
}

interface Solid {
  b: Box;
  /** Where its left edge is right now. */
  x: number;
  /** How far it moved since the last picture. */
  dx: number;
  on: boolean;
  /** You can jump up through it. */
  thin: boolean;
  view?: THREE.Object3D;
}
interface Block {
  x: number;
  /** Its underside. */
  y: number;
  value: number | string;
  dead: boolean;
  bump: number;
  /** Thrown at the King. */
  thrown: boolean;
  /** A grown-up asked to see the answer. */
  shown?: boolean;
  view: ReturnType<typeof answerBlock>;
  /** How big it's drawn, and how tall and half as wide that makes it. */
  size: number;
  tall: number;
  half: number;
  /** The grump carrying it. Then you answer by jumping on it. */
  walker?: Grump;
}
interface Pop {
  x: number;
  y: number;
  text: string;
  half: number;
  mesh: THREE.Mesh;
  got: number;
  /** Just touched out of order: it can't be touched again for a moment. */
  cool: number;
}
interface Live {
  g: Gate;
  asks: Problem[];
  solved: boolean;
  /** They got this question wrong at least once. */
  missed: boolean;
  /** Which question is up. Only the King has more than one. */
  round: number;
  /** Counting down to the King's next question. */
  swap: number;
  planks: { s: Solid; pop: number }[];
  blocks: Block[];
  stones: { s: Solid; fake: boolean; lit: boolean; sink: number; view: ReturnType<typeof stone> }[];
  door?: { s: Solid; view: ReturnType<typeof door>; open: number };
  king?: King;
  /** Bubbles, what to pop in order, and how many are done. */
  pops: Pop[];
  items: string[];
  popped: number;
  shown?: boolean;
}
/** How long star power lasts, in seconds. */
const POWER = 10;

export function play(canvas: HTMLCanvasElement, o: { level: Level; grade: Grade; hero: HeroId; asks: Ask[]; calm: boolean }, hooks: Hooks): Game {
  const course = build(o.level, o.grade);
  const world = o.level.world;
  const look = LOOKS[world];
  const word = o.level.word[o.grade][0];
  const me = hero(o.hero);
  const keys = heldKeys((k) => (k === " " || k === "arrowup" || k === "w") && (buffer = 0.14));
  const touch = { left: false, right: false };

  let [hx, hy, vx, vy, face] = [2.2, 0, 0, 0, 1];
  let [buffer, coyote, jumps, stun, dizzy, cheer, air, idle] = [0, 0, 0, 0, 0, 0, 0, 0];
  let ground: Solid | null = null;
  let safe: [number, number] = [2.2, 0];
  let [wet, win, got, bops, combo, comboTime, active, ready, going] = [0, 0, 0, 0, 0, 0, null as number | null, false, false];
  let [camX, camY, lead, zoom, shift, shake] = [8, 0, 0, 2.4, 0, 0];
  /** Seconds of star power left, and of the streak behind a spring jump. */
  let [power, zip, spark] = [0, 0, 0];
  let [held, clock] = [false, 0];
  /** Where they last stood safely, how many times they've fallen from there, and where the last fall was. */
  let safeOn: Solid | null = null;
  let drops = { from: null as Solid | null, n: 0, x: 0 };
  let lift: { from: [number, number]; to: [number, number]; t: number; secs: number } | null = null;
  let shot: { b: Block; live: Live; i: number; t: number; from: THREE.Vector3 } | null = null;

  const st = studio(canvas, frame);
  const sky = backdrop(st, world, course.end);
  const fx = bits(st.scene, 220);
  st.scene.add(terrain(course, world), me.root);
  const aura = halo("#FFE45C", 3.1);
  aura.visible = false;
  let [hot, ember] = [false, 0];
  const puff = cloud();
  const tip = halo("#FFFFFF", 3.4);
  tip.visible = false;
  st.scene.add(aura, puff, tip);

  /* Things to stand on */
  const solids: Solid[] = course.boxes.map((b) => ({ b, x: b.x, dx: 0, on: b.kind !== "plank" && b.kind !== "spring", thin: b.kind !== "ground" && b.kind !== "door" }));
  for (const s of solids) {
    if (s.b.kind === "pad" || s.b.kind === "ride" || s.b.kind === "plank" || s.b.kind === "crumble") st.scene.add((s.view = slab(s.b, world)));
    if (s.b.kind === "plank") s.view!.scale.setScalar(0.001);
  }
  const springs = solids
    .filter((s) => s.b.kind === "spring")
    .map((s) => {
      const view = spring(s.b);
      st.scene.add(view.root);
      return { b: s.b, view, t: 0 };
    });
  const crumbles = solids.filter((s) => s.b.kind === "crumble").map((s) => ({ s, t: 0, gone: 0 }));

  /** Puts up the three answers for a question, in place of the ones before: blocks in the air, or crates on grumps. */
  function deal(live: Live) {
    for (const b of live.blocks) {
      st.scene.remove(b.view.mesh);
      b.view.drop();
      if (b.walker) st.scene.remove(b.walker.root);
    }
    const stomp = live.g.how === "stomp" || (live.g.how === "mix" && live.round % 2 === 1);
    live.blocks = live.asks[live.round].picks.map((value, n) => {
      const view = answerBlock(value, n);
      const size = stomp ? 0.7 : 1;
      const walker = stomp ? grump(world) : undefined;
      const [x, y] = [live.g.x + BLOCK.at[n], live.g.y + (stomp ? 0.82 : BLOCK.up)];
      view.mesh.position.set(x, y + (view.tall * size) / 2, 0);
      view.mesh.scale.setScalar(0.001);
      st.scene.add(view.mesh);
      if (walker) {
        walker.root.position.set(x, live.g.y, 0);
        st.scene.add(walker.root);
      }
      return { x, y, value, dead: false, bump: 0, thrown: false, view, size, tall: view.tall * size, half: view.half * size, walker };
    });
  }
  const gates: Live[] = course.gates.map((g, i) => {
    const mine = solids.filter((s) => s.b.gate === i);
    const ask = o.asks[i];
    const live: Live = { g, asks: "asks" in ask ? ask.asks : [], solved: false, missed: false, round: 0, swap: 0, planks: [], blocks: [], stones: [], pops: [], items: [], popped: 0 };
    if (ask.type === "stones") {
      live.stones = mine.map((s) => {
        const view = stone(s.b, ask.stones.values[s.b.slot!], world);
        st.scene.add((s.view = view.mesh));
        return { s, fake: ask.stones.fake[s.b.slot!], lit: false, sink: 0, view };
      });
    } else if (ask.type === "door") {
      const view = door(mine[0].b, world);
      st.scene.add(view.root);
      live.door = { s: mine[0], view, open: 0 };
    } else if (ask.type === "pops") {
      live.planks = mine.map((s) => ({ s, pop: -1 }));
      live.items = ask.pops.items;
      live.pops = ask.pops.slots.map((text, k) => {
        const view = bubble(text);
        const [x, y] = [g.x + POP.first + k * POP.pitch, g.y + (k % 2 ? POP.high : POP.low)];
        view.mesh.position.set(x, y, 0.3);
        st.scene.add(view.mesh);
        return { x, y, text, half: view.half, mesh: view.mesh, got: 0, cool: 0 };
      });
    } else {
      live.planks = mine.map((s) => ({ s, pop: -1 }));
      deal(live);
      if (ask.type === "boss") {
        live.king = king(world);
        live.king.root.rotation.y = -0.45;
        st.scene.add(live.king.root);
      }
    }
    return live;
  });

  const stars = course.stars.map(([x, y], i) => {
    const mesh = star();
    mesh.position.set(x, y, 0);
    mesh.rotation.y = i;
    st.scene.add(mesh);
    return { x, y, mesh, got: 0, pulled: false };
  });
  const found = course.letters.map(() => false);
  const letters = course.letters.map(([x, y], i) => {
    const mesh = letter(word[i]);
    const light = halo("#C9A0FF", 2.1);
    light.material.opacity = 0.5;
    mesh.position.set(x, y, 0);
    light.position.set(x, y, -0.4);
    st.scene.add(mesh, light);
    return { x, y, mesh, light, got: 0 };
  });
  const grumps = course.grumps.map((g, i) => {
    const view = grump(world);
    st.scene.add(view.root);
    return { ...g, x: g.from + (g.to - g.from) * (0.3 + 0.4 * (i % 2)), dir: i % 2 ? 1 : -1, view, dead: false };
  });
  const ship = rocket(course.goal);
  const beam = halo("#FFE38A", 7);
  beam.position.set(course.goal[0], course.goal[1] + 2.2, -1.6);
  const prize = cell();
  const prizeAt = new THREE.Vector3(course.goal[0] - 1.9, course.goal[1] + 1.35, 0.25);
  prize.root.position.copy(prizeAt);
  st.scene.add(ship.root, beam, prize.root);

  const dust = (n = 6) => fx.burst(n, [hx, hy + 0.08, 0.3], ["#FFFFFF", "#F1E9DC"], { speed: 1.6, up: 0.6, pull: 2, size: 0.1, life: 0.45, flat: true });
  const party = (at: [number, number, number], n = 26) => !o.calm && fx.burst(n, at, ["#FFC93A", "#FF5A4F", "#2E86FF", "#3DFF8B", "#FFFFFF"], { speed: 5, up: 4.5, pull: 11, size: 0.1, life: 1.1 });
  const jolt = (much: number) => void (o.calm || (shake = Math.max(shake, much)));

  /** Star power: stars fly to you and grumps can't hurt you, for a little while. */
  function charge() {
    if (power <= 0) hooks.onPower(true);
    power = POWER;
    sfx.sale();
    fx.burst(20, [hx, hy + 0.6, 0.3], ["#FFE45C", "#FFFFFF", "#FFC93A"], { speed: 4, up: 2, pull: 2, size: 0.09, life: 0.7 });
  }
  function solve(i: number) {
    const live = gates[i];
    if (live.solved) return;
    live.solved = true;
    cheer = 1.2;
    hooks.onSolved(i);
  }
  /** They picked this answer: by bumping a block from below, or by landing on a grump's crate. */
  function bump(live: Live, i: number, b: Block) {
    b.bump = 0.001;
    if (b.walker) [hy, vy, jumps, ground] = [b.y + b.tall, 9.2, 1, null];
    else vy = -2.5;
    if (b.dead || live.solved || live.swap > 0 || shot) return void sfx.tick();
    if (b.value === live.asks[live.round].answer) {
      sfx.right();
      b.view.right();
      b.walker?.flat();
      party([b.x, b.y + b.tall / 2, 0.8]);
      jolt(0.22);
      // The rest are out of it. Grumps that are left run out of puff.
      live.blocks.forEach((other) => other !== b && ((other.dead = true), other.walker?.flat()));
      hooks.onAnswer(i, live.round, !live.missed);
      if (!live.missed) charge();
      if (live.king) {
        // The right block flies at the King.
        b.thrown = true;
        shot = { b, live, i, t: 0, from: b.view.mesh.position.clone() };
      } else {
        live.planks.forEach((p, k) => (p.pop = -0.08 * k - 0.15));
        solve(i);
      }
    } else {
      sfx.wrong();
      b.dead = true;
      b.view.wrong();
      b.walker?.flat();
      live.missed = true;
      live.king?.laugh();
      hooks.onMiss(i);
    }
  }

  /* One small step of moving */
  function tick(h: number, dir: number, part: number) {
    const go = stun > 0 || win ? 0 : dir;
    const pull = (ground ? 58 : 36) * h;
    vx += THREE.MathUtils.clamp(go * MOVE.run - vx, -pull, pull);
    if (go) face = go;
    buffer -= h;
    coyote -= h;
    if (ground) [coyote, jumps] = [0.11, 0];
    if (buffer > 0 && !win && stun <= 0) {
      if (coyote > 0) {
        [vy, coyote, buffer, jumps, ground] = [MOVE.jump, 0, 0, 1, null];
        sfx.hop();
        dust(5);
      } else if (jumps < 2) {
        [vy, buffer, jumps] = [MOVE.again, 0, 2];
        sfx.hop();
        fx.burst(8, [hx, hy + 0.1, 0.2], me.colors, { speed: 2.2, up: -0.5, pull: 3, size: 0.07, life: 0.4, flat: true });
      }
    }
    vy = Math.max(-24, vy - MOVE.gravity * h);
    if (ground) hx += ground.dx * part;

    // Sideways, stopping at walls.
    let nx = hx + vx * h;
    for (const s of solids) {
      if (!s.on || s.thin) continue;
      const top = s.b.y;
      if (hy >= top - 0.1 || hy + MOVE.tall <= top - s.b.h) continue;
      if (nx + MOVE.half > s.x && nx - MOVE.half < s.x + s.b.w) {
        nx = hx <= s.x + s.b.w / 2 ? s.x - MOVE.half : s.x + s.b.w + MOVE.half;
        vx = 0;
      }
    }
    hx = THREE.MathUtils.clamp(nx, 0.5, course.end - 0.5);

    // Up into a block: the one closest overhead.
    if (vy > 0) {
      const head = hy + MOVE.tall;
      let best = 9;
      let hit: { live: Live; i: number; b: Block } | undefined;
      for (let i = 0; i < gates.length; i++)
        for (const b of gates[i].blocks) {
          const off = Math.abs(hx - b.x);
          if (b.bump <= 0 && !b.thrown && !b.walker && off < b.half + MOVE.half - 0.12 && head >= b.y - 0.05 && head <= b.y + 0.7 && off < best) [best, hit] = [off, { live: gates[i], i, b }];
        }
      if (hit) bump(hit.live, hit.i, hit.b);
    }
    // Down onto a grump's crate.
    if (vy < 0)
      for (let i = 0; i < gates.length; i++)
        for (const b of gates[i].blocks) {
          const top = b.y + b.tall;
          if (!b.walker || b.thrown || b.bump > 0 || !b.view.mesh.visible || Math.abs(hx - b.x) > b.half + 0.22 || hy < top - 0.15 || hy + vy * h > top) continue;
          return bump(gates[i], i, b);
        }

    // Down onto whatever is underneath.
    const ny = hy + vy * h;
    let under: Solid | null = null;
    if (vy <= 0)
      for (const s of solids) {
        if (!s.on || s.b.kind === "door") continue;
        const top = s.b.y;
        if (hx > s.x - MOVE.half + 0.1 && hx < s.x + s.b.w + MOVE.half - 0.1 && hy >= top - 0.13 && ny <= top && (!under || top > under.b.y)) under = s;
      }
    if (under) {
      if (!ground && air > 0.12) {
        me.land();
        dust();
        if (air > 0.95) jolt(0.12);
      }
      [hy, vy, ground] = [under.b.y, 0, under];
    } else [hy, ground] = [ny, null];
  }

  /** Where a cloud can carry them from the place they keep falling: the next ground, unless a gate they haven't solved is in the way. */
  function rideTo(): [number, number] | null {
    const next = solids.filter((s) => s.b.kind === "ground" && s.x > drops.x - 0.5 && s.x > safe[0]).sort((a, b) => a.x - b.x)[0];
    if (!next || gates.some((g) => !g.solved && g.g.x < next.x + 0.5 && g.g.to > safe[0])) return null;
    return [next.x + 1.3, next.b.y];
  }

  function frame(dt: number) {
    if (!ready) {
      ready = true;
      hooks.onReady();
    }
    if (held) return;
    const t = (clock += dt);
    // Rides slide back and forth.
    for (const s of solids)
      if (s.b.slide) {
        const x = s.b.x + s.b.slide * (0.5 - 0.5 * Math.cos(t * 0.85 + s.b.x));
        [s.dx, s.x] = [x - s.x, x];
        s.view!.position.x = x + s.b.w / 2;
      }
    const dir = Math.sign(keys.arrows()[0] + (touch.right ? 1 : 0) - (touch.left ? 1 : 0));
    const steps = Math.max(1, Math.ceil(dt / 0.012));
    if (going && !lift && wet <= 0 && win < 0.45) for (let i = 0; i < steps; i++) tick(dt / steps, dir, 1 / steps);
    // Riding the cloud over the hard part.
    puff.visible = !!lift;
    if (lift) {
      const k = (lift.t = Math.min(1, lift.t + dt / lift.secs));
      const e = k * k * (3 - 2 * k);
      [hx, hy, vx, vy, ground, face] = [lift.from[0] + (lift.to[0] - lift.from[0]) * e, lift.from[1] + (lift.to[1] - lift.from[1]) * e + 0.5 + Math.sin(k * Math.PI) * 2.4, 0, 0, null, 1];
      puff.position.set(hx, hy - 0.22 + Math.sin(t * 6) * 0.04, 0);
      if (k >= 1) {
        fx.burst(14, [hx, hy, 0.3], ["#FFFFFF", "#E8F4FF"], { speed: 2.4, up: 1, pull: 2, size: 0.14, life: 0.6 });
        lift = null;
      }
    }
    air = ground ? 0 : air + dt;
    idle = dir || !ground ? 0 : idle + dt;
    stun -= dt;
    dizzy -= dt;
    cheer -= dt;

    // A safe place to come back to.
    if (ground?.b.kind === "ground" && hx > ground.x + 0.8 && hx < ground.x + ground.b.w - 0.8 && !grumps.some((g) => !g.dead && Math.abs(g.x - hx) < 2)) [safe, safeOn] = [[hx, hy], ground];

    /* Springs and paths that crumble */
    for (const sp of springs) {
      if (going && ground && !win && Math.abs(hy - sp.b.y) < 0.01 && Math.abs(hx - sp.b.x - sp.b.w / 2) < 0.62) {
        [vy, ground, jumps, coyote, zip, sp.t] = [SPRING, null, 1, 0, 0.95, 0.001];
        sfx.hop();
        sfx.note(880);
        dust(10);
        jolt(0.14);
      }
      if (sp.t) {
        sp.t += dt;
        sp.view.press(Math.exp(-sp.t * 6) * Math.cos(sp.t * 24) * 0.9);
        if (sp.t > 0.9) {
          sp.view.press(0);
          sp.t = 0;
        }
      }
    }
    for (const c of crumbles) {
      const v = c.s.view!, mid = c.s.b.x + c.s.b.w / 2;
      if (c.gone) {
        c.gone += dt;
        v.position.y -= dt * (3 + c.gone * 10);
        v.rotation.z += dt * 1.4;
        // It comes back, so nobody gets stuck.
        if (c.gone > 2.8) {
          [c.gone, c.t, c.s.on] = [0, 0, true];
          v.position.set(mid, c.s.b.y, 0);
          v.rotation.z = 0;
          v.scale.setScalar(0.001);
        }
        continue;
      }
      v.scale.setScalar(ease(v.scale.x, 1, 10, dt));
      if (!c.t && ground !== c.s) continue;
      if (!c.t) sfx.tick();
      c.t += dt;
      v.position.set(mid + (o.calm ? 0 : Math.sin(t * 55) * 0.04), c.s.b.y - c.t * 0.1, 0);
      if (c.t > 0.8) {
        [c.s.on, c.gone] = [false, 0.001];
        if (ground === c.s) ground = null;
        sfx.off();
        fx.burst(9, [mid, c.s.b.y - 0.2, 0.6], [look.crumble, "#FFFFFF"], { speed: 2, up: 1, pull: 9, size: 0.12, life: 0.7 });
      }
    }

    /* Gates */
    gates.forEach((live, i) => {
      for (const b of live.blocks) {
        if (b.thrown) {
          b.walker?.pose(dt, t + b.x, 0);
          continue;
        }
        if (b.bump > 0) b.bump = b.bump > 0.32 ? 0 : b.bump + dt;
        const hop = b.bump > 0 ? Math.sin((b.bump / 0.32) * Math.PI) * (b.walker ? -0.16 : 0.35) : 0;
        const m = b.view.mesh;
        const over = live.solved || live.swap > 0 || shot?.live === live;
        m.position.y = b.y + b.tall / 2 + hop + (b.walker ? Math.abs(Math.sin(t * 9 + b.x)) * 0.05 : Math.sin(t * 1.7 + b.x) * 0.06);
        m.rotation.y = Math.sin(t * 0.9 + b.x) * 0.13;
        // A wrong crate goes with its grump. A wrong block stays, smaller, so they can see what's left.
        m.scale.setScalar(ease(m.scale.x, (b.walker ? (b.dead || over ? 0.001 : 1) : over && b.dead ? 0.001 : b.dead ? 0.8 : 1) * b.size, b.walker && b.dead ? 5 : 8, dt));
        m.visible = m.scale.x > 0.01;
        b.walker?.pose(dt, t + b.x, 0);
      }
      // Bubbles: touch them in order.
      for (const p of live.pops) {
        if (p.got) {
          if (!p.mesh.visible) continue;
          p.got += dt;
          p.mesh.scale.setScalar(1 + p.got * 3);
          (p.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p.got * 4);
          p.mesh.visible = p.got < 0.25;
          continue;
        }
        p.cool -= dt;
        p.mesh.position.set(p.x + (p.cool > 0.5 && !o.calm ? Math.sin(t * 50) * 0.08 : 0), p.y + Math.sin(t * 1.9 + p.x) * 0.09, 0.3);
        if (live.solved) {
          p.got = 0.001;
          continue;
        }
        if (!going || wet > 0 || p.cool > 0 || Math.abs(hx - p.x) > p.half * 0.8 + 0.1 || Math.abs(hy + 0.55 - p.y) > 0.8) continue;
        if (p.text !== live.items[live.popped]) {
          // Only a jump up into it is a pick. Brushing one on the way down is not.
          if (vy <= 1) continue;
          p.cool = 0.9;
          live.missed = true;
          sfx.wrong();
          hooks.onMiss(i);
          continue;
        }
        p.got = 0.001;
        sfx.note(523 * 2 ** ([0, 2, 4, 7, 9, 12][live.popped] / 12));
        fx.burst(12, [p.x, p.y, 0.5], ["#9BE7FF", "#FFFFFF", "#5CC4FF"], { speed: 3, up: 1.5, pull: 4, size: 0.08, life: 0.5 });
        hooks.onPop(i, ++live.popped);
        if (live.popped < live.items.length) continue;
        sfx.right();
        party([hx, hy + 1.4, 0.6], 22);
        hooks.onAnswer(i, 0, !live.missed);
        if (!live.missed) charge();
        live.planks.forEach((pl, n) => (pl.pop = -0.08 * n - 0.15));
        solve(i);
      }
      if (live.king && !live.king.beaten()) live.king.root.position.set(live.g.x + 3.3 + Math.sin(t * 0.8) * 1.5, live.g.y + 4.7 + Math.sin(t * 2.1) * 0.25, -0.3);
      live.king?.pose(dt, t);
      if (live.swap > 0 && (live.swap -= dt) <= 0) {
        deal(live);
        if (active === i) hooks.onGate(i, live.round);
      }
      for (const p of live.planks) {
        if (p.pop === -1 || p.pop >= 1) continue;
        const was = p.pop;
        p.pop = Math.min(1, p.pop + dt * 3.2);
        if (was < 0 && p.pop >= 0) {
          p.s.on = true;
          sfx.tick();
          fx.burst(4, [p.s.x + 1, p.s.b.y, 1.2], ["#FFFFFF", look.door[1]], { speed: 2, up: 2, size: 0.07, life: 0.5 });
        }
        const k = Math.max(0, p.pop);
        p.s.view!.scale.setScalar(Math.max(0.001, 1 + Math.sin(k * Math.PI) * 0.18 - (1 - k) * (1 - k)));
      }
      for (const s of live.stones) {
        if (ground === s.s && !live.solved) {
          if (s.fake && !s.sink) {
            s.sink = 0.001;
            live.missed = true;
            sfx.wrong();
            hooks.onMiss(i);
          } else if (!s.fake && !s.lit) {
            s.lit = true;
            s.view.right();
            sfx.note(520 + live.stones.filter((x) => x.lit).length * 70);
            fx.burst(8, [s.s.x + 0.65, s.s.b.y + 0.1, 0.9], ["#3DFF8B", "#FFFFFF"], { speed: 2.4, up: 2.5, size: 0.07, life: 0.5 });
            [safe, safeOn] = [[s.s.x + s.s.b.w / 2, s.s.b.y], s.s];
          }
        }
        if (live.solved && s.fake && !s.sink) s.sink = 0.001;
        if (s.sink) {
          s.sink += dt;
          const m = s.view.mesh;
          m.rotation.z = Math.sin(s.sink * 40) * 0.07 * Math.max(0, 1 - s.sink * 2.5);
          if (s.sink > 0.32) {
            s.s.on = false;
            m.position.y -= dt * (2 + s.sink * 9);
            if (m.position.y < POOL - 2) m.visible = false;
          }
        }
      }
      if (live.g.type === "stones" && !live.solved && ground?.b.kind === "ground" && hx > live.g.to) {
        sfx.right();
        party([hx, hy + 1.2, 0.6], 18);
        hooks.onAnswer(i, 0, !live.missed);
        if (!live.missed) charge();
        solve(i);
      }
      const d = live.door;
      if (d && d.open > 0 && d.open < 1) {
        d.open = Math.min(1, d.open + dt / 1.15);
        const k = d.open * d.open * (3 - 2 * d.open);
        d.view.slab.position.set(o.calm ? 0 : Math.sin(t * 70) * 0.035 * (1 - d.open), -5.9 * k, 0);
        if (d.open > 0.55) d.s.on = false;
        if (Math.random() < 0.5) fx.burst(2, [d.s.x + Math.random() * 1.4, live.g.y + 0.1, 2.2], ["#FFFFFF", "#E8E2D8"], { speed: 1.6, up: 1.2, pull: 2, size: 0.11, life: 0.5, flat: true });
      }
      if (d) d.view.sign.position.y = 7.75 + Math.sin(t * 2) * 0.08;
    });
    // A block on its way to the King.
    if (shot) {
      const { b, live, i } = shot;
      const k = (shot.t = Math.min(1, shot.t + dt / 0.42));
      const to = live.king!.root.position;
      b.view.mesh.position.set(shot.from.x + (to.x - shot.from.x) * k, shot.from.y + (to.y + 1 - shot.from.y) * k + Math.sin(k * Math.PI) * 1.6, 0);
      b.view.mesh.rotation.z -= dt * 15;
      fx.burst(1, [b.view.mesh.position.x, b.view.mesh.position.y, 0.2], ["#3DFF8B", "#FFFFFF"], { speed: 0.6, up: 0, pull: 0, size: 0.1, life: 0.35 });
      if (k >= 1) {
        shot = null;
        b.view.mesh.visible = false;
        b.dead = true;
        live.king!.hit();
        sfx.snap();
        jolt(0.5);
        party([to.x, to.y + 1, 0.6], 30);
        if (++live.round < live.asks.length) [live.missed, live.swap] = [false, 1.5];
        else {
          live.round = live.asks.length - 1;
          live.king!.out();
          sfx.down();
          live.planks.forEach((p, n) => (p.pop = -0.08 * n - 0.5));
          solve(i);
        }
      }
    }
    tip.visible = false;
    for (const live of gates) {
      const next = live.shown && !live.solved ? live.pops.find((p) => !p.got && p.text === live.items[live.popped]) : null;
      if (next) {
        tip.visible = true;
        tip.position.set(next.x, next.y, -0.6);
        tip.material.opacity = 0.65 + Math.sin(t * 7) * 0.3;
      }
    }
    for (const live of gates)
      for (const b of live.blocks)
        if (b.shown && !b.dead && !b.thrown && !live.solved && live.swap <= 0) {
          tip.visible = true;
          tip.position.set(b.x, b.view.mesh.position.y, -1);
          tip.material.opacity = 0.65 + Math.sin(t * 7) * 0.3;
        }
    const k = gates.findIndex((g) => !g.solved);
    const at = k < 0 ? null : gates[k].g;
    const wide = at && (at.type === "blocks" || at.type === "words" || at.type === "boss");
    const near = going && at && hx < at.to + 1 && hx > at.x - (at.type === "pops" ? 17 : wide ? 11.8 : at.type === "stones" ? 5 : 4.6) ? k : null;
    if (near !== active) hooks.onGate((active = near), near === null ? 0 : gates[near].round);

    /* Star power */
    if (power > 0) {
      power -= dt;
      if (power <= 0) hooks.onPower(false);
      if ((spark -= dt) < 0) {
        spark = 0.05;
        fx.burst(1, [hx - face * 0.2, hy + 0.2 + Math.random() * 0.7, 0.2], ["#FFE45C", "#FFFFFF", "#FFC93A"], { speed: 0.8, up: 0.6, pull: 1, size: 0.09, life: 0.5 });
      }
    }
    if (hot && !win && wet <= 0 && (ember -= dt) < 0) {
      ember = 0.07;
      fx.burst(1, [hx - face * 0.25, hy + 0.1 + Math.random() * 0.5, 0.25], ["#FF8A3D", "#FFD23F", "#FF5C8A"], { speed: 0.7, up: 0.9, pull: 0.6, size: 0.1, life: 0.55 });
    }
    aura.visible = power > 0 && wet <= 0 && !win && (power > 2 || Math.sin(t * 22) > 0);
    aura.position.set(hx, hy + 0.55, -0.5);
    aura.material.opacity = 0.6 + Math.sin(t * 9) * 0.15;
    if (zip > 0) {
      zip -= dt;
      if (!ground) fx.burst(1, [hx, hy + 0.3, 0.1], me.colors, { speed: 0.5, up: 0, pull: 0, size: 0.13, life: 0.4 });
    }

    /* Stars, letters and grumps */
    comboTime -= dt;
    for (const s of stars) {
      if (s.got) {
        s.got += dt;
        s.mesh.position.y += dt * 3;
        s.mesh.rotation.y += dt * 18;
        s.mesh.scale.setScalar(Math.max(0.001, 1 - s.got * 3));
        if (s.got > 0.34) s.mesh.visible = false;
        continue;
      }
      if (!s.mesh.visible) continue;
      s.mesh.rotation.y += dt * 2.2;
      // With star power, stars fly to you.
      if (power > 0 && wet <= 0 && Math.hypot(hx - s.x, hy + 0.55 - s.y) < 3.7) s.pulled = true;
      if (s.pulled) [s.x, s.y] = [ease(s.x, hx, 9, dt), ease(s.y, hy + 0.55, 9, dt)];
      s.mesh.position.set(s.x, s.y + (s.pulled ? 0 : Math.sin(t * 2.4 + s.x) * 0.07), 0);
      if (Math.abs(hx - s.x) < 0.66 && Math.abs(hy + 0.55 - s.y) < 0.85) {
        s.got = 0.001;
        combo = comboTime > 0 ? Math.min(12, combo + 1) : 0;
        comboTime = 1.1;
        sfx.note(660 * 2 ** (combo / 12));
        fx.burst(7, [s.x, s.y, 0.3], ["#FFC93A", "#FFF3B0", "#FFFFFF"], { speed: 2.6, up: 1.5, pull: 5, size: 0.06, life: 0.45 });
        hooks.onStars(++got);
      }
    }
    letters.forEach((l, i) => {
      if (l.got) {
        if (!l.mesh.visible) return;
        l.got += dt;
        l.mesh.position.y += dt * 4;
        l.mesh.rotation.y += dt * 20;
        l.mesh.scale.setScalar(Math.max(0.001, 1 - l.got * 2.4));
        l.mesh.visible = l.got < 0.42;
        return;
      }
      l.mesh.rotation.y = Math.sin(t * 1.6 + i) * 0.7;
      l.mesh.position.y = l.y + Math.sin(t * 2 + l.x) * 0.1;
      l.light.material.opacity = 0.42 + Math.sin(t * 3 + i) * 0.14;
      if (Math.abs(hx - l.x) > 0.72 || Math.abs(hy + 0.55 - l.y) > 0.95 || wet > 0) return;
      l.got = 0.001;
      l.light.visible = false;
      found[i] = true;
      sfx.note(523 * 2 ** ([0, 4, 7, 12, 16, 19, 24][found.filter(Boolean).length - 1] / 12));
      fx.burst(14, [l.x, l.y, 0.3], ["#C9A0FF", "#FFD23F", "#FFFFFF"], { speed: 3, up: 2, pull: 5, size: 0.08, life: 0.6 });
      hooks.onLetters([...found]);
      // The whole word: star power.
      if (found.every(Boolean)) {
        party([hx, hy + 1.3, 0.6], 34);
        cheer = 1.2;
        charge();
      }
    });
    for (const g of grumps) {
      g.view.pose(dt, t, g.dir);
      if (g.dead) continue;
      g.x += g.dir * 1.25 * dt;
      if (g.x > g.to) g.dir = -1;
      if (g.x < g.from) g.dir = 1;
      g.view.root.position.set(g.x, g.y, 0.1);
      if (Math.abs(hx - g.x) > 0.74 || hy > g.y + 0.8 || hy + MOVE.tall < g.y || win || wet > 0 || lift) continue;
      const stomp = vy < -0.5 && hy > g.y + 0.28;
      if (stomp || power > 0) {
        if (stomp) [vy, jumps, ground] = [9.6, 1, null];
        g.dead = true;
        g.view.flat();
        bops++;
        sfx.snap();
        party([g.x, g.y + 0.5, 0.4], 14);
      } else if (stun <= -0.25) {
        [vx, vy, stun, dizzy, ground] = [(hx < g.x ? -1 : 1) * 7.5, 6.5, 0.32, 0.7, null];
        sfx.slip();
        jolt(0.25);
      }
    }

    /* Falling in, and coming back */
    if (wet > 0) {
      wet -= dt;
      if (wet <= 0) {
        [hx, hy, vx, vy, ground] = [safe[0], safe[1] + 2.6, 0, 0, null];
        me.root.visible = true;
        // Two falls in the same place: nobody should be stuck on a jump.
        const to = drops.n >= 2 ? rideTo() : null;
        if (to) {
          lift = { from: [safe[0], safe[1]], to, t: 0, secs: Math.max(1.3, (to[0] - safe[0]) / 6.5) };
          drops.n = 0;
          hooks.onRide();
        }
        fx.burst(12, [hx, hy + 0.5, 0.2], me.colors, { speed: 2.5, up: 1, pull: 3, size: 0.09, life: 0.5 });
      }
    } else if (hy < POOL - 0.3) {
      wet = 0.55;
      drops = { from: safeOn, n: drops.from === safeOn ? drops.n + 1 : 1, x: hx };
      me.root.visible = false;
      sfx.splash();
      fx.burst(18, [hx, POOL + 0.1, 0.4], [look.liquid.color, "#FFFFFF", look.liquid.glow ?? look.liquid.color], { speed: 2.6, up: 5, pull: 12, size: 0.11, life: 0.8 });
    }

    /* The star cell and the rocket */
    beam.material.opacity = win ? 0 : 0.55 + Math.sin(t * 3) * 0.2;
    prize.core.rotation.y += dt * 2.4;
    prize.ring.rotation.set(Math.sin(t * 1.3) * 0.9, t * 1.8, 0);
    if (!win) prize.root.position.y = prizeAt.y + Math.sin(t * 2.2) * 0.14;
    if (!win && ground && hx > prizeAt.x - 0.5 && gates.every((g) => g.solved)) {
      win = 0.001;
      sfx.sale();
      party([prizeAt.x, prizeAt.y, 0.6], 30);
    }
    if (win) {
      const was = win;
      win += dt;
      // The cell goes into the rocket, then so do you.
      prize.root.position.lerp(new THREE.Vector3(course.goal[0], course.goal[1] + 2.4, -0.6), Math.min(1, dt * 5));
      prize.root.scale.setScalar(Math.max(0.001, 1 - Math.max(0, win - 0.25) * 2.2));
      if (win < 0.7) {
        const k2 = win / 0.7;
        me.root.position.set(ease(hx, course.goal[0], 6, dt), hy + Math.sin(k2 * Math.PI) * 1.6 + k2 * 1.5, -0.9 * k2);
        me.root.scale.setScalar(1 - k2 * 0.75);
      } else me.root.visible = false;
      if (was < 0.7 && win >= 0.7) sfx.door();
      if (win > 0.7 && win < 1.3) ship.ship.position.x = o.calm ? 0 : Math.sin(t * 60) * 0.03;
      if (win >= 1.3) {
        if (was < 1.3) {
          sfx.win();
          jolt(0.4);
        }
        ship.flame.visible = true;
        ship.flame.scale.set(1, 1 + Math.sin(t * 40) * 0.25, 1);
        ship.ship.position.y += (win - 1.3) * 14 * dt;
        fx.burst(3, [course.goal[0] + (Math.random() - 0.5) * 0.5, course.goal[1] + 0.5 + ship.ship.position.y, -0.9], ["#FFFFFF", "#FFE9C2", "#FFB020"], { speed: 2.5, up: -2, pull: -1, size: 0.2, life: 0.9, flat: true });
      }
      if (was < 3.2 && win >= 3.2) hooks.onWin(got, bops);
    }

    /* The hero and the camera */
    if (!win) {
      me.root.position.set(hx, hy, 0);
      me.root.rotation.y = ease(me.root.rotation.y, face * (idle > 1.6 ? 0.3 : 1.08), 12, dt);
    }
    me.pose({ dt, t, run: Math.min(1, Math.abs(vx) / MOVE.run), vy, ground: !!ground, cheer, dizzy });
    const live = active === null ? null : gates[active].g;
    const boss = live?.type === "boss";
    const blocky = live && live.type !== "door" && live.type !== "stones";
    zoom = ease(zoom, !going ? 2.4 : live ? (live.type === "door" ? 0.5 : boss ? 6.5 : 3.2) : 0, 2.5, dt);
    shift = ease(shift, live ? (boss ? THREE.MathUtils.clamp(live.x - 1.2 - hx - lead, -4, 10) : blocky ? Math.min(3.5, Math.max(0, live.x - 4 - hx)) * 0.5 + 1 : live.type === "stones" ? 3 : 1) : going ? 0 : 3, 2.5, dt);
    lead = ease(lead, face * 1.5, 1.8, dt);
    shake = Math.max(0, shake - dt * 2.4);
    const far = st.back(1.3);
    camX = ease(camX, THREE.MathUtils.clamp(hx + lead + shift, 5, course.end - 5), 5, dt);
    if (wet <= 0) camY = ease(camY, ground ? hy : Math.max(Math.min(camY, hy), hy - 2.6), ground ? 4 : 6, dt);
    const rise = (win > 1.3 ? Math.min(6, ship.ship.position.y * 0.35) : 0) + (boss ? 0.5 : 0);
    const [jx, jy] = [(Math.random() - 0.5) * shake * 0.6, (Math.random() - 0.5) * shake * 0.6];
    st.camera.position.set(camX + jx, camY + 3 + zoom * 0.3 + rise + jy, (13.5 + zoom) * far);
    st.camera.lookAt(camX + jx, camY + 1.7 + zoom * 0.26 + rise + jy, 0);
    sky(dt, t, camX, camY);
    fx.step(dt);
  }

  return {
    stop: () => {
      keys.stop();
      st.stop();
    },
    go: () => void ([going, buffer] = [true, 0]),
    pause: (on) => void ([held, buffer] = [on, 0]),
    rest: (on) => st.rest(on),
    reveal: (i) => {
      const live = gates[i];
      if (!live || live.solved) return;
      live.missed = true;
      live.shown = true;
      for (const b of live.blocks) b.shown = b.value === live.asks[live.round]?.answer;
      for (const s of live.stones) if (s.fake) s.view.dull();
    },
    hot: (on) => void (hot = on),
    hold: (way, on) => void (touch[way] = on),
    jump: () => void (buffer = 0.14),
    open: (i) => {
      const d = gates[i]?.door;
      if (!d || d.open) return;
      d.open = 0.001;
      d.view.unlock();
      sfx.door();
      party([d.s.x + 0.7, gates[i].g.y + 3, 2.8]);
      solve(i);
    },
    stars: stars.length,
  };
}

/** The three heroes side by side, to pick from. */
export function lobby(canvas: HTMLCanvasElement, hooks: { onReady: () => void; onSpots: (across: number[]) => void }) {
  const cast = HEROES.map((h, i) => {
    const p = hero(h.id);
    p.root.position.set((i - 1) * 2.3, 0.3, 0);
    return { id: h.id as HeroId, p, y: 0, vy: 0, cheer: 0 };
  });
  let picked: HeroId | null = null;
  let [ready, shape] = [false, 0];
  const v = new THREE.Vector3();
  const st = studio(canvas, (dt, t) => {
    const half = Math.tan((st.camera.fov * Math.PI) / 360);
    const D = Math.max(7.6 / 2 / (half * st.camera.aspect), 3.5 / 2 / half);
    st.camera.position.set(0, 1.5 + D * 0.1, D);
    st.camera.lookAt(0, 0.95, 0);
    if (shape !== st.camera.aspect) {
      shape = st.camera.aspect;
      st.camera.updateMatrixWorld();
      hooks.onSpots(cast.map((c) => (v.set(c.p.root.position.x, 0, 0).project(st.camera).x + 1) / 2));
    }
    for (const c of cast) {
      const mine = picked === c.id;
      c.cheer -= dt;
      c.vy -= 26 * dt;
      c.y = Math.max(0, c.y + c.vy * dt);
      if (c.y === 0) {
        if (c.vy < -2) c.p.land();
        c.vy = mine && c.cheer > -0.2 ? 7.5 : 0;
      }
      c.p.root.position.y = 0.3 + c.y;
      c.p.root.rotation.y = ease(c.p.root.rotation.y, mine ? Math.sin(t * 2.4) * 0.5 : (picked ? 0 : Math.sin(t * 0.9 + c.p.root.position.x) * 0.3) - c.p.root.position.x * 0.09, 6, dt);
      c.p.root.scale.setScalar(ease(c.p.root.scale.x, mine ? 1.18 : picked ? 0.9 : 1, 8, dt));
      c.p.pose({ dt, t: t + c.p.root.position.x, run: 0, vy: c.vy, ground: c.y === 0, cheer: mine ? 1 : 0, dizzy: 0 });
    }
    if (!ready) {
      ready = true;
      hooks.onReady();
    }
  });
  st.scene.background = painted(8, 128, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "#3A63D8");
    g.addColorStop(1, "#1B2F6D");
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
  });
  const sun = new THREE.DirectionalLight("#FFFFFF", 1.9);
  sun.position.set(-3, 8, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 5, bottom: -2, near: 1, far: 30 });
  sun.shadow.radius = 4;
  st.scene.add(new THREE.HemisphereLight("#DCE8FF", "#4A5BC4", 0.95), sun);
  cast.forEach((c, i) => {
    const stand = part(new THREE.CylinderGeometry(0.85, 0.98, 0.3, 48), toy(["#2E7BFF", "#3CC85E", "#8A5CFF"][i], { roughness: 0.3 }), [c.p.root.position.x, 0.15, 0]);
    stand.receiveShadow = true;
    const light = halo(["#5CF2FF", "#FFF1A8", "#B5F03A"][i], 4.6);
    light.position.set(c.p.root.position.x, 1.1, -1.2);
    light.material.opacity = 0.5;
    st.scene.add(c.p.root, stand, light);
  });
  return {
    stop: st.stop,
    pick: (id: HeroId | null) => {
      picked = id;
      const c = cast.find((x) => x.id === id);
      if (c) [c.vy, c.cheer] = [8.5, 0.9];
    },
  };
}
