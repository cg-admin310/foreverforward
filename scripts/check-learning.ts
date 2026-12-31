// Isolated checks. Run with npx tsx scripts/check-learning.ts.
import assert from "node:assert/strict";
import { historyOf, trends, type Attempt } from "../lib/lula/learning";
import { cleanSave, mergeSaves } from "../lib/lula/save";
import { randomUUID } from "node:crypto";

const entry = (change: Partial<Attempt> = {}): Attempt => ({
  id: randomUUID(), at: 1000, subject:"math", title:"Number time", skill:"Arithmetic",
  level:"K–2", mode:"Online answers", right:3, of:6, points:10, paid:10, page:"numbers-1", ...change
});
const first = entry();
const second = entry({at:2000, right:6});
const rows = historyOf([second, first, first, entry({mode:"Paper review"}),entry({hints:1}),
  entry({level:"3–5"}),entry({subject:"words"}),entry({right:7}),entry({of:0}),entry({id:"invalid"})]);
assert.equal(rows.length,8);
const scores = trends(rows);
assert.equal(scores.length,5);
assert.equal(scores.find(t=>t.count===2)?.change,50);
assert.equal(trends([first,second,second]).some(t=>t.strong),false);
assert.equal(historyOf(Array.from({length:601},(_,i)=>entry({at:i+1})))[0].at,2);

const browser = (a:Attempt)=>cleanSave({history:[a],points:{math:10},earned:110,
  readers:{[randomUUID()]:{math:10,paid:10}}});
const local = browser(first);
const server = browser(second);
const merged = mergeSaves(local,server);
for (const s of [merged,mergeSaves(server,merged),mergeSaves(local,merged),mergeSaves(merged,merged)]) {
  assert.equal(s.points.math,10);
  assert.equal(s.earned,110);
  assert.equal(s.history.length,2);
  assert.equal(s.history.reduce((n,a)=>n+a.points,0),10);
}
for (const other of [entry({page:"numbers-2"}),entry({at:first.at+86400000})]) {
  const result = mergeSaves(browser(other),server);
  assert.equal(result.points.math,20);
  assert.equal(result.earned,120);
}
console.log("Learning checks passed for trends, assistance, grade, retention, validation and daily page rewards.");
