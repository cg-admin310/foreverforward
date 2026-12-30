"use client";

// What a kid has done on the Full Sync page: armor on, computer parts found, game open.
// It lasts as long as the page does. Nothing is saved and nothing is sent.

import { useSyncExternalStore } from "react";
import type { CrewId } from "./full-sync";

export interface SyncState {
  /** Armor that stays on, because they tapped. */
  armor: CrewId[];
  /** The kid the mouse is over. Their armor is on until it leaves. */
  over: CrewId | null;
  /** Which of the ten computer parts they found, in the order they found them. */
  found: number[];
  /** All ten parts have come together and it turned on. */
  built: boolean;
  /** Goes up by one each time they want to watch it again. */
  show: number;
  playing: boolean;
  /** The 3D world has drawn its first picture, so the flat stand-ins can go. */
  live: boolean;
}
const START: SyncState = { armor: [], over: null, found: [], built: false, show: 0, playing: false, live: false };
let now = START;
const listeners = new Set<() => void>();
export const sync = {
  get: () => now,
  set(next: Partial<SyncState>) {
    now = { ...now, ...next };
    listeners.forEach((l) => l());
  },
  reset() {
    now = START;
  },
};
export const useSync = () => useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), sync.get, () => START);

const ears = new Set<() => void>();
/** Tell the SOLO something good just happened. It may drop by to cheer. */
export const callSolo = () => ears.forEach((go) => go());
export const onCall = (go: () => void) => {
  ears.add(go);
  return () => void ears.delete(go);
};
