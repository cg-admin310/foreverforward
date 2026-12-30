"use client";

// One robot from the factory, put together from whatever parts it was given.
// `pose` is a plain object a scene writes to every frame: the robot only acts.
// Models: Franchise/launch_2027/keep_it_cool/art_02/factory.py and robot.py.

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HIGH, LOW, type Robot } from "@/lib/lula/little/factory";
import { Model, useParts } from "@/components/lula/little/sync/lands";

const { damp, clamp } = THREE.MathUtils;
/** How big the robot is next to the road, and how tall one block of wall is. */
export const SIZE = 0.62;
export const BLOCK = 0.4;
const SEG = 0.645;
const MAST = 0.645;
const PEGS = [[1, 1], [1, -1], [-1, 1], [-1, -1]] as const;
const LINKS = 20;

export interface Pose {
  /** How fast the feet are turning, in steps along the road each second. */
  drive: number;
  /** 0 is folded. 1 is as high as this arm goes. */
  up: number;
  /** 0 faces the rack, 1 faces the front. */
  turn: number;
  /** 1 is wide awake, 0 is out of power. */
  power: number;
  /** Packages showing on the rack. */
  boxes: number;
  /** One riding in the hand. */
  held: boolean;
  /** 0 to 1: how happy. */
  joy: number;
  /** Which way the head is turned, on top of looking around. */
  look: number;
  /** Where a new part was let go, so it flies in from there. */
  from: [number, number] | null;
}
export const newPose = (o: Partial<Pose> = {}): Pose => ({ drive: 0, up: 0, turn: 0, power: 1, boxes: 0, held: false, joy: 0, look: 0, from: null, ...o });

/** Where a tread link is, `k` of the way around. */
function tread(k: number): [number, number, number] {
  const [h, r] = [0.21, 0.165];
  const u = (((k % 1) + 1) % 1) * 2;
  if (u < 0.5) return [h - 4 * h * u, r, 0];
  if (u < 1) return [-h - r * Math.sin((u - 0.5) * 2 * Math.PI), r * Math.cos((u - 0.5) * 2 * Math.PI), (u - 0.5) * 2 * Math.PI];
  if (u < 1.5) return [-h + 4 * h * (u - 1), -r, Math.PI];
  const a = (u - 1.5) * 2 * Math.PI;
  return [h + r * Math.sin(a), -r * Math.cos(a), Math.PI + a];
}
/** Which spot on the rack a package sits in: up the front column first. */
const crateAt = (i: number): [number, number, number] => (i < 3 ? [0, 0.34 * i + 0.018, -0.2] : [0, 0.34 * (i - 3) + 0.018, -0.56]);

