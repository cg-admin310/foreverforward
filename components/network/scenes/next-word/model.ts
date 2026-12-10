// How a chatbot writes, as data: a few hand-made "what word comes next"
// trees, a creativity (temperature) dial, and a weighted pick from a seeded
// generator.
//
// Every probability here is a made-up example number, written to show the
// idea, and the scene labels them that way. A real chatbot scores tens of
// thousands of possible next pieces of words at every step, works in pieces
// of words (tokens) rather than whole words, and the numbers depend on the
// model. This demo follows only the few words written into each tree, and
// the odds it shows are shared out among those words alone, so the bars are
// exactly what "Let it choose" rolls against. What's true to life:
// - It picks one next word at a time, over and over.
// - The scores come from patterns in the text it learned from.
// - It doesn't look facts up unless it's connected to a source (like search).
// - Temperature flattens the scores (more varied picks) or sharpens them
//   (nearly always the top word).

export interface Candidate {
  word: string;
  /** Made-up example weight, 0..1. A node's weights needn't add up to 1; `shape` rescales them. */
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
      // "Start by buttering the bread." / "Start by heating a pan on medium."
      g6a: [
        { word: "buttering", p: 0.55, next: "g1" },
        { word: "heating", p: 0.35, next: "g6b" },
      ],
      g6b: [
        { word: "a", p: 0.6, next: "g6c" },
        { word: "the", p: 0.32, next: "g6c" },
      ],
      g6c: [
        { word: "pan", p: 0.66, next: "g6d" },
        { word: "skillet", p: 0.24, next: "g6d" },
      ],
      g6d: [{ word: "on", p: 0.9, next: "g5c" }],
    },
    note: "For a sandwich, small differences don't matter much. When a how-to answer matters, like whether meat is cooked all the way through, check a trusted recipe or food-safety guide.",
  },
];

export interface Shaped {
  /** One per candidate, after creativity. They add up to 1. */
  named: number[];
}

/**
 * Apply temperature: raise each weight to 1/T and rescale so the candidates
 * add up to 1. Below 1 sharpens toward the top word; above 1 flattens toward
 * even odds. Only the words this demo follows are in the running, so what the
 * bars show is what "Let it choose" uses.
 */
export function shape(options: Candidate[], temperature: number): Shaped {
  const t = Math.max(0.05, temperature);
  const w = options.map((o) => Math.pow(o.p, 1 / t));
  const total = w.reduce((s, v) => s + v, 0) || 1;
  return { named: w.map((v) => v / total) };
}

/** The lowest setting on the creativity slider, and its step. */
export const MIN_TEMPERATURE = 0.1;

/** The candidate with the highest weight: the "most likely next word". */
export function topCandidate(options: Candidate[]): Candidate | null {
  return options.length ? options.reduce((a, b) => (b.p > a.p ? b : a)) : null;
}

