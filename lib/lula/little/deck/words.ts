// Word Works: snap word parts together to match a meaning.

/** A word that already stands on its own. */
export const BASE = "base word";
export const PARTS: Record<string, string> = {
  re: "again", un: "not", pre: "before", trans: "across", tele: "far away", micro: "very small", bio: "life",
  ful: "full of", less: "without", able: "can be done", ly: "in that way", logy: "the study of", scope: "a tool for looking", phone: "sound", port: "carry",
  play: BASE, hope: BASE, kind: BASE, fear: BASE, heat: BASE, wash: BASE, break: BASE, geo: "Earth",
};
export interface WordJob { means: string; word: string[]; extra: string[]; use: string }
export const WORD_JOBS: WordJob[] = [
  { means: "to play it again", word: ["re", "play"], extra: ["un", "ful"], use: "That goal was so good they showed the replay." },
  { means: "full of hope", word: ["hope", "ful"], extra: ["re", "less"], use: "She felt hopeful about the tryout." },
  { means: "not kind", word: ["un", "kind"], extra: ["pre", "ly"], use: "He said sorry for being unkind." },
  { means: "without fear", word: ["fear", "less"], extra: ["ful", "un"], use: "The fearless climber went first." },
  { means: "to heat it before you need it", word: ["pre", "heat"], extra: ["re", "less"], use: "Preheat the oven, then mix the batter." },
  { means: "can be washed", word: ["wash", "able"], extra: ["ful", "pre"], use: "Good news: the markers are washable." },
  { means: "to carry across", word: ["trans", "port"], extra: ["tele", "re", "able"], use: "Trains transport food all over the country." },
  { means: "can be carried", word: ["port", "able"], extra: ["trans", "less", "un"], use: "A portable speaker fits in your bag." },
  { means: "a tool for looking at things far away", word: ["tele", "scope"], extra: ["micro", "phone", "port"], use: "The telescope showed the rings of Saturn." },
  { means: "the study of life", word: ["bio", "logy"], extra: ["geo", "scope", "micro"], use: "In biology you find out how living things work." },
  { means: "cannot be broken", word: ["un", "break", "able"], extra: ["re", "ful", "less"], use: "They thought the record was unbreakable." },
  { means: "in a way that has no fear", word: ["fear", "less", "ly"], extra: ["ful", "un", "able"], use: "She fearlessly raised her hand." },
];
