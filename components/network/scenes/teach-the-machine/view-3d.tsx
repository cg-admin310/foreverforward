"use client";

// Teach the machine in 3D: the chart is a tabletop. Every example is a shoe
// standing where its two numbers put it (taller collar = higher ankle,
// thicker sole = heavier), the test shoes are glowing tokens on the table,
// and the machine's dividing line is a glowing wall that slides into place as
// it learns.
//
// A see-through shoe follows the pointer over the table to show where a tap
// will place one. Tap a shoe you placed to take it back. Dragging turns the
// camera and never places or removes anything.

import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Grid, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, StageFloor, type SceneLabel } from "../stage-3d";
import { M, glow, seedOf, type V3 } from "../kit";
import { COPY } from "./copy";
import { LABELS, TEST_SET, clampPoint, classify, lineSegment, sidePolygon, type Label, type Model, type Shoe, type Stranger } from "./model";
import { ShoeModel, useMeshTexture } from "./shoe";
import type { TeachViewProps } from "./index";

const SIZE = 8;
const TOP_T = 0.14;
const FLOOR_Y = -2.45;
const toWorld = (x: number, y: number, h = 0): V3 => [(x - 0.5) * SIZE, h, (0.5 - y) * SIZE];
/** The ghost's shape is rebuilt only every 5% of the way across, not on every pointer move. */
const STEP = 20;

function setCursor(value: string) {
  document.body.style.cursor = value;
}

/** A drag to turn the camera isn't a tap. */
const isTap = (e: ThreeEvent<MouseEvent>) => e.delta <= 6;

export default function Teach3D({ examples, model, grade, stranger, placing, locked, palette, reducedMotion, onPlace, onRemove }: TeachViewProps) {
  const seg = model ? lineSegment(model) : null;
  const guess = stranger && model ? classify(model, stranger.x, stranger.y) : null;
  const mesh = useMeshTexture();
  const [hoverShoe, setHoverShoe] = useState<string | null>(null);
  const [overTable, setOverTable] = useState(false);
  useEffect(() => () => setCursor(""), []);
  const hovered = hoverShoe ? examples.find((e) => e.id === hoverShoe) : undefined;

  const labels: SceneLabel[] = [
    { id: "x-low", position: [-SIZE / 2 + 0.4, 0, SIZE / 2 + 0.75], content: <Pill3D color={palette.muted}>{COPY.scene3d.lowCut}</Pill3D> },
    { id: "x-name", position: [0, 0, SIZE / 2 + 0.75], content: <Pill3D color={palette.text}>{COPY.scene3d.ankleAxis}</Pill3D> },
    { id: "x-high", position: [SIZE / 2 - 0.4, 0, SIZE / 2 + 0.75], content: <Pill3D color={palette.muted}>{COPY.scene3d.highTop}</Pill3D> },
    { id: "y-light", position: [-SIZE / 2 - 0.9, 0, SIZE / 2 - 0.4], content: <Pill3D color={palette.muted}>{COPY.scene3d.light}</Pill3D> },
    { id: "y-name", position: [-SIZE / 2 - 0.9, 0, 0], content: <Pill3D color={palette.text}>{COPY.scene3d.weightAxis}</Pill3D> },
    { id: "y-heavy", position: [-SIZE / 2 - 0.9, 0, -SIZE / 2 + 0.4], content: <Pill3D color={palette.muted}>{COPY.scene3d.heavy}</Pill3D> },
  ];
  if (hovered && onRemove) {
    labels.push({
      id: "shoe-hover",
      position: toWorld(hovered.x, hovered.y, 0.95),
      content: (
        <Pill3D color={palette.text} border={LABELS[hovered.label].color} size={10}>
          {COPY.scene3d.remove}
        </Pill3D>
      ),
    });
  }
  if (model) {
    (["run", "hoop"] as const).forEach((l) => {
      labels.push({
        id: `mid-${l}`,
        position: toWorld(model[l][0], model[l][1], 1.35),
        content: (
          <Pill3D color={LABELS[l].color} border={LABELS[l].color} size={10}>
            {COPY.scene3d.middle(LABELS[l].plural)}
          </Pill3D>
        ),
      });
    });
  }
  if (seg) {
    const mx = (seg[0][0] + seg[1][0]) / 2;
    const my = (seg[0][1] + seg[1][1]) / 2;
    labels.push({
      id: "wall",
      position: toWorld(mx, my, 1.35),
      content: (
        <Pill3D color={palette.signal} border={palette.signal} size={10}>
          {COPY.scene3d.divider}
        </Pill3D>
      ),
    });
  }
  if (stranger && guess) {
    labels.push({
      id: "stranger",
      position: toWorld(stranger.x, stranger.y, 1.6),
      content: (
        <Pill3D color={palette.text} border={palette.text}>
          {COPY.scene3d.stranger(stranger.name, LABELS[guess].name)}
        </Pill3D>
      ),
    });
  }

  return (
    <Stage3D
      palette={palette}
      label={COPY.scene3d.aria(examples.length, grade ? grade.percent : null)}
      camera={[0, 9.5, 9.8]}
      target={[0, 0, 1.75]}
      fov={40}
      minDistance={7}
      maxDistance={22}
      labels={labels}
      shadow={{ y: 0, size: 14, opacity: 0.45 }}
    >
      <StageFloor radius={13} color={palette.panel} y={FLOOR_Y} />
      <Table palette={palette} placing={placing} onPlace={onPlace} onOver={setOverTable} />
      <Divider model={model} palette={palette} reducedMotion={reducedMotion} />
      <GhostShoe active={overTable && !hovered && !locked} placing={placing} />

      {TEST_SET.map((t) => (
        <TestDisc key={t.id} shoe={t} wrong={!!grade?.wrong.has(t.id)} palette={palette} />
      ))}

      {examples.map((s) => (
        <ShoeOnTable
          key={s.id}
          shoe={s}
          mesh={mesh}
          palette={palette}
          reducedMotion={reducedMotion}
          hovered={hoverShoe === s.id}
          onHover={(on) => {
            setHoverShoe((h) => (on ? s.id : h === s.id ? null : h));
            setCursor(on ? "pointer" : "crosshair");
          }}
          onRemove={onRemove && !locked ? () => onRemove(s.id) : null}
        />
      ))}

      {model &&
        (["run", "hoop"] as const).map((l) => (
          <MiddlePin key={l} to={toWorld(model[l][0], model[l][1])} color={LABELS[l].color} reducedMotion={reducedMotion} />
        ))}

      {stranger && <StrangerOnTable key={stranger.id} stranger={stranger} palette={palette} reducedMotion={reducedMotion} />}
    </Stage3D>
  );
}

