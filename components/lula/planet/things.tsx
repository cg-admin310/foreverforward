"use client";

// Things a kid bought for their planet. Some stand on it, some go around it.
// The numbers match THINGS in lib/lula/planet.ts.

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { useLand } from "./land";

type Vec = [number, number, number];
const UP = new THREE.Vector3(0, 1, 0);
const has = (owned: string[], i: number) => owned.includes(`world:${i}`);
const Paint = ({ c }: { c: string }) => <meshLambertMaterial color={c} flatShading />;
const Glow = ({ c }: { c: string }) => <meshBasicMaterial color={c} toneMapped={false} />;

function Stand({ at, r, children }: { at: Vec; r: number; children: React.ReactNode }) {
  const land = useLand();
  const v = land.once(`near${at}`, () => land.dry(new THREE.Vector3(...at).normalize()));
  const q = new THREE.Quaternion().setFromUnitVectors(UP, v);
  return (
    <group position={v.clone().multiplyScalar(r * (0.995 + Math.max(0, land.height(v))))} quaternion={q}>
      {children}
    </group>
  );
}

export function OnTheGround({ owned, r }: { owned: string[]; r: number }) {
  return (
    <>
      {has(owned, 1) && (
        <Stand at={[-0.55, 0.62, 0.6]} r={r}>
          {[["#FFFFFF", 0.05], ["#FF6B4A", 0.14], ["#FFFFFF", 0.23]].map(([c, y], i) => (
            <mesh key={i} position={[0, y as number, 0]}>
              <cylinderGeometry args={[0.052 - i * 0.008, 0.06 - i * 0.008, 0.09, 10]} />
              <Paint c={c as string} />
            </mesh>
          ))}
          <mesh position={[0, 0.3, 0]}>
            <cylinderGeometry args={[0.032, 0.032, 0.05, 10]} />
            <Glow c="#FFE58A" />
          </mesh>
          <mesh position={[0, 0.35, 0]}>
            <coneGeometry args={[0.05, 0.06, 10]} />
            <Paint c="#24407F" />
          </mesh>
        </Stand>
      )}
      {has(owned, 3) && (
        <Stand at={[0.68, 0.5, 0.55]} r={r}>
          {/* A half pipe: the inside of a third of a tube, with a deck on each side. */}
          <mesh position={[0, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.12, 0.12, 0.18, 14, 1, true, -Math.PI / 2, Math.PI]} />
            <meshLambertMaterial color="#B2A9FF" side={THREE.DoubleSide} />
          </mesh>
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * 0.145, 0.065, 0]}>
              <boxGeometry args={[0.05, 0.13, 0.18]} />
              <Paint c="#FFC93C" />
            </mesh>
          ))}
        </Stand>
      )}
    </>
  );
}

export function Around({ owned, r, still }: { owned: string[]; r: number; still: boolean }) {
  const tram = useRef<THREE.Group>(null);
  const balloon = useRef<THREE.Group>(null);
  const moon = useRef<THREE.Group>(null);
  const flies = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = still ? 0 : clock.elapsedTime;
    if (tram.current) tram.current.rotation.y = 0.7 + t * 0.45;
    if (balloon.current) balloon.current.rotation.y = 0.35 - t * 0.12;
    if (moon.current) moon.current.rotation.y = -0.6 + t * 0.2;
    flies.current?.children.forEach((f, i) => {
      const a = t * (0.35 + (i % 4) * 0.08) + i * 1.9;
      const y = Math.sin(t * 0.7 + i * 2.3) * 0.7;
      const s = Math.sqrt(1 - Math.min(0.9, y * y)) * (r + 0.24);
      f.position.set(Math.cos(a) * s, y * (r + 0.24), Math.sin(a) * s);
    });
  });
  return (
    <>
      {has(owned, 0) && (
        <group ref={flies}>
          {Array.from({ length: 12 }, (_, i) => (
            <mesh key={i}>
              <sphereGeometry args={[0.018, 6, 5]} />
              <Glow c={i % 3 ? "#FFF08A" : "#B8FFD9"} />
            </mesh>
          ))}
        </group>
      )}
      {has(owned, 2) && (
        <group rotation={[0.5, 0, 0.35]}>
          <group ref={moon}>
            <mesh position={[r + 0.33, 0, 0]}>
              <icosahedronGeometry args={[0.1, 2]} />
              <Glow c="#FFF1C9" />
            </mesh>
          </group>
        </group>
      )}
      {has(owned, 4) && (
        <group rotation={[-0.35, 0, 0.1]}>
          <group ref={balloon}>
            <group position={[0, 0.34, r + 0.2]}>
              <mesh scale={[1, 1.15, 1]}>
                <sphereGeometry args={[0.11, 12, 10]} />
                <Paint c="#FF6B4A" />
              </mesh>
              <mesh scale={[1.03, 0.3, 1.03]}>
                <sphereGeometry args={[0.11, 12, 8]} />
                <Paint c="#FFC93C" />
              </mesh>
              <mesh position={[0, -0.17, 0]}>
                <boxGeometry args={[0.055, 0.045, 0.055]} />
                <Paint c="#8A5A3B" />
              </mesh>
            </group>
          </group>
        </group>
      )}
      {has(owned, 5) && (
        <mesh rotation={[Math.PI / 2 - 0.42, 0.18, 0]}>
          <ringGeometry args={[r + 0.17, r + 0.36, 72]} />
          <meshBasicMaterial color="#C9F0FF" transparent opacity={0.62} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
      )}
      {has(owned, 6) && (
        <>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[r + 0.07, 0.014, 6, 72]} />
            <Paint c="#F3F5FF" />
          </mesh>
          <group ref={tram}>
            {[0, 1, 2].map((i) => (
              <group key={i} rotation={[0, i * 0.17, 0]}>
                <mesh position={[0, 0.045, r + 0.07]}>
                  <boxGeometry args={[0.13, 0.075, 0.07]} />
                  <Paint c="#FFFFFF" />
                </mesh>
                <mesh position={[0, 0.055, r + 0.107]}>
                  <boxGeometry args={[0.1, 0.03, 0.004]} />
                  <Glow c="#74F9DE" />
                </mesh>
              </group>
            ))}
          </group>
        </>
      )}
    </>
  );
}
