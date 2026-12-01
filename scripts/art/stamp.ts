// Adds the AI-generated tag (scripts/art/provenance.ts) to images made by hand,
// like the share image, rewriting each file in place.
//
//   npx tsx scripts/art/stamp.ts [--composite] <file> [file ...]

import sharp from "sharp";
import { renameSync } from "fs";
import { aiXmp } from "./provenance";

const args = process.argv.slice(2);
const kind = args.includes("--composite") ? "composite" : "generated";
const files = args.filter((a) => !a.startsWith("--"));

(async () => {
  for (const f of files) {
    const img = sharp(f);
    const { format } = await img.metadata();
    const out =
      format === "jpeg"
        ? img.jpeg({ quality: 86, mozjpeg: true })
        : format === "png"
          ? img.png()
          : format === "avif" || format === "heif"
            ? img.avif({ quality: 58 })
            : img.webp({ quality: 82 });
    await out.withXmp(aiXmp(kind)).toFile(`${f}.tmp`);
    renameSync(`${f}.tmp`, f);
    console.log(`tagged ${f} (${kind})`);
  }
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
