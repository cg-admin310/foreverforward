// One week of a track, put together for a grown-up: what it is, how to help,
// and a few to try. Pages on the parent side read this on the server.

import { LOW, MATH } from "../plan";
import type { Ask, Vocab } from "../content";
import { rng, type Problem } from "../math-kit";
import { READING_9 } from "../reading-9";
import { SPELLING_9 } from "../spelling-9";
import { areaOf, levelOf, type Area, type TrackId } from "../track";
import type { Help } from "./kit";
import { HELP_MATH_1 } from "./math-1";
import { HELP_MATH_2 } from "./math-2";
import { HELP_MATH_9 } from "./math-9";
import { HELP_WORDS_1 } from "./words-1";
import { HELP_WORDS_2 } from "./words-2";
import { HELP_READING_9, HELP_SPELLING_9 } from "./words-9";

export const WEEKS = 36;
const ALL: Record<TrackId, Help[]> = {
  "reading-1": HELP_WORDS_1, "spelling-1": HELP_WORDS_1, "math-1": HELP_MATH_1,
  "reading-2": HELP_WORDS_2, "spelling-2": HELP_WORDS_2, "math-2": HELP_MATH_2,
  "reading-9": HELP_READING_9, "spelling-9": HELP_SPELLING_9, "math-9": HELP_MATH_9,
};
/** What each of the five days is. */
const DAYS: Record<Area, [low: string[], high: string[]]> = {
  reading: [
    ["Learn the sound, then hear five words and pick each one out.", "Five more words, and spell two of them.", "Read a short story and answer two questions.", "Read the story again. Older words come back."],
    ["Read the passage and learn four words.", "Use the four words, and look closer at the passage.", "Read the first part out loud again.", "Older words and this week's, mixed."],
  ],
  spelling: [
    ["See a word, cover it, spell it. Five words.", "Five more words the same way.", "Spell them without looking first.", "Older words come back, and the letter tiles go away."],
    ["Learn four words and the spot people miss.", "Four more words.", "Spell them from memory.", "Older words and this week's, mixed."],
  ],
  math: [
    ["See one worked out, then try six.", "The same math, in stories.", "One minute of quick facts, then more practice.", "New and old problems, mixed."],
    ["See one worked out, then try six.", "The same math, in stories.", "One minute of quick facts, then more practice.", "New and old problems, mixed."],
  ],
};
const CHECK = "A check. Eight questions with no hints, so let them do this one alone.";

export interface WeekHelp extends Help {
  skill: string;
  /** What the lesson tells the kid, word for word. */
  teach: string;
  days: string[];
  worked?: Problem[];
  tries?: Problem[];
  words?: { word: string; note?: string }[];
  /** Words that don't follow the rules yet. */
  know?: string[];
  vocab?: Vocab[];
  story?: { title: string; text: string; asks: Ask[] };
}
/** New problems for the grown-up, never the ones in the kid's lesson. */
function problems(id: TrackId, week: number) {
  const unit = MATH[levelOf(id).id][week], r = rng(90_000 + week);
  const seen = new Set<string>();
  // Different numbers each time, if there are enough to go around. If not, at least a different problem.
  const fresh = (gen: typeof unit.gen) => {
    for (let i = 0; i < 80; i++) {
      const p = gen(r), whole = JSON.stringify([p.ask, p.model]), nums = [...(p.ask.match(/\d+/g) ?? [])].sort().join() || whole;
      if (seen.has(whole) || (i < 40 && seen.has(nums))) continue;
      seen.add(whole).add(nums);
      return p;
    }
    return null;
  };
  const list = (...gens: (typeof unit.gen)[]) => gens.flatMap((g) => fresh(g) ?? []);
  return { skill: unit.skill, teach: unit.teach, worked: list(unit.gen, unit.story), tries: list(unit.gen, unit.gen, unit.story, unit.story) };
}
/** `week` counts from 0 across the whole set. */
export function weekHelp(id: TrackId, week: number): WeekHelp {
  const area = areaOf(id).id, level = levelOf(id).id, high = level === "9";
  const base = { ...ALL[id][week], days: [...DAYS[area][high ? 1 : 0], CHECK] };
  if (area === "math") return { ...base, ...problems(id, week) };
  if (!high) {
    const u = LOW[level][week], words = u.words.map((word) => ({ word }));
    return area === "spelling" ? { ...base, skill: u.skill, teach: u.teach, words } : { ...base, skill: u.skill, teach: u.teach, words, know: u.know, story: { title: "This week's story", text: u.text, asks: u.asks } };
  }
  if (area === "spelling") {
    const u = SPELLING_9[week];
    return { ...base, skill: u.skill, teach: u.teach, words: u.words.map((w) => ({ word: w.word, note: w.means })) };
  }
  const u = READING_9[week];
  // The last question waits for the weekly check.
  return { ...base, skill: u.skill, teach: u.teach, vocab: u.vocab, story: { title: u.title, text: u.text, asks: u.asks.slice(0, 4) } };
}
