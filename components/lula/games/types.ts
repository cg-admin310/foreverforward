import type { Question } from "@/lib/lula/math";

export interface GameProps {
  /** The game's over. `points` go in the bucket (60 at most, none for fun games); `score` is what you try to beat. */
  onDone: (r: { score: number; points: number; note: string }) => void;
  race?: Race;
}
/** A live race with friends from the Center. */
export interface Race {
  /** Everyone gets the same layout. */
  seed: number;
  gates: Question[];
  rivals: () => { id: string; name: string; dist: number }[];
  report: (dist: number) => void;
}
