"use client";

// The gear in the LAN party: gaming rigs (monitor showing the lobby, a tower
// with a glass side and RGB fans, a backlit keyboard on a lit desk mat), the
// eight-port switch with blinking link lights, the router, and the guest
// Wi-Fi stand that broadcasts in its network's colour.
//
// Parts every rig shares use one geometry and one material each; only the
// screen and the RGB colour differ per rig.

import { useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { HomeRouter, Led, M, Person, Phone, glow, type V3 } from "../kit";
import type { ScenePalette } from "../theme";
import type { NodeId } from "./model";
import { AP_Y, GUEST, MON_X, MON_Y, MON_Z, PHONE, RT, RT_SCALE, STAND, SW, SW_SIZE, TOP, TOWER, portAt, type Place } from "./layout";

/** A drag to turn the camera isn't a tap. */
export const isTap = (e: ThreeEvent<MouseEvent>) => e.delta <= 6;

/* ----------------------------------------------------------------------------
 * Shared parts
 * ------------------------------------------------------------------------- */

/** A place's transform times a local one. */
export function at(place: Place | null, local: V3, rot: V3 = [0, 0, 0], order: THREE.EulerOrder = "XYZ"): THREE.Matrix4 {
  const l = new THREE.Matrix4().compose(
    new THREE.Vector3(...local),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rot[0], rot[1], rot[2], order)),
    new THREE.Vector3(1, 1, 1)
  );
  if (!place) return l;
  const p = new THREE.Matrix4().makeRotationY(place.ry).setPosition(place.pos[0], place.pos[1], place.pos[2]);
  return p.multiply(l);
}

/** Many copies of one part in a single draw call. */
export function Parts({ matrices, geometry, material }: { matrices: THREE.Matrix4[]; geometry: THREE.BufferGeometry; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    matrices.forEach((mx, i) => m.setMatrixAt(i, mx));
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
    m.computeBoundingBox();
  }, [matrices]);
  return <instancedMesh key={matrices.length} ref={ref} args={[geometry, material, matrices.length]} />;
}

const FLAT: V3 = [-Math.PI / 2, 0, 0];

/** A geometry moved into place, for merging. */
function placed(g: THREE.BufferGeometry, local: V3, rot: V3 = [0, 0, 0]): THREE.BufferGeometry {
  return g.applyMatrix4(at(null, local, rot));
}

const G = {
  screen: new THREE.PlaneGeometry(0.72, 0.4),
  spill: new THREE.PlaneGeometry(1.05, 0.6),
  keys: new THREE.PlaneGeometry(0.43, 0.125),
  /** Everything on a rig lit in RGB, as one mesh: three fans, the cooler, the graphics card's strip, the desk mat's edge. */
  rgb: mergeGeometries([
    ...[0.145, 0, -0.145].map((y) => placed(new THREE.RingGeometry(0.04, 0.056, 24), [TOWER[0] + 0.12, TOWER[1] + y, TOWER[2] + 0.113])),
    placed(new THREE.RingGeometry(0.032, 0.047, 24), [TOWER[0] - 0.07, TOWER[1] + 0.11, TOWER[2] + 0.113]),
    placed(new THREE.PlaneGeometry(0.22, 0.012), [TOWER[0] - 0.05, TOWER[1] - 0.07, TOWER[2] + 0.152]),
    placed(new THREE.PlaneGeometry(0.84, 0.34), [0, TOP + 0.002, 0.14], FLAT),
  ]),
  port: new THREE.BoxGeometry(0.064, 0.048, 0.014),
  portLed: new THREE.BoxGeometry(0.018, 0.011, 0.006),
  boot: new THREE.BoxGeometry(0.054, 0.04, 0.05),
  wave: new THREE.RingGeometry(0.94, 1, 48),
  dot: new THREE.SphereGeometry(0.022, 8, 6),
};

