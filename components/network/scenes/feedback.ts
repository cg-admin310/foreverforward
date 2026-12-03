"use client";

// Sound and a phone buzz for the labs: a short tone and a tap of vibration on
// a right answer, a low one on a wrong one, a little chord when a checklist or
// a challenge is done. Tones are made in the browser (no sound files), quiet,
// and one switch in every lab turns them off for good on this device.
// Vibration only works where the browser offers it (Android); elsewhere it's
// silently skipped.

import { useSyncExternalStore } from "react";

export type Cue = "right" | "wrong" | "done" | "fail" | "start";

const KEY = "ff-lab-sound";
const listeners = new Set<() => void>();
let enabledCache: boolean | null = null;
let ctx: AudioContext | null = null;

function readEnabled(): boolean {
  if (enabledCache !== null) return enabledCache;
  try {
    enabledCache = window.localStorage.getItem(KEY) !== "off";
  } catch {
    enabledCache = true;
  }
  return enabledCache;
}

export function setSoundEnabled(on: boolean) {
  enabledCache = on;
  try {
    window.localStorage.setItem(KEY, on ? "on" : "off");
  } catch {
    // Kept for this visit only.
  }
  listeners.forEach((l) => l());
}

/** Whether lab sounds are on, as React state that follows the switch. */
export function useSoundEnabled(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    readEnabled,
    () => false
  );
}

/** [frequency in Hz, start offset in seconds, length in seconds] */
type Note = [number, number, number];

const NOTES: Record<Cue, { notes: Note[]; wave: OscillatorType; buzz: number | number[] }> = {
  right: { notes: [[660, 0, 0.09], [990, 0.08, 0.12]], wave: "sine", buzz: 15 },
  wrong: { notes: [[196, 0, 0.18], [175, 0.12, 0.2]], wave: "triangle", buzz: [40, 50, 40] },
  done: { notes: [[523, 0, 0.12], [659, 0.1, 0.12], [784, 0.2, 0.12], [1047, 0.3, 0.28]], wave: "sine", buzz: [20, 40, 20, 40, 60] },
  fail: { notes: [[392, 0, 0.16], [330, 0.14, 0.16], [262, 0.28, 0.3]], wave: "triangle", buzz: [80, 60, 80] },
  start: { notes: [[523, 0, 0.08], [784, 0.09, 0.14]], wave: "sine", buzz: 20 },
};

/** Plays a cue: a tone (if sound is on) and a buzz (where the device can). Never throws. */
export function cue(kind: Cue) {
  if (typeof window === "undefined") return;
  const spec = NOTES[kind];
  try {
    // Browsers refuse a buzz before the page has been tapped (and log an error), so wait for one.
    const tapped = (navigator as Navigator & { userActivation?: { hasBeenActive: boolean } }).userActivation?.hasBeenActive ?? true;
    if (readEnabled() && tapped && typeof navigator.vibrate === "function") navigator.vibrate(spec.buzz);
  } catch {
    // Some browsers refuse vibration outside a tap; nothing to do.
  }
  if (!readEnabled()) return;
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx ??= new Ctor();
    if (ctx.state === "suspended") void ctx.resume();
    const now = ctx.currentTime;
    for (const [freq, at, len] of spec.notes) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = spec.wave;
      osc.frequency.value = freq;
      // A soft attack and release, so nothing clicks; quiet on purpose.
      gain.gain.setValueAtTime(0, now + at);
      gain.gain.linearRampToValueAtTime(0.07, now + at + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + at + len);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now + at);
      osc.stop(now + at + len + 0.02);
    }
  } catch {
    // No audio on this device: the lab works the same without it.
  }
}
