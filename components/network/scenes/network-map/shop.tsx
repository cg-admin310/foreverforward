"use client";

// The business in 3D: a real building with full-height walls that fade when
// the camera is outside them, floors that belong to each area, the network
// closet (the main rack, a two-post rack with the area switches, a plywood
// backboard, a UPS), and the furniture each kind of business is known by.
// Devices are drawn here too, but only the device itself: the register, the
// PC or the printer sits on furniture from the floor plan.
//
// Furniture is many plain boxes, cylinders and blobs drawn as a handful of
// instanced meshes (one per finish), so a full shop costs a few draw calls.

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { CutawayWall, Led, M, OFF, Phone, PlankFloor, RJ45Row, RackCabinet, RackUnit, Screen, Tablet, type V3 } from "../kit";
import type { ScenePalette } from "../theme";
import type { DeviceIcon } from "../business-templates";
import { SHOP, shopPlan, type Blob, type FloorArea, type FloorKind, type Finish, type Part, type Round, type ShopPlan, type WallItem } from "./floorplan";
import type { MapGraph } from "./model";

/* ----------------------------------------------------------------------------
 * Instanced furniture
 * ------------------------------------------------------------------------- */

const FINISH: Record<Finish, { roughness: number; metalness: number }> = {
  matte: { roughness: 0.88, metalness: 0 },
  wood: { roughness: 0.62, metalness: 0 },
  metal: { roughness: 0.45, metalness: 0.55 },
  satin: { roughness: 0.4, metalness: 0.05 },
};
const FINISHES: Finish[] = ["matte", "wood", "metal", "satin"];

interface Inst {
  m: THREE.Matrix4;
  c: THREE.Color;
}

const UP = new THREE.Vector3(0, 1, 0);
function inst(p: V3, s: V3, c: string, ry = 0): Inst {
  const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromAxisAngle(UP, ry), new THREE.Vector3(...s));
  return { m, c: new THREE.Color(c) };
}

/** One instanced mesh: many copies of one shape, each with its own place, size and colour. */
function Instances({ items, geometry, finish }: { items: Inst[]; geometry: THREE.BufferGeometry; finish: Finish }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const material = useMemo(() => new THREE.MeshStandardMaterial({ color: "#FFFFFF", ...FINISH[finish] }), [finish]);
  useEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    items.forEach((it, i) => {
      mesh.setMatrixAt(i, it.m);
      mesh.setColorAt(i, it.c);
    });
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
  }, [items]);
  if (!items.length) return null;
  return <instancedMesh key={items.length} ref={ref} args={[geometry, material, items.length]} />;
}

