"use client";

// Eastbank, built from its plan in lib/lula/district.ts: streets, alleys, garden
// towers, the river, the train, and what's past the edge. A few shapes stamped many
// times, in squares, so only the ones in view get drawn.

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { AMBER, FOG, GOLD, Heavens, LEAVES, Stamps, STONE, TEAL, usePieces, type Bag, type Piece } from "@/components/lula/city-kit";
import { Sign } from "@/components/lula/sign";
import { BEDS, BLOCKS, BRIDGES, BUILDINGS, GREENHOUSES, HALF, PARK, placed, RIVER, spots, STREETS, TRACKS, WATER, type Building } from "@/lib/lula/district";
import { rng } from "@/lib/lula/math";
import type { V3 } from "./build";

const PEARL = "#FBF3E8";
const NAVY = "#24365C";
const TILE = 80;
const FACE = { s: 0, e: Math.PI / 2, n: Math.PI, w: -Math.PI / 2 };

/** Stamps pieces at places in the city. `stand` moves where 0, 0 is and which way is front. */
export class Yard {
  tiles = new Map<string, Map<Piece, Bag>>();
  private o = new THREE.Object3D();
  private at = [0, 0, 0];
  r = rng(21);
  stand(x = 0, z = 0, turn = 0) {
    this.at = [x, z, turn];
    return this;
  }
  range = (a: number, b: number) => a + this.r() * (b - a);
  leaf = () => LEAVES[Math.floor(this.r() * LEAVES.length)];
  put(piece: Piece, [x, y, z]: V3, size: V3, color = "#FFFFFF", [rx, ry, rz]: V3 = [0, 0, 0]) {
    const [cx, cz, turn] = this.at;
    const { o } = this;
    const [sin, cos] = [Math.sin(turn), Math.cos(turn)];
    o.position.set(cx + x * cos + z * sin, y, cz - x * sin + z * cos);
    o.rotation.set(rx, turn + ry, rz, "YXZ");
    o.scale.set(...size);
    o.updateMatrix();
    const key = `${Math.floor(o.position.x / TILE + 0.5)},${Math.floor(o.position.z / TILE + 0.5)}`;
    if (!this.tiles.has(key)) this.tiles.set(key, new Map());
    const bags = this.tiles.get(key)!;
    if (!bags.has(piece)) bags.set(piece, { m: [], c: [] });
    bags.get(piece)!.m.push(o.matrix.clone());
    bags.get(piece)!.c.push(new THREE.Color(color));
  }
  bush(x: number, y: number, z: number, big: number, n = 3) {
    const { range } = this;
    for (let i = 0; i < n; i++) this.put("leaf", [x + range(-0.6, 0.6) * big, y + big * 0.35, z + range(-0.6, 0.6) * big], [big * range(0.55, 0.85), big * range(0.5, 0.75), big * range(0.55, 0.85)], this.leaf(), [0, this.r() * 6, 0]);
  }
  /** `bloom` is the color of its blossoms. */
  tree(x: number, y: number, z: number, big = 1, bloom?: string) {
    const { range } = this;
    this.put("trunk", [x, y + 1.1 * big, z], [0.16 * big, 2.2 * big, 0.16 * big], "#7A4F30");
    for (const [a, h, b, w] of [[0, 2.7, 0, 1.15], [0.8, 2.3, 0.4, 0.8], [-0.8, 2.4, -0.3, 0.85], [0.1, 2.2, -0.8, 0.75]]) this.put("leaf", [x + a * big, y + h * big, z + b * big], [w * big, w * big * 0.85, w * big], bloom ? (this.r() < 0.6 ? bloom : "#B79BE8") : this.leaf(), [0, this.r() * 6, 0]);
    if (!bloom)
      for (let i = 0; i < 5; i++) {
        const a = this.r() * 6.28;
        this.put("ball", [x + Math.cos(a) * 1.2 * big, y + range(1.8, 2.9) * big, z + Math.sin(a) * 1.15 * big], [0.15 * big, 0.15 * big, 0.15 * big], "#FF9E2C");
      }
  }
  panels(x: number, y: number, z: number, n: number) {
    for (let i = 0; i < n; i++) {
      this.put("panel", [x + i * 2.4, y + 0.95, z], [2.1, 0.08, 2.4], "#FFFFFF", [-0.42, 0, 0]);
      this.put("box", [x + i * 2.4, y + 0.4, z], [0.14, 0.9, 0.14], "#6E7690");
    }
  }
  lamp(x: number, z: number, dx: number, dz: number) {
    this.put("trunk", [x, 2.1, z], [0.07, 4.2, 0.07], PEARL);
    this.put("ball", [x + dx * 0.5, 4.25, z + dz * 0.5], [0.34 + Math.abs(dx) * 0.4, 0.12, 0.34 + Math.abs(dz) * 0.4], PEARL);
    this.put("glow", [x + dx * 0.5, 4.13, z + dz * 0.5], [0.3 + Math.abs(dx) * 0.6, 0.05, 0.3 + Math.abs(dz) * 0.6], "#FFE9B0");
  }
}

