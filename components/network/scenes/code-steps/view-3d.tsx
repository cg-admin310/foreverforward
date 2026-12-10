"use client";

// Put the steps in order, in 3D: a small city printed on a board on a
// wooden table, with a six-wheeled delivery robot. The route the program
// will take is drawn faintly on the streets before it runs and lights up in
// the signal color as the robot drives it, with a number on every tile a move
// ends on, so the tiles can be counted from any angle. Tap a tile to see
// what's there; Step (on the stage) runs one card.
//
// Nothing moves on its own, so the stage draws on demand: the robot asks for
// frames only while it's driving, turning or shaking.
//
// Everything repeated (building bodies, window bands, roofs, trees, route
// segments) is one instanced mesh each. The street print is drawn once per
// mission onto a canvas.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, StageFloor, type SceneLabel } from "../stage-3d";
import { M, glow, seedOf } from "../kit";
import type { ScenePalette } from "../theme";
import { DX, DY, SIZE, cellName, doorSide, moveMarks, terrainAt, tileKind, type Cell, type Dir, type Mission } from "./model";
import { COPY } from "./copy";

/** Tells three.js a canvas texture was redrawn (kept out of render code for the React compiler). */
function markDirty(t: THREE.Texture) {
  t.needsUpdate = true;
}
import type { CodeViewProps } from "./index";

/** The board's top surface. The table top is y = 0. */
const TOP = 0.16;
const MARGIN = 0.3;
const BOARD = SIZE + MARGIN * 2;
const FOOT = 0.78;
const STOREY = 0.22;

/** Material colors: real asphalt, paint, cardboard and traffic cones, not course colors. */
const ASPHALT = "#2A2D33";
const PAINT = "#D9D4C3";
const KERB = "#8E9196";
const LOT = "#6F7378";
const GRASS = "#3D6338";
const CARDBOARD = "#B98A55";
const CONE = "#E8742A";
const FACADES = ["#CFC8BA", "#8C6A56", "#A3A8AE", "#6E7682", "#B8A384", "#D8D4CC"];
const LEAVES = ["#3F7A3A", "#4C8A40", "#356B37", "#5A8F45"];

const world = (c: Cell): [number, number] => [c.x - SIZE / 2 + 0.5, c.y - SIZE / 2 + 0.5];
const yawOf = (d: Dir) => Math.atan2(DX[d], DY[d]);

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

// Scratch objects for writing instance matrices. Used synchronously only.
const scratch = new THREE.Object3D();
const tint = new THREE.Color();

/* ----------------------------------------------------------------------------
 * The street print
 * ------------------------------------------------------------------------- */

