// Checks whether two versions of the block (day and night) line up. Writes a
// sheet with: a split view (left of each strip from A, right from B), and an
// outline overlay where A's edges are cyan and B's are marigold. Where they
// line up the outlines sit on top of each other; drift shows as doubled
// lines. Also prints a 0..1 alignment score (edge overlap).
//
//   npx tsx scripts/block/register.ts art/block/masters/day-src.png art/block/candidates/night-gpt.webp out.jpg

import sharp from "sharp";

const [a, b, out] = process.argv.slice(2);
if (!a || !b || !out) {
  console.error("usage: register.ts <a> <b> <out.jpg>");
  process.exit(1);
}

const W = 1600;

async function edges(file: string, w: number, h: number) {
  const g = await sharp(file).resize(w, h, { fit: "fill" }).greyscale().raw().toBuffer();
  const e = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const gx = -g[i - w - 1] - 2 * g[i - 1] - g[i + w - 1] + g[i - w + 1] + 2 * g[i + 1] + g[i + w + 1];
      const gy = -g[i - w - 1] - 2 * g[i - w] - g[i - w + 1] + g[i + w - 1] + 2 * g[i + w] + g[i + w + 1];
      e[i] = Math.min(255, Math.hypot(gx, gy));
    }
  }
  return e;
}

async function main() {
  const meta = await sharp(a).metadata();
  const H = Math.round((W * (meta.height ?? 1)) / (meta.width ?? 1));
  const [ea, eb] = await Promise.all([edges(a, W, H), edges(b, W, H)]);

  // Score: of the strong edges in A, how many have a strong edge in B within 2px?
  const T = 90;
  let strong = 0;
  let matched = 0;
  for (let y = 2; y < H - 2; y++) {
    for (let x = 2; x < W - 2; x++) {
      if (ea[y * W + x] < T) continue;
      strong++;
      let hit = false;
      for (let dy = -2; dy <= 2 && !hit; dy++) for (let dx = -2; dx <= 2 && !hit; dx++) if (eb[(y + dy) * W + x + dx] >= T) hit = true;
      if (hit) matched++;
    }
  }

  const overlay = Buffer.alloc(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const va = ea[i] >= T ? 255 : 0;
    const vb = eb[i] >= T ? 255 : 0;
    // A cyan, B marigold, both white.
    overlay[i * 3] = vb ? 255 : 0;
    overlay[i * 3 + 1] = va && vb ? 255 : va ? 220 : vb ? 170 : 0;
    overlay[i * 3 + 2] = va ? 255 : 0;
  }
  const overlayImg = await sharp(overlay, { raw: { width: W, height: H, channels: 3 } }).jpeg().toBuffer();

  // Split view: alternating vertical strips from A and B.
  const ia = await sharp(a).resize(W, H, { fit: "fill" }).raw().toBuffer();
  const ib = await sharp(b).resize(W, H, { fit: "fill" }).removeAlpha().raw().toBuffer();
  const ch = ia.length / (W * H);
  const split = Buffer.alloc(W * H * 3);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const src = Math.floor(x / 100) % 2 === 0 ? ia : ib;
      const c = src === ia ? ch : ib.length / (W * H);
      const i = (y * W + x) * c;
      const o = (y * W + x) * 3;
      split[o] = src[i];
      split[o + 1] = src[i + 1];
      split[o + 2] = src[i + 2];
    }
  }
  const splitImg = await sharp(split, { raw: { width: W, height: H, channels: 3 } }).jpeg().toBuffer();

  await sharp({ create: { width: W, height: H * 2 + 20, channels: 3, background: "#0F1E45" } })
    .composite([
      { input: splitImg, top: 0, left: 0 },
      { input: overlayImg, top: H + 20, left: 0 },
    ])
    .jpeg({ quality: 85 })
    .toFile(out);

  console.log(`alignment ${(matched / Math.max(1, strong)).toFixed(3)} (${strong} strong edges) -> ${out}`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
