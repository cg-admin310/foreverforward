// The business as a floor plan: where every device sits, and the furniture it
// sits on, for each kind of business. Pure data, so the model (node
// positions) and the 3D set (the furniture) always agree.
//
// One plan for every business: a network closet in the back-left corner (the
// rack with the modem, firewall, router and core switch, and a two-post rack
// with the area switches), a clear aisle across the middle where the cables
// run from the closet door, the first area along the front and the second
// along the back. Each kind of business furnishes those areas its own way, so
// a store reads as a store (a checkout counter and shelf aisles) and a clinic
// as a clinic (exam tables and a check-in desk).
//
// Scale: about 1.15 m to a unit, so a desk top is 0.65, a counter 0.8, a door
// 1.78 and the ceiling 2.4. The network gear is drawn a little larger than
// life so it reads on a phone.

import type { BusinessType } from "@/lib/network/types";

export type V3 = [number, number, number];

/** The building: 15.4 by 10, centred on the origin. */
export const SHOP = {
  w: 15.4,
  d: 10,
  wallH: 2.4,
  wallT: 0.14,
  /** Inside faces of the outer walls. */
  in: { x0: -7.56, x1: 7.56, z0: -4.86, z1: 4.86 },
  closet: { x1: -3.6, z1: -1.7 },
  /** The closet door, in the closet's front wall. */
  door: { x0: -5.1, x1: -4.1, h: 1.78 },
  /** The front entrance, in the left wall (along z). */
  entrance: { z0: -1.35, z1: -0.35 },
  rack: [-6.4, -3.9] as [number, number],
  switchRack: [-4.6, -4.3] as [number, number],
  switchY: { A: 1.45, B: 0.95 },
  ap: [1.4, 1.98, -0.9] as V3,
  // Close in to the building, so the room fills a phone's stage.
  isp: [-8.6, 0, 3.8] as V3,
  internet: [-9.4, 3.3, 2.0] as V3,
  /** The cables leave the closet and run east and west along lanes in this band of the aisle. */
  lanes: { z0: -1.5, step: 0.12 },
} as const;

export const DESK_TOP = 0.65;
export const COUNTER_TOP = 0.8;
export const STAND_TOP = 0.58;

/** Surfaces drawn as many boxes in one draw call, grouped by how they take light. */
export type Finish = "matte" | "wood" | "metal" | "satin";

/** A box: centre, size, colour, and a turn about the vertical. */
export interface Part {
  k: Finish;
  p: V3;
  s: V3;
  c: string;
  ry?: number;
}
/** An upright cylinder: centre, radius, height. */
export interface Round {
  k: Finish;
  p: V3;
  r: number;
  h: number;
  c: string;
}
/** A soft round shape (foliage, a ball, an apple). */
export interface Blob {
  p: V3;
  r: number;
  c: string;
}

export interface Slot {
  /** Where the device sits: on top of its furniture, or the centre of a wall mount. */
  at: V3;
  /** Turned about the vertical; 0 faces the front of the building (+z). */
  ry?: number;
}

export type FloorKind = "tile" | "carpet" | "wood" | "concrete" | "quarry";
export interface FloorArea {
  kind: FloorKind;
  tone: string;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
}

export type WallItemKind = "window" | "board" | "cork" | "panel" | "hood" | "clock" | "rollup" | "shelf" | "menu";
export interface WallItem {
  kind: WallItemKind;
  /** Along the wall: world x on the back wall. */
  u: number;
  /** Height of its centre. */
  y: number;
  w: number;
  h: number;
}

export interface ShopPlan {
  a: Slot[];
  b: Slot[];
  w: Slot[];
  /** The two areas, for the floor tint and their labels. */
  zones: { center: V3; size: [number, number]; label: V3 }[];
  floors: FloorArea[];
  wall: string;
  back: WallItem[];
  parts: Part[];
  rounds: Round[];
  blobs: Blob[];
}

/* ----------------------------------------------------------------------------
 * Colours: natural materials, nothing that glows
 * ------------------------------------------------------------------------- */

const C = {
  oak: "#9C744F",
  walnut: "#5E4330",
  metal: "#3B3F45",
  steel: "#A9AEB5",
  laminate: "#E6E2DA",
  white: "#EDEBE6",
  fabric: "#3F4A5A",
  stone: "#D3CEC3",
  cardboard: "#B48A5E",
  black: "#1D1E21",
  pot: "#B9663F",
  leaf: "#4E7A4A",
  leafDark: "#3C6239",
};

const PRODUCT = ["#C4473A", "#E0A63B", "#3E7CB1", "#5B8C5A", "#E8E1D3", "#8C5A9E", "#D9734E", "#2F5D62", "#F0C9A0", "#7C2F3A"];
const BOOK = ["#7C2F3A", "#2F5D62", "#3E5C8A", "#C49A3B", "#5B7A4A", "#8A4F2E", "#E8E1D3", "#4A3F5C"];
const BOX = ["#B48A5E", "#A57D52", "#C29A6B", "#9E7650"];

/** A small seeded random sequence, so the same shelves get the same stock on every visit. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ----------------------------------------------------------------------------
 * Furniture, built in its own frame (front toward +z) and placed with a turn
 * ------------------------------------------------------------------------- */

type L = [Finish, V3, V3, string];

/** A builder collecting one plan's parts. */
class Builder {
  parts: Part[] = [];
  rounds: Round[] = [];
  blobs: Blob[] = [];

  /** Puts pieces built in a local frame at (x, z), turned by ry. */
  put(x: number, z: number, ry: number, items: L[], y0 = 0) {
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    for (const [k, p, size, color] of items) {
      this.parts.push({ k, p: [x + p[0] * c + p[2] * s, p[1] + y0, z - p[0] * s + p[2] * c], s: size, c: color, ry });
    }
  }
  box(k: Finish, p: V3, s: V3, c: string, ry = 0) {
    this.parts.push({ k, p, s, c, ry });
  }
  cyl(k: Finish, p: V3, r: number, h: number, c: string) {
    this.rounds.push({ k, p, r, h, c });
  }
  blob(p: V3, r: number, c: string) {
    this.blobs.push({ p, r, c });
  }

