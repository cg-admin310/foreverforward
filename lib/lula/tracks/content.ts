// How the lessons are written down. Kept plain so an educator can read a unit
// straight through. In questions and fills, the right answer goes first.

/** One week of 1st or 2nd grade reading. The same words are that week's spelling. */
export interface WordUnit {
  skill: string;
  /** Said and shown on the first day. */
  teach: string;
  /** Ten words with the week's pattern. */
  words: string[];
  /** Words that don't follow the rules yet. Just learn them. */
  know: string[];
  text: string;
  asks: Ask[];
  /** The third one waits for the weekly check. */
  fills: Ask[];
}
export interface Ask {
  q: string;
  right: string;
  wrong: string[];
}
/** "Question?|right|wrong|wrong" */
export function ask(line: string): Ask {
  const [q, right, ...wrong] = line.split("|").map((x) => x.trim());
  return { q, right, wrong };
}
export const week = (skill: string, teach: string, words: string, know: string, text: string, asks: string[], fills: string[]): WordUnit => ({
  skill, teach, words: words.split(" "), know: know.split(" "), text, asks: asks.map(ask), fills: fills.map(ask),
});

/** A word a 9th grader learns: how it breaks apart, what it means, and a sentence it fits. */
export interface Vocab {
  word: string;
  parts: string;
  means: string;
  /** With _ where the word goes. */
  line: string;
}
export interface PassageUnit {
  skill: string;
  teach: string;
  title: string;
  text: string;
  vocab: Vocab[];
  /** The gist first, and the last one waits for the weekly check. */
  asks: Ask[];
}
/** "word|parts|meaning|sentence with _" */
export const vocab = (line: string): Vocab => {
  const [word, parts, means, sentence] = line.split("|").map((x) => x.trim());
  return { word, parts, means, line: sentence };
};

/** A 9th grade spelling word, the way people often miss it, and what it means. */
export interface HardWord {
  word: string;
  miss: string;
  means: string;
}
export interface HardUnit {
  skill: string;
  teach: string;
  words: HardWord[];
}
export const hard = (skill: string, teach: string, lines: string): HardUnit => ({
  skill, teach,
  words: lines.trim().split("\n").map((l) => {
    const [word, miss, means] = l.split("|").map((x) => x.trim());
    return { word, miss, means };
  }),
});
