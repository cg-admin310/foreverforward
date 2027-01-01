// LULA Center lets a visitor look around for a little while before it asks them
// to sign in. The seconds are kept for the visit, so a reload doesn't start over.

import { useEffect, useSyncExternalStore } from "react";

export const LOOK_SECONDS = 90;
const KEY = "lula_look";
const hear = new Set<() => void>();
let used: number | null = null;
const read = () => {
  if (used === null)
    try {
      used = Math.max(0, Number(sessionStorage.getItem(KEY)) || 0);
    } catch {
      used = 0;
    }
  return used;
};
const listen = (f: () => void) => (hear.add(f), () => void hear.delete(f));

/** Seconds left. They only run down while `moving`. */
export function useLookAround(guest: boolean, moving: boolean) {
  const gone = useSyncExternalStore(listen, read, () => 0);
  const left = Math.max(0, LOOK_SECONDS - gone);
  const run = guest && moving && left > 0;
  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => {
      if (document.hidden) return;
      used = read() + 1;
      try {
        sessionStorage.setItem(KEY, String(used));
      } catch {
        /* Private windows: it still counts on this page. */
      }
      hear.forEach((f) => f());
    }, 1000);
    return () => clearInterval(t);
  }, [run]);
  return left;
}
