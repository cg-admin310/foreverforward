"use client";

// The room around the plug-in bench: a home-office corner at the desk's scale
// (1 unit = 10 cm, the desktop at y = 0, the floor 75 cm below it). A painted
// back wall and a side wall with a window (both CutawayWalls, so the corner
// can be seen from behind), a plank floor with a rug, the desk's steel frame,
// a chair pushed back, and a power strip on the floor that every power cord
// hangs down to. The everyday desk gets a lamp, a cork board and a print; the
// streaming setup gets a ring light (lit once it's live), a poster and a
// glowing shelf. Nothing here is tappable or moves the framing: the stage
// still frames the desk and the gear.

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { CableTube, CutawayWall, M, PlankFloor, glow, type V3 } from "../kit";
import type { SceneBrand, ScenePalette } from "../theme";
import type { BenchSet } from "./model";

/** The desktop: 165 x 84 cm, its top at y = 0. */
export const DESK = { w: 16.5, d: 8.4, z: 0.1 };

/** The room: floor 75 cm below the desktop, the back wall 2.5 cm behind the desk. */
const FLOOR_Y = -7.5;
const WALL_Z = -4.35;
const SIDE_X = -9.3;
const WALL_T = 1.2;
const WALL_H = 25;
const BACK = { x0: SIDE_X - WALL_T, x1: 12.5 };
const SIDE = { z0: WALL_Z, z1: 8.0 };
const FLOOR_AREA = { x0: SIDE_X, x1: BACK.x1, z0: WALL_Z, z1: 8.5 };

/** Back wall: world (x, y) to a point on its inside face. */
const onBack = (x: number, y: number, out = 0): V3 => [x - (BACK.x0 + BACK.x1) / 2, y - FLOOR_Y, out];
/** Side wall: world (z, y) to a point on its inside face. */
const onSide = (z: number, y: number, out = 0): V3 => [(SIDE.z0 + SIDE.z1) / 2 - z, y - FLOOR_Y, out];

/** The power strip on the floor under the back of the desk, and its six outlets. */
const STRIP = { x: 1.0, z: -3.75, w: 4.0 };
const outletX = (i: number) => STRIP.x - STRIP.w / 2 + 0.4 + i * 0.58;

/* ----------------------------------------------------------------------------
 * Small helpers
 * ------------------------------------------------------------------------- */

/** Many boxes in one draw call: each with its own position, size, turn and (optionally) color. */
export function InstancedBoxes({
  boxes,
  children,
}: {
  boxes: { p: V3; s: V3; r?: V3; c?: string }[];
  children: React.ReactNode;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const c = new THREE.Color();
    boxes.forEach((b, i) => {
      o.position.set(b.p[0], b.p[1], b.p[2]);
      o.rotation.set(b.r?.[0] ?? 0, b.r?.[1] ?? 0, b.r?.[2] ?? 0);
      o.scale.set(b.s[0], b.s[1], b.s[2]);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      if (b.c) m.setColorAt(i, c.set(b.c));
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingBox();
    m.computeBoundingSphere();
  }, [boxes]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, boxes.length]}>
      <boxGeometry />
      {children}
    </instancedMesh>
  );
}

const UP = new THREE.Vector3(0, 1, 0);

/** A round bar from a to b: lamp arms, tripod legs, a mic arm. */
export function Rod({ a, b, r, segments = 10, children }: { a: V3; b: V3; r: number; segments?: number; children: React.ReactNode }) {
  const va = new THREE.Vector3(a[0], a[1], a[2]);
  const vb = new THREE.Vector3(b[0], b[1], b[2]);
  const len = va.distanceTo(vb);
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const quat = new THREE.Quaternion().setFromUnitVectors(UP, vb.clone().sub(va).normalize());
  return (
    <mesh position={mid} quaternion={quat}>
      <cylinderGeometry args={[r, r, len, segments]} />
      {children}
    </mesh>
  );
}

/** A canvas texture drawn once. */
function useDrawn(w: number, h: number, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, deps: unknown[]) {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) draw(ctx, w, h);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
    // The drawing depends only on the listed values.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h, ...deps]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/** A soft round falloff, white in the middle: light pools and glows. */
function useRadialFalloff() {
  return useDrawn(
    128,
    128,
    (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      g.addColorStop(0, "rgba(255,255,255,1)");
      g.addColorStop(0.45, "rgba(255,255,255,0.45)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    },
    []
  );
}

/** A glow that fades downward from its top edge: light from a strip washing a wall. */
function useDownwardFalloff() {
  return useDrawn(
    32,
    128,
    (ctx, w, h) => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, "rgba(255,255,255,0.9)");
      g.addColorStop(0.35, "rgba(255,255,255,0.35)");
      g.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
      // Soften the sides so the wash has no hard edges.
      const s = ctx.createLinearGradient(0, 0, w, 0);
      s.addColorStop(0, "rgba(0,0,0,1)");
      s.addColorStop(0.2, "rgba(0,0,0,0)");
      s.addColorStop(0.8, "rgba(0,0,0,0)");
      s.addColorStop(1, "rgba(0,0,0,1)");
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = s;
      ctx.fillRect(0, 0, w, h);
    },
    []
  );
}

