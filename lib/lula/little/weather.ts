// The Weather Machine: what the weather does to a little world, one day at a
// time, and ten jobs to do with it. The machine is made up. What sun, rain,
// cold and wind do to ponds, plants and snow is real, kept simple enough to see.

import type { SkillId } from "./skills";

export const WEATHER = { id: "weather-machine", name: "Weather Machine", href: "/lula/little/weather-machine", bucket: "science", skill: "Guessing what the weather will do, testing it and changing one day" } as const;

/* ---------- the dials ---------- */

export type Dial = "sun" | "cloud" | "rain" | "temp" | "wind";
export type Day = Record<Dial, number>;
export const DEGREES = [20, 40, 60, 80, 100];
/** What each setting is called, lowest first. */
export const DIALS: Record<Dial, { name: string; steps: string[] }> = {
  sun: { name: "Sunshine", steps: ["None", "A little", "Sunny", "Blazing"] },
  cloud: { name: "Clouds", steps: ["None", "A few", "Lots", "All gray"] },
  rain: { name: "Rain", steps: ["None", "A little", "A lot", "Pouring"] },
  temp: { name: "Temperature", steps: ["Freezing", "Cold", "Mild", "Warm", "Hot"] },
  wind: { name: "Wind", steps: ["Still", "Breezy", "Windy", "Wild"] },
};
const CALM: Day = { sun: 2, cloud: 0, rain: 0, temp: 2, wind: 0 };

/* ---------- the little world ---------- */

export interface World {
  /** How high the pond is. */
  pond: number;
  /** How wet the garden is. */
  soil: number;
  /** How far the plants have come: 0 is a seed. */
  grow: number;
  /** How deep the snow is. */
  snow: number;
  /** How wet the wash on the line is. */
  wash: number;
  /** Good kite days so far. */
  kites: number;
  /** Where the fluff is: still on the stem, in the pond, in the meadow, or long gone. */
  seeds: "stem" | "pond" | "meadow" | "gone";
  rainbow: boolean;
  flood: boolean;
}
/** How a day went for the plants. */
export type Grew = "ok" | "dry" | "wet" | "dark" | "cold" | "hot";
/** Everything that happened in one day, for the picture to act out. */
export interface Result {
  day: Day;
  before: World;
  after: World;
  /** Light that got through, 0 to 3. */
  light: number;
  /** What fell, and whether it fell as snow. */
  fell: number;
  icy: boolean;
  melted: number;
  dried: number;
  grew: Grew | null;
}

export type Grade = 1 | 2;
export type Plant = "sunflower" | "bean" | "wild";
export type Asks = "pond" | "grow" | "seeds";
export interface Goal {
  /** The pond has to end up in here. Past the second number, it floods. */
  pond?: [low: number, high: number];
  /** Just don't let it flood. */
  bank?: number;
  grow?: number;
  snow?: number;
  /** All the snow gone. */
  melt?: true;
  kites?: number;
  dry?: true;
  rainbow?: true;
}
/** Whose turn it is at the machine. */
export type Host = "Zai" | "Omarian" | "Kairon" | "Nari";
export interface Job {
  id: string;
  host: Host;
  grade: Grade;
  title: string;
  ask: string;
  thanks: string;
  /** The nudge for a second try. */
  hint: string;
  dials: Dial[];
  days: number;
  start: World;
  first: Day;
  goal: Goal;
  plant?: Plant;
  /** Second graders say what they think will happen before every day. */
  guess?: Asks;
  /** A week somebody already set, with one day that went wrong. */
  plan?: Day[];
}

