"use client";

// The plug-in bench in 3D. Built to real proportions (1 unit = 10 cm): a 14"
// laptop, a 24" monitor behind it, and each piece of gear where it would sit
// on a real desk, in a home-office corner (room.tsx) with the desk at its
// real height against a painted wall. Cables leave from the device's actual
// socket, hang with a little slack, lie on the desk, route around the laptop,
// and end in a plug shaped for its port, with a colored band that matches the
// port map. Hover any gear for what it plugs
// into. Picking gear doesn't light anything: the ports it fits only glow after
// a wrong try or the Hint button. Cables run out and their plugs push home
// (instantly, with reduced motion).

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { Pill3D, Stage3D, type SceneLabel } from "../stage-3d";
import { PlankFloor, glow, seedOf } from "../kit";
import type { SceneBrand, ScenePalette } from "../theme";
import { PORTS, PORT_INFO, type Device, type Port, type PortType } from "./model";
import { PORT_COLOR, portFits } from "./port-map";
import type { BenchViewProps } from "./index";
import { COPY } from "./copy";
import { DESK, InstancedBoxes, Rod, Room } from "./room";

type V3 = [number, number, number];

/* ----------------------------------------------------------------------------
 * Layout
 * ------------------------------------------------------------------------- */

const LAP = { x: 1.6, z: 0.7, w: 3.1, d: 2.15, h: 0.2 };
const LEFT_X = LAP.x - LAP.w / 2;
const RIGHT_X = LAP.x + LAP.w / 2;
const PORT_Y = LAP.h / 2;
const FLOOR = 0.045;

interface Spot {
  /** Where the device sits. */
  pos: V3;
  /** Its cable socket, in world space, and which way the cable leaves it. */
  end?: V3;
  exit?: V3;
  /** Extra points (x, z) on the desk the cable passes, to clear furniture. */
  via?: [number, number][];
  /** How far the cable travels straight out of the socket before it turns. */
  reach?: number;
  label: V3;
}

const SPOTS: Record<string, Spot> = {
  monitor: { pos: [-3.0, 0, -2.3], end: [-1.8, 1.72, -2.53], exit: [0, 0, -1], reach: 0.35, label: [-3.0, 4.55, -2.3] },
  keyboard: { pos: [-3.2, 0, 2.1], end: [-3.2, 0.09, 1.44], exit: [0, 0, -1], label: [-3.2, 0.75, 2.1] },
  headphones: { pos: [-6.7, 0, -0.6], end: [-6.08, 1.0, -0.6], exit: [0, -1, 0], label: [-6.7, 2.95, -0.6] },
  headset: { pos: [-6.7, 0, -0.6], end: [-6.08, 1.0, -0.6], exit: [0, -1, 0], label: [-6.7, 2.95, -0.6] },
  printer: { pos: [6.4, 0, -1.4], end: [4.88, 0.35, -1.9], exit: [-1, 0, 0], label: [6.4, 1.75, -1.4] },
  drive: { pos: [5.1, 0, 2.3], label: [5.1, 0.6, 2.3] },
  charger: { pos: [-0.6, 0, -1.75], end: [-0.6, 0.11, -1.46], exit: [0, 0, 1], label: [-0.6, 0.75, -1.75] },
  router: { pos: [3.0, 0, -3.2], end: [3.5, 0.17, -2.49], exit: [0, 0, 1], label: [3.0, 1.85, -3.2] },
  webcam: {
    pos: [-3.0, 4.15, -2.3],
    end: [-3.0, 4.3, -2.47],
    exit: [0, 0, -1],
    reach: 0.75,
    via: [[-1.5, -3.1]],
    label: [-3.0, 4.95, -2.3],
  },
  // On a boom arm clamped to the desk's left edge; its cable hangs from the bottom of the mic.
  mic: { pos: [-6.2, 0, 2.2], end: [-6.2, 0.66, 2.2], exit: [0, -1, 0], reach: 0.15, label: [-6.2, 2.65, 2.2] },
  controller: { pos: [5.4, 0, 2.2], end: [5.4, 0.16, 1.88], exit: [0, 0, -1], label: [5.4, 0.85, 2.2] },
};

/** A USB-C cable to the monitor leaves from its USB-C port instead of HDMI. */
const MONITOR_USBC: Spot = { ...SPOTS.monitor, end: [-2.28, 1.72, -2.53] };

function portWorld(p: Port): V3 {
  return [p.side === "left" ? LEFT_X : RIGHT_X, PORT_Y, LAP.z + p.offset];
}

/* Real port openings, about twice life size so they read on screen. */
const PORT_SIZE: Record<PortType, { h: number; w: number }> = {
  usbc: { h: 0.045, w: 0.125 },
  usba: { h: 0.075, w: 0.18 },
  hdmi: { h: 0.075, w: 0.21 },
  ethernet: { h: 0.14, w: 0.17 },
  audio: { h: 0.065, w: 0.065 },
};

/* The plug on the laptop end of each cable: metal tip, then the molded boot. */
const PLUG: Record<PortType, { tip: V3; boot: V3; round?: boolean }> = {
  usbc: { tip: [0.12, 0.035, 0.1], boot: [0.3, 0.085, 0.16] },
  usba: { tip: [0.14, 0.06, 0.16], boot: [0.34, 0.11, 0.22] },
  hdmi: { tip: [0.14, 0.06, 0.19], boot: [0.38, 0.12, 0.29] },
  ethernet: { tip: [0.16, 0.12, 0.155], boot: [0.28, 0.14, 0.2] },
  audio: { tip: [0.15, 0.04, 0.04], boot: [0.3, 0.1, 0.1], round: true },
};

const INSET = 0.05;

function plugEnd(p: Port): V3 {
  const [x, y, z] = portWorld(p);
  const dir = p.side === "left" ? -1 : 1;
  const { tip, boot } = PLUG[p.type];
  return [x + dir * (tip[0] - INSET + boot[0]), y, z];
}

function cablePath(spot: Spot, port: Port): THREE.Vector3[] {
  const v = (a: V3 | number[]) => new THREE.Vector3(a[0], a[1], a[2]);
  const start = v(spot.end!);
  const exit = v(spot.exit!);
  const out = start.clone().addScaledVector(exit, spot.reach ?? 0.3);
  const pts = [start, out];
  const across = new THREE.Vector3(exit.x, 0, exit.z);
  if (out.y > 0.5 && across.lengthSq() > 0) {
    // From a socket up high (the back of the monitor, the webcam) the cable
    // droops out and down in a loose loop before it settles on the desk.
    across.normalize();
    pts.push(new THREE.Vector3(out.x + across.x * 0.2, out.y * 0.45 + FLOOR * 0.55, out.z + across.z * 0.2));
    pts.push(new THREE.Vector3(out.x + across.x * 0.12, FLOOR, out.z + across.z * 0.12));
  } else if (out.y > 0.15) {
    pts.push(new THREE.Vector3(out.x, FLOOR, out.z));
  }
  for (const [x, z] of spot.via ?? []) pts.push(new THREE.Vector3(x, FLOOR, z));
  const devSide = out.x < LAP.x ? "left" : "right";
  if (devSide !== port.side) {
    const behind = LAP.z - LAP.d / 2 - 0.6;
    pts.push(new THREE.Vector3(devSide === "left" ? LEFT_X - 0.6 : RIGHT_X + 0.6, FLOOR, behind));
    pts.push(new THREE.Vector3(port.side === "left" ? LEFT_X - 0.6 : RIGHT_X + 0.6, FLOOR, behind));
  }
  const dir = port.side === "left" ? -1 : 1;
  const end = v(plugEnd(port));
  pts.push(new THREE.Vector3((port.side === "left" ? LEFT_X : RIGHT_X) + dir * 1.0, FLOOR, end.z));
  pts.push(new THREE.Vector3(end.x + dir * 0.28, Math.max(FLOOR, end.y - 0.02), end.z));
  pts.push(end);
  return withSlack(pts, seedOf(port.id + spot.label.join()));
}

/**
 * Real cables don't lie in straight lines: each long run across the desk gets
 * a gentle bow, to one side or the other, so cables sharing a route don't sit
 * on top of each other. The last stretch into the port stays straight.
 */
function withSlack(pts: THREE.Vector3[], seed: number): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  const side = seed > 0.5 ? 1 : -1;
  const amount = 0.08 + seed * 0.1;
  pts.forEach((p, i) => {
    out.push(p);
    const q = pts[i + 1];
    if (!q || i >= pts.length - 3 || p.y > FLOOR + 0.001 || q.y > FLOOR + 0.001) return;
    const dx = q.x - p.x;
    const dz = q.z - p.z;
    const len = Math.hypot(dx, dz);
    if (len < 1.6) return;
    const k = (side * (i % 2 ? -1 : 1) * amount) / len;
    out.push(new THREE.Vector3(p.x + dx / 2 - dz * k, FLOOR, p.z + dz / 2 + dx * k));
  });
  return out;
}

/* ----------------------------------------------------------------------------
 * Materials
 * ------------------------------------------------------------------------- */

// Kept in step with the shared kit's aluminium: rough enough that the laptop
// doesn't mirror the studio lights along its edges.
const MAT = {
  aluminum: { color: "#C2C6CB", metalness: 0.8, roughness: 0.5 },
  darkMetal: { color: "#3A3D42", metalness: 0.8, roughness: 0.35 },
  blackPlastic: { color: "#1B1C1F", metalness: 0.1, roughness: 0.55 },
  gloss: { color: "#141416", metalness: 0.3, roughness: 0.18 },
  whitePlastic: { color: "#E9E8E4", metalness: 0.05, roughness: 0.45 },
  cable: { color: "#17181A", metalness: 0.05, roughness: 0.5 },
  steel: { color: "#D4D7DB", metalness: 1, roughness: 0.25 },
};

const CABLE_COLOR: Partial<Record<string, string>> = { charger: "#ECECEA", router: "#2F6FD6", printer: "#8E9196" };

/** Amber for "works, but with a catch" on the stream preview (the same amber as the monitor's standby light). */
const WARN = "#F5A524";

