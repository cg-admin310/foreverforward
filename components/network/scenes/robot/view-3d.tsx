"use client";

// Sense, think, act in 3D: a small two-wheeled robot on a competition mat
// with a tape line, a wooden block and a lamp. The robot is built the way a
// classroom kit is: two plates on standoffs, geared motors and tired wheels
// that turn at the speed the simulation drives them, a swivel caster, and
// every sensor as its real part in its real place (an ultrasonic rangefinder
// on the nose, two line sensors looking down, a hooded light sensor on a
// mast, a bump switch behind the bumper), wired to a controller board.
//
// What each sensor senses is drawn as a faint beam. Tap a sensor to open its
// card; drag the lamp or the block to try a different layout. While a run is
// on, the stage's camera follows the robot in close, then eases back out.

import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Grid, RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, type SceneLabel, StageFloor } from "../stage-3d";
import { Led, M, glow, type V3 } from "../kit";
import { LAMP_LIGHT, WOOD, arenaColors, type ArenaColors } from "./colors";
import { COPY } from "./copy";
import { useStageDrag } from "./drag";
import {
  ACTIONS,
  ARENA,
  BLOCK_HALF,
  LIGHT_REACH,
  LINE,
  LINE_END,
  LINE_HALF,
  ROBOT,
  SENSOR_IDS,
  WALL,
  blockCenter,
  lampShadow,
  motors,
  type Movable,
  type Outcome,
  type SensorId,
  type World,
} from "./model";
import type { RobotViewProps } from "./index";

/** Meters in the sim to units on the stage. */
const S = 2.5;
const to3 = (x: number, y: number, h = 0): V3 => [(x - ARENA.w / 2) * S, h, -(y - ARENA.h / 2) * S];

const WALL_H = 0.36;

/**
 * Flat marks on the mat, glows and sensor beams are drawn on a layer of their
 * own. The stage's floor shadows only look at the default layer, so none of
 * these prints a dark blob on the mat.
 */
const MARK_LAYER = 1;
/** How long the camera stays in close after a run ends, so the ending can be read. */
const LINGER_MS = 1400;

// The robot, in stage units, built facing +x. Its left is -z.
const R = ROBOT.radius * S;
const WHEEL_R = 0.1;
const AXLE_X = -0.04;
const TRACK_Z = (ROBOT.track / 2) * S;
const LINE_X = ROBOT.lineAhead * S;
const LINE_Z = ROBOT.lineSide * S;
const CASTER_X = 0.15;
const DECK_TOP = 0.257;
/** The rangefinder's board, and the height of its two round openings. */
const NOSE_X = 0.262;
const EYE_Y = 0.2075;
/** The light sensor's hood, on its mast. */
const HEAD: V3 = [0.185, 0.39, 0];

/** The middle of each sensor, for highlights, labels and working out which one a tap is nearest. */
const ANCHOR: Record<SensorId, V3> = {
  distance: [0.29, EYE_Y, 0],
  lineLeft: [LINE_X, 0.05, -LINE_Z],
  lineRight: [LINE_X, 0.05, LINE_Z],
  light: HEAD,
  bump: [R + 0.03, 0.085, 0],
};
const HALO: Record<SensorId, number> = { distance: 0.17, lineLeft: 0.085, lineRight: 0.085, light: 0.11, bump: 0.095 };

const PCB = { color: "#1F6B45", roughness: 0.55, metalness: 0.1 } as const;
const BOARD = { color: "#1B3F73", roughness: 0.5, metalness: 0.1 } as const;
const BRASS = { color: "#C9A246", metalness: 0.9, roughness: 0.3 } as const;
const RUBBER = { color: "#141414", metalness: 0, roughness: 0.95 } as const;
const MOTOR_YELLOW = { color: "#E0B636", metalness: 0.05, roughness: 0.5 } as const;

/** Jumper wires from the sensors and the battery to the controller, in the robot's own space. */
const WIRES: { color: string; path: V3[] }[] = [
  // Rangefinder: trigger and echo, over the front edge of the deck
  { color: "#D9B92E", path: [[0.248, 0.18, -0.016], [0.243, 0.262, -0.03], [0.2, 0.292, -0.046], [0.076, 0.284, -0.052]] },
  { color: "#3C9A57", path: [[0.248, 0.18, 0.016], [0.243, 0.262, 0.03], [0.2, 0.292, 0.046], [0.076, 0.284, 0.052]] },
  // Line sensors: out from under the chassis and up around each side
  { color: "#E07B2A", path: [[0.2, 0.058, -LINE_Z], [0.215, 0.1, -0.19], [0.2, 0.2, -0.2], [0.12, 0.27, -0.176], [0.03, 0.284, -0.052]] },
  { color: "#ECECEC", path: [[0.2, 0.058, LINE_Z], [0.215, 0.1, 0.19], [0.2, 0.2, 0.2], [0.12, 0.27, 0.176], [0.03, 0.284, 0.052]] },
  // Light sensor: down the mast
  { color: "#8A4FC2", path: [[0.152, 0.385, 0.012], [0.146, 0.3, 0.014], [0.13, 0.268, 0.01], [0.094, 0.276, 0.0]] },
  // Bump switch: past the nose, up to the deck
  { color: "#3A6FD0", path: [[0.25, 0.118, 0.03], [0.276, 0.16, 0.12], [0.245, 0.258, 0.122], [0.16, 0.285, 0.09], [0.1, 0.284, 0.056]] },
  // Battery: power and ground
  { color: "#D23B3B", path: [[-0.115, 0.3, 0.03], [-0.1, 0.322, 0.03], [-0.084, 0.28, 0.026]] },
  { color: "#1E1E1E", path: [[-0.115, 0.3, -0.03], [-0.1, 0.322, -0.03], [-0.084, 0.28, -0.026]] },
];

/** Every header pin on the robot, drawn as one instanced mesh: [x, y, z, lying down]. */
const PINS: [number, number, number, boolean][] = [
  // Two rows down the controller board
  ...[-0.052, 0.052].flatMap((z) => Array.from({ length: 10 }, (_, i) => [-0.07 + i * 0.0155, 0.287, z, false] as [number, number, number, boolean])),
  // Four out the back of the rangefinder
  ...[-0.021, -0.007, 0.007, 0.021].map((z) => [0.243, 0.172, z, true] as [number, number, number, boolean]),
  // Three on each line sensor
  ...[-LINE_Z, LINE_Z].flatMap((z) => [-0.014, 0, 0.014].map((d) => [0.2, 0.064, z + d, false] as [number, number, number, boolean])),
];