function drawStreets(m: Mission, palette: ScenePalette): HTMLCanvasElement {
  const PX = 160;
  const N = Math.round(BOARD * PX);
  const canvas = document.createElement("canvas");
  canvas.width = N;
  canvas.height = N;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  ctx.fillStyle = "#1B1D22";
  ctx.fillRect(0, 0, N, N);
  const o = MARGIN * PX;
  const road = (x: number, y: number) => terrainAt(m.map, x, y) === "road" || terrainAt(m.map, x, y) === "cones";

  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const x0 = o + x * PX;
      const y0 = o + y * PX;
      const t = terrainAt(m.map, x, y);
      if (t === "road" || t === "cones") {
        ctx.fillStyle = ASPHALT;
        ctx.fillRect(x0, y0, PX, PX);
        // Center line toward every connected neighbor.
        ctx.strokeStyle = PAINT;
        ctx.lineWidth = 4;
        ctx.setLineDash([16, 14]);
        ctx.globalAlpha = 0.75;
        const cx = x0 + PX / 2;
        const cy = y0 + PX / 2;
        for (const d of [0, 1, 2, 3] as Dir[]) {
          const nx = x + DX[d];
          const ny = y + DY[d];
          const onMap = nx >= 0 && ny >= 0 && nx < SIZE && ny < SIZE;
          // Off the map, only a road that runs straight through carries on out of town.
          if (onMap ? !road(nx, ny) : !road(x - DX[d], y - DY[d])) continue;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + (DX[d] * PX) / 2, cy + (DY[d] * PX) / 2);
          ctx.stroke();
        }
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        if (t === "cones") {
          // Closure hatching.
          ctx.save();
          ctx.beginPath();
          ctx.rect(x0 + 10, y0 + 10, PX - 20, PX - 20);
          ctx.clip();
          ctx.globalAlpha = 0.5;
          for (let k = -PX; k < PX * 2; k += 28) {
            ctx.fillStyle = k % 56 === 0 ? CONE : "#EDEDED";
            ctx.beginPath();
            ctx.moveTo(x0 + k, y0);
            ctx.lineTo(x0 + k + 14, y0);
            ctx.lineTo(x0 + k + 14 - PX, y0 + PX);
            ctx.lineTo(x0 + k - PX, y0 + PX);
            ctx.fill();
          }
          ctx.restore();
          ctx.globalAlpha = 1;
        }
      } else {
        // A kerb all round, then the lot or the grass.
        ctx.fillStyle = KERB;
        ctx.fillRect(x0, y0, PX, PX);
        ctx.fillStyle = t === "park" ? GRASS : LOT;
        ctx.fillRect(x0 + 12, y0 + 12, PX - 24, PX - 24);
        if (t === "park") {
          let s = (x * 31 + y * 17) % 97;
          for (let k = 0; k < 40; k++) {
            s = (s * 53 + 29) % 997;
            ctx.fillStyle = s % 2 ? "rgba(0,0,0,0.12)" : "rgba(255,255,255,0.06)";
            ctx.beginPath();
            ctx.arc(x0 + 14 + (s % (PX - 28)), y0 + 14 + ((s * 7) % (PX - 28)), 3 + (s % 5), 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
  }

  // The pickup bay and the doormats.
  const bay = (c: Cell) => {
    ctx.strokeStyle = "#E2B93B";
    ctx.lineWidth = 6;
    ctx.strokeRect(o + c.x * PX + 18, o + c.y * PX + 18, PX - 36, PX - 36);
  };
  bay(m.depot);
  for (const d of m.doors) {
    const side = doorSide(m, d);
    const cx = o + d.x * PX + PX / 2 + (DX[side] * PX) / 2 - DX[side] * 22;
    const cy = o + d.y * PX + PX / 2 + (DY[side] * PX) / 2 - DY[side] * 22;
    const w = DX[side] ? 26 : 60;
    const h = DX[side] ? 60 : 26;
    ctx.fillStyle = "#5A4030";
    ctx.fillRect(cx - w / 2, cy - h / 2, w, h);
  }

  // The grid, so every tile reads as a square, and the map letters.
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = 2;
  for (let i = 0; i <= SIZE; i++) {
    ctx.beginPath();
    ctx.moveTo(o + i * PX, o);
    ctx.lineTo(o + i * PX, o + SIZE * PX);
    ctx.moveTo(o, o + i * PX);
    ctx.lineTo(o + SIZE * PX, o + i * PX);
    ctx.stroke();
  }
  ctx.fillStyle = palette.muted;
  ctx.font = "700 30px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  for (let i = 0; i < SIZE; i++) {
    ctx.fillText("ABCDEF"[i], o + i * PX + PX / 2, o / 2);
    ctx.fillText(String(i + 1), o / 2, o + i * PX + PX / 2);
  }
  return canvas;
}

/* ----------------------------------------------------------------------------
 * The city's layout: where every building and tree goes
 * ------------------------------------------------------------------------- */

interface Building {
  cell: Cell;
  h: number;
  color: string;
  unit: boolean;
}

function layout(m: Mission) {
  const buildings: Building[] = [];
  const trees: { x: number; z: number; s: number; color: string }[] = [];
  const doorBuildings = new Set(m.doors.map((d) => `${d.x + DX[doorSide(m, d)]},${d.y + DY[doorSide(m, d)]}`));
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const t = terrainAt(m.map, x, y);
      const r = seedOf(`${m.id}:${x},${y}`);
      if (t === "building") {
        // Houses with a delivery door stay low; the rest of the skyline varies.
        const storeys = doorBuildings.has(`${x},${y}`) ? 2 + Math.round(r) : 2 + Math.floor(r * 4);
        buildings.push({ cell: { x, y }, h: storeys * STOREY + 0.1, color: FACADES[Math.floor(r * FACADES.length) % FACADES.length], unit: r > 0.35 });
      } else if (t === "park") {
        const [wx, wz] = world({ x, y });
        for (let k = 0; k < 3; k++) {
          const a = seedOf(`t${x}${y}${k}a`);
          const b = seedOf(`t${x}${y}${k}b`);
          trees.push({
            x: wx + (k - 1) * 0.26 + (a - 0.5) * 0.12,
            z: wz + (k === 1 ? -0.18 : 0.16) + (b - 0.5) * 0.12,
            s: 0.8 + a * 0.45,
            color: LEAVES[Math.floor(b * LEAVES.length) % LEAVES.length],
          });
        }
      }
    }
  }
  return { buildings, trees };
}

/* ----------------------------------------------------------------------------
 * The scene
 * ------------------------------------------------------------------------- */

