// Run with npx tsx scripts/check-reading-sync.ts. No account or network required.
import assert from "node:assert/strict";
import { LIBRARY } from "../lib/lula/little/library";
import { cleanSave, mergeSaves } from "../lib/lula/save";

const books = LIBRARY.filter(b => b.practice);
assert(books.length >= 18);
const ids = new Set(books.map(b => b.id));
assert.equal(ids.size, books.length);
const old = cleanSave({ reading: { "me:tap": 3, "best:tap": 2 }, points: { words: 45 }, earned: 145 });
for (const { id } of books) {
  const key = "me:" + id;
  const existing = old.reading[key] ?? 0;
  const finish = (device: string) => cleanSave({
    ...old, points: { words: 60 }, earned: 160,
    reading: { ...old.reading, [key]: existing + 1, ["best:" + id]: 2 },
    readers: { [device]: { [key]: 1, points: 15, paid: 15 } },
    plays: { "story-nook": 1 },
  });
  const a = finish("a".repeat(36)), b = finish("b".repeat(36));
  const combined = mergeSaves(a, b);
  for (const copy of [combined, mergeSaves(a, combined), mergeSaves(combined, combined), mergeSaves(cleanSave(null), combined)]) {
    assert.equal(copy.reading[key], existing + 2);
    assert.equal(copy.reading["best:" + id], 2);
    assert.equal(copy.points.words, 75);
    assert.equal(copy.plays["story-nook"], 2);
    assert.equal(copy.earned, 175);
  }
}
console.log("Reading sync passed for", books.length, "books.");