function setCursor(on: boolean) {
  document.body.style.cursor = on ? "pointer" : "";
}

/* ----------------------------------------------------------------------------
 * Screens, drawn on a canvas so they can show what's connected
 * ------------------------------------------------------------------------- */

function useCanvasTexture(w: number, h: number) {
  const made = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const refresh = () => {
      tex.needsUpdate = true;
    };
    return { canvas, tex, refresh };
  }, [w, h]);
  useEffect(() => () => made.tex.dispose(), [made]);
  return made;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function wallpaper(ctx: CanvasRenderingContext2D, w: number, h: number, brand: SceneBrand, palette: ScenePalette, shift = 0) {
  const g = ctx.createLinearGradient(0, 0, w, h);
  g.addColorStop(0, "#0B0D12");
  g.addColorStop(1, palette.bg);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
  const r1 = ctx.createRadialGradient(w * (0.25 - shift), h * 0.3, 0, w * (0.25 - shift), h * 0.3, w * 0.6);
  r1.addColorStop(0, brand.primary + "B0");
  r1.addColorStop(1, brand.primary + "00");
  ctx.fillStyle = r1;
  ctx.fillRect(0, 0, w, h);
  const r2 = ctx.createRadialGradient(w * (0.85 - shift), h * 0.85, 0, w * (0.85 - shift), h * 0.85, w * 0.5);
  r2.addColorStop(0, brand.accent + "70");
  r2.addColorStop(1, brand.accent + "00");
  ctx.fillStyle = r2;
  ctx.fillRect(0, 0, w, h);
}

/** A monitor with nothing plugged in: black, with its own "No signal" box floating in the middle. */
function noSignal(ctx: CanvasRenderingContext2D, W: number, H: number) {
  ctx.fillStyle = "#020203";
  ctx.fillRect(0, 0, W, H);
  const bw = 440;
  const bh = 132;
  const bx = W / 2 - bw / 2;
  const by = H / 2 - bh / 2;
  roundRect(ctx, bx, by, bw, bh, 14);
  ctx.fillStyle = "#14161A";
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 2;
  ctx.stroke();
  // A small monitor with a cable that stops short of it.
  const ix = bx + 44;
  const iy = by + 38;
  ctx.strokeStyle = "#8C9099";
  ctx.lineWidth = 4;
  roundRect(ctx, ix, iy, 62, 42, 5);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ix + 31, iy + 42);
  ctx.lineTo(ix + 31, iy + 54);
  ctx.moveTo(ix + 18, iy + 56);
  ctx.lineTo(ix + 44, iy + 56);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(ix + 70, iy + 21);
  ctx.lineTo(ix + 84, iy + 21);
  ctx.stroke();
  ctx.fillStyle = "#8C9099";
  ctx.font = "600 40px system-ui, sans-serif";
  ctx.textAlign = "left";
  ctx.fillText(COPY.screens.noSignal, bx + 150, by + bh / 2 + 14);
}

/**
 * What makes the second screen read as a real desktop: a menu bar with a
 * clock, a few icons down the right, and a dock. Returns the dock's top edge.
 */
function desktopChrome(ctx: CanvasRenderingContext2D, W: number, H: number, brand: SceneBrand, palette: ScenePalette): number {
  // Menu bar: an app mark, menu names as soft bars, status icons and the time.
  ctx.fillStyle = "rgba(8,10,14,0.6)";
  ctx.fillRect(0, 0, W, 38);
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.beginPath();
  ctx.arc(26, 19, 8, 0, Math.PI * 2);
  ctx.fill();
  let mx = 52;
  ctx.fillStyle = "rgba(255,255,255,0.55)";
  for (const w of [58, 40, 46, 40, 52]) {
    roundRect(ctx, mx, 14, w, 10, 5);
    ctx.fill();
    mx += w + 20;
  }
  ctx.fillStyle = "rgba(255,255,255,0.9)";
  ctx.font = "600 21px system-ui, sans-serif";
  ctx.textAlign = "right";
  ctx.fillText("9:41", W - 22, 27);
  // Battery and Wi-Fi
  ctx.strokeStyle = "rgba(255,255,255,0.8)";
  ctx.lineWidth = 2;
  roundRect(ctx, W - 118, 11, 30, 16, 4);
  ctx.stroke();
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillRect(W - 115, 14, 20, 10);
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(W - 146, 28, 5 + i * 6, -Math.PI * 0.75, -Math.PI * 0.25);
    ctx.stroke();
  }
  // Desktop icons down the right: folders and a document.
  for (let i = 0; i < 3; i++) {
    const x = W - 112;
    const y = 74 + i * 104;
    ctx.fillStyle = i === 2 ? "rgba(255,255,255,0.92)" : "#7FB2F0";
    if (i === 2) {
      roundRect(ctx, x + 12, y, 40, 52, 4);
      ctx.fill();
    } else {
      roundRect(ctx, x, y + 2, 26, 12, 4);
      ctx.fill();
      roundRect(ctx, x, y + 8, 64, 44, 6);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(255,255,255,0.7)";
    roundRect(ctx, x + 6, y + 62, 52, 8, 4);
    ctx.fill();
  }
  // Dock
  const tiles = [brand.primary, palette.signal, palette.ok, "#5B8DEF", "#E86A5A", "#9B7BF2", "#EDEDED", "#3FB6A8"];
  const size = 58;
  const gap = 14;
  const total = tiles.length * size + (tiles.length - 1) * gap + 28;
  const x0 = (W - total) / 2;
  const top = H - size - 40;
  roundRect(ctx, x0, top, total, size + 24, 24);
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fill();
  tiles.forEach((c, i) => {
    const x = x0 + 14 + i * (size + gap);
    roundRect(ctx, x, top + 12, size, size, 14);
    ctx.fillStyle = c;
    ctx.fill();
    // A simple glyph on each tile
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    if (i % 3 === 0) {
      ctx.beginPath();
      ctx.arc(x + size / 2, top + 12 + size / 2, 12, 0, Math.PI * 2);
      ctx.fill();
    } else if (i % 3 === 1) {
      roundRect(ctx, x + 17, top + 29, 24, 24, 4);
      ctx.fill();
    } else {
      ctx.fillRect(x + 15, top + 33, 28, 5);
      ctx.fillRect(x + 15, top + 43, 20, 5);
    }
  });
  // The open app's dot
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.arc(x0 + 14 + size / 2, top + size + 18, 3, 0, Math.PI * 2);
  ctx.fill();
  return top;
}

function useLogo(url: string | null) {
  const [img, setImg] = useState<HTMLImageElement | null>(null);
  useEffect(() => {
    if (!url) return;
    const i = new Image();
    i.onload = () => setImg(i);
    i.src = url;
  }, [url]);
  return img;
}

function LaptopScreen({ devices, connections, brand, palette }: Pick<BenchViewProps, "devices" | "connections" | "brand" | "palette">) {
  const { canvas, tex, refresh } = useCanvasTexture(1024, 640);
  useEffect(() => {
    const ctx = canvas.getContext("2d")!;
    const W = canvas.width;
    const H = canvas.height;
    wallpaper(ctx, W, H, brand, palette);
    const count = devices.filter((d) => connections[d.id]).length;
    ctx.fillStyle = "#FFFFFF";
    ctx.textAlign = "center";
    ctx.font = "700 120px system-ui, sans-serif";
    ctx.fillText(COPY.screens.count(count, devices.length), W / 2, H * 0.42);
    ctx.font = "500 40px system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.72)";
    ctx.fillText(count === devices.length ? COPY.screens.allConnected : COPY.screens.connected, W / 2, H * 0.53);
    // Dock: every device, lit once it's connected.
    const chipH = 46;
    ctx.font = "600 24px system-ui, sans-serif";
    const widths = devices.map((d) => ctx.measureText(d.gives).width + 34);
    const gap = 10;
    const total = widths.reduce((a, b) => a + b, 0) + gap * (devices.length - 1);
    const scale = Math.min(1, (W - 60) / total);
    ctx.save();
    ctx.translate(W / 2 - (total * scale) / 2, H - 92);
    ctx.scale(scale, scale);
    roundRect(ctx, -14, -12, total + 28, chipH + 24, 22);
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.fill();
    let x = 0;
    devices.forEach((d, i) => {
      const on = !!connections[d.id];
      roundRect(ctx, x, 0, widths[i], chipH, 14);
      ctx.fillStyle = on ? palette.ok : "rgba(255,255,255,0.08)";
      ctx.fill();
      ctx.fillStyle = on ? "#0B0D12" : "rgba(255,255,255,0.5)";
      ctx.textAlign = "center";
      ctx.fillText(d.gives, x + widths[i] / 2, 31);
      x += widths[i] + gap;
    });
    ctx.restore();
    refresh();
  }, [canvas, refresh, devices, connections, brand, palette]);
  return <meshBasicMaterial map={tex} toneMapped={false} />;
}