export default function CodeSteps3D(props: CodeViewProps) {
  const { mission, trace, cursor, frame, failed, inspect, palette, brand, onInspect } = props;
  const [hover, setHover] = useState<Cell | null>(null);
  const [robotHot, setRobotHot] = useState(false);
  // Hover labels are for a mouse; a tap on a tile pins its label instead.
  const [coarse] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  // Never leave the pointer cursor behind when the view goes away.
  useEffect(() => () => setCursor(false), []);

  const city = useMemo(() => layout(mission), [mission]);
  const st = frame.state;
  const [rx, rz] = world(st);

  const heightAt = (c: Cell) => city.buildings.find((b) => b.cell.x === c.x && b.cell.y === c.y)?.h ?? 0.2;
  const tileLabel = (c: Cell) => `${cellName(c.x, c.y)}: ${COPY.tiles[tileKind(mission, c.x, c.y)]}`;

  const labels: SceneLabel[] = [];
  let robotText: string | null = null;
  let robotColor = palette.text;
  if (failed && trace.failAt !== null) {
    robotText = COPY.failShort[trace.frames[trace.failAt].fail ?? "crash"];
    robotColor = palette.danger;
  } else if (cursor !== null && cursor === trace.frames.length - 1 && trace.outcome === "delivered") {
    robotText = COPY.stage.done;
    robotColor = palette.ok;
  } else if (cursor !== null && cursor > 0 && frame.kind) {
    robotText = COPY.short[frame.kind];
    robotColor = palette.signal;
  }
  if (robotText) {
    labels.push({
      id: `robot-${robotText}`,
      priority: 5,
      position: [rx, TOP + 0.85, rz],
      content: (
        <Pill3D color={robotColor} border={robotColor === palette.text ? undefined : robotColor}>
          {failed ? "✕ " : ""}
          {robotText}
        </Pill3D>
      ),
    });
  }
  for (const [id, c] of [
    ["inspect", inspect],
    ["hover", !coarse && hover && (!inspect || hover.x !== inspect.x || hover.y !== inspect.y) ? hover : null],
  ] as const) {
    if (!c) continue;
    const [x, z] = world(c);
    labels.push({
      id: `${id}-${c.x}-${c.y}`,
      position: [x, TOP + heightAt(c) + 0.3, z],
      content: (
        <Pill3D color={id === "inspect" ? palette.text : palette.muted} border={id === "inspect" ? palette.signal : undefined}>
          {tileLabel(c)}
        </Pill3D>
      ),
    });
  }

  return (
    <Stage3D
      palette={palette}
      label={COPY.stage.label(COPY.missions[mission.id].title)}
      camera={[0, 7.6, 6.6]}
      target={[0, 0.2, 0.35]}
      fov={40}
      minDistance={4.5}
      maxDistance={15}
      maxPolar={1.15}
      labels={labels}
      onMiss={() => onInspect(null)}
      shadow={{ y: TOP, size: 8, opacity: 0.6 }}
      animating={false}
    >
      <StageFloor radius={12} color={palette.panel} y={-0.9} />
      {/* The table the city sits on */}
      <RoundedBox args={[9.2, 0.3, 8.4]} radius={0.06} smoothness={3} position={[0, -0.15, 0.2]}>
        <meshStandardMaterial {...M.wood} />
      </RoundedBox>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <mesh key={`${sx}${sz}`} position={[sx * 4.2, -0.6, 0.2 + sz * 3.8]}>
            <boxGeometry args={[0.18, 0.62, 0.18]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
        ))
      )}

      <Board key={`board-${mission.id}`} mission={mission} palette={palette} accent={brand.primary} />
      <Buildings key={`b-${mission.id}`} buildings={city.buildings} onHover={setHover} onPick={onInspect} />
      <Trees key={`t-${mission.id}`} trees={city.trees} />
      <ClosedRoads mission={mission} />
      <Doors mission={mission} delivered={st.delivered} palette={palette} accent={brand.primary} />
      <Parcels at={mission.depot} count={st.depotLeft} />
      <Route {...props} />
      <RouteNumbers path={props.path} cursor={cursor} palette={palette} />
      <TileHits hover={coarse ? null : hover} inspect={inspect} palette={palette} onHover={setHover} onPick={onInspect} />
      <Robot key={`robot-${mission.id}`} {...props} hot={robotHot} onHot={setRobotHot} />
    </Stage3D>
  );
}

/* ----------------------------------------------------------------------------
 * The board and the things on it
 * ------------------------------------------------------------------------- */