/* ----------------------------------------------------------------------------
 * The room
 * ------------------------------------------------------------------------- */

const LOOK = {
  desk: { wall: "#B3A58E", rug: "#8E5A45", rugEdge: "#E6DCC8", bag: "#3F5446", mug: "#E9E3D6", chair: "#34373E" },
  creator: { wall: "#34405A", rug: "#23272F", rugEdge: "#3A4152", bag: "#24272E", mug: "#1E2025", chair: "#24262C" },
};

export function Room({
  set,
  palette,
  brand,
  live,
}: {
  set: BenchSet;
  palette: ScenePalette;
  brand: SceneBrand;
  /** The streaming setup is live: the ring light comes on. */
  live: boolean;
}) {
  const look = LOOK[set];
  const creator = set === "creator";
  const backW = BACK.x1 - BACK.x0;
  const sideW = SIDE.z1 - SIDE.z0;
  return (
    <group userData={{ noFit: true }}>
      {/* The room's base and floor: oak planks on a dark slab, cut off at the open sides like a model. */}
      <mesh position={[(BACK.x0 + BACK.x1) / 2, FLOOR_Y - 0.3, (WALL_Z - WALL_T + FLOOR_AREA.z1) / 2]}>
        <boxGeometry args={[backW, 0.6, FLOOR_AREA.z1 - (WALL_Z - WALL_T)]} />
        <meshStandardMaterial color="#26221F" roughness={0.85} />
      </mesh>
      <PlankFloor
        size={[FLOOR_AREA.x1 - FLOOR_AREA.x0, FLOOR_AREA.z1 - FLOOR_AREA.z0]}
        position={[(FLOOR_AREA.x0 + FLOOR_AREA.x1) / 2, FLOOR_Y + 0.002, (FLOOR_AREA.z0 + FLOOR_AREA.z1) / 2]}
        tone="#8B6B4E"
        boardsAcross={9}
      />
      <Rug color={look.rug} edge={look.rugEdge} />

      <CutawayWall size={[backW, WALL_H, WALL_T]} position={[(BACK.x0 + BACK.x1) / 2, FLOOR_Y, WALL_Z - WALL_T / 2]} outside="back" color={look.wall}>
        <Skirting width={backW} />
        <Outlet />
        {creator ? <Poster brand={brand} palette={palette} /> : <CorkBoard />}
        {!creator && <Print />}
        <Shelf creator={creator} palette={palette} />
      </CutawayWall>
      <CutawayWall
        size={[sideW, WALL_H, WALL_T]}
        position={[SIDE_X - WALL_T / 2, FLOOR_Y, (SIDE.z0 + SIDE.z1) / 2]}
        rotation={[0, Math.PI / 2, 0]}
        outside="back"
        color={look.wall}
      >
        <Skirting width={sideW} />
        <Window night={creator} />
      </CutawayWall>
      {creator && <ShelfGlow palette={palette} />}

      <DeskFrame />
      <Chair color={look.chair} />
      <Backpack color={look.bag} />
      <PowerStrip set={set} palette={palette} />
      {creator ? <RingLight on={live} palette={palette} /> : <DeskLamp palette={palette} />}
      <Mug color={look.mug} />
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Floor and walls
 * ------------------------------------------------------------------------- */

function Rug({ color, edge }: { color: string; edge: string }) {
  const at: V3 = [4.0, FLOOR_Y + 0.03, 5.3];
  return (
    <group position={at}>
      <RoundedBox args={[14, 0.06, 6.2]} radius={0.03} smoothness={2}>
        <meshStandardMaterial color={edge} roughness={0.95} />
      </RoundedBox>
      <RoundedBox args={[13.1, 0.07, 5.3]} radius={0.03} smoothness={2}>
        <meshStandardMaterial color={color} roughness={0.98} />
      </RoundedBox>
    </group>
  );
}

function Skirting({ width }: { width: number }) {
  return (
    <mesh position={[0, 0.45, 0.075]}>
      <boxGeometry args={[width, 0.9, 0.15]} />
      <meshStandardMaterial color="#ECE8DF" roughness={0.6} />
    </mesh>
  );
}

/** A double wall socket behind the desk, with the power strip plugged into it. */
function Outlet() {
  const [x, y] = onBack(-2.2, -4.0);
  return (
    <group position={[x, y, 0]}>
      <RoundedBox args={[0.75, 1.2, 0.06]} radius={0.02} smoothness={2} position={[0, 0, 0.03]}>
        <meshStandardMaterial color="#F1EEE7" roughness={0.5} />
      </RoundedBox>
      {[0.28, -0.28].map((dy) => (
        <mesh key={dy} position={[0, dy, 0.065]}>
          <boxGeometry args={[0.38, 0.38, 0.02]} />
          <meshStandardMaterial color="#D9D5CC" roughness={0.6} />
        </mesh>
      ))}
      {/* The strip's plug in the lower socket */}
      <RoundedBox args={[0.34, 0.4, 0.26]} radius={0.05} smoothness={2} position={[0, -0.28, 0.2]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
    </group>
  );
}

/** A cork board above the lamp, with a few notes pinned to it. */
function CorkBoard() {
  const [x, y] = onBack(-7.5, 3.4);
  const notes = useMemo(
    () => [
      { p: [-0.7, 0.25, 0.08] as V3, s: [0.6, 0.7, 0.01] as V3, r: [0, 0, 0.06] as V3, c: "#F4EBD0" },
      { p: [0.05, 0.3, 0.08] as V3, s: [0.7, 0.5, 0.01] as V3, r: [0, 0, -0.04] as V3, c: "#CFE3F0" },
      { p: [0.75, 0.1, 0.08] as V3, s: [0.55, 0.65, 0.01] as V3, r: [0, 0, 0.08] as V3, c: "#F6D7A7" },
      { p: [-0.25, -0.45, 0.08] as V3, s: [0.9, 0.45, 0.01] as V3, r: [0, 0, -0.02] as V3, c: "#EEECE6" },
    ],
    []
  );
  return (
    <group position={[x, y, 0]}>
      <mesh position={[0, 0, 0.04]}>
        <boxGeometry args={[2.6, 1.8, 0.08]} />
        <meshStandardMaterial {...M.wood} color="#8A6446" />
      </mesh>
      <mesh position={[0, 0, 0.07]}>
        <boxGeometry args={[2.4, 1.6, 0.04]} />
        <meshStandardMaterial color="#B4875A" roughness={0.95} />
      </mesh>
      <InstancedBoxes boxes={notes}>
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} />
      </InstancedBoxes>
    </group>
  );
}

/** A framed print of hills at dusk, over the printer. */
function Print() {
  const [x, y] = onBack(6.3, 3.0);
  const art = useDrawn(
    256,
    176,
    (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#F1C88E");
      sky.addColorStop(1, "#DE8D5C");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = "#FFE6B8";
      ctx.beginPath();
      ctx.arc(w * 0.66, h * 0.5, h * 0.16, 0, Math.PI * 2);
      ctx.fill();
      const hills: [string, number, number][] = [
        ["#7C6250", 0.58, 0.9],
        ["#57463B", 0.7, 1.4],
        ["#3B312B", 0.82, 2.1],
      ];
      for (const [c, base, f] of hills) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let i = 0; i <= 32; i++) {
          const px = (i / 32) * w;
          ctx.lineTo(px, h * base + Math.sin(i * 0.4 * f + base * 9) * h * 0.06);
        }
        ctx.lineTo(w, h);
        ctx.fill();
      }
    },
    []
  );
  return (
    <group position={[x, y, 0]}>
      <mesh position={[0, 0, 0.05]}>
        <boxGeometry args={[2.8, 2.0, 0.1]} />
        <meshStandardMaterial color="#2B2420" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.101]}>
        <planeGeometry args={[2.55, 1.75]} />
        <meshStandardMaterial color="#F2EEE6" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0, 0.103]}>
        <planeGeometry args={[2.05, 1.32]} />
        <meshStandardMaterial map={art} roughness={0.85} />
      </mesh>
    </group>
  );
}

