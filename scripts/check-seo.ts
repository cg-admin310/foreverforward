// Checks the search and link-preview tags on every page in the sitemap (plus
// any extra paths given), on the live site or a local one:
// title, description, canonical, Open Graph and Twitter card, and that the
// preview image loads, isn't an SVG (social sites won't show those), and is
// big enough. Exits 1 if any page has a problem.
//
//   npm run check:seo                         # https://www.4everforward.net
//   npm run check:seo -- http://localhost:3000 /events/some-slug

import sharp from "sharp";

const base = (process.argv[2] && !process.argv[2].startsWith("/") ? process.argv[2] : "https://www.4everforward.net").replace(/\/$/, "");
const extra = process.argv.slice(2).filter((a) => a.startsWith("/"));

const meta = (html: string, key: string) => {
  const re = new RegExp(`<meta[^>]+(?:property|name)="${key}"[^>]+content="([^"]*)"`, "i");
  const re2 = new RegExp(`<meta[^>]+content="([^"]*)"[^>]+(?:property|name)="${key}"`, "i");
  return (html.match(re) ?? html.match(re2))?.[1]?.replace(/&amp;/g, "&");
};
const tag = (html: string, re: RegExp) => html.match(re)?.[1]?.replace(/&amp;/g, "&");

const imageCache = new Map<string, string>();
async function checkImage(url: string): Promise<string> {
  if (imageCache.has(url)) return imageCache.get(url)!;
  let out = "";
  try {
    const res = await fetch(url);
    if (!res.ok) out = `image ${res.status}`;
    else {
      const type = res.headers.get("content-type") ?? "";
      const buf = Buffer.from(await res.arrayBuffer());
      if (type.includes("svg") || url.endsWith(".svg")) out = "image is SVG (not shown by most social sites)";
      else {
        const m = await sharp(buf).metadata();
        if ((m.width ?? 0) < 600 || (m.height ?? 0) < 315) out = `image too small (${m.width}x${m.height})`;
        else if (buf.length > 5 * 1024 * 1024) out = `image over 5 MB (${(buf.length / 1048576).toFixed(1)} MB)`;
        else {
          const ratio = (m.width ?? 1) / (m.height ?? 1);
          if (ratio < 1.5 || ratio > 2.2) out = `ok but ${m.width}x${m.height} isn't ~1.91:1, previews will crop it`;
        }
      }
    }
  } catch (e) {
    out = `image fetch failed: ${e instanceof Error ? e.message : e}`;
  }
  imageCache.set(url, out);
  return out;
}

async function main() {
  const sm = await fetch(`${base}/sitemap.xml`).then((r) => r.text());
  const paths = [
    ...new Set([
      ...[...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname),
      ...extra,
    ]),
  ];
  let bad = 0;
  for (const path of paths) {
    const res = await fetch(`${base}${path}`, { redirect: "manual" });
    const problems: string[] = [];
    if (res.status !== 200) problems.push(`status ${res.status}`);
    const html = res.status === 200 ? await res.text() : "";
    const title = tag(html, /<title>([^<]*)<\/title>/i);
    const desc = meta(html, "description");
    const canonical = tag(html, /<link[^>]+rel="canonical"[^>]+href="([^"]*)"/i);
    const ogTitle = meta(html, "og:title");
    const ogImage = meta(html, "og:image");
    const twCard = meta(html, "twitter:card");
    const twImage = meta(html, "twitter:image");
    if (html) {
      if (!title) problems.push("no <title>");
      else if (title.length > 70) problems.push(`title long (${title.length})`);
      if (!desc) problems.push("no description");
      else if (desc.length < 50 || desc.length > 170) problems.push(`description ${desc.length} chars`);
      if (!canonical) problems.push("no canonical");
      if (!ogTitle) problems.push("no og:title");
      if (!ogImage) problems.push("no og:image");
      if (twCard !== "summary_large_image") problems.push(`twitter:card ${twCard ?? "missing"}`);
      if (!twImage) problems.push("no twitter:image");
      for (const img of new Set([ogImage, twImage].filter(Boolean) as string[])) {
        const p = await checkImage(new URL(img, base).toString());
        if (p) problems.push(`${img.replace(base, "")}: ${p}`);
      }
    }
    const hard = problems.filter((p) => !p.startsWith("/") || !p.includes("ok but"));
    if (hard.length) bad++;
    console.log(`${hard.length ? "FIX " : "ok  "} ${path}${problems.length ? `\n       ${problems.join("\n       ")}` : ""}`);
  }
  console.log(`\n${paths.length - bad} of ${paths.length} pages fine.`);
  process.exit(bad ? 1 : 0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
