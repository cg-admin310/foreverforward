"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { JETS } from "@/lib/lula/catalog";

/** What comes out of the armor's boots in the air. It points down from where you put it. */
export function Flame({ trail, size = 1 }: { trail: number; size?: number }) {
  const fire = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    fire.current!.scale.y = 1 + Math.sin(clock.elapsedTime * 38) * 0.16;
  });
  return (
    <group scale={size}>
      <group ref={fire}>
        <mesh position={[0, -0.24, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.075, 0.48, 12]} />
          <meshBasicMaterial color={(JETS[trail] ?? JETS[0]).color} transparent opacity={0.8} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.12, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.042, 0.24, 10]} />
          <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}