function Table({
  palette,
  placing,
  onPlace,
  onOver,
}: {
  palette: TeachViewProps["palette"];
  placing: Label;
  onPlace: (x: number, y: number) => void;
  /** Whether the pointer is over the chart, for the ghost shoe. */
  onOver: (over: boolean) => void;
}) {
  const W = SIZE + 0.7;
  const inset = W / 2 - 0.3;
  const legH = -FLOOR_Y - TOP_T - 0.05;
  return (
    <group>
      {/* Wood top; the chart is a mat laid on it */}
      <RoundedBox args={[W, TOP_T, W]} radius={0.05} smoothness={3} position={[0, -TOP_T / 2, 0]}>
        <meshStandardMaterial {...M.wood} />
      </RoundedBox>
      {/* Apron: boards under the top's edge, between the legs */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0, -TOP_T - 0.11, s * inset]}>
            <boxGeometry args={[inset * 2, 0.22, 0.06]} />
            <meshStandardMaterial {...M.wood} />
          </mesh>
          <mesh position={[s * inset, -TOP_T - 0.11, 0]}>
            <boxGeometry args={[0.06, 0.22, inset * 2]} />
            <meshStandardMaterial {...M.wood} />
          </mesh>
        </group>
      ))}
      {/* Tapered square legs on felt glides */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => (
          <group key={`${sx}${sz}`} position={[sx * inset, 0, sz * inset]}>
            <mesh position={[0, -TOP_T - legH / 2, 0]} rotation={[0, Math.PI / 4, 0]}>
              <cylinderGeometry args={[0.105, 0.07, legH, 4]} />
              <meshStandardMaterial {...M.wood} flatShading />
            </mesh>
            <mesh position={[0, FLOOR_Y + 0.025, 0]}>
              <cylinderGeometry args={[0.055, 0.055, 0.03, 16]} />
              <meshStandardMaterial {...M.blackPlastic} />
            </mesh>
          </group>
        ))
      )}
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0.002, 0]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isTap(e)) return;
          e.stopPropagation();
          onPlace(e.point.x / SIZE + 0.5, 0.5 - e.point.z / SIZE);
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setCursor("crosshair");
          onOver(true);
        }}
        onPointerOut={() => {
          setCursor("");
          onOver(false);
        }}
      >
        <planeGeometry args={[SIZE, SIZE]} />
        <meshStandardMaterial color={palette.panel} roughness={0.9} />
      </mesh>
      <Grid
        position={[0, 0.006, 0]}
        args={[SIZE, SIZE]}
        cellSize={SIZE / 16}
        cellThickness={0.5}
        cellColor={palette.line}
        sectionSize={SIZE / 4}
        sectionThickness={1.1}
        sectionColor={palette.muted}
        fadeDistance={60}
        followCamera={false}
      />
      {/* A colored edge on the side you're adding to, as a quiet reminder. */}
      <mesh position={[0, 0.008, SIZE / 2 + 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[SIZE, 0.08]} />
        <meshBasicMaterial color={LABELS[placing].color} toneMapped={false} />
      </mesh>
    </group>
  );
}

