// Builds every day of every track and checks that each question is fair: one
// right answer, no repeats, math that works out, and words a kid can tell apart
// by ear. No network or accounts.
import assert from "node:assert/strict";
import { soundOf } from "../lib/lula/little/heard";
import { wordId } from "../lib/lula/little/word-list";
import { rng } from "../lib/lula/tracks/math-kit";
import { READING_1 } from "../lib/lula/tracks/reading-1";
import { READING_2 } from "../lib/lula/tracks/reading-2";
import { READING_9 } from "../lib/lula/tracks/reading-9";
import { SPELLING_9 } from "../lib/lula/tracks/spelling-9";
import { WEEKS, weekHelp } from "../lib/lula/tracks/help";
import { bigCheck, dayPlan, dueName, extra, fact, findStart, graded, same, stepFor, type Lesson, type Step } from "../lib/lula/tracks/plan";
import { cleanTracks, LENGTHS, lastStart, mergeTracks, noteDue, phaseOf, startTrack, TRACK_IDS, type Track } from "../lib/lula/tracks/track";

const SPELL_SAME = "to too two|for four fore|one won|ate eight|be bee|see sea|there their they're|here hear|no know|knows nose|new knew|right write|read red|by buy bye|son sun|blue blew|would wood|high hi|hour our|meet meat|tail tale|sail sale|whole hole|wait weight|flour flower|pair pear bear bare|deer dear|road rode|night knight|week weak|wear where|plane plain|made maid|mail male|some sum|through threw|way weigh|which witch|pale pail|roll role|stairs stares|toe tow|peek peak|paws pause|feet feat|team teem|groan grown|throne thrown|loan lone|fur fir|horse hoarse|weather whether|read reed|bread bred|close clothes|pie pi|beach beech|plum plumb|sign sine|cheap cheep|find fined|tie thai|ring wring|wrap rap|knock nock|berries buries|board bored|aisle isle ill|knot not|choose chews|break brake|time thyme|nose knows|rain reign|gate gait|eight ate|seed cede|great grate|dye die|not knot|main mane|rows rose|root route|its it's|your you're|who's whose|principal principle|affect effect|stationary stationery".split("|").map((g) => g.split(" "));
const same2 = (w: string) => SPELL_SAME.some((g) => g.includes(w));
const problems: string[] = [];
const ok = (x: unknown, why: string) => { if (!x) problems.push(why); };

