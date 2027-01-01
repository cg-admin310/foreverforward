// What happens on each day of a track. The same track and day always make the
// same lesson, so it can be checked ahead of time (scripts/check-tracks.ts).
//
// The week: learn it, practice it, use it, mix it with older work, check it.
// Misses come back after 1, 3 and 7 days. The methods come from What Works
// Clearinghouse practice guides (see LULA_LEARNING.md).

import { soundOf } from "../little/heard";
import type { PassageUnit, WordUnit } from "./content";
import { MATH_1 } from "./math-1";
import { MATH_2 } from "./math-2";
import { FAST_9, MATH_9 } from "./math-9";
import { add, take } from "./math-1";
import { aloud, int, mix, one, rng, seedOf, type Gen, type MathUnit, type Model, type Problem, type Rng } from "./math-kit";
import { READING_1 } from "./reading-1";
import { READING_2 } from "./reading-2";
import { CHECKS_9, READING_9 } from "./reading-9";
import { SPELLING_9 } from "./spelling-9";
import { areaOf, levelOf, STAGE, STAGES, trackName, WEEK, weekOf, type Area, type Level, type Track, type TrackId } from "./track";

export type Step =
  | { k: "teach"; title: string; text: string; words?: string[]; list?: [string, string][]; worked?: Problem }
  | { k: "pick"; key?: string; ask: string; say?: string; /** Shown big. */ line?: string; /** Only heard, never shown. */ hear?: string; model?: Model; passage?: [string, string]; choices: string[]; answer: string; why: string[]; word?: string }
  | { k: "type"; key?: string; p: Problem }
  | { k: "spell"; key?: string; word: string; /** A sentence or a meaning. */ hint?: string; /** See it first, then it's covered. */ look: boolean; /** Just these letters to pick from. */ tiles?: string[] }
  | { k: "aloud"; title: string; text: string; again: boolean }
  | { k: "rush" };
export const graded = (s: Step) => s.k === "pick" || s.k === "type" || s.k === "spell";
/** What a grown-up sees when it's missed. Our own words, never what the kid answered. */
export function stepName(s: Step): string {
  return s.k === "spell" ? `Spell: ${s.word}` : s.k === "type" ? s.p.ask : s.k === "pick" ? (s.hear && s.line ? `Spell part of: ${s.hear}` : s.hear ? `Find the word: ${s.hear}` : s.line ? `${s.ask} ${s.line.replace("_", "___")}` : s.ask) : "";
}

/** The same, short enough to list for a kid: just the word, where there is one. */
export const shortName = (s: Step): string => (s.k === "spell" ? s.word : s.k === "pick" && s.word ? s.word : stepName(s));

export const LOW: Record<"1" | "2", WordUnit[]> = { "1": READING_1, "2": READING_2 };
export const MATH: Record<Level, MathUnit[]> = { "1": MATH_1, "2": MATH_2, "9": MATH_9 };
const split = (id: TrackId) => [areaOf(id).id, levelOf(id).id] as [Area, Level];
export const weekName = (id: TrackId, week: number): string => {
  const [area, level] = split(id);
  return (area === "math" ? MATH[level] : level !== "9" ? LOW[level] : area === "reading" ? READING_9 : SPELLING_9)[week].skill;
};

/* Words */

