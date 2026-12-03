// The network map as data. Both the 3D view and the flat diagram draw from
// this, so they always agree, and the teaching (ISP -> firewall -> router ->
// switches -> devices) never changes when a sponsor's business takes over.

import type { BusinessType } from "@/lib/network/types";
import { BUSINESS_TEMPLATES, HOME_DEVICES, type DeviceIcon, type DeviceSpec } from "../business-templates";
import type { SceneBrand } from "../theme";
import { COPY } from "./copy";
import { SHOP, shopPlan, type Slot } from "./floorplan";

export type Layout = "home" | "business";
export type NodeKind =
  | "internet"
  | "isp"
  | "modem"
  | "firewall"
  | "router"
  | "homerouter"
  | "core"
  | "switch"
  | "ap"
  | "device";

export interface MapNode {
  id: string;
  kind: NodeKind;
  label: string;
  icon?: DeviceIcon;
  impact?: string;
  wireless?: boolean;
  zone?: string;
  pos: [number, number, number];
  /** Turned about the vertical in 3D (a camera on a side wall); 0 faces the front. */
  ry?: number;
  flat: [number, number];
}

export interface MapLink {
  id: string;
  from: string;
  to: string;
  wireless?: boolean;
  fiber?: boolean;
  /** The cable company's coaxial line, as most homes have. */
  coax?: boolean;
}

export interface MapGraph {
  layout: Layout;
  /** The kind of business the 3D set is furnished as (business layout only). */
  businessType?: BusinessType;
  place: string;
  title: string;
  nodes: MapNode[];
  links: MapLink[];
  zones: { name: string; center: [number, number, number]; size: [number, number]; label?: [number, number, number] }[];
  floor: { size: [number, number]; center: [number, number, number] };
  flatSize: [number, number];
}

export const NODE_INFO: Record<NodeKind, { name: string; does: string }> = COPY.nodes;
const N = NODE_INFO;

const ROW = 44;

const p3 = (v: readonly number[]): [number, number, number] => [v[0], v[1], v[2]];

function deviceNodes(
  specs: DeviceSpec[],
  prefix: string,
  zone: string,
  pos: (i: number) => [number, number, number],
  flatX: number,
  flatY0: number,
  wireless = false
): MapNode[] {
  return specs.map((d, i) => ({
    id: `${prefix}${i}`,
    kind: "device" as const,
    label: d.label,
    icon: d.icon,
    impact: d.impact,
    wireless,
    zone,
    pos: pos(i),
    flat: [flatX, flatY0 + i * ROW] as [number, number],
  }));
}

