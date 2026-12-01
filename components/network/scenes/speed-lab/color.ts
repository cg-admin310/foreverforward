// Lane colors for the speed lab, derived from the course palette so nothing
// here is hard-coded. Download is the signal color. Upload gets a second hue,
// picked to sit as far as possible from the signal, danger and OK colors so it
// never reads as a state. Pure functions: safe in the Diagram (no three.js).

import type { ScenePalette } from "../theme";

type HSL = [number, number, number];

function hexToHsl(hex: string): HSL {
  const n = hex.replace("#", "");
  const r = parseInt(n.slice(0, 2), 16) / 255;
  const g = parseInt(n.slice(2, 4), 16) / 255;
  const b = parseInt(n.slice(4, 6), 16) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h /= 6;
  return [h * 360, s, l];
}

function hslToHex([h, s, l]: HSL): string {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  const hex = (x: number) => Math.round(x * 255).toString(16).padStart(2, "0");
  return `#${hex(f(0))}${hex(f(8))}${hex(f(4))}`.toUpperCase();
}

const dist = (a: number, b: number) => {
  const d = Math.abs(a - b) % 360;
  return d > 180 ? 360 - d : d;
};

export interface LaneColors {
  down: string;
  up: string;
}

export function laneColors(palette: ScenePalette): LaneColors {
  const signal = hexToHsl(palette.signal);
  const avoid = [signal[0], hexToHsl(palette.danger)[0], hexToHsl(palette.ok)[0]];
  let best = 0;
  let bestScore = -1;
  for (let h = 0; h < 360; h += 5) {
    // A small lean toward blue-violet, which never means "broken" or "fine".
    const score = Math.min(...avoid.map((a) => dist(h, a))) + (h >= 220 && h <= 300 ? 5 : 0);
    if (score > bestScore) {
      bestScore = score;
      best = h;
    }
  }
  return {
    down: palette.signal,
    // Light enough to read as text on the dark stage.
    up: hslToHex([best, 0.9, Math.max(0.72, signal[2])]),
  };
}
