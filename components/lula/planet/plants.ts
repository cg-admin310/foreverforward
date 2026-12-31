// Everything that grows on the planet, made out of leaves, petals and shards.
// One small picture of leaves is drawn here, so there's nothing to download.

import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { rng } from "@/lib/lula/math";

const UP = new THREE.Vector3(0, 1, 0);
let leaf: THREE.DataTexture | null = null;
/** Left half: a spray of leaves. Right half: solid, for trunks and petals. */
export function leafTexture() {
  if (leaf) return leaf;
  const n = 128;
  const c = document.createElement("canvas");
  c.width = n * 2;
  c.height = n;
  const g = c.getContext("2d", { willReadFrequently: true })!;
  const r = rng(12);
  for (let i = 0; i < 46; i++) {
    const a = i * 2.39996;
    const d = Math.sqrt((i + 0.4) / 46) * n * 0.38;
    const v = Math.round(168 + 87 * (0.35 * r() + 0.65 * (i / 46)));
    g.save();
    g.translate(n / 2 + Math.cos(a) * d, n / 2 + Math.sin(a) * d);
    g.rotate(a + (r() - 0.5) * 1.1);
    g.fillStyle = `rgb(${v},${v},${v})`;
    g.beginPath();
    g.moveTo(-11, 0);
    g.quadraticCurveTo(0, -9, 13, 0);
    g.quadraticCurveTo(0, 9, -11, 0);
    g.fill();
    g.restore();
  }
  g.fillStyle = "#fff";
  g.fillRect(n, 0, n, n);
  const px = g.getImageData(0, 0, n * 2, n);
  // Empty spots are light too, so leaves far away don't get dark edges.
  for (let i = 0; i < px.data.length; i += 4) if (px.data[i + 3] < 8) px.data.set([205, 205, 205], i);
  leaf = new THREE.DataTexture(new Uint8Array(px.data.buffer), n * 2, n, THREE.RGBAFormat);
  leaf.magFilter = THREE.LinearFilter;
  leaf.minFilter = THREE.LinearMipmapLinearFilter;
  leaf.generateMipmaps = true;
  leaf.needsUpdate = true;
  return leaf;
}

const C = (h: string) => new THREE.Color(h);
/** Collects pieces, then makes them one shape. */
class Kit {
  private parts: THREE.BufferGeometry[] = [];
  /** A solid piece, shaded from one color at the bottom to another at the top. */
  solid(geo: THREE.BufferGeometry, low: string, high: string, flat = false) {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (flat) g.computeVertexNormals();
    g.computeBoundingBox();
    const { min, max } = g.boundingBox!;
    const [a, b, c] = [C(low), C(high), new THREE.Color()];
    const p = g.attributes.position;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c.lerpColors(a, b, (p.getY(i) - min.y) / (max.y - min.y || 1)).toArray(col, i * 3);
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
    g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(p.count * 2).map((_, i) => (i % 2 ? 0.5 : 0.75)), 2));
    this.parts.push(g);
    return this;
  }
  /** A ball of leaves. They face out like the skin of a ball, so light rolls over them softly. */
  leaves(at: [number, number, number], radius: number, n: number, low: string, high: string, seed: number, mid = new THREE.Vector3(...at)) {
    const r = rng(seed);
    const [pos, nor, col, uv]: number[][] = [[], [], [], []];
    const [a, b, c] = [C(low), C(high), new THREE.Color()];
    const [d, x, y, v] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    for (let i = 0; i < n; i++) {
      const h = 1 - (2 * (i + 0.5)) / n;
      const t = i * 2.39996 + r();
      d.set(Math.cos(t) * Math.sqrt(1 - h * h), h, Math.sin(t) * Math.sqrt(1 - h * h));
      const face = d.clone().add(v.set(r() - 0.5, r() - 0.5, r() - 0.5)).normalize();
      x.crossVectors(face, Math.abs(face.y) < 0.9 ? UP : v.set(1, 0, 0)).normalize().applyAxisAngle(face, r() * 6.283);
      y.crossVectors(face, x);
      const size = radius * (0.72 + r() * 0.3);
      const shade = 0.86 + r() * 0.24;
      for (const [u, w] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) {
        v.set(...at).addScaledVector(d, radius * 0.72).addScaledVector(x, u * size).addScaledVector(y, w * size);
        pos.push(v.x, v.y, v.z);
        const k = THREE.MathUtils.clamp((v.y - at[1]) / radius / 2.6 + 0.5, 0, 1);
        c.lerpColors(a, b, k).multiplyScalar(shade).toArray(col, col.length);
        v.sub(mid).normalize().lerp(d, 0.45).normalize();
        nor.push(v.x, v.y, v.z);
        uv.push((u + 1) / 4, (w + 1) / 2);
      }
    }
    const g = new THREE.BufferGeometry();
    for (const [name, list, size] of [["position", pos, 3], ["normal", nor, 3], ["color", col, 3], ["uv", uv, 2]] as const) g.setAttribute(name, new THREE.BufferAttribute(new Float32Array(list), size));
    this.parts.push(g);
    return this;
  }
  done(scale = 1) {
    const g = mergeGeometries(this.parts)!;
    this.parts.forEach((p) => p.dispose());
    return g.scale(scale, scale, scale);
  }
}

