"use client";

// The pieces every Explore machine is built from. Everything is made in code,
// so there's nothing to download.

import { createContext, useContext, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import type { Dials } from "@/lib/lula/machines";

export type V = [number, number, number];
export interface Shop {
  on: string | null;
  pick: (id: string) => void;
  /** 0 is put together, 1 is all the way apart. */
  apart: number;
  dials: Dials;
  /** Seconds into a test run, or null when it isn't running. */
  clock: () => number | null;
  /** Holds still for people who ask for less motion. */
  calm: boolean;
}
export const ShopCtx = createContext<Shop>({ on: null, pick: () => {}, apart: 0, dials: {}, clock: () => null, calm: false });
export const useShop = () => useContext(ShopCtx);

/** One tappable piece. `out` is where it goes when the machine is pulled apart. */
export function Part({ id, out = [0, 1, 0], children }: { id: string; out?: V; children: React.ReactNode }) {
  const { on, pick, apart } = useShop();
  const g = useRef<THREE.Group>(null);
  const mats = useRef<THREE.Material[]>([]);
  const look = useRef(1);
  useLayoutEffect(() => {
    const found = new Set<THREE.Material>();
    g.current!.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.Material | undefined;
      if (!m || found.has(m)) return;
      found.add(m);
      m.userData.full ??= m.opacity;
      m.userData.clear ??= m.transparent;
    });
    mats.current = [...found];
  }, []);
  useFrame((_, dt) => {
    const k = Math.min(1, dt * 7);
    // Together, a picked piece lifts out a little. Apart, it's already out.
    const far = on === id ? Math.max(apart, 0.4) : apart;
    const p = g.current!.position;
    p.x += (out[0] * far - p.x) * k;
    p.y += (out[1] * far - p.y) * k;
    p.z += (out[2] * far - p.z) * k;
    const want = on !== null && on !== id ? 0.2 : 1;
    if (Math.abs(want - look.current) < 0.005) return;
    look.current += (want - look.current) * k;
    if (Math.abs(want - look.current) < 0.01) look.current = want;
    for (const m of mats.current) {
      const see = look.current < 1 || (m.userData.clear as boolean);
      if (m.transparent !== see) {
        m.transparent = see;
        m.needsUpdate = true;
      }
      m.opacity = (m.userData.full as number) * look.current;
      m.depthWrite = look.current > 0.6 && !m.userData.clear;
    }
  });
  return (
    <group
      ref={g}
      onClick={(e) => {
        e.stopPropagation();
        // A drag that ends on a piece isn't a tap.
        if (e.delta < 6) pick(id);
      }}
      onPointerOver={(e) => (e.stopPropagation(), void (document.body.style.cursor = "pointer"))}
      onPointerOut={() => void (document.body.style.cursor = "")}
    >
      {children}
    </group>
  );
}

/** m is how metal it is, r is how rough. */
export const Mat = ({ c, m = 0.05, r = 0.5, glow, see = 1 }: { c: string; m?: number; r?: number; glow?: number; see?: number }) => (
  <meshStandardMaterial color={c} metalness={m} roughness={r} emissive={glow ? c : "#000000"} emissiveIntensity={glow ?? 0} transparent={see < 1} opacity={see} side={see < 1 ? THREE.DoubleSide : THREE.FrontSide} />
);
interface Look {
  p?: V;
  c: string;
  rot?: V;
  m?: number;
  r?: number;
  glow?: number;
  see?: number;
}
export const Box = ({ p, s, rot, round = 0.04, c, m, r, glow, see }: Look & { s: V; round?: number }) => {
  const edge = Math.min(round, Math.min(...s) * 0.45);
  return (
    <RoundedBox args={s} radius={edge} smoothness={3} position={p} rotation={rot} castShadow={!see} receiveShadow>
      <Mat {...{ c, m, r, glow, see }} />
    </RoundedBox>
  );
};
export const Rod = ({ p, rot, rad, top, h, sides = 28, c, m = 0.3, r = 0.4, glow, see }: Look & { rad: number; top?: number; h: number; sides?: number }) => (
  <mesh position={p} rotation={rot} castShadow={!see} receiveShadow>
    <cylinderGeometry args={[top ?? rad, rad, h, sides]} />
    <Mat {...{ c, m, r, glow, see }} />
  </mesh>
);
export const Ball = ({ p, rad, squash, c, m, r, glow, see }: Look & { rad: number; squash?: V }) => (
  <mesh position={p} scale={squash} castShadow={!see} receiveShadow>
    <sphereGeometry args={[rad, 32, 22]} />
    <Mat {...{ c, m, r, glow, see }} />
  </mesh>
);
export const Ring = ({ p, rot, rad, tube, c, m = 0.4, r = 0.4, glow, arc = Math.PI * 2 }: Look & { rad: number; tube: number; arc?: number }) => (
  <mesh position={p} rotation={rot} castShadow>
    <torusGeometry args={[rad, tube, 12, 40, arc]} />
    <Mat {...{ c, m, r, glow }} />
  </mesh>
);
/** A bent pipe or wire through a few points. */
export function Pipe({ through, rad, c, m, r }: { through: V[]; rad: number; c: string; m?: number; r?: number }) {
  const key = JSON.stringify(through);
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3((JSON.parse(key) as V[]).map((v) => new THREE.Vector3(...v))), 24, rad, 10), [key, rad]);
  return (
    <mesh geometry={geo} castShadow>
      <Mat {...{ c, m, r }} />
    </mesh>
  );
}
/** A flat shape given some thickness. */
export function Slab({ points, deep, bevel = 0.04, p, rot, c, m, r, see }: Look & { points: [number, number][]; deep: number; bevel?: number }) {
  const key = JSON.stringify(points);
  const geo = useMemo(() => {
    const s = new THREE.Shape((JSON.parse(key) as [number, number][]).map(([x, y]) => new THREE.Vector2(x, y)));
    const g = new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, steps: 1 });
    return g.translate(0, 0, -deep / 2);
  }, [key, deep, bevel]);
  return (
    <mesh geometry={geo} position={p} rotation={rot} castShadow={!see} receiveShadow>
      <Mat {...{ c, m, r, see }} />
    </mesh>
  );
}

