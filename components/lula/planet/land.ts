"use client";

// Whose planet this is. One number makes the whole place: where the hills and
// the sea are, what color the grass is, which trees like it there, and where
// things stand. The same number always makes the same planet.

import { createContext, useContext } from "react";
import * as THREE from "three";
import { rng } from "@/lib/lula/math";
import type { Shape } from "./plants";

const hash = (x: number, y: number, z: number) => {
  let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(z, 2147483647)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
};
const ease = (t: number) => t * t * (3 - 2 * t);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const ramp = (a: number, b: number, x: number) => ease(Math.max(0, Math.min(1, (x - a) / (b - a))));
function noise(x: number, y: number, z: number) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const [u, v, w] = [ease(x - i), ease(y - j), ease(z - k)];
  const c = (a: number, b: number) => mix(mix(hash(i, j + a, k + b), hash(i + 1, j + a, k + b), u), 0, 0);
  return mix(mix(c(0, 0), c(1, 0), v), mix(c(0, 1), c(1, 1), v), w);
}
/** Layers of noise. `s` moves the whole thing somewhere else, which is what makes one planet different from the next. */
const layers = (d: THREE.Vector3, s: THREE.Vector3, f: number, n: number, o = 0) => {
  let [sum, a, t] = [0, 0.5, 0];
  for (let q = 0; q < n; q++, f *= 2.05, a *= 0.5) (sum += a * noise(d.x * f + o + 40 + s.x, d.y * f + o + 40 + s.y, d.z * f + o + 40 + s.z)), (t += a);
  return sum / t;
};


interface Look {
  sand: string;
  grass: string;
  meadow: string;
  woods: string;
  shallow: string;
  deep: string;
  /** How many of each tree, out of 100. */
  trees: Partial<Record<Shape, number>>;
}
const LOOKS: Look[] = [
  { sand: "#f4dba0", grass: "#7fd257", meadow: "#b6e067", woods: "#2f9e57", shallow: "#0fa8a8", deep: "#03305f", trees: { tree: 56, pine: 18, bloom: 13, gold: 13 } },
  { sand: "#ffd9c9", grass: "#8fd98a", meadow: "#d9eb9a", woods: "#4fae7a", shallow: "#1fb3b8", deep: "#10397a", trees: { bloom: 58, tree: 26, pine: 10, gold: 6 } },
  { sand: "#f1e6cf", grass: "#4fc08a", meadow: "#8be0b0", woods: "#1b7f6b", shallow: "#0d93a6", deep: "#05264f", trees: { pine: 62, tree: 22, bloom: 6, gold: 10 } },
  { sand: "#f7cf8f", grass: "#d3c24a", meadow: "#f1dc72", woods: "#9a9a35", shallow: "#14b09a", deep: "#043f5c", trees: { gold: 60, tree: 24, pine: 12, bloom: 4 } },
  { sand: "#efe0f2", grass: "#a58be0", meadow: "#d0b4f5", woods: "#6a5cc0", shallow: "#2a9fd0", deep: "#1b2a78", trees: { bloom: 34, tree: 30, pine: 28, gold: 8 } },
  { sand: "#ffe0b8", grass: "#59cfb0", meadow: "#a5edcb", woods: "#239a8c", shallow: "#25a5e0", deep: "#0c2f86", trees: { tree: 44, bloom: 26, pine: 18, gold: 12 } },
];

const spiral = (i: number, n: number, top: number, bottom: number) => {
  const y = top - (i / n) * (top - bottom);
  const a = i * 2.39996;
  const s = Math.sqrt(1 - y * y);
  return new THREE.Vector3(Math.cos(a) * s, y, Math.sin(a) * s);
};
/** How far a robot strolls each way. */
export const STEP = 0.16;

export class Land {
  readonly look: Look;
  private at = new THREE.Vector3();
  private sea = 0.475;
  private split = 0.42;
  /** Where life starts, on dry ground you can always see. The first sprout is here. */
  readonly home: THREE.Vector3;

  constructor(readonly seed: number) {
    this.look = LOOKS[seed % LOOKS.length];
    if (seed) {
      const r = rng(seed);
      this.at.set(Math.floor(r() * 9000), Math.floor(r() * 9000), Math.floor(r() * 9000));
      // The water rises until the share of dry land is right, so nobody gets all sea or none.
      const part = (f: number, n: number, o: number, k: number) => Array.from({ length: 500 }, (_, i) => this.noise(spiral(i + 0.5, 500, 1, -1), f, n, o)).sort((a, b) => a - b)[Math.floor(k * 500)];
      this.sea = part(1.55, 4, 0, 0.36 + r() * 0.14);
      this.split = part(1.3, 2, 57, 0.38) - 0.02;
    }
    this.home = this.dry(new THREE.Vector3(0.12, 0.86, 0.5).normalize());
  }
  noise(d: THREE.Vector3, f: number, n: number, o = 0) {
    return layers(d, this.at, f, n, o);
  }
  /** Height over the sea, in radii. Below zero is under water. */
  height(d: THREE.Vector3) {
    const land = (this.noise(d, 1.55, 4) - this.sea) * 1.5;
    const peaks = land > 0.03 ? Math.pow(Math.max(0, 1 - Math.abs(this.noise(d, 2.5, 3, 9) - 0.5) * 5), 2) * ramp(0.05, 0.3, land) : 0;
    return land > 0 ? 0.012 + Math.pow(land, 1.15) * 0.3 + peaks * 0.2 : Math.max(-0.1, land * 0.55);
  }
  /** 1 in the middle of a seam, 0 away from one. */
  seam(d: THREE.Vector3) {
    return ramp(0.93, 0.992, 1 - Math.abs(this.noise(d, 1.9, 2, 23) - 0.5) * 2) * ramp(this.split, this.split + 0.14, this.noise(d, 1.3, 2, 57));
  }
  /** The closest good ground to a place, for something that has to stand up. */
  dry(near: THREE.Vector3) {
    const side = new THREE.Vector3().crossVectors(near, new THREE.Vector3(0.3, 0.2, 1)).normalize();
    const up = new THREE.Vector3().crossVectors(side, near);
    for (let i = 0; i < 700; i++) {
      const r = Math.sqrt(i / 700) * 1.1;
      const d = near.clone().addScaledVector(side, Math.cos(i * 2.39996) * r).addScaledVector(up, Math.sin(i * 2.39996) * r).normalize();
      const h = this.height(d);
      if (h > 0.02 && h < 0.13 && this.seam(d) < 0.1) return d;
    }
    return near.clone();
  }

