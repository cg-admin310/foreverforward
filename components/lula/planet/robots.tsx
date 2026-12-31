"use client";

// Robots from the factory, living on the planet. They stroll back and forth on
// dry land and jump when somebody says hi.

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { openBot, type Robot } from "@/lib/lula/little/factory";
import { Bot, newPose } from "@/components/lula/little/factory/bot";
import { heightAt } from "./terrain";

const UP = new THREE.Vector3(0, 1, 0);
const STEP = 0.16;
const MOST = 4;
/** Places with enough dry, level ground to walk on, spread out so one is always in view as the planet turns. */
export const WALKS = (() => {
  const out: { mid: THREE.Vector3; way: THREE.Vector3 }[] = [];
  for (const apart of [1.2, 0.9, 0.6]) for (let i = 0; i < 900 && out.length < MOST; i++) {
    const y = 0.6 - (i / 900) * 0.5;
    const a = i * 2.39996;
    const s = Math.sqrt(1 - y * y);
    const mid = new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s);
    const way = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    const h = [-1, 0, 1].map((k) => heightAt(mid.clone().addScaledVector(way, k * STEP).normalize()));
    if (Math.min(...h) < 0.02 || Math.max(...h) > 0.13 || out.some((o) => o.mid.distanceTo(mid) < apart)) continue;
    out.push({ mid, way });
  }
  return out;
})();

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
  const { mid, way } = WALKS[i % WALKS.length];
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
    g.current!.position.copy(at).multiplyScalar(r * (0.997 + heightAt(at)) + h);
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
