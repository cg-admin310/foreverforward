// Everything on the Activities page that isn't a game or a lesson: coloring
// pages, workbook pages, and things to do with a grown-up.

import type { BucketId } from "../buckets";
import type { PicId } from "./pics";

/** On their own, or better with somebody. */
export type Who = "me" | "us";
export const WHO: Record<Who, string> = { me: "On my own", us: "With a grown-up" };

export const COLOR_SECTIONS = [
  { id: "big", title: "Big shapes" },
  { id: "adventure", title: "Little adventures" },
  { id: "explore", title: "More to explore" },
  { id: "crew", title: "Meet the crew" },
  { id: "world", title: "Our world" },
  { id: "originals", title: "Original pictures" },
] as const;
export interface Coloring { id: string; name: string; group: (typeof COLOR_SECTIONS)[number]["id"] }
export const COLORING: Coloring[] = [
  { id: "shell-hat", name: "A Shell for a Hat", group: "big" },
  { id: "boot-boat", name: "Puppy’s Boot Boat", group: "big" },
  { id: "moon-pillow", name: "Star Pillow", group: "big" },
  { id: "elephant-sprinkler", name: "Elephant Sprinkler", group: "big" },
  { id: "cupcake-scoop", name: "Cupcake Scoop", group: "big" },
  { id: "rainbow-slide", name: "Rainbow Slide", group: "big" },
  { id: "yarn-ship", name: "Kitten in Orbit", group: "big" },
  { id: "turtle-picnic", name: "Turtle’s Picnic", group: "big" },
  { id: "kart-race", name: "The Great Kart Race", group: "adventure" },
  { id: "shell-drums", name: "Eight Arms, One Beat", group: "adventure" },
  { id: "dragon-kite", name: "Up Goes the Dragon", group: "adventure" },
  { id: "fox-mail", name: "Fox Mail", group: "adventure" },
  { id: "gold-shell", name: "The Gold Shell", group: "adventure" },
  { id: "whale-ride", name: "A Ride on a Cloud Whale", group: "adventure" },
  { id: "fort", name: "The Blanket Fort", group: "adventure" },
  { id: "dino-pizza", name: "Pizza Toss", group: "adventure" },
  { id: "treehouse", name: "Inside the Treehouse", group: "explore" },
  { id: "fix-a-bot", name: "Fix a Bot", group: "explore" },
  { id: "kelp-train", name: "The Underwater Express", group: "explore" },
  { id: "dragon-garden", name: "Dragon’s Rooftop Garden", group: "explore" },
  { id: "skate-parade", name: "Roller Parade", group: "explore" },
  { id: "rover-cave", name: "The Crystal Cave", group: "explore" },
  { id: "clock-bakery", name: "Clock Tower Bakery", group: "explore" },
  { id: "sky-fair", name: "Sky Fair", group: "explore" },
  { id: "zai", name: "Zai and Mango’s String Phone", group: "crew" },
  { id: "zai-armor", name: "Zai’s Sky Bridge Race", group: "crew" },
  { id: "nari", name: "Nari in the Mirror Maze", group: "crew" },
  { id: "nari-armor", name: "Nari’s Paper Plane Chase", group: "crew" },
  { id: "omarian", name: "Omarian’s Robot Ties a Shoe", group: "crew" },
  { id: "omarian-armor", name: "Omarian and the Runaway Wheel", group: "crew" },
  { id: "kairon", name: "Kairon’s Paper Glider", group: "crew" },
  { id: "kairon-armor", name: "Kairon Connects the Clouds", group: "crew" },
  { id: "solos", name: "The SOLO Reading Fort", group: "world" },
  { id: "cloud-whale", name: "Skim and the Cloud Whale", group: "world" },
  { id: "reef", name: "Nari and Omarian at the Aquarium", group: "world" },
  { id: "pond", name: "Pip and the Frog Choir", group: "world" },
  { id: "space", name: "Zai and Mango’s Rocket Countdown", group: "world" },
  { id: "garden", name: "Sprig Finds the Ladybugs", group: "world" },
  { id: "original-zai", name: "Zai", group: "originals" },
  { id: "original-zai-armor", name: "Zai in armor", group: "originals" },
  { id: "original-nari", name: "Nari", group: "originals" },
  { id: "original-nari-armor", name: "Nari in armor", group: "originals" },
  { id: "original-omarian", name: "Omarian", group: "originals" },
  { id: "original-omarian-armor", name: "Omarian in armor", group: "originals" },
  { id: "original-kairon", name: "Kairon", group: "originals" },
  { id: "original-kairon-armor", name: "Kairon in armor", group: "originals" },
  { id: "original-solos", name: "The SOLO team", group: "originals" },
  { id: "original-cloud-whale", name: "The cloud whale", group: "originals" },
  { id: "original-reef", name: "Down at the reef", group: "originals" },
  { id: "original-pond", name: "The frog pond", group: "originals" },
  { id: "original-space", name: "Blast off", group: "originals" },
  { id: "original-garden", name: "The big garden", group: "originals" },
];
export const coloring = (id: string) => COLORING.find((c) => c.id === id);
export const colorArt = (id: string) => `/images/lula/color/${id}.png`;
export const COLORS = [
  ["Red", "#e5432f"], ["Orange", "#f58a2c"], ["Yellow", "#ffd23f"], ["Light green", "#9bd35a"], ["Green", "#2f9e57"], ["Teal", "#25b3a7"],
  ["Sky blue", "#7fd0f2"], ["Blue", "#2767d8"], ["Purple", "#7a3fd0"], ["Pink", "#f79ac0"], ["Gold", "#c9952c"], ["Gray", "#a9b0bd"],
  ["Light brown", "#e0ac7a"], ["Brown", "#a5673f"], ["Dark brown", "#5f3a24"], ["Night blue", "#1d2b57"],
] as const;

