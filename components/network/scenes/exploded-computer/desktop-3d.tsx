"use client";

// The gaming PC's parts in 3D: a mid-tower with a tempered-glass side, a mesh
// front and top, and every part at real proportions (1 unit = 15 cm). Each
// part is drawn around its own origin, its `home` in model.ts. The tower's
// front is +x, the glass side faces +z, and the stage looks at it from the
// front-right (DESKTOP_YAW), so the front fans and the glass both face the
// camera.
//
// The case is light anodized aluminium so it reads on the dark stage, and the
// set has its own studio lights (DesktopLights) and a desk mat with a soft
// contact shadow under the tower (DeskMat). Detail sits where the eye lands:
// fins, fan blades, the board's traces and markings, the graphics card's
// layers. Repeated pieces (fins, blades, chips) are instanced and static
// pieces are merged, so a phone draws the whole build in a couple of hundred
// calls.
//
// Glow: the power light, the airflow (the thing to follow) and the build's
// accent lights, which use the course's signal color and the sponsor's color
// and breathe slowly in a wave from the front of the case to the back (steady
// when motion is reduced). The sponsor's color is also a trim: the mat's
// stitching, the cable combs and the board's port cover.

import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { Led, M, Packets, glow } from "../kit";
import type { SceneBrand, ScenePalette } from "../theme";
import type { V3 } from "./model";
import { CHIP, COPPER, GOLD, brushed, canvasTexture, once, seeded, sleeve, useSticker } from "./look";
import { COPY } from "./copy";

/* ----------------------------------------------------------------------------
 * Where the stage stands, and the tray for the rebuild
 * ------------------------------------------------------------------------- */

/** How far round from straight at the glass the camera stands (toward the front). */
export const DESKTOP_YAW = Math.atan2(5.2, 7.2);
/** Sideways on screen, and toward the camera, along the floor. */
export const DESKTOP_RIGHT: V3 = [Math.cos(DESKTOP_YAW), 0, -Math.sin(DESKTOP_YAW)];
export const DESKTOP_TOWARD: V3 = [Math.sin(DESKTOP_YAW), 0, Math.cos(DESKTOP_YAW)];

export const DESKTOP_VIEW = {
  explore: { camera: [5.2, 5.4, 8.0] as V3, target: [0, 1.8, 0.8] as V3 },
  challenge: { camera: [6.6, 6.0, 9.8] as V3, target: [1.4, 1.2, 2.6] as V3 },
};

/**
 * Extra room, in pixels, kept clear along the bottom of the stage on top of
 * the stage's own margin, so no part sits behind the button bar: more when
 * the parts are pulled apart (the stage then keeps about the bottom 15% clear).
 */
export const DESKTOP_INSET = { closed: 24, apart: 60 } as const;

/** The rebuild tray: rows across the screen, in front of the pulled-apart parts. */
export const DESKTOP_TRAY = {
  center: [2.65, 0, 4.0] as V3,
  cols: 5,
  pitch: 1.3,
  row: 1.2,
};

/** Smallest tap target on a gaming PC part, in scene units: the chips are small next to the case. */
export const DESKTOP_TAP = 0.42;

/** Anodized aluminium, light titanium grey: the case's outside. */
const SHELL = { color: "#AEB4BC", metalness: 0.72, roughness: 0.38 } as const;
/** Inside walls and the motherboard tray: satin charcoal, light enough that dark parts stand off it. */
const INSIDE = { color: "#4A515B", metalness: 0.45, roughness: 0.55 } as const;
/** The perforated front and top panels. */
const MESH_METAL = { color: "#8C939C", metalness: 0.65, roughness: 0.45 } as const;
const BOARD = { color: "#171B22", metalness: 0.2, roughness: 0.6 } as const;
/** Bright aluminium: fins, heat spreaders, heatsink covers. */
const ALU = { color: "#BFC5CC", metalness: 0.8, roughness: 0.34 } as const;
/** Dark gunmetal: the graphics card's shroud, the port cover. */
const GUNMETAL = { color: "#4A505A", metalness: 0.7, roughness: 0.36 } as const;
const FAN_FRAME = { color: "#25282E", metalness: 0.1, roughness: 0.55 } as const;
const BLADE = { color: "#363A42", metalness: 0.05, roughness: 0.42 } as const;
const RUBBER = { color: "#121316", metalness: 0, roughness: 0.85 } as const;
const HOLE = "#07080A";

/** The mat under the tower: where it sits and how big it is (a big gaming desk mat). */
const MAT = { at: [0.2, 0, 0.6] as V3, w: 6.8, d: 3.7 };
/** Height of the tower's soft footprint on the mat; the stage's contact shadow sits just above it. */
export const DESKTOP_FLOOR = 0.028;