const MAT = {
  black: new THREE.MeshStandardMaterial(M.blackPlastic),
  gloss: new THREE.MeshStandardMaterial(M.gloss),
  dark: new THREE.MeshStandardMaterial(M.darkMetal),
  steel: new THREE.MeshStandardMaterial(M.steel),
  white: new THREE.MeshStandardMaterial(M.whitePlastic),
  inside: new THREE.MeshStandardMaterial({ color: "#0C0E14", roughness: 0.85 }),
  glass: new THREE.MeshStandardMaterial({ color: "#B4C8EE", roughness: 0.05, metalness: 0.4, transparent: true, opacity: 0.16, depthWrite: false }),
  deskMat: new THREE.MeshStandardMaterial({ color: "#111318", roughness: 0.9 }),
  switchBody: new THREE.MeshStandardMaterial({ color: "#3B414C", metalness: 0.6, roughness: 0.42 }),
  portHole: new THREE.MeshStandardMaterial({ color: "#050506", roughness: 0.9 }),
};

/** RGB that slowly cycles, one material per rig (and one for the tables), all set in one place each frame. */
export function useRgb(count: number, keys: THREE.Texture) {
  const sets = useMemo(() => {
    const strips = Array.from({ length: count }, () => new THREE.MeshBasicMaterial({ toneMapped: false }));
    const boards = Array.from({ length: count }, () => new THREE.MeshBasicMaterial({ toneMapped: false, map: keys }));
    return { strips, boards };
  }, [count, keys]);
  useLayoutEffect(
    () => () => {
      sets.strips.forEach((m) => m.dispose());
      sets.boards.forEach((m) => m.dispose());
    },
    [sets]
  );
  // Start colored; RgbCycle (inside the canvas) animates them.
  useLayoutEffect(() => paintRgb(sets, 0), [sets]);
  return sets;
}

type RgbSets = { strips: THREE.MeshBasicMaterial[]; boards: THREE.MeshBasicMaterial[] };

function paintRgb(sets: RgbSets, t: number) {
  sets.strips.forEach((m, i) => {
    m.color.setHSL((t * 0.045 + i * 0.19) % 1, 0.9, 0.55).multiplyScalar(1.9);
    sets.boards[i].color.copy(m.color).multiplyScalar(0.7);
  });
}

/** Cycles the RGB colors. Must sit inside the 3D canvas (useFrame), unlike useRgb. */
export function RgbCycle({ sets, reducedMotion }: { sets: RgbSets; reducedMotion: boolean }) {
  useFrame(({ clock }) => paintRgb(sets, reducedMotion ? 0 : clock.getElapsedTime()));
  return null;
}

/* ----------------------------------------------------------------------------
 * Gaming rigs
 * ------------------------------------------------------------------------- */

