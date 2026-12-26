// Rogue robots. "The Static", a stray signal, scrambles them. You don't break
// them: a pulse clears the signal and they go back to being helpful.
// Where each one is comes only from the job's seed and the clock, so everyone
// on a crew sees the same robots in the same places without sending them.

import { rng } from "@/lib/lula/math";
import { jobSpot } from "./world";
import type { Job } from "./jobs";

export interface Bot {
  kind: Job["rogue"];
  hp: number;
  a: number;
  w: number;
  r: number;
  beat: number;
}
export const BOT_NAMES: Record<Job["rogue"], string> = { scrapper: "Scrapper", buzzer: "Buzzer", glitch: "Glitch" };
const HP = { scrapper: 3, buzzer: 2, glitch: 4 };

export function botsFor(j: Job, seed: number): Bot[] {
  const r = rng(seed ^ 0x51a7);
  return Array.from({ length: j.waves }, () => {
    const kind = r() < 0.7 ? j.rogue : (["scrapper", "buzzer"] as const)[Math.floor(r() * 2)];
    return { kind, hp: HP[kind], a: r() * 6.28, w: 0.22 + r() * 0.3, r: 7.5 + r() * 6, beat: 2.4 + r() * 1.4 };
  });
}
/** They patrol an arc on the open side of the building. `t` is seconds since the job started. */
export function botAt(b: Bot, i: number, id: Job["id"], t: number): { x: number; z: number; lift: number } {
  const s = jobSpot(id);
  const a = s.face + Math.PI + Math.sin(t * b.w + b.a) * 1.7;
  const r = b.r + Math.sin(t * b.w * 1.7 + i) * 2;
  return { x: s.x + Math.sin(a) * r, z: s.z + Math.cos(a) * r, lift: b.kind === "buzzer" ? 2.6 + Math.sin(t * 2 + i) * 0.5 : b.kind === "glitch" ? 0.5 + Math.sin(t * 1.5 + i) * 0.15 : 0 };
}
export const FIGHT_R = 28;
export const REACH = 24;
export const SHIELD = 4;
export const DOWN_SECS = 3;
