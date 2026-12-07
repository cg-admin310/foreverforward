// Where everything sits in the flat diagram, worked out for a phone held
// upright: the diagram is 320 units wide, so on a 375px phone (about 310px of
// drawing) one unit is close to one pixel and every name stays 12px or more.
//
// The boxes from the internet down to the router (or core switch) run down
// the middle. Devices sit in two columns. At a business, each area's switch
// (and the Wi-Fi access point) heads its own group, fed by its own lane down
// the left edge, so no two cables share a line and each has its own tap strip.

import type { MapGraph, MapNode } from "./model";

export const FLAT_W = 320;
/** Name sizes, in diagram units (about pixels on a phone). */
export const FONT_BOX = 14.5;
export const FONT_DEVICE = 13.5;
export const LINE_H = 15.5;
/** How wide a cable's invisible tap strip is. */
export const TAP_W = 18;

export interface FlatBox {
  x: number;
  y: number;
  w: number;
  h: number;
  /** The name, split to fit. */
  lines: string[];
  font: number;
}

export interface FlatRoute {
  /** The cable as drawn. */
  d: string;
  /** The part only this cable owns, for its tap strip. */
  tap: string;
  /** Where a cut is marked. */
  mark: [number, number];
}

export interface FlatLayout {
  w: number;
  h: number;
  boxes: Map<string, FlatBox>;
  routes: Map<string, FlatRoute>;
  /** Small headings over the device columns ("Wired", "Wi-Fi"). */
  headings: { x: number; y: number; text: string }[];
}

