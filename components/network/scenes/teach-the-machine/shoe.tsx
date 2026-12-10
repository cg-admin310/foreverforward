"use client";

// Two shoes built in code, so they read at a glance from above and at an
// angle:
//
// - A low running shoe: a foam sole with a rocker (heel and toe curve up off
//   the table), a breathable mesh upper, a swoosh-like stripe in the label
//   color down each side, laces.
// - A high-top basketball shoe: a thick, flat cupsole, a padded ankle collar,
//   eyelets up the laces, and an ankle strap when it's a high-top.
//
// The two numbers the machine knows shape every shoe: the collar rises with
// the ankle number and the sole thickens with the weight. About 0.62 long.

import { useEffect, useMemo } from "react";
import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { M } from "../kit";

export type ShoeType = "run" | "hoop";

const HEEL = -0.31;
const TOE = 0.31;
const SOLE_BEVEL = 0.01;
const UPPER_BEVEL = 0.018;
const UPPER_BEVEL_T = 0.022;

const clamp01 = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => {
  const c = clamp01(t);
  return c * c * (3 - 2 * c);
};

/** Narrower at the toe and heel, pinched a little at the arch, as a foot is. */
function taper(x: number): number {
  let f = 1;
  if (x > 0.1) f *= 1 - 0.5 * Math.min(1, (x - 0.1) / 0.21) ** 2;
  if (x < -0.2) f *= 1 - 0.3 * Math.min(1, (-0.2 - x) / 0.11) ** 2;
  f *= 1 - 0.07 * Math.exp(-(((x + 0.03) / 0.07) ** 2));
  return f;
}

/** The shoe's side profile as functions of x (heel to toe). */
function profile(type: ShoeType, ankle: number, weight: number) {
  const run = type === "run";
  const thick = run ? 0.04 + weight * 0.07 : 0.055 + weight * 0.075;
  const bottom = (x: number) =>
    run
      ? // Rocker: curves up at the toe and the heel.
        0.05 * Math.max(0, (x - 0.08) / 0.23) ** 2 + 0.03 * Math.max(0, (-0.18 - x) / 0.13) ** 2
      : // A cupsole is flat, with a little toe spring.
        0.03 * Math.max(0, (x - 0.14) / 0.17) ** 2 + 0.008 * Math.max(0, (-0.24 - x) / 0.07) ** 2;
  const top = (x: number) => bottom(x) + thick * (1 - (run ? 0.3 : 0.12) * ((x - HEEL) / (TOE - HEEL)));
  const collar = run ? 0.1 + ankle * 0.3 : 0.14 + ankle * 0.36;
  const vamp = run ? 0.12 : 0.15;
  const xToe = TOE - 0.02 - UPPER_BEVEL;
  const xHeel = HEEL + 0.012 + UPPER_BEVEL;
  const xThroat = -0.01;
  const xAnkle = -0.09;
  /** Height of the upper's top edge above the sole. */
  const height = (x: number) => {
    let h: number;
    if (x >= xThroat) {
      const t = clamp01((xToe - x) / (xToe - xThroat));
      h = 0.03 + (vamp - 0.03) * (1 - (1 - t) ** 1.8);
    } else if (x >= xAnkle) {
      h = vamp + (collar * 0.9 - vamp) * smooth((xThroat - x) / (xThroat - xAnkle));
    } else {
      h = collar * 0.9 + collar * 0.1 * clamp01((xAnkle - x) / (xAnkle - xHeel));
    }
    // A heel pull tab on the runner.
    if (run) h += 0.022 * Math.exp(-(((x - xHeel) / 0.022) ** 2));
    return h;
  };
  /** The top surface of the upper, in shoe space. */
  const roof = (x: number) => top(x) + height(x);
  const slope = (x: number) => Math.atan2(roof(x + 0.005) - roof(x - 0.005), 0.01);
  return { run, thick, bottom, top, height, roof, slope, collar, xToe, xHeel, xThroat, xAnkle };
}

