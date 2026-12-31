"use client";

// The little world on the machine. lib/lula/little/weather.ts works out what
// each day does; this only acts it out, so what a kid sees is what happened.
// Models: Franchise/launch_2027/keep_it_cool/art_02/weather.py.

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Day, Job, Result, World } from "@/lib/lula/little/weather";
import { sfx } from "@/lib/lula/sound";
import { Burst, type Pop } from "@/components/lula/little/factory/stage";
import { LostBot } from "@/components/lula/little/rescue/cast";
import { Model, useParts } from "@/components/lula/little/sync/lands";
import { ease, ToyCanvas, type StageProps } from "@/components/lula/little/sync/toy-kit";

const { damp, clamp, lerp, smoothstep } = THREE.MathUtils;
const PAINTS = ["#ffbe3d", "#f0694c", "#2fb59b", "#3f8fe0", "#fffdf5"];
/** How long one day takes to watch, in seconds. */
const LONG = 3.6;

/* ---------- the shape of the ground, the same as in weather.py ---------- */
const POND = { x: 0.5, z: 0.85 };
function ground(x: number, z: number) {
  const s = (a: number, b: number, v: number) => smoothstep(v, a, b);
  const d = Math.hypot(x - POND.x, (z - POND.z) * 1.12);
  const h = Math.hypot((x - 1.35) / 1.35, (z + 1.35) / 1.05);
  return -0.55 * (1 - s(0.35, 1.12, d)) + 1.05 * (1 - s(0, 1, h));
}
const water = (pond: number) => -0.52 + Math.min(pond, 9.4) * 0.048;

export interface WeatherView {
  job: Pick<Job, "id" | "goal" | "plant" | "dials">;
  world: World;
  /** The day being acted out. */
  play: Result | null;
  /** What just happened, until the next day starts. */
  last: Result | null;
  /** How the dials are set right now. */
  day: Day;
  won: boolean;
  /** How far they've turned it with a finger. */
  turn: React.RefObject<number>;
  onEnd: () => void;
}
type Kit = ReturnType<typeof useParts>;
/** What the sky is doing this frame. Every piece reads it. */
interface Now {
  light: number;
  rain: number;
  snow: number;
  wind: number;
  cold: number;
  /** How far into the day, 0 to 1. Zero when nothing is playing. */
  k: number;
  world: World;
}
type NowRef = React.RefObject<Now>;

/* ---------- the sky ---------- */

function Sun({ kit, now, still }: { kit: Kit; now: NowRef; still: boolean }) {
  const all = useRef<THREE.Group>(null);
  const rays = useRef<THREE.Group>(null);
  const angle = useRef(2.15);
  useFrame(({ clock }, dt) => {
    const { k, light } = now.current;
    // Up on one side, down on the other, and back to the morning.
    const goal = k ? lerp(2.5, 0.6, k) : 2.15;
    angle.current = still ? 2.15 : k ? goal : damp(angle.current, goal, 4, Math.min(dt, 0.05));
    const a = angle.current;
    all.current!.position.set(3.55 * Math.cos(a), 3.55 * Math.sin(a) - 0.55, -0.05);
    all.current!.scale.setScalar(0.34 + light * 0.17);
    rays.current!.scale.setScalar(Math.max(0.001, smoothstep(light, 0.4, 2.4) * (1 + (still ? 0 : Math.sin(clock.elapsedTime * 2.4) * 0.04))));
    rays.current!.rotation.z = still ? 0 : clock.elapsedTime * 0.25;
  });
  return (
    <>
      <Model parts={kit.rail_all} />
      <group ref={all}>
        <Model parts={kit.sun} />
        <group ref={rays}>
          <Model parts={kit.rays} />
        </group>
      </group>
    </>
  );
}