const AWNINGS = ["#19A78E", "#FF6B4A", "#FFC93C", "#6F4FD6", "#2D7FD3", "#F3F5FA"];
/** A soft-cornered building: glass floors between white decks, with gardens on the edges. */
function building(y: Yard, b: Building) {
  const flip = b.face === "e" || b.face === "w";
  const [w, d] = flip ? [b.d, b.w] : [b.w, b.d];
  y.stand(b.x, b.z, FACE[b.face]);
  const floors = Math.max(1, Math.round(b.h / 4.2));
  const tall = b.h / floors;
  const shell = [PEARL, "#F6E9DA", "#EFE3F0", PEARL, "#E3EEF2", "#F7E6CF"][b.tint];
  for (let i = 0; i < floors; i++) {
    const base = i * tall;
    // Some step back as they go up, which leaves a terrace in front.
    const back = b.tint % 2 && i >= floors - 1 && floors > 2 ? 1.5 : 0;
    const [gw, gd, gz] = [w * 2 - 0.9, d * 2 - 0.9 - back, -back / 2];
    y.put("curve", [0, base + tall / 2, gz], [gw, tall, gd], ["#FFFFFF", "#FFEFD8", "#DDF4FF"][(i + b.tint) % 3]);
    y.put("slab", [0, base + tall - 0.34, 0], [w * 2 - 0.1, 0.68, d * 2 - 0.1], i % 2 ? "#FFFFFF" : shell);
    y.put("slab", [0, base + tall - 0.72, 0], [w * 2 - 0.4, 0.1, d * 2 - 0.4], "#FFE3AE");
    if (b.style === "works" && i > 0) for (let x = -w + 2.4; x < w - 1.6; x += 3) y.put("slab", [x, base + tall / 2, d - 0.35], [0.5, tall - 0.6, 0.7], TEAL);
    // Planters on the front edge, and a few out back over the alley.
    for (const s of [1, -1])
      for (let x = -w * 0.72; x < w * 0.74; x += 1.9) {
        if (y.r() < (s > 0 ? 0.3 : 0.62)) continue;
        const z = s * (d - 0.45);
        y.put("leaf", [x, base + tall + 0.18, z], [y.range(0.8, 1.25), y.range(0.4, 0.75), 0.62], y.leaf(), [0, y.r() * 6, 0]);
        if (y.r() < 0.5 && !(b.style === "shops" && !i && s > 0)) y.put("leaf", [x + 0.3, base + tall - y.range(0.6, 1.3), z + s * 0.36], [0.45, y.range(0.8, 1.7), 0.32], y.leaf());
      }
  }
  if (b.style === "shops") {
    const c = AWNINGS[b.tint];
    y.put("box", [0, 1.7, d - 0.3], [w * 1.36, 3.2, 0.36], "#1B2A48");
    y.put("glow", [0, 1.7, d - 0.1], [w * 1.28, 2.9, 0.06], ["#FFE9C4", "#DDF9F4", "#FFF4DC"][b.tint % 3]);
    for (let k = -2; k <= 2; k++) y.put("box", [k * w * 0.26, 1.7, d - 0.05], [0.1, 2.9, 0.06], "#1B2A48");
    // What's on show: shelves and planters, seen as shapes against the light.
    for (let k = 0; k < 4; k++) y.put("slab", [(k - 1.5) * w * 0.3, 0.5 + y.r() * 0.4, d - 0.04], [w * 0.17, 0.8 + y.r() * 0.8, 0.1], AWNINGS[(b.tint + k + 1) % 6]);
    y.put("slab", [0, 3.42, d + 0.35], [w * 1.46, 0.16, 1.5], c, [0.16, 0, 0]);
    y.put("glow", [0, 3.3, d + 1.02], [w * 1.2, 0.07, 0.07], "#FFF4DC");
  } else if (b.style === "homes") {
    y.put("glow", [0, 1.5, d - 0.36], [1.5, 2.7, 0.14], "#FFE2A0");
    y.put("slab", [0, 3.05, d - 0.1], [2.8, 0.2, 1.2], c0(b.tint));
  }
  /* The roof. Flat in the middle, so you can land and run. */
  const h = b.h;
  y.put("slab", [0, h + 0.02, 0], [w * 2 - 1.1, 0.06, d * 2 - 1.1], b.tint % 3 ? "#CBBBA6" : "#7FAF62");
  for (const s of [-1, 1]) y.tree(s * (w - 1.7), h, -d + 1.6, y.range(0.8, 1.15), b.tint === 4 ? "#C9A6F0" : undefined);
  if (b.style === "works") y.put("dome", [0, h, -d * 0.35], [2.6, 2.2, 2.6]), y.bush(0, h, -d * 0.35, 1.2);
  else if (w > 5) y.panels(-2.4, h, -d + 1.8, 3);
}
const c0 = (n: number) => AWNINGS[(n + 2) % 6];

