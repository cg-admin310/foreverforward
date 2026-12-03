"use client";

// The places on the ground (and sea) in "Internet from orbit": a farmhouse
// with a dish on the roof, a ship, a TV channel's broadcast center, and a
// ground station. All are drawn far larger than life so they can be seen
// (and tapped) from orbit.

import { useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { M, glow, type V3 } from "../kit";
import type { ScenePalette } from "../theme";
import { Dish, setCursor, type SatKit } from "./satellites";

const UP = new THREE.Vector3(0, 1, 0);
const SITE_SCALE = 0.62;
/** Height of the lawn or the concrete pad everything stands on. */
const G = 0.03;
/** A lit window, warm enough to read as someone being home. */
const WINDOW = glow("#FFD08A", 1.25);

/** Rotation that stands an object up on the globe's surface at a point. */
function standUp(p: V3): THREE.Euler {
  const q = new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(p[0], p[1], p[2]).normalize());
  return new THREE.Euler().setFromQuaternion(q);
}

/** A ring on the ground. Pulses outward when `pulse` is set and motion is allowed. */
function GroundRing({
  radius,
  color,
  show,
  pulse,
  reducedMotion,
}: {
  radius: number;
  color: string;
  show: boolean;
  pulse: boolean;
  reducedMotion: boolean;
}) {
  const ring = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const m = ring.current;
    if (!m) return;
    const mat = m.material as THREE.MeshBasicMaterial;
    if (!pulse || reducedMotion) {
      m.scale.setScalar(1);
      mat.opacity = 0.9;
      return;
    }
    const p = (clock.getElapsedTime() * 0.7) % 1;
    m.scale.setScalar(1 + p * 0.5);
    mat.opacity = 0.9 * (1 - p);
  });
  return (
    <group position={[0, G + 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]} visible={show}>
      {/* A steady thin ring, and a second one that travels outward */}
      <mesh>
        <ringGeometry args={[radius - 0.012, radius, 48]} />
        <meshBasicMaterial color={glow(color, 1.6)} transparent opacity={0.7} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh ref={ring}>
        <ringGeometry args={[radius - 0.03, radius, 48]} />
        <meshBasicMaterial color={glow(color, 2.2)} transparent opacity={0.9} toneMapped={false} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** What every place on the globe takes: where it is, whether it's the one picked, and what a tap does. */
export interface SiteProps {
  kit: SatKit;
  position: V3;
  palette: ScenePalette;
  /** The customer being served now (or the open card, for the ground station). */
  picked: boolean;
  hot: boolean;
  /** The ring's color: the signal color, or ok and danger once a test has answered. */
  tone?: string;
  /** Pulse the ring outward (a signal is on its way). */
  pulse?: boolean;
  reducedMotion: boolean;
  onPick: () => void;
  onHover: (on: boolean) => void;
}

/** The invisible box that takes taps and hovers for a site. */
function SiteTarget({ kit, size, y, onPick, onHover }: { kit: SatKit; size: V3; y: number; onPick: () => void; onHover: (on: boolean) => void }) {
  return (
    <mesh
      position={[0, y, 0]}
      material={kit.hit}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        onPick();
      }}
      onPointerOver={(e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        setCursor(true);
        onHover(true);
      }}
      onPointerOut={() => {
        setCursor(false);
        onHover(false);
      }}
    >
      <boxGeometry args={size} />
    </mesh>
  );
}

