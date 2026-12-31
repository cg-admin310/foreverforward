"use client";

// Floor Drop: every tile falls a moment after somebody steps on it. Three floors, three bots. Be the last one up.

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { sfx } from "@/lib/lula/sound";
import { useCanDraw } from "../stage-box";
import { heldKeys, stage, stars, useStick } from "./stage3d";
import type { GameProps } from "./types";

const S = 0.62;
/** Each floor down is a little wider, so running off an edge lands you on the next one. */
const WIDE = [5, 6, 7];
const FLOORS = [0, -5, -10];
const COLORS = ["#19C3A6", "#FFC93C", "#FF6B4A"];
const BOTS = ["#B79CFF", "#FF8FC0", "#6F9BFF"];
const HOLD = 0.65;
const ROOT3 = Math.sqrt(3);

interface Tile {
  x: number;
  z: number;
  floor: number;
  /** 0 is solid, 1 is shaking, 2 is gone. */
  state: number;
  time: number;
}
interface Runner {
  body: THREE.Group;
  x: number;
  y: number;
  z: number;
  vx: number;
  vz: number;
  vy: number;
  face: number;
  ground: boolean;
  out: boolean;
  bot: boolean;
  think: number;
  dx: number;
  dz: number;
}

export default function FloorDrop({ onDone }: GameProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const jump = useRef(false);
  const { on, ring, vec: stick } = useStick();
  const [hud, setHud] = useState({ up: 4, floor: 1, secs: 0 });
  const done = useRef(onDone);
  useEffect(() => void (done.current = onDone));
  const can = useCanDraw();

  useEffect(() => {
    if (!can) return;
    const keys = heldKeys((k) => k === " " && (jump.current = true));
    const tiles: Tile[] = [];
    const where = new Map<string, number>();
    FLOORS.forEach((_, floor) => {
      const wide = WIDE[floor];
      for (let q = -wide; q <= wide; q++)
        for (let r = -wide; r <= wide; r++) {
          if (Math.abs(q + r) > wide) continue;
          where.set(`${floor},${q},${r}`, tiles.length);
          tiles.push({ x: S * ROOT3 * (q + r / 2), z: S * 1.5 * r, floor, state: 0, time: 0 });
        }
    });
    /** The tile under a spot on one floor, if there is still one. */
    const under = (floor: number, x: number, z: number) => {
      const fr = z / (S * 1.5);
      const fq = x / (S * ROOT3) - fr / 2;
      let [q, r] = [Math.round(fq), Math.round(fr)];
      const s = Math.round(-fq - fr);
      const [dq, dr, ds] = [Math.abs(q - fq), Math.abs(r - fr), Math.abs(s + fq + fr)];
      if (dq > dr && dq > ds) q = -r - s;
      else if (dr > ds) r = -q - s;
      const t = tiles[where.get(`${floor},${q},${r}`) ?? -1];
      return t && t.state < 2 ? t : null;
    };
    const [m, v, sc, q0, white, color] = [new THREE.Matrix4(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Color("#FFFFFF"), new THREE.Color()];
    const slab = new THREE.InstancedMesh(new THREE.CylinderGeometry(S * 0.95, S * 0.86, 0.4, 6), new THREE.MeshStandardMaterial({ roughness: 0.6, flatShading: true }), tiles.length);
    slab.frustumCulled = false;
    const draw = (t: Tile, i: number, drop = 0, shake = 0) => {
      slab.setMatrixAt(i, m.compose(v.set(t.x, FLOORS[t.floor] - 0.2 - drop + shake, t.z), q0, sc.setScalar(drop > 5 ? 0.0001 : 1)));
      slab.setColorAt(i, color.set(COLORS[t.floor]).lerp(white, t.state === 1 ? 0.55 : ((i * 7) % 5) * 0.035));
    };
    tiles.forEach((t, i) => draw(t, i));

    const runner = (i: number): Runner => {
      const body = new THREE.Group();
      const c = i ? BOTS[i - 1] : "#FFFFFF";
      const skin = new THREE.Mesh(new THREE.CapsuleGeometry(0.27, 0.34, 4, 12), new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }));
      skin.position.y = 0.44;
      body.add(skin);
      for (const ex of [-0.11, 0.11]) {
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: "#0F1E45" }));
        eye.position.set(ex, 0.62, 0.24);
        body.add(eye);
      }
      if (!i) {
        const mark = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.3, 4), new THREE.MeshBasicMaterial({ color: "#FFFFFF" }));
        mark.position.y = 1.35;
        mark.rotation.x = Math.PI;
        body.add(mark);
      }
      const a = (i / 4) * Math.PI * 2 + 0.6;
      return { body, x: Math.cos(a) * 2.6, y: 0, z: Math.sin(a) * 2.6, vx: 0, vz: 0, vy: 0, face: 0, ground: true, out: false, bot: i > 0, think: 0.05 * i, dx: 0, dz: 0 };
    };
    const all = [0, 1, 2, 3].map(runner);
    const me = all[0];
    let [secs, wait, tick, over, eyeY, start] = [0, 0, 0, false, 12, 1.2];
    const floorOf = (y: number) => (FLOORS.findIndex((f) => y >= f - 0.01) + FLOORS.length) % FLOORS.length;

    const st = stage(canvas.current!, { sky: "#141C3F", fog: [24, 60] }, (dt) => {
      const b = st.back(0.95);
      eyeY += (me.y - eyeY) * Math.min(1, dt * 3);
      st.camera.position.set(me.x * 0.8, eyeY + 8.5 * b, me.z * 0.8 + 6.5 * b);
      st.camera.lookAt(me.x * 0.8, eyeY, me.z * 0.8);
      if (start > 0) return void (start -= dt);
      if (!over) secs += dt;

      tiles.forEach((t, i) => {
        if (!t.state) return;
        t.time += dt;
        if (t.state === 1) {
          if (t.time >= HOLD) [t.state, t.time] = [2, 0];
          draw(t, i, 0, Math.sin(t.time * 60) * 0.03);
        } else if (t.time < 1.4) draw(t, i, t.time * t.time * 9);
      });
      slab.instanceMatrix.needsUpdate = true;
      if (slab.instanceColor) slab.instanceColor.needsUpdate = true;

      for (const r of all) {
        if (r.out) continue;
        if (r.bot) {
          r.think -= dt;
          if (r.think <= 0 && r.ground) {
            r.think = 0.18 + Math.random() * 0.14;
            const floor = floorOf(r.y);
            let best = -99;
            for (let k = 0; k < 12; k++) {
              const [ax, az] = [Math.cos((k / 12) * Math.PI * 2), Math.sin((k / 12) * Math.PI * 2)];
              let score = Math.random() * 0.5 + (ax * r.dx + az * r.dz) * 0.5;
              for (let far = 1; far <= 4; far++) {
                const t = under(floor, r.x + ax * far * 0.7, r.z + az * far * 0.7);
                if (!t) {
                  score -= far === 1 ? 4 : 1.2 / far;
                  if (far < 3) break;
                } else score += t.state ? 0.2 : 1 / far;
              }
              if (score > best) [best, r.dx, r.dz] = [score, ax, az];
            }
            // A gap right ahead and floor past it: hop over.
            if (!under(floor, r.x + r.dx * 0.8, r.z + r.dz * 0.8) && under(floor, r.x + r.dx * 2.1, r.z + r.dz * 2.1)) r.vy = 7.2;
          }
        } else {
          const [kx, kz] = keys.arrows();
          [r.dx, r.dz] = [kx + stick.current[0], kz + stick.current[1]];
          const far = Math.hypot(r.dx, r.dz);
          if (far > 1) [r.dx, r.dz] = [r.dx / far, r.dz / far];
          if (jump.current && r.ground) {
            r.vy = 7.2;
            sfx.hop();
          }
          jump.current = false;
        }
        const pace = r.bot ? 3.5 : 4.3;
        const grip = Math.min(1, dt * (r.ground ? 11 : 3));
        r.vx += (r.dx * pace - r.vx) * grip;
        r.vz += (r.dz * pace - r.vz) * grip;
        r.x += r.vx * dt;
        r.z += r.vz * dt;
        r.vy -= 21 * dt;
        let y = r.y + r.vy * dt;
        r.ground = false;
        if (r.vy <= 0)
          FLOORS.forEach((f, floor) => {
            if (r.ground || r.y < f - 0.001 || y > f) return;
            const t = under(floor, r.x, r.z);
            if (!t) return;
            [y, r.vy, r.ground] = [f, 0, true];
            // Nothing falls in the first second, so everybody gets a fair start.
            if (!t.state && secs > 1) t.state = 1;
          });
        r.y = y;
        if (r.y < FLOORS[FLOORS.length - 1] - 7) {
          r.out = true;
          r.body.visible = false;
          if (r.bot) sfx.snap();
          else sfx.down();
        }
        if (Math.hypot(r.vx, r.vz) > 0.4) r.face = Math.atan2(r.vx, r.vz);
        r.body.position.set(r.x, r.y, r.z);
        r.body.rotation.y = r.face;
      }
      // Runners can't stand inside each other. They shove.
      for (let i = 0; i < all.length; i++)
        for (let j = i + 1; j < all.length; j++) {
          const [a, c] = [all[i], all[j]];
          if (a.out || c.out || Math.abs(a.y - c.y) > 0.6) continue;
          const [ox, oz] = [c.x - a.x, c.z - a.z];
          const far = Math.hypot(ox, oz) || 0.001;
          if (far > 0.56) continue;
          const push = (0.56 - far) / 2 / far;
          [a.x, a.z, c.x, c.z] = [a.x - ox * push, a.z - oz * push, c.x + ox * push, c.z + oz * push];
        }

      const up = all.filter((r) => !r.out).length;
      if (!over && (me.out || up === 1)) {
        over = true;
        wait = 1;
      }
      if (over && wait > 0 && (wait -= dt) <= 0) {
        const beat = all.filter((r) => r.bot && r.out).length;
        const won = !me.out;
        done.current({ score: Math.round(secs * 10) + beat * 100 + (won ? 200 : 0), points: 0, big: won ? "Last one up!" : undefined, note: `${won ? "You outlasted all three bots" : `You outlasted ${beat} of 3 bots`} in ${Math.round(secs)} seconds.` });
      }
      tick += dt;
      if (tick > 0.2) {
        tick = 0;
        setHud({ up, floor: floorOf(me.y) + 1, secs: Math.floor(secs) });
      }
    });

    const sun = new THREE.DirectionalLight("#FFFFFF", 1.7);
    sun.position.set(-5, 14, 6);
    st.scene.add(stars(400), new THREE.HemisphereLight("#FFFFFF", "#24407F", 1.5), sun, slab, ...all.map((r) => r.body));
    all.forEach((r) => r.body.position.set(r.x, r.y, r.z));
    return () => {
      keys.stop();
      st.stop();
    };
  }, [can, stick]);

  if (can === false) return <p className="flex h-full min-h-60 items-center justify-center px-6 text-center text-lg font-semibold">This computer can&apos;t draw 3D. A phone or another computer will probably work.</p>;
  return (
    <div className="relative h-full min-h-[24rem] w-full touch-none select-none overflow-hidden [-webkit-touch-callout:none]" onContextMenu={(e) => e.preventDefault()} {...on}>
      <canvas ref={canvas} className="h-full w-full" role="img" aria-label="Four runners on a floor of six-sided tiles that fall away" />
      {ring}
      <p className="lula-shout pointer-events-none absolute left-4 top-3 text-4xl tabular-nums">{hud.secs}s</p>
      <p className="pointer-events-none absolute right-4 top-3 rounded-lg bg-[var(--deep)] px-3 py-1.5 text-lg font-bold tabular-nums">
        {hud.up} still up · Floor {hud.floor} of {FLOORS.length}
      </p>
      <p className="pointer-events-none absolute bottom-3 left-4 font-semibold text-white/80">
        <span className="[@media(pointer:coarse)]:hidden">Arrows move. Space jumps.</span>
        <span className="hidden [@media(pointer:coarse)]:inline">Drag to move.</span>
      </p>
      <button
        type="button"
        onPointerDown={(e) => {
          e.stopPropagation();
          jump.current = true;
        }}
        className="absolute bottom-3 right-3 flex h-20 w-24 touch-none items-center justify-center rounded-2xl bg-[var(--gold)] text-xl font-extrabold text-[var(--ink)] active:brightness-110 sm:h-24 sm:w-28"
      >
        Jump
      </button>
    </div>
  );
}