type Profile = ReturnType<typeof profile>;

/** Samples [a, b] into n+1 xs. */
const xsBetween = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

/**
 * Extrudes a side profile across the shoe's width, narrows it like a foot,
 * and smooths it so it shades as one soft surface.
 */
function extrudeSide(points: [number, number][], width: number, bevelT: number, bevelS: number, uvScale: number): THREE.BufferGeometry {
  const shape = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
  const depth = Math.max(0.01, width - bevelT * 2);
  const raw = new THREE.ExtrudeGeometry(shape, {
    depth,
    steps: 1,
    bevelEnabled: true,
    bevelThickness: bevelT,
    bevelSize: bevelS,
    bevelSegments: 3,
  });
  raw.translate(0, 0, -depth / 2);
  raw.deleteAttribute("normal");
  raw.deleteAttribute("uv");
  const pos = raw.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, pos.getZ(i) * taper(pos.getX(i)));
  const geo = mergeVertices(raw, 1e-4);
  raw.dispose();
  geo.clearGroups();
  geo.computeVertexNormals();
  // Project a texture from the side, or from above on surfaces that face up.
  const n = geo.getAttribute("normal") as THREE.BufferAttribute;
  const p = geo.getAttribute("position") as THREE.BufferAttribute;
  const uv = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) {
    const up = Math.abs(n.getY(i)) > 0.7;
    uv[i * 2] = p.getX(i) * uvScale;
    uv[i * 2 + 1] = (up ? p.getZ(i) : p.getY(i)) * uvScale;
  }
  geo.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  return geo;
}

function soleGeometry(pr: Profile, width: number): THREE.BufferGeometry {
  const a = HEEL + SOLE_BEVEL;
  const b = TOE - SOLE_BEVEL;
  const pts: [number, number][] = [];
  for (const x of xsBetween(a, b, 28)) pts.push([x, pr.bottom(x)]);
  pts.push([b + 0.012, (pr.bottom(b) + pr.top(b)) / 2]);
  for (const x of xsBetween(b, a, 28)) pts.push([x, pr.top(x)]);
  pts.push([a - 0.012, (pr.bottom(a) + pr.top(a)) / 2]);
  return extrudeSide(pts, width, SOLE_BEVEL, SOLE_BEVEL, 1);
}

/** A thin band of rubber along the bottom edge. */
function outsoleGeometry(pr: Profile, width: number): THREE.BufferGeometry {
  const a = HEEL + SOLE_BEVEL;
  const b = TOE - SOLE_BEVEL;
  const pts: [number, number][] = [];
  for (const x of xsBetween(a, b, 24)) pts.push([x, pr.bottom(x) - 0.002]);
  for (const x of xsBetween(b, a, 24)) pts.push([x, pr.bottom(x) + 0.016]);
  return extrudeSide(pts, width + 0.006, SOLE_BEVEL, SOLE_BEVEL, 1);
}

function upperGeometry(pr: Profile, width: number): THREE.BufferGeometry {
  const pts: [number, number][] = [];
  // Along the bottom, sunk a little into the sole.
  for (const x of xsBetween(pr.xHeel, pr.xToe, 24)) pts.push([x, pr.top(x) - 0.012]);
  // Up the toe and back along the top edge, inset by the bevel it will grow.
  for (const x of xsBetween(pr.xToe, pr.xHeel, 48)) pts.push([x, pr.top(x) + Math.max(0.012, pr.height(x) - UPPER_BEVEL)]);
  return extrudeSide(pts, width, UPPER_BEVEL_T, UPPER_BEVEL, 1);
}

