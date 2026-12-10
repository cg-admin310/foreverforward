"use client";

// The hardware and the room for the Go Live 3D view, at real sizes in meters
// (the viewers' screens are a little larger than life so they read on a
// phone). A tournament stage: a deck with an LED edge, a video-wall backdrop
// on truss, a streaming desk on a riser with a dual-monitor arm, an ON AIR
// light, two RGB towers (the game rig and the stream PC), a camera on a
// tripod with a tally light, a boom mic with a pop filter, a router on a
// flight case, an access point on a stand, the platform's ingest rack with
// its protocol badge, and an arc of viewers' phones, laptops and a TV.
//
// Everything is low-poly. Static parts share one unit box, cylinder and plane
// and a handful of materials; screens, signs and the backdrop are drawn in
// code on canvases. Nothing downloads.

import { useEffect, useLayoutEffect, useMemo, useRef, useState, type DependencyList } from "react";
import { useFrame } from "@react-three/fiber";
import { RoundedBox } from "@react-three/drei";
import * as THREE from "three";
import { M, OFF, Person, Phone, glow, type V3 } from "../kit";
import type { SceneBrand, ScenePalette } from "../theme";
import { COPY } from "./copy";

/** The riser's top, and the desk top above it. */
export const RISER_Y = 0.12;
export const TOP = 0.88;

/** The riser and the desk on it, in world space. */
export const RISER = { x0: -3.75, x1: 0.62, z0: -1.0, z1: 1.0 } as const;
export const DESK = { x0: -3.0, x1: -0.2, z0: -0.72, z1: 0.06 } as const;

/** A broadcast tally light is red whatever the course color, and so is the ON AIR sign. */
export const TALLY = "#FF3B30";
/** Reactions floating up from the viewers' screens. */
const HEART = "#FF8FCB";

/* ----------------------------------------------------------------------------
 * Shared geometry and materials
 * ------------------------------------------------------------------------- */

const GEO = {
  box: new THREE.BoxGeometry(1, 1, 1),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 14),
  plane: new THREE.PlaneGeometry(1, 1),
  disc: new THREE.CircleGeometry(1, 24),
  ring: new THREE.RingGeometry(0.7, 1, 28),
  torus: new THREE.TorusGeometry(1, 0.1, 6, 28),
  sphere: new THREE.SphereGeometry(1, 12, 8),
};

const std = (p: THREE.MeshStandardMaterialParameters) => new THREE.MeshStandardMaterial(p);
const MAT = {
  black: std({ ...M.blackPlastic }),
  gloss: std({ ...M.gloss }),
  dark: std({ ...M.darkMetal }),
  rack: std({ ...M.rackSteel }),
  alu: std({ ...M.aluminum }),
  steel: std({ ...M.steel }),
  white: std({ ...M.whitePlastic }),
  fabric: std({ color: "#1E2129", roughness: 0.92 }),
  desk: std({ color: "#14161C", roughness: 0.38, metalness: 0.3 }),
  rubber: std({ color: "#0E0F12", roughness: 0.95 }),
  plinth: std({ color: "#1A2031", roughness: 0.6, metalness: 0.15 }),
  case: std({ color: "#16171B", roughness: 0.75, metalness: 0.05 }),
  glass: new THREE.MeshPhysicalMaterial({ color: "#0C0F16", roughness: 0.06, metalness: 0.1, transparent: true, opacity: 0.4, depthWrite: false }),
  mesh: new THREE.MeshStandardMaterial({ color: "#08090C", roughness: 0.9, transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false }),
};

/** A box cut from the shared unit cube. Shared resources are never disposed with the mesh. */
function Bx({ p, s, m, r }: { p: V3; s: V3; m: THREE.Material; r?: V3 }) {
  return <mesh geometry={GEO.box} material={m} position={p} scale={s} rotation={r} dispose={null} />;
}

/** A glowing box: LEDs, light strips, lit keys. */
function GlowBx({ p, s, color, strength = 1.5, r }: { p: V3; s: V3; color: string; strength?: number; r?: V3 }) {
  const c = useMemo(() => glow(color, strength), [color, strength]);
  return (
    <mesh geometry={GEO.box} position={p} scale={s} rotation={r} dispose={null}>
      <meshBasicMaterial color={c} toneMapped={false} />
    </mesh>
  );
}

const UP = new THREE.Vector3(0, 1, 0);

/** A round bar from a to b: tripod legs, stands, poles, arms. */
export function Rod({ a, b, r, m = MAT.dark }: { a: V3; b: V3; r: number; m?: THREE.Material }) {
  const { mid, quat, len } = useMemo(() => {
    const va = new THREE.Vector3(...a);
    const vb = new THREE.Vector3(...b);
    return {
      len: va.distanceTo(vb),
      mid: va.clone().add(vb).multiplyScalar(0.5),
      quat: new THREE.Quaternion().setFromUnitVectors(UP, vb.clone().sub(va).normalize()),
    };
  }, [a, b]);
  return <mesh geometry={GEO.cyl} material={m} position={mid} quaternion={quat} scale={[r, len, r]} dispose={null} />;
}

export function mix(a: string, b: string, t: number): string {
  return `#${new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()}`;
}

/** A CSS color with alpha, from any color three can read. */
function rgba(color: string, a: number): string {
  const n = new THREE.Color(color).getHex();
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}

/** A steady 0..1 number per index, for offsets without randomness. */
export function hash01(i: number): number {
  const x = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/* ----------------------------------------------------------------------------
 * Drawing on canvases
 * ------------------------------------------------------------------------- */

function fontVar(name: string, fallback: string): string {
  if (typeof document === "undefined") return fallback;
  // The course faces are set on a wrapper around the lab, not on the body.
  const host = document.querySelector("[data-stage]") ?? document.body;
  const v = getComputedStyle(host).getPropertyValue(name).trim();
  return v ? `${v}, ${fallback}` : fallback;
}
const displayFace = () => fontVar("--font-ff-display", "Impact, 'Arial Narrow', sans-serif");
const textFace = () => fontVar("--font-public-sans", "system-ui, sans-serif");

/**
 * True once the display and text faces can be drawn into a canvas. A face
 * loads on first use, so this asks for both, then the signs redraw once.
 */
export function useCanvasFonts(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (typeof document === "undefined" || !document.fonts) return;
    let on = true;
    Promise.all([document.fonts.load(`800 48px ${displayFace()}`), document.fonts.load(`700 16px ${textFace()}`)])
      .catch(() => undefined)
      .then(() => {
        if (on) setReady(true);
      });
    return () => {
      on = false;
    };
  }, []);
  return ready;
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, nearest = false): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  if (nearest) {
    t.magFilter = THREE.NearestFilter;
    t.minFilter = THREE.NearestFilter;
    t.generateMipmaps = false;
  }
  return t;
}

/** A texture made once per set of inputs and freed when they change. */
function useCanvas(make: () => THREE.Texture, deps: DependencyList): THREE.Texture {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const tex = useMemo(make, deps);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}