function Furniture({ parts, rounds, blobs }: { parts: Part[]; rounds: Round[]; blobs: Blob[] }) {
  const geo = useMemo(
    () => ({
      box: new THREE.BoxGeometry(1, 1, 1),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
      blob: new THREE.IcosahedronGeometry(1, 1),
    }),
    []
  );
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);
  const sets = useMemo(() => {
    const boxes = new Map<Finish, Inst[]>(FINISHES.map((f) => [f, []]));
    const cyls = new Map<Finish, Inst[]>(FINISHES.map((f) => [f, []]));
    for (const p of parts) boxes.get(p.k)!.push(inst(p.p, p.s, p.c, p.ry));
    for (const r of rounds) cyls.get(r.k)!.push(inst(r.p, [r.r, r.h, r.r], r.c));
    const soft = blobs.map((b) => inst(b.p, [b.r, b.r * 0.9, b.r], b.c));
    return { boxes, cyls, soft };
  }, [parts, rounds, blobs]);
  return (
    <group>
      {FINISHES.map((f) => (
        <Instances key={`b${f}`} items={sets.boxes.get(f)!} geometry={geo.box} finish={f} />
      ))}
      {FINISHES.map((f) => (
        <Instances key={`c${f}`} items={sets.cyls.get(f)!} geometry={geo.cyl} finish={f} />
      ))}
      <Instances items={sets.soft} geometry={geo.blob} finish="matte" />
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Floors: tile, carpet tile, concrete and quarry tile drawn in code; wood is the kit's planks
 * ------------------------------------------------------------------------- */

/** How many world units one copy of each floor texture covers. */
const FLOOR_SPAN: Record<Exclude<FloorKind, "wood">, number> = { tile: 2.4, carpet: 2.0, concrete: 4.5, quarry: 1.2 };

/** Paints one copy of a floor's pattern. */
function drawFloor(kind: Exclude<FloorKind, "wood">, tone: string): HTMLCanvasElement {
  const n = 512;
  const canvas = document.createElement("canvas");
  canvas.width = n;
  canvas.height = n;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const base = new THREE.Color(tone);
    let seed = 7;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const shade = (dl: number) => `#${base.clone().offsetHSL(0, 0, dl).getHexString()}`;
    ctx.fillStyle = shade(0);
    ctx.fillRect(0, 0, n, n);
    if (kind === "tile" || kind === "quarry") {
      const k = kind === "tile" ? 4 : 6;
      const t = n / k;
      for (let i = 0; i < k; i++)
        for (let j = 0; j < k; j++) {
          ctx.fillStyle = shade((rand() - 0.5) * (kind === "quarry" ? 0.08 : 0.035));
          ctx.fillRect(i * t, j * t, t, t);
        }
      ctx.fillStyle = kind === "quarry" ? "rgba(40,30,25,0.55)" : "rgba(0,0,0,0.22)";
      for (let i = 0; i <= k; i++) {
        ctx.fillRect(i * t - 1.5, 0, 3, n);
        ctx.fillRect(0, i * t - 1.5, n, 3);
      }
    } else if (kind === "carpet") {
      const k = 4;
      const t = n / k;
      for (let i = 0; i < k; i++)
        for (let j = 0; j < k; j++) {
          ctx.fillStyle = shade((i + j) % 2 ? 0.015 : -0.015);
          ctx.fillRect(i * t, j * t, t, t);
          // Each tile's pile runs a quarter turn from its neighbours'.
          ctx.globalAlpha = 0.08;
          ctx.strokeStyle = "#000000";
          ctx.lineWidth = 1;
          for (let s = 4; s < t; s += 5) {
            ctx.beginPath();
            if ((i + j) % 2) {
              ctx.moveTo(i * t + s, j * t);
              ctx.lineTo(i * t + s, j * t + t);
            } else {
              ctx.moveTo(i * t, j * t + s);
              ctx.lineTo(i * t + t, j * t + s);
            }
            ctx.stroke();
          }
          ctx.globalAlpha = 1;
        }
    } else {
      // Concrete: a fine speckle and a couple of saw cuts.
      for (let i = 0; i < 2600; i++) {
        ctx.fillStyle = rand() < 0.5 ? "rgba(0,0,0,0.06)" : "rgba(255,255,255,0.05)";
        ctx.fillRect(rand() * n, rand() * n, 2 + rand() * 3, 2 + rand() * 3);
      }
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.fillRect(0, n / 2 - 1, n, 2);
      ctx.fillRect(n / 2 - 1, 0, 2, n);
    }
    // A little speckle on everything, so no floor reads as flat colour.
    for (let i = 0; i < 1200; i++) {
      ctx.fillStyle = rand() < 0.5 ? "rgba(0,0,0,0.04)" : "rgba(255,255,255,0.035)";
      ctx.fillRect(rand() * n, rand() * n, 1.5, 1.5);
    }
  }
  return canvas;
}

function useFloorTexture(kind: Exclude<FloorKind, "wood">, tone: string): THREE.CanvasTexture {
  const tex = useMemo(() => {
    const t = new THREE.CanvasTexture(drawFloor(kind, tone));
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  }, [kind, tone]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function DrawnFloor({ area, y }: { area: FloorArea & { kind: Exclude<FloorKind, "wood"> }; y: number }) {
  const w = area.x1 - area.x0;
  const d = area.z1 - area.z0;
  const base = useFloorTexture(area.kind, area.tone);
  const map = useMemo(() => {
    const t = base.clone();
    t.repeat.set(w / FLOOR_SPAN[area.kind], d / FLOOR_SPAN[area.kind]);
    t.needsUpdate = true;
    return t;
  }, [base, w, d, area.kind]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(area.x0 + area.x1) / 2, y, (area.z0 + area.z1) / 2]}>
      <planeGeometry args={[w, d]} />
      <meshStandardMaterial map={map} roughness={area.kind === "carpet" ? 0.98 : area.kind === "concrete" ? 0.7 : 0.5} metalness={0} />
    </mesh>
  );
}

function Floor({ area, y }: { area: FloorArea; y: number }) {
  if (area.kind === "wood") {
    const w = area.x1 - area.x0;
    const d = area.z1 - area.z0;
    return <PlankFloor size={[w, d]} position={[(area.x0 + area.x1) / 2, y, (area.z0 + area.z1) / 2]} tone={area.tone} boardsAcross={Math.round(d * 2.6)} />;
  }
  return <DrawnFloor area={area as FloorArea & { kind: Exclude<FloorKind, "wood"> }} y={y} />;
}

/* ----------------------------------------------------------------------------
 * Things on the walls (they fade with their wall, so each has its own material)
 * ------------------------------------------------------------------------- */

