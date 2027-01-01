// Lays candidate images out on one labelled contact sheet for review.
//
//   npx tsx scripts/art/sheet.ts <out.jpg> <img> [img ...]
//
// Two columns by default, each image 1000px wide at its own aspect, with its
// file name under it. SHEET_COLS and SHEET_CELL (width in px) change that.

import sharp, { type OverlayOptions } from "sharp";
import path from "path";

const [out, ...files] = process.argv.slice(2);
if (!out || files.length === 0) {
  console.error("usage: sheet.ts <out.jpg> <img> [img ...]");
  process.exit(1);
}

const COLS = Number(process.env.SHEET_COLS) || 2;
const CELL_W = Number(process.env.SHEET_CELL) || 1000;
const GAP = 24;
const LABEL = 44;

async function main() {
  const tiles = await Promise.all(
    files.map(async (f) => {
      const buf = await sharp(f).resize(CELL_W).jpeg({ quality: 88 }).toBuffer();
      const { height } = await sharp(buf).metadata();
      return { f, buf, h: height ?? CELL_W };
    }),
  );
  const rows: (typeof tiles)[] = [];
  for (let i = 0; i < tiles.length; i += COLS) rows.push(tiles.slice(i, i + COLS));
  const rowH = rows.map((r) => Math.max(...r.map((t) => t.h)) + LABEL);
  const W = COLS * CELL_W + (COLS + 1) * GAP;
  const H = rowH.reduce((a, b) => a + b + GAP, GAP);

  const layers: OverlayOptions[] = [];
  let y = GAP;
  rows.forEach((r, ri) => {
    r.forEach((t, ci) => {
      const x = GAP + ci * (CELL_W + GAP);
      layers.push({ input: t.buf, left: x, top: y });
      const name = path.basename(t.f).replace(/&/g, "&amp;").replace(/</g, "&lt;");
      layers.push({
        input: Buffer.from(
          `<svg xmlns="http://www.w3.org/2000/svg" width="${CELL_W}" height="${LABEL}"><text x="4" y="30" font-family="Helvetica, Arial" font-size="${Math.max(14, Math.round(CELL_W / 42))}" fill="#F5F7FC">${name}</text></svg>`,
        ),
        left: x,
        top: y + t.h,
      });
    });
    y += rowH[ri] + GAP;
  });

  await sharp({ create: { width: W, height: H, channels: 3, background: "#0F1E45" } })
    .composite(layers)
    .jpeg({ quality: 84 })
    .toFile(out);
  console.log(`${out}: ${files.length} images, ${W}x${H}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
