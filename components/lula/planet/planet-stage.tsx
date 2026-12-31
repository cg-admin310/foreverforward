"use client";

import { useEffect } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import type { Points } from "@/lib/lula/buckets";
import type { StageProps } from "@/components/lula/stage-box";
import { Shine } from "@/components/lula/little/sync/lands";
import { Planet } from "./planet";

/** A narrow box backs the camera up, so the sides always fit. */
function Aim() {
  const { camera, size } = useThree();
  useEffect(() => {
    camera.position.set(0, 0.35, 5.2 * Math.max(1, (0.98 * size.height) / size.width));
  }, [camera, size]);
  return null;
}

export default function PlanetStage({ points, credits, health, turn, still, awake, owned, bots, found, store, days, club, cases, weather, sky, pokes }: StageProps & { weather?: string[]; sky?: string; points: Points; credits: number; health: number; owned?: string[]; bots?: string[]; found?: string[]; store?: string; days?: number; club?: string; cases?: number; pokes?: number }) {
  return (
    <Canvas flat dpr={[1, 1.75]} frameloop={!awake ? "never" : still ? "demand" : "always"} camera={{ fov: 30, near: 0.1, far: 30, position: [0, 0.35, 7.4] }} aria-hidden>
      <Aim />
      {/* The robots are painted metal and need something to reflect. */}
      {(!!bots?.length || !!found?.length || !!store || !!club || !!weather?.length) && <Shine soft={0.22} />}
      <hemisphereLight args={["#dcefff", "#ff9d3d", 1.5]} />
      <directionalLight position={[3, 5, 4]} intensity={2.6} color="#fff1d6" />
      <directionalLight position={[-5, 1, -3]} intensity={1.6} color="#7fc4ff" />
      <Planet points={points} credits={credits} health={health} turn={turn} still={still} owned={owned} bots={bots} found={found} store={store} days={days} club={club} cases={cases} weather={weather} sky={sky} pokes={pokes} />
    </Canvas>
  );
}