function Board({ mission, palette, accent }: { mission: Mission; palette: ScenePalette; accent: string }) {
  const canvas = useMemo(() => drawStreets(mission, palette), [mission, palette]);
  return (
    <group>
      <mesh position={[0, TOP / 2, 0]}>
        <boxGeometry args={[BOARD, TOP, BOARD]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, TOP + 0.001, 0]}>
        <planeGeometry args={[BOARD, BOARD]} />
        <meshStandardMaterial roughness={0.82} metalness={0.02}>
          <canvasTexture attach="map" args={[canvas]} colorSpace={THREE.SRGBColorSpace} anisotropy={8} />
        </meshStandardMaterial>
      </mesh>
      {/* A trim in the sponsor's color round the board's top edge */}
      {[
        [0, BOARD / 2, BOARD, 0.03],
        [0, -BOARD / 2, BOARD, 0.03],
        [BOARD / 2, 0, 0.03, BOARD],
        [-BOARD / 2, 0, 0.03, BOARD],
      ].map(([x, z, w, d]) => (
        <mesh key={`${x},${z}`} position={[x, TOP - 0.02, z]}>
          <boxGeometry args={[w + 0.03, 0.04, d + 0.03]} />
          <meshStandardMaterial color={accent} metalness={0.3} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

function useInstanceKit() {
  const kit = useMemo(
    () => ({
      box: new THREE.BoxGeometry(1, 1, 1),
      trunk: new THREE.CylinderGeometry(0.025, 0.035, 1, 6),
      crown: new THREE.IcosahedronGeometry(1, 1),
      facade: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.75, metalness: 0.04 }),
      glass: new THREE.MeshStandardMaterial({ color: "#18222E", roughness: 0.12, metalness: 0.7 }),
      roof: new THREE.MeshStandardMaterial({ ...M.darkMetal }),
      unit: new THREE.MeshStandardMaterial({ ...M.aluminum }),
      bark: new THREE.MeshStandardMaterial({ color: "#5A4030", roughness: 0.9 }),
      leaves: new THREE.MeshStandardMaterial({ color: "#FFFFFF", roughness: 0.8, flatShading: true }),
    }),
    []
  );
  useEffect(
    () => () => {
      for (const part of Object.values(kit)) part.dispose();
    },
    [kit]
  );
  return kit;
}

function Buildings({ buildings, onHover, onPick }: { buildings: Building[]; onHover: (c: Cell | null) => void; onPick: (c: Cell) => void }) {
  const kit = useInstanceKit();
  const bodies = useRef<THREE.InstancedMesh>(null);
  const bands = useRef<THREE.InstancedMesh>(null);
  const roofs = useRef<THREE.InstancedMesh>(null);
  const units = useRef<THREE.InstancedMesh>(null);
  const bandList = useMemo(() => buildings.flatMap((b) => Array.from({ length: Math.floor((b.h - 0.1) / STOREY) }, (_, k) => ({ b, k }))), [buildings]);
  const unitList = useMemo(() => buildings.filter((b) => b.unit), [buildings]);

  useLayoutEffect(() => {
    scratch.rotation.set(0, 0, 0);
    buildings.forEach((b, i) => {
      const [x, z] = world(b.cell);
      scratch.position.set(x, TOP + b.h / 2, z);
      scratch.scale.set(FOOT, b.h, FOOT);
      scratch.updateMatrix();
      bodies.current?.setMatrixAt(i, scratch.matrix);
      bodies.current?.setColorAt(i, tint.set(b.color));
      scratch.position.set(x, TOP + b.h + 0.02, z);
      scratch.scale.set(FOOT + 0.04, 0.04, FOOT + 0.04);
      scratch.updateMatrix();
      roofs.current?.setMatrixAt(i, scratch.matrix);
    });
    bandList.forEach(({ b, k }, i) => {
      const [x, z] = world(b.cell);
      scratch.position.set(x, TOP + 0.16 + k * STOREY, z);
      scratch.scale.set(FOOT + 0.012, 0.085, FOOT + 0.012);
      scratch.updateMatrix();
      bands.current?.setMatrixAt(i, scratch.matrix);
    });
    unitList.forEach((b, i) => {
      const [x, z] = world(b.cell);
      scratch.position.set(x + 0.14, TOP + b.h + 0.09, z - 0.12);
      scratch.scale.set(0.22, 0.1, 0.18);
      scratch.updateMatrix();
      units.current?.setMatrixAt(i, scratch.matrix);
    });
    for (const m of [bodies.current, bands.current, roofs.current, units.current]) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [buildings, bandList, unitList]);

  const cellOf = (e: { instanceId?: number }) => (e.instanceId === undefined ? null : buildings[e.instanceId]?.cell ?? null);

  return (
    <group>
      <instancedMesh
        ref={bodies}
        args={[kit.box, kit.facade, Math.max(1, buildings.length)]}
        count={buildings.length}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          const c = cellOf(e);
          onHover(c);
          setCursor(!!c);
        }}
        onPointerOut={() => {
          onHover(null);
          setCursor(false);
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          const c = cellOf(e);
          if (c) onPick(c);
        }}
      />
      <instancedMesh ref={bands} args={[kit.box, kit.glass, Math.max(1, bandList.length)]} count={bandList.length} raycast={() => null} />
      <instancedMesh ref={roofs} args={[kit.box, kit.roof, Math.max(1, buildings.length)]} count={buildings.length} raycast={() => null} />
      <instancedMesh ref={units} args={[kit.box, kit.unit, Math.max(1, unitList.length)]} count={unitList.length} raycast={() => null} />
    </group>
  );
}

function Trees({ trees }: { trees: { x: number; z: number; s: number; color: string }[] }) {
  const kit = useInstanceKit();
  const trunks = useRef<THREE.InstancedMesh>(null);
  const crowns = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    trees.forEach((t, i) => {
      scratch.rotation.set(0, t.s * 4, 0);
      scratch.position.set(t.x, TOP + 0.09 * t.s, t.z);
      scratch.scale.set(t.s, 0.18 * t.s, t.s);
      scratch.updateMatrix();
      trunks.current?.setMatrixAt(i, scratch.matrix);
      scratch.position.set(t.x, TOP + 0.27 * t.s, t.z);
      scratch.scale.set(0.15 * t.s, 0.17 * t.s, 0.15 * t.s);
      scratch.updateMatrix();
      crowns.current?.setMatrixAt(i, scratch.matrix);
      crowns.current?.setColorAt(i, tint.set(t.color));
    });
    for (const m of [trunks.current, crowns.current]) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }, [trees]);
  return (
    <group>
      <instancedMesh ref={trunks} args={[kit.trunk, kit.bark, Math.max(1, trees.length)]} count={trees.length} raycast={() => null} />
      <instancedMesh ref={crowns} args={[kit.crown, kit.leaves, Math.max(1, trees.length)]} count={trees.length} raycast={() => null} />
    </group>
  );
}

