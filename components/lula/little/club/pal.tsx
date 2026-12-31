"use client";

// The robots who live in town, and the badge a kid picks for the club.
// Models: Franchise/launch_2027/keep_it_cool/art_02/club.py and robot.py.

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { PAINTS, PALS, type House } from "@/lib/lula/little/club";
import { Model, useParts } from "@/components/lula/little/sync/lands";

/** Stands on the ground, about 1.9 tall. */
export function Pal({ who, happy = false, still }: { who: number; happy?: boolean; still: boolean }) {
  const looks = useParts("robot");
  const kit = useParts("club");
  const { head: h, body: b, feet, scarf, snack } = PALS[who];
  const all = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const arm = useRef<THREE.Group>(null);
  const joy = useRef(0);
  useFrame(({ clock }, dt) => {
    const t = still ? 0 : clock.elapsedTime + who * 1.7;
    joy.current = THREE.MathUtils.damp(joy.current, happy ? 1 : 0, 6, Math.min(dt, 0.05));
    const j = still ? 0 : joy.current;
    head.current!.rotation.set(0, Math.sin(t * 0.8) * 0.28 * (1 - j), Math.sin(t * (1.6 + j * 6)) * (0.04 + j * 0.12));
    arm.current!.rotation.z = 0.12 + joy.current * (2 + Math.sin(t * 9) * 0.35);
    // The one with the rocket never touches the ground.
    all.current!.position.y = (feet === 2 ? 0.12 + Math.sin(t * 2) * 0.03 : 0) + Math.abs(Math.sin(t * 6)) * 0.12 * j;
  });
  return (
    <group ref={all}>
      <group position={[0, 0.48, 0]}>
        <Model parts={looks[`f${feet}`]} />
      </group>
      <group position={[0, 0.54, 0]}>
        <Model parts={looks[`b${b}`]} />
        <group position={[-0.34, 0.52, 0]} scale={[-1, 1, 1]}>
          <group ref={arm}>
            <Model parts={looks[`a${b}`]} />
          </group>
        </group>
        <group position={[0.34, 0.52, 0]} rotation={[-0.5, 0, 0.1]}>
          <Model parts={looks[`a${b}`]} />
        </group>
        <group position={[0.5, 0.18, 0.26]} scale={1.35}>
          <Model parts={kit[`k${snack}`]} />
        </group>
        <group position={[0, 0.74, 0]} scale={1.15}>
          <Model parts={kit[`w${scarf}`]} />
        </group>
        <group ref={head} position={[0, 0.76, 0]}>
          <Model parts={looks[`h${h}`]} />
        </group>
      </group>
    </group>
  );
}

const SHAPES = (() => {
  const star = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const [a, r] = [(Math.PI * i) / 5, i % 2 ? 0.3 : 0.68];
    star[i ? "lineTo" : "moveTo"](Math.sin(a) * r, Math.cos(a) * r);
  }
  const moon = new THREE.Shape();
  moon.absarc(0, 0, 0.6, 0.75, Math.PI * 2 - 0.75, false);
  moon.absarc(0.44, 0, 0.41, Math.PI * 1.5, Math.PI * 0.5, true);
  const dot = (x: number, y: number, r: number) => new THREE.Shape().absellipse(x, y, r, r * 1.2, 0, Math.PI * 2, false, 0) as THREE.Shape;
  const paw = [dot(0, -0.2, 0.32), dot(-0.42, 0.16, 0.14), dot(-0.15, 0.4, 0.15), dot(0.15, 0.4, 0.15), dot(0.42, 0.16, 0.14)];
  const bolt = new THREE.Shape([[0.18, 0.68], [-0.4, -0.08], [-0.04, -0.08], [-0.18, -0.68], [0.4, 0.12], [0.04, 0.12]].map(([x, y]) => new THREE.Vector2(x, y)));
  return [star, moon, paw, bolt];
})();
/** Round, one across, facing the front. */
export function Badge({ house }: { house: House }) {
  const shape = useMemo(() => new THREE.ShapeGeometry(SHAPES[house.badge], 24), [house.badge]);
  useEffect(() => () => shape.dispose(), [shape]);
  return (
    <>
      <mesh>
        <circleGeometry args={[1, 48]} />
        <meshBasicMaterial color="#fffdf5" />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <circleGeometry args={[0.88, 48]} />
        <meshBasicMaterial color={PAINTS[house.paint][1]} />
      </mesh>
      <mesh position={[0, 0, 0.04]} geometry={shape}>
        <meshBasicMaterial color="#fffdf5" side={THREE.DoubleSide} />
      </mesh>
    </>
  );
}