/** The tray's mat, turned to face the camera. */
export function DesktopTrayMat({ palette }: { palette: ScenePalette }) {
  const t = DESKTOP_TRAY;
  const c: V3 = [t.center[0] + DESKTOP_TOWARD[0] * t.row * 0.5, 0.003, t.center[2] + DESKTOP_TOWARD[2] * t.row * 0.5];
  return (
    <group position={c} rotation={[0, DESKTOP_YAW, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[t.cols * t.pitch + 0.5, t.row * 2 + 0.3]} />
        <meshStandardMaterial color={palette.raised} roughness={0.9} transparent opacity={0.7} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The set: studio lights and the desk mat
 * ------------------------------------------------------------------------- */

function mixHex(a: string, b: string, t: number) {
  return `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
}

/**
 * The gaming PC's own studio lights, on top of the stage's: a soft key spot
 * from the front-right that pools on the mat, a cool fill from the left so
 * the glass side isn't a black hole, a rim from behind in the signal color
 * that traces the case's top and back edges, and a faint glow inside the case
 * from its accent lights. Only the gaming PC set mounts these.
 */
export function DesktopLights({ palette }: { palette: ScenePalette }) {
  const aim = useMemo(() => new THREE.Object3D(), []);
  const rim = useMemo(() => mixHex(palette.signal, "#FFFFFF", 0.55), [palette.signal]);
  const inside = useMemo(() => mixHex("#FFFFFF", palette.signal, 0.4), [palette.signal]);
  return (
    <group>
      <primitive object={aim} position={[0.3, 1.2, 0.5]} />
      <spotLight position={[6.5, 9.5, 7.5]} target={aim} angle={0.44} penumbra={0.9} decay={0} intensity={1.5} color="#FFF3E2" />
      <directionalLight position={[-7, 3.5, 6]} intensity={0.5} color="#C4D6FF" />
      <directionalLight position={[-4.5, 7, -8]} intensity={1.25} color={rim} />
      <pointLight position={[0.15, 1.9, 0.2]} intensity={0.9} distance={3.2} decay={2} color={inside} />
    </group>
  );
}

/** The mat's cloth: a dark print of contour lines, with the sponsor's color as the stitched edge. */
function drawMat(stitch: string) {
  const W = 1024;
  const H = Math.round((W * MAT.d) / MAT.w);
  return canvasTexture(W, H, (ctx) => {
    const edge = (inset: number, r: number) => {
      const x0 = inset;
      const y0 = inset;
      const x1 = W - inset;
      const y1 = H - inset;
      ctx.beginPath();
      ctx.moveTo(x0 + r, y0);
      ctx.lineTo(x1 - r, y0);
      ctx.quadraticCurveTo(x1, y0, x1, y0 + r);
      ctx.lineTo(x1, y1 - r);
      ctx.quadraticCurveTo(x1, y1, x1 - r, y1);
      ctx.lineTo(x0 + r, y1);
      ctx.quadraticCurveTo(x0, y1, x0, y1 - r);
      ctx.lineTo(x0, y0 + r);
      ctx.quadraticCurveTo(x0, y0, x0 + r, y0);
      ctx.closePath();
    };
    edge(2, 34);
    ctx.fillStyle = "#161A22";
    ctx.fill();
    ctx.save();
    ctx.clip();
    // Light pooling in the middle of the cloth, darker toward the edges.
    const g = ctx.createRadialGradient(W * 0.48, H * 0.45, 30, W * 0.5, H * 0.5, W * 0.62);
    g.addColorStop(0, "rgba(255,255,255,0.06)");
    g.addColorStop(1, "rgba(0,0,0,0.2)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    // A quiet printed pattern: contour lines, like a map.
    ctx.strokeStyle = "rgba(140,160,200,0.11)";
    ctx.lineWidth = 2;
    for (let k = 0; k < 20; k++) {
      ctx.beginPath();
      for (let x = 0; x <= W; x += 16) {
        const y = (H * (k + 0.5)) / 20 + 16 * Math.sin(x * 0.0055 + k * 0.9) + 9 * Math.sin(x * 0.014 + k * 1.7);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();
    // The stitched edge.
    ctx.strokeStyle = stitch;
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 7]);
    edge(14, 24);
    ctx.stroke();
  });
}

/** A soft dark footprint, drawn once: the shadow where the tower meets the mat. */
function shadowBlob() {
  return once("desk-shadow", () =>
    canvasTexture(256, 160, (ctx) => {
      const w = (3.0 / 3.9) * 256;
      const h = (1.44 / 2.3) * 160;
      const x = (256 - w) / 2;
      const y = (160 - h) / 2;
      // Only the blurred shadow of a rectangle drawn off the canvas lands on it.
      ctx.shadowOffsetX = 1000;
      ctx.shadowColor = "rgba(0,0,0,0.75)";
      ctx.shadowBlur = 20;
      ctx.fillRect(x - 1000, y, w, h);
      ctx.shadowColor = "rgba(0,0,0,0.7)";
      ctx.shadowBlur = 5;
      ctx.fillRect(x - 1000 + 8, y + 6, w - 16, h - 12);
    })
  );
}

/**
 * The desk mat the tower stands on: a big cloth gaming mat on a rubber base,
 * stitched in the sponsor's color, with a soft contact shadow under the tower.
 */
export function DeskMat({ brand }: { brand: SceneBrand }) {
  const map = useMemo(() => drawMat(brand.primary), [brand.primary]);
  useEffect(() => () => map.dispose(), [map]);
  const blob = shadowBlob();
  return (
    <group position={MAT.at}>
      <RoundedBox args={[MAT.w, 0.024, MAT.d]} radius={0.01} smoothness={2} position={[0, 0.012, 0]}>
        <meshStandardMaterial color="#0C0E13" roughness={0.9} />
      </RoundedBox>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.0255, 0]}>
        <planeGeometry args={[MAT.w - 0.02, MAT.d - 0.02]} />
        <meshStandardMaterial map={map} roughness={0.95} alphaTest={0.5} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[-MAT.at[0], DESKTOP_FLOOR, -MAT.at[2]]}>
        <planeGeometry args={[3.9, 2.3]} />
        <meshBasicMaterial map={blob} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Building blocks: merged and instanced geometry, accent lights
 * ------------------------------------------------------------------------- */

type Box = readonly [w: number, h: number, d: number, x: number, y: number, z: number, rx?: number, ry?: number, rz?: number];
type Spot = readonly [x: number, y: number, z: number, rx?: number, ry?: number, rz?: number, sx?: number, sy?: number, sz?: number];

const EULER = new THREE.Euler();
const MAT4 = new THREE.Matrix4();

function place(g: THREE.BufferGeometry, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
  if (rx || ry || rz) g.applyMatrix4(MAT4.makeRotationFromEuler(EULER.set(rx, ry, rz)));
  g.translate(x, y, z);
  return g;
}

/** Many shapes in one geometry, so a set of same-colored pieces is one draw. */
function merge(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const g = mergeGeometries(parts) ?? new THREE.BufferGeometry();
  parts.forEach((p) => p.dispose());
  return g;
}

function boxes(list: readonly Box[]) {
  return list.map(([w, h, d, x, y, z, rx, ry, rz]) => place(new THREE.BoxGeometry(w, h, d), x, y, z, rx, ry, rz));
}

/** Upright cylinders (screws, caps, feet): radius, height, then where and how turned. */
function cylinders(list: readonly (readonly [r: number, h: number, x: number, y: number, z: number, rx?: number, ry?: number, rz?: number])[], seg = 14) {
  return list.map(([r, h, x, y, z, rx, ry, rz]) => place(new THREE.CylinderGeometry(r, r, h, seg), x, y, z, rx, ry, rz));
}

/** Flat rectangles (openings, ports, grooves): width, height, then where and how turned. */
function planes(list: readonly (readonly [w: number, h: number, x: number, y: number, z: number, rx?: number, ry?: number, rz?: number])[]) {
  return list.map(([w, h, x, y, z, rx, ry, rz]) => place(new THREE.PlaneGeometry(w, h), x, y, z, rx, ry, rz));
}

const UNIT_BOX = () => once("unit-box", () => new THREE.BoxGeometry(1, 1, 1));

/** One geometry drawn many times (fins, blades, chips): one draw call for the lot. */
function Instanced({ geometry, at, children }: { geometry: THREE.BufferGeometry; at: readonly Spot[]; children: React.ReactNode }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    at.forEach(([x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1], i) => {
      o.position.set(x, y, z);
      o.rotation.set(rx, ry, rz);
      o.scale.set(sx, sy, sz);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingBox();
    m.computeBoundingSphere();
  }, [at]);
  return (
    <instancedMesh ref={ref} args={[geometry, undefined, at.length]}>
      {children}
    </instancedMesh>
  );
}

/** A left-to-right gradient for a light strip, between two colors. */
function gradient(a: string, b: string) {
  return once(`grad-${a}-${b}`, () =>
    canvasTexture(64, 4, (ctx) => {
      const g = ctx.createLinearGradient(0, 0, 64, 0);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, 64, 4);
    })
  );
}

/**
 * An accent light's material (a fan ring, a light bar). It glows, and
 * breathes gently in a wave that runs from the front of the case to the back:
 * `phase` is where along that wave it sits. Steady when motion is reduced.
 */
function Rgb({ color = "#FFFFFF", map, strength = 1.5, phase = 0, still }: { color?: string; map?: THREE.Texture; strength?: number; phase?: number; still: boolean }) {
  const ref = useRef<THREE.MeshBasicMaterial>(null);
  const base = useMemo(() => (map ? new THREE.Color(strength, strength, strength) : glow(color, strength)), [color, map, strength]);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    const k = still ? 1 : 0.78 + 0.22 * Math.sin(clock.elapsedTime * 1.15 - phase);
    m.color.copy(base).multiplyScalar(k);
  });
  return <meshBasicMaterial ref={ref} color={base} map={map ?? null} toneMapped={false} />;
}

/** Where along the front-to-back wave an accent light at this x sits. */
const wave = (x: number) => -x * 0.9;

/* ----------------------------------------------------------------------------
 * The parts
 * ------------------------------------------------------------------------- */

export function DesktopPart({
  id,
  brand,
  palette,
  reducedMotion,
  glass,
  apart,
}: {
  id: string;
  brand: SceneBrand;
  palette: ScenePalette;
  reducedMotion: boolean;
  /** The case's glass side is on (closed up), or off (pulled apart, or mid-rebuild). */
  glass: boolean;
  /** Pulled apart and settled: the graphics card opens up into its layers. */
  apart: boolean;
}) {
  const signal = palette.signal;
  switch (id) {
    case "case":
      return <PcCase glass={glass} reducedMotion={reducedMotion} brand={brand} signal={signal} />;
    case "board":
      return <Motherboard brand={brand} />;
    case "cpu":
      return <DesktopCpu />;
    case "cooler":
      return <LiquidCooler brand={brand} signal={signal} reducedMotion={reducedMotion} />;
    case "ram":
      return <DesktopRam brand={brand} signal={signal} reducedMotion={reducedMotion} />;
    case "ssd":
      return <M2Ssd />;
    case "gpu":
      return <GraphicsCard brand={brand} signal={signal} reducedMotion={reducedMotion} apart={apart} />;
    case "psu":
      return <PowerSupply reducedMotion={reducedMotion} />;
    case "intake":
      return (
        <group>
          {[-0.8, 0, 0.8].map((y) => (
            <group key={y} position={[0, y, 0]} rotation={[0, Math.PI / 2, 0]}>
              <Fan size={0.8} thick={0.17} reducedMotion={reducedMotion} rgb={signal} phase={wave(1.375) + y * 0.3} />
            </group>
          ))}
        </group>
      );
    case "exhaust":
      return (
        <group rotation={[0, Math.PI / 2, 0]}>
          <Fan size={0.8} thick={0.17} reducedMotion={reducedMotion} rgb={signal} phase={wave(-1.375)} />
        </group>
      );
    default:
      return null;
  }
}

/* ----------------------------------- Fans ---------------------------------- */

/** A rounded-square fan frame with the round opening and four screw holes, facing +z. */
function fanFrame(size: number, thick: number) {
  return once(`fan-frame-${size}-${thick}`, () => {
    const h = size / 2;
    const c = size * 0.08;
    const shape = new THREE.Shape();
    shape.moveTo(-h + c, -h);
    shape.lineTo(h - c, -h);
    shape.quadraticCurveTo(h, -h, h, -h + c);
    shape.lineTo(h, h - c);
    shape.quadraticCurveTo(h, h, h - c, h);
    shape.lineTo(-h + c, h);
    shape.quadraticCurveTo(-h, h, -h, h - c);
    shape.lineTo(-h, -h + c);
    shape.quadraticCurveTo(-h, -h, -h + c, -h);
    const hole = new THREE.Path();
    hole.absarc(0, 0, size * 0.46, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    const s = h - size * 0.07;
    for (const [x, y] of [
      [s, s],
      [-s, s],
      [-s, -s],
      [s, -s],
    ]) {
      const screw = new THREE.Path();
      screw.absarc(x, y, size * 0.022, 0, Math.PI * 2, true);
      shape.holes.push(screw);
    }
    const b = 0.006;
    const g = new THREE.ExtrudeGeometry(shape, { depth: thick - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 18 });
    g.translate(0, 0, -thick / 2 + b);
    return g;
  });
}

/** The struts across a fan's back and the motor's round housing. */
function fanStruts(size: number, thick: number) {
  return once(`fan-struts-${size}-${thick}`, () =>
    merge([
      ...boxes([0, 1, 2].map((i) => [0.022, size * 0.9, 0.024, 0, 0, -thick / 2 + 0.014, 0, 0, (i / 3) * Math.PI * 2 + 0.3] as const)),
      ...cylinders([[size * 0.19, 0.03, 0, 0, -thick / 2 + 0.02, Math.PI / 2]], 24),
    ])
  );
}

/** The light rings on both faces of an accent-lit fan, just inside the opening. */
function fanRings(size: number, thick: number) {
  return once(`fan-rings-${size}-${thick}`, () => {
    const r = size * 0.46 + 0.004;
    const tube = size * 0.012;
    return merge([place(new THREE.TorusGeometry(r, tube, 6, 48), 0, 0, thick / 2 - tube), place(new THREE.TorusGeometry(r, tube, 6, 48), 0, 0, -thick / 2 + tube)]);
  });
}

/**
 * One fan blade, as a curved surface: wider and swept forward toward the tip,
 * pitched steeper at the root. Shared by every fan of the same size.
 */
function bladeGeometry(r0: number, r1: number, depth: number, span: number, sweep: number) {
  return once(`blade-${r0.toFixed(3)}-${r1.toFixed(3)}-${depth.toFixed(3)}-${span.toFixed(3)}-${sweep}`, () => {
    const nu = 5;
    const nv = 4;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= nu; i++) {
      const u = i / nu;
      const r = r0 + (r1 - r0) * u;
      const w = span * (0.6 + 0.7 * u);
      const c = sweep * u * u;
      const pitch = depth * (1 - 0.45 * u);
      for (let j = 0; j <= nv; j++) {
        const v = j / nv - 0.5;
        const a = c + (v * w) / Math.max(r, 0.01);
        pos.push(r * Math.cos(a), r * Math.sin(a), -v * pitch);
        uv.push(u, j / nv);
      }
    }
    for (let i = 0; i < nu; i++) {
      for (let j = 0; j < nv; j++) {
        const a = i * (nv + 1) + j;
        const b = a + nv + 1;
        idx.push(a, b, a + 1, b, b + 1, a + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  });
}

/** Where each blade goes round the hub. */
function bladeTurns(count: number) {
  return once(`blade-turns-${count}`, () => Array.from({ length: count }, (_, i) => [0, 0, 0, 0, 0, (i / count) * Math.PI * 2] as const));
}

/**
 * A fan facing +z: curved blades on a hub, in a square frame with struts on
 * the back (a case fan), or bare blades in a ring (a graphics card's or power
 * supply's fan). Air goes in at the front (+z) and out the back. An accent
 * fan has a light ring on each face. The blades turn unless motion is reduced.
 */
function Fan({
  size,
  thick,
  frame = true,
  reducedMotion,
  spin = true,
  rgb,
  phase = 0,
}: {
  size: number;
  thick: number;
  frame?: boolean;
  reducedMotion: boolean;
  spin?: boolean;
  rgb?: string;
  phase?: number;
}) {
  const blades = useRef<THREE.Group>(null);
  const r = size * 0.46;
  const hub = size * 0.17;
  const count = frame ? 7 : 11;
  const blade = bladeGeometry(hub * 0.92, r - 0.012, thick * (frame ? 0.5 : 0.7), (size * (frame ? 1.25 : 1.4)) / count, frame ? 0.5 : 0.6);
  useFrame((_, dt) => {
    if (blades.current && spin && !reducedMotion) blades.current.rotation.z -= Math.min(dt, 1 / 30) * 5;
  });
  return (
    <group>
      {frame && (
        <>
          <mesh geometry={fanFrame(size, thick)}>
            <meshStandardMaterial {...FAN_FRAME} />
          </mesh>
          <mesh geometry={fanStruts(size, thick)}>
            <meshStandardMaterial {...FAN_FRAME} />
          </mesh>
        </>
      )}
      {rgb && (
        <mesh geometry={fanRings(size, thick)}>
          <Rgb color={rgb} phase={phase} still={reducedMotion} />
        </mesh>
      )}
      <group ref={blades}>
        <Instanced geometry={blade} at={bladeTurns(count)}>
          <meshStandardMaterial {...BLADE} side={THREE.DoubleSide} />
        </Instanced>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[hub, hub, thick * 0.72, 24]} />
          <meshStandardMaterial color="#2A2D33" roughness={0.45} />
        </mesh>
        <mesh position={[0, 0, thick * 0.36 + 0.001]}>
          <circleGeometry args={[hub * 0.8, 24]} />
          <meshStandardMaterial {...M.gloss} />
        </mesh>
        {!frame && (
          <mesh>
            <torusGeometry args={[r - 0.006, 0.008, 6, 40]} />
            <meshStandardMaterial {...BLADE} />
          </mesh>
        )}
      </group>
    </group>
  );
}

/* ---------------------------------- Case ---------------------------------- */

/** One tile of perforated metal: a round hole in a solid square, repeated over a panel. */
function meshTile() {
  return once("mesh-tile", () => {
    const t = canvasTexture(
      32,
      32,
      (ctx) => {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, 32, 32);
        ctx.globalCompositeOperation = "destination-out";
        ctx.beginPath();
        ctx.arc(16, 16, 32 * 0.36, 0, Math.PI * 2);
        ctx.fill();
      },
      false
    );
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  });
}

/** A perforated panel, w by h, holes about 1 cm apart. Facing +z; turn it into place. */
function MeshPanel({ w, h, position, rotation }: { w: number; h: number; position: V3; rotation?: V3 }) {
  const map = useMemo(() => {
    const t = meshTile().clone();
    t.repeat.set(w / 0.075, h / 0.075);
    t.needsUpdate = true;
    return t;
  }, [w, h]);
  useEffect(() => () => map.dispose(), [map]);
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial {...MESH_METAL} alphaMap={map} alphaTest={0.5} side={THREE.DoubleSide} />
    </mesh>
  );
}

const SLOT_Y = [0.6875, 0.8225, 0.9575, 1.0925];
const OPEN_SLOT_Y = [1.2275, 1.3625, 1.4975];

/** The case's anodized outside: floor, front frame, top frame and feet trims. */
const caseShell = () =>
  once("case-shell", () =>
    merge([
      ...boxes([
        [3.0, 0.04, 1.44, 0, 0.08, 0],
        [0.05, 0.14, 1.44, 1.475, 3.23, 0],
        [0.05, 0.14, 1.44, 1.475, 0.13, 0],
        [0.05, 2.96, 0.1, 1.475, 1.68, 0.67],
        [0.05, 2.96, 0.1, 1.475, 1.68, -0.67],
        [0.16, 0.04, 1.44, 1.42, 3.28, 0],
        [0.16, 0.04, 1.44, -1.42, 3.28, 0],
        [2.68, 0.04, 0.16, 0, 3.28, 0.64],
        [2.68, 0.04, 0.16, 0, 3.28, -0.64],
      ]),
      ...cylinders(
        [-1.3, 1.3].flatMap((x) => [-0.56, 0.56].map((z) => [0.085, 0.014, x, 0.053, z] as const)),
        20
      ),
    ])
  );

/** Inside: the back wall, the far wall and the motherboard tray in front of it. */
const caseInside = () =>
  once("case-inside", () =>
    merge(
      boxes([
        [0.04, 3.24, 1.44, -1.48, 1.68, 0],
        [3.0, 3.24, 0.04, 0, 1.68, -0.7],
        [2.76, 3.0, 0.02, -0.08, 1.7, -0.52],
      ])
    )
  );

/** Rubber: feet, and the grommets where cables pass behind the tray. */
const caseRubber = () =>
  once("case-rubber", () =>
    merge([
      ...cylinders(
        [-1.3, 1.3].flatMap((x) => [-0.56, 0.56].map((z) => [0.075, 0.05, x, 0.024, z] as const)),
        20
      ),
      ...boxes([1.5, 2.05, 2.6].map((y) => [0.1, 0.36, 0.012, 0.45, y, -0.504] as const)),
      ...boxes([[0.3, 0.06, 0.012, -0.865, 3.17, -0.504]]),
    ])
  );

/** Openings, seen from inside: the open slots, the port window, the exhaust and power supply openings, and the top's front ports. */
const caseHoles = () =>
  once("case-holes", () => {
    const side = Math.PI / 2;
    const up = -Math.PI / 2;
    return merge([
      ...planes([
        ...OPEN_SLOT_Y.map((y) => [0.8, 0.1, -1.4585, y, 0, 0, side] as const),
        [0.16, 0.62, -1.4585, 2.6, -0.385, 0, side],
        [0.9, 0.5, -1.4585, 0.385, 0, 0, side],
        // Slits in the slot covers
        ...SLOT_Y.flatMap((y) => [-0.2, 0, 0.2].map((z) => [0.14, 0.018, -1.457, y, z, 0, side] as const)),
        // Top front ports: two USB-A, a USB-C, a headset jack
        [0.036, 0.09, 1.42, 3.3012, 0.22, up],
        [0.036, 0.09, 1.42, 3.3012, 0.33, up],
        [0.022, 0.06, 1.42, 3.3012, 0.1, up],
      ]),
      place(new THREE.CircleGeometry(0.36, 36), -1.4585, 2.35, 0.15, 0, side),
      place(new THREE.CircleGeometry(0.017, 16), 1.42, 3.3012, 0.0, up),
    ]);
  });

const caseSlotCovers = () =>
  once("case-slots", () => merge(planes(SLOT_Y.map((y) => [0.8, 0.11, -1.4588, y, 0, 0, Math.PI / 2] as const))));

/* Sleeved power cables, routed from behind the tray (and over the graphics card) into their plugs. */

interface Run {
  path: V3[];
  /** Offsets of each wire from the path, across the bundle. */
  wires: V3[];
}

const grid = (a: V3, b: V3, na: number, nb: number, pa: number, pb: number): V3[] =>
  Array.from({ length: na * nb }, (_, k) => {
    const i = k % na;
    const j = Math.floor(k / na);
    const ua = (i - (na - 1) / 2) * pa;
    const ub = (j - (nb - 1) / 2) * pb;
    return [a[0] * ua + b[0] * ub, a[1] * ua + b[1] * ub, a[2] * ua + b[2] * ub];
  });

const RUNS: Run[] = [
  // The 24-pin into the board's right edge, from the middle grommet.
  {
    path: [
      [0.265, 2.065, -0.42],
      [0.34, 2.065, -0.42],
      [0.43, 2.065, -0.47],
      [0.45, 2.065, -0.55],
    ],
    wires: grid([0, 1, 0], [0, 0, 1], 12, 2, 0.027, 0.032),
  },
  // The processor's 8-pin, down from behind the top of the tray.
  {
    path: [
      [-0.865, 2.99, -0.44],
      [-0.865, 3.1, -0.445],
      [-0.865, 3.19, -0.49],
      [-0.865, 3.21, -0.58],
    ],
    wires: grid([1, 0, 0], [0, 0, 1], 4, 2, 0.034, 0.03),
  },
  // The graphics card's 8-pin: out of the low grommet, over the card, and down into its plug.
  {
    path: [
      [0.15, 1.505, 0.47],
      [0.15, 1.56, 0.565],
      [0.22, 1.71, 0.53],
      [0.38, 1.76, 0.1],
      [0.45, 1.7, -0.36],
      [0.45, 1.55, -0.55],
    ],
    wires: grid([1, 0, 0], [0, 1, 0], 8, 1, 0.022, 0),
  },
];

const caseCables = () =>
  once("case-cables", () =>
    merge(
      RUNS.flatMap((run) =>
        run.wires.map((o) => {
          const curve = new THREE.CatmullRomCurve3(
            run.path.map((p) => new THREE.Vector3(p[0] + o[0], p[1] + o[1], p[2] + o[2])),
            false,
            "centripetal"
          );
          return new THREE.TubeGeometry(curve, 20, 0.0115, 5, false);
        })
      )
    )
  );

/** The plugs' housings, at the board's and the graphics card's sockets. */
const casePlugs = () =>
  once("case-plugs", () =>
    merge(
      boxes([
        [0.05, 0.37, 0.1, 0.24, 2.065, -0.42],
        [0.165, 0.04, 0.07, -0.865, 2.97, -0.44],
        [0.19, 0.075, 0.05, 0.15, 1.505, 0.445],
      ])
    )
  );

/** Cable combs, in the sponsor's color, holding each bundle neat. */
const caseCombs = () =>
  once("case-combs", () =>
    merge(
      boxes([
        [0.014, 0.36, 0.085, 0.34, 2.065, -0.42],
        [0.16, 0.014, 0.08, -0.865, 3.09, -0.445],
        [0.2, 0.03, 0.02, 0.17, 1.55, 0.575, 0.6],
      ])
    )
  );

function PcCase({ glass, reducedMotion, brand, signal }: { glass: boolean; reducedMotion: boolean; brand: SceneBrand; signal: string }) {
  const steel = brushed();
  return (
    <group>
      <mesh geometry={caseShell()}>
        <meshStandardMaterial {...SHELL} map={steel} />
      </mesh>
      <mesh geometry={caseInside()}>
        <meshStandardMaterial {...INSIDE} />
      </mesh>
      <mesh geometry={caseRubber()}>
        <meshStandardMaterial {...RUBBER} />
      </mesh>
      <mesh geometry={caseSlotCovers()}>
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh geometry={caseHoles()}>
        <meshBasicMaterial color={HOLE} />
      </mesh>

      {/* Perforated front and top, so the fans and the radiator show through */}
      <MeshPanel w={1.24} h={2.96} position={[1.49, 1.68, 0]} rotation={[0, Math.PI / 2, 0]} />
      <MeshPanel w={2.68} h={1.12} position={[0, 3.29, 0]} rotation={[-Math.PI / 2, 0, 0]} />
      {/* A light strip down the front edge, next to the glass */}
      <mesh position={[1.5015, 1.68, 0.625]} rotation={[0, Math.PI / 2, Math.PI / 2]}>
        <planeGeometry args={[2.8, 0.02]} />
        <Rgb map={gradient(signal, brand.primary)} strength={1.4} phase={wave(1.5)} still={reducedMotion} />
      </mesh>

      {/* Power button with its ring light, at the front of the top */}
      <mesh position={[1.42, 3.305, 0.45]}>
        <cylinderGeometry args={[0.045, 0.045, 0.014, 24]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh position={[1.42, 3.306, 0.45]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.052, 0.005, 6, 32]} />
        <meshBasicMaterial color={glow(signal, 1.6)} toneMapped={false} />
      </mesh>
      <group position={[1.501, 3.24, 0.45]} rotation={[0, Math.PI / 2, 0]}>
        <Led position={[0, 0, 0]} color="#DDEBFF" size={0.05} />
      </group>

      {/* Sleeved power cables, combed in the sponsor's color */}
      <mesh geometry={caseCables()}>
        <meshStandardMaterial color="#5C626D" map={sleeve()} roughness={0.7} />
      </mesh>
      <mesh geometry={casePlugs()}>
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      <mesh geometry={caseCombs()}>
        <meshStandardMaterial color={brand.primary} roughness={0.45} />
      </mesh>

      <GlassSide shown={glass} reducedMotion={reducedMotion} />
    </group>
  );
}

/** Soft reflections on the glass: two diagonal streaks and a brighter top, drawn once. */
function glassStreaks() {
  return once("glass-streaks", () =>
    canvasTexture(256, 256, (ctx) => {
      const sky = ctx.createLinearGradient(0, 0, 0, 256);
      sky.addColorStop(0, "rgba(255,255,255,0.16)");
      sky.addColorStop(0.45, "rgba(255,255,255,0.03)");
      sky.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, 256, 256);
      ctx.save();
      ctx.translate(128, 128);
      ctx.rotate(-0.62);
      for (const [x, w, a] of [
        [-40, 70, 0.32],
        [44, 16, 0.4],
        [70, 6, 0.3],
      ] as const) {
        const g = ctx.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
        g.addColorStop(0, "rgba(255,255,255,0)");
        g.addColorStop(0.5, `rgba(255,255,255,${a})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fillRect(x - w / 2, -220, w, 440);
      }
      ctx.restore();
    })
  );
}

