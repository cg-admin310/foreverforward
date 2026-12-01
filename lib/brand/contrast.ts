// WCAG 2.x contrast math for the brand board.

export type PairKind = "text" | "large" | "ui";

/** Minimum ratio for each kind of use: body text, large text (24px+, or 18.66px+ bold), UI parts and graphics. */
export const REQUIRED: Record<PairKind, number> = { text: 4.5, large: 3, ui: 3 };

function channel(v: number): number {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

export function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

export function passes(ratio: number, kind: PairKind): boolean {
  return ratio >= REQUIRED[kind];
}