const js = (s: string) => s.replace(/−/g, "-").replace(/×/g, "*").replace(/÷/g, "/").replace(/²/g, "**2").replace(/(\d)x/g, "$1*x").replace(/-x/g, "-1*x");
const value = (s: string, x = 0) => Number(Function("x", `"use strict"; return (${js(s).replace(/(^|[+(=]\s*)-(\d+)\*\*/g, "$1-$2**")});`)(x));
let sums = 0;
function math(ask: string, answer: string, at: string) {
  const n = Number(answer.replace("−", "-"));
  const plain = ask.match(/^([-−\d\s+×÷()²]+) = _$/);
  if (plain) { sums++; ok(Math.abs(value(plain[1]) - n) < 1e-9, `${at}: ${ask} is not ${answer}`); }
  const gap = ask.match(/^(\d+) \+ _ = (\d+)$/);
  if (gap) { sums++; ok(Number(gap[1]) + n === Number(gap[2]), `${at}: ${ask} ${answer}`); }
  const eq = ask.match(/^([-−\dx\s+]+) = ([-−\dx\s+]+)\. What is x\?$/);
  if (eq) { sums++; ok(Math.abs(value(eq[1], n) - value(eq[2], n)) < 1e-9, `${at}: ${ask} is not ${answer}`); }
  const ev = ask.match(/^If x = ([−\d]+), what is (.+)\?$/) ?? ask.match(/^f\(x\) = (.+)\. What is f\(([−\d]+)\)\?$/);
  if (ev) { sums++; const [e, x] = /x/.test(ev[1]) ? [ev[1], ev[2]] : [ev[2], ev[1]]; ok(value(e, Number(x.replace("−", "-"))) === n, `${at}: ${ask} is not ${answer}`); }
  const poly = ask.match(/^(Multiply|Factor): (.+)$/);
  if (poly) { sums++; const f = (s: string, x: number) => value(s.replace(/x²/g, "(x**2)").replace(/\)\(/g, ")*(").replace(/(\d)\(/g, "$1*("), x); ok([-3, 2, 5].every((x) => Math.abs(f(poly[2], x) - f(answer, x)) < 1e-9), `${at}: ${ask} is not ${answer}`); }
  const simp = ask.match(/^Simplify: (.+)$/);
  if (simp) { sums++; ok([-3, 2, 5].every((x) => value(simp[1], x) === value(answer, x)), `${at}: ${ask} is not ${answer}`); }
}
/** Only one choice may work. */
function onlyOne(s: Extract<Step, { k: "pick" }>, at: string) {
  const poly = s.ask.match(/^(Multiply|Factor|Simplify): (.+)$/);
  if (!poly) return;
  const f = (e: string, x: number) => value(e.replace(/x²/g, "(x**2)").replace(/\)\(/g, ")*(").replace(/(\d)\(/g, "$1*("), x);
  ok(s.choices.filter((c) => [-3, 2, 5].every((x) => Math.abs(f(c, x) - f(poly[2], x)) < 1e-9)).length === 1, `${at}: more than one choice works for ${s.ask}`);
}
function step(s: Step, at: string, low: boolean) {
  if (s.k === "pick") {
    ok(s.choices.length >= 2 && s.choices.length <= 4, `${at}: ${s.choices.length} choices for ${s.ask}`);
    ok(new Set(s.choices.map((c) => c.toLowerCase())).size === s.choices.length, `${at}: repeated choices: ${s.choices}`);
    ok(s.choices.filter((c) => c === s.answer).length === 1, `${at}: the answer isn't there once: ${s.ask} ${s.answer}`);
    ok(s.why.every((w) => w && !/undefined|NaN/.test(w)), `${at}: bad explanation: ${s.why}`);
    if (s.hear && !s.line) ok(new Set(s.choices.map(soundOf)).size === s.choices.length, `${at}: two choices sound alike: ${s.choices}`);
    if (s.line && !s.hear && s.line.includes("_")) ok(!s.line.toLowerCase().replace("_", "").split(/\W+/).includes(s.answer.toLowerCase()), `${at}: the line gives it away: ${s.line}`);
    ok(!/undefined|NaN/.test(s.ask + s.choices), `${at}: ${s.ask}`);
    math(s.ask, s.answer, at); onlyOne(s, at);
  }
  if (s.k === "type") {
    ok(/^−?\d+$/.test(s.p.answer), `${at}: can't type ${s.p.answer} for ${s.p.ask}`);
    ok(!/undefined|NaN/.test(JSON.stringify(s.p)), `${at}: ${s.p.ask}`);
    ok(same(s.p.answer, s.p.answer) && same(s.p.answer.replace("−", "-"), s.p.answer), `${at}: typing ${s.p.answer}`);
    if (low) ok(Number(s.p.answer.replace("−", "-")) >= 0, `${at}: below zero in ${s.p.ask}`);
    math(s.p.ask, s.p.answer, at);
  }
  if (s.k === "spell") {
    ok(/^[A-Za-z']+$/.test(s.word), `${at}: can't spell ${s.word}`);
    if (same2(s.word.toLowerCase())) ok(s.hint && (!low || s.hint.toLowerCase().includes(s.word.toLowerCase())), `${at}: ${s.word} sounds like another word and has no sentence`);
    if (s.tiles) for (const c of new Set(s.word)) ok(s.tiles.filter((t) => t === c).length >= [...s.word].filter((x) => x === c).length, `${at}: no tile for ${c} in ${s.word}`);
  }
}
const today = 20270104;
let days = 0;
// One area at a time when asked, so they can run side by side.
const only = process.argv[2];
for (const id of TRACK_IDS) {
  if (only && !id.startsWith(only)) continue;
  const low = !id.endsWith("9");
  const look = (l: Lesson, at: string) => {
    const n = l.steps.filter(graded).length;
    const [lo, hi] = l.kind === "check" ? [8, 8] : l.kind === "find" ? [12, 12] : l.kind === "day" ? [5, 14] : [10, 10];
    ok(n >= lo && n <= hi, `${at}: ${n} questions`);
    const keys = l.steps.flatMap((s) => ("key" in s && s.key && !/[mw]$/.test(s.key) ? [s.key] : []));
    ok(new Set(keys).size === keys.length, `${at}: a question repeats: ${keys}`);
    l.steps.forEach((s) => step(s, at, low));
    for (const s of l.steps) if ("key" in s && s.key) { ok(stepFor(id, s.key, rng(3)), `${at}: can't bring back ${s.key}`); ok(dueName(id, s.key), `${at}: no name for ${s.key}`); ok(cleanTracks({ [id]: { ...startTrack(undefined, 30, "kid", 5), due: { [s.key]: [0, 1] } } })[id]?.due[s.key], `${at}: ${s.key} won't save`); }
    days++;
  };
  for (const at of [1, 777]) for (const len of LENGTHS) for (let from = 0; from <= lastStart(len); from++) {
    if (at === 777 && (len !== 30)) continue;
    const t: Track = { ...startTrack(undefined, len, "kid", at), from };
    const name = `${id} ${len} days from ${from}`;
    const [a, z] = [bigCheck(id, t, "before"), bigCheck(id, t, "after")];
    look(a, `${name} first check`); look(z, `${name} last check`);
    const q = (l: Lesson) => l.steps.map((s) => (s.k === "spell" ? s.word : s.k === "pick" ? s.hear ?? s.line ?? s.ask + JSON.stringify(s.model ?? "") + s.choices : s.k === "type" ? s.p.ask + JSON.stringify(s.p.model ?? "") : ""));
    const shared = q(a).filter((x) => q(z).includes(x));
    ok(shared.length <= (id.startsWith("math") ? 3 : 0), `${name}: first and last checks share ${shared}`);
    // The shortest covers every week, and the longest covers the whole way through.
    if (len === 60 || len === 90) continue;
    for (let d = 0; d < len; d++) look(dayPlan(id, t, d), `${name} day ${d + 1}`);
    assert.deepEqual(dayPlan(id, t, 7), dayPlan(id, t, 7));
  }
  look(findStart(id, startTrack(undefined, 30, "kid", 9)), `${id} find`);
  for (let w = 0; w < 36; w++) { extra(id, { ...startTrack(undefined, 30, "kid", 1), from: 0 }, w, 5).steps.forEach((s) => step(s, `${id} extra week ${w + 1}`, low)); const f = fact(id, w, rng(w)); ok(/^−?\d+$/.test(f.answer), `${id} quick round ${f.ask} ${f.answer}`); math(f.ask, f.answer, id); }
}
for (const [name, units] of [["1", READING_1], ["2", READING_2]] as const) {
  assert.equal(units.length, 36);
  units.forEach((u, i) => {
    const at = `reading-${name} week ${i + 1}`;
    ok(u.words.length === 10 && new Set(u.words).size === 10, `${at}: needs ten different words`);
    ok(u.asks.length === 2 && u.fills.length === 3, `${at}: needs two questions and three fills`);
    for (const a of [...u.asks, ...u.fills]) ok(a.right && a.wrong.length === 2, `${at}: ${a.q}`);
    for (const f of u.fills) { ok(f.q.split("_").length === 2, `${at}: ${f.q}`); }
    for (const w of u.words) ok(/^[rs]:[a-z](?:[a-z'-]{0,22}[a-z])?$/.test(wordId("s", w)), `${at}: ${w}`);
  });
}
assert.equal(READING_9.length, 36); assert.equal(SPELLING_9.length, 36);
READING_9.forEach((u, i) => { ok(u.vocab.length === 4 && u.asks.length === 5, `reading-9 week ${i + 1}`); u.asks.forEach((a) => ok(a.right && a.wrong.length === 3, `reading-9 week ${i + 1}: ${a.q}`)); u.vocab.forEach((v) => ok(v.parts.replaceAll("·", "") === v.word && v.line?.split("_").length === 2, `reading-9 week ${i + 1}: ${v.word} ${v.parts} ${v.line}`)); });
SPELLING_9.forEach((u, i) => { ok(u.words.length === 8, `spelling-9 week ${i + 1}: ${u.words.length}`); u.words.forEach((w) => ok(w.means && w.miss !== w.word, `spelling-9: ${w.word}`)); });

// Every week has help for the grown-up, and its problems work out too.
for (const id of TRACK_IDS) {
  if (only && !id.startsWith(only)) continue;
  const ideas = new Set<string>();
  for (let w = 0; w < WEEKS; w++) {
    const h = weekHelp(id, w), at = `${id} help, week ${w + 1}`;
    for (const part of [h.idea, h.stuck, h.home]) { ok(part?.length > 30 && /[.?!"]$/.test(part), `${at}: unfinished: ${part}`); ok(!/—|undefined/.test(part ?? ""), `${at}: ${part}`); }
    ideas.add(h.idea);
    ok(h.days.length === 5 && new Set(h.days).size === 5, `${at}: needs five days`);
    ok(!!(h.tries ?? h.words ?? h.vocab)?.length, `${at}: nothing to practice`);
    if (id.startsWith("math")) {
      ok(h.worked!.length === 2 && h.tries!.length >= 3, `${at}: ${h.worked!.length} worked and ${h.tries!.length} to try`);
      for (const p of [...h.worked!, ...h.tries!]) { ok(p.answer && p.why.length && !/undefined|NaN/.test(JSON.stringify(p)), `${at}: ${p.ask}`); math(p.ask, p.answer, at); }
    }
    for (const word of h.words ?? []) if (id === "spelling-9") ok(word.note, `${at}: ${word.word} has no meaning`);
  }
  ok(ideas.size === WEEKS, `${id}: ${ideas.size} different refreshers`);
}

// Saving: a newer start wins, the one further along wins, and a stop stays.
const a = { ...startTrack(undefined, 30, "kid", 100), from: 0, before: [3, 10] as [number, number], days: [today] };
const b = { ...a, days: [today, today + 1], due: { "0h1": [0, 3] as [number, number] } };
assert.equal(mergeTracks({ "reading-1": a }, { "reading-1": b })["reading-1"]!.days.length, 2);
assert.equal(mergeTracks({ "reading-1": b }, { "reading-1": { ...a, off: 9 } })["reading-1"]!.off, 9);
const c = startTrack(b, 60, "grown-up", 200);
const m = mergeTracks({ "reading-1": b }, { "reading-1": c })["reading-1"]!;
assert.equal(m.at, 200); assert.equal(m.past.length, 1); assert.equal(m.past[0].days, 2);
assert.deepEqual(cleanTracks(JSON.parse(JSON.stringify({ "reading-1": m }))), { "reading-1": m });
assert.deepEqual(cleanTracks({ "reading-1": { len: 31 }, nope: a, "math-9": "x" }), {});
assert.equal(phaseOf(b, today + 1), "rest"); assert.equal(phaseOf(b, today + 5), "day");
let due = noteDue({}, "0h1", false, 2); assert.deepEqual(due, { "0h1": [0, 3] });
for (const d of [3, 6, 13]) due = noteDue(due, "0h1", true, d);
assert.deepEqual(due, {});

const shown = [...new Set(problems)];
if (shown.length) { console.error(shown.slice(0, 60).join("\n")); console.error(`${shown.length} problems`); process.exit(1); }
console.log(`Tracks: ${days} lessons built, ${sums} sums worked out a second way. All fair.`);
