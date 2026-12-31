"use client";

// Every kid's planet in one sky. One picture for all of them, so a phone only
// has to draw once.

import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { KidPlanet } from "@/lib/actions/lula-family";
import type { StageProps } from "@/components/lula/stage-box";
import { Shine } from "@/components/lula/little/sync/lands";
import { Planet } from "@/components/lula/planet/planet";
import { Space } from "@/components/lula/planet/planet-stage";

/** The same light a kid sees on their own planet page. */
const SUN: [number, number, number] = [3, 5, 4];
const FOV = 30;
/** Room for one planet, its moons and its glass. */
const WIDE = 2.95;
const TALL = 3.65;

/** Lines the planets up with the names laid over them: one cell each, left to right. */
function useCell(cols: number, rows: number) {
  const { width, height } = useThree((s) => s.size);
  const shape = width / cols / (height / rows);
  const h = Math.max(TALL, WIDE / shape);
  return { w: h * shape, h };
}
function Aim({ cols, rows }: { cols: number; rows: number }) {
  const camera = useThree((s) => s.camera);
  const { h } = useCell(cols, rows);
  useEffect(() => {
    camera.position.set(0, 0, (rows * h) / 2 / Math.tan((FOV * Math.PI) / 360));
  }, [camera, rows, h]);
  return null;
}
function One({ p, i, cols, rows, big, ...stage }: { p: KidPlanet; i: number; cols: number; rows: number; big: boolean } & Omit<StageProps, "awake">) {
  const { w, h } = useCell(cols, rows);
  const g = useRef<THREE.Group>(null);
  const size = big ? 1 : 0.76;
  useFrame((_, dt) => {
    const s = g.current!.scale;
    s.setScalar(stage.still ? size : s.x + (size - s.x) * Math.min(1, dt * 7));
  });
  return (
    // A little above the middle of its cell, so the name fits under it. Tipped toward us, like looking down at it.
    <group ref={g} position={[((i % cols) - (cols - 1) / 2) * w, ((rows - 1) / 2 - Math.floor(i / cols)) * h + h * 0.11, 0]} rotation-x={0.07} scale={size}>
      <Planet {...p} {...stage} sun={SUN} />
    </group>
  );
}

export default function SkyStage({ planets, picked, cols, turn, still, awake }: StageProps & { planets: KidPlanet[]; picked: number; cols: number }) {
  const rows = Math.ceil(planets.length / cols);
  return (
    <Canvas gl={{ toneMapping: THREE.NeutralToneMapping }} dpr={[1, 1.75]} frameloop={!awake ? "never" : still ? "demand" : "always"} camera={{ fov: FOV, near: 0.1, far: 80, position: [0, 0, 8] }} aria-hidden>
      <Aim cols={cols} rows={rows} />
      {/* A planet's air only looks right with a sky behind it. */}
      <group scale={4}>
        <Space still={!!still} />
      </group>
      {/* The robots are painted metal and need something to reflect. */}
      {planets.some((p) => p.bots.length || p.found.length || p.store || p.club || p.weather.length) && <Shine soft={0.22} />}
      <hemisphereLight args={["#cfe4ff", "#ff9d3d", 1.05]} />
      <directionalLight position={SUN} intensity={3.1} color="#fff1d6" />
      <directionalLight position={[-5, 1, -3]} intensity={1.7} color="#7fc4ff" />
      {planets.map((p, i) => (
        <One key={i} p={p} i={i} cols={cols} rows={rows} big={i === picked} turn={turn} still={still} />
      ))}
    </Canvas>
  );
}
