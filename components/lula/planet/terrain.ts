// The shape of a little planet: hills, a sea, and seams in the ground where the
// light inside gets out. All of it is made here, so there's nothing to download.

import * as THREE from "three";
import { mergeGeometries, mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng } from "@/lib/lula/math";

const hash = (x: number, y: number, z: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const ramp = (a: number, b: number, x: number) => ease(Math.max(0, Math.min(1, (x - a) / (b - a))));
function noise(x: number, y: number, z: number) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
  const c = (a: number, b: number) => mix(mix(hash(i, j + a, k + b), hash(i + 1, j + a, k + b), u), 0, 0);
  return mix(mix(c(0, 0), c(1, 0), v), mix(c(0, 1), c(1, 1), v), w);
}
const fbm = (d: THREE.Vector3, f: number, n: number, o = 0) => {
  let [s, a, t] = [0, 0.5, 0];
  for (let q = 0; q < n; q++, f *= 2.05, a *= 0.5) (s += a * noise(d.x * f + o + 40, d.y * f + o + 40, d.z * f + o + 40)), (t += a);
  return s / t;
};

/** Height over the sea, in radii. Below zero is under water. */
export function heightAt(d: THREE.Vector3) {
  const land = (fbm(d, 1.55, 4) - 0.475) * 1.5;
  const peaks = land > 0.03 ? Math.pow(Math.max(0, 1 - Math.abs(fbm(d, 2.5, 3, 9) - 0.5) * 5), 2) * ramp(0.05, 0.3, land) : 0;
  return land > 0 ? 0.012 + Math.pow(land, 1.15) * 0.3 + peaks * 0.2 : Math.max(-0.1, land * 0.55);
}
/** 1 in the middle of a seam, 0 away from one. */
export const seamAt = (d: THREE.Vector3) => ramp(0.93, 0.992, 1 - Math.abs(fbm(d, 1.9, 2, 23) - 0.5) * 2) * ramp(0.42, 0.56, fbm(d, 1.3, 2, 57));

const C = (h: string) => new THREE.Color(h);
const [SEABED, SAND, GRASS, MEADOW, WOODS, ROCK, CLIFF, SNOW, EMBER] = ["#2fb7b0", "#f4dba0", "#7fd257", "#b6e067", "#2f9e57", "#a98f7c", "#7d6a72", "#fffaf0", "#ff9a3d"].map(C);

/** The ground, for a planet one unit across from the middle to the sea. */
export function ground(detail: number) {
  const base = new THREE.IcosahedronGeometry(1, detail);
  base.deleteAttribute("uv");
  base.deleteAttribute("normal");
  const g = mergeVertices(base, 1e-5);
  base.dispose();
  const p = g.attributes.position;
  const color = new Float32Array(p.count * 3);
  const seam = new Float32Array(p.count);
  const d = new THREE.Vector3();
  const c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize();
    const h = heightAt(d);
    const s = seamAt(d);
    const n = fbm(d, 6, 2, 3);
    if (h < 0.006) c.copy(SEABED).lerp(SAND, ramp(-0.035, 0.006, h));
    else {
      c.copy(SAND).lerp(GRASS, ramp(0.012, 0.024, h));
      c.lerp(MEADOW, ramp(0.5, 0.66, n) * 0.85).lerp(WOODS, ramp(0.045, 0.1, h) * ramp(0.62, 0.38, n));
      c.lerp(ROCK, ramp(0.14, 0.18, h)).lerp(CLIFF, ramp(0.18, 0.23, h) * 0.6).lerp(SNOW, ramp(0.235, 0.262, h));
    }
    c.lerp(EMBER, Math.min(0.85, s * 1.1)).toArray(color, i * 3);
    seam[i] = s;
    const r = 1 + h - s * 0.028;
    p.setXYZ(i, d.x * r, d.y * r, d.z * r);
  }
  g.setAttribute("color", new THREE.BufferAttribute(color, 3));
  g.setAttribute("aSeam", new THREE.BufferAttribute(seam, 1));
  g.computeVertexNormals();
  return g;
}

/* ---------- What grows ---------- */

