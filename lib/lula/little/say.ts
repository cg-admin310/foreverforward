"use client";

// Reads out loud with the voice already on the device. Nothing is sent anywhere.

import { useSyncExternalStore } from "react";

const KEY = "lula:read";
let on: boolean | null = null;
const listeners = new Set<() => void>();
const get = () => {
  if (on === null) {
    try {
      on = localStorage.getItem(KEY) !== "0";
    } catch {
      on = true;
    }
  }
  return on;
};

export function hush() {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}
/** `ask` means they tapped the speaker, so it talks even when reading is switched off.
 *  `onWord` hears which letter the voice has reached, and -1 when it stops. */
export function say(text: string, ask = false, onWord?: (at: number) => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window) || (!ask && !get())) return;
  hush();
  const u = new SpeechSynthesisUtterance(text.replace(/(\d+)\/(\d+)/g, "$1 out of $2"));
  u.lang = "en-US";
  u.rate = 0.88;
  if (onWord) {
    u.onboundary = (e) => e.name === "word" && onWord(e.charIndex);
    u.onend = u.onerror = () => onWord(-1);
  }
  window.speechSynthesis.speak(u);
}
export function useReading(): [boolean, () => void] {
  const v = useSyncExternalStore((l) => (listeners.add(l), () => void listeners.delete(l)), get, () => true);
  return [
    v,
    () => {
      on = !v;
      try {
        localStorage.setItem(KEY, on ? "1" : "0");
      } catch {}
      if (!on) hush();
      listeners.forEach((l) => l());
    },
  ];
}
