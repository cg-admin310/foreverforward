"use client";

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import type { Points } from "@/lib/lula/buckets";
import type { StageProps } from "@/components/lula/stage-box";
import { Shine } from "@/components/lula/little/sync/lands";
import { DPR, Finish, useTier, Watch } from "./finish";
import { Planet } from "./planet";
import { noiseTexture } from "./shade";
import { SPACE_F, SPACE_V } from "./sky";

const SUN: [number, number, number] = [3, 5, 4];

/** A narrow box backs the camera up, so the sides always fit. */
function Aim() {
  const { camera, size, invalidate } = useThree();
  useEffect(() => {
    camera.position.set(0, 0.5, 5.9 * Math.max(1, (0.94 * size.height) / size.width));
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [camera, size, invalidate]);
  return null;
}

export function Space({ still }: { still: boolean }) {
  const mat = useMemo(() => new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: { uTime: { value: 0 }, uNoise: { value: noiseTexture() } }, vertexShader: SPACE_V, fragmentShader: SPACE_F }), []);
  useEffect(() => () => mat.dispose(), [mat]);
  useFrame(({ clock }) => {
    // eslint-disable-next-line react-hooks/immutability
    mat.uniforms.uTime.value = still ? 0 : clock.elapsedTime;
  });
  return (
    <mesh material={mat} renderOrder={5} frustumCulled={false}>
      <sphereGeometry args={[12, 24, 16]} />
    </mesh>
  );
}

/** The planet turns slowly, so its shadows only need redrawing every few frames. */
function Shadows({ still, every }: { still: boolean; every: number }) {
  const gl = useThree((s) => s.gl);
  const n = useRef(0);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/immutability
    gl.shadowMap.autoUpdate = still;
    gl.shadowMap.needsUpdate = true;
  }, [gl, still]);
  useFrame((s) => {
    if (!still && n.current++ % every === 0) s.gl.shadowMap.needsUpdate = true;
  });
  return null;
}

export default function PlanetStage({ seed, points, credits, health, turn, still, awake, owned, bots, found, store, days, club, cases, weather, sky, pokes }: StageProps & { weather?: string[]; sky?: string; seed: number; points: Points; credits: number; health: number; owned?: string[]; bots?: string[]; found?: string[]; store?: string; days?: number; club?: string; cases?: number; pokes?: number }) {
  const [tier, slow] = useTier();
  return (
    <Canvas gl={{ toneMapping: THREE.NeutralToneMapping }} shadows="percentage" dpr={DPR[tier]} frameloop={!awake ? "never" : still ? "demand" : "always"} camera={{ fov: 30, near: 0.1, far: 30, position: [0, 0.62, 7.4] }} aria-hidden>
      <Aim />
      <Space still={still} />
      {/* The robots are painted metal and need something to reflect. */}
      {(!!bots?.length || !!found?.length || !!store || !!club || !!weather?.length) && <Shine soft={0.22} />}
      <hemisphereLight args={["#cfe4ff", "#ff9d3d", 1.05]} />
      <directionalLight key={tier} position={SUN} intensity={3.1} color="#fff1d6" castShadow={tier > 0} shadow-mapSize={tier === 2 ? 2048 : 1024} shadow-bias={-0.0006} shadow-normalBias={0.008} shadow-intensity={0.8}>
        <orthographicCamera attach="shadow-camera" args={[-1.7, 1.7, 1.7, -1.7, 2, 12]} />
      </directionalLight>
      <directionalLight position={[-5, 1, -3]} intensity={1.7} color="#7fc4ff" />
      <Planet seed={seed} points={points} credits={credits} health={health} turn={turn} still={still} owned={owned} bots={bots} found={found} store={store} days={days} club={club} cases={cases} weather={weather} sky={sky} pokes={pokes} sun={SUN} fine={tier === 2} hdr={tier === 2} />
      {tier > 0 && <Shadows still={still} every={tier === 2 ? 2 : 4} />}
      <Finish tier={tier} />
      {!still && <Watch slow={slow} />}
    </Canvas>
  );
}
