// Three reading games for 1st and 2nd grade. The words are the puzzle, so nothing here is
// read out loud unless the kid asks. Step 1 is 1st grade, step 2 is 2nd grade.

import { shuffle, type Step } from "./games";

type Rand = () => number;
const pick = <T,>(r: Rand, list: readonly T[]) => list[Math.floor(r() * list.length)];
const fresh = <T extends { id: string }>(r: Rand, list: readonly T[], used: string[]) => {
  const left = list.filter((x) => !used.includes(x.id));
  return pick(r, left.length ? left : list);
};
const grade = (step: Step) => (step === 1 ? 1 : 2);

/* Monster Mail: read the letter, build the monster. */

export const LOOKS = {
  color: ["red", "blue", "green", "yellow", "purple"],
  eyes: ["1", "2", "3"],
  top: ["horns", "hat", "bow", "bare"],
  skin: ["spots", "stripes", "plain"],
  wings: ["wings", "none"],
} as const;
export type Part = keyof typeof LOOKS;
export type Monster = Partial<Record<Part, string>>;
export const PARTS = Object.keys(LOOKS) as Part[];

/** 1st grade says it. 2nd grade makes you think about it. */
const LINES: [Record<string, string[]>, Record<string, string[]>] = [
  {
    red: ["I am red."], blue: ["I am blue."], green: ["I am green."], yellow: ["I am yellow."], purple: ["I am purple."],
    "1": ["I have one big eye."], "2": ["I have two eyes."], "3": ["I have three eyes."],
    horns: ["I have two horns on top."], hat: ["I have a hat on."], bow: ["I have a bow on top."],
    spots: ["I have lots of dots."], stripes: ["I have stripes."],
    wings: ["I have wings."], none: ["I do not have wings."],
  },
  {
    red: ["I'm the same color as a stop sign."], blue: ["I'm the color of the sky on a sunny day."], green: ["When I sit in the grass, I'm hard to see."], yellow: ["I'm the same color as a lemon."], purple: ["Mix red and blue paint, and you get my color."],
    "1": ["When I close my eye, I can't see a thing.", "Most monsters have two eyes. I have one less."], "2": ["I have a pair of eyes."], "3": ["Two eyes are not enough for me. I have one more."],
    horns: ["Be careful when you hug me! The top of my head is pointy."], hat: ["My head gets cold, so I always keep it covered."], bow: ["I tied a ribbon on top of my head."], bare: ["I lost my hat, and I don't have horns or a bow."],
    spots: ["I look like somebody splashed paint drops on me."], stripes: ["I have stripes, just like a zebra."], plain: ["You won't find any spots or stripes on me."],
    wings: ["I flew over your house last night!"], none: ["I wish I could fly, but I have to walk."],
  },
];
const NAMES = ["Zib", "Mog", "Gus", "Pim", "Wex", "Dot", "Fuzz", "Bop", "Tog", "Lum"];

export interface MailRound { id: string; name: string; lines: { part: Part; text: string }[]; want: Monster }
export function mailRound(step: Step, used: string[], r: Rand = Math.random): MailRound {
  const g = grade(step);
  const more = shuffle(r, ["top", "skin", "wings"] as Part[]).slice(0, g === 1 ? 1 : 2);
  const parts: Part[] = ["color", "eyes", ...more];
  const want: Monster = {};
  const lines = parts.map((part) => {
    const look = pick(r, LOOKS[part].filter((l) => LINES[g - 1][l]));
    want[part] = look;
    return { part, text: pick(r, LINES[g - 1][look]) };
  });
  const id = pick(r, NAMES.filter((n) => !used.includes(n)));
  return { id, name: id, want, lines: g === 1 ? lines : shuffle(r, lines) };
}

/* Story Train: put the story in order. */

