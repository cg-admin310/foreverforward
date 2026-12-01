// Colors for the robot's arena, taken from the scene's palette so a themed or
// sponsored course gets an arena that matches, while keeping the one contrast
// the line sensors depend on: a pale mat with near-black tape.

import type { ScenePalette } from "../theme";

/** Mixes two #RRGGBB colors: 0 gives `a`, 1 gives `b`. */
export function mix(a: string, b: string, t: number): string {
  const ch = (hex: string, i: number) => parseInt(hex.slice(1 + i * 2, 3 + i * 2), 16) || 0;
  const out = [0, 1, 2].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t));
  return `#${out.map((v) => Math.max(0, Math.min(255, v)).toString(16).padStart(2, "0")).join("")}`;
}

/** A lamp is warm white and a wooden block is wood in any theme: these are materials, not theme colors. */
export const LAMP_LIGHT = "#FFE08A";
export const WOOD = "#7A5A40";
export const WOOD_EDGE = "#3E2C1E";

export interface ArenaColors {
  /** The mat in the diagram: the palette's lightest tone. */
  mat: string;
  /** The mat under the 3D stage's lights: a step darker, so it doesn't glare. */
  matLit: string;
  grid: string;
  gridBold: string;
  /** The tape: the palette's darkest tone. */
  tape: string;
  /** Dashed guides drawn on the mat: the start position and an idle finish ring. */
  mark: string;
  /** The block in the diagram. */
  block: string;
  blockEdge: string;
  lamp: string;
  lampEdge: string;
  /** The robot in the diagram. */
  robot: string;
  robotEdge: string;
  wheel: string;
  /** The off state of a sensor dot. */
  idle: string;
}

export function arenaColors(palette: ScenePalette): ArenaColors {
  return {
    mat: mix(palette.text, palette.muted, 0.22),
    matLit: mix(palette.text, palette.muted, 0.75),
    grid: mix(palette.muted, palette.bg, 0.2),
    gridBold: mix(palette.muted, palette.bg, 0.36),
    tape: palette.bg,
    mark: palette.body,
    block: palette.body,
    blockEdge: palette.raised,
    lamp: LAMP_LIGHT,
    lampEdge: mix(LAMP_LIGHT, palette.bg, 0.45),
    robot: palette.raised,
    robotEdge: mix(palette.muted, palette.bg, 0.15),
    wheel: palette.bg,
    idle: palette.body,
  };
}