export interface Glow {
  uTime: { value: number };
  /** How much of the planet is alive: 0 is bare rock, 1 is green all the way round. */
  uLife: { value: number };
  /** Where life starts spreading from. */
  uFrom: { value: THREE.Vector3 };
}
const LIFE = /* glsl */ `
uniform float uLife; uniform vec3 uFrom; uniform float uTime;
float alive(vec3 d) {
  float edge = sin(d.x * 9.0 + d.y * 5.0) * 0.07 + sin(d.z * 13.0 - d.x * 4.0) * 0.05;
  return smoothstep(0.0, 0.3, uLife * 2.45 - (1.0 - dot(d, uFrom)) + edge * step(0.01, uLife));
}`;

/** Bare rock where life hasn't reached, and lit seams everywhere. */
export function groundMaterial(u: Glow) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>\nattribute float aSeam; varying float vSeam; varying float vLife; varying vec3 vDir;${LIFE}`)
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSeam = aSeam; vDir = normalize(position); vLife = alive(vDir);");
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying float vSeam; varying float vLife; varying vec3 vDir; uniform float uTime;")
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat grey = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));\ndiffuseColor.rgb = mix(mix(vec3(0.075, 0.05, 0.11), vec3(0.36, 0.23, 0.27), grey), diffuseColor.rgb, vLife);")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\nfloat beat = 0.86 + 0.14 * sin(uTime * 1.1 + vDir.x * 4.0 + vDir.y * 3.0);\ntotalEmissiveRadiance += (vec3(1.0, 0.36, 0.04) * vSeam * 0.95 + vec3(1.0, 0.7, 0.26) * pow(vSeam, 4.0) * 0.75) * beat;");
  };
  return m;
}
/** Plants come up out of the ground as life gets to them, and lean in the wind. */
export function plantMaterial(u: Glow) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>${LIFE}`)
      .replace("#include <begin_vertex>", `vec3 root = instanceMatrix[3].xyz;
float up = alive(normalize(root));
vec3 transformed = position * (up * (1.0 + 0.18 * sin(min(up, 1.0) * 3.14159)));
transformed.x += sin(uTime * 1.4 + root.x * 9.0 + root.z * 7.0) * position.y * position.y * 0.55;`);
  };
  return m;
}