export function buildGraph(brand: SceneBrand, layout: Layout): MapGraph {
  if (layout === "home") {
    const nodes: MapNode[] = [
      { id: "internet", kind: "internet", label: N.internet.name, pos: [-9, 3.2, -1.2], flat: [180, 26] },
      { id: "isp", kind: "isp", label: N.isp.name, pos: [-6.4, 0.7, -1.2], flat: [180, 92] },
      { id: "modem", kind: "modem", label: N.modem.name, pos: [-3.4, 0.35, -2.2], flat: [180, 158] },
      { id: "router", kind: "homerouter", label: N.homerouter.name, pos: [-1.2, 0.42, -2.2], flat: [180, 228] },
      ...deviceNodes(
        HOME_DEVICES.wired,
        "w",
        COPY.graph.wiredZone,
        (i) => [[1.8, -2.8, 0][i], 0, [-3.0, 1.6, -3.0][i]] as [number, number, number],
        90,
        314
      ),
      ...deviceNodes(
        HOME_DEVICES.wireless,
        "r",
        COPY.graph.wifiZone,
        (i) => [[0.9, 2.8, -0.4][i], [1.25, 1.15, 1.0][i], [0.6, 0.9, 2.4][i]] as [number, number, number],
        270,
        314,
        true
      ),
    ];
    // Put the third wired device (work laptop) where the layout positions it.
    const laptop = nodes.find((n) => n.id === "w2");
    if (laptop) laptop.pos = [-2.6, 0, 1.9];
    const tv = nodes.find((n) => n.id === "w0");
    if (tv) tv.pos = [1.6, 0, -3.1];
    const console = nodes.find((n) => n.id === "w1");
    if (console) console.pos = [3.4, 0, -2.0];
    const links: MapLink[] = [
      { id: "internet-isp", from: "internet", to: "isp", fiber: true },
      { id: "isp-modem", from: "isp", to: "modem", coax: true },
      { id: "modem-router", from: "modem", to: "router" },
      ...HOME_DEVICES.wired.map((_, i) => ({ id: `router-w${i}`, from: "router", to: `w${i}` })),
      ...HOME_DEVICES.wireless.map((_, i) => ({ id: `router-r${i}`, from: "router", to: `r${i}`, wireless: true })),
    ];
    return {
      layout,
      place: COPY.graph.homePlace,
      title: COPY.graph.homeTitle,
      nodes,
      links,
      zones: [],
      floor: { size: [11, 8], center: [0, 0, -0.4] },
      flatSize: [360, 314 + 3 * ROW + 4],
    };
  }

  const t = BUSINESS_TEMPLATES[brand.businessType] ?? BUSINESS_TEMPLATES.office;
  const place = t.place(brand.name);
  // Every box and device stands where the business's floor plan puts it.
  const plan = shopPlan(brand.businessType);
  const [rx, rz] = SHOP.rack;
  const [sx, sz] = SHOP.switchRack;
  const slot = (slots: Slot[], i: number): Slot => slots[i] ?? { at: [2 + i, 0, 0] };
  const placed = (nodes: MapNode[], slots: Slot[]) =>
    nodes.map((n, i) => ({ ...n, pos: p3(slot(slots, i).at), ry: slot(slots, i).ry }));
  const nodes: MapNode[] = [
    { id: "internet", kind: "internet", label: N.internet.name, pos: p3(SHOP.internet), flat: [180, 26] },
    { id: "isp", kind: "isp", label: N.isp.name, pos: p3(SHOP.isp), flat: [180, 84] },
    { id: "modem", kind: "modem", label: N.modem.name, pos: [rx, 0.32, rz], flat: [180, 142] },
    { id: "firewall", kind: "firewall", label: N.firewall.name, pos: [rx, 0.78, rz], flat: [180, 200] },
    { id: "router", kind: "router", label: N.router.name, pos: [rx, 1.24, rz], flat: [180, 258] },
    { id: "core", kind: "core", label: N.core.name, pos: [rx, 1.7, rz], flat: [180, 316] },
    { id: "swA", kind: "switch", label: COPY.graph.switchName(t.zoneA.name), zone: t.zoneA.name, pos: [sx, SHOP.switchY.A, sz], flat: [70, 392] },
    { id: "ap", kind: "ap", label: N.ap.name, zone: COPY.graph.wifiZone, pos: p3(SHOP.ap), flat: [180, 392] },
    { id: "swB", kind: "switch", label: COPY.graph.switchName(t.zoneB.name), zone: t.zoneB.name, pos: [sx, SHOP.switchY.B, sz], flat: [290, 392] },
    ...placed(deviceNodes(t.zoneA.devices, "a", t.zoneA.name, () => [0, 0, 0], 70, 452), plan.a),
    ...placed(deviceNodes(t.wireless, "w", COPY.graph.wifiZone, () => [0, 0, 0], 180, 452, true), plan.w),
    ...placed(deviceNodes(t.zoneB.devices, "b", t.zoneB.name, () => [0, 0, 0], 290, 452), plan.b),
  ];
  const links: MapLink[] = [
    { id: "internet-isp", from: "internet", to: "isp", fiber: true },
    { id: "isp-modem", from: "isp", to: "modem", fiber: true },
    { id: "modem-firewall", from: "modem", to: "firewall" },
    { id: "firewall-router", from: "firewall", to: "router" },
    { id: "router-core", from: "router", to: "core" },
    { id: "core-swA", from: "core", to: "swA" },
    { id: "core-ap", from: "core", to: "ap" },
    { id: "core-swB", from: "core", to: "swB" },
    ...t.zoneA.devices.map((_, i) => ({ id: `swA-a${i}`, from: "swA", to: `a${i}` })),
    ...t.wireless.map((_, i) => ({ id: `ap-w${i}`, from: "ap", to: `w${i}`, wireless: true })),
    ...t.zoneB.devices.map((_, i) => ({ id: `swB-b${i}`, from: "swB", to: `b${i}` })),
  ];
  const rows = Math.max(t.zoneA.devices.length, t.zoneB.devices.length, t.wireless.length);
  return {
    layout,
    businessType: brand.businessType,
    place,
    title: COPY.graph.businessTitle(place),
    nodes,
    links,
    zones: [
      { name: t.zoneA.name, ...plan.zones[0] },
      { name: t.zoneB.name, ...plan.zones[1] },
    ],
    floor: { size: [SHOP.w, SHOP.d], center: [0, 0, 0] },
    flatSize: [360, 452 + rows * ROW],
  };
}