const SPOTS: [number, number, number][] = [[-1.25, 2.3, 0.1], [1.35, 2.35, -0.3], [0.1, 2.62, -0.7]];
function Clouds({ kit, now, many, gray, still }: { kit: Kit; now: NowRef; many: number; gray: boolean; still: boolean }) {
  const all = useRef<(THREE.Group | null)[]>([]);
  const at = useRef([0, 0, 0]);
  useFrame(({ clock }, dt) => {
    all.current.forEach((g, i) => {
      if (!g) return;
      const v = (at.current[i] = damp(at.current[i], i < many ? 1 : 0, still ? 99 : 5, Math.min(dt, 0.05)));
      const t = still ? 0 : clock.elapsedTime;
      g.visible = v > 0.02;
      g.position.set(SPOTS[i][0] - (1 - v) * 2.4 + Math.sin(t * 0.5 + i * 2) * (0.08 + now.current.wind * 0.07), SPOTS[i][1] + Math.sin(t * 0.8 + i) * 0.03, SPOTS[i][2]);
      g.scale.setScalar(v * 1.05);
    });
  });
  return SPOTS.map((_, i) => (
    <group key={i} ref={(o) => void (all.current[i] = o)}>
      <group visible={!gray}>
        <Model parts={kit.cloud} />
      </group>
      <group visible={gray}>
        <Model parts={kit.gray} />
      </group>
    </group>
  ));
}

const DROPS = 130;
/** Rain and snow. The same drops, falling fast or drifting. */
function Falling({ now, still }: { now: NowRef; still: boolean }) {
  const wet = useRef<THREE.InstancedMesh>(null);
  const icy = useRef<THREE.InstancedMesh>(null);
  const bits = useMemo(() => Array.from({ length: DROPS }, (_, i) => ({ a: i * 2.39996, r: Math.sqrt((i + 0.5) / DROPS) * 2.75, t: (i * 0.618) % 1 })), []);
  const tmp = useRef(new THREE.Object3D());
  useFrame(({ clock }) => {
    const n = now.current;
    const t = still ? 0 : clock.elapsedTime;
    for (const [mesh, much, speed] of [[wet.current!, n.rain, 1.5], [icy.current!, n.snow, 0.33]] as const) {
      const many = Math.round((much / 3) * DROPS);
      mesh.visible = many > 0;
      if (!many) continue;
      const slow = speed < 1;
      for (let i = 0; i < DROPS; i++) {
        const b = bits[(i * 47) % DROPS];
        const k = (b.t + t * speed) % 1;
        const x = Math.cos(b.a) * b.r + (slow ? Math.sin(t * 1.4 + b.a) * 0.15 : 0);
        const z = Math.sin(b.a) * b.r * 0.95;
        const o = tmp.current;
        o.position.set(x, lerp(2.25, Math.max(ground(x, z), water(n.world.pond)), k), z);
        o.scale.setScalar(i < many ? 1 : 0);
        o.updateMatrix();
        mesh.setMatrixAt(i, o.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
  });
  return (
    <>
      <instancedMesh ref={wet} args={[undefined, undefined, DROPS]} frustumCulled={false} visible={false}>
        <capsuleGeometry args={[0.018, 0.16, 2, 6]} />
        <meshBasicMaterial color="#2f8fe6" />
      </instancedMesh>
      <instancedMesh ref={icy} args={[undefined, undefined, DROPS]} frustumCulled={false} visible={false}>
        <icosahedronGeometry args={[0.042, 1]} />
        <meshBasicMaterial color="#ffffff" />
      </instancedMesh>
    </>
  );
}

/** Long white curls that blow across. */
function Wind({ now, still }: { now: NowRef; still: boolean }) {
  const curl = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.9, 0, 0], [-0.3, 0.05, 0], [0.35, 0, 0], [0.75, 0.12, 0], [0.62, 0.3, 0], [0.42, 0.2, 0]].map((p) => new THREE.Vector3(...p))), 36, 0.02, 6), []);
  useEffect(() => () => curl.dispose(), [curl]);
  const all = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const w = now.current.wind;
    all.current.forEach((m, i) => {
      if (!m) return;
      const k = ((still ? 0.4 : clock.elapsedTime * (0.12 + w * 0.13)) + i * 0.37) % 1;
      m.visible = w > 0.4 && i < Math.round(w * 2);
      m.position.set(lerp(-3.4, 3.4, k), 0.75 + ((i * 0.53) % 1) * 1.5, 1.6 - i * 0.55);
      (m.material as THREE.MeshBasicMaterial).opacity = Math.sin(k * Math.PI) * 0.9;
    });
  });
  return [0, 1, 2, 3, 4, 5].map((i) => (
    <mesh key={i} ref={(o) => void (all.current[i] = o)} geometry={curl} visible={false} renderOrder={4}>
      <meshBasicMaterial color="#ffffff" transparent depthWrite={false} />
    </mesh>
  ));
}