function WallThing({ item, accent }: { item: WallItem; accent: string }) {
  const { u: x, y, w, h } = item;
  switch (item.kind) {
    case "window":
      return (
        <group position={[x, y, 0]}>
          <mesh position={[0, 0, 0.012]}>
            <planeGeometry args={[w - 0.08, h - 0.08]} />
            <meshStandardMaterial color="#8FB6CC" emissive="#CFE4F2" emissiveIntensity={0.45} roughness={0.2} />
          </mesh>
          {[
            [0, h / 2, w, 0.05],
            [0, -h / 2, w, 0.05],
            [-w / 2, 0, 0.05, h],
            [w / 2, 0, 0.05, h],
            [0, 0, 0.03, h],
          ].map(([px, py, sx, sy], i) => (
            <mesh key={i} position={[px, py, 0.03]}>
              <boxGeometry args={[sx, sy, 0.06]} />
              <meshStandardMaterial color="#ECEAE4" roughness={0.5} />
            </mesh>
          ))}
          <mesh position={[0, -h / 2 - 0.03, 0.07]}>
            <boxGeometry args={[w + 0.12, 0.03, 0.14]} />
            <meshStandardMaterial color="#ECEAE4" roughness={0.5} />
          </mesh>
        </group>
      );
    case "panel":
      // The business's own colour, painted on the wall behind the front desk.
      return (
        <mesh position={[x, y, 0.008]}>
          <boxGeometry args={[w, h, 0.016]} />
          <meshStandardMaterial color={accent} roughness={0.75} />
        </mesh>
      );
    case "cork":
      return (
        <group position={[x, y, 0.02]}>
          <mesh>
            <boxGeometry args={[w + 0.06, h + 0.06, 0.03]} />
            <meshStandardMaterial color="#6B4A33" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.016]}>
            <planeGeometry args={[w, h]} />
            <meshStandardMaterial color="#B88E5E" roughness={0.95} />
          </mesh>
          {[
            [-0.4, 0.12, "#F2EFE6"],
            [-0.05, -0.1, "#F3D36B"],
            [0.32, 0.15, "#9CC3E0"],
            [0.38, -0.18, "#F2EFE6"],
          ].map(([px, py, c], i) => (
            <mesh key={i} position={[px as number, py as number, 0.018]} rotation={[0, 0, (i - 1.5) * 0.06]}>
              <planeGeometry args={[0.2, 0.26]} />
              <meshStandardMaterial color={c as string} roughness={0.9} />
            </mesh>
          ))}
        </group>
      );
    case "menu":
      return (
        <group position={[x, y, 0.02]}>
          <mesh>
            <boxGeometry args={[w + 0.08, h + 0.08, 0.03]} />
            <meshStandardMaterial color="#6B4A33" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0, 0.016]}>
            <planeGeometry args={[w, h]} />
            <meshStandardMaterial color="#23272A" roughness={0.95} />
          </mesh>
          {[0.2, 0.08, -0.04, -0.16].map((py, i) => (
            <mesh key={i} position={[-0.1 + (i % 2) * 0.04, py, 0.018]}>
              <planeGeometry args={[w * (0.55 - (i % 2) * 0.15), 0.025]} />
              <meshStandardMaterial color="#D9D4C7" roughness={0.9} />
            </mesh>
          ))}
        </group>
      );
    case "hood":
      return (
        <group position={[x, y, 0]}>
          <mesh position={[0, 0, 0.36]}>
            <boxGeometry args={[w, h, 0.72]} />
            <meshStandardMaterial color="#B5BAC0" metalness={0.6} roughness={0.42} />
          </mesh>
          <mesh position={[0, -h / 2 - 0.02, 0.36]}>
            <boxGeometry args={[w - 0.06, 0.03, 0.66]} />
            <meshStandardMaterial color="#5B6067" metalness={0.5} roughness={0.5} />
          </mesh>
        </group>
      );
    case "shelf":
      return (
        <group position={[x, y, 0]}>
          <mesh position={[0, 0, 0.16]}>
            <boxGeometry args={[w, 0.03, 0.32]} />
            <meshStandardMaterial color="#B5BAC0" metalness={0.6} roughness={0.42} />
          </mesh>
          {[-0.5, -0.1, 0.35].map((px, i) => (
            <mesh key={i} position={[px, 0.12 + i * 0.02, 0.16]}>
              <cylinderGeometry args={[0.13 - i * 0.02, 0.12 - i * 0.02, 0.2 + i * 0.04, 16]} />
              <meshStandardMaterial color="#A9AEB5" metalness={0.65} roughness={0.38} />
            </mesh>
          ))}
        </group>
      );
    case "clock":
      return (
        <group position={[x, y, 0.03]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[w / 2, w / 2, 0.04, 28]} />
            <meshStandardMaterial color="#2A2C30" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0, 0.021]}>
            <circleGeometry args={[w / 2 - 0.02, 28]} />
            <meshStandardMaterial color="#F2F0EA" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.04, 0.025]}>
            <boxGeometry args={[0.012, 0.09, 0.004]} />
            <meshStandardMaterial color="#1D1E21" />
          </mesh>
          <mesh position={[0.03, -0.01, 0.025]} rotation={[0, 0, -1.2]}>
            <boxGeometry args={[0.012, 0.07, 0.004]} />
            <meshStandardMaterial color="#1D1E21" />
          </mesh>
        </group>
      );
    case "rollup":
      // A loading-dock roll-up door: ribbed panel, guides each side, a drum housing above.
      return (
        <group position={[x, y, 0]}>
          <mesh position={[0, 0, 0.02]}>
            <boxGeometry args={[w, h, 0.03]} />
            <meshStandardMaterial color="#8C939B" metalness={0.45} roughness={0.5} />
          </mesh>
          {Array.from({ length: 12 }, (_, i) => (
            <mesh key={i} position={[0, -h / 2 + 0.09 + i * 0.165, 0.038]}>
              <boxGeometry args={[w - 0.04, 0.018, 0.008]} />
              <meshStandardMaterial color="#6E757D" metalness={0.45} roughness={0.5} />
            </mesh>
          ))}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * (w / 2 + 0.05), 0, 0.05]}>
              <boxGeometry args={[0.08, h, 0.1]} />
              <meshStandardMaterial color="#E3B22B" roughness={0.6} />
            </mesh>
          ))}
          <mesh position={[0, h / 2 + 0.12, 0.12]}>
            <boxGeometry args={[w + 0.2, 0.24, 0.24]} />
            <meshStandardMaterial color="#5B6067" metalness={0.5} roughness={0.5} />
          </mesh>
        </group>
      );
    case "board":
      return (
        <group position={[x, y, 0.02]}>
          <mesh>
            <boxGeometry args={[w, h, 0.03]} />
            <meshStandardMaterial color="#F4F4F1" roughness={0.35} />
          </mesh>
          <mesh position={[0, -h / 2 - 0.02, 0.04]}>
            <boxGeometry args={[w, 0.03, 0.08]} />
            <meshStandardMaterial {...M.aluminum} />
          </mesh>
        </group>
      );
  }
}

