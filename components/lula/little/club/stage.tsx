"use client";

// The park, the fair, the library and the clubhouse. A magnifying glass moves
// over the picture, and a clue only shows up when the glass gets close.

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { PAINTS, PLACE_IDS, type House, type Item, type PlaceId, type Rel } from "@/lib/lula/little/club";
import { Model, useParts } from "@/components/lula/little/sync/lands";
import { ToyCanvas, type StageProps } from "@/components/lula/little/sync/toy-kit";
import { Badge, Pal } from "./pal";

const { damp } = THREE.MathUtils;
type V3 = [number, number, number];
/** Three across the back and two in front. */
const SPOT: V3[] = [[-1.95, 0, -1.15], [0, 0, -1.45], [1.95, 0, -1.15], [-1.12, 0, 0.6], [1.12, 0, 0.6]];
/** How tall each one is, for the button over it. */
const TALL = [2, 1.15, 1.1, 0.95, 0.65, 1.9, 1.85, 1.45, 1.2, 0.75, 1.6, 1.8, 1.7, 1.05, 0.8];
/** Where things go around each of the fifteen, measured from its middle. */
const PUT: Partial<Record<Rel, V3>>[] = [
  { behind: [-0.24, 0.02, -0.3], "next to": [0.62, 0, 0.25] },
  { in: [0.32, 0.2, 0.34], "next to": [1, 0, 0.3] },
  { on: [0, 1, 0], behind: [-0.32, 0.12, -0.42] },
  { on: [0.2, 0.49, 0.05], under: [-0.05, 0, 0.12] },
  { in: [0.12, 0.3, 0], "next to": [0.6, 0.02, 0.25] },
  { in: [0, 0.02, 0.35], behind: [0.72, 0.1, -0.5] },
  { on: [0.3, 0.28, 0.12], "next to": [1.04, 0, 0.35] },
  { on: [0, 1.42, 0], behind: [-0.56, 0.2, -0.45] },
  { on: [0, 1.2, 0], under: [0, 0, 0.16] },
  { in: [0, 0.6, 0], "next to": [0.66, 0, 0.12] },
  { on: [0.2, 1.6, 0], "next to": [0.92, 0, 0.3] },
  { behind: [-0.36, 0.25, -0.3], "next to": [0.62, 0, 0.25] },
  { behind: [-0.36, 0.05, -0.35], "next to": [0.62, 0, 0.25] },
  { on: [-0.25, 0.69, 0.05], under: [-0.2, 0, 0.12] },
  { on: [0, 0.42, 0.12], behind: [0.5, 0.12, -0.42] },
];
/** Clues lie on the ground in front. */
const FRONT = [0.62, 0.98, 0.6, 0.62, 0.78, 0.98, 0.78, 0.68, 0.66, 0.66, 0.55, 0.55, 0.6, 0.68, 0.76];
const first = (p: PlaceId) => PLACE_IDS.indexOf(p) * 5;
export function spotOf(place: PlaceId, { prop, rel }: Pick<Item, "prop" | "rel">): V3 {
  const [x, y, z] = SPOT[prop];
  const at = rel === "by" ? ([-0.66, 0, 0.3] as V3) : PUT[first(place) + prop][rel]!;
  return [x + at[0], y + at[1], z + at[2]];
}
const clueAt = (place: PlaceId, prop: number): V3 => [SPOT[prop][0], 0.02, SPOT[prop][2] + FRONT[first(place) + prop]];

export interface Lens {
  /** In pixels, inside the picture. */
  x: number;
  y: number;
  on: boolean;
  /** Go to this one by itself. */
  go: number | null;
}
export interface ClubView {
  place: PlaceId;
  view: "place" | "pals";
  items: Item[];
  /** Clues to look for, and which ones they have. */
  hidden: { pic: string; prop: number }[];
  found: number[];
  /** `out` stepped back. `front` stepped up. */
  pals: { who: number; out: boolean; front: boolean; happy: boolean }[];
  /** Held up at the end. */
  prize?: string;
  /** What the buttons sit on. */
  over: "props" | "items" | "pals" | "none";
  lens: React.RefObject<Lens>;
  glass: React.RefObject<HTMLDivElement | null>;
  buttons: React.RefObject<(HTMLElement | null)[]>;
  onNear: (i: number) => void;
}

const SKY: Record<PlaceId, [ground: string, wall: string]> = { park: ["#6fb04a", "#a9e0f5"], fair: ["#d3a263", "#ffd9a0"], library: ["#c48a50", "#dcac70"] };
const HILLS = [[-6, 2.6, "#6fba57"], [-1.6, 2.1, "#7cc661"], [3.4, 2.5, "#68b452"], [7.6, 2.8, "#78c25d"]] as const;

