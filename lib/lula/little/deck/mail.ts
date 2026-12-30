// Sky Mail: a new map every time. Time is counted in small whole parts, so
// halves, quarters and tenths always add up exactly.

import { shuffle } from "../games";

export interface Pad { x: number; y: number; name: string }
export interface Link { a: number; b: number; t: number }
export interface MailMap { pads: Pad[]; links: Link[]; from: number; to: number; /** Has to stop here on the way. */ via?: number; best: number }
export interface MailLevel { name: string; tell: string; pads: number; kind: "whole" | "half" | "tenth" | "quarter"; top: number; via?: boolean; /** Pads closed for weather. */ closed?: number }

export const MAIL: MailLevel[] = [
  { name: "Short hop", tell: "Whole minutes. Find the fastest way.", pads: 6, kind: "whole", top: 9 },
  { name: "Across town", tell: "A bigger map. The straight line isn't always the fast one.", pads: 8, kind: "whole", top: 12 },
  { name: "Pick up on the way", tell: "Stop at the gold pad before you finish.", pads: 8, kind: "whole", top: 12, via: true },
  { name: "Half minutes", tell: "Some trips end in a half.", pads: 8, kind: "half", top: 10 },
  { name: "Storm day", tell: "Two paths are closed. Go around.", pads: 9, kind: "whole", top: 25, closed: 2 },
  { name: "Tenths", tell: "Line up the decimal points when you add.", pads: 8, kind: "tenth", top: 6 },
  { name: "Quarter minutes", tell: "Four quarters make a whole minute.", pads: 8, kind: "quarter", top: 6 },
  { name: "Rush order", tell: "Decimals, one stop on the way, and a closed path.", pads: 9, kind: "tenth", top: 9, via: true, closed: 1 },
];
const PARTS = { whole: 1, half: 2, tenth: 10, quarter: 4 } as const;
const PLACES = ["The Center", "Tram Stop", "Library", "Solar Farm", "Data Center", "Bakery", "Clinic", "Rooftop Farm", "Arcade", "Workshop", "Pool", "Radio Station"];

export function minutes(t: number, kind: MailLevel["kind"]): string {
  if (kind === "tenth") return (t / 10).toFixed(1);
  if (kind === "whole") return `${t}`;
  const [w, r] = [Math.floor(t / PARTS[kind]), t % PARTS[kind]];
  const f = kind === "half" ? ["", "½"][r] : ["", "¼", "½", "¾"][r];
  return w ? `${w}${f}` : f || "0";
}
/** Reads what a kid typed: 7, 7.5, 7 1/2 and 7½ all work. */
export function readMinutes(text: string, kind: MailLevel["kind"]): number | null {
  const t = text.trim().replace(/minutes?|mins?/i, "").replace(/½/, " 1/2").replace(/¼/, " 1/4").replace(/¾/, " 3/4").trim();
  const m = /^(\d+)?\s*(?:(\d)\/(\d+))?$/.exec(t);
  let v = Number.NaN;
  if (m && (m[1] || m[2]) && m[3] !== "0") v = Number(m[1] ?? 0) + (m[2] ? Number(m[2]) / Number(m[3]) : 0);
  else if (/^\d*\.\d+$|^\d+\.$/.test(t)) v = Number(t);
  const parts = v * PARTS[kind];
  return Number.isFinite(v) ? (Math.abs(parts - Math.round(parts)) < 1e-6 ? Math.round(parts) : -1) : null;
}