export type Band = "k2" | "g35";
export const BANDS: Record<Band, string> = { k2: "Kindergarten to 2nd", g35: "3rd to 5th" };
export const subjects = {
  maze:["mind","Planning a route"], "word-hunt":["words","Word recognition"],
  numbers:["math","Arithmetic"], next:["math","Patterns"], robot:["science","Programming steps"],
  trace:["words","Handwriting"], code:["words","Decoding letters"], story:["words","Story writing"],
  solo:["science","Engineering design"], plant:["science","Plant observations"], color:["mind","Creative focus"]
} as const satisfies Record<string,readonly [BucketId,string]>;
export interface Sheet {
  id: Exclude<keyof typeof subjects, "color">;
  name: string;
  line: string;
  pic: PicId;
  who: Who;
  /** Which grades have a version. */
  bands: Band[];
  /** The page has right answers, so it can show them. */
  answers?: boolean;
  /** The same page every time. */
  still?: boolean;
}
export const SHEETS: Sheet[] = [
  { id: "maze", name: "Maze", line: "Find the way through.", pic: "turtle", who: "me", bands: ["k2", "g35"], answers: true },
  { id: "word-hunt", name: "Word hunt", line: "Circle the hidden words.", pic: "book", who: "me", bands: ["k2", "g35"], answers: true },
  { id: "numbers", name: "Number time", line: "Count, add and multiply.", pic: "apple", who: "me", bands: ["k2", "g35"], answers: true },
  { id: "next", name: "What comes next?", line: "Finish the pattern.", pic: "star", who: "me", bands: ["k2", "g35"], answers: true },
  { id: "robot", name: "Boss the robot", line: "Write the steps. Don't bump a rock.", pic: "rocket", who: "me", bands: ["k2", "g35"], answers: true },
  { id: "trace", name: "Trace it", line: "Trace the word, then write it.", pic: "fish", who: "me", bands: ["k2"] },
  { id: "code", name: "Secret message", line: "Crack the number code.", pic: "key", who: "me", bands: ["g35"], answers: true },
  { id: "story", name: "Make a story", line: "Draw it. Then write it.", pic: "moon", who: "me", bands: ["k2", "g35"], still: true },
  { id: "solo", name: "Design a SOLO", line: "Draw your own robot buddy.", pic: "flower", who: "me", bands: ["k2", "g35"], still: true },
  { id: "plant", name: "My plant diary", line: "Watch a seed for seven days.", pic: "sprout", who: "us", bands: ["k2", "g35"], still: true },
];
/** The page that prints them all. */
export const WHOLE = "all";
export const sheet = (id: string) => SHEETS.find((s) => s.id === id);

