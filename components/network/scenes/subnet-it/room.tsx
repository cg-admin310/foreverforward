"use client";

// The LAN party room: an event-hall carpet, the tournament backdrop on a
// truss, white folding tables with RGB strips, gaming chairs, the network
// cart, and the floor zones that show which network each part of the room is
// on (the tournament network, the guest network, and each rig's own spot).
//
// Repeated parts (chair pieces, table legs, cart posts) are drawn as one
// instanced mesh each, so the room stays cheap on a phone.

import { useLayoutEffect, useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { M, glow, type V3 } from "../kit";
import { Parts, at } from "./gear";
import { useBannerTexture, useCarpetTexture } from "./paint";
import { BACKDROP_Z, CART, CART_D, CART_TOP, CART_W, CHAIR, TABLES, TABLE_D, TOP, type Place } from "./layout";

/* ----------------------------------------------------------------------------
 * Helpers
 * ------------------------------------------------------------------------- */

/** Fills `path` with a polygon whose corners are rounded by `r`. Points are (x, y) in shape space. */
function roundedPolygon<T extends THREE.Path>(path: T, pts: [number, number][], r: number): T {
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const [px, py] = pts[i];
    const [ax, ay] = pts[(i - 1 + n) % n];
    const [bx, by] = pts[(i + 1) % n];
    const la = Math.hypot(ax - px, ay - py);
    const lb = Math.hypot(bx - px, by - py);
    const rr = Math.min(r, la / 2, lb / 2);
    const s: [number, number] = [px + ((ax - px) / la) * rr, py + ((ay - py) / la) * rr];
    const e: [number, number] = [px + ((bx - px) / lb) * rr, py + ((by - py) / lb) * rr];
    if (i === 0) path.moveTo(s[0], s[1]);
    else path.lineTo(s[0], s[1]);
    path.quadraticCurveTo(px, py, e[0], e[1]);
  }
  path.closePath();
  return path;
}

/** Moves each edge of a right-angled polygon inward by `w`. */
function inset(pts: [number, number][], w: number): [number, number][] {
  const n = pts.length;
  let area = 0;
  for (let i = 0; i < n; i++) {
    const [x0, y0] = pts[i];
    const [x1, y1] = pts[(i + 1) % n];
    area += x0 * y1 - x1 * y0;
  }
  const side = area > 0 ? 1 : -1;
  const normal = (a: [number, number], b: [number, number]): [number, number] => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(-(b[1] - a[1]) / len) * side, ((b[0] - a[0]) / len) * side];
  };
  return pts.map((p, i) => {
    const prev = pts[(i - 1 + n) % n];
    const next = pts[(i + 1) % n];
    const n1 = normal(prev, p);
    const n2 = normal(p, next);
    return [p[0] + (n1[0] + n2[0]) * w, p[1] + (n1[1] + n2[1]) * w];
  });
}

/** A floor zone's fill and its LED edge, from (x, z) corners. Lie it down with rotation-x = -PI/2. */
export function zoneGeometry(corners: [number, number][], radius: number, band: number) {
  const pts = corners.map(([x, z]): [number, number] => [x, -z]);
  const fill = new THREE.ShapeGeometry(roundedPolygon(new THREE.Shape(), pts, radius), 8);
  const ring = roundedPolygon(new THREE.Shape(), pts, radius);
  ring.holes.push(roundedPolygon(new THREE.Path(), inset(pts, band), Math.max(0.01, radius - band)));
  return { fill, edge: new THREE.ShapeGeometry(ring, 8) };
}

/* ----------------------------------------------------------------------------
 * Floor and zones
 * ------------------------------------------------------------------------- */

const ORIGIN: V3 = [0, 0, 0];
const FLOOR: { center: V3; size: [number, number] } = { center: [0.2, 0, 0.2], size: [8.6, 5.4] };

/** The hall floor: a low platform with carpet tiles, cool grey so the gear and the light stand out. */
export function HallFloor() {
  const carpet = useCarpetTexture(FLOOR.size[0], FLOOR.size[1]);
  return (
    <group userData={{ noFit: true }}>
      <RoundedBox args={[FLOOR.size[0] + 0.1, 0.14, FLOOR.size[1] + 0.1]} radius={0.05} position={[FLOOR.center[0], -0.07, FLOOR.center[2]]}>
        <meshStandardMaterial color="#1A2030" roughness={0.8} />
      </RoundedBox>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[FLOOR.center[0], 0.001, FLOOR.center[2]]}>
        <planeGeometry args={FLOOR.size} />
        <meshStandardMaterial map={carpet} roughness={0.95} metalness={0} />
      </mesh>
    </group>
  );
}

