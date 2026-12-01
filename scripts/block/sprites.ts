// Street-life sprites for the home page neighborhood: trims the cut-out
// drawings (art/block/candidates/sprites-full/<id>-cut.png, made with
// Higgsfield's background remover) and writes web versions with transparency.
//
//   npx tsx scripts/block/sprites.ts

import sharp from "sharp";

const IDS = ["bus", "car", "lowrider", "cargo-bike", "robot", "drone"];
const SRC = "art/block/candidates/sprites-full";
const OUT = "public/images/block/v1";

async function main() {
  for (const id of IDS) {
    const trimmed = await sharp(`${SRC}/sprite-${id}-cut.png`).trim({ threshold: 1 }).toBuffer();
    const img = sharp(trimmed).resize({ width: 560, withoutEnlargement: true });
    const buf = await img.webp({ quality: 86, alphaQuality: 90 }).toBuffer();
    await sharp(buf).toFile(`${OUT}/sprite-${id}.webp`);
    const m = await sharp(buf).metadata();
    console.log(`sprite-${id}: ${m.width}x${m.height}, ${(buf.length / 1024).toFixed(0)} KB`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