/** A swoosh-like stripe on both sides of the runner. */
function stripeGeometry(pr: Profile, side: number): THREE.BufferGeometry {
  const P0 = new THREE.Vector2(-0.235, pr.top(-0.235) + pr.height(-0.235) * 0.62);
  const P1 = new THREE.Vector2(0.02, pr.top(0.02) + 0.018);
  const P2 = new THREE.Vector2(0.1, pr.top(0.1) + pr.height(0.1) * 0.78);
  const curve = new THREE.QuadraticBezierCurve(P0, P1, P2);
  const upper: THREE.Vector2[] = [];
  const lower: THREE.Vector2[] = [];
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const c = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const normal = new THREE.Vector2(-tan.y, tan.x);
    const w = 0.003 + 0.016 * t ** 1.3;
    upper.push(c.clone().addScaledVector(normal, w));
    lower.push(c.clone().addScaledVector(normal, -w));
  }
  const shape = new THREE.Shape([...upper, ...lower.reverse()]);
  const one = new THREE.ShapeGeometry(shape, 1);
  const pos = one.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) pos.setZ(i, side * taper(pos.getX(i)));
  one.computeVertexNormals();
  const mirrored = one.clone();
  mirrored.scale(1, 1, -1);
  const merged = mergeGeometries([one, mirrored]);
  one.dispose();
  mirrored.dispose();
  return merged;
}

/** Laces across the vamp, as a row of flat bars following its slope. */
function laceGeometry(pr: Profile, width: number, count: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const from = pr.xThroat + 0.03;
  const to = 0.16;
  for (let i = 0; i < count; i++) {
    const x = from + ((to - from) * i) / Math.max(1, count - 1);
    const g = new THREE.BoxGeometry(0.013, 0.008, width * 0.44 * taper(x));
    g.rotateZ(pr.slope(x));
    g.translate(x, pr.roof(x) + 0.002, 0);
    parts.push(g);
  }
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}

/** Metal eyelets either side of the laces, for the basketball shoe. */
function eyeletGeometry(pr: Profile, width: number, count: number): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const from = pr.xThroat + 0.03;
  const to = 0.16;
  for (let i = 0; i < count; i++) {
    const x = from + ((to - from) * i) / Math.max(1, count - 1);
    for (const s of [-1, 1]) {
      const g = new THREE.CylinderGeometry(0.009, 0.009, 0.006, 10);
      g.rotateZ(pr.slope(x));
      g.translate(x, pr.roof(x) - 0.001, s * width * 0.27 * taper(x));
      parts.push(g);
    }
  }
  const merged = mergeGeometries(parts);
  parts.forEach((g) => g.dispose());
  return merged;
}

interface Built {
  sole: THREE.BufferGeometry;
  outsole: THREE.BufferGeometry;
  upper: THREE.BufferGeometry;
  stripe: THREE.BufferGeometry | null;
  laces: THREE.BufferGeometry;
  eyelets: THREE.BufferGeometry | null;
  /** The foot opening and its padded rim. */
  opening: { x: number; y: number; tilt: number; len: number; wid: number };
  /** The ankle strap, on a high-top. */
  strap: { x: number; y: number; tilt: number; wid: number } | null;
}

function buildShoe(type: ShoeType, ankle: number, weight: number): Built {
  const pr = profile(type, ankle, weight);
  const width = pr.run ? 0.25 : 0.27;
  const upperW = width * 0.9;
  const ox = (pr.xAnkle + pr.xHeel) / 2 + 0.008;
  const sx = pr.xAnkle - 0.015;
  return {
    sole: soleGeometry(pr, width),
    outsole: outsoleGeometry(pr, width),
    upper: upperGeometry(pr, upperW),
    stripe: pr.run ? stripeGeometry(pr, upperW / 2 + 0.004) : null,
    laces: laceGeometry(pr, upperW, pr.run ? 5 : 6),
    eyelets: pr.run ? null : eyeletGeometry(pr, upperW, 6),
    opening: {
      x: ox,
      y: pr.roof(ox) + 0.002,
      tilt: Math.atan2(pr.roof(pr.xAnkle) - pr.roof(pr.xHeel + 0.02), pr.xAnkle - pr.xHeel - 0.02),
      len: (pr.xAnkle - pr.xHeel) * 0.86,
      wid: upperW * 0.58,
    },
    strap: !pr.run && ankle > 0.45 ? { x: sx, y: pr.roof(sx), tilt: pr.slope(sx), wid: upperW * taper(sx) + 0.03 } : null,
  };
}

