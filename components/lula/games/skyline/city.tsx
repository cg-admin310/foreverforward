"use client";

// The city you race through: round towers with gardens on every floor, rooftops to
// run on and a data hall to fly through. It's a few shapes stamped many times, cut
// into 100-meter blocks so only the ones near you get drawn.

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { AMBER, FOG, GOLD, Heavens, LEAVES, Stamps, STONE, TEAL, usePieces, type Bag, type Piece } from "@/components/lula/city-kit";
import { Sign } from "@/components/lula/sign";
import { rng } from "@/lib/lula/math";
import { AFTER, partAt, place, ROAD, type Course, type Runner } from "@/lib/lula/skyline";

const BLOCK = 100;

/** Stamps pieces at places on the course. */
class Kit {
  blocks = new Map<number, Map<Piece, Bag>>();
  private o = new THREE.Object3D();
  private at = { x: 0, z: 0, yaw: 0 };
  constructor(private course: Course) {}
  put(piece: Piece, [s, u, h]: [number, number, number], size: [number, number, number], color = "#FFFFFF", [rx, ry, rz]: [number, number, number] = [0, 0, 0]) {
    const { o, at } = this;
    place(this.course, s, u, at);
    o.position.set(at.x, h, at.z);
    o.rotation.set(rx, at.yaw + ry, rz, "YXZ");
    o.scale.set(...size);
    o.updateMatrix();
    const b = Math.floor(s / BLOCK);
    if (!this.blocks.has(b)) this.blocks.set(b, new Map());
    const bags = this.blocks.get(b)!;
    if (!bags.has(piece)) bags.set(piece, { m: [], c: [] });
    bags.get(piece)!.m.push(o.matrix.clone());
    bags.get(piece)!.c.push(new THREE.Color(color));
  }
}

