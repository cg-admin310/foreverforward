"use client";

// The home the network lives in: a cutaway room with a floor, two standing
// walls (a window in the back wall, a door in the side wall, baseboards
// along both). A business is built in shop.tsx; this file also has the
// ladder tray that carries its cable along the ceiling from the rack out to
// the access point.

import { useLayoutEffect, useMemo, useRef } from "react";
import { Line, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { M, PlankFloor, type V3 } from "../kit";
import type { MapGraph } from "./model";

const WALL_H = 1.1;
const WALL_T = 0.12;

/** Many copies of one small part (tray rungs) in a single draw call. */
function Parts({ at, children }: { at: V3[]; children: React.ReactNode }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    at.forEach((p, i) => {
      o.position.set(p[0], p[1], p[2]);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [at]);
  return (
    <instancedMesh key={at.length} ref={ref} args={[undefined, undefined, at.length]}>
      {children}
    </instancedMesh>
  );
}

/* ----------------------------------------------------------------------------
 * Walls
 * ------------------------------------------------------------------------- */

interface Opening {
  kind: "door" | "window";
  /** Along the wall, from its start. */
  from: number;
  to: number;
}

const SILL = 0.42;
const HEAD = 0.92;

/**
 * A straight wall with openings cut into it. `axis` is the direction it runs;
 * `inside` is +1 if the room is on the positive side of it.
 */
function Wall({
  axis,
  at,
  start,
  length,
  color,
  trim,
  openings,
  inside,
}: {
  axis: "x" | "z";
  at: number;
  start: number;
  length: number;
  color: string;
  trim: string;
  openings: Opening[];
  inside: 1 | -1;
}) {
  // A box from u0 to u1 along the wall, y0 to y1 up, `t` thick, offset `off` across it.
  const piece = (u0: number, u1: number, y0: number, y1: number, t = WALL_T, off = 0) => {
    const u = start + (u0 + u1) / 2;
    const len = u1 - u0;
    const position: V3 = axis === "x" ? [u, (y0 + y1) / 2, at + off] : [at + off, (y0 + y1) / 2, u];
    const size: V3 = axis === "x" ? [len, y1 - y0, t] : [t, y1 - y0, len];
    return { position, size };
  };
  const sorted = [...openings].sort((a, b) => a.from - b.from);
  const solid: ReturnType<typeof piece>[] = [];
  const base: ReturnType<typeof piece>[] = [];
  const boardOff = inside * (WALL_T / 2 + 0.01);
  let u = 0;
  for (const o of sorted) {
    if (o.from > u + 0.001) solid.push(piece(u, o.from, 0, WALL_H));
    if (o.kind === "window") solid.push(piece(o.from, o.to, 0, SILL));
    solid.push(piece(o.from, o.to, HEAD, WALL_H));
    // Baseboard runs under windows, stops at doors.
    const boardEnd = o.kind === "door" ? o.from : o.to;
    if (boardEnd > u + 0.001) base.push(piece(u, boardEnd, 0, 0.07, 0.02, boardOff));
    u = o.to;
  }
  if (u < length - 0.001) {
    solid.push(piece(u, length, 0, WALL_H));
    base.push(piece(u, length, 0, 0.07, 0.02, boardOff));
  }
  const trimPiece = piece(0, length, WALL_H, WALL_H + 0.03, WALL_T + 0.02);
  return (
    <group>
      {solid.map((p, i) => (
        <mesh key={i} position={p.position}>
          <boxGeometry args={p.size} />
          <meshStandardMaterial color={color} roughness={0.85} />
        </mesh>
      ))}
      {base.map((p, i) => (
        <mesh key={`b${i}`} position={p.position}>
          <boxGeometry args={p.size} />
          <meshStandardMaterial color="#D9D6CF" roughness={0.6} />
        </mesh>
      ))}
      {/* Brand trim along the top of the wall */}
      <mesh position={[trimPiece.position[0], WALL_H + 0.015, trimPiece.position[2]]}>
        <boxGeometry args={trimPiece.size} />
        <meshBasicMaterial color={trim} toneMapped={false} />
      </mesh>
      {sorted.map((o, i) =>
        o.kind === "window" ? (
          <WindowFrame key={`o${i}`} axis={axis} at={at} u0={start + o.from} u1={start + o.to} inside={inside} />
        ) : (
          <DoorFrame key={`o${i}`} axis={axis} at={at} u0={start + o.from} u1={start + o.to} inside={inside} />
        )
      )}
    </group>
  );
}

/** Puts a local frame (x along the wall, z across it toward the room) into the world. */
function wallFrame(axis: "x" | "z", at: number, u: number, inside: 1 | -1) {
  // Local x runs along the wall, local z points into the room.
  const position: V3 = axis === "x" ? [u, 0, at] : [at, 0, u];
  const rotation: V3 = axis === "x" ? [0, inside === 1 ? 0 : Math.PI, 0] : [0, inside === 1 ? Math.PI / 2 : -Math.PI / 2, 0];
  return { position, rotation, flip: axis === "z" ? -inside : inside };
}

function WindowFrame({ axis, at, u0, u1, inside }: { axis: "x" | "z"; at: number; u0: number; u1: number; inside: 1 | -1 }) {
  const w = u1 - u0;
  const { position, rotation, flip } = wallFrame(axis, at, (u0 + u1) / 2, inside);
  const h = HEAD - SILL;
  const f = 0.035;
  return (
    <group position={position} rotation={rotation}>
      <group scale={[flip, 1, 1]}>
        {/* Frame */}
        {[
          { p: [0, SILL + f / 2, 0] as V3, s: [w, f, WALL_T + 0.01] as V3 },
          { p: [0, HEAD - f / 2, 0] as V3, s: [w, f, WALL_T + 0.01] as V3 },
          { p: [-w / 2 + f / 2, (SILL + HEAD) / 2, 0] as V3, s: [f, h, WALL_T + 0.01] as V3 },
          { p: [w / 2 - f / 2, (SILL + HEAD) / 2, 0] as V3, s: [f, h, WALL_T + 0.01] as V3 },
          { p: [0, (SILL + HEAD) / 2, 0] as V3, s: [0.025, h, 0.05] as V3 },
        ].map((b, i) => (
          <mesh key={i} position={b.p}>
            <boxGeometry args={b.s} />
            <meshStandardMaterial {...M.whitePlastic} />
          </mesh>
        ))}
        {/* Sill, sticking out into the room */}
        <mesh position={[0, SILL - 0.01, WALL_T / 2 + 0.03]}>
          <boxGeometry args={[w + 0.1, 0.03, 0.09]} />
          <meshStandardMaterial {...M.whitePlastic} />
        </mesh>
        {/* Glass */}
        <mesh position={[0, (SILL + HEAD) / 2, 0]}>
          <planeGeometry args={[w - f * 2, h - f * 2]} />
          <meshPhysicalMaterial color="#9FC2D6" transparent opacity={0.22} roughness={0.04} metalness={0.1} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function DoorFrame({ axis, at, u0, u1, inside }: { axis: "x" | "z"; at: number; u0: number; u1: number; inside: 1 | -1 }) {
  const w = u1 - u0;
  const { position, rotation, flip } = wallFrame(axis, at, (u0 + u1) / 2, inside);
  const j = 0.04;
  return (
    <group position={position} rotation={rotation}>
      <group scale={[flip, 1, 1]}>
        {/* Jambs and head */}
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * (w / 2 - j / 2), HEAD / 2, 0]}>
            <boxGeometry args={[j, HEAD, WALL_T + 0.02]} />
            <meshStandardMaterial {...M.whitePlastic} />
          </mesh>
        ))}
        <mesh position={[0, HEAD - j / 2, 0]}>
          <boxGeometry args={[w, j, WALL_T + 0.02]} />
          <meshStandardMaterial {...M.whitePlastic} />
        </mesh>
        {/* The door, standing open into the room, hinged on one side */}
        <group position={[-w / 2 + j, 0, WALL_T / 2]} rotation={[0, -1.15, 0]}>
          <mesh position={[(w - j * 2) / 2, (HEAD - j) / 2, 0.02]}>
            <boxGeometry args={[w - j * 2, HEAD - j - 0.01, 0.04]} />
            <meshStandardMaterial {...M.wood} />
          </mesh>
          <mesh position={[w - j * 2 - 0.08, HEAD * 0.48, 0.05]}>
            <sphereGeometry args={[0.022, 12, 10]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
        </group>
        {/* Threshold */}
        <mesh position={[0, 0.006, 0]}>
          <boxGeometry args={[w, 0.012, WALL_T + 0.04]} />
          <meshStandardMaterial {...M.aluminum} />
        </mesh>
      </group>
    </group>
  );
}

