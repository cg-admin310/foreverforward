// Food Web: grass, rabbits and foxes, one season at a time. A simple model:
// real places have far more living things in them, and more ways to recover.

export interface Land { grass: number; rabbits: number; foxes: number }
export type Move = "wait" | "seed" | "rabbits" | "foxes" | "move";
export const MOVES: { id: Move; name: string; does: string }[] = [
  { id: "wait", name: "Leave it alone", does: "Nothing changes but the season" },
  { id: "seed", name: "Plant grass", does: "20 more grass" },
  { id: "rabbits", name: "Bring in rabbits", does: "12 more rabbits" },
  { id: "foxes", name: "Bring in foxes", does: "3 more foxes" },
  { id: "move", name: "Move foxes out", does: "3 fewer foxes" },
];
export interface Place { name: string; start: Land; grow: number; /** How easy rabbits are to catch here. */ hunt?: number; story: string; learned: string }
export const SEASONS = 10;
export const PLACES: Place[] = [
  { name: "Rabbit hill", start: { grass: 70, rabbits: 30, foxes: 3 }, grow: 0.8, story: "Three foxes, and rabbits everywhere. Watch the grass.", learned: "When hardly anything hunts them, rabbits multiply until they eat the grass bare. Then they go hungry too." },
  { name: "Fox valley", start: { grass: 80, rabbits: 16, foxes: 12 }, grow: 0.6, hunt: 0.085, story: "Too many foxes, and nowhere for a rabbit to hide.", learned: "Hunters need something to hunt. When the rabbits go, the foxes go next." },
  { name: "Dry year", start: { grass: 45, rabbits: 22, foxes: 5 }, grow: 0.42, story: "It barely rained. The grass comes back slowly.", learned: "Everything here leans on the grass. When less grows, the place can only feed fewer of everybody." },
];
export const MOVE_LIMIT = 4;
const r1 = (n: number) => Math.max(0, Math.round(n * 10) / 10);
export function season(p: Place, l: Land, m: Move): Land {
  const grass = Math.min(100, l.grass + (m === "seed" ? 20 : 0));
  const rabbits = l.rabbits + (m === "rabbits" ? 12 : 0);
  const foxes = Math.max(0, l.foxes + (m === "foxes" ? 3 : m === "move" ? -3 : 0));
  const eaten = Math.min(grass, rabbits * 0.45);
  const fed = rabbits ? eaten / (rabbits * 0.45) : 0;
  const caught = Math.min(rabbits * 0.9, foxes * rabbits * (p.hunt ?? 0.045));
  const full = foxes ? Math.min(1.3, caught / (foxes * 1.2)) : 0;
  const left = grass - eaten;
  return {
    grass: r1(Math.min(100, left + p.grow * left * (1 - left / 110) + 2)),
    rabbits: r1(rabbits + rabbits * (0.55 * fed - 0.4 * (1 - fed)) - caught),
    foxes: r1(foxes * (0.62 + 0.45 * full)),
  };
}
/** Who ran out, if anybody. A place needs all three to make it. */
export const gone = (l: Land) => (l.grass < 5 ? "grass" : l.rabbits < 4 ? "rabbits" : l.foxes < 1 ? "foxes" : null);
