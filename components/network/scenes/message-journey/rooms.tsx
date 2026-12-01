"use client";

// The two places a request can start from in "Where a request goes": a living
// room and a café. Small, cheap furniture: nearly everything is one shared
// box or cylinder, stretched to size, in one of a dozen shared materials.

import { useEffect, useMemo } from "react";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { M, Phone, glow, type V3 } from "../kit";

const NO_TURN: V3 = [0, 0, 0];

function buildParts() {
  return {
    box: new THREE.BoxGeometry(1, 1, 1),
    /** Diameter 1, height 1. */
    cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 24),
    ball: new THREE.SphereGeometry(0.5, 16, 12),
    /** A flat ring of radius 1, for the highlight under a stop. */
    ring: new THREE.RingGeometry(0.93, 1, 56),
    disc: new THREE.CircleGeometry(1, 40),

    wood: new THREE.MeshStandardMaterial({ ...M.wood }),
    paleWood: new THREE.MeshStandardMaterial({ color: "#B38C63", roughness: 0.6, metalness: 0.02 }),
    metal: new THREE.MeshStandardMaterial({ ...M.darkMetal }),
    steel: new THREE.MeshStandardMaterial({ ...M.steel }),
    white: new THREE.MeshStandardMaterial({ ...M.whitePlastic }),
    wall: new THREE.MeshStandardMaterial({ color: "#CDC5B6", roughness: 0.92 }),
    cafeWall: new THREE.MeshStandardMaterial({ color: "#34453F", roughness: 0.9 }),
    fabric: new THREE.MeshStandardMaterial({ color: "#3D4A5C", roughness: 0.92 }),
    cushion: new THREE.MeshStandardMaterial({ color: "#4D5F78", roughness: 0.95 }),
    rug: new THREE.MeshStandardMaterial({ color: "#7B4136", roughness: 1 }),
    rugTrim: new THREE.MeshStandardMaterial({ color: "#CBB99B", roughness: 1 }),
    stone: new THREE.MeshStandardMaterial({ color: "#D8D3CA", roughness: 0.32, metalness: 0.05 }),
    slate: new THREE.MeshStandardMaterial({ color: "#14171A", roughness: 0.9 }),
    chalk: new THREE.MeshStandardMaterial({ color: "#E6E2D8", roughness: 1 }),
    leaf: new THREE.MeshStandardMaterial({ color: "#3F6E47", roughness: 0.9 }),
    pot: new THREE.MeshStandardMaterial({ color: "#B4654B", roughness: 0.8 }),
    bookRed: new THREE.MeshStandardMaterial({ color: "#9A4B3C", roughness: 0.8 }),
    bookBlue: new THREE.MeshStandardMaterial({ color: "#3F5E86", roughness: 0.8 }),
    bookCream: new THREE.MeshStandardMaterial({ color: "#D9CFB8", roughness: 0.8 }),
    /** Daylight in a window: bright, but not a light source. */
    daylight: new THREE.MeshBasicMaterial({ color: "#9FC2E4" }),
    shade: new THREE.MeshStandardMaterial({
      color: "#EADFCB",
      roughness: 0.9,
      emissive: "#FFC98A",
      emissiveIntensity: 0.4,
      side: THREE.DoubleSide,
    }),
    bulb: new THREE.MeshBasicMaterial({ color: glow("#FFD9A0", 1.5), toneMapped: false }),
  };
}

export type RoomParts = ReturnType<typeof buildParts>;

/** The shared shapes and materials both rooms are built from. Made once, thrown away with the scene. */
export function useRoomParts(): RoomParts {
  const parts = useMemo(() => buildParts(), []);
  useEffect(
    () => () => {
      for (const part of Object.values(parts)) part.dispose();
    },
    [parts]
  );
  return parts;
}

/** A box: `p` is its center, `s` its width, height and depth. */
function Box({ k, m, p, s, r = NO_TURN }: { k: RoomParts; m: THREE.Material; p: V3; s: V3; r?: V3 }) {
  return <mesh geometry={k.box} material={m} position={p} scale={s} rotation={r} />;
}

/** An upright cylinder: `p` is its center, `d` its diameter, `h` its height. */
function Cyl({ k, m, p, d, h }: { k: RoomParts; m: THREE.Material; p: V3; d: number; h: number }) {
  return <mesh geometry={k.cyl} material={m} position={p} scale={[d, h, d]} />;
}