/** The glass front door in the left wall, with daylight behind it. Local x runs along the wall. */
function EntranceDoor({ u }: { u: number }) {
  const w = SHOP.entrance.z1 - SHOP.entrance.z0;
  const h = SHOP.door.h;
  return (
    <group position={[u, 0, 0]}>
      <mesh position={[0, h / 2, 0.01]}>
        <planeGeometry args={[w - 0.08, h - 0.04]} />
        <meshStandardMaterial color="#8FB6CC" emissive="#CFE4F2" emissiveIntensity={0.45} roughness={0.2} />
      </mesh>
      {[
        [-w / 2, h / 2, 0.06, h],
        [w / 2, h / 2, 0.06, h],
        [0, h, w + 0.06, 0.07],
        [0, h / 2, 0.04, h],
        [0, 0.12, w, 0.18],
      ].map(([px, py, sx, sy], i) => (
        <mesh key={i} position={[px, py, 0.035]}>
          <boxGeometry args={[sx, sy, 0.07]} />
          <meshStandardMaterial color="#3A3D42" metalness={0.5} roughness={0.45} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.12, 0.95, 0.09]}>
          <boxGeometry args={[0.03, 0.5, 0.03]} />
          <meshStandardMaterial color="#C2C6CB" metalness={0.7} roughness={0.4} />
        </mesh>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The building
 * ------------------------------------------------------------------------- */

const { w: W, d: D, wallH: H, wallT: T } = SHOP;
const PART_T = 0.1;

function Walls({ plan, accent }: { plan: ShopPlan; accent: string }) {
  const cx = SHOP.closet.x1;
  const cz = SHOP.closet.z1;
  const { x0: dx0, x1: dx1, h: dh } = SHOP.door;
  const seg1 = { x0: SHOP.in.x0, x1: dx0 };
  const seg2 = { x0: dx1, x1: cx + PART_T / 2 };
  const sideLen = cz - PART_T / 2 - SHOP.in.z0;
  const entranceMid = (SHOP.entrance.z0 + SHOP.entrance.z1) / 2;
  return (
    <group>
      {/* Back wall: the backdrop, with the closet's plywood backboard and the business's own things */}
      <CutawayWall size={[W, H, T]} position={[0, 0, -D / 2 + T / 2]} outside="back" color={plan.wall}>
        {plan.back.map((item, i) => (
          <WallThing key={i} item={item} accent={accent} />
        ))}
        <mesh position={[SHOP.switchRack[0], 1.25, 0.012]}>
          <boxGeometry args={[1.7, 1.9, 0.024]} />
          <meshStandardMaterial color="#C4A77B" roughness={0.8} />
        </mesh>
        {/* A coil of spare cable hung on the backboard */}
        <mesh position={[SHOP.switchRack[0] + 0.62, 1.85, 0.06]}>
          <torusGeometry args={[0.13, 0.025, 8, 24]} />
          <meshStandardMaterial color="#2F6FD6" roughness={0.5} />
        </mesh>
      </CutawayWall>
      {/* Left wall, with the front entrance */}
      <CutawayWall size={[D - T * 2, H, T]} position={[-W / 2 + T / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]} outside="back" color={plan.wall}>
        <EntranceDoor u={-entranceMid} />
      </CutawayWall>
      {/* Front and right walls: nearly gone from the usual view, solid when seen from inside */}
      <CutawayWall size={[W, H, T]} position={[0, 0, D / 2 - T / 2]} color={plan.wall} faded={0.07} />
      <CutawayWall size={[D - T * 2, H, T]} position={[W / 2 - T / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]} color={plan.wall} faded={0.07} />

      {/* The network closet: a front wall with a door, and a side wall */}
      <CutawayWall size={[seg1.x1 - seg1.x0, H, PART_T]} position={[(seg1.x0 + seg1.x1) / 2, 0, cz]} color={plan.wall}>
        <mesh position={[(seg1.x1 - seg1.x0) / 2 - 0.025, dh / 2, PART_T / 2]}>
          <boxGeometry args={[0.05, dh, PART_T + 0.04]} />
          <meshStandardMaterial color="#ECEAE4" roughness={0.5} />
        </mesh>
      </CutawayWall>
      <CutawayWall size={[seg2.x1 - seg2.x0, H, PART_T]} position={[(seg2.x0 + seg2.x1) / 2, 0, cz]} color={plan.wall}>
        <group position={[-(seg2.x1 - seg2.x0) / 2, 0, 0]}>
          <mesh position={[0.025, dh / 2, PART_T / 2]}>
            <boxGeometry args={[0.05, dh, PART_T + 0.04]} />
            <meshStandardMaterial color="#ECEAE4" roughness={0.5} />
          </mesh>
          {/* The door, standing open into the closet */}
          <mesh position={[0.05, dh / 2, -(dx1 - dx0) / 2]}>
            <boxGeometry args={[0.045, dh - 0.02, dx1 - dx0 - 0.04]} />
            <meshStandardMaterial color="#8C6A4C" roughness={0.6} />
          </mesh>
          <mesh position={[0.1, 0.95, -(dx1 - dx0) + 0.12]}>
            <sphereGeometry args={[0.03, 10, 8]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
        </group>
      </CutawayWall>
      <CutawayWall size={[dx1 - dx0, H - dh, PART_T]} position={[(dx0 + dx1) / 2, dh, cz]} color={plan.wall} />
      <CutawayWall size={[sideLen, H, PART_T]} position={[cx, 0, SHOP.in.z0 + sideLen / 2]} rotation={[0, Math.PI / 2, 0]} color={plan.wall} />
    </group>
  );
}

/** The two-post rack the area switches hang in, with a cable manager between them. */
function SwitchRack() {
  const [x, z] = SHOP.switchRack;
  const h = 2.0;
  return (
    <group position={[x, 0, z]}>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.62, h / 2, 0]}>
            <boxGeometry args={[0.07, h, 0.09]} />
            <meshStandardMaterial {...M.rackSteel} />
          </mesh>
          <mesh position={[s * 0.62, 0.02, 0]}>
            <boxGeometry args={[0.14, 0.04, 0.6]} />
            <meshStandardMaterial {...M.rackSteel} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, h, 0]}>
        <boxGeometry args={[1.32, 0.06, 0.09]} />
        <meshStandardMaterial {...M.rackSteel} />
      </mesh>
      {/* Horizontal cable manager: a black finger duct between the switches */}
      <mesh position={[0, (SHOP.switchY.A + SHOP.switchY.B) / 2, 0.08]}>
        <boxGeometry args={[1.18, 0.14, 0.2]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={i} position={[-0.52 + i * 0.13, (SHOP.switchY.A + SHOP.switchY.B) / 2, 0.19]}>
          <boxGeometry args={[0.025, 0.14, 0.03]} />
          <meshStandardMaterial {...M.blackPlastic} />
        </mesh>
      ))}
    </group>
  );
}