/** A round tower, green all the way around. */
export function gardenTower(y: Yard, x: number, z: number, wide: number, h: number, plants = 9) {
  y.stand();
  const floors = Math.max(2, Math.round(h / 4.2));
  const tall = h / floors;
  let w = wide - 1.2;
  for (let i = 0; i < floors; i++) {
    if (i > floors - 4) w -= wide * 0.05;
    const base = i * tall;
    y.put("glass", [x, base + tall / 2, z], [w, tall, w], ["#FFFFFF", "#FFEFD8", "#DDF4FF"][i % 3], [0, i * 1.3, 0]);
    y.put("lip", [x, base + tall - 0.35, z], [w + 1.15, 0.7, w + 1.15], i % 2 ? "#E9F2D8" : PEARL);
    y.put("lip", [x, base + tall - 0.74, z], [w + 0.95, 0.1, w + 0.95], "#FFE3AE");
    for (let k = 0; k < plants; k++) {
      const a = ((k + y.r() * 0.7) / plants) * 6.283;
      const big = y.range(0.7, 1.2);
      y.put("leaf", [x + Math.sin(a) * (w + 0.8), base + tall + 0.2, z + Math.cos(a) * (w + 0.8)], [big * 1.25, big * 0.7, big * 1.25], y.leaf(), [0, y.r() * 6, 0]);
      if (y.r() < 0.6) y.put("leaf", [x + Math.sin(a) * (w + 1.15), base + tall - 0.9, z + Math.cos(a) * (w + 1.15)], [big * 0.45, y.range(0.9, 1.8), big * 0.45], y.leaf());
    }
  }
  y.put("lip", [x, h + 0.02, z], [w + 0.6, 0.06, w + 0.6], "#7FAF62");
  for (let k = 0; k < 3; k++) y.tree(x + Math.sin(k * 2.1) * w * 0.7, h, z + Math.cos(k * 2.1) * w * 0.7, y.range(1, 1.4));
}

/** What the street race runs over, under and along. It's all really there, race or no race. */
function course(y: Yard) {
  for (const t of placed(TRACKS["street-dash"])) {
    y.stand(t.x, t.z, t.yaw);
    const { w } = t;
    if (t.kind === "low") {
      y.put("slab", [0, 0.42, 0], [w * 2, 0.84, 0.8], NAVY);
      y.put("slab", [0, 0.88, 0], [w * 2 + 0.14, 0.12, 0.96], PEARL);
      for (const s of [-1, 1]) y.put("glow", [0, 0.72, s * 0.42], [w * 1.9, 0.12, 0.05], AMBER);
    } else if (t.kind === "bar") {
      for (const s of [-1, 1]) y.put("slab", [s * (w + 0.05), 1.6, 0], [0.4, 3.2, 0.7], NAVY);
      y.put("slab", [0, 2.12, 0], [w * 2 + 0.4, 1.3, 0.55], NAVY);
      for (const s of [-1, 1]) y.put("glow", [0, 1.6, s * 0.29], [w * 1.8, 0.14, 0.05], AMBER);
      for (let k = 0; k < 7; k++) y.put("leaf", [y.range(-w, w), 2.9, 0], [0.6, 0.34, 0.5], y.leaf());
    } else if (t.kind === "wall") {
      y.put("slab", [0, 1.35, t.len / 2], [w * 2, 2.7, t.len], "#3B5074");
      y.put("slab", [0, 2.72, t.len / 2], [w * 2 + 0.2, 0.16, t.len + 0.2], PEARL);
      for (const s of [-1, 1]) for (const e of [-0.02, t.len + 0.02]) y.put("glow", [s * (w - 0.35), 1.4, e], [0.12, 2.2, 0.06], AMBER);
    } else if (t.kind === "panel") {
      // It's flat on the alley's wall. In here +u is minus x, and u was 1 to start with.
      const x = Math.sign(t.u) * (1 - wallAt(t.s));
      y.put("slab", [x, 2.3, t.len / 2], [0.22, 3.2, t.len], NAVY);
      const inside = x + Math.sign(t.u) * 0.13;
      for (const h of [0.86, 3.74]) y.put("glow", [inside, h, t.len / 2], [0.05, 0.09, t.len * 0.94], TEAL);
      for (let k = 2; k < t.len - 1; k += 2.6) for (const s of [-1, 1]) y.put("glow", [inside, 2.3 + s * 0.42, k], [0.05, 0.2, 1.15], TEAL, [s * 0.62, 0, 0]);
    }
  }
}
const RUN = spots(TRACKS["street-dash"]);
/** How far the alley's wall is from the middle of the track. */
const wallAt = (s: number) => (TRACKS["street-dash"].narrow!.find(([a, b]) => s >= a - 1 && s < b + 1)?.[2] ?? 4.9) + 0.32;

