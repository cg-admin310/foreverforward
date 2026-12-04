"use client";

// The printing hero, in 3D: a grid of filled cells becomes a figure, one
// column per cell (deeper toward the middle, so it reads as rounded), printed
// from the bottom up on a small bed, with the nozzle line glowing at the
// layer being laid down. Loaded only in the browser (dynamic, no SSR).
//
// Twists: four-color bands ("colors"), a shelf of past heroes ("shelf"), and a
// small robot car that carries the finished hero off ("robot").

import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { GRID_H, GRID_W, type Grid } from "@/lib/proposals/sketches";

const CELL = 0.08;
const FIG_W = GRID_W * CELL;
const FIG_H = GRID_H * CELL;
/** The figure stands turned a little, so its depth shows from the start. */
const REST = 0.35;
/** Where the robot car waits, off to the right, until the print is done. */
const CAR_START = 6;

export interface ForgeProps {
  grid: Grid;
  /** One color per band, bottom to top; one color prints solid. */
  colors: string[];
  /** Brand color for the bed's trim. */
  accent: string;
  /** Seconds the print takes on screen. */
  seconds: number;
  /** A number that changes each time a new print starts. */
  run: number;
  reducedMotion: boolean;
  twist: "colors" | "drawing" | "robot" | "shelf" | "lid";
  /** Earlier heroes, for the shelf twist. */
  shelf: { grid: Grid; colors: string[] }[];
  onDone: () => void;
}

/** Each filled cell's column: where it sits, how deep it is, and its layer (row from the bottom). */
function columns(grid: Grid) {
  // Depth follows the distance to the nearest empty cell, so edges are thin and the middle is full.
  const dist: number[][] = grid.map((row) => row.map((on) => (on ? 99 : 0)));
  for (let pass = 0; pass < 2; pass++) {
    for (let r = 0; r < GRID_H; r++)
      for (let c = 0; c < GRID_W; c++) {
        if (!dist[r][c]) continue;
        const n = Math.min(
          r ? dist[r - 1][c] : 0,
          c ? dist[r][c - 1] : 0,
          r < GRID_H - 1 ? dist[r + 1][c] : 0,
          c < GRID_W - 1 ? dist[r][c + 1] : 0
        );
        dist[r][c] = Math.min(dist[r][c], n + 1);
      }
  }
  const cols: { x: number; y: number; depth: number; layer: number }[] = [];
  for (let r = GRID_H - 1; r >= 0; r--)
    for (let c = 0; c < GRID_W; c++) {
      if (!grid[r][c]) continue;
      const d = Math.min(dist[r][c], 5);
      cols.push({
        x: (c + 0.5) * CELL - FIG_W / 2,
        y: (GRID_H - 1 - r + 0.5) * CELL,
        depth: 0.12 + Math.sqrt(d) * 0.22,
        layer: GRID_H - 1 - r,
      });
    }
  return cols;
}

function Figure({
  grid,
  colors,
  progress,
  scale = 1,
}: {
  grid: Grid;
  colors: string[];
  /** Layers shown, 0 to GRID_H (fractional for the one in progress). */
  progress: number | { current: number };
  scale?: number;
}) {
  const cols = useMemo(() => columns(grid), [grid]);
  const mesh = useRef<THREE.InstancedMesh>(null);
  const top = useMemo(() => cols.reduce((m, c) => Math.max(m, c.layer), 0), [cols]);

  useEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const o = new THREE.Object3D();
    const col = new THREE.Color();
    cols.forEach((c, i) => {
      o.position.set(c.x, c.y, 0);
      o.scale.set(1, 1, c.depth / CELL);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      const band = Math.min(colors.length - 1, Math.floor((c.layer / (top + 1)) * colors.length));
      col.set(colors[band] ?? colors[0]);
      // Every other layer a shade darker: the fine lines you see on a real print.
      if (c.layer % 2) col.multiplyScalar(0.9);
      m.setColorAt(i, col);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }, [cols, colors, top]);

  useFrame(() => {
    const m = mesh.current;
    if (!m) return;
    const p = typeof progress === "number" ? progress : progress.current;
    // Columns are sorted bottom row first, so a count reveals whole layers.
    let n = 0;
    while (n < cols.length && cols[n].layer < p) n++;
    m.count = n;
  });

  return (
    <group scale={scale}>
      {/* Not culled: its bounds are worked out before any layer shows, and would hide it for good */}
      <instancedMesh ref={mesh} args={[undefined, undefined, cols.length]} frustumCulled={false}>
        <boxGeometry args={[CELL * 0.98, CELL * 0.98, CELL]} />
        <meshStandardMaterial roughness={0.55} metalness={0.02} />
      </instancedMesh>
    </group>
  );
}