function MonitorScreen({
  on,
  set,
  connections,
  brand,
  palette,
}: { on: boolean; set: BenchViewProps["set"]; connections: BenchViewProps["connections"]; brand: SceneBrand; palette: ScenePalette }) {
  const { canvas, tex, refresh } = useCanvasTexture(1280, 720);
  const logo = useLogo(brand.logoUrl);
  useEffect(() => {
    const ctx = canvas.getContext("2d")!;
    const W = canvas.width;
    const H = canvas.height;
    if (!on) {
      noSignal(ctx, W, H);
      refresh();
      return;
    }
    wallpaper(ctx, W, H, brand, palette, 0.15);
    const dockTop = desktopChrome(ctx, W, H, brand, palette);
    // A window, so the second screen is visibly being used.
    const wx = 150;
    const wy = 66;
    const ww = W - 300;
    const wh = dockTop - 18 - wy;
    roundRect(ctx, wx, wy, ww, wh, 18);
    ctx.fillStyle = "rgba(10,12,16,0.9)";
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(wx, wy + 52, ww, 2);
    ["#FF5F57", "#FEBC2E", "#28C840"].forEach((c, i) => {
      ctx.beginPath();
      ctx.arc(wx + 32 + i * 30, wy + 26, 9, 0, Math.PI * 2);
      ctx.fillStyle = c;
      ctx.fill();
    });
    ctx.textAlign = "left";
    ctx.font = "600 28px system-ui, sans-serif";
    ctx.fillStyle = "rgba(255,255,255,0.85)";
    if (set === "creator") {
      // On Wi-Fi the stream still goes out, with a warning: it may drop frames.
      const wired = connections.router === "ethernet";
      const onWifi = connections.router === "wifi";
      const live = !!connections.webcam && !!connections.mic && (wired || onWifi);
      ctx.fillText(COPY.screens.streamPreview, wx + 130, wy + 36);
      // Camera frame
      const fx = wx + 40;
      const fy = wy + 80;
      const fw = ww * 0.62;
      const fh = wh - 120;
      roundRect(ctx, fx, fy, fw, fh, 12);
      ctx.fillStyle = connections.webcam ? "#1C2333" : "#0E0F12";
      ctx.fill();
      if (connections.webcam) {
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.beginPath();
        ctx.arc(fx + fw / 2, fy + fh * 0.42, fh * 0.17, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(fx + fw / 2, fy + fh * 0.98, fh * 0.34, fh * 0.32, 0, Math.PI, 0);
        ctx.fill();
      } else {
        ctx.fillStyle = "rgba(255,255,255,0.4)";
        ctx.textAlign = "center";
        ctx.fillText(COPY.screens.noCamera, fx + fw / 2, fy + fh / 2);
        ctx.textAlign = "left";
      }
      roundRect(ctx, fx + 20, fy + 20, live ? 110 : 160, 44, 8);
      ctx.fillStyle = live ? "#E5243B" : "rgba(255,255,255,0.12)";
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "700 24px system-ui, sans-serif";
      ctx.fillText(live ? COPY.screens.live : COPY.screens.offline, fx + 36, fy + 51);
      // Checklist
      const cx = fx + fw + 36;
      const rows: [string, boolean, boolean][] = [
        [COPY.screens.camera, !!connections.webcam, false],
        [COPY.screens.mic, !!connections.mic, false],
        [onWifi ? COPY.screens.wifiRisk : COPY.screens.wired, wired, onWifi],
        [COPY.screens.sound, !!connections.headset, false],
        [COPY.screens.controller, !!connections.controller, false],
      ];
      const room = wx + ww - (cx + 36) - 20;
      rows.forEach(([label, ok, warn], i) => {
        const y = fy + 30 + i * 62;
        ctx.beginPath();
        ctx.arc(cx + 12, y, 12, 0, Math.PI * 2);
        ctx.fillStyle = warn ? WARN : ok ? palette.ok : "rgba(255,255,255,0.14)";
        ctx.fill();
        ctx.fillStyle = warn ? WARN : ok ? "#FFFFFF" : "rgba(255,255,255,0.5)";
        // A longer line (the Wi-Fi warning) shrinks to stay inside the window.
        let size = 26;
        ctx.font = `600 ${size}px system-ui, sans-serif`;
        while (size > 16 && ctx.measureText(label).width > room) {
          size -= 1;
          ctx.font = `600 ${size}px system-ui, sans-serif`;
        }
        ctx.fillText(label, cx + 36, y + 9);
      });
    } else {
      ctx.fillText(COPY.screens.weeklyPlan, wx + 130, wy + 36);
      const cols = 5;
      const cw = (ww - 80) / cols;
      ctx.font = "600 22px system-ui, sans-serif";
      COPY.screens.days.forEach((d, i) => {
        ctx.fillStyle = "rgba(255,255,255,0.6)";
        ctx.fillText(d, wx + 40 + i * cw, wy + 100);
        for (let r = 0; r < 3; r++) {
          roundRect(ctx, wx + 40 + i * cw, wy + 124 + r * 104, cw - 16, 88, 10);
          ctx.fillStyle = (i + r) % 3 === 0 ? brand.primary + "CC" : "rgba(255,255,255,0.07)";
          ctx.fill();
        }
      });
    }
    if (logo) {
      try {
        ctx.drawImage(logo, W - 120, H - 100, 64, 64);
      } catch {
        // Some logo files can't be drawn on a canvas; the scene header still shows it.
      }
    }
    refresh();
  }, [canvas, refresh, on, set, connections, brand, palette, logo]);
  return <meshBasicMaterial map={tex} toneMapped={false} />;
}

/* ----------------------------------------------------------------------------
 * The scene
 * ------------------------------------------------------------------------- */

export default function Bench3D(props: BenchViewProps) {
  const { set, devices, connections, selected, hint, proving, flash, hoveredPort, palette, brand, reducedMotion, onDevice, onPort, onHoverPort, onMiss } = props;
  // The streaming setup gets the gamer's desk.
  const gamer = set === "creator";
  const has = (id: string) => devices.some((d) => d.id === id);
  const on = (id: string) => !!connections[id];
  const selectedDevice = devices.find((d) => d.id === selected) ?? null;

  // What the pointer is over in the 3D view ("gear:<id>" or "port:<id>"). The
  // cursor follows this, and goes back to normal when the view unmounts.
  const [pointer, setPointer] = useState<string | null>(null);
  useEffect(() => {
    if (!pointer) return;
    setCursor(true);
    return () => setCursor(false);
  }, [pointer]);
  useEffect(() => () => setCursor(false), []);
  const point = (key: string) => (over: boolean) => setPointer((p) => (over ? key : p === key ? null : p));
  // The streaming setup is live (the same test as the LIVE badge on the monitor): the ring light comes on.
  const live = set === "creator" && on("webcam") && on("mic") && (connections.router === "ethernet" || connections.router === "wifi");
  const hoveredGear = pointer?.startsWith("gear:") ? pointer.slice(5) : null;

  const labels: SceneLabel[] = devices.map((d) => {
    const s = SPOTS[d.id];
    // With a webcam on top, the monitor's label moves to its corner so the two don't collide.
    // A flash drive that's plugged in takes its label with it to the port.
    const drivePort = d.direct ? PORTS.find((p) => p.id === connections[d.id]) : undefined;
    const label =
      d.id === "monitor" && has("webcam")
        ? ([-5.0, 4.5, -2.3] as V3)
        : drivePort
          ? directLabel(drivePort)
          : s.label;
    const hot = hoveredGear === d.id;
    // How it can connect shows on hover, and on a tap (a phone has no hover).
    // The prove-it round leaves it off.
    const ways = (hot || selected === d.id) && !proving;
    return {
      id: `device-${d.id}`,
      position: label,
      priority: selected === d.id ? 2 : hot ? 1 : 0,
      content: (
        <Pill3D color={on(d.id) ? palette.ok : palette.text} border={selected === d.id ? palette.signal : hot ? palette.text : undefined}>
          {on(d.id) ? "✓ " : ""}
          {ways ? COPY.gear.fits(d.label, waysOf(d)) : d.label}
        </Pill3D>
      ),
    };
  });
  if (hoveredPort) {
    const p = PORTS.find((x) => x.id === hoveredPort)!;
    const [x, y, z] = portWorld(p);
    labels.push({
      id: "port-hover",
      position: [x + (p.side === "left" ? -0.5 : 0.5), y + 0.35, z],
      content: (
        <Pill3D color={PORT_COLOR[p.type]}>
          {p.label}
        </Pill3D>
      ),
    });
  }

  const deviceProps = (d: Device): GearProps => ({
    id: d.id,
    spot: SPOTS[d.id],
    selected: selected === d.id,
    hovered: hoveredGear === d.id,
    connected: on(d.id),
    reducedMotion,
    tones: { ring: palette.signal, hover: palette.text },
    onClick: () => onDevice(d.id),
    onHover: point(`gear:${d.id}`),
  });

  return (
    <Stage3D
      palette={palette}
      label={set === "creator" ? COPY.stage.creator : COPY.stage.desk}
      camera={[0.4, 11.5, 15.8]}
      target={[0, 0.4, -0.4]}
      fov={36}
      minDistance={7}
      maxDistance={26}
      maxPolar={1.25}
      labels={labels}
      // Lights blink and wireless links pulse on their own; with reduced motion nothing does.
      animating={!reducedMotion}
      onMiss={onMiss}
      // Contact shadows only on the desktop: a wider sheet would print the room's shadows in mid-air.
      shadow={{ y: 0, size: 16.4, opacity: 0.6 }}
    >
      <Room set={set} palette={palette} brand={brand} live={live} />
      <Desk gamer={gamer} brand={brand} palette={palette} />

      <Laptop
        devices={devices}
        connections={connections}
        brand={brand}
        palette={palette}
        flash={flash}
        hoveredPort={hoveredPort}
        hintDevice={hint ? selectedDevice : null}
        reducedMotion={reducedMotion}
        onPort={onPort}
        onHoverPort={onHoverPort}
        onPointPort={(id, over) => point(`port:${id}`)(over)}
      />

      {devices.map((d) => {
        const spot = SPOTS[d.id];
        const c = connections[d.id];
        const port = PORTS.find((p) => p.id === c);
        const dp = deviceProps(d);
        const cableSpot = d.id === "monitor" && port?.type === "usbc" ? MONITOR_USBC : spot;
        return (
          <group key={d.id}>
            {d.id === "monitor" && <Monitor {...dp} set={set} connections={connections} brand={brand} palette={palette} />}
            {d.id === "keyboard" && <Keyboard {...dp} brand={brand} />}
            {(d.id === "headphones" || d.id === "headset") && <HeadphoneStand {...dp} boom={d.id === "headset"} brand={brand} />}
            {d.id === "printer" && <Printer {...dp} />}
            {d.id === "drive" && <FlashDrive {...dp} port={port} brand={brand} />}
            {d.id === "charger" && <Charger {...dp} palette={palette} />}
            {/* The router's port light is for the cable: on Wi-Fi it stays dark. */}
            {d.id === "router" && <Router {...dp} connected={!!port} palette={palette} />}
            {d.id === "webcam" && <Webcam {...dp} palette={palette} />}
            {d.id === "mic" && <Mic {...dp} brand={brand} />}
            {d.id === "controller" && <Controller {...dp} brand={brand} />}

            {port && !d.direct && cableSpot.end && (
              <Cable
                key={port.id}
                spot={cableSpot}
                port={port}
                color={CABLE_COLOR[d.id] ?? MAT.cable.color}
                braided={d.id === "charger"}
                reducedMotion={reducedMotion}
              />
            )}
            {c === "bluetooth" && (
              <WirelessLink from={spot.label} to={[LAP.x, 1.6, LAP.z - 0.6]} color="#7FB7FF" reducedMotion={reducedMotion} />
            )}
            {c === "wifi" && (
              // A device joins the router's network. The router's own Wi-Fi
              // link is the laptop joining it instead of using the cable.
              <WirelessLink
                from={d.id === "router" ? [LAP.x, 1.6, LAP.z - 0.6] : [spot.pos[0], 1.4, spot.pos[2]]}
                to={[SPOTS.router.pos[0], 1.5, SPOTS.router.pos[2]]}
                color={palette.signal}
                reducedMotion={reducedMotion}
              />
            )}
          </group>
        );
      })}
    </Stage3D>
  );
}

/** Where a plugged-in flash drive's label sits: just outside the port it's in. */
function directLabel(port: Port): V3 {
  const [x, y, z] = portWorld(port);
  const dir = port.side === "left" ? -1 : 1;
  return [x + dir * 0.75, y + 0.55, z];
}

/** How a device can connect, for its hover label: "USB-A or Bluetooth". */
function waysOf(d: Device): string[] {
  const ways: string[] = d.fits.map((t) => PORT_INFO[t].short);
  if (d.wireless === "bluetooth") ways.push(COPY.gear.bluetooth);
  if (d.wireless === "wifi") ways.push(COPY.gear.wifi);
  return ways;
}

/* ----------------------------------------------------------------------------
 * Furniture
 * ------------------------------------------------------------------------- */

function Desk({ gamer, brand, palette }: { gamer: boolean; brand: SceneBrand; palette: ScenePalette }) {
  // Mats are charcoal felt with a hint of the brand; the brand color is a
  // tint and a stitched edge, not a billboard.
  const matColor = useMemo(() => new THREE.Color("#121316").lerp(new THREE.Color(brand.primary), 0.04), [brand.primary]);
  return (
    <group>
      <RoundedBox args={[DESK.w, 0.35, DESK.d]} radius={0.08} position={[0, -0.175, DESK.z]}>
        {gamer ? (
          <meshStandardMaterial color="#131418" roughness={0.75} metalness={0.1} />
        ) : (
          <meshStandardMaterial color="#3E2B1E" roughness={0.6} metalness={0.02} />
        )}
      </RoundedBox>
      {!gamer && <PlankFloor size={[DESK.w - 0.12, DESK.d - 0.12]} position={[0, 0.001, DESK.z]} tone="#5A3E2B" boardsAcross={5} />}
      {gamer && (
        // An LED strip along the desk's front edge, in the stage's signal color.
        <mesh position={[0, -0.2, DESK.z + DESK.d / 2 + 0.005]}>
          <planeGeometry args={[DESK.w - 0.4, 0.05]} />
          <meshBasicMaterial color={glow(palette.signal, 2.4)} toneMapped={false} />
        </mesh>
      )}
      {/* Desk mat under the keyboard and laptop, with a stitched edge. */}
      <RoundedBox args={[11.2, 0.024, 3.2]} radius={0.01} smoothness={2} position={[-1.2, 0.012, 1.75]}>
        <meshStandardMaterial color={brand.primary} roughness={0.7} metalness={0} />
      </RoundedBox>
      <RoundedBox args={[11.08, 0.036, 3.08]} radius={0.012} smoothness={2} position={[-1.2, 0.018, 1.75]}>
        <meshStandardMaterial color={matColor} roughness={0.95} metalness={0} />
      </RoundedBox>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The laptop
 * ------------------------------------------------------------------------- */

function Laptop({
  devices,
  connections,
  brand,
  palette,
  flash,
  hoveredPort,
  hintDevice,
  reducedMotion,
  onPort,
  onHoverPort,
  onPointPort,
}: Pick<BenchViewProps, "devices" | "connections" | "brand" | "palette" | "flash" | "hoveredPort" | "onPort" | "onHoverPort" | "reducedMotion"> & {
  /** The picked device, once a hint is showing for it: the ports it fits glow. */
  hintDevice: Device | null;
  onPointPort: (id: string, over: boolean) => void;
}) {
  // Keys: one instanced mesh, so 71 keys cost one draw call.
  const keys = useMemo(() => {
    const out: { p: V3; s: V3 }[] = [];
    const cols = 14;
    const kw = 0.165;
    const y = LAP.h + 0.012;
    for (let r = 0; r < 5; r++) {
      for (let c = 0; c < cols; c++) out.push({ p: [-1.2 + c * 0.185, y, -0.62 + r * 0.19], s: [kw, 0.018, 0.15] });
    }
    out.push({ p: [0, y, -0.62 + 5 * 0.19], s: [1.1, 0.018, 0.15] });
    return out;
  }, []);
  const charging = !!connections.charger;
  return (
    <group>
      {/* Base */}
      <group position={[LAP.x, 0, LAP.z]}>
        <RoundedBox args={[LAP.w, LAP.h, LAP.d]} radius={0.05} smoothness={4} position={[0, LAP.h / 2, 0]}>
          <meshStandardMaterial {...MAT.aluminum} />
        </RoundedBox>
        {/* Keyboard well and keys */}
        <mesh position={[0, LAP.h + 0.001, -0.1]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.75, 1.2]} />
          <meshStandardMaterial color="#26282C" roughness={0.6} />
        </mesh>
        <InstancedBoxes boxes={keys}>
          <meshStandardMaterial color="#111214" roughness={0.5} />
        </InstancedBoxes>
        {/* Trackpad */}
        <mesh position={[0, LAP.h + 0.002, 0.72]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.05, 0.55]} />
          <meshStandardMaterial color="#B5B9BF" metalness={0.6} roughness={0.25} />
        </mesh>
        {/* Charging light on the front edge */}
        <mesh position={[-1.2, 0.1, LAP.d / 2 + 0.003]}>
          <planeGeometry args={[0.08, 0.025]} />
          <meshBasicMaterial color={charging ? palette.ok : "#3A3C40"} toneMapped={false} />
        </mesh>
      </group>

      {/* Lid, tilted back from the hinge */}
      <group position={[LAP.x, LAP.h, LAP.z - LAP.d / 2 + 0.04]} rotation={[-0.27, 0, 0]}>
        <RoundedBox args={[LAP.w, 2.05, 0.06]} radius={0.03} smoothness={4} position={[0, 1.025, -0.03]}>
          <meshStandardMaterial {...MAT.aluminum} />
        </RoundedBox>
        <mesh position={[0, 1.03, 0.002]}>
          <planeGeometry args={[LAP.w - 0.06, 2.0]} />
          <meshStandardMaterial color="#060607" roughness={0.15} metalness={0.2} />
        </mesh>
        <mesh position={[0, 1.07, 0.004]}>
          <planeGeometry args={[2.88, 1.8]} />
          <LaptopScreen devices={devices} connections={connections} brand={brand} palette={palette} />
        </mesh>
      </group>

      {/* Ports */}
      {PORTS.map((p) => (
        <PortSocket
          key={p.id}
          port={p}
          state={
            flash === p.id
              ? "bad"
              : hoveredPort === p.id
                ? "hover"
                : hintDevice && portFits(p, hintDevice.fits, devices, connections, hintDevice.id)
                  ? "fits"
                  : "idle"
          }
          palette={palette}
          reducedMotion={reducedMotion}
          onPort={onPort}
          onHoverPort={onHoverPort}
          onPointPort={onPointPort}
        />
      ))}
    </group>
  );
}

function PortSocket({
  port,
  state,
  palette,
  reducedMotion,
  onPort,
  onHoverPort,
  onPointPort,
}: {
  port: Port;
  state: "idle" | "fits" | "hover" | "bad";
  palette: ScenePalette;
  reducedMotion: boolean;
  onPort: (id: string) => void;
  onHoverPort: (id: string | null) => void;
  onPointPort: (id: string, over: boolean) => void;
}) {
  const [x, y, z] = portWorld(port);
  const dir = port.side === "left" ? -1 : 1;
  const { h, w } = PORT_SIZE[port.type];
  const ring = state === "bad" ? palette.danger : state === "hover" ? palette.signal : state === "fits" ? PORT_COLOR[port.type] : null;
  const ringColor = useMemo(() => (ring ? glow(ring, state === "fits" ? 1.6 : 1.2) : null), [ring, state]);
  // With a hint showing, the ports the picked gear fits breathe gently, so they read as "here".
  const ringMat = useRef<THREE.MeshBasicMaterial>(null);
  useFrame(({ clock }) => {
    const m = ringMat.current;
    if (!m) return;
    m.opacity = state === "fits" && !reducedMotion ? 0.6 + 0.35 * (0.5 + 0.5 * Math.sin(clock.getElapsedTime() * 4)) : 0.95;
  });
  return (
    <group position={[x + dir * 0.001, y, z]}>
      {ringColor && (
        <mesh position={[dir * 0.002, 0, 0]} rotation={[0, (dir * Math.PI) / 2, 0]}>
          <planeGeometry args={[w + 0.07, h + 0.07]} />
          <meshBasicMaterial ref={ringMat} color={ringColor} transparent opacity={0.95} toneMapped={false} />
        </mesh>
      )}
      {port.type === "audio" ? (
        <mesh position={[dir * 0.004, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[h / 2, h / 2, 0.012, 20]} />
          <meshStandardMaterial color="#070708" roughness={0.9} />
        </mesh>
      ) : (
        <mesh position={[dir * 0.004, 0, 0]}>
          <boxGeometry args={[0.012, h, w]} />
          <meshStandardMaterial color="#070708" roughness={0.9} />
        </mesh>
      )}
      {port.type === "usba" && (
        <mesh position={[dir * 0.008, h * 0.18, 0]}>
          <boxGeometry args={[0.006, h * 0.32, w * 0.84]} />
          <meshStandardMaterial color="#2C66F0" roughness={0.5} />
        </mesh>
      )}
      {port.type === "usbc" && (
        <mesh position={[dir * 0.008, 0, 0]}>
          <boxGeometry args={[0.006, h * 0.3, w * 0.62]} />
          <meshStandardMaterial color="#2A2B2F" roughness={0.5} />
        </mesh>
      )}
      {/* A generous invisible target, so a small port is easy to tap */}
      <mesh
        position={[dir * 0.2, 0.02, 0]}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          onPort(port.id);
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onPointPort(port.id, true);
          onHoverPort(port.id);
        }}
        onPointerOut={() => {
          onPointPort(port.id, false);
          onHoverPort(null);
        }}
      >
        <boxGeometry args={[0.42, 0.32, 0.27]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Cables and wireless links
 * ------------------------------------------------------------------------- */

/** A woven jacket for the charging cable: two tones crossing on the bias. */
function useBraid(color: string, repeat: number) {
  const tex = useMemo(() => {
    const n = 64;
    const canvas = document.createElement("canvas");
    canvas.width = n;
    canvas.height = n;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const base = new THREE.Color(color);
      ctx.fillStyle = `#${base.getHexString()}`;
      ctx.fillRect(0, 0, n, n);
      ctx.lineWidth = 7;
      for (const [tone, slope] of [
        [base.clone().multiplyScalar(0.78), 1],
        [base.clone().multiplyScalar(0.9), -1],
      ] as const) {
        ctx.strokeStyle = `#${tone.getHexString()}`;
        for (let i = -2; i <= 2; i++) {
          ctx.beginPath();
          ctx.moveTo(i * (n / 2), slope > 0 ? 0 : n);
          ctx.lineTo(i * (n / 2) + n, slope > 0 ? n : 0);
          ctx.stroke();
        }
      }
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat, 2);
    t.anisotropy = 4;
    return t;
  }, [color, repeat]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

/** How long the cable takes to run out to the port, and the plug to push home. */
const PLUG_IN = 0.8;

function Cable({
  spot,
  port,
  color,
  braided = false,
  reducedMotion,
}: {
  spot: Spot;
  port: Port;
  color: string;
  braided?: boolean;
  reducedMotion: boolean;
}) {
  const RADIAL = 10;
  const SEGMENTS = 140;
  const { geo, length } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(cablePath(spot, port), false, "centripetal");
    return { geo: new THREE.TubeGeometry(curve, SEGMENTS, 0.032, RADIAL, false), length: curve.getLength() };
  }, [spot, port]);
  useEffect(() => () => geo.dispose(), [geo]);
  const braid = useBraid(braided ? color : "#000000", braided ? Math.round(length * 14) : 1);
  const tube = useRef<THREE.Mesh>(null);
  const plug = useRef<THREE.Group>(null);
  const progress = useRef(reducedMotion ? 1 : 0);
  const [x, y, z] = portWorld(port);
  const dir = port.side === "left" ? -1 : 1;
  // The cable runs out along its path, then the plug slides the last few
  // millimeters into the port. Reduced motion shows it plugged in.
  useFrame((_, delta) => {
    const mesh = tube.current;
    const g = plug.current;
    if (!mesh || !g) return;
    if (progress.current >= 1 && g.position.x === 0 && g.visible) return;
    progress.current = Math.min(1, progress.current + delta / PLUG_IN);
    const p = progress.current;
    mesh.geometry.setDrawRange(0, Math.floor(SEGMENTS * Math.min(1, p / 0.72)) * RADIAL * 6);
    const k = Math.max(0, (p - 0.68) / 0.32);
    const e = 1 - Math.pow(1 - k, 3);
    g.visible = p >= 0.68;
    g.position.x = p >= 1 ? 0 : dir * (1 - e) * 0.32;
  });
  const { tip, boot, round } = PLUG[port.type];
  const tipX = x + dir * (tip[0] / 2 - INSET);
  const bootX = x + dir * (tip[0] - INSET + boot[0] / 2);
  const bandX = x + dir * (tip[0] - INSET + boot[0] - 0.03);
  const startBoot = spot.end!;
  const exit = spot.exit!;
  // USB-C plugs are rounded at both ends; the others are square-shouldered.
  const usbc = port.type === "usbc";
  const startSize: V3 = [Math.abs(exit[0]) ? 0.22 : 0.12, Math.abs(exit[1]) ? 0.22 : 0.08, Math.abs(exit[2]) ? 0.22 : 0.12];
  return (
    <group>
      <mesh ref={tube} geometry={geo}>
        {braided ? (
          <meshStandardMaterial map={braid} roughness={0.75} metalness={0.05} />
        ) : (
          <meshStandardMaterial color={color} roughness={0.5} metalness={0.05} />
        )}
      </mesh>
      {/* Device end: a small molded boot leaving the socket */}
      <RoundedBox
        args={startSize}
        radius={Math.min(...startSize) * (usbc ? 0.45 : 0.2)}
        smoothness={2}
        position={[startBoot[0] + exit[0] * 0.1, startBoot[1] + exit[1] * 0.1, startBoot[2] + exit[2] * 0.1]}
      >
        <meshStandardMaterial color={color} roughness={0.5} />
      </RoundedBox>
      {/* Laptop end: metal tip in the port, molded boot, and a color band that matches the port map */}
      <group ref={plug} visible={reducedMotion}>
        {round ? (
          <>
            <mesh position={[tipX, y, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[tip[1] / 2, tip[1] / 2, tip[0], 16]} />
              <meshStandardMaterial {...MAT.steel} />
            </mesh>
            <mesh position={[bootX, y, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[boot[1] / 2, boot[1] / 2, boot[0], 20]} />
              <meshStandardMaterial color={color} roughness={0.45} />
            </mesh>
            <mesh position={[bandX, y, z]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[boot[1] / 2 + 0.006, boot[1] / 2 + 0.006, 0.03, 20]} />
              <meshBasicMaterial color={PORT_COLOR[port.type]} toneMapped={false} />
            </mesh>
          </>
        ) : (
          <>
            {usbc ? (
              // The USB-C shell: a flat oval, same either way up.
              <RoundedBox args={tip} radius={tip[1] * 0.48} smoothness={3} position={[tipX, y, z]}>
                <meshStandardMaterial {...MAT.steel} />
              </RoundedBox>
            ) : (
              <mesh position={[tipX, y, z]}>
                <boxGeometry args={tip} />
                {port.type === "ethernet" ? (
                  <meshPhysicalMaterial color="#DCE6EE" transmission={0.6} roughness={0.15} thickness={0.1} />
                ) : (
                  <meshStandardMaterial {...MAT.steel} />
                )}
              </mesh>
            )}
            <RoundedBox args={boot} radius={Math.min(boot[1], boot[2]) * (usbc ? 0.45 : 0.3)} smoothness={3} position={[bootX, y, z]}>
              {braided ? <meshStandardMaterial color={color} roughness={0.4} metalness={0.1} /> : <meshStandardMaterial color={color} roughness={0.45} />}
            </RoundedBox>
            <mesh position={[bandX, y, z]}>
              <boxGeometry args={[0.03, boot[1] + 0.008, boot[2] + 0.008]} />
              <meshBasicMaterial color={PORT_COLOR[port.type]} toneMapped={false} />
            </mesh>
          </>
        )}
      </group>
    </group>
  );
}

function WirelessLink({ from, to, color, reducedMotion }: { from: V3 | number[]; to: V3 | number[]; color: string; reducedMotion: boolean }) {
  const curve = useMemo(() => {
    const a = new THREE.Vector3(from[0], from[1], from[2]);
    const b = new THREE.Vector3(to[0], to[1], to[2]);
    const mid = a.clone().lerp(b, 0.5);
    mid.y += 1.4 + a.distanceTo(b) * 0.08;
    return new THREE.QuadraticBezierCurve3(a, mid, b);
  }, [from, to]);
  const dots = useRef<(THREE.Mesh | null)[]>([]);
  const N = 9;
  useFrame(({ clock }) => {
    dots.current.forEach((m, i) => {
      if (!m) return;
      const t = reducedMotion ? i / (N - 1) : (clock.getElapsedTime() * 0.35 + i / N) % 1;
      m.position.copy(curve.getPoint(t));
      const s = reducedMotion ? 1 : Math.sin(t * Math.PI);
      m.scale.setScalar(0.4 + 0.8 * s);
    });
  });
  return (
    <group>
      {Array.from({ length: N }, (_, i) => (
        <mesh key={i} ref={(el) => void (dots.current[i] = el)}>
          <sphereGeometry args={[0.055, 12, 12]} />
          <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Gear. Each piece lifts when picked and lights up once it's connected.
 * ------------------------------------------------------------------------- */

interface GearProps {
  id: string;
  spot: Spot;
  selected: boolean;
  hovered: boolean;
  connected: boolean;
  reducedMotion: boolean;
  /** Ring colors under the gear: picked, and under the pointer. */
  tones: { ring: string; hover: string };
  onClick: () => void;
  onHover: (over: boolean) => void;
}

function Pickable({
  spot,
  selected,
  hovered,
  reducedMotion,
  tones,
  onClick,
  onHover,
  hit,
  hitAt = [0, 0.5, 0],
  ring,
  lift = true,
  children,
}: Omit<GearProps, "id" | "connected"> & { hit: V3; hitAt?: V3; /** Ring radius, when the tap target isn't a good guide to it. */ ring?: number; lift?: boolean; children: React.ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  useFrame(({ clock }) => {
    const g = ref.current;
    if (!g) return;
    // Picked gear lifts and bobs; gear under the pointer rises a touch.
    const target = !lift ? 0 : selected ? 0.22 + (reducedMotion ? 0 : Math.sin(clock.getElapsedTime() * 3) * 0.03) : hovered ? 0.07 : 0;
    if (reducedMotion) g.position.y = target;
    else g.position.y += (target - g.position.y) * 0.18;
  });
  const r = ring ?? Math.max(hit[0], hit[2]) * 0.55;
  return (
    <group position={spot.pos}>
      {(selected || hovered) && (
        <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[r, r + (selected ? 0.06 : 0.04), 48]} />
          <meshBasicMaterial color={selected ? tones.ring : tones.hover} transparent opacity={selected ? 0.85 : 0.35} toneMapped={false} />
        </mesh>
      )}
      <group
        ref={ref}
        onClick={(e: ThreeEvent<MouseEvent>) => {
          if (e.delta > 6) return;
          e.stopPropagation();
          onClick();
        }}
        onPointerOver={(e: ThreeEvent<PointerEvent>) => {
          e.stopPropagation();
          onHover(true);
        }}
        onPointerOut={() => onHover(false)}
      >
        {children}
        <mesh position={hitAt}>
          <boxGeometry args={hit} />
          <meshBasicMaterial transparent opacity={0} depthWrite={false} />
        </mesh>
      </group>
    </group>
  );
}

function Monitor({
  spot,
  set,
  connections,
  brand,
  palette,
  ...rest
}: GearProps & { set: BenchViewProps["set"]; connections: BenchViewProps["connections"]; brand: SceneBrand; palette: ScenePalette }) {
  const on = rest.connected;
  return (
    // The tap target hugs the panel and the neck of the stand. A box as deep
    // as the stand's base (and as tall as the webcam) took taps meant for the
    // charger beside it and the webcam on top; the base is solid, so it still
    // takes taps of its own. `ring` keeps the selection ring the size it was.
    <Pickable spot={spot} {...rest} hit={[5.5, 4.05, 0.3]} hitAt={[0, 2.075, -0.08]} ring={3.1} lift={false}>
      {/* Stand */}
      <RoundedBox args={[1.8, 0.06, 1.3]} radius={0.03} position={[0, 0.03, 0.05]}>
        <meshStandardMaterial {...MAT.darkMetal} />
      </RoundedBox>
      <RoundedBox args={[0.32, 1.55, 0.12]} radius={0.04} position={[0, 0.82, -0.22]}>
        <meshStandardMaterial {...MAT.darkMetal} />
      </RoundedBox>
      {/* Panel: 24", 16:9 */}
      <RoundedBox args={[5.4, 3.12, 0.1]} radius={0.04} position={[0, 2.6, -0.05]}>
        <meshStandardMaterial {...MAT.blackPlastic} />
      </RoundedBox>
      <RoundedBox args={[3.2, 2.0, 0.12]} radius={0.1} position={[0, 2.55, -0.14]}>
        <meshStandardMaterial {...MAT.blackPlastic} />
      </RoundedBox>
      <mesh position={[0, 2.64, 0.002]}>
        <planeGeometry args={[5.3, 2.98]} />
        <MonitorScreen on={on} set={set} connections={connections} brand={brand} palette={palette} />
      </mesh>
      {/* Power light: amber on standby, white with a signal */}
      <mesh position={[2.45, 1.08, 0.002]}>
        <planeGeometry args={[0.06, 0.025]} />
        <meshBasicMaterial color={on ? "#FFFFFF" : "#F5A524"} toneMapped={false} />
      </mesh>
      {/* Port strip on the back: USB-C, DisplayPort, HDMI and power */}
      <MonitorPorts />
    </Pickable>
  );
}

function Keyboard({ spot, brand, ...rest }: GearProps & { brand: SceneBrand }) {
  const keys = useMemo(() => {
    const out: { p: V3; s: V3 }[] = [];
    for (let r = 0; r < 5; r++) for (let c = 0; c < 15; c++) out.push({ p: [-1.95 + c * 0.278, 0.15, -0.42 + r * 0.21], s: [0.24, 0.07, 0.18] });
    return out;
  }, []);
  return (
    <Pickable spot={spot} {...rest} hit={[4.4, 0.6, 1.4]} hitAt={[0, 0.2, 0]}>
      <group rotation={[0.05, 0, 0]}>
        <RoundedBox args={[4.4, 0.12, 1.35]} radius={0.05} position={[0, 0.06, 0]}>
          <meshStandardMaterial {...MAT.blackPlastic} />
        </RoundedBox>
        <InstancedBoxes boxes={keys}>
          <meshStandardMaterial
            color="#2B2D31"
            roughness={0.55}
            emissive={rest.connected ? brand.primary : "#000000"}
            emissiveIntensity={rest.connected ? 0.1 : 0}
          />
        </InstancedBoxes>
      </group>
    </Pickable>
  );
}

function HeadphoneStand({ spot, boom, brand, ...rest }: GearProps & { boom: boolean; brand: SceneBrand }) {
  return (
    <Pickable spot={spot} {...rest} hit={[1.8, 2.6, 1.0]} hitAt={[0, 1.4, 0]}>
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.55, 0.6, 0.08, 32]} />
        <meshStandardMaterial {...MAT.darkMetal} />
      </mesh>
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.06, 0.06, 2.1, 12]} />
        <meshStandardMaterial {...MAT.darkMetal} />
      </mesh>
      {/* Headband over the top of the stand, ear cups hanging either side */}
      <mesh position={[0, 1.6, 0]}>
        <torusGeometry args={[0.62, 0.07, 12, 40, Math.PI]} />
        <meshStandardMaterial {...MAT.blackPlastic} />
      </mesh>
      {[-0.62, 0.62].map((x) => (
        <group key={x} position={[x, 1.32, 0]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.34, 0.34, 0.22, 32]} />
            <meshStandardMaterial {...MAT.blackPlastic} />
          </mesh>
          <mesh position={[x > 0 ? 0.115 : -0.115, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.22, 0.22, 0.01, 32]} />
            <meshStandardMaterial
              color={rest.connected ? brand.primary : "#2C2E33"}
              emissive={rest.connected ? brand.primary : "#000000"}
              emissiveIntensity={rest.connected ? 0.5 : 0}
              metalness={0.4}
              roughness={0.4}
            />
          </mesh>
        </group>
      ))}
      {boom && (
        <mesh position={[-0.85, 1.1, 0.35]} rotation={[0.9, 0, -0.3]}>
          <cylinderGeometry args={[0.025, 0.025, 0.8, 8]} />
          <meshStandardMaterial {...MAT.blackPlastic} />
        </mesh>
      )}
    </Pickable>
  );
}

function Printer({ spot, ...rest }: GearProps) {
  const sheet = useRef<THREE.Mesh>(null);
  const t = useRef(0);
  useEffect(() => {
    t.current = 0;
  }, [rest.connected]);
  useFrame((_, delta) => {
    if (!sheet.current) return;
    if (rest.connected) t.current = Math.min(1, t.current + delta / (rest.reducedMotion ? 0.01 : 1.6));
    sheet.current.position.z = 0.4 + t.current * 0.75;
    sheet.current.visible = rest.connected;
  });
  return (
    <Pickable spot={spot} {...rest} hit={[3.1, 1.5, 2.5]} hitAt={[0, 0.7, 0]}>
      <RoundedBox args={[3.0, 1.25, 2.4]} radius={0.12} position={[0, 0.625, 0]}>
        <meshStandardMaterial {...MAT.whitePlastic} />
      </RoundedBox>
      {/* Scanner lid and control panel */}
      <RoundedBox args={[2.9, 0.06, 2.3]} radius={0.03} position={[0, 1.27, 0]}>
        <meshStandardMaterial color="#2A2B2F" roughness={0.4} />
      </RoundedBox>
      <mesh position={[0.9, 1.31, 0.85]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.7, 0.3]} />
        <meshBasicMaterial color={rest.connected ? "#7FB7FF" : "#0B0C0E"} toneMapped={false} />
      </mesh>
      {/* Output slot and tray */}
      <mesh position={[0, 0.55, 1.205]}>
        <planeGeometry args={[2.2, 0.08]} />
        <meshStandardMaterial color="#111" />
      </mesh>
      <mesh position={[0, 0.35, 1.45]} rotation={[-0.12, 0, 0]}>
        <boxGeometry args={[2.0, 0.03, 0.6]} />
        <meshStandardMaterial color="#D9D8D3" roughness={0.5} />
      </mesh>
      <mesh ref={sheet} position={[0, 0.55, 0.4]} rotation={[-Math.PI / 2 + 0.1, 0, 0]} visible={false}>
        <planeGeometry args={[1.9, 1.6]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      {/* USB-B socket on the left side */}
      <mesh position={[-1.505, 0.35, -0.5]}>
        <boxGeometry args={[0.01, 0.12, 0.12]} />
        <meshStandardMaterial color="#070708" />
      </mesh>
    </Pickable>
  );
}

function FlashDrive({ spot, port, brand, ...rest }: GearProps & { port?: Port; brand: SceneBrand }) {
  const ref = useRef<THREE.Group>(null);
  const goal = useMemo(() => {
    if (!port) return new THREE.Vector3(spot.pos[0], 0.06, spot.pos[2]);
    const [x, y, z] = portWorld(port);
    return new THREE.Vector3(x + 0.3, y, z);
  }, [port, spot]);
  useFrame(() => {
    if (!ref.current) return;
    if (rest.reducedMotion) ref.current.position.copy(goal);
    else ref.current.position.lerp(goal, 0.14);
  });
  return (
    <group ref={ref} position={[spot.pos[0], 0.06, spot.pos[2]]}>
      <Pickable spot={{ ...spot, pos: [0, 0, 0] }} {...rest} hit={[1.0, 0.5, 0.7]} hitAt={[0, 0.1, 0]} lift={!port}>
        {/* Body, then the metal USB-A plug pointing at the laptop */}
        <RoundedBox args={[0.5, 0.09, 0.19]} radius={0.03} position={[0.04, 0, 0]}>
          <meshStandardMaterial color={brand.primary} roughness={0.35} metalness={0.3} />
        </RoundedBox>
        <mesh position={[-0.28, 0, 0]}>
          <boxGeometry args={[0.15, 0.055, 0.15]} />
          <meshStandardMaterial {...MAT.steel} />
        </mesh>
        <mesh position={[0.26, 0.047, 0]}>
          <boxGeometry args={[0.03, 0.002, 0.03]} />
          <meshBasicMaterial color={rest.connected ? "#7FB7FF" : "#333"} toneMapped={false} />
        </mesh>
      </Pickable>
    </group>
  );
}

/** Flat port outlines for the back of the monitor, drawn once. */
function useMonitorPortShapes() {
  const shapes = useMemo(() => {
    const rr = (w: number, h: number, r: number) => {
      const sh = new THREE.Shape();
      sh.moveTo(-w / 2 + r, -h / 2);
      sh.lineTo(w / 2 - r, -h / 2);
      sh.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r);
      sh.lineTo(w / 2, h / 2 - r);
      sh.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2);
      sh.lineTo(-w / 2 + r, h / 2);
      sh.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r);
      sh.lineTo(-w / 2, -h / 2 + r);
      sh.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2);
      return sh;
    };
    // HDMI: wide, bottom corners cut off.
    const hdmi = new THREE.Shape();
    hdmi.moveTo(-0.08, 0.025);
    hdmi.lineTo(0.08, 0.025);
    hdmi.lineTo(0.08, -0.004);
    hdmi.lineTo(0.064, -0.025);
    hdmi.lineTo(-0.064, -0.025);
    hdmi.lineTo(-0.08, -0.004);
    hdmi.closePath();
    // DisplayPort: one bottom corner cut off.
    const dp = new THREE.Shape();
    dp.moveTo(-0.07, 0.026);
    dp.lineTo(0.07, 0.026);
    dp.lineTo(0.07, -0.026);
    dp.lineTo(-0.05, -0.026);
    dp.lineTo(-0.07, -0.006);
    dp.closePath();
    return {
      hdmi: new THREE.ShapeGeometry(hdmi),
      dp: new THREE.ShapeGeometry(dp),
      usbc: new THREE.ShapeGeometry(rr(0.1, 0.034, 0.016), 8),
      power: new THREE.ShapeGeometry(rr(0.17, 0.11, 0.025), 6),
    };
  }, []);
  useEffect(
    () => () => {
      for (const g of Object.values(shapes)) g.dispose();
    },
    [shapes]
  );
  return shapes;
}

