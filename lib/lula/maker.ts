// Games kids make. A game is a grid of tiles, a few settings and up to six
// rules. It's all numbers and letters: there's nowhere to put a picture, a
// video or code, so a game can't carry one.

export const ROWS = 10;
export const MIN_COLS = 16;
export const MAX_COLS = 48;
export const MAX_LEVELS = 3;
export const MAX_RULES = 6;

export const TILES = [
  { id: ".", name: "Erase", about: "Empty space" },
  { id: "#", name: "Block", about: "Stand on it. It stops you" },
  { id: "o", name: "Gem", about: "Collect it" },
  { id: "^", name: "Spikes", about: "Costs a heart" },
  { id: "b", name: "Bouncer", about: "Launches you up" },
  { id: "k", name: "Key", about: "Pick it up. Rules can use it" },
  { id: "D", name: "Door", about: "Shut until a rule opens it" },
  { id: "h", name: "Heart", about: "One more try" },
  { id: "p", name: "Pacer", about: "Robot that walks back and forth" },
  { id: "c", name: "Chaser", about: "Robot that comes after you" },
  { id: "S", name: "Start", about: "Where you begin. One per level" },
  { id: "G", name: "Goal", about: "Reach it to win the level. One per level" },
] as const;
const TILE_IDS = new Set<string>(TILES.map((t) => t.id));

export const WHENS = [
  { id: "gems", say: "you have", unit: "gems", n: true },
  { id: "key", say: "you get the key", unit: "", n: false },
  { id: "hit", say: "you get hit", unit: "", n: false },
  { id: "secs", say: "you've played for", unit: "seconds", n: true },
] as const;
export const THENS = [
  { id: "open", say: "open the doors" },
  { id: "fast", say: "speed the robots up" },
  { id: "freeze", say: "freeze the robots for 3 seconds" },
  { id: "jump", say: "jump higher" },
  { id: "heart", say: "get a heart" },
  { id: "win", say: "win the level" },
] as const;
export type WhenId = (typeof WHENS)[number]["id"];
export type ThenId = (typeof THENS)[number]["id"];
export interface Rule {
  when: WhenId;
  n: number;
  then: ThenId;
}
export interface GameData {
  v: 1;
  view: "side" | "top";
  theme: number;
  hero: number;
  speed: number;
  jump: number;
  hearts: number;
  levels: string[][];
  rules: Rule[];
}
export interface ArcadeGame {
  id: string;
  title: string;
  how: string;
  credit: string;
}

export const THEMES = [
  { name: "Tessel morning", sky: "#9ADDE0", back: "#6CBFB4", block: "#D9774C", edge: "#8CBF62", ink: "#0F1E45" },
  { name: "Deep space", sky: "#101B3F", back: "#1D2C60", block: "#46588C", edge: "#8FB4FF", ink: "#FFFFFF" },
  { name: "Candy city", sky: "#FFD3E4", back: "#FFB4CF", block: "#7A4FA3", edge: "#FF8FC0", ink: "#3A1440" },
  { name: "Lava lab", sky: "#3A1420", back: "#5A1F28", block: "#2B2233", edge: "#FF6B4A", ink: "#FFFFFF" },
  { name: "Ice moon", sky: "#D9F1FF", back: "#B4DDF5", block: "#5B8FB9", edge: "#FFFFFF", ink: "#0F1E45" },
] as const;
export const HEROES = [
  { name: "Gold bot", color: "#FFC93C", face: "#0F1E45" },
  { name: "Coral bot", color: "#FF6B4A", face: "#0F1E45" },
  { name: "Teal bot", color: "#19C3A6", face: "#0F1E45" },
  { name: "Pink bot", color: "#FF8FC0", face: "#0F1E45" },
  { name: "Night bot", color: "#24345F", face: "#8FF5E2" },
] as const;

const EMPTY = (cols: number) => Array.from({ length: ROWS }, (_, y) => (y === ROWS - 1 ? "#" : ".").repeat(cols));
export function starterLevel(view: GameData["view"], cols = 24): string[] {
  const rows = EMPTY(cols);
  const put = (x: number, y: number, t: string) => (rows[y] = rows[y].slice(0, x) + t + rows[y].slice(x + 1));
  if (view === "top") for (let y = 0; y < ROWS; y++) for (let x = 0; x < cols; x++) if (y === 0 || y === ROWS - 1 || x === 0 || x === cols - 1) put(x, y, "#");
  put(1, ROWS - 2, "S");
  put(cols - 2, ROWS - 2, "G");
  return rows;
}
export const starterGame = (): GameData => ({ v: 1, view: "side", theme: 0, hero: 0, speed: 2, jump: 2, hearts: 3, levels: [starterLevel("side")], rules: [] });

const int = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, Math.round(v))) : lo);
/** Turns anything into a safe game, or null if it isn't one. Runs on the server too. */
export function cleanGame(input: unknown): GameData | null {
  if (!input || typeof input !== "object") return null;
  const g = input as Record<string, unknown>;
  if (!Array.isArray(g.levels) || g.levels.length < 1) return null;
  const levels = g.levels.slice(0, MAX_LEVELS).map((l) => {
    if (!Array.isArray(l) || l.length !== ROWS || !l.every((r) => typeof r === "string")) return null;
    const cols = (l[0] as string).length;
    if (cols < MIN_COLS || cols > MAX_COLS || !l.every((r) => (r as string).length === cols && [...(r as string)].every((c) => TILE_IDS.has(c)))) return null;
    return l as string[];
  });
  if (levels.some((l) => !l)) return null;
  const rules = (Array.isArray(g.rules) ? g.rules : []).slice(0, MAX_RULES).flatMap((r): Rule[] => {
    const q = (r ?? {}) as Record<string, unknown>;
    const w = WHENS.find((x) => x.id === q.when);
    const t = THENS.find((x) => x.id === q.then);
    return w && t ? [{ when: w.id, then: t.id, n: int(q.n, 1, 99) }] : [];
  });
  return { v: 1, view: g.view === "top" ? "top" : "side", theme: int(g.theme, 0, THEMES.length - 1), hero: int(g.hero, 0, HEROES.length - 1), speed: int(g.speed, 1, 3), jump: int(g.jump, 1, 3), hearts: int(g.hearts, 1, 5), levels: levels as string[][], rules };
}
/** What's still wrong with it, in plain words. Empty when it's ready to play. */
export function problems(g: GameData): string[] {
  const out: string[] = [];
  g.levels.forEach((l, i) => {
    const all = l.join("");
    const n = (c: string) => all.split(c).length - 1;
    const name = g.levels.length > 1 ? `Level ${i + 1}` : "Your level";
    if (n("S") !== 1) out.push(`${name} needs one Start.`);
    if (n("G") !== 1 && !g.rules.some((r) => r.then === "win")) out.push(`${name} needs a Goal, or a rule that wins the level.`);
    if (n("D") > 0 && !g.rules.some((r) => r.then === "open")) out.push(`${name} has a door, but no rule opens it.`);
  });
  return out;
}