function setCursor(value: string) {
  document.body.style.cursor = value;
}

/** A glowing version of a color, remade only when the color or its strength changes. */
function useGlow(color: string, strength: number): THREE.Color {
  return useMemo(() => glow(color, strength), [color, strength]);
}

/** True on a touchscreen, where nothing can be hovered: what hover shows is shown all the time instead. */
function useCoarsePointer(): boolean {
  const [coarse] = useState(() => typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches);
  return coarse;
}

export default function Robot3D({
  sim,
  live,
  mission,
  world,
  palette,
  brand,
  running,
  reducedMotion,
  canMove,
  sensor,
  hover,
  onSensor,
  onHover,
  onMove,
  onLocked,
}: RobotViewProps) {
  const { pose, readings } = sim;
  const colors = useMemo(() => arenaColors(palette), [palette]);
  const action = ACTIONS.find((a) => a.id === sim.action)?.label ?? "";
  const showLine = mission.id === "line";
  const showLight = mission.id === "light" || mission.id === "challenge";
  const robotAt = to3(pose.x, pose.y);
  const block = blockCenter(world);
  const hoverSensor: SensorId | null = hover && hover !== "block" && hover !== "lamp" ? hover : null;
  // The sensor to name on the stage: the one under the pointer, or else the one whose card is open.
  const named = hoverSensor ?? sensor;
  const coarse = useCoarsePointer();

  // The pointer may still be a hand or a grab when this view goes away.
  useEffect(() => () => setCursor(""), []);

  // The robot is small on the mat, so the camera goes with it while it runs,
  // stays a moment on how the run ended, then eases back to the whole mat.
  // With motion reduced a run is worked out at once and there's nothing to
  // follow, so the stage keeps its still framing of the whole mat.
  const outcome = sim.outcome;
  // A run that was already over when this view opened has had its moment.
  const [released, setReleased] = useState<Outcome | null>(outcome);
  useEffect(() => {
    if (!outcome) return;
    const timer = window.setTimeout(() => setReleased(outcome), LINGER_MS);
    return () => window.clearTimeout(timer);
  }, [outcome]);
  const following = !reducedMotion && (running || (outcome !== null && released !== outcome));

  const labels: SceneLabel[] = [
    {
      id: "light",
      position: to3(world.light.x, world.light.y, 1.35),
      content: (
        <Pill3D color={showLight ? palette.signal : palette.muted} border={showLight ? palette.signal : undefined}>
          {COPY.view.light}
        </Pill3D>
      ),
    },
    {
      id: "end",
      position: to3(LINE_END[0], LINE_END[1] - 0.2, 0.2),
      content: (
        <Pill3D color={showLine ? palette.ok : palette.muted} border={showLine ? palette.ok : undefined}>
          {COPY.view.lineEnd}
        </Pill3D>
      ),
    },
    ...(running || sim.ticks > 0
      ? [
          {
            id: "act",
            position: [robotAt[0], 0.95, robotAt[2]],
            content: (
              <Pill3D color={sim.outcome ? (sim.outcome.ok ? palette.ok : palette.danger) : palette.text} border={palette.line}>
                {sim.outcome ? sim.outcome.title : action}
              </Pill3D>
            ),
          },
        ]
      : []),
  ];
  if (named) {
    // The sensor's place on the robot, turned to the robot's heading.
    const [ax, ay, az] = ANCHOR[named];
    const c = Math.cos(pose.heading);
    const s = Math.sin(pose.heading);
    labels.push({
      id: "sensor",
      position: [robotAt[0] + ax * c + az * s, ay + 0.3, robotAt[2] - ax * s + az * c],
      content: (
        <Pill3D color={palette.signal} border={palette.signal}>
          {COPY.sensors[named].name}
        </Pill3D>
      ),
    });
  }

  return (
    <Stage3D
      palette={palette}
      label={COPY.view.aria.stage(sim.outcome ? sim.outcome.title : null)}
      camera={[0, 7.6, 7.4]}
      target={[0, 0, 0.3]}
      fov={40}
      minDistance={3}
      maxDistance={20}
      focus={following ? { target: [robotAt[0], 0.2, robotAt[2]] } : null}
      labels={labels}
      onMiss={() => {
        if (sensor) onSensor(sensor);
      }}
      shadow={{ y: 0, size: 14, opacity: 0.45 }}
      // Nothing moves on its own between runs: the stage then draws only when something changes.
      animating={running}
    >
      <MarkLayer />
      <StageFloor radius={9} color={palette.panel} y={-0.03} />
      <Arena colors={colors} accent={brand.primary} finish={showLine ? palette.ok : colors.grid} />
      <LampShadow world={world} strong={showLight} />
      <Block
        x={block.x}
        y={block.y}
        canMove={canMove}
        lit={hover === "block" || coarse}
        signal={palette.signal}
        onMove={onMove}
        onHover={onHover}
        onLocked={onLocked}
      />
      <Lamp
        x={world.light.x}
        y={world.light.y}
        seen={readings.light}
        canMove={canMove}
        lit={hover === "lamp" || coarse}
        signal={palette.signal}
        onMove={onMove}
        onHover={onHover}
        onLocked={onLocked}
      />
      <Trail points={sim.trail} live={live} running={running} color={brand.primary} />
      <RobotPlace live={live} running={running} at={robotAt} heading={pose.heading}>
        <RobotCar
          sim={sim}
          live={live}
          running={running}
          palette={palette}
          accent={brand.primary}
          reducedMotion={reducedMotion}
          sensor={sensor}
          pointed={hoverSensor}
          onSensor={onSensor}
          onHover={onHover}
        />
      </RobotPlace>
    </Stage3D>
  );
}

/**
 * Where the robot stands. Between runs it's placed from `sim`, like anything
 * else; during a run its own frame loop places it from the live state, so the
 * scene isn't re-rendered every frame to move it.
 */
