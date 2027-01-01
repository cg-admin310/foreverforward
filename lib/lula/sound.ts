"use client";

// Small synthesized sounds. No files, and nothing plays until someone taps.

import { useSyncExternalStore } from "react";

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let muted: boolean | null = null;
const listeners = new Set<() => void>();

const isMuted = () => {
  if (muted === null) {
    try {
      muted = localStorage.getItem("lula:mute") === "1";
    } catch {
      muted = false;
    }
  }
  return muted;
};
export function useMuted(): [boolean, () => void] {
  const m = useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    isMuted,
    () => false
  );
  return [
    m,
    () => {
      muted = !m;
      try {
        localStorage.setItem("lula:mute", muted ? "1" : "0");
      } catch {}
      if (master) master.gain.value = muted ? 0 : 0.6;
      listeners.forEach((l) => l());
    },
  ];
}

/** Call from a tap or key press: browsers keep audio off until then. */
export function audio(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = isMuted() ? 0 : 0.6;
    master.connect(ctx.destination);
    noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.3, ctx.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

/** Everything scheduled and not finished, so it can be cut off. */
const playing = new Set<AudioScheduledSourceNode>();
const track = (n: AudioScheduledSourceNode) => {
  playing.add(n);
  n.onended = () => playing.delete(n);
};
/** Stops every sound, including the ones still to come. */
export function quiet() {
  for (const n of playing) n.stop();
  playing.clear();
}

function tone(at: number, from: number, to: number, len: number, gain: number, type: OscillatorType = "sine") {
  const c = audio();
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, to), at + len);
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + len);
  o.connect(g).connect(master!);
  o.start(at);
  o.stop(at + len);
  track(o);
}
function noise(at: number, len: number, gain: number, high: number) {
  const c = audio();
  const s = c.createBufferSource();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  s.buffer = noiseBuffer;
  f.type = "highpass";
  f.frequency.value = high;
  g.gain.setValueAtTime(gain, at);
  g.gain.exponentialRampToValueAtTime(0.001, at + len);
  s.connect(f).connect(g).connect(master!);
  s.start(at);
  s.stop(at + len);
  track(s);
}

/** The two raw sounds, for a game that plays its own tune. Times are the audio clock's. */
export const synth = { tone, noise };

export const drum = {
  kick: (at: number) => tone(at, 150, 42, 0.28, 0.9),
  snare: (at: number) => (noise(at, 0.16, 0.45, 1400), tone(at, 210, 120, 0.1, 0.3, "triangle")),
  hat: (at: number) => noise(at, 0.05, 0.3, 7000),
  bass: (at: number) => tone(at, 82, 78, 0.5, 0.6, "triangle"),
};
export const sfx = {
  /** One note, for a tune. */
  note: (hz: number) => tone(audio().currentTime, hz, hz, 0.42, 0.3, "triangle"),
  right: () => {
    const t = audio().currentTime;
    tone(t, 520, 520, 0.1, 0.25, "triangle");
    tone(t + 0.08, 780, 780, 0.18, 0.25, "triangle");
  },
  wrong: () => tone(audio().currentTime, 170, 110, 0.22, 0.3, "triangle"),
  /** A part clicking on. */
  snap: () => {
    const t = audio().currentTime;
    noise(t, 0.05, 0.4, 2600);
    tone(t, 240, 420, 0.09, 0.35, "triangle");
    tone(t + 0.07, 640, 640, 0.12, 0.2, "triangle");
  },
  off: () => tone(audio().currentTime, 420, 240, 0.1, 0.22, "triangle"),
  splash: () => {
    const t = audio().currentTime;
    noise(t, 0.3, 0.5, 700);
    tone(t, 260, 60, 0.3, 0.3);
  },
  slip: () => {
    const t = audio().currentTime;
    [0, 0.28, 0.56].forEach((d) => tone(t + d, 90, 170, 0.22, 0.25, "sawtooth"));
  },
  /** Mango going up and over. */
  hop: () => {
    const t = audio().currentTime;
    noise(t, 0.28, 0.12, 1800);
    tone(t, 300, 760, 0.3, 0.2);
  },
  /** The little bell over a store's door. */
  door: () => {
    const t = audio().currentTime;
    tone(t, 1568, 1568, 0.5, 0.14);
    tone(t + 0.14, 1319, 1319, 0.6, 0.12);
  },
  /** The register opening. */
  sale: () => {
    const t = audio().currentTime;
    noise(t, 0.09, 0.3, 2400);
    tone(t + 0.1, 1760, 1760, 0.4, 0.16, "triangle");
    tone(t + 0.18, 2217, 2217, 0.55, 0.16, "triangle");
  },
  down: () => tone(audio().currentTime, 420, 60, 0.9, 0.28, "triangle"),
  beep: () => {
    const t = audio().currentTime;
    tone(t, 880, 880, 0.08, 0.18, "square");
    tone(t + 0.12, 1180, 1180, 0.12, 0.18, "square");
  },
  tick: () => tone(audio().currentTime, 900, 900, 0.03, 0.12, "square"),
  win: () => {
    const t = audio().currentTime;
    [392, 494, 587, 784].forEach((f, i) => tone(t + i * 0.1, f, f, 0.28, 0.25, "triangle"));
  },
};
