// Starter hero sketches for the printing hero on a proposal page, and the
// step that turns any drawing into a grid of filled cells to print.
//
// Each sketch draws in a 100 by 140 box with plain canvas calls, filled, the
// way a kid fills in a drawing. The grid is what the 3D figure is built from:
// one column per filled cell, so any drawing, however messy, prints.

export const GRID_W = 50;
export const GRID_H = 70;

export interface Sketch {
  id: string;
  name: string;
  draw: (ctx: CanvasRenderingContext2D) => void;
}

const circle = (ctx: CanvasRenderingContext2D, x: number, y: number, r: number) => {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
};

const poly = (ctx: CanvasRenderingContext2D, pts: [number, number][]) => {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  ctx.fill();
};

const limb = (ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number, w: number) => {
  ctx.lineWidth = w;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
};

export const SKETCHES: Sketch[] = [
  {
    id: "cape",
    name: "Cape hero",
    draw: (ctx) => {
      // Cape behind, flaring out
      poly(ctx, [
        [38, 44],
        [62, 44],
        [80, 118],
        [50, 110],
        [20, 118],
      ]);
      circle(ctx, 50, 26, 13); // head
      poly(ctx, [
        [37, 42],
        [63, 42],
        [60, 86],
        [40, 86],
      ]); // body
      limb(ctx, 40, 48, 20, 22, 9); // fist up
      circle(ctx, 19, 19, 6.5);
      limb(ctx, 60, 50, 74, 72, 9); // other arm down
      limb(ctx, 45, 84, 41, 126, 10); // legs
      limb(ctx, 55, 84, 59, 126, 10);
      poly(ctx, [
        [33, 126],
        [47, 126],
        [47, 134],
        [33, 134],
      ]); // boots
      poly(ctx, [
        [53, 126],
        [67, 126],
        [67, 134],
        [53, 134],
      ]);
    },
  },
  {
    id: "robot",
    name: "Robot hero",
    draw: (ctx) => {
      limb(ctx, 50, 6, 50, 18, 3); // antenna
      circle(ctx, 50, 6, 4);
      poly(ctx, [
        [34, 16],
        [66, 16],
        [66, 42],
        [34, 42],
      ]); // head
      poly(ctx, [
        [46, 42],
        [54, 42],
        [54, 48],
        [46, 48],
      ]); // neck
      poly(ctx, [
        [28, 48],
        [72, 48],
        [70, 92],
        [30, 92],
      ]); // body
      limb(ctx, 28, 54, 14, 78, 10); // arms
      limb(ctx, 72, 54, 86, 78, 10);
      circle(ctx, 13, 81, 6);
      circle(ctx, 87, 81, 6);
      poly(ctx, [
        [34, 92],
        [46, 92],
        [46, 128],
        [34, 128],
      ]); // legs
      poly(ctx, [
        [54, 92],
        [66, 92],
        [66, 128],
        [54, 128],
      ]);
      poly(ctx, [
        [28, 126],
        [48, 126],
        [48, 134],
        [28, 134],
      ]);
      poly(ctx, [
        [52, 126],
        [72, 126],
        [72, 134],
        [52, 134],
      ]);
    },
  },
  {
    id: "wings",
    name: "Winged hero",
    draw: (ctx) => {
      // Wings spread wide behind
      poly(ctx, [
        [46, 50],
        [6, 26],
        [12, 50],
        [4, 62],
        [16, 70],
        [10, 84],
        [46, 74],
      ]);
      poly(ctx, [
        [54, 50],
        [94, 26],
        [88, 50],
        [96, 62],
        [84, 70],
        [90, 84],
        [54, 74],
      ]);
      circle(ctx, 50, 30, 12); // head
      poly(ctx, [
        [39, 44],
        [61, 44],
        [64, 90],
        [36, 90],
      ]); // body and tunic
      limb(ctx, 45, 88, 42, 128, 10);
      limb(ctx, 55, 88, 58, 128, 10);
      poly(ctx, [
        [34, 126],
        [47, 126],
        [47, 134],
        [34, 134],
      ]);
      poly(ctx, [
        [53, 126],
        [66, 126],
        [66, 134],
        [53, 134],
      ]);
    },
  },
];

export type Grid = boolean[][]; // [row from top][column]

/**
 * Draw something into a GRID_W by GRID_H grid. `paint` draws in a w by h box;
 * the drawing is scaled to fit with a little margin. Cells more than about
 * a third covered count as filled.
 */
export function rasterize(paint: (ctx: CanvasRenderingContext2D) => void, w = 100, h = 140): Grid {
  const scale = 4; // supersample, then average
  const canvas = document.createElement("canvas");
  canvas.width = GRID_W * scale;
  canvas.height = GRID_H * scale;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return emptyGrid();
  const fit = Math.min((canvas.width * 0.92) / w, (canvas.height * 0.94) / h);
  ctx.setTransform(fit, 0, 0, fit, (canvas.width - w * fit) / 2, (canvas.height - h * fit) / 2);
  ctx.fillStyle = "#000";
  ctx.strokeStyle = "#000";
  paint(ctx);
  const data = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  const grid: Grid = [];
  for (let r = 0; r < GRID_H; r++) {
    const row: boolean[] = [];
    for (let c = 0; c < GRID_W; c++) {
      let sum = 0;
      for (let y = 0; y < scale; y++)
        for (let x = 0; x < scale; x++) sum += data[((r * scale + y) * canvas.width + (c * scale + x)) * 4 + 3];
      row.push(sum / (scale * scale * 255) > 0.35);
    }
    grid.push(row);
  }
  return grid;
}

export function emptyGrid(): Grid {
  return Array.from({ length: GRID_H }, () => Array.from({ length: GRID_W }, () => false));
}

export const filledCount = (g: Grid) => g.reduce((n, row) => n + row.filter(Boolean).length, 0);

/**
 * A drawing as a printable grid: strokes are thickened so thin lines still
 * print, and the result is trimmed and re-centered. Returns null when there's
 * too little to print.
 */
export function gridFromStrokes(strokes: [number, number][][], w: number, h: number): Grid | null {
  if (!strokes.some((s) => s.length)) return null;
  // Fit the drawing's own bounds, not the pad's, so a small drawing still fills the figure.
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const s of strokes)
    for (const [x, y] of s) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  const bw = Math.max(20, x1 - x0);
  const bh = Math.max(28, y1 - y0);
  const pad = Math.max(bw, bh) * 0.06;
  const line = Math.max(bw / GRID_W, bh / GRID_H) * 2.6;
  const grid = rasterize(
    (ctx) => {
      ctx.translate(-x0 + pad, -y0 + pad);
      ctx.lineWidth = line;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const s of strokes) {
        if (s.length === 1) {
          ctx.beginPath();
          ctx.arc(s[0][0], s[0][1], line / 2, 0, Math.PI * 2);
          ctx.fill();
          continue;
        }
        ctx.beginPath();
        s.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.stroke();
      }
    },
    bw + pad * 2,
    bh + pad * 2
  );
  void w;
  void h;
  return filledCount(grid) >= 40 ? grid : null;
}