function RobotPlace({
  live,
  running,
  at,
  heading,
  children,
}: {
  live: RobotViewProps["live"];
  running: boolean;
  at: V3;
  heading: number;
  children: React.ReactNode;
}) {
  const group = useRef<THREE.Group>(null);
  useFrame(() => {
    const g = group.current;
    if (!g || !running) return;
    const { pose } = live.current;
    const [x, , z] = to3(pose.x, pose.y);
    g.position.set(x, 0, z);
    g.rotation.y = pose.heading;
  });
  return (
    <group ref={group} position={at} rotation={[0, heading, 0]}>
      {children}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The arena
 * ------------------------------------------------------------------------- */

/** The mat, the tape, the finish ring and the walls: none of it moves. */
const Arena = memo(function Arena({ colors, accent, finish }: { colors: ArenaColors; accent: string; finish: string }) {
  const W = ARENA.w * S;
  const H = ARENA.h * S;
  const t = WALL * S;
  // The tape as a flat ribbon following the line.
  const tape = useMemo(() => {
    const pos: number[] = [];
    const idx: number[] = [];
    const half = LINE_HALF * S;
    LINE.forEach(([x, y], i) => {
      const a = LINE[Math.max(0, i - 1)];
      const b = LINE[Math.min(LINE.length - 1, i + 1)];
      const tx = b[0] - a[0];
      const ty = b[1] - a[1];
      const len = Math.hypot(tx, ty) || 1;
      // Normal to the left of travel, in sim space, then into stage space.
      const nx = -ty / len;
      const ny = tx / len;
      const [cx, , cz] = to3(x, y);
      pos.push(cx + nx * half, 0.004, cz - ny * half, cx - nx * half, 0.004, cz + ny * half);
      if (i > 0) {
        const k = i * 2;
        idx.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => () => tape.dispose(), [tape]);
  const end = to3(LINE_END[0], LINE_END[1], 0.005);

  return (
    <group>
      {/* Competition mat: light satin vinyl with a printed grid, so the
          black tape reads without the floor glaring. */}
      <mesh position={[0, -0.02, 0]}>
        <boxGeometry args={[W, 0.04, H]} />
        <meshStandardMaterial color={colors.matLit} roughness={0.6} />
      </mesh>
      <Grid
        position={[0, 0.002, 0]}
        args={[W, H]}
        cellSize={S * 0.1}
        cellThickness={0.5}
        cellColor={colors.grid}
        sectionSize={S * 0.5}
        sectionThickness={0.9}
        sectionColor={colors.gridBold}
        fadeDistance={80}
        followCamera={false}
      />
      <mesh geometry={tape}>
        <meshStandardMaterial color={colors.tape} roughness={0.55} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={end} rotation={[-Math.PI / 2, 0, 0]} layers={MARK_LAYER}>
        <ringGeometry args={[0.24, 0.3, 40]} />
        <meshBasicMaterial color={finish} toneMapped={false} />
      </mesh>

      {/* Walls, with a trim in the brand color */}
      {(
        [
          [0, H / 2 + t / 2, W + t * 2, t],
          [0, -H / 2 - t / 2, W + t * 2, t],
          [-W / 2 - t / 2, 0, t, H],
          [W / 2 + t / 2, 0, t, H],
        ] as const
      ).map(([x, z, w, d], i) => (
        <group key={i} position={[x, 0, z]}>
          <mesh position={[0, WALL_H / 2, 0]}>
            <boxGeometry args={[w, WALL_H, d]} />
            <meshStandardMaterial {...M.darkMetal} />
          </mesh>
          <mesh position={[0, WALL_H + 0.01, 0]}>
            <boxGeometry args={[w, 0.02, d]} />
            <meshStandardMaterial color={accent} metalness={0.4} roughness={0.4} />
          </mesh>
        </group>
      ))}
    </group>
  );
});

/* ----------------------------------------------------------------------------
 * The lamp and the block, which can be dragged around the mat
 * ------------------------------------------------------------------------- */

interface MoveProps {
  /** Where it is, in the sim's meters. */
  x: number;
  y: number;
  canMove: boolean;
  /** Under the pointer, or focused in the diagram. */
  lit: boolean;
  signal: string;
  onMove: RobotViewProps["onMove"];
  onHover: RobotViewProps["onHover"];
  onLocked: RobotViewProps["onLocked"];
}

/**
 * Drags the lamp or the block across the mat. The pointer is followed in the
 * level plane it grabbed the thing at, so it stays under the finger whether
 * it was picked up by its base or its top. Where it may actually go is up to
 * `onMove`, which keeps it inside the walls and off the robot's start.
 */
function useFloorDrag(what: Movable, { x, y, canMove, onMove, onHover, onLocked }: MoveProps) {
  const [held, setHeld] = useState(false);
  // Scratch objects for the pointer math, made on first use and kept.
  const tools = useRef<{ plane: THREE.Plane; point: THREE.Vector3; dx: number; dy: number } | null>(null);

  const drag = useStageDrag({
    disabled: !canMove,
    onStart: (e) => {
      const s = (tools.current ??= { plane: new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), point: new THREE.Vector3(), dx: 0, dy: 0 });
      s.plane.constant = -e.point.y;
      s.dx = 0;
      s.dy = 0;
      if (e.ray.intersectPlane(s.plane, s.point)) {
        s.dx = x - (s.point.x / S + ARENA.w / 2);
        s.dy = y - (ARENA.h / 2 - s.point.z / S);
      }
      setHeld(true);
      setCursor("grabbing");
    },
    onDrag: (e) => {
      const s = tools.current;
      if (!s || !e.ray.intersectPlane(s.plane, s.point)) return;
      onMove(what, s.point.x / S + ARENA.w / 2 + s.dx, ARENA.h / 2 - s.point.z / S + s.dy);
    },
    onEnd: () => {
      setHeld(false);
      setCursor("grab");
    },
  });

  /** Handlers for the unseen target around the thing. */
  const target = {
    ...drag,
    onClick: (e: ThreeEvent<MouseEvent>) => {
      // A drag (of the thing, or of the camera) isn't a tap.
      if (e.delta > 6) return;
      e.stopPropagation();
      if (!canMove) onLocked();
    },
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      onHover(what, true);
      if (canMove) setCursor(held ? "grabbing" : "grab");
    },
    onPointerOut: () => {
      onHover(what, false);
      if (!held) setCursor("");
    },
  };
  return { held, target };
}

function Block(props: MoveProps) {
  const { x, y, canMove, lit, signal } = props;
  const { held, target } = useFloorDrag("block", props);
  const [bx, , bz] = to3(x, y);
  const size = BLOCK_HALF * 2 * S;
  const ring = useGlow(signal, held ? 2.2 : 1.5);
  return (
    <group position={[bx, 0, bz]}>
      {/* Lifted a little while it's being carried */}
      <RoundedBox args={[size, 0.55, size]} radius={0.03} position={[0, 0.275 + (held ? 0.05 : 0), 0]}>
        <meshStandardMaterial color={WOOD} roughness={0.55} metalness={0.02} />
      </RoundedBox>
      {canMove && (lit || held) && (
        // A lit square on the mat around it
        <mesh position={[0, 0.007, 0]} rotation={[-Math.PI / 2, 0, 0]} layers={MARK_LAYER}>
          <ringGeometry args={[(size / 2 + 0.07) * Math.SQRT2, (size / 2 + 0.11) * Math.SQRT2, 4, 1, Math.PI / 4]} />
          <meshBasicMaterial color={ring} toneMapped={false} />
        </mesh>
      )}
      <mesh visible={false} position={[0, 0.36, 0]} {...target}>
        <boxGeometry args={[size + 0.2, 0.74, size + 0.2]} />
      </mesh>
    </group>
  );
}

/** A small desk lamp on a post, glowing. Brighter while the robot sees it. */
function Lamp(props: MoveProps & { seen: boolean }) {
  const { x, y, seen, canMove, lit, signal } = props;
  const { held, target } = useFloorDrag("lamp", props);
  const [lx, , lz] = to3(x, y);
  const bulb = useGlow(LAMP_LIGHT, seen ? 3 : 2.2);
  const ring = useGlow(signal, held ? 2.2 : 1.5);
  return (
    <group position={[lx, 0, lz]}>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.16, 0.18, 0.04, 24]} />
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      <mesh position={[0, 0.45, 0]}>
        <cylinderGeometry args={[0.025, 0.025, 0.86, 10]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh position={[0, 0.94, 0]}>
        <sphereGeometry args={[0.13, 24, 16]} />
        <meshBasicMaterial color={bulb} toneMapped={false} />
      </mesh>
      {/* A soft warm glow, kept low: a point light here shines straight through the block, and the
          lesson is that the block hides the lamp. The block's shadow is drawn on the mat instead. */}
      <pointLight position={[0, 0.94, 0]} color={LAMP_LIGHT} intensity={seen ? 2 : 1.5} distance={5} decay={2} />
      {/* How close the robot has to get */}
      <mesh position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} layers={MARK_LAYER}>
        <circleGeometry args={[LIGHT_REACH * S, 48]} />
        <meshBasicMaterial color={LAMP_LIGHT} transparent opacity={seen ? 0.35 : 0.2} depthWrite={false} />
      </mesh>
      {canMove && (lit || held) && (
        <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]} layers={MARK_LAYER}>
          <ringGeometry args={[0.27, 0.31, 48]} />
          <meshBasicMaterial color={ring} toneMapped={false} />
        </mesh>
      )}
      <mesh visible={false} position={[0, 0.56, 0]} {...target}>
        <cylinderGeometry args={[0.3, 0.34, 1.14, 12]} />
      </mesh>
    </group>
  );
}