/** Sentences for words that sound like another word, so a kid knows which one to spell. */
const SAID: Record<string, string> = {
  time: "What time is it?", gate: "Open the gate.", sun: "The sun is hot.", red: "The apple is red.", win: "I hope we win.", road: "The bus is on the road.", night: "It is dark at night.",
  right: "You got it right.", mail: "The mail is in the box.", wait: "Wait for me.", train: "We ride the train.", tie: "He wears a tie.",
  sea: "Fish live in the sea.", see: "I see you.", bear: "The bear is in the woods.", pear: "I ate a pear.", hole: "The dog dug a hole.",
  rain: "I like the rain.", beach: "We swim at the beach.", feet: "I have two feet.", plane: "The plane can fly.", flower: "A flower grew in the yard.",
  threw: "She threw the ball.", through: "We went through the door.", blue: "The sky is blue.", stairs: "Go up the stairs.", fur: "The cat has soft fur.",
  horse: "I rode a horse.", toe: "I hurt my toe.", weigh: "How much do you weigh?", knight: "The knight had a sword.", eight: "Eight is one more than seven.",
  deer: "A deer ran in the woods.", hear: "I hear with my ears.", here: "Come here.", their: "That is their house.", there: "Put it over there.",
  write: "Write your name.", knew: "I knew the answer.", new: "I have new shoes.", groan: "He let out a groan when he got hurt.", wear: "What will you wear?",
  bread: "We baked bread.", know: "I know your name.", closed: "The door is closed.", pie: "We ate apple pie.", high: "The kite is high.",
  throne: "The king sat on his throne.", loan: "The bank gave her a loan.", sign: "Read the sign.", team: "Our team won.", seed: "Plant the seed.",
  bell: "Ring the bell.", nose: "My nose is cold.", ring: "She wears a ring.", toad: "A toad sat on a log.", weather: "The weather is cold.",
  whether: "I don't know whether to go.", read: "I like to read books.", green: "Grass is green.", knock: "Knock on the door.", which: "Which one is yours?",
  berries: "We picked berries.", chilly: "It is cold and chilly.", plum: "I ate a plum.", jam: "I like jam.", cash: "Pay with cash.",
  rice: "We ate rice.",
};
const pretty = (w: string) => w.replace(/^./, (c) => c.toUpperCase());
function sentence(unit: WordUnit, word: string): string | undefined {
  const f = unit.fills.find((x) => x.right.toLowerCase() === word.toLowerCase());
  return f ? f.q.replace("_", f.right) : SAID[word] || undefined;
}

/** How much two words look alike, so the wrong choices take a careful look. */
function alike(a: string, b: string): number {
  const pairs = (w: string) => [...`^${w}$`].slice(0, -1).map((c, i) => c + `^${w}$`[i + 1]);
  const [x, y] = [pairs(a), pairs(b)];
  return (2 * x.filter((p) => y.includes(p)).length) / (x.length + y.length) - Math.abs(a.length - b.length) * 0.03;
}
/** The closest words to each one, worked out once. */
const CLOSE = new Map<string, string[]>();
const WHY_HEAR = (w: string) => [`That word is ${w}.`, "Look at every letter, first to last."];

function hear(level: "1" | "2", u: number, i: number, r: Rng): Step {
  const units = LOW[level], word = units[u].words[i];
  const at = `${level}${u}.${i}`;
  let wrong = CLOSE.get(at);
  if (!wrong) {
    const pool = [...new Set(units.slice(Math.max(0, u - 5), u + 2).flatMap((x) => x.words))].filter((w) => w !== word && soundOf(w) !== soundOf(word));
    wrong = pool.map((w) => [w, alike(word, w)] as const).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([w]) => w);
    CLOSE.set(at, wrong);
  }
  return { k: "pick", key: `${u}h${i}`, ask: "Tap the word you hear.", hear: word, choices: mix(r, [word, ...mix(r, wrong).slice(0, level === "1" ? 2 : 3)]), answer: word, why: WHY_HEAR(word), word };
}
function fill(level: "1" | "2", u: number, i: number, r: Rng): Step {
  const f = LOW[level][u].fills[i];
  return { k: "pick", key: `${u}f${i}`, ask: "Which word fits?", line: f.q, say: `Which word fits? ${f.q.replace("_", ", blank, ")}`, choices: mix(r, [f.right, ...f.wrong]), answer: f.right, why: [f.q.replace("_", f.right)], word: f.right.toLowerCase() };
}
const about = (title: string, text: string, a: { q: string; right: string; wrong: string[] }, r: Rng): Step => ({ k: "pick", ask: a.q, passage: [title, text], choices: mix(r, [a.right, ...a.wrong]), answer: a.right, why: [`The answer is: ${a.right.replace(/[.!?]$/, "")}.`, "Go back and find the part that tells you."] });