export interface TrainStory { id: string; grade: 1 | 2; name: string; cars: [text: string, art: string][] }
export const TRAINS: TrainStory[] = [
  { id: "rain", grade: 1, name: "The Rainy Day", cars: [
    ["The sun is out. The sky is blue.", "day|sun,150,20,100"],
    ["Oh no! A big dark cloud comes.", "day|sun,40,20,80|storm,190,20,130"],
    ["Now it rains and rains.", "windy|storm,40,30,130|storm,220,50,130"],
    ["The rain stops. Look, a rainbow!", "day|rainbow,110,20,180"],
  ] },
  { id: "seed", grade: 1, name: "One Seed", cars: [
    ["Frog digs a hole for a seed.", "day|frog,60,110,100|seed,220,140,70"],
    ["The seed is in. Now it gets water.", "day|frog,40,110,100|water,200,70,90"],
    ["A little sprout pops up!", "day|sprout,150,90,110"],
    ["The sprout gets big. Now it is a flower.", "day|flower,140,50,150|bee,280,40,60"],
  ] },
  { id: "mitten", grade: 1, name: "The Lost Mitten", cars: [
    ["Turtle has a mitten.", "day|turtle,80,90,130|mitten,230,90,80"],
    ["The wind blows it up, up, up!", "windy|turtle,40,110,110|mitten,260,20,70,30"],
    ["It is stuck in a tree. Turtle can not get it.", "day|tree,200,40,170|mitten,250,60,50|turtle,40,120,100"],
    ["Bird gets it down. Thank you, Bird!", "day|bird,180,40,90|mitten,200,120,60|turtle,40,110,110"],
  ] },
  { id: "night", grade: 1, name: "Good Night, Cat", cars: [
    ["The sun is going down.", "sunset|cat,60,100,110"],
    ["Now it is dark. The moon is up.", "night|moon,270,20,90|cat,60,100,110"],
    ["Cat naps under the moon all night.", "night|moon,270,20,90|cat,130,130,100,90"],
    ["The sun is back. Get up, Cat!", "day|sun,280,10,90|cat,80,90,120"],
  ] },
  { id: "rocket", grade: 1, name: "Frog Goes Up", cars: [
    ["Frog gets in a rocket.", "day|rocket,200,30,170|frog,80,130,80"],
    ["Three, two, one. Up it goes!", "clouds|rocket,130,20,160"],
    ["The rocket gets to the moon.", "stars|moon,220,30,160|rocket,60,60,120"],
    ["Frog gets out and hops on the moon.", "stars|moon,90,40,210|frog,160,20,80"],
  ] },
  { id: "chest", grade: 2, name: "The Rusty Key", cars: [
    ["Crab found a rusty key in the sand.", "sea|crab,80,120,110|key,230,150,70"],
    ["“What does this key open?” she asked. She set off to find out.", "sea|crab,200,110,110|key,280,80,60"],
    ["Under the coral, she spotted an old chest with a lock.", "deep|coral,40,70,140|chest,190,110,110|crab,310,140,70"],
    ["The key fit! Inside the chest was a shiny shell.", "deep|chest,80,100,120|shell,210,90,90|crab,300,140,70"],
  ] },
  { id: "shortcut", grade: 2, name: "The Shortcut", cars: [
    ["Turtle woke up late, so he had to hurry to the bus stop.", "street|turtle,130,130,110"],
    ["Just as he got there, the bus pulled away.", "street|bus,230,80,150|turtle,30,140,90"],
    ["Bird saw it leave. “Don't worry,” she said. “I know a shortcut!”", "street|turtle,80,130,100|bird,220,60,90"],
    ["They took the shortcut over the bridge, and they beat the bus!", "day|bridge,100,90,190|turtle,130,60,70|bird,230,30,70"],
  ] },
  { id: "stars", grade: 2, name: "Lost at Sea", cars: [
    ["Frog sailed out on a calm, sunny morning.", "sea|boat,130,50,150|frog,170,30,60"],
    ["By lunchtime, the sky was dark and the waves were huge.", "windy|storm,20,10,120|boat,170,80,130,14"],
    ["When the storm ended, Frog was lost. He waited for the stars to come out.", "night|boat,130,100,130|frog,165,80,55"],
    ["He followed the brightest star all the way home.", "night|star,290,20,80|boat,60,100,130|house,310,130,80"],
  ] },
  { id: "droop", grade: 2, name: "The Thirsty Flower", cars: [
    ["Nobody had watered the flower for days, so it began to droop.", "day|wilt,140,60,140"],
    ["Cat noticed, and she ran to get some water.", "day|wilt,250,80,110|cat,60,90,110"],
    ["She gave it a drink that day, and every day after.", "day|flower,250,80,110|water,170,50,70|cat,40,100,110"],
    ["By the end of the week, the flower stood up tall again.", "day|flower,140,40,160|cat,30,120,90|sun,300,10,80"],
  ] },
  { id: "quilt", grade: 2, name: "A Warm Night", cars: [
    ["Moth was so cold at night that he could not sleep.", "night|house,200,70,140|moth,80,90,90"],
    ["The next day, he told Cat about it.", "day|moth,90,70,90|cat,220,90,120"],
    ["Cat had an idea. She sewed scraps of cloth together until she had a quilt.", "room|cat,60,100,110|quilt,210,80,130"],
    ["That night, Moth curled up under his new quilt and slept until morning.", "room|quilt,130,90,140|moth,160,40,80"],
  ] },
];
export const trainRound = (step: Step, used: string[], r: Rand = Math.random): TrainStory => fresh(r, TRAINS.filter((t) => t.grade === grade(step)), used);

/* Clue Cave: tap the sentence that answers the question. Only one sentence can be the answer,
   and the answers are spread out, so nobody can win by always tapping the same spot. */

