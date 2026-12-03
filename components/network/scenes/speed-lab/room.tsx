"use client";

// The house the speed lab happens in, built to real size in meters: a
// cutaway of a small home with three rooms side by side, open to the camera.
//
//   - Outside, on the left: the provider's box by the sidewalk. The line runs
//     from it across the lawn and in through the wall.
//   - The living room: a sideboard against that wall with the modem, the
//     router and the delay meter on it; the TV on its console; a sofa, a
//     coffee table, a rug, a floor lamp.
//   - The office: a desk under a window. For adults it's a work desk (the
//     laptop on the call); for teens it's a streaming desk (camera and ring
//     light, phone on a stand, a mic).
//   - The gaming room: a gaming desk with a monitor, the console and the
//     headset, a gaming chair and a beanbag on carpet.
//
// Walls are CutawayWalls: the ones between the camera and a room fade to a
// ghost, so from the usual angle the back and right walls stand and the rest
// can be seen through. Only static furniture lives here; the devices, the
// line and the traffic are drawn by view-3d.tsx at the positions exported
// below.

import { useEffect, useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { CABLE, CableTube, CutawayWall, PlankFloor, UtilityBox, glow, type V3 } from "../kit";
import type { ScenePalette } from "../theme";
import type { Audience } from "./model";

/* ----------------------------------------------------------------------------
 * Layout, in meters. x runs left to right, z toward the camera, y up.
 * ------------------------------------------------------------------------- */

export const WALL_H = 2.4;
const T = 0.12;
const TP = 0.1;
/** Inside faces of the outside walls. */
export const IN = { x0: -3, x1: 4, z0: -1.8, z1: 1.8 };
/** Partitions: living room | office | gaming room. */
const PART = [0.2, 2.0];
/** Doorways in each partition, at the front. */
const DOOR = { z0: 0.85, z1: IN.z1 };
/** The lawn is a little lower than the house floor. */
export const GROUND = -0.02;
export const FLOOR_Y = 0.014;
const F = FLOOR_Y;

/** The sideboard against the left wall where the line comes in. */
const SIDEBOARD = { x: IN.x0 + 0.24, z: -0.45, depth: 0.48, width: 1.2, h: 0.55 };
/** Where the line runs: its z in the house, and the top of the sideboard. */
export const ZL = SIDEBOARD.z;
export const TOP = SIDEBOARD.h;
export const ROUTER: V3 = [IN.x0 + 0.24, TOP, ZL];
export const MODEM: V3 = [IN.x0 + 0.2, TOP, ZL - 0.43];
export const METER: V3 = [IN.x0 + 0.26, TOP, ZL + 0.42];
export const PEDESTAL: V3 = [-4.3, GROUND, ZL];
const PEDESTAL_SCALE = 0.85;
/** The two lanes of the line, from the side of the provider's box to the back of the router. */
export const LANE_Y = 0.68;
export const LANE_START = PEDESTAL[0] + 0.3 * PEDESTAL_SCALE;
export const LANE_END = IN.x0 + 0.06;
/** The outside face of the wall the line comes through. */
export const WALL_OUT = IN.x0 - T;
/** The post that holds the line up over the lawn. */
export const POST_X = (LANE_START + WALL_OUT) / 2;

/** Where cable `k` leaves the router, and where it drops to the floor. Side by side, so they never overlap. */
export const routerOut = (k: number): V3[] => {
  const dz = (k - 2.5) * 0.022;
  return [
    [ROUTER[0] + 0.21, TOP + 0.04, ZL + dz * 0.5],
    [ROUTER[0] + 0.36, F, ZL + 0.12 + dz],
  ];
};

// Furniture the devices stand on.
const TV_CONSOLE = { x: -1.3, z: IN.z0 + 0.21, w: 1.6, d: 0.42, h: 0.45 };
const COFFEE = { x: -1.3, z: -0.1, w: 1.0, d: 0.5, h: 0.42 };
const SOFA = { x: -1.3, z: 1.08 };
const DESK = { x: 1.1, z: IN.z0 + 0.3, w: 1.2, d: 0.6, h: 0.75 };
const GDESK = { x: 2.95, z: IN.z0 + 0.3, w: 1.5, d: 0.6, h: 0.72 };
export const SURFACE = { tv: TV_CONSOLE.h, coffee: COFFEE.h, desk: DESK.h, gaming: GDESK.h };
export const MONITOR: V3 = [GDESK.x, GDESK.h, IN.z0 + 0.14];

/** A floor point on the cable run that crosses the house in front of the back furniture. */
const trunk = (k: number, x: number): V3 => [x, F, -1.1 + k * 0.03];

/**
 * Cable routes from the router, after cable `k` drops to the floor, to each
 * piece of furniture: along the floor in front of the back furniture, then up
 * a front corner to where the device plugs in.
 */
export const ROUTES = {
  tv: (k: number, plug: V3): V3[] => [trunk(k, -2.15), [-1.75, F, -1.28], [-1.7, TV_CONSOLE.h + 0.02, -1.42], plug],
  coffee: (_k: number, plug: V3): V3[] => [[-2.05, F, -0.22], [-1.86, F, -0.16], [-1.8, COFFEE.h + 0.01, -0.16], plug],
  desk: (k: number, plug: V3): V3[] => {
    const o = k * 0.022;
    return [trunk(k, -2.15), trunk(k, DESK.x - 0.65), [0.5 + o, F, -1.17], [0.52 + o, DESK.h + 0.012, -1.24], plug];
  },
  gaming: (k: number, plug: V3): V3[] => {
    const o = k * 0.022;
    return [trunk(k, -2.15), trunk(k, GDESK.x - 0.78), [2.25 + o, F, -1.17], [2.28 + o, GDESK.h + 0.012, -1.24], plug];
  },
  gamingFloor: (k: number, plug: V3): V3[] => [trunk(k, -2.15), trunk(k, 2.25), [2.4, F, 0.1], plug],
};

/* ----------------------------------------------------------------------------
 * Materials, made once and shared
 * ------------------------------------------------------------------------- */

function useMaterials() {
  const mats = useMemo(() => {
    const std = (color: string, roughness = 0.8, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    return {
      oak: std("#A07A55", 0.6),
      walnut: std("#5C4130", 0.62),
      blackMetal: std("#27292D", 0.5, 0.55),
      blackTop: std("#1E2024", 0.55, 0.1),
      white: std("#E9E6DF", 0.7),
      sofa: std("#5F6C78", 0.95),
      cushion: std("#6B7885", 0.95),
      pillow: std("#C9A46A", 0.95),
      chair: std("#2E3136", 0.9),
      gamingSeat: std("#3A2F35", 0.85),
      beanbag: std("#6A6248", 0.95),
      leaf: std("#4D7A47", 0.85),
      leafDark: std("#3B6238", 0.85),
      pot: std("#B9714F", 0.8),
      concrete: std("#8E8A82", 0.95),
      slab: std("#7D7870", 0.95),
      grass: std("#4F6B3F", 1),
      carpet: std("#3D4350", 1),
      rugEdge: std("#6E5242", 1),
      rug: std("#B39A7E", 1),
      paper: std("#F1ECDF", 0.9),
      mug: std("#D9D4CA", 0.45),
      backpack: std("#3F5A79", 0.85),
      collar: std("#4A4D53", 0.6, 0.3),
    };
  }, []);
  useEffect(() => () => Object.values(mats).forEach((m) => m.dispose()), [mats]);
  return mats;
}

type Mats = ReturnType<typeof useMaterials>;

/* ----------------------------------------------------------------------------
 * The house
 * ------------------------------------------------------------------------- */

export function House({ audience, palette }: { audience: Audience; palette: ScenePalette }) {
  const m = useMaterials();
  const teen = audience === "teen";
  return (
    <group>
      <Outside m={m} palette={palette} />
      <Walls />

      {/* Floor: a slab, planks throughout, carpet in the gaming room, a rug in the living room */}
      <mesh position={[(IN.x0 + IN.x1) / 2, -0.06, 0]} material={m.slab} receiveShadow>
        <boxGeometry args={[IN.x1 - IN.x0 + 2 * T, 0.12, IN.z1 - IN.z0 + 2 * T]} />
      </mesh>
      <PlankFloor size={[IN.x1 - IN.x0, IN.z1 - IN.z0]} position={[(IN.x0 + IN.x1) / 2, 0.001, 0]} tone="#6B4A33" boardsAcross={18} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[(PART[1] + IN.x1) / 2, 0.004, 0]} material={m.carpet} receiveShadow>
        <planeGeometry args={[IN.x1 - PART[1] - TP / 2, IN.z1 - IN.z0]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[COFFEE.x, 0.005, 0.32]} material={m.rugEdge} receiveShadow>
        <planeGeometry args={[2.4, 1.8]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[COFFEE.x, 0.006, 0.32]} material={m.rug} receiveShadow>
        <planeGeometry args={[2.22, 1.62]} />
      </mesh>

      {/* Living room */}
      <Sideboard m={m} />
      <TvConsole m={m} />
      <CoffeeTable m={m} />
      <Sofa m={m} />
      <FloorLamp m={m} at={[IN.x0 + 0.28, 0, IN.z0 + 0.3]} />
      <Plant m={m} at={[PART[0] - 0.36, 0, IN.z0 + 0.25]} />
      {/* Things on the coffee table, around whatever device sits on it */}
      <Mug m={m} at={teen ? [-0.92, COFFEE.h, -0.04] : [-1.5, COFFEE.h, -0.02]} />
      <mesh position={teen ? [-1.62, COFFEE.h + 0.012, -0.24] : [-1.2, COFFEE.h + 0.012, -0.24]} rotation={[0, 0.3, 0]} material={m.blackTop}>
        <boxGeometry args={[0.05, 0.022, 0.18]} />
      </mesh>

      {/* Office */}
      <Desk m={m} />
      <Chair m={m} at={[DESK.x, 0, -0.62]} seat={m.chair} back={0.55} />
      {teen ? (
        <>
          <Mic m={m} at={[DESK.x + 0.46, DESK.h, IN.z0 + 0.33]} />
          <Backpack m={m} at={[PART[1] - 0.26, 0, -0.5]} />
        </>
      ) : (
        <>
          <DeskLamp m={m} at={[DESK.x + 0.45, DESK.h, IN.z0 + 0.12]} />
          <Mug m={m} at={[DESK.x + 0.42, DESK.h, IN.z0 + 0.5]} />
          <Notepad m={m} at={[DESK.x - 0.42, DESK.h, IN.z0 + 0.42]} />
        </>
      )}

      {/* Gaming room */}
      <GamingDesk m={m} />
      <Chair m={m} at={[GDESK.x, 0, -0.6]} seat={m.gamingSeat} back={0.78} />
      <mesh position={[3.45, 0.22, 1.0]} scale={[0.42, 0.24, 0.42]} material={m.beanbag} castShadow>
        <sphereGeometry args={[1, 20, 14]} />
      </mesh>
      {/* A power strip under the gaming desk */}
      <mesh position={[GDESK.x + 0.2, 0.02, IN.z0 + 0.12]} material={m.white}>
        <boxGeometry args={[0.36, 0.04, 0.06]} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Outside: lawn, sidewalk, the provider's box, and the line's way in
 * ------------------------------------------------------------------------- */

function Outside({ m, palette }: { m: Mats; palette: ScenePalette }) {
  return (
    <group>
      {/* Lawn, sidewalk and bushes are scenery: they don't count when the camera frames the house. */}
      <group userData={{ noFit: true }}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-4.5, GROUND, 0]} material={m.grass} receiveShadow>
          <planeGeometry args={[2.8, 6.4]} />
        </mesh>
        <mesh position={[-5.1, GROUND + 0.01, 0]} material={m.concrete} receiveShadow>
          <boxGeometry args={[0.9, 0.02, 6.4]} />
        </mesh>
        {(
          [
            [-3.48, 1.35, 0.34],
            [-3.42, 0.9, 0.24],
            [-3.5, -1.5, 0.3],
          ] as V3[]
        ).map(([x, z, r]) => (
          <mesh key={z} position={[x, GROUND + r * 0.7, z]} scale={[1, 0.8, 1]} material={z > 1.2 ? m.leafDark : m.leaf} castShadow>
            <icosahedronGeometry args={[r, 1]} />
          </mesh>
        ))}
      </group>

      {/* The provider's box by the sidewalk */}
      <group position={PEDESTAL} scale={PEDESTAL_SCALE}>
        <UtilityBox live palette={palette} />
      </group>

      {/* A post that holds the line up over the lawn, with a clamp bar */}
      <mesh position={[POST_X, (GROUND + LANE_Y) / 2, ZL]} material={m.collar}>
        <cylinderGeometry args={[0.025, 0.03, LANE_Y - GROUND, 10]} />
      </mesh>
      <mesh position={[POST_X, LANE_Y, ZL]} material={m.collar}>
        <boxGeometry args={[0.05, 0.05, 0.56]} />
      </mesh>

      {/* Where the line goes through the wall: a plate on each face */}
      {[WALL_OUT - 0.012, IN.x0 + 0.012].map((x) => (
        <mesh key={x} position={[x, LANE_Y, ZL]} material={m.collar}>
          <boxGeometry args={[0.024, 0.4, 0.62]} />
        </mesh>
      ))}

      {/* The physical cables behind it: the line to the modem, the modem to the router */}
      <CableTube points={COAX} color={CABLE.coax} radius={0.008} />
      <CableTube points={MODEM_TO_ROUTER} color={CABLE.ethernet} radius={0.007} />
    </group>
  );
}

// From the plate on the inside of the wall to the back of the modem, clear of the lanes.
const COAX = [
  new THREE.Vector3(IN.x0 + 0.025, TOP + 0.025, ZL - 0.3),
  new THREE.Vector3(IN.x0 + 0.05, TOP + 0.025, ZL - 0.37),
  new THREE.Vector3(MODEM[0] - 0.12, TOP + 0.08, MODEM[2]),
];
const MODEM_TO_ROUTER = [
  new THREE.Vector3(MODEM[0] + 0.12, TOP + 0.08, MODEM[2] + 0.02),
  new THREE.Vector3(MODEM[0] + 0.14, TOP + 0.015, ZL - 0.3),
  new THREE.Vector3(ROUTER[0] + 0.05, TOP + 0.05, ZL - 0.26),
];

/* ----------------------------------------------------------------------------
 * Walls
 * ------------------------------------------------------------------------- */

const PAINT = { living: "#DCD2C2", office: "#BCC7B4", gaming: "#5A657B", hall: "#D8D3C8" };

function Walls() {
  const backZ = IN.z0 - T / 2;
  const len = IN.z1 - IN.z0 + 2 * T;
  const partLen = DOOR.z0 - IN.z0;
  return (
    <group>
      {/* Back wall, one painted section per room */}
      <CutawayWall size={[PART[0] - (IN.x0 - T), WALL_H, T]} position={[(IN.x0 - T + PART[0]) / 2, 0, backZ]} outside="back" color={PAINT.living}>
        <PictureFrame at={[-2.35 - (IN.x0 - T + PART[0]) / 2, 1.58, 0]} />
      </CutawayWall>
      <CutawayWall size={[PART[1] - PART[0], WALL_H, T]} position={[(PART[0] + PART[1]) / 2, 0, backZ]} outside="back" color={PAINT.office}>
        <Window at={[DESK.x - (PART[0] + PART[1]) / 2, 1.58, 0]} />
      </CutawayWall>
      <CutawayWall size={[IN.x1 + T - PART[1], WALL_H, T]} position={[(PART[1] + IN.x1 + T) / 2, 0, backZ]} outside="back" color={PAINT.gaming}>
        <Poster at={[GDESK.x - (PART[1] + IN.x1 + T) / 2, 1.82, 0]} />
      </CutawayWall>

      {/* Side and front walls */}
      <CutawayWall size={[len, WALL_H, T]} position={[IN.x0 - T / 2, 0, 0]} rotation={[0, -Math.PI / 2, 0]} color={PAINT.living} />
      <CutawayWall size={[len, WALL_H, T]} position={[IN.x1 + T / 2, 0, 0]} rotation={[0, Math.PI / 2, 0]} color={PAINT.gaming} />
      <CutawayWall size={[IN.x1 - IN.x0 + 2 * T, WALL_H, T]} position={[(IN.x0 + IN.x1) / 2, 0, IN.z1 + T / 2]} color={PAINT.hall} />

      {/* Partitions, each with a doorway at the front and a header over it */}
      {PART.map((x, i) => (
        <group key={x}>
          <CutawayWall
            size={[partLen, WALL_H, TP]}
            position={[x, 0, (IN.z0 + DOOR.z0) / 2]}
            rotation={[0, -Math.PI / 2, 0]}
            color={i === 0 ? PAINT.living : PAINT.office}
            faded={0.2}
          />
          <CutawayWall
            size={[DOOR.z1 - DOOR.z0, WALL_H - 2.05, TP]}
            position={[x, 2.05, (DOOR.z0 + DOOR.z1) / 2]}
            rotation={[0, -Math.PI / 2, 0]}
            color={i === 0 ? PAINT.living : PAINT.office}
            faded={0.2}
          />
        </group>
      ))}
    </group>
  );
}

/** A window on the inside face of a wall whose inside faces +z. Night outside. */
function Window({ at }: { at: V3 }) {
  const w = 0.9;
  const h = 1.0;
  const bar = 0.05;
  return (
    <group position={at}>
      <mesh position={[0, 0, 0.004]}>
        <planeGeometry args={[w, h]} />
        <meshStandardMaterial color="#22304C" emissive="#1B2740" emissiveIntensity={0.7} roughness={0.2} />
      </mesh>
      {(
        [
          [0, h / 2, w + bar, bar],
          [0, -h / 2, w + bar, bar],
          [-w / 2, 0, bar, h],
          [w / 2, 0, bar, h],
          [0, 0, bar * 0.6, h],
        ] as [number, number, number, number][]
      ).map(([x, y, bw, bh], i) => (
        <mesh key={i} position={[x, y, 0.025]}>
          <boxGeometry args={[bw, bh, 0.05]} />
          <meshStandardMaterial color="#EEEBE4" roughness={0.6} />
        </mesh>
      ))}
      {/* Sill */}
      <mesh position={[0, -h / 2 - 0.03, 0.06]}>
        <boxGeometry args={[w + 0.16, 0.035, 0.12]} />
        <meshStandardMaterial color="#EEEBE4" roughness={0.6} />
      </mesh>
    </group>
  );
}

/** A framed print, for the living room. */
function PictureFrame({ at }: { at: V3 }) {
  return (
    <group position={at}>
      <mesh position={[0, 0, 0.012]}>
        <boxGeometry args={[0.42, 0.54, 0.024]} />
        <meshStandardMaterial color="#3B2C22" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.025]}>
        <planeGeometry args={[0.34, 0.46]} />
        <meshStandardMaterial color="#E4D6BE" roughness={0.9} />
      </mesh>
      <mesh position={[0, -0.04, 0.026]}>
        <circleGeometry args={[0.1, 24]} />
        <meshStandardMaterial color="#C0704E" roughness={0.9} />
      </mesh>
    </group>
  );
}