/**
 * A see-through shoe that follows the pointer over the chart, showing what a
 * tap would place and where. It's moved every frame from the pointer; its
 * shape is rebuilt only when the spot changes by a step.
 */
function GhostShoe({ active, placing }: { active: boolean; placing: Label }) {
  const ref = useRef<THREE.Group>(null);
  const [spot, setSpot] = useState<{ x: number; y: number } | null>(null);
  const last = useRef("");
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), []);
  const hit = useMemo(() => new THREE.Vector3(), []);
  const ray = useMemo(() => new THREE.Raycaster(), []);
  useFrame(({ pointer, camera }) => {
    const g = ref.current;
    if (!g) return;
    if (!active) {
      g.visible = false;
      return;
    }
    ray.setFromCamera(pointer, camera);
    if (!ray.ray.intersectPlane(plane, hit)) {
      g.visible = false;
      return;
    }
    const [x, y] = clampPoint(hit.x / SIZE + 0.5, 0.5 - hit.z / SIZE);
    g.position.set((x - 0.5) * SIZE, 0, (0.5 - y) * SIZE);
    g.visible = true;
    const qx = Math.round(x * STEP) / STEP;
    const qy = Math.round(y * STEP) / STEP;
    const key = `${qx},${qy}`;
    if (key !== last.current) {
      last.current = key;
      setSpot({ x: qx, y: qy });
    }
  });
  const color = LABELS[placing].color;
  return (
    <group ref={ref} visible={false}>
      {spot && (
        <>
          <ShoeModel type={placing} ankle={spot.x} weight={spot.y} color={color} ghost />
          <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.36, 0.4, 40]} />
            <meshBasicMaterial color={color} transparent opacity={0.7} toneMapped={false} />
          </mesh>
        </>
      )}
    </group>
  );
}

/** The glowing wall plus the tinted halves of the table. Eases toward the newest line. */
function Divider({ model, palette, reducedMotion }: { model: Model | null; palette: TeachViewProps["palette"]; reducedMotion: boolean }) {
  const target = useMemo(() => {
    if (!model) return null;
    const len = Math.hypot(model.n[0], model.n[1]);
    return { theta: Math.atan2(model.n[1], model.n[0]), d: model.c / len };
  }, [model]);
  const latest = useRef(target);
  useEffect(() => {
    latest.current = target;
  }, [target]);

  const current = useRef<{ theta: number; d: number } | null>(null);
  const wall = useRef<THREE.Group>(null);
  const shades = useMemo(
    () =>
      (["run", "hoop"] as const).map((l) => {
        const g = new THREE.BufferGeometry();
        g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12 * 3), 3));
        g.setDrawRange(0, 0);
        return { label: l, geometry: g };
      }),
    []
  );
  useEffect(() => () => shades.forEach((s) => s.geometry.dispose()), [shades]);

  useFrame((_, delta) => {
    const t = latest.current;
    const w = wall.current;
    if (!t) {
      current.current = null;
      if (w) w.visible = false;
      shades.forEach((s) => s.geometry.setDrawRange(0, 0));
      return;
    }
    const c = current.current;
    if (!c || reducedMotion) {
      current.current = { ...t };
    } else {
      const k = 1 - Math.exp(-delta * 5);
      let dTheta = t.theta - c.theta;
      while (dTheta > Math.PI) dTheta -= Math.PI * 2;
      while (dTheta < -Math.PI) dTheta += Math.PI * 2;
      c.theta += dTheta * k;
      c.d += (t.d - c.d) * k;
    }
    const { theta, d } = current.current!;
    const n: [number, number] = [Math.cos(theta), Math.sin(theta)];
    const seg = lineSegment({ run: [0, 0], hoop: [0, 0], n, c: d });
    if (w) {
      if (!seg) {
        w.visible = false;
      } else {
        const [a, b] = seg;
        const pa = toWorld(a[0], a[1]);
        const pb = toWorld(b[0], b[1]);
        const dx = pb[0] - pa[0];
        const dz = pb[2] - pa[2];
        w.visible = true;
        w.position.set((pa[0] + pb[0]) / 2, 0, (pa[2] + pb[2]) / 2);
        w.rotation.set(0, Math.atan2(-dz, dx), 0);
        w.scale.set(Math.max(0.001, Math.hypot(dx, dz)), 1, 1);
      }
    }
    for (const s of shades) {
      const poly = sidePolygon(n, d, s.label);
      const attr = s.geometry.getAttribute("position") as THREE.BufferAttribute;
      let v = 0;
      for (let i = 1; i < poly.length - 1 && v < 12; i++) {
        for (const p of [poly[0], poly[i], poly[i + 1]]) {
          const [x, , z] = toWorld(p[0], p[1]);
          attr.setXYZ(v++, x, 0.004, z);
        }
      }
      attr.needsUpdate = true;
      s.geometry.setDrawRange(0, v);
    }
  });

  return (
    <group>
      {shades.map((s) => (
        <mesh key={s.label} geometry={s.geometry} frustumCulled={false}>
          <meshBasicMaterial color={LABELS[s.label].color} transparent opacity={0.13} depthWrite={false} side={THREE.DoubleSide} />
        </mesh>
      ))}
      <group ref={wall} visible={false}>
        <mesh position={[0, 0.55, 0]}>
          <planeGeometry args={[1, 1.1]} />
          <meshBasicMaterial color={palette.signal} transparent opacity={0.16} side={THREE.DoubleSide} depthWrite={false} toneMapped={false} />
        </mesh>
        <mesh position={[0, 1.1, 0]}>
          <boxGeometry args={[1, 0.035, 0.035]} />
          <meshBasicMaterial color={glow(palette.signal, 2.4)} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0.02, 0]}>
          <boxGeometry args={[1, 0.04, 0.07]} />
          <meshBasicMaterial color={glow(palette.signal, 2.4)} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