function PrintRig(props: ForgeProps) {
  const { grid, colors, accent, seconds, run, reducedMotion, twist, shelf, onDone } = props;
  const progress = useRef(reducedMotion ? GRID_H : 0);
  const done = useRef(reducedMotion);
  const t = useRef(0);
  const nozzle = useRef<THREE.Group>(null);
  const turn = useRef<THREE.Group>(null);
  const car = useRef<THREE.Group>(null);
  const fig = useRef<THREE.Group>(null);
  const latestDone = useRef(onDone);
  useEffect(() => {
    latestDone.current = onDone;
  });

  // A new run starts the print over.
  useEffect(() => {
    progress.current = reducedMotion ? GRID_H : 0;
    done.current = reducedMotion;
    t.current = 0;
    fig.current?.position.set(0, 0, 0);
    if (reducedMotion) latestDone.current();
  }, [run, reducedMotion]);

  useFrame((_, dt) => {
    const step = Math.min(dt, 0.05);
    if (!done.current) {
      progress.current = Math.min(GRID_H, progress.current + (GRID_H / seconds) * step);
      if (progress.current >= GRID_H) {
        done.current = true;
        latestDone.current();
      }
    } else {
      t.current += step;
    }
    // The nozzle traces back and forth across the current layer, then lifts away.
    if (nozzle.current) {
      const y = 0.05 + progress.current * CELL + 0.06;
      const sweep = Math.sin(performance.now() / 140) * (FIG_W / 2 - 0.2);
      nozzle.current.position.set(done.current ? 0 : sweep, done.current ? FIG_H + 1.2 : y, 0);
    }
    // Once printed, it turns slowly so you see it's solid.
    if (turn.current && !reducedMotion) {
      const target = REST + (done.current && twist !== "robot" ? Math.sin(t.current * 0.6) * 0.45 : 0);
      turn.current.rotation.y = THREE.MathUtils.damp(turn.current.rotation.y, target, 2, step);
    }
    if (car.current && fig.current && twist === "robot") {
      // Once printed, the car drives up in front of the bed; the hero steps on, and they roll off together.
      const carX = !done.current ? CAR_START : t.current < 2.6 ? 0 : -1.2;
      const onCar = done.current && t.current > 1.4;
      const snap = reducedMotion;
      car.current.position.x = snap ? carX : THREE.MathUtils.damp(car.current.position.x, carX, 1.8, step);
      const fx = onCar ? car.current.position.x : 0;
      const fy = onCar ? 0.28 : 0;
      const fz = onCar ? 1.6 : 0;
      fig.current.position.x = snap ? fx : THREE.MathUtils.damp(fig.current.position.x, fx, 4, step);
      fig.current.position.y = snap ? fy : THREE.MathUtils.damp(fig.current.position.y, fy, 4, step);
      fig.current.position.z = snap ? fz : THREE.MathUtils.damp(fig.current.position.z, fz, 4, step);
    }
  });

  // With heroes on the shelf, the bed moves left to make room for it.
  const shiftX = twist === "shelf" && shelf.length > 0 ? -1.4 : 0;
  return (
    <group position={[shiftX, 0, 0]}>
      {/* The bed */}
      <RoundedBox args={[FIG_W + 1.6, 0.12, 3]} radius={0.05} position={[0, -0.02, 0]}>
        <meshStandardMaterial color="#3A404B" roughness={0.75} metalness={0.3} />
      </RoundedBox>
      <mesh position={[0, -0.05, 1.51]}>
        <boxGeometry args={[FIG_W + 1.6, 0.06, 0.02]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.4} />
      </mesh>
      <group ref={turn} position={[0, 0.05, 0]} rotation={[0, REST, 0]}>
        <group ref={fig}>
          <Figure key={run} grid={grid} colors={colors} progress={progress} />
        </group>
      </group>
      {twist === "robot" && (
        <group ref={car} position={[CAR_START, 0.05, 1.6]}>
          <RobotCar accent={accent} />
        </group>
      )}
      {/* The nozzle and the glow of hot plastic at its tip */}
      <group ref={nozzle}>
        <mesh position={[0, 0.25, 0]}>
          <coneGeometry args={[0.1, 0.25, 16]} />
          <meshStandardMaterial color="#C9A246" metalness={0.9} roughness={0.3} />
        </mesh>
        <RoundedBox args={[0.5, 0.45, 0.45]} radius={0.04} position={[0, 0.6, 0]}>
          <meshStandardMaterial color="#1B1C1F" roughness={0.6} />
        </RoundedBox>
        <mesh position={[0, 0.08, 0]}>
          <sphereGeometry args={[0.05, 12, 10]} />
          <meshBasicMaterial color="#FFB347" toneMapped={false} />
        </mesh>
        <pointLight color="#FFB347" intensity={1.2} distance={1.6} position={[0, 0.05, 0.2]} />
      </group>
      {twist === "shelf" && shelf.length > 0 && (
        <group position={[FIG_W / 2 + 1.1, 0, -0.4]}>
          <mesh position={[0.6, -0.02, 0]}>
            <boxGeometry args={[2.4, 0.06, 1]} />
            <meshStandardMaterial color="#3B2A1E" roughness={0.8} />
          </mesh>
          {shelf.slice(-4).map((h, i) => (
            <group key={i} position={[(i % 2) * 1.1, (Math.floor(i / 2) * FIG_H * 0.42) + 0.02, 0]}>
              <Figure grid={h.grid} colors={h.colors} progress={GRID_H} scale={0.38} />
            </group>
          ))}
        </group>
      )}
    </group>
  );
}

