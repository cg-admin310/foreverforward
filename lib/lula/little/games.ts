// The elementary side of LULA: the places on Paper Hill, each with one game, and Story Time in the Library.

import type { BucketId } from "../buckets";
import type { Kid, Show } from "./classes";
import type { PicId } from "./pics";

export interface LittleGame {
  id: string;
  name: string;
  bucket: BucketId;
  /** Said out loud when you get there. */
  line: string;
  /** For grown-ups. */
  skill: string;
  color: string;
  /** For 1st and 2nd grade only. The two starts are the two grades, and it stays on the one they pick. */
  early?: true;
  /** How many turns, when it isn't the usual six. */
  turns?: number;
}
export const LITTLE: LittleGame[] = [
  { id: "monster-mail", name: "Monster Mail", bucket: "words", line: "A monster sent you a letter. Can you make the monster?", skill: "Reading for details", color: "#8B6BB8", early: true, turns: 5 },
  { id: "story-train", name: "Story Train", bucket: "words", line: "The story is all mixed up! Put it back in order.", skill: "Putting a story in order", color: "#D9503F", early: true, turns: 3 },
  { id: "clue-cave", name: "Clue Cave", bucket: "words", line: "Who ate the cookies? Find the sentence that tells you!", skill: "Finding proof in a story", color: "#24315E", early: true, turns: 5 },
  { id: "frog-hop", name: "Frog Pond", bucket: "math", line: "Help the frog land on the right lily pad.", skill: "Adding, taking away, skip counting and times tables", color: "#3FA7C9" },
  { id: "cookie-words", name: "Word Bakery", bucket: "words", line: "Tap the cookies to spell the word.", skill: "Letter sounds and spelling", color: "#E98A4B" },
  { id: "pizza-party", name: "Pizza Porch", bucket: "math", line: "Put toppings on just the right slices.", skill: "Counting, equal parts and fractions", color: "#D9503F" },
  { id: "bug-garden", name: "Bug Garden", bucket: "science", line: "Look close. What does each living thing need?", skill: "Plants, animals and what they need to live", color: "#5E9E4A" },
  { id: "story-nook", name: "Story Time with Sprig", bucket: "words", line: "Listen to a story, then talk about it.", skill: "Reading and understanding short stories", color: "#8B6BB8" },
  { id: "feelings-tree", name: "Feelings Tree", bucket: "mind", line: "How does everybody feel? What could they do?", skill: "Naming feelings, kind words and slow breathing", color: "#D86F95" },
  { id: "shape-shop", name: "Shape Shop", bucket: "math", line: "Fit the pieces together until the shape is full.", skill: "Putting shapes together, equal parts and early fractions", color: "#7FC4A0" },
  { id: "put-it-there", name: "Sprig's House", bucket: "talk", line: "Listen close. Then put each thing where it goes.", skill: "Listening, following directions and words like on, in and under", color: "#8FB7E8" },
  { id: "bird-band", name: "Bird Band", bucket: "mind", line: "Hear the tune. Then play it back.", skill: "Paying attention and remembering what comes next", color: "#F2B93B" },
];
export const littleGame = (id: string) => LITTLE.find((g) => g.id === id);

/** 1 and 2 are about kindergarten to 2nd grade, 3 to 5 about 3rd to 5th. It moves with the kid. */
export type Step = 1 | 2 | 3 | 4 | 5;
export const ROUNDS = 6;
export const POINTS_EACH = 5;
export const nextStep = (now: Step, streak: number, missed: boolean): Step => Math.max(1, Math.min(5, now + (missed ? -1 : streak > 0 && streak % 2 === 0 ? 1 : 0))) as Step;