/** A trunk that bends a little on the way up. */
function trunk(h: number, r: number, bend: number) {
  const g = new THREE.CylinderGeometry(r * 0.5, r, h, 5, 3, true).translate(0, h / 2, 0);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const k = p.getY(i) / h;
    const flare = 1 + 0.7 * Math.pow(1 - k, 6);
    p.setXYZ(i, p.getX(i) * flare + Math.sin(k * 2.6) * bend, p.getY(i), p.getZ(i) * flare);
  }
  g.computeVertexNormals();
  return g;
}
const branch = (from: [number, number, number], len: number, r: number, turn: number, tilt: number) => new THREE.CylinderGeometry(r * 0.4, r, len, 4, 1, true).translate(0, len / 2, 0).rotateZ(tilt).rotateY(turn).translate(...from);
function broad(low: string, high: string, seed: number, bark = ["#4d3024", "#8f6244"]) {
  const mid = new THREE.Vector3(0.003, 0.084, 0);
  return new Kit()
    .solid(trunk(0.066, 0.0085, 0.004), bark[0], bark[1])
    .solid(branch([0.003, 0.036, 0], 0.034, 0.004, 0.4, -0.8), bark[0], bark[1])
    .solid(branch([0.003, 0.042, 0], 0.03, 0.0035, 2.7, -0.85), bark[0], bark[1])
    .leaves([0.002, 0.102, 0], 0.029, 13, low, high, seed, mid)
    .leaves([0.027, 0.079, 0.008], 0.024, 10, low, high, seed + 1, mid)
    .leaves([-0.025, 0.083, 0.011], 0.023, 10, low, high, seed + 2, mid)
    .leaves([-0.002, 0.077, -0.025], 0.023, 9, low, high, seed + 3, mid)
    .done();
}
/** One skirt of a pine: a cone with a ragged, drooping edge. */
function skirt(r: number, h: number, y: number, turn: number, points = 9) {
  const [pos, nor]: number[][] = [[], []];
  const n = points * 2;
  const rim = Array.from({ length: n }, (_, i) => {
    const a = turn + (i / n) * 6.2832;
    const k = i % 2 ? 0.7 : 1.05;
    return new THREE.Vector3(Math.cos(a) * r * k, y + (i % 2 ? h * 0.1 : -h * 0.08), Math.sin(a) * r * k);
  });
  const tip = new THREE.Vector3(0, y + h, 0);
  const slope = (v: THREE.Vector3) => new THREE.Vector3(v.x, 0, v.z).normalize().multiplyScalar(h).setY(r).normalize();
  for (let i = 0; i < n; i++) {
    const [a, b] = [rim[i], rim[(i + 1) % n]];
    const mid = slope(a.clone().add(b));
    for (const [v, q] of [[tip, mid], [b, slope(b)], [a, slope(a)]]) (pos.push(v.x, v.y, v.z), nor.push(q.x, q.y, q.z));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nor), 3));
  return g;
}
export function pine(low: string, high: string, tiers: number, scale = 1) {
  const k = new Kit().solid(trunk(0.05, 0.007, 0.001), "#3f281f", "#7a5139");
  for (let i = 0; i < tiers; i++) {
    const t = i / (tiers - 1);
    k.solid(skirt(0.04 * (1 - t * 0.72), 0.048 - t * 0.012, 0.022 + t * 0.078, i * 1.7, 9 - Math.round(t * 3)), low, high);
  }
  return k.done(scale);
}
/** A petal, cupped a little. */
function petal(len: number, wide: number, turn: number, lift: number, at: [number, number, number]) {
  const g = new THREE.BufferGeometry();
  const [a, l, r, m, t] = [[0, 0, 0], [len * 0.55, len * 0.1, -wide], [len * 0.55, len * 0.1, wide], [len * 0.5, 0, 0], [len, len * 0.16, 0]];
  g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([a, m, l, a, r, m, l, m, t, m, r, t].flat()), 3));
  g.rotateZ(lift).rotateY(turn).translate(...at);
  g.computeVertexNormals();
  return g;
}
function flower(h: number, size: number, n: number, low: string, high: string, heart: string, kit = new Kit(), x = 0, z = 0) {
  const at: [number, number, number] = [x, h, z];
  kit.solid(new THREE.CylinderGeometry(size * 0.05, size * 0.08, h, 4).translate(x, h / 2, z), "#1f6b3a", "#55b04e");
  for (const s of [0, 1]) kit.solid(petal(size * 0.75, size * 0.16, s * 3 + 0.6, 0.6, [x, h * (0.28 + s * 0.16), z]), "#2b8a45", "#7ccf5a");
  for (let i = 0; i < n; i++) kit.solid(petal(size, size * 0.34, (i / n) * 6.283, 0.22 + (i % 2) * 0.22, at), low, high);
  return kit.solid(new THREE.IcosahedronGeometry(size * 0.26, 1).scale(1, 0.7, 1).translate(x, h + size * 0.08, z), "#8a3d12", heart);
}
/** A cut crystal: six sides, tapered, with a point. */
function shard(r: number, h: number, x: number, z: number, lean: number, turn: number) {
  const g = mergeGeometries([
    new THREE.CylinderGeometry(r, r * 0.72, h * 0.7, 6, 1, true).translate(0, h * 0.35, 0).toNonIndexed(),
    new THREE.CylinderGeometry(r * 0.12, r, h * 0.3, 6, 1, true).translate(0, h * 0.85, 0).toNonIndexed(),
    new THREE.CircleGeometry(r * 0.12, 6).rotateX(-Math.PI / 2).translate(0, h, 0).toNonIndexed(),
  ])!;
  // The point sits off to one side, like a real one.
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) if (p.getY(i) > h * 0.9) p.setX(i, p.getX(i) + r * 0.3);
  return g.rotateY(turn).rotateZ(lean).rotateY(turn * 2.3).translate(x, -h * 0.06, z);
}
export function crystals(low: string, high: string, scale = 1) {
  const k = new Kit();
  for (const [r, h, x, z, lean, turn] of [[0.024, 0.15, 0, 0, 0.08, 0.3], [0.017, 0.105, 0.026, 0.006, -0.4, 0.05], [0.015, 0.09, -0.022, 0.012, 0.45, 0.1], [0.013, 0.075, 0.004, 0.028, 0.5, 1.2], [0.012, 0.068, -0.006, -0.026, 0.55, 3.0], [0.009, 0.048, 0.036, -0.018, 0.6, 1.9]]) k.solid(shard(r, h, x, z, lean, turn), low, high, true);
  return k.done(scale);
}
function grass() {
  const k = new Kit();
  for (let i = 0; i < 7; i++) k.solid(petal(0.02 + (i % 3) * 0.005, 0.0018, i * 2.4, 1.05 + (i % 2) * 0.25, [Math.cos(i * 2) * 0.004, 0, Math.sin(i * 2) * 0.004]), "#2f8a3f", "#b4e667");
  return k.done();
}
const lump = (r: number, seed: number) => {
  const g = new THREE.IcosahedronGeometry(r, 1);
  const p = g.attributes.position;
  const v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const k = 0.84 + 0.16 * Math.sin(v.x * 260 + seed) + 0.12 * Math.sin(v.z * 310 + v.y * 190 + seed * 2);
    p.setXYZ(i, v.x * k, v.y * k * 0.75, v.z * k);
  }
  return g;
};