function RobotCar({ accent }: { accent: string }) {
  return (
    <group position={[0, 0.12, 0]}>
      <RoundedBox args={[2.6, 0.2, 1.2]} radius={0.05}>
        <meshStandardMaterial color="#1E2024" roughness={0.6} />
      </RoundedBox>
      {[-0.95, 0.95].map((x) =>
        [-0.62, 0.62].map((z) => (
          <mesh key={`${x}${z}`} position={[x, -0.06, z]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.12, 20]} />
            <meshStandardMaterial color="#111" roughness={0.9} />
          </mesh>
        ))
      )}
      <mesh position={[1.25, 0.05, 0]}>
        <boxGeometry args={[0.06, 0.1, 0.8]} />
        <meshStandardMaterial color={accent} emissive={accent} emissiveIntensity={0.6} />
      </mesh>
    </group>
  );
}

export default function HeroForge3D(props: ForgeProps & { label: string }) {
  return (
    <Canvas
      role="img"
      aria-label={props.label}
      dpr={[1, 1.75]}
      camera={{ position: [0.6, FIG_H * 0.95, 11.5], fov: 34 }}
      gl={{ antialias: true, powerPreference: "low-power" }}
      onCreated={({ camera }) => camera.lookAt(0, FIG_H * 0.44, 0)}
    >
      <ambientLight intensity={0.55} />
      <directionalLight position={[3, 6, 5]} intensity={1.6} />
      <directionalLight position={[-4, 3, -2]} intensity={0.5} color="#9FB4FF" />
      <PrintRig {...props} />
    </Canvas>
  );
}