const LETTERS = "abcdefghijklmnopqrstuvwxyz";
function spell(level: "1" | "2", u: number, i: number, r: Rng, look: boolean, tiles: boolean): Step {
  const unit = LOW[level][u], word = unit.words[i];
  const extra = mix(r, [...LETTERS].filter((c) => !word.toLowerCase().includes(c))).slice(0, 4);
  return { k: "spell", key: `${u}s${i}`, word, hint: sentence(unit, word), look, tiles: tiles && /^[a-z]+$/.test(word) ? mix(r, [...word, ...extra]) : undefined };
}
const TEAMS = [["igh", "ie", "i"], ["ai", "a", "ay"], ["ee", "ea", "e"], ["oa", "o", "ow"], ["oo", "u", "ou"], ["ou", "oo", "o"], ["oi", "oy", "o"], ["ar", "or", "er"], ["or", "ar", "er"], ["ir", "ar", "or"], ["ur", "ar", "or"], ["er", "ar", "or"], ["ay", "a", "ee"], ["ea", "a", "i"], ["ow", "oo", "i"], ["oy", "ay", "ow"], ["aw", "ow", "ay"], ["au", "ou", "a"], ["sh", "ch", "th"], ["ch", "sh", "th"], ["th", "sh", "ch"], ["wh", "sh", "th"], ["ck", "sh", "ng"], ["ng", "nk", "ck"], ["nk", "ng", "ck"], ["ew", "ow", "aw"]];
const VOWELS = ["a", "e", "i", "o", "u"];
/** One sound is missing. Null when a word doesn't have a fair one. */
function gap(level: "1" | "2", u: number, i: number, r: Rng): Step | null {
  const word = LOW[level][u].words[i].toLowerCase();
  const team = TEAMS.filter(([t]) => word.includes(t)).sort((a, b) => b[0].length - a[0].length)[0];
  const at = team ? word.indexOf(team[0]) : word.search(/[aeiou]/);
  if (at < 0 || !/^[a-z]+$/.test(word)) return null;
  const right = team?.[0] ?? word[at];
  const wrong = (team?.slice(1) ?? mix(r, VOWELS.filter((v) => v !== right))).filter((w) => soundOf(word.slice(0, at) + w + word.slice(at + right.length)) !== soundOf(word)).slice(0, 2);
  if (wrong.length < 2) return null;
  return { k: "pick", key: `${u}g${i}`, ask: "Listen. What's missing?", hear: word, line: `${word.slice(0, at)}_${word.slice(at + right.length)}`, choices: mix(r, [right, ...wrong]), answer: right, why: [`${pretty(word)} is spelled ${[...word].join(", ")}.`], word };
}

/* 9th grade */

function fits(u: number, i: number, r: Rng): Step {
  const list = READING_9[u].vocab, v = list[i];
  return { k: "pick", key: `${u}f${i}`, ask: "Which word fits?", line: v.line, choices: mix(r, list.map((x) => x.word)), answer: v.word, why: [`${pretty(v.word)}: ${v.means}.`], word: v.word };
}
function means(u: number, i: number, r: Rng): Step {
  const list = READING_9[u].vocab, v = list[i];
  return { k: "pick", key: `${u}v${i}`, ask: `What does "${v.word}" mean?`, line: v.parts, choices: mix(r, list.map((x) => x.means)), answer: v.means, why: [v.line.replace(/^_/, pretty(v.word)).replace("_", v.word)], word: v.word };
}
function spell9(u: number, i: number, look: boolean): Step {
  const w = SPELLING_9[u].words[i];
  return { k: "spell", key: `${u}s${i}`, word: w.word, hint: w.means, look };
}
/** The part people miss, without ever showing the whole wrong spelling. */
function gap9(u: number, i: number, r: Rng): Step | null {
  const { word, miss, means: m } = SPELLING_9[u].words[i];
  let a = 0, z = 0;
  while (a < Math.min(word.length, miss.length) && word[a] === miss[a]) a++;
  while (z < Math.min(word.length, miss.length) - a && word.at(-1 - z) === miss.at(-1 - z)) z++;
  // "nn" or "n", not "n" or nothing.
  if (word.length - z - a < 1 || miss.length - z - a < 1) { if (!a) return null; a--; }
  const right = word.slice(a, word.length - z), wrong = miss.slice(a, miss.length - z);
  if (right.length > 4 || wrong.length > 4 || right === wrong) return null;
  return { k: "pick", key: `${u}g${i}`, ask: "What goes in the gap?", hear: word, line: `${word.slice(0, a)}_${word.slice(word.length - z)}`, say: m, choices: mix(r, [right, wrong]), answer: right, why: [`${pretty(word)}: ${m}.`, SPELLING_9[u].teach], word };
}

