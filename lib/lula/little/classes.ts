// The classes in LULA Littles. Three short lessons each: a few pages to read or
// hear, one question, and something to go and do. Right answers go first; the
// page shuffles them.

import type { BucketId } from "@/lib/lula/buckets";
import type { Mood } from "./games";
import { MORE_CLASSES } from "./classes-more";
import type { PicId } from "./pics";

export type Coin = "penny" | "nickel" | "dime" | "quarter";
/** A kid in a picture. A coat makes a doctor, a suit an astronaut. */
export interface Kid {
  skin: 0 | 1 | 2 | 3;
  shirt: string;
  hair?: "puffs" | "short" | "braids";
  wear?: "coat" | "suit";
  /** Arms up. */
  up?: boolean;
  sad?: boolean;
  mad?: boolean;
  scared?: boolean;
  /** A tear. */
  cry?: boolean;
}
/** What a page or an answer shows. A plain name is one of the paper pictures; the rest are drawn to order. */
export type Show =
  | PicId
  /** plain and quiet leave the numbers off, for a question. */
  | { coins: Coin[]; sum?: boolean; plain?: boolean }
  | { clock: [hour: number, minute: number]; quiet?: boolean }
  | { blocks: number; quiet?: boolean }
  | { row: PicId[]; words?: string[]; arrows?: boolean }
  /** Square brackets light up letters: "[sh]ell". */
  | { word: string[]; pic?: PicId }
  | { roll: 1 | 2 | 3; floor?: "smooth" | "carpet" | "grass"; pull?: boolean; same?: boolean }
  | { cycle: "up" | "cloud" | "rain" | "river" }
  | { ruler: number }
  | { face: Mood }
  | { kids: Kid[]; prop?: "ball" | "swing" | "tower" | "fallen" | "cookie"; night?: boolean }
  | { place: "desert" | "sea" | "reef" | "pond" | "night" | "grass" | "room"; put: [pic: PicId, x: number, y: number, size: number][] }
  | { orbit: true }
  | { grow: "seed" | "wet" | "root" | "sprout" | "sun" | "pale" | "lean" | "jar" | "jars" | "air" }
  | { pc: "rub" | "hot" | "slow" | "warm" | "fan" | "far" | "center" | "job" }
  /** Steps for a robot: F forward, L and R turn, ? a missing step. It starts top left, facing right. */
  | { robot: string; goal?: [col: number, row: number]; wall?: [col: number, row: number]; bug?: number }
  | { wear: "right" | "wrong" };

export interface LittleLesson {
  t: string;
  pages: { say: string; pic?: PicId; solo?: boolean; show?: Show }[];
  /** A picture to look at while answering. */
  see?: Show;
  /** A picture for each answer, in the same order as options. */
  art?: [Show, Show, Show];
  ask: string;
  options: [string, string, string];
  why: string;
  /** Away from the screen. */
  go: string;
}
export interface LittleClass {
  id: string;
  name: string;
  line: string;
  bucket: BucketId;
  pic: PicId;
  color: string;
  lessons: LittleLesson[];
}
export const CLASS_POINTS = 20;
export const lessonKey = (c: string, i: number) => `k:${c}:${i + 1}`;