function town() {
  const y = new Yard();
  for (const b of BUILDINGS) if (b.style === "tower") gardenTower(y, b.x, b.z, b.w, b.h);
  else building(y, b);
  course(y);
  y.stand();
  /* Beds with trees */
  for (const b of BEDS) {
    y.put("slab", [b.x, 0.35, b.z], [b.w * 2, 0.7, b.d * 2], PEARL);
    y.put("slab", [b.x, 0.12, b.z], [b.w * 2 + 0.1, 0.1, b.d * 2 + 0.1], TEAL);
    y.put("slab", [b.x, 0.7, b.z], [b.w * 2 - 0.4, 0.06, b.d * 2 - 0.4], "#5D8F46");
    const long = b.w > b.d;
    for (let k = 0; k < b.trees; k++) {
      const off = b.trees > 1 ? (k - 0.5) * 3.4 : 0;
      y.tree(b.x + (long ? off : 0), 0.7, b.z + (long ? 0 : off), 1.45, (Math.round(b.x) + k) % 2 ? "#9A74E0" : undefined);
    }
    for (let k = -1; k <= 1; k += 2) y.bush(b.x + (long ? k * b.w * 0.66 : 0), 0.7, b.z + (long ? 0 : k * b.d * 0.66), 0.62, 2);
  }
  /* The park: things to climb, and glass houses */
  for (const [x, z, w, d, top, low = 0] of BLOCKS) {
    y.put("slab", [x, (top + low) / 2, z], [w * 2, top - low, d * 2], low ? NAVY : "#F2E4D2");
    y.put("slab", [x, top - 0.06, z], [w * 2 + 0.08, 0.14, d * 2 + 0.08], low ? AMBER : top > 4 ? TEAL : "#FF8A5C");
    if (low) for (const s of [-1, 1]) y.put("trunk", [x + s * w, top / 2, z], [0.12, top, 0.12], PEARL);
  }
  for (const g of GREENHOUSES) {
    y.put("slab", [g.x, 0.3, g.z], [g.w * 2, 0.6, g.d * 2], PEARL);
    y.put("vault", [g.x, 0.6, g.z], [g.d - 0.3, 4.4, g.w * 2 - 0.4], "#FFFFFF", [0, Math.PI / 2, 0]);
    for (let x = -g.w + 0.4; x < g.w; x += 3) y.put("hoop", [g.x + x, 0.6, g.z], [g.d - 0.3, 4.4, 2], PEARL, [0, Math.PI / 2, 0]);
    for (let x = -g.w + 1.4; x < g.w - 1; x += 1.5) for (const s of [-1, 1]) y.bush(g.x + x, 0.6, g.z + s * g.d * 0.45, 0.8, 2);
  }
  for (let i = 0; i < 22; i++) {
    const [x, z] = [y.range(PARK[0] + 2, PARK[2] - 2), y.range(PARK[1] + 2, PARK[3] - 2)];
    if (RUN.some((l) => Math.hypot(l.x - x, l.z - z) < 7.5)) continue;
    if (![...BLOCKS, ...GREENHOUSES.map((g) => [g.x, g.z, g.w, g.d])].some(([a, b, w, d]) => Math.abs(x - a) < w + 2.6 && Math.abs(z - b) < d + 2.6)) y.tree(x, 0, z, y.range(1.2, 1.8), i % 3 ? undefined : "#9A74E0");
  }
  // The boardwalk along the river, and the path to it through the park.
  const plank = ["#D9A878", "#CF9A69", "#E2B688"];
  for (let z = -24.6, k = 0; z < RIVER[3]; z += 1.4, k++) y.put("box", [-92.9, 0, z + 0.7], [8.6, 0.05, 1.34], plank[(k * 7) % 3]);
  for (let x = -88.4, k = 0; x < PARK[2]; x += 1.4, k++) y.put("box", [x + 0.7, 0, -20], [1.34, 0.05, 9.2], plank[(k * 7) % 3]);
  for (let z = -14; z < RIVER[3]; z += 4) y.put("glow", [-88.5, 0.05, z + 2], [0.12, 0.06, 4], TEAL);
  for (let x = -88; x < PARK[2]; x += 4) for (const s of [-1, 1]) if (s < 0 || x > -88) y.put("glow", [x + 2, 0.05, -20 + s * 4.65], [4, 0.06, 0.12], TEAL);
  for (let z = RIVER[1]; z < RIVER[3]; z += 4) {
    y.put("box", [RIVER[2] - 0.6, 0.12, z + 2], [1.4, 0.5, 4.02], PEARL);
    y.put("glow", [RIVER[2] - 1.32, 0.2, z + 2], [0.06, 0.1, 4], TEAL);
  }
  /* Bridges in the air */
  for (const [x, z, w, d, top, low = 0] of BRIDGES) {
    const long = Math.max(w, d) * 2;
    y.stand(x, z, w > d ? Math.PI / 2 : 0);
    y.put("slab", [0, low + 0.35, 0], [4.8, 0.7, long], PEARL);
    y.put("vault", [0, low + 0.7, 0], [2.2, top - low + 0.4, long]);
    for (let k = -long / 2 + 0.6; k < long / 2; k += 2.6) y.put("hoop", [0, low + 0.7, k], [2.2, top - low + 0.4, 2.2], PEARL);
    for (const s of [-1, 1]) y.put("glow", [s * 2.42, low + 0.36, 0], [0.06, 0.12, long], TEAL);
  }
  /* Street lights, and the gold line everybody follows */
  y.stand();
  for (const { r, alley } of STREETS) {
    const wide = r[2] - r[0] > r[3] - r[1];
    const [a, b, mid] = wide ? [r[0], r[2], (r[1] + r[3]) / 2] : [r[1], r[3], (r[0] + r[2]) / 2];
    const half = (wide ? r[3] - r[1] : r[2] - r[0]) / 2;
    const at = (k: number, off: number, h: number): V3 => (wide ? [k, h, mid + off] : [mid + off, h, k]);
    const size = (along: number, across: number, h = 0.03): V3 => (wide ? [along, h, across] : [across, h, along]);
    const busy = (k: number) => WATER.some(([x0, z0, x1, z1]) => (([x, , z]) => x > x0 - 1.5 && x < x1 + 1.5 && z > z0 - 1.5 && z < z1 + 1.5)(at(k, 0, 0)));
    for (let k = a + 2; k < b; k += 3.2) if (!busy(k)) y.put("glow", at(k, 0, 0.03), size(1.7, alley ? 0.14 : 0.22), GOLD);
    if (alley) {
      // Strings of light across the alley, wall to wall.
      for (let k = a + 5; k < b - 3; k += 9) {
        const n = 9;
        for (let i = 0; i <= n; i++) y.put("glow", at(k + i * 0.14, (i / n - 0.5) * 2 * (half + 0.2), 6.6 - Math.sin((i / n) * Math.PI) * 0.9), [0.12, 0.12, 0.12], "#FFF3C9");
      }
      continue;
    }
    const cross = (k: number) => STREETS.some((o) => !o.alley && o.r !== r && (wide ? k > o.r[0] - 1 && k < o.r[2] + 1 : k > o.r[1] - 1 && k < o.r[3] + 1) && (wide ? o.r[2] - o.r[0] < 20 : o.r[3] - o.r[1] < 20));
    for (let k = a + 1; k < b; k += 2) if (!cross(k)) for (const s of [-1, 1]) y.put("glow", at(k, s * (half - 0.1), 0.05), size(2.02, 0.12, 0.05), TEAL);
    for (let k = a + 9; k < b; k += 21) if (!cross(k)) for (const s of [-1, 1]) y.lamp(at(k, s * (half - 0.35), 0)[0], at(k, s * (half - 0.35), 0)[2], wide ? 0 : -s, wide ? -s : 0);
  }
  /* The rail around the edge */
  for (let k = -HALF; k < HALF; k += 4)
    for (const s of [-1, 1]) {
      y.put("box", [k + 2, 0.5, s * (HALF + 0.9)], [4.02, 1, 0.3], PEARL);
      y.put("glow", [k + 2, 1.04, s * (HALF + 0.9)], [4.02, 0.06, 0.14], TEAL);
      if (s < 0 && k + 2 > RIVER[1] - 2 && k + 2 < RIVER[3] + 2) continue;
      y.put("box", [s * (HALF + 0.9), 0.5, k + 2], [0.3, 1, 4.02], PEARL);
      y.put("glow", [s * (HALF + 0.9), 1.04, k + 2], [0.14, 0.06, 4.02], TEAL);
    }
  /* The train's line */
  for (let x = -420; x < 420; x += 14) {
    y.put("slab", [x + 7, 11.2, RAIL], [14.05, 1.1, 3.4], PEARL);
    y.put("glow", [x + 7, 11.2, RAIL + 1.74], [14, 0.14, 0.06], TEAL);
    if ((x / 14) % 2 === 0) {
      y.put("slab", [x, 5.4, RAIL], [1.6, 10.8, 1.8], STONE);
      y.put("slab", [x, 10.2, RAIL], [4.4, 1, 3], PEARL);
    }
  }
  y.put("slab", [0, 11.3, RAIL + 4.6], [46, 0.9, 5.6], PEARL);
  y.put("vault", [0, 11.8, RAIL + 1.6], [6.4, 6.4, 46], "#FFFFFF", [0, Math.PI / 2, 0]);
  for (let x = -23; x <= 23; x += 5.75) y.put("hoop", [x, 11.8, RAIL + 1.6], [6.4, 6.4, 3], PEARL, [0, Math.PI / 2, 0]);
  for (const x of [-16, 16]) y.put("slab", [x, 5.5, RAIL + 5], [3, 11, 3], STONE);
  return y;
}
const RAIL = -HALF - 7.5;

