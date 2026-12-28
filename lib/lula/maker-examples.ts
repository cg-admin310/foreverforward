// Finished little games to open, play and change. Each one teaches one idea.
// Each has been played through to the end by a script, so they can all be won.

import type { GameData } from "./maker";

export const EXAMPLES: { id: string; name: string; about: string; data: GameData }[] = [
  {
    id: "first-run",
    name: "Rooftop run",
    about: "Gaps, spikes and gems. Move one gap and see how the whole run changes.",
    data: {
      v: 1, view: "side", theme: 2, hero: 2, speed: 2, jump: 2, hearts: 3, rules: [],
      levels: [
        [
          "................................",
          "................................",
          "................................",
          "................................",
          "................................",
          "......o..............o..........",
          ".....................###........",
          "..........o.......o.............",
          ".S...........^.............^..G.",
          "#######..#######..######..######",
        ],
      ],
    },
  },
  {
    id: "locked-door",
    name: "Locked door",
    about: "A key, a door and one rule: when you get the key, then open the doors.",
    data: {
      v: 1, view: "side", theme: 0, hero: 0, speed: 2, jump: 2, hearts: 3, rules: [{ when: "key", n: 1, then: "open" }],
      levels: [
        [
          ".................#......",
          ".................#......",
          ".................#......",
          ".................#......",
          ".........k.......#......",
          "........##.......#......",
          ".................#......",
          "....###..........#......",
          ".S..........p....D.oo.G.",
          "########################",
        ],
      ],
    },
  },
  {
    id: "robot-maze",
    name: "Robot maze",
    about: "Seen from above. Get five gems to open the door. Getting hit freezes the robots.",
    data: {
      v: 1, view: "top", theme: 1, hero: 1, speed: 2, jump: 2, hearts: 3,
      rules: [{ when: "gems", n: 5, then: "open" }, { when: "hit", n: 1, then: "freeze" }],
      levels: [
        [
          "####################",
          "#S..#.....o#......o#",
          "#...#.###..#.##....#",
          "#.o.#...#..#..#....#",
          "#...###.#..##.#..c.#",
          "#.......#.....#....#",
          "###.###.####..####.#",
          "#o..#.......o.....##",
          "#...#..p....#...#.DG",
          "####################",
        ],
      ],
    },
  },
];
/** An example nobody has changed yet. Those don't go in the arcade. */
export const untouched = (g: GameData) => EXAMPLES.some((e) => JSON.stringify(e.data.levels) === JSON.stringify(g.levels));