/** A poster in the gaming room. */
function Poster({ at }: { at: V3 }) {
  return (
    <group position={at}>
      <mesh position={[0, 0, 0.008]}>
        <boxGeometry args={[0.56, 0.78, 0.016]} />
        <meshStandardMaterial color="#15161A" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, 0.017]}>
        <planeGeometry args={[0.5, 0.72]} />
        <meshStandardMaterial color="#2C3A57" roughness={0.9} />
      </mesh>
      {(
        [
          [0.14, 0.12, "#D98C4A"],
          [-0.02, 0.1, "#E7C46A"],
          [-0.16, 0.08, "#8EA6C9"],
        ] as [number, number, string][]
      ).map(([y, r, c]) => (
        <mesh key={y} position={[0, y, 0.018]}>
          <circleGeometry args={[r, 3]} />
          <meshStandardMaterial color={c} roughness={0.9} />
        </mesh>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Living room furniture
 * ------------------------------------------------------------------------- */

function Sideboard({ m }: { m: Mats }) {
  const s = SIDEBOARD;
  return (
    <group position={[s.x, 0, s.z]}>
      <mesh position={[0, 0.06 + (s.h - 0.06) / 2, 0]} material={m.oak} castShadow receiveShadow>
        <boxGeometry args={[s.depth, s.h - 0.06, s.width]} />
      </mesh>
      {/* Drawer fronts */}
      {[-0.3, 0.3].map((z) => (
        <mesh key={z} position={[s.depth / 2 + 0.004, 0.33, z]} rotation={[0, Math.PI / 2, 0]} material={m.walnut}>
          <planeGeometry args={[0.52, 0.34]} />
        </mesh>
      ))}
      {(
        [
          [-1, -1],
          [-1, 1],
          [1, -1],
          [1, 1],
        ] as const
      ).map(([a, b]) => (
        <mesh key={`${a}${b}`} position={[a * (s.depth / 2 - 0.04), 0.03, b * (s.width / 2 - 0.04)]} material={m.blackMetal}>
          <boxGeometry args={[0.03, 0.06, 0.03]} />
        </mesh>
      ))}
    </group>
  );
}

function TvConsole({ m }: { m: Mats }) {
  const c = TV_CONSOLE;
  return (
    <group position={[c.x, 0, c.z]}>
      <mesh position={[0, 0.08 + (c.h - 0.08) / 2, 0]} material={m.walnut} castShadow receiveShadow>
        <boxGeometry args={[c.w, c.h - 0.08, c.d]} />
      </mesh>
      {/* Door seams */}
      {[-0.4, 0, 0.4].map((x) => (
        <mesh key={x} position={[x, 0.26, c.d / 2 + 0.002]} material={m.blackTop}>
          <planeGeometry args={[0.008, 0.3]} />
        </mesh>
      ))}
      {[-1, 1].map((a) =>
        [-1, 1].map((b) => (
          <mesh key={`${a}${b}`} position={[a * (c.w / 2 - 0.06), 0.04, b * (c.d / 2 - 0.05)]} material={m.blackMetal}>
            <cylinderGeometry args={[0.015, 0.012, 0.08, 8]} />
          </mesh>
        ))
      )}
      {/* Soundbar in front of the TV */}
      <RoundedBox args={[0.8, 0.06, 0.08]} radius={0.02} position={[0, c.h + 0.03, c.d / 2 - 0.07]} material={m.blackTop} />
    </group>
  );
}

function CoffeeTable({ m }: { m: Mats }) {
  const c = COFFEE;
  return (
    <group position={[c.x, 0, c.z]}>
      <mesh position={[0, c.h - 0.02, 0]} material={m.oak} castShadow receiveShadow>
        <boxGeometry args={[c.w, 0.04, c.d]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (c.w / 2 - 0.06), (c.h - 0.04) / 2, 0]} material={m.walnut} castShadow>
          <boxGeometry args={[0.04, c.h - 0.04, c.d - 0.06]} />
        </mesh>
      ))}
    </group>
  );
}

