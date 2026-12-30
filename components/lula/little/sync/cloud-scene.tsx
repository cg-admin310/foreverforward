"use client";

// A tablet, and three data centers far away. Whatever you save gets copied to all
// three. Models: Franchise/launch_2027/keep_it_cool/art_02/cloud.py.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { Model, useParts } from "./lands";
import { ease, frame, perUnit, pin, ToyCanvas, type StageProps } from "./toy-kit";

const { damp, clamp } = THREE.MathUtils;
export const THINGS = ["photo", "song", "story"] as const;
const DCS: [number, number, number][] = [[-1.42, 1.55, -0.3], [0, 1.86, -0.5], [1.42, 1.55, -0.3]];
const slot = (i: number): [number, number, number] => [(i - 1) * 0.42, 0.02, 0.1];
export interface CloudProps {
  /** Which things have copies up there. */
  up: number[];
  step: "save" | "spill" | "back";
  /** Which data center the copies came back from. */
  from: number | null;
  spotsRef: React.RefObject<(HTMLElement | null)[]>;
}

function Scene({ up, step, from, spotsRef, still }: CloudProps & { still: boolean }) {
  const parts = useParts("cloud");
  const dcs = useRef<(THREE.Group | null)[]>([]);
  const copies = useRef<(THREE.Group | null)[]>([]);
  const mine = useRef<(THREE.Group | null)[]>([]);
  const cup = useRef<THREE.Group>(null);
  const tab = useRef<THREE.Group>(null);
  const juice = useRef<THREE.Mesh<THREE.CircleGeometry, THREE.MeshBasicMaterial>>(null);
  const kit = useMemo(() => DCS.map(() => new THREE.MeshBasicMaterial({ vertexColors: true })), []);
  const lights = useRef(kit);
  const go = useRef({ up: THINGS.map(() => 0), spill: 0, back: 0 });
  useFrame(({ clock, camera, size }, dt) => {
    frame(camera, size, 4.5, 3.7, 0.98, 0.05);
    const s = Math.min(dt, 0.05);
    const t = still ? 0 : clock.elapsedTime;
    const g = go.current;
    const move = (v: number, want: number, secs: number) => (still ? want : clamp(v + clamp(want - v, -s / 0.2, s / secs), 0, 1));
    THINGS.forEach((_, i) => (g.up[i] = move(g.up[i], up.includes(i) ? 1 : 0, 1.1)));
    g.spill = move(g.spill, step === "spill" ? 1 : 0, 0.9);
    g.back = move(g.back, step === "back" ? 1 : 0, 1.2);
    DCS.forEach(([x, y, z], i) => {
      const d = dcs.current[i];
      if (!d) return;
      d.position.set(x, y + Math.sin(t * 0.9 + i * 2) * 0.04, z);
      // The one on the left goes down when the juice spills, so it takes a copy to save the day.
      const down = i === 0 && step !== "save";
      const v = (d.userData.v = damp(d.userData.v ?? 1, down ? 0.1 : 1, 5, s));
      const blink = still ? 1 : 0.86 + 0.14 * Math.sin(t * 5 + i);
      lights.current[i].color.setScalar(v * blink);
      pin(spotsRef.current[3 + i], [x, y + 0.1, z], camera, size, perUnit(camera, size) * 1.25);
      THINGS.forEach((__, k) => {
        const c = copies.current[i * 3 + k];
        if (!c) return;
        const p = ease(clamp(g.up[k] * 1.5 - i * 0.18, 0, 1));
        const a = slot(k);
        const b = [x + (k - 1) * 0.27, y - 0.34 + d.position.y - y, z + 0.42];
        const home = step === "back" && i === from ? ease(clamp(g.back * 1.5 - k * 0.2, 0, 1)) : 0;
        const q = p * (1 - home);
        c.visible = p > 0.01 && !(home > 0.98) && !(down && v < 0.5);
        c.position.set(a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + Math.sin(q * Math.PI) * 0.3, a[2] + (b[2] - a[2]) * q + 0.05);
        c.scale.setScalar(1.05 - q * 0.42);
        c.rotation.y = q > 0 && q < 1 ? q * Math.PI * 2 : 0;
      });
    });
    THINGS.forEach((_, i) => {
      const m = mine.current[i]!;
      const lost = g.spill > 0.45 || (step === "back" && g.back < 0.55 + i * 0.12);
      const want = lost ? 0 : 1;
      const v = (m.userData.v = damp(m.userData.v ?? 1, want, 10, s));
      m.scale.setScalar(Math.max(0.001, v * 1.05));
      m.position.set(...slot(i));
      m.position.y += up.includes(i) || still ? 0 : Math.sin(t * 2.4 + i) * 0.025;
      pin(spotsRef.current[i], slot(i), camera, size, perUnit(camera, size) * 0.42);
    });
    const e = ease(g.spill);
    const gone = step === "back";
    cup.current!.position.set(1.12 - e * 0.22, -0.32 + Math.sin(e * Math.PI) * 0.3, 0.35);
    cup.current!.rotation.z = e * 1.75;
    cup.current!.visible = !gone;
    tab.current!.rotation.z = e * -0.07;
    juice.current!.material.opacity = e * 0.92;
    juice.current!.scale.setScalar(0.2 + e * 0.8);
  });
  return (
    <>
      <hemisphereLight args={["#ffffff", "#8fc4f0", 1.05]} />
      <directionalLight position={[-2, 4, 5]} intensity={1.5} color="#fff3dc" />
      {DCS.map((_, i) => (
        <group key={i} ref={(o) => void (dcs.current[i] = o)}>
          <Model parts={parts.dc} glow={kit[i]} />
        </group>
      ))}
      <group ref={tab}>
        <Model parts={parts.tablet} />
        <mesh ref={juice} position={[0.12, -0.03, 0.055]}>
          <circleGeometry args={[0.4, 40]} />
          <meshBasicMaterial color="#ff9d3d" transparent opacity={0} />
        </mesh>
        {THINGS.map((n, i) => (
          <group key={n} ref={(o) => void (mine.current[i] = o)}>
            <Model parts={parts[n]} />
          </group>
        ))}
      </group>
      {DCS.flatMap((_, i) =>
        THINGS.map((n, k) => (
          <group key={`${i}${n}`} ref={(o) => void (copies.current[i * 3 + k] = o)} visible={false}>
            <Model parts={parts[n]} />
          </group>
        ))
      )}
      <group ref={cup}>
        <Model parts={parts.cup} />
      </group>
    </>
  );
}

export default function CloudScene({ awake, onReady, ...props }: CloudProps & StageProps) {
  return (
    <ToyCanvas awake={awake} onReady={onReady}>
      <Scene {...props} />
    </ToyCanvas>
  );
}