/** A round pedestal table. Its top surface is at `top`. */
function RoundTable({ k, top, width, wood }: { k: RoomParts; top: number; width: number; wood: THREE.Material }) {
  return (
    <group>
      <Cyl k={k} m={wood} p={[0, top - 0.02, 0]} d={width} h={0.04} />
      <Cyl k={k} m={k.metal} p={[0, (top - 0.04) / 2, 0]} d={0.07} h={top - 0.04} />
      <Cyl k={k} m={k.metal} p={[0, 0.015, 0]} d={width * 0.55} h={0.03} />
    </group>
  );
}

function Stool({ k, position }: { k: RoomParts; position: V3 }) {
  return (
    <group position={position}>
      <Cyl k={k} m={k.paleWood} p={[0, 0.36, 0]} d={0.34} h={0.05} />
      <Cyl k={k} m={k.metal} p={[0, 0.17, 0]} d={0.045} h={0.34} />
      <Cyl k={k} m={k.metal} p={[0, 0.012, 0]} d={0.3} h={0.024} />
    </group>
  );
}

function Plant({ k, position, size = 1 }: { k: RoomParts; position: V3; size?: number }) {
  return (
    <group position={position} scale={size}>
      <Cyl k={k} m={k.pot} p={[0, 0.2, 0]} d={0.4} h={0.4} />
      <mesh geometry={k.ball} material={k.leaf} position={[0, 0.72, 0]} scale={0.7} />
      <mesh geometry={k.ball} material={k.leaf} position={[0.16, 1.02, 0.04]} scale={0.44} />
    </group>
  );
}

/**
 * The phone, propped in a stand on a small table, tilted back the way you'd
 * read it. Drawn at the phone's stop; the stand's foot sits on the table.
 */
export function PhoneOnStand({ k, cafe, color }: { k: RoomParts; cafe: boolean; color: string }) {
  const top = 0.62;
  return (
    <group>
      <RoundTable k={k} top={top} width={0.84} wood={cafe ? k.wood : k.paleWood} />
      <group position={[0, top, 0]} rotation={[0, 0.3, 0]}>
        {/* Weighted foot, the lip the phone rests on, the plate it leans against, and a leg propping the plate */}
        <Cyl k={k} m={k.steel} p={[0, 0.012, 0]} d={0.36} h={0.024} />
        <Box k={k} m={k.steel} p={[0, 0.042, 0.085]} s={[0.22, 0.036, 0.06]} />
        <Box k={k} m={k.steel} p={[0, 0.297, 0.003]} s={[0.07, 0.38, 0.018]} r={[-0.26, 0, 0]} />
        <Box k={k} m={k.metal} p={[0, 0.145, -0.065]} s={[0.05, 0.28, 0.014]} r={[0.48, 0, 0]} />
        <group position={[0, 0.42, 0]} rotation={[-0.26, 0, 0]}>
          <Phone on color={color} />
        </group>
      </group>
    </group>
  );
}

/** A low cabinet for the home router to sit on. Its top is at 0.5. */
export function MediaConsole({ k }: { k: RoomParts }) {
  return (
    <group>
      <RoundedBox args={[1.3, 0.4, 0.7]} radius={0.03} smoothness={2} position={[0, 0.3, 0]} material={k.wood} />
      {/* Two door fronts with a shadow gap, and four short legs */}
      {[-1, 1].map((s) => (
        <Box key={s} k={k} m={k.paleWood} p={[s * 0.31, 0.3, 0.352]} s={[0.58, 0.32, 0.012]} />
      ))}
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sz]) => (
        <Cyl key={`${sx}${sz}`} k={k} m={k.metal} p={[sx * 0.55, 0.05, sz * 0.27]} d={0.05} h={0.1} />
      ))}
    </group>
  );
}

