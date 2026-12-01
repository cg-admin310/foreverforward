// Writes every Forever Forward logo file in public/images/brand from the
// Lamplight logo geometry in lib/brand/mark.ts. File names are kept from the
// old set so pages that load them by path pick up the new logo unchanged.
//
//   npx tsx scripts/brand/export-logos.ts

import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { logos } from "../../lib/brand/mark";
import { artSvg, placed } from "../../lib/brand/svg";

const OUT = join(process.cwd(), "public/images/brand");
const set = logos.b;
const MIDNIGHT = "#0F1E45";
const MARIGOLD = "#F2A93B";
const dark = set.schemes.dark;
const light = set.schemes.light;
const NAME = "Forever Forward";

function canvas(w: number, h: number, bg: string, body: string, title: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" role="img" aria-label="${title}"><title>${title}</title><rect width="${w}" height="${h}" fill="${bg}"/>${body}</svg>\n`;
}

const files: Record<string, string> = {
  // Icon: midnight tile, white F, marigold lamp. Reads on light and dark tabs.
  "ff-favicon-gold.svg": artSvg(set.icon, { colors: light, title: NAME }),
  "ff-favicon-dark.svg": artSvg(set.icon, { colors: light, title: NAME }),
  "ff-favicon-bordered.svg": artSvg(set.icon, { colors: dark, title: NAME }),
  "ff-icon-mark.svg": artSvg(set.icon, { colors: light, title: NAME }),
  "ff-icon-mono-black.svg": artSvg(set.icon, { mono: MIDNIGHT, title: NAME }),
  "ff-icon-mono-white.svg": artSvg(set.icon, { mono: "#FFFFFF", title: NAME }),

  // Horizontal lockup: tile beside FOR / EVER WARD.
  "ff-logo-horizontal-dark-bg.svg": artSvg(set.horizontal, { colors: dark, title: NAME, pad: 2 }),
  "ff-logo-horizontal-light-bg.svg": artSvg(set.horizontal, { colors: light, title: NAME, pad: 2 }),
  "ff-logo-primary-dark-bg.svg": artSvg(set.horizontal, { colors: dark, title: NAME, pad: 2 }),
  "ff-logo-primary-light-bg.svg": artSvg(set.horizontal, { colors: light, title: NAME, pad: 2 }),
  "ff-logo-mono-black.svg": artSvg(set.horizontal, { mono: MIDNIGHT, title: NAME, pad: 2 }),
  "ff-logo-mono-white.svg": artSvg(set.horizontal, { mono: "#FFFFFF", title: NAME, pad: 2 }),

  // Stacked lockup (the old files carried a tagline; Lamplight's stacked logo has none).
  "ff-logo-stacked-tagline-dark-bg.svg": artSvg(set.stacked, { colors: dark, title: NAME, pad: 2 }),
  "ff-logo-stacked-tagline-light-bg.svg": artSvg(set.stacked, { colors: light, title: NAME, pad: 2 }),

  "ff-watermark.svg": artSvg(set.icon, { mono: MIDNIGHT, title: NAME }).replace("<path", '<path opacity="0.08"'),

  // Social: a midnight card with the lockup and a marigold band.
  "ff-social-og-image.svg": canvas(
    1200,
    630,
    MIDNIGHT,
    placed(set.horizontal, { colors: dark, cx: 600, cy: 290, width: 880 }) +
      `<rect y="566" width="1200" height="64" fill="${MARIGOLD}"/>`,
    `${NAME}: the future belongs to our community`,
  ),
  "ff-social-profile-square.svg": canvas(
    1080,
    1080,
    MIDNIGHT,
    placed(set.icon, { colors: dark, cx: 540, cy: 540, width: 620 }),
    NAME,
  ),
};

for (const [name, svg] of Object.entries(files)) {
  writeFileSync(join(OUT, name), svg);
  console.log(`wrote ${name} (${svg.length} bytes)`);
}
console.log(`horizontal aspect ${(set.horizontal.w / set.horizontal.h).toFixed(2)}, stacked aspect ${(set.stacked.w / set.stacked.h).toFixed(2)}`);
