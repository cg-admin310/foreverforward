"use client";

// The SOLO a younger kid picked to go around with. It reads things out loud and
// waits on every page. Kept on this device; it isn't points or progress.

import { useSyncExternalStore } from "react";

export type SoloId = "pip" | "echo" | "skim" | "sprig";
export const SOLOS: { id: SoloId; name: string; is: string; hello: string; color: string }[] = [
  { id: "pip", name: "Pip", is: "Hears trouble first", hello: "Hi! I'm Pip. These ears hear everything. Where are we going first?", color: "#FFE49A" },
  { id: "echo", name: "Echo", is: "Copies what you need", hello: "Hey, I'm Echo. If you need two of something, ask me. Where are we going first?", color: "#FFC3A6" },
  { id: "skim", name: "Skim", is: "Reaches high places", hello: "I'm Skim. If it's up high, I can reach it. Where are we going first?", color: "#B5E2FF" },
  { id: "sprig", name: "Sprig", is: "Finds hidden things", hello: "Hello, I'm Sprig. I look under everything. Where are we going first?", color: "#BFF0A8" },
];
const KEY = "lula:solo";
let now: SoloId | null = null;
const listeners = new Set<() => void>();
const get = (): SoloId => {
  if (now) return now;
  let kept: string | null = null;
  try {
    kept = localStorage.getItem(KEY);
  } catch {}
  return (now = SOLOS.find((s) => s.id === kept)?.id ?? "pip");
};
export function pickSolo(id: SoloId) {
  now = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {}
  listeners.forEach((l) => l());
}
export function useSolo() {
  const id = useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), get, () => "pip" as const);
  return SOLOS.find((s) => s.id === id)!;
}