/** Where the race in the air comes down low enough to clip a tree. */
const LOW = spots(TRACKS["sky-dash"]).filter((l) => l.y! < 13);
/** Past the edge. West is the river, then Downtown. East is new ground that's still being made. */
function beyond() {
  const y = new Yard();
  y.r = rng(8);
  const { range, r } = y;
  // Groves and hills, all the way around.
  for (let i = 0; i < 230; i++) {
    const a = r() * 6.283;
    const far = range(140, 330);
    const [x, z] = [Math.cos(a) * far, Math.sin(a) * far];
    if (x < -120 && Math.abs(z) < 96) continue;
    if (Math.abs(z - RAIL) < 9 || x > 175 || LOW.some((l) => Math.hypot(l.x - x, l.z - z) < 17)) continue;
    y.tree(x, 0, z, range(1.8, 3.4));
  }
  for (let i = 0; i < 34; i++) {
    const a = -1.1 + (i / 34) * 6.283;
    const far = range(330, 390);
    const [x, z] = [Math.cos(a) * far, Math.sin(a) * far];
    if (x < -150 && Math.abs(z) < 210) continue;
    y.put("leaf", [x, -8, z], [range(50, 90), range(18, 44), range(50, 90)], x > 200 ? "#B4644A" : ["#4F8A52", "#5F9A55", "#3F7A55"][i % 3], [0, r() * 6, 0]);
  }
  // Downtown, across the water: garden towers, the gold guild hall and the needle.
  for (let i = 0; i < 34; i++) {
    const x = -range(238, 350);
    gardenTower(y, x, range(-190, 190), range(9, 17), range(22, 62) + (-x - 238) * 0.32, 6);
  }
  y.put("lip", [-246, 14, 34], [21, 28, 21], PEARL);
  for (let i = 0; i < 3; i++) (y.put("glass", [-246, 5 + i * 8, 34], [21.4, 5.4, 21.4]), y.put("lip", [-246, 8.6 + i * 8, 34], [22.8, 1.4, 22.8], PEARL));
  y.put("ball", [-246, 27, 34], [20, 20, 20], "#FFC44A");
  y.put("lip", [-246, 29, 34], [20.6, 1, 20.6], "#FFE3AE");
  y.put("trunk", [-246, 54, 34], [0.8, 14, 0.8], "#FFD978");
  y.put("trunk", [-262, 62, -46], [3.2, 124, 3.2], PEARL);
  y.put("saucer", [-262, 104, -46], [15, 12, 15], PEARL);
  y.put("dome", [-262, 105, -46], [13, 9, 13]);
  y.put("hoop", [-262, 104, -46], [15, 15, 12], GOLD, [Math.PI / 2, 0, 0]);
  y.put("trunk", [-262, 134, -46], [0.7, 26, 0.7], GOLD);
  // New ground in the east: rows of first plants, thinning out into bare red soil.
  for (let row = 0; row < 14; row++)
    for (let z = -210; z < 210; z += 7) if (r() < 1.05 - row * 0.075) y.put("leaf", [150 + row * 9 + range(-1, 1), 0.3, z + range(-1.5, 1.5)], [range(1, 2.4), range(0.6, 1.4), range(1, 2.4)], y.leaf(), [0, r() * 6, 0]);
  for (const z of [-90, 40, 160]) for (let k = 0; k < 4; k++) y.put("dome", [168 + k * 15, 0, z], [5.4, 5, 5.4]);
  return y;
}