function disposeShoe(b: Built) {
  for (const g of [b.sole, b.outsole, b.upper, b.stripe, b.laces, b.eyelets]) g?.dispose();
}

/*
 * Shoe shapes are shared. Both numbers are rounded to 5% steps (a difference
 * nobody can see), and every shoe of the same kind and step uses one set of
 * geometry: the ghost preview, a shoe on the table and its twin. A shape is
 * disposed a moment after the last shoe using it goes, unless another picks
 * it up first (the ghost sweeping back over a spot).
 */
const STEPS = 20;
const quantize = (v: number) => Math.round(clamp01(v) * STEPS) / STEPS;

interface CacheEntry {
  built: Built;
  users: number;
  pending: ReturnType<typeof setTimeout> | null;
}
const shapes = new Map<string, CacheEntry>();

function release(key: string, entry: CacheEntry) {
  entry.pending = null;
  if (entry.users > 0) return;
  disposeShoe(entry.built);
  if (shapes.get(key) === entry) shapes.delete(key);
}

function shapeFor(key: string, type: ShoeType, ankle: number, weight: number): CacheEntry {
  const hit = shapes.get(key);
  if (hit) return hit;
  const entry: CacheEntry = { built: buildShoe(type, ankle, weight), users: 0, pending: null };
  shapes.set(key, entry);
  // A render that never reaches the screen leaves no holder; clear it up.
  entry.pending = setTimeout(() => release(key, entry), 2000);
  return entry;
}

function holdShape(key: string, entry: CacheEntry): () => void {
  entry.users += 1;
  if (entry.pending) {
    clearTimeout(entry.pending);
    entry.pending = null;
  }
  return () => {
    entry.users -= 1;
    if (entry.users > 0) return;
    entry.pending = setTimeout(() => release(key, entry), 1500);
  };
}

/** The shared shape for a shoe of this kind and these two numbers. */
function useShoeShape(type: ShoeType, ankle: number, weight: number): Built {
  const a = quantize(ankle);
  const w = quantize(weight);
  const key = `${type}|${a}|${w}`;
  const entry = useMemo(() => shapeFor(key, type, a, w), [key, type, a, w]);
  useEffect(() => holdShape(key, entry), [key, entry]);
  return entry.built;
}

