// Where everything stands in the 3D LAN party, and the cable routes between
// them. Plain data, shared by the room, the gear and the ping light.
//
// The room, from the camera (front is +z):
// - Two rows of rigs on white folding tables, a tournament backdrop behind.
// - The network cart (switch and router) at the back right, where every cable meets.
// - The late rig on its own small table at the front right.
// - The guest area on the far right: a Wi-Fi stand and one guest with a phone.

import * as THREE from "three";
import type { V3 } from "../kit";
import { PARENT, isRig, type NodeId, type RigId } from "./model";

/** Table-top height. */
export const TOP = 0.5;
export const TABLE_D = 0.72;
export type Place = { pos: V3; ry: number };

export const RIG_AT: Record<RigId, Place> = {
  r1: { pos: [-2.62, 0, 0.8], ry: 0 },
  r2: { pos: [-0.75, 0, 0.8], ry: 0 },
  r3: { pos: [-2.62, 0, -0.85], ry: 0 },
  r4: { pos: [-0.75, 0, -0.85], ry: 0 },
  // The late rig, on its own table by the door.
  r5: { pos: [1.4, 0, 1.35], ry: -0.3 },
};

/** Rigs whose name sits in front of them (below on screen); the back row's sits above. */
export const LABEL_BELOW = new Set<RigId>(["r1", "r2", "r5"]);

/** A point in a rotated place, in world space. */
export function toWorld(p: Place, l: V3): V3 {
  const c = Math.cos(p.ry);
  const s = Math.sin(p.ry);
  return [p.pos[0] + l[0] * c + l[2] * s, p.pos[1] + l[1], p.pos[2] - l[0] * s + l[2] * c];
}

/* Inside a rig (local space, facing +z): the monitor left of centre, the tower to its right. */
export const MON_X = -0.1;
export const MON_Z = -0.17;
export const MON_Y = TOP + 0.43;
export const TOWER: V3 = [0.5, TOP + 0.245, -0.12];
/** Where the chair stands, in front of the rig. */
export const CHAIR: V3 = [MON_X, 0, 0.7];

export const TABLES: { pos: V3; w: number; ry: number }[] = [
  { pos: [-1.65, 0, 0.8], w: 3.3, ry: 0 },
  { pos: [-1.65, 0, -0.85], w: 3.3, ry: 0 },
  { pos: toWorld(RIG_AT.r5, [0.11, 0, 0]), w: 1.45, ry: RIG_AT.r5.ry },
];
/** The right-hand end of the two long tables, where their cables come down. */
const TABLE_END = TABLES[0].pos[0] + TABLES[0].w / 2;

/* The network cart, with the switch and the router on top. */
export const CART: V3 = [1.45, 0, -1.0];
export const CART_W = 1.6;
export const CART_D = 0.62;
export const CART_TOP = 0.6;
/** The switch's centre. */
export const SW: V3 = [1.06, CART_TOP + 0.055, -1.0];
export const SW_SIZE: V3 = [0.8, 0.11, 0.42];
/** The router's base. */
export const RT: V3 = [1.88, CART_TOP, -1.0];
export const RT_SCALE = 0.6;

/* The guest area. */
export const STAND: V3 = [3.05, 0, -0.6];
export const AP_Y = 1.8;
export const GUEST: V3 = [3.35, 0, 0.95];
export const PHONE: V3 = [3.12, 0.92, 1.18];

/* The tournament backdrop. */
export const BACKDROP_Z = -1.95;

/** Which switch port each rig is in; the router's uplink is the last port. */
export const PORT_OF: Record<RigId, number> = { r1: 0, r2: 1, r3: 2, r4: 3, r5: 4 };
export const UPLINK = 7;
export const PORT_PITCH = 0.085;

export function portAt(i: number): V3 {
  return [SW[0] - PORT_PITCH * 3.5 + i * PORT_PITCH, SW[1] - 0.008, SW[2] + SW_SIZE[2] / 2];
}

/** Floor zones (x, z corners), drawn as soft tinted floor with an LED edge. */
export const LAN_ZONE: [number, number][] = [
  [-3.55, -1.6],
  [2.45, -1.6],
  [2.45, -0.25],
  [0.3, -0.25],
  [0.3, 2.0],
  [-3.55, 2.0],
];
export const GUEST_ZONE: [number, number][] = [
  [2.62, -1.3],
  [3.95, -1.3],
  [3.95, 1.6],
  [2.62, 1.6],
];
/** A rig's own spot on the floor (its half of the table and its chair), in rig space. */
export const RIG_PAD: [number, number][] = [
  [-0.62, -0.45],
  [0.85, -0.45],
  [0.85, 1.05],
  [-0.62, 1.05],
];

/* ----------------------------------------------------------------------------
 * Cables
 * ------------------------------------------------------------------------- */

const F = 0.035;

