// Hop Squad: a run-and-jump game for kindergarten to 3rd grade.
//
// The story: the Grump King zapped the squad's ship and its nine star cells
// fell over three worlds. Each level wins one back, and every level brings
// something new: springs, paths that crumble, word blocks, the King himself.
//
// Things stop the squad, and each one takes real work to pass. The work is
// answered in different ways, so it never feels like the same thing twice:
// - number and word blocks: bump the block with the answer from underneath
// - grumps carrying crates: jump on the one with the answer
// - bubbles: pop the numbers of a count, or the words of a sentence, in order
// - counting stones: walk on the stones that fit the count, jump over the rest
// - password doors: read the password out loud and the door opens
// - the Grump King: three questions in a row
// Word questions come three ways: what a word means, which word you hear,
// and which word fits a sentence.
//
// Everything here is plain code with no browser in it, so every level can be
// checked (scripts/check-games.ts): it can be finished, and no gate can be
// jumped past.

import { shuffle } from "./games";
import { bare, wordsOn } from "./heard";
import type { SkillId } from "./skills";

export const HOP = { id: "hop-squad", name: "Hop Squad", href: "/lula/little/hop-squad", bucket: "math", skill: "Adding, taking away, multiplying and skip counting" } as const;
/** 0 is kindergarten. */
export type Grade = 0 | 1 | 2 | 3;
export const GRADES: { id: Grade; name: string; short: string }[] = [
  { id: 0, name: "Kindergarten", short: "K" },
  { id: 1, name: "1st grade", short: "1st" },
  { id: 2, name: "2nd grade", short: "2nd" },
  { id: 3, name: "3rd grade", short: "3rd" },
];
/** How a level is named in reports. */
export const levelName = (g: Grade, level: { name: string }) => `${g ? `Grade ${g}` : "Kindergarten"}, ${level.name}`;
type Rand = () => number;
const int = (r: Rand, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
const pick = <T,>(r: Rand, list: readonly T[]) => list[Math.floor(r() * list.length)];

export const HEROES = [
  { id: "bolt", name: "Bolt", about: "A robot" },
  { id: "rex", name: "Rex", about: "A dino" },
  { id: "zig", name: "Zig", about: "From space" },
] as const;
export type HeroId = (typeof HEROES)[number]["id"];

export const WORLDS = [
  { id: "hills", name: "Green Hills" },
  { id: "lava", name: "Hot Rocks" },
  { id: "dock", name: "Star Dock" },
] as const;
export type WorldId = (typeof WORLDS)[number]["id"];

/* How the squad moves. The game and the check both use these. */

export const MOVE = { run: 5.6, jump: 11.8, again: 10, gravity: 30, half: 0.36, tall: 0.95 };
/** How far one jump carries when it lands `rise` higher. With `again`, the most a second jump in the air could add. */
export function reach(rise: number, again = false, jump = MOVE.jump): number {
  const { run, gravity: g } = MOVE;
  const fall = (v: number, drop: number) => (v * v + 2 * g * drop < 0 ? NaN : (v + Math.sqrt(v * v + 2 * g * drop)) / g);
  if (!again) return run * fall(jump, -rise) || 0;
  // The second jump can wait until the very last moment that still gets up there.
  const second = (MOVE.again * MOVE.again) / (2 * g);
  return run * (fall(jump, second - rise) + MOVE.again / g + 0.12) || 0;
}

/* Number blocks */

export type Kind = "after" | "one" | "add5" | "sub5" | "add10" | "sub10" | "miss10" | "ten" | "doubles" | "add20" | "sub20" | "three" | "addTens" | "subTens" | "add1" | "sub1" | "add2" | "groups" | "times2" | "times" | "timesBig" | "tensTimes" | "missTimes" | "share" | "shareBig" | "add3" | "sub3" | "round";
export interface Problem {
  /** On the sign: "7 + 5 = ?" */
  ask: string;
  say: string;
  answer: number | string;
  /** The three blocks, mixed up. */
  picks: (number | string)[];
  /** Shown after a miss. It never gives the answer. */
  hint: string;
  /** Said once it's solved: "7 plus 5 is 12." */
  yes: string;
  /** The question has to be heard, so it's spoken even when reading out loud is switched off. */
  listen?: boolean;
  /** For the list of what was missed, when the sign alone wouldn't say enough. */
  note?: string;
  /** What it practices, for the list of what they can do. */
  skill?: SkillId;
}
/** The answer, one wrong answer somebody might really pick, and one that's close. */
function blocks(r: Rand, answer: number, traps: number[]): number[] {
  const close = shuffle(r, [answer - 1, answer + 1, answer - 2, answer + 2, ...(answer >= 20 ? [answer - 10, answer + 10] : [])]);
  const wrong = [...new Set([...traps.slice(0, 1), ...close])].filter((n) => n >= 0 && n !== answer).slice(0, 2);
  return shuffle(r, [answer, ...wrong]);
}
const KIND_SKILL: Record<Kind, SkillId> = { after: "skip", one: "plus", add5: "plus", sub5: "minus", add10: "plus", sub10: "minus", miss10: "missing", ten: "tens", doubles: "plus", add20: "plus", sub20: "minus", three: "plus", addTens: "tens", subTens: "tens", add1: "tens", sub1: "tens", add2: "tens", groups: "groups", times2: "times", times: "times", timesBig: "times", tensTimes: "times", missTimes: "times", share: "share", shareBig: "share", add3: "hundreds", sub3: "hundreds", round: "round" };
export const problem = (kind: Kind, r: Rand = Math.random): Problem => ({ ...sum(kind, r), skill: KIND_SKILL[kind] });
function sum(kind: Kind, r: Rand): Problem {
  const make = (ask: string, say: string, answer: number, hint: string, traps: number[] = [], yes = `${say} is ${answer}.`): Problem => ({ ask, say, answer, hint, yes, picks: blocks(r, answer, traps) });
  const plus = (a: number, b: number, hint: string, traps: number[] = []) => make(`${a} + ${b} = ?`, `${a} plus ${b}`, a + b, hint, traps);
  const minus = (a: number, b: number, hint: string, traps: number[] = []) => make(`${a} − ${b} = ?`, `${a} take away ${b}`, a - b, hint, traps);
  // 3rd grade: the wrong blocks are the mistakes somebody really makes, not just the numbers next door.
  const own = (ask: string, say: string, answer: number, hint: string, wrongs: number[], yes = `${say} is ${answer}.`): Problem => {
    const wrong = [...new Set(shuffle(r, wrongs))].filter((n) => n >= 0 && n !== answer).slice(0, 2);
    return { ask, say, answer, hint, yes, picks: shuffle(r, [answer, ...wrong]) };
  };
  const times = (a: number, b: number, hint: string) => own(`${a} × ${b} = ?`, `${a} times ${b}`, a * b, hint, [a * b + a, a * b - a, a * b + b, a * b - b, a + b]);
  const share = (d: number, q: number) => own(`${d * q} ÷ ${d} = ?`, `${d * q} divided by ${d}`, q, `How many ${d}s make ${d * q}? Count by ${d}s.`, [q + 1, q - 1, q + 2]);
  switch (kind) {
    case "after": {
      const a = int(r, 1, 16);
      return make(`${a}, ${a + 1}, ${a + 2}, ?`, `${a}, ${a + 1}, ${a + 2}. What comes next?`, a + 3, `Count on. What comes after ${a + 2}?`, [a + 2], `${a + 2}, then ${a + 3}.`);
    }
    case "one": {
      const a = int(r, 2, 9);
      return plus(a, 1, `What number comes right after ${a}?`, [a]);
    }
    case "add5": {
      const a = int(r, 1, 4), b = int(r, 1, 5 - a);
      return plus(a, b, `Hold up ${a} ${a === 1 ? "finger" : "fingers"}. Then ${b} more. Count them all.`);
    }
    case "sub5": {
      const a = int(r, 2, 5), b = int(r, 1, a - 1);
      return minus(a, b, `Hold up ${a} fingers. Put ${b} down. Count what is left.`);
    }
    case "add10": {
      const a = int(r, 1, 8), b = int(r, 1, 9 - a) + (a === 1 ? 1 : 0);
      return plus(a, b, `Start at ${Math.max(a, b)}. Count up ${Math.min(a, b)} more.`, [Math.abs(a - b)]);
    }
    case "sub10": {
      const a = int(r, 4, 10), b = int(r, 1, a - 1);
      return minus(a, b, `Start at ${a}. Count back ${b}.`, [a + b]);
    }
    case "miss10": {
      const total = int(r, 5, 10), a = int(r, 1, total - 1);
      return make(`${a} + ? = ${total}`, `${a} plus what number makes ${total}?`, total - a, `Start at ${a}. Count up to ${total}. How many hops?`, [total + a], `${a} plus ${total - a} makes ${total}.`);
    }
    case "ten": {
      const tens = pick(r, [10, 10, 20, 30]), n = int(r, 1, 9);
      const said = `${tens / 10} ${tens === 10 ? "ten" : "tens"} and ${n} ${n === 1 ? "one" : "ones"}.`;
      return r() < 0.5 ? plus(tens, n, said, [tens / 10 + n]) : plus(n, tens, said, [tens / 10 + n]);
    }
    case "doubles": {
      const a = int(r, 3, 9);
      return plus(a, a, `Two ${a}s. Count up ${a} from ${a}.`, [a + 2]);
    }
    case "add20": {
      const a = int(r, 5, 9), b = int(r, 11 - a, 9);
      return plus(a, b, `Make ten first. ${a} needs ${10 - a} more to make 10.`, [a + b - 10]);
    }
    case "sub20": {
      const a = int(r, 11, 18), b = int(r, 2, 9);
      return minus(a, b, `Start at ${a}. Count back ${b}.`, [a - b + 10]);
    }
    case "three": {
      const a = int(r, 1, 6), b = int(r, 1, 6), c = int(r, 1, 6);
      return make(`${a} + ${b} + ${c} = ?`, `${a} plus ${b} plus ${c}`, a + b + c, "Add two of them first. Then add the last one.", [a + b]);
    }
    case "addTens": {
      const t = pick(r, [10, 20, 30]), a = int(r, 11, 99 - t);
      return plus(a, t, `Only the tens change. ${a} has ${Math.floor(a / 10)} tens.`, [a + t / 10]);
    }
    case "subTens": {
      const t = pick(r, [10, 20, 30]), a = int(r, t + 11, 99);
      return minus(a, t, `Only the tens change. ${a} has ${Math.floor(a / 10)} tens.`, [a - t / 10]);
    }
    case "add1": {
      const a = int(r, 15, 88), b = int(r, 3, 9);
      return plus(a, b, `Start at ${a}. Count up ${b}.`, (a % 10) + b >= 10 ? [a + b - 10] : []);
    }
    case "sub1": {
      const a = int(r, 21, 95), b = int(r, 2, 9);
      return minus(a, b, `Start at ${a}. Count back ${b}.`, a % 10 < b ? [a - b + 10] : []);
    }
    case "add2": {
      const a1 = int(r, 1, 5), b1 = int(r, 1, 8 - a1), a0 = int(r, 1, 8), b0 = int(r, 0, 9 - a0);
      const [a, b] = [a1 * 10 + a0, b1 * 10 + b0];
      return plus(a, b, "Add the tens. Then add the ones.", [a + b1]);
    }
    case "groups": {
      const k = pick(r, [2, 5, 10]), n = int(r, 2, 4);
      return make(`${Array(n).fill(k).join(" + ")} = ?`, `${n} groups of ${k}`, n * k, `Count by ${k}s, ${n} times.`, [n + k]);
    }
    case "times2": {
      const n = int(r, 2, 9), k = pick(r, [2, 5, 10]);
      return times(n, k, `${n} groups of ${k}. Count by ${k}s, ${n} times.`);
    }
    case "times": {
      const a = pick(r, [3, 4, 6]), b = int(r, 2, 9);
      return r() < 0.5 ? times(a, b, `Think of ${a} rows of ${b}. Add ${b}, ${a} times.`) : times(b, a, `Think of ${b} rows of ${a}. Add ${a}, ${b} times.`);
    }
    case "timesBig": {
      const a = pick(r, [7, 8, 9]), b = int(r, 3, 9);
      return times(a, b, `Break it up. ${a} × ${b} is ${a} × ${b - 1}, and one more ${a}.`);
    }
    case "tensTimes": {
      const a = int(r, 2, 9), t = pick(r, [20, 30, 40, 50, 60]);
      return own(`${a} × ${t} = ?`, `${a} times ${t}`, a * t, `${t} is ${t / 10} tens. What is ${a} × ${t / 10}? That many tens.`, [(a * t) / 10, a * t + 10, a * t - 10, a * t + t, a + t]);
    }
    case "missTimes": {
      const a = int(r, 3, 9), b = int(r, 2, 9);
      return own(`${a} × ? = ${a * b}`, `${a} times what number makes ${a * b}?`, b, `Count by ${a}s until you reach ${a * b}. How many counts?`, [b + 1, b - 1, b + 2], `${a} times ${b} makes ${a * b}.`);
    }
    case "share":
      return share(pick(r, [2, 3, 4, 5, 10]), int(r, 2, 9));
    case "shareBig":
      return share(pick(r, [6, 7, 8, 9]), int(r, 2, 9));
    case "add3": {
      const a = int(r, 110, 690), b = int(r, 2, 29) * 10;
      return own(`${a} + ${b} = ?`, `${a} plus ${b}`, a + b, "Add the hundreds. Then add the tens. The ones stay the same.", [a + b + 10, a + b - 10, a + b + 100, a + b - 100]);
    }
    case "sub3": {
      const b = int(r, 2, 29) * 10, a = int(r, b + 110, 990);
      return own(`${a} − ${b} = ?`, `${a} take away ${b}`, a - b, "Take away the hundreds. Then take away the tens. The ones stay the same.", [a - b + 10, a - b - 10, a - b + 100, a - b - 100]);
    }
    case "round": {
      if (r() < 0.5) {
        const n = int(r, 1, 9) * 10 + int(r, 1, 9), up = Math.ceil(n / 10) * 10, to = n % 10 >= 5 ? up : up - 10;
        return own(`Round ${n} to the nearest 10`, `Round ${n} to the nearest ten.`, to, `Which two tens is ${n} between? Which one is closer? A 5 goes up.`, [to === up ? up - 10 : up, to + 20, to - 20], `${n} rounds to ${to}.`);
      }
      const n = int(r, 1, 8) * 100 + int(r, 11, 89), up = Math.ceil(n / 100) * 100, to = n % 100 >= 50 ? up : up - 100;
      return own(`Round ${n} to the nearest 100`, `Round ${n} to the nearest hundred.`, to, `Which two hundreds is ${n} between? Which one is closer? A 50 goes up.`, [to === up ? up - 100 : up, Math.round(n / 10) * 10, to + 200], `${n} rounds to ${to}.`);
    }
  }
}

/* Counting stones */

export interface Count {
  by: number;
  from: number;
}
export const STONES = 7;
/** Which two stones are fakes. Never the first or the last, and never two in a row, so one jump always clears a fake. */
export const FAKES: [number, number][] = [[1, 3], [1, 4], [1, 5], [2, 4], [2, 5], [3, 5]];
export interface Stones {
  ask: string;
  say: string;
  /** For the list of what was missed. */
  text: string;
  values: number[];
  fake: boolean[];
  hint: string;
  /** Said once they're across. */
  yes: string;
}
export function stones(c: Count, r: Rand = Math.random): Stones {
  const out = pick(r, FAKES);
  // Counting up by ones: the fakes are numbers from somewhere else, since every number in between fits.
  if (c.by === 1) {
    const odd = shuffle(r, [c.from + 6, c.from + 7, c.from + 8, c.from + 9]);
    const fake = Array.from({ length: STONES }, (_, i) => out.includes(i));
    let n = c.from;
    const values = fake.map((f) => (f ? odd.pop()! : n++));
    return { ask: `Count up from ${c.from}`, say: `Count up from ${c.from}. Jump over the stones that don\u2019t fit.`, text: `Count up from ${c.from}`, values, fake, hint: "Each hop is 1 more.", yes: "You counted up!" };
  }
  const off = c.by === 2 ? [1] : c.by === 5 ? [2, 3, 1, 4] : c.by === 10 ? [5, 1, 2] : c.by < 10 ? [1, 2, c.by - 1] : c.by === 25 ? [5, 10, 15] : [c.by / 10, c.by / 2];
  const values: number[] = [], fake: boolean[] = [];
  let last = c.from - c.by;
  for (let i = 0; i < STONES; i++) {
    fake.push(out.includes(i));
    if (fake[i]) values.push(last + pick(r, off));
    else values.push((last += c.by));
  }
  return { ask: `Count by ${c.by}s`, say: `Count by ${c.by}s. Jump over the stones that don\u2019t fit.`, text: `Count by ${c.by}s from ${c.from}`, values, fake, hint: `Each hop is ${c.by} more.`, yes: `You counted by ${c.by}s!` };
}

/* Password doors */

/** Kindergarten: words to sound out. 1st grade: short words. 2nd grade: longer sentences. 3rd grade: bigger words. Words a speech tool knows, and no names. */
export const PASSWORDS: Record<Grade, string[]> = {
  0: [
    "a red hen", "the big dog", "a hot sun", "my red bus", "the fat pig", "run and hop", "we can go", "a wet mop",
    "sit on it", "the bug hid", "a big bag", "see the bus", "he is big", "the cup is up", "ten red jets", "a fox in a box",
    "get in bed", "dad has a map", "the cat sat", "go up top", "mud on a pig", "we see a van", "hop to me", "the sun is hot",
  ],
  1: [
    "the red fox", "a big green frog", "ten hot rocks", "jump on the log", "my robot can run", "six bugs on a bus", "the sun is up", "go fast red jet",
    "a frog can hop", "dig in the sand", "the cat has a hat", "run to the ship", "seven green fish", "hop on one leg", "the moon is big", "a dog in the mud",
    "stop at the gate", "ten fat hens", "the best blue truck", "jump up and clap", "a fish can swim", "my dad has a van", "hot soup in a cup", "the duck is wet",
  ],
  2: [
    "the brave knight rides at night", "seven green dragons sleep in a cave", "three quick robots climb the tower", "open the gate for the space team",
    "a purple rocket zooms past the moon", "the secret treasure is under the bridge", "nine silly monsters dance in the rain", "my dinosaur eats pancakes for breakfast",
    "the pirate ship sails across the sea", "please unlock the giant golden door", "a tiny spider spins a silver web", "the hungry tiger jumps over the river",
    "twelve penguins slide down the snowy hill", "the wizard keeps a frog in his pocket", "five fast race cars speed around the track", "a sleepy bear snores inside the cabin",
    "the robot painted the whole fence yellow", "we found a map behind the old clock", "the volcano shakes and the ground rumbles", "eleven astronauts float above the earth",
    "the clever fox hides behind the barn", "my sister built a castle out of sand", "the dragon guards a mountain of gold", "the thunder was louder than a drum",
  ],
  3: [
    "the curious explorer discovered a hidden waterfall", "an enormous whale splashed beside the little boat", "the mountain climbers reached the frozen summit at dawn", "lightning flashed across the dark and stormy sky",
    "the young inventor built a machine that could fly", "a gentle breeze carried the kite above the trees", "the hungry caterpillar became a beautiful butterfly", "thousands of stars sparkled over the quiet desert",
    "the detective searched for clues inside the library", "our spaceship landed safely on a distant planet", "the ancient castle stood high above the village", "a family of rabbits tunneled under the garden fence",
    "the scientist mixed two liquids and watched them bubble", "brave firefighters rescued a kitten from the roof", "the orchestra practiced every evening before the concert", "a mysterious package arrived early this morning",
    "the captain steered the ship through the heavy fog", "wolves howled together beneath the bright full moon", "the gardener planted tomatoes beside the wooden gate", "an eagle soared quietly over the rocky canyon",
    "the children whispered so the baby could sleep", "giant turtles travel thousands of miles across the ocean", "the robot measured the distance between two planets", "a powerful engine pulled the train up the hill",
  ],
};
/** 3rd grade builds its own sentences: five words, none longer than seven letters, so they fit a bubble and a road. */
const BUILD: string[] = [
  "the comet has a tail", "planets travel around the sun", "rivers flow toward the ocean", "a magnet pulls metal closer", "the desert gets little rain", "bridges connect two distant places",
  "spiders have eight thin legs", "thunder follows a bright flash", "the library opens at nine", "owls hunt during the night", "our team won the trophy", "seeds need water and light",
  "the pilot checked every engine", "whales breathe through a hole", "each season brings new weather", "a compass always points north",
];
/** Sentences to build are a little easier than the ones to read out loud. */
export const linesOf = (g: Grade) => (g === 3 ? BUILD : PASSWORDS[g === 2 ? 1 : 0]);
/** Little words a speech tool drops. They count as read when the word after them was heard. */
export const SMALL = new Set(["a", "an", "the"]);
export function gentle(got: boolean[], phrase: string): boolean[] {
  const words = wordsOn(phrase);
  return got.map((g, i) => g || (SMALL.has(words[i].sound) && !!got[i + 1]));
}

/* Word blocks: what a word means */

/** The question, the right word, two wrong ones, and what's said once it's solved. */
const VOCAB: Record<Grade, [ask: string, right: string, wrong: string, other: string, yes: string][]> = {
  0: [
    ["What is the opposite of up?", "down", "in", "red", "The opposite of up is down."],
    ["What is the opposite of in?", "out", "on", "top", "The opposite of in is out."],
    ["What is the opposite of yes?", "no", "go", "me", "The opposite of yes is no."],
    ["What is the opposite of go?", "stop", "hop", "run", "The opposite of go is stop."],
    ["What is the opposite of hot?", "cold", "wet", "sun", "The opposite of hot is cold."],
    ["What is the opposite of big?", "little", "red", "mad", "The opposite of big is little."],
    ["What is the opposite of on?", "off", "up", "it", "The opposite of on is off."],
    ["Which word means happy?", "glad", "sad", "bad", "Glad means happy."],
    ["Which one is an animal?", "cat", "cup", "hat", "A cat is an animal."],
    ["Which one is a color?", "red", "bed", "run", "Red is a color."],
    ["Which one can fly?", "jet", "net", "log", "A jet can fly."],
    ["Which one can you eat?", "ham", "hat", "pen", "You can eat ham."],
  ],
  1: [
    ["Which word means very big?", "huge", "tiny", "wet", "Huge means very big."],
    ["Which word means very small?", "tiny", "tall", "loud", "Tiny means very small."],
    ["Which word means fast?", "quick", "slow", "soft", "Quick means fast."],
    ["Which word means happy?", "glad", "sad", "mad", "Glad means happy."],
    ["Which word means cold?", "chilly", "hot", "dry", "Chilly means cold."],
    ["Which word means to yell?", "shout", "sleep", "sit", "To shout is to yell."],
    ["What is the opposite of up?", "down", "top", "big", "The opposite of up is down."],
    ["What is the opposite of open?", "shut", "jump", "run", "The opposite of open is shut."],
    ["What is the opposite of day?", "night", "light", "sun", "The opposite of day is night."],
    ["Which word means to begin?", "start", "stop", "end", "To start is to begin."],
    ["Which word means to look?", "see", "hop", "eat", "To see is to look."],
    ["Which word means not clean?", "dirty", "shiny", "pretty", "Dirty means not clean."],
  ],
  2: [
    ["Which word means very big?", "enormous", "tiny", "narrow", "Enormous means very big."],
    ["Which word means very old?", "ancient", "modern", "fresh", "Ancient means very old."],
    ["Which word means smart?", "clever", "clumsy", "sleepy", "Clever means smart."],
    ["Which word means very angry?", "furious", "gentle", "cheerful", "Furious means very angry."],
    ["Which word means tired?", "weary", "lively", "eager", "Weary means tired."],
    ["Which word means easy to break?", "fragile", "sturdy", "heavy", "Fragile means easy to break."],
    ["Which word means to look quickly?", "glance", "stare", "whisper", "To glance is to look quickly."],
    ["Which word means fast?", "swift", "sluggish", "steady", "Swift means fast."],
    ["What is the opposite of brave?", "afraid", "bold", "proud", "The opposite of brave is afraid."],
    ["Which word means to shine?", "gleam", "crumble", "wander", "To gleam is to shine."],
    ["What is the opposite of float?", "sink", "drift", "glide", "The opposite of float is sink."],
    ["Which word means very hungry?", "starving", "stuffed", "thirsty", "Starving means very hungry."],
  ],
  3: [
    ["Which word means to look at closely?", "examine", "ignore", "imagine", "To examine is to look at closely."],
    ["Which word means very surprised?", "amazed", "annoyed", "amused", "Amazed means very surprised."],
    ["Which word means to make bigger?", "expand", "expect", "explain", "To expand is to make bigger."],
    ["What is the opposite of ancient?", "modern", "mighty", "muddy", "The opposite of ancient is modern."],
    ["Which word means hard to find?", "rare", "raw", "ripe", "Rare means hard to find."],
    ["Which word means to guess what comes next?", "predict", "protect", "pretend", "To predict is to guess what comes next."],
    ["What is the opposite of shallow?", "deep", "damp", "dull", "The opposite of shallow is deep."],
    ["Which word means to stay alive?", "survive", "surround", "surprise", "To survive is to stay alive."],
    ["Which word means a home for an animal?", "habitat", "harvest", "hallway", "A habitat is a home for an animal."],
    ["Which word means to put in order?", "arrange", "arrive", "argue", "To arrange is to put in order."],
    ["What is the opposite of generous?", "selfish", "sleepy", "silent", "The opposite of generous is selfish."],
    ["Which word means to change a little?", "adjust", "admire", "adopt", "To adjust is to change a little."],
    ["Which word means to heat before?", "preheat", "reheat", "overheat", "To preheat is to heat before."],
    ["Which word means without fear?", "fearless", "fearful", "feared", "Fearless means without fear."],
  ],
};
export const vocabOf = (g: Grade) => VOCAB[g];
export function wordAsk([ask, right, wrong, other, yes]: (typeof VOCAB)[Grade][number], r: Rand): Problem {
  return { ask, say: ask, answer: right, picks: shuffle(r, [right, wrong, other]), hint: "Not that one. Read each word again.", yes, skill: "meaning" };
}

/** Which word do you hear? Three words that look alike. */
const HEAR: Record<Grade, string[][]> = {
  0: [["cat", "cap", "can"], ["hot", "hop", "hog"], ["pig", "pin", "pit"], ["bed", "bad", "bud"], ["sun", "sit", "sat"], ["run", "rug", "rub"], ["map", "mop", "mad"], ["ten", "tan", "tin"]],
  1: [["ship", "shop", "chip"], ["rain", "ran", "train"], ["like", "lake", "lick"], ["then", "them", "when"], ["sheep", "sleep", "shape"], ["night", "light", "right"], ["jump", "just", "junk"], ["black", "block", "blank"]],
  2: [["through", "though", "thought"], ["quiet", "quite", "quit"], ["breath", "bread", "break"], ["caught", "could", "couch"], ["friend", "front", "fresh"], ["people", "purple", "pebble"], ["because", "before", "became"], ["strange", "strong", "string"]],
  3: [["angel", "angle", "ankle"], ["breathe", "breath", "breeze"], ["college", "collage", "collect"], ["trail", "trial", "trailer"], ["diary", "dairy", "daisy"], ["picture", "pitcher", "pasture"], ["carton", "cartoon", "carrot"], ["statue", "status", "station"]],
};
/** Which word fits? The sentence, the word that makes sense, and two that look like it. */
const FILL: Record<Grade, [line: string, right: string, wrong: string, other: string][]> = {
  0: [
    ["A frog can ___.", "hop", "hot", "hat"], ["The sun is ___.", "hot", "hop", "hit"], ["I nap in my ___.", "bed", "big", "beg"],
    ["We ___ up the hill.", "ran", "rat", "rag"], ["The cat sat on a ___.", "mat", "man", "mad"], ["A pig is in the ___.", "mud", "mug", "mop"],
  ],
  1: [
    ["The fish can ___ fast.", "swim", "swing", "sweep"], ["I ___ my teeth at night.", "brush", "bring", "brick"], ["The bird sat in its ___.", "nest", "next", "neck"],
    ["We play at the ___.", "park", "part", "pack"], ["She ___ the ball to me.", "threw", "three", "tree"], ["The rain made me ___.", "wet", "web", "went"],
    ["He rode his ___ to school.", "bike", "bake", "back"], ["The moon comes out at ___.", "night", "nine", "nice"],
  ],
  2: [
    ["The rocket will ___ at noon.", "launch", "lunch", "laugh"], ["We ___ the mountain to the top.", "climbed", "cleaned", "clapped"], ["The puppy was ___ after the long walk.", "thirsty", "thirty", "thunder"],
    ["She whispered so it stayed a ___.", "secret", "second", "season"], ["The tadpole grew into a ___.", "frog", "fog", "from"], ["He was ___ of the dark cave.", "afraid", "afford", "after"],
    ["The knight wore heavy ___.", "armor", "arrow", "apron"], ["A ___ is a place with lots of sand.", "desert", "dessert", "dentist"],
  ],
  3: [
    ["The explorer used a ___ to find north.", "compass", "compost", "company"], ["Please ___ the plants before they dry out.", "water", "waiter", "wander"], ["The crowd began to ___ when the show ended.", "applaud", "apply", "approach"],
    ["A caterpillar will ___ into a butterfly.", "change", "chance", "charge"], ["We wore helmets to ___ our heads.", "protect", "predict", "project"], ["She solved the ___ by finding the last clue.", "mystery", "misty", "mister"],
    ["The bridge will ___ the two sides of the river.", "connect", "collect", "correct"], ["Turn the music down so the room is ___.", "quiet", "quite", "quit"],
  ],
};
export const hearOf = (g: Grade) => HEAR[g];
export const fillOf = (g: Grade) => FILL[g];
export function hearAsk(set: string[], r: Rand): Problem {
  const w = pick(r, set);
  return { ask: "Which word do you hear?", say: `Find the word: ${w}.`, answer: w, picks: shuffle(r, set), hint: "Say it slowly. Look at the first sound and the last sound.", yes: `That word is ${w}.`, listen: true, note: `Find the word: ${w}`, skill: "hearword" };
}
export function fillAsk([line, right, wrong, other]: (typeof FILL)[Grade][number], r: Rand): Problem {
  return { ask: line, say: `${line.replace("___", "blank")} Which word fits?`, answer: right, picks: shuffle(r, [right, wrong, other]), hint: "Read it with each word. Which one makes sense?", yes: line.replace("___", right), skill: "fits" };
}

/* Bubbles to pop in order: the numbers of a count, or the words of a sentence */

export interface Pops {
  kind: "math" | "words";
  ask: string;
  say: string;
  /** For the list of what was missed. */
  text: string;
  /** What to pop, in order. */
  items: string[];
  /** The bubbles left to right, mixed up. A count has one extra that doesn't belong. */
  slots: string[];
  hint: string;
  yes: string;
}
/** Where the bubbles float, measured from the gate: the first one, how far apart, and the two heights. */
export const POP = { first: -13, pitch: 2.1, low: 1.9, high: 2.6 };
function mixed(r: Rand, list: string[]) {
  for (let i = 0; i < 8; i++) {
    const out = shuffle(r, list);
    if (out.some((x, k) => x !== list[k])) return out;
  }
  return [...list].reverse();
}
export function popCount(c: Count, r: Rand = Math.random): Pops {
  const items = Array.from({ length: 5 }, (_, i) => String(c.from + i * c.by));
  const odd = c.by === 1 ? c.from + 7 : c.from + c.by * 2 + pick(r, c.by === 2 ? [1] : c.by === 5 ? [2, 3] : c.by === 10 ? [5, 1] : c.by < 10 ? [1, c.by - 1] : c.by === 25 ? [10, 15] : [c.by / 2]);
  const ask = c.by === 1 ? `Count up from ${c.from}` : `Count by ${c.by}s from ${c.from}`;
  return { kind: "math", ask, say: `${ask}. Pop the numbers in order.`, text: ask, items, slots: mixed(r, [...items, String(odd)]), hint: `Start at ${c.from}. Each one is ${c.by} more.`, yes: c.by === 1 ? "You counted up!" : `You counted by ${c.by}s!` };
}
export function popLine(phrase: string, r: Rand = Math.random): Pops {
  const items = wordsOn(phrase).map((w) => bare(w.text));
  return { kind: "words", ask: "Build the sentence", say: `${phrase}. Pop the words in order.`, text: `Build the sentence: ${phrase}`, items, slots: mixed(r, items), hint: "Listen again. Which word comes first?", yes: phrase };
}

/* The levels */

/** One piece of a level, left to right. */
export type Bit =
  | ["run", number]
  /** The ground ahead is this much higher (or lower, when it's less than 0). */
  | ["step", number]
  | ["gap", number]
  /** This many pads over a hole, high and low. */
  | ["pads", number]
  /** This many pads in a row that fall a moment after you land. */
  | ["crumble", number]
  /** A wide hole with one pad that slides across. */
  | ["ride"]
  /** A spring near the end of the run before this. It throws you over whatever comes next. */
  | ["spring"]
  /** A grump walks on the run before this. */
  | ["grump"]
  /** A number question. Bump a block, or stomp the grump that carries the answer. */
  | ["blocks", How?]
  /** A word question, answered the same two ways. */
  | ["words", How?]
  /** Bubbles to pop in order: a count, or the words of a sentence. */
  | ["pops", "count" | "line"]
  | ["stones"]
  | ["door"]
  /** The Grump King: three number rounds. "mix" changes how each one is answered. */
  | ["boss", (How | "mix")?];
export type How = "bump" | "stomp";
export type GateType = "blocks" | "words" | "pops" | "stones" | "door" | "boss";
const GATE_BITS: readonly string[] = ["blocks", "words", "pops", "stones", "door", "boss"];

export interface Level {
  id: string;
  world: WorldId;
  name: string;
  /** Told before the level starts. Short enough for a 1st grader to read. */
  story: string;
  /** The word whose letters are hidden in the level, and what it means. */
  word: Record<Grade, [word: string, means: string]>;
  /** What the number blocks and the Grump King ask, in order. */
  math: Record<Grade, Kind[]>;
  count?: Record<Grade, Count>;
  /** For grown-ups. */
  skill: Record<Grade, string>;
  bits: Bit[];
}
const B: Bit = ["blocks"], W: Bit = ["words"], S: Bit = ["stones"], D: Bit = ["door"], K: Bit = ["boss"], G: Bit = ["grump"], R: Bit = ["ride"], SP: Bit = ["spring"];
/** The same questions, answered by jumping on a grump, and the two kinds of bubbles. */
const BS: Bit = ["blocks", "stomp"], WS: Bit = ["words", "stomp"], KS: Bit = ["boss", "stomp"], KM: Bit = ["boss", "mix"], PC: Bit = ["pops", "count"], PL: Bit = ["pops", "line"];
const run = (n: number): Bit => ["run", n], gap = (n: number): Bit => ["gap", n], step = (n: number): Bit => ["step", n], pads = (n: number): Bit => ["pads", n], fall = (n: number): Bit => ["crumble", n];

/** The story so far, before the first level, and how it ends. */
export const STORY = {
  start: "Oh no! The Grump King zapped our ship. Its nine star cells fell all over three worlds.",
  end: "You did it! The ship has all nine star cells. The Hop Squad is flying home.",
};
export const LEVELS: Level[] = [
  {
    id: "first-hop", world: "hills", name: "First Hop",
    story: "The first star cell is on a green hill. Run, jump, and get it back!",
    word: { 0: ["hop", "a little jump"], 1: ["hill", "land that goes up high"], 2: ["canyon", "a deep valley with steep sides"], 3: ["journey", "a long trip"] },
    math: { 0: ["after", "add5"], 1: ["add10", "add10"], 2: ["add20", "sub20"], 3: ["times2", "add3"] },
    skill: { 0: "Counting on, adding within 5", 1: "Adding within 10", 2: "Adding and taking away within 20", 3: "Multiplying by 2, 5 and 10, adding within 1,000" },
    bits: [run(9), gap(1.8), run(7), B, run(6), step(1), run(5), W, run(5), gap(2), run(4), D, run(5), step(-1), run(4), B, run(9)],
  },
  {
    id: "log-jump", world: "hills", name: "Log Jump",
    story: "A cell fell by the old stone bridge. Watch your step on the stones!",
    word: { 0: ["log", "a big cut piece of a tree"], 1: ["jump", "to push off the ground into the air"], 2: ["ancient", "very, very old"], 3: ["narrow", "not wide at all"] },
    math: { 0: ["add5", "one"], 1: ["add10", "sub10"], 2: ["doubles", "three"], 3: ["times2", "sub3"] },
    count: { 0: { by: 1, from: 1 }, 1: { by: 2, from: 2 }, 2: { by: 5, from: 30 }, 3: { by: 3, from: 3 } },
    skill: { 0: "Adding within 5, one more, counting up from 1", 1: "Adding and taking away within 10, counting by 2s", 2: "Doubles, adding three numbers, counting by 5s", 3: "Multiplying by 2, 5 and 10, taking away within 1,000, counting by 3s" },
    bits: [run(8), SP, gap(2.4), run(6), BS, run(4), pads(2), run(4), S, run(5), W, run(6), step(1), run(4), D, run(5), B, run(9)],
  },
  {
    id: "grump-hill", world: "hills", name: "Grump Hill",
    story: "The Grump King is on the hill! Bump the right numbers to knock him out of his pod.",
    word: { 0: ["mad", "how the Grump King feels"], 1: ["king", "a man who rules a land"], 2: ["clever", "smart and quick to think"], 3: ["villain", "the bad one in a story"] },
    math: { 0: ["add5", "after", "one", "add5"], 1: ["sub10", "add10", "miss10", "sub10"], 2: ["add20", "sub20", "three", "add20"], 3: ["times2", "share", "round", "times"] },
    skill: { 0: "Adding within 5, counting on, one more", 1: "Adding, taking away and missing numbers within 10", 2: "Adding and taking away within 20, three numbers", 3: "Multiplying, dividing and rounding" },
    bits: [run(12), G, gap(2), run(4), B, run(10), G, step(1.2), run(5), D, run(5), pads(2), run(4), WS, run(11), G, SP, gap(2.4), run(8), K, run(9)],
  },
  {
    id: "hot-steps", world: "lava", name: "Hot Steps",
    story: "It is hot here! The next cell is past the rocks that move.",
    word: { 0: ["hot", "very, very warm"], 1: ["rock", "a hard bit of stone"], 2: ["molten", "melted by great heat"], 3: ["scorch", "to burn the outside of a thing"] },
    math: { 0: ["sub5", "add5"], 1: ["ten", "doubles"], 2: ["addTens", "subTens"], 3: ["times", "share"] },
    count: { 0: { by: 1, from: 6 }, 1: { by: 5, from: 5 }, 2: { by: 2, from: 46 }, 3: { by: 4, from: 4 } },
    skill: { 0: "Adding and taking away within 5, counting up from 6", 1: "Tens and ones, doubles, counting by 5s", 2: "Adding and taking away tens, counting by 2s", 3: "Multiplying and dividing, counting by 4s" },
    bits: [run(8), step(1), run(3), step(1), run(4), BS, run(4), R, run(4), PC, run(5), gap(2.4), run(3), gap(2.4), run(4), D, run(10), G, W, run(6), SP, gap(2.6), run(8), B, run(9)],
  },
  {
    id: "lava-leap", world: "lava", name: "Lava Leap",
    story: "The path will crumble under your feet. Keep moving and grab the cell!",
    word: { 0: ["run", "to go fast on your feet"], 1: ["melt", "to turn soft and runny from heat"], 2: ["crumble", "to break into little bits"], 3: ["erupt", "to burst out, like lava"] },
    math: { 0: ["add5", "sub5"], 1: ["add20", "doubles"], 2: ["add1", "groups"], 3: ["times", "round"] },
    count: { 0: { by: 10, from: 10 }, 1: { by: 10, from: 10 }, 2: { by: 10, from: 7 }, 3: { by: 6, from: 6 } },
    skill: { 0: "Adding and taking away within 5, counting by 10s", 1: "Adding within 20, doubles, counting by 10s", 2: "Adding to a two-digit number, equal groups, counting by 10s from any number", 3: "Multiplying, rounding, counting by 6s" },
    bits: [run(7), fall(3), run(4), S, run(8), SP, gap(2.6), run(7), D, run(10), G, BS, run(4), fall(3), run(4), W, run(5), R, run(5), PL, run(3), B, run(9)],
  },
  {
    id: "rock-ride", world: "lava", name: "Rock Ride",
    story: "The Grump King is back, and he is mad. Send him flying again!",
    word: { 0: ["zap", "a fast flash of power"], 1: ["ride", "to sit on a thing as it moves"], 2: ["furious", "very, very angry"], 3: ["rescue", "to save from danger"] },
    math: { 0: ["sub5", "one", "add5", "sub5"], 1: ["add20", "sub10", "miss10", "add20"], 2: ["addTens", "subTens", "add1", "groups"], 3: ["times", "missTimes", "sub3", "share"] },
    count: { 0: { by: 1, from: 11 }, 1: { by: 2, from: 10 }, 2: { by: 10, from: 130 }, 3: { by: 25, from: 25 } },
    skill: { 0: "Adding and taking away within 5, one more, counting up from 11", 1: "Adding within 20, missing numbers, counting by 2s", 2: "Adding and taking away tens, equal groups, counting by 10s past 100", 3: "Multiplying, dividing, missing factors, taking away within 1,000, counting by 25s" },
    bits: [run(7), R, run(4), B, run(4), fall(2), run(3), R, run(4), WS, run(4), D, run(10), G, step(1.2), run(3), S, run(8), SP, gap(2.6), run(8), KS, run(9)],
  },
  {
    id: "star-gate", world: "dock", name: "Star Gate",
    story: "We are in space now. The star dock has three cells left.",
    word: { 0: ["sky", "what is up above us"], 1: ["star", "a far-off sun that shines at night"], 2: ["orbit", "to travel around a planet"], 3: ["galaxy", "a giant group of stars"] },
    math: { 0: ["add10", "sub5"], 1: ["sub20", "ten"], 2: ["add2", "sub1"], 3: ["timesBig", "add3"] },
    count: { 0: { by: 10, from: 30 }, 1: { by: 5, from: 25 }, 2: { by: 5, from: 75 }, 3: { by: 7, from: 7 } },
    skill: { 0: "Adding within 10, taking away within 5, counting by 10s", 1: "Taking away within 20, tens and ones, counting by 5s", 2: "Two-digit adding and taking away, counting by 5s past 100", 3: "Multiplying by 7, 8 and 9, adding within 1,000, counting by 7s" },
    bits: [run(7), pads(3), run(4), W, run(8), SP, gap(2.8), run(7), BS, run(3), step(1.3), run(3), gap(2.6), run(4), D, run(10), G, R, run(3), PC, run(4), fall(3), run(10), G, B, run(9)],
  },
  {
    id: "moon-hop", world: "dock", name: "Moon Hop",
    story: "So close! Hop across the moon pads to the next cell.",
    word: { 0: ["jet", "a very fast plane"], 1: ["moon", "the big light in the night sky"], 2: ["crater", "a big hole made by a space rock"], 3: ["gravity", "the pull that keeps us on the ground"] },
    math: { 0: ["add10", "after"], 1: ["three", "sub20"], 2: ["groups", "add2"], 3: ["shareBig", "tensTimes"] },
    count: { 0: { by: 1, from: 14 }, 1: { by: 10, from: 4 }, 2: { by: 100, from: 100 }, 3: { by: 8, from: 8 } },
    skill: { 0: "Adding within 10, counting on, counting up from 14", 1: "Adding three numbers, taking away within 20, ten more", 2: "Equal groups, two-digit adding, counting by 100s", 3: "Dividing by 6 to 9, multiplying by tens, counting by 8s" },
    bits: [run(6), R, run(3), R, run(4), S, run(11), G, pads(3), run(3), D, run(3), step(1.4), run(3), step(1.4), run(8), SP, gap(2.8), run(7), WS, run(3), fall(3), run(4), B, run(10), G, PL, run(4), BS, run(9)],
  },
  {
    id: "blast-off", world: "dock", name: "Blast Off",
    story: "This is it. Beat the Grump King, fix the ship, and fly home!",
    word: { 0: ["win", "to come in first"], 1: ["ship", "a thing that flies in space or sails"], 2: ["launch", "to send a rocket up"], 3: ["voyage", "a long trip by sea or in space"] },
    math: { 0: ["add10", "sub5", "one", "add10"], 1: ["add20", "sub20", "three", "add20"], 2: ["add2", "sub1", "addTens", "add2"], 3: ["timesBig", "shareBig", "missTimes", "tensTimes"] },
    count: { 0: { by: 10, from: 50 }, 1: { by: 10, from: 37 }, 2: { by: 10, from: 95 }, 3: { by: 9, from: 9 } },
    skill: { 0: "Adding within 10, taking away within 5, counting by 10s", 1: "Adding and taking away within 20, three numbers, counting by 10s from any number", 2: "Two-digit adding and taking away, counting by 10s past 100", 3: "Multiplying and dividing up to 9 times 9, missing factors, multiplying by tens, counting by 9s" },
    bits: [run(6), pads(2), run(3), R, run(3), BS, run(11), G, fall(3), run(3), S, run(8), SP, gap(2.8), run(7), W, run(4), D, run(11), G, step(1.4), run(3), R, run(4), PL, run(10), G, KM, run(9)],
  },
];
export const levelKey = (g: Grade, id: string) => `hop:${g}:${id}`;
/** A world's first level is always open. After that, finish one to open the next. */
export const isOpen = (i: number, g: Grade, done: readonly string[]) => i % 3 === 0 || done.includes(levelKey(g, LEVELS[i - 1].id));
/** Five for each number question on the first try, and five for finishing. */
export const points = (right: number) => right * 5 + 5;
/** How many number questions, word questions and doors a level has. */
export function sizeOf(level: Level) {
  const n = (b: string, how?: string) => level.bits.filter(([bit, arg]) => bit === b && (!how || arg === how)).length;
  return { math: n("blocks") + n("stones") + n("boss") * 3 + n("pops", "count"), words: n("words") + n("pops", "line"), doors: n("door") };
}

/** What each gate of a level asks this time: new numbers, words and passwords on every run. */
export type Ask = { type: "blocks" | "words" | "boss"; asks: Problem[] } | { type: "stones"; stones: Stones } | { type: "pops"; pops: Pops } | { type: "door"; phrase: string };
/** `canSpeak` is whether this device can say a word out loud. Without it, nothing asks "which word do you hear?" */
export function quiz(level: Level, g: Grade, r: Rand = Math.random, canSpeak = true): Ask[] {
  const kinds = level.math[g], codes = shuffle(r, PASSWORDS[g]), words = shuffle(r, VOCAB[g]), sets = shuffle(r, HEAR[g]), lines = shuffle(r, FILL[g]);
  const short = shuffle(r, linesOf(g)).filter((p) => !codes.slice(0, 2).includes(p));
  let [m, d, v, b] = [0, 0, LEVELS.indexOf(level), 0];
  const next = () => problem(kinds[m++ % kinds.length], r);
  // Word questions take turns: what it means, which one you hear, which one fits.
  const word = () => {
    const n = v++;
    return n % 3 === 1 && canSpeak ? hearAsk(sets[n % sets.length], r) : n % 3 === 2 ? fillAsk(lines[n % lines.length], r) : wordAsk(words[n % words.length], r);
  };
  return level.bits
    .filter(([bit]) => GATE_BITS.includes(bit))
    .map(([bit, arg]): Ask => {
      const type = bit as GateType;
      if (type === "blocks") return { type, asks: [next()] };
      if (type === "boss") return { type, asks: [next(), next(), next()] };
      if (type === "words") return { type, asks: [word()] };
      if (type === "stones") return { type, stones: stones(level.count![g], r) };
      if (type === "pops") return { type, pops: arg === "line" ? popLine(short[b++], r) : popCount(level.count![g], r) };
      return { type: "door", phrase: codes[d++] };
    });
}

/* Turning a level into things to stand on */

export interface Box {
  /** Left edge, and the top. */
  x: number;
  y: number;
  w: number;
  h: number;
  kind: "ground" | "pad" | "crumble" | "ride" | "plank" | "stone" | "door" | "spring";
  /** A ride goes this far to the right and back. */
  slide?: number;
  /** Which gate it belongs to. */
  gate?: number;
  /** Which stone. */
  slot?: number;
}
export interface Gate {
  type: GateType;
  /** How it's answered: bump or stomp, "mix" for the King, or which kind of bubbles. */
  how?: How | "mix" | "count" | "line";
  /** Where the way is shut, and where it opens up again. */
  x: number;
  to: number;
  y: number;
}
export interface Course {
  boxes: Box[];
  stars: [x: number, y: number][];
  /** Where the letters of the level's word float. */
  letters: [x: number, y: number][];
  grumps: { y: number; from: number; to: number }[];
  gates: Gate[];
  goal: [x: number, y: number];
  end: number;
}
/** A canyon too wide to jump, even with a second jump. */
export const CANYON = 10;
export const BLOCK = { size: 1.5, wide: 2.3, up: 2.45, at: [-7.4, -4.9, -2.4] };
const STONE = 2.2;
const DEEP = 14;
/** How hard a spring throws you, and how far that carries at a run. */
export const SPRING = 17.5;

export function build(level: Level, g: Grade = 1): Course {
  const c: Course = { boxes: [], stars: [], letters: [], grumps: [], gates: [], goal: [0, 0], end: 0 };
  let [x, y] = [0, 0];
  let last: Box | null = null;
  let ran = { from: 0, to: 0 };
  /** Plain runs, where a letter can float. */
  const open: [from: number, to: number, y: number][] = [];
  const ground = (len: number, trail = false) => {
    if (last && last.y === y && Math.abs(last.x + last.w - x) < 0.001) last.w += len;
    else c.boxes.push((last = { x, y, w: len, h: DEEP + y, kind: "ground" }));
    ran = { from: x, to: x + len };
    if (trail && len >= 5) for (let i = -1; i <= 1; i++) c.stars.push([x + len / 2 + i * 1.3, y + 0.75]);
    if (trail && len >= 4 && x > 6) open.push([x, x + len, y]);
    x += len;
  };
  /** No letter over a run with a spring or a grump on it. */
  const busy = () => void (open.at(-1)?.[0] === ran.from && open.pop());
  const arc = (from: number, wide: number) => {
    for (let i = 0; i < 3; i++) c.stars.push([from + wide * (0.2 + i * 0.3), y + (i === 1 ? 2.1 : 1.6)]);
  };
  const canyon = (type: GateType, before: number, how?: Gate["how"]) => {
    ground(before);
    c.gates.push({ type, how, x, to: x + CANYON, y });
    for (let i = 0; i < 5; i++) c.boxes.push({ x: x + i * 2, y, w: 2, h: 0.5, kind: "plank", gate: c.gates.length - 1 });
    x += CANYON;
  };
  for (const [bit, arg] of level.bits) {
    const n = typeof arg === "number" ? arg : 0;
    const how = typeof arg === "string" ? arg : undefined;
    if (bit === "run") ground(n, true);
    else if (bit === "step") y = Math.round((y + n) * 100) / 100;
    else if (bit === "gap") {
      arc(x, n);
      x += n;
    }
    else if (bit === "pads" || bit === "crumble") {
      // A running jump carries about four and a half. Each pad is wide enough to catch it from anywhere on the one before.
      for (let i = 0; i < n; i++) {
        const top = y + (bit === "crumble" ? 0.35 : i % 2 ? 0.35 : 1.05);
        c.boxes.push({ x: x + 1.5 + i * 4.3, y: top, w: 2.8, h: 0.45, kind: bit === "crumble" ? "crumble" : "pad" });
        c.stars.push([x + 2.9 + i * 4.3, top + 1.5]);
      }
      x += n * 4.3 + 1.5;
    } else if (bit === "ride") {
      c.boxes.push({ x: x + 0.5, y, w: 3, h: 0.45, kind: "ride", slide: 4.2 });
      for (let i = 0; i < 4; i++) c.stars.push([x + 1.6 + i * 1.6, y + 1.5]);
      x += 8;
    } else if (bit === "spring") {
      c.boxes.push({ x: ran.to - 3.3, y, w: 1.6, h: 0.3, kind: "spring" });
      for (let i = 0; i < 5; i++) c.stars.push([ran.to - 1.7 + i * 1.15, y + 4.6 - Math.abs(i - 2) * 0.55]);
      busy();
    } else if (bit === "grump") {
      c.grumps.push({ y, from: ran.from + 1.2, to: ran.to - 1.2 });
      busy();
    } else if (bit === "blocks" || bit === "words") canyon(bit, 10, how);
    else if (bit === "boss") canyon(bit, 12, how);
    else if (bit === "pops") canyon(bit, 15, how);
    else if (bit === "stones") {
      // A bridge of stones with no holes. Walk on the ones that fit and jump over the ones that don't:
      // a running jump from anywhere on a stone clears exactly one.
      ground(4);
      c.gates.push({ type: "stones", x, to: x + STONES * STONE, y });
      for (let i = 0; i < STONES; i++) c.boxes.push({ x: x + i * STONE, y, w: STONE, h: 0.6, kind: "stone", gate: c.gates.length - 1, slot: i });
      x += STONES * STONE;
      ground(3);
    } else if (bit === "door") {
      ground(7);
      c.gates.push({ type: "door", x: x - 2.4, to: x - 1, y });
      c.boxes.push({ x: x - 2.4, y: y + 40, w: 1.4, h: 40, kind: "door", gate: c.gates.length - 1 });
    }
  }
  c.goal = [x - 3.5, y];
  c.end = x;
  // The letters of the word, spread along the level, each one a jump above plain ground.
  const word = level.word[g][0];
  const runs = open.filter(([, to]) => to < x - 9);
  c.letters = [...word].map((_, i) => {
    const [from, to, top] = runs[Math.min(runs.length - 1, Math.floor(((i + 0.5) / word.length) * runs.length))];
    const same = [...word].filter((__, k) => k < i && Math.floor(((k + 0.5) / word.length) * runs.length) === Math.floor(((i + 0.5) / word.length) * runs.length)).length;
    return [Math.min(to - 0.8, from + 1 + same * 1.5), top + 2.25];
  });
  return c;
}

/**
 * Whether the squad can get from the start to the rocket.
 * `open` says which gates are solved. `fakes` is which stones sink.
 * `again` allows the second jump and every bit of luck, for proving a gate can't be skipped.
 */
export function canFinish(c: Course, open: (gate: number) => boolean, fakes: [number, number] = FAKES[0], again = false): boolean {
  const shut = c.boxes.filter((b) => b.kind === "door" && !open(b.gate!)).map((b) => [b.x, b.x + b.w]);
  const stand = c.boxes
    .filter((b) => (b.kind === "plank" ? open(b.gate!) : b.kind === "stone" ? open(b.gate!) && !fakes.includes(b.slot!) : b.kind !== "door" && b.kind !== "spring"))
    .map((b) => ({ from: b.x, to: b.x + b.w + (b.slide ?? 0), y: b.y }))
    // A shut door cuts the ground it stands on in two.
    .flatMap((s) => shut.reduce((parts, [l, r]) => parts.flatMap((p) => (p.from < l && p.to > r ? [{ ...p, to: l }, { ...p, from: r }] : [p])), [s]))
    .sort((a, b) => a.from - b.from);
  const high = (MOVE.jump * MOVE.jump) / (2 * MOVE.gravity) + (again ? (MOVE.again * MOVE.again) / (2 * MOVE.gravity) : 0);
  const ease = again ? 1 : 0.8;
  const springs = c.boxes.filter((b) => b.kind === "spring");
  const been = new Set([0]);
  const todo = [0];
  while (todo.length) {
    const a = stand[todo.pop()!];
    if (c.goal[0] >= a.from && c.goal[0] <= a.to) return true;
    // A spring on this ground throws higher and farther than a jump.
    const throws = springs.filter((s) => s.y === a.y && s.x >= a.from && s.x + s.w <= a.to).map((s) => s.x + s.w);
    stand.forEach((b, i) => {
      if (been.has(i) || b.from < a.from) return;
      const rise = b.y - a.y;
      const jumped = rise <= high * ease && Math.max(0, b.from - a.to) <= reach(rise, again) * ease + (again ? 0.7 : 0);
      const thrown = throws.some((from) => rise <= high + 3.5 && b.from - from <= reach(rise, again, SPRING) + (again ? 0.7 : 0));
      if (!jumped && !thrown) return;
      if (shut.some(([l, r]) => a.to <= l && b.from >= r)) return;
      been.add(i);
      todo.push(i);
    });
  }
  return false;
}