const glassBorder = () =>
  once("glass-border", () =>
    merge(
      planes([
        [2.96, 0.07, 0, 3.245, 0.716],
        [2.96, 0.07, 0, 0.115, 0.716],
        [0.07, 3.06, -1.445, 1.68, 0.716],
        [0.07, 3.06, 1.445, 1.68, 0.716],
      ])
    )
  );

const glassScrews = () =>
  once("glass-screws", () => merge(cylinders([-1.38, 1.38].flatMap((x) => [0.2, 3.16].map((y) => [0.035, 0.02, x, y, 0.725, Math.PI / 2] as const)), 16)));

/** The polished edges of the glass, catching the light along the top and the front. */
const glassEdges = () =>
  once("glass-edges", () =>
    merge(
      planes([
        [2.96, 0.008, 0, 3.276, 0.717],
        [0.008, 3.2, 1.476, 1.68, 0.717],
      ])
    )
  );

/**
 * The tempered-glass side: a faint blue-grey pane with soft reflections, its
 * black printed border, polished edges and thumbscrews. It slides off and
 * fades when the PC is pulled apart, and comes back when it's closed up. Taps
 * pass straight through it to the parts inside.
 */
function GlassSide({ shown, reducedMotion }: { shown: boolean; reducedMotion: boolean }) {
  const group = useRef<THREE.Group>(null);
  const k = useRef(shown ? 1 : 0);
  const applied = useRef(-1);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [shown, invalidate]);
  useFrame((state, dt) => {
    const g = group.current;
    if (!g) return;
    const want = shown ? 1 : 0;
    if (k.current !== want) {
      const step = reducedMotion ? 1 : Math.min(dt, 1 / 30) / 0.4;
      k.current = want > k.current ? Math.min(want, k.current + step) : Math.max(want, k.current - step);
      state.invalidate();
    }
    const v = k.current;
    if (v === applied.current) return;
    applied.current = v;
    g.visible = v > 0.001;
    g.position.z = (1 - v) * 0.6;
    // Every material here is see-through, at its own full opacity times the fade.
    g.traverse((o) => {
      const m = (o as THREE.Mesh).material;
      if (m && !Array.isArray(m)) m.opacity = ((m.userData.base as number | undefined) ?? 1) * v;
    });
  });
  const none = () => null;
  return (
    <group ref={group}>
      <mesh position={[0, 1.68, 0.705]} raycast={none}>
        <boxGeometry args={[2.96, 3.2, 0.02]} />
        <meshPhysicalMaterial color="#A9BCD2" roughness={0.04} metalness={0} transparent opacity={0.14} depthWrite={false} userData={{ base: 0.14 }} />
      </mesh>
      <mesh position={[0, 1.68, 0.7162]} raycast={none}>
        <planeGeometry args={[2.82, 3.06]} />
        <meshBasicMaterial map={glassStreaks()} transparent opacity={0.5} blending={THREE.AdditiveBlending} depthWrite={false} userData={{ base: 0.5 }} />
      </mesh>
      <mesh geometry={glassBorder()} raycast={none}>
        <meshStandardMaterial color="#0A0B0D" roughness={0.25} transparent />
      </mesh>
      <mesh geometry={glassEdges()} raycast={none}>
        <meshBasicMaterial color="#DCE6F2" transparent opacity={0.55} depthWrite={false} userData={{ base: 0.55 }} />
      </mesh>
      <mesh geometry={glassScrews()} raycast={none}>
        <meshStandardMaterial {...M.steel} transparent />
      </mesh>
    </group>
  );
}