  desk(x: number, z: number, w = 1.4, d = 0.65, ry = 0, top = C.oak) {
    this.put(x, z, ry, [
      ["wood", [0, DESK_TOP - 0.02, 0], [w, 0.04, d], top],
      ["metal", [-(w / 2 - 0.05), (DESK_TOP - 0.04) / 2, 0], [0.05, DESK_TOP - 0.04, d - 0.08], C.metal],
      ["metal", [w / 2 - 0.05, (DESK_TOP - 0.04) / 2, 0], [0.05, DESK_TOP - 0.04, d - 0.08], C.metal],
      ["metal", [0, DESK_TOP * 0.62, -d / 2 + 0.06], [w - 0.14, DESK_TOP * 0.42, 0.02], C.metal],
    ]);
  }
  /** An office chair; the person in it faces local +z. */
  chair(x: number, z: number, ry = 0, color = C.fabric) {
    this.put(x, z, ry, [
      ["matte", [0, 0.42, 0], [0.44, 0.07, 0.42], color],
      ["matte", [0, 0.72, -0.21], [0.42, 0.44, 0.06], color],
      ["metal", [0, 0.21, 0], [0.05, 0.38, 0.05], C.metal],
      ["metal", [0, 0.03, 0], [0.5, 0.04, 0.06], C.metal],
      ["metal", [0, 0.03, 0], [0.06, 0.04, 0.5], C.metal],
    ]);
  }
  /** A four-legged chair, for tables and classrooms. */
  sideChair(x: number, z: number, ry = 0, color = C.oak, seat = 0.4) {
    this.put(x, z, ry, [
      ["wood", [0, seat, 0], [0.4, 0.04, 0.4], color],
      ["wood", [0, seat + 0.24, -0.18], [0.38, 0.3, 0.04], color],
      ["metal", [0, seat / 2, 0.17], [0.36, seat, 0.03], C.metal],
      ["metal", [0, seat / 2, -0.17], [0.36, seat, 0.03], C.metal],
    ]);
  }
  counter(x: number, z: number, w: number, d = 0.6, ry = 0, body = C.laminate, top = C.stone, h = COUNTER_TOP) {
    this.put(x, z, ry, [
      ["matte", [0, (h - 0.04) / 2 + 0.04, 0], [w, h - 0.08, d], body],
      ["satin", [0, h - 0.02, 0], [w + 0.06, 0.04, d + 0.06], top],
      ["matte", [0, 0.04, -0.03], [w - 0.04, 0.08, d - 0.06], C.black],
    ]);
  }
  table(x: number, z: number, w: number, d: number, ry = 0, top = C.oak, h = DESK_TOP) {
    const lx = w / 2 - 0.06;
    const lz = d / 2 - 0.06;
    this.put(x, z, ry, [
      ["wood", [0, h - 0.02, 0], [w, 0.04, d], top],
      ...([-1, 1].flatMap((sx) => [-1, 1].map((sz) => ["metal", [sx * lx, (h - 0.04) / 2, sz * lz], [0.045, h - 0.04, 0.045], C.metal] as L))),
    ]);
  }
  /** A small cabinet a printer sits on. */
  stand(x: number, z: number, w = 0.7, d = 0.5, color = C.white) {
    this.put(x, z, 0, [
      ["satin", [0, STAND_TOP / 2, 0], [w, STAND_TOP, d], color],
      ["matte", [0, STAND_TOP * 0.5, d / 2 + 0.003], [w - 0.08, 0.006, 0.004], C.metal],
    ]);
  }
  /** Open shelving: posts, decks, and whatever fills them. */
  shelving(x: number, z: number, w: number, d: number, h: number, levels: number, ry = 0, frame = C.steel, fill?: "boxes" | "books" | "products", seed = 1) {
    const items: L[] = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) items.push(["metal", [sx * (w / 2 - 0.02), h / 2, sz * (d / 2 - 0.02)], [0.04, h, 0.04], frame]);
    const rand = seeded(seed);
    for (let i = 0; i < levels; i++) {
      const y = 0.1 + (i * (h - 0.2)) / Math.max(1, levels - 1);
      items.push(["metal", [0, y, 0], [w, 0.03, d], frame]);
      if (!fill || i === levels - 1) continue;
      let u = -w / 2 + 0.06;
      while (u < w / 2 - 0.1) {
        const bw = fill === "books" ? 0.04 + rand() * 0.035 : fill === "products" ? 0.12 + rand() * 0.1 : 0.22 + rand() * 0.2;
        if (u + bw > w / 2 - 0.05) break;
        const bh = fill === "books" ? 0.2 + rand() * 0.1 : fill === "products" ? 0.14 + rand() * 0.14 : 0.16 + rand() * 0.18;
        const bd = fill === "books" ? d * 0.7 : d * (0.6 + rand() * 0.3);
        const palette = fill === "books" ? BOOK : fill === "products" ? PRODUCT : BOX;
        const gap = fill === "books" ? (rand() < 0.08 ? 0.08 : 0.003) : 0.03 + rand() * 0.03;
        items.push(["matte", [u + bw / 2, y + 0.015 + bh / 2, 0], [bw, bh, bd], palette[Math.floor(rand() * palette.length)]]);
        u += bw + gap;
      }
    }
    this.put(x, z, ry, items);
  }
  /** A store shelf aisle: shelves and stock on both faces of a centre panel, running along x. */
  gondola(x0: number, x1: number, z: number, seed: number) {
    const len = x1 - x0;
    const cx = (x0 + x1) / 2;
    const h = 1.3;
    const items: L[] = [
      ["metal", [0, 0.06, 0], [len, 0.12, 0.72], C.metal],
      ["matte", [0, h / 2, 0], [len, h, 0.04], "#C9CCD0"],
      ["metal", [-len / 2, h / 2, 0], [0.04, h, 0.74], C.metal],
      ["metal", [len / 2, h / 2, 0], [0.04, h, 0.74], C.metal],
    ];
    const rand = seeded(seed);
    for (const side of [-1, 1]) {
      for (const y of [0.12, 0.5, 0.88]) {
        if (y > 0.2) items.push(["metal", [0, y, side * 0.19], [len - 0.04, 0.025, 0.34], C.steel]);
        let u = -len / 2 + 0.05;
        while (u < len / 2 - 0.1) {
          const bw = 0.12 + rand() * 0.1;
          if (u + bw > len / 2 - 0.04) break;
          const bh = 0.16 + rand() * 0.16;
          items.push(["matte", [u + bw / 2, y + 0.013 + bh / 2, side * 0.2], [bw, bh, 0.24], PRODUCT[Math.floor(rand() * PRODUCT.length)]]);
          u += bw + 0.015;
        }
      }
    }
    this.put(cx, z, 0, items);
  }
  plant(x: number, z: number, size = 1) {
    this.cyl("matte", [x, 0.18 * size, z], 0.17 * size, 0.36 * size, C.pot);
    this.blob([x, 0.62 * size, z], 0.3 * size, C.leaf);
    this.blob([x + 0.12 * size, 0.86 * size, z - 0.05 * size], 0.22 * size, C.leafDark);
    this.blob([x - 0.1 * size, 0.8 * size, z + 0.08 * size], 0.2 * size, C.leaf);
  }
  mug(x: number, y: number, z: number, color = "#E8E1D3") {
    this.cyl("satin", [x, y + 0.05, z], 0.04, 0.1, color);
  }
  /** A bag or backpack, sitting on whatever is at height y. */
  bag(x: number, y: number, z: number, color: string, ry = 0) {
    this.put(x, z, ry, [
      ["matte", [0, 0.17, 0], [0.32, 0.34, 0.18], color],
      ["matte", [0, 0.1, 0.1], [0.24, 0.14, 0.04], color],
    ], y);
  }
  pallet(x: number, z: number, y = 0, ry = 0) {
    this.put(x, z, ry, [
      ["wood", [0, 0.11, 0], [1.0, 0.03, 0.85], "#B08A5C"],
      ...[-0.42, 0, 0.42].map((u) => ["wood", [u, 0.05, 0], [0.1, 0.1, 0.85], "#9C7850"] as L),
    ], y);
  }
  /** A pallet stacked with boxes, wrapped or not. */
  load(x: number, z: number, y: number, seed: number, wrapped = false) {
    this.pallet(x, z, y);
    if (wrapped) {
      this.box("satin", [x, y + 0.13 + 0.36, z], [0.96, 0.72, 0.82], "#D9DDD8");
      return;
    }
    const rand = seeded(seed);
    for (let i = 0; i < 4; i++) {
      const sx = i % 2 ? 0.24 : -0.24;
      const sz = i < 2 ? -0.2 : 0.2;
      const h = 0.26 + rand() * 0.14;
      this.box("matte", [x + sx, y + 0.13 + h / 2, z + sz], [0.44, h, 0.38], BOX[i % BOX.length]);
      if (rand() < 0.6) this.box("matte", [x + sx, y + 0.13 + h + 0.12, z + sz], [0.4, 0.24, 0.34], BOX[(i + 1) % BOX.length]);
    }
  }
}