function MonitorPorts() {
  const g = useMonitorPortShapes();
  const hole = <meshStandardMaterial color="#050506" roughness={0.9} side={THREE.DoubleSide} />;
  // Facing the back of the monitor (-z), on a recessed plate below the panel housing.
  return (
    <group position={[0, 1.72, -0.212]} rotation={[0, Math.PI, 0]}>
      <RoundedBox args={[1.3, 0.2, 0.02]} radius={0.01} smoothness={2} position={[-1.12, 0, -0.012]}>
        <meshStandardMaterial color="#1E1F23" roughness={0.6} />
      </RoundedBox>
      {/* Mirrored by the turn, so x runs right to left as seen from behind. */}
      <mesh geometry={g.usbc} position={[-0.72, 0, 0.001]}>
        {hole}
      </mesh>
      <mesh geometry={g.dp} position={[-0.95, 0, 0.001]}>
        {hole}
      </mesh>
      <mesh geometry={g.hdmi} position={[-1.2, 0, 0.001]}>
        {hole}
      </mesh>
      <mesh geometry={g.power} position={[-1.56, 0, 0.001]}>
        {hole}
      </mesh>
      {/* The three pins of the power inlet */}
      {[-0.045, 0, 0.045].map((px) => (
        <mesh key={px} position={[-1.56 + px, px === 0 ? 0.015 : -0.012, 0.004]}>
          <boxGeometry args={[0.014, 0.03, 0.008]} />
          <meshStandardMaterial {...MAT.steel} />
        </mesh>
      ))}
    </group>
  );
}