/* ------------------------------ Motherboard ------------------------------- */

/** The board's face: copper traces, white silkscreen outlines and markings, and gold mounting pads. */
function boardTexture() {
  return once("board-pcb", () => {
    const W = 512;
    const H = 640;
    const S = W / 1.63;
    const X = (x: number) => (x + 0.815) * S;
    const Y = (y: number) => (1.015 - y) * S;
    return canvasTexture(W, H, (ctx) => {
      const rand = seeded(42);
      ctx.fillStyle = "#1A1F27";
      ctx.fillRect(0, 0, W, H);
      // Copper pour: faint darker and lighter zones.
      for (let i = 0; i < 26; i++) {
        ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.018)" : "rgba(0,0,0,0.08)";
        ctx.fillRect(rand() * W, rand() * H, 30 + rand() * 120, 20 + rand() * 100);
      }
      // Bundles of traces between the parts that talk to each other.
      const route = (pts: [number, number][], n: number, gap: number) => {
        ctx.strokeStyle = "#2C3543";
        ctx.lineWidth = 1.4;
        for (let i = 0; i < n; i++) {
          const o = (i - (n - 1) / 2) * gap;
          ctx.beginPath();
          pts.forEach(([x, y], k) => {
            const prev = pts[Math.max(0, k - 1)];
            const next = pts[Math.min(pts.length - 1, k + 1)];
            const dx = next[0] - prev[0];
            const dy = next[1] - prev[1];
            const len = Math.hypot(dx, dy) || 1;
            const px = X(x) + (-dy / len) * o * S;
            const py = Y(y) - (dx / len) * o * S;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          });
          ctx.stroke();
        }
      };
      route([[0.13, 0.15], [0.25, 0.15], [0.3, 0.1], [0.42, 0.1]], 9, 0.012);
      route([[0.13, 0.42], [0.25, 0.42], [0.3, 0.47], [0.42, 0.47]], 9, 0.012);
      route([[-0.1, 0.08], [-0.1, -0.15], [-0.2, -0.25], [-0.2, -0.37]], 11, 0.012);
      route([[0.0, -0.46], [0.3, -0.46], [0.4, -0.56], [0.47, -0.56]], 7, 0.012);
      route([[-0.3, 0.3], [-0.19, 0.3]], 7, 0.014);
      route([[-0.43, 0.62], [-0.26, 0.62], [-0.2, 0.56], [-0.2, 0.47]], 6, 0.012);
      route([[-0.7, -0.72], [-0.3, -0.72], [-0.22, -0.8], [0.4, -0.8]], 5, 0.012);
      route([[0.62, -0.56], [0.62, -0.42], [0.7, -0.35], [0.76, -0.35]], 5, 0.012);
      route([[0.2, 0.75], [0.2, 0.88], [0.3, 0.92]], 4, 0.012);
      // Small parts scattered over the board.
      for (let i = 0; i < 240; i++) {
        ctx.fillStyle = rand() > 0.75 ? "#6E5B44" : "#3B424E";
        ctx.fillRect(rand() * W, rand() * H, 2 + rand() * 3, 2 + rand() * 2);
      }
      // Silkscreen: outlines round the footprints, and their markings.
      ctx.strokeStyle = "rgba(196,204,216,0.6)";
      ctx.fillStyle = "rgba(196,204,216,0.72)";
      ctx.lineWidth = 1.3;
      const outline = (x: number, y: number, w: number, h: number) => ctx.strokeRect(X(x - w / 2), Y(y + h / 2), w * S, h * S);
      outline(-0.035, 0.285, 0.42, 0.46);
      [0.445, 0.512, 0.578, 0.645].forEach((x) => outline(x, 0.285, 0.05, 1.0));
      outline(-0.335, -0.415, 0.64, 0.075);
      outline(-0.5, -0.92, 0.22, 0.06);
      outline(-0.13, -0.665, 0.6, 0.18);
      outline(0.16, -0.92, 0.56, 0.15);
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      const text = (s: string, x: number, y: number, turn = false) => {
        ctx.save();
        ctx.translate(X(x), Y(y));
        if (turn) ctx.rotate(-Math.PI / 2);
        ctx.fillText(s, 0, 0);
        ctx.restore();
      };
      text("CPU", -0.24, 0.02);
      text("DDR5", 0.46, -0.32);
      text("PCIE_X16", -0.66, -0.35);
      text("PCIE_X1", -0.79, -0.86);
      text("M.2_1", -0.33, -0.555);
      text("M.2_2", 0.25, -0.82);
      text("ATX_PWR", 0.7, -0.14, true);
      text("CPU_PWR", -0.2, 0.99);
      text("CPU_FAN", 0.36, 0.93);
      text("SATA", 0.7, -0.48, true);
      text("AUDIO", -0.78, -0.62);
      text("USB", -0.78, 0.17);
      text("BIOS", 0.2, -0.38);
      ctx.font = "600 9px system-ui, sans-serif";
      ["A1", "A2", "B1", "B2"].forEach((s, i) => text(s, 0.432 + i * 0.067, -0.26));
      // Gold rings round the mounting holes.
      ctx.strokeStyle = "#C9A85A";
      ctx.lineWidth = 3;
      for (const [x, y] of SCREWS) {
        ctx.beginPath();
        ctx.arc(X(x), Y(y), 0.045 * S, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = "#2E3644";
      ctx.lineWidth = 3;
      ctx.strokeRect(1.5, 1.5, W - 3, H - 3);
    });
  });
}

const SCREWS: readonly (readonly [number, number])[] = [
  [0.76, 0.95],
  [0.76, -0.95],
  [-0.76, -0.95],
  [0.76, -0.4],
  [-0.1, 0.95],
  [-0.76, -0.3],
];

const F = 0.0125; // the board's front face

/** Black plastic on the board: memory slots, power sockets, the short slot, M.2 slot, SATA ports, headers, ports. */
const boardPlastic = () =>
  once("board-plastic", () =>
    merge(
      boxes([
        ...[0.445, 0.512, 0.578, 0.645].map((x) => [0.03, 0.95, 0.04, x, 0.285, F + 0.02] as const),
        [0.06, 0.36, 0.1, 0.75, 0.1, F + 0.05],
        [0.16, 0.05, 0.06, -0.3, 0.96, F + 0.03],
        [0.18, 0.035, 0.035, -0.5, -0.92, F + 0.0175],
        [0.03, 0.16, 0.025, -0.405, -0.665, F + 0.0125],
        ...[-0.22, -0.3, -0.38, -0.46].map((y) => [0.05, 0.05, 0.06, 0.775, y, F + 0.03] as const),
        [0.16, 0.03, 0.03, 0.58, -0.99, F + 0.015],
        [0.06, 0.03, 0.03, 0.74, -0.955, F + 0.015],
        [0.07, 0.03, 0.03, 0.3, 0.93, F + 0.015],
        // The ports behind the I/O shield
        [0.07, 0.14, 0.12, -0.865, 0.82, 0.085],
        [0.07, 0.14, 0.12, -0.865, 0.62, 0.085],
        [0.07, 0.1, 0.12, -0.865, 0.44, 0.085],
      ])
    )
  );

/** Steel on the board: the socket's frame and lever, the armored card slot, the screws, the coin cell, the SSD's post and the I/O shield. */
const boardSteel = () =>
  once("board-steel", () =>
    merge([
      ...boxes([
        [0.36, 0.03, 0.02, -0.035, 0.485, F + 0.01],
        [0.36, 0.03, 0.02, -0.035, 0.085, F + 0.01],
        [0.03, 0.4, 0.02, -0.205, 0.285, F + 0.01],
        [0.03, 0.4, 0.02, 0.135, 0.285, F + 0.01],
        [0.6, 0.045, 0.05, -0.335, -0.415, F + 0.025],
        [0.012, 0.62, 0.16, -0.885, 0.61, 0.0975],
      ]),
      ...cylinders([
        [0.008, 0.38, 0.17, 0.285, F + 0.012],
        ...SCREWS.map(([x, y]) => [0.025, 0.006, x, y, F + 0.003, Math.PI / 2] as const),
        [0.02, 0.02, 0.145, -0.665, F + 0.01, Math.PI / 2],
        [0.07, 0.012, -0.2, -0.93, F + 0.006, Math.PI / 2],
      ]),
    ])
  );

/** The memory slots' latches, in light grey. */
const boardLatches = () =>
  once("board-latches", () => merge(boxes([0.445, 0.512, 0.578, 0.645].flatMap((x) => [-0.49, 0.49].map((y) => [0.035, 0.04, 0.05, x, 0.285 + y, F + 0.03] as const)))));

/** Capacitors round the socket, and the audio section's gold ones. */
const boardCaps = () =>
  once("board-caps", () => merge(cylinders([-0.22, -0.14, -0.06, 0.02, 0.1, 0.18].map((x) => [0.02, 0.05, x, 0.53, F + 0.025, Math.PI / 2] as const), 12)));
const boardAudioCaps = () =>
  once("board-audio", () => merge(cylinders([-0.62, -0.68, -0.74].flatMap((x) => [-0.7, -0.78].map((y) => [0.022, 0.04, x, y, F + 0.02, Math.PI / 2] as const)), 12)));

/** Heatsink bases: over the power circuits (left of and above the socket), the chipset, and the second M.2 slot. */
const boardHeatsinks = () =>
  once("board-sinks", () =>
    merge(
      boxes([
        [0.12, 0.75, 0.04, -0.355, 0.36, F + 0.02],
        [0.66, 0.12, 0.04, 0.035, 0.645, F + 0.02],
        [0.3, 0.35, 0.035, 0.615, -0.74, F + 0.0175],
        [0.52, 0.12, 0.03, 0.16, -0.92, F + 0.015],
      ])
    )
  );

/** The power heatsinks' fins: thin aluminium plates standing off the bases. */
const VRM_FINS: readonly Spot[] = [
  ...Array.from({ length: 17 }, (_, i) => [-0.355, (i * 0.72) / 16, F + 0.085, 0, 0, 0, 0.12, 0.014, 0.09] as const),
  ...Array.from({ length: 15 }, (_, i) => [0.035 - 0.31 + (i * 0.62) / 14, 0.645, F + 0.085, 0, 0, 0, 0.014, 0.12, 0.09] as const),
];

/** Engraved grooves on the chipset and M.2 heatsinks. */
const boardGrooves = () =>
  once("board-grooves", () =>
    merge(
      planes([
        ...[-0.08, 0, 0.08].map((d) => [0.012, 0.3, 0.615 + d, -0.74, F + 0.0355, 0, 0, 0.5] as const),
        ...[-0.12, 0, 0.12].map((d) => [0.012, 0.11, 0.16 + d, -0.92, F + 0.0305, 0, 0, 0.6] as const),
      ])
    )
  );

/** The board on its back wall: socket, finned power heatsinks, memory and card slots, M.2 slots, the port cover and I/O shield. */
function Motherboard({ brand }: { brand: SceneBrand }) {
  const steel = brushed();
  return (
    <group>
      <mesh>
        <boxGeometry args={[1.63, 2.03, 0.025]} />
        <meshStandardMaterial {...BOARD} />
      </mesh>
      <mesh position={[0, 0, F + 0.0006]}>
        <planeGeometry args={[1.63, 2.03]} />
        <meshStandardMaterial map={boardTexture()} metalness={0.15} roughness={0.6} />
      </mesh>
      {/* Processor socket: a plastic bed in a steel frame */}
      <mesh position={[-0.035, 0.285, F + 0.006]}>
        <boxGeometry args={[0.32, 0.36, 0.012]} />
        <meshStandardMaterial color="#2C2F35" roughness={0.6} />
      </mesh>
      <mesh geometry={boardSteel()}>
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh geometry={boardPlastic()}>
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      <mesh geometry={boardLatches()}>
        <meshStandardMaterial color="#C9CCD1" roughness={0.5} />
      </mesh>
      <mesh geometry={boardCaps()}>
        <meshStandardMaterial color="#2C2F35" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh geometry={boardAudioCaps()}>
        <meshStandardMaterial color="#C8A24E" metalness={0.5} roughness={0.4} />
      </mesh>
      {/* Heatsinks: brushed aluminium, with bright fins standing off the power ones */}
      <mesh geometry={boardHeatsinks()}>
        <meshStandardMaterial {...ALU} map={steel} />
      </mesh>
      <Instanced geometry={UNIT_BOX()} at={VRM_FINS}>
        <meshStandardMaterial {...ALU} />
      </Instanced>
      <mesh geometry={boardGrooves()}>
        <meshBasicMaterial color="#2A2E35" />
      </mesh>
      {/* The cover over the back ports, with a trim in the sponsor's color */}
      <RoundedBox args={[0.38, 0.75, 0.17]} radius={0.02} smoothness={2} position={[-0.625, 0.61, F + 0.085]}>
        <meshStandardMaterial {...GUNMETAL} map={steel} />
      </RoundedBox>
      <mesh position={[-0.5, 0.61, F + 0.1705]}>
        <planeGeometry args={[0.022, 0.6]} />
        <meshStandardMaterial color={brand.primary} roughness={0.45} />
      </mesh>
    </group>
  );
}

/** The processor: a steel lid on a green base, with the gold corner mark. */
function DesktopCpu() {
  return (
    <group>
      <mesh position={[0, 0, -0.01]}>
        <boxGeometry args={[0.27, 0.3, 0.01]} />
        <meshStandardMaterial color="#20402F" roughness={0.6} />
      </mesh>
      <RoundedBox args={[0.22, 0.25, 0.02]} radius={0.006} smoothness={2} position={[0, 0, 0.005]}>
        <meshStandardMaterial color="#C3C8CF" metalness={0.9} roughness={0.3} map={brushed()} />
      </RoundedBox>
      <mesh position={[-0.12, -0.135, -0.0045]}>
        <circleGeometry args={[0.016, 3]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
    </group>
  );
}

/* ------------------------------ Liquid cooler ------------------------------ */

/** Tube paths from the pump's fittings to the radiator's end tank, in the cooler's own coordinates. */
const TUBES: V3[][] = [
  [
    [-0.07, 0.25, 0.05],
    [-0.12, 0.41, 0.18],
    [-0.4, 0.51, 0.35],
    [-0.65, 0.55, 0.4],
    [-0.73, 0.65, 0.4],
    [-0.73, 0.77, 0.4],
  ],
  [
    [0.07, 0.25, 0.05],
    [0, 0.45, 0.25],
    [-0.35, 0.51, 0.5],
    [-0.64, 0.55, 0.65],
    [-0.73, 0.67, 0.65],
    [-0.73, 0.77, 0.65],
  ],
];

const coolerTubes = () =>
  once("cooler-tubes", () =>
    merge(TUBES.map((pts) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal"), 40, 0.036, 8, false)))
  );

/** The radiator's fins: thin aluminium plates across the core, one instanced draw. */
const RAD_FINS: readonly Spot[] = Array.from({ length: 72 }, (_, i) => [-0.66 + (i * 2.44) / 71, 0.87, 0.55, 0, 0, 0, 0.006, 0.18, 0.72] as const);

/** The radiator's flat water channels, between the fins, and its side rails. */
const coolerCore = () =>
  once("cooler-core", () =>
    merge(
      boxes([
        ...Array.from({ length: 8 }, (_, i) => [2.44, 0.17, 0.012, 0.56, 0.87, 0.21 + (i * 0.68) / 7] as const),
        [2.48, 0.2, 0.03, 0.56, 0.87, 0.165],
        [2.48, 0.2, 0.03, 0.56, 0.87, 0.935],
      ])
    )
  );

const coolerFittings = () =>
  once("cooler-fittings", () =>
    merge(
      cylinders([
        [0.042, 0.07, -0.07, 0.215, 0.05],
        [0.042, 0.07, 0.07, 0.215, 0.05],
        [0.048, 0.02, -0.07, 0.25, 0.05],
        [0.048, 0.02, 0.07, 0.25, 0.05],
        [0.045, 0.06, -0.73, 0.75, 0.4],
        [0.045, 0.06, -0.73, 0.75, 0.65],
      ], 16)
    )
  );

/**
 * An all-in-one liquid cooler: the pump block on the processor (a brushed cap
 * with a light ring in the sponsor's color), two braided tubes, and a 360 mm
 * radiator along the top of the case with three accent-lit fans pushing air
 * up and out.
 */
function LiquidCooler({ brand, signal, reducedMotion }: { brand: SceneBrand; signal: string; reducedMotion: boolean }) {
  const tubeMap = useMemo(() => {
    const t = sleeve().clone();
    t.repeat.set(40, 2);
    t.needsUpdate = true;
    return t;
  }, []);
  useEffect(() => () => tubeMap.dispose(), [tubeMap]);
  const steel = brushed();
  return (
    <group>
      {/* Pump block: copper cold plate, black body, brushed cap, light ring and a dark glass top */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.2, 0.2, 0.22, 40]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>
      <mesh position={[0, 0, -0.122]}>
        <boxGeometry args={[0.24, 0.24, 0.024]} />
        <meshStandardMaterial {...COPPER} />
      </mesh>
      <mesh position={[0, 0, 0.13]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.205, 0.205, 0.045, 40]} />
        <meshStandardMaterial {...ALU} map={steel} />
      </mesh>
      <mesh position={[0, 0, 0.1535]}>
        <ringGeometry args={[0.15, 0.178, 40]} />
        <Rgb color={brand.primary} strength={1.7} phase={wave(-0.6)} still={reducedMotion} />
      </mesh>
      <mesh position={[0, 0, 0.1535]}>
        <circleGeometry args={[0.15, 40]} />
        <meshStandardMaterial {...M.gloss} />
      </mesh>
      <mesh position={[0, 0, 0.154]}>
        <ringGeometry args={[0.085, 0.092, 40]} />
        <Rgb color={brand.primary} strength={1.1} phase={wave(-0.6) + 0.6} still={reducedMotion} />
      </mesh>
      <mesh geometry={coolerFittings()}>
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      <mesh geometry={coolerTubes()}>
        <meshStandardMaterial color="#4A4F58" map={tubeMap} roughness={0.7} />
      </mesh>
      {/* Radiator: fins between flat water channels, side rails and two end tanks */}
      <Instanced geometry={UNIT_BOX()} at={RAD_FINS}>
        <meshStandardMaterial {...ALU} />
      </Instanced>
      <mesh geometry={coolerCore()}>
        <meshStandardMaterial color="#22252B" metalness={0.5} roughness={0.5} />
      </mesh>
      {[-0.73, 1.85].map((x) => (
        <RoundedBox key={x} args={[0.1, 0.22, 0.8]} radius={0.015} smoothness={2} position={[x, 0.87, 0.55]}>
          <meshStandardMaterial {...GUNMETAL} />
        </RoundedBox>
      ))}
      {/* Three fans under the radiator, blowing up through it and out the top */}
      {[-0.24, 0.56, 1.36].map((x) => (
        <group key={x} position={[x, 0.685, 0.55]} rotation={[Math.PI / 2, 0, 0]}>
          <Fan size={0.8} thick={0.17} reducedMotion={reducedMotion} rgb={signal} phase={wave(x - 0.6)} />
        </group>
      ))}
    </group>
  );
}

/* --------------------------- Memory and storage ---------------------------- */

/** Each stick's heat spreaders: a plate on each side. */
const ramPlates = () =>
  once("ram-plates", () => merge(boxes([-0.0665, 0.0665].flatMap((x) => [-1, 1].map((s) => [0.01, 0.89, 0.2, x + s * 0.017, 0, -0.02] as const)))));
/** The angular dark band printed across each spreader's outside face. */
const ramBands = () =>
  once("ram-bands", () =>
    merge(
      [-0.0665, 0.0665].flatMap((x) =>
        [-1, 1].map((s) => place(new THREE.PlaneGeometry(0.76, 0.06), x + s * 0.0221, 0.0, -0.05, 0, (s * Math.PI) / 2, Math.PI / 2 + 0.06))
      )
    )
  );
const ramCore = () =>
  once("ram-core", () =>
    merge(
      boxes([
        ...[-0.0665, 0.0665].map((x) => [0.014, 0.87, 0.2, x, 0, -0.02] as const),
        ...[-0.0665, 0.0665].map((x) => [0.05, 0.89, 0.012, x, 0, 0.086] as const),
      ])
    )
  );
const ramGold = () => once("ram-gold", () => merge(boxes([-0.0665, 0.0665].flatMap((x) => [[0.016, 0.38, 0.014, x, -0.23, -0.12] as const, [0.016, 0.44, 0.014, x, 0.2, -0.12] as const]))));

/** Two DIMMs under brushed heat spreaders, each with a lit light bar along the top and a label. */
function DesktopRam({ brand, signal, reducedMotion }: { brand: SceneBrand; signal: string; reducedMotion: boolean }) {
  const label = useSticker(COPY.stickers.desktopRam, 320, 64);
  const bar = gradient(signal, brand.primary);
  return (
    <group>
      <mesh geometry={ramPlates()}>
        <meshStandardMaterial {...ALU} map={brushed()} />
      </mesh>
      <mesh geometry={ramBands()}>
        <meshStandardMaterial color="#2B2F37" metalness={0.5} roughness={0.4} />
      </mesh>
      <mesh geometry={ramCore()}>
        <meshStandardMaterial color="#16181D" roughness={0.6} />
      </mesh>
      <mesh geometry={ramGold()}>
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {[-0.0665, 0.0665].map((x) => (
        <mesh key={x} position={[x, 0, 0.11]} rotation={[0, 0, Math.PI / 2]}>
          <boxGeometry args={[0.87, 0.04, 0.036]} />
          <Rgb map={bar} strength={1.35} phase={wave(0)} still={reducedMotion} />
        </mesh>
      ))}
      <mesh position={[0.0912, 0.05, 0.02]} rotation={[0, Math.PI / 2, Math.PI / 2]}>
        <planeGeometry args={[0.5, 0.1]} />
        <meshStandardMaterial map={label} roughness={0.65} />
      </mesh>
    </group>
  );
}

/** An M.2 2280 SSD lying flat on the board, its label facing out. */
function M2Ssd() {
  const label = useSticker(COPY.stickers.desktopSsd, 320, 100);
  return (
    <group>
      <mesh position={[0, 0, -0.007]}>
        <boxGeometry args={[0.53, 0.147, 0.006]} />
        <meshStandardMaterial color="#1D222B" roughness={0.6} />
      </mesh>
      {[-0.08, 0.1].map((x) => (
        <mesh key={x} position={[x, 0, -0.001]}>
          <boxGeometry args={[0.13, 0.11, 0.008]} />
          <meshStandardMaterial {...CHIP} />
        </mesh>
      ))}
      <mesh position={[0.02, 0, 0.0035]}>
        <planeGeometry args={[0.34, 0.11]} />
        <meshStandardMaterial map={label} roughness={0.65} />
      </mesh>
      <mesh position={[0.205, 0, -0.002]}>
        <boxGeometry args={[0.06, 0.07, 0.006]} />
        <meshStandardMaterial {...CHIP} />
      </mesh>
      <mesh position={[-0.255, 0, -0.007]}>
        <boxGeometry args={[0.02, 0.12, 0.004]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      <mesh position={[0.255, 0, -0.004]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.02, 0.02, 0.01, 12]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
    </group>
  );
}

/* ------------------------------ Graphics card ------------------------------ */

/** How far the backplate lifts and the shroud drops when the card opens up, in scene units. */
const GPU_SPLIT = 0.22;

/** The card's own board, seen from the backplate side: traces from the GPU out to its memory, and markings. */
function gpuBoardTexture() {
  return once("gpu-pcb", () => {
    const W = 512;
    const H = 200;
    const S = W / 2.0;
    const X = (x: number) => (x + 1.0) * S;
    const Z = (z: number) => (z + 0.39) * S;
    return canvasTexture(W, H, (ctx) => {
      const rand = seeded(9);
      ctx.fillStyle = "#1A1F27";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#2C3543";
      ctx.lineWidth = 1.3;
      for (const [cx, cz] of VRAM_AT) {
        for (let i = -3; i <= 3; i++) {
          ctx.beginPath();
          ctx.moveTo(X(-0.15) + i * 3, Z(0) + i * 2);
          ctx.lineTo(X(cx) + i * 3, Z(cz * 0.6) + i * 2);
          ctx.lineTo(X(cx) + i * 3, Z(cz));
          ctx.stroke();
        }
      }
      for (let i = 0; i < 160; i++) {
        ctx.fillStyle = rand() > 0.7 ? "#6E5B44" : "#3B424E";
        ctx.fillRect(rand() * W, rand() * H, 2 + rand() * 3, 2 + rand() * 2);
      }
      ctx.strokeStyle = "rgba(196,204,216,0.6)";
      ctx.fillStyle = "rgba(196,204,216,0.75)";
      ctx.lineWidth = 1.2;
      ctx.strokeRect(X(-0.36), Z(-0.21), 0.42 * S, 0.42 * S);
      ctx.font = "700 12px system-ui, sans-serif";
      ctx.textBaseline = "middle";
      ctx.fillText("GPU", X(-0.12), Z(-0.27));
      ctx.fillText("VRAM", X(0.24), Z(-0.33));
      ctx.fillText("VRAM", X(0.24), Z(0.33));
      ctx.fillText("PWR", X(0.55), Z(0.0));
    });
  });
}

/** The six memory chips (6 × 2 GB = the 12 GB of VRAM) round the GPU, in card coordinates (x, z). */
const VRAM_AT: readonly (readonly [number, number])[] = [
  [-0.45, -0.24],
  [-0.15, -0.27],
  [0.15, -0.24],
  [-0.45, 0.24],
  [-0.15, 0.27],
  [0.15, 0.24],
];
const VRAM_CHIPS: readonly Spot[] = VRAM_AT.map(([x, z]) => [x, 0.201, z, 0, 0, 0, 0.12, 0.012, 0.1] as const);
/** The power stage's chokes, in two rows toward the card's front end. */
const GPU_CHOKES: readonly Spot[] = Array.from({ length: 10 }, (_, i) => [0.4 + (i % 5) * 0.09, 0.205, i < 5 ? -0.12 : 0.12, 0, 0, 0, 0.065, 0.02, 0.065] as const);
/** The heatsink's fins, between the card's board and the shroud. */
const GPU_FINS: readonly Spot[] = Array.from({ length: 64 }, (_, i) => [-0.945 + (i * 1.89) / 63, 0.095, 0, 0, 0, 0, 0.008, 0.15, 0.78] as const);

/** The backplate's top: brushed metal, an engraved outline, a flow-through vent at the front end and screws round the GPU. */
function backplateTexture() {
  return once("gpu-backplate", () => {
    const W = 512;
    const H = 204;
    const S = W / 2.02;
    const X = (x: number) => (x + 1.01) * S;
    const Z = (z: number) => (z + 0.4) * S;
    return canvasTexture(W, H, (ctx) => {
      const rand = seeded(3);
      ctx.fillStyle = "#6A717C";
      ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < 700; i++) {
        ctx.globalAlpha = 0.05 + rand() * 0.1;
        ctx.fillStyle = rand() > 0.5 ? "#FFFFFF" : "#2A2F36";
        ctx.fillRect(rand() * W - 100, rand() * H, 60 + rand() * 200, 1);
      }
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "rgba(20,22,26,0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(X(-0.92), Z(-0.32));
      ctx.lineTo(X(0.5), Z(-0.32));
      ctx.lineTo(X(0.6), Z(-0.22));
      ctx.lineTo(X(0.6), Z(0.22));
      ctx.lineTo(X(0.5), Z(0.32));
      ctx.lineTo(X(-0.92), Z(0.32));
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = "#0B0C0F";
      for (let i = 0; i < 9; i++) {
        const x = X(0.68 + i * 0.033);
        ctx.fillRect(x, Z(-0.3), 4, 0.6 * S);
      }
      ctx.fillStyle = "#2A2E35";
      for (const [x, z] of [
        [-0.35, -0.2],
        [0.05, -0.2],
        [-0.35, 0.2],
        [0.05, 0.2],
      ]) {
        ctx.beginPath();
        ctx.arc(X(x), Z(z), 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  });
}

/** The shroud: a gunmetal frame round three fan openings, open top and bottom so the fans breathe. */
const gpuShroud = () =>
  once("gpu-shroud", () => {
    const w = 1.02;
    const d = 0.415;
    const c = 0.07;
    const shape = new THREE.Shape();
    shape.moveTo(-w + c, -d);
    shape.lineTo(w - c, -d);
    shape.lineTo(w, -d + c);
    shape.lineTo(w, d - c);
    shape.lineTo(w - c, d);
    shape.lineTo(-w + c, d);
    shape.lineTo(-w, d - c);
    shape.lineTo(-w, -d + c);
    shape.closePath();
    for (const x of [-0.66, 0, 0.66]) {
      const hole = new THREE.Path();
      hole.absarc(x, 0, 0.3, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    const b = 0.008;
    const g = new THREE.ExtrudeGeometry(shape, { depth: 0.2 - b * 2, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: 1, curveSegments: 28 });
    // Shape in x (length) and z (depth); extruded down from just under the heatsink.
    g.rotateX(Math.PI / 2);
    g.translate(0, -0.02 - b, 0);
    return g;
  });

/** Silver trims on the shroud's glass-facing edge, angled toward each end. */
const gpuTrims = () =>
  once("gpu-trims", () =>
    merge(
      boxes([
        [0.46, 0.035, 0.012, -0.72, -0.1, 0.424, 0, 0, 0.12],
        [0.46, 0.035, 0.012, 0.72, -0.1, 0.424, 0, 0, -0.12],
        [1.9, 0.012, 0.01, 0, -0.19, 0.424],
      ])
    )
  );

/**
 * A graphics card lying in its slot, as it does in a tower: backplate up,
 * three fans facing down, the heatsink's fins showing along the edge, a light
 * bar on the shroud's glass-facing edge, and the steel bracket at the back of
 * the case. Pulled apart, it opens into its layers: the backplate lifts off
 * the card's board (the GPU and its six VRAM chips) and the shroud drops away
 * from the heatsink, so the fans show from above.
 */
function GraphicsCard({ brand, signal, reducedMotion, apart }: { brand: SceneBrand; signal: string; reducedMotion: boolean; apart: boolean }) {
  const label = useSticker(COPY.stickers.desktopGpu, 320, 80);
  const top = useRef<THREE.Group>(null);
  const bottom = useRef<THREE.Group>(null);
  const k = useRef(apart ? 1 : 0);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [apart, invalidate]);
  useFrame((state, dt) => {
    const want = apart ? 1 : 0;
    if (k.current !== want) {
      const step = reducedMotion ? 1 : Math.min(dt, 1 / 30) / 0.5;
      k.current = want > k.current ? Math.min(want, k.current + step) : Math.max(want, k.current - step);
      state.invalidate();
    }
    const v = k.current;
    const e = v * v * (3 - 2 * v);
    if (top.current) top.current.position.y = e * GPU_SPLIT;
    if (bottom.current) bottom.current.position.y = -e * GPU_SPLIT;
  });
  const steel = brushed();
  return (
    <group>
      {/* Backplate, with the card's label */}
      <group ref={top}>
        <RoundedBox args={[2.02, 0.025, 0.8]} radius={0.008} smoothness={2} position={[0, 0.2075, 0]}>
          <meshStandardMaterial color="#6A717C" metalness={0.7} roughness={0.36} />
        </RoundedBox>
        <mesh position={[0, 0.2202, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.0, 0.78]} />
          <meshStandardMaterial map={backplateTexture()} metalness={0.7} roughness={0.36} />
        </mesh>
        <mesh position={[-0.35, 0.2208, 0.0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.5, 0.125]} />
          <meshStandardMaterial map={label} roughness={0.65} />
        </mesh>
      </group>

      {/* The card's own board: the GPU, its six VRAM chips, the power stage, and the gold fingers */}
      <mesh position={[0, 0.185, 0]}>
        <boxGeometry args={[2.0, 0.02, 0.78]} />
        <meshStandardMaterial color="#14171C" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0.1952, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[2.0, 0.78]} />
        <meshStandardMaterial map={gpuBoardTexture()} roughness={0.6} metalness={0.15} />
      </mesh>
      <mesh position={[-0.15, 0.199, 0]}>
        <boxGeometry args={[0.34, 0.008, 0.34]} />
        <meshStandardMaterial color="#21422F" roughness={0.55} />
      </mesh>
      <mesh position={[-0.15, 0.206, 0]}>
        <boxGeometry args={[0.2, 0.01, 0.17]} />
        <meshStandardMaterial color="#3D4352" metalness={0.75} roughness={0.18} />
      </mesh>
      <Instanced geometry={UNIT_BOX()} at={VRAM_CHIPS}>
        <meshStandardMaterial {...CHIP} />
      </Instanced>
      <Instanced geometry={UNIT_BOX()} at={GPU_CHOKES}>
        <meshStandardMaterial color="#5E646E" metalness={0.5} roughness={0.5} />
      </Instanced>
      <mesh position={[-0.5, 0.185, -0.415]}>
        <boxGeometry args={[0.6, 0.012, 0.03]} />
        <meshStandardMaterial {...GOLD} />
      </mesh>
      {/* Power socket on the edge that faces the glass */}
      <mesh position={[0.55, 0.15, 0.405]}>
        <boxGeometry args={[0.19, 0.07, 0.06]} />
        <meshStandardMaterial {...M.blackPlastic} />
      </mesh>

      {/* Heatsink: fins over a dark core, with copper heat pipes curling out at the end */}
      <mesh position={[0, 0.095, 0]}>
        <boxGeometry args={[1.9, 0.14, 0.6]} />
        <meshStandardMaterial color="#111216" roughness={0.7} />
      </mesh>
      <Instanced geometry={UNIT_BOX()} at={GPU_FINS}>
        <meshStandardMaterial {...ALU} />
      </Instanced>
      {[0.05, 0.095, 0.14].map((y) => (
        <mesh key={y} position={[0.975, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.017, 0.017, 0.7, 12]} />
          <meshStandardMaterial {...COPPER} />
        </mesh>
      ))}

      {/* Shroud and fans, with the light bar between angled silver trims */}
      <group ref={bottom}>
        <mesh geometry={gpuShroud()}>
          <meshStandardMaterial {...GUNMETAL} map={steel} />
        </mesh>
        <mesh geometry={gpuTrims()}>
          <meshStandardMaterial {...ALU} />
        </mesh>
        <mesh position={[0, -0.1, 0.425]}>
          <planeGeometry args={[0.9, 0.03]} />
          <Rgb map={gradient(brand.primary, signal)} strength={1.4} phase={wave(-0.4)} still={reducedMotion} />
        </mesh>
        {[-0.66, 0, 0.66].map((x) => (
          <group key={x} position={[x, -0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <Fan size={0.62} thick={0.08} frame={false} reducedMotion spin={false} />
          </group>
        ))}
      </group>

      {/* The bracket that screws to the back of the case, with the display ports and vents */}
      <mesh position={[-1.03, 0, 0]}>
        <boxGeometry args={[0.02, 0.52, 0.86]} />
        <meshStandardMaterial {...M.steel} />
      </mesh>
      <mesh geometry={gpuBracketHoles()}>
        <meshBasicMaterial color={HOLE} />
      </mesh>
    </group>
  );
}

const gpuBracketHoles = () =>
  once("gpu-bracket", () =>
    merge(
      planes([
        ...[-0.25, -0.08, 0.09, 0.26].map((z) => [0.1, 0.05, -1.0405, 0.1, z, 0, -Math.PI / 2] as const),
        ...[-0.3, -0.2, -0.1, 0, 0.1, 0.2, 0.3].map((z) => [0.05, 0.12, -1.0405, -0.12, z, 0, -Math.PI / 2] as const),
      ])
    )
  );

/* ------------------------------- Power supply ------------------------------ */

/** The fan grille on the power supply's top: rings and spokes over the fan, solid round the edge. */
function psuGrille() {
  return once("psu-grille", () =>
    canvasTexture(
      256,
      256,
      (ctx) => {
        // Alpha: white is metal, black is open.
        const cx = 128;
        const cy = (256 * 0.5) / 1.0;
        const R = (0.38 / 0.92) * 256;
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(0, 0, 256, 256);
        ctx.fillStyle = "#000000";
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 3;
        for (let r = 14; r < R; r += 12) {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.lineWidth = 4;
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R);
          ctx.stroke();
        }
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.arc(cx, cy, 16, 0, Math.PI * 2);
        ctx.fill();
      },
      false
    )
  );
}

/** The walls round the fan's recess in the top. */
const psuWalls = () =>
  once("psu-walls", () =>
    merge(
      boxes([
        [0.92, 0.07, 0.02, 0, 0.25, 0.49],
        [0.92, 0.07, 0.02, 0, 0.25, -0.49],
        [0.02, 0.07, 1.0, 0.45, 0.25, 0],
        [0.02, 0.07, 1.0, -0.45, 0.25, 0],
      ])
    )
  );

const psuHoles = () =>
  once("psu-holes", () =>
    merge([
      ...planes([
        ...[-0.3, -0.1, 0.1, 0.3].flatMap((z) => [-0.08, 0.08].map((y) => [0.13, 0.07, 0.4612, y - 0.04, z, 0, Math.PI / 2] as const)),
        [0.14, 0.09, -0.4612, 0.0, -0.25, 0, -Math.PI / 2],
      ]),
    ])
  );

/**
 * A sealed power supply: its fan and grille on top, its warning label facing
 * the glass, its cable sockets facing the front.
 */
function PowerSupply({ reducedMotion }: { reducedMotion: boolean }) {
  const label = useSticker(COPY.stickers.desktopPsu, 360, 120, "#C9CCD1", "#1B1C1F", false);
  const body = { color: "#2A2D33", metalness: 0.45, roughness: 0.55 } as const;
  return (
    <group>
      <RoundedBox args={[0.92, 0.5, 1.0]} radius={0.02} smoothness={2} position={[0, -0.035, 0]}>
        <meshStandardMaterial {...body} />
      </RoundedBox>
      <mesh geometry={psuWalls()}>
        <meshStandardMaterial {...body} />
      </mesh>
      <mesh position={[0, 0.2152, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.88, 0.96]} />
        <meshStandardMaterial color="#0C0D10" roughness={0.8} />
      </mesh>
      <group position={[0, 0.245, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <Fan size={0.78} thick={0.05} frame={false} reducedMotion={reducedMotion} />
      </group>
      <mesh position={[0, 0.2855, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.92, 1.0]} />
        <meshStandardMaterial {...body} alphaMap={psuGrille()} alphaTest={0.5} />
      </mesh>
      <mesh position={[0, 0.0, 0.502]}>
        <planeGeometry args={[0.66, 0.22]} />
        <meshStandardMaterial map={label} roughness={0.65} />
      </mesh>
      <mesh geometry={psuHoles()}>
        <meshBasicMaterial color={HOLE} />
      </mesh>
    </group>
  );
}

/* --------------------------------- Airflow --------------------------------- */

/** Paths air takes through the closed case: in at the front, out the back and up through the radiator. */
const AIR: V3[][] = [
  [
    [2.3, 1.55, 0.3],
    [1.0, 1.7, 0.3],
    [-0.2, 2.1, 0.32],
    [-1.0, 2.35, 0.3],
    [-2.0, 2.35, 0.3],
  ],
  [
    [2.3, 2.35, 0.25],
    [0.9, 2.45, 0.25],
    [0.25, 2.75, 0.3],
    [0.1, 3.55, 0.3],
  ],
  [
    [2.3, 0.75, 0.35],
    [0.9, 0.85, 0.5],
    [-0.4, 1.0, 0.55],
    [-0.75, 1.9, 0.5],
    [-0.4, 2.75, 0.4],
    [-0.45, 3.55, 0.35],
  ],
];

/** Where the airflow's words sit on the stage. */
export const AIR_LABELS: { id: string; text: string; at: V3 }[] = [
  { id: "air-in", text: COPY.desktop.air.in, at: [2.45, 2.95, 0.3] },
  { id: "air-out", text: COPY.desktop.air.out, at: [-2.1, 2.95, 0.3] },
];

/**
 * Air moving through the case, drawn in the signal color: dots along each
 * path and an arrowhead where it leaves, so the direction reads even when
 * motion is reduced and the dots sit still.
 */
export function Airflow({ color }: { color: string }) {
  const paths = useMemo(() => AIR.map((pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal")), []);
  const heads = useMemo(
    () =>
      paths.map((c) => {
        const end = c.getPointAt(1);
        const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), c.getTangentAt(1).normalize());
        return { end, q };
      }),
    [paths]
  );
  return (
    <group>
      {paths.map((c, i) => (
        <Packets key={i} curve={c} color={color} count={6} speed={0.16} seed={i * 0.21} size={0.045} />
      ))}
      {heads.map((h, i) => (
        <mesh key={i} position={h.end} quaternion={h.q}>
          <coneGeometry args={[0.08, 0.18, 16]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}
