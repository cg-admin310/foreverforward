"use client";

// Mango, and the robots it goes to find. Mango never talks: the eye does it all.
// Models: Franchise/launch_2027/keep_it_cool/art_02/rescue.py and robot.py.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CALLS } from "@/lib/lula/little/rescue";
import { Model, useParts } from "@/components/lula/little/sync/lands";

const { damp } = THREE.MathUtils;
export type Mood = "ok" | "happy" | "dizzy" | "sad";
const LIT = new THREE.MeshBasicMaterial({ color: "#45f3f0" });
const SPARK = new THREE.MeshBasicMaterial({ color: "#ffffff" });

/** An eye squeezed up by a smile: round on top, pushed in from below. */
const GRIN = (() => {
  const s = new THREE.Shape();
  s.absarc(0, 0, 0.155, 0, Math.PI, false);
  s.quadraticCurveTo(-0.14, -0.045, -0.115, -0.02);
  s.quadraticCurveTo(0, 0.105, 0.115, -0.02);
  s.quadraticCurveTo(0.14, -0.045, 0.155, 0);
  return new THREE.ShapeGeometry(s, 24);
})();

/** One across, facing the front. */
export function Mango({ mood, still }: { mood: React.RefObject<Mood>; still: boolean }) {
  const kit = useParts("rescue");
  const eye = useRef<THREE.Group>(null);
  const ring = useRef<THREE.Group>(null);
  const smile = useRef<THREE.Group>(null);
  const cross = useRef<THREE.Group>(null);
  const brow = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    const t = still ? 1 : clock.elapsedTime;
    const m = mood.current;
    const step = Math.min(dt, 0.05);
    ring.current!.visible = m === "ok" || m === "sad";
    smile.current!.visible = m === "happy";
    cross.current!.visible = m === "dizzy";
    // It looks around, and blinks every few seconds.
    const e = eye.current!;
    e.position.x = damp(e.position.x, m === "ok" ? Math.sin(t * 0.8) * 0.07 : 0, 6, step);
    e.position.y = damp(e.position.y, m === "sad" ? -0.05 : 0.01 + Math.sin(t * 0.5) * 0.02, 6, step);
    ring.current!.scale.y = m === "sad" ? 0.7 : t % 4.3 > 4.15 ? 0.1 : 1;
    cross.current!.rotation.z = still ? 0 : t * 5;
    const b = brow.current!;
    b.visible = m === "ok" || m === "sad";
    b.rotation.z = damp(b.rotation.z, m === "sad" ? 0.25 : 0, 8, step);
  });
  return (
    <>
      <Model parts={kit.mango} />
      <group ref={eye} position={[0, 0.01, 0.535]}>
        <group ref={ring}>
          <mesh material={LIT}>
            <torusGeometry args={[0.108, 0.021, 10, 40]} />
          </mesh>
          <mesh material={SPARK} position={[0.045, 0.045, 0.004]}>
            <circleGeometry args={[0.022, 20]} />
          </mesh>
        </group>
        <group ref={smile} position={[0, -0.05, 0]}>
          <mesh material={LIT} geometry={GRIN} />
          <mesh material={SPARK} position={[0.055, 0.105, 0.004]}>
            <circleGeometry args={[0.024, 20]} />
          </mesh>
        </group>
        <group ref={cross}>
          {[0.8, -0.8].map((a) => (
            <mesh key={a} material={LIT} rotation={[0, 0, a]}>
              <boxGeometry args={[0.25, 0.042, 0.02]} />
            </mesh>
          ))}
        </group>
        <group ref={brow}>
          <mesh material={LIT} position={[0, 0.005, 0]} rotation={[0, 0, Math.PI / 2 - 0.5]}>
            <torusGeometry args={[0.178, 0.011, 8, 24, 1]} />
          </mesh>
        </group>
      </group>
    </>
  );
}

const SHADE = new THREE.MeshBasicMaterial({ color: "#16224f" });
/** One of the lost robots. `cheer` runs from 0, just waving, to 1, overjoyed. */
export function LostBot({ who, cheer, still, shadow = false }: { who: number; cheer?: React.RefObject<number>; still: boolean; /** Not found yet. */ shadow?: boolean }) {
  const looks = useParts("robot");
  const kit = useParts("rescue");
  const every = shadow ? SHADE : undefined;
  const [h, b] = [who % 3, (who + Math.floor(who / 3)) % 3];
  const head = useRef<THREE.Group>(null);
  const arms = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    if (shadow) return;
    const t = (still ? 0 : clock.elapsedTime) + who * 1.3;
    const c = cheer?.current ?? 0;
    head.current!.rotation.set(0, Math.sin(t * 0.9) * 0.4 * (1 - c), Math.sin(t * (2 + c * 7)) * (0.06 + c * 0.2));
    arms.current.forEach((a, i) => a && (a.rotation.z = c > 0.3 || i === 0 ? 2.1 + Math.sin(t * (6 + c * 5) + i) * 0.45 : 0.1));
  });
  return (
    <group position={[0, 0.28, 0]}>
      <Model parts={kit.seat} every={every} />
      <Model parts={looks[`b${b}`]} every={every} />
      {[-1, 1].map((x, i) => (
        <group key={x} position={[x * 0.34, 0.52, 0]} scale={[x, 1, 1]}>
          <group ref={(o) => void (arms.current[i] = o)}>
            <Model parts={looks[`a${b}`]} every={every} />
          </group>
        </group>
      ))}
      <group ref={head} position={[0, 0.7, 0]}>
        <Model parts={looks[`h${h}`]} every={every} />
      </group>
    </group>
  );
}
export const whoIs = (id: string) => CALLS.findIndex((c) => c.id === id);
export const useMood = (m: Mood = "ok") => {
  const first = useMemo(() => m, [m]);
  return useRef<Mood>(first);
};
