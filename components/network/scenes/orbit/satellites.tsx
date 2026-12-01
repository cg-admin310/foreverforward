"use client";

// The spacecraft in "Internet from orbit", and the parts they share with the
// dishes on the ground. Everything repeated (two dozen low-orbit satellites)
// is built once: each satellite is a handful of meshes drawing from one set of
// geometry, materials and textures, made here and thrown away with the scene.

import { useEffect, useMemo, useState } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import * as THREE from "three";
import { M, glow, type V3 } from "../kit";

const ORIGIN = new THREE.Vector3(0, 0, 0);
const UP = new THREE.Vector3(0, 1, 0);

/** Gold insulation foil (the blanket real satellites are wrapped in). A material color, not a brand color. */
const FOIL = "#D6A03C";

export function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

/** Turns an object so its -Z side (its antenna) faces the middle of the planet. */
export function facingEarth(p: V3): THREE.Euler {
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(p[0], p[1], p[2]), ORIGIN, UP);
  return new THREE.Euler().setFromRotationMatrix(m);
}

/* ----------------------------------------------------------------------------
 * Textures, drawn in code
 * ------------------------------------------------------------------------- */

function seeded(start: number) {
  let seed = start;
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647;
}

/** A solar panel: rows of dark blue cells in a pale frame, each with two fine bus bars. */
function cellTexture(): THREE.CanvasTexture {
  const w = 256;
  const h = 128;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const rand = seeded(5);
    ctx.fillStyle = "#AEB6C4";
    ctx.fillRect(0, 0, w, h);
    const cols = 10;
    const rows = 3;
    const pad = 6;
    const gap = 3;
    const cw = (w - pad * 2 - gap * (cols - 1)) / cols;
    const ch = (h - pad * 2 - gap * (rows - 1)) / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = pad + c * (cw + gap);
        const y = pad + r * (ch + gap);
        ctx.fillStyle = `hsl(${Math.round(216 + rand() * 10)}, 64%, ${Math.round(15 + rand() * 8)}%)`;
        ctx.fillRect(x, y, cw, ch);
        ctx.fillStyle = "rgba(196, 210, 238, 0.4)";
        ctx.fillRect(x + cw / 3, y, 1, ch);
        ctx.fillRect(x + (cw * 2) / 3, y, 1, ch);
      }
    }
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** The flat antenna on a low-orbit satellite: a field of small square pads. */
function padTexture(): THREE.CanvasTexture {
  const w = 128;
  const h = 64;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#0E1524";
    ctx.fillRect(0, 0, w, h);
    const cols = 12;
    const rows = 6;
    const cell = w / cols;
    ctx.fillStyle = "#5A6E9A";
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        ctx.fillRect(c * cell + 2.5, r * (h / rows) + 2.5, cell - 5, h / rows - 5);
      }
    }
  }
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/**
 * Crinkles for the gold foil, as a normal map. Two layers of random heights
 * are folded around their middle, which leaves sharp creases the way
 * crumpled foil does.
 */
function foilNormals(): THREE.DataTexture {
  const n = 64;
  const rand = seeded(23);
  const lattice = (g: number) => {
    const v = new Float32Array(g * g);
    for (let i = 0; i < v.length; i++) v[i] = rand();
    return v;
  };
  const COARSE = 6;
  const FINE = 13;
  const coarse = lattice(COARSE);
  const fine = lattice(FINE);
  const sample = (v: Float32Array, g: number, x: number, y: number) => {
    const fx = (x / n) * g;
    const fy = (y / n) * g;
    const x0 = Math.floor(fx) % g;
    const y0 = Math.floor(fy) % g;
    const x1 = (x0 + 1) % g;
    const y1 = (y0 + 1) % g;
    const tx = fx - Math.floor(fx);
    const ty = fy - Math.floor(fy);
    const a = v[y0 * g + x0] * (1 - tx) + v[y0 * g + x1] * tx;
    const b = v[y1 * g + x0] * (1 - tx) + v[y1 * g + x1] * tx;
    return a * (1 - ty) + b * ty;
  };
  const height = (x: number, y: number) => {
    const xx = ((x % n) + n) % n;
    const yy = ((y % n) + n) % n;
    return Math.abs(sample(coarse, COARSE, xx, yy) - 0.5) * 2 + Math.abs(sample(fine, FINE, xx, yy) - 0.5);
  };
  const data = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = -(height(x + 1, y) - height(x - 1, y)) * 5;
      const ny = -(height(x, y + 1) - height(x, y - 1)) * 5;
      const inv = 1 / Math.hypot(nx, ny, 1);
      const i = (y * n + x) * 4;
      data[i] = Math.round((nx * inv * 0.5 + 0.5) * 255);
      data[i + 1] = Math.round((ny * inv * 0.5 + 0.5) * 255);
      data[i + 2] = Math.round((inv * 0.5 + 0.5) * 255);
      data[i + 3] = 255;
    }
  }
  const t = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(2, 2);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
}

