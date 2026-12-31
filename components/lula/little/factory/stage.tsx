"use client";

// The two places in the factory: the workshop, where a robot gets built, and the
// road outside, where it gets tested. The road acts out what lib/lula/little/factory.ts
// already worked out, so what a kid sees is always what really happened.

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { HOLDS, LOW, HIGH, type Job, type Outcome, type Robot } from "@/lib/lula/little/factory";
import { sfx } from "@/lib/lula/sound";
import { softDot } from "@/components/lula/planet/planet";
import { Land, Model, useParts } from "@/components/lula/little/sync/lands";
import { ease, pin, ToyCanvas, type StageProps } from "@/components/lula/little/sync/toy-kit";
import { BLOCK, Bot, newPose, type Pose } from "./bot";

const { damp, clamp } = THREE.MathUtils;
/** How the wall and the table are turned, so you can see them from the road. */
const ANGLE = -0.62;
/** One square of road. */
const SQUARE = 1.2;
const EDGE = 1.7;
const SPEED = [2, 1.6, 1.5] as const;
const PAINTS = ["#ffbe3d", "#f0694c", "#2fb59b", "#3f8fe0", "#fffdf5"];

export type Phase = "build" | "load" | "run";
export interface FactoryView {
  phase: Phase;
  job: Job;
  robot: Robot;
  loaded: number;
  outcome: Outcome | null;
  /** Set while somebody is working on the arm: it goes up, and the ruler comes out. */
  arm: boolean;
  /** How far they've turned the robot on its stand. */
  spin: React.RefObject<number>;
  /** Where a dragged part was let go. */
  from: React.RefObject<[number, number] | null>;
  /** The button that rides on the hand, and how many pixels one block is right now. */
  hand: React.RefObject<HTMLButtonElement | null>;
  block: React.RefObject<number>;
  onSquare: (i: number) => void;
  onDrop: (n: number) => void;
  onEnd: () => void;
}

/** Eases the camera to wherever it should be looking. */
function useCamera() {
  const at = useRef<number[] | null>(null);
  return (camera: THREE.Camera, size: { width: number; height: number }, want: { x: number; y: number; z?: number; wide: number; tall: number; side?: number; lift?: number }, step: number, cut = false) => {
    const cam = camera as THREE.PerspectiveCamera;
    const half = Math.tan((cam.fov * Math.PI) / 360);
    const D = Math.max(want.wide / 2 / (half * (size.width / size.height)), want.tall / 2 / half);
    const goal = [want.x, want.y, want.z ?? 0, D, want.side ?? 0, want.lift ?? 0.16];
    at.current = !at.current || cut ? goal : at.current.map((v, i) => damp(v, goal[i], 4, step));
    const [x, y, z, d, side, lift] = at.current;
    cam.position.set(x + side * d, y + lift * d, z + d);
    cam.lookAt(x, y, z);
  };
}