function build(c: Course) {
  const kit = new Kit(c);
  const r = rng(c.things.length * 991 + Math.round(c.line[200].x * 100));
  const range = (a: number, b: number) => a + r() * (b - a);
  const leaf = () => LEAVES[Math.floor(r() * LEAVES.length)];
  const bush = (s: number, u: number, h: number, big: number) => {
    for (let i = 0; i < 3; i++) kit.put("leaf", [s + range(-0.6, 0.6) * big, u + range(-0.6, 0.6) * big, h + big * 0.35], [big * range(0.55, 0.8), big * range(0.5, 0.75), big * range(0.55, 0.8)], leaf(), [0, r() * 6, 0]);
  };
  const tree = (s: number, u: number, h: number, big = 1) => {
    kit.put("trunk", [s, u, h + 1.1 * big], [0.16 * big, 2.2 * big, 0.16 * big], "#7A4F30");
    const top = [[0, 0, 2.7, 1.15], [0.8, 0.4, 2.3, 0.8], [-0.8, -0.3, 2.4, 0.85], [0.1, -0.8, 2.2, 0.75]];
    for (const [a, b, y, w] of top) kit.put("leaf", [s + b * big, u + a * big, h + y * big], [w * big, w * big * 0.85, w * big], leaf(), [0, r() * 6, 0]);
    for (let i = 0; i < 7; i++) {
      const a = r() * 6.28;
      kit.put("ball", [s + Math.sin(a) * 1.15 * big, u + Math.cos(a) * 1.25 * big, h + range(1.8, 2.9) * big], [0.15 * big, 0.15 * big, 0.15 * big], "#FF9E2C");
    }
  };
  const lamp = (s: number, u: number, h: number) => {
    kit.put("trunk", [s, u, h + 1.9], [0.07, 3.8, 0.07], "#C79A3C");
    kit.put("ball", [s, u - Math.sign(u) * 0.55, h + 3.85], [0.75, 0.13, 0.34], "#D9AE4C");
    kit.put("glow", [s, u - Math.sign(u) * 0.55, h + 3.74], [1, 0.05, 0.34], "#FFE9B0");
  };
  const panels = (s: number, u: number, h: number, n: number) => {
    for (let i = 0; i < n; i++) {
      kit.put("panel", [s + i * 2.3, u, h + 0.95], [2.7, 0.08, 2.1], "#FFFFFF", [0, 0, u > 0 ? -0.45 : 0.45]);
      kit.put("box", [s + i * 2.3, u, h + 0.4], [0.14, 0.9, 0.14], "#6E7690");
    }
  };
  /** A round tower. The gardens hang off the side you can see. */
  const tower = (s: number, u: number, wide: number, top: number, green: boolean) => {
    const floors = Math.floor((top + 34) / 4.4);
    let w = wide;
    const slim = r() < 0.5 ? 0.1 : 0;
    const spin = r() * 6;
    for (let i = 0; i < floors; i++) {
      const y = top - (floors - i) * 4.4;
      if (i > floors - 5) w -= slim * wide;
      kit.put("glass", [s, u, y + 1.9], [w, 3.9, w], ["#FFFFFF", "#FFEFD8", "#DDF4FF"][i % 3], [0, spin + i, 0]);
      kit.put("lip", [s, u, y + 4], [w + 1.1, 0.75, w + 1.1], i % 2 ? STONE : "#F3E6D6");
      if (!green || y < -24) continue;
      const toward = u > 0 ? -1 : 1;
      for (let k = 0; k < 7; k++) {
        // Angles around the side that faces the course, looking back at you a little.
        const a = range(-1.5, 0.9);
        const [ds, du] = [Math.sin(a) * (w + 0.9), toward * Math.cos(a) * (w + 0.9)];
        const big = range(0.7, 1.35);
        kit.put("leaf", [s + ds, u + du, y + 4.5], [big * 1.2, big * 0.75, big * 1.2], leaf(), [0, r() * 6, 0]);
        if (r() < 0.55) kit.put("leaf", [s + ds * 1.03, u + du * 1.03, y + 3], [big * 0.45, range(1.1, 2.3), big * 0.45], leaf(), [0, r() * 6, 0]);
      }
    }
    if (!green) return;
    for (let k = 0; k < 4; k++) {
      const a = r() * 6.28;
      tree(s + Math.sin(a) * w * 0.55, u + Math.cos(a) * w * 0.55, top + 0.35, range(1, 1.5));
    }
    panels(s - 2, u, top + 0.4, 3);
  };
  const saucer = (s: number, u: number, h: number, wide: number) => {
    kit.put("saucer", [s, u, h], [wide, wide * 0.55, wide], "#F3E6D6");
    kit.put("hoop", [s, u, h - 0.02 * wide], [wide * 0.98, wide * 0.98, wide], GOLD, [Math.PI / 2, 0, 0]);
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * 6.28;
      kit.put("leaf", [s + Math.sin(a) * wide * 0.8, u + Math.cos(a) * wide * 0.8, h + 0.25], [wide * 0.28, wide * 0.24, wide * 0.28], leaf(), [0, a, 0]);
    }
    if (wide > 3) tree(s, u, h, wide * 0.25);
  };

  /* Both sides of the course */
  const inHall = (s: number, more = 0) => s > c.hall[0] - more && s < c.hall[1] + more;
  const last = c.end + AFTER + 160;
  for (const d of [-1, 1]) {
    for (let s = -40 + d * 9; s < last; s += range(30, 40)) {
      if (inHall(s, 34)) continue;
      const wide = range(9, 14);
      const run = partAt(c, Math.max(0, s)) === "run";
      tower(s, d * (wide + (run ? 15 : 14) + range(0, 5)), wide, run ? range(4, 24) : range(-4, 26), true);
    }
    for (let s = -20; s < last; s += range(34, 50)) tower(s, d * range(62, 90), range(9, 15), range(14, 46), false);
    for (let s = 60; s < last; s += range(90, 150)) if (!inHall(s, 40)) saucer(s, d * range(24, 40), range(18, 30), range(5, 9));
  }

  /* The roofs you run on */
  const runFrom = c.first === "run" ? -40 : c.turn;
  const runTo = c.first === "run" ? c.turn : c.end + AFTER;
  const gaps = c.things.filter((t) => t.kind === "gap");
  const roofs: [number, number][] = [];
  let from = runFrom;
  for (const g of gaps) {
    roofs.push([from, g.s]);
    from = g.s + g.len;
  }
  roofs.push([from, runTo]);
  for (const [a, b] of roofs) {
    for (const [s, d] of [[a, 1], [b, -1]]) for (let y = 0; y > -30; y -= 6) kit.put("storey", [s + d * 0.4, 0, y - 3.05], [18.7, 6, 0.7], "#FFFFFF");
    for (const s of [a + 0.12, b - 0.12]) kit.put("glow", [s, 0, 0.04], [18.6, 0.08, 0.26], AMBER);
    for (let s = a + 1; s < b - 1; s += 2) {
      for (const d of [-1, 1]) {
        kit.put("glow", [s, d * (ROAD + 0.55), 0.13], [0.12, 0.06, 2.02], TEAL);
        kit.put("box", [s, d * (ROAD + 0.55), 0.05], [0.4, 0.14, 2.02], "#F7EBDC");
        kit.put("box", [s, d * 9.2, 0.45], [0.3, 0.9, 2.02], "#F7EBDC");
      }
    }
    for (const d of [-1, 1])
      for (let s = a + 4; s < b - 6; ) {
        const what = r();
        const u = d * 7.4;
        if (what < 0.4) {
          kit.put("box", [s + 1.6, u, 0.35], [2, 0.7, 4.2], "#CDB9A3");
          tree(s + 1.6, u, 0.6, 1.05);
          bush(s + 0.2, u, 0.7, 0.8);
          bush(s + 3, u, 0.7, 0.8);
          s += 7;
        } else if (what < 0.6) {
          panels(s + 1, u, 0, 3);
          s += 8.5;
        } else if (what < 0.8) {
          lamp(s, d * 6.1, 0);
          s += 5;
        } else {
          kit.put("box", [s + 1.5, u, 0.35], [1.6, 0.7, 4], "#CDB9A3");
          for (let k = 0; k < 3; k++) bush(s + 0.2 + k * 1.3, u, 0.7, 0.85);
          s += 6;
        }
      }
  }

  /* The data hall */
  const [h0, h1] = c.hall;
  for (let s = h0; s < h1; s += 5) {
    kit.put("box", [s + 2.5, 0, -2.4], [27, 0.6, 5.1], "#1B2A40");
    kit.put("box", [s + 2.5, 0, 15.4], [27, 0.6, 5.1], "#22324A");
    for (const d of [-1, 1]) {
      kit.put("rack", [s + 2.5, d * 12.6, 6.4], [2.4, 17, 4.5], "#FFFFFF");
      kit.put("box", [s, d * 11.9, 6.4], [1.6, 17.2, 0.4], "#31455F");
      kit.put("glow", [s + 2.5, d * 11.2, -1.95], [0.12, 0.1, 5.05], TEAL);
    }
    if (Math.round(s - h0) % 10 === 0) kit.put("glow", [s + 2.5, 0, 15], [5, 0.12, 1.5], "#EAFBFF");
    kit.put("glow", [s + 2.5, 0, -2.05], [0.16, 0.04, 2.4], "#2C8F9A");
  }
  for (const [s, face] of [[h0, -1], [h1, 1]] as const) {
    // The front of the building, with a door big enough to fly through.
    for (const d of [-1, 1]) {
      kit.put("box", [s + face, d * 27, 0], [26, 72, 5], STONE);
      kit.put("glow", [s + face * 3.6, d * 13.6, 6.4], [0.5, 14, 0.2], "#FFE2A0");
      kit.put("box", [s + face * 3.4, d * 13.6, 6.4], [1.6, 17.6, 0.6], "#33475E");
      for (let y = -32; y < 34; y += 8) kit.put("storey", [s + face * 2.4, d * 27.8, y], [21, 5, 3], "#FFFFFF");
      for (let k = 0; k < 16; k++) kit.put("leaf", [s + face * 4.4, d * range(16, 39), range(16, 36.6)], [range(0.8, 1.8), range(1, 3), 0.9], leaf(), [0, r() * 6, 0]);
      for (let k = 0; k < 4; k++) tree(s + face, d * (17 + k * 6), 36, 1.7);
    }
    kit.put("box", [s + face, 0, 26], [30, 20.6, 5], "#F3E6D6");
    for (const y of [20.5, 27.5]) kit.put("storey", [s + face * 2.4, 0, y], [26, 4.4, 3]);
    kit.put("box", [s + face * 3.4, 0, 15.6], [29, 1.6, 0.8], "#33475E");
    kit.put("glow", [s + face * 3.9, 0, 15.6], [16, 0.4, 0.2], "#FFE2A0");
    kit.put("box", [s + face, 0, -20], [30, 35, 5], STONE);
    for (let k = 0; k < 12; k++) kit.put("leaf", [s + face * 3.8, range(-13, 13), range(33, 37)], [range(1, 2), range(1.2, 3.4), 1], leaf(), [0, r() * 6, 0]);
  }
  // Long walls and a roof, so it's a building from outside too.
  for (let s = h0; s < h1; s += 10) {
    for (const d of [-1, 1]) for (let y = -30; y < 34; y += 8) kit.put("storey", [s + 5, d * 30, y + 4], [32, 7.6, 10.1]);
    kit.put("box", [s + 5, 0, 26], [28, 20, 10.1], STONE);
  }

  /* What's in the way */
  for (const t of c.things) {
    const { s, u, h, w } = t;
    if (t.kind === "low") {
      kit.put("box", [s, u, 0.42], [w * 2, 0.84, 0.8], "#24365C");
      kit.put("box", [s, u, 0.88], [w * 2 + 0.16, 0.12, 0.96], "#F7EBDC");
      kit.put("glow", [s - 0.46, u, 0.8], [w * 2 + 0.1, 0.14, 0.08], AMBER);
      for (let k = -w + 0.5; k < w - 0.3; k += 1.1) kit.put("glow", [s - 0.42, u + k, 0.4], [0.5, 0.1, 0.04], AMBER, [0, 0, 0.8]);
    } else if (t.kind === "bar") {
      for (const d of [-1, 1]) kit.put("box", [s, d * (w + 0.1), 1.6], [0.5, 3.2, 0.7], "#24365C");
      kit.put("box", [s, 0, h + 0.75], [w * 2 + 0.6, 1.3, 0.55], "#24365C");
      kit.put("glow", [s - 0.32, 0, h + 0.2], [w * 2, 0.16, 0.08], AMBER);
      for (let k = -w + 0.7; k < w - 0.4; k += 1.3) kit.put("glow", [s - 0.3, k, h + 0.8], [0.62, 0.13, 0.04], AMBER, [0, 0, -0.8]);
      for (let k = 0; k < 7; k++) kit.put("leaf", [s, range(-w, w), h + 1.55], [0.6, 0.35, 0.5], leaf(), [0, r() * 6, 0]);
    } else if (t.kind === "wall") {
      kit.put("box", [s, u, 1.35], [w * 2, 2.7, t.len], "#3B5074");
      kit.put("box", [s, u, 2.76], [w * 2 + 0.24, 0.16, t.len + 0.24], "#F7EBDC");
      for (const d of [-1, 1]) kit.put("glow", [s - t.len / 2 - 0.03, u + d * (w - 0.12), 1.4], [0.14, 2.5, 0.06], AMBER);
      for (let k = 0; k < 4; k++) kit.put("box", [s - t.len / 2 - 0.05, u, 0.6 + k * 0.5], [w * 1.5, 0.16, 0.1], "#1B2A48");
      bush(s - 0.5, u - w * 0.4, 2.8, 0.8);
      bush(s + 0.5, u + w * 0.4, 2.8, 0.8);
    } else if (t.kind === "pad") {
      for (let k = 0; k < 3; k++) for (const d of [-1, 1]) kit.put("glow", [s - 1.1 + k * 1.05, u + d * 0.5, 0.05], [1.25, 0.05, 0.3], TEAL, [0, d * 0.62, 0]);
    } else if (t.kind === "beam") {
      const hall = inHall(s);
      kit.put("box", [s, 0, h], [hall ? 25 : 44, 0.9, 1.7], hall ? "#40556F" : "#F3E6D6");
      kit.put("glow", [s - 0.9, 0, h - 0.32], [hall ? 25 : 44, 0.14, 0.08], AMBER);
      kit.put("glow", [s - 0.9, 0, h + 0.32], [hall ? 25 : 44, 0.14, 0.08], AMBER);
      if (!hall) for (let k = -20; k < 20; k += 2.4) kit.put("leaf", [s, k + r(), h + 0.55], [0.9, 0.4, 0.8], leaf(), [0, r() * 6, 0]);
    } else if (t.kind === "mast") {
      const [a, b] = inHall(s) ? [-2, 15] : [-34, 22];
      kit.put("trunk", [s, u, (a + b) / 2], [w, b - a, w], "#4A6189");
      for (let y = 1; y < 14; y += 2.6) kit.put("lip", [s, u, y], [w + 0.08, 0.3, w + 0.08], AMBER);
    } else if (t.kind === "pod") {
      if (!inHall(s)) saucer(s, u, h + 0.2, w);
      else {
        // Indoors it's a cooling unit, off on its rounds.
        kit.put("lip", [s, u, h], [w, 0.9, w], "#D9E2F2");
        kit.put("lip", [s, u, h + 0.5], [w * 0.8, 0.3, w * 0.8], "#24365C");
        kit.put("lip", [s, u, h - 0.5], [w * 0.7, 0.3, w * 0.7], "#24365C");
        kit.put("hoop", [s, u, h], [w * 1.02, w * 1.02, w * 1.6], AMBER, [Math.PI / 2, 0, 0]);
        for (let k = 0; k < 4; k++) kit.put("glow", [s, u, h + 0.67], [w * 1.3, 0.05, 0.1], "#8FE9FF", [0, (k * Math.PI) / 4, 0]);
      }
    }
  }

  /* The line you finish at */
  for (const [s, color] of [[c.end, GOLD]] as const) {
    const low = partAt(c, c.end - 1) === "run" ? 0 : -1;
    const [wide, tall] = low ? [10.5, 13.5] : [6, 6.4];
    for (const d of [-1, 1]) {
      kit.put("box", [s, d * wide, low + tall / 2], [0.8, tall, 0.8], "#24365C");
      kit.put("glow", [s - 0.44, d * wide, low + tall / 2], [0.24, tall - 0.4, 0.06], color);
    }
    kit.put("box", [s, 0, low + tall], [wide * 2 + 0.8, 1.7, 0.8], "#24365C");
  }
  return { blocks: kit.blocks, roofs };
}