const BOW = ["#ef4b3f", "#ff9330", "#ffd23b", "#4fc06a", "#3f8fe0", "#8a63d6"];
export function Rainbow({ on, still }: { on: boolean; still: boolean }) {
  const mats = useMemo(() => BOW.map((color) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, depthWrite: false })), []);
  const kit = useRef(mats);
  const group = useRef<THREE.Group>(null);
  const v = useRef(0);
  useFrame((_, dt) => {
    v.current = damp(v.current, on ? 1 : 0, still ? 99 : 3, Math.min(dt, 0.05));
    group.current!.visible = v.current > 0.01;
    kit.current.forEach((m) => (m.opacity = v.current * 0.85));
  });
  return (
    <group ref={group} visible={false}>
      {mats.map((m, i) => (
        <mesh key={i} material={m} renderOrder={2}>
          <torusGeometry args={[2.5 - i * 0.1, 0.052, 8, 64, Math.PI]} />
        </mesh>
      ))}
    </group>
  );
}

/* ---------- the ground ---------- */

function Pond({ kit, now, still }: { kit: Kit; now: NowRef; still: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  const post = useRef<THREE.Group>(null);
  const ducks = useRef<(THREE.Group | null)[]>([]);
  const cool = useMemo(() => [new THREE.Color("#2f9be0"), new THREE.Color("#dff2ff")], []);
  useFrame(({ clock }) => {
    const { world: w, cold } = now.current;
    const t = still ? 0 : clock.elapsedTime;
    const over = smoothstep(w.pond, 9.15, 9.9);
    const y = water(w.pond) + over * 0.13;
    mesh.current!.position.set(POND.x, y, POND.z);
    // Past the edge, it runs right over the path.
    mesh.current!.scale.setScalar(1.13 + over * 0.62);
    (mesh.current!.material as THREE.MeshStandardMaterial).color.lerpColors(cool[0], cool[1], cold * 0.8);
    ducks.current.forEach((d, i) => {
      if (!d) return;
      const a = t * 0.2 + i * 2.7;
      const r = i ? 0.4 : 0.46;
      const [x, z] = [POND.x + Math.cos(a) * r, POND.z + 0.18 + Math.sin(a) * r * 0.7];
      d.position.set(x, Math.max(y, ground(x, z)) + Math.sin(t * 2.2 + i) * 0.012, z);
      d.rotation.y = i === 2 ? 0.3 : -a + Math.PI;
    });
  });
  return (
    <>
      <mesh ref={mesh} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, 56]} />
        <meshStandardMaterial roughness={0.08} metalness={0.1} envMapIntensity={0.7} />
      </mesh>
      <group ref={post}>
        <Model parts={kit.post} />
      </group>
      {[0, 1].map((i) => (
        <group key={i} ref={(o) => void (ducks.current[i] = o)} scale={i ? 0.66 : 1}>
          <Model parts={kit.duck} />
        </group>
      ))}
    </>
  );
}