/* ----------------------------------------------------------------------------
 * Shared geometry and materials
 * ------------------------------------------------------------------------- */

/** Moves (and optionally turns) a freshly made geometry into place. */
function at<T extends THREE.BufferGeometry>(g: T, x: number, y: number, z: number, turn?: { x?: number; y?: number; z?: number }): T {
  if (turn?.x) g.rotateX(turn.x);
  if (turn?.y) g.rotateY(turn.y);
  if (turn?.z) g.rotateZ(turn.z);
  g.translate(x, y, z);
  return g;
}

/** Joins simple geometries (indexed, with position, normal and uv) into one draw call. The parts are disposed. */
function join(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  let vertices = 0;
  let indices = 0;
  for (const g of parts) {
    vertices += g.attributes.position.count;
    indices += g.index ? g.index.count : 0;
  }
  const position = new Float32Array(vertices * 3);
  const normal = new Float32Array(vertices * 3);
  const uv = new Float32Array(vertices * 2);
  const index = new Uint16Array(indices);
  let v = 0;
  let i = 0;
  for (const g of parts) {
    position.set(g.attributes.position.array, v * 3);
    normal.set(g.attributes.normal.array, v * 3);
    uv.set(g.attributes.uv.array, v * 2);
    const idx = g.index;
    if (idx) for (let k = 0; k < idx.count; k++) index[i++] = idx.getX(k) + v;
    v += g.attributes.position.count;
    g.dispose();
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute("position", new THREE.BufferAttribute(position, 3));
  out.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  out.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(index, 1));
  return out;
}