/** Your living room: two low walls with a window and a shelf, a couch on a rug, and a floor lamp. */
export function LivingRoom({ k }: { k: RoomParts }) {
  return (
    <group>
      {/* Walls on the two far sides only, kept low so nothing hides behind them */}
      <Box k={k} m={k.wall} p={[-6.1, 0.75, -2.66]} s={[5.72, 1.5, 0.1]} />
      <Box k={k} m={k.wall} p={[-8.96, 0.75, 0]} s={[0.1, 1.5, 5.22]} />
      <Box k={k} m={k.white} p={[-6.1, 0.06, -2.6]} s={[5.6, 0.12, 0.03]} />

      {/* Window */}
      <Box k={k} m={k.white} p={[-7.3, 1.03, -2.6]} s={[1.3, 0.76, 0.04]} />
      <Box k={k} m={k.daylight} p={[-7.3, 1.03, -2.578]} s={[1.18, 0.64, 0.01]} />
      <Box k={k} m={k.white} p={[-7.3, 1.03, -2.57]} s={[0.03, 0.64, 0.012]} />
      <Box k={k} m={k.white} p={[-7.3, 1.03, -2.57]} s={[1.18, 0.03, 0.012]} />

      {/* Shelf with a few books and a plant */}
      <Box k={k} m={k.wood} p={[-5.0, 1.0, -2.49]} s={[1.3, 0.05, 0.24]} />
      <Box k={k} m={k.bookRed} p={[-5.5, 1.155, -2.49]} s={[0.07, 0.26, 0.18]} />
      <Box k={k} m={k.bookCream} p={[-5.42, 1.14, -2.49]} s={[0.06, 0.23, 0.17]} />
      <Box k={k} m={k.bookBlue} p={[-5.34, 1.16, -2.49]} s={[0.08, 0.27, 0.18]} />
      <Box k={k} m={k.bookCream} p={[-5.2, 1.13, -2.49]} s={[0.06, 0.24, 0.17]} r={[0, 0, -0.32]} />
      <group position={[-4.6, 1.025, -2.49]} scale={0.32}>
        <Plant k={k} position={[0, 0, 0]} />
      </group>

      {/* Couch: base, back, two arms, two seat cushions */}
      <group position={[-7.4, 0, -1.65]}>
        <RoundedBox args={[2.6, 0.3, 0.95]} radius={0.08} smoothness={2} position={[0, 0.2, 0]} material={k.fabric} />
        <RoundedBox args={[2.6, 0.62, 0.26]} radius={0.1} smoothness={2} position={[0, 0.6, -0.36]} material={k.fabric} />
        {[-1, 1].map((s) => (
          <RoundedBox key={s} args={[0.26, 0.5, 0.95]} radius={0.1} smoothness={2} position={[s * 1.28, 0.4, 0]} material={k.fabric} />
        ))}
        {[-1, 1].map((s) => (
          <RoundedBox key={s} args={[1.02, 0.16, 0.66]} radius={0.06} smoothness={2} position={[s * 0.53, 0.42, 0.1]} material={k.cushion} />
        ))}
      </group>

      {/* Rug with a pale border */}
      <Box k={k} m={k.rug} p={[-7.0, 0.012, 0.4]} s={[3.4, 0.02, 2.4]} />
      <Box k={k} m={k.rugTrim} p={[-7.0, 0.016, 0.4]} s={[3.04, 0.02, 2.04]} />
      <Box k={k} m={k.rug} p={[-7.0, 0.02, 0.4]} s={[2.76, 0.02, 1.76]} />

      {/* Floor lamp */}
      <group position={[-8.4, 0, 1.25]}>
        <Cyl k={k} m={k.metal} p={[0, 0.015, 0]} d={0.36} h={0.03} />
        <Cyl k={k} m={k.metal} p={[0, 0.7, 0]} d={0.035} h={1.36} />
        <mesh position={[0, 1.46, 0]} material={k.shade}>
          <cylinderGeometry args={[0.15, 0.26, 0.3, 24, 1, true]} />
        </mesh>
        <mesh geometry={k.ball} material={k.bulb} position={[0, 1.4, 0]} scale={0.1} />
      </group>
    </group>
  );
}

/** A café table with a cup on a saucer and a stool or two. */
function CafeTable({ k, position, stools }: { k: RoomParts; position: V3; stools: V3[] }) {
  return (
    <group position={position}>
      <RoundTable k={k} top={0.57} width={0.9} wood={k.wood} />
      <Cyl k={k} m={k.white} p={[0.15, 0.578, 0.1]} d={0.22} h={0.016} />
      <Cyl k={k} m={k.white} p={[0.15, 0.64, 0.1]} d={0.13} h={0.11} />
      {stools.map((s, i) => (
        <Stool key={i} k={k} position={s} />
      ))}
    </group>
  );
}

