"use client";

// The result card a learner can show someone: a still of the lab (when the 3D
// view is on), the lab's name, the result in big type, one line of what they
// did, and where it's from. No names and nothing about the learner: it's safe
// to post, and a teen's card says nothing about who made it.

import type { ScenePalette } from "./theme";

export interface ShareCardInput {
  palette: ScenePalette;
  /** The lab's name: "The speed lab". */
  title: string;
  /** The result, short and big: "LIVE", "Caught 10 of 10", "Fixed in 0:41". */
  headline: string;
  /** One sentence of what they did (a proof line). */
  detail?: string;
  /** A JPEG data URL of the stage, or null for a card without a picture. */
  snapshot: string | null;
}

const W = 1080;
const H = 1350;
const PAD = 72;

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Breaks text into lines that fit `width`, at most `max` lines (the last one ends in "…" if cut). */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number, max: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const next = line ? `${line} ${w}` : w;
    if (ctx.measureText(next).width <= width || !line) {
      line = next;
    } else {
      lines.push(line);
      line = w;
    }
  }
  if (line) lines.push(line);
  if (lines.length <= max) return lines;
  const kept = lines.slice(0, max);
  let last = kept[max - 1];
  while (last && ctx.measureText(`${last}…`).width > width) last = last.slice(0, -1);
  kept[max - 1] = `${last.trimEnd()}…`;
  return kept;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draws the card and returns it as a PNG. */
export async function makeShareCard(input: ShareCardInput): Promise<Blob> {
  const { palette } = input;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No 2D canvas");
  const font = getComputedStyle(document.body).fontFamily || "system-ui, sans-serif";

  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  // The picture: the stage, cropped to fill the top of the card.
  const picH = 700;
  let y = PAD;
  if (input.snapshot) {
    try {
      const img = await loadImage(input.snapshot);
      const boxW = W - PAD * 2;
      const scale = Math.max(boxW / img.width, picH / img.height);
      const sw = boxW / scale;
      const sh = picH / scale;
      ctx.save();
      roundRect(ctx, PAD, y, boxW, picH, 32);
      ctx.clip();
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, PAD, y, boxW, picH);
      ctx.restore();
      ctx.strokeStyle = palette.line;
      ctx.lineWidth = 3;
      roundRect(ctx, PAD, y, boxW, picH, 32);
      ctx.stroke();
      y += picH + 64;
    } catch {
      y += 40;
    }
  } else {
    y += 120;
  }

  const textW = W - PAD * 2;
  ctx.textBaseline = "top";

  ctx.fillStyle = palette.muted;
  ctx.font = `600 40px ${font}`;
  ctx.fillText(input.title, PAD, y);
  y += 64;

  ctx.fillStyle = palette.signal;
  const big = input.headline.length > 16 ? 84 : 112;
  ctx.font = `800 ${big}px ${font}`;
  for (const line of wrap(ctx, input.headline, textW, 2)) {
    ctx.fillText(line, PAD, y);
    y += big * 1.05;
  }
  y += 20;

  if (input.detail) {
    ctx.fillStyle = palette.text;
    ctx.font = `400 38px ${font}`;
    const room = Math.max(1, Math.floor((H - 150 - y) / 52));
    for (const line of wrap(ctx, input.detail, textW, Math.min(4, room))) {
      ctx.fillText(line, PAD, y);
      y += 52;
    }
  }

  // Where it's from.
  ctx.fillStyle = palette.line;
  ctx.fillRect(PAD, H - 128, textW, 2);
  ctx.fillStyle = palette.text;
  ctx.font = `700 34px ${font}`;
  ctx.fillText("Forever Forward", PAD, H - 98);
  ctx.fillStyle = palette.muted;
  ctx.font = `500 32px ${font}`;
  const site = "4everforward.net";
  ctx.fillText(site, W - PAD - ctx.measureText(site).width, H - 96);

  return await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("No image"))), "image/png")
  );
}
