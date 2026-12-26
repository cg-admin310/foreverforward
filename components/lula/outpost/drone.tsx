"use client";

// Your drone pal. Five bodies, four ways to fly, and a face that looks around.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { DRONE_COLORS, DRONE_GLOWS, type DroneLook } from "@/lib/lula/drone";

export function DronePal({ look }: { look: DroneLook }) {
  const color = DRONE_COLORS[look.color].color;
  const glow = DRONE_GLOWS[look.glow].color;
  const spin = useRef<(THREE.Object3D | null)[]>([]);
  const wings = useRef<(THREE.Group | null)[]>([]);
  const eyes = useRef<THREE.Group>(null);
  const t = useRef(0);
  useFrame((_, dt) => {
    t.current += dt;
    spin.current.forEach((s, i) => s && (s.rotation.y += dt * (i % 2 ? -28 : 28)));
    wings.current.forEach((w, i) => w && (w.rotation.z = (i ? -1 : 1) * (0.25 + Math.sin(t.current * 16) * 0.5)));
    // A blink every few seconds.
    if (eyes.current) eyes.current.scale.y = t.current % 3.7 < 0.12 ? 0.1 : 1;
  });
  const skin = <meshLambertMaterial color={color} />;
  const lit = <meshBasicMaterial color={glow} toneMapped={false} />;
  const rotor = (x: number, z: number, i: number, r = 0.17) => (
    <group key={i} position={[x, 0.12, z]}>
      <mesh ref={(m) => void (spin.current[i] = m)}>
        <boxGeometry args={[r * 2, 0.012, 0.05]} />
        <meshLambertMaterial color="#F3F6FF" />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r, 0.016, 6, 20]} />
        <meshLambertMaterial color="#24345F" />
      </mesh>
    </group>
  );
  return (
    <group>
      {look.body === 0 && (
        <mesh>
          <sphereGeometry args={[0.24, 24, 18]} />
          {skin}
        </mesh>
      )}
      {look.body === 1 && (
        <mesh>
          <boxGeometry args={[0.42, 0.34, 0.38]} />
          {skin}
        </mesh>
      )}
      {look.body === 2 && (
        <mesh scale={[1.5, 0.55, 1.15]}>
          <sphereGeometry args={[0.24, 24, 14]} />
          {skin}
        </mesh>
      )}
      {look.body === 3 && (
        <group>
          <mesh scale={[1, 0.8, 1.25]}>
            <sphereGeometry args={[0.24, 20, 14]} />
            {skin}
          </mesh>
          <mesh position={[0, 0.06, -0.04]} scale={[1.05, 0.8, 1.2]}>
            <sphereGeometry args={[0.24, 20, 10, 0, Math.PI * 2, 0, 1.2]} />
            <meshLambertMaterial color="#24345F" />
          </mesh>
        </group>
      )}
      {look.body === 4 && (
        <mesh rotation={[0.3, 0, 0]}>
          <octahedronGeometry args={[0.31, 0]} />
          <meshLambertMaterial color={color} flatShading />
        </mesh>
      )}
      <mesh position={[0, 0.02, 0.2]} scale={[1, 0.62, 0.32]}>
        <sphereGeometry args={[0.18, 20, 14]} />
        <meshBasicMaterial color="#0A1533" />
      </mesh>
      <group ref={eyes} position={[0, 0.025, 0.262]}>
        {[-0.065, 0.065].map((x) => (
          <mesh key={x} position={[x, 0, 0]} scale={[1, 1.3, 0.4]}>
            <sphereGeometry args={[0.032, 10, 8]} />
            {lit}
          </mesh>
        ))}
      </group>
      {look.prop === 0 && [[-0.34, -0.26], [0.34, -0.26], [-0.34, 0.26], [0.34, 0.26]].map(([x, z], i) => rotor(x, z, i))}
      {look.prop === 1 && [[-0.44, 0], [0.44, 0]].map(([x, z], i) => rotor(x, z, i, 0.24))}
      {look.prop === 2 && (
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.1, 0]}>
          <torusGeometry args={[0.4, 0.035, 8, 32]} />
          {lit}
        </mesh>
      )}
      {look.prop === 3 &&
        [-1, 1].map((s, i) => (
          <group key={s} ref={(g) => void (wings.current[i] = g)} position={[s * 0.2, 0.08, -0.04]}>
            <mesh position={[s * 0.26, 0, 0]} scale={[1.5, 0.12, 0.9]}>
              <sphereGeometry args={[0.19, 14, 8]} />
              {lit}
            </mesh>
          </group>
        ))}
      {look.topper === 1 && (
        <group position={[0, 0.24, -0.04]}>
          <mesh position={[0, 0.08, 0]}>
            <cylinderGeometry args={[0.01, 0.014, 0.2, 6]} />
            <meshLambertMaterial color="#8B97B8" />
          </mesh>
          <mesh position={[0, 0.2, 0]}>
            <sphereGeometry args={[0.036, 10, 8]} />
            {lit}
          </mesh>
        </group>
      )}
      {look.topper === 2 && (
        <group position={[0, 0.25, 0.02]}>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.1, 0, 0]} rotation={[0, 0, s * 1.57]}>
              <coneGeometry args={[0.08, 0.17, 4]} />
              <meshLambertMaterial color="#FF6B4A" flatShading />
            </mesh>
          ))}
          <mesh>
            <sphereGeometry args={[0.04, 10, 8]} />
            <meshLambertMaterial color="#C93A2B" />
          </mesh>
        </group>
      )}
      {look.topper === 3 && (
        <group position={[0, 0.17, 0]}>
          <mesh>
            <sphereGeometry args={[0.19, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            <meshLambertMaterial color="#FF6B4A" />
          </mesh>
          <mesh position={[0, 0.01, 0.2]}>
            <boxGeometry args={[0.24, 0.02, 0.18]} />
            <meshLambertMaterial color="#E2553A" />
          </mesh>
        </group>
      )}
      {look.topper === 4 && (
        <group position={[0, 0.27, 0]}>
          <mesh>
            <cylinderGeometry args={[0.13, 0.12, 0.07, 16, 1, true]} />
            <meshLambertMaterial color="#FFC93C" side={THREE.DoubleSide} />
          </mesh>
          {[0, 1, 2, 3, 4].map((i) => (
            <mesh key={i} position={[Math.sin(i * 1.257) * 0.125, 0.07, Math.cos(i * 1.257) * 0.125]}>
              <coneGeometry args={[0.03, 0.09, 4]} />
              <meshLambertMaterial color="#FFC93C" />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
}