/** The menu's chalk lines: where each one starts, how high it sits and how long it is. */
const MENU_LINES: [number, number, number][] = [
  [-5.42, 1.14, 0.52],
  [-5.42, 1.02, 0.66],
  [-5.42, 0.9, 0.44],
  [-5.42, 0.78, 0.58],
];

/**
 * The café: a counter with an espresso machine (the Wi-Fi router sits on the
 * counter, drawn by the scene), stools, a menu board, tables and a plant.
 * `accent` is the sponsor's color, used for one stripe on the menu.
 */
export function Cafe({ k, accent }: { k: RoomParts; accent: string }) {
  return (
    <group>
      <Box k={k} m={k.cafeWall} p={[-6.1, 0.8, -2.66]} s={[5.72, 1.6, 0.1]} />
      <Box k={k} m={k.cafeWall} p={[-8.96, 0.8, 1.1]} s={[0.1, 1.6, 7.42]} />

      {/* Counter with a stone top. The top surface is at 0.51. */}
      <Box k={k} m={k.wood} p={[-4.6, 0.23, 0]} s={[2.4, 0.46, 1.0]} />
      <Box k={k} m={k.paleWood} p={[-4.6, 0.04, 0.502]} s={[2.4, 0.08, 0.01]} />
      <RoundedBox args={[2.52, 0.05, 1.12]} radius={0.02} smoothness={2} position={[-4.6, 0.485, 0]} material={k.stone} />

      {/* Espresso machine: body, cup shelf, the overhang the two group heads hang from, drip tray and a cup */}
      <Box k={k} m={k.steel} p={[-5.5, 0.68, -0.12]} s={[0.46, 0.34, 0.4]} />
      <Box k={k} m={k.metal} p={[-5.5, 0.86, -0.07]} s={[0.48, 0.02, 0.52]} />
      <Box k={k} m={k.steel} p={[-5.5, 0.755, 0.12]} s={[0.46, 0.19, 0.12]} />
      <Cyl k={k} m={k.metal} p={[-5.6, 0.63, 0.12]} d={0.07} h={0.06} />
      <Cyl k={k} m={k.metal} p={[-5.4, 0.63, 0.12]} d={0.07} h={0.06} />
      <Box k={k} m={k.metal} p={[-5.5, 0.525, 0.13]} s={[0.44, 0.03, 0.14]} />
      <Cyl k={k} m={k.white} p={[-5.4, 0.572, 0.13]} d={0.07} h={0.064} />
      {/* Card reader by the till end of the counter */}
      <Box k={k} m={k.metal} p={[-3.72, 0.535, 0.28]} s={[0.14, 0.05, 0.2]} r={[-0.2, 0, 0]} />

      <Stool k={k} position={[-5.25, 0, 0.98]} />
      <Stool k={k} position={[-3.95, 0, 0.98]} />

      {/* Menu board: wooden frame, slate, a heading stripe and chalked lines with prices */}
      <Box k={k} m={k.wood} p={[-4.6, 1.0, -2.6]} s={[2.0, 0.96, 0.05]} />
      <Box k={k} m={k.slate} p={[-4.6, 1.0, -2.572]} s={[1.86, 0.82, 0.02]} />
      <mesh geometry={k.box} position={[-5.1, 1.29, -2.558]} scale={[0.64, 0.06, 0.01]}>
        <meshStandardMaterial color={accent} roughness={0.85} />
      </mesh>
      {MENU_LINES.map(([x, y, len]) => (
        <group key={y}>
          <Box k={k} m={k.chalk} p={[x + len / 2, y, -2.558]} s={[len, 0.032, 0.01]} />
          <Box k={k} m={k.chalk} p={[-3.92, y, -2.558]} s={[0.16, 0.032, 0.01]} />
        </group>
      ))}

      <CafeTable k={k} position={[-7.7, 0, 2.3]} stools={[[0.72, 0, 0.1]]} />
      <CafeTable
        k={k}
        position={[-6.7, 0, 3.9]}
        stools={[
          [-0.72, 0, 0],
          [0.3, 0, -0.68],
        ]}
      />
      <CafeTable k={k} position={[-3.9, 0, 4.1]} stools={[[-0.7, 0, 0.15]]} />

      <Plant k={k} position={[-8.4, 0, -2.05]} />
    </group>
  );
}
