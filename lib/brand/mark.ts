// Logo geometry for the three brand directions on the brand board.
//
// Every mark and every letter of every wordmark is built here from polygons
// (curves are sampled into points), so the output is plain filled SVG paths:
// no live <text>, no strokes that thin out, no gradients. Each art piece also
// carries a one-color version for single-thread embroidery and stamps.
//
// Paths render with fill-rule="evenodd": a shape's holes are just more
// polygons inside it, and no two polygons of one layer overlap.

import type { DirectionId } from "./directions";

export type Pt = readonly [number, number];
export type Poly = Pt[];

export interface Layer {
  /** Key into the direction's logo color scheme. */
  tone: string;
  polys: Poly[];
  /** Optional outline painted under the fill (varsity felt edge). */
  edge?: { tone: string; width: number };
}

export interface Art {
  w: number;
  h: number;
  layers: Layer[];
  /** Same art in one color. */
  mono: Poly[];
}

export interface LogoSet {
  icon: Art;
  wordmark: Art;
  horizontal: Art;
  stacked: Art;
  /** Colors per tone on a dark ground and on a light ground (max three each). */
  schemes: { dark: Record<string, string>; light: Record<string, string> };
}

/* ------------------------------------------------------------------ */
/* Geometry helpers                                                     */
/* ------------------------------------------------------------------ */

/** Corner roles: c convex corner, k concave corner, b bowl (big curve), h counter of a bowl, x leave sharp. */
type Role = "c" | "k" | "b" | "h" | "x";
type V = readonly [number, number, Role];
interface Corner {
  mode: "round" | "cut";
  r: number;
}
type Corners = Partial<Record<Role, Corner>>;

const ARC_STEP = Math.PI / 18;

/** Rounds or cuts the corners of a polygon by role, sharing short edges fairly between neighbours. */
function soften(vs: readonly V[], corners: Corners): Poly {
  const n = vs.length;
  const geo = vs.map((p, i) => {
    const a = vs[(i - 1 + n) % n];
    const b = vs[(i + 1) % n];
    const ux = a[0] - p[0];
    const uy = a[1] - p[1];
    const la = Math.hypot(ux, uy);
    const vx = b[0] - p[0];
    const vy = b[1] - p[1];
    const lb = Math.hypot(vx, vy);
    const u: Pt = [ux / la, uy / la];
    const v: Pt = [vx / lb, vy / lb];
    const th = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
    const c = corners[p[2]];
    let want = 0;
    if (c && c.r > 0 && th > 1e-3 && th < Math.PI - 1e-3) {
      want = c.mode === "round" ? c.r / Math.tan(th / 2) : c.r;
    }
    return { u, v, la, lb, th, c, want };
  });

  const out: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const g = geo[i];
    const p = vs[i];
    if (!g.c || g.want <= 0) {
      out.push([p[0], p[1]]);
      continue;
    }
    const prev = geo[(i - 1 + n) % n].want;
    const next = geo[(i + 1) % n].want;
    const sharePrev = prev > 0 ? g.want / (g.want + prev) : 0.98;
    const shareNext = next > 0 ? g.want / (g.want + next) : 0.98;
    const d = Math.min(g.want, g.la * sharePrev, g.lb * shareNext);
    const t1: Pt = [p[0] + g.u[0] * d, p[1] + g.u[1] * d];
    const t2: Pt = [p[0] + g.v[0] * d, p[1] + g.v[1] * d];
    if (g.c.mode === "cut") {
      out.push(t1, t2);
      continue;
    }
    const r = d * Math.tan(g.th / 2);
    const bx = g.u[0] + g.v[0];
    const by = g.u[1] + g.v[1];
    const bl = Math.hypot(bx, by);
    const dist = r / Math.sin(g.th / 2);
    const cx = p[0] + (bx / bl) * dist;
    const cy = p[1] + (by / bl) * dist;
    const a1 = Math.atan2(t1[1] - cy, t1[0] - cx);
    let delta = Math.atan2(t2[1] - cy, t2[0] - cx) - a1;
    while (delta > Math.PI) delta -= 2 * Math.PI;
    while (delta < -Math.PI) delta += 2 * Math.PI;
    const steps = Math.max(2, Math.ceil(Math.abs(delta) / ARC_STEP));
    for (let s = 0; s <= steps; s++) {
      const a = a1 + (delta * s) / steps;
      out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
    }
  }
  return out;
}