/** The parts of a rig that never change, in rig space, each drawn once for all five rigs. */
const SHELL: { geometry: THREE.BufferGeometry; material: THREE.Material; local: V3; rot?: V3; order?: THREE.EulerOrder }[] = [
  // Monitor: stand, neck, the bulge at its back, the bezel.
  { geometry: new THREE.BoxGeometry(0.3, 0.012, 0.16), material: MAT.dark, local: [MON_X, TOP + 0.006, MON_Z + 0.01] },
  { geometry: new THREE.BoxGeometry(0.05, 0.24, 0.03), material: MAT.dark, local: [MON_X, TOP + 0.13, MON_Z - 0.035] },
  { geometry: new THREE.BoxGeometry(0.36, 0.22, 0.05), material: MAT.black, local: [MON_X, MON_Y, MON_Z - 0.035] },
  { geometry: new RoundedBoxGeometry(0.76, 0.44, 0.035, 2, 0.012), material: MAT.gloss, local: [MON_X, MON_Y, MON_Z] },
  // Tower, turned so its glass side faces the room: the case, its dark inside, the graphics card, the glass.
  { geometry: new RoundedBoxGeometry(0.4, 0.49, 0.22, 2, 0.015), material: MAT.gloss, local: TOWER },
  { geometry: new THREE.PlaneGeometry(0.37, 0.46), material: MAT.inside, local: [TOWER[0], TOWER[1], TOWER[2] + 0.111] },
  { geometry: new THREE.BoxGeometry(0.25, 0.05, 0.04), material: MAT.dark, local: [TOWER[0] - 0.05, TOWER[1] - 0.085, TOWER[2] + 0.131] },
  { geometry: new THREE.PlaneGeometry(0.38, 0.47), material: MAT.glass, local: [TOWER[0], TOWER[1], TOWER[2] + 0.156] },
  // Desk mat, keyboard, mouse, and a headset lying on the table.
  { geometry: new THREE.PlaneGeometry(0.82, 0.32), material: MAT.deskMat, local: [0, TOP + 0.003, 0.14], rot: FLAT },
  { geometry: new RoundedBoxGeometry(0.46, 0.02, 0.15, 2, 0.005), material: MAT.black, local: [MON_X, TOP + 0.013, 0.13] },
  { geometry: new RoundedBoxGeometry(0.055, 0.026, 0.09, 2, 0.012), material: MAT.black, local: [0.33, TOP + 0.016, 0.14] },
  {
    geometry: new THREE.TorusGeometry(0.07, 0.014, 8, 20, Math.PI * 1.2),
    material: MAT.black,
    local: [-0.53, TOP + 0.016, 0.06],
    rot: [Math.PI / 2, 0.5, 0],
    order: "YXZ",
  },
];

/** Every rig's unchanging parts, instanced. */
export function RigShells({ places }: { places: Place[] }) {
  const parts = useMemo(() => SHELL.map((p) => places.map((pl) => at(pl, p.local, p.rot, p.order))), [places]);
  return (
    <group>
      {SHELL.map((p, i) => (
        <Parts key={i} matrices={parts[i]} geometry={p.geometry} material={p.material} />
      ))}
    </group>
  );
}

/**
 * What changes on one rig: the monitor (the lobby, or the red "no network"
 * screen) and its light on the table, its RGB, its backlit keys, and the
 * tower's power light (red once it has dropped off).
 */