  private kept = new Map<string, unknown>();
  /** Works something out the first time it's asked for. */
  once<T>(name: string, make: () => T): T {
    if (!this.kept.has(name)) this.kept.set(name, make());
    return this.kept.get(name) as T;
  }

  /** Dry, level places to walk, spread out so one is always in view as the planet turns. */
  get walks() {
    return this.once("walks", () => {
      const out: { mid: THREE.Vector3; way: THREE.Vector3 }[] = [];
      for (const [apart, low, high] of [[1.2, 0.02, 0.13], [0.9, 0.02, 0.13], [0.6, 0.02, 0.13], [0.5, 0.005, 0.2]])
        for (let i = 0; i < 900 && out.length < 4; i++) {
          const mid = spiral(i, 900, 0.6, 0.1);
          const way = new THREE.Vector3(-mid.z, 0, mid.x).normalize();
          const h = [-1, 0, 1].map((k) => this.height(mid.clone().addScaledVector(way, k * STEP).normalize()));
          if (Math.min(...h) < low || Math.max(...h) > high || out.some((o) => o.mid.distanceTo(mid) < apart)) continue;
          out.push({ mid, way });
        }
      if (!out.length) out.push({ mid: this.home, way: new THREE.Vector3(-this.home.z, 0, this.home.x).normalize() });
      return out;
    });
  }
  /** The flattest dry spot that no robot strolls through. */
  private flat(taken: THREE.Vector3[]) {
    let [best, at] = [Infinity, null as THREE.Vector3 | null];
    for (const low of [0.015, 0.004]) {
      for (let i = 0; i < 900; i++) {
        const mid = spiral(i, 900, 0.75, 0.15);
        const h = Array.from({ length: 8 }, (_, k) => this.height(mid.clone().add(new THREE.Vector3(Math.cos(k * 0.785), 0, Math.sin(k * 0.785)).multiplyScalar(0.14)).normalize()));
        if (Math.min(...h) < low || this.walks.some((w) => w.mid.distanceTo(mid) < 0.42) || taken.some((t) => t.distanceTo(mid) < 0.6)) continue;
        const rough = Math.max(...h) - Math.min(...h);
        if (rough < best) [best, at] = [rough, mid];
      }
      if (at) return at;
    }
    return this.dry(spiral(taken.length * 211, 900, 0.75, 0.15));
  }
  get store() {
    return this.once("store", () => this.flat([this.home]));
  }
  get club() {
    return this.once("club", () => this.flat([this.home, this.store]));
  }
  /** For the weather garden, which is wider than the others. */
  get garden() {
    return this.once("garden", () => this.flat([this.home, this.store, this.club]));
  }
  /** Where what a kid learned stands. It fills up outward from the first sprout, the way the green does. */
  stands(n: number) {
    return this.once(`stands${n}`, () => {
      const r = rng(77);
      const all = Array.from({ length: n * 4 }, (_, i) => {
        const at = spiral(i + 0.5, n * 4, 1, -1);
        return { at, rank: at.distanceTo(this.home) + r() * 0.3, turn: r() * 6.28, h: this.height(at), seam: this.seam(at), near: Math.min(at.distanceTo(this.store), at.distanceTo(this.club), at.distanceTo(this.home), at.distanceTo(this.garden) - 0.12) };
      }).sort((a, b) => a.rank - b.rank);
      const first = { at: this.home, rank: 0, turn: 1, h: this.height(this.home), seam: 0, near: 0 };
      const good = [first, ...all.filter((s) => s.h > 0.02 && s.h < 0.17 && s.seam < 0.1 && s.near > 0.17)];
      // Short on room: rocky and sandy places will do.
      for (const s of all) if (good.length < n && s.h > 0.004 && s.near > 0.1 && !good.includes(s)) good.push(s);
      for (const s of all) if (good.length < n && !good.includes(s)) good.push(s);
      return good;
    });
  }
}

const lands = new Map<number, Land>();
export function landOf(seed: number) {
  if (!lands.has(seed)) lands.set(seed, new Land(seed));
  return lands.get(seed)!;
}
export const Here = createContext<Land | null>(null);
/** The planet this is on. The home page has its own, number 0. */
export const useLand = () => useContext(Here) ?? landOf(0);

/** Upright there, with the door looking out, away from the top of the planet. */
export function standOn(spot: THREE.Vector3) {
  const down = new THREE.Vector3(0, -1, 0).addScaledVector(spot, spot.y).normalize();
  return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(spot, down), spot, down));
}