/** A three-seat sofa facing the TV (toward -z). */
function Sofa({ m }: { m: Mats }) {
  const w = 2.0;
  const d = 0.85;
  return (
    <group position={[SOFA.x, 0, SOFA.z]}>
      <mesh position={[0, 0.17, 0]} material={m.sofa} castShadow receiveShadow>
        <boxGeometry args={[w - 0.3, 0.22, d]} />
      </mesh>
      {[-1, 1].map((s) => (
        <RoundedBox key={s} args={[0.17, 0.58, d]} radius={0.05} smoothness={2} position={[s * (w / 2 - 0.085), 0.35, 0]} material={m.sofa} castShadow />
      ))}
      <RoundedBox args={[w - 0.3, 0.5, 0.2]} radius={0.06} smoothness={2} position={[0, 0.55, d / 2 - 0.1]} material={m.sofa} castShadow />
      {[-1, 0, 1].map((i) => (
        <RoundedBox key={i} args={[0.55, 0.13, 0.62]} radius={0.05} smoothness={2} position={[i * 0.565, 0.345, -0.1]} material={m.cushion} castShadow />
      ))}
      <RoundedBox args={[0.4, 0.36, 0.12]} radius={0.05} smoothness={2} position={[-0.6, 0.57, 0.2]} rotation={[-0.25, 0.2, 0.08]} material={m.pillow} />
      {[-1, 1].map((a) =>
        [-1, 1].map((b) => (
          <mesh key={`${a}${b}`} position={[a * (w / 2 - 0.08), 0.03, b * (d / 2 - 0.08)]} material={m.walnut}>
            <cylinderGeometry args={[0.02, 0.016, 0.06, 8]} />
          </mesh>
        ))
      )}
    </group>
  );
}

