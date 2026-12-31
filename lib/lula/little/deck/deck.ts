// Sky Deck: the part of LULA Littles for 3rd to 5th grade. Harder than Paper
// Hill, not the teen side yet. The name is a working one.

import type { BucketId } from "../../buckets";

export const DECK = "/lula/little/deck";
/** Which half of Littles a kid picked, kept on their own device. */
export const BAND_COOKIE = "lula_band";

export type GameId = "bot-route" | "light-the-block" | "sky-mail" | "secret-codes" | "spot-the-trick" | "word-works" | "make-it-fit";
export interface DeckGame {
  id: GameId;
  name: string;
  line: string;
  /** Said to the kid at the top of the game. */
  how: string;
  /** For grown-ups. */
  skill: string;
  bucket: BucketId;
  levels: number;
  color: string;
  /** Who does this for a living. */
  job: string;
}
export const DECK_GAMES: DeckGame[] = [
  { id: "bot-route", name: "Bot Route", line: "Write the program. Then watch it work, or watch it hit a wall.", how: "Build a program that picks up every battery and ends on the flag. Use as few blocks as you can.", skill: "Coding: order, loops and functions", bucket: "math", levels: 12, color: "#4fd8c4", job: "Robotics programmers do this all day. They write steps, watch the robot, find the bug and try again." },
  { id: "light-the-block", name: "Light the Block", line: "Every light has a rule. Pick the gates that make it true.", how: "Read the rule. Tap each gate to change it. Then test every way the switches could be set.", skill: "Logic: and, or, not", bucket: "science", levels: 10, color: "#ffc542", job: "Every computer chip is made of gates like these, billions of them. Chip designers plan how they connect." },
  { id: "sky-mail", name: "Sky Mail", line: "One package. Too many ways to go. Find the fastest.", how: "Tap from pad to pad to plan your route. Add up the minutes yourself, then send it.", skill: "Adding, decimals and fractions, planning ahead", bucket: "math", levels: 8, color: "#8fb7ff", job: "Network engineers do this for messages. Yours crosses many machines, and each one picks the next hop." },
  { id: "secret-codes", name: "Secret Codes", line: "Crack nine messages. Then write one nobody else can read.", how: "Use the tool to work out each letter, then type the message.", skill: "Patterns, binary numbers and spelling", bucket: "words", levels: 9, color: "#c5a3ff", job: "Security engineers lock up messages so only the right person can open them. Their codes use far bigger math than these." },
  { id: "spot-the-trick", name: "Spot the Trick", line: "Some of these are real. Some want your password.", how: "Decide if it's real or a trick. Then tap the parts that gave it away.", skill: "Staying safe online and checking what's true", bucket: "talk", levels: 10, color: "#ff9d76", job: "Security analysts read strange messages all day and warn everybody else." },
  { id: "word-works", name: "Word Works", line: "Big words are small words snapped together. Build them.", how: "Read what the word has to mean. Snap the right parts together, in the right order, then test it.", skill: "Word parts: prefixes, roots and endings", bucket: "words", levels: 12, color: "#ff8fc0", job: "People who name new medicines and inventions build words this way, out of parts that already mean something." },
  { id: "make-it-fit", name: "Make It Fit", line: "Homework, practice, dinner, a game. Can you get it all in?", how: "Pick something from your list, then tap the time it starts. Follow every rule.", skill: "Planning your time and working with hours and half hours", bucket: "mind", levels: 8, color: "#8be08a", job: "Stage managers plan a show minute by minute, so everybody is in the right place at the right time." },
];
export const deckGame = (id: string) => DECK_GAMES.find((g) => g.id === id);

export const LEVEL_POINTS = 10;
/** One finished level. The second key is for doing it in the fewest blocks. */
export const levelKey = (game: GameId, i: number) => `sd:${game}:${i + 1}`;
export const parKey = (i: number) => `sd:bot-route:${i + 1}:par`;
export const levelsDone = (done: string[], g: DeckGame) => Array.from({ length: g.levels }, (_, i) => done.includes(levelKey(g.id, i))).filter(Boolean).length;

export const COMIC_KEY = "sd:comic";
export const MYSTERY_KEY = "sd:mystery";
export const buildKey = (id: string) => `sd:build:${id}`;