const DROPS = [0, 1, 2, 3, 5];
/** One day of weather. */
export function live(job: Pick<Job, "dials" | "goal" | "plant">, w: World, day: Day): Result {
  const cloudy = job.dials.includes("cloud");
  const light = cloudy ? 3 - day.cloud : day.sun;
  // Rain comes out of clouds. No clouds, no rain.
  const fell = cloudy ? Math.min(day.rain, day.cloud) : day.rain;
  const icy = DEGREES[day.temp] < 32;
  const rain = icy ? 0 : fell;
  const melted = icy ? 0 : Math.min(w.snow, DROPS[day.temp]);
  const dried = cloudy && light >= 2 && day.temp >= 2 ? Math.min(1, w.pond + rain + melted) : 0;
  const a: World = { ...w };
  a.snow = w.snow - melted + (icy ? fell : 0);
  a.pond = w.pond + rain + melted - dried;
  const top = job.goal.pond?.[1] ?? job.goal.bank;
  a.flood = top !== undefined && a.pond > top;
  // When nobody is asking about the pond, it just stays a pond.
  if (top === undefined) a.pond = Math.min(8, a.pond);
  a.rainbow = light >= 1 && rain >= 1;

  let grew: Grew | null = null;
  if (job.plant && (job.plant !== "wild" || w.seeds === "meadow")) {
    const wet = w.soil + rain;
    grew = icy || day.temp === 1 ? "cold" : day.temp === 4 ? "hot" : light < 1 ? "dark" : wet < 1 ? "dry" : wet > 2 ? "wet" : "ok";
    if (grew === "ok") a.grow++;
    a.soil = Math.max(0, wet - 1 - Number(light > 2));
  }
  if (job.plant === "wild" && w.seeds === "stem" && !fell && day.wind) a.seeds = (["pond", "meadow", "gone"] as const)[day.wind - 1];
  if (job.goal.dry) a.wash = Math.max(0, w.wash - Number(light >= 2) - Number(day.wind >= 1));
  if (job.goal.kites && day.wind === 2) a.kites++;
  return { day, before: w, after: a, light, fell, icy, melted, dried, grew };
}
export function won({ goal }: Pick<Job, "goal">, w: World): boolean {
  if (w.flood) return false;
  if (goal.pond && w.pond < goal.pond[0]) return false;
  if (goal.grow && w.grow < goal.grow) return false;
  if (goal.snow && w.snow < goal.snow) return false;
  if (goal.melt && w.snow) return false;
  if (goal.kites && w.kites < goal.kites) return false;
  if (goal.dry && w.wash) return false;
  return !goal.rainbow || w.rainbow;
}
/** Nothing later can save it, so there's no use playing on. */
export const stuck = (w: World) => w.flood || w.seeds === "pond" || w.seeds === "gone";
/** The days, one after another, until it works, it's stuck, or they run out. */
export function run(job: Job, days: Day[]): Result[] {
  const out: Result[] = [];
  let w = job.start;
  for (const d of days.slice(0, job.days)) {
    const r = live(job, w, d);
    out.push(r);
    w = r.after;
    if (won(job, w) || stuck(w)) break;
  }
  return out;
}

/* ---------- in words ---------- */

