// Omarian's Robot Factory: the jobs, the parts, and what really happens when a
// robot is tested. The 3D only acts out what `test` says.

import type { SkillId } from "./skills";

export const FACTORY = { id: "robot-factory", name: "Omarian's Robot Factory", href: "/lula/little/robot-factory", bucket: "science", skill: "Matching parts to a job, counting, measuring and fixing what went wrong" } as const;

/** 0 wheels, 1 tracks, 2 legs. */
export type Feet = 0 | 1 | 2;
export type Tile = "road" | "mud" | "pond";
export interface Robot {
  feet: Feet;
  head: number;
  body: number;
  /** How many blocks up the hand goes. */
  reach: number;
  /** 0, 1 or 2: a rack for 1, 3 or 5 packages. */
  rack: number;
  cells: number;
  name: number;
}
export const FEET = ["Wheels", "Tracks", "Legs"] as const;
export const HOLDS = [1, 3, 5] as const;
export const LOW = 3;
export const HIGH = 9;
export const ARMS = [4, 6, 8] as const;
export const MOST_CELLS = 6;
/** Power in one battery, and what each kind of feet uses on one square of road. */
export const CELL = 5;
export const USES = [1, 2, 3] as const;
export const NAMES = ["Bolt", "Biscuit", "Rusty", "Pepper", "Turbo", "Waffles", "Domino", "Nugget", "Gizmo", "Sunny", "Pickles", "Zippy"] as const;

export type Slot = "feet" | "rack" | "arm" | "power" | "look";
export type Grade = 1 | 2;
export interface Job {
  id: string;
  grade: Grade;
  who: string;
  /** What they say, with the numbers in it. */
  ask: string;
  thanks: string;
  road: Tile[];
  need: number;
  /** How many blocks up the shelf is. None means a table on the ground. */
  shelf?: number;
  /** The hand has to land right on it, not just get past it. */
  exact?: boolean;
  /** The parts you choose on this job. The rest come ready. */
  open: Slot[];
  budget?: number;
}

/** What each part costs when there's a budget. */
export const COST = {
  feet: [2, 4, 5],
  rack: [1, 2, 3],
  arm: (reach: number) => reach - LOW,
  cells: (n: number) => n,
};
export const costOf = (r: Robot) => COST.feet[r.feet] + COST.rack[r.rack] + COST.arm(r.reach) + COST.cells(r.cells);

export const BLANK: Robot = { feet: 0, head: 0, body: 0, reach: LOW, rack: 0, cells: 0, name: -1 };

