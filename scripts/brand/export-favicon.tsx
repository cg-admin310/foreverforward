// Writes app/favicon.ico (16, 32 and 48 px PNGs inside one .ico) from the
// Lamplight icon.
//
//   npx tsx scripts/brand/export-favicon.tsx

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { LamplightIcon } from "../../components/brand/brand-image";

async function png(size: number): Promise<Buffer> {
  const res = new ImageResponse(<LamplightIcon size={size} />, { width: size, height: size });
  return Buffer.from(await res.arrayBuffer());
}

/** An .ico holding PNG images (supported by every current browser). */
function ico(images: { size: number; data: Buffer }[]): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  const dir = Buffer.alloc(16 * images.length);
  let offset = 6 + dir.length;
  images.forEach(({ size, data }, i) => {
    const o = i * 16;
    dir.writeUInt8(size >= 256 ? 0 : size, o);
    dir.writeUInt8(size >= 256 ? 0 : size, o + 1);
    dir.writeUInt8(0, o + 2);
    dir.writeUInt8(0, o + 3);
    dir.writeUInt16LE(1, o + 4);
    dir.writeUInt16LE(32, o + 6);
    dir.writeUInt32LE(data.length, o + 8);
    dir.writeUInt32LE(offset, o + 12);
    offset += data.length;
  });
  return Buffer.concat([header, dir, ...images.map((i) => i.data)]);
}

async function main() {
  const sizes = [16, 32, 48];
  const images = await Promise.all(sizes.map(async (size) => ({ size, data: await png(size) })));
  const out = join(process.cwd(), "app/favicon.ico");
  writeFileSync(out, ico(images));
  console.log(`wrote app/favicon.ico (${images.map((i) => `${i.size}px ${i.data.length}b`).join(", ")})`);
}

void main();