/** The machine that turns red ground green. It never stops, and it's never in a hurry. */
function Maker({ z, x, late }: { x: number; z: number; late: number }) {
  const g = useRef<THREE.Group>(null);
  const beam = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + late;
    g.current!.position.z = z + Math.sin(t * 0.035) * 60;
    beam.current!.scale.x = 1 + Math.sin(t * 1.4) * 0.05;
  });
  return (
    <group ref={g} position={[x, 0, z]}>
      {[-24, 24].map((k) => (
        <mesh key={k} position={[k, 17, 0]}>
          <boxGeometry args={[6, 34, 13]} />
          <meshLambertMaterial color={PEARL} />
        </mesh>
      ))}
      <mesh position={[0, 36, 0]}>
        <boxGeometry args={[58, 8, 17]} />
        <meshLambertMaterial color="#F6E9DA" />
      </mesh>
      <mesh position={[-29.2, 36, 0]}>
        <boxGeometry args={[0.4, 2.4, 14]} />
        <meshBasicMaterial color={TEAL} toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[0, 31.8, 0]}>
        <boxGeometry args={[40, 0.6, 12]} />
        <meshBasicMaterial color={TEAL} toneMapped={false} />
      </mesh>
      <mesh ref={beam} position={[0, 16, 0]}>
        <boxGeometry args={[36, 31, 9]} />
        <meshBasicMaterial color="#A8FFE9" transparent opacity={0.17} depthWrite={false} blending={THREE.AdditiveBlending} />
      </mesh>
    </group>
  );
}

const waterShader = {
  vertexShader: "varying vec3 w; void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}",
  fragmentShader: `varying vec3 w;uniform float t;
float n(vec2 q){q=floor(q+.5);vec3 p=fract(vec3(q.xyx)*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float s(vec2 q){vec2 i=floor(q),f=fract(q);f=f*f*(3.-2.*f);return mix(mix(n(i),n(i+vec2(1.,0.)),f.x),mix(n(i+vec2(0.,1.)),n(i+vec2(1.,1.)),f.x),f.y);}
void main(){float d=distance(w,cameraPosition);vec2 q=w.xz;
float a=s(q*vec2(.5,.9)+vec2(t*.3,t*.5)),b=s(q*vec2(1.3,1.9)-vec2(t*.6,t*.2));
float near=1.-smoothstep(30.,150.,d);
vec3 v=normalize(cameraPosition-w);float f=pow(1.-max(v.y,0.),3.);
vec3 k=mix(vec3(.04,.46,.6),vec3(.98,.64,.62),f*.62);
k+=(smoothstep(.62,.78,a*.55+b*.45)*near)*vec3(1.,.85,.66)*.38;
k+=(a-.5)*.12;
gl_FragColor=vec4(mix(k,vec3(.549,.498,.714),smoothstep(160.,420.,d)*.6),1.);}`,
};