function circle(cx: number, cy: number, r: number, steps = 96): Poly {
  const out: Pt[] = [];
  for (let i = 0; i < steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}

function mapPolys(polys: Poly[], f: (p: Pt) => Pt): Poly[] {
  return polys.map((poly) => poly.map(f));
}

function move(polys: Poly[], dx: number, dy: number, s = 1): Poly[] {
  return mapPolys(polys, ([x, y]) => [x * s + dx, y * s + dy]);
}

/** Line through a and b intersected with line through c and d. */
function intersect(a: Pt, b: Pt, c: Pt, d: Pt): Pt {
  const x1 = a[0], y1 = a[1], x2 = b[0], y2 = b[1];
  const x3 = c[0], y3 = c[1], x4 = d[0], y4 = d[1];
  const den = (x1 - x2) * (y3 - y4) - (y1 - y2) * (x3 - x4);
  const t = ((x1 - x3) * (y3 - y4) - (y1 - y3) * (x3 - x4)) / den;
  return [x1 + t * (x2 - x1), y1 + t * (y2 - y1)];
}

function bounds(polys: Poly[]): { x0: number; y0: number; x1: number; y1: number } {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const poly of polys)
    for (const [x, y] of poly) {
      x0 = Math.min(x0, x);
      y0 = Math.min(y0, y);
      x1 = Math.max(x1, x);
      y1 = Math.max(y1, y);
    }
  return { x0, y0, x1, y1 };
}

const fmt = (n: number) => {
  const r = Math.round(n * 100) / 100;
  return Object.is(r, -0) ? "0" : String(r);
};

/** Polygons to an SVG path `d` (render with fill-rule="evenodd"). */
export function toPath(polys: Poly[]): string {
  return polys
    .map((poly) => "M" + poly.map(([x, y]) => `${fmt(x)} ${fmt(y)}`).join("L") + "Z")
    .join("");
}

/* ------------------------------------------------------------------ */
/* Letters                                                              */
/* ------------------------------------------------------------------ */

interface TypeStyle {
  H: number;
  /** Vertical stem width. */
  S: number;
  /** Horizontal bar thickness. */
  T: number;
  widths: Record<string, number>;
  tracking: number;
  space: number;
  corners: Corners;
  /** Center of E/F middle bar as a share of H, and F/E middle arm length as a share of width. */
  mid: number;
  arm: number;
  /** Diagonal letters: horizontal width of a diagonal stroke, and the flat at a V's point. */
  s1: number;
  bw: number;
  /** W: where the two bottom points sit, as a share of width. */
  wq: number;
  a: { mode: "diag"; bar: number } | { mode: "rect"; cut: number; bar: number };
  r: { bowl: number; legX: number; legW: number };
  /** Forward lean: x shift per unit of height. */
  skew?: number;
}

interface Glyph {
  w: number;
  polys: Poly[];
}