/** A floor lamp: a real light, so its shade glows warm. */
function FloorLamp({ m, at }: { m: Mats; at: V3 }) {
  return (
    <group position={at}>
      <mesh position={[0, 0.012, 0]} material={m.blackMetal}>
        <cylinderGeometry args={[0.14, 0.15, 0.024, 24]} />
      </mesh>
      <mesh position={[0, 0.74, 0]} material={m.blackMetal}>
        <cylinderGeometry args={[0.012, 0.012, 1.44, 8]} />
      </mesh>
      <mesh position={[0, 1.5, 0]}>
        <cylinderGeometry args={[0.13, 0.19, 0.28, 24, 1, true]} />
        <meshStandardMaterial color="#F3E3C6" emissive="#FFCF8A" emissiveIntensity={0.85} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
}

function Plant({ m, at }: { m: Mats; at: V3 }) {
  return (
    <group position={at}>
      <mesh position={[0, 0.15, 0]} material={m.pot} castShadow>
        <cylinderGeometry args={[0.14, 0.11, 0.3, 18]} />
      </mesh>
      {(
        [
          [0, 0.5, 0, 0.2, "leaf"],
          [0.08, 0.72, 0.03, 0.15, "leafDark"],
          [-0.07, 0.64, -0.04, 0.14, "leaf"],
        ] as [number, number, number, number, "leaf" | "leafDark"][]
      ).map(([x, y, z, r, k]) => (
        <mesh key={y} position={[x, y, z]} material={m[k]} castShadow>
          <icosahedronGeometry args={[r, 1]} />
        </mesh>
      ))}
    </group>
  );
}

function Mug({ m, at }: { m: Mats; at: V3 }) {
  return (
    <group position={at}>
      <mesh position={[0, 0.045, 0]} material={m.mug}>
        <cylinderGeometry args={[0.04, 0.036, 0.09, 18]} />
      </mesh>
      <mesh position={[0.045, 0.048, 0]} material={m.mug}>
        <torusGeometry args={[0.022, 0.007, 6, 14]} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Office
 * ------------------------------------------------------------------------- */

function Desk({ m }: { m: Mats }) {
  const d = DESK;
  return (
    <group position={[d.x, 0, d.z]}>
      <mesh position={[0, d.h - 0.0175, 0]} material={m.oak} castShadow receiveShadow>
        <boxGeometry args={[d.w, 0.035, d.d]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (d.w / 2 - 0.05), (d.h - 0.035) / 2, 0]} material={m.blackMetal} castShadow>
          <boxGeometry args={[0.04, d.h - 0.035, d.d - 0.06]} />
        </mesh>
      ))}
    </group>
  );
}

