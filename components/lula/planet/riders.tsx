"use client";

// Robots a kid and Mango brought home. They fly around the planet in hover cars.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { CALLS } from "@/lib/lula/little/rescue";
import { LostBot } from "@/components/lula/little/rescue/cast";
import { Model, useParts } from "@/components/lula/little/sync/lands";

const MOST = 3;
function Rider({ who, i, r, still, pokes }: { who: number; i: number; r: number; still: boolean; pokes: number }) {
  const kit = useParts("rescue");
  const g = useRef<THREE.Group>(null);
  const cheer = useRef(0);
  const last = useRef(pokes);
  const tools = useMemo(() => ({ at: new THREE.Vector3(), way: new THREE.Vector3(), side: new THREE.Vector3(), m: new THREE.Matrix4() }), []);
  const k = useRef(tools);
  useFrame(({ clock }, dt) => {
    const { at, way, side, m } = k.current;
    if (last.current !== pokes) {
      last.current = pokes;
      cheer.current = 1;
    }
    cheer.current = Math.max(0, cheer.current - Math.min(dt, 0.05) * 0.7);
    // Each road is its own ring around the planet, a third of the way behind the car before it.
    const a = (still ? 0.6 : clock.elapsedTime * 0.2 + 0.6) + (i * Math.PI * 2) / MOST;
    const tip = 0.3 + i * 0.16;
    at.set(Math.cos(a), Math.sin(a) * Math.sin(tip), Math.sin(a) * Math.cos(tip));
    way.set(-Math.sin(a), Math.cos(a) * Math.sin(tip), Math.cos(a) * Math.cos(tip));
    side.crossVectors(at, way);
    m.makeBasis(side, at, way);
    g.current!.position.copy(at).multiplyScalar(r * 1.2 + Math.sin(a * 9) * 0.012);
    g.current!.quaternion.setFromRotationMatrix(m);
  });
  return (
    <group ref={g} scale={0.31}>
      <Model parts={kit.car} />
      <group position={[0, -0.12, 0]} scale={0.72}>
        <LostBot who={who} cheer={cheer} still={still} />
      </group>
    </group>
  );
}
/** `found` is every rescue they've finished. The newest ones ride. */
export default function Riders({ found, r, still, pokes }: { found: string[]; r: number; still: boolean; pokes: number }) {
  return found.slice(-MOST).map((id, i) => <Rider key={id} who={CALLS.findIndex((c) => c.id === id)} i={i} r={r} still={still} pokes={pokes} />);
}