type Rand = () => number;
const int = (r: Rand, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const pick = <T,>(r: Rand, list: readonly T[]) => list[Math.floor(r() * list.length)];
export function shuffle<T>(r: Rand, list: readonly T[]): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/* Frog Pond */

export interface FrogRound {
  say: string;
  pads: number[];
  from: number;
  /** The number of the pad to land on. */
  to: number;
  why: string;
}
export function frogRound(step: Step, r: Rand = Math.random): FrogRound {
  const line = (by: number, start = 0) => Array.from({ length: 11 }, (_, i) => start + i * by);
  if (step === 1) {
    const hop = int(r, 1, 4);
    const from = int(r, 0, 10 - hop);
    return { say: `The frog is on ${from}. It hops ${hop} more. Where does it land?`, pads: line(1), from, to: from + hop, why: `${from} and ${hop} more is ${from + hop}.` };
  }
  if (step === 2) {
    const back = r() < 0.5;
    const hop = int(r, 2, 7);
    const from = back ? int(r, 10 + hop, 20) : int(r, 10, 20 - hop);
    const to = back ? from - hop : from + hop;
    return { say: `The frog is on ${from}. It hops ${back ? "back" : "ahead"} ${hop}. Where does it land?`, pads: line(1, 10), from, to, why: `${from} ${back ? "take away" : "plus"} ${hop} is ${to}.` };
  }
  const by = step === 3 ? pick(r, [2, 5, 10]) : step === 4 ? pick(r, [3, 4, 6]) : pick(r, [7, 8, 9]);
  const hops = int(r, 2, step === 3 ? 8 : 9);
  return { say: `The frog starts at 0. It takes ${hops} big hops of ${by}. Where does it land?`, pads: line(by), from: 0, to: hops * by, why: `${hops} hops of ${by} is ${hops * by}.` };
}

/* Word Bakery */

export interface WordRound {
  say: string;
  word: string;
  pic?: PicId;
  clue?: string;
  /** Which letters are missing. */
  gaps: number[];
  cookies: string[];
}
const EASY: PicId[] = ["cat", "sun", "hat", "bee", "bus", "fish", "star", "boat", "tree", "moon", "frog", "bird"];
const LONG: PicId[] = ["house", "apple", "flower", "rocket", "turtle", "cactus", "rainbow", "cloud"];
const TRICKY = [
  ["their", "The kids put on ___ coats. The coats belong to them."],
  ["there", "Look over ___, by the tree."],
  ["knew", "She studied, so she ___ the answer."],
  ["write", "Use a pencil to ___ your name."],
  ["weather", "Rain, sun and snow are kinds of ___."],
  ["because", "I wore boots ___ it was raining."],
  ["enough", "Stop pouring. That is ___ milk."],
  ["friend", "A ___ is somebody who is kind to you."],
  ["people", "Lots of ___ came to the parade."],
  ["thought", "He had a good idea. He ___ of it on the bus."],
  ["island", "Land with water all around it is an ___."],
  ["quiet", "The library is a ___ place."],
] as const;
export function wordRound(step: Step, used: string[], r: Rand = Math.random): WordRound {
  const fresh = <T,>(list: readonly T[], word: (t: T) => string) => pick(r, list.filter((x) => !used.includes(word(x))).length ? list.filter((x) => !used.includes(word(x))) : list);
  let word: string;
  let pic: PicId | undefined;
  let clue: string | undefined;
  if (step <= 4) word = pic = fresh(step <= 2 ? EASY : LONG, (w) => w);
  else [word, clue] = fresh(TRICKY, (t) => t[0]);
  const all = word.split("").map((_, i) => i);
  const gaps = step === 1 ? [int(r, 0, word.length - 1)] : step === 3 ? shuffle(r, all).slice(0, 3).sort((a, b) => a - b) : all;
  const need = gaps.map((g) => word[g]);
  const extra = shuffle(r, "abcdefghiklmnoprstuwy".split("").filter((l) => !word.includes(l))).slice(0, step === 1 ? 2 : step === 2 ? 1 : 2);
  return { say: clue ? clue.replace("___", "blank") : gaps.length === word.length ? `Spell ${word}.` : `This is ${word === "sun" || word === "moon" ? "the" : "aeiou".includes(word[0]) ? "an" : "a"} ${word}. Which ${gaps.length === 1 ? "letter is" : "letters are"} missing?`, word, pic, clue, gaps, cookies: shuffle(r, [...need, ...extra]) };
}

/* Pizza Porch */

export interface PizzaRound {
  /** Said after a miss, so the next try is a better one. */
  hint?: string;
  say: string;
  slices: number;
  want: number;
  why: string;
}
const FRACTION: Record<string, string> = { "1/2": "one half", "1/3": "one third", "2/3": "two thirds", "1/4": "one fourth", "3/4": "three fourths", "1/5": "one fifth", "2/5": "two fifths", "3/5": "three fifths", "1/6": "one sixth", "5/6": "five sixths", "3/8": "three eighths", "5/8": "five eighths", "7/8": "seven eighths" };
const slices = (n: number) => `${n} slice${n === 1 ? "" : "s"}`;
export function pizzaRound(step: Step, r: Rand = Math.random): PizzaRound {
  if (step === 1) {
    const s = pick(r, [4, 6, 8]);
    const want = int(r, 1, s - 1);
    return { say: `Put mushrooms on ${slices(want)}.`, slices: s, want, why: `You counted ${want} out of ${s} slices.`, hint: "Count them one at a time." };
  }
  if (step === 2) {
    const s = pick(r, [2, 4, 6, 8]);
    return { say: "Put mushrooms on half of the pizza.", slices: s, want: s / 2, why: `Half of ${s} slices is ${s / 2}. Both sides match.`, hint: "Half means both sides have the same number of slices." };
  }
  if (step === 3) {
    const f = pick(r, ["1/4", "3/4", "1/3", "2/3", "2/5", "3/5", "5/6", "3/8", "5/8"]);
    const [a, b] = f.split("/").map(Number);
    return { say: `Put mushrooms on ${FRACTION[f]} of the pizza.`, slices: b, want: a, why: `${b} equal slices, and ${a} of them ${a === 1 ? "has" : "have"} mushrooms. That's ${a}/${b}.`, hint: `${FRACTION[f][0].toUpperCase()}${FRACTION[f].slice(1)} means ${a} of the ${b} equal slices.` };
  }
  if (step === 4) {
    const [f, s] = pick(r, [["1/2", 8], ["1/2", 10], ["1/4", 8], ["3/4", 8], ["1/3", 6], ["2/3", 6], ["1/2", 6], ["1/5", 10]] as const);
    const [a, b] = f.split("/").map(Number);
    return { say: `This pizza has ${s} slices. Put mushrooms on ${FRACTION[f]} of it.`, slices: s, want: (s * a) / b, why: `${a}/${b} is the same as ${(s * a) / b}/${s}.`, hint: `Split the ${s} slices into ${b} equal groups. Cover ${a} of the groups.` };
  }
  const s = pick(r, [6, 8, 10, 12]);
  const a = int(r, 1, Math.floor(s / 2) - 1);
  const b = int(r, 1, s - a - 1);
  return { say: `Ana wants ${a}/${s} of the pizza with mushrooms. Ben wants ${b}/${s}. Make enough for both.`, slices: s, want: a + b, why: `${a}/${s} plus ${b}/${s} is ${a + b}/${s}.`, hint: `Ana needs ${slices(a)}. Ben needs ${slices(b)}. Add them.` };
}

/* Bug Garden and Feelings Tree: a question, with picture answers */

export interface PickRound {
  say: string;
  pic?: PicId;
  face?: Mood;
  /** A drawn scene for the top, in place of pic or face. */
  show?: Show;
  options: { text: string; pic?: PicId; face?: Mood; show?: Show }[];
  /** The first option is the right one. They're mixed up when shown. */
  why: string;
}
export type Mood = "happy" | "sad" | "mad" | "scared" | "proud" | "left out";
const o = (text: string, pic?: PicId) => ({ text, pic });
/** An answer with a drawn scene. */
const d = (text: string, show: Show) => ({ text, show });
const land = (...put: [PicId, number, number, number][]): Show => ({ place: "grass", put });
const AVA: Kid = { skin: 2, shirt: "#3FA7C9", hair: "puffs" };
const BEN: Kid = { skin: 0, shirt: "#D9503F", hair: "short" };
const DEE: Kid = { skin: 3, shirt: "#5E9E4A", hair: "short" };
const EMI: Kid = { skin: 1, shirt: "#8B6BB8", hair: "braids" };
const GARDEN: Record<1 | 2 | 3, PickRound[]> = {
  1: [
    { say: "The leaves hang down and the dirt is dry. What does the plant need?", show: land(["wilt", 100, 44, 100], ["sun", 222, 4, 60]), options: [o("Water", "water"), o("More sun", "sun"), o("A hat", "hat")], why: "Plants drink water with their roots. Dry dirt means the plant is thirsty." },
    { say: "This plant grew in a dark closet. It's pale and weak. What does it need?", show: { grow: "pale" }, options: [o("Sunlight", "sun"), o("More water", "water"), o("A boat", "boat")], why: "Plants use sunlight to make their food. Water alone isn't enough." },
    { say: "Which one is alive and grows?", options: [o("A flower", "flower"), o("A cloud", "cloud"), o("A bus", "bus")], why: "Living things grow, and need food and water. A cloud changes shape, but it isn't alive." },
    { say: "A seed is growing. What pops up out of the dirt first?", show: { grow: "root" }, options: [o("A sprout", "sprout"), o("A tall tree", "tree"), o("An apple", "apple")], why: "Every big plant starts out as a little sprout." },
    { say: "A bee lands on a flower. What is it looking for?", show: land(["flower", 80, 40, 104], ["bee", 150, 16, 60]), options: [o("Sweet food inside the flower", "flower"), o("A drink from the pond", "water"), o("A hat", "hat")], why: "Flowers make a sweet juice called nectar. Bees drink it." },
    { say: "Who has a hard shell to hide in?", options: [o("Turtle", "turtle"), o("Cat", "cat"), o("Bird", "bird")], why: "A turtle pulls in when it needs to be safe." },
    { say: "Who builds a nest?", options: [o("Bird", "bird"), o("Fish", "fish"), o("Turtle", "turtle")], why: "Many birds build nests to keep eggs safe and warm." },
  ],
  2: [
    { say: "A bee visits a flower and leaves with yellow dust on its legs. Why is that good for the garden?", show: land(["flower", 30, 50, 94], ["flower", 176, 50, 94], ["bee", 118, 14, 60]), options: [o("It helps the flowers make seeds", "seed"), o("It paints the flowers", "rainbow"), o("It waters the flowers", "water")], why: "The dust is pollen. Bees carry it from flower to flower, and seeds can grow." },
    { say: "A cactus lives where it hardly ever rains. How does it stay alive?", show: { place: "desert", put: [["cactus", 90, 36, 120]] }, options: [o("It saves water in its thick stem", "water"), o("It walks to a river", "boat"), o("It sleeps in the snow", "cloud")], why: "Its fat stem holds water for a long time." },
    { say: "What is the right order?", options: [d("Seed, sprout, flower", { row: ["seed", "sprout", "flower"], arrows: true }), d("Flower, sprout, seed", { row: ["flower", "sprout", "seed"], arrows: true }), d("Sprout, seed, flower", { row: ["sprout", "seed", "flower"], arrows: true })], why: "A seed sprouts, the sprout grows, and then it blooms." },
    { say: "Little green bugs are eating the leaves. Which garden friend eats those bugs?", show: land(["wilt", 100, 44, 100]), options: [o("Ladybug", "ladybug"), o("Cat", "cat"), o("Fish", "fish")], why: "Ladybugs eat the tiny bugs that hurt plants." },
    { say: "Two plants are the same, but one gets no water for a week. What are we testing?", show: { row: ["sprout", "wilt"], words: ["water", "no water"] }, options: [o("If plants need water", "water"), o("If plants like music", "bird"), o("If plants can see", "sun")], why: "Only one thing is different, so that's what we find out about." },
    { say: "Frogs lay eggs in the pond. What hatches out?", show: { place: "pond", put: [["frog", 30, 30, 90]] }, options: [o("Tadpoles", "water"), o("Tiny frogs with legs", "frog"), o("Fish", "fish")], why: "Tadpoles swim like fish. Later they grow legs and turn into frogs." },
    { say: "Where do roots grow, and what do they do?", show: land(["tree", 95, 22, 124]), options: [o("Under the dirt, to drink water", "water"), o("On top, to catch bugs", "ladybug"), o("In the leaves, to make shade", "cloud")], why: "Roots hold the plant still and drink up water." },
  ],
  3: [
    { say: "Grass, then a grasshopper, then a frog. What does the frog get its energy from?", show: { place: "pond", put: [["frog", 30, 30, 90]] }, options: [o("The grasshopper it ate"), o("The dirt it sits on"), o("The rain")], why: "Energy moves along the food chain, from the sun to the grass to the grasshopper to the frog." },
    { say: "All the bees leave the garden. What will probably happen next year?", show: land(["flower", 20, 50, 94], ["flower", 104, 50, 94], ["flower", 188, 50, 94]), options: [o("Fewer flowers make seeds"), o("The flowers grow twice as tall"), o("Nothing changes")], why: "Without bees moving pollen, many plants can't make new seeds." },
    { say: "Kai has 2 plants. One gets sun and water. One gets shade and no water. The second one dies. Why can't Kai say what killed it?", show: { row: ["sprout", "wilt"], words: ["has both", "has none"] }, options: [o("Two things were different"), o("He used too few pots"), o("Plants are bad for tests")], why: "A fair test changes one thing at a time." },
    { say: "Polar bears have thick fur, and desert foxes have huge ears. Why are the ears so big?", show: { place: "desert", put: [["cactus", 30, 44, 104]] }, options: [o("They let heat out and keep the fox cool"), o("They help it fly"), o("They store water")], why: "Heat leaves through thin ears. It's an adaptation: a body part that helps an animal live in its home." },
    { say: "Leaves fall in the woods and slowly turn into dark soil. Who does that work?", show: land(["tree", 20, 22, 124], ["tree", 150, 22, 124]), options: [o("Worms, mushrooms and tiny living things"), o("The wind"), o("The moon")], why: "They're called decomposers. They turn old leaves into food for new plants." },
    { say: "Baby birds look a lot like their parents, but not exactly. Why?", show: land(["tree", 20, 22, 124], ["bird", 150, 60, 70], ["bird", 224, 82, 46]), options: [o("They get traits from both parents"), o("They choose their feathers"), o("They eat different seeds")], why: "Traits are passed down from both parents, and mixed." },
    { say: "Plants make their own food. What three things do they use?", show: { grow: "sun" }, options: [o("Sunlight, water and air"), o("Dirt, bugs and rain"), o("Seeds, wind and moonlight")], why: "It's called photosynthesis. The soil helps, but it isn't the food." },
  ],
};
const m = (text: string, face: Mood) => ({ text, face });
const FEEL: Record<1 | 2, PickRound[]> = {
  1: [
    { say: "Mia's block tower fell down, and she's crying. How does she feel?", show: { kids: [{ ...EMI, sad: true, cry: true }], prop: "fallen" }, options: [m("Sad", "sad"), m("Happy", "happy"), m("Proud", "proud")], why: "She worked hard on it. Feeling sad makes sense." },
    { say: "Mia is sad about her tower. What could a friend say?", show: { kids: [BEN, { ...EMI, sad: true }], prop: "fallen" }, options: [o("Want help building it again?"), o("Ha ha, it fell!"), o("Mine is better.")], why: "Offering help is kind." },
    { say: "Jay tied his own shoes for the very first time! How does he feel?", show: { kids: [{ ...DEE, up: true }] }, options: [m("Proud", "proud"), m("Mad", "mad"), m("Scared", "scared")], why: "Proud is the good feeling when you did something hard." },
    { say: "Somebody grabbed Leo's truck. His face is hot. How does he feel?", show: { kids: [{ ...BEN, mad: true }, AVA] }, options: [m("Mad", "mad"), m("Happy", "happy"), m("Proud", "proud")], why: "Mad is okay to feel. Hitting is not okay to do." },
    { say: "Leo is mad about his truck. What could he do?", show: { kids: [{ ...BEN, mad: true }, AVA] }, options: [o("Say, \"I was using that. Please give it back.\""), o("Push the other kid"), o("Throw the truck")], why: "Strong words, safe hands. If it doesn't work, get a grown-up." },
    { say: "It's dark, and Nia heard a loud boom. How does she feel?", show: { kids: [{ ...AVA, scared: true }], night: true }, options: [m("Scared", "scared"), m("Proud", "proud"), m("Mad", "mad")], why: "Loud surprises can feel scary. You can tell a grown-up." },
    { say: "Everybody got picked for the game except Omar. How might he feel?", show: { kids: [{ ...AVA, up: true }, { ...BEN, up: true }, { ...DEE, sad: true }] }, options: [m("Left out", "left out"), m("Proud", "proud"), m("Happy", "happy")], why: "Nobody likes being left out. You could say, \"Come play with us.\"" },
  ],
  2: [
    { say: "Your friend is quiet today and won't look up. What's a good thing to say?", show: { kids: [AVA, { ...BEN, sad: true }] }, options: [o("Do you want to talk, or just sit together?"), o("What's your problem?"), o("Stop being weird.")], why: "It gives them a choice, and shows you care." },
    { say: "You feel nervous and excited about the school play at the same time. Is that okay?", show: { kids: [{ ...EMI, scared: true, up: true }] }, options: [o("Yes, you can feel two things at once"), o("No, you have to pick one"), o("Only grown-ups can")], why: "Lots of people feel both. The nervous part often fades once you start." },
    { say: "You said something mean when you were mad. What helps fix it?", show: { kids: [{ ...AVA, sad: true }, { ...DEE, sad: true, cry: true }] }, options: [o("Say what you did, say sorry, and ask how to make it better"), o("Say, \"I was just joking\""), o("Wait and hope they forget")], why: "A real sorry names what happened and tries to make it right." },
    { say: "A kid in your class keeps getting teased. You feel bad about it. What's a strong thing to do?", show: { kids: [{ ...BEN, sad: true }, AVA] }, options: [o("Stand with them and tell a grown-up"), o("Laugh so nobody teases you"), o("Record it")], why: "Telling to keep somebody safe isn't tattling." },
    { say: "You studied hard and still got a low score. Which thought helps?", show: { kids: [{ ...DEE, sad: true }] }, options: [o("I don't have it yet. What can I try next?"), o("I'm just bad at this."), o("The test is dumb.")], why: "\"Yet\" is a small word that keeps the door open." },
    { say: "A grown-up asks you to keep a secret that makes your tummy feel bad. What do you do?", show: { kids: [{ ...AVA, scared: true }] }, options: [o("Tell another grown-up you trust, right away"), o("Keep it, because you promised"), o("Try to forget it")], why: "Safe grown-ups don't ask for secrets like that. You won't be in trouble for telling." },
    { say: "Two friends want to play different games. What could work?", show: { kids: [{ ...AVA, mad: true }, { ...BEN, mad: true }], prop: "ball" }, options: [o("Play one now and the other one next"), o("Whoever yells louder picks"), o("Nobody plays")], why: "Taking turns means you both get a yes." },
  ],
};
export function pickRound(id: "bug-garden" | "feelings-tree", step: Step, used: string[], r: Rand = Math.random): PickRound {
  const bank = id === "bug-garden" ? GARDEN[step === 1 ? 1 : step <= 3 ? 2 : 3] : FEEL[step <= 2 ? 1 : 2];
  const left = bank.filter((q) => !used.includes(q.say));
  return pick(r, left.length ? left : bank);
}
/** Everything in the banks, for checking. */
export const ALL_PICKS = [...Object.values(GARDEN).flat(), ...Object.values(FEEL).flat()];
export const ALL_WORDS = { EASY, LONG, TRICKY };

/* Short stories. The Library adds covers, pictures and two longer ones. */

export interface Story {
  id: string;
  title: string;
  pic: PicId;
  /** 1: kindergarten to 2nd. 2: 3rd to 5th. */
  band: 1 | 2;
  pages: string[];
  asks: { say: string; options: string[]; why: string }[];
}
export const STORIES: Story[] = [
  {
    id: "hat", title: "The Windy Hat", pic: "hat", band: 1,
    pages: ["Pip has a red hat.", "Whoosh! The wind takes the hat.", "The hat lands in a tree.", "\"I can help,\" says Bird. Bird flies up, up, up.", "Bird drops the hat on Pip's head.", "\"Thank you!\" says Pip. \"Let's share my snack.\""],
    asks: [
      { say: "What took the hat?", options: ["The wind", "A cat", "Bird"], why: "Whoosh! The wind took it." },
      { say: "Where did the hat land?", options: ["In a tree", "In the pond", "On the bus"], why: "It got stuck in a tree." },
      { say: "Why did Pip share a snack?", options: ["To say thank you", "Pip was mad", "The snack was old"], why: "Bird helped, and Pip was thankful." },
    ],
  },
  {
    id: "seed", title: "One Small Seed", pic: "sprout", band: 1,
    pages: ["Rosa finds one small seed.", "She puts it in a cup of dirt. She gives it water.", "She looks the next day. No plant.", "She looks the day after. Still no plant!", "Rosa keeps giving it water and sun.", "One morning, she sees a tiny green sprout. \"You were working the whole time,\" she says."],
    asks: [
      { say: "What did Rosa find?", options: ["A seed", "A bug", "A coin"], why: "She found one small seed." },
      { say: "What did Rosa do when nothing grew?", options: ["She kept taking care of it", "She threw it out", "She bought a new one"], why: "She kept giving it water and sun." },
      { say: "What did Rosa learn?", options: ["Some things take time", "Seeds are loud", "Dirt is bad"], why: "The seed was growing where she couldn't see it." },
    ],
  },
  {
    id: "bus", title: "The Last Seat", pic: "bus", band: 1,
    pages: ["Theo gets on the bus. There is one seat left.", "Then Mr. Hall gets on. He has a cane.", "Theo looks at the seat. He is tired.", "He looks at Mr. Hall. \"You can sit here,\" says Theo.", "Mr. Hall smiles. \"Want to hear a joke?\"", "They laugh all the way home."],
    asks: [
      { say: "How many seats were left?", options: ["One", "Three", "Ten"], why: "There was one seat left." },
      { say: "Why did Theo give up the seat?", options: ["Mr. Hall needed it more", "The seat was wet", "Theo wanted to run"], why: "Mr. Hall had a cane." },
      { say: "How did the ride end?", options: ["They laughed", "They got lost", "Theo cried"], why: "They laughed all the way home." },
    ],
  },
  {
    id: "bridge", title: "The Bridge Crew", pic: "boat", band: 2,
    pages: ["Every spring, the creek flooded the path to school. Every spring, everybody walked the long way around and complained.", "This year, Imani drew a bridge. Her first model was made of craft sticks. It held four toy cars before it cracked in the middle.", "\"It's ruined,\" said her brother. \"It's a clue,\" said Imani. She looked at exactly where it broke.", "Her second model had triangles in the middle. It held nineteen cars, and then they ran out of cars.", "Imani took both models to the town meeting, the broken one first.", "By summer, there was a real bridge. On one post, somebody had carved a tiny triangle."],
    asks: [
      { say: "What did Imani mean by \"It's a clue\"?", options: ["The break showed her what to fix", "Somebody broke it on purpose", "She was playing a detective game"], why: "She looked at where it broke, and made that part stronger." },
      { say: "Why did she bring the broken model too?", options: ["To show how she got to the better one", "She forgot it was broken", "To make people laugh"], why: "It shows the problem, and how she solved it." },
      { say: "Why is there a triangle on the post?", options: ["To remember Imani's idea", "To show which way to walk", "The wood was cut wrong"], why: "Triangles are what made her bridge strong." },
    ],
  },
  {
    id: "night", title: "The Night Garden", pic: "moon", band: 2,
    pages: ["Mateo's grandmother kept her flowers shut tight all day. \"They're broken,\" said Mateo.", "\"They're waiting,\" said Abuela.", "That night she woke him up. The garden was silver. One by one, the white flowers opened like small umbrellas.", "Then came the moths, as soft as paper, going from bloom to bloom.", "\"White is easy to see in the dark,\" Abuela whispered. \"The bees get the day shift. These flowers saved something for the night crew.\"", "Mateo sat very still. He never called anything broken again without asking what it was waiting for."],
    asks: [
      { say: "Why are the flowers white?", options: ["So moths can see them in the dark", "They ran out of color", "Snow fell on them"], why: "Abuela said white is easy to see at night." },
      { say: "Who is the \"night crew\"?", options: ["The moths", "Mateo's cousins", "The bees"], why: "Bees get the day, and moths come at night." },
      { say: "How did Mateo change?", options: ["He learned to look longer before he decides", "He stopped liking gardens", "He started sleeping all day"], why: "He thought they were broken, and they were only waiting." },
    ],
  },
  {
    id: "record", title: "Slowest in Town", pic: "turtle", band: 2,
    pages: ["The town race had a prize for the fastest runner. Nobody had ever asked about the slowest.", "Dre finished last, eleven minutes after everybody else. The street was almost empty.", "\"What took you so long?\" asked the woman folding chairs.", "Dre opened his hands. He had two keys on a ring, a child's mitten, and a list. \"The keys go to the bakery. The mitten was by the park. And I wrote down four holes in the road, so someone can fix them.\"", "The next year there was a new prize, for the person who noticed the most.", "Dre didn't win it. Too many people had started looking."],
    asks: [
      { say: "Why was Dre so slow?", options: ["He stopped to notice and pick things up", "He hurt his foot", "He got lost"], why: "He found keys and a mitten, and wrote down holes in the road." },
      { say: "What does the ending tell you?", options: ["Dre's idea spread to other people", "Dre stopped caring", "Nobody came to the race"], why: "He didn't win because so many people had started looking too." },
      { say: "Which title would also fit?", options: ["The Boy Who Noticed", "How to Run Faster", "The Lost Bakery"], why: "The story is about noticing, more than winning." },
    ],
  },
];