/**
 * A network's patch of floor: a soft tint and a glowing LED edge in that
 * network's colour. `place` puts it in a rig's own space.
 */
export function Zone({
  geometry,
  color,
  place,
  y = 0.004,
  fill = 0.1,
  edge = 2,
}: {
  geometry: { fill: THREE.BufferGeometry; edge: THREE.BufferGeometry };
  color: string;
  place?: Place;
  y?: number;
  /** Fill opacity. */
  fill?: number;
  /** Edge brightness (glow strength). */
  edge?: number;
}) {
  const edgeColor = useMemo(() => glow(color, edge), [color, edge]);
  return (
    <group position={place?.pos ?? ORIGIN} rotation={[0, place?.ry ?? 0, 0]} userData={{ noFit: true }}>
      <group position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh geometry={geometry.fill} renderOrder={1}>
          <meshBasicMaterial color={color} transparent opacity={fill} depthWrite={false} />
        </mesh>
        <mesh geometry={geometry.edge} position={[0, 0, 0.002]} renderOrder={1}>
          <meshBasicMaterial color={edgeColor} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Event lighting
 * ------------------------------------------------------------------------- */

/** Warm stage wash over the tables, a cool accent on the network corner. Only in this scene. */
export function EventLights() {
  return (
    <group>
      <pointLight position={[-1.7, 3.3, 1.3]} color="#FFC58A" intensity={9} distance={0} decay={2} />
      <pointLight position={[2.1, 2.0, -2.0]} color="#7C8CFF" intensity={3} distance={0} decay={2} />
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The tournament backdrop
 * ------------------------------------------------------------------------- */

const TRUSS_X: [number, number] = [-3.37, 0.07];
const TRUSS_H = 1.95;

export function Backdrop({ title, accent, signal }: { title: string; accent: string; signal: string }) {
  const banner = useBannerTexture(title, accent, signal);
  const cx = (TRUSS_X[0] + TRUSS_X[1]) / 2;
  const width = TRUSS_X[1] - TRUSS_X[0];
  const lens = useMemo(() => glow("#FFD9A6", 2.6), []);
  return (
    <group>
      {/* Two posts on base plates and a beam across the top */}
      {TRUSS_X.map((x) => (
        <group key={x} position={[x, 0, BACKDROP_Z]}>
          <mesh position={[0, TRUSS_H / 2, 0]}>
            <boxGeometry args={[0.08, TRUSS_H, 0.08]} />
            <meshStandardMaterial {...M.aluminum} />
          </mesh>
          <mesh position={[0, 0.01, 0]}>
            <boxGeometry args={[0.36, 0.02, 0.36]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
        </group>
      ))}
      <mesh position={[cx, TRUSS_H - 0.04, BACKDROP_Z]}>
        <boxGeometry args={[width + 0.08, 0.09, 0.09]} />
        <meshStandardMaterial {...M.aluminum} />
      </mesh>
      {/* The banner, in a dark frame */}
      <mesh position={[cx, 1.3, BACKDROP_Z]}>
        <boxGeometry args={[width - 0.04, 1.02, 0.03]} />
        <meshStandardMaterial color="#0B0E1A" roughness={0.7} />
      </mesh>
      <mesh position={[cx, 1.3, BACKDROP_Z + 0.017]}>
        <planeGeometry args={[width - 0.12, 0.94]} />
        <meshStandardMaterial map={banner} emissiveMap={banner} emissive="#FFFFFF" emissiveIntensity={0.55} roughness={0.8} />
      </mesh>
      {/* Two stage lights on the beam, aimed at the tables */}
      {[-2.6, -0.7].map((x) => (
        <group key={x} position={[x, TRUSS_H - 0.17, BACKDROP_Z + 0.12]} rotation={[-0.9, 0, 0]}>
          <mesh>
            <cylinderGeometry args={[0.07, 0.08, 0.17, 16]} />
            <meshStandardMaterial {...M.blackPlastic} />
          </mesh>
          <mesh position={[0, -0.086, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <circleGeometry args={[0.062, 20]} />
            <meshBasicMaterial color={lens} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Tables, chairs and snacks
 * ------------------------------------------------------------------------- */

const LEG = new THREE.CylinderGeometry(0.018, 0.018, TOP - 0.045, 8);
const STRIP_H = 0.014;

/** White folding tables on steel legs, each with an RGB strip under its front edge. */
export function Tables({ rgb }: { rgb: THREE.Material }) {
  const legs = useMemo(
    () =>
      TABLES.flatMap((t) =>
        [
          [-1, -1],
          [1, -1],
          [-1, 1],
          [1, 1],
        ].map(([sx, sz]) => at({ pos: t.pos, ry: t.ry }, [sx * (t.w / 2 - 0.08), (TOP - 0.045) / 2, sz * (TABLE_D / 2 - 0.08)]))
      ),
    []
  );
  const legMat = useMemo(() => new THREE.MeshStandardMaterial(M.darkMetal), []);
  useLayoutEffect(() => () => legMat.dispose(), [legMat]);
  return (
    <group>
      {TABLES.map((t, i) => (
        <group key={i} position={t.pos} rotation={[0, t.ry, 0]}>
          <RoundedBox args={[t.w, 0.045, TABLE_D]} radius={0.014} position={[0, TOP - 0.0225, 0]}>
            <meshStandardMaterial color="#DADCE0" roughness={0.55} metalness={0.02} />
          </RoundedBox>
          <mesh position={[0, TOP - 0.052, TABLE_D / 2 - 0.03]} material={rgb}>
            <boxGeometry args={[t.w - 0.12, STRIP_H, 0.012]} />
          </mesh>
        </group>
      ))}
      <Parts matrices={legs} geometry={LEG} material={legMat} />
    </group>
  );
}

const CHAIR_PARTS = {
  seat: new THREE.BoxGeometry(0.42, 0.07, 0.4),
  back: new THREE.BoxGeometry(0.44, 0.62, 0.07),
  wing: new THREE.BoxGeometry(0.09, 0.2, 0.09),
  stripe: new THREE.BoxGeometry(0.05, 0.5, 0.008),
  arm: new THREE.BoxGeometry(0.05, 0.03, 0.24),
  post: new THREE.BoxGeometry(0.03, 0.15, 0.03),
  gas: new THREE.CylinderGeometry(0.024, 0.024, 0.26, 10),
  spoke: new THREE.BoxGeometry(0.035, 0.03, 0.25),
};
/** The chair back leans away from the table. */
const LEAN = 0.12;
const BACK_AT: V3 = [0, 0.72, 0.22];

/** One gaming chair per rig, facing its table: bucket seat, tall back with stripes in the team colour. */
export function Chairs({ places, accent }: { places: Place[]; accent: string }) {
  const parts = useMemo(() => {
    const chair = (p: Place) => at(p, CHAIR);
    const back = (p: Place) => chair(p).multiply(at(null, BACK_AT, [LEAN, 0, 0]));
    const each = <T,>(items: T[], f: (p: Place, item: T) => THREE.Matrix4) => places.flatMap((p) => items.map((it) => f(p, it)));
    return {
      seat: places.map((p) => chair(p).multiply(at(null, [0, 0.36, 0]))),
      back: places.map(back),
      wing: each([-1, 1], (p, s) => back(p).multiply(at(null, [s * 0.215, 0.24, -0.01]))),
      stripe: each([-1, 1], (p, s) => back(p).multiply(at(null, [s * 0.12, 0, 0.038]))),
      arm: each([-1, 1], (p, s) => chair(p).multiply(at(null, [s * 0.24, 0.52, 0.02]))),
      post: each([-1, 1], (p, s) => chair(p).multiply(at(null, [s * 0.24, 0.43, 0.07]))),
      gas: places.map((p) => chair(p).multiply(at(null, [0, 0.19, 0]))),
      spoke: each([0, 1, 2, 3, 4], (p, k) => {
        const a = (k / 5) * Math.PI * 2;
        return chair(p).multiply(at(null, [Math.sin(a) * 0.125, 0.05, Math.cos(a) * 0.125], [0, a, 0]));
      }),
    };
  }, [places]);
  const mats = useMemo(
    () => ({
      body: new THREE.MeshStandardMaterial({ color: "#1A1B21", roughness: 0.55, metalness: 0.05 }),
      stripe: new THREE.MeshStandardMaterial({ color: accent, roughness: 0.5, emissive: accent, emissiveIntensity: 0.3 }),
      base: new THREE.MeshStandardMaterial(M.darkMetal),
    }),
    [accent]
  );
  useLayoutEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return (
    <group>
      <Parts matrices={parts.seat} geometry={CHAIR_PARTS.seat} material={mats.body} />
      <Parts matrices={parts.back} geometry={CHAIR_PARTS.back} material={mats.body} />
      <Parts matrices={parts.wing} geometry={CHAIR_PARTS.wing} material={mats.body} />
      <Parts matrices={parts.stripe} geometry={CHAIR_PARTS.stripe} material={mats.stripe} />
      <Parts matrices={parts.arm} geometry={CHAIR_PARTS.arm} material={mats.body} />
      <Parts matrices={parts.post} geometry={CHAIR_PARTS.post} material={mats.base} />
      <Parts matrices={parts.gas} geometry={CHAIR_PARTS.gas} material={mats.base} />
      <Parts matrices={parts.spoke} geometry={CHAIR_PARTS.spoke} material={mats.base} />
    </group>
  );
}

/** A pizza box and a few cans in the gap between each table's two rigs. */
export function Snacks() {
  const gap = (TABLES[0].pos[0] - TABLES[0].w / 2 + TABLES[0].pos[0] + TABLES[0].w / 2) / 2 + 0.07;
  return (
    <group>
      <group position={[gap, TOP, TABLES[0].pos[2] + 0.06]} rotation={[0, 0.2, 0]}>
        <mesh position={[0, 0.025, 0]}>
          <boxGeometry args={[0.38, 0.05, 0.38]} />
          <meshStandardMaterial color="#C99B5E" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.0505, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.1, 20]} />
          <meshStandardMaterial color="#B23A2E" roughness={0.8} />
        </mesh>
      </group>
      {(
        [
          [gap - 0.1, TABLES[1].pos[2] + 0.05, "#E5484D"],
          [gap + 0.06, TABLES[1].pos[2] - 0.02, "#2EC4B6"],
          [gap - 0.25, TABLES[1].pos[2] + 0.08, "#F5B83D"],
        ] as const
      ).map(([x, z, c]) => (
        <mesh key={`${x}${z}`} position={[x, TOP + 0.06, z]}>
          <cylinderGeometry args={[0.033, 0.033, 0.12, 14]} />
          <meshStandardMaterial color={c} roughness={0.3} metalness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The network cart
 * ------------------------------------------------------------------------- */

const POST = new THREE.CylinderGeometry(0.014, 0.014, CART_TOP - 0.04, 8);
const CASTER = new THREE.SphereGeometry(0.026, 10, 8);

/** A two-shelf steel cart on casters, for the network gear, with a UPS and spare cable below. */
export function Cart({ spare }: { spare: string }) {
  const corners = useMemo(
    () =>
      [
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz]): V3 => [CART[0] + sx * (CART_W / 2 - 0.04), 0, CART[2] + sz * (CART_D / 2 - 0.04)]),
    []
  );
  const posts = useMemo(() => corners.map((c) => at(null, [c[0], (CART_TOP + 0.04) / 2, c[2]])), [corners]);
  const casters = useMemo(() => corners.map((c) => at(null, [c[0], 0.026, c[2]])), [corners]);
  const mats = useMemo(() => ({ steel: new THREE.MeshStandardMaterial(M.steel), black: new THREE.MeshStandardMaterial(M.blackPlastic) }), []);
  useLayoutEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return (
    <group>
      {[CART_TOP, 0.18].map((y) => (
        <RoundedBox key={y} args={[CART_W, 0.03, CART_D]} radius={0.008} position={[CART[0], y - 0.015, CART[2]]}>
          <meshStandardMaterial {...M.darkMetal} />
        </RoundedBox>
      ))}
      <Parts matrices={posts} geometry={POST} material={mats.steel} />
      <Parts matrices={casters} geometry={CASTER} material={mats.black} />
      {/* A UPS and a coil of spare cable on the lower shelf */}
      <RoundedBox args={[0.36, 0.2, 0.32]} radius={0.015} position={[CART[0] - 0.4, 0.28, CART[2]]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <mesh position={[CART[0] + 0.35, 0.21, CART[2]]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.13, 0.03, 8, 24]} />
        <meshStandardMaterial color={spare} roughness={0.5} />
      </mesh>
    </group>
  );
}