export function Bot({ robot, pose, still = false }: { robot: Robot; pose: React.RefObject<Pose>; still?: boolean }) {
  const kit = useParts("factory");
  const looks = useParts("robot");
  const lit = useMemo(() => new THREE.MeshBasicMaterial({ vertexColors: true }), []);
  const glow = useRef(lit);
  const top = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const arms = useRef<(THREE.Group | null)[]>([]);
  const feet = useRef<THREE.Group>(null);
  const turning = useRef<(THREE.Object3D | null)[]>([]);
  const segs = useRef<(THREE.Group | null)[]>([]);
  const hand = useRef<THREE.Group>(null);
  const rack = useRef<THREE.Group>(null);
  const crates = useRef<(THREE.Group | null)[]>([]);
  const held = useRef<THREE.Group>(null);
  const cells = useRef<(THREE.Group | null)[]>([]);
  const w = useRef({ gone: 0, high: LOW, look: [robot.feet, robot.rack, robot.body, robot.head, robot.cells], pop: [9, 9, 9, 9, 9], from: null as [number, number] | null });

  useFrame(({ clock }, dt) => {
    const p = pose.current;
    const s = w.current;
    const step = Math.min(dt, 0.05);
    const t = still ? 0 : clock.elapsedTime;
    const now = [robot.feet, robot.rack, robot.body, robot.head, robot.cells];
    now.forEach((v, i) => {
      if (v === s.look[i]) return;
      s.pop[i] = v < s.look[i] && i === 4 ? 9 : 0;
      s.from = p.from;
    });
    s.look = now;
    s.gone += p.drive * step;
    const g = s.gone / SIZE;

    // A new part flies in from wherever it was let go, and lands with a squash.
    [feet, rack, top, head].forEach((r, i) => {
      const o = r.current;
      if (!o) return;
      const k = still ? 1 : clamp((s.pop[i] += step) / 0.38, 0, 1);
      const away = (1 - k) ** 2;
      const [fx, fy] = s.from ?? [0, i === 0 ? -0.7 : 0.9];
      const home = o.userData.home as [number, number, number];
      const land = s.pop[i] < 0.75 && !still ? Math.sin(clamp((s.pop[i] - 0.38) / 0.37, 0, 1) * Math.PI) * 0.13 : 0;
      o.position.set(home[0] + fx * away, home[1] + fy * away, home[2] + away * 0.7);
      o.scale.set(1 + land, 1 - land, 1 + land);
    });

    // Feet.
    if (robot.feet === 0) turning.current.forEach((o) => o && (o.rotation.x = g / 0.21));
    if (robot.feet === 1)
      turning.current.forEach((o, i) => {
        if (!o) return;
        const [z, y, a] = tread((i % LINKS) / LINKS + g / 1.88);
        o.position.set(i < LINKS ? 0.3 : -0.3, y - 0.27, z);
        o.rotation.x = -a;
      });
    if (robot.feet === 2)
      turning.current.forEach((o, i) => {
        if (!o) return;
        const a = g * 5.2 + (i === 0 || i === 3 ? 0 : Math.PI);
        const go = clamp(Math.abs(p.drive) * 2, 0, 1);
        o.rotation.x = -Math.sin(a) * 0.42 * go;
        o.position.y = -0.06 + Math.max(0, Math.cos(a)) * 0.09 * go;
      });

    // Body: a slow breath, a bounce on the move, a droop with no power.
    const b = top.current!;
    const droop = 1 - p.power;
    b.position.y += still ? 0 : Math.sin(t * 2) * 0.008 * p.power + Math.abs(Math.sin(g * 5.2)) * (robot.feet === 2 ? 0.035 : 0.012) * clamp(Math.abs(p.drive), 0, 1);
    b.rotation.z = p.joy * Math.sin(t * 9) * 0.13;
    head.current!.rotation.x = damp(head.current!.rotation.x, droop * 0.5, 5, step);
    head.current!.rotation.y = p.look * p.power + (still ? 0 : Math.sin(t * 0.7) * 0.2 * p.power);
    head.current!.rotation.z = p.joy * -Math.sin(t * 9) * 0.3 + Math.sin(t * 0.9) * 0.04 * p.power;
    arms.current.forEach((a, i) => a && (a.rotation.z = damp(a.rotation.z, p.joy ? 1.9 + Math.sin(t * 11 + i) * 0.5 : 0.07 + Math.sin(t * 2 + i) * 0.04 * p.power, 12, step)));
    const v = 0.22 + 0.78 * p.power;
    glow.current.color.setRGB(v, v, v);

    // The lifting arm: each section slides out of the one below.
    s.high = still ? robot.reach : damp(s.high, robot.reach, 12, step);
    const out = (s.high - LOW) * SEG * p.up;
    const full = HIGH - LOW;
    segs.current.forEach((o, i) => {
      if (!o) return;
      o.position.y = MAST + 1.29 - SEG + Math.max(0, out - i * SEG);
      o.visible = i === 0 || out > i * SEG + 0.01;
      o.scale.set(1 - (i / full) * 0.35, 1, 1 - (i / full) * 0.35);
    });
    hand.current!.position.y = MAST + 1.29 + out;
    hand.current!.rotation.y = Math.PI * (1 - p.turn);
    held.current!.visible = p.held;
    crates.current.forEach((o, i) => {
      if (!o) return;
      const on = i < p.boxes;
      const size = still ? Number(on) : clamp(o.scale.x + (on ? 7 : -9) * step, 0, 1);
      o.scale.setScalar(size);
      o.position.y = crateAt(i)[1] + (1 - size) * 0.5;
      o.visible = size > 0.02;
    });
    cells.current.forEach((o, i) => o && (o.scale.setScalar(damp(o.scale.x, i < robot.cells ? 1 : 0, 14, step)), (o.visible = o.scale.x > 0.03)));
  });

  return (
    <group scale={SIZE}>
      <group ref={feet} userData={{ home: [0, 0.46, 0] }}>
        <Model parts={kit[["wheels", "tracks", "hip"][robot.feet]]} glow={lit} />
        {robot.feet === 0 &&
          PEGS.map(([x, z], i) => (
            <group key={`w${i}`} position={[x * 0.36, -0.25, z * 0.23]} ref={(o) => void (turning.current[i] = o)}>
              <Model parts={kit.wheel} />
            </group>
          ))}
        {robot.feet === 1 &&
          Array.from({ length: LINKS * 2 }, (_, i) => (
            <group key={`t${i}`} ref={(o) => void (turning.current[i] = o)}>
              <Model parts={kit.link} />
            </group>
          ))}
        {robot.feet === 2 &&
          PEGS.map(([x, z], i) => (
            <group key={`l${i}`} position={[x * 0.27, -0.06, z * 0.22]} ref={(o) => void (turning.current[i] = o)}>
              <group rotation={[0, x > 0 ? 0 : Math.PI, 0]}>
                <Model parts={kit.leg} />
              </group>
            </group>
          ))}
      </group>
      <group ref={top} userData={{ home: [0, 0.52, 0] }}>
        <Model parts={looks[`b${robot.body}`]} glow={lit} />
        {[-1, 1].map((x, i) => (
          <group key={x} position={[x * 0.34, 0.52, 0]} scale={[x, 1, 1]}>
            <group ref={(o) => void (arms.current[i] = o)}>
              <Model parts={looks[`a${robot.body}`]} />
            </group>
          </group>
        ))}
        <group ref={head} userData={{ home: [0, 0.7, 0] }}>
          <Model parts={looks[`h${robot.head}`]} glow={lit} />
        </group>
      </group>
      {robot.cells > 0 && (
        <group position={[-0.4, 0.6, 0]}>
          <Model parts={kit.pack} />
          {Array.from({ length: 6 }, (_, i) => (
            <group key={i} position={[-0.045, 0.015, 0.275 - i * 0.11]} scale={0.01} ref={(o) => void (cells.current[i] = o)}>
              <Model parts={kit.cell} glow={lit} />
            </group>
          ))}
        </group>
      )}
      <group position={[0, MAST, -0.45]}>
        <Model parts={kit.mast} />
      </group>
      <group position={[0, 0, -0.45]}>
        {Array.from({ length: HIGH - LOW }, (_, i) => (
          <group key={i} ref={(o) => void (segs.current[i] = o)}>
            <Model parts={kit.seg} />
          </group>
        ))}
        <group ref={hand}>
          <Model parts={kit.claw} />
          <group ref={held} position={[0, 0.04, 0.2]} visible={false}>
            <Model parts={kit.crate} />
          </group>
        </group>
      </group>
      <group ref={rack} userData={{ home: [0, 0.5, -0.5] }}>
        <Model parts={kit[`rack${robot.rack}`]} />
        {Array.from({ length: 5 }, (_, i) => (
          <group key={i} position={crateAt(i)} scale={0.01} visible={false} ref={(o) => void (crates.current[i] = o)}>
            <Model parts={kit.crate} />
          </group>
        ))}
      </group>
    </group>
  );
}
