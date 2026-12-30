"use client";

// The one reward somebody is saving for. Littles and teens each
// keep their own. Kept on this device; nobody else sees it.

import { useMemo, useSyncExternalStore } from "react";
import type { Side } from "./school";

export interface Goal {
  id: string;
  title: string;
  points: number;
}
const KEYS = { teen: "lula:goal", little: "lula:goal:little" };
const listeners = new Set<() => void>();
const get = (side: Side) => {
  try {
    return localStorage.getItem(KEYS[side]) ?? "";
  } catch {
    return "";
  }
};
export function useGoal(side: Side = "teen"): Goal | null {
  const raw = useSyncExternalStore(
    (l) => {
      listeners.add(l);
      window.addEventListener("storage", l);
      return () => {
        listeners.delete(l);
        window.removeEventListener("storage", l);
      };
    },
    () => get(side),
    () => ""
  );
  return useMemo(() => {
    try {
      const g = JSON.parse(raw || "null");
      return typeof g?.id === "string" && typeof g.title === "string" && g.points > 0 ? { id: g.id, title: g.title.slice(0, 80), points: g.points } : null;
    } catch {
      return null;
    }
  }, [raw]);
}
export function setGoal(g: Goal | null, side: Side = "teen") {
  try {
    if (g) localStorage.setItem(KEYS[side], JSON.stringify({ id: g.id, title: g.title, points: g.points }));
    else localStorage.removeItem(KEYS[side]);
  } catch {
    // Private browsing: there's just nothing to remember.
  }
  listeners.forEach((l) => l());
}
