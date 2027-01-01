// Help for the grown-up: one entry for each week, in the same order as the
// lessons. Only the parent pages read it, so it never loads for a kid.

export interface Help {
  /** The refresher: how it works, for somebody who last did it years ago. */
  idea: string;
  /** What kids often get wrong, and what to say. */
  stuck: string;
  /** Five minutes away from the screen. */
  home: string;
}
/** One week to a line: "idea | stuck | home" */
export const help = (lines: string): Help[] =>
  lines.trim().split("\n").map((l) => {
    const [idea, stuck, home] = l.split("|").map((x) => x.trim());
    return { idea, stuck, home };
  });
