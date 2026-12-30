"use client";

import { Canvas } from "@react-three/fiber";
import type { Points } from "@/lib/lula/buckets";
import type { StageProps } from "@/components/lula/stage-box";
import { Planet } from "./planet";

export default function PlanetStage({ points, credits, health, turn, still, awake }: StageProps & { points: Points; credits: number; health: number }) {
  return (
    <Canvas flat dpr={[1, 1.75]} frameloop={!awake ? "never" : still ? "demand" : "always"} camera={{ fov: 30, near: 0.1, far: 30, position: [0, 0.35, 7.4] }} aria-hidden>
      <ambientLight intensity={1.35} />
      <directionalLight position={[3, 5, 4]} intensity={2.3} />
      <directionalLight position={[-5, 1, -2]} intensity={1.4} color="#8FA8FF" />
      <Planet points={points} credits={credits} health={health} turn={turn} still={still} />
    </Canvas>
  );
}