function TestDisc({ shoe, wrong, palette }: { shoe: Shoe; wrong: boolean; palette: TeachViewProps["palette"] }) {
  const pos = toWorld(shoe.x, shoe.y, 0.018);
  return (
    <group position={pos}>
      {/* A solid token with a lit top: round for running shoes, square for basketball shoes. */}
      <mesh position={[0, 0.02, 0]}>
        {shoe.label === "run" ? <cylinderGeometry args={[0.11, 0.12, 0.07, 28]} /> : <boxGeometry args={[0.2, 0.07, 0.2]} />}
        <meshStandardMaterial color="#1A1D24" roughness={0.45} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.0565, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        {shoe.label === "run" ? <circleGeometry args={[0.095, 28]} /> : <planeGeometry args={[0.17, 0.17]} />}
        <meshBasicMaterial color={glow(LABELS[shoe.label].color, 1.5)} toneMapped={false} />
      </mesh>
      {wrong && (
        <mesh position={[0, 0.06, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.17, 0.22, 32]} />
          <meshBasicMaterial color={glow(palette.danger, 2)} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
}

/** Drops in from above when it's added, unless motion is reduced. */
function useDrop(reducedMotion: boolean) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(reducedMotion ? 1 : 0);
  const [startY] = useState(reducedMotion ? 0 : 1.4);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    if (t.current >= 1) {
      g.position.y = 0;
      return;
    }
    t.current = Math.min(1, t.current + delta / 0.45);
    const e = 1 - Math.pow(1 - t.current, 3);
    g.position.y = (1 - e) * 1.4;
  });
  const start = useMemo<V3>(() => [0, startY, 0], [startY]);
  return { ref, start };
}

