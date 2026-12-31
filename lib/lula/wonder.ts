// Questions kids really have. Each one starts with a guess, then something to
// try, then the answer, then a new one to use it on. The name for the skill
// comes last. A school decides who sees it first, never who may open it.

import type { BucketId } from "./buckets";
import type { School } from "./school";

export interface Pick {
  t: string;
  /** Said back after they pick it. */
  say: string;
}
export interface Wonder {
  id: "seed" | "odds" | "rent";
  school: School;
  bucket: BucketId;
  q: string;
  /** Under the question, before the guess. */
  setup: string;
  minutes: number;
  guess: { ask: string; options: string[]; right: number };
  /** What to do in the middle part. */
  tryLine: string;
  found: { title: string; lines: string[] };
  use: { ask: string; options: Pick[]; right: number };
  real: { title: string; steps: string[]; careful?: string };
  /** For the end, and for parents and tutors. */
  skill: string;
  called: string;
}

export const WONDER_POINTS = 60;
/** For coming back to one they've already answered. */
export const AGAIN_POINTS = 10;

export const WONDERS: Wonder[] = [
  {
    id: "seed",
    school: "elementary",
    bucket: "science",
    q: "How does a seed know which way is up?",
    setup: "It's dark down there. A seed has no eyes. But roots go down and stems go up, every time.",
    minutes: 5,
    guess: { ask: "What do you think?", options: ["It can see the light", "It can feel which way is down", "Somebody plants it the right way up"], right: 1 },
    tryLine: "Let's do three tests.",
    found: {
      title: "It feels which way is down!",
      lines: ["Inside the tip of the root are tiny, heavy bits. They sink, like sand in a bottle.", "Where they land, that's down. The root grows that way. The stem grows the other way.", "Once the stem is out of the ground, it leans to the light, too."],
    },
    use: {
      ask: "Oh no! You planted a bean upside down. What will happen?",
      options: [
        { t: "It grows down and never comes out", say: "Remember when we turned the seeds? Look at what the stem did." },
        { t: "The stem turns around and comes up", say: "Yes! It feels which way is down, and it turns itself around." },
        { t: "It won't grow at all", say: "It can still grow. Remember when we turned the seeds?" },
      ],
      right: 1,
    },
    real: {
      title: "Do it for real",
      steps: ["Get a clear cup, a paper towel, some water and three dry beans.", "Wet the paper towel. Put it inside the cup, against the side.", "Slide the beans between the towel and the cup. Point each one a different way.", "Keep the towel damp. Look every day for a week. Then tip the cup on its side!"],
      careful: "Ask a grown-up to help. Don't eat the beans.",
    },
    skill: "How plants grow, and testing one thing at a time",
    called: "Scientists call it gravitropism. Say it: grav-ih-TROH-piz-um.",
  },
  {
    id: "odds",
    school: "middle",
    bucket: "math",
    q: "What are my real odds of winning that?",
    setup: "A game sells mystery boxes. Each one has a 5% chance of the gold jet pack. That's 1 in 20. So you open 20.",
    minutes: 6,
    guess: { ask: "What are the odds you get at least one?", options: ["100%. It's 1 in 20, and I opened 20", "About 64%", "Still just 5%"], right: 1 },
    tryLine: "Open some. These are pretend, and they cost nothing.",
    found: {
      title: "About 64%. More than 1 in 3 people get nothing.",
      lines: ["The odds don't add up to 100. Every box is a fresh 5%, and it has no idea what you opened before.", "So look at it backwards. The chance of missing one box is 95%. Missing two is 95% of 95%. Do that 20 times and you're down to about 36%.", "36% miss every time, so 64% win at least once. To be 95% sure you'd need 59 boxes, and 1 person in 20 would still have nothing."],
    },
    use: {
      ask: "You've opened 19 boxes and missed every time. What are the odds on box 20?",
      options: [
        { t: "Really high. I'm due", say: "It feels that way, and games count on it. But the box doesn't know about the other 19." },
        { t: "5%, same as always", say: "Right. \"I'm due\" is a feeling. The box starts fresh every time." },
        { t: "Almost zero. I'm unlucky", say: "Bad luck doesn't carry over either. The box doesn't know about the other 19." },
      ],
      right: 1,
    },
    real: {
      title: "Check one of your games",
      steps: ["Pick a game you know that has mystery boxes, packs or spins.", "Find the odds. Search the game's name and \"drop rates\", or look for a small info button.", "Work out the chance of missing 10 times in a row. Turn the odds of missing into a decimal and multiply it by itself 10 times.", "Decide if you'd still want it at that price. You don't have to buy anything to find out."],
    },
    skill: "Probability of independent events",
    called: "In math class it's called the probability of independent events.",
  },
  {
    id: "rent",
    school: "high",
    bucket: "math",
    q: "Can I afford to move out?",
    setup: "You're 18. You work full time in the City of Los Angeles at minimum wage, $18.42 an hour. You want your own studio.",
    minutes: 8,
    guess: { ask: "How much of your take-home pay goes to rent?", options: ["About a third", "About half", "About four fifths"], right: 2 },
    tryLine: "Set up your life. Then live three months of it.",
    found: {
      title: "Alone at minimum wage? Not in LA. With roommates, it can work.",
      lines: ["You earn about $3,190 a month and take home about $2,660. A typical studio is $2,151, so rent eats about four fifths of it before you've eaten anything.", "Split a two-bedroom and your share drops to $1,482. That one choice does more than cutting every small thing you like.", "What sinks people is often one bad month. A cushion is part of the budget, not what's left over."],
    },
    use: {
      ask: "You find a room for $1,200 a month. The landlord wants first month's rent and a deposit of one month. What do you need the day you sign?",
      options: [
        { t: "$1,200", say: "That covers the first month. There's still the deposit." },
        { t: "$2,400", say: "Right. First month plus the deposit, before you've bought a single fork." },
        { t: "$600", say: "Rent is usually due up front, and there's a deposit on top." },
      ],
      right: 1,
    },
    real: {
      title: "Run it with your own numbers",
      steps: ["Find a real listing for a room or a place near you.", "Come back and swap in that rent, your real pay and what you really spend on food.", "Ask somebody who pays rent what surprised them the first year.", "Work out how many months it would take you to save the first month and the deposit."],
      careful: "Never send money for a place you haven't walked through. Fake listings are common.",
    },
    skill: "Budgeting, percents and paycheck taxes",
    called: "It's called a cash-flow budget: what comes in, what goes out, and when.",
  },
];

