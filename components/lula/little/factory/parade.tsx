"use client";

// Every robot a kid has built, standing in a row in the workshop.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Robot } from "@/lib/lula/little/factory";
import { Model, useParts } from "@/components/lula/little/sync/lands";
import { frame, ToyCanvas, type StageProps } from "@/components/lula/little/sync/toy-kit";
import { Bot, newPose } from "./bot";
import { Floor } from "./stage";

const APART = 1.35;

function One({ robot, i, of, still }: { robot: Robot; i: number; of: number; still: boolean }) {
  const pose = useRef(newPose());
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + i * 1.7;
    // They take turns showing off.
    const mine = !still && t % (3.4 * Math.max(2, of)) < 3.4;
    pose.current.joy = THREE.MathUtils.damp(pose.current.joy, mine ? 1 : 0, 5, 0.016);
    g.current!.rotation.y = 0.45 + (still ? 0 : Math.sin(t * 0.5) * 0.3);
  });
  return (
    <group ref={g} position={[(i - (of - 1) / 2) * APART, 0, 0]}>
      <Bot robot={robot} pose={pose} still={still} />
    </group>
  );
}
function Shop() {
  const kit = useParts("factory");
  return (
    <group position={[0, 0.1, -0.7]}>
      <Model parts={kit.shop} />
    </group>
  );
}
function Aim({ of }: { of: number }) {
  useFrame(({ camera, size }) => frame(camera, size, of * APART + 0.2, 1.95, 0.72, 0.1));
  return null;
}
export default function Parade({ bots, awake, still, onReady }: { bots: Robot[] } & StageProps) {
  return (
    <ToyCanvas awake={awake} onReady={onReady}>
      <hemisphereLight args={["#ffffff", "#e8a25c", 0.55]} />
      <directionalLight position={[-2.5, 4, 4.5]} intensity={1.15} color="#fff1d6" />
      <Aim of={bots.length} />
      <Shop />
      <Floor />
      {bots.map((b, i) => (
        <One key={`${b.name}-${i}`} robot={b} i={i} of={bots.length} still={still} />
      ))}
    </ToyCanvas>
  );
}