/** A farmhouse with a dish on the roof. Tapping it picks the farm family. */
export function HomeSite({ kit, position, palette, picked, hot, tone, pulse = false, reducedMotion, onPick, onHover }: SiteProps) {
  const rot = useMemo(() => standUp(position), [position]);
  return (
    <group position={position} rotation={rot} scale={SITE_SCALE * (hot ? 1.12 : 1)}>
      <group position={[0, -0.02, 0]}>
        {/* Lawn */}
        <mesh position={[0, G / 2 - 0.01, 0]}>
          <cylinderGeometry args={[0.36, 0.38, G + 0.02, 32]} />
          <meshStandardMaterial color="#4E6B43" roughness={0.95} />
        </mesh>
        {/* Walls, a pitched roof and a chimney */}
        <mesh position={[-0.02, G + 0.075, 0]}>
          <boxGeometry args={[0.26, 0.15, 0.2]} />
          <meshStandardMaterial color="#E6DFD1" roughness={0.8} />
        </mesh>
        <mesh position={[-0.02, G + 0.201, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[1, 1, 0.6]}>
          <cylinderGeometry args={[0.17, 0.17, 0.25, 3]} />
          <meshStandardMaterial color="#7C4A39" roughness={0.75} flatShading />
        </mesh>
        <mesh position={[-0.1, G + 0.245, -0.04]}>
          <boxGeometry args={[0.035, 0.08, 0.035]} />
          <meshStandardMaterial color="#8A5A48" roughness={0.85} />
        </mesh>
        {/* Front door and a lit window */}
        <mesh position={[-0.075, G + 0.0425, 0.1006]}>
          <planeGeometry args={[0.046, 0.085]} />
          <meshStandardMaterial {...M.wood} />
        </mesh>
        <mesh position={[0.035, G + 0.085, 0.1006]}>
          <planeGeometry args={[0.075, 0.05]} />
          <meshBasicMaterial color={WINDOW} toneMapped={false} />
        </mesh>
        {/* A red barn and a silo beside the house, so it reads as a farm */}
        <mesh position={[0.22, G + 0.055, -0.14]}>
          <boxGeometry args={[0.12, 0.11, 0.14]} />
          <meshStandardMaterial color="#8E2F25" roughness={0.85} />
        </mesh>
        <mesh position={[0.22, G + 0.13, -0.14]} rotation={[0, Math.PI / 2, Math.PI / 2]} scale={[1, 1, 0.7]}>
          <cylinderGeometry args={[0.075, 0.075, 0.14, 3]} />
          <meshStandardMaterial color="#5C2A22" roughness={0.8} flatShading />
        </mesh>
        <mesh position={[0.26, G + 0.1, 0.1]}>
          <cylinderGeometry args={[0.04, 0.04, 0.2, 16]} />
          <meshStandardMaterial {...M.aluminum} />
        </mesh>
        {/* The dish, on a pole through the roof, with its feed on an arm */}
        <mesh geometry={kit.rod} material={kit.dark} position={[0.05, G + 0.19, -0.01]} scale={[0.014, 0.17, 0.014]} />
        <group position={[0.05, G + 0.37, -0.01]} rotation={[0.38, 0, -0.28]}>
          <Dish kit={kit} radius={0.09} depth={0.027} struts={1} feed={kit.accentGlow} />
        </group>
        <GroundRing radius={0.46} color={tone ?? palette.signal} show={picked || hot} pulse={pulse} reducedMotion={reducedMotion} />
      </group>
      <SiteTarget kit={kit} size={[0.8, 0.6, 0.8]} y={0.22} onPick={onPick} onHover={onHover} />
    </group>
  );
}

/** A cargo ship on open water, with a satellite dome on its bridge. Tapping it picks the ship. */
export function ShipSite({ kit, position, palette, picked, hot, tone, pulse = false, reducedMotion, onPick, onHover }: SiteProps) {
  const rot = useMemo(() => standUp(position), [position]);
  return (
    <group position={position} rotation={rot} scale={SITE_SCALE * (hot ? 1.12 : 1)}>
      <group position={[0, -0.01, 0]} rotation={[0, 0.5, 0]}>
        {/* Hull: dark above the waterline, red below, with a pointed bow */}
        <mesh position={[0, 0.03, 0]}>
          <boxGeometry args={[0.5, 0.06, 0.14]} />
          <meshStandardMaterial color="#2A3442" roughness={0.6} />
        </mesh>
        <mesh position={[0, 0.006, 0]}>
          <boxGeometry args={[0.5, 0.014, 0.142]} />
          <meshStandardMaterial color="#9C3328" roughness={0.7} />
        </mesh>
        <mesh position={[0.29, 0.03, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[0.29, 1, 0.66]}>
          <cylinderGeometry args={[0, 0.15, 0.08, 4, 1, false, Math.PI / 4]} />
          <meshStandardMaterial color="#2A3442" roughness={0.6} flatShading />
        </mesh>
        {/* Containers stacked on deck */}
        {[
          ["#C9572E", 0.16],
          ["#2F6FD6", 0.06],
          ["#D6A03C", -0.04],
        ].map(([color, x]) => (
          <mesh key={String(x)} position={[Number(x), 0.085, 0]}>
            <boxGeometry args={[0.09, 0.05, 0.11]} />
            <meshStandardMaterial color={String(color)} roughness={0.75} />
          </mesh>
        ))}
        {/* Bridge at the back, with lit windows, a mast and the satellite dome */}
        <mesh position={[-0.18, 0.11, 0]}>
          <boxGeometry args={[0.09, 0.1, 0.12]} />
          <meshStandardMaterial color="#E9ECEF" roughness={0.6} />
        </mesh>
        <mesh position={[-0.1345, 0.135, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[0.1, 0.02]} />
          <meshBasicMaterial color={WINDOW} toneMapped={false} />
        </mesh>
        <mesh geometry={kit.rod} material={kit.bus} position={[-0.2, 0.16, 0]} scale={[0.008, 0.12, 0.008]} />
        <mesh position={[-0.2, 0.3, 0]} material={kit.white}>
          <sphereGeometry args={[0.035, 16, 12]} />
        </mesh>
        <mesh geometry={kit.sphere} material={kit.accentGlow} position={[-0.2, 0.34, 0]} scale={0.008} />
      </group>
      {/* A ring on the water around the picked ship */}
      <GroundRing radius={0.42} color={tone ?? palette.signal} show={picked || hot} pulse={pulse} reducedMotion={reducedMotion} />
      <SiteTarget kit={kit} size={[0.8, 0.55, 0.8]} y={0.18} onPick={onPick} onHover={onHover} />
    </group>
  );
}

/** A TV channel's broadcast center: a studio, a tall mast and an uplink dish aimed at the sky. Tapping it picks the channel. */
export function StudioSite({ kit, position, palette, picked, hot, tone, pulse = false, reducedMotion, onPick, onHover }: SiteProps) {
  const rot = useMemo(() => standUp(position), [position]);
  return (
    <group position={position} rotation={rot} scale={SITE_SCALE * (hot ? 1.1 : 1)}>
      <group position={[0, -0.02, 0]}>
        <mesh position={[0, G / 2 - 0.01, 0]}>
          <cylinderGeometry args={[0.4, 0.42, G + 0.02, 32]} />
          <meshStandardMaterial color="#6E737C" roughness={0.9} />
        </mesh>
        {/* Studio building with a band in the sponsor's color and a row of lit windows */}
        <mesh position={[-0.12, G + 0.07, 0.04]}>
          <boxGeometry args={[0.26, 0.14, 0.18]} />
          <meshStandardMaterial color="#D8DBE0" roughness={0.7} />
        </mesh>
        <mesh position={[-0.12, G + 0.12, 0.04]} material={kit.accentPaint}>
          <boxGeometry args={[0.262, 0.02, 0.182]} />
        </mesh>
        <mesh position={[-0.12, G + 0.07, 0.1306]}>
          <planeGeometry args={[0.2, 0.03]} />
          <meshBasicMaterial color={WINDOW} toneMapped={false} />
        </mesh>
        {/* Broadcast mast with cross-arms and a warning light */}
        <mesh geometry={kit.rod} material={kit.bus} position={[-0.26, G, -0.1]} scale={[0.014, 0.5, 0.014]} />
        {[0.2, 0.32, 0.44].map((y) => (
          <mesh key={y} position={[-0.26, G + y, -0.1]} material={kit.bus}>
            <boxGeometry args={[0.08, 0.008, 0.008]} />
          </mesh>
        ))}
        <mesh geometry={kit.sphere} material={kit.beacon} position={[-0.26, G + 0.51, -0.1]} scale={0.014} />
        {/* Uplink dish, tilted toward the sky */}
        <mesh position={[0.17, G + 0.07, -0.02]} material={kit.dark}>
          <cylinderGeometry args={[0.03, 0.045, 0.14, 12]} />
        </mesh>
        <group position={[0.17, G + 0.17, -0.02]} rotation={[0.3, 0, -0.2]}>
          <Dish kit={kit} radius={0.15} depth={0.045} struts={3} feed={kit.accentGlow} />
        </group>
        <GroundRing radius={0.5} color={tone ?? palette.signal} show={picked || hot} pulse={pulse} reducedMotion={reducedMotion} />
      </group>
      <SiteTarget kit={kit} size={[0.9, 0.7, 0.8]} y={0.26} onPick={onPick} onHover={onHover} />
    </group>
  );
}

/** A ground station: a big dish on a pedestal, a control hut and a mast. Tapping it explains what it's for. */
export function GroundSite({ kit, position, palette, hot, picked, tone, pulse = false, reducedMotion, onPick, onHover }: SiteProps) {
  const rot = useMemo(() => standUp(position), [position]);
  return (
    <group position={position} rotation={rot} scale={SITE_SCALE * (hot ? 1.1 : 1)}>
      <group position={[0, -0.02, 0]}>
        {/* Concrete pad */}
        <mesh position={[0, G / 2 - 0.01, 0]}>
          <cylinderGeometry args={[0.46, 0.48, G + 0.02, 36]} />
          <meshStandardMaterial color="#7F848D" roughness={0.9} />
        </mesh>
        {/* Pedestal, the yoke that tilts the dish, and the dish itself */}
        <mesh position={[0, G + 0.1, 0]} material={kit.dark}>
          <cylinderGeometry args={[0.04, 0.062, 0.2, 14]} />
        </mesh>
        <mesh position={[0, G + 0.215, 0]} material={kit.bus}>
          <boxGeometry args={[0.13, 0.05, 0.07]} />
        </mesh>
        <group position={[0, G + 0.275, 0]} rotation={[0.42, 0, 0.18]}>
          <Dish kit={kit} radius={0.23} depth={0.07} struts={4} feed={kit.accentGlow} />
        </group>
        {/* Control hut: flat roof, door, lit window, a stripe in the sponsor's color and an air conditioner */}
        <mesh position={[0.28, G + 0.06, 0.06]}>
          <boxGeometry args={[0.2, 0.12, 0.16]} />
          <meshStandardMaterial color="#D8DBE0" roughness={0.7} />
        </mesh>
        <mesh position={[0.28, G + 0.127, 0.06]} material={kit.dark}>
          <boxGeometry args={[0.22, 0.014, 0.18]} />
        </mesh>
        <mesh position={[0.28, G + 0.104, 0.06]} material={kit.accentPaint}>
          <boxGeometry args={[0.203, 0.012, 0.163]} />
        </mesh>
        <mesh position={[0.235, G + 0.04, 0.1406]}>
          <planeGeometry args={[0.04, 0.078]} />
          <meshStandardMaterial {...M.darkMetal} />
        </mesh>
        <mesh position={[0.32, G + 0.065, 0.1406]}>
          <planeGeometry args={[0.055, 0.034]} />
          <meshBasicMaterial color={WINDOW} toneMapped={false} />
        </mesh>
        <mesh position={[0.4, G + 0.028, 0.06]} material={kit.bus}>
          <boxGeometry args={[0.04, 0.05, 0.07]} />
        </mesh>
        {/* Cable duct from the dish to the hut */}
        <mesh position={[0.12, G + 0.006, 0.05]} material={kit.dark}>
          <boxGeometry args={[0.22, 0.012, 0.024]} />
        </mesh>
        {/* Mast with a cross-arm and a warning light on top */}
        <mesh geometry={kit.rod} material={kit.bus} position={[-0.3, G, -0.1]} scale={[0.012, 0.44, 0.012]} />
        <mesh position={[-0.3, G + 0.35, -0.1]} material={kit.bus}>
          <boxGeometry args={[0.1, 0.008, 0.008]} />
        </mesh>
        <mesh geometry={kit.sphere} material={kit.beacon} position={[-0.3, G + 0.45, -0.1]} scale={0.013} />
        <GroundRing radius={0.56} color={tone ?? palette.signal} show={hot || picked || pulse} pulse={pulse} reducedMotion={reducedMotion} />
      </group>
      <SiteTarget kit={kit} size={[1.0, 0.7, 0.86]} y={0.26} onPick={onPick} onHover={onHover} />
    </group>
  );
}