/** Each cable, from the thing to what it plugs into (the same direction as PARENT in the model). */
function cablePoints(id: NodeId): V3[] | null {
  if (isRig(id)) {
    const p = RIG_AT[id];
    const port = portAt(PORT_OF[id]);
    // In front of the cart, up its front edge, into the port.
    const tail: V3[] = [
      [port[0] - 0.04, F, SW[2] + 0.66],
      [port[0], CART_TOP + 0.03, SW[2] + 0.34],
      [port[0], port[1], port[2] + 0.05],
    ];
    const tower = toWorld(p, [TOWER[0], TOP + 0.12, TOWER[2] - 0.13]);
    if (id === "r5") {
      return [tower, toWorld(p, [TOWER[0], TOP - 0.04, -0.42]), toWorld(p, [0.42, F, -0.55]), ...tail];
    }
    // Taped along the back edge of the table top, down its right-hand end, across the floor.
    const z = p.pos[2] - 0.3 + (PORT_OF[id] % 2) * 0.035;
    const y = TOP + 0.03;
    return [
      tower,
      [tower[0] + 0.06, y, z],
      [(tower[0] + TABLE_END) / 2, y, z],
      [TABLE_END - 0.1, y, z],
      [TABLE_END + 0.03, TOP - 0.06, z],
      [TABLE_END + 0.07, 0.2, z + 0.02],
      [TABLE_END + 0.16, F, z + 0.08],
      ...tail,
    ];
  }
  if (id === "switch") {
    const p = portAt(UPLINK);
    return [
      [p[0], p[1], p[2] + 0.05],
      [p[0] + 0.05, p[1] + 0.02, p[2] + 0.12],
      [RT[0] - 0.4, RT[1] + 0.05, RT[2] + 0.1],
      [RT[0] - 0.3, RT[1] + 0.06, RT[2] + 0.02],
    ];
  }
  if (id === "wifi") {
    // From the access point down its pole, along the floor, and into the back of the router.
    return [
      [STAND[0] + 0.04, AP_Y - 0.14, STAND[2] - 0.04],
      [STAND[0] + 0.04, 0.25, STAND[2] - 0.04],
      [STAND[0] - 0.2, F, STAND[2] - 0.3],
      [RT[0] + 0.5, F, RT[2] - 0.52],
      [RT[0] + 0.22, CART_TOP - 0.1, RT[2] - 0.38],
      [RT[0] + 0.15, RT[1] + 0.06, RT[2] - 0.2],
    ];
  }
  if (id === "phone") return [[STAND[0], AP_Y, STAND[2] + 0.08], PHONE];
  return null;
}

const vec = (p: V3) => new THREE.Vector3(p[0], p[1], p[2]);

export interface Cable {
  id: NodeId;
  points: THREE.Vector3[];
  /** Points along it, for the ping light to follow. */
  samples: V3[];
  /** The guest's phone link is radio, not a cable. */
  wifi: boolean;
}

/** The cables as drawn (smooth curves) and as points along them. */
export const CABLES: Cable[] = (["r1", "r2", "r3", "r4", "r5", "switch", "wifi", "phone"] as NodeId[]).map((id) => {
  const pts = (cablePoints(id) ?? []).map(vec);
  const wifi = id === "phone";
  const samples: V3[] = wifi
    ? pts.map((v): V3 => [v.x, v.y, v.z])
    : new THREE.CatmullRomCurve3(pts, false, "centripetal").getPoints(64).map((v): V3 => [v.x, v.y, v.z]);
  return { id, points: pts, samples, wifi };
});
const SAMPLES = new Map(CABLES.map((c) => [c.id, c.samples]));

/** Points from `a` to `b` along the cable between them. */
export function between(a: NodeId, b: NodeId): V3[] {
  if (PARENT[a] === b) return SAMPLES.get(a) ?? [];
  if (PARENT[b] === a) return [...(SAMPLES.get(b) ?? [])].reverse();
  return [];
}

/* ----------------------------------------------------------------------------
 * Where labels and markers go
 * ------------------------------------------------------------------------- */

/** Just above a thing: where a ping's result and its X go. */
export function hub(id: NodeId): V3 {
  if (isRig(id)) return toWorld(RIG_AT[id], [MON_X, TOP + 0.76, MON_Z]);
  switch (id) {
    case "switch":
      return [SW[0], SW[1] + 0.16, SW[2]];
    case "router":
      return [RT[0], RT[1] + 0.58, RT[2]];
    case "wifi":
      return [STAND[0], AP_Y + 0.32, STAND[2]];
    case "phone":
      return [GUEST[0], 1.5, GUEST[2]];
  }
  return [0, 1, 0];
}

/**
 * Where a thing's name sits. Each has its own lane so names don't pile up: the
 * back row above its screens, the front row in front of its chairs, the
 * switch above, the router in front of the cart and to the right, clear of the cables.
 */
export function tagAt(id: NodeId): V3 {
  if (isRig(id)) {
    return LABEL_BELOW.has(id) ? toWorld(RIG_AT[id], [MON_X - 0.05, 0, 1.28]) : toWorld(RIG_AT[id], [MON_X, TOP + 1.1, MON_Z]);
  }
  switch (id) {
    case "switch":
      return [SW[0] - 0.14, SW[1] + 0.46, SW[2]];
    case "router":
      return [RT[0] + 0.35, 0.2, RT[2] + 0.55];
    case "wifi":
      return [STAND[0], AP_Y + 0.48, STAND[2]];
    case "phone":
      return [GUEST[0], 1.68, GUEST[2]];
  }
  return [0, 1, 0];
}

/** A short leader line from a thing to its name, where the name sits well off it (the switch above, the router below). */
export function stemOf(id: NodeId): [V3, V3] | null {
  if (id === "switch") return [[SW[0] - 0.14, SW[1] + 0.06, SW[2]], [SW[0] - 0.14, SW[1] + 0.4, SW[2]]];
  if (id === "router") return [[RT[0] + 0.1, RT[1] - 0.02, RT[2] + 0.22], [RT[0] + 0.3, 0.26, RT[2] + 0.53]];
  return null;
}