/* Math */

const sum = (gen: Gen, key: string, r: Rng): Step => {
  const p = gen(r);
  return p.choices ? { k: "pick", key, ask: p.ask, say: aloud(p), model: p.model, choices: p.choices, answer: p.answer, why: p.why } : { k: "type", key, p };
};
/** Problems with no repeats in one sitting. */
function sums(unit: MathUnit, u: number, story: boolean, n: number, r: Rng): Step[] {
  const out: Step[] = [], seen = new Set<string>();
  for (let tries = 0; out.length < n && tries < n * 12; tries++) {
    const s = sum(story ? unit.story : unit.gen, `${u}${story ? "w" : "m"}`, r);
    const id = JSON.stringify(s.k === "type" ? [s.p.ask, s.p.model] : s.k === "pick" ? [s.ask, s.model] : 0);
    if (seen.has(id) && tries < n * 8) continue;
    seen.add(id);
    out.push(s);
  }
  return out;
}
/** One quick fact for the one-minute round. */
export function fact(id: TrackId, week: number, r: Rng): Problem {
  const level = levelOf(id).id;
  const top = level === "2" ? 20 : week < 12 ? 10 : 20;
  return (level === "9" ? FAST_9 : one(r, [add(1, top / 2, top), take(Math.min(5, top), top)]))(r);
}

/* Putting a day together */

/** Builds one thing to practice from its key, like "12h3". Null if it isn't ours. */
export function stepFor(id: TrackId, key: string, r: Rng): Step | null {
  const m = key.match(/^(\d{1,2})([a-z])(\d{0,2})$/);
  if (!m) return null;
  const [area, level] = split(id), u = Number(m[1]), kind = m[2], i = Number(m[3] || 0);
  if (u > 35) return null;
  if (area === "math") return kind === "m" ? sum(MATH[level][u].gen, key, r) : kind === "w" ? sum(MATH[level][u].story, key, r) : null;
  if (level === "9") {
    if (area === "reading") return i > 3 ? null : kind === "f" ? fits(u, i, r) : kind === "v" ? means(u, i, r) : null;
    return i > 7 ? null : kind === "s" ? spell9(u, i, false) : kind === "g" ? gap9(u, i, r) : null;
  }
  if (i > (kind === "f" ? 2 : 9)) return null;
  return kind === "h" ? hear(level, u, i, r) : kind === "f" ? fill(level, u, i, r) : kind === "s" ? spell(level, u, i, r, false, true) : kind === "g" ? gap(level, u, i, r) : null;
}
const KIND: Record<Area, [low: string[], high: string[]]> = { reading: [["h"], ["f", "v"]], spelling: [["s"], ["s"]], math: [["m"], ["m"]] };
const SIZE = (area: Area, level: Level) => (area === "math" ? 1 : level === "9" ? (area === "reading" ? 4 : 8) : 10);

