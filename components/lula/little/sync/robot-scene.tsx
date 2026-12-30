"use client";

// The robot on its stand. Swap a part and the new one drops in; run the code and
// it does each step in order. Models: Franchise/launch_2027/keep_it_cool/art_02/robot.py.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { softDot } from "@/components/lula/planet/planet";
import { Model, useParts } from "./lands";
import { ease, frame, ToyCanvas, type StageProps } from "./toy-kit";

export type Move = "spin" | "jump" | "wave" | "dance";
/** Seconds each step of the code takes. */
export const BEAT = 1.15;
const { damp } = THREE.MathUtils;

function Bot({ on, code, run, still }: { on: number[]; code: Move[]; run: number; still: boolean }) {
  const parts = useParts("robot");
  const body = useRef<THREE.Group>(null);
  const bits = useRef<(THREE.Group | null)[]>([]);
  const arms = useRef<(THREE.Group | null)[]>([]);
  const head = useRef<THREE.Group>(null);
  const flash = useRef<THREE.Sprite>(null);
  const flame = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true }), []);
  const was = useRef({ on, pop: [9, 9, 9], run, t: 99 });
  useFrame(({ clock, camera, size }, dt) => {
    frame(camera, size, 2.7, 2.75, 0.98);
    const step = Math.min(dt, 0.05);
    const t = still ? 0 : clock.elapsedTime;
    const w = was.current;
    on.forEach((v, i) => v !== w.on[i] && (w.pop[i] = 0));
    w.on = on;
    if (run !== w.run) Object.assign(w, { run, t: 0 });
    w.t += step;
    const at = Math.floor(w.t / BEAT);
    const move = run > 0 && !still ? code[at] : undefined;
    const k = (w.t % BEAT) / BEAT;
    const hill = Math.sin(k * Math.PI);
    const b = body.current!;
    const floats = on[2] === 2;
    b.rotation.y = move === "spin" ? ease(k) * Math.PI * 2 : damp(b.rotation.y % (Math.PI * 2), still ? 0 : Math.sin(t * 0.6) * 0.3, 6, step);
    b.position.y = (floats ? 0.14 + Math.sin(t * 2.2) * 0.03 : 0) + (move === "jump" ? Math.sin(Math.min(1, Math.max(0, (k - 0.15) / 0.7)) * Math.PI) * 0.42 : 0);
    const squash = move === "jump" ? (k < 0.15 ? Math.sin((k / 0.15) * Math.PI) * 0.1 : k > 0.85 ? Math.sin(((k - 0.85) / 0.15) * Math.PI) * 0.12 : -0.05) : Math.sin(t * 2) * 0.006;
    b.scale.set(1 + squash * 0.6, 1 - squash, 1 + squash * 0.6);
    b.rotation.z = move === "dance" ? Math.sin(k * Math.PI * 4) * 0.2 : damp(b.rotation.z, 0, 9, step);
    b.position.x = move === "dance" ? Math.sin(k * Math.PI * 4) * 0.12 : damp(b.position.x, 0, 9, step);
    head.current!.rotation.z = move === "dance" ? -Math.sin(k * Math.PI * 4) * 0.35 : Math.sin(t * 0.9) * 0.05;
    head.current!.rotation.y = Math.sin(t * 0.7 + 1) * 0.22;
    arms.current.forEach((a, i) => {
      if (!a) return;
      const up = move === "wave" && i === 1 ? hill * 2.5 + Math.sin(k * Math.PI * 7) * 0.4 * hill : move === "jump" ? hill * 1.4 : move === "dance" ? 0.7 + Math.sin(k * Math.PI * 4 + i * Math.PI) * 0.7 : move === "spin" ? hill * 0.9 : 0.06 + Math.sin(t * 2 + i) * 0.05;
      a.rotation.z = damp(a.rotation.z, up, 16, step);
    });
    let hit = 0;
    bits.current.forEach((g, i) => {
      if (!g) return;
      const p = (w.pop[i] += step);
      const x = Math.min(1, p / 0.45);
      const drop = still ? 0 : (1 - x) ** 2;
      g.scale.setScalar(still ? 1 : 1 + Math.sin(x * Math.PI) * 0.2 - drop * 0.4);
      g.userData.lift = drop * (i === 2 ? -0.3 : 0.5);
      if (p < 0.5) hit = Math.max(hit, Math.sin((p / 0.5) * Math.PI));
      g.position.y = [1.24, 0.54, 0.48][i] + g.userData.lift;
    });
    flash.current!.material.opacity = 0.25 + hit * 0.5;
  });
  const [h, b, f] = on;
  return (
    <>
      <hemisphereLight args={["#ffffff", "#ffc98a", 1]} />
      <directionalLight position={[-2, 4, 4]} intensity={1.7} color="#fff1d6" />
      <Model parts={parts.stand} />
      <sprite ref={flash} position={[0, 0.95, -0.9]} scale={3.4}>
        <spriteMaterial map={softDot()} color="#fff3c9" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <group ref={body}>
        <group ref={(o) => void (bits.current[0] = o)}>
          <group ref={head}>
            <Model parts={parts[`h${h}`]} />
          </group>
        </group>
        <group ref={(o) => void (bits.current[1] = o)}>
          <Model parts={parts[`b${b}`]} />
          {[-1, 1].map((s, i) => (
            <group key={s} position={[s * 0.34, 0.52, 0]} scale={[s, 1, 1]}>
              <group ref={(o) => void (arms.current[i] = o)}>
                <Model parts={parts[`a${b}`]} />
              </group>
            </group>
          ))}
        </group>
        <group ref={(o) => void (bits.current[2] = o)}>
          <Model parts={parts[`f${f}`]} glow={flame} />
        </group>
      </group>
    </>
  );
}

export default function RobotScene({ awake, onReady, ...props }: { on: number[]; code: Move[]; run: number } & StageProps) {
  return (
    <ToyCanvas awake={awake} onReady={onReady}>
      <Bot {...props} />
    </ToyCanvas>
  );
}
