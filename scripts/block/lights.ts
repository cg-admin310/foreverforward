// The neighborhood's "lights" layer: only the warm, bright light from the night
// painting (windows, street lamps, string lights) on black. The page lays it
// over any time of day with `mix-blend-mode: screen` (black adds nothing) and
// reveals one building at a time when its place is picked.
//
// Also measures the movie screen in the day painting and prints its box, for
// lib/data/block.ts.
//
//   npx tsx scripts/block/lights.ts

import sharp from "sharp";
import { aiXmp } from "../art/provenance";
import { mkdirSync, writeFileSync } from "fs";

const DAY = "art/block/masters/day-src.webp";
const NIGHT = "art/block/masters/night-src.webp";
const OUT = "public/images/block/v1";

async function main() {
  mkdirSync(OUT, { recursive: true });
  const meta = await sharp(DAY).metadata();
  const W = meta.width!;
  const H = meta.height!;
  const day = await sharp(DAY).removeAlpha().raw().toBuffer();
  const night = await sharp(NIGHT).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer();

  // The movie screen: the big near-white block on the right of the day painting.
  // Rows and columns where most pixels in the search box are near-white.
  const white = (x: number, y: number) => {
    const i = (y * W + x) * 3;
    return day[i] > 220 && day[i + 1] > 215 && day[i + 2] > 200;
  };
  const sx0 = Math.round(W * 0.85), sx1 = W - 1, sy0 = Math.round(H * 0.45), sy1 = Math.round(H * 0.72);
  const rows: number[] = [];
  for (let y = sy0; y <= sy1; y++) {
    let n = 0;
    for (let x = sx0; x <= sx1; x++) if (white(x, y)) n++;
    if (n > (sx1 - sx0) * 0.4) rows.push(y);
  }
  const y0 = Math.min(...rows), y1 = Math.max(...rows);
  const cols: number[] = [];
  for (let x = sx0; x <= sx1; x++) {
    let n = 0;
    for (let y = y0; y <= y1; y++) if (white(x, y)) n++;
    if (n > (y1 - y0) * 0.6) cols.push(x);
  }
  const x0 = Math.min(...cols), x1 = Math.max(...cols);
  const screen = { x: +(x0 / W).toFixed(4), y: +(y0 / H).toFixed(4), w: +((x1 - x0) / W).toFixed(4), h: +((y1 - y0) / H).toFixed(4) };
  console.log("screen", JSON.stringify(screen));

  const out = Buffer.alloc(W * H * 3);
  for (let p = 0; p < W * H; p++) {
    const x = p % W;
    const y = Math.floor(p / W);
    // Leave the screen out: the page puts its own content there.
    if (x >= x0 - 6 && x <= x1 + 6 && y >= y0 - 6 && y <= y1 + 6) continue;
    const r = night[p * 3], g = night[p * 3 + 1], b = night[p * 3 + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const k = Math.max(0, Math.min(1, (lum - 120) / 90)) * Math.max(0, Math.min(1, (r - b + 10) / 60));
    out[p * 3] = r * k;
    out[p * 3 + 1] = g * k;
    out[p * 3 + 2] = b * k;
  }
  const full = await sharp(out, { raw: { width: W, height: H, channels: 3 } }).blur(0.6).png().toBuffer();
  for (const w of [1600, 2688]) {
    const buf = await sharp(full).resize(w).webp({ quality: 72 }).withXmp(aiXmp("composite")).toBuffer();
    writeFileSync(`${OUT}/lights-${w}.webp`, buf); // not re-encoded, so the AI tag stays
    console.log(`lights ${w}: ${(buf.length / 1024).toFixed(0)} KB`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