function Charger({ spot, palette, ...rest }: GearProps & { palette: ScenePalette }) {
  const cord = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(
      [
        new THREE.Vector3(0, 0.11, -0.36),
        new THREE.Vector3(0.1, FLOOR, -0.8),
        new THREE.Vector3(-0.3, FLOOR, -1.6),
        new THREE.Vector3(-0.2, FLOOR, -2.3),
        new THREE.Vector3(-0.2, -0.12, -2.46),
        new THREE.Vector3(-0.2, -0.6, -2.48),
      ],
      false,
      "centripetal"
    );
    return new THREE.TubeGeometry(curve, 60, 0.035, 8, false);
  }, []);
  useEffect(() => () => cord.dispose(), [cord]);
  return (
    <Pickable spot={spot} {...rest} hit={[1.2, 0.6, 1.0]} hitAt={[0, 0.2, 0]}>
      {/* A USB-C power brick: two shells with a seam, the USB-C port out the front, the wall cord out the back */}
      <RoundedBox args={[0.85, 0.11, 0.56]} radius={0.05} smoothness={3} position={[0, 0.165, 0]}>
        <meshStandardMaterial {...MAT.whitePlastic} />
      </RoundedBox>
      <RoundedBox args={[0.85, 0.11, 0.56]} radius={0.05} smoothness={3} position={[0, 0.055, 0]}>
        <meshStandardMaterial {...MAT.whitePlastic} roughness={0.55} />
      </RoundedBox>
      <mesh position={[0, 0.11, 0]}>
        <boxGeometry args={[0.83, 0.006, 0.54]} />
        <meshStandardMaterial color="#B9B8B3" roughness={0.6} />
      </mesh>
      {/* Embossed mark on top */}
      <mesh position={[0, 0.222, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.07, 0.09, 32]} />
        <meshStandardMaterial color="#D8D7D2" roughness={0.35} />
      </mesh>
      {/* USB-C socket: a rounded slot with its tongue */}
      <RoundedBox args={[0.14, 0.05, 0.02]} radius={0.022} smoothness={3} position={[0, 0.11, 0.276]}>
        <meshStandardMaterial color="#070708" roughness={0.9} />
      </RoundedBox>
      <mesh position={[0, 0.11, 0.284]}>
        <boxGeometry args={[0.085, 0.012, 0.004]} />
        <meshStandardMaterial color="#2A2B2F" />
      </mesh>
      <mesh position={[0.3, 0.11, 0.281]}>
        <circleGeometry args={[0.012, 12]} />
        <meshBasicMaterial color={rest.connected ? palette.ok : "#2A2B2F"} toneMapped={false} />
      </mesh>
      {/* Strain relief where the wall cord leaves */}
      <mesh position={[0, 0.11, -0.32]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.045, 0.055, 0.12, 14]} />
        <meshStandardMaterial {...MAT.whitePlastic} />
      </mesh>
      <mesh geometry={cord}>
        <meshStandardMaterial {...MAT.whitePlastic} />
      </mesh>
    </Pickable>
  );
}