type Bit = [geo: THREE.BufferGeometry, color: string, x?: number, y?: number, z?: number];
const lump = (r: number, seed: number) => {
  const g = new THREE.IcosahedronGeometry(r, 1);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 0.88 + 0.24 * hash(Math.round(v.x * 900) + seed, Math.round(v.y * 900), Math.round(v.z * 900));
    p.setXYZ(i, v.x * k, v.y * k, v.z * k);
  }
  return g;
};
/** One shape out of a few, darker underneath so it looks round in any light. */
function join(bits: Bit[]) {
  const all = bits.map(([geo, color, x = 0, y = 0, z = 0]) => {
    const g = geo.index ? geo.toNonIndexed() : geo;
    g.deleteAttribute("uv");
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const c = C(color);
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const k = 0.62 + 0.5 * ((p.getY(i) - min.y) / (max.y - min.y || 1));
      col.set([c.r * k, c.g * k, c.b * k], i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.computeVertexNormals();
    return g.translate(x, y, z);
  });
  const g = mergeGeometries(all)!;
  all.forEach((a) => a.dispose());
  return g;
}
const stick = (a: number, b: number, h: number, n = 5) => new THREE.CylinderGeometry(a, b, h, n);
const cone = (r: number, h: number) => new THREE.ConeGeometry(r, h, 7);

export const SHAPES = {
  tree: () => join([[stick(0.007, 0.011, 0.06), "#8a5a3b", 0, 0.03], [lump(0.042, 1), "#3fae5a", 0, 0.085], [lump(0.032, 2), "#5fc865", 0.026, 0.103, 0.01], [lump(0.028, 3), "#2f9a55", -0.026, 0.076, 0.012]]),
  gold: () => join([[stick(0.006, 0.01, 0.055), "#8a5a3b", 0, 0.028], [lump(0.04, 4), "#ffb92e", 0, 0.08], [lump(0.028, 5), "#ffd25e", 0.022, 0.1]]),
  bloom: () => join([[stick(0.006, 0.01, 0.055), "#70483a", 0, 0.028], [lump(0.04, 6), "#b98be8", 0, 0.08], [lump(0.03, 7), "#d9b4f6", -0.022, 0.098]]),
  pine: () => join([[stick(0.006, 0.008, 0.03), "#7a4e35", 0, 0.015], [cone(0.036, 0.06), "#1f8a5b", 0, 0.055], [cone(0.029, 0.052), "#28a066", 0, 0.085], [cone(0.019, 0.045), "#3cba74", 0, 0.112]]),
  bush: () => join([[lump(0.02, 8), "#4db85c", 0, 0.012], [lump(0.016, 9), "#74d066", 0.017, 0.011, 0.006]]),
  spike: () => join([[cone(0.0045, 0.05), "#8d6be0", 0, 0.028], [cone(0.0045, 0.042), "#a98bf0", 0.011, 0.023, 0.004], [cone(0.004, 0.038), "#7a58d0", -0.009, 0.021, 0.006]]),
  poppy: () => join([[stick(0.0015, 0.0015, 0.022, 3), "#3a9c50", 0, 0.011], [lump(0.0085, 10), "#ff7a59", 0, 0.025], [stick(0.0015, 0.0015, 0.018, 3), "#3a9c50", 0.013, 0.009, 0.004], [lump(0.0075, 11), "#fff3d0", 0.013, 0.021, 0.004]]),
  stone: () => join([[lump(0.017, 12), "#b7a69a", 0, 0.004], [lump(0.011, 13), "#9a8a86", 0.018, 0.002, 0.004]]),
} as const;
export type Shape = keyof typeof SHAPES;
const UP = new THREE.Vector3(0, 1, 0);

/** Where each kind of plant stands. `lush` is 0 to 1: more of everything. */
export function plantings(lush: number): Record<Shape, THREE.Matrix4[]> {
  const r = rng(311);
  const out: Record<Shape, THREE.Matrix4[]> = { tree: [], gold: [], bloom: [], pine: [], bush: [], spike: [], poppy: [], stone: [] };
  const n = Math.round(1700 + 1500 * lush);
  const d = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const spin = new THREE.Quaternion();
  for (let i = 0; i < n; i++) {
    const y = 1 - 2 * r();
    const a = r() * 6.283;
    const s = Math.sqrt(1 - y * y);
    d.set(Math.cos(a) * s, y, Math.sin(a) * s);
    const [roll, size, turn] = [r(), r(), r()];
    const h = heightAt(d);
    if (h < 0.017 || h > 0.2 || seamAt(d) > 0.08) continue;
    const wood = fbm(d, 3.1, 2, 71);
    let kind: Shape;
    if (h > 0.115) kind = roll < 0.75 ? "pine" : "stone";
    else if (wood > 0.52) kind = roll < 0.5 ? "tree" : roll < 0.68 ? "pine" : roll < 0.78 ? "bloom" : roll < 0.86 ? "gold" : "bush";
    else kind = roll < 0.3 ? "bush" : roll < 0.52 ? "spike" : roll < 0.8 ? "poppy" : roll < 0.86 ? "bloom" : roll < 0.91 ? "tree" : roll < 0.95 ? "gold" : "stone";
    q.setFromUnitVectors(UP, d).multiply(spin.setFromAxisAngle(UP, turn * 6.283));
    const k = 0.75 + size * 0.75;
    out[kind].push(new THREE.Matrix4().compose(d.clone().multiplyScalar(1 + h - 0.004), q, new THREE.Vector3(k, k * (0.9 + turn * 0.3), k)));
  }
  return out;
}

/** The brightest spots along the seams, for the light to shine out of. */
export function lightSpots(n: number) {
  const r = rng(5);
  const all: { d: THREE.Vector3; s: number }[] = [];
  for (let i = 0; i < 2600; i++) {
    const y = 1 - 2 * r();
    const a = r() * 6.283;
    const w = Math.sqrt(1 - y * y);
    const d = new THREE.Vector3(Math.cos(a) * w, y, Math.sin(a) * w);
    const s = seamAt(d);
    if (s > 0.85) all.push({ d, s });
  }
  const kept: THREE.Vector3[] = [];
  for (const { d } of all.sort((a, b) => b.s - a.s)) {
    if (kept.length >= n) break;
    if (kept.every((k) => k.dot(d) < 0.94)) kept.push(d);
  }
  return kept;
}
