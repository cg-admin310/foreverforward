"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { rng } from "@/lib/lula/math";
import { DPR, Finish, useTier, Watch, type Tier } from "@/components/lula/planet/finish";
import { softDot } from "@/components/lula/planet/planet";
import { LushWorld } from "@/components/lula/planet/world";

type Shot = [t: number, x: number, y: number, z: number, size: number];
/** Where the planet is as you scroll. It starts off to the side, swings in close, then settles. */
const WIDE: Shot[] = [
  [0, 1.75, -0.35, 0, 1.75],
  [0.42, 1.95, -1.05, 1.3, 2.3],
  [0.72, 1.6, -0.1, 0.2, 1.75],
  [1, 1.6, 0, 0, 1.7],
];
const TALL: Shot[] = [
  [0, 0.08, 0.98, 0, 0.84],
  [0.42, 0, 1, 0.6, 0.98],
  [0.72, 0, 1.2, 0, 0.94],
  [1, 0, 1.2, 0, 0.94],
];
function shotAt(list: Shot[], t: number): Shot {
  const i = Math.max(1, list.findIndex((s) => s[0] >= t));
  const [a, b] = [list[i - 1], list[i]];
  const k = THREE.MathUtils.smoothstep(t, a[0], b[0]);
  return a.map((v, n) => v + (b[n] - v) * k) as Shot;
}

function Stars() {
  const at = useMemo(() => {
    const r = rng(4);
    const out = new Float32Array(900 * 3);
    for (let i = 0; i < 900; i++) out.set([(r() - 0.5) * 60, (r() - 0.5) * 36, -9 - r() * 26], i * 3);
    return out;
  }, []);
  return (
    <points>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[at, 3]} />
      </bufferGeometry>
      <pointsMaterial map={softDot()} color="#dfe8ff" size={0.13} transparent depthWrite={false} />
    </points>
  );
}

const SUN: [number, number, number] = [-3, 5, 5];
function World({ at, still, tier }: { at: React.RefObject<number>; still: boolean; tier: Tier }) {
  const { size } = useThree();
  const list = size.width < 1024 ? TALL : WIDE;
  const spot = useRef<THREE.Group>(null);
  const spin = useRef<THREE.Group>(null);
  const halo = useRef<THREE.SpriteMaterial>(null);
  const life = useRef(still ? 1 : 0);
  const eased = useRef(still ? 1 : 0);
  useFrame(({ clock, pointer }, dt) => {
    const step = Math.min(dt, 0.05);
    eased.current = still ? 1 : THREE.MathUtils.damp(eased.current, at.current, 5, step);
    const t = eased.current;
    const [, x, y, z, s] = shotAt(list, t);
    spot.current!.position.set(x, y, z);
    spot.current!.scale.setScalar(s);
    // Half green from the start, so the first look is already a living place.
    life.current = still ? 1 : 0.5 + 0.5 * THREE.MathUtils.smoothstep(t, 0.1, 0.72);
    const c = still ? 0 : clock.elapsedTime;
    spin.current!.rotation.set(0.3 + (still ? 0 : -pointer.y * 0.06), c * 0.05 + t * 2.1 + (still ? 0 : pointer.x * 0.14), 0.12);
    halo.current!.opacity = 0.5 + 0.12 * Math.sin(c * 1.1);
  });
  return (
    <group ref={spot}>
      <sprite scale={5.2} position={[0, -0.1, -0.8]} renderOrder={-1}>
        <spriteMaterial ref={halo} map={softDot()} color="#ff9d2e" transparent opacity={0.5} depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <group ref={spin}>
        <LushWorld life={life} lush={1} still={still} sun={SUN} fine={tier === 2} hdr={tier === 2} />
      </group>
    </group>
  );
}

export default function FlightScene({ at, still, awake }: { at: React.RefObject<number>; still: boolean; awake: boolean }) {
  const [tier, slow] = useTier();
  return (
    <Canvas gl={{ toneMapping: THREE.NeutralToneMapping }} dpr={DPR[tier]} frameloop={!awake ? "never" : still ? "demand" : "always"} camera={{ fov: 35, near: 0.1, far: 60, position: [0, 0, 8] }}>
      <color attach="background" args={["#050816"]} />
      <Stars />
      {/* Two soft clouds of color, a long way back. */}
      <sprite position={[9, 5, -16]} scale={[22, 16, 1]}>
        <spriteMaterial map={softDot()} color="#2f56c8" transparent opacity={0.32} depthWrite={false} />
      </sprite>
      <sprite position={[-9, -6, -18]} scale={[24, 15, 1]}>
        <spriteMaterial map={softDot()} color="#c97a1c" transparent opacity={0.2} depthWrite={false} />
      </sprite>
      <hemisphereLight args={["#cfe4ff", "#ff9d3d", 1.05]} />
      <directionalLight position={SUN} intensity={3.1} color="#fff1d6" />
      <directionalLight position={[6, 1, -4]} intensity={2.2} color="#6fb9ff" />
      <World at={at} still={still} tier={tier} />
      <Finish tier={tier} />
      {!still && <Watch slow={slow} />}
    </Canvas>
  );
}
