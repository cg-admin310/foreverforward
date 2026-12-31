"use client";

// Robots from the factory, living on the planet. They stroll back and forth on
// dry land and jump when somebody says hi.

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { openBot, type Robot } from "@/lib/lula/little/factory";
import { Bot, newPose } from "@/components/lula/little/factory/bot";
import { STEP, useLand } from "./land";

const UP = new THREE.Vector3(0, 1, 0);
const MOST = 4;
function Walker({ robot, i, r, still, pokes }: { robot: Robot; i: number; r: number; still: boolean; pokes: number }) {
  const g = useRef<THREE.Group>(null);
  const pose = useRef(newPose());
  const hop = useRef(9);
  const kit = useMemo(() => ({ at: new THREE.Vector3(), then: new THREE.Vector3(), side: new THREE.Vector3(), m: new THREE.Matrix4() }), []);
  const k = useRef(kit);
  const said = useRef(pokes);
  useEffect(() => {
    if (said.current !== pokes) hop.current = 0;
    said.current = pokes;
  }, [pokes]);
  const land = useLand();
  const { mid, way } = land.walks[i % land.walks.length];
  useFrame(({ clock }, dt) => {
    const { at, then, side, m } = k.current;
    const t = still ? 0 : clock.elapsedTime * 0.28 + i * 1.9;
    const go = Math.cos(t);
    at.copy(mid).addScaledVector(way, Math.sin(t) * STEP).normalize();
    then.copy(way).multiplyScalar(go < 0 ? -1 : 1);
    side.crossVectors(at, then).normalize();
    then.crossVectors(side, at);
    m.makeBasis(side, at, then);
    hop.current += Math.min(dt, 0.05);
    const h = hop.current < 1.4 && !still ? Math.abs(Math.sin(hop.current * 4.5)) * 0.07 : 0;
    g.current!.position.copy(at).multiplyScalar(r * (0.997 + land.height(at)) + h);
    g.current!.quaternion.setFromRotationMatrix(m);
    pose.current.drive = still ? 0 : Math.abs(go) * 0.8;
    pose.current.joy = hop.current < 1.4 ? 1 : 0;
  });
  return (
    <group ref={g} up={UP} scale={0.36}>
      <Bot robot={robot} pose={pose} still={still} />
    </group>
  );
}

export default function Robots({ bots, r, still, pokes }: { bots: string[]; r: number; still: boolean; pokes: number }) {
  const all = bots.map(openBot).filter((b): b is Robot => !!b).slice(-MOST);
  return all.map((b, i) => <Walker key={b.name} robot={b} i={i} r={r} still={still} pokes={pokes} />);
}