/** Older work, mixed in. What they missed comes first, then something from a past week. */
function older(id: TrackId, t: Track, day: number, n: number, r: Rng): Step[] {
  const [area, level] = split(id), now = weekOf(t, day);
  const keys = Object.entries(t.due).filter(([, [, on]]) => on <= day).sort((a, b) => a[1][1] - b[1][1]).map(([k]) => k);
  // In the first week there's nothing older, so it's this week's work once more.
  const first = weekOf(t, 0), last = Math.max(first, now - 1);
  for (let tries = 0; day > 0 && keys.length < n && tries < 30; tries++) {
    const k = `${int(r, first, last)}${one(r, KIND[area][level === "9" ? 1 : 0])}${area === "math" ? "" : int(r, 0, SIZE(area, level) - 1)}`;
    if (!keys.includes(k)) keys.push(k);
  }
  return keys.slice(0, n).flatMap((k) => stepFor(id, k, r) ?? []);
}
/** The same thing isn't asked twice in one day. Math comes out different each time, so it can be. */
const once = (steps: Step[]) => steps.filter((s, i) => !("key" in s) || !s.key || /[mw]$/.test(s.key) || steps.findIndex((x) => "key" in x && x.key === s.key) === i);
const few = (r: Rng, n: number, from: number[]) => mix(r, from).slice(0, n);
const upTo = (n: number) => Array.from({ length: n }, (_, i) => i);
const real = (list: (Step | null)[]) => list.filter((s): s is Step => !!s);

