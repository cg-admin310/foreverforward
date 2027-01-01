// Checks how Sprig lines up what a kid said with the page. Run with npx tsx scripts/check-heard.ts.
import assert from "node:assert/strict";
import { bare, heardOn, namesIn, wordsOn } from "../lib/lula/little/heard";
import { historyOf, booksRead } from "../lib/lula/learning";
import { LIBRARY } from "../lib/lula/little/library";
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
assert.deepEqual(booksRead([kept])[0].aloud, { heard: 40, of: 42, tricky: "flops, toe" });
console.log(`Listening checks passed on ${pages} pages.`);