/** A game-art poster: a striped sun over a grid, in the stage's colors. No words. */
function Poster({ brand, palette }: { brand: SceneBrand; palette: ScenePalette }) {
  const [x, y] = onBack(6.5, 3.0);
  const art = useDrawn(
    240,
    336,
    (ctx, w, h) => {
      const sky = ctx.createLinearGradient(0, 0, 0, h);
      sky.addColorStop(0, "#0A1024");
      sky.addColorStop(0.62, "#1C1A44");
      sky.addColorStop(1, "#0A0E1E");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);
      // Stars
      ctx.fillStyle = "rgba(255,255,255,0.7)";
      for (let i = 0; i < 26; i++) ctx.fillRect((i * 97) % w, (i * 53) % (h * 0.5), 2, 2);
      // Sun, cut by stripes
      const cx = w / 2;
      const cy = h * 0.5;
      const r = w * 0.3;
      const sun = ctx.createLinearGradient(0, cy - r, 0, cy + r);
      sun.addColorStop(0, palette.signal);
      sun.addColorStop(1, brand.primary);
      ctx.fillStyle = sun;
      ctx.beginPath();
      ctx.arc(cx, cy, r, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#1C1A44";
      for (let i = 0; i < 5; i++) ctx.fillRect(cx - r, cy - r * 0.45 + i * r * 0.11, r * 2, 2 + i * 1.4);
      // Mountains and the grid floor
      ctx.fillStyle = "#0B0F22";
      ctx.beginPath();
      ctx.moveTo(0, cy);
      ctx.lineTo(w * 0.18, cy - 26);
      ctx.lineTo(w * 0.34, cy - 6);
      ctx.lineTo(w * 0.7, cy - 4);
      ctx.lineTo(w * 0.84, cy - 30);
      ctx.lineTo(w, cy);
      ctx.fill();
      ctx.fillStyle = "#0B0F22";
      ctx.fillRect(0, cy, w, h - cy);
      ctx.strokeStyle = palette.signal;
      ctx.globalAlpha = 0.75;
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 9; i++) {
        const yy = cy + Math.pow(i / 8, 1.8) * (h - cy);
        ctx.beginPath();
        ctx.moveTo(0, yy);
        ctx.lineTo(w, yy);
        ctx.stroke();
      }
      for (let i = -6; i <= 6; i++) {
        ctx.beginPath();
        ctx.moveTo(cx + i * 6, cy);
        ctx.lineTo(cx + i * 46, h);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
    [palette.signal, brand.primary]
  );
  return (
    <group position={[x, y, 0]}>
      <mesh position={[0, 0, 0.03]}>
        <boxGeometry args={[3.1, 4.3, 0.06]} />
        <meshStandardMaterial color="#141518" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.062]}>
        <planeGeometry args={[2.95, 4.15]} />
        <meshStandardMaterial map={art} roughness={0.7} />
      </mesh>
    </group>
  );
}