function buildKit(signal: string, laser: string, danger: string, accent: string) {
  const cells = cellTexture();
  const pads = padTexture();
  const foilMap = foilNormals();

  // A low-orbit satellite, in its own space: a flat body in the XY plane with
  // the antenna on the -Z (Earth) side, laser ports on the two short ends
  // (toward its neighbors along the orbit), and one long solar wing hinged
  // on a long edge and standing straight up, away from Earth.
  const leoBus = join([
    at(new THREE.BoxGeometry(0.19, 0.11, 0.028), 0, 0, 0),
    // Avionics box on the side facing space.
    at(new THREE.BoxGeometry(0.07, 0.045, 0.014), 0.04, 0.02, 0.02),
    // Hinge barrel along the edge, a short boom, and the bar the wing hangs from.
    at(new THREE.CylinderGeometry(0.008, 0.008, 0.13, 8), 0, -0.061, 0.012, { z: Math.PI / 2 }),
    at(new THREE.CylinderGeometry(0.0045, 0.0045, 0.04, 6), 0, -0.061, 0.034, { x: Math.PI / 2 }),
    at(new THREE.BoxGeometry(0.16, 0.008, 0.008), 0, -0.061, 0.054),
  ]);
  // Built lying down so the cell grid runs along its length, then stood up.
  const leoWing = at(new THREE.BoxGeometry(0.38, 0.16, 0.005), 0, -0.061, 0.248, { y: -Math.PI / 2, z: Math.PI / 2 });
  const leoFace = at(new THREE.PlaneGeometry(0.17, 0.09), 0, 0, -0.0146, { y: Math.PI });
  const leoLights = join([
    // Status light, on the side facing space.
    at(new THREE.BoxGeometry(0.018, 0.018, 0.006), -0.07, 0.034, 0.016),
    // Laser-link ports, one on each short end.
    at(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 10), 0.097, 0.02, 0, { z: Math.PI / 2 }),
    at(new THREE.CylinderGeometry(0.012, 0.012, 0.01, 10), -0.097, 0.02, 0, { z: Math.PI / 2 }),
  ]);

  // A unit rod standing on the origin: scale x and z for thickness, y for length.
  const rod = at(new THREE.CylinderGeometry(0.5, 0.5, 1, 8), 0, 0.5, 0);

  return {
    cells,
    pads,
    foilMap,

    leoBus,
    leoWing,
    leoFace,
    leoLights,
    geoBody: new THREE.BoxGeometry(0.17, 0.17, 0.2),
    geoWing: new THREE.BoxGeometry(0.22, 0.006, 0.125),
    nozzle: new THREE.ConeGeometry(0.012, 0.024, 12),
    rod,
    sphere: new THREE.SphereGeometry(1, 20, 14),
    hitSphere: new THREE.SphereGeometry(1, 10, 8),

    bus: new THREE.MeshStandardMaterial({ ...M.aluminum }),
    dark: new THREE.MeshStandardMaterial({ ...M.darkMetal }),
    white: new THREE.MeshStandardMaterial({ ...M.whitePlastic, side: THREE.DoubleSide }),
    wing: new THREE.MeshStandardMaterial({ map: cells, metalness: 0.55, roughness: 0.28 }),
    face: new THREE.MeshStandardMaterial({ map: pads, emissive: signal, emissiveMap: pads, emissiveIntensity: 0.1, metalness: 0.3, roughness: 0.5 }),
    faceLit: new THREE.MeshStandardMaterial({ map: pads, emissive: signal, emissiveMap: pads, emissiveIntensity: 1.3, metalness: 0.3, roughness: 0.5 }),
    foil: new THREE.MeshStandardMaterial({
      color: FOIL,
      metalness: 1,
      roughness: 0.3,
      normalMap: foilMap,
      normalScale: new THREE.Vector2(0.6, 0.6),
      envMapIntensity: 1.25,
    }),
    accentPaint: new THREE.MeshStandardMaterial({ color: accent, metalness: 0.35, roughness: 0.45 }),
    accentGlow: new THREE.MeshBasicMaterial({ color: glow(accent, 1.7), toneMapped: false }),

    lightOff: new THREE.MeshBasicMaterial({ color: "#4A5672" }),
    lightOn: new THREE.MeshBasicMaterial({ color: glow(signal, 2.6), toneMapped: false }),
    lightRelay: new THREE.MeshBasicMaterial({ color: glow(laser, 2.6), toneMapped: false }),
    beacon: new THREE.MeshBasicMaterial({ color: glow(danger, 2.2), toneMapped: false }),
    halo: new THREE.MeshBasicMaterial({
      color: signal,
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
    haloHot: new THREE.MeshBasicMaterial({
      color: signal,
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
    hit: new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),

    radio: new THREE.MeshBasicMaterial({ color: glow(signal, 2), toneMapped: false }),
    radioSheath: new THREE.MeshBasicMaterial({
      color: signal,
      transparent: true,
      opacity: 0.16,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    }),
    laserBeam: new THREE.MeshBasicMaterial({ color: glow(laser, 2.8), toneMapped: false }),
    pulse: new THREE.MeshBasicMaterial({ color: glow("#FFFFFF", 2.2), toneMapped: false }),
  };
}

export type SatKit = ReturnType<typeof buildKit>;

/** Everything the satellites, dishes and beams draw with. Made once per scene. */
export function useSatKit(signal: string, laser: string, danger: string, accent: string): SatKit {
  const kit = useMemo(() => buildKit(signal, laser, danger, accent), [signal, laser, danger, accent]);
  useEffect(
    () => () => {
      for (const part of Object.values(kit)) part.dispose();
    },
    [kit]
  );
  return kit;
}

/* ----------------------------------------------------------------------------
 * A dish antenna
 * ------------------------------------------------------------------------- */

/**
 * A parabolic dish that opens toward +Y, with its feed held at the focus on
 * struts (or on a single arm, like a home dish, when `struts` is 1).
 */
export function Dish({
  kit,
  radius,
  depth,
  struts = 3,
  feed,
}: {
  kit: SatKit;
  radius: number;
  depth: number;
  struts?: number;
  /** The material of the feed's tip. */
  feed: THREE.Material;
}) {
  const { profile, legs, focus } = useMemo(() => {
    const focus = (radius * radius) / (4 * depth);
    const profile = Array.from({ length: 10 }, (_, i) => {
      const r = (i / 9) * radius;
      return new THREE.Vector2(r, ((r * r) / (radius * radius)) * depth);
    });
    const tip = new THREE.Vector3(0, focus, 0);
    const legs = Array.from({ length: struts }, (_, i) => {
      const a = struts === 1 ? Math.PI / 2 : (i / struts) * Math.PI * 2 + Math.PI / 6;
      const from = new THREE.Vector3(Math.cos(a) * radius * 0.96, depth * 0.92, Math.sin(a) * radius * 0.96);
      const dir = tip.clone().sub(from);
      const len = dir.length();
      return {
        at: [from.x, from.y, from.z] as V3,
        quat: new THREE.Quaternion().setFromUnitVectors(UP, dir.normalize()),
        len,
      };
    });
    return { profile, legs, focus };
  }, [radius, depth, struts]);
  const strut = radius * (struts === 1 ? 0.07 : 0.045);
  return (
    <group>
      <mesh material={kit.white}>
        <latheGeometry args={[profile, 28]} />
      </mesh>
      {/* Rolled rim */}
      <mesh position={[0, depth, 0]} rotation={[Math.PI / 2, 0, 0]} material={kit.bus}>
        <torusGeometry args={[radius, radius * 0.035, 6, 28]} />
      </mesh>
      {/* Hub behind the dish, where it bolts to its mount */}
      <mesh position={[0, -radius * 0.11, 0]} material={kit.dark}>
        <cylinderGeometry args={[radius * 0.22, radius * 0.15, radius * 0.24, 12]} />
      </mesh>
      {legs.map((leg, i) => (
        <mesh key={i} geometry={kit.rod} material={kit.bus} position={leg.at} quaternion={leg.quat} scale={[strut, leg.len, strut]} />
      ))}
      {/* Feed horn, its mouth toward the dish */}
      <mesh position={[0, focus, 0]} material={kit.dark}>
        <cylinderGeometry args={[radius * 0.07, radius * 0.13, radius * 0.2, 10]} />
      </mesh>
      <mesh geometry={kit.sphere} material={feed} position={[0, focus - radius * 0.1, 0]} scale={radius * 0.07} />
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Low orbit: a flat-panel satellite with one solar wing standing up from it
 * ------------------------------------------------------------------------- */

export function LeoSat({
  kit,
  position,
  scale = 1.15,
  lit,
  relay = false,
  onPick,
  onHover,
}: {
  kit: SatKit;
  position: V3;
  scale?: number;
  /** Its orbit is the chosen one. */
  lit: boolean;
  /** It's passing a signal along right now. */
  relay?: boolean;
  onPick: () => void;
  /** Called with where the satellite is when the pointer arrives, and with null when it leaves. */
  onHover: (at: V3 | null) => void;
}) {
  const [hot, setHot] = useState(false);
  const rot = useMemo(() => facingEarth(position), [position]);
  return (
    <group position={position} rotation={rot} scale={scale * (hot ? 1.35 : 1)}>
      <mesh geometry={kit.leoBus} material={kit.bus} />
      <mesh geometry={kit.leoWing} material={kit.wing} />
      <mesh geometry={kit.leoFace} material={lit || relay ? kit.faceLit : kit.face} />
      <mesh geometry={kit.leoLights} material={relay ? kit.lightRelay : lit ? kit.lightOn : kit.lightOff} />
      {hot && <mesh geometry={kit.sphere} material={kit.haloHot} position={[0, 0, 0.12]} scale={0.4} />}
      {/* A larger invisible target, so a small satellite is easy to tap. */}
      <mesh
        geometry={kit.hitSphere}
        material={kit.hit}
        position={[0, 0, 0.12]}
        scale={0.36}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          e.stopPropagation();
          onPick();
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          setCursor(true);
          setHot(true);
          const v = e.eventObject.getWorldPosition(new THREE.Vector3());
          onHover([v.x, v.y, v.z]);
        }}
        onPointerOut={() => {
          setCursor(false);
          setHot(false);
          onHover(null);
        }}
      />
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * High orbit: a foil-wrapped box with two long wings and a dish
 * ------------------------------------------------------------------------- */

const WING_ROOT = 0.196;
const WING_PANEL = 0.22;
const WING_GAP = 0.008;

export function GeoSat({
  kit,
  position,
  scale = 2,
  lit,
  hot,
  onPick,
  onHover,
}: {
  kit: SatKit;
  position: V3;
  scale?: number;
  lit: boolean;
  hot: boolean;
  onPick: () => void;
  onHover: (on: boolean) => void;
}) {
  const rot = useMemo(() => facingEarth(position), [position]);
  const light = lit ? kit.lightOn : kit.lightOff;
  return (
    <group position={position} rotation={rot} scale={scale * (hot ? 1.1 : 1)}>
      <mesh geometry={kit.geoBody} material={kit.foil} />
      {/* A painted band in the sponsor's color */}
      <mesh position={[0, 0, 0.056]} material={kit.accentPaint}>
        <boxGeometry args={[0.176, 0.176, 0.022]} />
      </mesh>
      {/* Mirror-finish radiators on the two faces without wings */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[0, s * 0.0865, -0.03]} material={kit.bus}>
          <boxGeometry args={[0.12, 0.004, 0.1]} />
        </mesh>
      ))}
      {/* Two solar wings on booms, two panels each */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={kit.rod} material={kit.bus} position={[s * 0.085, 0, 0]} rotation={[0, 0, (-s * Math.PI) / 2]} scale={[0.012, WING_ROOT - 0.085, 0.012]} />
          <mesh position={[s * (WING_ROOT - 0.004), 0, 0]} material={kit.bus}>
            <boxGeometry args={[0.01, 0.012, 0.125]} />
          </mesh>
          {[0, 1].map((k) => (
            <mesh
              key={k}
              geometry={kit.geoWing}
              material={kit.wing}
              position={[s * (WING_ROOT + WING_PANEL / 2 + k * (WING_PANEL + WING_GAP)), 0, 0]}
            />
          ))}
          <mesh position={[s * (WING_ROOT + WING_PANEL + WING_GAP / 2), 0, 0]} material={kit.dark}>
            <boxGeometry args={[WING_GAP, 0.01, 0.1]} />
          </mesh>
        </group>
      ))}
      {/* The main dish, on a short mast, aimed at Earth */}
      <group position={[0, 0, -0.1]} rotation={[-Math.PI / 2, 0, 0]}>
        <mesh geometry={kit.rod} material={kit.dark} scale={[0.024, 0.05, 0.024]} />
        <group position={[0, 0.05, 0]}>
          <Dish kit={kit} radius={0.088} depth={0.027} struts={3} feed={lit ? kit.lightOn : kit.accentGlow} />
        </group>
      </group>
      {/* A small horn antenna beside it */}
      <mesh position={[0.058, 0.058, -0.113]} rotation={[-Math.PI / 2, 0, 0]} material={kit.white}>
        <cylinderGeometry args={[0.02, 0.009, 0.026, 12]} />
      </mesh>
      {/* Thrusters on the side facing away from Earth: a main engine and four small ones */}
      <mesh geometry={kit.nozzle} material={kit.dark} position={[0, 0, 0.124]} rotation={[-Math.PI / 2, 0, 0]} scale={2.2} />
      {[
        [-1, -1],
        [1, -1],
        [-1, 1],
        [1, 1],
      ].map(([sx, sy]) => (
        <mesh key={`${sx}${sy}`} geometry={kit.nozzle} material={kit.dark} position={[sx * 0.062, sy * 0.062, 0.111]} rotation={[-Math.PI / 2, 0, 0]} />
      ))}
      {/* A whip antenna and two status lights */}
      <mesh geometry={kit.rod} material={kit.bus} position={[-0.06, 0, 0.1]} rotation={[Math.PI / 2, 0, 0]} scale={[0.005, 0.09, 0.005]} />
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.05, -0.0865, 0.083]} material={light}>
          <boxGeometry args={[0.016, 0.004, 0.016]} />
        </mesh>
      ))}
      {(lit || hot) && <mesh geometry={kit.sphere} material={hot ? kit.haloHot : kit.halo} scale={0.4} />}
      {/* One generous target over the body and both wings. */}
      <mesh
        geometry={kit.hitSphere}
        material={kit.hit}
        scale={[0.7, 0.3, 0.3]}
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
      />
    </group>
  );
}