/** Points for doing one, the first time. */
export const TOGETHER_POINTS = 30;
export const togetherKey = (id: string) => `tog:${id}`;
export interface Together { id: string; name: string; pic: PicId; color: string; mins: number; need: string; steps: string[]; ask: string; bucket: BucketId; /** A true story, read out loud with the rest. */ before?: string }
export const TOGETHER: Together[] = [
  { id: "bridge", name: "Paper bridge", bucket: "science", pic: "bridge", color: "#ffd9a0", mins: 15, need: "Two books, three sheets of paper, a pile of coins", steps: ["Stand the books up with a gap between them.", "Lay one flat sheet across. Add coins until it falls.", "Now fold a sheet back and forth, like a fan. Try again!"], ask: "Which one held more? Why do you think so?" },
  { id: "float", name: "Sink or float", bucket: "science", pic: "boat", color: "#a9dcf0", mins: 15, need: "A big bowl of water, a towel, ten small things that can get wet", steps: ["Pick one thing. Guess first: sink or float?", "Put it in the water and see.", "Make two piles on the towel."], ask: "Did any of them surprise you?" },
  { id: "music", name: "Water music", bucket: "science", pic: "water", color: "#c9b8f2", mins: 15, need: "Four of the same cups, water, a spoon", steps: ["Pour a little water in the first cup. Pour a bit more in each one after that.", "Tap the side of each cup, nice and soft.", "Line them up from low to high. Then make up a song."], ask: "What does more water do to the sound?" },
  { id: "shadow", name: "Shadow clock", bucket: "science", pic: "sun", color: "#ffe08a", mins: 10, need: "A sunny day, chalk, a spot where cars don't go", steps: ["Stand still. Your grown-up traces your shadow and writes the time.", "Come back in two hours. Stand in the same spot.", "Trace it again."], ask: "Your shadow moved. What really moved?" },
  { id: "cardboard", name: "Cardboard SOLO", bucket: "science", pic: "rocket", color: "#bfe8a6", mins: 40, need: "A small box, tape, markers, bottle caps, a grown-up with scissors", steps: ["Decide what your SOLO is good at.", "Tape on ears, eyes and helper hands. Your grown-up does the cutting.", "Give it a name. Teach it one job."], ask: "What would it say when it wakes up?" },
  { id: "walk", name: "Block walk", bucket: "science", pic: "house", color: "#f7c1b4", mins: 20, need: "Shoes, paper, a pencil", steps: ["Walk one block together. Look up high for wires, dishes and antennas.", "Draw each one you find.", "Count them when you get home."], ask: "How does the internet get to your house?" },
  { id: "store", name: "Penny store", bucket: "math", pic: "shop", color: "#bfe8a6", mins: 20, need: "Five things from the kitchen, paper, a pencil, 20 pennies or paper coins", steps: ["Make a price tag for each thing. Use numbers from 1 to 10.", "Your grown-up shops first. Count their pennies out loud.", "Trade places. Can you buy two things with 10 pennies?"], ask: "Which two things add up to 10?" },
  { id: "story-quilt", name: "Family story quilt", bucket: "words", pic: "quilt", color: "#d9c8f7", mins: 30, need: "Four squares of paper, crayons, tape", steps: ["Ask your grown-up for a true story about your family.", "Draw it in four squares: first, next, then, last.", "Tape the squares together. Tell the story, and point to each one."], ask: "Who else in your family should hear this story?", before: "Long ago in Georgia, Harriet Powers sewed stories into quilts. She was born enslaved, and she became an artist. Two of her quilts are in museums today." },
  { id: "bean", name: "Bean in a window", bucket: "science", pic: "seed", color: "#c9efb0", mins: 10, need: "A dry bean, a paper towel, a clear bag that zips, tape, water", steps: ["Wet the paper towel. Fold it and put it in the bag with the bean on top.", "Zip the bag. Tape it to a sunny window.", "Look every day. What comes out first, the root or the leaf?"], ask: "The bean had no dirt. Where did it get its food?", before: "When George Washington Carver was a boy, neighbors brought him their sick plants. They called him the plant doctor. He grew up to be a scientist." },
  { id: "string-phone", name: "String phone", bucket: "talk", pic: "cups", color: "#a9dcf0", mins: 20, need: "Two paper cups, a long string, a grown-up with a pencil", steps: ["Your grown-up pokes a small hole in the bottom of each cup.", "Push the string through both holes. Tie a knot inside each cup.", "Walk apart until the string is tight. One talks, and one listens. Then switch!"], ask: "What happens when the string is droopy?" },
  { id: "puppets", name: "Feelings puppets", bucket: "mind", pic: "puppet", color: "#ffcfa8", mins: 30, need: "Two paper bags, crayons, tape, paper scraps", steps: ["Pick two feelings, like mad and proud. Make a puppet for each one.", "Let one puppet tell what happened today.", "The other puppet listens, then asks, \"What would help?\""], ask: "Which puppet feels the most like you right now?" },
  { id: "sound-hunt", name: "Sound hunt", bucket: "words", pic: "apple", color: "#ffe08a", mins: 15, need: "A bag, paper, a pencil", steps: ["Pick a letter. Say its sound out loud.", "Find five small things that start with that sound. Put them in the bag.", "Pull them out one at a time. Say each word and write its first letter."], ask: "Did any word sound right but start with a different letter?" },
];