export function Rig({
  place,
  dropped,
  screen,
  spill,
  rgb,
  keys,
  palette,
  reducedMotion,
}: {
  place: Place;
  dropped: boolean;
  screen: THREE.Material;
  spill: THREE.Material;
  rgb: THREE.Material;
  keys: THREE.Material;
  palette: ScenePalette;
  reducedMotion: boolean;
}) {
  return (
    <group position={place.pos} rotation={[0, place.ry, 0]}>
      <mesh geometry={G.screen} material={screen} position={[MON_X, MON_Y, MON_Z + 0.0185]} />
      <mesh geometry={G.spill} material={spill} position={[MON_X, TOP + 0.006, MON_Z + 0.32]} rotation={FLAT} renderOrder={2} />
      <mesh geometry={G.rgb} material={rgb} />
      <mesh geometry={G.keys} material={keys} position={[MON_X, TOP + 0.0235, 0.13]} rotation={FLAT} />
      <Led
        position={[TOWER[0] - 0.165, TOWER[1] + 0.215, TOWER[2] + 0.158]}
        color={dropped ? palette.danger : palette.ok}
        blink={!dropped}
        size={0.03}
        reducedMotion={reducedMotion}
      />
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The switch and the router
 * ------------------------------------------------------------------------- */

/**
 * An eight-port switch. Link lights blink on every plugged-in port: a working
 * cable says nothing about the address. Each plug is the colour of its cable.
 */
export function LanSwitch({
  palette,
  accent,
  plugs,
  reducedMotion,
}: {
  palette: ScenePalette;
  accent: string;
  /** Each port's plug colour, or null for an empty port. */
  plugs: (string | null)[];
  reducedMotion: boolean;
}) {
  const xs = useMemo(() => Array.from({ length: 8 }, (_, i) => portAt(i)[0] - SW[0]), []);
  const front = SW_SIZE[2] / 2;
  const holes = useMemo(() => xs.map((x) => at(null, [x, -0.008, front])), [xs, front]);
  return (
    <group position={SW}>
      <RoundedBox args={SW_SIZE} radius={0.014} material={MAT.switchBody} />
      {/* A brand stripe on the lid, a badge and power lights on the face */}
      <mesh position={[0, SW_SIZE[1] / 2 + 0.001, front - 0.04]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[SW_SIZE[0] - 0.06, 0.018]} />
        <meshBasicMaterial color={glow(accent, 1.3)} toneMapped={false} />
      </mesh>
      <mesh position={[-SW_SIZE[0] / 2 + 0.035, 0.012, front + 0.001]}>
        <planeGeometry args={[0.03, 0.03]} />
        <meshBasicMaterial color={glow(accent, 1.4)} toneMapped={false} />
      </mesh>
      <Parts matrices={holes} geometry={G.port} material={MAT.portHole} />
      {xs.map((x, i) =>
        plugs[i] ? (
          <mesh key={i} geometry={G.boot} position={[x, -0.008, front + 0.03]}>
            <meshStandardMaterial color={plugs[i]!} roughness={0.45} emissive={plugs[i]!} emissiveIntensity={0.25} />
          </mesh>
        ) : null
      )}
      <PortLights xs={xs} used={plugs.map(Boolean)} y={0.034} z={front + 0.004} color={palette.ok} reducedMotion={reducedMotion} />
    </group>
  );
}

/** The switch's link lights in one draw call: each blinks at its own pace while traffic flows. */
function PortLights({ xs, used, y, z, color, reducedMotion }: { xs: number[]; used: boolean[]; y: number; z: number; color: string; reducedMotion: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const material = useMemo(() => new THREE.MeshBasicMaterial({ toneMapped: false }), []);
  const tones = useMemo(() => ({ on: glow(color, 2.6), dim: glow(color, 0.55), off: new THREE.Color("#1B1E24") }), [color]);
  useLayoutEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    xs.forEach((x, i) => {
      o.position.set(x + 0.02, y, z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
      m.setColorAt(i, used[i] ? tones.on : tones.off);
    });
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    m.computeBoundingSphere();
  }, [xs, used, y, z, tones]);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m || !m.instanceColor) return;
    const t = clock.getElapsedTime();
    for (let i = 0; i < xs.length; i++) {
      const lit = reducedMotion || Math.sin(t * (7 + i * 1.7) + i * 2.3) > -0.4;
      m.setColorAt(i, used[i] ? (lit ? tones.on : tones.dim) : tones.off);
    }
    m.instanceColor.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[G.portLed, material, xs.length]} />;
}