/** Slots across the router's top, one instanced mesh. */
function RouterVents() {
  const ref = useRef<THREE.InstancedMesh>(null);
  const slots = useMemo(() => {
    const out: [number, number][] = [];
    for (let r = 0; r < 3; r++) for (let c = 0; c < 16; c++) out.push([-0.84 + c * 0.112, -0.42 + r * 0.14]);
    return out;
  }, []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const o = new THREE.Object3D();
    slots.forEach(([x, z], i) => {
      o.position.set(x, 0, z);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  }, [slots]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, slots.length]} position={[0, 0.348, 0]}>
      <boxGeometry args={[0.07, 0.006, 0.1]} />
      <meshStandardMaterial color="#060607" roughness={0.9} />
    </instancedMesh>
  );
}

function Router({ spot, palette, ...rest }: GearProps & { palette: ScenePalette }) {
  const leds = useRef<(THREE.MeshBasicMaterial | null)[]>([]);
  useFrame(({ clock }) => {
    leds.current.forEach((m, i) => {
      if (!m) return;
      const blink = rest.reducedMotion ? 1 : Math.sin(clock.getElapsedTime() * (6 + i * 1.7)) > -0.2 ? 1 : 0.25;
      // Power is steady; the rest flicker with traffic. The LAN link light only blinks once cabled.
      m.opacity = i === 0 ? 1 : i === 4 && !rest.connected ? 1 : blink;
    });
  });
  return (
    <Pickable spot={spot} {...rest} hit={[2.4, 1.8, 1.6]} hitAt={[0, 0.6, 0]} lift={false}>
      {/* Matte body with a gloss top panel and four feet */}
      <RoundedBox args={[2.2, 0.3, 1.4]} radius={0.07} smoothness={3} position={[0, 0.19, 0]}>
        <meshStandardMaterial {...MAT.blackPlastic} />
      </RoundedBox>
      <RoundedBox args={[2.1, 0.02, 1.3]} radius={0.01} smoothness={2} position={[0, 0.336, 0]}>
        <meshStandardMaterial {...MAT.gloss} />
      </RoundedBox>
      <RouterVents />
      {[-0.9, 0.9].flatMap((x) =>
        [-0.55, 0.55].map((z) => (
          <mesh key={`${x}${z}`} position={[x, 0.02, z]}>
            <cylinderGeometry args={[0.07, 0.08, 0.04, 16]} />
            <meshStandardMaterial color="#0C0C0E" roughness={0.9} />
          </mesh>
        ))
      )}
      {/* Four antennas on hinges along the back */}
      {[-0.9, -0.3, 0.3, 0.9].map((x, i) => (
        <group key={x} position={[x, 0.3, -0.68]} rotation={[-0.08, 0, (i - 1.5) * 0.09]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.055, 0.055, 0.12, 16]} />
            <meshStandardMaterial {...MAT.blackPlastic} />
          </mesh>
          <RoundedBox args={[0.13, 1.25, 0.05]} radius={0.024} smoothness={3} position={[0, 0.66, 0]}>
            <meshStandardMaterial {...MAT.gloss} />
          </RoundedBox>
        </group>
      ))}
      {/* Front: status lights (power, internet, 2.4 GHz, 5 GHz), then WAN and three LAN ports */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[-0.88 + i * 0.16, 0.24, 0.701]}>
          <planeGeometry args={[0.06, 0.028]} />
          <meshBasicMaterial ref={(el) => void (leds.current[i] = el)} color={palette.ok} transparent toneMapped={false} />
        </mesh>
      ))}
      {[-0.15, 0.2, 0.5, 0.8].map((x, i) => {
        const wan = i === 0;
        const linked = (i === 2 && rest.connected) || wan;
        return (
          <group key={x} position={[x, 0.15, 0.701]}>
            {/* Port opening with its latch notch */}
            <mesh>
              <planeGeometry args={[0.2, 0.15]} />
              <meshStandardMaterial color="#060607" roughness={0.9} />
            </mesh>
            <mesh position={[0, -0.085, 0]}>
              <planeGeometry args={[0.08, 0.025]} />
              <meshStandardMaterial color="#060607" roughness={0.9} />
            </mesh>
            {wan && (
              // The WAN port is ringed so it stands apart from the LAN ports.
              <mesh position={[0, 0, -0.001]}>
                <planeGeometry args={[0.24, 0.19]} />
                <meshStandardMaterial color="#3A3D42" metalness={0.6} roughness={0.4} />
              </mesh>
            )}
            {/* Link light, lit when something is cabled in */}
            <mesh position={[0.065, 0.1, 0.001]}>
              <planeGeometry args={[0.035, 0.018]} />
              {i === 2 ? (
                <meshBasicMaterial
                  ref={(el) => void (leds.current[4] = el)}
                  color={linked ? "#F5A524" : "#1A1B1E"}
                  transparent
                  toneMapped={false}
                />
              ) : (
                <meshBasicMaterial color={linked ? "#F5A524" : "#1A1B1E"} toneMapped={false} />
              )}
            </mesh>
          </group>
        );
      })}
    </Pickable>
  );
}