function Snow({ kit, now, still }: { kit: Kit; now: NowRef; still: boolean }) {
  const sheet = useRef<THREE.Group>(null);
  const caps = useRef<THREE.Group>(null);
  const deep = useRef(-1);
  useFrame((_, dt) => {
    deep.current = deep.current < 0 ? now.current.world.snow : damp(deep.current, now.current.world.snow, still ? 99 : 9, Math.min(dt, 0.05));
    const s = deep.current;
    sheet.current!.visible = s > 0.05;
    // Low spots poke through until it's deep.
    sheet.current!.position.y = -0.1 + Math.min(s, 8) * 0.045;
    caps.current!.visible = s > 0.5;
    caps.current!.position.y = Math.min(0, -0.12 + s * 0.04);
  });
  return (
    <>
      <group ref={sheet} visible={false}>
        <Model parts={kit.snow} />
      </group>
      <group ref={caps} visible={false}>
        <Model parts={kit.caps} />
      </group>
    </>
  );
}

/* ---------- plants ---------- */

const ROWS: [number, number][] = [[-2.3, 0.72], [-1.75, 0.7], [-1.2, 0.72], [-2.28, 1.2], [-1.74, 1.22], [-1.22, 1.2]];
const MEADOW: [number, number][] = [[2.3, -0.1], [2.62, 0.15], [2.05, 0.2], [2.4, 0.42], [2.62, -0.3], [2.1, -0.38], [2.3, 0.75], [2.55, 0.62], [2.12, 0.5]];
const STEMS: [number, number][] = [[-2.2, 0.85], [-1.8, 1.15], [-1.4, 0.8], [-1.75, 0.55], [-2.25, 1.35], [-1.25, 1.3]];

function Plants({ kit, kind, spots, base, stages, now, last, still }: { kit: Kit; kind: string; spots: [number, number][]; base: number; stages: number; now: NowRef; last: Result | null; still: boolean }) {
  const ages = useRef<(THREE.Group | null)[]>([]);
  const each = useRef<(THREE.Group | null)[][]>([]);
  const s = useRef({ age: -1, pop: 1, droop: 0 });
  useFrame(({ clock }, dt) => {
    const step = Math.min(dt, 0.05);
    const r = s.current;
    const age = Math.min(stages, Math.floor(now.current.world.grow + 0.001));
    if (age !== r.age) {
      if (r.age >= 0 && age > r.age && !still) r.pop = 0;
      r.age = age;
    }
    r.pop = Math.min(1, r.pop + step * 2.2);
    r.droop = damp(r.droop, last?.grew && last.grew !== "ok" ? 1 : 0, 5, step);
    ages.current.forEach((g, i) => g && (g.visible = i + 1 === age));
    const t = still ? 0 : clock.elapsedTime;
    const up = r.pop < 1 ? 1 + Math.sin(r.pop * Math.PI) * 0.28 : 1;
    each.current[age - 1]?.forEach((g, i) => {
      if (!g) return;
      g.scale.set(1 / Math.sqrt(up), up * (1 - r.droop * 0.14), 1 / Math.sqrt(up));
      g.rotation.set(r.droop * 0.42, 0, Math.sin(t * (1.2 + now.current.wind) + i) * 0.03 * (1 + now.current.wind) - now.current.wind * 0.06);
    });
  });
  return Array.from({ length: stages }, (_, k) => (
    <group key={k} ref={(o) => void (ages.current[k] = o)} visible={false}>
      {spots.map(([x, z], i) => (
        <group key={i} position={[x, base, z]} rotation={[0, kind === "sunflower" ? (i % 3) * 0.2 - 0.1 : i * 1.7, 0]}>
          <group ref={(o) => void ((each.current[k] ??= [])[i] = o)}>
            <Model parts={kit[`${kind}${k + 1}`]} />
          </group>
        </group>
      ))}
    </group>
  ));
}