/** Splits a label into lines of about `max` characters, at spaces. Never cuts a word. */
function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.split(" ")) {
    const next = line ? `${line} ${word}` : word;
    if (next.length > max && line) {
      lines.push(line);
      line = word;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function box(node: MapNode, cx: number, cy: number, w: number): FlatBox {
  const device = node.kind === "device";
  const font = device ? FONT_DEVICE : FONT_BOX;
  // Room after the status mark, at about 0.56 of the font size per character.
  const chars = Math.max(8, Math.floor((w - 30) / (font * 0.56)));
  const lines = wrap(node.label, chars);
  const h = Math.max(44, lines.length * LINE_H + 14);
  return { x: cx - w / 2, y: cy - h / 2, w, h, lines, font };
}

const BACKBONE_W = 184;
const STEP = 60;

export function flatLayout(graph: MapGraph, wiredHeading: string, wifiHeading: string): FlatLayout {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const boxes = new Map<string, FlatBox>();
  const routes = new Map<string, FlatRoute>();
  const headings: FlatLayout["headings"] = [];
  const cx = FLAT_W / 2;
  const bottom = (id: string) => {
    const b = boxes.get(id)!;
    return b.y + b.h;
  };

  // The backbone, top to bottom.
  const spineIds = graph.layout === "home" ? ["internet", "isp", "modem", "router"] : ["internet", "isp", "modem", "firewall", "router", "core"];
  spineIds.forEach((id, i) => {
    const n = byId.get(id);
    if (n) boxes.set(id, box(n, cx, 26 + i * STEP, BACKBONE_W));
  });
  for (let i = 1; i < spineIds.length; i++) {
    const a = spineIds[i - 1];
    const b = spineIds[i];
    const ya = bottom(a);
    const yb = boxes.get(b)!.y;
    const d = `M ${cx} ${ya} L ${cx} ${yb}`;
    routes.set(`${a}-${b}`, { d, tap: d, mark: [cx, (ya + yb) / 2] });
  }

  const ROW = 52;
  let h: number;

  if (graph.layout === "home") {
    // Two columns off the router: wired on the left, Wi-Fi on the right.
    const rb = bottom("router");
    const bus = rb + 14;
    const cols = [
      { ids: graph.nodes.filter((n) => n.kind === "device" && !n.wireless), spine: 14, left: 22, heading: wiredHeading },
      { ids: graph.nodes.filter((n) => n.kind === "device" && n.wireless), spine: 168, left: 176, heading: wifiHeading },
    ];
    const W = 130;
    const top = rb + 70;
    for (const col of cols) {
      headings.push({ x: col.left + 4, y: rb + 44, text: col.heading });
      let prevY = bus;
      col.ids.forEach((n, i) => {
        const b = box(n, col.left + W / 2, top + i * ROW, W);
        boxes.set(n.id, b);
        const y = b.y + b.h / 2;
        const d = `M ${cx} ${rb} L ${cx} ${bus} L ${col.spine} ${bus} L ${col.spine} ${y} L ${b.x} ${y}`;
        const tap = i === 0 ? `M ${cx} ${bus} L ${col.spine} ${bus} L ${col.spine} ${y} L ${b.x} ${y}` : `M ${col.spine} ${prevY + 4} L ${col.spine} ${y} L ${b.x} ${y}`;
        routes.set(`router-${n.id}`, { d, tap, mark: [col.spine + (b.x - col.spine) / 2, y] });
        prevY = y;
      });
    }
    h = top + 2 * ROW + 40;
  } else {
    // Each area's switch (and the access point) heads a group, fed by its own lane.
    const cb = bottom("core");
    const heads = ["swA", "ap", "swB"];
    const lanes = [46, 28, 10];
    const leave = [140, 120, 100];
    const turn = [34, 22, 10];
    const HEAD_LEFT = 52;
    const HEAD_W = FLAT_W - 8 - HEAD_LEFT;
    const COL = [
      { spine: 60, left: 68 },
      { spine: 191, left: 198 },
    ];
    const DEV_W = 114;
    let y = cb + turn[0] + 30;
    heads.forEach((id, k) => {
      const head = byId.get(id);
      if (!head) return;
      const hb = box(head, HEAD_LEFT + HEAD_W / 2, 0, HEAD_W);
      hb.y = y;
      boxes.set(id, hb);
      const hy = hb.y + hb.h / 2;
      const ty = cb + turn[k];
      const d = `M ${leave[k]} ${cb} L ${leave[k]} ${ty} L ${lanes[k]} ${ty} L ${lanes[k]} ${hy} L ${HEAD_LEFT} ${hy}`;
      routes.set(`core-${id}`, { d, tap: d, mark: [lanes[k], (ty + hy) / 2] });
      const devices = graph.links.filter((l) => l.from === id).map((l) => byId.get(l.to)!).filter(Boolean);
      const headBottom = hb.y + hb.h;
      const prev = [headBottom, headBottom];
      devices.forEach((n, i) => {
        const c = COL[i % 2];
        const row = Math.floor(i / 2);
        const b = box(n, c.left + DEV_W / 2, headBottom + 34 + row * ROW, DEV_W);
        boxes.set(n.id, b);
        const dy = b.y + b.h / 2;
        const d = `M ${c.spine} ${headBottom} L ${c.spine} ${dy} L ${b.x} ${dy}`;
        const tap = `M ${c.spine} ${prev[i % 2] + 4} L ${c.spine} ${dy} L ${b.x} ${dy}`;
        routes.set(`${id}-${n.id}`, { d, tap, mark: [c.spine, dy - 12] });
        prev[i % 2] = dy;
      });
      const rows = Math.ceil(devices.length / 2);
      y = headBottom + 34 + Math.max(0, rows - 1) * ROW + 20 + 34;
    });
    h = y - 14;
  }

  // Anything this layout didn't place (never expected) gets a route of its own so nothing is lost.
  for (const l of graph.links) {
    if (routes.has(l.id) || !boxes.has(l.from) || !boxes.has(l.to)) continue;
    const a = boxes.get(l.from)!;
    const b = boxes.get(l.to)!;
    const d = `M ${a.x + a.w / 2} ${a.y + a.h} L ${b.x + b.w / 2} ${b.y}`;
    routes.set(l.id, { d, tap: d, mark: [(a.x + b.x + (a.w + b.w) / 2) / 2, (a.y + a.h + b.y) / 2] });
  }
  return { w: FLAT_W, h, boxes, routes, headings };
}