export function Shop({ graph, accent, palette, reducedMotion }: { graph: MapGraph; accent: string; palette: ScenePalette; reducedMotion: boolean }) {
  const type = graph.businessType ?? "office";
  const plan = shopPlan(type);
  const [rx, rz] = SHOP.rack;
  return (
    <group>
      {/* The slab, and a sidewalk outside the left wall where the provider's box stands */}
      <RoundedBox args={[W + 0.2, 0.22, D + 0.2]} radius={0.06} position={[0, -0.11, 0]}>
        <meshStandardMaterial color="#4A4C50" roughness={0.8} />
      </RoundedBox>
      <mesh position={[-W / 2 - 1.7, -0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[3.4, D]} />
        <meshStandardMaterial color="#5C5F63" roughness={0.9} />
      </mesh>
      {plan.floors.map((area, i) => (
        <Floor key={`${type}${i}`} area={area} y={0.002 + i * 0.002} />
      ))}
      <Walls key={type} plan={plan} accent={accent} />
      <Furniture key={`f${type}`} parts={plan.parts} rounds={plan.rounds} blobs={plan.blobs} />

      {/* The closet: the main rack (patch panels fill the gaps between the active gear), a UPS, the switch rack */}
      <group position={[rx, 0, rz]}>
        <RackCabinet accent={accent} />
        {[0.55, 1.01, 1.47, 1.95].map((y) => (
          <group key={y} position={[0, y, 0.05]}>
            <RackUnit kind="patch" live palette={palette} accent={accent} reducedMotion={reducedMotion} />
          </group>
        ))}
      </group>
      {/* The UPS, in the gap between the two racks */}
      <group position={[rx + 0.94, 0, rz - 0.4]}>
        <RoundedBox args={[0.3, 0.52, 0.62]} radius={0.02} position={[0, 0.26, 0]}>
          <meshStandardMaterial {...M.blackPlastic} />
        </RoundedBox>
        <Led position={[0, 0.44, 0.312]} color={palette.ok} reducedMotion={reducedMotion} />
      </group>
      <SwitchRack />
      <mesh position={[-7.05, 0.17, -2.2]} rotation={[0, 0.3, 0]}>
        <boxGeometry args={[0.5, 0.34, 0.4]} />
        <meshStandardMaterial color="#B48A5E" roughness={0.9} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Network gear and devices that sit on the furniture
 * ------------------------------------------------------------------------- */

/** An area switch in the two-post rack: a 1U box with a row of ports that light per live device. */
export function RackSwitch({ live, lit, palette, accent, reducedMotion }: { live: boolean; lit: number; palette: ScenePalette; accent: string; reducedMotion: boolean }) {
  const sw = 1.12;
  const h = 0.16;
  const sd = 0.5;
  const front = sd / 2 + 0.002;
  return (
    <group>
      <RoundedBox args={[sw, h, sd]} radius={0.015} smoothness={2}>
        <meshStandardMaterial {...M.rackSteel} />
      </RoundedBox>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (sw / 2 + 0.04), 0, front - 0.01]}>
          <boxGeometry args={[0.08, h, 0.02]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
      ))}
      <mesh position={[-sw / 2 + 0.08, 0, front]}>
        <planeGeometry args={[0.08, h * 0.55]} />
        <meshBasicMaterial color={live ? accent : OFF} toneMapped={false} />
      </mesh>
      <RJ45Row count={10} x0={-0.38} y={-0.01} z={front} pitch={0.07} lit={live ? lit : 0} palette={palette} reducedMotion={reducedMotion} />
      <Led position={[sw / 2 - 0.08, 0.03, front + 0.002]} color={live ? palette.ok : palette.danger} reducedMotion={reducedMotion} />
    </group>
  );
}

