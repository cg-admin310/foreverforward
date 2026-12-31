import type { Look } from "@/lib/lula/catalog";
import type { DroneLook } from "@/lib/lula/drone";
import type { Question } from "@/lib/lula/math";
import type { Part } from "@/lib/lula/skyline";

export interface GameProps {
  /** The game's over. `points` go in the bucket (60 at most, none for fun games); `score` is what you try to beat. */
  onDone: (r: { score: number; points: number; note: string; check?: { right: number; of: number; mode: string; level?: string }; missed?: Missed[]; big?: string }) => void;
  race?: Race;
  /** Skyline Run: start on your feet or in the air. */
  first?: Part;
}
/** Something they got wrong, to go over once the clock is off. */
export interface Missed {
  ask: string;
  answer: string;
  /** How you'd get there. */
  how: string;
}
/** Where somebody is in a race you can see them in, besides how far along. All numbers, so it can go to friends. */
export interface RacePose {
  u: number;
  h: number;
  /** What they're doing: a place in the game's own list. */
  m: number;
  /** Their time once they've finished, or 0. Before the start it's the seconds they still have to wait, below 0. */
  t: number;
}
/** A live race with friends from the Center. */
export interface Race {
  /** Everyone gets the same layout. */
  seed: number;
  gates: Question[];
  rivals: () => { id: string; name: string; dist: number; pose?: RacePose; look?: Look; drone?: DroneLook }[];
  report: (dist: number, pose?: RacePose) => void;
  /** Your place in the row at the start, and how many are in it. */
  lane?: () => [mine: number, of: number];
}
