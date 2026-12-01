// Builds the five looks of the home page neighborhood from the two generated
// paintings (day and night), which line up pixel for pixel:
//   day, night       the paintings themselves
//   golden           day, warmed from the west
//   dusk             night laid over day, with an indigo cast
//   dawn             night laid lightly over day, with a cool pink cast
// Writes web sizes to public/images/block/v1/ and tiny placeholders to
// lib/data/block-plates.json.
//
//   npx tsx scripts/block/bake.ts

import sharp from "sharp";
import { aiXmp } from "../art/provenance";
import { mkdirSync, writeFileSync } from "fs";

const DAY = "art/block/masters/day-src.webp";
const NIGHT = "art/block/masters/night-src.webp";
const OUT = "public/images/block/v1";
const WIDTHS = [1600, 2688];

type Phase = "day" | "night" | "golden" | "dusk" | "dawn";

async function base(): Promise<{ w: number; h: number; day: Buffer; night: Buffer }> {
  const meta = await sharp(DAY).metadata();
  const w = meta.width!;
  const h = meta.height!;
  const day = await sharp(DAY).removeAlpha().toBuffer();
  const night = await sharp(NIGHT).resize(w, h, { fit: "fill" }).removeAlpha().toBuffer();
  return { w, h, day, night };
}

/** A full-size gradient or flat color, as an RGBA PNG, for blending. */
function layer(w: number, h: number, svgBody: string): Buffer {
  return Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">${svgBody}</svg>`);
}

/** `top` over `bottom` at the given opacity. */
async function mix(bottom: Buffer, top: Buffer, opacity: number): Promise<Buffer> {
  const withAlpha = await sharp(top).ensureAlpha(opacity).png().toBuffer();
  return sharp(bottom).composite([{ input: withAlpha, blend: "over" }]).toBuffer();
}

async function make(phase: Phase, w: number, h: number, day: Buffer, night: Buffer): Promise<Buffer> {
  switch (phase) {
    case "day":
      return day;
    case "night":
      return night;
    case "golden": {
      // Warm light from the west (left), a slightly deeper sky.
      const warm = layer(
        w,
        h,
        `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="0.3"><stop offset="0" stop-color="#FF9A3C" stop-opacity="0.95"/><stop offset="0.55" stop-color="#FFB45E" stop-opacity="0.7"/><stop offset="1" stop-color="#E8764A" stop-opacity="0.6"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>`,
      );
      const graded = await sharp(day).modulate({ brightness: 0.93, saturation: 1.15 }).toBuffer();
      const lit = await sharp(graded).composite([{ input: warm, blend: "soft-light" }]).toBuffer();
      // A touch of the lamplit night so a few windows start to glow.
      return mix(lit, night, 0.12);
    }
    case "dusk": {
      const blended = await mix(day, night, 0.72);
      const cast = layer(
        w,
        h,
        `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3B2A6B" stop-opacity="0.45"/><stop offset="0.45" stop-color="#E0805A" stop-opacity="0.22"/><stop offset="1" stop-color="#2B2450" stop-opacity="0.25"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>`,
      );
      return sharp(blended).composite([{ input: cast, blend: "soft-light" }]).toBuffer();
    }
    case "dawn": {
      const blended = await mix(day, night, 0.3);
      const cast = layer(
        w,
        h,
        `<defs><linearGradient id="g" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFB3A1" stop-opacity="0.9"/><stop offset="0.5" stop-color="#F2C6D8" stop-opacity="0.6"/><stop offset="1" stop-color="#9AA8DA" stop-opacity="0.4"/></linearGradient></defs><rect width="100%" height="100%" fill="url(#g)"/>`,
      );
      return sharp(blended).composite([{ input: cast, blend: "soft-light" }]).toBuffer();
    }
  }
}

async function main() {
  mkdirSync(OUT, { recursive: true });
  const { w, h, day, night } = await base();
  const plates: Record<string, { placeholder: string }> = {};
  let total = 0;
  for (const phase of ["day", "night", "golden", "dusk", "dawn"] as Phase[]) {
    const full = await make(phase, w, h, day, night);
    // Day and night are the generated paintings; the other three are our blends of them.
    const kind = phase === "day" || phase === "night" ? "generated" : "composite";
    for (const width of WIDTHS) {
      const img = sharp(full).resize(width);
      const webp = await img.clone().webp({ quality: 80 }).withXmp(aiXmp(kind)).toBuffer();
      const avif = await img.clone().avif({ quality: 55 }).withXmp(aiXmp(kind)).toBuffer();
      writeFileSync(`${OUT}/plate-${phase}-${width}.webp`, webp);
      writeFileSync(`${OUT}/plate-${phase}-${width}.avif`, avif);
      total += webp.length + avif.length;
      console.log(`${phase} ${width}: webp ${(webp.length / 1024).toFixed(0)} KB, avif ${(avif.length / 1024).toFixed(0)} KB`);
    }
    const tiny = await sharp(full).resize(32).webp({ quality: 50 }).toBuffer();
    plates[phase] = { placeholder: `data:image/webp;base64,${tiny.toString("base64")}` };
    if (phase === "day") {
      // A JPEG for social share cards.
      writeFileSync(`${OUT}/plate-day-1600.jpg`, await sharp(full).resize(1600).jpeg({ quality: 82 }).withXmp(aiXmp(kind)).toBuffer());
    }
  }
  writeFileSync(
    "lib/data/block-plates.json",
    JSON.stringify({ width: w, height: h, widths: WIDTHS, plates }, null, 2) + "\n",
  );
  console.log(`done: ${(total / 1024 / 1024).toFixed(1)} MB written`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