/** A real wing shape along +y: thick and round in front, thin behind, twisting toward the tip. */
function wing(long: number, root: number, tip: number, twist: [number, number], thick: number) {
  const [ROWS, AROUND] = [18, 20];
  const at: number[] = [];
  const index: number[] = [];
  for (let i = 0; i <= ROWS; i++) {
    const t = i / ROWS;
    // Round where it joins the hub, widest a fifth of the way out, narrow at the tip.
    const chord = (t < 0.2 ? root * (0.45 + 0.55 * Math.sin((t / 0.2) * (Math.PI / 2))) : root + (tip - root) * ((t - 0.2) / 0.8)) * (t > 0.96 ? 0.7 : 1);
    const fat = chord * (t < 0.12 ? thick * 2.2 : thick * (1.15 - 0.4 * t));
    const a = twist[0] + (twist[1] - twist[0]) * Math.sqrt(t);
    for (let j = 0; j < AROUND; j++) {
      const u = (j / AROUND) * Math.PI * 2;
      const x = (1 + Math.cos(u)) / 2;
      const y = 2.6 * (0.2969 * Math.sqrt(x) - 0.126 * x - 0.3516 * x * x + 0.2843 * x ** 3 - 0.1036 * x ** 4) * Math.sign(Math.sin(u)) + 0.18 * x * (1 - x);
      const [cx, cz] = [(x - 0.35) * chord, y * fat];
      at.push(cx * Math.cos(a) - cz * Math.sin(a), t * long, cx * Math.sin(a) + cz * Math.cos(a));
    }
  }
  for (let i = 0; i < ROWS; i++)
    for (let j = 0; j < AROUND; j++) {
      const [a, b] = [i * AROUND + j, i * AROUND + ((j + 1) % AROUND)];
      index.push(a, b, a + AROUND, b, b + AROUND, a + AROUND);
    }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
export function Wing({ long, root, tip, twist = [0.5, 0.1], thick = 0.2, c, m, r, p, rot }: Look & { long: number; root: number; tip: number; twist?: [number, number]; thick?: number }) {
  const [a, b] = twist;
  const geo = useMemo(() => wing(long, root, tip, [a, b], thick), [long, root, tip, a, b, thick]);
  return (
    <mesh geometry={geo} position={p} rotation={rot} castShadow>
      <meshStandardMaterial color={c} metalness={m ?? 0.05} roughness={r ?? 0.45} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Turns forever. `speed` is asked for every frame, so the dials can change it. */
export function Spin({ speed, axis = "y", children, ...rest }: { speed: () => number; axis?: "y" | "z" | "x"; children: React.ReactNode; position?: V; rotation?: V }) {
  const g = useRef<THREE.Group>(null);
  useFrame((_, dt) => void (g.current!.rotation[axis] += Math.min(dt, 0.05) * speed()));
  return (
    <group {...rest}>
      <group ref={g}>{children}</group>
    </group>
  );
}

export const round = (n: number) => Array.from({ length: n }, (_, i) => (i / n) * Math.PI * 2);
export const CORNERS: [number, number][] = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
export const ease = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