function Webcam({ spot, palette, ...rest }: GearProps & { palette: ScenePalette }) {
  // The monitor's top edge runs along this group's x axis at y = 0, with the
  // panel's front face at z = 0 and its back at z = -0.1. The clip hugs it.
  return (
    <Pickable spot={spot} {...rest} hit={[1.2, 0.8, 0.6]} hitAt={[0, 0.05, -0.05]} lift={false}>
      {/* Hinge block resting on the top edge */}
      <RoundedBox args={[0.34, 0.045, 0.16]} radius={0.015} smoothness={2} position={[0, 0.035, -0.05]}>
        <meshStandardMaterial {...MAT.blackPlastic} />
      </RoundedBox>
      {/* Front lip over the bezel, with a rubber pad */}
      <mesh position={[0, -0.03, 0.016]}>
        <boxGeometry args={[0.3, 0.11, 0.022]} />
        <meshStandardMaterial color="#141416" roughness={0.9} />
      </mesh>
      {/* Rear leg folded down against the back of the panel, with a foot */}
      <group position={[0, 0.03, -0.118]} rotation={[-0.06, 0, 0]}>
        <mesh position={[0, -0.26, 0]}>
          <boxGeometry args={[0.28, 0.54, 0.026]} />
          <meshStandardMaterial {...MAT.blackPlastic} />
        </mesh>
        <mesh position={[0, -0.52, 0.012]}>
          <boxGeometry args={[0.28, 0.04, 0.03]} />
          <meshStandardMaterial color="#141416" roughness={0.9} />
        </mesh>
      </group>
      {/* Camera body on its pivot */}
      <mesh position={[0, 0.075, -0.03]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.035, 0.035, 0.2, 14]} />
        <meshStandardMaterial {...MAT.darkMetal} />
      </mesh>
      <RoundedBox args={[0.95, 0.27, 0.27]} radius={0.12} smoothness={4} position={[0, 0.22, -0.03]}>
        <meshStandardMaterial {...MAT.blackPlastic} />
      </RoundedBox>
      {/* Lens: bezel ring, glass, and the dark iris behind it */}
      <mesh position={[0, 0.22, 0.096]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.105, 0.105, 0.04, 32]} />
        <meshStandardMaterial {...MAT.darkMetal} />
      </mesh>
      <mesh position={[0, 0.22, 0.117]}>
        <ringGeometry args={[0.045, 0.085, 32]} />
        <meshStandardMaterial color="#202634" metalness={0.6} roughness={0.25} />
      </mesh>
      <mesh position={[0, 0.22, 0.118]}>
        <circleGeometry args={[0.045, 24]} />
        <meshPhysicalMaterial color="#05070D" metalness={0.2} roughness={0.04} clearcoat={1} />
      </mesh>
      <mesh position={[0.018, 0.238, 0.119]}>
        <circleGeometry args={[0.012, 10]} />
        <meshBasicMaterial color="#9FB4D8" transparent opacity={0.5} />
      </mesh>
      {/* Mic holes either side, and the light that shows it's on */}
      {[-0.32, 0.32].map((x) => (
        <mesh key={x} position={[x, 0.22, 0.107]}>
          <circleGeometry args={[0.012, 10]} />
          <meshBasicMaterial color="#050506" />
        </mesh>
      ))}
      <mesh position={[0.2, 0.22, 0.107]}>
        <circleGeometry args={[0.016, 12]} />
        <meshBasicMaterial color={rest.connected ? glow(palette.ok, 1.6) : "#222"} toneMapped={false} />
      </mesh>
    </Pickable>
  );
}

