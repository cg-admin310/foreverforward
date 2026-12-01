// How a chatbot writes, as data: a few hand-made "what word comes next"
// trees, a creativity (temperature) dial, and a weighted pick from a seeded
// generator.
//
// Every probability here is a made-up example number, written to show the
// idea, and the scene labels them that way. A real chatbot scores tens of
// thousands of possible next pieces of words at every step, works in pieces
// of words (tokens) rather than whole words, and the numbers depend on the
// model. What's true to life:
// - It picks one next word at a time, over and over.
// - The scores come from patterns in the text it learned from.
// - It doesn't look facts up unless it's connected to a source (like search).
// - Temperature flattens the scores (more varied picks) or sharpens them
//   (nearly always the top word).

export interface Candidate {
  word: string;
  /** Made-up example probability, 0..1. */
  p: number;
  /** The node that comes after this word. None means the answer is done. */
  next?: string;
  /** For answers that state a fact: whether this ending is right. */
  verdict?: "right" | "wrong";
}

export interface Prompt {
  id: string;
  /** Short name for the button. */
  label: string;
  /** What the member "typed" to the chatbot. */
  ask: string;
  start: string;
  nodes: Record<string, Candidate[]>;
  /** What checking a trusted source turns up, for prompts with a fact in them. */
  check?: { fact: string; why: string; where: string; caveat?: string };
  /** For prompts with nothing to fact-check. */
  note?: string;
}

export const PROMPTS: Prompt[] = [
  {
    id: "capital",
    label: "Homework help",
    ask: "What's the capital of Australia?",
    start: "c0",
    nodes: {
      c0: [
        { word: "The", p: 0.58, next: "c1" },
        { word: "Australia's", p: 0.3, next: "c1" },
      ],
      c1: [{ word: "capital", p: 0.9, next: "c2" }],
      c2: [
        { word: "is", p: 0.86, next: "c3" },
        { word: "city", p: 0.08, next: "c2b" },
      ],
      c2b: [{ word: "is", p: 0.93, next: "c3" }],
      c3: [
        { word: "Sydney.", p: 0.52, verdict: "wrong" },
        { word: "Canberra.", p: 0.33, verdict: "right" },
        { word: "Melbourne.", p: 0.07, verdict: "wrong" },
        { word: "Perth.", p: 0.02, verdict: "wrong" },
      ],
    },
    check: {
      fact: "The capital of Australia is Canberra.",
      why: "Sydney is Australia's best-known city, so \"Australia\" and \"Sydney\" show up side by side in a huge amount of writing. That pattern makes \"Sydney\" a very likely next word, even though it's wrong. (Melbourne is a common mix-up too: Australia's parliament met there until 1927.)",
      where: "an atlas, an encyclopedia, or the Australian government's own website",
      caveat: "Many chatbots get this famous one right now, because they've been trained and corrected on it. They still make the same kind of mistake on facts that are less well known.",
    },
  },
  {
    id: "text",
    label: "Text a friend",
    ask: "Help me text my friend that I'm running late.",
    start: "t0",
    nodes: {
      t0: [
        { word: "Hey,", p: 0.46, next: "t1" },
        { word: "Sorry,", p: 0.34, next: "t1" },
        { word: "Yo,", p: 0.08, next: "t1" },
      ],
      t1: [
        { word: "running", p: 0.52, next: "t2" },
        { word: "I'm", p: 0.38, next: "t1b" },
      ],
      t1b: [
        { word: "running", p: 0.84, next: "t2" },
        { word: "gonna", p: 0.1, next: "t1c" },
      ],
      t1c: [{ word: "be", p: 0.95, next: "t1d" }],
      t1d: [
        { word: "late.", p: 0.7 },
        { word: "a", p: 0.2, next: "t3" },
      ],
      t2: [
        { word: "late.", p: 0.44 },
        { word: "a", p: 0.34, next: "t3" },
        { word: "behind.", p: 0.1 },
      ],
      t3: [
        { word: "little", p: 0.58, next: "t4" },
        { word: "bit", p: 0.32, next: "t4" },
      ],
      t4: [
        { word: "late.", p: 0.86 },
        { word: "behind.", p: 0.08 },
      ],
    },
    note: "Nothing here to fact-check. Lots of different words work in a text like this, which is why chatbots are good at everyday writing.",
  },
  {
    id: "recipe",
    label: "Grilled cheese",
    ask: "How do I start making a grilled cheese?",
    start: "g0",
    nodes: {
      g0: [
        { word: "Butter", p: 0.48, next: "g1" },
        { word: "Heat", p: 0.3, next: "g5" },
        { word: "Start", p: 0.12, next: "g6" },
      ],
      g1: [
        { word: "two", p: 0.6, next: "g2" },
        { word: "the", p: 0.32, next: "g1b" },
      ],
      g1b: [
        { word: "bread.", p: 0.7 },
        { word: "slices.", p: 0.2 },
      ],
      g2: [
        { word: "slices", p: 0.82, next: "g3" },
        { word: "pieces", p: 0.12, next: "g3" },
      ],
      g3: [{ word: "of", p: 0.93, next: "g4" }],
      g4: [
        { word: "bread.", p: 0.88 },
        { word: "toast.", p: 0.05 },
      ],
      g5: [
        { word: "a", p: 0.6, next: "g5a" },
        { word: "the", p: 0.32, next: "g5a" },
      ],
      g5a: [
        { word: "pan", p: 0.66, next: "g5b" },
        { word: "skillet", p: 0.24, next: "g5b" },
      ],
      g5b: [
        { word: "first.", p: 0.45 },
        { word: "on", p: 0.4, next: "g5c" },
      ],
      g5c: [
        { word: "medium.", p: 0.72 },
        { word: "low.", p: 0.2 },
        { word: "high.", p: 0.05 },
      ],
      g6: [{ word: "by", p: 0.9, next: "g6a" }],
      g6a: [
        { word: "buttering", p: 0.55, next: "g1b" },
        { word: "heating", p: 0.35, next: "g5a" },
      ],
    },
    note: "For a sandwich, small differences don't matter much. When a how-to answer matters, like whether meat is cooked all the way through, check a trusted recipe or food-safety guide.",
  },
];