/** Flat pieces of ground, all in one shape. The picture on them lines up across every piece. */
function flat(rects: readonly (readonly number[])[], h: number, scale: number) {
  const [pos, uv, index]: number[][] = [[], [], []];
  for (const [a, b, c, d] of rects) {
    const n = pos.length / 3;
    for (const [x, z] of [[a, b], [a, d], [c, d], [c, b]]) (pos.push(x, h, z), uv.push(x / scale, z / scale));
    index.push(n, n + 1, n + 2, n, n + 2, n + 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}
function lawn() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  const r = rng(3);
  g.fillStyle = "#6E9F55";
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2600; i++) {
    g.fillStyle = ["#5D8F49", "#80B061", "#76A85B", "#4F8344"][i % 4];
    g.fillRect(r() * 256, r() * 256, 2 + r() * 4, 2 + r() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  return t;
}

function Ground() {
  const kit = useMemo(() => {
    const water = new THREE.ShaderMaterial({ fog: false, uniforms: { t: { value: 0 } }, ...waterShader });
    const grass = new THREE.MeshLambertMaterial({ map: lawn() });
    const far = 420;
    const wide = [[-far, -far, 150, RIVER[1]], [RIVER[2], RIVER[1], 150, RIVER[3]], [-far, RIVER[3], 150, far]];
    return {
      water,
      grass,
      soil: new THREE.MeshLambertMaterial({ color: "#B4644A" }),
      land: flat(wide, -0.02, 9),
      east: flat([[150, -far, far, far]], -0.03, 9),
      wet: flat([RIVER.map((v, i) => (i === 0 ? -240 : v)), ...WATER], 0.045, 1),
      old: flat([[-far, RIVER[1], -240, RIVER[3]]], -0.02, 9),
    };
  }, []);
  useEffect(() => () => {
    for (const g of [kit.land, kit.east, kit.wet, kit.old]) g.dispose();
    kit.grass.map?.dispose();
    for (const m of [kit.water, kit.grass, kit.soil]) m.dispose();
  }, [kit]);
  useFrame(({ clock }) => setTime(kit.water, clock.elapsedTime));
  return (
    <>
      <mesh geometry={kit.land} material={kit.grass} receiveShadow />
      <mesh geometry={kit.old} material={kit.grass} />
      <mesh geometry={kit.east} material={kit.soil} />
      <mesh geometry={kit.wet} material={kit.water} />
    </>
  );
}
const setTime = (m: THREE.ShaderMaterial, t: number) => void (m.uniforms.t.value = t);

/** The Sunline. It pulls in, waits, and heads out over the river. */
function Train() {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime % 34;
    const x = t < 9 ? 400 * (1 - t / 9) ** 2 : t < 16 ? 0 : -400 * Math.min(1, (t - 16) / 9) ** 2;
    g.current!.position.x = x;
    g.current!.visible = t < 26;
  });
  return (
    <group ref={g} position={[400, 13.2, RAIL]}>
      {[-1.5, -0.5, 0.5, 1.5].map((k) => (
        <group key={k} position={[k * 11.4, 0, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]} scale={[1, 1, 0.92]}>
            <capsuleGeometry args={[1.45, Math.abs(k) > 1 ? 8.6 : 8.4, 6, 18]} />
            <meshLambertMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0, 0.35, 1.32]}>
            <boxGeometry args={[9, 0.7, 0.12]} />
            <meshBasicMaterial color="#FFE3A3" toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.45, 1.3]}>
            <boxGeometry args={[10, 0.16, 0.1]} />
            <meshBasicMaterial color={GOLD} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Deliveries, up over the streets. */
function Deliveries({ pieces }: { pieces: ReturnType<typeof usePieces>["pieces"] }) {
  const N = 26;
  const [body, crate, light] = [useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null), useRef<THREE.InstancedMesh>(null)];
  const o = useMemo(() => new THREE.Object3D(), []);
  const lanes = useMemo(() => {
    const r = rng(31);
    const main = STREETS.filter((s) => !s.alley);
    return Array.from({ length: N }, (_, i) => {
      const { r: q } = main[i % main.length];
      return { wide: q[2] - q[0] > q[3] - q[1], mid: q[2] - q[0] > q[3] - q[1] ? (q[1] + q[3]) / 2 : (q[0] + q[2]) / 2, side: r() < 0.5 ? -1 : 1, off: 2 + r() * 3, h: 17 + r() * 11, go: 5 + r() * 6, from: r() * 300 };
    });
  }, []);
  useFrame(({ clock }) => {
    const t = clock.elapsedTime;
    lanes.forEach((l, i) => {
      const k = (((l.from + t * l.go) % 300) - 150) * l.side;
      const y = l.h + Math.sin(t * 1.6 + i) * 0.25;
      const [x, z] = l.wide ? [k, l.mid + l.off * l.side] : [l.mid + l.off * l.side, k];
      const put = (m: THREE.InstancedMesh, h: number, a: number, b: number, c: number) => {
        o.position.set(x, y + h, z);
        o.rotation.set(0, l.wide ? Math.PI / 2 : 0, 0);
        o.scale.set(a, b, c);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
      };
      put(body.current!, 0, 1.2, 0.8, 1.2);
      put(crate.current!, -0.95, 0.9, 0.7, 1.1);
      put(light.current!, -0.42, 0.34, 0.14, 0.34);
    });
    for (const m of [body, crate, light]) m.current!.instanceMatrix.needsUpdate = true;
  });
  useEffect(() => {
    lanes.forEach((_, i) => crate.current!.setColorAt(i, new THREE.Color(["#D59A5B", "#19A78E", "#FF8A5C", "#F3F5FA"][i % 4])));
    crate.current!.instanceColor!.needsUpdate = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a ref never changes
  }, [lanes]);
  return (
    <>
      <instancedMesh ref={body} args={[pieces.saucer[0], pieces.saucer[1], N]} frustumCulled={false} />
      <instancedMesh ref={crate} args={[pieces.slab[0], pieces.box[1], N]} frustumCulled={false} />
      <instancedMesh ref={light} args={[pieces.lip[0], undefined, N]} frustumCulled={false}>
        <meshBasicMaterial color={TEAL} toneMapped={false} />
      </instancedMesh>
    </>
  );
}