function ShoeOnTable({
  shoe,
  mesh,
  palette,
  reducedMotion,
  hovered,
  onHover,
  onRemove,
}: {
  shoe: Shoe;
  mesh: THREE.Texture;
  palette: TeachViewProps["palette"];
  reducedMotion: boolean;
  hovered: boolean;
  onHover: (on: boolean) => void;
  /** Null when this shoe can't be taken back (the lopsided set, or the clock isn't running). */
  onRemove: (() => void) | null;
}) {
  const { ref: dropRef, start: dropStart } = useDrop(reducedMotion);
  const pos = toWorld(shoe.x, shoe.y);
  const color = LABELS[shoe.label].color;
  return (
    <group position={pos}>
      <group ref={dropRef} position={dropStart}>
        <group rotation={[0, (seedOf(shoe.id) - 0.5) * 0.9, 0]} scale={hovered ? 1.08 : 1}>
          <ShoeModel type={shoe.label} ankle={shoe.x} weight={shoe.y} color={color} mesh={mesh} />
        </group>
        {shoe.kind === "custom" && (
          <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.36, 0.4, 40]} />
            <meshBasicMaterial color={palette.text} toneMapped={false} />
          </mesh>
        )}
      </group>
      {hovered && onRemove && (
        <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.43, 0.48, 48]} />
          <meshBasicMaterial color={glow(color, 1.4)} toneMapped={false} />
        </mesh>
      )}
      {onRemove && (
        // A hit area a little bigger than the shoe, so it's easy to tap.
        <mesh
          position={[0, 0.35, 0]}
          onClick={(e: ThreeEvent<MouseEvent>) => {
            if (!isTap(e)) return;
            e.stopPropagation();
            onHover(false);
            onRemove();
          }}
          onPointerOver={(e: ThreeEvent<PointerEvent>) => {
            e.stopPropagation();
            onHover(true);
          }}
          onPointerMove={(e: ThreeEvent<PointerEvent>) => e.stopPropagation()}
          onPointerOut={() => onHover(false)}
        >
          <cylinderGeometry args={[0.42, 0.42, 0.7, 16]} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

function MiddlePin({ to, color, reducedMotion }: { to: V3; color: string; reducedMotion: boolean }) {
  const ref = useRef<THREE.Group>(null);
  // Placed once; after that it glides to wherever the middle moves.
  const [start] = useState(to);
  const goal = useRef(to);
  useEffect(() => {
    goal.current = to;
  }, [to]);
  useFrame((_, delta) => {
    const g = ref.current;
    if (!g) return;
    const [x, , z] = goal.current;
    if (reducedMotion) {
      g.position.set(x, 0, z);
      return;
    }
    const k = 1 - Math.exp(-delta * 5);
    g.position.x += (x - g.position.x) * k;
    g.position.z += (z - g.position.z) * k;
  });
  return (
    <group ref={ref} position={start}>
      <mesh position={[0, 0.55, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 1.1, 10]} />
        <meshStandardMaterial color={color} emissive={color} emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 1.12, 0]}>
        <sphereGeometry args={[0.11, 20, 16]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.18, 0.24, 32]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
    </group>
  );
}

function StrangerOnTable({ stranger, palette, reducedMotion }: { stranger: Stranger; palette: TeachViewProps["palette"]; reducedMotion: boolean }) {
  const ring = useRef<THREE.Mesh>(null);
  const { ref: dropRef, start: dropStart } = useDrop(reducedMotion);
  useFrame(({ clock }) => {
    if (!ring.current) return;
    const s = reducedMotion ? 1 : 1 + 0.12 * Math.sin(clock.getElapsedTime() * 3);
    ring.current.scale.set(s, s, s);
  });
  return (
    <group position={toWorld(stranger.x, stranger.y)}>
      <mesh ref={ring} position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.45, 0.52, 40]} />
        <meshBasicMaterial color={palette.text} toneMapped={false} />
      </mesh>
      <group ref={dropRef} position={dropStart}>
        {stranger.id === "boot" ? <Boot /> : <FlipFlop />}
      </group>
    </group>
  );
}

function Boot() {
  return (
    <group rotation={[0, -0.4, 0]}>
      <RoundedBox args={[0.64, 0.12, 0.27]} radius={0.04} position={[0, 0.06, 0]}>
        <meshStandardMaterial color="#2A211B" roughness={0.9} />
      </RoundedBox>
      <RoundedBox args={[0.6, 0.18, 0.24]} radius={0.07} position={[0.02, 0.2, 0]}>
        <meshStandardMaterial color="#7A5232" roughness={0.75} />
      </RoundedBox>
      <RoundedBox args={[0.28, 0.62, 0.24]} radius={0.07} position={[-0.16, 0.42, 0]}>
        <meshStandardMaterial color="#7A5232" roughness={0.75} />
      </RoundedBox>
      <mesh position={[-0.16, 0.72, 0]}>
        <boxGeometry args={[0.3, 0.06, 0.26]} />
        <meshStandardMaterial color="#3B2A1D" roughness={0.8} />
      </mesh>
    </group>
  );
}

function FlipFlop() {
  return (
    <group rotation={[0, 0.5, 0]}>
      <RoundedBox args={[0.56, 0.035, 0.22]} radius={0.015} position={[0, 0.018, 0]}>
        <meshStandardMaterial color="#F2C14E" roughness={0.6} />
      </RoundedBox>
      <mesh position={[0.05, 0.035, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.1, 0.012, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#2F6FD6" roughness={0.5} />
      </mesh>
    </group>
  );
}