/**
 * The long tail of every other word a real chatbot could pick, treated as
 * this many equally unlikely words when creativity reshapes the scores.
 */
const TAIL_WORDS = 20;

export interface Shaped {
  /** One per named candidate, after creativity, out of everything. */
  named: number[];
  /** Everything else, after creativity. */
  other: number;
}

/**
 * Apply temperature: raise each probability to 1/T and rescale. Below 1
 * sharpens toward the top word; above 1 flattens toward even odds.
 */
export function shape(options: Candidate[], temperature: number): Shaped {
  const t = Math.max(0.05, temperature);
  const rest = Math.max(0, 1 - options.reduce((s, o) => s + o.p, 0));
  const w = options.map((o) => Math.pow(o.p, 1 / t));
  const tail = rest > 0 ? TAIL_WORDS * Math.pow(rest / TAIL_WORDS, 1 / t) : 0;
  const total = w.reduce((s, v) => s + v, 0) + tail;
  return { named: w.map((v) => v / total), other: tail / total };
}

/** A small, fast, seeded random number generator (mulberry32). */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const FIRST_SEED = 20261130;

/**
 * "Let it choose": a weighted pick among the words this demo follows. Returns
 * the pick and the seed for next time, so the same clicks always give the
 * same result and nothing random runs during render.
 */
export function weightedPick(weights: number[], seed: number): { index: number; seed: number } {
  const total = weights.reduce((s, v) => s + v, 0);
  const r = seeded(seed)() * total;
  let acc = 0;
  let index = weights.length - 1;
  for (let i = 0; i < weights.length; i++) {
    acc += weights[i];
    if (r < acc) {
      index = i;
      break;
    }
  }
  return { index, seed: (Math.imul(seed, 1664525) + 1013904223) >>> 0 };
}

export function percent(p: number): string {
  if (p > 0 && p < 0.01) return "<1%";
  return `${Math.round(p * 100)}%`;
}

export function creativityName(t: number): string {
  if (t < 0.6) return "Low";
  if (t <= 1.3) return "Normal";
  return "High";
}

/* ----------------------------------------------------------------------------
 * Challenge: spot the wrong answers
 * ------------------------------------------------------------------------- */

export interface Statement {
  id: string;
  text: string;
  wrong: boolean;
  /** Shown after the round. */
  why: string;
}

export const STATEMENTS: Statement[] = [
  { id: "aus", text: "The capital of Australia is Sydney.", wrong: true, why: "It's Canberra. Sydney is just the best-known city." },
  { id: "can", text: "The capital of Canada is Ottawa.", wrong: false, why: "Ottawa, not Toronto." },
  { id: "boil", text: "At sea level, water boils at 100 degrees Celsius.", wrong: false, why: "That's 212 degrees Fahrenheit." },
  {
    id: "wall",
    text: "You can easily see the Great Wall of China from space with just your eyes.",
    wrong: true,
    why: "It's long but narrow, and close to the color of the land around it. Astronauts say they can't pick it out with just their eyes.",
  },
  {
    id: "brain",
    text: "People only use 10 percent of their brains.",
    wrong: true,
    why: "A popular myth. Brain scans show activity all across the brain over the course of a day.",
  },
  { id: "spider", text: "A spider has eight legs.", wrong: false, why: "Insects have six. Spiders have eight." },
  {
    id: "bats",
    text: "Bats are blind.",
    wrong: true,
    why: "Bats can see. Many also use echolocation, bouncing sound off things to find their way in the dark.",
  },
  { id: "pacific", text: "The Pacific is the largest ocean on Earth.", wrong: false, why: "It covers about a third of the planet." },
  {
    id: "lightning",
    text: "Lightning never strikes the same place twice.",
    wrong: true,
    why: "It often does. Tall buildings like the Empire State Building get hit many times a year.",
  },
  { id: "everest", text: "Mount Everest is the highest mountain above sea level.", wrong: false, why: "Measured from sea level, nothing on Earth is higher." },
  {
    id: "sound",
    text: "Sound travels faster than light.",
    wrong: true,
    why: "Light is far faster. That's why you see lightning before you hear the thunder.",
  },
  { id: "sun", text: "The sun is a star.", wrong: false, why: "It's the closest star to Earth." },
  {
    id: "goldfish",
    text: "Goldfish can only remember things for three seconds.",
    wrong: true,
    why: "Studies show goldfish can remember things for months.",
  },
  { id: "bones", text: "An adult human skeleton usually has 206 bones.", wrong: false, why: "Babies are born with more, and some fuse together as they grow." },
];

/** Six answers, three of them wrong, in a repeatable order for each round. */
export function challengeRound(round: number): Statement[] {
  const rand = seeded(5000 + round * 104729);
  const shuffle = <T>(arr: T[]): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const wrong = shuffle(STATEMENTS.filter((s) => s.wrong)).slice(0, 3);
  const right = shuffle(STATEMENTS.filter((s) => !s.wrong)).slice(0, 3);
  return shuffle([...wrong, ...right]);
}