/** A desk chair facing -z (toward its desk): star base, gas lift, seat and back. */
function Chair({ m, at, seat, back }: { m: Mats; at: V3; seat: THREE.Material; back: number }) {
  return (
    <group position={at}>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[Math.cos((i / 5) * Math.PI * 2) * 0.14, 0.05, Math.sin((i / 5) * Math.PI * 2) * 0.14]} rotation={[0, -(i / 5) * Math.PI * 2, 0]} material={m.blackMetal}>
          <boxGeometry args={[0.28, 0.03, 0.04]} />
        </mesh>
      ))}
      <mesh position={[0, 0.26, 0]} material={m.blackMetal}>
        <cylinderGeometry args={[0.025, 0.03, 0.4, 10]} />
      </mesh>
      <RoundedBox args={[0.5, 0.08, 0.48]} radius={0.03} smoothness={2} position={[0, 0.48, 0]} material={seat} castShadow />
      <RoundedBox args={[0.46, back, 0.07]} radius={0.03} smoothness={2} position={[0, 0.54 + back / 2, 0.23]} rotation={[0.08, 0, 0]} material={seat} castShadow />
    </group>
  );
}

function DeskLamp({ m, at }: { m: Mats; at: V3 }) {
  return (
    <group position={at}>
      <mesh position={[0, 0.01, 0]} material={m.blackMetal}>
        <cylinderGeometry args={[0.07, 0.075, 0.02, 20]} />
      </mesh>
      <mesh position={[0, 0.2, 0.03]} rotation={[0.2, 0, 0]} material={m.blackMetal}>
        <cylinderGeometry args={[0.008, 0.008, 0.38, 6]} />
      </mesh>
      <mesh position={[0, 0.37, 0.12]} rotation={[0.9, 0, 0]}>
        <coneGeometry args={[0.06, 0.1, 18, 1, true]} />
        <meshStandardMaterial color="#2A2C30" emissive="#FFCF8A" emissiveIntensity={0.25} side={THREE.DoubleSide} roughness={0.6} />
      </mesh>
    </group>
  );
}

