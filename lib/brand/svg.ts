// Serializes logo art from lib/brand/mark.ts into standalone SVG markup, for
// the files in public/images/brand (scripts/brand/export-logos.ts).

import { toPath, type Art } from "./mark";

export interface SvgOptions {
  /** Tone colors for full-color art. */
  colors?: Record<string, string>;
  /** One-color art in this color instead. */
  mono?: string;
  /** Room around the art, in art units. */
  pad?: number;
  /** Accessible title. */
  title?: string;
}

/** The art's paths as SVG elements (no outer <svg>). */
export function artPaths(art: Art, opts: SvgOptions): string {
  if (opts.mono) return `<path d="${toPath(art.mono)}" fill="${opts.mono}" fill-rule="evenodd"/>`;
  const colors = opts.colors ?? {};
  return art.layers
    .map((l) => {
      const d = toPath(l.polys);
      const edge = l.edge
        ? `<path d="${d}" fill="${colors[l.edge.tone]}" stroke="${colors[l.edge.tone]}" stroke-width="${l.edge.width}" stroke-linejoin="round" fill-rule="evenodd"/>`
        : "";
      return `${edge}<path d="${d}" fill="${colors[l.tone]}" fill-rule="evenodd"/>`;
    })
    .join("");
}

/** A standalone SVG document for the art. */
export function artSvg(art: Art, opts: SvgOptions): string {
  const pad = opts.pad ?? 0;
  const w = art.w + pad * 2;
  const h = art.h + pad * 2;
  const title = opts.title ? `<title>${opts.title}</title>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-pad} ${-pad} ${round(w)} ${round(h)}" width="${round(w)}" height="${round(h)}" role="img"${opts.title ? ` aria-label="${opts.title}"` : ""}>${title}${artPaths(art, opts)}</svg>\n`;
}

/** Places art inside a canvas of the given size, centered on (cx, cy) and `width` wide. */
export function placed(art: Art, opts: SvgOptions & { cx: number; cy: number; width: number }): string {
  const s = opts.width / art.w;
  const x = opts.cx - opts.width / 2;
  const y = opts.cy - (art.h * s) / 2;
  return `<g transform="translate(${round(x)} ${round(y)}) scale(${round(s, 5)})">${artPaths(art, opts)}</g>`;
}

function round(n: number, places = 2): number {
  const f = 10 ** places;
  return Math.round(n * f) / f;
}