function Backdrop({ place }: { place: PlaceId }) {
  const [ground, wall] = SKY[place];
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, place === "library" ? 13 : 24]} />
        <meshStandardMaterial color={ground} roughness={0.9} envMapIntensity={0.25} />
      </mesh>
      {place === "library" && (
        <>
          <mesh position={[0, 4, -2.3]}>
            <planeGeometry args={[60, 10]} />
            <meshStandardMaterial color={wall} roughness={0.8} envMapIntensity={0.3} />
          </mesh>
          <mesh position={[0, 0.02, 0.5]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.75, 1, 1]}>
            <circleGeometry args={[1.45, 56]} />
            <meshStandardMaterial color="#4f8fd6" roughness={0.95} envMapIntensity={0.2} />
          </mesh>
          <mesh position={[0, 0.024, 0.5]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.75, 1, 1]}>
            <ringGeometry args={[1.2, 1.3, 56]} />
            <meshStandardMaterial color="#fff6de" roughness={0.95} envMapIntensity={0.2} />
          </mesh>
          <mesh position={[0, 0.09, -2.27]}>
            <boxGeometry args={[60, 0.18, 0.04]} />
            <meshStandardMaterial color="#fff6de" roughness={0.7} />
          </mesh>
        </>
      )}
      {place !== "library" && HILLS.map(([x, r, color]) => (
        <mesh key={x} position={[x, -0.9, -6]} scale={[1.7, 0.8, 0.7]}>
          <sphereGeometry args={[r, 32, 20]} />
          <meshStandardMaterial color={color} roughness={0.95} envMapIntensity={0.2} />
        </mesh>
      ))}
      {place === "park" && (
        <mesh position={[0, 0.012, 0.1]} rotation={[-Math.PI / 2, 0, 0]} scale={[1.9, 1, 1]}>
          <circleGeometry args={[1.7, 56]} />
          <meshStandardMaterial color="#f0dcae" roughness={0.95} envMapIntensity={0.2} />
        </mesh>
      )}
    </>
  );
}

const at3 = new THREE.Vector3();
/** Where a place in the picture is on the screen, and how many pixels one step is there. */
function screen(at: V3, camera: THREE.Camera, size: { width: number; height: number }): [number, number, number] {
  at3.set(...at);
  const far = at3.distanceTo(camera.position);
  at3.project(camera);
  return [((at3.x + 1) / 2) * size.width, ((1 - at3.y) / 2) * size.height, size.height / (2 * far * Math.tan((15 * Math.PI) / 180))];
}

const PAL_Z = 2.3;
export const palX = (i: number, n: number) => (i - (n - 1) / 2) * 1.22;

function Friend({ who, x, out, front, happy, still }: { who: number; x: number; out: boolean; front: boolean; happy: boolean; still: boolean }) {
  const me = useRef<THREE.Group>(null);
  const age = useRef(0);
  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05);
    const g = me.current!;
    age.current += step;
    const k = still ? 99 : 5;
    g.position.z = damp(g.position.z, PAL_Z + (out ? -0.95 : front ? 0.35 : 0), k, step);
    const s = 0.8 * (still ? 1 : THREE.MathUtils.smootherstep(age.current * 2.6 - Math.abs(x) * 0.3, 0, 1));
    g.scale.setScalar(Math.max(0.001, s));
    g.rotation.y = damp(g.rotation.y, out ? (x > 0 ? 0.9 : -0.9) : -x * 0.06, k, step);
  });
  return (
    <group ref={me} position={[x, 0, PAL_Z]}>
      <Pal who={who} happy={happy} still={still} />
    </group>
  );
}

function Hidden({ pic, at, found, still }: { pic: string; at: V3; found: boolean; still: boolean; }) {
  const kit = useParts("club");
  const me = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    const g = me.current!;
    const near = g.userData.near as number | undefined;
    const to = found ? 1 : (near ?? 0);
    g.scale.setScalar(Math.max(0.001, damp(g.scale.x, to * (found && !still ? 1 + Math.sin(clock.elapsedTime * 3) * 0.03 : 1), still ? 99 : 10, Math.min(dt, 0.05))));
  });
  return (
    <group ref={me} name="hidden" position={at} scale={0.001}>
      <Model parts={kit[pic]} />
    </group>
  );
}
/** Letters are thin, so they stand up a little bigger. */
const BIG: Record<string, number> = { letter: 1.15, ball: 1.15, kite: 0.95 };