export const linkOf = (m: MailMap, a: number, b: number) => m.links.findIndex((l) => (l.a === a && l.b === b) || (l.a === b && l.b === a));
function far(n: number, links: Link[], from: number): number[] {
  const d = Array<number>(n).fill(Infinity);
  d[from] = 0;
  for (let k = 0; k < n; k++) for (const l of links) {
    d[l.b] = Math.min(d[l.b], d[l.a] + l.t);
    d[l.a] = Math.min(d[l.a], d[l.b] + l.t);
  }
  return d;
}
const cross = (p: Pad, q: Pad, r: Pad) => (q.x - p.x) * (r.y - p.y) - (q.y - p.y) * (r.x - p.x);
const meet = (a: Pad, b: Pad, c: Pad, d: Pad) => cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
/** How close a line runs to a pad it doesn't stop at. */
const near = (a: Pad, b: Pad, p: Pad) => {
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const k = Math.max(0, Math.min(1, ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / len ** 2));
  return Math.hypot(p.x - a.x - k * (b.x - a.x), p.y - a.y - k * (b.y - a.y));
};

/** On a 400 by 300 map. Left to right, with no paths crossing. */
export function makeMap(level: MailLevel, rnd: () => number): MailMap & { shut: Link[] } {
  for (;;) {
    const names = shuffle(rnd, PLACES);
    const cols = level.pads <= 6 ? 4 : 5;
    const spots = shuffle(rnd, Array.from({ length: (cols - 2) * 3 }, (_, i) => ({ c: 1 + Math.floor(i / 3), r: i % 3 }))).slice(0, level.pads - 2);
    const wide = 320 / (cols - 1);
    const pads: Pad[] = [{ x: 40, y: 150, name: names[0] }, ...spots.map((s, i) => ({ x: 40 + s.c * wide + (rnd() - 0.5) * 16, y: 48 + s.r * 100 + (rnd() - 0.5) * 24, name: names[i + 1] })), { x: 360, y: 150, name: names[level.pads - 1] }];
    const pairs = pads.flatMap((_, a) => pads.slice(a + 1).map((__, k) => ({ a, b: a + 1 + k }))).sort((p, q) => Math.hypot(pads[p.a].x - pads[p.b].x, pads[p.a].y - pads[p.b].y) - Math.hypot(pads[q.a].x - pads[q.b].x, pads[q.a].y - pads[q.b].y));
    const all: Link[] = [];
    for (const { a, b } of pairs) {
      if (Math.hypot(pads[a].x - pads[b].x, pads[a].y - pads[b].y) > 165) continue;
      if (all.some((l) => meet(pads[a], pads[b], pads[l.a], pads[l.b]))) continue;
      if (pads.some((p, i) => i !== a && i !== b && near(pads[a], pads[b], p) < 26)) continue;
      const parts = PARTS[level.kind];
      const least = level.top > 20 ? 6 : 2;
      all.push({ a, b, t: Math.max(1, least * parts + Math.floor(rnd() * ((level.top - least) * parts + 1)) - (parts > 1 && rnd() < 0.5 ? 1 : 0)) });
    }
    const [from, to] = [0, pads.length - 1];
    const before = far(pads.length, all, from)[to];
    const shut = shuffle(rnd, all.filter((l) => l.a !== from && l.b !== to)).slice(0, level.closed ?? 0);
    const links = all.filter((l) => !shut.includes(l));
    const d0 = far(pads.length, links, from);
    if (d0.some((d) => d === Infinity) || all.length < pads.length + 1 || before === Infinity) continue;
    let via: number | undefined;
    let best = d0[to];
    if (level.via) {
      // The stop has to be out of the way, or it isn't a puzzle.
      const out = pads.map((_, i) => i).filter((i) => i !== from && i !== to && d0[i] + far(pads.length, links, i)[to] > best);
      if (!out.length) continue;
      via = out[Math.floor(rnd() * out.length)];
      best = d0[via] + far(pads.length, links, via)[to];
    }
    const m = { pads, links, from, to, via, best, shut };
    // If the way with the fewest stops is already the fastest, make another.
    const hops = far(pads.length, links.map((l) => ({ ...l, t: 1000 + l.t })), from)[to];
    if (via === undefined && hops % 1000 === best && pads.length > 6) continue;
    return m;
  }
}
export const timeOf = (m: MailMap, path: number[]) => path.slice(1).reduce((n, p, i) => n + m.links[linkOf(m, path[i], p)].t, 0);
