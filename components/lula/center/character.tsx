"use client";

// A player, built from simple shapes: six skin tones, eight hairstyles.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { BOTTOMS, SHOES, SKIN, TOPS, type Look } from "@/lib/lula/catalog";

const HAIR_COLOR = "#17110E";

function Hair({ style }: { style: number }) {
  const m = <meshLambertMaterial color={HAIR_COLOR} />;
  const cap = (
    <mesh position={[0, 0.07, -0.02]}>
      <sphereGeometry args={[0.305, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.46]} />
      {m}
    </mesh>
  );
  const strands = (n: number, len: number, r: number, from: number) =>
    Array.from({ length: n }, (_, i) => {
      const a = from + ((Math.PI * 2 - from * 2) * i) / (n - 1);
      return (
        <mesh key={i} position={[Math.sin(a) * 0.28, 0.12 - len / 2, Math.cos(a) * 0.27]}>
          <capsuleGeometry args={[r, len, 3, 6]} />
          {m}
        </mesh>
      );
    });
  switch (style) {
    case 0:
      return cap;
    case 1:
      return (
        <mesh position={[0, 0.17, -0.06]}>
          <icosahedronGeometry args={[0.43, 2]} />
          {m}
        </mesh>
      );
    case 2:
      return (
        <>
          {cap}
          {[-0.27, 0.27].map((x) => (
            <mesh key={x} position={[x, 0.31, -0.03]}>
              <icosahedronGeometry args={[0.2, 2]} />
              {m}
            </mesh>
          ))}
        </>
      );
    case 3:
      return (
        <>
          {cap}
          {strands(15, 0.36, 0.045, 0.85)}
        </>
      );
    case 4:
      return (
        <>
          {cap}
          {strands(17, 0.66, 0.028, 0.95)}
        </>
      );
    case 5:
      return (
        <>
          {cap}
          <mesh position={[0, 0.34, -0.02]}>
            <cylinderGeometry args={[0.28, 0.27, 0.34, 18]} />
            {m}
          </mesh>
        </>
      );
    case 6:
      return (
        <group>
          <mesh position={[0, 0.03, -0.05]} scale={[1.08, 1.12, 1.04]}>
            <sphereGeometry args={[0.32, 20, 16]} />
            <meshLambertMaterial color="#6F9BFF" />
          </mesh>
          <mesh position={[0, -0.3, 0]}>
            <coneGeometry args={[0.36, 0.34, 18]} />
            <meshLambertMaterial color="#6F9BFF" />
          </mesh>
        </group>
      );
    default:
      return (
        <>
          {cap}
          <mesh position={[0, -0.14, -0.17]}>
            <boxGeometry args={[0.5, 0.52, 0.18]} />
            {m}
          </mesh>
        </>
      );
  }
}