const deg = (d: Day) => `${DEGREES[d.temp]} degrees`;
const BLOOM: Record<Plant, string[]> = {
  sunflower: ["", "Little green sprouts popped up!", "They're getting tall.", "Look, buds!", "They bloomed!"],
  bean: ["", "Little green sprouts popped up!", "They're climbing the poles.", "Look, flowers!", "Beans! You can pick them now."],
  wild: ["", "Sprouts came up in the meadow!", "The whole meadow bloomed!"],
};
const SAD: Record<Exclude<Grew, "ok">, (r: Result) => string> = {
  dry: (r) => (r.day.rain > r.fell ? "There weren't any clouds to rain, so the dirt stayed dry. Nothing grew." : "The dirt was dry, so nothing grew."),
  wet: () => "That was too much water. The garden is all puddles, so nothing grew.",
  dark: () => "No sun got through, so nothing grew.",
  cold: (r) => (r.icy && r.fell ? `It was ${deg(r.day)}, so snow fell on the garden. It's too cold to grow.` : `Brr! ${deg(r.day)} is too cold for them to grow.`),
  hot: (r) => `Whew! ${deg(r.day)} is too hot for them to grow.`,
};
/** What the day did, in one or two short sentences. */
export function told(job: Job, r: Result): string {
  const { goal } = job;
  const { day, before: b, after: a } = r;
  if (goal.melt) {
    if (a.flood) return `The snow went down ${r.melted}${r.melted > 3 ? " all at once" : ""}. It ran into the pond, and now the path is flooded!`;
    if (!r.melted) return `It was ${deg(day)}. Snow can't melt until it's warmer than 32.`;
    return `The snow went down ${r.melted} and ran into the pond.${r.dried ? " The sun dried up 1." : ""} ${a.snow ? `The pond is at ${a.pond}.` : "No more snow!"}`;
  }
  if (goal.pond) {
    if (a.flood) return "Whoa, too much! The pond spilled over, and the path is flooded.";
    const up = a.pond - b.pond;
    const rainbow = goal.rainbow ? (a.rainbow ? " And there's a rainbow!" : r.fell ? " No sun got through, so no rainbow." : " No rain, so no rainbow.") : "";
    if (!r.fell) return `${day.rain ? "There weren't any clouds to rain." : "No rain today."} The pond ${up ? `went down ${-up}` : "stayed the same"}. It's at ${a.pond}.${rainbow}`;
    return `${r.dried ? `The rain added ${r.fell}, and the sun dried up ${r.dried}. The pond is at ${a.pond}.` : `The pond went up ${up}. It's at ${a.pond}.`}${rainbow}`;
  }
  if (goal.snow) {
    if (!r.fell) return r.icy ? `It's cold enough, but nothing fell. The snow is ${a.snow} deep.` : `Nothing fell today. ${r.melted ? `And at ${deg(day)}, some snow melted.` : ""}`.trim();
    if (r.icy) return `It was ${deg(day)}, so it came down as snow! It's ${a.snow} deep.`;
    return `It was ${deg(day)}. That's not freezing, so it came down as rain.${r.melted ? " Some snow melted, too." : ""}`;
  }
  if (goal.kites) {
    const kites = ["There's no wind, so the kites stayed on the ground.", "That's just a breeze. The kites wiggled, but they didn't go up.", "The kites are up!", "That's way too windy! The kites blew right into the tree."][day.wind];
    return `${kites} ${a.wash ? (a.wash < b.wash ? "The wash is drying, but it's still wet." : "The wash is still dripping.") : "The wash is dry."}`;
  }
  if (job.plant === "wild" && b.seeds === "stem") {
    if (a.seeds === "stem") return r.fell ? "The fluff got wet and heavy, so it didn't fly." : "There's no wind, so the fluff stayed put.";
    return { pond: "That was just a breeze. The seeds fell in the pond and floated away.", meadow: "The wind carried the seeds over the pond. They landed in the meadow!", gone: "That was too windy! The seeds blew right past the meadow." }[a.seeds];
  }
  return r.grew === "ok" ? BLOOM[job.plant!][Math.min(a.grow, BLOOM[job.plant!].length - 1)] : r.grew ? SAD[r.grew](r) : "";
}
const list = (n: number) => (n === 1 ? "1 day" : `${n} days`);
/** Out of days, or it can't be saved. */
export function missed(job: Job, w: World, again: boolean): string {
  const nudge = again ? job.hint : "Tap the day you want to change.";
  if (stuck(w)) return again ? job.hint : "Tap a day, and we'll go back and try it again.";
  const { goal } = job;
  const short = goal.pond && w.pond < goal.pond[0] ? `The pond is at ${w.pond}. It needs ${goal.pond[0]}.` : goal.rainbow ? "The pond is full, but it needs a rainbow on the same day." : goal.snow ? `The snow is ${w.snow} deep. It needs to be ${goal.snow}.` : goal.melt ? `There's still ${w.snow} left.` : goal.kites && w.kites < goal.kites ? w.kites ? "The kites only flew 1 day. They need 2." : "The kites didn't fly yet." : goal.dry ? "The wash is still wet." : "They're not all the way grown.";
  return `That's all ${list(job.days)}. ${short} ${nudge}`;
}

/* ---------- guessing first ---------- */