/** Traffic cones and a striped barrier across every closed tile. */
function ClosedRoads({ mission }: { mission: Mission }) {
  const cells: Cell[] = [];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) if (terrainAt(mission.map, x, y) === "cones") cells.push({ x, y });
  return (
    <>
      {cells.map((c) => {
        const [x, z] = world(c);
        return (
          <group key={`${c.x},${c.y}`} position={[x, TOP, z]}>
            {[-0.3, 0, 0.3].map((dx) => (
              <group key={dx} position={[dx, 0, 0.22]}>
                <mesh position={[0, 0.012, 0]}>
                  <boxGeometry args={[0.14, 0.024, 0.14]} />
                  <meshStandardMaterial color="#1B1C1F" roughness={0.8} />
                </mesh>
                <mesh position={[0, 0.12, 0]}>
                  <coneGeometry args={[0.055, 0.2, 16]} />
                  <meshStandardMaterial color={CONE} roughness={0.55} />
                </mesh>
                <mesh position={[0, 0.13, 0]}>
                  <cylinderGeometry args={[0.034, 0.042, 0.035, 16, 1, true]} />
                  <meshStandardMaterial color="#F1F1EE" roughness={0.4} />
                </mesh>
              </group>
            ))}
            {/* Barrier: two legs and a striped board */}
            {[-0.34, 0.34].map((dx) => (
              <mesh key={dx} position={[dx, 0.13, -0.1]}>
                <boxGeometry args={[0.035, 0.26, 0.035]} />
                <meshStandardMaterial {...M.darkMetal} />
              </mesh>
            ))}
            {Array.from({ length: 6 }, (_, k) => (
              <mesh key={k} position={[-0.3 + k * 0.12, 0.22, -0.1]}>
                <boxGeometry args={[0.12, 0.07, 0.025]} />
                <meshStandardMaterial color={k % 2 ? "#F1F1EE" : CONE} roughness={0.5} />
              </mesh>
            ))}
          </group>
        );
      })}
    </>
  );
}

/** Each delivery door: a door in the building's wall, an awning, and a lamp that turns green once delivered. */
function Doors({ mission, delivered, palette, accent }: { mission: Mission; delivered: boolean[]; palette: ScenePalette; accent: string }) {
  const lampWait = useMemo(() => glow(palette.signal, 2.4), [palette.signal]);
  const lampDone = useMemo(() => glow(palette.ok, 2.2), [palette.ok]);
  return (
    <>
      {mission.doors.map((d, i) => {
        const side = doorSide(mission, d);
        const [x, z] = world(d);
        // The building's face toward this door tile.
        const reach = 0.5 + (1 - FOOT) / 2;
        const done = delivered[i];
        return (
          <group key={`${d.x},${d.y}`} position={[x + DX[side] * reach, TOP, z + DY[side] * reach]} rotation={[0, yawOf(((side + 2) % 4) as Dir), 0]}>
            <mesh position={[0, 0.16, 0.01]}>
              <boxGeometry args={[0.2, 0.32, 0.02]} />
              <meshStandardMaterial {...M.darkMetal} />
            </mesh>
            <mesh position={[0, 0.155, 0.022]}>
              <boxGeometry args={[0.15, 0.28, 0.01]} />
              <meshStandardMaterial color="#3B2A20" roughness={0.6} />
            </mesh>
            <mesh position={[0.05, 0.15, 0.03]}>
              <sphereGeometry args={[0.012, 8, 6]} />
              <meshStandardMaterial {...M.steel} />
            </mesh>
            {/* Awning in the sponsor's color */}
            <mesh position={[0, 0.355, 0.07]} rotation={[0.25, 0, 0]}>
              <boxGeometry args={[0.32, 0.02, 0.14]} />
              <meshStandardMaterial color={accent} roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.405, 0.015]}>
              <boxGeometry args={[0.07, 0.04, 0.02]} />
              <meshBasicMaterial color={done ? lampDone : lampWait} toneMapped={false} />
            </mesh>
            {done && (
              <group position={[0.1, 0, 0.17]}>
                <Parcel />
              </group>
            )}
          </group>
        );
      })}
    </>
  );
}