/** A handful of bits that fly up and fall: sparks, mud, water, confetti. */
export interface Pop {
  key: number;
  at: [number, number, number];
  colors: string[];
  wide: number;
}
export function Burst({ pop, many = 36 }: { pop: React.RefObject<Pop>; many?: number }) {
  const mesh = useRef<THREE.InstancedMesh>(null);
  const run = useRef({ key: 0, t: 99, bits: Array.from({ length: many }, () => [0, 0, 0, 0]) });
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const hold = useRef(tmp);
  useFrame((_, dt) => {
    const r = run.current;
    const m = mesh.current!;
    const p = pop.current;
    if (p.key !== r.key) {
      r.key = p.key;
      r.t = 0;
      r.bits = r.bits.map(() => [(Math.random() - 0.5) * 2 * p.wide, 1.6 + Math.random() * 2.2 * Math.min(1.4, p.wide), (Math.random() - 0.3) * 1.6 * p.wide, Math.random() * 6]);
      r.bits.forEach((_, i) => m.setColorAt(i, new THREE.Color(p.colors[i % p.colors.length])));
      m.instanceColor!.needsUpdate = true;
    }
    m.visible = r.t < 2.4;
    if (!m.visible) return;
    r.t += Math.min(dt, 0.05);
    const o = hold.current;
    r.bits.forEach(([x, y, z, a], i) => {
      o.position.set(p.at[0] + x * r.t, p.at[1] + y * r.t - 2.3 * r.t * r.t, p.at[2] + z * r.t);
      o.rotation.set(a + r.t * 7, a + r.t * 5, a);
      o.scale.setScalar(Math.max(0, 1 - r.t / 2.2));
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={mesh} args={[undefined, undefined, many]} frustumCulled={false}>
      <boxGeometry args={[0.07, 0.07, 0.025]} />
      <meshBasicMaterial />
    </instancedMesh>
  );
}

/** Numbers for the ruler. */
function useNumbers() {
  const made = useMemo(() => {
    const font = `${getComputedStyle(document.querySelector(".lula")!).getPropertyValue("--font-pop") || "Arial"}, sans-serif`;
    return Array.from({ length: HIGH }, (_, i) => {
      const c = document.createElement("canvas");
      c.width = c.height = 128;
      const g = c.getContext("2d")!;
      g.fillStyle = "#101d38";
      g.font = `700 104px ${font}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillText(String(i + 1), 64, 70);
      const t = new THREE.CanvasTexture(c);
      t.colorSpace = THREE.SRGBColorSpace;
      return t;
    });
  }, []);
  useEffect(() => () => made.forEach((t) => t.dispose()), [made]);
  return made;
}

/** More floor in front, for tall screens. */
export function Floor() {
  return (
    <mesh position={[0, -0.17, 4]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[24, 12]} />
      <meshStandardMaterial color="#d98f4e" roughness={0.7} envMapIntensity={0.35} />
    </mesh>
  );
}

function Workshop({ robot, arm, spin, from, hand, block, still }: FactoryView & { still: boolean }) {
  const kit = useParts("factory");
  const looks = useParts("robot");
  const numbers = useNumbers();
  const pose = useRef<Pose>(newPose());
  const pop = useRef<Pop>({ key: 0, at: [0, 0, 0], colors: PAINTS, wide: 0.5 });
  const table = useRef<THREE.Group>(null);
  const ruler = useRef<THREE.Group>(null);
  const line = useRef<THREE.Group>(null);
  const lamp = useRef<THREE.Sprite>(null);
  const was = useRef({ robot, high: robot.reach, out: Number(arm), t: 9, first: true });
  const aim = useCamera();
  useFrame(({ camera, size }, dt) => {
    const step = Math.min(dt, 0.05);
    const w = was.current;
    const p = pose.current;
    p.from = from.current;
    if (w.robot !== robot) {
      const what = (["feet", "rack", "body", "head", "cells"] as const).find((k) => robot[k] !== w.robot[k]);
      if (what && !(what === "cells" && robot.cells < w.robot.cells)) {
        const at = { feet: 0.2, rack: 0.6, body: 0.6, head: 1, cells: 0.45 }[what];
        pop.current = { key: pop.current.key + 1, at: [0, at, 0.35], colors: PAINTS, wide: 0.55 };
        w.t = 0;
      }
      w.robot = robot;
    }
    w.t += step;
    w.out = still ? Number(arm) : damp(w.out, Number(arm), 5, step);
    p.up = p.turn = w.out;
    w.high = damp(w.high, robot.reach, 12, step);
    table.current!.rotation.y = damp(table.current!.rotation.y, (arm ? 0.35 : 0.62) + spin.current, still ? 60 : 8, step);
    aim(camera, size, arm ? { x: 0.42, y: 2.04, wide: 2.75, tall: 4.75, lift: 0.05 } : { x: 0, y: 0.7, wide: 1.8, tall: 1.75, lift: 0.2 }, step, w.first || still);
    w.first = false;
    ruler.current!.scale.y = Math.max(0.001, w.out);
    ruler.current!.visible = w.out > 0.02;
    const top = (LOW + (w.high - LOW) * w.out) * BLOCK;
    line.current!.position.y = top;
    line.current!.visible = w.out > 0.8;
    if (lamp.current) lamp.current.material.opacity = 0.3 + Math.max(0, 0.45 - w.t) * 0.8;
    pin(hand.current, [0, top + 0.12, 0], camera, size, 92);
    const a = new THREE.Vector3(0, top, 0).project(camera).y;
    const b = new THREE.Vector3(0, top + BLOCK, 0).project(camera).y;
    // The page reads this to turn a finger's drag into blocks. React never does.
    // eslint-disable-next-line react-hooks/immutability
    block.current = Math.max(12, ((b - a) / 2) * size.height);
  });
  return (
    <>
      <hemisphereLight args={["#ffffff", "#e8a25c", 0.55]} />
      <directionalLight position={[-2.5, 4, 4.5]} intensity={1.15} color="#fff1d6" />
      <Floor />
      <group position={[0, -0.06, -0.35]}>
        <Model parts={kit.shop} />
      </group>
      <sprite ref={lamp} position={[0, 0.95, -1.4]} scale={4.2}>
        <spriteMaterial map={softDot()} color="#ffe2a0" transparent depthWrite={false} blending={THREE.AdditiveBlending} />
      </sprite>
      <group scale={[0.86, 0.7, 0.86]}>
        <Model parts={looks.stand} />
      </group>
      <group ref={table}>
        <Bot robot={robot} pose={pose} still={still} />
      </group>
      <group ref={ruler} position={[1.12, 0, -0.35]}>
        {numbers.map((n, i) => (
          <group key={i} position={[0, i * BLOCK, 0]}>
            <group scale={[0.42, 1, 1]}>
              <Model parts={kit.block} />
            </group>
            <mesh position={[0, 0.2, 0.178]}>
              <planeGeometry args={[0.31, 0.31]} />
              <meshBasicMaterial map={n} transparent />
            </mesh>
          </group>
        ))}
      </group>
      <group ref={line} visible={false}>
        <mesh position={[0.62, 0, -0.1]}>
          <boxGeometry args={[1, 0.035, 0.035]} />
          <meshBasicMaterial color="#ff7a3d" />
        </mesh>
      </group>
      <Burst pop={pop} />
    </>
  );
}

function Outside({ phase, job, robot, loaded, outcome, onSquare, onDrop, onEnd, still }: FactoryView & { still: boolean }) {
  const kit = useParts("factory");
  const pose = useRef<Pose>(newPose({ look: -0.75 }));
  const me = useRef<THREE.Group>(null);
  const free = useRef<THREE.Group>(null);
  const down = useRef<(THREE.Group | null)[]>([]);
  const pop = useRef<Pop>({ key: 0, at: [0, 0, 0], colors: PAINTS, wide: 1 });
  const aim = useCamera();
  const far = useRef<THREE.Group>(null);
  const run = useRef({ x: 0, square: -1, t: 0, stage: "wait" as "wait" | "go" | "stuck" | "give" | "end", put: 0, sank: 0, first: true, ended: false, said: 0 });
  const n = job.road.length;
  const end = EDGE + n * SQUARE;
  const stop = end + (job.shelf ? 1 : 0.95);
  const carry = Math.min(loaded, HOLDS[robot.rack]);
  const wall: [number, number, number] = [end + 2.15, 0, -0.55];
  const spots = useMemo(() => {
    const turn = new THREE.Euler(0, ANGLE, 0);
    return Array.from({ length: 5 }, (_, i) => {
      const x = (i - (Math.max(1, carry) - 1) / 2) * 0.2;
      const v = job.shelf ? new THREE.Vector3(x, job.shelf * BLOCK, 0.42) : new THREE.Vector3(x, 0.415, 0.02);
      return v.applyEuler(turn).add(job.shelf ? new THREE.Vector3(end + 2.15, 0, -0.55) : new THREE.Vector3(end + 1.95, 0, -0.1));
    });
  }, [job.shelf, end, carry]);
  const from = useRef(new THREE.Vector3());

  useFrame(({ camera, size }, dt) => {
    const step = Math.min(dt, 0.05);
    const r = run.current;
    const p = pose.current;
    const g = me.current!;
    const finish = () => {
      if (r.ended) return;
      r.ended = true;
      onEnd();
    };
    const boom = (colors: string[], wide: number, y = 0.15) => (pop.current = { key: pop.current.key + 1, at: [g.position.x, y, 0.2], colors, wide });
    if (phase === "run" && r.stage === "wait" && outcome) {
      r.stage = "go";
      sfx.beep();
    }
    const bad = outcome && !outcome.ok ? outcome : null;
    const road = bad && bad.at < n ? EDGE + bad.at * SQUARE + (bad.why === "power" ? -0.05 : 0.45) : stop;
    if (r.stage === "wait") p.boxes = Math.min(loaded, HOLDS[robot.rack]);
    if (r.stage === "go") {
      const left = road - r.x;
      // Slows down for the last bit, unless it's about to get stuck.
      const v = still ? 999 : SPEED[robot.feet] * (bad && bad.at < n && bad.why !== "power" ? 1 : clamp(left * 1.6 + 0.12, 0, 1)) * clamp(r.t * 2 + 0.15, 0, 1);
      r.t += step;
      r.x = Math.min(road, r.x + v * step);
      p.drive = still ? 0 : v;
      const square = Math.floor((r.x - EDGE) / SQUARE);
      while (r.square < Math.min(square, n - 1)) onSquare(++r.square);
      if (road - r.x < 0.01) {
        r.t = 0;
        r.stage = bad && bad.at < n ? "stuck" : "give";
        p.drive = 0;
        if (r.stage === "stuck") {
          if (bad!.why === "mud") (sfx.slip(), boom(["#6b3f22", "#8a5532"], 0.8));
          if (bad!.why === "pond") (sfx.splash(), boom(["#8fe0f5", "#ffffff", "#2fa8cf"], 1));
          if (bad!.why === "power") sfx.down();
        }
      }
    }
    if (r.stage === "stuck") {
      r.t += step;
      const k = still ? 1 : ease(clamp(r.t / 0.6, 0, 1));
      if (bad!.why === "mud") {
        // It tries. It really does.
        p.drive = r.t < 1.9 && !still ? 2.6 : 0;
        r.sank = k * 0.13;
        g.rotation.z = Math.sin(r.t * 13) * 0.025 * Number(r.t < 1.9) + k * 0.05;
        if (!still && Math.floor(r.t / 0.6) > r.said && r.t < 1.9) (r.said++, boom(["#6b3f22", "#8a5532"], 0.8));
      }
      if (bad!.why === "pond") {
        r.sank = k * 0.36;
        g.rotation.z = -k * 0.34;
        g.rotation.x = k * 0.16;
      }
      if (bad!.why === "power") p.power = 1 - k;
      if (r.t > 2.2) finish();
    }
    const box = free.current!;
    box.visible = false;
    if (r.stage === "give") {
      r.t += step * (carry > 3 ? 1.25 : 1);
      const LAP = job.shelf ? 1.7 : 1.15;
      const i = still ? carry : Math.floor(r.t / LAP);
      const u = (r.t % LAP) / LAP;
      const off = bad?.why === "low" || bad?.why === "high";
      if (off && (still || u > 0.55 || i > 0)) {
        // Right height or not, it holds the box up there so everybody can see.
        p.up = p.turn = 1;
        p.held = true;
        p.boxes = carry - 1;
        g.rotation.y = Math.PI / 2 + (still ? 0 : Math.sin(r.t * 5) * 0.05);
        if (!r.said) (r.said++, sfx.wrong());
        if (r.t > LAP * 0.55 + 1.7) finish();
      } else if (i < carry) {
        const up = ease(clamp((u - 0.12) / 0.42, 0, 1)) * (1 - ease(clamp((u - 0.76) / 0.24, 0, 1)));
        p.up = job.shelf ? up : 0;
        p.turn = up;
        p.boxes = carry - i - (u > 0.06 ? 1 : 0);
        p.held = u > 0.06 && u < 0.56;
        if (u >= 0.56) {
          const k = clamp((u - 0.56) / 0.2, 0, 1);
          from.current.set(g.position.x - 0.1, (job.shelf ? robot.reach : LOW) * BLOCK + 0.02, 0);
          box.position.lerpVectors(from.current, spots[i], ease(k));
          box.position.y += Math.sin(k * Math.PI) * 0.22;
          box.visible = k < 1;
          if (k >= 1 && r.put === i) {
            r.put = i + 1;
            onDrop(r.put);
          }
        }
      } else {
        p.up = p.turn = 0;
        p.held = false;
        p.boxes = 0;
        if (still && r.put < carry) onDrop((r.put = carry));
        r.t = 0;
        r.stage = "end";
        if (outcome?.ok && !still) boom(PAINTS, 1.7, 0.9);
      }
    }
    if (r.stage === "end") {
      r.t += step;
      p.joy = damp(p.joy, outcome?.ok && !still ? 1 : 0, 6, step);
      if (r.t > (outcome?.ok ? 1.5 : 0.7)) finish();
    }
    down.current.forEach((o, i) => o && (o.visible = i < r.put));
    const tile = job.road[clamp(Math.floor((r.x - EDGE) / SQUARE), 0, n - 1)];
    const on = r.x > EDGE && r.x < end;
    r.sank = r.stage === "go" ? damp(r.sank, on && tile === "mud" ? 0.03 : 0, 8, step) : r.sank;
    g.position.set(r.x, -r.sank, 0);
    // The camera rides along, then backs up to see the whole wall.
    const near = clamp((r.x - (end - 1.2)) / 1.8, 0, 1);
    const tall = job.shelf ? job.shelf * BLOCK + 1.95 : 2.2;
    const mix = (a: number, b: number) => a + (b - a) * ease(near);
    const start = phase === "load";
    aim(camera, size, start ? { x: -0.2, y: 0.55, wide: 2.7, tall: 2, side: -0.12, lift: 0.2 } : { x: mix(r.x + 0.45, end + 1.6), y: mix(0.6, tall / 2 - 0.1), wide: mix(3.4, 3.1), tall: mix(2.5, tall), side: mix(-0.1, -0.16), lift: mix(0.2, 0.1) }, step, r.first || still);
    r.first = false;
    far.current!.position.x = r.x * 0.82;
  });
  return (
    <>
      <hemisphereLight args={["#eaf6ff", "#9fd98a", 0.5]} />
      <directionalLight position={[-3, 5, 4]} intensity={1.25} color="#fff1d6" />
      <group ref={far}>
        <group position={[-4.5, -1.6, -11]} scale={2.1}>
          <Land name="small" />
        </group>
        <group position={[5, -2.2, -14]} scale={2.4}>
          <Land name="wind" />
        </group>
        {[[-6, -2.6, -7, 7], [1, -3.1, -8, 9], [7, -2.7, -7, 8], [-2, 3.2, -15, 6], [9, 4, -16, 7]].map(([x, y, z, k], i) => (
          <sprite key={i} position={[x, y, z]} scale={[k, k * 0.42, 1]}>
            <spriteMaterial map={softDot()} color="#ffffff" transparent opacity={0.85} depthWrite={false} />
          </sprite>
        ))}
      </group>
      <Model parts={kit.yard} />
      {[[-1.15, 0, 0.35], [-1.0, 0, 0.6], [-1.32, 0, 0.62], [-1.12, 0.17, 0.5]].map((at, i) => (
        <group key={i} position={at as [number, number, number]} rotation={[0, i * 0.5, 0]} scale={0.62}>
          <Model parts={kit.crate} />
        </group>
      ))}
      {job.road.map((t, i) => (
        <group key={i} position={[EDGE + (i + 0.5) * SQUARE, 0, 0]}>
          <Model parts={kit[t]} />
        </group>
      ))}
      <group position={[end + 1.7, 0, 0]} scale={[-1, 1, 1]}>
        <Model parts={kit.yard} />
      </group>
      {job.shelf ? (
        <group position={wall} rotation={[0, ANGLE, 0]}>
          {Array.from({ length: job.shelf + 2 }, (_, i) => (
            <group key={i} position={[0, i * BLOCK, 0]}>
              <Model parts={i === job.shelf! + 1 ? kit.window : kit.block} />
              {/* A line under every block, so they can be counted. */}
              <mesh position={[0, 0, 0]}>
                <boxGeometry args={[1.54, 0.035, 0.38]} />
                <meshBasicMaterial color="#c4762f" />
              </mesh>
            </group>
          ))}
          <group position={[0, (job.shelf + 2) * BLOCK, 0]}>
            <Model parts={kit.top} />
          </group>
          <group position={[0, job.shelf * BLOCK, 0.42]}>
            <Model parts={kit.shelf} />
          </group>
        </group>
      ) : (
        <group position={[end + 1.95, 0, -0.1]} rotation={[0, ANGLE, 0]}>
          <Model parts={kit.table} />
        </group>
      )}
      {spots.map((at, i) => (
        <group key={i} position={at} rotation={[0, ANGLE, 0]} scale={0.62} visible={false} ref={(o) => void (down.current[i] = o)}>
          <Model parts={kit.crate} />
        </group>
      ))}
      <group ref={free} scale={0.62} visible={false}>
        <Model parts={kit.crate} />
      </group>
      <group ref={me}>
        <mesh position={[-0.12, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.35, 0.95]} />
          <meshBasicMaterial map={softDot()} color="#0b1433" transparent opacity={0.7} depthWrite={false} />
        </mesh>
        <group rotation={[0, Math.PI / 2, 0]}>
          <Bot robot={robot} pose={pose} still={still} />
        </group>
      </group>
      <Burst pop={pop} many={60} />
    </>
  );
}

export default function FactoryStage({ awake, onReady, trip, ...props }: FactoryView & StageProps & { /** A new number starts the road over. */ trip: number }) {
  return (
    <ToyCanvas awake={awake} onReady={onReady}>
      {props.phase === "build" ? <Workshop {...props} /> : <Outside key={trip} {...props} />}
    </ToyCanvas>
  );
}