export type Guess = "up" | "same" | "down" | "yes" | "no";
export const ASKS: Record<Asks, { q: (w: World) => string; pick: [Guess, string][] }> = {
  pond: { q: () => "Guess first. What will the pond do?", pick: [["up", "Go up"], ["same", "Stay"], ["down", "Go down"]] },
  grow: { q: () => "Guess first. Will they grow today?", pick: [["yes", "Yes"], ["no", "No"]] },
  seeds: { q: (w) => (w.seeds === "stem" ? "Guess first. Will the seeds land in the meadow?" : "Guess first. Will they grow today?"), pick: [["yes", "Yes"], ["no", "No"]] },
};
export function answer(asks: Asks, { before: b, after: a }: Result): Guess {
  if (asks === "pond") return a.pond > b.pond ? "up" : a.pond < b.pond ? "down" : "same";
  if (asks === "seeds" && b.seeds === "stem") return a.seeds === "meadow" ? "yes" : "no";
  return a.grow > b.grow ? "yes" : "no";
}

/* ---------- the jobs ---------- */

export type Rand = () => number;
const one = <T,>(r: Rand, list: readonly T[]): T => list[Math.floor(r() * list.length)];
const BARE: World = { pond: 5, soil: 0, grow: 0, snow: 0, wash: 0, kites: 0, seeds: "stem", rainbow: false, flood: false };

/** The days of a plan that didn't help, and whether one new setting on one day saves it. */
export function badDays(job: Job): number[] {
  const plan = job.plan!;
  return plan.flatMap((d, i) => (job.dials.some((k) => DIALS[k].steps.some((_, v) => v !== d[k] && won(job, run(job, plan.with(i, { ...d, [k]: v })).at(-1)!.after))) ? [i] : []));
}
/** A week that works, with one day spoiled. Only one day can be the one to fix. */
function spoiled(job: Job, r: Rand, spoil: ((d: Day) => Day)[]): Job {
  const some = () => Object.fromEntries(job.dials.map((k) => [k, Math.floor(r() * DIALS[k].steps.length)]));
  // A plain nice day in its place has to work, whatever else they try first.
  const plain: Day = { ...job.first, sun: 2, cloud: 1, rain: 1, temp: 2 };
  for (let n = 0; n < 400; n++) {
    // Good days, one at a time, each one following from the last.
    const good: Day[] = [];
    let w = job.start;
    for (let t = 0; t < 900 && good.length < job.days; t++) {
      const next = live(job, w, { ...job.first, ...some() });
      if (next.grew !== "ok") continue;
      good.push(next.day);
      w = next.after;
    }
    if (good.length < job.days) continue;
    const at = Math.floor(r() * job.days);
    const made = { ...job, plan: good.with(at, one(r, spoil)(good[at])) };
    const days = run(made, made.plan);
    if (days[at].grew !== "ok" && !won(job, days.at(-1)!.after) && badDays(made).join() === `${at}` && won(job, run(job, good.with(at, plain)).at(-1)!.after)) return made;
  }
  throw new Error(`No plan for ${job.id}`);
}

