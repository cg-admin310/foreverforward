"use client";

// The one reward somebody is saving for. Littles and teens each keep their own.
// It's part of their save, so it follows them to another device.

import { useMemo } from "react";
import { updateLula, useLula } from "./progress";
import type { Side } from "./school";

export interface Goal {
  id: string;
  title: string;
  points: number;
}
export function useGoal(side: Side = "teen"): Goal | null {
  const g = useLula().goals[side];
  return useMemo(() => (g?.points ? { id: g.id, title: g.title, points: g.points } : null), [g]);
}
export function setGoal(g: Goal | null, side: Side = "teen") {
  updateLula((s) => ({ ...s, goals: { ...s.goals, [side]: { id: g?.id ?? "", title: g?.title ?? "", points: g?.points ?? 0, at: Date.now() } } }));
}