function Scene({ place, view, items, hidden, found, pals, prize, over, lens, glass, buttons, onNear, still }: ClubView & { still: boolean }) {
  const kit = useParts("club");
  const star = Math.max(0, pals.findIndex((p) => p.front));
  const { camera } = useThree();
  const aim = useRef<{ eye: THREE.Vector3; at: THREE.Vector3 } | null>(null);
  const clues = useRef<THREE.Group>(null);
  const prizeRef = useRef<THREE.Group>(null);
  const near = useRef({ i: -1, time: 0 });
  useFrame(({ camera, size, clock }, dt) => {
    const step = Math.min(dt, 0.05);
    const half = Math.tan((15 * Math.PI) / 180);
    const shape = size.width / size.height;
    const n = pals.length;
    const [wide, tall, low, z, lift] = view === "pals" ? [Math.max(2.7, n * 1.22 + 0.25), 2.05, 0.8, PAL_Z, 0.13] : [5.7, 3.6, 0.6, -0.2, 0.44];
    const D = Math.max(wide / 2 / (half * shape), tall / 2 / half);
    // A tall screen has room to spare, so there's more sky and less ground.
    const up = low + (D * half - tall / 2) * 0.35;
    const now = (aim.current ??= { eye: new THREE.Vector3(0, up + D * lift, z + D), at: new THREE.Vector3(0, up, z) });
    const k = still ? 99 : 3.2;
    now.eye.set(0, damp(now.eye.y, up + D * lift, k, step), damp(now.eye.z, z + D, k, step));
    now.at.set(0, damp(now.at.y, up, k, step), damp(now.at.z, z, k, step));
    camera.position.copy(now.eye);
    camera.lookAt(now.at);
    camera.updateMatrixWorld();

    // The magnifying glass, and whatever is under it.
    const l = lens.current;
    if (l.go !== null) {
      const [x, y] = screen(clueAt(place, l.go), camera, size);
      l.x = still ? x : damp(l.x, x, 9, step);
      l.y = still ? y : damp(l.y, y, 9, step);
      l.on = true;
    }
    if (glass.current) glass.current.style.transform = `translate(${l.x}px, ${l.y}px)`;
    let [best, i] = [1e9, -1];
    clues.current?.children.forEach((g, k) => {
      const [x, y] = screen(clueAt(place, hidden[k].prop), camera, size);
      const d = l.on ? Math.hypot(x - l.x, y - l.y) : 1e9;
      g.userData.near = THREE.MathUtils.clamp(1.6 - d / 62, 0, 1);
      if (d < best && !found.includes(k)) [best, i] = [d, k];
    });
    if (best > 52 || near.current.i !== i) near.current = { i: best > 52 ? -1 : i, time: 0 };
    else if ((near.current.time += step) > 0.45) {
      near.current = { i: -1, time: -9 };
      onNear(i);
    }

    // Real buttons, laid over the picture.
    buttons.current.forEach((el, i) => {
      if (!el) return;
      let box: [V3, number, number] | null = null;
      if (over === "props" && i < 5) {
        const h = TALL[first(place) + i];
        const [x, , z] = SPOT[i];
        box = [[x, h / 2, z], 1.35, h + 0.2];
      } else if (over === "items" && items[i]) {
        const [x, y, z] = spotOf(place, items[i]);
        box = [[x, y + 0.2, z], 0.6, 0.5];
      } else if (over === "pals" && pals[i]) box = [[palX(i, n), pals[i].out ? 1 : 0.78, PAL_Z + (pals[i].out ? -0.95 : pals[i].front ? 0.35 : 0)], 1.15, 1.75];
      el.style.visibility = box ? "visible" : "hidden";
      if (!box) return;
      const [x, y, px] = screen(box[0], camera, size);
      const [w, h] = [Math.max(48, box[1] * px), Math.max(48, box[2] * px)];
      el.style.width = `${w}px`;
      el.style.height = `${h}px`;
      el.style.transform = `translate(${x - w / 2}px, ${y - h / 2}px)`;
    });
    if (prizeRef.current && !still) prizeRef.current.position.y = 0.12 + Math.abs(Math.sin(clock.elapsedTime * 2.4)) * 0.1;
  });
  useEffect(() => void ((camera as THREE.PerspectiveCamera).far = 60), [camera]);
  return (
    <>
      <hemisphereLight args={["#ffffff", "#c99a6c", 0.26]} />
      <directionalLight position={[-3, 6, 5]} intensity={0.78} color="#fff1d6" />
      <Backdrop place={place} />
      {SPOT.map((at, i) => (
        <group key={i} position={at}>
          <Model parts={kit[`p${first(place) + i}`]} />
        </group>
      ))}
      {items.map((it, i) => (
        <group key={`${it.what}${i}`} position={spotOf(place, it)} scale={it.what === "kite" && it.rel === "under" ? 0.5 : (BIG[it.what] ?? (it.what.startsWith("b") ? 0.8 : 1))}>
          {kit[it.what] && <Model parts={kit[it.what]} />}
        </group>
      ))}
      <group ref={clues}>
        {hidden.map((c, i) => (
          <Hidden key={c.pic + c.prop} pic={c.pic} at={clueAt(place, c.prop)} found={found.includes(i)} still={still} />
        ))}
      </group>
      {view === "pals" && pals.map((p, i) => <Friend key={p.who} {...p} x={palX(i, pals.length)} still={still} />)}
      {view === "pals" && prize && (
        <group ref={prizeRef} position={[pals.length === 1 ? 0.95 : palX(star, pals.length) + (star === pals.length - 1 ? -0.61 : 0.61), 0.12, PAL_Z + 0.75]} scale={0.95}>
          <Model parts={kit[prize]} />
        </group>
      )}
    </>
  );
}