function lowReading(level: "1" | "2", u: number, dow: number, past: (n: number) => Step[], r: Rng): Step[] {
  const unit = LOW[level][u], words = (a: number, b: number) => [...unit.words.slice(a, b), ...unit.know].join(" ");
  const title = pretty(unit.skill);
  if (dow === 0) return [...past(3), { k: "teach", title, text: unit.teach, words: unit.words.slice(0, 5) }, { k: "aloud", title: "Read these words", text: words(0, 5), again: false }, ...[0, 1, 2, 3].map((i) => hear(level, u, i, r)), fill(level, u, 0, r)];
  if (dow === 1) return [...past(3), { k: "aloud", title: "Read these words", text: words(5, 10), again: false }, ...[4, 5, 6, 7].map((i) => hear(level, u, i, r)), ...[0, 1].map((i) => spell(level, u, i, r, true, true)), fill(level, u, 1, r)];
  if (dow === 2) return [...past(3), { k: "aloud", title: "Read the story", text: unit.text, again: false }, ...unit.asks.map((a) => about("The story", unit.text, a, r)), ...[8, 9].map((i) => hear(level, u, i, r))];
  return [{ k: "aloud", title: "Read it again", text: unit.text, again: true }, ...past(5), ...[2, 3].map((i) => spell(level, u, i, r, false, true)), ...few(r, 2, upTo(10)).map((i) => hear(level, u, i, r))];
}
function lowSpelling(level: "1" | "2", u: number, dow: number, past: (n: number) => Step[], r: Rng): Step[] {
  const unit = LOW[level][u], g = (list: number[], n: number) => real(list.map((i) => gap(level, u, i, r))).slice(0, n);
  if (dow === 0) return [...past(2), { k: "teach", title: pretty(unit.skill), text: `${unit.teach} Say the word slowly, and write a letter or a team for each sound.`, words: unit.words.slice(0, 5) }, ...g(upTo(10), 2), ...upTo(5).map((i) => spell(level, u, i, r, true, true))];
  if (dow === 1) return [...past(2), ...g([5, 6, 7, 8, 9], 2), ...[5, 6, 7, 8, 9].map((i) => spell(level, u, i, r, true, true))];
  if (dow === 2) return [...past(2), ...g(mix(r, upTo(10)), 3), ...few(r, 4, upTo(10)).map((i) => spell(level, u, i, r, false, true))];
  return [...past(4), ...few(r, 4, upTo(10)).map((i) => spell(level, u, i, r, false, false))];
}
const splitUp = (u: PassageUnit): Step => ({ k: "teach", title: "Words to know", text: "Read each word part by part. Then read what it means.", list: u.vocab.map((v) => [v.parts, v.means]) });
function highReading(u: number, dow: number, past: (n: number) => Step[], r: Rng): Step[] {
  const unit = READING_9[u], on = (i: number) => about(unit.title, unit.text, unit.asks[i], r);
  const first = unit.text.split("\n\n").slice(0, 2).join("\n\n");
  if (dow === 0) return [...past(2), { k: "teach", title: unit.skill, text: unit.teach }, splitUp(unit), { k: "aloud", title: unit.title, text: unit.text, again: false }, on(0), ...upTo(4).map((i) => means(u, i, r))];
  if (dow === 1) return [...past(2), ...upTo(4).map((i) => fits(u, i, r)), on(1), on(2)];
  if (dow === 2) return [...past(2), { k: "aloud", title: unit.title, text: first, again: true }, on(3), ...few(r, 3, upTo(4)).map((i) => means(u, i, r))];
  return [...past(6), ...few(r, 3, upTo(4)).map((i) => means(u, i, r))];
}
function highSpelling(u: number, dow: number, past: (n: number) => Step[], r: Rng): Step[] {
  const unit = SPELLING_9[u], g = (list: number[], n: number) => real(list.map((i) => gap9(u, i, r))).slice(0, n), s = (list: number[], look: boolean) => list.map((i) => spell9(u, i, look));
  if (dow === 0) return [...past(2), { k: "teach", title: unit.skill, text: unit.teach, list: unit.words.slice(0, 4).map((w) => [w.word, w.means]) }, ...g([0, 1, 2, 3], 3), ...s([0, 1, 2, 3], true)];
  if (dow === 1) return [...past(2), { k: "teach", title: "Four more", text: unit.teach, list: unit.words.slice(4).map((w) => [w.word, w.means]) }, ...g([4, 5, 6, 7], 3), ...s([4, 5, 6, 7], true)];
  if (dow === 2) return [...past(3), ...g(mix(r, upTo(8)), 3), ...s(few(r, 4, upTo(8)), false)];
  return [...past(5), ...s(few(r, 4, upTo(8)), false)];
}
function maths(level: Level, u: number, dow: number, past: (n: number) => Step[], r: Rng): Step[] {
  const unit = MATH[level][u], teach = (title: string, text: string, gen: Gen): Step => ({ k: "teach", title, text, worked: gen(r) });
  if (dow === 0) return [...past(2), teach(unit.skill, unit.teach, unit.gen), ...sums(unit, u, false, 6, r)];
  if (dow === 1) return [...past(2), ...sums(unit, u, false, 3, r), teach("One in a story", "Read it twice. What do you know? What do you need to find out?", unit.story), ...sums(unit, u, true, 3, r)];
  if (dow === 2) return [...past(2), { k: "rush" }, ...sums(unit, u, true, 3, r), ...sums(unit, u, false, 2, r)];
  return mix(r, [...past(4), ...sums(unit, u, false, 3, r), ...sums(unit, u, true, 1, r)]);
}
/** Eight things, with no help and no hints. */
function weekly(id: TrackId, u: number, first: number, r: Rng): Step[] {
  const [area, level] = split(id);
  if (area === "math") return [...sums(MATH[level][u], u, false, 6, r), ...sums(MATH[level][u], u, true, 2, r)];
  if (area === "spelling") return level === "9" ? mix(r, upTo(8)).map((i) => spell9(u, i, false)) : few(r, 8, upTo(10)).map((i) => spell(level, u, i, r, false, false));
  const back = u > first ? u - 1 : u;
  if (level === "9") return [about(READING_9[u].title, READING_9[u].text, READING_9[u].asks[4], r), ...upTo(4).map((i) => fits(u, i, r)), ...few(r, 3, upTo(4)).map((i) => means(back, i, r))];
  return [...few(r, back === u ? 7 : 6, upTo(10)).map((i) => hear(level, u, i, r)), fill(level, u, 2, r), ...(back === u ? [] : [hear(level, back, int(r, 0, 9), r)])];
}

export type Kind = "find" | "before" | "after" | "day" | "check";
export interface Lesson {
  kind: Kind;
  /** "Day 7" */
  name: string;
  /** "Short a" */
  about: string;
  steps: Step[];
}
const quietKeys = (steps: Step[]) => steps.map((s) => ("key" in s ? { ...s, key: undefined } : s));