export const wonder = (id: string) => WONDERS.find((w) => w.id === id);
/** Littles have their own side, so theirs live there. */
export const TEEN_WONDERS = WONDERS.filter((w) => w.school !== "elementary");
export const LITTLE_WONDERS = WONDERS.filter((w) => w.school === "elementary");
export const wonderHref = (w: Wonder) => `/lula/${w.school === "elementary" ? "little/" : ""}wonder/${w.id}`;
/** How a finished question is kept in their save. */
export const wonderKey = (id: string) => `w:${id}`;
export const wonderOfKey = (key: string) => (key.startsWith("w:") ? wonder(key.slice(2)) : undefined);

/* The odds */
export const BOX = 0.05;
/** The chance of at least one win in n boxes. */
export const atLeastOne = (n: number) => 1 - (1 - BOX) ** n;
/** The fewest boxes to be 95% sure. */
export const SURE = 59;

/* Moving out. Los Angeles, 2027. */
export const CITY_WAGE = 18.42;
export const STATE_WAGE = 17.4;
/** HUD's fair market rents for the Los Angeles area, fiscal year 2027, and what each person pays. */
export const HOMES = [
  { id: "studio", name: "Studio, just you", rent: 2151 },
  { id: "one", name: "One bedroom, just you", rent: 2402 },
  { id: "two", name: "Two bedrooms, split two ways", rent: Math.round(2964 / 2) },
  { id: "three", name: "Three bedrooms, split three ways", rent: Math.round(3760 / 3) },
] as const;
/** The most Metro charges: $18 in any 7 days. */
export const METRO = Math.round((18 * 52) / 12);

/** A month's pay before and after taxes, for one person with one job in California in 2027. */
export function monthPay(wage: number, hours: number) {
  const year = wage * hours * 52;
  const fed = Math.max(0, year - 16_600);
  const federal = Math.min(fed, 12_800) * 0.1 + Math.max(0, fed - 12_800) * 0.12;
  // California's own tax is small at this pay. The steps are the state's 2024 ones, so it's an estimate.
  const ca = Math.max(0, year - 5900);
  const state = Math.max(0, Math.min(ca, 10_756) * 0.01 + Math.max(0, Math.min(ca, 25_499) - 10_756) * 0.02 + Math.max(0, Math.min(ca, 40_245) - 25_499) * 0.04 + Math.max(0, ca - 40_245) * 0.06 - 149);
  const taxes = year * (0.0765 + 0.014) + federal + state;
  return { gross: year / 12, taxes: taxes / 12, net: (year - taxes) / 12 };
}
