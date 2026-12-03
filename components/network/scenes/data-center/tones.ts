// The few colors the data hall needs beyond the palette's own roles, worked
// out from the palette so they follow the course: cold air, warm air, fiber
// and the power busway. Plain math, no three.js: the Diagram imports this, and
// three.js must only load with the 3D view.

import type { ScenePalette } from "../theme";

export interface HallTones {
  /** Cold supply air: the course's signal when it's already a cool color, otherwise a cool blue at the signal's brightness. */
  cold: string;
  /** Hot exhaust air: the palette's warning color. */
  hot: string;
  /** Singlemode fiber jackets and trays are yellow everywhere (the same yellow as CABLE.fiber in kit.tsx). */
  fiber: string;
  /** The overhead power busway is a black steel duct (M.blackPlastic in kit.tsx). */
  busway: string;
}

const FIBER_YELLOW = "#E8B923";
/** A drive fault light: the steady amber servers use everywhere. */
export const AMBER = "#FFB000";
const BUSWAY_BLACK = "#1B1C1F";

function toHsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1, 7), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, s, l];
}

function fromHsl(h: number, s: number, l: number): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const hex = (x: number) =>
    Math.round(x * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`;
}

export function hallTones(palette: ScenePalette): HallTones {
  const [h, s, l] = toHsl(palette.signal);
  const cool = h > 160 && h < 260 && s > 0.4;
  return {
    cold: cool ? palette.signal : fromHsl(205, 0.85, Math.min(0.66, Math.max(0.55, l))),
    hot: palette.danger,
    fiber: FIBER_YELLOW,
    busway: BUSWAY_BLACK,
  };
}

/** `#rrggbb` plus a two-digit alpha, for SVG and CSS fills. */
export function withAlpha(hex: string, alpha: number): string {
  const a = Math.round(Math.max(0, Math.min(1, alpha)) * 255)
    .toString(16)
    .padStart(2, "0");
  return `${hex.slice(0, 7)}${a}`;
}