/** The small "breathable mesh" print for the runner's upper, drawn once. */
export function useMeshTexture(): THREE.CanvasTexture {
  const tex = useMemo(() => {
    const n = 64;
    const canvas = document.createElement("canvas");
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#FFFFFF";
      ctx.fillRect(0, 0, n, n);
      ctx.fillStyle = "#8C8C8C";
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          ctx.beginPath();
          ctx.arc(x * 16 + (y % 2 ? 8 : 0), y * 16 + 8, 4.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    // UVs are in shoe units (a shoe is about 0.6 long): about 25 cells heel to toe.
    t.repeat.set(40, 40);
    t.anisotropy = 4;
    return t;
  }, []);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

const MIDSOLE = "#F1EFEA";
const RUBBER = "#2A2C31";
const LACE = "#F4F3EF";

/**
 * One shoe, standing on y = 0, toe toward +x. `ghost` draws it as a
 * see-through preview in one color.
 */
export function ShoeModel({
  type,
  ankle,
  weight,
  color,
  mesh,
  ghost = false,
}: {
  type: ShoeType;
  ankle: number;
  weight: number;
  color: string;
  mesh?: THREE.Texture;
  ghost?: boolean;
}) {
  const built = useShoeShape(type, ankle, weight);
  // The upper is the label color, deepened a little so the stripe and collar stand out.
  const upperColor = useMemo(
    () => `#${new THREE.Color(color).lerp(new THREE.Color(type === "run" ? "#2B2E35" : "#1E2026"), type === "run" ? 0.4 : 0.22).getHexString()}`,
    [color, type]
  );
  const { opening: o, strap } = built;

  if (ghost) {
    const mat = <meshStandardMaterial color={color} transparent opacity={0.42} depthWrite={false} roughness={0.5} />;
    return (
      <group position={[0, SOLE_BEVEL, 0]}>
        <mesh geometry={built.sole}>{mat}</mesh>
        <mesh geometry={built.upper}>{mat}</mesh>
      </group>
    );
  }

  return (
    <group position={[0, SOLE_BEVEL, 0]}>
      <mesh geometry={built.sole}>
        <meshStandardMaterial color={MIDSOLE} roughness={0.62} />
      </mesh>
      <mesh geometry={built.outsole}>
        <meshStandardMaterial color={RUBBER} roughness={0.9} />
      </mesh>
      <mesh geometry={built.upper}>
        {type === "run" ? (
          <meshStandardMaterial color={upperColor} map={mesh ?? null} roughness={0.85} />
        ) : (
          <meshStandardMaterial color={upperColor} roughness={0.42} metalness={0.02} />
        )}
      </mesh>
      {built.stripe && (
        <mesh geometry={built.stripe}>
          <meshStandardMaterial color={color} roughness={0.35} side={THREE.DoubleSide} />
        </mesh>
      )}
      <mesh geometry={built.laces}>
        <meshStandardMaterial color={LACE} roughness={0.7} />
      </mesh>
      {built.eyelets && (
        <mesh geometry={built.eyelets}>
          <meshStandardMaterial {...M.steel} />
        </mesh>
      )}
      {/* Foot opening and padded collar */}
      <group position={[o.x, o.y, 0]} rotation={[0, 0, o.tilt]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[o.len / 2, o.wid / 2, 1]}>
          <circleGeometry args={[1, 28]} />
          <meshStandardMaterial color="#121316" roughness={0.95} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[o.len / 2 + 0.008, o.wid / 2 + 0.008, 0.11]}>
          <torusGeometry args={[1, 0.14, 8, 32]} />
          <meshStandardMaterial color={type === "hoop" ? color : upperColor} roughness={0.7} />
        </mesh>
      </group>
      {strap && (
        <group position={[strap.x, strap.y, 0]} rotation={[0, 0, strap.tilt]}>
          <mesh position={[0, -0.045, 0]}>
            <boxGeometry args={[0.07, 0.11, strap.wid]} />
            <meshStandardMaterial color={color} roughness={0.5} />
          </mesh>
          <mesh position={[0, -0.06, strap.wid / 2 + 0.004]}>
            <boxGeometry args={[0.04, 0.03, 0.008]} />
            <meshStandardMaterial {...M.steel} />
          </mesh>
        </group>
      )}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The two strangers: shoes the machine was never shown anything like
 * ------------------------------------------------------------------------- */

const LEATHER = "#7A5232";
const LEATHER_DARK = "#5C3B22";
const LUG = "#1E1F22";
const WELT = "#B48A5A";

/**
 * A hiking boot: a deep-lugged rubber sole on a stitched welt, a leather
 * upper that climbs well above the ankle, a darker toe cap and heel counter,
 * speed hooks up the laces and a pull loop at the back.
 */
function buildBoot() {
  const pr = profile("hoop", 1, 1);
  const width = 0.28;
  const upperW = width * 0.9;
  const parts = {
    sole: soleGeometry(pr, width),
    welt: outsoleGeometry(pr, width + 0.012),
    upper: upperGeometry(pr, upperW),
    laces: laceGeometry(pr, upperW, 6),
    hooks: eyeletGeometry(pr, upperW, 6),
    lugs: (() => {
      // Square lugs along both edges and across the middle of the tread.
      const out: THREE.BufferGeometry[] = [];
      for (let i = 0; i < 9; i++) {
        const x = HEEL + 0.05 + i * 0.065;
        for (const z of [-1, 0, 1]) {
          if (z === 0 && i % 2) continue;
          const g = new THREE.BoxGeometry(0.04, 0.026, 0.05);
          g.translate(x, pr.bottom(x) - 0.004, z * (width / 2 - 0.03) * taper(x));
          out.push(g);
        }
      }
      const merged = mergeGeometries(out);
      out.forEach((g) => g.dispose());
      return merged;
    })(),
    /** A scuff cap over the toe: the front of the upper, a little proud of it. */
    cap: (() => {
      const pts: [number, number][] = [];
      for (const x of xsBetween(0.12, pr.xToe, 10)) pts.push([x, pr.top(x) - 0.01]);
      for (const x of xsBetween(pr.xToe, 0.12, 10)) pts.push([x, pr.top(x) + Math.max(0.012, Math.min(0.07, pr.height(x) - UPPER_BEVEL))]);
      return extrudeSide(pts, upperW + 0.012, UPPER_BEVEL_T, UPPER_BEVEL, 1);
    })(),
    /** A heel counter wrapped round the back. */
    counter: (() => {
      const pts: [number, number][] = [];
      for (const x of xsBetween(pr.xHeel, pr.xHeel + 0.11, 8)) pts.push([x, pr.top(x) - 0.01]);
      for (const x of xsBetween(pr.xHeel + 0.11, pr.xHeel, 8)) pts.push([x, pr.top(x) + 0.09]);
      return extrudeSide(pts, upperW + 0.012, UPPER_BEVEL_T, UPPER_BEVEL, 1);
    })(),
  };
  const ox = (pr.xAnkle + pr.xHeel) / 2 + 0.008;
  return {
    parts,
    opening: {
      x: ox,
      y: pr.roof(ox) + 0.002,
      tilt: Math.atan2(pr.roof(pr.xAnkle) - pr.roof(pr.xHeel + 0.02), pr.xAnkle - pr.xHeel - 0.02),
      len: (pr.xAnkle - pr.xHeel) * 0.86,
      wid: upperW * 0.58,
    },
    loop: { x: pr.xHeel + 0.01, y: pr.roof(pr.xHeel + 0.01) },
  };
}

export function BootModel() {
  const b = useMemo(() => buildBoot(), []);
  useEffect(() => () => Object.values(b.parts).forEach((g) => g.dispose()), [b]);
  const { opening: o, loop } = b;
  return (
    <group position={[0, SOLE_BEVEL + 0.02, 0]}>
      <mesh geometry={b.parts.lugs}>
        <meshStandardMaterial color={LUG} roughness={0.95} />
      </mesh>
      <mesh geometry={b.parts.sole}>
        <meshStandardMaterial color={LUG} roughness={0.9} />
      </mesh>
      <mesh geometry={b.parts.welt} position={[0, 0.045, 0]}>
        <meshStandardMaterial color={WELT} roughness={0.75} />
      </mesh>
      <mesh geometry={b.parts.upper}>
        <meshStandardMaterial color={LEATHER} roughness={0.78} />
      </mesh>
      <mesh geometry={b.parts.cap}>
        <meshStandardMaterial color={LEATHER_DARK} roughness={0.7} />
      </mesh>
      <mesh geometry={b.parts.counter}>
        <meshStandardMaterial color={LEATHER_DARK} roughness={0.7} />
      </mesh>
      <mesh geometry={b.parts.laces}>
        <meshStandardMaterial color="#B23A2A" roughness={0.7} />
      </mesh>
      <mesh geometry={b.parts.hooks}>
        <meshStandardMaterial {...M.darkMetal} />
      </mesh>
      <group position={[o.x, o.y, 0]} rotation={[0, 0, o.tilt]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} scale={[o.len / 2, o.wid / 2, 1]}>
          <circleGeometry args={[1, 28]} />
          <meshStandardMaterial color="#121316" roughness={0.95} />
        </mesh>
        <mesh rotation={[Math.PI / 2, 0, 0]} scale={[o.len / 2 + 0.01, o.wid / 2 + 0.01, 0.14]}>
          <torusGeometry args={[1, 0.16, 8, 32]} />
          <meshStandardMaterial color="#3B2A1D" roughness={0.85} />
        </mesh>
      </group>
      {/* Pull loop at the back of the collar */}
      <mesh position={[loop.x - 0.012, loop.y + 0.01, 0]} rotation={[0, Math.PI / 2, 0]}>
        <torusGeometry args={[0.028, 0.007, 6, 16, Math.PI]} />
        <meshStandardMaterial color="#B23A2A" roughness={0.7} />
      </mesh>
    </group>
  );
}

const FOAM = "#F2C14E";
const FOAM_BASE = "#2F6FD6";
const STRAP = "#1F3E73";

/**
 * A flip-flop: a foot-shaped foam sole in two layers, a toe post, and a
 * Y strap that rises over the foot to both sides.
 */
function buildFlipFlop() {
  const outline = (inset: number) => {
    const shape = new THREE.Shape();
    const xs = xsBetween(HEEL + 0.01, TOE - 0.01, 32);
    const half = (x: number) => Math.max(0.01, 0.125 * taper(x) - inset);
    shape.moveTo(xs[0], 0);
    xs.forEach((x) => shape.lineTo(x, half(x)));
    shape.quadraticCurveTo(TOE + 0.012, 0, xs[xs.length - 1], -half(xs[xs.length - 1]));
    [...xs].reverse().forEach((x) => shape.lineTo(x, -half(x)));
    shape.quadraticCurveTo(HEEL - 0.012, 0, xs[0], half(xs[0]));
    return shape;
  };
  const slab = (inset: number, depth: number, y: number) => {
    const g = new THREE.ExtrudeGeometry(outline(inset), { depth, steps: 1, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2, curveSegments: 6 });
    // The shape is drawn in x/z (top view): lay it flat.
    g.rotateX(Math.PI / 2);
    g.translate(0, y + depth, 0);
    return g;
  };
  const post = new THREE.Vector3(0.17, 0.035, 0);
  const strap = (side: number) =>
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([post, new THREE.Vector3(0.11, 0.075, side * 0.05), new THREE.Vector3(0.02, 0.06, side * 0.1), new THREE.Vector3(-0.03, 0.032, side * 0.115)]),
      24,
      0.011,
      8,
      false
    );
  return {
    base: slab(0, 0.018, 0),
    bed: slab(0.008, 0.012, 0.018),
    left: strap(-1),
    right: strap(1),
    post: (() => {
      const g = new THREE.CylinderGeometry(0.008, 0.01, 0.04, 10);
      g.translate(post.x, 0.03 + 0.02, 0);
      return g;
    })(),
  };
}

export function FlipFlopModel() {
  const f = useMemo(() => buildFlipFlop(), []);
  useEffect(() => () => Object.values(f).forEach((g) => g.dispose()), [f]);
  return (
    <group>
      <mesh geometry={f.base}>
        <meshStandardMaterial color={FOAM_BASE} roughness={0.8} />
      </mesh>
      <mesh geometry={f.bed}>
        <meshStandardMaterial color={FOAM} roughness={0.7} />
      </mesh>
      <mesh geometry={f.left}>
        <meshStandardMaterial color={STRAP} roughness={0.55} />
      </mesh>
      <mesh geometry={f.right}>
        <meshStandardMaterial color={STRAP} roughness={0.55} />
      </mesh>
      <mesh geometry={f.post}>
        <meshStandardMaterial color={STRAP} roughness={0.55} />
      </mesh>
    </group>
  );
}