/** Where the openings go, so they miss the cables and the furniture. */
function openingsFor(graph: MapGraph): { back: Opening[]; side: Opening[] } {
  const [fw, fd] = graph.floor.size;
  const [fx, , fz] = graph.floor.center;
  // Along the back wall, measured from its left end; along the side wall, from its back end.
  const alongBack = (x: number) => x - (fx - fw / 2);
  const alongSide = (z: number) => z - (fz - fd / 2);
  if (graph.layout === "home") {
    return {
      back: [{ kind: "window", from: alongBack(-3.2), to: alongBack(-1.6) }],
      side: [{ kind: "door", from: alongSide(0.9), to: alongSide(1.8) }],
    };
  }
  return {
    back: [
      { kind: "window", from: alongBack(-3.6), to: alongBack(-1.8) },
      { kind: "window", from: alongBack(2.6), to: alongBack(4.4) },
    ],
    side: [{ kind: "door", from: alongSide(1.5), to: alongSide(2.5) }],
  };
}

export function Building({ graph, accent }: { graph: MapGraph; accent: string }) {
  const home = graph.layout === "home";
  const [fw, fd] = graph.floor.size;
  const [fx, , fz] = graph.floor.center;
  const wallColor = home ? "#3B3631" : "#2C3038";
  const openings = useMemo(() => openingsFor(graph), [graph]);
  return (
    <group>
      {/* Floor: wood at home, polished concrete at work */}
      <RoundedBox args={[fw, 0.22, fd]} radius={0.06} position={[fx, -0.11, fz]}>
        {home ? (
          <meshStandardMaterial color="#4A3527" roughness={0.6} />
        ) : (
          <meshStandardMaterial color="#3A3D43" roughness={0.45} metalness={0.15} />
        )}
      </RoundedBox>
      {home && <PlankFloor size={[fw - 0.1, fd - 0.1]} position={[fx, 0.002, fz]} tone="#5E412E" boardsAcross={22} />}
      {/* A cutaway: the back and left walls stand, the front and right are open */}
      <Wall
        axis="x"
        at={fz - fd / 2 + WALL_T / 2}
        start={fx - fw / 2}
        length={fw}
        color={wallColor}
        trim={accent}
        openings={openings.back}
        inside={1}
      />
      <Wall
        axis="z"
        at={fx - fw / 2 + WALL_T / 2}
        start={fz - fd / 2 + WALL_T}
        length={fd - WALL_T}
        color={wallColor}
        trim={accent}
        openings={openings.side.map((o) => ({ ...o, from: o.from - WALL_T, to: o.to - WALL_T }))}
        inside={1}
      />
      {/* The open edges, outlined */}
      <Line
        points={[
          [fx + fw / 2, 0.005, fz - fd / 2],
          [fx + fw / 2, 0.005, fz + fd / 2],
          [fx - fw / 2, 0.005, fz + fd / 2],
        ]}
        color={accent}
        lineWidth={1.5}
        transparent
        opacity={0.6}
      />
      {/* Zones as different flooring */}
      {graph.zones.map((z, i) => (
        <mesh key={z.name} position={[z.center[0], 0.004, z.center[2]]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={z.size} />
          <meshStandardMaterial color={i === 0 ? "#4A4F58" : "#2B3A3A"} roughness={i === 0 ? 0.35 : 0.95} />
        </mesh>
      ))}
      {/* Ground outside, where the provider's box stands */}
      <mesh position={[fx - fw / 2 - 1.6, -0.005, fz]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.2, fd * 0.7]} />
        <meshStandardMaterial color="#1F2420" roughness={1} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Ladder cable tray, hung on short threaded rods just under the ceiling
 * ------------------------------------------------------------------------- */

const TRAY_W = 0.3;
const RAIL_H = 0.08;
const RUNG_STEP = 0.24;
const HANGER_STEP = 1.6;

interface Run {
  /** Start and end of the run's center line, at rung height. */
  a: V3;
  b: V3;
}

function trayRuns(graph: MapGraph): Run[] | null {
  const rack = graph.nodes.find((n) => n.kind === "core");
  const ap = graph.nodes.find((n) => n.kind === "ap");
  if (!rack || !ap) return null;
  // The AP cable rides the tray at the AP's ceiling height (see cableRoute).
  const y = ap.pos[1] + 0.44 - 0.055;
  const z = rack.pos[2] + 0.47 + 0.2;
  const x0 = rack.pos[0] + 0.3;
  const x1 = ap.pos[0];
  return [
    { a: [x0, y, z], b: [x1 + TRAY_W / 2, y, z] },
    { a: [x1, y, z + TRAY_W / 2], b: [x1, y, ap.pos[2] - 0.05] },
  ];
}

export function CableTray({ graph }: { graph: MapGraph }) {
  const runs = useMemo(() => trayRuns(graph), [graph]);
  const rungs = useMemo(() => {
    if (!runs) return { x: [] as V3[], z: [] as V3[] };
    const along = (r: Run) => {
      const len = Math.hypot(r.b[0] - r.a[0], r.b[2] - r.a[2]);
      const n = Math.max(2, Math.floor(len / RUNG_STEP));
      return Array.from({ length: n + 1 }, (_, i): V3 => {
        const t = i / n;
        return [r.a[0] + (r.b[0] - r.a[0]) * t, r.a[1], r.a[2] + (r.b[2] - r.a[2]) * t];
      });
    };
    return { x: along(runs[0]), z: along(runs[1]) };
  }, [runs]);
  const hangers = useMemo(() => {
    if (!runs) return [] as { at: V3; alongX: boolean }[];
    return runs.flatMap((r, ri) => {
      const len = Math.hypot(r.b[0] - r.a[0], r.b[2] - r.a[2]);
      const n = Math.max(1, Math.round(len / HANGER_STEP));
      return Array.from({ length: n }, (_, i) => {
        const t = (i + 0.5) / n;
        return { at: [r.a[0] + (r.b[0] - r.a[0]) * t, r.a[1], r.a[2] + (r.b[2] - r.a[2]) * t] as V3, alongX: ri === 0 };
      });
    });
  }, [runs]);
  if (!runs) return null;
  return (
    <group>
      {/* Side rails: a C-channel each side of the run */}
      {runs.map((r, i) => {
        const alongX = i === 0;
        const len = Math.hypot(r.b[0] - r.a[0], r.b[2] - r.a[2]);
        const mid: V3 = [(r.a[0] + r.b[0]) / 2, r.a[1] + RAIL_H / 2 - 0.01, (r.a[2] + r.b[2]) / 2];
        return [-1, 1].map((s) => (
          <mesh
            key={`${i}${s}`}
            position={alongX ? [mid[0], mid[1], mid[2] + (s * TRAY_W) / 2] : [mid[0] + (s * TRAY_W) / 2, mid[1], mid[2]]}
          >
            <boxGeometry args={alongX ? [len, RAIL_H, 0.012] : [0.012, RAIL_H, len]} />
            <meshStandardMaterial color="#AEB3BA" metalness={0.85} roughness={0.32} />
          </mesh>
        ));
      })}
      {/* Rungs */}
      <Parts at={rungs.x}>
        <boxGeometry args={[0.022, 0.014, TRAY_W]} />
        <meshStandardMaterial color="#AEB3BA" metalness={0.85} roughness={0.32} />
      </Parts>
      <Parts at={rungs.z}>
        <boxGeometry args={[TRAY_W, 0.014, 0.022]} />
        <meshStandardMaterial color="#AEB3BA" metalness={0.85} roughness={0.32} />
      </Parts>
      {/* Trapeze hangers: a strut under the tray on two threaded rods */}
      {hangers.map((h, i) => (
        <group key={i} position={h.at} rotation={[0, h.alongX ? 0 : Math.PI / 2, 0]}>
          <mesh position={[0, -0.03, 0]}>
            <boxGeometry args={[0.04, 0.035, TRAY_W + 0.12]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s} position={[0, 0, (s * (TRAY_W + 0.07)) / 2]}>
              <mesh position={[0, 0.07, 0]}>
                <cylinderGeometry args={[0.008, 0.008, 0.2, 6]} />
                <meshStandardMaterial {...M.steel} />
              </mesh>
              <mesh position={[0, 0.17, 0]}>
                <boxGeometry args={[0.07, 0.012, 0.07]} />
                <meshStandardMaterial {...M.darkMetal} />
              </mesh>
            </group>
          ))}
        </group>
      ))}
    </group>
  );
}