/* ----------------------------------------------------------------------------
 * Pieces every business shares
 * ------------------------------------------------------------------------- */

const IN = SHOP.in;
const CLOSET_FLOOR: FloorArea = { kind: "concrete", tone: "#6F7277", x0: IN.x0, x1: SHOP.closet.x1, z0: IN.z0, z1: SHOP.closet.z1 };
/** The first area runs along the front, the second along the back right of the closet. */
const ZONE_A = { center: [0, 0, 2.68] as V3, size: [15.12, 4.36] as [number, number], label: [-6.2, 0.05, 0.8] as V3 };
const ZONE_B = { center: [1.98, 0, -3.28] as V3, size: [11.16, 3.16] as [number, number], label: [-2.4, 0.05, -2.0] as V3 };
const whole = (kind: FloorKind, tone: string): FloorArea => ({ kind, tone, x0: IN.x0, x1: IN.x1, z0: IN.z0, z1: IN.z1 });
const areaA = (kind: FloorKind, tone: string): FloorArea => ({ kind, tone, x0: IN.x0, x1: IN.x1, z0: 0.5, z1: IN.z1 });
const areaB = (kind: FloorKind, tone: string, x1: number = IN.x1): FloorArea => ({ kind, tone, x0: SHOP.closet.x1, x1, z0: IN.z0, z1: SHOP.closet.z1 });

/** A welcome mat inside the entrance, a bin and a plant: every business has them. */
function entry(s: Builder) {
  const z = (SHOP.entrance.z0 + SHOP.entrance.z1) / 2;
  s.box("matte", [IN.x0 + 0.5, 0.008, z], [0.8, 0.016, 1.1], "#2E3138");
  s.plant(IN.x0 + 0.35, SHOP.entrance.z1 + 0.6, 0.9);
}

/* ----------------------------------------------------------------------------
 * The plans
 * ------------------------------------------------------------------------- */

