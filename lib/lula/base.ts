// What the home base needs to know: what the planet would like today, and how
// far along somebody is on the way to their own game in the arcade.

import { academyCourse } from "./academy";
import type { BucketId } from "./buckets";
import { GAMES } from "./catalog";
import type { LulaSave } from "./save";

export interface Wish {
  id: string;
  name: string;
  bucket: BucketId;
  /** What the planet is after, in a few words. */
  wants: string;
  href: string;
}
const WANTS: Record<BucketId, string> = { math: "wants to stack something up", words: "wants a good story", science: "wants to see how something works", talk: "wants some company", mind: "wants a quiet minute" };
const LEARN = GAMES.filter((g) => !g.fun);
/** Three things it wants today, each from a different subject. The same all day, and different tomorrow. */
export function wishes(day: number): Wish[] {
  const out: Wish[] = [];
  for (let k = 0; out.length < 3; k++) {
    const g = LEARN[(day * 3 + k) % LEARN.length];
    if (!out.some((w) => w.bucket === g.bucket)) out.push({ id: g.id, name: g.name, bucket: g.bucket, wants: WANTS[g.bucket], href: `/lula/play/${g.id}` });
  }
  return out;
}

/** The course that opens the arcade, and the score out of 100 that passes it. */
export const MAKER_COURSE = "make-game";
export const PASS = 60;
export const finishedMaker = (s: Pick<LulaSave, "done">) => s.done.includes(`course:${MAKER_COURSE}`);
export const passedMaker = (s: Pick<LulaSave, "done" | "checks">) => finishedMaker(s) && (s.checks[MAKER_COURSE]?.[1] ?? -1) >= PASS;
export const makerLessons = (s: Pick<LulaSave, "done">) => {
  const all = academyCourse(MAKER_COURSE)!.lessons;
  return { did: all.filter((l) => s.done.includes(`l:${MAKER_COURSE}:${l.id}`)).length, of: all.length };
};
