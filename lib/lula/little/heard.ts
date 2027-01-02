// Which words on a page were heard. Plain code with no browser in it, so it can
// be checked on its own (scripts/check-heard.ts).
//
// Speech tools mishear kids, so this is practice and never a grade. Words that
// sound the same count as the same, and names get extra room.

const SAME = [
  "to too two", "for four fore", "one won", "ate eight", "be bee", "see sea", "there their theyre", "here hear", "no know", "knows nose", "new knew", "right write", "read red",
  "by buy bye", "son sun", "blue blew", "would wood", "hi high", "its", "your youre", "our hour", "weve weave", "meet meat", "tail tale", "sail sale", "whole hole", "wait weight",
  "flour flower", "pair pear bear bare", "deer dear", "road rode", "night knight", "week weak", "wear where", "plane plain", "made maid", "mail male", "rain reign", "some sum", "through threw",
  "way weigh", "whos whose", "been bin ben", "oh owe o", "eye i aye", "ill aisle isle", "witch which", "pale pail", "roll role", "stairs stares", "toe tow", "peek peak", "paws pause", "beat beet", "feet feat",
  "ok okay", "mr mister", "mrs missus", "dr doctor", "whoosh woosh", "yum yumm", "shh sh", "hm hmm", "ah ahh", "ooh oo", "zip zipp", "tj teejay",
].map((g) => g.split(" "));
const ONE = new Map(SAME.flatMap((g) => g.map((w) => [w, g[0]] as const)));
// "bear" is not "pair": they only rhyme.
for (const w of ["bear", "bare"]) ONE.set(w, "bear");
const NUMBERS = "zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty".split(" ");

/** A word as it sounds: small letters, no marks, and one spelling for words that sound the same. */
export function soundOf(word: string): string {
  const w = word.toLowerCase().normalize("NFD").replace(/[^a-z0-9]/g, "");
  const n = /^\d{1,2}$/.test(w) ? (NUMBERS[Number(w)] ?? w) : w;
  return ONE.get(n) ?? n;
}
const spoken = (said: string) => said.replace(/\bt\.?\s?j\b\.?/gi, "tj").split(/[\s-]+/).map(soundOf).filter(Boolean);

/** Names in a story, by sound: capital letters in the middle of a sentence. */
export function namesIn(pages: string[]): Set<string> {
  const names = new Set<string>();
  for (const p of pages) for (const m of p.matchAll(/[a-z,’'] ([A-Z][\w’']*)/g)) if (!/^I(['’]|$)/.test(m[1])) names.add(soundOf(m[1].replace(/['’]s$/, "")));
  return names;
}
/** Whether a word is somebody's name here. "Moon" can be one, but "moon" is a word to learn. */
export const isName = (text: string, names: Set<string>) => {
  const w = bare(text);
  return /^\p{Lu}{2,}/u.test(w) || (/^\p{Lu}/u.test(w) && (names.has(soundOf(w)) || names.has(soundOf(w.replace(/['’]s$/, "")))));
};
const bones = (w: string) => w[0] + w.slice(1).replace(/[aeiouyhw]/g, "").replace(/(.)\1+/g, "$1").replace(/[ck]/g, "k").replace(/z/g, "s");

/**
 * Close enough for a game's password. Speech tools mishear kids more often than
 * kids misread, and a door that won't open teaches nothing: "kit" for "kite",
 * "jump" for "jumped", "carry" for "carried". Short words have to be right.
 */
export function near(a: string, b: string): boolean {
  if (a === b) return true;
  const [s, l] = a.length <= b.length ? [a, b] : [b, a];
  if (s.length < 3 || s[0] !== l[0]) return false;
  let same = 0;
  while (same < s.length && s[same] === l[same]) same++;
  // The same start with another ending.
  if (same >= Math.min(4, s.length) && s.length - same <= 2 && l.length - same <= 3) return true;
  if (s.length >= 4 && bones(s) === bones(l)) return true;
  // One slip in a word of four letters or more, two in a long one.
  const most = l.length >= 7 ? 2 : l.length >= 4 ? 1 : 0;
  if (l.length - s.length > most) return false;
  let row = Array.from({ length: l.length + 1 }, (_, j) => j);
  for (let i = 1; i <= s.length; i++) {
    const next = [i];
    for (let j = 1; j <= l.length; j++) next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (s[i - 1] === l[j - 1] ? 0 : 1));
    row = next;
  }
  return row[l.length] <= most;
}

/** The words on a page, in order. `sound` is empty for a dash on its own. */
export const wordsOn = (text: string) => [...text.matchAll(/\S+/g)].map((m) => ({ text: m[0], at: m.index, sound: soundOf(m[0]) }));
export type PageWord = ReturnType<typeof wordsOn>[number];

/**
 * Lines up what was said with the page, in order, and says which words were heard.
 * Extra words, starting over and skipped words are all fine. "Bath tub" matches
 * "bathtub", both ways round. `loose` is for a game: close enough counts.
 */
export function heardOn(words: PageWord[], said: string, names: Set<string> = new Set(), loose = false): boolean[] {
  const w = words.map((x) => x.sound);
  const s = spoken(said);
  // Names get extra room, and so does "Mango's".
  const same = (a: string, b: string) => a === b || ((names.has(a) || names.has(a.replace(/s$/, ""))) && bones(a) === bones(b)) || (loose && near(a, b));
  const best: number[][] = Array.from({ length: w.length + 1 }, () => new Array<number>(s.length + 1).fill(0));
  const fit = (i: number, j: number): [number, number, number][] => {
    const moves: [number, number, number][] = [[1, 0, 0], [0, 1, 0]];
    if (i < w.length && j < s.length && w[i]) {
      if (same(w[i], s[j])) moves.push([1, 1, 1]);
      // "Bath tub" is "bathtub", and "rat a tat tat" is "rat-a-tat-tat".
      for (let n = 2; n <= 5 && j + n <= s.length; n++) if (w[i] === s.slice(j, j + n).join("")) moves.push([1, n, 1]);
      if (i + 1 < w.length && w[i + 1] && w[i] + w[i + 1] === s[j]) moves.push([2, 1, 2]);
    }
    return moves.filter(([a, b]) => i + a <= w.length && j + b <= s.length);
  };
  for (let i = w.length; i >= 0; i--) for (let j = s.length; j >= 0; j--) best[i][j] = Math.max(0, ...fit(i, j).map(([a, b, n]) => n + best[i + a][j + b]));
  const got = w.map((x) => !x);
  for (let i = 0, j = 0; i < w.length && j < s.length; ) {
    const [a, b, n] = fit(i, j).sort((x, y) => y[2] - x[2]).find(([a, b, n]) => n + best[i + a][j + b] === best[i][j])!;
    if (n) for (let k = i; k < i + a; k++) got[k] = true;
    i += a;
    j += b;
  }
  return got;
}
export const both = (a: boolean[], b: boolean[]) => a.map((x, i) => x || b[i]);
/** A word to show on a list: no quotes or dots around it. */
export const bare = (word: string) => word.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
