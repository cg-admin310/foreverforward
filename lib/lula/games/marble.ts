// Marble Deck: the boards. `#` wall, `.` floor, `o` a hole, `S` start, `G` the way out, `*` a gem.
// Anything off the edge of a board is a drop, too. scripts/check-games.ts proves each one can be finished.

export const DECKS: string[][] = [
  [
    "###########",
    "#S..#....*#",
    "#...#.....#",
    "#...#..#..#",
    "#......#..#",
    "#..*...#..#",
    "#####..#..#",
    "#*.....#.G#",
    "###########",
  ],
  [
    "###########",
    "#S...o...*#",
    "#....o....#",
    "#.........#",
    "#..oo..oo.#",
    "#.........#",
    "#*...o....#",
    "#....o...G#",
    "###########",
  ],
  [
    "S..oooo.*..",
    "...oooo....",
    "...........",
    "...oooo....",
    "*..oooo.ooo",
    "...oooo.ooo",
    "ooo.ooo...o",
    "ooo.......o",
    "ooo.ooo..G*",
  ],
  [
    "#########oo",
    "#S......#oo",
    "#.####..#oo",
    "#.#*.#.....",
    "#.#..#.ooo.",
    "#....#.o*o.",
    "####.#.o.o.",
    "oooo...o.G.",
    "oooo.*.o...",
  ],
  [
    "S.........*",
    "oooooooooo.",
    "*........o.",
    ".ooooooo.o.",
    ".o.G...o.o.",
    ".o.ooo...o.",
    ".o.....o.o.",
    ".ooooooo...",
    "........*oo",
  ],
  [
    "S.o.*.o.o.*",
    "..o...o.o..",
    ".....o.....",
    "o.o.....o.o",
    "..*.o.o....",
    ".o.......o.",
    "....o.o.o..",
    "o.o.......o",
    "*...o.o...G",
  ],
];

export interface Deck {
  w: number;
  h: number;
  at: (c: number, r: number) => string;
  start: [number, number];
  goal: [number, number];
  gems: [number, number][];
}

export function deck(n: number): Deck {
  const rows = DECKS[n];
  const [h, w] = [rows.length, rows[0].length];
  const at = (c: number, r: number) => (r < 0 || r >= h || c < 0 || c >= w ? "o" : rows[r][c]);
  const find = (ch: string) => {
    const out: [number, number][] = [];
    rows.forEach((row, r) => [...row].forEach((x, c) => x === ch && out.push([c, r])));
    return out;
  };
  return { w, h, at, start: find("S")[0], goal: find("G")[0], gems: find("*") };
}

/** Every square the marble can roll to from the start, without crossing a wall or a hole. */
export function reach(d: Deck) {
  const seen = new Set<string>([d.start.join()]);
  const todo = [d.start];
  while (todo.length) {
    const [c, r] = todo.pop()!;
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const [nc, nr] = [c + dc, r + dr];
      const ch = d.at(nc, nr);
      if (ch === "#" || ch === "o" || seen.has(`${nc},${nr}`)) continue;
      seen.add(`${nc},${nr}`);
      todo.push([nc, nr]);
    }
  }
  return seen;
}