type Rand = () => number;
const int = (r: Rand, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const road = (s: string): Tile[] => [...s].map((c) => (c === "m" ? "mud" : c === "p" ? "pond" : "road"));

export interface Order {
  id: string;
  grade: Grade;
  title: string;
  /** The new idea in it, for the job board. */
  about: string;
  make: (r: Rand) => Omit<Job, "id" | "grade">;
}
const s = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** The cheapest robot that can do a job. */
export function best(job: Pick<Job, "road" | "need" | "shelf">, power = true): Robot {
  const feet: Feet = job.road.includes("mud") ? 1 : job.road.includes("pond") ? 2 : 0;
  return { ...BLANK, feet, rack: HOLDS.findIndex((h) => h >= job.need), reach: job.shelf ?? LOW, cells: power ? Math.ceil((job.road.length * USES[feet]) / CELL) : 0 };
}

export const ORDERS: Order[] = [
  { id: "muffins", grade: 1, title: "Muddy muffins", about: "Get across the mud", make: () => ({ who: "The bakery", ask: "These muffins are still warm! Can your robot get them across the mud?", thanks: "Still warm! How did you get through all that mud?", road: road("rmmr"), need: 1, open: ["feet"] }) },
  { id: "books", grade: 1, title: "Books over the pond", about: "Cross the stones and carry more", make: (r) => { const n = int(r, 2, 3); return { who: "The library", ask: `We need ${n} boxes of books. The only way here is over the stepping stones.`, thanks: "And every page is dry!", road: road("rppr"), need: n, open: ["feet", "rack"] }; } },
  { id: "window", grade: 1, title: "The high window", about: "Reach way up", make: (r) => { const h = int(r, 5, 8); return { who: "The music school", ask: `Our window is ${h} blocks up. Can your robot reach it with 1 new drum?`, thanks: "You reached us! Listen for the drums tonight.", road: road("rrr"), need: 1, shelf: h, open: ["arm"] }; } },
  { id: "seeds", grade: 1, title: "Seeds for the garden", about: "Mud, and lots to carry", make: (r) => { const n = int(r, 4, 5); return { who: "The rooftop garden", ask: `Planting day! We need ${n} boxes of seeds, and it rained all night.`, thanks: "Come back in a month. You won't believe the tomatoes.", road: road("rmrm"), need: n, open: ["feet", "rack"] }; } },
  { id: "party", grade: 1, title: "The big one", about: "Everything you know", make: (r) => { const n = int(r, 2, 5); const h = int(r, 4, 7); return { who: "The block party", ask: `We need ${n} boxes of games, over the stones and up to a window ${h} blocks high.`, thanks: "The party can start! Save your robot a dance.", road: road("rprpr"), need: n, shelf: h, open: ["feet", "rack", "arm"] }; } },

  { id: "exact", grade: 2, title: "Right on the shelf", about: "Set the arm to a number", make: (r) => { const h = int(r, 4, 9); return { who: "The clock shop", ask: `Our shelf is exactly ${h} blocks up. Bring 2 clocks, and please be gentle.`, thanks: "Not a scratch. You measured that!", road: road("rrr"), need: 2, shelf: h, exact: true, open: ["rack", "arm"] }; } },
  { id: "far", grade: 2, title: "The long road", about: "Bring enough power", make: (r) => { const n = int(r, 7, 12); return { who: "The lighthouse", ask: `We're ${n} squares away. Bring 3 new bulbs, and don't run out of power!`, thanks: "The light's back on! Ships say thank you.", road: road("r".repeat(n)), need: 3, open: ["rack", "power"] }; } },
  { id: "swamp", grade: 2, title: "Mud all the way", about: "Tracks are thirsty", make: (r) => { const n = int(r, 6, 9); return { who: "The frog pond", ask: `It's ${n} squares, and most of it is mud. We need 4 boxes of lily pads.`, thanks: "Ribbit. That means perfect.", road: road("r" + "m".repeat(n - 2) + "r"), need: 4, open: ["feet", "rack", "power"] }; } },
  { id: "budget", grade: 2, title: "Only so many gears", about: "Spend it well", make: (r) => { const [n, h, k] = [int(r, 5, 9), int(r, 4, 6), int(r, 2, 4)]; const j = { road: road("r".repeat(n)), need: k, shelf: h }; return { who: "The toy shop", ask: `We need ${k} toys on a shelf ${h} blocks up. We're ${n} squares away.`, thanks: "And you didn't waste one gear!", ...j, exact: true, open: ["feet", "rack", "arm", "power"], budget: costOf(best(j)) + 1 }; } },
  { id: "summit", grade: 2, title: "The hardest one yet", about: "Everything you know", make: (r) => { const wet = r() < 0.5; const [n, h, k] = [int(r, 5, 7), int(r, 5, 8), int(r, 3, 5)]; const j = { road: road("r" + (wet ? "p" : "m").repeat(n - 2) + "r"), need: k, shelf: h }; return { who: "The weather tower", ask: `${s(k, "sensor")}, ${h} blocks up, ${n} squares away, and there's ${wet ? "a pond" : "mud"} in the middle. Can you do it?`, thanks: "Now we can see every storm coming. Nice work, engineer.", ...j, exact: true, open: ["feet", "rack", "arm", "power"], budget: costOf(best(j)) + 1 }; } },
];
export const order = (id: string) => ORDERS.find((o) => o.id === id);
export const jobKey = (o: Pick<Order, "id">) => `bot:${o.id}`;
export const makeJob = (o: Order, r: Rand = Math.random): Job => ({ id: o.id, grade: o.grade, ...o.make(r) });

/** The robot that's waiting on the stand. Parts you can't choose are already right. An old robot keeps its own. */
export function ready(job: Job, old?: Robot): Robot {
  const b = best(job, job.open.includes("power"));
  const from = old ?? BLANK;
  const open = (x: Slot) => job.open.includes(x);
  const near = (n: number) => [...ARMS].reverse().find((a) => a <= n) ?? ARMS[0];
  return {
    ...from,
    feet: open("feet") ? from.feet : b.feet,
    rack: open("rack") ? from.rack : b.rack,
    reach: open("arm") ? (job.grade === 1 ? near(from.reach) : from.reach) : job.shelf ?? LOW,
    cells: open("power") ? from.cells : 0,
  };
}

export type Why = "mud" | "pond" | "power" | "few" | "many" | "low" | "high" | "budget";
export type Outcome = { ok: true } | { ok: false; why: Why; /** The square it stopped on. The road's length means it got there. */ at: number };

/** Runs the job for real, with `loaded` packages on board. */
export function test(job: Job, r: Robot, loaded: number): Outcome {
  if (job.budget !== undefined && costOf(r) > job.budget) return { ok: false, why: "budget", at: 0 };
  let power = job.open.includes("power") ? r.cells * CELL : Infinity;
  for (const [i, t] of job.road.entries()) {
    if (power < USES[r.feet]) return { ok: false, why: "power", at: i };
    power -= USES[r.feet];
    if (t === "mud" && r.feet !== 1) return { ok: false, why: "mud", at: i };
    if (t === "pond" && r.feet !== 2) return { ok: false, why: "pond", at: i };
  }
  const at = job.road.length;
  if (job.shelf && r.reach < job.shelf) return { ok: false, why: "low", at };
  if (job.shelf && job.exact && r.reach > job.shelf) return { ok: false, why: "high", at };
  const got = Math.min(loaded, HOLDS[r.rack]);
  if (got !== job.need) return { ok: false, why: got < job.need ? "few" : "many", at };
  return { ok: true };
}

/** Where to look, once you've seen what happened. */
export const fixAt = (why: Why, job: Job, r: Robot): Slot | "load" =>
  why === "mud" || why === "pond" ? "feet" : why === "power" ? "power" : why === "low" || why === "high" ? "arm" : why === "few" && HOLDS[r.rack] < job.need ? "rack" : why === "budget" ? "look" : "load";

/** What Omarian saw. The second time he says a little more, but never which part to use. */
export function saw(why: Why, job: Job, r: Robot, loaded: number, again: boolean): string {
  const got = Math.min(loaded, HOLDS[r.rack]);
  const n = job.road.length;
  switch (why) {
    case "mud":
      return (r.feet === 0 ? "The wheels are spinning, but they can't grip that mud." : "Those skinny feet sank right in.") + (again ? " What if something wide and bumpy was pushing on the mud?" : " What else could it ride on?");
    case "pond":
      return "Splash! It rolled right off the stones." + (again ? " What could go from one stone to the next without rolling?" : " What else could it ride on?");
    case "power":
      return `It ran out of power. The road is ${n} squares, and it made it ${s(Math.floor((r.cells * CELL) / USES[r.feet]), "square")}.` + (again ? ` ${FEET[r.feet]} use ${USES[r.feet]} power on each square, so it needs ${n * USES[r.feet]}. Count by fives until you get there.` : "");
    case "low":
      return `${job.shelf! - r.reach === 1 ? "So close!" : "Too low!"} The hand stopped at ${r.reach} blocks.` + (again ? ` It has to get to ${job.shelf}. Check the ruler.` : " Look how much farther it is.");
    case "high":
      return `Whoa, too high! The hand went up ${r.reach} blocks.` + (again ? ` The shelf is at ${job.shelf}. Check the ruler.` : " It went right past the shelf.");
    case "few":
      return `They asked for ${job.need}. We brought ${got}.` + (HOLDS[r.rack] < job.need ? ` That rack only holds ${HOLDS[r.rack]}.` : again ? " Count out loud while you load." : "");
    case "many":
      return `They asked for ${job.need}. We brought ${got}.` + (again ? " Count out loud while you load." : " That's too many!");
    case "budget":
      return `That robot costs ${costOf(r)} gears, and we have ${job.budget}. What could be smaller and still work?`;
  }
}

/** Which skills a job uses, and which misses say that one needs more practice. */
const TELLS: [SkillId, (j: Job) => boolean, Why[]][] = [
  ["match", (j) => j.open.includes("feet") && j.road.some((t) => t !== "road"), ["mud", "pond"]],
  ["count", (j) => j.need > 1, ["few", "many"]],
  ["compare", (j) => j.grade === 1 && j.open.includes("arm"), ["low"]],
  ["measure", (j) => !!j.exact, ["low", "high"]],
  ["power", (j) => j.open.includes("power"), ["power"]],
  ["budget", (j) => j.budget !== undefined, ["budget"]],
];
/** After a job is done: each skill it used, and whether it went right the first time. */
export function learned(job: Job, r: Robot, misses: Why[]): [SkillId, boolean][] {
  const out = TELLS.filter(([, uses]) => uses(job)).map(([id, , bad]): [SkillId, boolean] => {
    const clean = !misses.some((m) => bad.includes(m));
    // Filling it with batteries works, but it isn't working it out.
    return [id, clean && (id !== "power" || r.cells === Math.ceil((job.road.length * USES[r.feet]) / CELL))];
  });
  // One miss of a kind, then never again, is a problem found and fixed.
  if (misses.length) out.push(["fix", new Set(misses).size === misses.length]);
  return out;
}

/* Robots they keep: seven small numbers, like "1-0-2-6-1-3-4". */
export const MOST_BOTS = 6;
export const packBot = (r: Robot) => [r.feet, r.head, r.body, r.reach, r.rack, r.cells, r.name].join("-");
export function openBot(code: unknown): Robot | null {
  if (typeof code !== "string" || !/^\d{1,2}(-\d{1,2}){6}$/.test(code)) return null;
  const [feet, head, body, reach, rack, cells, name] = code.split("-").map(Number);
  if (feet > 2 || head > 2 || body > 2 || reach < LOW || reach > HIGH || rack > 2 || cells > MOST_CELLS || name >= NAMES.length) return null;
  return { feet: feet as Feet, head, body, reach, rack, cells, name };
}
/** One robot for each name, newest last. */
export function cleanBots(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  const by = new Map<number, string>();
  for (const c of v.slice(-40)) {
    const r = openBot(c);
    if (!r) continue;
    by.delete(r.name);
    by.set(r.name, packBot(r));
  }
  return [...by.values()].slice(-MOST_BOTS);
}
