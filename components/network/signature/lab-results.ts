"use client";

// What a learner did in each lab, kept on this device per enrollment, so the
// screen after the lesson can quote it ("From your lab: ...") or offer a way
// back to a lab that was skipped. Nothing here is sent to the server.

import { useCallback, useSyncExternalStore } from "react";
import type { LabResult } from "./steps";

type Results = Record<string, LabResult>;

const EMPTY: Results = {};
const cache = new Map<string, Results>();
const listeners = new Set<() => void>();

function read(key: string): Results {
  const hit = cache.get(key);
  if (hit) return hit;
  let parsed: Results = {};
  try {
    const raw = window.localStorage.getItem(key);
    const value = raw ? (JSON.parse(raw) as unknown) : null;
    if (value && typeof value === "object") {
      for (const [id, r] of Object.entries(value as Record<string, unknown>)) {
        const x = r as { finished?: unknown; proofs?: unknown } | null;
        if (x && typeof x.finished === "boolean" && Array.isArray(x.proofs)) {
          parsed[id] = { finished: x.finished, proofs: x.proofs.filter((p): p is string => typeof p === "string") };
        }
      }
    }
  } catch {
    parsed = {};
  }
  cache.set(key, parsed);
  return parsed;
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

export function useLabResults(enrollmentId: string) {
  const key = `ff-labs:${enrollmentId}`;
  const results = useSyncExternalStore(
    subscribe,
    () => read(key),
    () => EMPTY
  );
  const save = useCallback(
    (itemId: string, result: LabResult) => {
      const prev = read(key)[itemId];
      // A lab finished once stays finished: skipping past it on a later visit doesn't undo that.
      const merged: LabResult =
        prev?.finished && !result.finished ? prev : { finished: result.finished, proofs: result.proofs.slice(0, 6) };
      const next = { ...read(key), [itemId]: merged };
      cache.set(key, next);
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        // Without storage the quote just isn't shown after a refresh.
      }
      listeners.forEach((l) => l());
    },
    [key]
  );
  return [results, save] as const;
}
