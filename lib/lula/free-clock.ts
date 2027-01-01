"use client";

// How much of today's free turn is used. Kept in this browser only: today's date
// and a number of seconds. Nothing is sent anywhere.

import { useEffect, useSyncExternalStore } from "react";
import { FREE_SECONDS } from "./free-time";

const KEY = "lula_free";
const hear = new Set<() => void>();
/** For browsers that won't keep anything: it still counts until the page is reloaded. */
let memory = "";
const today = () => new Date().toLocaleDateString("en-CA");
function read() {
  let kept = memory;
  try {
    kept = localStorage.getItem(KEY) ?? memory;
  } catch {}
  const [day, secs] = kept.split(" ");
  return day === today() ? Math.max(0, Number(secs) || 0) : 0;
}
function listen(f: () => void) {
  hear.add(f);
  window.addEventListener("storage", f);
  return () => {
    hear.delete(f);
    window.removeEventListener("storage", f);
  };
}

/** Seconds of today's free turn left. They only run down while `counting`, and never in a hidden tab. */
export function useFreeTime(counting: boolean) {
  const left = Math.max(0, FREE_SECONDS - useSyncExternalStore(listen, read, () => 0));
  const run = counting && left > 0;
  useEffect(() => {
    if (!run) return;
    const t = setInterval(() => {
      if (document.hidden) return;
      memory = `${today()} ${read() + 1}`;
      try {
        localStorage.setItem(KEY, memory);
      } catch {}
      hear.forEach((f) => f());
    }, 1000);
    return () => clearInterval(t);
  }, [run]);
  return left;
}