/** Two of something from each stage, easy to hard. They stop when it gets tricky. */
export function findStart(id: TrackId, t: Track): Lesson {
  const [area, level] = split(id), r = rng(seedOf(`${id}${t.at}find`));
  const steps = upTo(STAGES).flatMap((s) => [1, 4].map((w, n): Step => {
    const u = s * (STAGE / WEEK) + w;
    return area === "math" ? sum(MATH[level][u].gen, "", r) : area === "spelling" ? (level === "9" ? spell9(u, n * 3, false) : spell(level, u, n * 4, r, false, false)) : level === "9" ? fits(u, n, r) : hear(level, u, n * 4, r);
  }));
  return { kind: "find", name: "Find your start", about: trackName(id), steps: quietKeys(steps) };
}
/** Ten questions from the weeks ahead, and ten different ones from the same weeks at the end. */
export function bigCheck(id: TrackId, t: Track, when: "before" | "after"): Lesson {
  const [area, level] = split(id), r = rng(seedOf(`${id}${t.at}${when}`)), weeks = t.len / WEEK, late = when === "after";
  const slot = (j: number, of: number) => weekOf(t, 0) + Math.floor((j * weeks) / of);
  const steps =
    area === "math"
      ? upTo(10).map((j) => sum(j % 4 === 3 ? MATH[level][slot(j, 10)].story : MATH[level][slot(j, 10)].gen, "", r))
      : area === "spelling"
        ? upTo(10).map((j) => (level === "9" ? spell9(slot(j, 10), (late ? 4 : 0) + (j % 4), false) : spell(level, slot(j, 10), (late ? 5 : 0) + (j % 5), r, false, false)))
        : level !== "9"
          ? upTo(10).map((j) => hear(level, slot(j, 10), (late ? 5 : 0) + (j % 5), r))
          : [...CHECKS_9[Math.max(0, t.from)][late ? 1 : 0].asks.map((a) => { const c = CHECKS_9[Math.max(0, t.from)][late ? 1 : 0]; return about(c.title, c.text, a, r); }), ...upTo(6).map((j) => fits(slot(j, 6), (late ? 2 : 0) + (j % 2), r))];
  return { kind: when, name: late ? "Last check" : "First check", about: trackName(id), steps: quietKeys(steps) };
}
/** `day` counts from 0. */
export function dayPlan(id: TrackId, t: Track, day: number): Lesson {
  const [area, level] = split(id), u = weekOf(t, day), dow = day % WEEK, r = rng(seedOf(`${id}${t.at}d${day}`));
  const base = { name: `Day ${day + 1}`, about: weekName(id, u) };
  if (dow === WEEK - 1) return { ...base, kind: "check", steps: weekly(id, u, weekOf(t, 0), r) };
  const past = (n: number) => older(id, t, day, n, r);
  const steps = area === "math" ? maths(level, u, dow, past, r) : level === "9" ? (area === "reading" ? highReading(u, dow, past, r) : highSpelling(u, dow, past, r)) : area === "reading" ? lowReading(level, u, dow, past, r) : lowSpelling(level, u, dow, past, r);
  return { ...base, kind: "day", steps: once(steps) };
}
/** Extra practice on a week they've done. New problems each time, and the track doesn't move. */
export function extra(id: TrackId, t: Track, week: number, seed: number): Lesson {
  const [area, level] = split(id), r = rng(seed), none = () => [];
  const steps = area === "math" ? maths(level, week, 1, none, r) : level === "9" ? (area === "reading" ? highReading(week, 1, none, r) : highSpelling(week, 2, none, r)) : area === "reading" ? lowReading(level, week, 1, none, r) : lowSpelling(level, week, 2, none, r);
  return { kind: "day", name: "Extra practice", about: weekName(id, week), steps };
}

/** What came right, compared the way a kid would type it. */
export const same = (given: string, answer: string) => given.trim().toLowerCase().replace(/[’`]/g, "'").replace(/-/g, "−").replace(/,/g, "") === answer.toLowerCase().replace(/’/g, "'").replace(/,/g, "");
/** Something missed on a track, for a grown-up's list. */
export function dueName(id: TrackId, key: string): string {
  const s = stepFor(id, key, rng(1));
  if (!s) return "";
  const u = Number(key.match(/^\d+/)![0]);
  return areaOf(id).id === "math" ? weekName(id, u) : s.k === "spell" ? s.word : s.k === "pick" ? (s.word ?? s.answer) : "";
}