function glyph(ch: string, st: TypeStyle): Glyph {
  const { H, S, T } = st;
  const W = st.widths[ch];
  const sm = (vs: V[]) => soften(vs, st.corners);
  const m = H * st.mid - T / 2;
  const f = W * st.arm;

  switch (ch) {
    case "F":
      return {
        w: W,
        polys: [
          sm([
            [0, 0, "c"], [W, 0, "c"], [W, T, "c"], [S, T, "k"], [S, m, "k"], [f, m, "c"],
            [f, m + T, "c"], [S, m + T, "k"], [S, H, "c"], [0, H, "c"],
          ]),
        ],
      };
    case "E":
      return {
        w: W,
        polys: [
          sm([
            [0, 0, "c"], [W, 0, "c"], [W, T, "c"], [S, T, "k"], [S, m, "k"], [f, m, "c"],
            [f, m + T, "c"], [S, m + T, "k"], [S, H - T, "k"], [W, H - T, "c"], [W, H, "c"], [0, H, "c"],
          ]),
        ],
      };
    case "O":
      return {
        w: W,
        polys: [
          sm([[0, 0, "b"], [W, 0, "b"], [W, H, "b"], [0, H, "b"]]),
          sm([[S, T, "h"], [W - S, T, "h"], [W - S, H - T, "h"], [S, H - T, "h"]]),
        ],
      };
    case "D":
      return {
        w: W,
        polys: [
          sm([[0, 0, "c"], [W, 0, "b"], [W, H, "b"], [0, H, "c"]]),
          sm([[S, T, "x"], [W - S, T, "h"], [W - S, H - T, "h"], [S, H - T, "x"]]),
        ],
      };
    case "R": {
      const b = H * st.r.bowl;
      const lx = st.r.legX;
      const lw = st.r.legW;
      return {
        w: W,
        polys: [
          sm([
            [0, 0, "c"], [W, 0, "b"], [W, b, "b"], [lx + lw, b, "k"], [W, H, "c"], [W - lw, H, "c"],
            [lx, b, "k"], [S, b, "k"], [S, H, "c"], [0, H, "c"],
          ]),
          sm([[S, T, "x"], [W - S, T, "h"], [W - S, b - T, "h"], [S, b - T, "x"]]),
        ],
      };
    }
    case "V": {
      const { s1, bw } = st;
      const t = (W / 2 - s1) / (W / 2 - bw / 2);
      return {
        w: W,
        polys: [
          sm([
            [0, 0, "c"], [s1, 0, "c"], [W / 2, H * t, "x"], [W - s1, 0, "c"], [W, 0, "c"],
            [W / 2 + bw / 2, H, "c"], [W / 2 - bw / 2, H, "c"],
          ]),
        ],
      };
    }
    case "W": {
      const { s1, bw } = st;
      const mw = s1;
      const b1 = W * st.wq - bw / 2;
      const apex = intersect([s1, 0], [b1 + s1, H], [b1 + bw - mw, H], [W / 2 - mw / 2, 0]);
      const notch = intersect([b1 + bw, H], [W / 2 + mw / 2, 0], [W - b1 - bw, H], [W / 2 - mw / 2, 0]);
      return {
        w: W,
        polys: [
          sm([
            [0, 0, "c"], [s1, 0, "c"], [apex[0], apex[1], "x"], [W / 2 - mw / 2, 0, "c"],
            [W / 2 + mw / 2, 0, "c"], [W - apex[0], apex[1], "x"], [W - s1, 0, "c"], [W, 0, "c"],
            [W - b1, H, "c"], [W - b1 - bw, H, "c"], [notch[0], notch[1], "x"], [b1 + bw, H, "c"],
            [b1, H, "c"],
          ]),
        ],
      };
    }
    case "A": {
      if (st.a.mode === "diag") {
        const { s1, bw } = st;
        const ct = H * st.a.bar;
        const cb = ct + T;
        const xl = (y: number) => s1 + ((H - y) / H) * (W / 2 - bw / 2);
        const yA = H - ((W / 2 - s1) * H) / (W / 2 - bw / 2);
        return {
          w: W,
          polys: [
            sm([
              [0, H, "c"], [W / 2 - bw / 2, 0, "c"], [W / 2 + bw / 2, 0, "c"], [W, H, "c"],
              [W - s1, H, "c"], [W - xl(cb), cb, "k"], [xl(cb), cb, "k"], [s1, H, "c"],
            ]),
            [[W / 2, yA], [W - xl(ct), ct], [xl(ct), ct]],
          ],
        };
      }
      const c = st.a.cut;
      const ct = H * st.a.bar;
      const cb = ct + T;
      const k = c + S * Math.SQRT2;
      const yL = k - S;
      const topX = k - T;
      const hole: Pt[] =
        topX < W / 2 - 2
          ? [[S, ct], [S, yL], [topX, T], [W - topX, T], [W - S, yL], [W - S, ct]]
          : [[S, ct], [S, yL], [W / 2, k - W / 2], [W - S, yL], [W - S, ct]];
      return {
        w: W,
        polys: [
          sm([
            [0, H, "c"], [0, c, "x"], [c, 0, "x"], [W - c, 0, "x"], [W, c, "x"], [W, H, "c"],
            [W - S, H, "c"], [W - S, cb, "k"], [S, cb, "k"], [S, H, "c"],
          ]),
          hole,
        ],
      };
    }
    default:
      throw new Error(`No glyph for ${ch}`);
  }
}