/** A strip that follows the course: its top, or its two sides. */
function ribbon(c: Course, a: number, b: number, sides: boolean) {
  const at = { x: 0, z: 0, yaw: 0 };
  const pos: number[] = [];
  const uv: number[] = [];
  const index: number[] = [];
  const W = 9.4;
  const edges: [number, number, number][][] = sides ? [[[-W, 0, 0], [-W, -30, 1]], [[W, -30, 1], [W, 0, 0]]] : [[[-W, 0, 0], [W, 0, 1]]];
  const n = Math.max(1, Math.ceil((b - a) / 3));
  for (const [p, q] of edges) {
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) {
      const s = a + ((b - a) * i) / n;
      for (const [u, h, v] of [p, q]) {
        place(c, s, u, at);
        pos.push(at.x, h, at.z);
        uv.push(sides ? s / 22 : (v * W * 2) / 7, sides ? v * 7 : s / 7);
      }
      if (i < n) index.push(base + i * 2, base + i * 2 + 1, base + i * 2 + 2, base + i * 2 + 1, base + i * 2 + 3, base + i * 2 + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

export function City({ course, me }: { course: Course; me: React.RefObject<Runner> }) {
  const { blocks, roofs } = useMemo(() => build(course), [course]);
  const kit = usePieces();
  const strips = useMemo(
    () =>
      roofs.flatMap(([a, b]) => {
        const out: { at: number; top: THREE.BufferGeometry; side: THREE.BufferGeometry }[] = [];
        for (let s = a; s < b; s += BLOCK) out.push({ at: s, top: ribbon(course, s, Math.min(b, s + BLOCK), false), side: ribbon(course, s, Math.min(b, s + BLOCK), true) });
        return out;
      }),
    [course, roofs]
  );
  useEffect(() => () => strips.forEach((s) => (s.top.dispose(), s.side.dispose())), [strips]);

  const shown = useRef(new Map<number, THREE.Object3D>());
  useFrame(() => {
    const s = me.current.s;
    shown.current.forEach((o, at) => void (o.visible = at + BLOCK > s - 45 && at < s + 330));
  });
  const show = (at: number) => (o: THREE.Object3D | null) => void (o ? shown.current.set(at, o) : shown.current.delete(at));
  const end = place(course, course.end - 0.45, 0, { x: 0, z: 0, yaw: 0 });
  const low = partAt(course, course.end - 1) === "run";
  return (
    <>
      <fog attach="fog" args={[FOG, 70, 330]} />
      <hemisphereLight args={["#E8E4FF", "#7A6A9A", 2.2]} />
      <directionalLight position={[-40, 50, -30]} intensity={2} color="#FFD6A4" />
      <Heavens />
      {[...blocks].map(([b, bags]) => (
        <group key={b} ref={show(b * BLOCK)}>
          {[...bags].map(([piece, bag]) => (
            <Stamps key={piece} bag={bag} shape={kit.pieces[piece][0]} paint={kit.pieces[piece][1]} />
          ))}
        </group>
      ))}
      {strips.map((s) => (
        <group key={s.at} ref={show(s.at + 0.5)}>
          <mesh geometry={s.top} material={kit.top} />
          <mesh geometry={s.side} material={kit.side} />
        </group>
      ))}
      <Sign text="FINISH" width={8} height={1.5} color="#FFC93C" size={0.9} position={[end.x, low ? 6.4 : 12.5, end.z]} rotation={[0, end.yaw + Math.PI, 0]} />
    </>
  );
}