/** Reads `walking` every frame, so moving never re-renders the character. */
export function Character({ look, walking }: { look: Look; walking: React.RefObject<boolean> }) {
  const skin = SKIN[look.skin];
  const top = TOPS[look.top].color;
  const pants = BOTTOMS[look.bottom].color;
  const shoe = SHOES[look.shoes].color;
  const legs = useRef<(THREE.Group | null)[]>([]);
  const arms = useRef<(THREE.Group | null)[]>([]);
  const body = useRef<THREE.Group>(null);
  const swing = useRef(0);
  const t = useRef(0);
  useFrame((_, dt) => {
    const go = walking.current ? 1 : 0;
    t.current += dt * (go ? 10 : 2);
    swing.current += (go - swing.current) * Math.min(1, dt * 10);
    const s = Math.sin(t.current) * swing.current;
    legs.current.forEach((l, i) => l && (l.rotation.x = (i ? -1 : 1) * s * 0.75));
    arms.current.forEach((a, i) => a && (a.rotation.x = (i ? 1 : -1) * s * 0.65));
    if (body.current) body.current.position.y = Math.abs(Math.cos(t.current)) * 0.05 * swing.current + Math.sin(t.current) * 0.008 * (1 - swing.current);
  });
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[0.42, 20]} />
        <meshBasicMaterial color="#050B1E" transparent opacity={0.35} depthWrite={false} />
      </mesh>
      <group ref={body}>
        {[-0.15, 0.15].map((x, i) => (
          <group key={x} ref={(g) => void (legs.current[i] = g)} position={[x, 0.78, 0]}>
            <mesh position={[0, -0.32, 0]}>
              <capsuleGeometry args={[0.125, 0.44, 4, 10]} />
              <meshLambertMaterial color={pants} />
            </mesh>
            <mesh position={[0, -0.69, 0.06]}>
              <boxGeometry args={[0.23, 0.16, 0.4]} />
              <meshLambertMaterial color={shoe} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.08, 0]} scale={[1, 1, 0.72]}>
          <capsuleGeometry args={[0.3, 0.36, 5, 16]} />
          <meshLambertMaterial color={top} />
        </mesh>
        {[-0.38, 0.38].map((x, i) => (
          <group key={x} ref={(g) => void (arms.current[i] = g)} position={[x, 1.32, 0]} rotation={[0, 0, x > 0 ? 0.12 : -0.12]}>
            <mesh position={[0, -0.19, 0]}>
              <capsuleGeometry args={[0.095, 0.28, 4, 10]} />
              <meshLambertMaterial color={top} />
            </mesh>
            <mesh position={[0, -0.45, 0]}>
              <sphereGeometry args={[0.1, 12, 10]} />
              <meshLambertMaterial color={skin} />
            </mesh>
          </group>
        ))}
        <mesh position={[0, 1.55, 0]}>
          <cylinderGeometry args={[0.1, 0.12, 0.16, 10]} />
          <meshLambertMaterial color={skin} />
        </mesh>
        <group position={[0, 1.83, 0]}>
          <mesh>
            <sphereGeometry args={[0.29, 24, 18]} />
            <meshLambertMaterial color={skin} />
          </mesh>
          {[-0.1, 0.1].map((x) => (
            <mesh key={x} position={[x, 0.0, 0.265]} scale={[1, 1.35, 0.5]}>
              <sphereGeometry args={[0.035, 10, 8]} />
              <meshBasicMaterial color="#120D0B" />
            </mesh>
          ))}
          <mesh position={[0, -0.1, 0.262]} rotation={[0.35, 0, Math.PI]}>
            <torusGeometry args={[0.06, 0.012, 6, 14, Math.PI]} />
            <meshBasicMaterial color="#3A1712" />
          </mesh>
          <Hair style={look.hair} />
          {look.extra === 1 &&
            [-0.1, 0.1].map((x) => (
              <mesh key={x} position={[x, 0, 0.29]}>
                <torusGeometry args={[0.075, 0.014, 8, 20]} />
                <meshBasicMaterial color="#FFC93C" />
              </mesh>
            ))}
          {look.extra === 2 && (
            <>
              <mesh>
                <torusGeometry args={[0.34, 0.03, 8, 24, Math.PI]} />
                <meshLambertMaterial color="#FFFFFF" />
              </mesh>
              {[-0.33, 0.33].map((x) => (
                <mesh key={x} position={[x, -0.01, 0]} rotation={[0, 0, Math.PI / 2]}>
                  <cylinderGeometry args={[0.12, 0.12, 0.1, 16]} />
                  <meshLambertMaterial color="#FF6B4A" />
                </mesh>
              ))}
            </>
          )}
        </group>
        {look.extra === 5 && (
          <group position={[0, 1.83, 0]}>
            <mesh>
              <sphereGeometry args={[0.47, 24, 18]} />
              <meshLambertMaterial color="#BFE8FF" transparent opacity={0.28} depthWrite={false} />
            </mesh>
            <mesh position={[0, -0.36, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.31, 0.05, 8, 24]} />
              <meshLambertMaterial color="#FFC93C" />
            </mesh>
          </group>
        )}
        {look.extra === 3 && (
          <mesh position={[0, 1.1, -0.31]}>
            <boxGeometry args={[0.44, 0.56, 0.24]} />
            <meshLambertMaterial color="#FF6B4A" />
          </mesh>
        )}
        {look.extra === 4 &&
          [-0.13, 0.13].map((x) => (
            <group key={x} position={[x, 1.08, -0.33]}>
              <mesh>
                <capsuleGeometry args={[0.11, 0.36, 4, 12]} />
                <meshLambertMaterial color="#C4CEE8" />
              </mesh>
              <mesh position={[0, -0.36, 0]} rotation={[Math.PI, 0, 0]}>
                <coneGeometry args={[0.08, 0.22, 10]} />
                <meshBasicMaterial color="#FFC93C" />
              </mesh>
            </group>
          ))}
      </group>
    </group>
  );
}