const FLYERS = 18;
/** The fluff: on its stems, in the air, or wherever it came down. */
function Seeds({ kit, now, play, still }: { kit: Kit; now: NowRef; play: Result | null; still: boolean }) {
  const puffs = useRef<THREE.Group>(null);
  const flyers = useRef<(THREE.Group | null)[]>([]);
  useFrame(({ clock }) => {
    const n = now.current;
    const t = still ? 0 : clock.elapsedTime;
    const off = play?.before.seeds === "stem" && play.after.seeds !== "stem" ? play.after.seeds : null;
    const k = off ? n.k : 0;
    puffs.current!.visible = n.world.seeds === "stem" && k < 0.22;
    puffs.current!.rotation.z = -n.wind * 0.02 + Math.sin(t * 3) * 0.004 * n.wind;
    flyers.current.forEach((g, i) => {
      if (!g) return;
      const go = clamp((k - 0.2 - (i % 6) * 0.02) / 0.5, 0, 1);
      g.visible = off ? k > 0.2 && !(off === "gone" && go >= 1) : n.world.seeds === "pond";
      if (!g.visible) return;
      const [sx, sz] = STEMS[i % STEMS.length];
      const a = i * 2.39996;
      const where = off ?? "pond";
      const [ex, ez] = where === "meadow" ? MEADOW[i % MEADOW.length] : where === "gone" ? [4.6, sz - 1] : [POND.x + Math.cos(a) * 0.55 * Math.sqrt(i / FLYERS), POND.z + Math.sin(a) * 0.5 * Math.sqrt(i / FLYERS)];
      const e = off ? ease(go) : 1;
      const floor = where === "gone" ? 2.4 : Math.max(ground(ex, ez), water(n.world.pond)) + 0.05;
      g.position.set(lerp(sx, ex, e), lerp(0.45, floor, e) + Math.sin(e * Math.PI) * (where === "pond" ? 0.5 : 1.3) * (0.8 + (i % 5) * 0.1), lerp(sz, ez, e));
      g.rotation.z = -0.4 * Math.sin(e * Math.PI) + Math.sin(t * 3 + i) * 0.2;
      g.scale.setScalar(1.5);
    });
  });
  return (
    <>
      {STEMS.map(([x, z], i) => (
        <group key={i} position={[x, 0, z]}>
          <Model parts={kit.stem} />
        </group>
      ))}
      <group ref={puffs}>
        {STEMS.map(([x, z], i) => (
          <group key={i} position={[x, 0, z]}>
            <Model parts={kit.puff} />
          </group>
        ))}
      </group>
      {Array.from({ length: FLYERS }, (_, i) => (
        <group key={i} ref={(o) => void (flyers.current[i] = o)} visible={false}>
          <Model parts={kit.fly} />
        </group>
      ))}
    </>
  );
}

/* ---------- kites and the wash ---------- */