export const CLASSES: LittleClass[] = [
  {
    id: "grow-food",
    name: "Grow your own food",
    line: "Wake up a seed. Eat what you grew.",
    bucket: "science",
    pic: "sprout",
    color: "#BFE8A6",
    lessons: [
      {
        t: "Wake up a seed",
        pages: [
          { say: "A seed looks asleep. Inside, there's a tiny plant, all folded up.", show: { grow: "seed" } },
          { say: "Water wakes it up! The seed gets fat and cracks open.", show: { grow: "wet" } },
          { say: "The root comes out first. It goes down, down, down to find more water.", show: { grow: "root" } },
        ],
        art: [{ grow: "root" }, "flower", "apple"],
        ask: "What comes out of a seed first?",
        options: ["The root", "A flower", "An apple"],
        why: "Roots first! The plant needs a drink before it does anything else.",
        go: "Put a dry bean on a wet paper towel, inside a sandwich bag. Tape the bag to a window. Look at it every day.",
      },
      {
        t: "Plants eat light",
        pages: [
          { say: "You eat lunch. A plant makes its own lunch.", show: { grow: "sprout" } },
          { say: "Leaves catch light from the sun. They use it to turn air and water into sugar.", show: { grow: "sun" } },
          { say: "With no light, a plant turns pale. It stretches and stretches, looking for some.", show: { grow: "pale" } },
        ],
        see: { grow: "pale" },
        art: ["sun", "quilt", "bird"],
        ask: "This plant is pale and stretched out. What does it need?",
        options: ["More light", "A blanket", "Some music"],
        why: "Light! That's how it makes its food.",
        go: "Find a plant near a window. Which way does it lean? Turn the pot around. Look again in three days.",
      },
      {
        t: "A garden with no dirt",
        pages: [
          { say: "Here's a secret. Plants don't need dirt! They need the water and the plant food that's in it.", show: { grow: "jar" } },
          { say: "So you can grow lettuce in a jar of water. Some farms on rooftops do it that way.", show: { grow: "jars" } },
          { say: "Roots need air too. So always leave a little space at the top of the jar.", show: { grow: "air" } },
        ],
        see: { grow: "air" },
        ask: "Why do you leave a space at the top of the jar?",
        options: ["So the roots get air", "So a fish can visit", "So it looks pretty"],
        why: "Roots breathe too! They need water and air.",
        go: "Stand the bottom of a romaine lettuce in a little water, near a window. Change the water every day. New leaves grow from the middle!",
      },
    ],
  },
  {
    id: "stay-cool",
    name: "How computers stay cool",
    line: "Why does your game go whoosh?",
    bucket: "science",
    pic: "rocket",
    color: "#A9DCE8",
    lessons: [
      {
        t: "Working makes heat",
        pages: [
          { say: "Rub your hands together, fast! Feel that? Rubbing makes heat.", show: { pc: "rub" } },
          { say: "A computer works hard too. Electricity rushes through tiny parts inside, and they get hot.", show: { pc: "hot" } },
          { say: "If it gets too hot, it slows down to keep itself safe.", show: { pc: "slow" } },
        ],
        see: { pc: "hot" },
        ask: "What does a computer do when it gets too hot?",
        options: ["It slows down", "It goes swimming", "It grows bigger"],
        why: "It slows down. That gives it a chance to cool off.",
        go: "With your grown-up, turn on a computer. Hold your hands near it, but don't touch. Can you find the warm air?",
      },
      {
        t: "Here comes the fan",
        pages: [
          { say: "Warm air sits around the hot parts, like a blanket.", show: { pc: "warm" } },
          { say: "A fan pushes the warm air away. Cool air slides in to take its place.", show: { pc: "fan" } },
          { say: "Whoosh! That's the sound you hear when your game gets really good.", show: { pc: "fan" } },
        ],
        see: { pc: "fan" },
        ask: "What does the fan push away?",
        options: ["Warm air", "The screen", "Cold milk"],
        why: "Warm air goes out, and cool air comes in.",
        go: "Fold a sheet of paper back and forth to make a fan. Fan your face slowly. Now go fast! Which one feels cooler?",
      },
      {
        t: "A building full of computers",
        pages: [
          { say: "When you watch a video, it comes from a computer far, far away.", show: { pc: "far" } },
          { say: "Some buildings hold thousands of computers. We call that a data center.", show: { pc: "center" } },
          { say: "People keep it cool all day and all night. That's a real job, and you could do it.", show: { pc: "job" } },
        ],
        art: [{ pc: "center" }, "shop", "fish"],
        ask: "What is a data center?",
        options: ["A building full of computers", "A place to buy shoes", "A kind of fish"],
        why: "Thousands of computers, all in one place. That's a lot of fans!",
        go: "Be the teacher. Tell your grown-up why a computer needs a fan. You have one minute. Go!",
      },
    ],
  },
  {
    id: "robot-steps",
    name: "Boss of a robot",
    line: "Tell it what to do, one step at a time.",
    bucket: "math",
    pic: "star",
    color: "#FFD98A",
    lessons: [
      {
        t: "One step at a time",
        pages: [
          { say: "A robot does what its steps tell it to do.", show: { robot: "FFF", goal: [3, 0] } },
          { say: "Go forward. Turn. Go forward again. Steps like that are called a program.", show: { robot: "FRF", goal: [1, 1] } },
          { say: "If a step is missing, the robot gets stuck!", show: { robot: "FF?F", goal: [2, 1] } },
        ],
        art: [{ robot: "FRF", goal: [1, 1] }, "moon", "cookie"],
        ask: "How does a robot know what to do?",
        options: ["It follows steps", "It asks the moon", "It eats a cookie"],
        why: "Steps! Somebody wrote them. It could be you.",
        go: "You're the robot. Ask somebody to give you steps to get to the door. Only do what they say. No helping!",
      },
      {
        t: "What goes first?",
        pages: [
          { say: "Socks, then shoes. What if you did it the other way?", show: { wear: "right" } },
          { say: "The same steps in a new order do something new. Sometimes something silly.", show: { wear: "wrong" } },
          { say: "So people who write programs think hard about what goes first.", show: { robot: "FFRFF", goal: [2, 2] } },
        ],
        ask: "You're brushing your teeth. What goes first?",
        options: ["Put toothpaste on the brush", "Rinse your mouth", "Put the brush away"],
        why: "Toothpaste first. Then brush, then rinse!",
        go: "Tell somebody how to make your favorite sandwich. Make them do just what you say. Did you forget a step?",
      },
      {
        t: "Catch the bug",
        pages: [
          { say: "When the steps go wrong, we call it a bug.", show: { robot: "FFFF", bug: 2, goal: [2, 1] } },
          { say: "Everybody who writes programs makes bugs. Yes, everybody!", show: { kids: [{ skin: 2, shirt: "#3FA7C9", hair: "puffs", up: true }, { skin: 0, shirt: "#D9503F", hair: "short", up: true }, { skin: 3, shirt: "#5E9E4A", hair: "braids", up: true }] } },
          { say: "Go slow. Check one step. Fix it. Try again. That's how you catch it.", show: { robot: "FFRF", goal: [2, 1] } },
        ],
        see: { robot: "FFF", wall: [3, 0] },
        ask: "The robot bumped into a wall. What do you do?",
        options: ["Check the steps, one by one", "Give up", "Yell at the wall"],
        why: "Check them one by one. The bug is hiding in there somewhere.",
        go: "Write three steps to jump, spin and sit. Hide one mistake in them. Can somebody find your bug?",
      },
    ],
  },
  ...MORE_CLASSES,
];
export const littleClass = (id: string) => CLASSES.find((c) => c.id === id);
