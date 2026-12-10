// Materials and printed labels shared by the laptop, phone and gaming PC parts.

import { useEffect, useMemo } from "react";
import * as THREE from "three";

export const PCB = "#1D4A3A";
export const PCB_DARK = "#16392D";
export const COPPER = { color: "#C7834A", metalness: 0.9, roughness: 0.3 } as const;
export const GOLD = { color: "#D4AF37", metalness: 0.95, roughness: 0.25 } as const;
export const CHIP = { color: "#141518", metalness: 0.2, roughness: 0.5 } as const;

const shared = new Map<string, unknown>();

/**
 * Built the first time it's asked for, then shared by every part that uses
 * it: geometry and textures that never change. They're small and reused for
 * as long as the page is open, so they're never disposed.
 */
export function once<T>(key: string, make: () => T): T {
  if (!shared.has(key)) shared.set(key, make());
  return shared.get(key) as T;
}

/** A repeatable pseudo-random sequence, so a drawn texture comes out the same every time. */
export function seeded(seed: number) {
  let s = seed >>> 0;
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}

/** A texture drawn once on a canvas. */
export function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void, srgb = true) {
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);
  const t = new THREE.CanvasTexture(canvas);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** Brushed metal: fine streaks running one way. Multiplies a metal's color, so it stays that color. */
export function brushed(): THREE.CanvasTexture {
  return once("brushed", () => {
    const t = canvasTexture(256, 256, (ctx) => {
      const rand = seeded(7);
      ctx.fillStyle = "#E2E2E2";
      ctx.fillRect(0, 0, 256, 256);
      for (let i = 0; i < 1400; i++) {
        const y = rand() * 256;
        const x = rand() * 256;
        ctx.globalAlpha = 0.05 + rand() * 0.12;
        ctx.fillStyle = rand() > 0.5 ? "#FFFFFF" : "#A4A4A4";
        ctx.fillRect(x - 128, y, 60 + rand() * 220, 1);
      }
      ctx.globalAlpha = 1;
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(2, 2);
    return t;
  });
}

/** Braided cable sleeving: a tight diagonal weave, repeated along a tube's length. */
export function sleeve(): THREE.CanvasTexture {
  return once("sleeve", () => {
    const t = canvasTexture(32, 32, (ctx) => {
      ctx.fillStyle = "#7A7A7A";
      ctx.fillRect(0, 0, 32, 32);
      ctx.lineWidth = 3;
      for (let x = -32; x < 64; x += 8) {
        ctx.strokeStyle = "#D0D0D0";
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 16, 32);
        ctx.stroke();
        ctx.strokeStyle = "#4A4A4A";
        ctx.beginPath();
        ctx.moveTo(x + 4, 32);
        ctx.lineTo(x + 20, 0);
        ctx.stroke();
      }
    });
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(36, 1);
    return t;
  });
}

/** A small printed sticker (an SSD or RAM label), drawn once per text. */
export function useSticker(lines: readonly string[], w: number, h: number, base = "#E6E4DE", ink = "#1B1C1F", barcode = true) {
  const key = lines.join("\n");
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = base;
      ctx.fillRect(0, 0, w, h);
      const rows = key.split("\n");
      ctx.fillStyle = ink;
      ctx.textBaseline = "middle";
      rows.forEach((text, i) => {
        ctx.font = `${i === 0 ? 700 : 500} ${Math.round((h / (rows.length + 0.6)) * (i === 0 ? 0.62 : 0.5))}px system-ui, sans-serif`;
        ctx.fillText(text, h * 0.18, (h / rows.length) * (i + 0.5));
      });
      // A barcode down the right side, the way real labels have one (chip markings have none).
      for (let x = w - h * 0.9, i = 0; barcode && x < w - h * 0.12; i++) {
        const bw = 1 + ((i * 7) % 3);
        ctx.fillRect(x, h * 0.18, bw, h * 0.64);
        x += bw + 1 + ((i * 5) % 2);
      }
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }, [key, w, h, base, ink, barcode]);
  useEffect(() => () => tex.dispose(), [tex]);
  return tex;
}