/** Light you can read, turning over each big crossing. */
function Beacon({ at, text, color, lift = 11 }: { at: [number, number]; text: string; color: string; lift?: number }) {
  const g = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    g.current!.rotation.y = clock.elapsedTime * 0.35 + at[0];
    g.current!.position.y = lift + Math.sin(clock.elapsedTime * 0.8 + at[1]) * 0.25;
  });
  return (
    <group position={[at[0], 0, at[1]]}>
      <group ref={g}>
        {[0, 1, 2, 3].map((k) => (
          <Sign key={k} text={text} width={4.6} height={1.1} size={0.62} color={color} position={[Math.sin((k * Math.PI) / 2) * 2.6, 0, Math.cos((k * Math.PI) / 2) * 2.6]} rotation={[0, (k * Math.PI) / 2, 0]} />
        ))}
        {[0.95, -0.95].map((y) => (
          <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[3.1, 0.06, 8, 48]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
        ))}
        <mesh>
          <cylinderGeometry args={[3.1, 3.1, 1.9, 40, 1, true]} />
          <meshBasicMaterial color={color} transparent opacity={0.1} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/** The sun. The city never moves, so its shadows are worked out once. */
function Sun() {
  const light = useRef<THREE.DirectionalLight>(null);
  const { gl, scene } = useThree();
  const fine = useMemo(() => !matchMedia("(pointer: coarse)").matches, []);
  useEffect(() => {
    const l = light.current!;
    scene.add(l.target);
    l.target.position.set(0, 0, 0);
    l.target.updateMatrixWorld();
    // eslint-disable-next-line react-hooks/immutability -- the renderer isn't React's
    gl.shadowMap.autoUpdate = false;
    // The buildings go in after the first frame, so look again a few times.
    const ids = [60, 500, 1600].map((ms) => setTimeout(() => void (gl.shadowMap.needsUpdate = true), ms));
    return () => {
      ids.forEach(clearTimeout);
      scene.remove(l.target);
    };
  }, [gl, scene]);
  return <directionalLight ref={light} castShadow position={[-110, 120, -62]} intensity={2.5} color="#FFD3A0" shadow-mapSize={fine ? [4096, 4096] : [2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.25} shadow-camera-left={-168} shadow-camera-right={168} shadow-camera-top={150} shadow-camera-bottom={-150} shadow-camera-near={10} shadow-camera-far={360} />;
}

/** The whole neighborhood. `extra` stamps more into it: the big fronts on the plaza. */
export function District({ extra }: { extra?: (y: Yard) => void }) {
  const kit = usePieces();
  const [near, far] = useMemo(() => {
    const y = town();
    extra?.(y);
    return [y, beyond()].map((o) => [...o.tiles].flatMap(([k, bags]) => [...bags].map(([piece, bag]) => ({ key: k + piece, piece, bag }))));
  }, [extra]);
  const ground = useMemo(() => {
    const main = flat([...STREETS.filter((s) => !s.alley).map((s) => s.r), [-52, -50, 48, 60]], 0.012, 7);
    const back = flat(STREETS.filter((s) => s.alley).map((s) => s.r), 0.02, 7);
    const dim = new THREE.MeshLambertMaterial({ map: kit.top.map, color: "#B9A9BE" });
    return { main, back, dim };
  }, [kit]);
  useEffect(() => () => (ground.main.dispose(), ground.back.dispose(), ground.dim.dispose()), [ground]);
  return (
    <>
      <fog attach="fog" args={[FOG, 90, 430]} />
      <hemisphereLight args={["#E6E2FF", "#8C7A9A", 1.75]} />
      <Sun />
      <Heavens mist={false} />
      <Ground />
      <mesh geometry={ground.main} material={kit.top} receiveShadow />
      <mesh geometry={ground.back} material={ground.dim} receiveShadow />
      {near.map((s) => (
        <Stamps key={s.key} bag={s.bag} shape={kit.pieces[s.piece][0]} paint={kit.pieces[s.piece][1]} shade />
      ))}
      {far.map((s) => (
        <Stamps key={s.key} bag={s.bag} shape={kit.pieces[s.piece][0]} paint={kit.pieces[s.piece][1]} />
      ))}
      <Train />
      <Deliveries pieces={kit.pieces} />
      <Maker x={262} z={40} late={0} />
      <Maker x={318} z={-90} late={50} />
      <Beacon at={[-58, -56]} text="RIVER ST" color={TEAL} />
      <Beacon at={[54, -56]} text="MARKET ST" color={GOLD} />
      <Beacon at={[54, 66]} text="SOUTH ST" color={TEAL} />
      <Beacon at={[-58, 66]} text="THE PARK" color={GOLD} />
      <Sign text="EASTBANK" width={16} height={2.2} color="#0F1E45" size={0.82} position={[0, 11.3, RAIL + 7.45]} />
      {BUILDINGS.filter((b) => b.sign).map((b) => {
        const t = FACE[b.face];
        const d = (b.face === "e" || b.face === "w" ? b.w : b.d) + 0.5;
        return <Sign key={`${b.x},${b.z}`} text={b.sign!} width={8.4} height={1.15} color="#FFFFFF" background="#1B2A48" size={0.7} position={[b.x + Math.sin(t) * d, 4.2, b.z + Math.cos(t) * d]} rotation={[0, t, 0]} />;
      })}
    </>
  );
}
