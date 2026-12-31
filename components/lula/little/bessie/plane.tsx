"use client";

// A small biplane like the ones people flew in the 1920s, with Bessie at the stick. The nose points away, down -z.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

const paint = (color: string, roughness = 0.62) => new THREE.MeshStandardMaterial({ color, roughness });
const M = {
  cream: paint("#fff1cf"),
  red: paint("#e8503a"),
  navy: paint("#1c2b57"),
  wood: paint("#8a4f2a"),
  metal: paint("#aab4c6", 0.35),
  skin: paint("#7a4a2c"),
  leather: paint("#5a321c", 0.5),
  glass: paint("#9fe3ff", 0.15),
  gold: paint("#ffb92e"),
  blur: new THREE.MeshBasicMaterial({ color: "#ffffff", transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false }),
};

/** A wing with round tips, lying flat. */
function wing(span: number, deep: number) {
  const s = new THREE.Shape();
  const [w, d] = [span / 2, deep / 2];
  s.moveTo(-w + d, -d);
  s.lineTo(w - d, -d);
  s.absarc(w - d, 0, d, -Math.PI / 2, Math.PI / 2, false);
  s.lineTo(-w + d, d);
  s.absarc(-w + d, 0, d, Math.PI / 2, (Math.PI * 3) / 2, false);
  return new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.015, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 14 }).rotateX(Math.PI / 2);
}

export function Biplane({ still, off = false }: { still: boolean; /** Parked, with the engine off. */ off?: boolean }) {
  const prop = useRef<THREE.Group>(null);
  const scarf = useRef<THREE.Group>(null);
  const shapes = useMemo(() => ({ top: wing(2.5, 0.52), low: wing(2.2, 0.46), tail: wing(0.95, 0.3), tip: wing(0.5, 0.53) }), []);
  useFrame(({ clock }, dt) => {
    if (still) return;
    if (!off) prop.current!.rotation.z += Math.min(dt, 0.05) * 26;
    scarf.current!.children.forEach((c, i) => (c.position.y = off ? -0.03 * i : Math.sin(clock.elapsedTime * 13 - i * 1.1) * 0.03 * (i + 1)));
  });
  return (
    <group>
      {/* Body */}
      <mesh material={M.red} position={[0, 0, -0.28]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.25, 0.95, 22]} />
      </mesh>
      <mesh material={M.red} position={[0, 0.02, 0.72]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.07, 0.2, 1.1, 22]} />
      </mesh>
      <mesh material={M.navy} position={[0, 0, -0.82]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.25, 0.22, 0.18, 24]} />
      </mesh>
      <mesh material={M.metal} position={[0, 0, -0.93]}>
        <sphereGeometry args={[0.09, 16, 12]} />
      </mesh>
      <group ref={prop} position={[0, 0, -0.98]}>
        <mesh material={M.wood}>
          <boxGeometry args={[0.98, 0.1, 0.035]} />
        </mesh>
        {!off && !still && (
          <mesh material={M.blur}>
            <circleGeometry args={[0.5, 30]} />
          </mesh>
        )}
      </group>
      {/* Wings, with posts between them */}
      <mesh geometry={shapes.top} material={M.cream} position={[0, 0.52, -0.38]} />
      <mesh geometry={shapes.low} material={M.cream} position={[0, -0.1, -0.22]} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={shapes.tip} material={M.red} position={[s * 1.01, 0.528, -0.38]} />
          {[0.38, 0.86].map((x) => (
            <mesh key={x} material={M.wood} position={[s * x, 0.2, -0.3]} rotation={[0.12, 0, 0]}>
              <boxGeometry args={[0.035, 0.62, 0.05]} />
            </mesh>
          ))}
          <mesh material={M.navy} position={[s * 0.3, -0.42, -0.34]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.15, 0.15, 0.07, 20]} />
          </mesh>
          <mesh material={M.wood} position={[s * 0.2, -0.28, -0.34]} rotation={[0, 0, s * 0.6]}>
            <boxGeometry args={[0.035, 0.32, 0.05]} />
          </mesh>
        </group>
      ))}
      {/* Tail */}
      <mesh geometry={shapes.tail} material={M.cream} position={[0, 0.06, 1.17]} />
      <mesh material={M.gold} position={[0, 0.24, 1.2]} rotation={[0, Math.PI / 2, 0]}>
        <cylinderGeometry args={[0.2, 0.24, 0.045, 20]} />
      </mesh>
      <mesh material={M.gold} position={[0, 0.24, 1.2]}>
        <boxGeometry args={[0.045, 0.36, 0.3]} />
      </mesh>
      {/* Bessie, in a leather helmet and goggles */}
      <group position={[0, 0.3, 0.26]}>
        <mesh material={M.leather} position={[0, -0.08, 0]}>
          <sphereGeometry args={[0.17, 18, 14]} />
        </mesh>
        <mesh material={M.skin} position={[0, 0.13, -0.012]}>
          <sphereGeometry args={[0.135, 20, 16]} />
        </mesh>
        <mesh material={M.leather} position={[0, 0.155, 0.018]}>
          <sphereGeometry args={[0.145, 20, 16]} />
        </mesh>
        <mesh material={M.gold} position={[0, 0.17, 0.018]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.146, 0.014, 8, 28]} />
        </mesh>
        {[-0.055, 0.055].map((x) => (
          <mesh key={x} material={M.glass} position={[x, 0.17, -0.13]}>
            <sphereGeometry args={[0.042, 14, 10]} />
          </mesh>
        ))}
        <group ref={scarf} position={[0, 0.02, 0.15]}>
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} material={M.cream} position={[0.03, 0, i * 0.13]}>
              <boxGeometry args={[0.1 - i * 0.012, 0.03, 0.15]} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );
}