interface LineSet {
  w: number;
  h: number;
  polys: Poly[];
  boxes: { ch: string; x: number; w: number }[];
}

/** Sets a line of capitals. `tracking` overrides the style's letter spacing. */
function setLine(text: string, st: TypeStyle, tracking = st.tracking): LineSet {
  let x = 0;
  const polys: Poly[] = [];
  const boxes: LineSet["boxes"] = [];
  const chars = [...text];
  chars.forEach((ch, i) => {
    if (ch === " ") {
      x += st.space;
      return;
    }
    const g = glyph(ch, st);
    polys.push(...move(g.polys, x, 0));
    boxes.push({ ch, x, w: g.w });
    x += g.w;
    if (i < chars.length - 1 && chars[i + 1] !== " ") x += tracking;
  });
  const lean = st.skew ?? 0;
  const out = lean ? mapPolys(polys, ([px, py]) => [px + (st.H - py) * lean, py]) : polys;
  return { w: x + st.H * lean, h: st.H, polys: out, boxes };
}

/** Sets two lines and spreads the shorter one so both end flush. */
function setJustified(a: string, b: string, st: TypeStyle): [LineSet, LineSet] {
  const la = setLine(a, st);
  const lb = setLine(b, st);
  const target = Math.max(la.w, lb.w);
  const fit = (line: LineSet, text: string) => {
    if (line.w >= target - 0.01) return line;
    const gaps = text.replace(/ /g, "").length - 1;
    return setLine(text, st, st.tracking + (target - line.w) / gaps);
  };
  return [fit(la, a), fit(lb, b)];
}

/* ------------------------------------------------------------------ */
/* Composition                                                          */
/* ------------------------------------------------------------------ */

interface Part {
  art: Art;
  x: number;
  y: number;
  s: number;
}

function compose(parts: Part[], w: number, h: number): Art {
  const layers: Layer[] = [];
  const mono: Poly[] = [];
  for (const { art, x, y, s } of parts) {
    for (const l of art.layers) {
      layers.push({
        tone: l.tone,
        polys: move(l.polys, x, y, s),
        edge: l.edge ? { tone: l.edge.tone, width: l.edge.width * s } : undefined,
      });
    }
    mono.push(...move(art.mono, x, y, s));
  }
  return { w, h, layers, mono };
}

function simpleArt(set: { w: number; h: number; polys: Poly[] }, tone: string): Art {
  return { w: set.w, h: set.h, layers: [{ tone, polys: set.polys }], mono: set.polys };
}

/** Icon beside the wordmark; the wordmark is scaled to `wordH` and centered on the icon. */
function horizontal(icon: Art, word: Art, wordH: number, gap: number): Art {
  const s = wordH / word.h;
  const w = icon.w + gap + word.w * s;
  return compose(
    [
      { art: icon, x: 0, y: 0, s: 1 },
      { art: word, x: icon.w + gap, y: (icon.h - wordH) / 2, s },
    ],
    w,
    icon.h,
  );
}

