"use client";

// The 3D half of player select: your player drops in on a jet pack, lands on
// the stage, and spins to show off whatever you just changed.

import { useEffect, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { Character } from "@/components/lula/center/character";
import type { Look } from "@/lib/lula/catalog";

const START = 1.7;

function Player({ look, turn, still }: { look: Look; turn: React.RefObject<number>; still: boolean }) {
  const root = useRef<THREE.Group>(null);
  const walking = useRef(false);
  const flying = useRef(!still);
  const height = useRef(still ? 0 : START);
  const spin = useRef(0);
  const first = useRef(true);
  const kit = Object.values(look).join();
  useEffect(() => {
    if (first.current) first.current = false;
    else if (!still) spin.current = Math.PI * 2;
  }, [kit, still]);
  useFrame(({ clock }, dt) => {
    const step = Math.min(dt, 0.05);
    height.current = Math.max(0, height.current - step * (0.5 + height.current * 1.5));
    flying.current = height.current > 0.02;
    spin.current = Math.max(0, spin.current - step * (1.5 + spin.current * 3.2));
    const g = root.current!;
    g.position.y = 0.16 + height.current;
    g.rotation.y = -0.25 + turn.current + spin.current + (still ? 0 : Math.sin(clock.elapsedTime * 0.7) * 0.16);
  });
  return (
    <group ref={root}>
      <Character look={look} walking={walking} flying={flying} pack />
    </group>
  );
}

function Aim() {
  const { camera, size } = useThree();
  useEffect(() => {
    // Narrow boxes back the camera up, so the podium always fits.
    camera.position.set(0, 1.55, size.width / size.height < 0.8 ? 7.4 : 6.5);
    camera.lookAt(0, 1.12, 0);
  }, [camera, size]);
  return null;
}

export default function PlayerStage({ look, turn, still, awake }: { look: Look; turn: React.RefObject<number>; still: boolean; awake: boolean }) {
  return (
    <Canvas flat dpr={[1, 1.75]} frameloop={!awake ? "never" : still ? "demand" : "always"} camera={{ fov: 28, near: 0.1, far: 40, position: [0, 1.55, 6.1] }} aria-hidden>
      <Aim />
      <ambientLight intensity={1.5} />
      <directionalLight position={[2.5, 5, 5]} intensity={2.1} />
      <directionalLight position={[-5, 3, -3]} intensity={2.4} color="#5CF2D6" />
      <directionalLight position={[5, 2, -4]} intensity={2} color="#FFC93C" />
      <Player look={look} turn={turn} still={still} />
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[1.02, 1.16, 0.2, 6]} />
        <meshLambertMaterial color="#10164A" />
      </mesh>
      <mesh position={[0, 0.17, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.82, 0.92, 6, 1, Math.PI / 6]} />
        <meshBasicMaterial color="#5CF2D6" toneMapped={false} />
      </mesh>
    </Canvas>
  );
}