/** The wild ones. */
export const SHAPES = {
  tree: () => broad("#1d7a3c", "#86d957", 21),
  gold: () => broad("#c9620f", "#ffd04a", 31),
  bloom: () => broad("#a2509f", "#ffc3e4", 41, ["#3b2630", "#7b5257"]),
  pine: () => pine("#0d5a45", "#46c27d", 4),
  bush: () => new Kit().leaves([0, 0.012, 0], 0.014, 9, "#1f7d3d", "#8edb5c", 51).leaves([0.014, 0.01, 0.005], 0.011, 7, "#1f7d3d", "#8edb5c", 52).done(),
  grass,
  poppy: () => flower(0.02, 0.0085, 5, "#ffe9c2", "#ffffff", "#ffc83d", flower(0.026, 0.0105, 5, "#e23a1c", "#ff8f63", "#ffc83d"), 0.014, 0.005).done(),
  stone: () => new Kit().solid(lump(0.017, 1).translate(0, 0.003, 0), "#6f625f", "#cdbfb2", true).solid(lump(0.01, 4).translate(0.018, 0.001, 0.004), "#6f625f", "#cdbfb2", true).done(),
  gem: () => crystals("#4a1fb8", "#d3b8ff", 0.42),
} as const;
export type Shape = keyof typeof SHAPES;

