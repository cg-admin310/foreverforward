// The words a kid is working on, and work they've started but not finished.
//
// Only words from our own books and spelling games are kept, never what a kid
// said. Names in a story are left out. It's for practice, never a grade.

/** "r:laughs" is a word in a book. "s:cat" is a word they spelled. */
export type WordId = `${"r" | "s"}:${string}`;
/** They tapped to hear it, it wasn't heard, or they got it without help. */
export type WordNote = "help" | "miss" | "right";
/** `days`: different days in a row they got it without help. `day` is the latest of those. */
export type WordCount = [help: number, missed: number, right: number, days: number, day: number, at: number];
export type Words = Record<string, WordCount>;
export type WordLevel = "tricky" | "practicing" | "sure";

const ID = /^[rs]:[a-z](?:[a-z'-]{0,22}[a-z])?$/;
const MOST = 1500;
export const wordId = (kind: "r" | "s", word: string): WordId => `${kind}:${word.toLowerCase().replace(/’/g, "'")}`;
/** One day could be luck. Two different days, with no trouble since, counts. */
export const wordLevel = ([, , , days]: WordCount): WordLevel => (days >= 2 ? "sure" : days === 1 ? "practicing" : "tricky");

export function noteWord(w: Words, id: string, note: WordNote, day: number, at: number): Words {
  if (!ID.test(id)) return w;
  const [help, missed, right, days, last] = w[id] ?? [0, 0, 0, 0, 0];
  const next: WordCount =
    note === "right" ? [help, missed, right + 1, last === day ? days : days + 1, day, at] : [help + Number(note === "help"), missed + Number(note === "miss"), right, 0, 0, at];
  return { ...w, [id]: next };
}

const whole = (v: unknown, max: number): v is number => Number.isSafeInteger(v) && (v as number) >= 0 && (v as number) <= max;
const pairs = (v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? Object.entries(v as Record<string, unknown>) : []);
export function cleanWords(v: unknown): Words {
  const good = pairs(v).filter((e): e is [string, WordCount] => {
    const n = e[1];
    return ID.test(e[0]) && Array.isArray(n) && n.length === 6 && n.slice(0, 4).every((x) => whole(x, 99_999)) && whole(n[4], 99_991_231) && whole(n[5], 9_999_999_999_999) && n[3] <= n[2] && n[0] + n[1] + n[2] > 0;
  });
  return Object.fromEntries(good.length > MOST ? good.sort((a, b) => b[1][5] - a[1][5]).slice(0, MOST) : good);
}
/** Two devices: whichever saw more of a word knows it best. */
export function mergeWords(a: Words = {}, b: Words = {}): Words {
  const out = { ...b };
  const seen = (c: WordCount) => c[0] + c[1] + c[2];
  for (const [id, c] of Object.entries(a)) if (!out[id] || seen(c) > seen(out[id]) || (seen(c) === seen(out[id]) && c[5] > out[id][5])) out[id] = c;
  return out;
}

/** A book, game or lesson: when, how far, and out of how many. How far is 0 once it's finished. */
export type Start = [at: number, reached: number, of: number];
export type Starts = Record<string, Start>;
/** "b" is a Littles book, "c" a chapter book, "g" a game, "l" a lesson and "t" a day on a track. */
export type StartId = `${"b" | "c" | "g" | "l" | "t"}:${string}`;
export function cleanStarts(v: unknown): Starts {
  const good = pairs(v).filter((e): e is [string, Start] => {
    const n = e[1];
    return /^[bcglt]:[a-z0-9:-]{1,40}$/.test(e[0]) && Array.isArray(n) && n.length === 3 && whole(n[0], 9_999_999_999_999) && whole(n[1], 99) && whole(n[2], 99) && n[1] <= n[2];
  });
  return Object.fromEntries(good.sort((a, b) => b[1][0] - a[1][0]).slice(0, 200));
}
/** The latest one wins, so finishing on one device finishes it on all of them. */
export function mergeStarts(a: Starts = {}, b: Starts = {}): Starts {
  const out = { ...b };
  for (const [id, s] of Object.entries(a)) if (!out[id] || s[0] > out[id][0]) out[id] = s;
  return out;
}