const PLANS: Record<BusinessType, () => ShopPlan> = {
  /** A shop: a checkout counter with two registers, a self-checkout, two shelf aisles, and a stockroom. */
  store() {
    const s = new Builder();
    entry(s);
    // Checkout counter, cashiers behind it, a belt between the registers.
    s.counter(-4.6, 2.05, 3.6, 0.62, 0, "#3E4650", C.stone);
    s.box("satin", [-6.1, COUNTER_TOP + 0.008, 2.05], [0.5, 0.016, 0.42], C.black);
    s.box("satin", [-4.45, COUNTER_TOP + 0.008, 2.05], [1.0, 0.016, 0.42], C.black);
    s.box("metal", [-2.82, COUNTER_TOP + 0.16, 2.05], [0.04, 0.3, 0.5], C.steel);
    // Shopping baskets stacked by the counter.
    for (let i = 0; i < 3; i++) s.box("matte", [-6.95, 0.07 + i * 0.1, 2.9], [0.46, 0.12, 0.32], "#C23B32");
    s.box("metal", [-6.95, 0.42, 2.9], [0.44, 0.02, 0.02], C.steel);
    // Self-checkout: the kiosk and its bagging shelf.
    s.box("satin", [-1.5, 0.42, 2.1], [0.56, 0.84, 0.46], C.white);
    s.box("satin", [-1.5, 0.85, 2.18], [0.42, 0.02, 0.28], C.black);
    s.box("satin", [-0.92, 0.79, 2.1], [0.5, 0.03, 0.44], C.white);
    for (const dx of [-0.2, 0.2]) s.box("metal", [-0.92 + dx, 0.39, 2.1], [0.03, 0.78, 0.4], C.steel);
    // Price checker on a pole at the head of the aisles.
    s.box("metal", [0.25, 0.5, 2.75], [0.06, 1.0, 0.06], C.metal);
    s.box("metal", [0.25, 0.015, 2.75], [0.4, 0.03, 0.4], C.metal);
    // Two shelf aisles.
    s.gondola(1.0, 6.9, 1.6, 11);
    s.gondola(1.0, 6.9, 3.75, 23);
    // Stockroom: the office desk, a printer stand, shelving full of stock, a work table, a pallet.
    s.desk(-2.7, -4.42, 1.6);
    s.chair(-2.85, -3.75, Math.PI);
    s.mug(-3.42, DESK_TOP, -4.25);
    s.stand(-1.0, -4.5);
    s.shelving(2.6, -4.56, 1.6, 0.55, 1.85, 4, 0, C.steel, "boxes", 3);
    s.shelving(4.3, -4.56, 1.6, 0.55, 1.85, 4, 0, C.steel, "boxes", 5);
    s.shelving(6.0, -4.56, 1.6, 0.55, 1.85, 4, 0, C.steel, "boxes", 7);
    s.table(4.3, -2.75, 1.6, 0.75, 0, C.steel);
    s.box("matte", [4.8, DESK_TOP + 0.13, -2.8], [0.4, 0.26, 0.34], BOX[0]);
    s.load(6.6, -2.6, 0, 9);
    return {
      a: [{ at: [-5.5, COUNTER_TOP, 2.02] }, { at: [-3.4, COUNTER_TOP, 2.02] }, { at: [-1.5, 0.86, 2.02] }, { at: [0.25, 1.0, 2.8] }],
      b: [{ at: [-3.05, DESK_TOP, -4.5] }, { at: [-1.0, STAND_TOP, -4.5] }, { at: [0.6, 2.1, -4.78] }],
      w: [{ at: [3.9, DESK_TOP, -2.7] }, { at: [-2.2, DESK_TOP, -4.38] }, { at: [-0.92, 0.81, 2.1] }],
      zones: [ZONE_A, ZONE_B],
      floors: [whole("tile", "#CFCBC2"), areaB("concrete", "#8E8C87"), CLOSET_FLOOR],
      wall: "#E2DED6",
      back: [{ kind: "clock", u: -1.0, y: 2.0, w: 0.3, h: 0.3 }],
      parts: s.parts,
      rounds: s.rounds,
      blobs: s.blobs,
    };
  },

  /** A restaurant: a host stand at the door, a bar with the registers, dining tables, and a kitchen line with an office. */
  restaurant() {
    const s = new Builder();
    entry(s);
    // Host stand.
    s.put(-6.4, 0.95, 0, [
      ["wood", [0, 0.48, 0], [0.62, 0.96, 0.46], C.walnut],
      ["wood", [0, 0.98, 0], [0.7, 0.04, 0.52], C.oak],
    ]);
    // The bar: registers and the card reader on top, stools in front, a back bar behind.
    s.counter(-2.8, 2.05, 4.6, 0.62, 0, C.walnut, "#2F2B28");
    for (const x of [-4.4, -3.5, -2.6, -1.7, -0.8]) {
      s.cyl("satin", [x, 0.64, 2.68], 0.17, 0.06, "#7A2E26");
      s.cyl("metal", [x, 0.31, 2.68], 0.03, 0.62, C.metal);
      s.cyl("metal", [x, 0.015, 2.68], 0.16, 0.03, C.metal);
    }
    s.shelving(-2.8, 1.15, 3.4, 0.36, 1.0, 3, 0, C.walnut);
    const rand = seeded(41);
    for (let i = 0; i < 22; i++) {
      const x = -4.3 + i * 0.14;
      const y = i % 2 ? 0.55 : 1.01;
      s.cyl("satin", [x, y + 0.13, 1.15], 0.035, 0.26, ["#2E5E3A", "#6B3A1E", "#C9B37A", "#3A4C6B"][Math.floor(rand() * 4)]);
    }
    // Dining room: six tables, set.
    for (const x of [1.6, 3.8, 6.0])
      for (const z of [1.7, 3.8]) {
        s.table(x, z, 0.85, 0.85, 0, C.oak);
        s.sideChair(x, z - 0.55, 0, C.walnut);
        s.sideChair(x, z + 0.55, Math.PI, C.walnut);
        s.sideChair(x - 0.55, z, Math.PI / 2, C.walnut);
        s.sideChair(x + 0.55, z, -Math.PI / 2, C.walnut);
        s.cyl("satin", [x - 0.18, DESK_TOP + 0.008, z + 0.15], 0.12, 0.016, C.white);
        s.cyl("satin", [x + 0.18, DESK_TOP + 0.008, z - 0.15], 0.12, 0.016, C.white);
        s.cyl("satin", [x + 0.05, DESK_TOP + 0.06, z + 0.05], 0.035, 0.12, "#BFD2D6");
      }
    // Kitchen: a steel line with a range under the hood, a prep island.
    s.counter(-0.2, -4.48, 6.4, 0.7, 0, "#B9BEC4", "#C9CDD2");
    s.box("satin", [-0.6, COUNTER_TOP + 0.01, -4.48], [1.6, 0.02, 0.6], "#232427");
    for (const x of [-1.15, -0.8, -0.4, -0.05]) s.cyl("metal", [x, COUNTER_TOP + 0.035, -4.45], 0.12, 0.03, "#111214");
    s.cyl("metal", [-0.9, COUNTER_TOP + 0.13, -4.45], 0.14, 0.2, C.steel);
    s.table(0.4, -3.05, 2.2, 0.7, 0, "#C9CDD2", COUNTER_TOP);
    s.box("wood", [0.0, COUNTER_TOP + 0.015, -3.05], [0.5, 0.03, 0.32], "#C9A57A");
    s.cyl("metal", [0.9, COUNTER_TOP + 0.1, -3.05], 0.15, 0.2, C.steel);
    // Office in the corner.
    s.desk(5.6, -4.42, 1.6);
    s.chair(5.45, -3.75, Math.PI);
    s.box("metal", [7.05, 0.6, -4.5], [0.5, 1.2, 0.6], "#5A6068");
    s.mug(6.2, DESK_TOP, -4.6, "#C4473A");
    return {
      a: [{ at: [-6.4, 1.0, 0.95] }, { at: [-4.2, COUNTER_TOP, 2.02] }, { at: [-1.8, COUNTER_TOP, 2.02] }, { at: [-3.0, COUNTER_TOP, 2.1] }],
      b: [{ at: [2.0, 1.55, -4.76] }, { at: [2.6, COUNTER_TOP, -4.45] }, { at: [5.25, DESK_TOP, -4.5] }],
      w: [{ at: [3.6, DESK_TOP, 1.52] }, { at: [-0.75, COUNTER_TOP, 2.05] }, { at: [5.8, DESK_TOP, 3.6] }],
      zones: [ZONE_A, ZONE_B],
      floors: [
        whole("wood", "#7A5236"),
        areaB("quarry", "#8E4A36", 4.4),
        { kind: "tile", tone: "#C9C4B8", x0: 4.4, x1: IN.x1, z0: IN.z0, z1: SHOP.closet.z1 },
        CLOSET_FLOOR,
      ],
      wall: "#E6D8C3",
      back: [
        { kind: "hood", u: -0.6, y: 2.05, w: 1.9, h: 0.5 },
        { kind: "shelf", u: -2.6, y: 1.5, w: 1.6, h: 0.04 },
        { kind: "menu", u: 5.6, y: 1.72, w: 1.2, h: 0.7 },
      ],
      parts: s.parts,
      rounds: s.rounds,
      blobs: s.blobs,
    };
  },

  /** A community center (Forever Forward's own): a row of desks, a shared printer, a big work table, a front desk, and a classroom. */
  office() {
    const s = new Builder();
    entry(s);
    // Three desks with chairs, a privacy panel on each.
    for (const x of [-5.6, -3.6, -1.6]) {
      s.desk(x, 2.0, 1.5);
      s.box("matte", [x, DESK_TOP + 0.2, 1.69], [1.46, 0.36, 0.03], "#5E6B7A");
      s.chair(x - 0.1, 2.62, Math.PI);
    }
    s.mug(-6.15, DESK_TOP, 2.15);
    s.bag(-3.7, 0.455, 2.62, "#2F5D62", Math.PI);
    s.stand(0.25, 2.0);
    // Big work table on a rug, and a reading chair by the window.
    s.box("matte", [4.4, 0.006, 2.7], [3.6, 0.012, 2.3], "#7A4E3A");
    s.table(4.4, 2.7, 2.5, 1.05, 0, "#B08D63");
    for (const x of [3.6, 4.4, 5.2]) {
      s.sideChair(x, 2.05, 0, C.walnut);
      s.sideChair(x, 3.35, Math.PI, C.walnut);
    }
    s.box("matte", [4.9, DESK_TOP + 0.01, 2.6], [0.3, 0.02, 0.42], "#F2EFE6");
    s.put(6.9, 3.6, -Math.PI / 2, [
      ["matte", [0, 0.25, 0], [0.8, 0.3, 0.75], "#8A5A44"],
      ["matte", [0, 0.6, -0.3], [0.8, 0.5, 0.16], "#8A5A44"],
      ["matte", [-0.36, 0.42, 0], [0.1, 0.3, 0.75], "#8A5A44"],
      ["matte", [0.36, 0.42, 0], [0.1, 0.3, 0.75], "#8A5A44"],
    ]);
    s.cyl("wood", [6.95, 0.25, 2.6], 0.24, 0.5, C.walnut);
    s.plant(7.0, 4.4, 1.1);
    s.plant(-0.6, 4.4, 1.0);
    // Front desk: a tall front panel with a ledge, a work surface behind.
    s.desk(-2.0, -3.85, 2.4, 0.7);
    s.box("wood", [-2.0, 0.53, -3.28], [2.4, 1.06, 0.06], C.walnut);
    s.box("satin", [-2.0, 1.08, -3.22], [2.5, 0.04, 0.24], C.stone);
    s.chair(-2.4, -4.45, 0);
    // Classroom: tables in two rows facing the screen on the back wall.
    for (const x of [2.7, 4.7])
      for (const z of [-3.35, -2.35]) {
        s.table(x, z, 1.5, 0.5, 0, C.laminate);
        s.sideChair(x - 0.35, z + 0.45, Math.PI, "#3E5C8A");
        s.sideChair(x + 0.35, z + 0.45, Math.PI, "#3E5C8A");
      }
    s.shelving(6.9, -4.6, 1.0, 0.4, 1.2, 3, 0, C.walnut, "books", 13);
    return {
      a: [{ at: [-5.6, DESK_TOP, 1.95] }, { at: [-3.6, DESK_TOP, 1.95] }, { at: [-1.6, DESK_TOP, 1.95] }, { at: [0.25, STAND_TOP, 1.98] }],
      b: [{ at: [-2.6, DESK_TOP, -3.95] }, { at: [3.7, 1.45, -4.76] }, { at: [-7.54, 2.1, -1.52], ry: Math.PI / 2 }],
      w: [{ at: [3.9, DESK_TOP, 2.75] }, { at: [-1.2, DESK_TOP, -3.95] }, { at: [6.95, 0.5, 2.6] }],
      zones: [ZONE_A, ZONE_B],
      floors: [whole("wood", "#8B6A4E"), areaA("carpet", "#4F5A66"), areaB("carpet", "#6B6258"), CLOSET_FLOOR],
      wall: "#E4E0D8",
      back: [
        { kind: "panel", u: -2.0, y: 1.75, w: 2.2, h: 0.5 },
        { kind: "window", u: 1.9, y: 1.4, w: 1.3, h: 1.0 },
        { kind: "window", u: 5.6, y: 1.4, w: 1.3, h: 1.0 },
      ],
      parts: s.parts,
      rounds: s.rounds,
      blobs: s.blobs,
    };
  },

  /** A clinic: two curtained exam bays, a nurse station, a lab counter, and a front office with a check-in desk and waiting chairs. */
  clinic() {
    const s = new Builder();
    entry(s);
    for (const [cx, deskX] of [
      [-5.6, -6.6],
      [-2.2, -3.1],
    ] as const) {
      // Exam table: cabinet base, padded top, a raised head end, paper down the middle.
      s.box("satin", [cx, 0.26, 3.3], [1.5, 0.52, 0.58], C.white);
      s.box("matte", [cx, 0.58, 3.3], [1.66, 0.12, 0.66], "#5E7F86");
      s.box("matte", [cx - 0.55, 0.72, 3.3], [0.52, 0.16, 0.66], "#5E7F86");
      s.box("matte", [cx + 0.1, 0.645, 3.3], [1.4, 0.008, 0.42], "#F4F2EC");
      s.box("satin", [cx + 0.95, 0.12, 3.3], [0.3, 0.24, 0.5], C.white);
      s.cyl("matte", [cx + 0.7, 0.45, 2.45], 0.2, 0.08, C.black);
      s.cyl("metal", [cx + 0.7, 0.22, 2.45], 0.025, 0.42, C.steel);
      // The bay's desk.
      s.desk(deskX, 1.35, 1.1, 0.55);
      s.cyl("satin", [deskX - 0.42, DESK_TOP + 0.09, 1.25], 0.035, 0.18, "#E8E1D3");
    }
    // Folding privacy screens between the bays.
    for (const x of [-4.0, -0.45])
      for (let i = 0; i < 3; i++) {
        const z = 1.15 + i * 0.95;
        s.box("matte", [x + (i % 2 ? 0.08 : 0), 0.98, z], [0.025, 1.5, 0.88], "#9CC3C1");
        s.cyl("metal", [x + (i % 2 ? 0.08 : 0), 0.85, z - 0.45], 0.015, 1.7, C.steel);
      }
    // Nurse station and the lab printer.
    s.desk(0.95, 1.5, 1.7);
    s.chair(0.75, 2.1, Math.PI, "#5E7F86");
    s.stand(2.5, 1.45);
    // Lab counter with a sink, gloves and a sharps box; a crash cart.
    s.counter(5.3, 4.45, 3.8, 0.6, Math.PI, C.white, C.stone);
    s.box("metal", [4.6, COUNTER_TOP + 0.005, 4.45], [0.5, 0.012, 0.36], C.steel);
    s.cyl("metal", [4.6, COUNTER_TOP + 0.18, 4.62], 0.015, 0.36, C.steel);
    s.box("matte", [5.6, COUNTER_TOP + 0.06, 4.5], [0.24, 0.12, 0.13], "#3E7CB1");
    s.box("matte", [5.9, COUNTER_TOP + 0.06, 4.5], [0.24, 0.12, 0.13], "#8C5A9E");
    s.box("matte", [6.5, COUNTER_TOP + 0.11, 4.5], [0.22, 0.22, 0.16], "#C4473A");
    s.box("satin", [3.9, 0.5, 2.6], [0.62, 0.96, 0.5], "#B23A33");
    s.box("metal", [3.9, 1.0, 2.6], [0.66, 0.03, 0.54], C.steel);
    // Front office: the check-in desk, the billing desk, the waiting chairs.
    s.desk(-1.9, -3.85, 2.6, 0.7);
    s.box("wood", [-1.9, 0.53, -3.28], [2.6, 1.06, 0.06], "#8A6A4E");
    s.box("satin", [-1.9, 1.08, -3.22], [2.7, 0.04, 0.24], C.stone);
    s.chair(-1.6, -4.45, 0, "#5E7F86");
    s.desk(1.2, -4.42, 1.6);
    s.chair(1.05, -3.75, Math.PI, "#5E7F86");
    for (let i = 0; i < 5; i++) {
      const x = 3.3 + i * 0.6;
      s.put(x, -4.4, 0, [
        ["matte", [0, 0.43, 0], [0.5, 0.07, 0.46], "#5E7F86"],
        ["matte", [0, 0.72, -0.2], [0.5, 0.5, 0.06], "#5E7F86"],
      ]);
    }
    s.box("metal", [4.5, 0.2, -4.4], [3.0, 0.05, 0.08], C.metal);
    for (const x of [3.3, 5.7]) s.box("metal", [x, 0.1, -4.4], [0.06, 0.2, 0.4], C.metal);
    s.table(5.0, -3.3, 0.7, 0.5, 0, C.oak, 0.45);
    s.box("matte", [5.0, 0.46, -3.3], [0.3, 0.02, 0.22], "#E0A63B");
    s.plant(7.0, -3.4, 1.1);
    return {
      a: [{ at: [-6.6, DESK_TOP, 1.3] }, { at: [-3.1, DESK_TOP, 1.3] }, { at: [0.6, DESK_TOP, 1.45] }, { at: [2.5, STAND_TOP, 1.45] }],
      b: [{ at: [-2.5, 1.1, -3.2] }, { at: [0.9, DESK_TOP, -4.5] }, { at: [6.9, 2.1, -4.78] }],
      w: [{ at: [-2.0, 0.65, 3.3] }, { at: [1.7, DESK_TOP, -4.38] }, { at: [4.5, 0.47, -4.4] }],
      zones: [ZONE_A, ZONE_B],
      floors: [whole("tile", "#D4D8D6"), areaB("wood", "#8A6A4E"), CLOSET_FLOOR],
      wall: "#E2E8E5",
      back: [
        { kind: "window", u: 4.5, y: 1.55, w: 2.4, h: 0.9 },
        { kind: "clock", u: 2.6, y: 2.0, w: 0.3, h: 0.3 },
      ],
      parts: s.parts,
      rounds: s.rounds,
      blobs: s.blobs,
    };
  },

  /** A warehouse: a packing bench, pallet racking, a loading dock, and a small shipping office. */
  warehouse() {
    const s = new Builder();
    entry(s);
    // Packing bench with a shelf over it.
    s.table(-4.6, 2.05, 3.6, 0.8, 0, "#B08D63", COUNTER_TOP);
    for (const x of [-6.3, -2.9]) s.box("metal", [x, 1.1, 1.72], [0.05, 0.6, 0.05], C.metal);
    s.box("metal", [-4.6, 1.38, 1.8], [3.5, 0.03, 0.32], C.steel);
    s.box("matte", [-6.0, 1.52, 1.8], [0.44, 0.26, 0.3], BOX[0]);
    s.box("matte", [-3.4, 1.5, 1.8], [0.36, 0.22, 0.3], BOX[2]);
    s.box("matte", [-3.7, COUNTER_TOP + 0.12, 2.15], [0.46, 0.24, 0.36], BOX[1]);
    s.cyl("matte", [-6.1, COUNTER_TOP + 0.2, 2.2], 0.12, 0.4, "#DCE3E6");
    s.box("matte", [-5.0, 0.2, 2.9], [0.9, 0.4, 0.6], BOX[3]);
    // Pallet racking against the back wall: blue uprights, orange beams, loads on every level.
    for (const x of [1.8, 3.0, 4.2])
      for (const z of [-4.75, -3.95]) s.box("metal", [x, 1.15, z], [0.08, 2.3, 0.08], "#2F5DA8");
    for (const y of [0.9, 1.75])
      for (const z of [-4.75, -3.95]) s.box("metal", [3.0, y, z], [2.48, 0.1, 0.06], "#E07B24");
    s.load(2.4, -4.35, 0, 1);
    s.load(3.6, -4.35, 0, 2, true);
    s.load(2.4, -4.35, 0.95, 3, true);
    s.load(3.6, -4.35, 0.95, 4);
    s.box("matte", [2.2, 1.95, -4.35], [0.5, 0.3, 0.5], BOX[1]);
    s.box("matte", [3.5, 1.93, -4.35], [0.7, 0.26, 0.5], BOX[2]);
    // The dock: a roll-up door, bollards, a leveller plate, the scanner's podium.
    s.box("metal", [6.35, 0.01, -4.1], [1.8, 0.02, 1.2], "#55595F");
    for (const x of [5.3, 7.4]) s.cyl("satin", [x, 0.45, -4.2], 0.09, 0.9, "#E3B22B");
    s.box("satin", [5.1, 0.5, -2.6], [0.5, 1.0, 0.4], "#4C5259");
    // Staging: loads waiting to ship, a pallet jack, floor lines.
    s.load(2.6, 2.9, 0, 7, true);
    s.load(4.0, 2.9, 0, 8);
    s.load(5.4, 2.9, 0, 9, true);
    s.box("metal", [6.6, 0.06, 1.6], [0.5, 0.1, 1.1], "#D8452E");
    s.box("metal", [6.6, 0.55, 2.2], [0.06, 0.9, 0.06], "#D8452E");
    s.box("metal", [6.6, 1.0, 2.24], [0.4, 0.05, 0.05], C.black);
    for (const z of [1.1, 4.3]) s.box("matte", [3.9, 0.004, z], [5.6, 0.008, 0.08], "#E3B22B");
    for (const x of [1.1, 6.7]) s.box("matte", [x, 0.004, 2.7], [0.08, 0.008, 3.2], "#E3B22B");
    // Shipping office.
    s.desk(-2.6, -4.42, 1.6);
    s.chair(-2.75, -3.75, Math.PI, "#2F3640");
    s.stand(-0.8, -4.5);
    s.cyl("satin", [-3.1, COUNTER_TOP + 0.05, 1.9], 0.12, 0.1, "#E3B22B");
    return {
      a: [{ at: [-5.6, COUNTER_TOP, 2.0] }, { at: [-4.3, COUNTER_TOP, 2.0] }, { at: [5.1, 1.0, -2.65] }, { at: [4.85, 1.45, -4.76] }],
      b: [{ at: [-2.95, DESK_TOP, -4.5] }, { at: [-0.8, STAND_TOP, -4.5] }, { at: [0.9, 2.1, -4.78] }],
      w: [{ at: [2.6, 0.86, 2.9] }, { at: [5.4, 0.86, 2.9] }, { at: [-2.1, DESK_TOP, -4.4] }],
      zones: [ZONE_A, { ...ZONE_B, center: [-1.1, 0, -3.28], size: [5.0, 3.16] }],
      floors: [whole("concrete", "#8A8C8E"), areaB("tile", "#B8B4AC", 1.4), CLOSET_FLOOR],
      wall: "#BFC2C4",
      back: [{ kind: "rollup", u: 6.35, y: 1.05, w: 1.9, h: 2.1 }],
      parts: s.parts,
      rounds: s.rounds,
      blobs: s.blobs,
    };
  },

  /** A school: two classrooms with screens on carts, a teacher's desk, a copier, lockers, a front office and a library. */
  school() {
    const s = new Builder();
    entry(s);
    for (const [screenX, desks] of [
      [-5.4, [-6.5, -5.4, -4.3]],
      [-1.0, [-2.1, -1.0, 0.1]],
    ] as const) {
      // The screen's cart.
      s.box("metal", [screenX, 0.12, 1.05], [0.72, 0.05, 0.5], C.metal);
      s.box("metal", [screenX, 0.66, 1.02], [0.08, 1.06, 0.08], C.metal);
      for (const dx of [-0.3, 0.3]) for (const dz of [-0.2, 0.2]) s.cyl("matte", [screenX + dx, 0.05, 1.05 + dz], 0.05, 0.1, C.black);
      // Student desks, two rows, facing the screen.
      for (const x of desks)
        for (const z of [2.4, 3.65]) {
          s.table(x, z, 0.7, 0.48, 0, C.laminate, 0.6);
          s.sideChair(x, z + 0.42, Math.PI, "#3E5C8A", 0.38);
        }
    }
    s.bag(-5.4, 0.4, 4.1, "#C4473A", Math.PI);
    s.bag(-0.95, 0.4, 2.85, "#3E7CB1", Math.PI);
    // Teacher's desk, with an apple; the copier.
    s.desk(1.05, 1.2, 1.5, 0.65);
    s.blob([1.6, DESK_TOP + 0.05, 1.35], 0.05, "#B8302A");
    s.chair(0.6, 0.62, 0, "#2F3640");
    s.box("satin", [2.65, 0.28, 1.2], [0.78, 0.56, 0.62], "#D6D5D0");
    // Lockers along the right side.
    for (let i = 0; i < 9; i++) {
      const z = 1.0 + i * 0.38;
      s.box("metal", [7.3, 0.88, z], [0.45, 1.76, 0.36], "#3C6E9E");
      s.box("metal", [7.07, 1.5, z], [0.01, 0.12, 0.2], "#2B5277");
    }
    s.box("wood", [5.0, 0.4, 3.2], [1.6, 0.05, 0.4], C.oak);
    for (const x of [4.35, 5.65]) s.box("metal", [x, 0.2, 3.2], [0.06, 0.4, 0.36], C.metal);
    s.bag(4.6, 0.425, 3.2, "#5B8C5A");
    // Front office and library.
    s.desk(-2.6, -4.42, 1.6);
    s.chair(-2.75, -3.75, Math.PI, "#2F3640");
    s.desk(0.2, -4.42, 1.4);
    s.chair(0.05, -3.75, Math.PI, "#2F3640");
    for (const x of [2.6, 4.5, 6.4]) s.shelving(x, -4.6, 1.8, 0.4, 1.85, 5, 0, C.walnut, "books", Math.round(x * 10));
    s.table(4.5, -2.85, 2.2, 0.9, 0, C.oak);
    for (const x of [3.9, 5.1]) {
      s.sideChair(x, -3.45, 0, "#5B7A4A");
      s.sideChair(x, -2.25, Math.PI, "#5B7A4A");
    }
    s.box("matte", [5.0, DESK_TOP + 0.03, -2.8], [0.3, 0.06, 0.22], BOOK[2]);
    return {
      a: [{ at: [-5.4, 1.3, 1.02] }, { at: [-1.0, 1.3, 1.02] }, { at: [0.65, DESK_TOP, 1.15] }, { at: [2.65, 0.56, 1.2] }],
      b: [{ at: [-2.95, DESK_TOP, -4.5] }, { at: [0.0, DESK_TOP, -4.5] }, { at: [-1.35, 2.1, -4.78] }],
      w: [{ at: [4.1, DESK_TOP, -2.8] }, { at: [-5.4, 0.6, 2.4] }, { at: [5.35, 0.425, 3.2] }],
      zones: [ZONE_A, ZONE_B],
      floors: [whole("tile", "#C9C3B4"), areaB("carpet", "#5A6B5E"), CLOSET_FLOOR],
      wall: "#E8E2D0",
      back: [
        { kind: "cork", u: -2.6, y: 1.6, w: 1.3, h: 0.7 },
        { kind: "clock", u: 1.2, y: 2.0, w: 0.3, h: 0.3 },
      ],
      parts: s.parts,
      rounds: s.rounds,
      blobs: s.blobs,
    };
  },
};

const cache = new Map<BusinessType, ShopPlan>();

/** The floor plan for a kind of business, built once. */
export function shopPlan(type: BusinessType): ShopPlan {
  let plan = cache.get(type);
  if (!plan) {
    plan = (PLANS[type] ?? PLANS.office)();
    cache.set(type, plan);
  }
  return plan;
}