/** Icon centered over a block of type that is `blockW` wide. */
function stacked(icon: Art, block: Art, blockW: number, gap: number): Art {
  const s = blockW / block.w;
  const w = Math.max(icon.w, blockW);
  const h = icon.h + gap + block.h * s;
  return compose(
    [
      { art: icon, x: (w - icon.w) / 2, y: 0, s: 1 },
      { art: block, x: (w - blockW) / 2, y: icon.h + gap, s },
    ],
    w,
    h,
  );
}

function twoLines(a: LineSet, b: LineSet, lineGap: number, tone: string): Art {
  const polys = [...a.polys, ...move(b.polys, 0, a.h + lineGap)];
  return simpleArt({ w: Math.max(a.w, b.w), h: a.h + lineGap + b.h, polys }, tone);
}

/* ------------------------------------------------------------------ */
/* A. Breakaway: the loop, with one piece breaking out ahead            */
/* ------------------------------------------------------------------ */

const condensed: TypeStyle = {
  H: 100,
  S: 19,
  T: 17,
  widths: { F: 46, O: 54, R: 54, E: 46, V: 58, W: 88, A: 56, D: 54 },
  tracking: 14,
  space: 44,
  corners: { c: { mode: "cut", r: 2.5 }, b: { mode: "round", r: 16 }, h: { mode: "round", r: 6 } },
  mid: 0.5,
  arm: 0.86,
  s1: 21,
  bw: 17,
  wq: 0.25,
  a: { mode: "rect", cut: 22, bar: 0.55 },
  r: { bowl: 0.56, legX: 23, legW: 20 },
};

/** A ring band from angle a0 to a1 (radians, clockwise on screen). */
function band(cx: number, cy: number, ri: number, ro: number, a0: number, a1: number): Poly {
  const steps = Math.max(8, Math.ceil(Math.abs(a1 - a0) / (Math.PI / 60)));
  const out: Pt[] = [];
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    out.push([cx + ro * Math.cos(a), cy + ro * Math.sin(a)]);
  }
  for (let i = steps; i >= 0; i--) {
    const a = a0 + ((a1 - a0) * i) / steps;
    out.push([cx + ri * Math.cos(a), cy + ri * Math.sin(a)]);
  }
  return out;
}

/** Scales and centers polygons into a square box of `size`. */
function fitSquare(groups: Poly[][], size = 100): Poly[][] {
  const b = bounds(groups.flat());
  const s = size / Math.max(b.x1 - b.x0, b.y1 - b.y0);
  const dx = (size - (b.x1 - b.x0) * s) / 2 - b.x0 * s;
  const dy = (size - (b.y1 - b.y0) * s) / 2 - b.y0 * s;
  return groups.map((g) => move(g, dx, dy, s));
}

function breakaway(): LogoSet {
  // The loop (forever) with one piece breaking out ahead of it (forward).
  const deg = Math.PI / 180;
  const ro = 40;
  const ri = 24;
  const gap0 = -100 * deg;
  const gap1 = -14 * deg;
  const ring = band(50, 50, ri, ro, gap1, gap0 + 2 * Math.PI);
  const mid = (gap0 + gap1) / 2;
  const half = 17 * deg;
  const out = 17;
  const piece = move([band(50, 50, ri, ro, mid - half, mid + half)], Math.cos(mid) * out, Math.sin(mid) * out)[0];
  const [ringFit, pieceFit] = fitSquare([[ring], [piece]]);

  const icon: Art = {
    w: 100,
    h: 100,
    layers: [
      { tone: "mark", polys: ringFit },
      { tone: "tip", polys: pieceFit },
    ],
    mono: [...ringFit, ...pieceFit],
  };

  const word = simpleArt(setLine("FOREVER FORWARD", condensed), "word");
  const [l1, l2] = setJustified("FOREVER", "FORWARD", condensed);
  const block = twoLines(l1, l2, 26, "word");

  return {
    icon,
    wordmark: word,
    horizontal: horizontal(icon, word, 40, 30),
    stacked: stacked(icon, block, 200, 30),
    schemes: {
      dark: { mark: "#EDBE3A", tip: "#41E0FF", word: "#F4F5F6" },
      light: { mark: "#121211", tip: "#EDBE3A", word: "#121211" },
    },
  };
}

