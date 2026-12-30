"use client";

// The computer at the end of the Full Sync page. Parts nobody has found yet are
// ghosts. Found ones float in color. With all ten, they fly in and snap together
// one at a time, in the order a technician would do it, and then it turns on.
// The models come from Franchise/launch_2027/keep_it_cool/art_02/pc.py.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PC_PARTS } from "@/lib/lula/little/full-sync";
import { sync } from "@/lib/lula/little/sync-state";
import { say } from "@/lib/lula/little/say";
import { sfx } from "@/lib/lula/sound";
import { softDot } from "@/components/lula/planet/planet";
import { Model, useParts } from "./lands";

const { clamp, damp, smootherstep } = THREE.MathUtils;
/** Seconds before the first part moves, between parts, for one part, and until it turns on. */
const WAIT = 0.7;
const GAP = 0.55;
const FLY = 0.7;
const ON = WAIT + GAP * PC_PARTS.length + FLY + 0.35;
/** The middle of the finished computer. */
const MID = 0.7;

/** What's on the screen `t` seconds after it turns on. */
function draw(c: CanvasRenderingContext2D, t: number, font: string) {
  const [w, h] = [c.canvas.width, c.canvas.height];
  if (t <= 0) {
    c.fillStyle = "#0b1533";
    return c.fillRect(0, 0, w, h);
  }
  const g = c.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, "#1f56d8");
  g.addColorStop(1, "#1cc3cf");
  c.fillStyle = g;
  c.fillRect(0, 0, w, h);
  c.textAlign = "center";
  c.fillStyle = "#fffdf5";
  if (t < 1.6) {
    c.font = `700 44px ${font}`;
    c.fillText("Starting up", w / 2, h * 0.45);
    c.fillStyle = "#ffffff44";
    c.beginPath();
    c.roundRect(w * 0.2, h * 0.58, w * 0.6, 26, 13);
    c.fill();
    c.fillStyle = "#ffc94f";
    c.beginPath();
    c.roundRect(w * 0.2, h * 0.58, Math.max(26, w * 0.6 * (t / 1.6)), 26, 13);
    c.fill();
    return;
  }
  c.font = `700 74px ${font}`;
  c.fillText("You built me!", w / 2, h * 0.82);
  c.lineCap = "round";
  c.lineWidth = 20;
  c.strokeStyle = "#fffdf5";
  c.beginPath();
  c.arc(w / 2, h * 0.36, 58, 0.25, Math.PI - 0.25);
  c.stroke();
  for (const s of [-1, 1]) {
    c.beginPath();
    c.ellipse(w / 2 + s * 62, h * 0.25, 17, 24, 0, 0, 7);
    c.fill();
  }
}

