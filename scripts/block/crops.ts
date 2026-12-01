// Close-ups of each place on the neighborhood painting, for the home page's
// "five ways in" cards. Cut from the day master so they match the block.
//
//   npx tsx scripts/block/crops.ts
//
// Writes public/images/block/v1/place-{id}-{800,1200}.{avif,webp}.

import sharp from "sharp";
import { mkdirSync } from "fs";

const DAY = "art/block/masters/day-src.webp";
const NIGHT = "art/block/masters/night-src.webp";
const OUT = "public/images/block/v1";

// Centre of each close-up and its width, as fractions of the painting. 16:10.
// `night` takes the close-up from the night painting (the movie screen lit up).
const CROPS: Record<string, { x: number; y: number; w: number; night?: boolean }> = {
  learn: { x: 0.13, y: 0.6, w: 0.27 },
  train: { x: 0.31, y: 0.42, w: 0.27 },
  explore: { x: 0.53, y: 0.6, w: 0.27 },
  help: { x: 0.74, y: 0.58, w: 0.27 },
  gather: { x: 0.92, y: 0.58, w: 0.27, night: true },
};

async function main() {
  mkdirSync(OUT, { recursive: true });
  const meta = await sharp(DAY).metadata();
  const W = meta.width!;
  const H = meta.height!;
  for (const [id, c] of Object.entries(CROPS)) {
    const width = Math.round(c.w * W);
    const height = Math.round((width * 10) / 16);
    const left = Math.max(0, Math.min(W - width, Math.round(c.x * W - width / 2)));
    const top = Math.max(0, Math.min(H - height, Math.round(c.y * H - height / 2)));
    const source = c.night ? sharp(NIGHT).resize(W, H, { fit: "fill" }) : sharp(DAY);
    const region = sharp(await source.toBuffer()).extract({ left, top, width, height });
    for (const w of [800, 1200]) {
      const img = region.clone().resize(w);
      await img.clone().webp({ quality: 82 }).toFile(`${OUT}/place-${id}-${w}.webp`);
      await img.clone().avif({ quality: 58 }).toFile(`${OUT}/place-${id}-${w}.avif`);
    }
    console.log(`${id}: ${width}x${height} from (${left}, ${top})`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
