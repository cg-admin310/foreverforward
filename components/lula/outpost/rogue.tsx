"use client";

// A rogue robot. Coral eyes while the Static has it, teal once it's reset.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import type { Bot } from "@/lib/lula/outpost/bots";

export function RogueBody({ kind, calm }: { kind: Bot["kind"]; calm: boolean }) {
  const parts = useRef<(THREE.Object3D | null)[]>([]);
  const shake = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current += dt;
    const k = t.current;
    parts.current.forEach((p, i) => {
      if (!p) return;
      if (kind === "buzzer") p.rotation.y += dt * 30;
      else p.rotation.x = Math.sin(k * 9 + i * Math.PI) * (calm ? 0.15 : 0.6);
    });
    // The Static makes them twitch.
    if (shake.current) shake.current.position.x = !calm && k % 1.3 < 0.18 ? Math.sin(k * 90) * 0.07 : 0;
  });
  const eye = <meshBasicMaterial color={calm ? "#5CF2D6" : "#FF4B3A"} toneMapped={false} />;
  const shell = (c: string) => <meshLambertMaterial color={calm ? "#DDF7F0" : c} />;
  if (kind === "buzzer")
    return (
      <group ref={shake}>
        <mesh scale={[1, 0.6, 1.3]}>
          <sphereGeometry args={[0.55, 18, 12]} />
          {shell("#5A3B7A")}
        </mesh>
        <mesh position={[0, 0.02, 0.6]}>
          <sphereGeometry args={[0.18, 14, 10]} />
          {eye}
        </mesh>
        {[-0.75, 0.75].map((x, i) => (
          <group key={x} position={[x, 0.2, 0]}>
            <mesh ref={(m) => void (parts.current[i] = m)}>
              <boxGeometry args={[1, 0.03, 0.12]} />
              <meshLambertMaterial color="#1C2643" />
            </mesh>
          </group>
        ))}
        <mesh position={[0, -0.32, -0.3]} rotation={[-0.7, 0, 0]}>
          <coneGeometry args={[0.1, 0.5, 8]} />
          <meshLambertMaterial color="#1C2643" />
        </mesh>
      </group>
    );
  if (kind === "scrapper")
    return (
      <group ref={shake}>
        <mesh position={[0, 1, 0]}>
          <boxGeometry args={[1.2, 0.9, 1]} />
          {shell("#8A5A34")}
        </mesh>
        <mesh position={[0, 1.65, 0.1]}>
          <boxGeometry args={[0.8, 0.45, 0.6]} />
          {shell("#A8713F")}
        </mesh>
        <mesh position={[0, 1.67, 0.42]}>
          <boxGeometry args={[0.6, 0.12, 0.05]} />
          {eye}
        </mesh>
        {[-0.45, 0.45].map((x, i) => (
          <group key={x} ref={(g) => void (parts.current[i] = g)} position={[x, 0.65, 0]}>
            <mesh position={[0, -0.32, 0]}>
              <boxGeometry args={[0.24, 0.65, 0.34]} />
              <meshLambertMaterial color="#1C2643" />
            </mesh>
          </group>
        ))}
        {[-0.75, 0.75].map((x, i) => (
          <group key={x} ref={(g) => void (parts.current[i + 2] = g)} position={[x, 1.25, 0]}>
            <mesh position={[0, -0.3, 0.1]}>
              <boxGeometry args={[0.2, 0.75, 0.22]} />
              <meshLambertMaterial color="#1C2643" />
            </mesh>
          </group>
        ))}
      </group>
    );
  return (
    <group ref={shake}>
      <mesh position={[0, 1.2, 0]}>
        <cylinderGeometry args={[0.55, 0.25, 1.5, 6]} />
        {shell("#2E3F78")}
      </mesh>
      <mesh position={[0, 2.35, 0]}>
        <boxGeometry args={[1.15, 0.85, 0.5]} />
        {shell("#1C2643")}
      </mesh>
      {calm ? (
        <mesh position={[0, 2.32, 0.27]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.2, 0.05, 8, 18, Math.PI]} />
          {eye}
        </mesh>
      ) : (
        [0.18, 0, -0.18].map((y, i) => (
          <mesh key={y} position={[(i - 1) * 0.12, 2.35 + y, 0.27]}>
            <boxGeometry args={[0.7, 0.07, 0.03]} />
            {eye}
          </mesh>
        ))
      )}
      <mesh position={[0, 0.35, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.42, 0.06, 8, 24]} />
        {eye}
      </mesh>
      {[-0.85, 0.85].map((x, i) => (
        <group key={x} ref={(g) => void (parts.current[i] = g)} position={[x, 1.7, 0]}>
          <mesh position={[0, -0.35, 0]}>
            <boxGeometry args={[0.18, 0.8, 0.18]} />
            {shell("#46588C")}
          </mesh>
        </group>
      ))}
    </group>
  );
}