/** What learning grows: one for each subject, big enough to spot. Mind grows little clouds, which are in sky.ts. */
export const LEARNED = {
  math: () => crystals("#c4200c", "#ffb08a", 1.35),
  words: () => flower(0.19, 0.085, 11, "#f08a00", "#ffe25c", "#7a3a12").done(),
  science: () => pine("#066a63", "#4fe3b4", 6, 2.7),
  talk: () => {
    const k = new Kit()
      .solid(new THREE.BoxGeometry(0.13, 0.095, 0.11).translate(0, 0.045, 0), "#d9cdbb", "#fffaf0", true)
      .solid(new THREE.BoxGeometry(0.034, 0.056, 0.006).translate(0.03, 0.03, 0.056), "#7a3f22", "#b2683a", true)
      .solid(new THREE.BoxGeometry(0.024, 0.06, 0.024).translate(-0.036, 0.165, -0.014), "#b5654a", "#e59a78", true);
    // Two slabs of roof that hang over the walls, and the walls under the peak.
    for (const s of [-1, 1]) k.solid(new THREE.BoxGeometry(0.1, 0.012, 0.136).rotateZ(-s * 0.72).translate(s * 0.036, 0.124, 0), "#3355c4", "#8db2ff", true);
    return k.solid(new THREE.CylinderGeometry(0.0645, 0.0645, 0.1, 3).rotateX(Math.PI / 2).rotateZ(Math.PI).scale(1, 0.62, 1).translate(0, 0.112, 0), "#e9dfd0", "#fffaf0", true).done(1.05);
  },
} as const;
/** The one sprout every planet starts with. */
export const sprout = () => new Kit().solid(trunk(0.13, 0.013, 0.012), "#2f8f4e", "#86d957").solid(petal(0.13, 0.045, 0.3, 0.5, [0.008, 0.12, 0]), "#3fae5a", "#c2f27a").solid(petal(0.12, 0.042, 3.4, 0.55, [0.008, 0.11, 0]), "#3fae5a", "#c2f27a").done(1.25);
export const windows = () => mergeGeometries([[-0.03, 0.056, 0.0565], [0.066, 0.055, 0.02], [-0.066, 0.055, 0.02], [0.066, 0.055, -0.026], [0, 0.056, -0.0565]].map(([x, y, z]) => new THREE.BoxGeometry(Math.abs(x) > 0.05 ? 0.004 : 0.032, 0.032, Math.abs(x) > 0.05 ? 0.028 : 0.004).translate(x, y, z).toNonIndexed()))!.scale(1.05, 1.05, 1.05);
