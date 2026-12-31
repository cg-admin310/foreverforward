"use client";

// All ten robots in two rows. The ones still lost are only shadows.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CALLS } from "@/lib/lula/little/rescue";
import { frame, ToyCanvas, type StageProps } from "@/components/lula/little/sync/toy-kit";
import { LostBot, Mango, type Mood } from "./cast";

function Scene({ found, still }: { found: string[]; still: boolean }) {
  const me = useRef<THREE.Group>(null);
  const mood = useRef<Mood>("ok");
  useFrame(({ camera, size, clock }) => {
    const t = still ? 0 : clock.elapsedTime;
    const wide = size.width / size.height > 2;
    frame(camera, size, wide ? 10.4 : 5.5, wide ? 2.75 : 4.1, wide ? 1.06 : 1.72, 0.16);
    const g = me.current!;
    // Back and forth over their heads, turning to look where it's going.
    const a = t * 0.45;
    g.position.set(Math.sin(a) * (wide ? 3.6 : 1.7), (wide ? 1.72 : 2.75) + Math.sin(t * 1.9) * 0.06, 0.4);
    g.rotation.set(0, Math.cos(a) * 0.55, -Math.cos(a) * 0.12);
    mood.current = found.length && t % 9 > 7 ? "happy" : "ok";
    row.current.forEach((o, i) => {
      if (!o) return;
      const back = i > 4;
      o.position.set(wide ? (i - 4.5) * 1.02 : ((i % 5) - 2) * 1.04, wide ? 0 : back ? 0 : 1.12, wide ? 0 : back ? 0.4 : -0.5);
    });
  });
  const row = useRef<(THREE.Group | null)[]>([]);
  return (
    <>
      <hemisphereLight args={["#ffffff", "#6d86d6", 0.7]} />
      <directionalLight position={[-3, 5, 5]} intensity={1.3} color="#fff1d6" />
      <group ref={me} scale={0.82}>
        <Mango mood={mood} still={still} />
      </group>
      {CALLS.map((c, i) => (
        <group key={c.id} scale={0.72} ref={(o) => void (row.current[i] = o)}>
          <LostBot who={i} shadow={!found.includes(c.id)} still={still} />
        </group>
      ))}
    </>
  );
}
export default function Lineup({ found, still, awake, onReady }: { found: string[] } & StageProps) {
  return (
    <ToyCanvas awake={awake} onReady={onReady}>
      <Scene found={found} still={still} />
    </ToyCanvas>
  );
}