export interface Plan {
  id: string;
  grade: Grade;
  title: string;
  about: string;
  host: Host;
  dials: Dial[];
  /** What shows up on their planet. */
  gift: string;
  make: (r: Rand) => Omit<Job, "id" | "grade" | "title" | "dials" | "host">;
}
export const PLANS: Plan[] = [
  {
    id: "pond", grade: 1, title: "The dry pond", about: "Fill it up, but keep the path dry", host: "Nari", dials: ["rain"], gift: "a pond with ducks",
    make: (r) => ({ ask: "The ducks' pond is almost dry! Fill it up to 8. If it goes past 9, the path floods.", thanks: "Quack, quack! The pond is full, and the path is dry.", hint: "A little rain adds 1. A lot adds 2. Pouring adds 3. Count up to 8.", days: 4, start: { ...BARE, pond: one(r, [1, 4]) }, first: { ...CALM, sun: 1 }, goal: { pond: [8, 9] } }),
  },
  {
    id: "sunflowers", grade: 1, title: "Sleepy sunflowers", about: "Wake the seeds up", host: "Omarian", dials: ["sun", "rain"], gift: "sunflowers",
    make: () => ({ ask: "There are sunflower seeds in the dirt. What do they need to grow? You have 5 days.", thanks: "Sun and water, every day! That's how you grow a sunflower.", hint: "They need some sun and some water on the same day. Not too much water!", days: 5, start: BARE, first: { ...CALM, sun: 0 }, goal: { grow: 4 }, plant: "sunflower" }),
  },
  {
    id: "snow", grade: 1, title: "Sled day", about: "Make enough snow for the hill", host: "Zai", dials: ["rain", "temp"], gift: "a snowy hill",
    make: () => ({ ask: "Everybody wants to go sledding! Make the snow 5 deep. You have 3 days.", thanks: "Wheee! You made it cold enough, so the rain turned into snow.", hint: "Water freezes at 32 degrees. Which number is colder than 32?", days: 3, start: BARE, first: CALM, goal: { snow: 5 } }),
  },
  {
    id: "kites", grade: 1, title: "Kites and clean clothes", about: "Find a wind that's just right", host: "Kairon", dials: ["wind", "sun"], gift: "a kite",
    make: () => ({ ask: "Fly the kites for 2 days, and dry the wash, too. Not too much wind!", thanks: "The kites flew, and the clothes are dry. That wind was just right.", hint: "Still is too still, and wild is too wild. Try the ones in the middle.", days: 3, start: { ...BARE, wash: 3 }, first: { ...CALM, sun: 0 }, goal: { kites: 2, dry: true } }),
  },
  {
    id: "oops", grade: 1, title: "My mixed-up week", about: "Find the day that went wrong", host: "Omarian", dials: ["sun", "rain"], gift: "a bird in a tree",
    make: (r) =>
      spoiled({ id: "oops", host: "Omarian", grade: 1, title: "", dials: ["sun", "rain"], ask: "I set 4 days of weather, but my sunflowers didn't bloom. Watch my days, and find the one that went wrong.", thanks: "You found it and you fixed it! Now they're blooming.", hint: "Look at each day. Which day had no sun, no water, or way too much water?", days: 4, start: BARE, first: CALM, goal: { grow: 4 }, plant: "sunflower" }, r, [(d) => ({ ...d, sun: 0 }), (d) => ({ ...d, rain: 3 }), (d) => ({ ...d, rain: 0 })]),
  },
  {
    id: "thaw", grade: 2, title: "Too much snow", about: "Melt it without a flood", host: "Kairon", dials: ["temp", "cloud"], gift: "a little house",
    make: (r) => ({ ask: "Snow is covering everything! Melt it all in 4 days. It runs into the pond, and past 9 the path floods.", thanks: "All melted, and the path is dry. Going slowly worked!", hint: "Hot melts it all at once. Try mild, and let the sun shine to dry up some of the pond.", days: 4, start: { ...BARE, snow: 6, pond: one(r, [5, 6]) }, first: { ...CALM, temp: 0, cloud: 3 }, goal: { melt: true, bank: 9 }, guess: "pond" }),
  },
  {
    id: "beans", grade: 2, title: "Where does rain come from?", about: "Grow beans with clouds and rain", host: "Omarian", dials: ["cloud", "rain"], gift: "climbing beans",
    make: () => ({ ask: "Let's grow beans! They need sun and water. Rain comes out of clouds, but clouds block the sun. You have 5 days.", thanks: "Some clouds, some rain and some sun. You found the mix!", hint: "Try a few clouds. Then there's rain, and the sun still gets through.", days: 5, start: BARE, first: CALM, goal: { grow: 4 }, plant: "bean", guess: "grow" }),
  },
  {
    id: "seeds", grade: 2, title: "Seeds that fly", about: "Blow them over the pond", host: "Nari", dials: ["wind", "cloud", "rain"], gift: "a wildflower meadow",
    make: () => ({ ask: "These fluffy seeds want to get to the meadow, on the other side of the pond. Fly them there, then help them grow. You have 4 days.", thanks: "That's how flowers travel. The wind carries them!", hint: "Wet fluff can't fly. Pick a dry, windy day first. Then give them sun and rain.", days: 4, start: { ...BARE, pond: 6 }, first: CALM, goal: { grow: 2 }, plant: "wild", guess: "seeds" }),
  },
  {
    id: "rainbow", grade: 2, title: "Rainbow parade", about: "A full pond and a rainbow", host: "Zai", dials: ["cloud", "rain"], gift: "a rainbow",
    make: (r) => ({ ask: "The parade is in 3 days! Fill the pond to at least 7, but not past 9. And on that same day, make a rainbow.", thanks: "Sun and rain at the same time make a rainbow. What a parade!", hint: "All gray clouds bring lots of rain, but no sun. A rainbow needs both.", days: 3, start: { ...BARE, pond: one(r, [1, 2]) }, first: CALM, goal: { pond: [7, 9], rainbow: true }, guess: "pond" }),
  },
  {
    id: "clues", grade: 2, title: "The beans that stopped", about: "Find the one bad day", host: "Nari", dials: ["temp", "cloud", "rain"], gift: "butterflies",
    make: (r) =>
      spoiled({ id: "clues", host: "Nari", grade: 2, title: "", dials: ["temp", "cloud", "rain"], ask: "I set 4 days for these beans, and one day went wrong. Read each day's weather, then fix just that one.", thanks: "One day fixed, and the whole garden came back. Nice checking!", hint: "Beans like 60 or 80 degrees, with some sun and some rain. Which day is different?", days: 4, start: BARE, first: CALM, goal: { grow: 4 }, plant: "bean" }, r, [(d) => ({ ...d, temp: 0 }), (d) => ({ ...d, temp: 1 }), (d) => ({ ...d, temp: 4 }), (d) => ({ ...d, cloud: 3 }), (d) => ({ ...d, cloud: 0 })]),
  },
];
export const plan = (id: string) => PLANS.find((p) => p.id === id);
export const jobKey = (p: Pick<Plan, "id">) => `weather:${p.id}`;
export const makeJob = (p: Plan, r: Rand = Math.random): Job => ({ ...p.make(r), id: p.id, grade: p.grade, title: p.title, host: p.host, dials: p.dials });
export const finished = (keys: string[]) => PLANS.filter((p) => keys.includes(jobKey(p)));