const FLIERS: [number, number, number][] = [[-1.55, 0.95, 4], [-0.75, 1.7, 7]];
function Kites({ kit, now, cheer, still }: { kit: Kit; now: NowRef; cheer: React.RefObject<number>; still: boolean }) {
  const kites = useRef<(THREE.Group | null)[]>([]);
  const strings = useRef<(THREE.Mesh | null)[]>([]);
  const wash = useRef<(THREE.Group | null)[]>([]);
  const drips = useRef<(THREE.Mesh | null)[]>([]);
  const place = useRef(FLIERS.map(([x, z]) => new THREE.Vector3(x + 0.3, 0.32, z + 0.2)));
  const v = useRef({ hand: new THREE.Vector3(), goal: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0) });
  useFrame(({ clock }, dt) => {
    const step = Math.min(dt, 0.05);
    const t = still ? 0 : clock.elapsedTime;
    const w = Math.round(now.current.wind);
    FLIERS.forEach(([x, z], i) => {
      const p = place.current[i];
      const { hand, goal, up } = v.current;
      const wag = Math.sin(t * 1.7 + i * 2);
      if (w >= 3) goal.set(-2.2 + i * 0.5, 1.45 + i * 0.25, -0.85);
      else if (w === 2) goal.set(x + 1.15 + wag * 0.2, 2.0 + i * 0.35 + Math.sin(t * 2.3 + i) * 0.12, z - 0.7);
      else if (w === 1) goal.set(x + 0.42, 0.42 + Math.abs(Math.sin(t * 3 + i)) * 0.14, z + 0.2);
      else goal.set(x + 0.36, 0.3, z + 0.25);
      p.x = damp(p.x, goal.x, still ? 99 : 2.6, step);
      p.y = damp(p.y, goal.y, still ? 99 : 2.6, step);
      p.z = damp(p.z, goal.z, still ? 99 : 2.6, step);
      const k = kites.current[i]!;
      k.position.copy(p);
      k.rotation.set(w < 2 ? -0.35 : 0.1, 0, w >= 3 ? 0.9 + i : -0.25 + wag * 0.16);
      k.scale.setScalar(1.35);
      hand.set(x + 0.14, 0.5, z);
      const line = strings.current[i]!;
      line.position.copy(hand).add(p).multiplyScalar(0.5);
      line.scale.y = hand.distanceTo(p);
      line.quaternion.setFromUnitVectors(up, hand.subVectors(p, hand).normalize());
    });
    const wet = now.current.world.wash;
    wash.current.forEach((g, i) => g && (g.rotation.x = -Math.min(1.1, now.current.wind * 0.3) * (0.75 + 0.25 * Math.sin(t * 5 + i))));
    drips.current.forEach((d, i) => {
      if (!d) return;
      const k = (t * 1.1 + i * 0.29) % 1;
      d.visible = i < wet * 3;
      d.position.set(-0.5 + (i % 3) * 0.5 + ((i * 0.37) % 0.2), 0.42 - k * 0.4, 0);
    });
  });
  return (
    <>
      {FLIERS.map(([x, z, who], i) => (
        <group key={i}>
          <group position={[x, 0, z]} rotation={[0, 0.35, 0]} scale={0.42}>
            <LostBot who={who} cheer={cheer} still={still} />
          </group>
          <group ref={(o) => void (kites.current[i] = o)}>
            <Model parts={kit[`kite${i}`]} />
          </group>
          <mesh ref={(o) => void (strings.current[i] = o)}>
            <cylinderGeometry args={[0.008, 0.008, 1, 5]} />
            <meshBasicMaterial color="#fffdf5" />
          </mesh>
        </group>
      ))}
      <group position={[2.0, 0, 0.35]} rotation={[0, -0.35, 0]}>
        <Model parts={kit.line} />
        {[0, 1, 2].map((i) => (
          <group key={i} position={[-0.5 + i * 0.5, 0.87, 0]} ref={(o) => void (wash.current[i] = o)}>
            <Model parts={kit[`wash${i}`]} />
          </group>
        ))}
        {Array.from({ length: 9 }, (_, i) => (
          <mesh key={i} ref={(o) => void (drips.current[i] = o)}>
            <sphereGeometry args={[0.026, 8, 6]} />
            <meshBasicMaterial color="#2f8fe6" />
          </mesh>
        ))}
      </group>
    </>
  );
}

/** Whoever asked for the snow, on the way down the hill. */
function Sled({ kit, ride, cheer, still }: { kit: Kit; ride: boolean; cheer: React.RefObject<number>; still: boolean }) {
  const g = useRef<THREE.Group>(null);
  const k = useRef(0);
  useFrame((_, dt) => {
    k.current = ride ? Math.min(1, k.current + Math.min(dt, 0.05) * (still ? 99 : 0.55)) : 0;
    const e = k.current * k.current;
    const [x, z] = [lerp(1.3, 2.15, e), lerp(-1.2, 0.3, e)];
    const next = ground(lerp(1.3, 2.15, Math.min(1, e + 0.03)), lerp(-1.2, 0.3, Math.min(1, e + 0.03)));
    g.current!.position.set(x, ground(x, z) + 0.08, z);
    g.current!.rotation.set(ride && e < 0.97 ? Math.atan2(ground(x, z) - next, 0.05) * 0.8 : 0, 0.5, 0);
  });
  return (
    <group ref={g}>
      <Model parts={kit.sled} />
      <group position={[0, 0.13, 0.02]} scale={0.36}>
        <LostBot who={3} cheer={cheer} still={still} />
      </group>
    </group>
  );
}