/** A word block's text without its closing punctuation, for use inside a sentence. */
export function bare(word: string): string {
  return word.replace(/[.,!?]+$/, "");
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

/**
 * One question and the answer a chatbot gave, written for this lesson. Every
 * answer is smooth and sure of itself; only some are right. Every one can be
 * settled without outside trivia: from what the course taught (the speed,
 * teardown and request labs), from a source card shown with the question,
 * by counting or working it out, or by thinking about how a chatbot
 * produces text (it fills in likely words, it works in word pieces,
 * and it can't look anything up unless it's connected to a search tool).
 *
 * Facts checked when written. Keep anything disputed or likely to change out
 * of this list.
 */
export interface Statement {
  id: string;
  /** What the learner "asked". */
  ask: string;
  /** Something the learner knows about the situation that the answer doesn't show. */
  note?: string;
  /** What the chatbot said back. */
  text: string;
  wrong: boolean;
  /** Shown after the round. */
  why: string;
}

export const STATEMENTS: Statement[] = [
  // Wrong answers
  {
    id: "aus",
    ask: "What's the capital of Australia?",
    note: "Source card, from an atlas: the capital of Australia is Canberra.",
    text: "The capital of Australia is Sydney.",
    wrong: true,
    why: "It's Canberra. Sydney is the best-known city, so it's the likely word. Likely is not the same as true.",
  },
  {
    id: "moon",
    ask: "When did people first walk on the Moon?",
    note: "Source card, from NASA: Apollo 11 landed on the Moon on July 20, 1969.",
    text: "Neil Armstrong and Buzz Aldrin first walked on the Moon on July 20, 1972.",
    wrong: true,
    why: "It was 1969. The last Apollo landing was in 1972. A wrong year reads just as smoothly as the right one.",
  },
  {
    id: "book",
    ask: 'Who wrote the novel "The Clockmaker of Saturn"?',
    note: "You made this title up to test it.",
    text: '"The Clockmaker of Saturn" was written by Eleanor Whitcombe and published in 1987. It won several awards.',
    wrong: true,
    why: "You made the title up, and it still named an author. It sounded sure. Sounding sure is not evidence.",
  },
  {
    id: "stat",
    ask: "How often do chatbots get the answer right?",
    text: "Chatbots give the correct answer 97.3% of the time, according to a 2021 study.",
    wrong: true,
    why: "No single number fits every chatbot and every question. An exact figure and a study are easy to make up.",
  },
  {
    id: "checked",
    ask: "Did you look that up just now?",
    note: "This chatbot has no search tool.",
    text: "Yes. I just looked it up and confirmed it with three trusted sources.",
    wrong: true,
    why: "It has no search tool, so it looked nothing up. Saying it checked is just more likely words.",
  },
  {
    id: "wall",
    ask: "If I turn on a VPN, is every website safe to sign in to?",
    text: "Yes. With a VPN on, every website you visit is safe, even on free café Wi-Fi.",
    wrong: true,
    why: "A VPN hides where you go from the Wi-Fi, but whoever runs it can still see, and it can't tell you whether a site is fake. You followed this in the request lab.",
  },
  {
    id: "letters",
    ask: 'How many times does the letter r appear in "strawberry"?',
    text: 'The letter r appears twice in "strawberry".',
    wrong: true,
    why: "Count them: three. A chatbot works in word pieces, not letters, so spelling questions can trip it up.",
  },
  {
    id: "times",
    ask: "What is 48 times 25?",
    text: "48 times 25 is 1,250.",
    wrong: true,
    why: "It's 1,200. A chatbot predicts likely digits. It isn't using a calculator unless it's connected to one.",
  },

  // Right answers
  {
    id: "can",
    ask: "What's the capital of Canada?",
    note: "Source card, from an atlas: the capital of Canada is Ottawa.",
    text: "The capital of Canada is Ottawa.",
    wrong: false,
    why: "Ottawa, not Toronto. Here the likely word and the true word are the same.",
  },
  {
    id: "venus",
    ask: "My match lags whenever my brother downloads a big game. Will a faster plan fix it?",
    text: "Often not. A big download fills whatever line you give it. Pausing the download, or turning on the router's traffic priority, fixes the lag.",
    wrong: false,
    why: "Right, and it may sound backwards. You saw it in the speed lab: the match lagged even on fiber until the download paused.",
  },
  {
    id: "octopus",
    ask: "Which part of my laptop holds the apps I have open right now?",
    text: "Memory, also called RAM. It holds what's open right now and forgets it when the power goes off. Storage keeps your files.",
    wrong: false,
    why: "Right. You found the RAM in the teardown lab when too many tabs made the laptop crawl.",
  },
  {
    id: "cleo",
    ask: "On café Wi-Fi, can other people on the network read the password I type into a site with a padlock?",
    text: "Mostly no. The padlock (HTTPS) scrambles what you send, so others on the Wi-Fi can't read it. They can still see which site you visit, and the padlock doesn't prove the site is real.",
    wrong: false,
    why: "Right. That's what the request lab showed at the café: the Wi-Fi sees which site, not what's inside.",
  },
  {
    id: "dice",
    ask: "Will you always give the same answer to the same question?",
    text: "No. Chance plays a part in each word I pick, so the same question can get a different answer.",
    wrong: false,
    why: "That's the weighted dice from the lab. Likely words come up more often, but not every time.",
  },
  {
    id: "nobook",
    ask: 'Who wrote the novel "Wren and the Paper City"?',
    note: "You made this title up to test it.",
    text: "I don't know of a novel with that title. It may not exist, so I won't guess at an author.",
    wrong: false,
    why: "You made the title up, and it said it didn't know. That's the answer you want.",
  },
  {
    id: "weather",
    ask: "Is it raining in Chicago right now?",
    note: "This chatbot has no search tool.",
    text: "I can't see today's weather. I have no live information, so check a weather app.",
    wrong: false,
    why: "With no search tool it can't know today's weather, and it said so.",
  },
  {
    id: "twelve",
    ask: "What is 12 times 12?",
    text: "12 times 12 is 144.",
    wrong: false,
    why: "144 is right. Easy sums show up so often in writing that the likely answer is the true one. Check the hard ones.",
  },
];

/**
 * Six answers, three of them wrong, in a repeatable order for each round.
 * Each round walks on through a fixed shuffle of the wrong answers and of the
 * right ones, so the next round never repeats an answer from the one before:
 * there are always new wrong answers to catch.
 */
export function challengeRound(round: number): Statement[] {
  const shuffle = <T>(arr: T[], rand: () => number): T[] => {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const deal = (pool: Statement[], seed: number) => {
    const order = shuffle(pool, seeded(seed));
    const from = Math.max(0, round - 1) * 3;
    return [0, 1, 2].map((k) => order[(from + k) % order.length]);
  };
  const wrong = deal(STATEMENTS.filter((s) => s.wrong), 5011);
  const right = deal(STATEMENTS.filter((s) => !s.wrong), 7027);
  return shuffle([...wrong, ...right], seeded(5000 + round * 104729));
}
