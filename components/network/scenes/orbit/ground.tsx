"use client";

// The two places on the ground in "Internet from orbit": a house with a dish
// on the roof, and a ground station. Both are drawn far larger than life so
// they can be seen (and tapped) from orbit.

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

/** A house with a dish on the roof. Tapping it sends a signal. */
export function HomeSite({
  kit,
  position,
  palette,
  ready,
  hot,
  reducedMotion,
  onSend,
  onHover,
}: {
  kit: SatKit;
  position: V3;
  palette: ScenePalette;
  /** Nothing is on its way, so a tap will send. */
  ready: boolean;
  hot: boolean;
  reducedMotion: boolean;
  onSend: () => void;
  onHover: (on: boolean) => void;
}) {
  const rot = useMemo(() => standUp(position), [position]);
  return (
    <group position={position} rotation={rot} scale={SITE_SCALE * (hot && ready ? 1.12 : 1)}>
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
        {/* The dish, on a pole through the roof, with its feed on an arm */}
        <mesh geometry={kit.rod} material={kit.dark} position={[0.05, G + 0.19, -0.01]} scale={[0.014, 0.17, 0.014]} />
        <group position={[0.05, G + 0.37, -0.01]} rotation={[0.38, 0, -0.28]}>
          <Dish kit={kit} radius={0.09} depth={0.027} struts={1} feed={kit.accentGlow} />
        </group>
        <GroundRing radius={0.46} color={palette.signal} show={ready} pulse={!hot} reducedMotion={reducedMotion} />
      </group>
      <mesh
        position={[0, 0.22, 0]}
        material={kit.hit}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onSend();
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setCursor(ready);
          onHover(true);
        }}
        onPointerOut={() => {
          setCursor(false);
          onHover(false);
        }}
      >
        <boxGeometry args={[0.8, 0.6, 0.8]} />
      </mesh>
    </group>
  );
}

/** A ground station: a big dish on a pedestal, a control hut and a mast. Tapping it explains what it's for. */
export function GroundSite({
  kit,
  position,
  palette,
  hot,
  picked,
  reducedMotion,
  onPick,
  onHover,
}: {
  kit: SatKit;
  position: V3;
  palette: ScenePalette;
  hot: boolean;
  picked: boolean;
  reducedMotion: boolean;
  onPick: () => void;
  onHover: (on: boolean) => void;
}) {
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
        <GroundRing radius={0.56} color={palette.signal} show={hot || picked} pulse={false} reducedMotion={reducedMotion} />
      </group>
      <mesh
        position={[0.02, 0.26, 0]}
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
        <boxGeometry args={[1.0, 0.7, 0.86]} />
      </mesh>
    </group>
  );
}