/** Lets the stage's camera see what is drawn on the mark layer. */
function MarkLayer() {
  const camera = useThree((s) => s.camera);
  // Like the controls in drag.ts, the camera is changed through a ref, never during render.
  const stageCamera = useRef<THREE.Camera | null>(null);
  useEffect(() => {
    stageCamera.current = camera;
    stageCamera.current.layers.enable(MARK_LAYER);
  }, [camera]);
  return null;
}

/** The most corners the block's shadow can have once it's trimmed to the mat. */
const SHADOW_CORNERS = 8;

/**
 * The patch of mat the block hides from the lamp, drawn as a shadow: from
 * inside it the light sensor can't see the light. It stands in for the lamp's
 * own shadow, which the stage's lights don't cast. One small geometry,
 * rewritten in place when the lamp or the block moves.
 */
function LampShadow({ world, strong }: { world: World; strong: boolean }) {
  const mesh = useRef<THREE.Mesh>(null);
  useLayoutEffect(() => {
    const geometry = mesh.current?.geometry;
    if (!geometry) return;
    let corners = geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (!corners) {
      corners = new THREE.BufferAttribute(new Float32Array(SHADOW_CORNERS * 3), 3);
      geometry.setAttribute("position", corners);
      // A fan of triangles from the first corner.
      const fan: number[] = [];
      for (let i = 1; i < SHADOW_CORNERS - 1; i++) fan.push(0, i, i + 1);
      geometry.setIndex(fan);
    }
    const shape = lampShadow(world).slice(0, SHADOW_CORNERS);
    for (let i = 0; i < shape.length; i++) {
      const [x, , z] = to3(shape[i][0], shape[i][1]);
      // Just above the mat's printed grid, under the tape.
      corners.setXYZ(i, x, 0.003, z);
    }
    corners.needsUpdate = true;
    geometry.setDrawRange(0, Math.max(0, shape.length - 2) * 3);
  }, [world]);
  return (
    // No geometry is declared: the mesh's own (empty to begin with) is the one filled in above.
    // Drawn after the mat's printed grid, so the grid is in the shadow too.
    <mesh ref={mesh} frustumCulled={false} renderOrder={1} layers={MARK_LAYER} userData={{ noFit: true }}>
      <meshBasicMaterial color="#000000" transparent opacity={strong ? 0.14 : 0.06} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Room for the longest run there is (a point every three ticks), with some to spare. */
const TRAIL_POINTS = 512;
/** Half the width of the trail, in stage units. */
const TRAIL_HALF = 0.02;

/**
 * Where the robot has been, as a flat ribbon on the mat. The ribbon's
 * geometry and material are made once; as the trail grows its corners are
 * rewritten in place, so nothing is thrown away and rebuilt mid-run.
 */
function Trail({
  points,
  live,
  running,
  color,
}: {
  points: [number, number][];
  live: RobotViewProps["live"];
  running: boolean;
  color: string;
}) {
  const mesh = useRef<THREE.Mesh>(null);
  /** The points last written, so a frame with nothing new does nothing. */
  const drawn = useRef<[number, number][] | null>(null);
  const write = (pts: [number, number][]) => {
    const geometry = mesh.current?.geometry;
    if (!geometry || drawn.current === pts) return;
    drawn.current = pts;
    let corners = geometry.getAttribute("position") as THREE.BufferAttribute | undefined;
    if (!corners) {
      corners = new THREE.BufferAttribute(new Float32Array(TRAIL_POINTS * 2 * 3), 3);
      corners.setUsage(THREE.DynamicDrawUsage);
      geometry.setAttribute("position", corners);
      // Two corners per point, and two triangles between each pair of points.
      const strip: number[] = [];
      for (let i = 0; i < TRAIL_POINTS - 1; i++) {
        const k = i * 2;
        strip.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
      geometry.setIndex(strip);
    }
    // If a run ever outgrew the room there is, the oldest stretch would drop off.
    const n = Math.min(pts.length, TRAIL_POINTS);
    const from = pts.length - n;
    // The way across the ribbon. Standing still keeps the last one.
    let ax = 0;
    let az = 1;
    for (let i = 0; i < n; i++) {
      const before = pts[from + Math.max(0, i - 1)];
      const after = pts[from + Math.min(n - 1, i + 1)];
      const tx = (after[0] - before[0]) * S;
      const tz = -(after[1] - before[1]) * S;
      const len = Math.hypot(tx, tz);
      if (len > 1e-6) {
        ax = (-tz / len) * TRAIL_HALF;
        az = (tx / len) * TRAIL_HALF;
      }
      const [x, y, z] = to3(pts[from + i][0], pts[from + i][1], 0.012);
      corners.setXYZ(i * 2, x + ax, y, z + az);
      corners.setXYZ(i * 2 + 1, x - ax, y, z - az);
    }
    corners.needsUpdate = true;
    geometry.setDrawRange(0, Math.max(0, n - 1) * 6);
  };
  useLayoutEffect(() => {
    if (!running) write(points);
  });
  // During a run the trail grows from the live state, between the few renders a second.
  useFrame(() => {
    if (running) write(live.current.trail);
  });
  return (
    // No geometry is declared: the mesh's own (empty to begin with) is the one filled in above.
    // Drawn after the mat's printed grid and the block's shadow, so it lies on top of both.
    <mesh ref={mesh} frustumCulled={false} renderOrder={2} layers={MARK_LAYER} userData={{ noFit: true }}>
      <meshBasicMaterial color={color} transparent opacity={0.85} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
  );
}

/* ----------------------------------------------------------------------------
 * The robot
 * ------------------------------------------------------------------------- */

/**
 * The robot, built facing +x at real proportions: about 24 cm across, so
 * 0.6 stage units. Its group is turned to the robot's heading. The parts
 * that never change are in RobotBody; this adds everything that shows what
 * the robot is sensing and doing.
 */
function RobotCar({
  sim,
  live,
  running,
  palette,
  accent,
  reducedMotion,
  sensor,
  pointed,
  onSensor,
  onHover,
}: {
  sim: RobotViewProps["sim"];
  live: RobotViewProps["live"];
  running: boolean;
  palette: RobotViewProps["palette"];
  accent: string;
  reducedMotion: boolean;
  sensor: SensorId | null;
  pointed: SensorId | null;
  onSensor: RobotViewProps["onSensor"];
  onHover: RobotViewProps["onHover"];
}) {
  const r = sim.readings;
  const beam = (r.distance ?? ROBOT.range) * S;
  const beamColor = r.close ? palette.danger : palette.signal;
  const coneLen = 1.3;
  const coneR = Math.tan(ROBOT.lightCone) * coneLen;
  const bumperArc = 1.9;

  // Differential drive: on a turn the inner wheel goes slower (here, a little backward).
  const moving = running && !sim.outcome;
  const { v, w } = motors(sim.action);
  const left = moving ? (v - (w * ROBOT.track) / 2) * S : 0;
  const right = moving ? (v + (w * ROBOT.track) / 2) * S : 0;

  // The rangefinder's beam reaches to whatever it hits: during a run that's read from the live
  // state in the frame loop, so it shortens smoothly as the robot closes in.
  const beamMesh = useRef<THREE.Mesh>(null);
  const beamTip = useRef<THREE.Mesh>(null);
  useFrame(() => {
    if (!running) return;
    const len = (live.current.readings.distance ?? ROBOT.range) * S;
    const w = Math.max(0.02, len * 0.12);
    beamMesh.current?.position.set(R + len / 2, EYE_Y, 0);
    beamMesh.current?.scale.set(w, len, w);
    beamTip.current?.position.set(R + len, EYE_Y, 0);
  });

  const halo = useGlow(palette.signal, 1.7);
  const seesLine = useGlow(palette.ok, 2.6);
  const seesLight = useGlow(palette.signal, 2.2);

  /** The sensor the pointer is on, so leaving the robot can clear it. */
  const over = useRef<SensorId | null>(null);
  const scratch = useRef<THREE.Vector3 | null>(null);
  /** The sensor nearest the pointer's ray. Sensors sit close together, so the whole robot is one target. */
  const nearest = (e: ThreeEvent<PointerEvent> | ThreeEvent<MouseEvent>): SensorId => {
    const p = (scratch.current ??= new THREE.Vector3());
    let best: SensorId = "distance";
    let bestD = Infinity;
    for (const id of SENSOR_IDS) {
      const a = ANCHOR[id];
      const d = e.ray.distanceSqToPoint(e.eventObject.localToWorld(p.set(a[0], a[1], a[2])));
      if (d < bestD) {
        bestD = d;
        best = id;
      }
    }
    return best;
  };

  return (
    <group>
      <RobotBody accent={accent} />
      <Wheels left={left} right={right} />
      <Caster v={moving ? v : 0} w={moving ? w : 0} />

      {/* Controller status light: steady when idle, flickering as it runs the loop */}
      <group position={[-0.03, 0.2725, -0.03]} rotation={[-Math.PI / 2, 0, 0]}>
        <Led position={[0, 0, 0]} color={palette.ok} blink={moving} size={0.016} reducedMotion={reducedMotion} seed={0.4} />
      </group>

      {/* Rangefinder beam, out to whatever it hit */}
      <mesh
        ref={beamMesh}
        position={[R + beam / 2, EYE_Y, 0]}
        rotation={[0, 0, Math.PI / 2]}
        scale={[Math.max(0.02, beam * 0.12), beam, Math.max(0.02, beam * 0.12)]}
        layers={MARK_LAYER}
      >
        <coneGeometry args={[1, 1, 24, 1, true]} />
        <meshBasicMaterial color={beamColor} transparent opacity={r.close ? 0.32 : 0.16} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <mesh ref={beamTip} position={[R + beam, EYE_Y, 0]} layers={MARK_LAYER}>
        <sphereGeometry args={[0.03, 10, 10]} />
        <meshBasicMaterial color={beamColor} toneMapped={false} />
      </mesh>

      {/* Line sensors: each board's indicator LED, and the patch of floor it reads */}
      {(
        [
          [-LINE_Z, r.lineLeft],
          [LINE_Z, r.lineRight],
        ] as const
      ).map(([z, on]) => (
        <group key={z} position={[LINE_X, 0, z]}>
          <mesh position={[0.027, 0.059, 0]}>
            <boxGeometry args={[0.018, 0.01, 0.018]} />
            {on ? <meshBasicMaterial key="on" color={seesLine} toneMapped={false} /> : <meshStandardMaterial key="off" color="#3A1614" roughness={0.4} />}
          </mesh>
          <mesh position={[0, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]} layers={MARK_LAYER}>
            <circleGeometry args={[0.03, 16]} />
            <meshBasicMaterial color={on ? palette.ok : "#FFFFFF"} transparent opacity={on ? 0.9 : 0.3} toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* Light sensor: the cell inside the hood, and the narrow cone where it reads enough to see the light */}
      <group position={HEAD}>
        <mesh position={[-0.03, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
          <circleGeometry args={[0.028, 20]} />
          {r.light ? <meshBasicMaterial key="on" color={seesLight} toneMapped={false} /> : <meshStandardMaterial key="off" color="#B58A3C" roughness={0.5} />}
        </mesh>
        <mesh position={[coneLen / 2 + 0.045, 0, 0]} rotation={[0, 0, Math.PI / 2]} layers={MARK_LAYER}>
          <coneGeometry args={[coneR, coneLen, 24, 1, true]} />
          <meshBasicMaterial
            color={palette.signal}
            transparent
            opacity={r.light ? 0.28 : r.lightLeft || r.lightRight ? 0.14 : 0.07}
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* Bump switch: the bumper bar pushes a lever into the switch behind it */}
      <group position={[r.bump ? -0.014 : 0, 0, 0]}>
        <group position={[0, 0.08, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <mesh rotation={[0, 0, -bumperArc / 2]}>
            <torusGeometry args={[R + 0.02, 0.018, 8, 32, bumperArc]} />
            <meshStandardMaterial color={r.bump ? palette.danger : M.steel.color} metalness={0.8} roughness={0.3} emissive={r.bump ? palette.danger : "#000000"} emissiveIntensity={r.bump ? 0.8 : 0} />
          </mesh>
        </group>
        <mesh position={[R - 0.002, 0.1, 0]} rotation={[0, 0, r.bump ? 0.1 : 0.42]}>
          <boxGeometry args={[0.006, 0.05, 0.045]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
      </group>

      {/* A soft glow around the sensor that's pointed at or open */}
      {SENSOR_IDS.map((id) => {
        const level = sensor === id ? 2 : pointed === id ? 1 : 0;
        if (!level) return null;
        return (
          <mesh key={id} position={ANCHOR[id]} layers={MARK_LAYER}>
            <sphereGeometry args={[HALO[id], 20, 14]} />
            <meshBasicMaterial color={halo} transparent opacity={level === 2 ? 0.3 : 0.18} depthWrite={false} toneMapped={false} />
          </mesh>
        );
      })}

      {/* One generous, unseen target over the whole robot */}
      <mesh
        visible={false}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          // A drag to turn the camera isn't a tap.
          if (e.delta > 6) return;
          e.stopPropagation();
          onSensor(nearest(e));
        }}
        onPointerMove={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          const id = nearest(e);
          if (id !== over.current) {
            over.current = id;
            onHover(id, true);
          }
          setCursor("pointer");
        }}
        onPointerOut={() => {
          if (over.current) onHover(over.current, false);
          over.current = null;
          setCursor("");
        }}
      >
        <sphereGeometry args={[0.55, 14, 10]} />
      </mesh>
    </group>
  );
}

/** Everything on the robot that never changes: chassis, motors, battery, controller, sensor boards and wiring. */
const RobotBody = memo(function RobotBody({ accent }: { accent: string }) {
  // Shapes that repeat are made once and shared.
  const geo = useMemo(
    () => ({
      standoff: new THREE.CylinderGeometry(0.011, 0.011, 0.07, 10),
      screw: new THREE.CylinderGeometry(0.014, 0.014, 0.006, 10),
      motor: new THREE.BoxGeometry(0.17, 0.06, 0.055),
      axle: new THREE.CylinderGeometry(0.012, 0.012, 0.07, 10),
      can: new THREE.CylinderGeometry(0.034, 0.034, 0.045, 24),
      mesh: new THREE.CircleGeometry(0.027, 24),
      lineBoard: new THREE.BoxGeometry(0.09, 0.008, 0.05),
      post: new THREE.CylinderGeometry(0.006, 0.006, 0.081, 8),
      eye: new THREE.SphereGeometry(0.009, 10, 8),
      trim: new THREE.BoxGeometry(0.016, 0.012, 0.016),
      header: new THREE.BoxGeometry(0.16, 0.014, 0.014),
      pin: new THREE.BoxGeometry(0.006, 0.02, 0.006),
    }),
    []
  );
  const wires = useMemo(
    () =>
      WIRES.map((w) => ({
        color: w.color,
        geo: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(w.path.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), 16, 0.006, 5, false),
      })),
    []
  );
  useEffect(
    () => () => {
      Object.values(geo).forEach((g) => g.dispose());
      wires.forEach((w) => w.geo.dispose());
    },
    [geo, wires]
  );

  // Header pins are one instanced mesh; each gets its place once.
  const pins = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const mesh = pins.current;
    if (!mesh) return;
    const o = new THREE.Object3D();
    PINS.forEach(([x, y, z, flat], i) => {
      o.position.set(x, y, z);
      o.rotation.set(0, 0, flat ? Math.PI / 2 : 0);
      o.scale.set(1, flat ? 1.5 : 1, 1);
      o.updateMatrix();
      mesh.setMatrixAt(i, o.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }, []);

  const corners: [number, number][] = [
    [-0.19, -0.13],
    [0.19, -0.13],
    [-0.19, 0.13],
    [0.19, 0.13],
  ];

  return (
    <group>
      {/* Chassis: a smoked base plate and a deck in the brand color, held apart by brass standoffs */}
      <RoundedBox args={[0.52, 0.03, 0.36]} radius={0.012} smoothness={3} position={[0, 0.15, 0]}>
        <meshStandardMaterial {...M.gloss} />
      </RoundedBox>
      <RoundedBox args={[0.46, 0.022, 0.34]} radius={0.01} smoothness={3} position={[0, 0.246, 0]}>
        <meshStandardMaterial color={accent} metalness={0.35} roughness={0.42} />
      </RoundedBox>
      {corners.map(([x, z]) => (
        <group key={`${x}${z}`}>
          <mesh geometry={geo.standoff} position={[x, 0.2, z]}>
            <meshStandardMaterial {...BRASS} />
          </mesh>
          <mesh geometry={geo.screw} position={[x, 0.26, z]}>
            <meshStandardMaterial {...M.steel} />
          </mesh>
        </group>
      ))}

      {/* Geared motors under the base plate, one per wheel */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={geo.motor} position={[AXLE_X + 0.04, 0.1, s * 0.15]}>
            <meshStandardMaterial {...MOTOR_YELLOW} />
          </mesh>
          <mesh geometry={geo.axle} position={[AXLE_X, WHEEL_R, s * 0.2]} rotation={[Math.PI / 2, 0, 0]}>
            <meshStandardMaterial {...M.steel} />
          </mesh>
        </group>
      ))}

      {/* Battery pack at the back, with its label strip and a red end for the positive side */}
      <RoundedBox args={[0.11, 0.07, 0.25]} radius={0.012} smoothness={3} position={[-0.17, 0.293, 0]}>
        <meshStandardMaterial color="#1D2026" roughness={0.6} metalness={0.1} />
      </RoundedBox>
      <mesh position={[-0.17, 0.293, -0.01]}>
        <boxGeometry args={[0.112, 0.072, 0.12]} />
        <meshStandardMaterial {...M.whitePlastic} />
      </mesh>
      <mesh position={[-0.17, 0.293, -0.01]}>
        <boxGeometry args={[0.113, 0.073, 0.016]} />
        <meshStandardMaterial color="#1D2026" roughness={0.6} />
      </mesh>
      <mesh position={[-0.17, 0.293, 0.122]}>
        <boxGeometry args={[0.1, 0.06, 0.008]} />
        <meshStandardMaterial color="#B5362C" roughness={0.5} />
      </mesh>

      {/* Controller board: chip, USB socket, power jack, clock crystal and two pin headers */}
      <mesh position={[0, 0.263, 0]}>
        <boxGeometry args={[0.19, 0.012, 0.13]} />
        <meshStandardMaterial {...BOARD} />
      </mesh>
      <mesh position={[0.02, 0.275, 0]} rotation={[0, Math.PI / 4, 0]}>
        <boxGeometry args={[0.048, 0.012, 0.048]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      <mesh position={[-0.078, 0.281, -0.022]}>
        <boxGeometry args={[0.036, 0.024, 0.042]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh position={[-0.074, 0.283, 0.03]}>
        <boxGeometry args={[0.04, 0.028, 0.03]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      <mesh position={[0.066, 0.274, 0.02]}>
        <boxGeometry args={[0.03, 0.01, 0.012]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh position={[0.07, 0.274, -0.022]}>
        <boxGeometry args={[0.018, 0.01, 0.018]} />
        <meshStandardMaterial {...M.aluminum} />
      </mesh>
      {[-0.052, 0.052].map((z) => (
        <mesh key={z} geometry={geo.header} position={[0, 0.276, z]}>
          <meshStandardMaterial {...M.blackPlastic} />
        </mesh>
      ))}

      {/* Ultrasonic rangefinder: a green board on the nose with its two round transducers */}
      <mesh position={[NOSE_X, EYE_Y, 0]}>
        <boxGeometry args={[0.012, 0.085, 0.2]} />
        <meshStandardMaterial {...PCB} />
      </mesh>
      {[-0.056, 0.056].map((z) => (
        <group key={z}>
          <mesh geometry={geo.can} position={[NOSE_X + 0.026, EYE_Y, z]} rotation={[0, 0, -Math.PI / 2]}>
            <meshStandardMaterial {...M.aluminum} />
          </mesh>
          <mesh geometry={geo.mesh} position={[NOSE_X + 0.0492, EYE_Y, z]} rotation={[0, Math.PI / 2, 0]}>
            <meshStandardMaterial color="#2B2D31" metalness={0.6} roughness={0.6} />
          </mesh>
        </group>
      ))}
      <mesh position={[NOSE_X + 0.01, EYE_Y + 0.03, 0]}>
        <boxGeometry args={[0.012, 0.014, 0.036]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh position={[NOSE_X - 0.011, 0.172, 0]}>
        <boxGeometry args={[0.012, 0.014, 0.06]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>

      {/* Line sensors: two small boards hung under the front, each with a light and a detector facing the floor */}
      {[-LINE_Z, LINE_Z].map((z) => (
        <group key={z}>
          <mesh geometry={geo.lineBoard} position={[LINE_X - 0.01, 0.05, z]}>
            <meshStandardMaterial {...PCB} />
          </mesh>
          <mesh geometry={geo.post} position={[LINE_X - 0.045, 0.0945, z]}>
            <meshStandardMaterial {...M.steel} />
          </mesh>
          <mesh geometry={geo.eye} position={[LINE_X + 0.008, 0.044, z]}>
            <meshStandardMaterial color="#9FC3E8" roughness={0.2} metalness={0.1} />
          </mesh>
          <mesh geometry={geo.eye} position={[LINE_X - 0.008, 0.044, z]}>
            <meshStandardMaterial {...M.blackPlastic} />
          </mesh>
          <mesh geometry={geo.trim} position={[LINE_X - 0.03, 0.06, z]}>
            <meshStandardMaterial color="#2F6FD6" roughness={0.5} />
          </mesh>
        </group>
      ))}

      {/* Light sensor: a mast, and a black hood so it only sees what's ahead */}
      <mesh position={[0.16, (DECK_TOP + HEAD[1]) / 2 - 0.01, 0]}>
        <cylinderGeometry args={[0.01, 0.01, HEAD[1] - DECK_TOP - 0.02, 8]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh position={[0.16, DECK_TOP + 0.006, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.012, 12]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      <mesh position={HEAD} rotation={[0, 0, -Math.PI / 2]}>
        <cylinderGeometry args={[0.038, 0.038, 0.09, 20, 1, true]} />
        <meshStandardMaterial {...M.blackPlastic} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[HEAD[0] - 0.044, HEAD[1], 0]} rotation={[0, -Math.PI / 2, 0]}>
        <circleGeometry args={[0.038, 20]} />
        <meshStandardMaterial {...M.blackPlastic} side={THREE.DoubleSide} />
      </mesh>

      {/* Bump switch body, under the nose */}
      <mesh position={[0.268, 0.112, 0]}>
        <boxGeometry args={[0.05, 0.035, 0.06]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>

      {/* Wiring */}
      {wires.map((w, i) => (
        <mesh key={i} geometry={w.geo}>
          <meshStandardMaterial color={w.color} roughness={0.55} />
        </mesh>
      ))}
      <instancedMesh ref={pins} args={[geo.pin, undefined, PINS.length]}>
        <meshStandardMaterial {...M.steel} />
      </instancedMesh>
    </group>
  );
});

/** The two drive wheels: rubber tires on spoked hubs, each turning at its own speed (stage units a second). */
function Wheels({ left, right }: { left: number; right: number }) {
  const l = useRef<THREE.Group>(null);
  const r = useRef<THREE.Group>(null);
  const geo = useMemo(
    () => ({
      tire: new THREE.TorusGeometry(0.074, 0.026, 10, 36),
      rim: new THREE.CylinderGeometry(0.058, 0.058, 0.042, 28),
      hole: new THREE.CylinderGeometry(0.011, 0.011, 0.045, 10),
      hub: new THREE.CylinderGeometry(0.02, 0.02, 0.058, 14),
    }),
    []
  );
  useEffect(
    () => () => {
      geo.tire.dispose();
      geo.rim.dispose();
      geo.hole.dispose();
      geo.hub.dispose();
    },
    [geo]
  );
  useFrame((_, dt) => {
    // Rolling forward (toward +x) turns the wheel clockwise seen from its +z side.
    if (l.current && left) l.current.rotation.z -= (left / WHEEL_R) * dt;
    if (r.current && right) r.current.rotation.z -= (right / WHEEL_R) * dt;
  });
  return (
    <>
      {[-1, 1].map((side) => (
        <group key={side} position={[AXLE_X, WHEEL_R, side * TRACK_Z]}>
          <group ref={side < 0 ? l : r}>
            <mesh geometry={geo.tire}>
              <meshStandardMaterial {...RUBBER} />
            </mesh>
            <group rotation={[Math.PI / 2, 0, 0]}>
              <mesh geometry={geo.rim}>
                <meshStandardMaterial color="#D7D9DC" metalness={0.1} roughness={0.45} />
              </mesh>
              {/* Five holes through the hub, so you can see it turn */}
              {[0, 1, 2, 3, 4].map((k) => {
                const a = (k / 5) * Math.PI * 2;
                return (
                  <mesh key={k} geometry={geo.hole} position={[Math.cos(a) * 0.037, 0, Math.sin(a) * 0.037]}>
                    <meshStandardMaterial color="#1A1B1E" roughness={0.8} />
                  </mesh>
                );
              })}
              <mesh geometry={geo.hub}>
                <meshStandardMaterial {...M.steel} />
              </mesh>
            </group>
          </group>
        </group>
      ))}
    </>
  );
}

/**
 * The front caster. Its little wheel trails behind the pivot, so it swings
 * round to follow whichever way that corner of the robot is moving.
 * `v` is forward speed (m/s); `w` is turning rate (radians/s, left positive).
 */
function Caster({ v, w }: { v: number; w: number }) {
  const swivel = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    // Sideways speed at the caster comes from the robot turning about its middle.
    const sideways = w * (CASTER_X / S);
    if (!swivel.current || Math.hypot(v, sideways) < 1e-4) return;
    const want = Math.atan2(sideways, v);
    const now = swivel.current.rotation.y;
    const diff = Math.atan2(Math.sin(want - now), Math.cos(want - now));
    swivel.current.rotation.y = now + diff * (1 - Math.exp(-dt * 12));
  });
  return (
    <group position={[CASTER_X, 0, 0]}>
      <mesh position={[0, 0.125, 0]}>
        <cylinderGeometry args={[0.032, 0.032, 0.02, 16]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <group ref={swivel}>
        {[-0.017, 0.017].map((z) => (
          <mesh key={z} position={[-0.013, 0.0725, z]} rotation={[0, 0, -0.3]}>
            <boxGeometry args={[0.014, 0.092, 0.004]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
        ))}
        <mesh position={[-0.026, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.022, 18]} />
          <meshStandardMaterial color="#2A2B2E" roughness={0.85} />
        </mesh>
        <mesh position={[-0.026, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 0.04, 8]} />
          <meshStandardMaterial {...M.steel} />
        </mesh>
      </group>
    </group>
  );
}