/** The router: the kit's router, sized for the cart. */
export function Router({ palette, accent, reducedMotion }: { palette: ScenePalette; accent: string; reducedMotion: boolean }) {
  return (
    <group position={RT} scale={RT_SCALE}>
      <HomeRouter live palette={palette} accent={accent} reducedMotion={reducedMotion} />
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The guest Wi-Fi and the guest
 * ------------------------------------------------------------------------- */

/** The guest Wi-Fi: an access point on a tripod stand, broadcasting rings in its network's colour. */
export function WifiStand({
  netColor,
  onPick,
  onHover,
  reducedMotion,
}: {
  netColor: string;
  onPick: (id: NodeId) => void;
  onHover: (id: NodeId, on: boolean) => void;
  reducedMotion: boolean;
}) {
  const ringColor = useMemo(() => glow(netColor, 2.2), [netColor]);
  const plate = useMemo(() => glow(netColor, 1.4), [netColor]);
  return (
    <group position={STAND}>
      {[0, 1, 2].map((k) => {
        const a = (k / 3) * Math.PI * 2;
        return (
          // Each leg leans in to meet the pole.
          <mesh key={k} position={[Math.cos(a) * 0.12, 0.22, Math.sin(a) * 0.12]} rotation={[-Math.sin(a) * 0.5, 0, Math.cos(a) * 0.5]} material={MAT.dark}>
            <cylinderGeometry args={[0.016, 0.016, 0.5, 8]} />
          </mesh>
        );
      })}
      <mesh position={[0, AP_Y / 2 + 0.15, 0]} material={MAT.steel}>
        <cylinderGeometry args={[0.024, 0.024, AP_Y - 0.3, 10]} />
      </mesh>
      {/* The access point faces the room */}
      <group position={[0, AP_Y, 0.04]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh castShadow material={MAT.white}>
          <cylinderGeometry args={[0.24, 0.26, 0.06, 40]} />
        </mesh>
        <mesh position={[0, 0.031, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.08, 0.105, 36]} />
          <meshBasicMaterial color={ringColor} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <Waves center={[0, AP_Y, 0.08]} color={netColor} reducedMotion={reducedMotion} />
      {/* A sign on the pole in the colour of the network it hands out */}
      <mesh position={[0, 1.1, 0.03]}>
        <boxGeometry args={[0.22, 0.13, 0.012]} />
        <meshBasicMaterial color={plate} toneMapped={false} />
      </mesh>
      {/* Its own tap area: the whole stand, a fingertip wide */}
      <mesh
        position={[0, AP_Y / 2 + 0.1, 0]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (!isTap(e)) return;
          e.stopPropagation();
          onPick("wifi");
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHover("wifi", true);
        }}
        onPointerOut={() => onHover("wifi", false)}
      >
        <boxGeometry args={[0.75, AP_Y + 0.5, 0.75]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Rings spreading out from the access point. Still, evenly spaced, with less motion. */
function Waves({ center, color, reducedMotion }: { center: V3; color: string; reducedMotion: boolean }) {
  const mats = useMemo(
    () =>
      [0, 1, 2].map(
        () => new THREE.MeshBasicMaterial({ color: glow(color, 1.8), toneMapped: false, transparent: true, depthWrite: false, side: THREE.DoubleSide })
      ),
    [color]
  );
  useLayoutEffect(() => () => mats.forEach((m) => m.dispose()), [mats]);
  const refs = useRef<(THREE.Mesh | null)[]>([]);
  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    refs.current.forEach((m, k) => {
      if (!m) return;
      const phase = reducedMotion ? (k + 0.5) / 3 : (t / 2.6 + k / 3) % 1;
      m.scale.setScalar(0.3 + phase * 0.55);
      mats[k].opacity = reducedMotion ? 0.55 - k * 0.15 : 0.75 * (1 - phase);
    });
  });
  return (
    <group position={center} userData={{ noFit: true }}>
      {mats.map((m, k) => (
        <mesh key={k} ref={(el) => void (refs.current[k] = el)} geometry={G.wave} material={m} scale={0.3} />
      ))}
    </group>
  );
}

/** A spectator holding a phone that's on the guest Wi-Fi, with dots showing the radio link. */
export function Guest({ netColor }: { netColor: string }) {
  const dots = useMemo(() => {
    const a = new THREE.Vector3(STAND[0], AP_Y, STAND[2] + 0.1);
    const b = new THREE.Vector3(...PHONE);
    return Array.from({ length: 9 }, (_, i) => {
      const p = a.clone().lerp(b, (i + 1) / 10);
      return at(null, [p.x, p.y, p.z]);
    });
  }, []);
  const dotMat = useMemo(() => new THREE.MeshBasicMaterial({ color: glow(netColor, 1.7), toneMapped: false }), [netColor]);
  useLayoutEffect(() => () => dotMat.dispose(), [dotMat]);
  return (
    <group>
      <group position={GUEST} rotation={[0, -0.9, 0]}>
        <Person color="#5B6787" />
      </group>
      <group position={PHONE} rotation={[-0.25, -0.75, 0]}>
        <Phone on color={netColor} scale={0.3} />
      </group>
      <group userData={{ noFit: true }}>
        <Parts matrices={dots} geometry={G.dot} material={dotMat} />
      </group>
    </group>
  );
}
