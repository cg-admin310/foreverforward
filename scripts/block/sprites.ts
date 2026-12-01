// Street-life sprites for the home page neighborhood: trims the cut-out
// drawings (art/block/candidates/sprites-full/<id>-cut.png, made with
// Higgsfield's background remover) and writes web versions with transparency.
//
//   npx tsx scripts/block/sprites.ts

import sharp from "sharp";
import { writeFileSync } from "fs";
import { aiXmp } from "../art/provenance";

const SPRITES = ["bus", "car", "lowrider", "cargo-bike", "robot", "drone"].map((id) => `sprite-${id}`);
// Things to find on the block under Explore and Tech help (lib/data/block-items.ts).
const ITEMS = ["access-point", "camera", "satellite-dish", "solar-panel", "server-rack", "ev-charger", "scooter", "satellite"].map((id) => `item-${id}`);
const SRC = "art/block/candidates/sprites-full";
const OUT = "public/images/block/v1";

async function main() {
  for (const id of [...SPRITES, ...ITEMS]) {
    const trimmed = await sharp(`${SRC}/${id}-cut.png`).trim({ threshold: 1 }).toBuffer();
    // Items show on cards and tiny on the street: 320 is plenty.
    const max = id.startsWith("item-") ? 320 : 560;
    const img = sharp(trimmed).resize({ width: max, height: max, fit: "inside", withoutEnlargement: true });
    const buf = await img.webp({ quality: 86, alphaQuality: 90 }).withXmp(aiXmp()).toBuffer();
    writeFileSync(`${OUT}/${id}.webp`, buf); // not re-encoded, so the AI tag stays
    const m = await sharp(buf).metadata();
    console.log(`${id}: ${m.width}x${m.height}, ${(buf.length / 1024).toFixed(0)} KB`);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