function Notepad({ m, at }: { m: Mats; at: V3 }) {
  return (
    <group position={at} rotation={[0, 0.2, 0]}>
      <mesh position={[0, 0.005, 0]} material={m.paper}>
        <boxGeometry args={[0.16, 0.01, 0.22]} />
      </mesh>
      <mesh position={[0.1, 0.008, 0]} rotation={[Math.PI / 2, 0, 0.1]} material={m.blackTop}>
        <cylinderGeometry args={[0.005, 0.005, 0.14, 6]} />
      </mesh>
    </group>
  );
}

/** A streaming mic on a small desk stand. */
function Mic({ m, at }: { m: Mats; at: V3 }) {
  return (
    <group position={at}>
      <mesh position={[0, 0.01, 0]} material={m.blackMetal}>
        <cylinderGeometry args={[0.06, 0.065, 0.02, 18]} />
      </mesh>
      <mesh position={[0, 0.1, 0]} material={m.blackMetal}>
        <cylinderGeometry args={[0.008, 0.008, 0.18, 6]} />
      </mesh>
      <mesh position={[0, 0.23, 0.01]} rotation={[0.3, 0, 0]} material={m.blackTop}>
        <capsuleGeometry args={[0.03, 0.08, 4, 12]} />
      </mesh>
    </group>
  );
}

