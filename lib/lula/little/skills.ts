// What a kid can do, seen in how they play. Not a test, and never a grade:
// only whether they got there on the first try or worked it out after a miss.

export const SKILLS = {
  match: { name: "Picking the right part for the job", did: "Chose what a robot needs for mud, stones or road" },
  count: { name: "Counting out how many", did: "Loaded the number of packages somebody asked for" },
  compare: { name: "Comparing heights", did: "Picked an arm tall enough for the window" },
  measure: { name: "Measuring to a number", did: "Set an arm to an exact number of blocks" },
  power: { name: "Counting by 5s to plan ahead", did: "Worked out how many batteries a trip takes" },
  budget: { name: "Staying inside a budget", did: "Built a working robot without going over" },
  steps: { name: "Putting steps in order", did: "Planned a whole path before Mango took off" },
  arrows: { name: "Up, down, left and right", did: "Picked the arrow that matched where to go" },
  turns: { name: "Left and right from someone else's side", did: "Steered Mango using Mango's own left and right" },
  repeat: { name: "Spotting what repeats", did: "Found a short pattern and repeated it to go a long way" },
  debug: { name: "Finding a mistake in a plan", did: "Watched a plan go wrong, found the bad step and fixed it" },
  list: { name: "Reading a shopping list", did: "Got a customer everything on the list, and the right number of each" },
  add: { name: "Adding prices", did: "Added up what a customer was buying" },
  coins: { name: "Counting money", did: "Counted the coins a customer handed over" },
  change: { name: "Making change", did: "Took away the price and gave back the rest" },
  afford: { name: "Spending only what you have", did: "Picked things that fit inside a customer's money" },
  plan: { name: "Planning ahead", did: "Read tomorrow's orders and brought in enough" },
  details: { name: "Looking closely", did: "Found every clue in the picture" },
  where: { name: "Reading place words", did: "Read on, under, in, behind or next to, and found the right spot" },
  order: { name: "Putting events in order", did: "Told a story from first to last" },
  check: { name: "Checking if it's true", did: "Compared what somebody said with what the picture shows" },
  infer: { name: "Figuring out what a clue means", did: "Used clues to work out something nobody said" },
  evidence: { name: "Saying how you know", did: "Picked the clue that proves the answer, not a guess" },
  rule: { name: "Ruling things out", did: "Used a clue to decide who it couldn't be" },
  time: { name: "Reading a clock", did: "Read a clock and compared it with when friends came and went" },
  fact: { name: "Telling a fact from a guess", did: "Sorted what we can check from what we can't" },
  kind: { name: "Fixing a mix-up kindly", did: "Chose words that were honest and kind" },
  language: { name: "Learning words in a new language", did: "Heard a French flying word and went the right way" },
  follow: { name: "Following two directions in a row", did: "Listened to two steps and did them in order" },
  water: { name: "Where rain and snow go", did: "Filled or saved a pond by choosing how much rain fell or snow melted" },
  plants: { name: "What plants need", did: "Gave plants the right mix of sun, water and warmth to grow" },
  thermo: { name: "Reading a thermometer", did: "Picked a temperature on purpose, above or below freezing" },
  wind: { name: "What wind can move", did: "Chose a wind strong enough to carry something, but not too strong" },
  predict: { name: "Guessing first, then checking", did: "Said what the weather would do, then watched to find out" },
  fix: { name: "Finding a problem and fixing it", did: "Saw what went wrong, changed that part and tried again" },
  // Hop Squad and Zoom Crew: each question in a run or a race is one of these.
  plus: { name: "Adding", did: "Added two or three numbers and picked the answer" },
  minus: { name: "Taking away", did: "Took one number away from another and picked the answer" },
  missing: { name: "Finding the missing number", did: "Worked out what to add to reach a number" },
  tens: { name: "Adding and taking away with tens and ones", did: "Added or took away with numbers up to 100" },
  groups: { name: "Counting equal groups", did: "Found how many there are in groups of 2, 5 or 10" },
  skip: { name: "Counting in order and skip counting", did: "Counted on by 1s, 2s, 5s, 10s and more without skipping one" },
  times: { name: "Multiplying", did: "Found how many there are in equal groups, up to 9 times 9 and with tens" },
  share: { name: "Dividing", did: "Shared a number into equal groups and picked how many are in each" },
  hundreds: { name: "Adding and taking away within 1,000", did: "Added or took away tens and hundreds with three-digit numbers" },
  round: { name: "Rounding", did: "Rounded a number to the nearest 10 or 100" },
  meaning: { name: "Knowing what a word means", did: "Read three words and picked the one that matched a meaning" },
  fits: { name: "Reading a sentence for sense", did: "Picked the word that makes a sentence make sense" },
  hearword: { name: "Matching a word they hear to print", did: "Heard a word and found it among words that look alike" },
  sentence: { name: "Building a sentence", did: "Put the words of a sentence in order" },
  aloud: { name: "Reading out loud", did: "Read a short sentence out loud, and the game heard every word" },
} as const;
export type SkillId = keyof typeof SKILLS;
/** How many times it came up, how many of those went right the first time, and how many in a row lately. */
export type SkillCount = [came: number, alone: number, row: number];
export type Skills = Partial<Record<SkillId, SkillCount>>;
export type SkillLevel = "exploring" | "practicing" | "independent";

export const levelIn = ([came, alone, row]: SkillCount): SkillLevel => (alone >= 3 && row >= 2 ? "independent" : came >= 2 ? "practicing" : "exploring");
export const LEVEL_NAME: Record<SkillLevel, string> = { exploring: "Just starting", practicing: "Practicing", independent: "Does it alone" };
export const noteSkill = (s: Skills, id: SkillId, alone: boolean): Skills => {
  const [a, b, c] = s[id] ?? [0, 0, 0];
  return { ...s, [id]: [a + 1, b + (alone ? 1 : 0), alone ? c + 1 : 0] };
};

export function cleanSkills(v: unknown): Skills {
  const out: Skills = {};
  if (!v || typeof v !== "object") return out;
  for (const id of Object.keys(SKILLS) as SkillId[]) {
    const n = (v as Record<string, unknown>)[id];
    if (!Array.isArray(n) || n.length !== 3 || !n.every((x) => Number.isInteger(x) && x >= 0 && x < 100_000)) continue;
    const alone = Math.min(n[0], n[1]);
    if (n[0]) out[id] = [n[0], alone, Math.min(alone, n[2])];
  }
  return out;
}
/** Two devices: whichever saw more of a skill knows it best. */
export function mergeSkills(a: Skills, b: Skills): Skills {
  const out = { ...b };
  for (const id of Object.keys(a) as SkillId[]) if (a[id]![0] >= (b[id]?.[0] ?? 0)) out[id] = a[id];
  return out;
}
