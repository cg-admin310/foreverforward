// The reward somebody is saving for, as it's kept in their save. Littles and
// teens each have one. Clearing it keeps the time, so an older pick on another
// device can't bring it back.

import type { Side } from "./school";

export interface Kept {
  id: string;
  title: string;
  /** What it costs. 0 means they let it go. */
  points: number;
  at: number;
}
export type Goals = Partial<Record<Side, Kept>>;

export function cleanGoals(input: unknown): Goals {
  const from = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
  const out: Goals = {};
  for (const side of ["little", "teen"] as const) {
    const g = from[side] as Partial<Kept> | null | undefined;
    if (!g || typeof g !== "object" || typeof g.id !== "string" || typeof g.title !== "string" || !Number.isFinite(g.points) || !Number.isFinite(g.at)) continue;
    out[side] = { id: g.id.slice(0, 64), title: g.title.slice(0, 80), points: Math.max(0, Math.min(1_000_000, Math.floor(g.points!))), at: Math.max(0, Math.floor(g.at!)) };
  }
  return out;
}

/** The newest pick wins on every device. */
export function mergeGoals(a: Goals = {}, b: Goals = {}): Goals {
  const out = { ...b };
  for (const side of ["little", "teen"] as const) if (a[side] && a[side].at >= (b[side]?.at ?? 0)) out[side] = a[side];
  return out;
}