/* ---------- all of it ---------- */

function Scene({ job, world, play, last, day, won, turn, onEnd, still }: WeatherView & { still: boolean }) {
  const kit = useParts("weather");
  const spin = useRef<THREE.Group>(null);
  const tree = useRef<THREE.Group>(null);
  const sunLight = useRef<THREE.DirectionalLight>(null);
  const skyLight = useRef<THREE.HemisphereLight>(null);
  const cheer = useRef(0);
  const pop = useRef<Pop>({ key: 0, at: [0, 0, 0], colors: PAINTS, wide: 1.2 });
  const s = useRef({ play: null as Result | null, t: 0, over: false, rang: false, won: false });
  const cloudy = job.dials.includes("cloud");
  const light = cloudy ? 3 - day.cloud : day.sun;
  const clouds = cloudy ? day.cloud : day.rain;
  const now = useRef<Now>({ light, rain: 0, snow: 0, wind: day.wind, cold: day.temp ? 0 : 1, k: 0, world: { ...world } });

  useFrame(({ camera, size }, dt) => {
    const step = Math.min(dt, 0.05);
    const r = s.current;
    const n = now.current;
    if (r.play !== play) Object.assign(r, { play, t: 0, over: false, rang: false });
    const near = (a: number, b: number, f = 5) => damp(a, b, still ? 99 : f, step);
    n.light = near(n.light, light);
    n.wind = near(n.wind, day.wind);
    n.cold = near(n.cold, day.temp ? 0 : 1);
    let falls = 0;
    if (play) {
      r.t += step;
      const long = still ? 1.4 : LONG;
      n.k = clamp(r.t / long, 0.001, 1);
      falls = n.k > 0.12 && n.k < 0.8 ? play.fell : 0;
      // The weather comes first. What it does to things comes after.
      const wet = smoothstep(n.k, 0.18, 0.8);
      const { before: b, after: a } = play;
      const grown = n.k > 0.8;
      n.world = { ...a, pond: lerp(b.pond, a.pond, wet), snow: lerp(b.snow, a.snow, wet), wash: n.k > 0.6 ? a.wash : b.wash, grow: grown ? a.grow : b.grow, seeds: n.k > 0.95 ? a.seeds : b.seeds, rainbow: n.k > 0.45 && a.rainbow };
      if (grown && !r.rang) {
        r.rang = true;
        if (a.flood) sfx.splash();
        else if (a.grow > b.grow) sfx.right();
        else if (play.grew && play.grew !== "ok") sfx.off();
      }
      if (n.k >= 1 && !r.over) {
        r.over = true;
        n.k = 0;
        onEnd();
      }
    } else {
      n.k = 0;
      n.world = { ...world, pond: near(n.world.pond, world.pond, 6), snow: near(n.world.snow, world.snow, 6) };
    }
    n.rain = near(n.rain, play && !play.icy ? falls : 0, 8);
    n.snow = near(n.snow, play?.icy ? falls : 0, 6);
    if (n.rain < 0.03) n.rain = 0;
    if (n.snow < 0.03) n.snow = 0;
    if (won && !r.won && !still) pop.current = { key: pop.current.key + 1, at: [0, 1.4, 1], colors: PAINTS, wide: 1.6 };
    r.won = won;
    cheer.current = damp(cheer.current, won ? 1 : 0, 5, step);
    sunLight.current!.intensity = 0.42 + n.light * 0.16;
    skyLight.current!.intensity = 0.34 + n.light * 0.02 + n.cold * 0.08;
    tree.current!.rotation.z = -n.wind * 0.035 + (still ? 0 : Math.sin(performance.now() * 0.002 * (1 + n.wind)) * 0.012 * (1 + n.wind));

    spin.current!.rotation.y = damp(spin.current!.rotation.y, turn.current, 10, step);
    const cam = camera as THREE.PerspectiveCamera;
    const half = Math.tan((cam.fov * Math.PI) / 360);
    const D = Math.max(7.5 / 2 / (half * (size.width / size.height)), 5.5 / 2 / half) + 1.2;
    const [pitch, mid] = [0.4, 0.82];
    cam.position.set(0, mid + Math.sin(pitch) * D, Math.cos(pitch) * D);
    cam.lookAt(0, mid, 0);
  });

  const { goal, plant } = job;
  const bed = plant === "sunflower" || plant === "bean";
  const puddles = last?.grew === "wet";
  return (
    <>
      <hemisphereLight ref={skyLight} args={["#ffffff", "#8fc97c", 0.5]} />
      <directionalLight ref={sunLight} position={[-3, 6, 4]} color="#fff1d6" />
      <Sun kit={kit} now={now} still={still} />
      <group position={[0.1, -0.35, -2.1]}>
        <Rainbow on={(goal.rainbow || job.dials.includes("sun")) && (play ? play.after.rainbow : world.rainbow)} still={still} />
      </group>
      <Clouds kit={kit} now={now} many={clouds} gray={play ? play.fell > 0 : clouds === 3} still={still} />
      <Falling now={now} still={still} />
      <Wind now={now} still={still} />
      <group ref={spin}>
        <Model parts={kit.land} />
        <Model parts={kit.house} />
        <group position={[-2.2, 0, -1.35]}>
          <group ref={tree}>
            <group position={[2.2, 0, 1.35]}>
              <Model parts={kit.tree} />
            </group>
          </group>
        </group>
        <Pond kit={kit} now={now} still={still} />
        <Snow kit={kit} now={now} still={still} />
        {bed && (
          <group position={[-1.75, 0, 0.95]}>
            <Model parts={kit.bed} />
            {plant === "bean" && <Model parts={kit.poles} />}
            {puddles &&
              [[-0.5, 0.1, 0.22], [0.15, -0.2, 0.18], [0.5, 0.18, 0.24], [-0.1, 0.3, 0.15]].map(([x, z, r], i) => (
                <mesh key={i} position={[x, 0.168, z]} rotation={[-Math.PI / 2, 0, 0]} scale={[r * 1.5, r, 1]}>
                  <circleGeometry args={[1, 24]} />
                  <meshStandardMaterial color="#3fa7e8" roughness={0.1} />
                </mesh>
              ))}
          </group>
        )}
        {bed && <Plants kit={kit} kind={plant} spots={plant === "bean" ? [[-2.25, 0.75], [-1.75, 0.75], [-1.25, 0.75], [-2.25, 1.15], [-1.75, 1.15], [-1.25, 1.15]] : ROWS} base={0.14} stages={4} now={now} last={play ? null : last} still={still} />}
        {plant === "wild" && (
          <>
            <Seeds kit={kit} now={now} play={play} still={still} />
            <Plants kit={kit} kind="wild" spots={MEADOW} base={0} stages={2} now={now} last={play ? null : last} still={still} />
          </>
        )}
        {goal.kites && <Kites kit={kit} now={now} cheer={cheer} still={still} />}
        {goal.snow && <Sled kit={kit} ride={won} cheer={cheer} still={still} />}
        {!goal.kites && !goal.snow && (
          <group position={[-0.5, 0, 2.2]} rotation={[0, 0.25, 0]} scale={0.5}>
            <LostBot who={job.id.length % 10} cheer={cheer} still={still} />
          </group>
        )}
      </group>
      <Burst pop={pop} many={60} />
    </>
  );
}

export default function WeatherStage({ awake, onReady, ...props }: WeatherView & StageProps) {
  return (
    <ToyCanvas awake={awake} onReady={onReady}>
      <Scene {...props} />
    </ToyCanvas>
  );
}