/* ------------------------------------------------------------------ */
/* B. Lamplight: FOR, once, opening into EVER and WARD                  */
/* ------------------------------------------------------------------ */

const wideBig: TypeStyle = {
  H: 100,
  S: 14,
  T: 13,
  widths: { F: 60, O: 102, R: 74 },
  tracking: 12,
  space: 40,
  corners: { b: { mode: "round", r: 999 }, h: { mode: "round", r: 999 } },
  mid: 0.5,
  arm: 0.86,
  s1: 17,
  bw: 15,
  wq: 0.25,
  a: { mode: "diag", bar: 0.62 },
  r: { bowl: 0.56, legX: 28, legW: 18 },
};

const wideSmall: TypeStyle = {
  H: 44,
  S: 9,
  T: 8,
  widths: { E: 34, V: 46, R: 38, W: 66, A: 48, D: 42 },
  tracking: 7,
  space: 20,
  corners: { b: { mode: "round", r: 999 }, h: { mode: "round", r: 999 } },
  mid: 0.5,
  arm: 0.86,
  s1: 11,
  bw: 10,
  wq: 0.25,
  a: { mode: "diag", bar: 0.62 },
  r: { bowl: 0.56, legX: 15, legW: 11 },
};

function lamplight(): LogoSet {
  const big = setLine("FOR", wideBig);
  const [ever, ward] = setJustified("EVER", "WARD", wideSmall);
  const gap = 14;
  const rowX = big.w + gap;
  const o = big.boxes.find((b) => b.ch === "O")!;
  const lampR = (Math.min(o.w / 2 - wideBig.S, 50 - wideBig.T)) * 0.4;
  const lamp = circle(o.x + o.w / 2, 50, lampR, 64);
  const letters = [...big.polys, ...move(ever.polys, rowX, 0), ...move(ward.polys, rowX, 56)];
  const word: Art = {
    w: rowX + Math.max(ever.w, ward.w),
    h: 100,
    layers: [
      { tone: "word", polys: letters },
      { tone: "lamp", polys: [lamp] },
    ],
    mono: [...letters, lamp],
  };

  const tile = soften(
    [[0, 0, "b"], [100, 0, "b"], [100, 100, "b"], [0, 100, "b"]],
    { b: { mode: "round", r: 22 } },
  );
  const F = soften(
    [
      [26, 22, "x"], [74, 22, "x"], [74, 37, "x"], [42, 37, "x"], [42, 48, "x"], [58, 48, "x"],
      [58, 63, "x"], [42, 63, "x"], [42, 78, "x"], [26, 78, "x"],
    ],
    {},
  );
  const dot = circle(70, 55.5, 7.5, 48);
  const icon: Art = {
    w: 100,
    h: 100,
    layers: [
      { tone: "tile", polys: [tile] },
      { tone: "glyph", polys: [F] },
      { tone: "dot", polys: [dot] },
    ],
    mono: [tile, F, dot],
  };

  return {
    icon,
    wordmark: word,
    horizontal: horizontal(icon, word, 64, 28),
    stacked: stacked(icon, word, 260, 30),
    schemes: {
      light: { tile: "#0F1E45", glyph: "#F5F7FC", dot: "#F2A93B", word: "#0F1E45", lamp: "#F2A93B" },
      dark: { tile: "#F2A93B", glyph: "#0F1E45", dot: "#0F1E45", word: "#F5F7FC", lamp: "#F2A93B" },
    },
  };
}