function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** A racing game mid-race: a track bending into a dusk sky, two cars, the HUD. */
function drawGame(ctx: CanvasRenderingContext2D, w: number, h: number, palette: ScenePalette, brand: SceneBrand) {
  const fine = w >= 120;
  const hz = h * 0.42;
  const sky = ctx.createLinearGradient(0, 0, 0, hz);
  sky.addColorStop(0, "#0B1433");
  sky.addColorStop(0.62, "#31489A");
  sky.addColorStop(1, "#F08A5D");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, hz + 1);
  ctx.fillStyle = "#1B2547";
  ctx.beginPath();
  ctx.moveTo(0, hz);
  for (let i = 0; i <= 10; i++) ctx.lineTo((w * i) / 10, hz - h * (0.045 + 0.035 * Math.sin(i * 1.9 + 0.6)));
  ctx.lineTo(w, hz);
  ctx.closePath();
  ctx.fill();
  const grass = ctx.createLinearGradient(0, hz, 0, h);
  grass.addColorStop(0, "#1C4A2E");
  grass.addColorStop(1, "#2E7D45");
  ctx.fillStyle = grass;
  ctx.fillRect(0, hz, w, h - hz);
  // The track bends right toward the horizon.
  const vx = w * 0.62;
  const left = () => {
    ctx.moveTo(w * 0.02, h);
    ctx.quadraticCurveTo(w * 0.3, h * 0.6, vx - w * 0.02, hz);
  };
  const right = () => {
    ctx.moveTo(vx + w * 0.02, hz);
    ctx.quadraticCurveTo(w * 0.84, h * 0.6, w * 0.98, h);
  };
  ctx.fillStyle = "#3B404B";
  ctx.beginPath();
  left();
  ctx.lineTo(vx + w * 0.02, hz);
  ctx.quadraticCurveTo(w * 0.84, h * 0.6, w * 0.98, h);
  ctx.closePath();
  ctx.fill();
  if (fine) {
    // Red and white kerbs, and the dashed center line.
    ctx.lineWidth = w / 70;
    for (const [color, offset] of [["#E2483D", 0], ["#F4F4F4", w / 45]] as const) {
      ctx.strokeStyle = color;
      ctx.setLineDash([w / 45, w / 45]);
      ctx.lineDashOffset = offset;
      ctx.beginPath();
      left();
      ctx.stroke();
      ctx.beginPath();
      right();
      ctx.stroke();
    }
    ctx.strokeStyle = "rgba(255,255,255,0.75)";
    ctx.lineWidth = w / 220;
    ctx.setLineDash([w / 30, w / 26]);
    ctx.lineDashOffset = 0;
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h);
    ctx.quadraticCurveTo(w * 0.57, h * 0.6, vx, hz);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // The car ahead, and the player's car from behind.
  const car = (cx: number, y: number, cw: number, color: string) => {
    const ch = cw * 0.55;
    ctx.fillStyle = "#0B0C10";
    ctx.fillRect(cx - cw * 0.56, y + ch * 0.3, cw * 0.2, ch * 0.62);
    ctx.fillRect(cx + cw * 0.36, y + ch * 0.3, cw * 0.2, ch * 0.62);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(cx - cw * 0.42, y + ch * 0.9);
    ctx.lineTo(cx - cw * 0.3, y + ch * 0.15);
    ctx.lineTo(cx + cw * 0.3, y + ch * 0.15);
    ctx.lineTo(cx + cw * 0.42, y + ch * 0.9);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#15171D";
    ctx.fillRect(cx - cw * 0.5, y - ch * 0.05, cw, ch * 0.16);
    ctx.fillStyle = "#FF4A3D";
    ctx.fillRect(cx - cw * 0.3, y + ch * 0.62, cw * 0.14, ch * 0.1);
    ctx.fillRect(cx + cw * 0.16, y + ch * 0.62, cw * 0.14, ch * 0.1);
  };
  car(w * 0.6, h * 0.53, w * 0.07, palette.signal);
  car(w * 0.47, h * 0.74, w * 0.22, brand.primary);
  if (!fine) return;
  // The HUD: place and lap, a minimap, the speed.
  const text = textFace();
  ctx.fillStyle = "rgba(0,0,0,0.5)";
  rrect(ctx, w * 0.025, h * 0.2, w * 0.11, h * 0.15, h * 0.02);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${Math.round(h * 0.075)}px ${text}`;
  ctx.fillText("P1", w * 0.08, h * 0.255);
  ctx.font = `600 ${Math.round(h * 0.045)}px ${text}`;
  ctx.fillStyle = "rgba(255,255,255,0.75)";
  ctx.fillText("2/3", w * 0.08, h * 0.315);
  ctx.strokeStyle = "rgba(255,255,255,0.7)";
  ctx.lineWidth = Math.max(1, w / 200);
  ctx.beginPath();
  ctx.ellipse(w * 0.085, h * 0.84, w * 0.05, h * 0.075, 0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = brand.primary;
  ctx.beginPath();
  ctx.arc(w * 0.12, h * 0.8, h * 0.018, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = h * 0.02;
  ctx.strokeStyle = "rgba(255,255,255,0.25)";
  ctx.beginPath();
  ctx.arc(w * 0.9, h * 0.85, h * 0.085, Math.PI * 0.8, Math.PI * 2.2);
  ctx.stroke();
  ctx.strokeStyle = palette.signal;
  ctx.beginPath();
  ctx.arc(w * 0.9, h * 0.85, h * 0.085, Math.PI * 0.8, Math.PI * 1.85);
  ctx.stroke();
  ctx.fillStyle = "#FFFFFF";
  ctx.font = `800 ${Math.round(h * 0.06)}px ${text}`;
  ctx.fillText("214", w * 0.9, h * 0.855);
}

/** The streamer's camera in a corner of the picture: headset on, a lit room behind. */
function drawCameraInset(ctx: CanvasRenderingContext2D, w: number, h: number, palette: ScenePalette, brand: SceneBrand) {
  const iw = w * 0.25;
  const ih = iw * 0.5625;
  const x = w - iw - w * 0.025;
  const y = h * 0.045;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, iw, ih);
  ctx.clip();
  const bg = ctx.createLinearGradient(x, y, x, y + ih);
  bg.addColorStop(0, "#2A2148");
  bg.addColorStop(1, "#121726");
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, iw, ih);
  ctx.fillStyle = brand.accent;
  ctx.globalAlpha = 0.45;
  ctx.fillRect(x, y + ih * 0.12, iw, ih * 0.05);
  ctx.globalAlpha = 1;
  const cx = x + iw * 0.5;
  // Shoulders in a hoodie, neck, head, hair.
  ctx.fillStyle = brand.primary;
  ctx.beginPath();
  ctx.ellipse(cx, y + ih * 1.05, iw * 0.34, ih * 0.38, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#6A4230";
  ctx.fillRect(cx - ih * 0.07, y + ih * 0.6, ih * 0.14, ih * 0.12);
  ctx.beginPath();
  ctx.arc(cx, y + ih * 0.48, ih * 0.19, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#14100E";
  ctx.beginPath();
  ctx.arc(cx, y + ih * 0.44, ih * 0.2, Math.PI * 1.05, Math.PI * 1.95);
  ctx.fill();
  // Headset: band, ear cups, a boom toward the mouth.
  ctx.strokeStyle = "#0C0D10";
  ctx.lineWidth = Math.max(1, ih * 0.05);
  ctx.beginPath();
  ctx.arc(cx, y + ih * 0.47, ih * 0.235, Math.PI * 1.08, Math.PI * 1.92);
  ctx.stroke();
  ctx.fillStyle = "#0C0D10";
  ctx.fillRect(cx - ih * 0.27, y + ih * 0.42, ih * 0.08, ih * 0.14);
  ctx.fillRect(cx + ih * 0.19, y + ih * 0.42, ih * 0.08, ih * 0.14);
  ctx.beginPath();
  ctx.moveTo(cx - ih * 0.22, y + ih * 0.54);
  ctx.lineTo(cx - ih * 0.06, y + ih * 0.62);
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = palette.signal;
  ctx.lineWidth = Math.max(1, w / 220);
  ctx.strokeRect(x, y, iw, ih);
}

/** The LIVE chip a player shows over a stream. */
function drawLiveChip(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = TALLY;
  if (w < 120) {
    ctx.fillRect(w * 0.03, h * 0.06, w * 0.1, h * 0.09);
    return;
  }
  rrect(ctx, w * 0.025, h * 0.05, w * 0.11, h * 0.1, h * 0.02);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.font = `800 ${Math.round(h * 0.06)}px ${textFace()}`;
  ctx.fillText(COPY.scene3d.screenLive.toUpperCase(), w * 0.08, h * 0.102);
}

/**
 * The three pictures: the game as the player sees it, the stream as viewers
 * see it (game, camera, the LIVE chip), and the same stream starved of
 * bitrate (drawn tiny and blown up, so it comes out blocky). Plus the chat
 * that runs under the video on a phone.
 */
export function useScreens(palette: ScenePalette, brand: SceneBrand, fontsReady: boolean) {
  const screens = useMemo(() => {
    const game = canvasTexture(512, 288, (ctx) => drawGame(ctx, 512, 288, palette, brand));
    const stream = canvasTexture(512, 288, (ctx) => {
      drawGame(ctx, 512, 288, palette, brand);
      drawCameraInset(ctx, 512, 288, palette, brand);
      drawLiveChip(ctx, 512, 288);
    });
    const blocky = canvasTexture(
      40,
      22,
      (ctx) => {
        drawGame(ctx, 40, 22, palette, brand);
        drawCameraInset(ctx, 40, 22, palette, brand);
        drawLiveChip(ctx, 40, 22);
      },
      true
    );
    const chat = canvasTexture(96, 120, (ctx) => {
      ctx.fillStyle = "#0E1018";
      ctx.fillRect(0, 0, 96, 120);
      const tints = [brand.primary, palette.signal, palette.ok, brand.accent, palette.muted];
      for (let i = 0; i < 5; i++) {
        const y = 10 + i * 21;
        ctx.fillStyle = tints[i % tints.length];
        ctx.beginPath();
        ctx.arc(12, y + 5, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.32)";
        ctx.fillRect(22, y + 1, 40 + ((i * 23) % 30), 4);
        ctx.fillStyle = "rgba(255,255,255,0.16)";
        ctx.fillRect(22, y + 8, 28 + ((i * 17) % 24), 3);
      }
    });
    return { game, stream, blocky, chat };
    // Redrawn once the faces load, so the HUD isn't left in a fallback font.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [palette, brand, fontsReady]);
  useEffect(() => () => Object.values(screens).forEach((t) => t.dispose()), [screens]);
  return screens;
}
export type Screens = ReturnType<typeof useScreens>;

/**
 * The streaming software on the stream PC's second monitor, laid out like
 * OBS: the program preview, Scenes and Sources docks, the mixer's meters, the
 * Go live / End stream control and a status bar with the stream's health.
 */
export function useStudioScreen(palette: ScenePalette, brand: SceneBrand, live: boolean, trouble: boolean, clear: boolean, fontsReady: boolean) {
  return useCanvas(
    () =>
      canvasTexture(640, 360, (ctx) => {
        const text = textFace();
        const dock = "#1B1E27";
        const ink = "#2A2F3C";
        ctx.fillStyle = "#111318";
        ctx.fillRect(0, 0, 640, 360);
        ctx.fillStyle = dock;
        ctx.fillRect(0, 0, 640, 16);
        ["#5A606E", "#5A606E", "#5A606E"].forEach((c, i) => {
          ctx.fillStyle = c;
          ctx.beginPath();
          ctx.arc(10 + i * 12, 8, 3, 0, Math.PI * 2);
          ctx.fill();
        });
        // Program preview
        ctx.save();
        ctx.translate(12, 24);
        if (clear) {
          drawGame(ctx, 400, 225, palette, brand);
          drawCameraInset(ctx, 400, 225, palette, brand);
        } else {
          // Coarse blocks, the way a starved encoder looks.
          const small = document.createElement("canvas");
          small.width = 36;
          small.height = 20;
          const sctx = small.getContext("2d");
          if (sctx) {
            drawGame(sctx, 36, 20, palette, brand);
            drawCameraInset(sctx, 36, 20, palette, brand);
            ctx.imageSmoothingEnabled = false;
            ctx.drawImage(small, 0, 0, 400, 225);
          }
        }
        if (live) drawLiveChip(ctx, 400, 225);
        ctx.restore();
        ctx.strokeStyle = live ? (trouble ? palette.danger : palette.signal) : ink;
        ctx.lineWidth = 2;
        ctx.strokeRect(11, 23, 402, 227);
        // Scenes and Sources docks
        const dockAt = (y: number, rows: string[], pick: number) => {
          ctx.fillStyle = dock;
          ctx.fillRect(424, y, 204, 84);
          ctx.fillStyle = ink;
          ctx.fillRect(424, y, 204, 14);
          ctx.fillStyle = "#6B7180";
          ctx.fillRect(430, y + 5, 40, 4);
          rows.forEach((c, i) => {
            const ry = y + 20 + i * 20;
            if (i === pick) {
              ctx.fillStyle = "rgba(255,255,255,0.08)";
              ctx.fillRect(426, ry - 2, 200, 18);
            }
            ctx.fillStyle = c;
            ctx.fillRect(432, ry + 3, 10, 10);
            ctx.fillStyle = i === pick ? "#C9CEDA" : "#7D8494";
            ctx.fillRect(450, ry + 6, 70 + ((i * 29) % 50), 4);
          });
        };
        dockAt(24, ["#4B5263", "#4B5263", "#4B5263"], 0);
        dockAt(116, [brand.primary, palette.signal, palette.ok], -1);
        // The go-live control
        const btnY = 210;
        ctx.fillStyle = live ? "#3A1B22" : "#253045";
        rrect(ctx, 424, btnY, 204, 40, 5);
        ctx.fill();
        ctx.strokeStyle = live ? TALLY : palette.signal;
        ctx.lineWidth = 2;
        rrect(ctx, 424, btnY, 204, 40, 5);
        ctx.stroke();
        ctx.fillStyle = "#F2F4F8";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `700 17px ${text}`;
        ctx.fillText(live ? COPY.scene3d.end : COPY.scene3d.goLive, 526, btnY + 21);
        // Audio mixer
        ctx.fillStyle = dock;
        ctx.fillRect(12, 258, 616, 78);
        ctx.fillStyle = ink;
        ctx.fillRect(12, 258, 616, 14);
        for (let i = 0; i < 2; i++) {
          const y = 282 + i * 24;
          ctx.fillStyle = i ? palette.ok : palette.signal;
          ctx.fillRect(22, y, 10, 12);
          ctx.fillStyle = "#262B37";
          ctx.fillRect(40, y + 2, 576, 8);
          const level = live ? 0.7 - i * 0.16 : 0.05;
          const g = ctx.createLinearGradient(40, 0, 616, 0);
          g.addColorStop(0, "#3FCB70");
          g.addColorStop(0.7, "#D8D24A");
          g.addColorStop(1, "#E2584A");
          ctx.fillStyle = g;
          ctx.fillRect(40, y + 2, 576 * level, 8);
        }
        // Status bar: health dot, LIVE, and a small bitrate graph.
        ctx.fillStyle = dock;
        ctx.fillRect(0, 342, 640, 18);
        ctx.fillStyle = live ? (trouble ? palette.danger : palette.ok) : "#5A606E";
        ctx.beginPath();
        ctx.arc(14, 351, 5, 0, Math.PI * 2);
        ctx.fill();
        if (live) {
          ctx.fillStyle = "#E8EBF2";
          ctx.textAlign = "left";
          ctx.font = `700 12px ${text}`;
          ctx.fillText(COPY.scene3d.screenLive.toUpperCase(), 26, 352);
        }
        for (let i = 0; i < 14; i++) {
          const v = live ? (trouble ? 0.25 + 0.6 * hash01(i * 3) : 0.7 + 0.25 * hash01(i)) : 0.08;
          ctx.fillStyle = live && trouble && v < 0.45 ? palette.danger : "#7D8494";
          ctx.fillRect(560 + i * 5, 357 - v * 12, 3, v * 12);
        }
      }),
    [palette, brand, live, trouble, clear, fontsReady]
  );
}

/** A plane that shows a texture, bright enough to read as a lit screen. */
export function TexScreen({ w, h, map, dim = 1, position, rotation }: { w: number; h: number; map: THREE.Texture | null; dim?: number; position?: V3; rotation?: V3 }) {
  const color = useMemo(() => new THREE.Color(1.2 * dim, 1.2 * dim, 1.2 * dim), [dim]);
  return (
    <mesh position={position} rotation={rotation} scale={[w, h, 1]} geometry={GEO.plane} dispose={null}>
      {map ? <meshBasicMaterial map={map} color={color} toneMapped={false} /> : <meshStandardMaterial color="#06070A" roughness={0.15} metalness={0.3} />}
    </mesh>
  );
}

/* ----------------------------------------------------------------------------
 * The room: a stage deck with an LED edge and a video-wall backdrop on truss
 * ------------------------------------------------------------------------- */

const DECK = { cx: 0.1, cz: -0.85, w: 9.8, d: 5.6 } as const;
const WALL = { z: -3.4, w: 8.6, h: 2.6, y0: 0.45 } as const;

function drawBanner(ctx: CanvasRenderingContext2D, W: number, H: number, palette: ScenePalette, brand: SceneBrand) {
  const g = ctx.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, mix(palette.bg, "#000000", 0.15));
  g.addColorStop(0.5, mix(palette.raised, brand.primary, 0.16));
  g.addColorStop(1, palette.bg);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const r = ctx.createRadialGradient(W / 2, H * 0.48, 10, W / 2, H * 0.48, W * 0.36);
  r.addColorStop(0, rgba(brand.primary, 0.4));
  r.addColorStop(1, rgba(brand.primary, 0));
  ctx.fillStyle = r;
  ctx.fillRect(0, 0, W, H);
  // Speed stripes on both sides
  for (const side of [0, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = side ? W * 0.74 + i * 34 : W * 0.06 + i * 34;
      ctx.fillStyle = i % 2 ? brand.accent : brand.primary;
      ctx.globalAlpha = 0.16 + i * 0.05;
      ctx.beginPath();
      ctx.moveTo(x, H);
      ctx.lineTo(x + 16, H);
      ctx.lineTo(x + 16 + H * 0.45, 0);
      ctx.lineTo(x + H * 0.45, 0);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  // A tournament bracket on each side
  ctx.strokeStyle = rgba(palette.muted, 0.6);
  ctx.lineWidth = 3;
  for (const s of [1, -1]) {
    const x0 = s > 0 ? W * 0.04 : W * 0.96;
    const col = (i: number) => x0 + s * i * 70;
    const ys = [0.2, 0.38, 0.62, 0.8].map((v) => v * H);
    const ys2 = [0.29, 0.71].map((v) => v * H);
    const box = (x: number, y: number) => {
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.fillRect(s > 0 ? x : x - 54, y - 11, 54, 22);
      ctx.strokeRect(s > 0 ? x : x - 54, y - 11, 54, 22);
    };
    ys.forEach((y) => box(col(0), y));
    ys2.forEach((y) => box(col(1), y));
    box(col(2), H * 0.5);
    ctx.beginPath();
    ys.forEach((y, i) => {
      ctx.moveTo(col(0) + s * 54, y);
      ctx.lineTo(col(0) + s * 62, y);
      ctx.lineTo(col(0) + s * 62, ys2[i >> 1]);
      ctx.lineTo(col(1), ys2[i >> 1]);
    });
    ys2.forEach((y) => {
      ctx.moveTo(col(1) + s * 54, y);
      ctx.lineTo(col(1) + s * 62, y);
      ctx.lineTo(col(1) + s * 62, H * 0.5);
      ctx.lineTo(col(2), H * 0.5);
    });
    ctx.stroke();
  }
  const { title, sub } = COPY.scene3d.banner;
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = palette.text;
  ctx.font = `800 ${Math.round(H * 0.36)}px ${displayFace()}`;
  ctx.fillText(title.toUpperCase(), W / 2, H * 0.58);
  ctx.fillStyle = brand.primary;
  ctx.fillRect(W / 2 - W * 0.1, H * 0.65, W * 0.2, H * 0.025);
  ctx.fillStyle = palette.muted;
  ctx.font = `700 ${Math.round(H * 0.08)}px ${textFace()}`;
  ctx.fillText(sub.toUpperCase(), W / 2, H * 0.8);
  // The LED wall's pixel grid
  ctx.fillStyle = "rgba(0,0,0,0.28)";
  for (let x = 0; x < W; x += 4) ctx.fillRect(x, 0, 1, H);
  for (let y = 0; y < H; y += 4) ctx.fillRect(0, y, W, 1);
}

function useTruss() {
  const base = useMemo(
    () =>
      canvasTexture(128, 128, (ctx) => {
        ctx.clearRect(0, 0, 128, 128);
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 12;
        ctx.strokeRect(6, 6, 116, 116);
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(8, 120);
        ctx.lineTo(120, 8);
        ctx.stroke();
      }),
    []
  );
  const mats = useMemo(() => {
    const make = (rx: number, ry: number) => {
      const t = base.clone();
      t.wrapS = THREE.RepeatWrapping;
      t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(rx, ry);
      t.needsUpdate = true;
      return new THREE.MeshStandardMaterial({ map: t, color: "#AEB4BD", metalness: 0.7, roughness: 0.4, alphaTest: 0.5, side: THREE.DoubleSide });
    };
    return { tower: make(1, 11), beam: make(31, 1) };
  }, [base]);
  useEffect(
    () => () => {
      base.dispose();
      Object.values(mats).forEach((m) => {
        m.map?.dispose();
        m.dispose();
      });
    },
    [base, mats]
  );
  return mats;
}

/** One edge of the deck: a lit strip and its glow spilling on the floor. Outward is local +z. */
function LedEdge({ length, at, rot, color, fade }: { length: number; at: V3; rot: number; color: string; fade: THREE.Texture }) {
  const c = useMemo(() => glow(color, 1.6), [color]);
  return (
    <group position={at} rotation={[0, rot, 0]}>
      <mesh geometry={GEO.box} scale={[length, 0.024, 0.014]} position={[0, -0.016, 0.007]} dispose={null}>
        <meshBasicMaterial color={c} toneMapped={false} />
      </mesh>
      <mesh geometry={GEO.plane} scale={[length, 0.8, 1]} position={[0, -0.118, 0.4]} rotation={[-Math.PI / 2, 0, 0]} dispose={null}>
        <meshBasicMaterial color={color} alphaMap={fade} transparent opacity={0.4} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
    </group>
  );
}

/**
 * The event: a stage deck (its top at y = 0) with an LED strip along three
 * edges, an LED video wall on truss behind everything showing the
 * tournament's title, and a few lights hanging from the truss.
 */
export function EventStage({ palette, brand, fontsReady }: { palette: ScenePalette; brand: SceneBrand; fontsReady: boolean }) {
  const deckColor = mix(palette.raised, "#3B4152", 0.5);
  const deck = useCanvas(() => {
    const t = canvasTexture(512, 512, (ctx) => {
      ctx.fillStyle = deckColor;
      ctx.fillRect(0, 0, 512, 512);
      let seed = 7;
      const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      for (let i = 0; i < 2600; i++) {
        ctx.fillStyle = rand() > 0.5 ? "rgba(255,255,255,0.035)" : "rgba(0,0,0,0.06)";
        ctx.fillRect(rand() * 512, rand() * 512, 2, 2);
      }
      ctx.fillStyle = "rgba(0,0,0,0.45)";
      ctx.fillRect(0, 0, 512, 3);
      ctx.fillRect(0, 0, 3, 512);
      ctx.fillRect(0, 255, 512, 3);
      ctx.fillRect(255, 0, 3, 512);
      ctx.fillStyle = "rgba(255,255,255,0.05)";
      ctx.fillRect(0, 3, 512, 2);
      ctx.fillRect(0, 258, 512, 2);
    });
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(DECK.w / 2.44, DECK.d / 2.44);
    t.anisotropy = 4;
    return t;
  }, [deckColor]);
  const fade = useCanvas(
    () =>
      canvasTexture(4, 64, (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 0, 64);
        g.addColorStop(0, "#FFFFFF");
        g.addColorStop(1, "#000000");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 4, 64);
      }),
    []
  );
  const banner = useCanvas(() => canvasTexture(1024, 310, (ctx) => drawBanner(ctx, 1024, 310, palette, brand)), [palette, brand, fontsReady]);
  const truss = useTruss();
  const wallTint = useMemo(() => new THREE.Color(0.66, 0.66, 0.66), []);
  const front = DECK.cz + DECK.d / 2;
  const leftX = DECK.cx - DECK.w / 2;
  const rightX = DECK.cx + DECK.w / 2;
  const wallMidY = WALL.y0 + WALL.h / 2;
  const towerX = [DECK.cx - WALL.w / 2 - 0.22, DECK.cx + WALL.w / 2 + 0.22];
  const cans: { x: number; color: string }[] = [
    { x: -3.2, color: brand.primary },
    { x: -1.2, color: brand.accent },
    { x: 1.4, color: brand.primary },
    { x: 3.3, color: brand.accent },
  ];
  return (
    <group userData={{ noFit: true }}>
      <mesh position={[DECK.cx, -0.06, DECK.cz]} scale={[DECK.w, 0.12, DECK.d]} geometry={GEO.box} receiveShadow dispose={null}>
        <meshStandardMaterial map={deck} roughness={0.5} metalness={0.12} />
      </mesh>
      <LedEdge length={DECK.w} at={[DECK.cx, 0, front]} rot={0} color={brand.primary} fade={fade} />
      <LedEdge length={DECK.d} at={[leftX, 0, DECK.cz]} rot={-Math.PI / 2} color={brand.primary} fade={fade} />
      <LedEdge length={DECK.d} at={[rightX, 0, DECK.cz]} rot={Math.PI / 2} color={brand.primary} fade={fade} />

      {/* The video wall, its frame and a skirt down to the deck */}
      <Bx p={[DECK.cx, wallMidY, WALL.z - 0.06]} s={[WALL.w + 0.12, WALL.h + 0.12, 0.1]} m={MAT.black} />
      <mesh position={[DECK.cx, wallMidY, WALL.z]} scale={[WALL.w, WALL.h, 1]} geometry={GEO.plane} dispose={null}>
        <meshBasicMaterial map={banner} color={wallTint} toneMapped={false} />
      </mesh>
      <Bx p={[DECK.cx, WALL.y0 / 2, WALL.z - 0.04]} s={[WALL.w + 0.12, WALL.y0, 0.06]} m={MAT.fabric} />

      {/* Truss: two towers and a beam across the top, with lights hanging from it */}
      {towerX.map((x) => (
        <group key={x}>
          <mesh position={[x, 1.75, WALL.z]} scale={[0.3, 3.5, 0.3]} geometry={GEO.box} material={truss.tower} dispose={null} />
          <Bx p={[x, 0.015, WALL.z]} s={[0.62, 0.03, 0.62]} m={MAT.dark} />
        </group>
      ))}
      <mesh position={[DECK.cx, 3.62, WALL.z]} scale={[towerX[1] - towerX[0] + 0.3, 0.3, 0.3]} geometry={GEO.box} material={truss.beam} dispose={null} />
      {cans.map(({ x, color }) => (
        <group key={x} position={[x, 3.38, WALL.z + 0.22]} rotation={[-0.75, 0, 0]}>
          <mesh geometry={GEO.cyl} material={MAT.black} scale={[0.09, 0.24, 0.09]} dispose={null} />
          <mesh geometry={GEO.disc} position={[0, -0.121, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.075} dispose={null}>
            <meshBasicMaterial color={glow(color, 2)} toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The desk and what stands on it
 * ------------------------------------------------------------------------- */

/** The riser, the streaming desk (top, two side frames, a lit front edge) and a desk mat. */
export function StreamDesk({ brand, palette }: { brand: SceneBrand; palette: ScenePalette }) {
  const rw = RISER.x1 - RISER.x0;
  const rd = RISER.z1 - RISER.z0;
  const rcx = (RISER.x0 + RISER.x1) / 2;
  const rcz = (RISER.z0 + RISER.z1) / 2;
  const dw = DESK.x1 - DESK.x0;
  const dd = DESK.z1 - DESK.z0;
  const dcx = (DESK.x0 + DESK.x1) / 2;
  const dcz = (DESK.z0 + DESK.z1) / 2;
  const legH = TOP - RISER_Y - 0.035;
  const riserColor = mix(palette.panel, "#14161C", 0.5);
  return (
    <group>
      <RoundedBox args={[rw, RISER_Y, rd]} radius={0.02} smoothness={2} position={[rcx, RISER_Y / 2, rcz]} receiveShadow>
        <meshStandardMaterial color={riserColor} roughness={0.85} />
      </RoundedBox>
      <GlowBx p={[rcx, RISER_Y * 0.5, RISER.z1 + 0.006]} s={[rw - 0.04, 0.022, 0.01]} color={brand.primary} strength={1.3} />
      {/* Desk top, with an RGB strip under its front edge */}
      <RoundedBox args={[dw, 0.035, dd]} radius={0.008} smoothness={2} position={[dcx, TOP - 0.0175, dcz]} castShadow receiveShadow>
        <meshStandardMaterial color="#14161C" roughness={0.38} metalness={0.3} />
      </RoundedBox>
      <GlowBx p={[dcx, TOP - 0.04, DESK.z1 - 0.03]} s={[dw - 0.12, 0.008, 0.008]} color={brand.accent} strength={1.5} />
      {[DESK.x0 + 0.14, DESK.x1 - 0.14].map((x) => (
        <group key={x}>
          <Bx p={[x, RISER_Y + legH / 2, dcz]} s={[0.06, legH, 0.08]} m={MAT.dark} />
          <Bx p={[x, RISER_Y + 0.015, dcz]} s={[0.08, 0.03, dd - 0.06]} m={MAT.dark} />
          <Bx p={[x, TOP - 0.055, dcz]} s={[0.06, 0.04, dd - 0.1]} m={MAT.dark} />
        </group>
      ))}
      <Bx p={[dcx, 0.42, dcz - 0.05]} s={[dw - 0.3, 0.05, 0.03]} m={MAT.dark} />
      {/* A cable tray under the back edge */}
      <Bx p={[dcx, TOP - 0.1, DESK.z0 + 0.08]} s={[dw - 0.4, 0.06, 0.11]} m={MAT.dark} />
      {/* Desk mat with a brand-colored edge, under the keyboard and mouse */}
      <Bx p={[-1.78, TOP + 0.002, -0.13]} s={[1.02, 0.004, 0.32]} m={MAT.rubber} />
      <mesh geometry={GEO.box} position={[-1.78, TOP + 0.001, -0.13]} scale={[1.04, 0.003, 0.34]} dispose={null}>
        <meshStandardMaterial color={brand.primary} roughness={0.6} />
      </mesh>
    </group>
  );
}

/** A gaming chair (its front is -z): five-star base, bucket seat, tall back with wings, armrests. */
export function Chair({ accent }: { accent: string }) {
  return (
    <group>
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (i / 5) * Math.PI * 2;
        return (
          <group key={i} rotation={[0, a, 0]}>
            <Bx p={[0, 0.07, 0.15]} s={[0.05, 0.035, 0.3]} m={MAT.black} />
            <mesh geometry={GEO.sphere} material={MAT.rubber} position={[0, 0.03, 0.29]} scale={0.03} dispose={null} />
          </group>
        );
      })}
      <mesh geometry={GEO.cyl} material={MAT.steel} position={[0, 0.25, 0]} scale={[0.025, 0.36, 0.025]} dispose={null} />
      <RoundedBox args={[0.52, 0.09, 0.5]} radius={0.03} smoothness={2} position={[0, 0.47, 0]}>
        <meshStandardMaterial color="#1E2129" roughness={0.9} />
      </RoundedBox>
      {[-0.23, 0.23].map((x) => (
        <group key={x}>
          <Bx p={[x, 0.52, 0]} s={[0.06, 0.06, 0.46]} m={MAT.fabric} />
          <Bx p={[x * 1.17, 0.58, -0.02]} s={[0.035, 0.18, 0.04]} m={MAT.black} />
          <Bx p={[x * 1.17, 0.675, -0.04]} s={[0.07, 0.025, 0.24]} m={MAT.black} />
        </group>
      ))}
      <group position={[0, 0.88, 0.24]} rotation={[-0.12, 0, 0]}>
        <RoundedBox args={[0.5, 0.72, 0.09]} radius={0.04} smoothness={2}>
          <meshStandardMaterial color="#1E2129" roughness={0.9} />
        </RoundedBox>
        {[-0.22, 0.22].map((x) => (
          <Bx key={x} p={[x, 0.02, -0.04]} s={[0.07, 0.6, 0.06]} m={MAT.fabric} />
        ))}
        {[-0.13, 0.13].map((x) => (
          <mesh key={x} geometry={GEO.box} position={[x, -0.02, -0.047]} scale={[0.05, 0.56, 0.01]} dispose={null}>
            <meshStandardMaterial color={accent} roughness={0.6} />
          </mesh>
        ))}
        <RoundedBox args={[0.24, 0.1, 0.06]} radius={0.03} smoothness={2} position={[0, 0.28, -0.07]}>
          <meshStandardMaterial color={accent} roughness={0.7} />
        </RoundedBox>
      </group>
    </group>
  );
}

/**
 * A mid-tower PC (front +z, tempered glass on +x): three lit fans behind a
 * mesh front, a lit graphics card and cooler seen through the glass, a
 * light bar and a power light.
 */
export function Tower({ fans, bar, live, palette, reducedMotion }: { fans: string; bar: string; live: boolean; palette: ScenePalette; reducedMotion: boolean }) {
  const fan = useMemo(() => glow(fans, live ? 1.6 : 1.1), [fans, live]);
  const strip = useMemo(() => glow(bar, 1.5), [bar]);
  const led = useRef<THREE.MeshBasicMaterial>(null);
  const ledOn = useMemo(() => glow(live ? palette.signal : palette.ok, 1.8), [live, palette.signal, palette.ok]);
  useFrame(({ clock }) => {
    if (!led.current) return;
    led.current.opacity = live && !reducedMotion ? (Math.sin(clock.getElapsedTime() * 6) > -0.3 ? 1 : 0.25) : 1;
  });
  return (
    <group>
      {/* The case as panels, so the inside shows through the glass on +x */}
      <Bx p={[-0.105, 0.235, 0]} s={[0.01, 0.43, 0.44]} m={MAT.black} />
      <Bx p={[0, 0.455, 0]} s={[0.22, 0.01, 0.44]} m={MAT.black} />
      <Bx p={[0, 0.025, 0]} s={[0.22, 0.03, 0.44]} m={MAT.black} />
      <Bx p={[0, 0.235, 0.215]} s={[0.22, 0.43, 0.01]} m={MAT.black} />
      <Bx p={[0, 0.235, -0.215]} s={[0.22, 0.43, 0.01]} m={MAT.black} />
      {[-0.08, 0.08].flatMap((x) => [-0.17, 0.17].map((z) => <Bx key={`${x}${z}`} p={[x, 0.005, z]} s={[0.04, 0.01, 0.04]} m={MAT.rubber} />))}
      {/* Three lit fans behind a mesh front */}
      {[0.1, 0.23, 0.36].map((y) => (
        <group key={y} position={[0, y, 0.2212]}>
          <mesh geometry={GEO.ring} scale={0.058} dispose={null}>
            <meshBasicMaterial color={fan} toneMapped={false} side={THREE.DoubleSide} />
          </mesh>
          <mesh geometry={GEO.disc} material={MAT.dark} scale={0.02} position={[0, 0, 0.0005]} dispose={null} />
        </group>
      ))}
      <Bx p={[0.008, 0.235, 0.2235]} s={[0.17, 0.41, 0.002]} m={MAT.mesh} />
      <mesh geometry={GEO.box} position={[-0.097, 0.235, 0.2215]} scale={[0.008, 0.4, 0.003]} dispose={null}>
        <meshBasicMaterial color={strip} toneMapped={false} />
      </mesh>
      <mesh geometry={GEO.box} position={[-0.097, 0.445, 0.2235]} scale={[0.01, 0.007, 0.003]} dispose={null}>
        <meshBasicMaterial ref={led} color={ledOn} transparent toneMapped={false} />
      </mesh>
      {/* Seen through the glass: the board, the graphics card and its light bar, the cooler */}
      <Bx p={[-0.096, 0.25, -0.01]} s={[0.006, 0.38, 0.36]} m={MAT.rubber} />
      <Bx p={[-0.04, 0.2, 0.02]} s={[0.1, 0.06, 0.3]} m={MAT.dark} />
      <mesh geometry={GEO.box} position={[0.0115, 0.2, 0.02]} scale={[0.002, 0.012, 0.26]} dispose={null}>
        <meshBasicMaterial color={strip} toneMapped={false} />
      </mesh>
      <group position={[-0.085, 0.34, -0.06]} rotation={[0, Math.PI / 2, 0]}>
        <mesh geometry={GEO.ring} scale={0.045} dispose={null}>
          <meshBasicMaterial color={fan} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
      <mesh geometry={GEO.box} position={[0, 0.44, 0]} scale={[0.2, 0.004, 0.42]} dispose={null}>
        <meshBasicMaterial color={fan} toneMapped={false} transparent opacity={0.35} />
      </mesh>
      <mesh geometry={GEO.plane} material={MAT.glass} position={[0.1115, 0.24, 0]} rotation={[0, Math.PI / 2, 0]} scale={[0.43, 0.43, 1]} dispose={null} />
    </group>
  );
}

/** A thin-bezel monitor on an arm, its screen centered on the origin, front +z. */
export function Monitor({ w, h, map, dim, glowColor }: { w: number; h: number; map: THREE.Texture | null; dim?: number; glowColor?: string }) {
  return (
    <group>
      <RoundedBox args={[w + 0.018, h + 0.018, 0.02]} radius={0.005} smoothness={2} castShadow>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <Bx p={[0, -0.01, -0.024]} s={[w * 0.55, h * 0.6, 0.03]} m={MAT.black} />
      <Bx p={[0, 0, -0.045]} s={[0.08, 0.08, 0.02]} m={MAT.dark} />
      <TexScreen w={w} h={h} map={map} dim={dim} position={[0, 0, 0.0105]} />
      {glowColor && (
        <mesh geometry={GEO.plane} position={[0, 0, -0.06]} rotation={[0, Math.PI, 0]} scale={[w * 0.9, h * 0.8, 1]} dispose={null}>
          <meshBasicMaterial color={glowColor} transparent opacity={0.22} toneMapped={false} depthWrite={false} />
        </mesh>
      )}
    </group>
  );
}

/** The dual-monitor arm: a clamp, a pole and an arm out to the back of each monitor. All in world space. */
export function DualArm({ base, to }: { base: V3; to: V3[] }) {
  const hub: V3 = [base[0], to[0][1], base[2]];
  const top: V3 = [base[0], base[1] + 0.68, base[2]];
  return (
    <group>
      <Bx p={[base[0], base[1] + 0.012, base[2]]} s={[0.1, 0.024, 0.1]} m={MAT.dark} />
      <Rod a={base} b={top} r={0.016} m={MAT.dark} />
      {to.map((p) => {
        const elbow: V3 = [(hub[0] + p[0]) / 2, p[1], Math.min(hub[2], p[2]) - 0.05];
        return (
          <group key={p.join()}>
            <Rod a={hub} b={elbow} r={0.012} m={MAT.dark} />
            <Rod a={elbow} b={p} r={0.012} m={MAT.dark} />
            <mesh geometry={GEO.cyl} material={MAT.steel} position={elbow} scale={[0.017, 0.03, 0.017]} dispose={null} />
          </group>
        );
      })}
    </group>
  );
}

/** The ON AIR light: dark until the stream is live, then red. */
export function OnAirSign({ live, fontsReady }: { live: boolean; fontsReady: boolean }) {
  const tex = useCanvas(
    () =>
      canvasTexture(256, 84, (ctx) => {
        const g = ctx.createLinearGradient(0, 0, 0, 84);
        g.addColorStop(0, "#E2282F");
        g.addColorStop(1, "#A9121A");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 256, 84);
        ctx.strokeStyle = "rgba(255,255,255,0.35)";
        ctx.lineWidth = 4;
        ctx.strokeRect(6, 6, 244, 72);
        ctx.fillStyle = "#FFFFFF";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `800 52px ${displayFace()}`;
        ctx.fillText(COPY.scene3d.onAir.toUpperCase(), 128, 45);
      }),
    [fontsReady]
  );
  const tint = useMemo(() => (live ? new THREE.Color(1.45, 1.45, 1.45) : new THREE.Color(0.17, 0.15, 0.15)), [live]);
  return (
    <group>
      <Bx p={[0, 0, 0]} s={[0.36, 0.13, 0.06]} m={MAT.black} />
      <mesh geometry={GEO.plane} position={[0, 0, 0.0305]} scale={[0.33, 0.108, 1]} dispose={null}>
        <meshBasicMaterial map={tex} color={tint} toneMapped={false} />
      </mesh>
      <mesh geometry={GEO.plane} position={[0, 0, -0.0305]} rotation={[0, Math.PI, 0]} scale={[0.33, 0.108, 1]} dispose={null}>
        <meshBasicMaterial map={tex} color={tint} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function Keyboard({ accent }: { accent: string }) {
  const caps = useCanvas(
    () =>
      canvasTexture(256, 80, (ctx) => {
        ctx.fillStyle = accent;
        ctx.globalAlpha = 0.55;
        ctx.fillRect(0, 0, 256, 80);
        ctx.globalAlpha = 1;
        ctx.fillStyle = "#24272F";
        for (let row = 0; row < 5; row++) {
          const n = 15 - (row === 4 ? 6 : 0);
          const kw = 256 / 15;
          for (let i = 0; i < n; i++) {
            const wide = row === 4 && i === 4 ? kw * 6 : kw;
            const x = row === 4 && i > 4 ? (i + 6) * kw : i * kw;
            ctx.fillRect(x + 1.5, row * 16 + 1.5, wide - 3, 13);
          }
        }
      }),
    [accent]
  );
  return (
    <group>
      <RoundedBox args={[0.44, 0.022, 0.14]} radius={0.006} smoothness={2} position={[0, 0.011, 0]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <mesh geometry={GEO.plane} position={[0, 0.0225, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={[0.41, 0.12, 1]} dispose={null}>
        <meshStandardMaterial map={caps} roughness={0.6} emissive="#FFFFFF" emissiveMap={caps} emissiveIntensity={0.25} />
      </mesh>
    </group>
  );
}

export function Mouse() {
  return <mesh geometry={GEO.sphere} material={MAT.black} position={[0, 0.014, 0]} scale={[0.032, 0.018, 0.055]} castShadow dispose={null} />;
}

/** A key pad for the streaming software: fifteen keys, the Go live key lit while live. */
export function StreamDeck({ live, palette, brand }: { live: boolean; palette: ScenePalette; brand: SceneBrand }) {
  const tints = [brand.primary, palette.muted, brand.accent, palette.ok, palette.muted];
  return (
    <group rotation={[-0.3, 0, 0]}>
      <RoundedBox args={[0.2, 0.026, 0.13]} radius={0.01} smoothness={2} position={[0, 0.013, 0]}>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      {Array.from({ length: 15 }, (_, k) => {
        const col = k % 5;
        const row = Math.floor(k / 5);
        const goLive = col === 4 && row === 0;
        const color = goLive ? (live ? palette.signal : "#5A6070") : tints[(col + row * 2) % tints.length];
        return <GlowBx key={k} p={[-0.068 + col * 0.034, 0.029, -0.034 + row * 0.034]} s={[0.026, 0.006, 0.026]} color={color} strength={goLive && live ? 1.8 : 0.55} />;
      })}
    </group>
  );
}

/**
 * A camera on a floor tripod (lens toward +z), its head about 1.2 m up. The
 * tally lights on top, front and back go red while the stream is live.
 */
export const CAM_HEAD = 1.19;
export function TripodCamera({ live }: { live: boolean }) {
  const hub: V3 = [0, 0.92, 0];
  const tally = useMemo(() => (live ? glow(TALLY, 2.2) : new THREE.Color(OFF)), [live]);
  const lcd = useMemo(() => (live ? glow("#4B6BA8", 0.9) : new THREE.Color("#0A0C10")), [live]);
  return (
    <group>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.4;
        const foot: V3 = [Math.sin(a) * 0.34, 0.01, Math.cos(a) * 0.34];
        return (
          <group key={i}>
            <Rod a={hub} b={foot} r={0.011} m={MAT.black} />
            <mesh geometry={GEO.sphere} material={MAT.rubber} position={foot} scale={0.018} dispose={null} />
          </group>
        );
      })}
      <Rod a={[0, 0.85, 0]} b={[0, 1.1, 0]} r={0.016} m={MAT.dark} />
      <Bx p={[0, 1.12, 0]} s={[0.07, 0.04, 0.07]} m={MAT.dark} />
      <Rod a={[0, 1.12, -0.02]} b={[-0.06, 1.05, -0.32]} r={0.008} m={MAT.black} />
      <RoundedBox args={[0.13, 0.095, 0.11]} radius={0.012} smoothness={2} position={[0, CAM_HEAD, 0]} castShadow>
        <meshStandardMaterial {...M.blackPlastic} />
      </RoundedBox>
      <Bx p={[0.072, CAM_HEAD - 0.005, 0.02]} s={[0.02, 0.08, 0.05]} m={MAT.rubber} />
      <group position={[0, CAM_HEAD, 0.1]} rotation={[Math.PI / 2, 0, 0]}>
        <mesh geometry={GEO.cyl} material={MAT.dark} scale={[0.036, 0.09, 0.036]} dispose={null} />
        <mesh geometry={GEO.cyl} material={MAT.black} position={[0, 0.06, 0]} scale={[0.042, 0.03, 0.042]} dispose={null} />
      </group>
      <mesh geometry={GEO.disc} position={[0, CAM_HEAD, 0.176]} scale={0.03} dispose={null}>
        <meshPhysicalMaterial color="#05070D" metalness={0.2} roughness={0.05} clearcoat={1} />
      </mesh>
      {/* Flip screen on the back */}
      <mesh geometry={GEO.plane} position={[0, CAM_HEAD, -0.0565]} rotation={[0, Math.PI, 0]} scale={[0.09, 0.06, 1]} dispose={null}>
        <meshBasicMaterial color={lcd} toneMapped={false} />
      </mesh>
      {/* Tally: a lamp on the hot shoe, and small lights front and back */}
      <Bx p={[0, CAM_HEAD + 0.055, 0]} s={[0.03, 0.012, 0.03]} m={MAT.dark} />
      {([[0, CAM_HEAD + 0.074, 0, 0.016], [0.046, CAM_HEAD + 0.03, 0.056, 0.008], [0.046, CAM_HEAD + 0.03, -0.056, 0.008]] as const).map(([x, y, z, r]) => (
        <mesh key={`${x}${z}`} geometry={GEO.sphere} position={[x, y, z]} scale={r} dispose={null}>
          <meshBasicMaterial color={tally} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

/** Points along the boom arm, from its clamp on the desk's back edge. */
export const BOOM = {
  column: [0, 0.09, 0] as V3,
  elbow: [0.04, 0.6, 0.16] as V3,
  tip: [0.2, 0.52, 0.6] as V3,
  mic: [0.2, 0.38, 0.62] as V3,
};

/** A broadcast mic on a boom arm, in a shock mount, behind a pop filter; it faces local +z turned by `yaw`. */
export function BoomMic({ live, palette, yaw }: { live: boolean; palette: ScenePalette; yaw: number }) {
  const ring = useMemo(() => (live ? glow(palette.signal, 1.7) : new THREE.Color(OFF)), [live, palette.signal]);
  const pop = useMemo(() => {
    const p = new THREE.Vector3(0, 0, 0.17).applyAxisAngle(UP, yaw).add(new THREE.Vector3(...BOOM.mic));
    return p.toArray() as V3;
  }, [yaw]);
  const { column, elbow, tip, mic } = BOOM;
  const twin = (a: V3, b: V3) =>
    [-0.009, 0.009].map((o) => <Rod key={o} a={[a[0] + o, a[1], a[2]]} b={[b[0] + o, b[1], b[2]]} r={0.0055} m={MAT.black} />);
  return (
    <group>
      <Bx p={[0, -0.02, -0.02]} s={[0.05, 0.08, 0.08]} m={MAT.dark} />
      <Rod a={[0, 0, 0]} b={column} r={0.012} m={MAT.dark} />
      {twin(column, elbow)}
      {twin(elbow, tip)}
      {[column, elbow, tip].map((p) => (
        <mesh key={p.join()} geometry={GEO.cyl} material={MAT.dark} position={p} rotation={[0, 0, Math.PI / 2]} scale={[0.02, 0.035, 0.02]} dispose={null} />
      ))}
      <Rod a={tip} b={[mic[0], mic[1] + 0.05, mic[2]]} r={0.007} m={MAT.dark} />
      <Rod a={tip} b={[pop[0], pop[1] + 0.03, pop[2]]} r={0.004} m={MAT.black} />
      <group position={mic} rotation={[0, yaw, 0]}>
        <group rotation={[Math.PI / 2 - 0.15, 0, 0]}>
          <mesh geometry={GEO.cyl} material={MAT.black} scale={[0.028, 0.15, 0.028]} castShadow dispose={null} />
          <mesh geometry={GEO.cyl} material={MAT.dark} position={[0, 0.085, 0]} scale={[0.03, 0.05, 0.03]} dispose={null} />
          <mesh geometry={GEO.sphere} material={MAT.dark} position={[0, 0.11, 0]} scale={[0.03, 0.012, 0.03]} dispose={null} />
          <mesh geometry={GEO.torus} position={[0, -0.05, 0]} rotation={[Math.PI / 2, 0, 0]} scale={0.029} dispose={null}>
            <meshBasicMaterial color={ring} toneMapped={false} />
          </mesh>
        </group>
        <mesh geometry={GEO.torus} material={MAT.dark} scale={[0.045, 0.045, 0.06]} dispose={null} />
        {/* The pop filter */}
        <group position={[0, 0, 0.17]}>
          <mesh geometry={GEO.torus} material={MAT.black} scale={[0.06, 0.06, 0.04]} dispose={null} />
          <mesh geometry={GEO.disc} material={MAT.mesh} scale={0.058} dispose={null} />
        </group>
      </group>
    </group>
  );
}

/** A Wi-Fi access point on a light stand, facing +z, its ring lit in the signal color. */
export function ApStand({ palette, crowded }: { palette: ScenePalette; crowded: boolean }) {
  const top = 2.1;
  const ring = useMemo(() => glow(crowded ? palette.danger : palette.signal, 1.6), [crowded, palette.danger, palette.signal]);
  return (
    <group>
      {[0, 1, 2].map((i) => {
        const a = (i / 3) * Math.PI * 2 + 0.3;
        return <Rod key={i} a={[0, 0.5, 0]} b={[Math.sin(a) * 0.35, 0.01, Math.cos(a) * 0.35]} r={0.014} m={MAT.black} />;
      })}
      <Rod a={[0, 0.45, 0]} b={[0, top, 0]} r={0.02} m={MAT.dark} />
      <Bx p={[0, 1.2, 0]} s={[0.05, 0.05, 0.05]} m={MAT.black} />
      <group position={[0, top + 0.12, 0]} rotation={[Math.PI / 2 - 0.25, 0, 0]}>
        <mesh geometry={GEO.cyl} material={MAT.white} scale={[0.2, 0.05, 0.2]} dispose={null} />
        <mesh position={[0, 0.026, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={0.09} geometry={GEO.ring} dispose={null}>
          <meshBasicMaterial color={ring} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

/** A coil of blue network cable lying on the floor. */
export function CableCoil({ color }: { color: string }) {
  return (
    <group>
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[0, 0.018 + i * 0.02, 0]} rotation={[-Math.PI / 2, 0, i * 0.6]}>
          <torusGeometry args={[0.16 - i * 0.008, 0.012, 8, 40]} />
          <meshStandardMaterial color={color} roughness={0.5} />
        </mesh>
      ))}
      <mesh position={[0.17, 0.02, 0.05]} rotation={[0, 0.3, 0]}>
        <boxGeometry args={[0.04, 0.02, 0.025]} />
        <meshStandardMaterial color="#D8DCE3" roughness={0.3} transparent opacity={0.85} />
      </mesh>
    </group>
  );
}

/** A road case that holds the router at table height: aluminum edges, corner caps, latches. */
export function FlightCase({ height = 0.72 }: { height?: number }) {
  const W = 0.62;
  const D = 0.46;
  const e = 0.022;
  return (
    <group>
      <Bx p={[0, height / 2, 0]} s={[W, height, D]} m={MAT.case} />
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => <Bx key={`${sx}${sz}`} p={[(sx * (W - e)) / 2, height / 2, (sz * (D - e)) / 2]} s={[e + 0.004, height, e + 0.004]} m={MAT.alu} />)
      )}
      {[0.015, height - 0.015, height - 0.16].flatMap((y) =>
        [-1, 1].map((sz) => <Bx key={`${y}${sz}`} p={[0, y, (sz * (D - e)) / 2]} s={[W, e, e + 0.004]} m={MAT.alu} />)
      )}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sz) => <Bx key={`c${sx}${sz}`} p={[(sx * (W - 0.02)) / 2, height - 0.02, (sz * (D - 0.02)) / 2]} s={[0.05, 0.05, 0.05]} m={MAT.steel} />)
      )}
      {[-0.15, 0.15].map((x) => (
        <Bx key={x} p={[x, height - 0.16, D / 2 + 0.012]} s={[0.07, 0.05, 0.02]} m={MAT.steel} />
      ))}
      <Bx p={[W / 2 + 0.01, height * 0.55, 0]} s={[0.02, 0.04, 0.16]} m={MAT.black} />
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * The platform's ingest rack
 * ------------------------------------------------------------------------- */

export const RACK = { w: 0.64, h: 1.38, d: 0.6 } as const;
/** Where the upload enters the rack's top, in its own space. */
export const RACK_INLET: V3 = [-0.14, RACK.h, -0.12];

/** Server slots in the rack: [center y, height]. */
const SERVERS: [number, number][] = [
  [0.2, 0.17],
  [0.42, 0.085],
  [0.55, 0.085],
  [0.76, 0.17],
  [0.98, 0.085],
  [1.11, 0.085],
];

/** Status lights on the rack's servers, one instanced mesh, blinking while live. */
function RackLeds({ health, palette, reducedMotion }: { health: "off" | "ok" | "bad"; palette: ScenePalette; reducedMotion: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const spots = useMemo(() => {
    const out: V3[] = [];
    SERVERS.forEach(([y]) => {
      for (let k = 0; k < 4; k++) out.push([0.13 + k * 0.035, y, RACK.d / 2 - 0.012]);
    });
    return out;
  }, []);
  const colors = useMemo(
    () => ({ ok: glow(palette.ok, 1.6), bad: glow(palette.danger, 1.8), off: new THREE.Color(OFF), dim: glow(palette.ok, 0.6) }),
    [palette.ok, palette.danger]
  );
  const paint = useMemo(
    () => (t: number) => {
      const m = ref.current;
      if (!m) return;
      spots.forEach((_, i) => {
        const s = hash01(i);
        const power = i % 4 === 0;
        const blinkOn = reducedMotion || Math.sin(t * (6 + s * 6) + s * 20) > -0.3;
        let c = colors.off;
        if (health === "off") c = power ? colors.dim : colors.off;
        else if (power) c = colors.ok;
        else if (health === "bad" && i % 3 === 1) c = blinkOn || reducedMotion ? colors.bad : colors.off;
        else c = blinkOn ? colors.ok : colors.dim;
        m.setColorAt(i, c);
      });
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    },
    [spots, colors, health, reducedMotion]
  );
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const tmp = new THREE.Object3D();
    spots.forEach((p, i) => {
      tmp.position.set(...p);
      tmp.scale.set(0.018, 0.01, 0.006);
      tmp.updateMatrix();
      m.setMatrixAt(i, tmp.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    paint(0);
  }, [spots, paint]);
  const last = useRef(0);
  useFrame(({ clock }) => {
    if (reducedMotion || health === "off") return;
    const t = clock.getElapsedTime();
    if (t - last.current < 0.08) return;
    last.current = t;
    paint(t);
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, spots.length]} userData={{ noFit: true }}>
      <boxGeometry args={[1, 1, 1]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
  );
}

/**
 * The platform's ingest server: a short open rack of servers with status
 * lights, a strip across the top that reads the stream's health, and a lit
 * badge naming the protocol it's taking (RTMP or SRT).
 */
export function IngestServer({
  palette,
  health,
  protocol,
  reducedMotion,
  fontsReady,
}: {
  palette: ScenePalette;
  health: "off" | "ok" | "bad";
  protocol: string;
  reducedMotion: boolean;
  fontsReady: boolean;
}) {
  const { w: W, h: H, d: D } = RACK;
  const bays = useCanvas(
    () =>
      canvasTexture(256, 48, (ctx) => {
        ctx.fillStyle = "#1A1C22";
        ctx.fillRect(0, 0, 256, 48);
        for (let i = 0; i < 8; i++) {
          ctx.fillStyle = "#0D0E12";
          ctx.fillRect(8 + i * 22, 6, 18, 36);
          ctx.fillStyle = "#3A3E48";
          ctx.fillRect(10 + i * 22, 30, 14, 3);
        }
        ctx.fillStyle = "#2A2D35";
        for (let y = 8; y < 42; y += 6) ctx.fillRect(190, y, 58, 2);
      }),
    []
  );
  const badge = useCanvas(
    () =>
      canvasTexture(256, 112, (ctx) => {
        ctx.fillStyle = "#0A0E19";
        ctx.fillRect(0, 0, 256, 112);
        ctx.strokeStyle = palette.signal;
        ctx.lineWidth = 6;
        rrect(ctx, 6, 6, 244, 100, 14);
        ctx.stroke();
        ctx.fillStyle = palette.text;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = `800 64px ${displayFace()}`;
        ctx.fillText(protocol, 128, 60);
      }),
    [protocol, palette.signal, palette.text, fontsReady]
  );
  const strip = useMemo(
    () => (health === "off" ? new THREE.Color(OFF) : health === "ok" ? glow(palette.ok, 1.5) : glow(palette.danger, 1.6)),
    [health, palette.ok, palette.danger]
  );
  const badgeTint = useMemo(() => new THREE.Color(1.15, 1.15, 1.15), []);
  const posts: [number, number][] = [
    [-W / 2 + 0.02, -D / 2 + 0.02],
    [W / 2 - 0.02, -D / 2 + 0.02],
    [-W / 2 + 0.02, D / 2 - 0.02],
    [W / 2 - 0.02, D / 2 - 0.02],
  ];
  return (
    <group>
      {posts.map(([x, z]) => (
        <Bx key={`${x}${z}`} p={[x, H / 2, z]} s={[0.04, H, 0.04]} m={MAT.rack} />
      ))}
      <Bx p={[0, 0.03, 0]} s={[W, 0.06, D]} m={MAT.rack} />
      <Bx p={[0, H - 0.02, 0]} s={[W, 0.04, D]} m={MAT.rack} />
      {[-1, 1].map((s) => (
        <Bx key={s} p={[(s * (W - 0.01)) / 2, H / 2, 0]} s={[0.01, H - 0.1, D - 0.06]} m={MAT.rack} />
      ))}
      {SERVERS.map(([y, h]) => (
        <group key={y}>
          <Bx p={[0, y, -0.02]} s={[W - 0.06, h - 0.008, D - 0.08]} m={MAT.dark} />
          <mesh geometry={GEO.plane} position={[0, y, D / 2 - 0.018]} scale={[W - 0.08, h - 0.014, 1]} dispose={null}>
            <meshStandardMaterial map={bays} metalness={0.5} roughness={0.5} />
          </mesh>
        </group>
      ))}
      <RackLeds health={health} palette={palette} reducedMotion={reducedMotion} />
      <mesh geometry={GEO.box} position={[0, H - 0.07, D / 2 + 0.004]} scale={[W - 0.1, 0.022, 0.012]} dispose={null}>
        <meshBasicMaterial color={strip} toneMapped={false} />
      </mesh>
      {/* The grommet where the upload comes in */}
      <mesh geometry={GEO.cyl} material={MAT.steel} position={[RACK_INLET[0], H + 0.006, RACK_INLET[2]]} scale={[0.11, 0.012, 0.11]} dispose={null} />
      {/* The protocol badge on a short post */}
      <Rod a={[0.16, H, 0.12]} b={[0.16, H + 0.1, 0.12]} r={0.012} m={MAT.dark} />
      <group position={[0.14, H + 0.18, 0.14]}>
        <Bx p={[0, 0, 0]} s={[0.32, 0.15, 0.04]} m={MAT.black} />
        <mesh geometry={GEO.plane} position={[0, 0, 0.0205]} scale={[0.3, 0.13, 1]} dispose={null}>
          <meshBasicMaterial map={badge} color={badgeTint} toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
}

/* ----------------------------------------------------------------------------
 * Viewers: an arc of phones, laptops and a TV
 * ------------------------------------------------------------------------- */

/** A spinner over a viewer's screen while it waits for frames that never came. */
function Spinner({ size, color, reducedMotion }: { size: number; color: string; reducedMotion: boolean }) {
  const ref = useRef<THREE.Mesh>(null);
  const c = useMemo(() => glow(color, 1.6), [color]);
  useFrame((_, d) => {
    if (ref.current && !reducedMotion) ref.current.rotation.z -= d * 5;
  });
  return (
    <mesh ref={ref} position={[0, 0, 0.004]}>
      <ringGeometry args={[size * 0.6, size, 24, 1, 0, Math.PI * 1.4]} />
      <meshBasicMaterial color={c} toneMapped={false} />
    </mesh>
  );
}

export type ViewerLook = "off" | "smooth" | "stutter" | "blocky";

type DeviceKind = "tv" | "laptop" | "phone";
/** The arc: angle around it (radians, 0 = middle) and the plinth's height. */
const ARC_R = 1.0;
const DEVICES: { kind: DeviceKind; a: number; plinth: number }[] = [
  { kind: "laptop", a: -0.85, plinth: 0.6 },
  { kind: "phone", a: -0.43, plinth: 0.72 },
  { kind: "tv", a: 0, plinth: 0 },
  { kind: "phone", a: 0.43, plinth: 0.72 },
  { kind: "laptop", a: 0.85, plinth: 0.6 },
];
const TV = { w: 1.0, h: 0.5625, y: 1.3 };
const LAPTOP = { w: 0.5, d: 0.34, lid: 0.32, tilt: -0.28, sw: 0.46, sh: 0.287 };
const PHONE = { w: 0.15, h: 0.31, tilt: -0.2, sw: 0.136, sh: 0.29 };

const devicePlace = (a: number): V3 => [ARC_R * Math.sin(a), 0, ARC_R * (1 - Math.cos(a))];

/**
 * Each device's video center and a point just above the device, in the arc's
 * own space: the lines out to the viewers end at the top points, and the
 * reactions float up from them.
 */
export function viewerTargets(): { screen: V3; top: V3 }[] {
  const o = new THREE.Object3D();
  return DEVICES.map(({ kind, a, plinth }) => {
    const v = new THREE.Vector3();
    let half = 0;
    if (kind === "tv") {
      v.set(0, TV.y, 0.02);
      half = TV.h / 2;
    } else if (kind === "laptop") {
      v.set(0, LAPTOP.lid / 2, 0.007).applyEuler(new THREE.Euler(LAPTOP.tilt, 0, 0)).add(new THREE.Vector3(0, plinth + 0.018, -LAPTOP.d / 2));
      half = LAPTOP.sh / 2;
    } else {
      v.set(0, PHONE.sh / 2 - (PHONE.sw * 0.5625) / 2 - 0.006, 0.009).applyEuler(new THREE.Euler(PHONE.tilt, 0, 0)).add(new THREE.Vector3(0, plinth + 0.035 + PHONE.h / 2, 0));
      half = (PHONE.sw * 0.5625) / 2 + 0.01;
    }
    o.position.set(...devicePlace(a));
    o.rotation.set(0, -a, 0);
    o.updateMatrix();
    const screen = v.clone().applyMatrix4(o.matrix);
    return { screen: screen.toArray() as V3, top: screen.clone().add(new THREE.Vector3(0, half + 0.05, 0)).toArray() as V3 };
  });
}

/** The stream as it looks on a device right now. */
function Video({ w, h, look, screens, palette, reducedMotion }: { w: number; h: number; look: ViewerLook; screens: Screens; palette: ScenePalette; reducedMotion: boolean }) {
  const map = look === "off" ? null : look === "blocky" ? screens.blocky : screens.stream;
  return (
    <group>
      <TexScreen w={w} h={h} map={map} dim={look === "stutter" ? 0.4 : 1} />
      {look === "stutter" && <Spinner size={Math.min(w, h) * 0.24} color={palette.danger} reducedMotion={reducedMotion} />}
    </group>
  );
}

const HEART_GEO = (() => {
  const s = new THREE.Shape();
  s.moveTo(0, -0.5);
  s.bezierCurveTo(-0.15, -0.35, -0.55, -0.1, -0.5, 0.2);
  s.bezierCurveTo(-0.45, 0.5, -0.08, 0.55, 0, 0.28);
  s.bezierCurveTo(0.08, 0.55, 0.45, 0.5, 0.5, 0.2);
  s.bezierCurveTo(0.55, -0.1, 0.15, -0.35, 0, -0.5);
  return new THREE.ShapeGeometry(s, 5);
})();

/**
 * Reactions floating up off the viewers' screens while the stream is smooth.
 * With reduced motion they sit still just above each screen.
 */
function Reactions({ from, on, accent, reducedMotion }: { from: V3[]; on: boolean; accent: string; reducedMotion: boolean }) {
  const PER = 3;
  const count = from.length * PER;
  const ref = useRef<THREE.InstancedMesh>(null);
  const tmp = useMemo(() => new THREE.Object3D(), []);
  const place = useMemo(
    () => (t: number) => {
      const m = ref.current;
      if (!m) return;
      for (let i = 0; i < count; i++) {
        const e = from[i % from.length];
        const k = Math.floor(i / from.length);
        const s = hash01(i + 3);
        const ph = reducedMotion ? 0.3 + k * 0.22 : (t * (0.32 + s * 0.12) + k / PER + s * 0.3) % 1;
        const grow = reducedMotion ? 1 : ph < 0.12 ? ph / 0.12 : ph > 0.75 ? Math.max(0, (1 - ph) / 0.25) : 1;
        tmp.position.set(e[0] + Math.sin(ph * 7 + i) * 0.05 + (k - 1) * 0.06, e[1] + ph * 0.5, e[2] + 0.03);
        tmp.rotation.set(0, 0, Math.sin(ph * 5 + i) * 0.3);
        tmp.scale.setScalar(0.055 * grow * (0.8 + s * 0.4));
        tmp.updateMatrix();
        m.setMatrixAt(i, tmp.matrix);
      }
      m.instanceMatrix.needsUpdate = true;
    },
    [count, from, reducedMotion, tmp]
  );
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const pink = glow(HEART, 1.25);
    const other = glow(accent, 1.2);
    for (let i = 0; i < count; i++) m.setColorAt(i, i % 3 === 2 ? other : pink);
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
    place(0);
  }, [count, accent, place]);
  useFrame(({ clock }) => {
    const m = ref.current;
    if (!m) return;
    m.visible = on;
    if (on && !reducedMotion) place(clock.getElapsedTime());
  });
  return (
    <instancedMesh ref={ref} args={[HEART_GEO, undefined, count]} visible={on} frustumCulled={false} userData={{ noFit: true }} dispose={null}>
      <meshBasicMaterial toneMapped={false} side={THREE.DoubleSide} transparent opacity={0.95} depthWrite={false} />
    </instancedMesh>
  );
}

/**
 * Viewers: an arc of screens facing the stage, a TV on a stand in the middle,
 * phones and laptops on plinths either side, each showing the stream. Smooth
 * with reactions floating up when it holds; frozen and dimmed with a spinner
 * when frames drop; coarse blocks when the bitrate is too low for the picture.
 */
export function ViewerWall({
  look,
  screens,
  palette,
  brand,
  reducedMotion,
}: {
  look: ViewerLook;
  screens: Screens;
  palette: ScenePalette;
  brand: SceneBrand;
  reducedMotion: boolean;
}) {
  const points = useMemo(() => viewerTargets().map((t) => t.top), []);
  const chatTint = useMemo(() => new THREE.Color(look === "off" ? 0.12 : 1, look === "off" ? 0.12 : 1, look === "off" ? 0.12 : 1), [look]);
  const trim = palette.line;
  return (
    <group>
      {DEVICES.map(({ kind, a, plinth }, i) => (
        <group key={i} position={devicePlace(a)} rotation={[0, -a, 0]}>
          {kind === "tv" && (
            <group>
              <mesh geometry={GEO.cyl} material={MAT.dark} position={[0, 0.012, 0]} scale={[0.26, 0.024, 0.26]} dispose={null} />
              <Rod a={[0, 0, -0.06]} b={[0, TV.y, -0.06]} r={0.03} m={MAT.dark} />
              <group position={[0, TV.y, 0]}>
                <RoundedBox args={[TV.w + 0.03, TV.h + 0.03, 0.04]} radius={0.008} smoothness={2} castShadow>
                  <meshStandardMaterial {...M.blackPlastic} />
                </RoundedBox>
                <group position={[0, 0, 0.021]}>
                  <Video w={TV.w} h={TV.h} look={look} screens={screens} palette={palette} reducedMotion={reducedMotion} />
                </group>
              </group>
            </group>
          )}
          {kind !== "tv" && (
            <group>
              <Bx p={[0, plinth / 2, kind === "laptop" ? -0.02 : 0]} s={kind === "laptop" ? [0.6, plinth, 0.44] : [0.3, plinth, 0.3]} m={MAT.plinth} />
              <mesh geometry={GEO.box} position={[0, plinth - 0.01, kind === "laptop" ? -0.02 : 0]} scale={kind === "laptop" ? [0.62, 0.02, 0.46] : [0.32, 0.02, 0.32]} dispose={null}>
                <meshStandardMaterial color={trim} roughness={0.5} metalness={0.3} />
              </mesh>
            </group>
          )}
          {kind === "laptop" && (
            <group position={[0, plinth, 0]}>
              <Bx p={[0, 0.009, 0]} s={[LAPTOP.w, 0.018, LAPTOP.d]} m={MAT.alu} />
              <Bx p={[0, 0.0185, 0.02]} s={[LAPTOP.w * 0.88, 0.002, LAPTOP.d * 0.5]} m={MAT.black} />
              <group position={[0, 0.018, -LAPTOP.d / 2]} rotation={[LAPTOP.tilt, 0, 0]}>
                <Bx p={[0, LAPTOP.lid / 2, -0.004]} s={[LAPTOP.w, LAPTOP.lid, 0.01]} m={MAT.alu} />
                <Bx p={[0, LAPTOP.lid / 2, 0.0015]} s={[LAPTOP.w - 0.01, LAPTOP.lid - 0.01, 0.002]} m={MAT.black} />
                <group position={[0, LAPTOP.lid / 2, 0.003]}>
                  <Video w={LAPTOP.sw} h={LAPTOP.sh} look={look} screens={screens} palette={palette} reducedMotion={reducedMotion} />
                </group>
              </group>
            </group>
          )}
          {kind === "phone" && (
            <group position={[0, plinth, 0]}>
              <Bx p={[0, 0.008, 0.02]} s={[0.1, 0.016, 0.1]} m={MAT.dark} />
              <Bx p={[0, 0.07, -0.04]} s={[0.05, 0.14, 0.012]} m={MAT.dark} r={[PHONE.tilt, 0, 0]} />
              <group position={[0, 0.035 + PHONE.h / 2, 0]} rotation={[PHONE.tilt, 0, 0]}>
                <RoundedBox args={[PHONE.w, PHONE.h, 0.016]} radius={0.012} smoothness={2}>
                  <meshStandardMaterial {...M.gloss} />
                </RoundedBox>
                <group position={[0, PHONE.sh / 2 - (PHONE.sw * 0.5625) / 2 - 0.006, 0.009]}>
                  <Video w={PHONE.sw} h={PHONE.sw * 0.5625} look={look} screens={screens} palette={palette} reducedMotion={reducedMotion} />
                </group>
                <mesh
                  geometry={GEO.plane}
                  position={[0, -(PHONE.sw * 0.5625) / 2 - 0.006, 0.0085]}
                  scale={[PHONE.sw, PHONE.sh - PHONE.sw * 0.5625 - 0.012, 1]}
                  dispose={null}
                >
                  <meshBasicMaterial map={screens.chat} color={chatTint} toneMapped={false} />
                </mesh>
              </group>
            </group>
          )}
        </group>
      ))}
      <Reactions from={points} on={look === "smooth"} accent={brand.accent} reducedMotion={reducedMotion} />
    </group>
  );
}

/** A few people at the venue with their phones out: the crowd on the Wi-Fi. */
export function Crowd({ palette, spots }: { palette: ScenePalette; spots: V3[] }) {
  const tones = ["#3B4258", "#4A3F52", "#2F4A4A", "#4D4536", "#3A4A5E", "#45384A"];
  return (
    <group>
      {spots.map((p, i) => (
        <group key={i} position={p} rotation={[0, (i % 2 ? 0.4 : -0.3) + Math.PI, 0]} scale={1.25}>
          <Person color={tones[i % tones.length]} />
          <group position={[0.1, 0.92, -0.2]} rotation={[0.6, Math.PI, 0]}>
            <Phone on color={palette.signal} scale={0.16} />
          </group>
        </group>
      ))}
    </group>
  );
}