/** A floating shelf: books and a plant (and on the streaming setup, a speaker and an LED strip). */
function Shelf({ creator, palette }: { creator: boolean; palette: ScenePalette }) {
  const top = 4.92;
  const [x, y] = onBack(2.3, top);
  const books = useMemo(() => {
    const tones = creator
      ? ["#2C3E66", "#A33B3B", "#E3DED3", "#3F7F6E"]
      : ["#7A3E2E", "#2F4A6B", "#D9CFB8", "#5E6B3A", "#8C6A3C", "#3A3F47", "#B8573F", "#E7E1D2"];
    let bx = -2.05;
    return tones.map((c, i) => {
      const t = 0.24 + ((i * 37) % 9) * 0.012;
      const h = 1.45 + ((i * 53) % 7) * 0.08;
      const b = { p: [bx + t / 2, h / 2, 0.85] as V3, s: [t, h, 1.25] as V3, c };
      bx += t + 0.02;
      return b;
    });
  }, [creator]);
  return (
    <group position={[x, y, 0]}>
      <RoundedBox args={[4.6, 0.22, 1.9]} radius={0.03} smoothness={2} position={[0, -0.11, 0.95]}>
        <meshStandardMaterial {...M.wood} color="#9A7452" />
      </RoundedBox>
      <InstancedBoxes boxes={books}>
        <meshStandardMaterial color="#FFFFFF" roughness={0.8} />
      </InstancedBoxes>
      {/* A book lying flat, and a plant in a pot at the other end */}
      <mesh position={[0.2, 0.12, 0.9]} rotation={[0, 0.15, 0]}>
        <boxGeometry args={[1.25, 0.24, 0.95]} />
        <meshStandardMaterial color={creator ? "#D9A441" : "#4D6A5A"} roughness={0.8} />
      </mesh>
      {creator && (
        // A small bookshelf speaker
        <group position={[0.6, 0.6, 0.8]}>
          <RoundedBox args={[0.8, 1.2, 0.9]} radius={0.05} smoothness={2}>
            <meshStandardMaterial {...M.blackPlastic} />
          </RoundedBox>
          <mesh position={[0, -0.15, 0.452]}>
            <circleGeometry args={[0.26, 24]} />
            <meshStandardMaterial color="#2A2C31" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.35, 0.452]}>
            <circleGeometry args={[0.1, 16]} />
            <meshStandardMaterial color="#2A2C31" roughness={0.7} />
          </mesh>
        </group>
      )}
      <group position={[1.6, 0, 0.9]}>
        <mesh position={[0, 0.34, 0]}>
          <cylinderGeometry args={[0.36, 0.28, 0.68, 20]} />
          <meshStandardMaterial color="#C9C2B4" roughness={0.75} />
        </mesh>
        {[
          [0, 1.0, 0, 0.42],
          [-0.28, 0.85, 0.12, 0.3],
          [0.26, 0.9, -0.08, 0.32],
        ].map(([lx, ly, lz, r], i) => (
          <mesh key={i} position={[lx, ly, lz]} scale={[1, 1.15, 1]}>
            <icosahedronGeometry args={[r, 1]} />
            <meshStandardMaterial color={i === 0 ? "#4E7A4A" : "#3F6A3D"} roughness={0.85} flatShading />
          </mesh>
        ))}
      </group>
      {/* Brackets */}
      {[-1.7, 1.7].map((bx) => (
        <mesh key={bx} position={[bx, -0.45, 0.55]}>
          <boxGeometry args={[0.12, 0.55, 1.1]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
      ))}
      {creator && (
        // An LED strip under the front edge, in the stage's signal color
        <mesh position={[0, -0.24, 1.8]}>
          <boxGeometry args={[4.3, 0.04, 0.05]} />
          <meshBasicMaterial color={glow(palette.signal, 2.0)} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

/** The LED strip's light washing the wall under the shelf. Hidden from behind the wall. */
function ShelfGlow({ palette }: { palette: ScenePalette }) {
  const tex = useDownwardFalloff();
  const ref = useRef<THREE.Mesh>(null);
  useFrame(({ camera }) => {
    if (ref.current) ref.current.visible = camera.position.z > WALL_Z;
  });
  return (
    <mesh ref={ref} position={[2.3, 3.1, WALL_Z + 0.02]}>
      <planeGeometry args={[6.4, 3.4]} />
      <meshBasicMaterial map={tex} color={palette.signal} transparent opacity={0.32} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/** A window in the side wall: dusk over the everyday desk, night over the streaming setup. */
const WINDOW = { z: 1.4, w: 5.6, y0: 1.5, h: 9.5 };

function Window({ night }: { night: boolean }) {
  const { w, h } = WINDOW;
  const [x, y] = onSide(WINDOW.z, WINDOW.y0 + h / 2);
  const sky = useDrawn(
    64,
    160,
    (ctx, cw, ch) => {
      const g = ctx.createLinearGradient(0, 0, 0, ch);
      if (night) {
        g.addColorStop(0, "#050A18");
        g.addColorStop(1, "#1C2B57");
      } else {
        g.addColorStop(0, "#2A3B72");
        g.addColorStop(0.65, "#C77D6A");
        g.addColorStop(1, "#F2B377");
      }
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, cw, ch);
      // Rooftops across the street, a few windows lit.
      ctx.fillStyle = night ? "#04070F" : "#2E2430";
      const roofs = [118, 108, 124, 112, 120, 104, 116];
      roofs.forEach((r, i) => ctx.fillRect(i * 10 - 2, r, 11, ch - r));
      ctx.fillStyle = night ? "rgba(255,214,140,0.85)" : "rgba(255,224,170,0.6)";
      [
        [6, 128],
        [27, 120],
        [44, 134],
        [55, 124],
        [16, 142],
      ].forEach(([px, py]) => ctx.fillRect(px, py, 2, 3));
    },
    [night]
  );
  const frame = useMemo(() => {
    const { w, h } = WINDOW;
    const f = 0.22;
    const d = 0.3;
    return [
      { p: [0, h / 2 - f / 2, d / 2] as V3, s: [w, f, d] as V3 },
      { p: [0, -h / 2 + f / 2, d / 2] as V3, s: [w, f, d] as V3 },
      { p: [-w / 2 + f / 2, 0, d / 2] as V3, s: [f, h, d] as V3 },
      { p: [w / 2 - f / 2, 0, d / 2] as V3, s: [f, h, d] as V3 },
      { p: [0, 0, d / 2] as V3, s: [0.14, h, d * 0.8] as V3 },
      { p: [0, h * 0.12, d / 2] as V3, s: [w, 0.14, d * 0.8] as V3 },
    ];
  }, []);
  return (
    <group position={[x, y, 0]}>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[w - 0.2, h - 0.2]} />
        <meshBasicMaterial map={sky} />
      </mesh>
      <InstancedBoxes boxes={frame}>
        <meshStandardMaterial color="#EEEBE4" roughness={0.55} />
      </InstancedBoxes>
      <mesh position={[0, -h / 2 - 0.08, 0.35]}>
        <boxGeometry args={[w + 0.6, 0.18, 0.7]} />
        <meshStandardMaterial color="#EEEBE4" roughness={0.55} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Furniture
 * ------------------------------------------------------------------------- */

/** The desk's black steel frame: four legs, side rails, feet, and a stretcher across the back. */
function DeskFrame() {
  const steel = useMemo(() => new THREE.MeshStandardMaterial({ color: "#26282C", metalness: 0.55, roughness: 0.5 }), []);
  useEffect(() => () => steel.dispose(), [steel]);
  const lx = DESK.w / 2 - 0.6;
  const zf = DESK.z + DESK.d / 2 - 0.6;
  const zb = DESK.z - DESK.d / 2 + 0.6;
  const top = -0.35;
  const legH = top - FLOOR_Y;
  const parts: { p: V3; s: V3 }[] = [];
  for (const x of [-lx, lx]) {
    parts.push({ p: [x, FLOOR_Y + legH / 2, zf], s: [0.45, legH, 0.45] });
    parts.push({ p: [x, FLOOR_Y + legH / 2, zb], s: [0.45, legH, 0.45] });
    parts.push({ p: [x, top - 0.25, DESK.z], s: [0.4, 0.5, zf - zb] });
    parts.push({ p: [x, FLOOR_Y + 0.09, DESK.z], s: [0.55, 0.18, zf - zb + 0.8] });
  }
  parts.push({ p: [0, top - 0.55, zb], s: [lx * 2, 0.55, 0.22] });
  return (
    <group>
      {parts.map((b, i) => (
        <mesh key={i} position={b.p} material={steel}>
          <boxGeometry args={b.s} />
        </mesh>
      ))}
    </group>
  );
}

/** An office chair, swivelled away from the desk as if someone just got up. */
function Chair({ color }: { color: string }) {
  const fabric = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.92, metalness: 0 }), [color]);
  const black = useMemo(() => new THREE.MeshStandardMaterial({ ...M.blackPlastic }), []);
  useEffect(
    () => () => {
      fabric.dispose();
      black.dispose();
    },
    [fabric, black]
  );
  const legs = [0, 1, 2, 3, 4].map((i) => (i / 5) * Math.PI * 2 + 0.3);
  return (
    <group position={[9.6, FLOOR_Y, 6.0]} rotation={[0, -2.0, 0]}>
      {legs.map((a) => (
        <group key={a} rotation={[0, a, 0]}>
          <mesh position={[0, 0.5, 1.2]} rotation={[0.08, 0, 0]} material={black}>
            <boxGeometry args={[0.32, 0.2, 2.4]} />
          </mesh>
          <mesh position={[0, 0.22, 2.35]} material={black}>
            <sphereGeometry args={[0.22, 10, 8]} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, 0.55, 0]} material={black}>
        <cylinderGeometry args={[0.36, 0.36, 0.35, 16]} />
      </mesh>
      <mesh position={[0, 1.1, 0]} material={black}>
        <cylinderGeometry args={[0.3, 0.3, 1.0, 16]} />
      </mesh>
      <mesh position={[0, 2.6, 0]}>
        <cylinderGeometry args={[0.18, 0.18, 2.4, 14]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh position={[0, 3.78, 0]} material={black}>
        <boxGeometry args={[1.6, 0.3, 1.6]} />
      </mesh>
      <RoundedBox args={[4.8, 0.75, 4.6]} radius={0.3} smoothness={3} position={[0, 4.28, 0]} material={fabric} />
      <mesh position={[0, 5.0, -2.3]} material={black}>
        <boxGeometry args={[0.55, 2.2, 0.22]} />
      </mesh>
      <RoundedBox args={[4.4, 3.8, 0.7]} radius={0.3} smoothness={3} position={[0, 7.2, -2.55]} rotation={[-0.1, 0, 0]} material={fabric} />
      {[-2.25, 2.25].map((x) => (
        <group key={x}>
          <mesh position={[x, 5.3, -0.3]} material={black}>
            <boxGeometry args={[0.25, 1.6, 0.35]} />
          </mesh>
          <RoundedBox args={[0.55, 0.2, 2.0]} radius={0.08} smoothness={2} position={[x, 6.15, 0]} material={black} />
        </group>
      ))}
    </group>
  );
}

/** A backpack dropped on the floor by the desk leg. */
function Backpack({ color }: { color: string }) {
  const cloth = useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.95 }), [color]);
  useEffect(() => () => cloth.dispose(), [cloth]);
  return (
    <group position={[-5.6, FLOOR_Y, 2.4]} rotation={[0, 0.5, 0]}>
      <group rotation={[-0.16, 0, 0]}>
        <RoundedBox args={[3.0, 4.0, 1.5]} radius={0.55} smoothness={3} position={[0, 2.0, 0]} material={cloth} />
        <RoundedBox args={[2.3, 1.7, 0.6]} radius={0.25} smoothness={2} position={[0, 1.25, 0.82]} material={cloth} />
        <mesh position={[0, 2.25, 0.79]}>
          <boxGeometry args={[2.0, 0.05, 0.05]} />
          <meshStandardMaterial {...M.blackPlastic} />
        </mesh>
        <mesh position={[0, 4.05, 0]} rotation={[0, Math.PI / 2, 0]} material={cloth}>
          <torusGeometry args={[0.32, 0.07, 8, 20, Math.PI]} />
        </mesh>
      </group>
    </group>
  );
}

function Mug({ color }: { color: string }) {
  return (
    <group position={[7.3, 0, 1.9]}>
      <mesh position={[0, 0.47, 0]}>
        <cylinderGeometry args={[0.38, 0.35, 0.94, 24]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.85, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.33, 24]} />
        <meshStandardMaterial color="#3B2418" roughness={0.2} />
      </mesh>
      <mesh position={[0.37, 0.5, 0]} rotation={[0, 0, -Math.PI / 2]}>
        <torusGeometry args={[0.2, 0.055, 8, 16, Math.PI]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Power: the strip on the floor and the cords that hang down to it
 * ------------------------------------------------------------------------- */

/** Each cord: where it leaves its device, how it lies and hangs, and the outlet it ends in. */
function cords(set: BenchSet): { id: string; color: string; outlet: number; path: V3[] }[] {
  const gap = WALL_Z + 0.12;
  const edge = DESK.z - DESK.d / 2;
  // Over the back edge of the desk, down the gap by the wall with a little
  // sideways sag, along the floor, and into the back of its plug.
  const drop = (x: number, outlet: number): V3[] => [
    [x, 0.05, edge - 0.03],
    [x, -0.35, gap],
    [x + (outletX(outlet) - x) * 0.25, -2.6, gap - 0.02],
    [x + (outletX(outlet) - x) * 0.75, FLOOR_Y + 1.2, gap - 0.02],
    [outletX(outlet), FLOOR_Y + 0.3, STRIP.z - 0.5],
    [outletX(outlet), FLOOR_Y + 0.6, STRIP.z - 0.12],
  ];
  const list = [
    // The charger brick's cord comes over the back edge of the desk.
    { id: "charger", color: M.whitePlastic.color, outlet: 1, path: [[-0.8, -0.25, -4.23] as V3, ...drop(-0.8, 1).slice(2)] },
    // The monitor's power cord leaves its inlet, sags behind the stand, and goes over the edge.
    {
      id: "monitor",
      color: "#1B1C1F",
      outlet: 2,
      path: [[-1.44, 1.72, -2.56], [-1.44, 1.7, -2.8], [-1.38, 0.75, -3.1], [-1.3, 0.04, -3.4], [-1.15, 0.04, -3.95], ...drop(-1.1, 2)] as V3[],
    },
    {
      id: "router",
      color: "#1B1C1F",
      outlet: 3,
      path: [[3.7, 0.15, -3.8], [3.75, 0.04, -4.02], ...drop(3.8, 3)] as V3[],
    },
  ];
  if (set === "desk") {
    list.push(
      { id: "printer", color: "#1B1C1F", outlet: 4, path: [[7.3, 0.3, -2.5], [7.35, 0.04, -2.95], [7.2, 0.04, -3.9], ...drop(7.1, 4)] as V3[] },
      { id: "lamp", color: "#1B1C1F", outlet: 0, path: [[-7.4, 0.05, -3.5], [-7.35, 0.04, -3.95], ...drop(-7.3, 0)] as V3[] }
    );
  } else {
    list.push({
      id: "ring",
      color: "#1B1C1F",
      outlet: 0,
      // Down the ring light's pole from the hub, then off the back of the desk.
      path: [[-7.3, 0.95, -3.2], [-7.28, 0.45, -3.32], [-7.25, 0.04, -3.6], [-7.25, 0.04, -3.95], ...drop(-7.2, 0)] as V3[],
    });
  }
  return list;
}

function PowerStrip({ set, palette }: { set: BenchSet; palette: ScenePalette }) {
  const list = useMemo(() => cords(set), [set]);
  const paths = useMemo(() => list.map((c) => c.path.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), [list]);
  const outlets = useMemo(
    () => [0, 1, 2, 3, 4, 5].map((i) => ({ p: [outletX(i), FLOOR_Y + 0.355, STRIP.z] as V3, s: [0.36, 0.02, 0.4] as V3 })),
    []
  );
  const plugs = useMemo(
    () => list.map((c) => ({ p: [outletX(c.outlet), FLOOR_Y + 0.52, STRIP.z] as V3, s: [0.3, 0.32, 0.36] as V3 })),
    [list]
  );
  // The strip's own cord, to the wall socket behind the desk.
  const feed = useMemo(
    () =>
      [
        [-2.2, -4.36, WALL_Z + 0.2],
        [-2.15, -5.6, WALL_Z + 0.16],
        [-2.0, FLOOR_Y + 0.5, WALL_Z + 0.2],
        [-1.6, FLOOR_Y + 0.07, STRIP.z - 0.15],
        [STRIP.x - STRIP.w / 2, FLOOR_Y + 0.17, STRIP.z],
      ].map((p) => new THREE.Vector3(p[0], p[1], p[2])),
    []
  );
  return (
    <group>
      <RoundedBox args={[STRIP.w, 0.35, 0.65]} radius={0.08} smoothness={2} position={[STRIP.x, FLOOR_Y + 0.175, STRIP.z]}>
        <meshStandardMaterial color="#E8E6E0" roughness={0.5} />
      </RoundedBox>
      <InstancedBoxes boxes={outlets}>
        <meshStandardMaterial color="#2A2B2F" roughness={0.8} />
      </InstancedBoxes>
      <InstancedBoxes boxes={plugs}>
        <meshStandardMaterial {...M.blackPlastic} />
      </InstancedBoxes>
      {/* The lit rocker switch */}
      <mesh position={[STRIP.x + STRIP.w / 2 - 0.3, FLOOR_Y + 0.37, STRIP.z]}>
        <boxGeometry args={[0.28, 0.06, 0.36]} />
        <meshBasicMaterial color={glow(palette.signal, 1.6)} toneMapped={false} />
      </mesh>
      {list.map((c, i) => (
        <CableTube key={c.id} points={paths[i]} color={c.color} radius={0.035} />
      ))}
      <CableTube points={feed} color="#1B1C1F" radius={0.04} />
      {/* The monitor's power plug in its inlet */}
      <mesh position={[-1.44, 1.72, -2.6]}>
        <boxGeometry args={[0.2, 0.14, 0.16]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Lights that are part of the set
 * ------------------------------------------------------------------------- */

/** The lamp's joints, and where its shade points: down and forward onto the desk. */
const LAMP = (() => {
  const base: V3 = [-7.4, 0, -3.3];
  const elbow: V3 = [-7.6, 3.0, -3.8];
  const head: V3 = [-6.5, 3.4, -2.6];
  const d = new THREE.Vector3(0.35, -1, 0.4).normalize();
  const h = new THREE.Vector3(...head);
  return {
    base,
    elbow,
    head,
    shadeAt: h.clone().addScaledVector(d, 0.3),
    bulbAt: h.clone().addScaledVector(d, 0.66),
    shadeQuat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, -1, 0), d),
    bulbQuat: new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), d),
    /** Where the light lands on the desk. */
    hit: h.clone().addScaledVector(d, h.y / -d.y),
  };
})();

const ENAMEL = { color: "#1E1F22", metalness: 0.3, roughness: 0.55 };

/** An architect's lamp in the back corner, its warm light pooling on the desk. */
function DeskLamp({ palette }: { palette: ScenePalette }) {
  const pool = useRadialFalloff();
  const { base, elbow, head, shadeAt, bulbAt, shadeQuat, bulbQuat, hit } = LAMP;
  const warm = useMemo(() => glow(palette.signal, 2.0), [palette.signal]);
  return (
    <group>
      <mesh position={[base[0], 0.07, base[2]]}>
        <cylinderGeometry args={[0.5, 0.56, 0.14, 28]} />
        <meshStandardMaterial {...ENAMEL} />
      </mesh>
      <Rod a={[base[0], 0.14, base[2]]} b={elbow} r={0.05}>
        <meshStandardMaterial {...ENAMEL} />
      </Rod>
      <mesh position={elbow}>
        <sphereGeometry args={[0.09, 12, 10]} />
        <meshStandardMaterial {...ENAMEL} />
      </mesh>
      <Rod a={elbow} b={head} r={0.045}>
        <meshStandardMaterial {...ENAMEL} />
      </Rod>
      <mesh position={shadeAt} quaternion={shadeQuat}>
        <cylinderGeometry args={[0.16, 0.55, 0.72, 24, 1, true]} />
        <meshStandardMaterial {...ENAMEL} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={bulbAt} quaternion={bulbQuat}>
        <circleGeometry args={[0.5, 24]} />
        <meshBasicMaterial color={warm} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {/* The pool of light it throws on the desk */}
      <mesh position={[hit.x, 0.009, hit.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.4, 3.4]} />
        <meshBasicMaterial map={pool} color={palette.signal} transparent opacity={0.28} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** A ring light on a desk tripod in the back corner. It comes on when the stream goes live. */
function RingLight({ on, palette }: { on: boolean; palette: ScenePalette }) {
  const at: V3 = [-7.3, 0, -3.2];
  const hub: V3 = [at[0], 1.0, at[2]];
  const metal = { ...M.blackPlastic };
  const lit = useMemo(() => glow(palette.text, 2.2), [palette.text]);
  return (
    <group>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        return (
          <Rod key={i} a={hub} b={[at[0] + Math.sin(a) * 0.75, 0.02, at[2] + Math.cos(a) * 0.75]} r={0.035}>
            <meshStandardMaterial {...metal} />
          </Rod>
        );
      })}
      <Rod a={[at[0], 0.95, at[2]]} b={[at[0], 2.2, at[2]]} r={0.05}>
        <meshStandardMaterial {...M.darkMetal} />
      </Rod>
      <group position={[at[0], 3.3, at[2]]} rotation={[0, 0.5, 0]}>
        <mesh>
          <torusGeometry args={[1.05, 0.13, 12, 48]} />
          <meshStandardMaterial {...metal} />
        </mesh>
        <mesh position={[0, 0, 0.06]}>
          <torusGeometry args={[1.05, 0.095, 10, 48]} />
          {on ? <meshBasicMaterial color={lit} toneMapped={false} /> : <meshStandardMaterial color="#5A5D66" roughness={0.4} />}
        </mesh>
        {/* The bracket from the ring down to the pole */}
        <mesh position={[0, -1.12, 0]}>
          <boxGeometry args={[0.16, 0.2, 0.16]} />
          <meshStandardMaterial {...metal} />
        </mesh>
      </group>
    </group>
  );
}