/* ------------------------------------------------------------------ */
/* C. Home Team: the 4F varsity patch                                   */
/* ------------------------------------------------------------------ */

const LEAN = Math.tan((11 * Math.PI) / 180);

const varsity: TypeStyle = {
  H: 100,
  S: 27,
  T: 23,
  widths: { F: 60, O: 76, R: 74, E: 60, V: 82, W: 120, A: 80, D: 74 },
  tracking: 9,
  space: 36,
  corners: { c: { mode: "cut", r: 8 }, b: { mode: "cut", r: 24 }, h: { mode: "cut", r: 9 } },
  mid: 0.5,
  arm: 0.84,
  s1: 30,
  bw: 26,
  wq: 0.26,
  a: { mode: "rect", cut: 28, bar: 0.56 },
  r: { bowl: 0.58, legX: 31, legW: 29 },
  skew: LEAN,
};

/** The 4F monogram: the 4's top runs into the F's flag and its crossbar becomes the F's arm. */
function monogram(): Poly[] {
  const sL = 42;
  const sR = 63;
  const top = 18; // F flag thickness
  const barY = 42;
  const barB = 60;
  const dw = 23; // horizontal thickness of the 4's diagonal
  const innerX = (y: number) => (sL - dw) * (1 - y / barY) + dw;
  const outer = soften(
    [
      [sL - dw, 0, "c"], [100, 0, "c"], [100, top, "c"], [sR, top, "k"], [sR, barY, "k"],
      [90, barY, "c"], [90, barB, "c"], [sR, barB, "k"], [sR, 100, "c"], [sL, 100, "c"],
      [sL, barB, "k"], [0, barB, "c"], [0, barY, "x"],
    ],
    { c: { mode: "cut", r: 6 } },
  );
  const hole: Poly = [
    [innerX(top), top],
    [sL, top],
    [sL, barY],
    [dw, barY],
  ];
  return mapPolys([outer, hole], ([x, y]) => [x + (100 - y) * LEAN, y]);
}

function homeTeam(): LogoSet {
  const mono4f = monogram();
  const b = bounds(mono4f);
  const size = 54;
  const s = size / (b.y1 - b.y0);
  const mw = (b.x1 - b.x0) * s;
  const letters = move(mono4f, 50 - mw / 2 - b.x0 * s, 50 - size / 2 - b.y0 * s, s);
  const outer = circle(50, 50, 50, 128);
  const field = circle(50, 50, 43, 128);
  const icon: Art = {
    w: 100,
    h: 100,
    layers: [
      { tone: "rim", polys: [outer] },
      { tone: "field", polys: [field] },
      { tone: "letter", polys: letters, edge: { tone: "edge", width: 5 } },
    ],
    mono: [outer, field, ...letters],
  };

  const word = simpleArt(setLine("FOREVER FORWARD", varsity), "word");
  const [l1, l2] = setJustified("FOREVER", "FORWARD", varsity);
  const block = twoLines(l1, l2, 22, "word");

  return {
    icon,
    wordmark: word,
    horizontal: horizontal(icon, word, 40, 26),
    stacked: stacked(icon, block, 210, 26),
    schemes: {
      light: { rim: "#1C1915", field: "#FF4A1C", letter: "#FFFFFF", edge: "#1C1915", word: "#1C1915" },
      dark: { rim: "#FFFFFF", field: "#FF4A1C", letter: "#FFFFFF", edge: "#1C1915", word: "#FFFFFF" },
    },
  };
}

/* ------------------------------------------------------------------ */

export const logos: Record<DirectionId, LogoSet> = {
  a: breakaway(),
  b: lamplight(),
  c: homeTeam(),
};

/** Picks the dark or light scheme for a ground color. */
export function schemeFor(set: LogoSet, ground: string): Record<string, string> {
  const h = ground.replace("#", "");
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const bl = parseInt(h.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * bl) / 255;
  return lum < 0.55 ? set.schemes.dark : set.schemes.light;
}
