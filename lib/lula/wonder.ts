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
  id: "seed" | "odds" | "rent" | "turn" | "change" | "bank";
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
  /** Where the history comes from. */
  sources?: { name: string; href: string }[];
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
  {
    id: "turn",
    school: "elementary",
    bucket: "science",
    q: "How do cars know whose turn it is?",
    setup: "Two roads cross. Everybody wants to go. Long ago, some signs just said STOP and GO.",
    minutes: 5,
    guess: { ask: "What did the sign need?", options: ["Bigger letters", "A time when everybody stops", "A louder bell"], right: 1 },
    tryLine: "Let's work the sign.",
    found: {
      title: "He added a time when everybody stops!",
      lines: ["Garrett Morgan's sign could say STOP to every side at once. The middle emptied out. Then the next side could go.", "In 1923 he got a patent. That's a paper that says you thought of it.", "He only went to elementary school, and he never stopped learning. He made a hood that helped firefighters breathe, too. Lots of stoplights still use his idea. For a moment, every side is red."],
    },
    use: {
      ask: "Everybody at your table is talking at once. What would Garrett Morgan's idea look like?",
      options: [
        { t: "Everybody talks louder", say: "Then it's even harder to hear. What did his sign do first?" },
        { t: "Everybody stops. Then one person goes", say: "Yes! Stop, make some room, and then take turns. His idea works for people, too." },
        { t: "Only the oldest person talks", say: "Then nobody else gets a turn. What did his sign do first?" },
      ],
      right: 1,
    },
    real: {
      title: "Be an inventor",
      steps: ["Watch a stoplight with your grown-up. Can you catch the moment when every side is red?", "Look around home for something that keeps going wrong. Maybe it spills, or it gets lost.", "Draw a fix. Then make it out of paper, tape or a box.", "Try it. Change one thing, and try it again."],
      careful: "Watch from the sidewalk, and hold a grown-up's hand.",
    },
    skill: "Black history, and inventing a fix for a problem",
    called: "When you make something new to fix a problem, you're an inventor.",
    sources: [
      { name: "Garrett Morgan's 1923 patent", href: "https://patents.google.com/patent/US1475024A/en" },
      { name: "Garrett Morgan at Biography", href: "https://www.biography.com/inventors/garrett-morgan" },
    ],
  },
  {
    id: "change",
    school: "middle",
    bucket: "talk",
    q: "Can somebody my age really change anything?",
    setup: "Montgomery, Alabama. March 2, 1955. The law splits the bus by race. Claudette Colvin is 15. She's told to give up her seat, she says no, and she's arrested.",
    minutes: 8,
    guess: { ask: "What finally ended that law?", options: ["The mayor gave in", "A court case, and a year of not riding", "The bus company changed its own rules"], right: 1 },
    tryLine: "That December, Black riders stopped taking the bus. You run the rides.",
    found: {
      title: "Yes. She helped end it.",
      lines: ["Nine months after Claudette Colvin, Rosa Parks was arrested, and people were ready. They stayed off the buses for 381 days. They shared cars, and some walked as many as eight miles a day.", "While they walked, four women took the city to court. Colvin was one of them. Another, Mary Louise Smith, was 18 when she was arrested. The case is called Browder v. Gayle.", "They won. The Supreme Court agreed in November 1956, and on December 21 people on Montgomery's buses could sit where they wanted. One teenager spoke up. A whole community made it stick."],
    },
    use: {
      ask: "Your school locks the bathrooms most of the day. Going by Montgomery, what gives you the best shot?",
      options: [
        { t: "Post about it once and hope", say: "That gets it noticed. Montgomery took a clear ask and people who kept showing up." },
        { t: "Write down what happens, get people together, ask for one clear change", say: "Right. Proof, people and one clear ask. Then keep going." },
        { t: "Wait for somebody famous to care", say: "Most of the people who did this weren't famous. They were neighbors with a plan." },
      ],
      right: 1,
    },
    real: {
      title: "Change one thing",
      steps: ["Pick one thing at school or on your block that isn't right.", "For a week, write down what happens: when, where and who it affects.", "Find two people who want it fixed too, and agree on one clear ask.", "Find out who can say yes. Ask them in person or in writing, and ask again if you don't hear back."],
      careful: "If speaking up doesn't feel safe, talk to an adult you trust first.",
    },
    skill: "Black history, civics and planning with limits",
    called: "It's called organizing. In civics class you'll hear collective action.",
    sources: [
      { name: "Montgomery bus boycott, the King Institute at Stanford", href: "https://kinginstitute.stanford.edu/montgomery-bus-boycott" },
      { name: "Browder v. Gayle, the King Institute at Stanford", href: "https://kinginstitute.stanford.edu/browder-v-gayle-352-us-903" },
      { name: "The bus boycott, National Park Service", href: "https://www.nps.gov/articles/montgomery-bus-boycott.htm" },
    ],
  },
  {
    id: "bank",
    school: "high",
    bucket: "math",
    q: "How do people with no money build something big?",
    setup: "Richmond, Virginia, 1903. Maggie Lena Walker grew up delivering laundry for her mother, who had once been enslaved. Now she's opening a bank.",
    minutes: 8,
    guess: { ask: "On opening day, what was the smallest deposit?", options: ["31 cents", "$5", "$50"], right: 0 },
    tryLine: "Now you run a bank.",
    found: {
      title: "A little money, from a lot of people",
      lines: ["Opening day brought in about 280 deposits, more than $8,000 in all. One person put in 31 cents. Walker gave families penny banks, and a kid with 100 pennies could open an account.", "Money in a jar helps one family. Pooled and lent out, it can buy a house, get paid back and buy another one. By 1920 the bank had made more than 600 home loans to Black families.", "She kept it safe, too. When another Black-owned bank failed in 1910, hers passed the state's inspection. She was the first Black woman to charter a bank in the United States, and it lasted for generations after her."],
    },
    use: {
      ask: "Ten friends each put in $20 a week. Every week, one person takes the whole pot, until everybody's had a turn. How much do you get on your week?",
      options: [
        { t: "$20", say: "That's what you put in each week. Count everybody's." },
        { t: "$200", say: "Right. $200 at once, with no interest and no bank. It only works if everybody keeps paying after their turn." },
        { t: "$2,000", say: "That's all ten weeks added up. One week is ten people at $20." },
      ],
      right: 1,
    },
    real: {
      title: "Start your own",
      steps: ["Pick an amount you wouldn't miss, even $2 a week, and work out what it is after a year.", "Look up a credit union near you. It's owned by the people who save there. See if teens can join.", "Ask what happens to your money if the place fails. Look for the letters FDIC or NCUA.", "Ask somebody older in your family who helped them get started, and how."],
      careful: "Only pool money with people you know well. If a money circle pays you for signing people up, it's a scam.",
    },
    skill: "Black history, percents and how banks work",
    called: "Keeping some and lending the rest is called fractional reserve banking.",
    sources: [
      { name: "The St. Luke Penny Savings Bank, National Park Service", href: "https://www.nps.gov/mawa/the-st-luke-penny-savings-bank.htm" },
      { name: "Maggie L. Walker, National Park Service", href: "https://www.nps.gov/people/maggie-l-walker.htm" },
      { name: "Maggie Lena Walker, Encyclopedia Virginia", href: "https://encyclopediavirginia.org/entries/walker-maggie-lena-1864-1934/" },
    ],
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
