// Close-ups of each place on the neighborhood painting, for the home page's
// "five ways in" cards. Cut from the day master so they match the block.
//
//   npx tsx scripts/block/crops.ts
//
// Writes public/images/block/v1/<PLACE_CROP name>-{800,1200}.{avif,webp}, and the
// movie screen's slides (screen-{n}.webp) from the movie night photos.

import sharp from "sharp";
import { aiXmp } from "../art/provenance";
import { mkdirSync } from "fs";
import { PLACE_CROP, SCREEN } from "../../lib/data/block";

const DAY = "art/block/masters/day-src.webp";
const NIGHT = "art/block/masters/night-src.webp";
const OUT = "public/images/block/v1";

// Centre of each close-up and its width, as fractions of the painting. 16:10.
// `night` takes the close-up from the night painting (the movie screen lit up).
// `screen` puts one of our own photos on the movie screen, so it isn't blank.
const CROPS: Record<string, { x: number; y: number; w: number; night?: boolean; screen?: string }> = {
  learn: { x: 0.13, y: 0.6, w: 0.27 },
  train: { x: 0.31, y: 0.42, w: 0.27 },
  explore: { x: 0.53, y: 0.6, w: 0.27 },
  help: { x: 0.74, y: 0.58, w: 0.27 },
  gather: { x: 0.92, y: 0.58, w: 0.27, night: true, screen: "art/photos/candidates/set/ft-beach-day.webp" },
};

/** The bright screen rectangle near `guess` in a cut, by rows and columns that are mostly near-white. */
async function litScreen(cut: Buffer, width: number, guess: { x: number; y: number; w: number; h: number }) {
  const { data, info } = await sharp(cut).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const bright = (x: number, y: number) => {
    const i = (y * info.width + x) * 3;
    return data[i] > 200 && data[i + 1] > 185 && data[i + 2] > 150;
  };
  const pad = 40;
  const x0 = Math.max(0, guess.x - pad), x1 = Math.min(info.width - 1, guess.x + guess.w + pad);
  const y0 = Math.max(0, guess.y - pad), y1 = Math.min(info.height - 1, guess.y + guess.h + pad);
  const rows: number[] = [];
  for (let y = y0; y <= y1; y++) {
    let n = 0;
    for (let x = x0; x <= x1; x++) if (bright(x, y)) n++;
    if (n > guess.w * 0.6) rows.push(y);
  }
  const top = Math.min(...rows), bottom = Math.max(...rows);
  const cols: number[] = [];
  for (let x = x0; x <= x1; x++) {
    let n = 0;
    for (let y = top; y <= bottom; y++) if (bright(x, y)) n++;
    if (n > (bottom - top) * 0.6) cols.push(x);
  }
  const left = Math.min(...cols), right = Math.max(...cols);
  void width;
  // A few pixels out, to cover the screen's soft glowing edge, still inside the dark frame.
  const grow = 4;
  return { sx: left - grow, sy: top - grow, sw: right - left + grow * 2, sh: bottom - top + grow * 2 };
}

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
    let cut = await sharp(await source.toBuffer()).extract({ left, top, width, height }).toBuffer();
    if (c.screen) {
      // Find the lit screen in this cut (the night painting's screen sits a few
      // pixels off the day one) and fill it edge to edge.
      const { sx, sy, sw, sh } = await litScreen(cut, width, {
        x: Math.round(SCREEN.x * W) - left,
        y: Math.round(SCREEN.y * H) - top,
        w: Math.round(SCREEN.w * W),
        h: Math.round(SCREEN.h * H),
      });
      const picture = await sharp(c.screen)
        .resize(sw, sh, { fit: "cover", position: "attention" })
        .modulate({ brightness: 1.06, saturation: 1.05 })
        .toBuffer();
      cut = await sharp(cut).composite([{ input: picture, left: sx, top: sy }]).toBuffer();
    }
    const region = sharp(cut);
    for (const w of [800, 1200]) {
      const img = region.clone().resize(w);
      await img.clone().webp({ quality: 82 }).withXmp(aiXmp()).toFile(`${OUT}/${PLACE_CROP[id as keyof typeof PLACE_CROP]}-${w}.webp`);
      await img.clone().avif({ quality: 58 }).withXmp(aiXmp()).toFile(`${OUT}/${PLACE_CROP[id as keyof typeof PLACE_CROP]}-${w}.avif`);
    }
    console.log(`${id}: ${width}x${height} from (${left}, ${top})`);
  }

  // The movie screen in the painting is about 1.86:1. Our own movie night photos,
  // never studio film stills or posters.
  const SLIDES = [
    "art/photos/candidates/p11-dad-shoulders-movie.webp",
    "art/photos/candidates/set/motm-chef.webp",
    "art/photos/candidates/set/motm-inthemovie.webp",
    "art/photos/candidates/p7-movie-night-c.webp",
    "art/photos/candidates/set/motm-memories.webp",
  ];
  for (const [i, file] of SLIDES.entries()) {
    await sharp(file).resize(520, 280, { fit: "cover", position: "attention" }).webp({ quality: 80 }).withXmp(aiXmp()).toFile(`${OUT}/screen-${i + 1}.webp`);
  }
  console.log(`screen: ${SLIDES.length} slides`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