function Panel({ w, h, on, color }: { w: number; h: number; on: boolean; color: string }) {
  return (
    <group>
      <RoundedBox args={[w + 0.04, h + 0.04, 0.035]} radius={0.01}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <Screen w={w} h={h} on={on} color={color} position={[0, 0, 0.019]} />
    </group>
  );
}

/**
 * One device, without furniture: it sits at its origin on top of whatever
 * the floor plan put under it (a wall mount's origin is the mount), facing +z.
 */
export function ShopDevice({ icon, on, color, palette }: { icon: DeviceIcon; on: boolean; color: string; palette: ScenePalette }) {
  switch (icon) {
    case "desk":
      // A PC: monitor on a stand, keyboard, mouse, and a small tower beside it.
      return (
        <group>
          <RoundedBox args={[0.24, 0.02, 0.18]} radius={0.008} position={[0, 0.01, -0.06]}>
            <meshStandardMaterial {...M.darkMetal} />
          </RoundedBox>
          <mesh position={[0, 0.14, -0.08]}>
            <boxGeometry args={[0.045, 0.24, 0.035]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <group position={[0, 0.4, -0.06]}>
            <Panel w={0.56} h={0.32} on={on} color={color} />
          </group>
          <mesh position={[0, 0.012, 0.17]}>
            <boxGeometry args={[0.44, 0.022, 0.14]} />
            <meshStandardMaterial {...M.blackPlastic} />
          </mesh>
          <mesh position={[0.32, 0.012, 0.18]}>
            <boxGeometry args={[0.06, 0.022, 0.1]} />
            <meshStandardMaterial {...M.blackPlastic} />
          </mesh>
          <RoundedBox args={[0.16, 0.36, 0.34]} radius={0.015} position={[0.48, 0.18, -0.04]}>
            <meshStandardMaterial {...M.blackPlastic} />
          </RoundedBox>
          <Led position={[0.48, 0.3, 0.132]} color={on ? palette.ok : palette.danger} />
        </group>
      );
    case "register":
      return (
        <group>
          <RoundedBox args={[0.42, 0.1, 0.38]} radius={0.015} position={[-0.08, 0.05, 0]}>
            <meshStandardMaterial {...M.blackPlastic} />
          </RoundedBox>
          <mesh position={[-0.08, 0.18, -0.06]}>
            <boxGeometry args={[0.05, 0.16, 0.05]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <group position={[-0.08, 0.34, -0.03]} rotation={[-0.35, 0, 0]}>
            <Panel w={0.36} h={0.24} on={on} color={color} />
          </group>
          <RoundedBox args={[0.12, 0.2, 0.06]} radius={0.02} position={[0.26, 0.11, 0.1]} rotation={[-0.4, 0, 0]}>
            <meshStandardMaterial {...M.blackPlastic} />
          </RoundedBox>
          <Screen w={0.09} h={0.06} on={on} color={color} position={[0.26, 0.15, 0.135]} rotation={[-0.4, 0, 0]} />
        </group>
      );
    case "terminal":
      // A touchscreen on a short neck: a self-checkout, a host stand, a check-in screen.
      return (
        <group>
          <mesh position={[0, 0.01, -0.06]}>
            <boxGeometry args={[0.26, 0.02, 0.2]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <mesh position={[0, 0.12, -0.08]}>
            <boxGeometry args={[0.05, 0.22, 0.05]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <group position={[0, 0.3, -0.04]} rotation={[-0.5, 0, 0]}>
            <Panel w={0.46} h={0.3} on={on} color={color} />
          </group>
        </group>
      );
    case "scanner":
      // A small scanner with a screen: a price checker, a card reader, a handheld.
      return (
        <group>
          <mesh position={[0, 0.06, 0]}>
            <boxGeometry args={[0.07, 0.12, 0.07]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <group position={[0, 0.2, 0]} rotation={[-0.45, 0, 0]}>
            <RoundedBox args={[0.2, 0.24, 0.08]} radius={0.025}>
              <meshStandardMaterial {...M.blackPlastic} />
            </RoundedBox>
            <Screen w={0.15} h={0.12} on={on} color={color} position={[0, 0.03, 0.041]} />
            <mesh position={[0, -0.08, 0.041]}>
              <planeGeometry args={[0.14, 0.03]} />
              <meshBasicMaterial color={on ? palette.danger : OFF} toneMapped={false} />
            </mesh>
          </group>
        </group>
      );
    case "printer":
      return (
        <group>
          <RoundedBox args={[0.6, 0.3, 0.46]} radius={0.04} position={[0, 0.15, 0]}>
            <meshStandardMaterial {...M.whitePlastic} />
          </RoundedBox>
          <mesh position={[0, 0.17, 0.235]}>
            <boxGeometry args={[0.42, 0.03, 0.01]} />
            <meshStandardMaterial color="#111111" />
          </mesh>
          <mesh position={[0, 0.07, 0.29]}>
            <boxGeometry args={[0.36, 0.015, 0.14]} />
            <meshStandardMaterial {...M.whitePlastic} />
          </mesh>
          <mesh position={[0, 0.082, 0.29]}>
            <boxGeometry args={[0.3, 0.004, 0.12]} />
            <meshStandardMaterial color="#F6F5F0" roughness={0.9} />
          </mesh>
          <Screen w={0.12} h={0.06} on={on} color={color} position={[0.18, 0.302, 0.12]} rotation={[-Math.PI / 2, 0, 0]} />
        </group>
      );
    case "camera":
      // A dome camera on a wall arm; the origin is where it's fixed to the wall.
      return (
        <group>
          <mesh position={[0, 0, 0.01]}>
            <boxGeometry args={[0.14, 0.14, 0.02]} />
            <meshStandardMaterial {...M.whitePlastic} />
          </mesh>
          <mesh position={[0, 0, 0.11]}>
            <boxGeometry args={[0.05, 0.05, 0.2]} />
            <meshStandardMaterial {...M.whitePlastic} />
          </mesh>
          <mesh position={[0, -0.02, 0.24]}>
            <cylinderGeometry args={[0.13, 0.13, 0.06, 24]} />
            <meshStandardMaterial {...M.whitePlastic} />
          </mesh>
          <mesh position={[0, -0.05, 0.24]}>
            <sphereGeometry args={[0.11, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <meshStandardMaterial color="#10141C" roughness={0.25} metalness={0.2} />
          </mesh>
          <Led position={[0.1, 0.0, 0.33]} color={on ? palette.ok : palette.danger} />
        </group>
      );
    case "display":
      // A screen; the origin is its centre. A bracket behind it holds it to a wall or a cart.
      return (
        <group>
          <mesh position={[0, 0, -0.05]}>
            <boxGeometry args={[0.32, 0.22, 0.06]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <Panel w={1.0} h={0.56} on={on} color={color} />
        </group>
      );
    case "phone":
      // Lying face up on whatever it's on.
      return (
        <group position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0.35]}>
          <Phone on={on} color={color} scale={0.58} />
        </group>
      );
    case "tablet":
      // Propped up on a little stand.
      return (
        <group>
          <mesh position={[0, 0.06, -0.08]} rotation={[0.6, 0, 0]}>
            <boxGeometry args={[0.2, 0.16, 0.03]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <group position={[0, 0.18, 0]} rotation={[-0.55, 0, 0]} scale={0.72}>
            <Tablet on={on} color={color} />
          </group>
        </group>
      );
    case "laptop":
      return (
        <group>
          <RoundedBox args={[0.5, 0.025, 0.34]} radius={0.008} position={[0, 0.013, 0.04]}>
            <meshStandardMaterial {...M.aluminum} />
          </RoundedBox>
          <group position={[0, 0.025, -0.13]} rotation={[-0.3, 0, 0]}>
            <RoundedBox args={[0.5, 0.33, 0.016]} radius={0.008} position={[0, 0.165, 0]}>
              <meshStandardMaterial {...M.aluminum} />
            </RoundedBox>
            <Screen w={0.46} h={0.29} on={on} color={color} position={[0, 0.165, 0.009]} />
          </group>
        </group>
      );
    default:
      return (
        <RoundedBox args={[0.4, 0.3, 0.3]} radius={0.03} position={[0, 0.15, 0]}>
          <meshStandardMaterial {...M.blackPlastic} />
        </RoundedBox>
      );
  }
}

/** Where a device's cable plugs in, in the device's own frame (before its turn). */
export function deviceSocketLocal(icon: DeviceIcon): V3 {
  switch (icon) {
    case "desk":
      return [0.48, 0.12, -0.2];
    case "camera":
      return [0, -0.05, -0.02];
    case "display":
      return [0, -0.22, -0.08];
    case "printer":
      return [-0.2, 0.1, -0.26];
    default:
      return [0, 0.06, -0.2];
  }
}

/** The tap area around a device, in its own frame: roomy, so a fingertip finds it. */
export function deviceHit(icon: DeviceIcon): { size: V3; at: V3 } {
  switch (icon) {
    case "desk":
      return { size: [1.1, 0.7, 0.7], at: [0.1, 0.3, 0] };
    case "register":
      return { size: [0.8, 0.6, 0.7], at: [0, 0.25, 0] };
    case "terminal":
      return { size: [0.7, 0.6, 0.6], at: [0, 0.25, 0] };
    case "camera":
      return { size: [0.6, 0.5, 0.6], at: [0, -0.05, 0.2] };
    case "display":
      return { size: [1.15, 0.75, 0.4], at: [0, 0, 0] };
    case "printer":
      return { size: [0.8, 0.5, 0.7], at: [0, 0.2, 0] };
    default:
      return { size: [0.7, 0.5, 0.7], at: [0, 0.18, 0] };
  }
}

/** How far above a device its name goes. */
export function deviceLabelLift(icon: DeviceIcon): number {
  switch (icon) {
    case "desk":
      return 0.95;
    case "register":
    case "terminal":
      return 0.8;
    case "camera":
      return 0.45;
    case "display":
      return 0.6;
    case "printer":
      return 0.6;
    default:
      return 0.5;
  }
}
