"use client";

// A player's points, looks and projects. Kept in this browser, with nothing
// that says who they are. Signed-in Lula members also get a copy on their
// account, so it follows them to another device.

import { useSyncExternalStore } from "react";
import type { BucketId } from "./buckets";
import { HAIR, NAME_A, NAME_B, SKIN } from "./catalog";
import { DAILY_FREE, MAX_CHARGE, PER_POINT, today } from "./charge";
import { DRONE_NAMES } from "./drone";
import { cleanSave, EMPTY_SAVE, mergeSaves, type LulaSave } from "./save";

let owner: string | null = null;
let current: LulaSave | null = null;
let push: ((s: LulaSave) => void) | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();
const GUEST = "lula:v1";
const key = () => (owner ? `${GUEST}:${owner}` : GUEST);

/** Somebody new: a random name, look and drone, so two friends never start out as twins. */
function newPlayer(): LulaSave {
  const any = (n: number) => Math.floor(Math.random() * n);
  return {
    ...EMPTY_SAVE,
    look: { skin: any(SKIN.length), hair: any(HAIR.length), top: any(3), bottom: any(3), shoes: any(2), extra: 0 },
    name: [any(NAME_A.length), any(NAME_B.length)],
    drone: { body: any(2), color: any(4), glow: any(2), prop: 0, topper: any(3), name: any(DRONE_NAMES.length) },
  };
}
function read(k = key()): LulaSave {
  try {
    const kept = localStorage.getItem(k);
    if (kept === null && k === GUEST) {
      const made = newPlayer();
      localStorage.setItem(k, JSON.stringify(made));
      return made;
    }
    return cleanSave(JSON.parse(kept ?? "null"));
  } catch {
    return EMPTY_SAVE;
  }
}
const get = () => (current ??= read());

function write(next: LulaSave, sync = true) {
  current = next;
  try {
    localStorage.setItem(key(), JSON.stringify(next));
  } catch {
    // Private browsing or full storage: it still counts until the tab closes.
  }
  listeners.forEach((l) => l());
  if (sync && push) {
    clearTimeout(timer);
    timer = setTimeout(() => push?.(get()), 1500);
  }
}

export function useLula(): LulaSave {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      const other = (e: StorageEvent) => {
        if (e.key !== key()) return;
        current = null;
        l();
      };
      window.addEventListener("storage", other);
      return () => {
        listeners.delete(l);
        window.removeEventListener("storage", other);
      };
    },
    get,
    () => EMPTY_SAVE
  );
}

export const updateLula = (change: (s: LulaSave) => LulaSave) => write(cleanSave(change(get())));

export function award(bucket: BucketId, points: number) {
  if (points <= 0) return;
  // Learning is what pays for play time.
  updateLula((s) => ({ ...s, points: { ...s.points, [bucket]: s.points[bucket] + Math.round(points) }, charge: Math.min(MAX_CHARGE, s.charge + Math.round(points) * PER_POINT) }));
}

/** Adds today's free play time, once a day. */
export function freshDay() {
  const day = today();
  if (get().day >= day) return;
  updateLula((s) => ({ ...s, day, charge: s.day === 0 ? s.charge : Math.max(s.charge, Math.min(MAX_CHARGE, s.charge + DAILY_FREE)) }));
}
export const spendCharge = (seconds: number) => updateLula((s) => ({ ...s, charge: Math.max(0, s.charge - seconds) }));

export const countPlay = (id: string) => updateLula((s) => ({ ...s, plays: { ...s.plays, [id]: (s.plays[id] ?? 0) + 1 } }));

export function finishJob(id: string) {
  updateLula((s) => ({ ...s, jobs: { ...s.jobs, [id]: (s.jobs[id] ?? 0) + 1 } }));
}
/** Keeps the first "before" and the best "after". */
export function saveCheck(course: string, when: 0 | 1, score: number) {
  updateLula((s) => {
    const [a, b] = s.checks[course] ?? [-1, -1];
    return { ...s, checks: { ...s.checks, [course]: when === 0 ? [a >= 0 ? a : score, b] : [a, Math.max(b, score)] } };
  });
}

/** Saves a score. Returns true when it beats the last best. */
export function saveBest(gameId: string, score: number): boolean {
  const before = get().best[gameId] ?? 0;
  if (score <= before) return false;
  updateLula((s) => ({ ...s, best: { ...s.best, [gameId]: score } }));
  return before > 0;
}

/** Marks something done once. Returns false if it already was. */
export function doneOnce(id: string): boolean {
  if (get().done.includes(id)) return false;
  updateLula((s) => ({ ...s, done: [...s.done, id] }));
  return true;
}

/** Switches to a signed-in member's own save. Points earned as a guest move over the first time. */
export function switchToAccount(memberId: string, server: LulaSave | null, save: (s: LulaSave) => void) {
  if (owner === memberId) return;
  const guest = read(GUEST);
  owner = memberId;
  push = save;
  current = null;
  if (server) write(mergeSaves(read(), server), false);
  else {
    write(mergeSaves(read(), guest));
    localStorage.removeItem(GUEST);
  }
}
export function switchToGuest() {
  if (!owner) return;
  owner = null;
  push = null;
  current = null;
  listeners.forEach((l) => l());
}