export interface Clue { id: string; grade: 1 | 2; art: string; lines: string[]; ask: string; /** The line that proves it. */ at: number; why: string }
export const CLUES: Clue[] = [
  { id: "hat", grade: 1, art: "windy|cat,40,90,130|hat,230,40,100,16", lines: ["Cat has a hat.", "The hat falls in the pond.", "It gets all wet.", "Cat is sad."], ask: "Where did the hat fall?", at: 1, why: "It fell in the pond!" },
  { id: "hot", grade: 1, art: "day|sun,280,10,100|frog,80,100,120", lines: ["Frog sits in the sun.", "He gets too hot.", "He jumps in the pond.", "Now he can rest."], ask: "What did Frog do to cool off?", at: 2, why: "He jumped in the pond!" },
  { id: "apple", grade: 1, art: "street|bee,70,70,90|apple,165,110,70|bird,250,80,100", lines: ["Bee goes to the shop.", "She gets one apple.", "She sees Bird.", "She gives Bird the apple."], ask: "Who has the apple now?", at: 3, why: "Bird has it now!" },
  { id: "light", grade: 1, art: "night|moth,110,90,110", lines: ["It is dark out.", "Moth sees a big light.", "He flies up to it.", "It is the moon!"], ask: "What is the big light?", at: 3, why: "It's the moon!" },
  { id: "leak", grade: 1, art: "sea|boat,60,60,140,-12|turtle,240,110,110", lines: ["The boat has a hole!", "Turtle has to swim.", "He swims to the sand.", "Bird helps him get dry."], ask: "What is wrong with the boat?", at: 0, why: "It has a hole in it!" },
  { id: "shell", grade: 1, art: "sea|crab,140,100,130", lines: ["Crab digs in the sand.", "She finds a shell.", "Crab is so glad.", "She runs home."], ask: "What did Crab find?", at: 1, why: "She found a shell!" },
  { id: "bus", grade: 1, art: "street|bus,130,60,170|cat,20,130,80|frog,310,140,70", lines: ["Frog gives Cat his seat.", "The bus goes up a hill.", "It stops at the shop.", "Cat and Frog get off."], ask: "What did Frog do that was kind?", at: 0, why: "He gave Cat his seat!" },
  { id: "ice", grade: 2, art: "room|bird,170,80,120", lines: ["Bird looked out the window.", "The pond had turned to ice.", "She called her friends.", "They all came over to play."], ask: "How can you tell it is very cold outside?", at: 1, why: "Water turns to ice when it gets very cold." },
  { id: "book", grade: 2, art: "room|turtle,150,100,120|book,280,130,80", lines: ["Turtle sat down with a book.", "He read all the way to the last page.", "He wiped the tears from his eyes.", "He put the book back on the shelf."], ask: "How can you tell the book was sad?", at: 2, why: "Turtle had tears in his eyes. The story made him cry." },
  { id: "crumbs", grade: 2, art: "room|cat,60,100,120|frog,250,110,110", lines: ["Cat walked into the kitchen.", "The cookie plate was empty.", "“Who ate them all?” she asked.", "Frog had crumbs all over his chin."], ask: "Which clue tells you who ate the cookies?", at: 3, why: "Crumbs on his chin! It must have been Frog." },
  { id: "swim", grade: 2, art: "street|bus,170,70,160|bee,60,60,80", lines: ["Bee packed her swimsuit and a towel.", "She climbed onto the bus.", "She sang the whole way.", "“Are we almost there?” she asked."], ask: "How can you tell Bee is going swimming?", at: 0, why: "She packed a swimsuit and a towel. You need those to swim." },
  { id: "tape", grade: 2, art: "room|rocket,200,40,150|moth,70,100,90", lines: ["Moth built a toy rocket out of boxes.", "On his first try, it fell over.", "He taped the bottom to make it strong.", "This time, it stood up straight."], ask: "What did Moth do to fix his rocket?", at: 2, why: "He taped the bottom. That made it strong." },
  { id: "bubbles", grade: 2, art: "deep|whale,40,40,190|crab,290,140,80", lines: ["A crab was stuck under a rock.", "Whale blew bubbles until the rock rolled away.", "“Thank you, Whale!” said the crab.", "They played all afternoon."], ask: "How did the crab get free?", at: 1, why: "Whale's bubbles moved the rock, so the crab could get out." },
  { id: "garden", grade: 2, art: "day|ladybug,90,110,90|water,250,110,70", lines: ["Ladybug planted a row of seeds.", "She gave them water every day.", "She waited for two whole weeks.", "One morning, tiny green leaves poked out."], ask: "How can you tell the seeds started to grow?", at: 3, why: "Green leaves poked out. The seeds were growing!" },
];
export const clueRound = (step: Step, used: string[], r: Rand = Math.random): Clue => fresh(r, CLUES.filter((c) => c.grade === grade(step)), used);