/* ---------- the clubhouse ---------- */

const SHELF: V3[] = [[-2.5, 2.38, -2.22], [-2, 2.38, -2.22], [-1.5, 2.38, -2.22], [1.5, 2.38, -2.22], [2, 2.38, -2.22], [2.5, 2.38, -2.22], [-2.3, 1.58, -2.22], [-1.7, 1.58, -2.22], [1.7, 1.58, -2.22], [2.3, 1.58, -2.22]];
export interface HouseView {
  house: House;
  /** A model for every case they've solved, and null for the rest. */
  prizes: (string | null)[];
  /** Who joined, newest last. */
  members: number[];
}
function Room({ house, prizes, members, still }: HouseView & { still: boolean }) {
  const kit = useParts("club");
  const paint = useMemo(() => new THREE.MeshStandardMaterial({ color: PAINTS[house.paint][1], roughness: 0.55, envMapIntensity: 0.35 }), [house.paint]);
  useEffect(() => () => paint.dispose(), [paint]);
  useFrame(({ camera, size }) => {
    const shape = size.width / size.height;
    const half = Math.tan((15 * Math.PI) / 180);
    const D = Math.max(5.7 / 2 / (half * shape), 3.7 / 2 / half);
    camera.position.set(0, 1.75 + D * 0.07, D - 1.2);
    camera.lookAt(0, 1.75, -1.2);
  });
  return (
    <>
      <hemisphereLight args={["#ffffff", "#c99a6c", 0.24]} />
      <directionalLight position={[-2.5, 5, 5]} intensity={0.72} color="#fff1d6" />
      <mesh position={[0, 3, -2.7]}>
        <planeGeometry args={[60, 12]} />
        <meshStandardMaterial color="#9fd3da" roughness={0.75} envMapIntensity={0.35} />
      </mesh>
      <mesh position={[0, -0.11, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[60, 14]} />
        <meshStandardMaterial color="#e9b877" roughness={0.6} envMapIntensity={0.35} />
      </mesh>
      <Model parts={kit.hq} />
      <group position={[0, 0, 0.2]}>
        <Model parts={kit.table} />
        <Model parts={kit.trim_table} every={paint} />
        <group position={[0.3, 0.86, 0]} scale={0.8}>
          <Model parts={kit.glass} />
        </group>
        <group position={[-0.32, 0.86, 0.05]}>
          <Model parts={kit.letter} />
        </group>
      </group>
      <group position={[0, 2.36, -2.3]} scale={0.31}>
        <Badge house={house} />
      </group>
      {prizes.map((p, i) => p && (
        <group key={i} position={SHELF[i]} scale={0.78}>
          <Model parts={kit[p]} />
        </group>
      ))}
      {members.slice(-2).map((who, i) => (
        <group key={who} position={[i ? 1.28 : -1.28, 0, -0.35]} rotation={[0, i ? -0.25 : 0.25, 0]} scale={0.8}>
          <Pal who={who} still={still} />
        </group>
      ))}
    </>
  );
}

export default function ClubStage({ awake, onReady, still, room, scene }: StageProps & { room?: HouseView; scene?: ClubView }) {
  return (
    <ToyCanvas awake={awake} onReady={onReady}>
      {room && <Room {...room} still={still} />}
      {scene && <Scene {...scene} still={still} />}
    </ToyCanvas>
  );
}