/** What they showed, and whether it took going back. */
export function learned(job: Job, { back, right, guessed }: { /** Times they went back to change a day. */ back: number; right: number; guessed: number }): [SkillId, boolean][] {
  const alone = job.plan ? back <= 1 : back === 0;
  const out: [SkillId, boolean][] = [];
  if (job.goal.pond || job.goal.melt) out.push(["water", alone]);
  if (job.plant) out.push(["plants", alone]);
  if (job.dials.includes("temp")) out.push(["thermo", alone]);
  if (job.goal.kites || job.plant === "wild") out.push(["wind", alone]);
  if (job.plan) out.push(["debug", alone]);
  else if (back) out.push(["fix", back === 1]);
  if (guessed) out.push(["predict", right / guessed >= 0.6]);
  return out;
}

/* ---------- the weather over their planet ---------- */

/** Each one is earned with the job beside it. */
export const SKIES = [
  { id: "clear", name: "Clear", from: "" },
  { id: "rain", name: "Rain", from: "pond" },
  { id: "snow", name: "Snow", from: "snow" },
  { id: "breeze", name: "Breeze", from: "kites" },
  { id: "rainbow", name: "Rainbow", from: "rainbow" },
] as const;
export type SkyId = (typeof SKIES)[number]["id"];
export const cleanSky = (v: unknown): string => (SKIES.some((s) => s.id === v) ? (v as string) : "");
export const skiesFor = (keys: string[]) => SKIES.filter((s) => !s.from || keys.includes(`weather:${s.from}`));