/** Everything still connected to the internet when the given links are cut. */
export function reachable(graph: MapGraph, cut: Set<string>): Set<string> {
  const adj = new Map<string, string[]>();
  for (const l of graph.links) {
    if (cut.has(l.id)) continue;
    adj.set(l.from, [...(adj.get(l.from) ?? []), l.to]);
    adj.set(l.to, [...(adj.get(l.to) ?? []), l.from]);
  }
  const seen = new Set<string>(["internet"]);
  const queue = ["internet"];
  while (queue.length) {
    const id = queue.shift()!;
    for (const next of adj.get(id) ?? []) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return seen;
}

/** Links worth breaking in the challenge: between boxes, not to one device. */
export function challengeLinks(graph: MapGraph): string[] {
  return graph.links
    .filter((l) => ["core-swA", "core-swB", "core-ap", "router-core", "firewall-router"].includes(l.id))
    .map((l) => l.id);
}

/** A small seeded random sequence (mulberry32), so a round's puzzle is the same on every render. */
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

/**
 * The cables the timed challenge can break: any wired link past the ISP's
 * own line into the building. Most rounds break a cable between two boxes
 * (several devices go dark); some break the cable to a single device.
 */
function breakable(graph: MapGraph): { boxes: string[]; devices: string[] } {
  const kind = new Map(graph.nodes.map((n) => [n.id, n.kind]));
  const wired = graph.links.filter((l) => !l.wireless && l.from !== "internet");
  return {
    boxes: wired.filter((l) => kind.get(l.to) !== "device").map((l) => l.id),
    devices: wired.filter((l) => kind.get(l.to) === "device").map((l) => l.id),
  };
}

function drawBreak(graph: MapGraph, round: number): string | null {
  const { boxes, devices } = breakable(graph);
  const rand = seeded(4093 + round * 7919 + (graph.layout === "home" ? 17 : 0));
  const pool = devices.length && rand() < 0.3 ? devices : boxes.length ? boxes : devices;
  return pool.length ? pool[Math.floor(rand() * pool.length)] : null;
}

/** The cable that breaks in round `round` of the timed challenge: never the same one two rounds running. */
export function brokenFor(graph: MapGraph, round: number): string | null {
  const pick = drawBreak(graph, round);
  if (round <= 1 || pick !== brokenFor(graph, round - 1)) return pick;
  const { boxes, devices } = breakable(graph);
  const all = [...boxes, ...devices];
  return all[(all.indexOf(pick ?? "") + 1) % all.length] ?? pick;
}

export function nodeName(node: MapNode): string {
  return node.kind === "device" || node.kind === "switch" ? node.label : NODE_INFO[node.kind].name;
}

/**
 * The way from the internet to one box: every box and link the data passes
 * through, in order from the internet. The map is a tree (each box has one
 * link feeding it), so there's exactly one path.
 */
export function pathTo(graph: MapGraph, id: string): { nodes: string[]; links: string[] } {
  const feed = new Map(graph.links.map((l) => [l.to, l]));
  const nodes = [id];
  const links: string[] = [];
  let at = id;
  for (let guard = 0; at !== "internet" && guard < graph.nodes.length; guard++) {
    const l = feed.get(at);
    if (!l) break;
    links.unshift(l.id);
    nodes.unshift(l.from);
    at = l.from;
  }
  return { nodes, links };
}
