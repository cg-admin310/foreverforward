// Checks how Sprig lines up what a kid said with the page. Run with npx tsx scripts/check-heard.ts.
import assert from "node:assert/strict";
import { bare, heardOn, isName, namesIn, wordsOn } from "../lib/lula/little/heard";
import { historyOf, booksRead } from "../lib/lula/learning";
import { missedLately, missedOf } from "../lib/lula/learning";
import { cleanSave, EMPTY_SAVE, mergeSaves } from "../lib/lula/save";
import { cleanStarts, noteWord, wordId, wordLevel, type WordNote } from "../lib/lula/little/word-list";
import { trackRecord } from "../lib/lula/record";
import { LIBRARY } from "../lib/lula/little/library";
import { DRONE_BODIES } from "../lib/lula/drone";
import { SOLOS } from "../lib/lula/little/solo";
import { lettersIn } from "../lib/lula/tracks/letters";
import { randomUUID } from "node:crypto";

const missed = (page: string, said: string, names = new Set<string>()) => {
  const w = wordsOn(page);
  const got = heardOn(w, said, names);
  return w.filter((_, i) => !got[i]).map((x) => bare(x.text));
};
const names = namesIn(["“Your turn, Mango!” said Jo.", "TJ laughs with Bea and TJ."]);
assert.deepEqual(missed("He needs two. Where is the other one?", "he needs to wear is the other won"), []);
assert.deepEqual(missed("TJ blows. The boat goes a little way.", "T J blows the bat goes a little way"), ["boat"]);
assert.deepEqual(missed("Is it in the bin? No.", "is it is it in the bin no"), [], "starting over is fine");
assert.deepEqual(missed("Mango dips. Mango spins.", "mango spins"), ["dips", "Mango"]);
assert.deepEqual(missed("Zip, zip! Up it goes!", "zip up it goes").length, 1, "each word counts once");
assert.deepEqual(missed("Jo holds still, too.", "joe holds still two", names), []);
assert.deepEqual(missed("Bea lifts one end.", "be lifts 1 end", names), []);
assert.deepEqual(missed("The bathtub is full.", "the bath tub is full"), []);
assert.deepEqual(missed("We like ice cream.", "we like icecream"), []);
assert.deepEqual(missed("A dog — a big dog!", "a dog a big dog"), []);
assert.deepEqual(missed("He sets it in the tub.", ""), ["He", "sets", "it", "in", "the", "tub"]);
assert.deepEqual(missed("He sets it in the tub.", "my name is on the door").includes("tub"), true);
// Read perfectly, every page of every book is all heard. Read backwards, it isn't.
let pages = 0;
for (const b of LIBRARY.filter((x) => x.shelf !== "g35")) for (const text of [b.pages, b.easy ?? [], b.long ?? []]) for (const p of text) {
  const n = namesIn(text);
  assert.deepEqual(missed(p, p, n), [], b.id + ": " + p);
  assert.deepEqual(missed(p, p.toLowerCase().replace(/[^\p{L}\p{N}' ’-]/gu, ""), n), [], b.id + " without marks: " + p);
  if (wordsOn(p).length > 5) assert.ok(missed(p, p.split(" ").reverse().join(" "), n).length > 0, "backwards: " + p);
  pages++;
}
// On the record: counts and book words only, and never part of the score.
const row = { id: randomUUID(), at: 1000, subject: "words", title: "One Red Sock", skill: "Reading comprehension", mode: "Read by me", right: 1, of: 2, points: 10, heard: 40, heardOf: 42, tricky: "flops, toe" };
const [kept] = historyOf([row]);
assert.deepEqual([kept.heard, kept.heardOf, kept.tricky, kept.right, kept.of], [40, 42, "flops, toe", 1, 2]);
assert.equal(historyOf([{ ...row, heard: 50 }])[0].heardOf, undefined);
assert.equal(historyOf([{ ...row, tricky: "<b>x</b>" }])[0].tricky, undefined);
assert.deepEqual(booksRead([kept])[0].aloud, { heard: 40, of: 42, tricky: "flops, toe", pages: "" });
assert.deepEqual(historyOf([{ ...row, aloud: 2, pages: 6 }]).map((r) => [r.aloud, r.pages]), [[2, 6]]);
assert.equal(historyOf([{ ...row, aloud: 7, pages: 6 }])[0].aloud, undefined);

// The word list: two different days without help, and any trouble starts it over.
const after = (...notes: [WordNote, number][]) => notes.reduce((w, [n, day]) => noteWord(w, "r:sock", n, day, day), {} as Record<string, [number, number, number, number, number, number]>)["r:sock"];
assert.equal(wordLevel(after(["right", 1])), "practicing");
assert.equal(wordLevel(after(["right", 1], ["right", 1])), "practicing", "twice in one day is one day");
assert.equal(wordLevel(after(["right", 1], ["right", 2])), "sure");
assert.equal(wordLevel(after(["right", 1], ["right", 2], ["help", 3])), "tricky");
assert.equal(wordLevel(after(["miss", 1], ["right", 1], ["right", 2])), "sure");
assert.deepEqual(noteWord({}, "r:my name is", "miss", 1, 1), {}, "one word at a time");
assert.equal(wordId("r", "Don’t"), "r:don't");
const cast = new Set(["moon", "been", "mango"]);
assert.deepEqual(["TJ", "“TJ", "Mango’s", "Ben", "moon.", "been", "Sock"].map((w) => isName(w, cast)), [true, true, true, true, false, false, false]);
// Every word and question we have can be kept.
for (const b of LIBRARY) {
  const n = namesIn(b.pages);
  for (const p of b.pages) for (const w of wordsOn(p)) if (w.sound && !n.has(w.sound) && !/\d/.test(w.text)) assert.equal(Object.keys(noteWord({}, wordId("r", bare(w.text)), "help", 1, 1)).length, 1, b.id + ": " + w.text);
  const m = missedOf(b.asks.map((a) => a.say));
  assert.equal(historyOf([{ ...row, ...m }])[0].missed, m.missed);
}
// Two devices, both ways round, and a save from before any of this.
const phone = cleanSave({ words: { "r:sock": [1, 0, 0, 0, 0, 5] }, starts: { "b:sock": [10, 3, 6] } });
const laptop = cleanSave({ words: { "r:sock": [1, 0, 1, 1, 20261231, 9], "r:hat": [0, 0, 1, 1, 20261231, 9] }, starts: { "b:sock": [20, 0, 6], "g:frog-hop": [5, 2, 6], "l:nope:0": [5, 1, 4] } });
for (const s of [mergeSaves(phone, laptop), mergeSaves(laptop, phone)]) {
  assert.equal(s.words["r:sock"][2], 1);
  assert.equal(trackRecord(s).words.length, 2);
  assert.deepEqual(trackRecord(s).unfinished.map((u) => u.where), ["Finished 2 of 6 turns"], "finishing anywhere finishes it");
}
assert.deepEqual([cleanSave({}).words, mergeSaves(laptop, EMPTY_SAVE).words["r:hat"][2]], [{}, 1]);
assert.deepEqual(cleanSave({ words: { "r:<b>": [1, 0, 0, 0, 0, 1], "r:ok": ["1"], "x:cat": [1, 0, 0, 0, 0, 1] } }).words, {});
assert.deepEqual(cleanStarts({ "b:sock": [1, 9, 6] }), {});
// A miss stays until a later try gets everything right.
const miss = { ...row, missed: "What does TJ tap?" };
const won = { ...row, id: randomUUID(), at: 2000, right: 2 };
assert.equal(missedLately(historyOf([miss])).length, 1);
assert.equal(missedLately(historyOf([miss, won])).length, 0);

// What a kid picks follows them: the newest reward goal and SOLO win both ways, and the first look stays seen.
{
  const goal = (points: number, at: number) => ({ little: { id: "kite", title: "Kite", points, at } });
  const old = cleanSave({ ...EMPTY_SAVE, goals: goal(900, 1), drone: { body: 1, color: 0, glow: 0, name: 0 }, styled: 1 });
  const now = cleanSave({ ...EMPTY_SAVE, goals: goal(0, 2), drone: { body: 3, color: 0, glow: 0, name: 0 }, styled: 2, done: ["first-look"] });
  for (const m of [mergeSaves(old, now), mergeSaves(now, old)]) {
    assert.equal(m.goals.little?.points, 0, "letting a goal go sticks");
    assert.equal(m.drone.body, 3, "the newest SOLO wins");
    assert.ok(m.done.includes("first-look"));
  }
  assert.deepEqual(cleanSave({ goals: { little: { id: 4 }, other: 1 } }).goals, {});
  assert.deepEqual(DRONE_BODIES.map((d) => d.id), SOLOS.map((s) => s.id), "both SOLO pickers list them in the same order");
}
// Spelling out loud: letters fill in, and saying the whole word doesn't.
for (const [said, word, want] of [
  ["see a tea", "cat", "cat"], ["C A T", "cat", "cat"], ["CAT", "cat", "cat"], ["cat C A T cat", "cat", "cat"], ["cat", "cat", ""], ["the cat", "cat", ""],
  ["s h i p", "ship", "ship"], ["double u e", "we", "we"], ["W E", "we", "we"], ["b double e", "bee", "bee"], ["l e double t e r", "letter", "letter"],
  ["K A T", "cat", "kat"], ["are you in", "run", "run"], ["r-u-n", "run", "run"], ["why e s", "yes", "yes"], ["", "cat", ""], ["n e c e s s a r y", "necessary", "necessary"], ["I don't know", "cat", ""],
] as const) assert.equal(lettersIn(said, word), want, `"${said}"`);
console.log(`Listening checks passed on ${pages} pages.`);