function Backpack({ m, at }: { m: Mats; at: V3 }) {
  return (
    <group position={at} rotation={[-0.12, -0.5, 0]}>
      <RoundedBox args={[0.3, 0.42, 0.16]} radius={0.06} smoothness={2} position={[0, 0.22, 0]} material={m.backpack} castShadow />
      <RoundedBox args={[0.22, 0.18, 0.06]} radius={0.03} smoothness={2} position={[0, 0.14, 0.09]} material={m.backpack} />
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Gaming room
 * ------------------------------------------------------------------------- */

function GamingDesk({ m }: { m: Mats }) {
  const d = GDESK;
  return (
    <group position={[d.x, 0, d.z]}>
      <mesh position={[0, d.h - 0.0175, 0]} material={m.blackTop} castShadow receiveShadow>
        <boxGeometry args={[d.w, 0.035, d.d]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (d.w / 2 - 0.06), (d.h - 0.035) / 2, 0]} material={m.blackMetal} castShadow>
          <boxGeometry args={[0.05, d.h - 0.035, d.d - 0.08]} />
        </mesh>
      ))}
    </group>
  );
}

/**
 * The gaming monitor. It shows the match while one is on: a dim game with a
 * bar in the match's color, or the danger color while the match lags.
 */
export function Monitor({ lit }: { lit: string | null }) {
  return (
    <group position={MONITOR}>
      <mesh position={[0, 0.008, 0]}>
        <boxGeometry args={[0.24, 0.016, 0.16]} />
        <meshStandardMaterial color="#1E2024" roughness={0.55} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.13, -0.03]}>
        <boxGeometry args={[0.04, 0.24, 0.025]} />
        <meshStandardMaterial color="#1E2024" roughness={0.55} metalness={0.3} />
      </mesh>
      <group position={[0, 0.44, 0]}>
        <RoundedBox args={[0.66, 0.4, 0.03]} radius={0.01} smoothness={2}>
          <meshStandardMaterial color="#141416" roughness={0.4} metalness={0.2} />
        </RoundedBox>
        <mesh position={[0, 0.005, 0.016]}>
          <planeGeometry args={[0.62, 0.35]} />
          <meshBasicMaterial color={lit ? "#1A2440" : "#07080A"} toneMapped={false} />
        </mesh>
        {lit && (
          <>
            {/* Ground and sky of the game, and the match's status bar */}
            <mesh position={[0, -0.08, 0.017]}>
              <planeGeometry args={[0.62, 0.17]} />
              <meshBasicMaterial color="#2C3B2E" toneMapped={false} />
            </mesh>
            <mesh position={[0, 0.15, 0.018]}>
              <planeGeometry args={[0.58, 0.02]} />
              <meshBasicMaterial color={glow(lit, 1.3)} toneMapped={false} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
}