function Parcel({ y = 0 }: { y?: number }) {
  return (
    <group position={[0, y, 0]}>
      <mesh position={[0, 0.065, 0]}>
        <boxGeometry args={[0.16, 0.13, 0.13]} />
        <meshStandardMaterial color={CARDBOARD} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.131, 0]}>
        <boxGeometry args={[0.03, 0.003, 0.132]} />
        <meshStandardMaterial color="#D9C7A3" roughness={0.4} />
      </mesh>
    </group>
  );
}

/** Packages still waiting at the pickup, stacked in the bay's corner. */
function Parcels({ at, count }: { at: Cell; count: number }) {
  const [x, z] = world(at);
  return (
    <group position={[x - 0.3, TOP, z + 0.3]}>
      {Array.from({ length: count }, (_, i) => (
        <group key={i} position={[(i % 2) * 0.17, Math.floor(i / 2) * 0.13, 0]} rotation={[0, i * 0.2, 0]}>
          <Parcel />
        </group>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The route: faint before the run, lit as the robot drives it
 * ------------------------------------------------------------------------- */

function Route({ path, cursor, palette }: CodeViewProps) {
  const planned = useRef<THREE.InstancedMesh>(null);
  const driven = useRef<THREE.InstancedMesh>(null);
  // One segment per move, remembering the frame it ends on.
  const segments = useMemo(() => {
    const out: { a: Cell; b: Cell; frame: number }[] = [];
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1];
      const b = path[i];
      if (a.x !== b.x || a.y !== b.y) out.push({ a, b, frame: i });
    }
    return out;
  }, [path]);
  const kit = useMemo(
    () => ({
      geo: new THREE.BoxGeometry(1, 1, 1),
      faint: new THREE.MeshBasicMaterial({ color: palette.signal, transparent: true, opacity: 0.32, depthWrite: false, toneMapped: false }),
      lit: new THREE.MeshBasicMaterial({ color: glow(palette.signal, 2.2), toneMapped: false }),
    }),
    [palette.signal]
  );
  useEffect(
    () => () => {
      kit.geo.dispose();
      kit.faint.dispose();
      kit.lit.dispose();
    },
    [kit]
  );

  useLayoutEffect(() => {
    segments.forEach((s, i) => {
      const [ax, az] = world(s.a);
      const [bx, bz] = world(s.b);
      scratch.position.set((ax + bx) / 2, TOP + 0.012, (az + bz) / 2);
      scratch.rotation.set(0, Math.atan2(bx - ax, bz - az), 0);
      scratch.scale.set(0.07, 0.01, 1.07);
      scratch.updateMatrix();
      planned.current?.setMatrixAt(i, scratch.matrix);
      scratch.scale.set(0.09, 0.016, 1.09);
      scratch.position.y = TOP + 0.016;
      scratch.updateMatrix();
      driven.current?.setMatrixAt(i, scratch.matrix);
    });
    for (const m of [planned.current, driven.current]) {
      if (!m) continue;
      m.instanceMatrix.needsUpdate = true;
      m.computeBoundingSphere();
    }
  }, [segments]);

  const lit = cursor === null ? 0 : segments.filter((s) => s.frame <= cursor).length;
  const cap = Math.max(1, segments.length);
  return (
    <group>
      <instancedMesh key={`p${cap}`} ref={planned} args={[kit.geo, kit.faint, cap]} count={segments.length} raycast={() => null} />
      <instancedMesh key={`d${cap}`} ref={driven} args={[kit.geo, kit.lit, cap]} count={lit} raycast={() => null} />
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The move numbers: printed on a clear sheet over the streets, redrawn when
 * the route or the run's progress changes
 * ------------------------------------------------------------------------- */

const NUM_PX = 128;

function RouteNumbers({ path, cursor, palette }: { path: Cell[]; cursor: number | null; palette: ScenePalette }) {
  const canvas = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = SIZE * NUM_PX;
    c.height = SIZE * NUM_PX;
    return c;
  }, []);
  const texture = useMemo(() => {
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [canvas]);
  useEffect(() => () => texture.dispose(), [texture]);
  const marks = useMemo(() => moveMarks(path), [path]);
  const lit = cursor === null ? 0 : Math.min(cursor, path.length - 1);
  const drawn = marks.filter((m) => cursor !== null && m.frame <= lit).length;
  useLayoutEffect(() => {
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "800 46px system-ui, -apple-system, Segoe UI, Roboto, sans-serif";
    marks.forEach((m, i) => {
      // Toward the front of the tile, clear of the robot standing in the middle; a second visit sits beside the first.
      const x = (m.cell.x + 0.5) * NUM_PX + (m.offset % 2 ? 30 : m.offset ? -30 : 0);
      const y = (m.cell.y + 0.5) * NUM_PX + 32;
      const driven = i < drawn;
      ctx.beginPath();
      ctx.arc(x, y, 27, 0, Math.PI * 2);
      ctx.fillStyle = driven ? palette.signal : "rgba(12,14,18,0.86)";
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = palette.signal;
      ctx.stroke();
      ctx.fillStyle = driven ? palette.bg : "#FFFFFF";
      ctx.fillText(String(m.n), x, y + 2);
    });
    markDirty(texture);
  }, [marks, drawn, canvas, texture, palette.signal, palette.bg]);
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, TOP + 0.022, 0]} raycast={() => null} renderOrder={2}>
      <planeGeometry args={[SIZE, SIZE]} />
      <meshBasicMaterial map={texture} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );
}

/* ----------------------------------------------------------------------------
 * Tiles you can point at
 * ------------------------------------------------------------------------- */

function TileHits({
  hover,
  inspect,
  palette,
  onHover,
  onPick,
}: {
  hover: Cell | null;
  inspect: Cell | null;
  palette: ScenePalette;
  onHover: (c: Cell | null) => void;
  onPick: (c: Cell) => void;
}) {
  const ring = useMemo(() => glow(palette.signal, 1.8), [palette.signal]);
  const cellAt = (p: THREE.Vector3): Cell | null => {
    const x = Math.floor(p.x + SIZE / 2);
    const y = Math.floor(p.z + SIZE / 2);
    return x >= 0 && y >= 0 && x < SIZE && y < SIZE ? { x, y } : null;
  };
  const square = (c: Cell, key: string, color: THREE.Color | string, opacity: number) => {
    const [x, z] = world(c);
    return (
      <mesh key={key} position={[x, TOP + 0.02, z]} rotation={[-Math.PI / 2, 0, Math.PI / 4]} raycast={() => null}>
        <ringGeometry args={[0.6, 0.68, 4, 1]} />
        <meshBasicMaterial color={color} transparent opacity={opacity} toneMapped={false} depthWrite={false} />
      </mesh>
    );
  };
  return (
    <group>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, TOP + 0.004, 0]}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          const c = cellAt(e.point);
          if (!c || !hover || c.x !== hover.x || c.y !== hover.y) onHover(c);
          setCursor(!!c);
        }}
        onPointerOut={() => {
          onHover(null);
          setCursor(false);
        }}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          const c = cellAt(e.point);
          if (c) onPick(c);
        }}
      >
        <planeGeometry args={[SIZE, SIZE]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {hover && (!inspect || hover.x !== inspect.x || hover.y !== inspect.y) && square(hover, "hover", palette.text, 0.45)}
      {inspect && square(inspect, "inspect", ring, 1)}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The robot: a six-wheeled sidewalk delivery robot with a flag on a mast
 * ------------------------------------------------------------------------- */

function Robot({
  frame,
  failKey,
  failed,
  palette,
  brand,
  reducedMotion,
  locked,
  onStep,
  hot,
  onHot,
}: CodeViewProps & { hot: boolean; onHot: (on: boolean) => void }) {
  const ref = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const shake = useRef<{ key: string | null; t: number }>({ key: null, t: 0 });
  const st = frame.state;
  const eye = useMemo(() => glow(failed ? palette.danger : palette.signal, 2.4), [failed, palette.danger, palette.signal]);

  // Start exactly on the start tile; from then on useFrame owns the pose.
  useLayoutEffect(() => {
    const g = ref.current;
    if (!g) return;
    const [x, z] = world(st);
    g.position.set(x, TOP, z);
    g.rotation.y = yawOf(st.dir);
    // Placed once on mount; useFrame takes over from there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useFrame((state, dt) => {
    const g = ref.current;
    if (!g) return;
    const [x, z] = world(st);
    const yaw = yawOf(st.dir);
    const far = Math.abs(g.position.x - x) + Math.abs(g.position.z - z) > 1.5;
    if (reducedMotion || far) {
      // With reduced motion (or a reset back to the start) the robot is simply there.
      g.position.set(x, TOP, z);
      g.rotation.y = yaw;
    } else {
      const k = 1 - Math.exp(-dt * 9);
      g.position.x += (x - g.position.x) * k;
      g.position.z += (z - g.position.z) * k;
      const turn = ((yaw - g.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      g.rotation.y += turn * k;
      // Keep drawing until it has arrived.
      if (Math.abs(x - g.position.x) + Math.abs(z - g.position.z) > 1e-3 || Math.abs(turn) > 1e-3) state.invalidate();
    }
    // One shake per failure shown.
    const s = shake.current;
    if (failKey !== s.key) {
      s.key = failKey;
      s.t = failKey && !reducedMotion ? 0.7 : 0;
    }
    if (body.current) {
      if (s.t > 0) {
        state.invalidate();
        s.t = Math.max(0, s.t - dt);
        body.current.position.x = Math.sin(s.t * 48) * 0.05 * (s.t / 0.7);
      } else body.current.position.x = 0;
    }
  });

  const carrying = Math.min(3, st.carrying);
  return (
    <group ref={ref}>
      <group ref={body}>
        {/* Six wheels on two bogies */}
        {[-1, 1].flatMap((sx) =>
          [-0.15, 0, 0.15].map((wz) => (
            <group key={`${sx}${wz}`} position={[sx * 0.19, 0.065, wz]}>
              <mesh rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.065, 0.065, 0.05, 18]} />
                <meshStandardMaterial {...M.blackPlastic} />
              </mesh>
              <mesh position={[sx * 0.026, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
                <cylinderGeometry args={[0.03, 0.03, 0.006, 12]} />
                <meshStandardMaterial {...M.aluminum} />
              </mesh>
            </group>
          ))
        )}
        {/* Body, lid and the seam between them */}
        <RoundedBox args={[0.34, 0.2, 0.44]} radius={0.06} smoothness={3} position={[0, 0.2, 0]}>
          <meshStandardMaterial {...M.whitePlastic} />
        </RoundedBox>
        <mesh position={[0, 0.3, 0]}>
          <boxGeometry args={[0.33, 0.012, 0.43]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
        <RoundedBox args={[0.32, 0.07, 0.42]} radius={0.03} smoothness={2} position={[0, 0.34, 0]}>
          <meshStandardMaterial color="#DCDAD4" roughness={0.45} />
        </RoundedBox>
        {/* Sponsor-color stripe along both sides */}
        {[-1, 1].map((sx) => (
          <mesh key={sx} position={[sx * 0.171, 0.2, 0]}>
            <boxGeometry args={[0.004, 0.035, 0.34]} />
            <meshStandardMaterial color={brand.primary} roughness={0.45} />
          </mesh>
        ))}
        {/* Face: a dark visor with two lit eyes, toward +z */}
        <mesh position={[0, 0.215, 0.221]}>
          <boxGeometry args={[0.24, 0.1, 0.01]} />
          <meshStandardMaterial {...M.gloss} />
        </mesh>
        {[-0.055, 0.055].map((ex) => (
          <mesh key={ex} position={[ex, 0.218, 0.227]}>
            <boxGeometry args={[0.04, 0.025, 0.004]} />
            <meshBasicMaterial color={eye} toneMapped={false} />
          </mesh>
        ))}
        {/* Flag mast with a light on top */}
        <mesh position={[-0.12, 0.58, -0.17]}>
          <cylinderGeometry args={[0.005, 0.005, 0.46, 6]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
        <mesh position={[-0.085, 0.76, -0.17]}>
          <boxGeometry args={[0.07, 0.05, 0.004]} />
          <meshStandardMaterial color={failed ? palette.danger : brand.primary} roughness={0.6} side={THREE.DoubleSide} />
        </mesh>
        <mesh position={[-0.12, 0.815, -0.17]}>
          <sphereGeometry args={[0.016, 10, 8]} />
          <meshBasicMaterial color={eye} toneMapped={false} />
        </mesh>
        {/* Cargo riding on the lid */}
        {Array.from({ length: carrying }, (_, i) => (
          <group key={i} position={[0, 0.375 + i * 0.13, 0]} rotation={[0, i * 0.25, 0]}>
            <Parcel />
          </group>
        ))}
      </group>
      {/* A larger invisible target: tap the robot to run one card */}
      <mesh
        position={[0, 0.3, 0]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          onStep();
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHot(true);
          setCursor(!locked);
        }}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => e.stopPropagation()}
        onPointerOut={() => {
          onHot(false);
          setCursor(false);
        }}
      >
        <sphereGeometry args={[0.42, 12, 10]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
      {/* A ring on the ground while pointed at */}
      {hot && !locked && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]} raycast={() => null}>
          <ringGeometry args={[0.36, 0.4, 40]} />
          <meshBasicMaterial color={palette.signal} transparent opacity={0.8} toneMapped={false} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}