/** The boom arm's joints, in the mic's own space: clamped to the desk's left edge, folded low and forward. */
const ARM = {
  riser: [-1.85, 0.8, 0] as V3,
  elbow: [-1.72, 2.2, 0.6] as V3,
  end: [-0.32, 2.35, 0] as V3,
  mount: 1.55,
};

function Mic({ spot, brand, ...rest }: GearProps & { brand: SceneBrand }) {
  // Hung from a boom arm, it doesn't lift when picked (it would leave the arm):
  // the ring on the desk under it and its label show it's picked.
  return (
    <Pickable spot={spot} {...rest} hit={[1.1, 1.9, 1.0]} hitAt={[0, 1.4, 0]} ring={0.55} lift={false}>
      {/* Clamp over the desk's edge */}
      <mesh position={[-1.85, 0.05, 0]}>
        <boxGeometry args={[0.5, 0.1, 0.55]} />
        <meshStandardMaterial {...MAT.darkMetal} />
      </mesh>
      <mesh position={[-2.12, -0.22, 0]}>
        <boxGeometry args={[0.12, 0.75, 0.55]} />
        <meshStandardMaterial {...MAT.darkMetal} />
      </mesh>
      <mesh position={[-1.92, -0.56, 0]}>
        <boxGeometry args={[0.45, 0.08, 0.55]} />
        <meshStandardMaterial {...MAT.darkMetal} />
      </mesh>
      {/* Riser, two arms with a spring, and the yoke down to the shock mount */}
      <Rod a={[-1.85, 0.1, 0]} b={ARM.riser} r={0.07}>
        <meshStandardMaterial {...MAT.blackPlastic} />
      </Rod>
      <Rod a={ARM.riser} b={ARM.elbow} r={0.055}>
        <meshStandardMaterial {...MAT.blackPlastic} />
      </Rod>
      <Rod a={[-1.75, 1.0, 0.05]} b={[-1.64, 1.95, 0.55]} r={0.022}>
        <meshStandardMaterial {...MAT.steel} />
      </Rod>
      <mesh position={ARM.elbow}>
        <sphereGeometry args={[0.09, 12, 10]} />
        <meshStandardMaterial {...MAT.blackPlastic} />
      </mesh>
      <Rod a={ARM.elbow} b={ARM.end} r={0.045}>
        <meshStandardMaterial {...MAT.blackPlastic} />
      </Rod>
      <Rod a={ARM.end} b={[-0.34, ARM.mount, 0]} r={0.035}>
        <meshStandardMaterial {...MAT.blackPlastic} />
      </Rod>
      <mesh position={[0, ARM.mount, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.34, 0.03, 8, 32]} />
        <meshStandardMaterial {...MAT.blackPlastic} />
      </mesh>
      {/* The mic: body, grille, and a ring that glows when it's live */}
      <mesh position={[0, 1.35, 0]}>
        <capsuleGeometry args={[0.24, 0.85, 8, 24]} />
        <meshStandardMaterial {...MAT.blackPlastic} />
      </mesh>
      <mesh position={[0, 1.65, 0]}>
        <sphereGeometry args={[0.25, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial {...MAT.steel} roughness={0.5} />
      </mesh>
      <mesh position={[0, 1.22, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.245, 0.018, 8, 32]} />
        <meshBasicMaterial color={rest.connected ? brand.primary : "#2A2B2F"} toneMapped={false} />
      </mesh>
    </Pickable>
  );
}

function Controller({ spot, brand, ...rest }: GearProps & { brand: SceneBrand }) {
  return (
    <Pickable spot={spot} {...rest} hit={[1.7, 0.6, 1.2]} hitAt={[0, 0.2, 0]}>
      <RoundedBox args={[1.2, 0.2, 0.62]} radius={0.09} position={[0, 0.12, 0]}>
        <meshStandardMaterial color="#EDEDEB" roughness={0.45} />
      </RoundedBox>
      {/* Grips */}
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 0.1, 0.22]} rotation={[0.25, 0, x < 0 ? 0.35 : -0.35]}>
          <capsuleGeometry args={[0.17, 0.3, 6, 16]} />
          <meshStandardMaterial color="#EDEDEB" roughness={0.45} />
        </mesh>
      ))}
      {/* Sticks and buttons */}
      {[-0.22, 0.22].map((x) => (
        <mesh key={x} position={[x, 0.25, 0.1]}>
          <cylinderGeometry args={[0.07, 0.07, 0.06, 16]} />
          <meshStandardMaterial color="#1B1C1F" roughness={0.6} />
        </mesh>
      ))}
      {[[0.42, -0.06], [0.5, 0.02], [0.34, 0.02], [0.42, 0.1]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.23, z - 0.02]}>
          <cylinderGeometry args={[0.035, 0.035, 0.03, 12]} />
          <meshStandardMaterial color="#1B1C1F" />
        </mesh>
      ))}
      {/* Light bar */}
      <mesh position={[0, 0.225, -0.2]}>
        <boxGeometry args={[0.5, 0.01, 0.05]} />
        <meshBasicMaterial color={rest.connected ? brand.primary : "#3A3B3F"} toneMapped={false} />
      </mesh>
    </Pickable>
  );
}
