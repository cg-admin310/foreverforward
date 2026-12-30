// Bot Route: the maps, and what a program does on one.
// Map letters: . floor, # wall, b battery, F flag, and > v < ^ for where the bot
// starts and which way it faces.

export type Op = "F" | "L" | "R" | "M";
export type Block = { op: Op } | { op: "X"; n: number; body: Op[] };
export interface Program { main: Block[]; move: Op[] }
export interface BotLevel {
  name: string;
  map: string[];
  /** Fewest blocks we know of. */
  par: number;
  /** Most blocks that fit. */
  max: number;
  loops?: boolean;
  fn?: boolean;
  hint: string;
}
export type Dir = 0 | 1 | 2 | 3; // right, down, left, up
export interface Bot { x: number; y: number; /** Keeps counting past 3 so the turn never spins the long way. */ turn: number }
export interface Frame extends Bot { /** Which block is running: "3" is the main list, "3.1" is inside a loop, "m0" is inside My move. */ at: string; got: string[]; bump?: boolean }

const FACE = ">v<^";
export const NAMES: Record<Op | "X", string> = { F: "Forward", L: "Turn left", R: "Turn right", M: "My move", X: "Repeat" };
export const EMPTY: Program = { main: [], move: [] };
export const size = (p: Program) => p.move.length + p.main.reduce((n, b) => n + 1 + (b.op === "X" ? b.body.length : 0), 0);

export function startOf(map: string[]): Bot {
  for (let y = 0; y < map.length; y++) for (let x = 0; x < map[y].length; x++) if (FACE.includes(map[y][x])) return { x, y, turn: FACE.indexOf(map[y][x]) };
  return { x: 0, y: 0, turn: 0 };
}
export const batteries = (map: string[]) => map.join("").split("b").length - 1;

/** Runs the whole thing at once. The page plays the frames back. */
export function run(map: string[], p: Program): { frames: Frame[]; end: "win" | "bump" | "short" | "missed" } {
  const steps: { op: "F" | "L" | "R"; at: string }[] = [];
  const add = (op: Op, at: string) => (op === "M" ? p.move.forEach((o, i) => o !== "M" && steps.push({ op: o, at: `${at} m${i}` })) : steps.push({ op, at }));
  p.main.forEach((b, i) => {
    if (b.op !== "X") add(b.op, `${i}`);
    else for (let k = 0; k < b.n; k++) b.body.forEach((o, j) => add(o, `${i}.${j}`));
  });
  let bot = startOf(map);
  const got: string[] = [];
  const frames: Frame[] = [];
  for (const { op, at } of steps.slice(0, 300)) {
    if (op === "F") {
      const d = ((bot.turn % 4) + 4) % 4;
      const [x, y] = [bot.x + [1, 0, -1, 0][d], bot.y + [0, 1, 0, -1][d]];
      if (!map[y]?.[x] || map[y][x] === "#") {
        frames.push({ ...bot, at, got: [...got], bump: true });
        return { frames, end: "bump" };
      }
      bot = { ...bot, x, y };
      if (map[y][x] === "b" && !got.includes(`${x},${y}`)) got.push(`${x},${y}`);
    } else bot = { ...bot, turn: bot.turn + (op === "R" ? 1 : -1) };
    frames.push({ ...bot, at, got: [...got] });
  }
  if (map[bot.y][bot.x] !== "F") return { frames, end: "short" };
  return { frames, end: got.length === batteries(map) ? "win" : "missed" };
}

export const LEVELS: BotLevel[] = [
  { name: "First delivery", map: ["......", ".>.bF.", "......"], par: 3, max: 8, hint: "Count the tiles between the bot and the flag." },
  { name: "Around the corner", map: [">..#..", "##.#..", ".#b.F.", "......"], par: 8, max: 12, hint: "Left and right are the bot's left and right, not yours." },
  { name: "Up and over", map: [".b..#", ".#..#", ".#.F.", "^#..#"], par: 10, max: 14, hint: "Turn, go, turn, go. Say it out loud as the bot." },
  { name: "The long hall", map: [">.....bF"], par: 2, max: 4, loops: true, hint: "Seven of the same thing in a row? Let Repeat do it." },
  { name: "Down the stairs", map: [">.###", "#b.##", "##b.#", "###bF"], par: 6, max: 9, loops: true, hint: "Find the part that happens again and again. Put just that part in Repeat." },
  { name: "Once around the block", map: ["#.....", "#>..b.", "#.##..", "#F##..", "#b..b."], par: 6, max: 10, loops: true, hint: "Each side is the same: go, go, go, turn. The last side stops one tile short." },
  { name: "Two halls", map: [">....b", "#####.", "#####.", "F....b"], par: 8, max: 11, loops: true, hint: "One Repeat for each hall." },
  { name: "Zigzag", map: ["######F", "#####b.", "####b.#", "###b.##", "##b.###", ">..####"], par: 6, max: 10, loops: true, hint: "Get to the bottom of the zigzag first. Then look for the pattern." },
  { name: "Teach it a trick", map: ["#b##b#b#", ">......F"], par: 12, max: 18, loops: true, fn: true, hint: "Getting a battery is always the same trip: turn, in, turn around, out, turn. Put that trip in My move." },
  { name: "Side rooms", map: ["b#b#b##", ".#.#.##", ">.....F"], par: 8, max: 14, loops: true, fn: true, hint: "Two turns of the same trip: turn, go, go. Put that in My move and see how far it gets you." },
  { name: "Night shift", map: ["b...b", ".###.", ".###.", ".###.", "^F..b"], par: 8, max: 12, loops: true, fn: true, hint: "Walk the edge. Three sides are the same, and one is shorter." },
  { name: "Four docks", map: ["##b##", "##.##", "b.>.b", "##.##", "##b##", "##F##"], par: 9, max: 15, loops: true, fn: true, hint: "Three docks are a round trip. What if one Repeat did all three?" },
];
