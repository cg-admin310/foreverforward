// A short tune for each world, played with the page's own small sounds. No
// files. It goes quiet at a password door so the microphone hears only the
// reader, and it follows the page's mute button.

import type { WorldId } from "@/lib/lula/little/hop";
import { audio, synth } from "@/lib/lula/sound";

/** Notes are steps above middle C. Each row is one bar of eight. */
interface Song {
  bpm: number;
  wave: OscillatorType;
  lead: (number | null)[];
  /** One low note for each bar. */
  bass: number[];
}
const _ = null;
const SONGS: Record<WorldId, Song> = {
  // Bright and bouncy.
  hills: {
    bpm: 124, wave: "triangle", bass: [-12, -15, -17, -12],
    lead: [4, 7, _, 4, 0, _, 4, 7, 9, _, 7, _, 4, _, _, _, 2, 5, _, 2, -1, _, 2, 5, 7, _, 4, _, 0, _, _, _],
  },
  // Low and pushing.
  lava: {
    bpm: 116, wave: "square", bass: [-15, -17, -19, -20],
    lead: [9, _, 12, 9, 4, _, 9, _, 7, _, 11, 7, 2, _, 7, _, 5, _, 9, 5, 0, _, 5, _, 4, _, 8, _, 11, _, 16, _],
  },
  // Floating up and down.
  dock: {
    bpm: 108, wave: "sine", bass: [-10, -12, -14, -15],
    lead: [2, 5, 9, 12, 9, 5, 2, _, 0, 4, 7, 11, 7, 4, 0, _, -2, 2, 5, 9, 5, 2, -2, _, -3, 1, 4, 9, 4, _, 9, _],
  },
};
const hz = (step: number) => 261.63 * 2 ** (step / 12);

export interface Tune {
  stop: () => void;
  /** Faster, with a harder beat, for the Grump King. */
  fast: (on: boolean) => void;
  /** Quiet for a while, keeping its place. */
  hush: (on: boolean) => void;
}
/** Call from a tap or a key press: browsers keep sound off until then. */
export function tune(world: WorldId): Tune {
  const song = SONGS[world];
  let [step, next, fast, quiet] = [0, 0, false, false];
  const id = setInterval(() => {
    const c = audio();
    if (quiet || document.hidden) return void (next = 0);
    const len = 30 / song.bpm / (fast ? 1.18 : 1);
    if (next < c.currentTime) next = c.currentTime + 0.06;
    while (next < c.currentTime + 0.3) {
      const [n, beat] = [song.lead[step], step % 8];
      if (n !== null) synth.tone(next, hz(n), hz(n), len * 1.6, song.wave === "square" ? 0.028 : 0.06, song.wave);
      if (beat === 0 || beat === 3 || beat === 6) {
        const low = hz(song.bass[step >> 3] + (beat === 6 ? 7 : 0));
        synth.tone(next, low, low, len * 1.8, 0.1, "triangle");
      }
      if (beat === 0 || (fast && beat === 2) || (fast && beat === 6)) synth.tone(next, 140, 44, 0.18, 0.2);
      if (beat === 4) synth.noise(next, 0.11, 0.07, 1500);
      if (beat % 2) synth.noise(next, 0.035, fast ? 0.05 : 0.03, 7000);
      next += len;
      step = (step + 1) % 32;
    }
  }, 80);
  return { stop: () => clearInterval(id), fast: (on) => void (fast = on), hush: (on) => void (quiet = on) };
}