export function PcBuild({ found, show, still }: { found: number[]; show: number; still: boolean }) {
  const parts = useParts("pc");
  const all = useRef<THREE.Group>(null);
  const each = useRef<(THREE.Group | null)[]>([]);
  const flash = useRef<(THREE.Sprite | null)[]>([]);
  const blades = useRef<THREE.Group>(null);
  const run = useRef({ show: -1, t: -1, landed: 0, on: false, pop: PC_PARTS.map(() => 0), power: 0, drawn: -2 });
  const made = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 768;
    canvas.height = 450;
    const pen = canvas.getContext("2d")!;
    const font = `${getComputedStyle(document.querySelector(".lula")!).getPropertyValue("--font-pop") || "Arial"}, sans-serif`;
    draw(pen, 0, font);
    const view = new THREE.CanvasTexture(canvas);
    return {
      pen,
      font,
      view,
      ghost: new THREE.MeshBasicMaterial({ color: "#9dbcff", transparent: true, opacity: 0.1, depthWrite: false }),
      glow: new THREE.MeshBasicMaterial({ vertexColors: true, color: "#555c78" }),
      homes: PC_PARTS.map(({ id }) => {
        const box = new THREE.Box3();
        for (const [, g] of parts[id]) {
          g.computeBoundingBox();
          box.union(g.boundingBox!);
        }
        const mid = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());
        return { mid, small: 0.46 / Math.max(size.x, size.y) };
      }),
    };
  }, [parts]);
  const kit = useRef(made);
  const place = useRef(new THREE.Vector3());
  const full = found.length === PC_PARTS.length;
  useFrame(({ clock, size }, dt) => {
    const r = run.current;
    const m = kit.current;
    const step = Math.min(dt, 0.05);
    const t = still ? 0 : clock.elapsedTime;
    if (!full || r.show !== show) Object.assign(r, { t: -1, landed: 0, on: false, show });
    // It waits until somebody can see it.
    if (full && r.t < 0 && Math.abs(all.current!.getWorldPosition(place.current).y) < size.height * 0.42) r.t = still ? 99 : 0;
    if (r.t >= 0) r.t += step;
    const landed = r.t < 0 ? 0 : clamp(Math.floor((r.t - WAIT - FLY) / GAP) + 1, 0, PC_PARTS.length);
    if (landed > r.landed) {
      r.landed = landed;
      if (!still) sfx.tick();
    }
    if (r.t > ON && !r.on) {
      r.on = true;
      sync.set({ built: true });
      sfx.win();
      say("You built a computer! It works!");
    }
    r.power = still ? Number(r.on) : damp(r.power, r.on ? 1 : 0, 4, step);
    m.glow.color.setRGB(0.3 + r.power * 0.75, 0.33 + r.power * 0.72, 0.45 + r.power * 0.6);
    const age = r.on ? r.t - ON : -1;
    if (age < 0 ? r.drawn !== -1 : r.drawn < 2) {
      draw(m.pen, still && r.on ? 9 : age, m.font);
      m.view.needsUpdate = true;
      r.drawn = age < 0 ? -1 : still ? 9 : age;
    }
    PC_PARTS.forEach((_, i) => {
      const g = each.current[i];
      if (!g) return;
      const { mid, small } = m.homes[i];
      const has = found.includes(i);
      r.pop[i] = has ? (still ? 1 : Math.min(1, r.pop[i] + step / 0.5)) : 0;
      const k = r.t < 0 ? 0 : smootherstep((r.t - WAIT - i * GAP) / FLY, 0, 1);
      const fx = MID + ((i % 5) - 2) * 0.62;
      const fy = (i < 5 ? 0.42 : -0.32) + Math.sin(t * 1.1 + i * 1.7) * 0.035;
      const arc = Math.sin(k * Math.PI) * 0.75;
      g.position.set(fx + (mid.x - fx) * k, fy + (mid.y - fy) * k + arc * 0.25, 0.25 + (mid.z - 0.25) * k + arc);
      const pop = has ? 1 + Math.sin(r.pop[i] * Math.PI) * 0.45 : 0.85;
      g.scale.setScalar((small + (1 - small) * k) * (k ? 1 : pop));
      g.rotation.y = (1 - k) * (0.35 + Math.sin(t * 0.6 + i) * 0.5 + (1 - ease(r.pop[i])) * 5 * Number(has));
      const f = flash.current[i];
      const since = r.t - WAIT - FLY - i * GAP;
      if (f) f.material.opacity = r.t >= 0 && since > -0.05 && since < 0.45 ? 1 - Math.abs(since) / 0.45 : 0;
    });
    if (blades.current && !still) blades.current.rotation.z -= step * r.power * 14;
  });
  return (
    <group ref={all}>
      <group position={[-MID, 0, 0]}>
        {PC_PARTS.map(({ id }, i) => {
          const { mid } = made.homes[i];
          const has = found.includes(i);
          return (
            <group key={id} ref={(o) => void (each.current[i] = o)}>
              <group position={[-mid.x, -mid.y, -mid.z]}>
                <Model parts={parts[id]} glow={made.glow} every={has ? undefined : made.ghost} />
                {id === "cooler" && (
                  <group ref={blades} position={[-0.14, 0.25, 0.016]}>
                    <Model parts={parts.blades} glow={made.glow} every={has ? undefined : made.ghost} />
                  </group>
                )}
                {id === "screen" && has && (
                  <mesh position={[1.28, 0.1, -0.004]}>
                    <planeGeometry args={[1.17, 0.67]} />
                    <meshBasicMaterial map={made.view} />
                  </mesh>
                )}
              </group>
              <sprite ref={(o) => void (flash.current[i] = o)} scale={1.5}>
                <spriteMaterial map={softDot()} color="#ffe9a8" transparent opacity={0} depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} />
              </sprite>
            </group>
          );
        })}
      </group>
    </group>
  );
}
const ease = (x: number) => smootherstep(x, 0, 1);
