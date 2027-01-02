// Proves the newer LULA games can be won, and that doing nothing doesn't win them.
import { SKILLS } from "../lib/lula/little/skills";
import { DEALS, reply } from "../lib/lula/games/middle";
import { DRAFTS, said, words } from "../lib/lula/games/trim-it";
import { gone, MOVE_LIMIT, MOVES, PLACES, season, SEASONS, type Land } from "../lib/lula/games/food-web";
import { shoot, TABLES } from "../lib/lula/games/bank-shot";
import { broken, DAYS, fits, type Plan } from "../lib/lula/little/deck/fit";
import { PARTS, WORD_JOBS } from "../lib/lula/little/deck/words";
import { putRound, SHAPE_ROUNDS, tune } from "../lib/lula/little/more-games";
import type { Step } from "../lib/lula/little/games";
import { CLUES, LOOKS, mailRound, TRAINS, type Part } from "../lib/lula/little/reading-games";
import { PICS } from "../lib/lula/little/pics";
import { DECKS, deck, reach } from "../lib/lula/games/marble";
import { build, canFinish, FAKES, fillOf, gentle, GRADES as HOP_GRADE_LIST, hearOf, LEVELS, linesOf, PASSWORDS, popCount, popLine, problem, quiz, sizeOf, stones, STONES, vocabOf, type Grade, type Kind } from "../lib/lula/little/hop";
import { heardOn, near, wordsOn } from "../lib/lula/little/heard";
import { build as track, LANES, predict, quiz as raceQuiz, RACES, row, sizeOf as raceSize, ZONE } from "../lib/lula/little/zoom";

let bad = 0;
const check = (ok: boolean, what: string) => { if (!ok) bad++; console.log(`${ok ? "ok " : "BAD"} ${what}`); };

for (const step of [1, 2] as Step[]) {
  const mail = Array.from({ length: 400 }, () => mailRound(step, []));
  check(mail.every((r) => r.lines.length === Object.keys(r.want).length && r.lines.every((l) => l.text && (LOOKS[l.part as Part] as readonly string[]).includes(r.want[l.part]!))), `Monster Mail, grade ${step}: every letter can be built`);
  check(TRAINS.filter((t) => t.grade === step).length >= 5 && CLUES.filter((c) => c.grade === step).length >= 6, `Story Train and Clue Cave, grade ${step}: enough to replay`);
}
const drawn = (art: string) => art.split("|").slice(1).every((t) => (PICS as readonly string[]).includes(t.split(",")[0]));
check(TRAINS.every((t) => t.cars.length === 4 && new Set(t.cars.map((c) => c[0])).size === 4 && t.cars.every((c) => drawn(c[1]))), "Story Train: four different cars, every picture exists");
check(CLUES.every((c) => c.lines.length === 4 && c.lines[c.at] && drawn(c.art)), "Clue Cave: every question has its proof, every picture exists");
check([1, 2].every((g) => [0, 1, 2, 3].every((at) => { const n = CLUES.filter((c) => c.grade === g && c.at === at).length; return n >= 1 && n <= 2; })), "Clue Cave: the proof moves around, so always tapping one spot doesn't win");

for (const t of TABLES) {
  const win = Array.from({ length: 360 }, (_, d) => d).filter((d) => shoot(t, d).end === "in");
  check(win.length >= 2 && win.length <= 40, `Bank Shot, ${t.name}: ${win.length} angles work (${win.join(" ")})`);
}
for (const p of PLACES) {
  const run = (l: Land, n: number, left: number): boolean => {
    if (n && gone(l)) return false;
    if (n === SEASONS) return true;
    return MOVES.some((m) => (m.id === "wait" || left > 0) && run(season(p, l, m.id), n + 1, left - (m.id === "wait" ? 0 : 1)));
  };
  let idle = p.start;
  let lasted = 0;
  while (lasted < SEASONS && !gone((idle = season(p, idle, "wait")))) lasted++;
  let lucky = 0;
  for (let k = 0; k < 4000; k++) {
    let [l, left, n] = [p.start, MOVE_LIMIT, 0];
    for (; n < SEASONS; n++) {
      const m = MOVES[Math.floor(Math.random() * (left ? MOVES.length : 1))].id;
      if (m !== "wait") left--;
      l = season(p, l, m);
      if (gone(l)) break;
    }
    if (n === SEASONS) lucky++;
  }
  check(run(p.start, 0, MOVE_LIMIT) && lasted < SEASONS && lucky < 1600, `Food Web, ${p.name}: can be saved, left alone it lasts ${lasted}, random play wins ${Math.round(lucky / 40)}%`);
}
for (const d of DRAFTS) {
  const best = said(d, d.bits.map((b) => !b.need));
  const lazy = d.bits.filter((b) => !b.need).map((x) => words(said(d, d.bits.map((b) => !b.need && b !== x))));
  check(words(best) <= d.limit && words(said(d, d.bits.map(() => false))) > d.limit, `Trim It, ${d.from}: ${words(best)} of ${d.limit}, one left in ${lazy.join("/")}: "${best}"`);
}
for (const d of DEALS) {
  let n = 0;
  for (let i = 0; i < 27; i++) {
    const p = [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)];
    if (reply(d, p, 0).yes && reply(d, p, 1).yes) n++;
  }
  check(n >= 1 && n <= 5, `Meet in the Middle, ${d.title}: ${n} of 27 plans work`);
}
for (const j of WORD_JOBS) check([...j.word, ...j.extra].every((x) => PARTS[x]) && new Set([...j.word, ...j.extra]).size === j.word.length + j.extra.length, `Word Works: ${j.word.join("")}`);
for (const d of DAYS) {
  let n = 0;
  const go = (i: number, p: Plan) => {
    if (i === d.tasks.length) return void (broken(d, p).length || n++);
    for (let at = 0; at < d.slots; at++) if (fits(d, p, d.tasks[i].id, at)) go(i + 1, { ...p, [d.tasks[i].id]: at });
  };
  go(0, {});
  check(n >= 1, `Make It Fit, ${d.name}: ${n} plans work`);
}
const fills: number[][] = [];
const fill = (p: number[], left: number) => (left ? [1, 2, 3].forEach((s) => s <= left && fill([...p, s], left - s)) : fills.push(p));
fill([], 6);
for (const [step, list] of Object.entries(SHAPE_ROUNDS)) for (const s of list) check(fills.some(s.ok), `Shape Shop ${step}: ${s.say}`);
for (const step of [1, 2, 3, 4, 5] as Step[]) {
  const all = Array.from({ length: 500 }, () => putRound(step));
  check(all.every((r) => r.jobs.every((j) => r.tray.includes(j.thing)) && new Set(r.jobs.map((j) => j.spot)).size === r.jobs.length) && tune(step).length === step + 1, `Put It There and Bird Band ${step}: ${all[0].say}`);
}
DECKS.forEach((rows, n) => {
  const d = deck(n);
  const can = reach(d);
  check(rows.every((r) => r.length === d.w) && can.has(d.goal.join()) && d.gems.every((g) => can.has(g.join())), `Marble Deck ${n + 1}: the way out and every gem can be reached`);
});

const HOP_GRADES = HOP_GRADE_LIST.map((g) => g.id) as Grade[];
// Hop Squad: every level can be finished with easy single jumps, and no gate can be jumped past,
// even with a second jump and a spring.
for (const l of LEVELS)
  for (const g of HOP_GRADES) {
    const c = build(l, g);
    const gates = c.gates.map((x) => x.type);
    const easy = FAKES.every((f) => canFinish(c, () => true, f));
    const skipped = c.gates.filter((_, shut) => canFinish(c, (x) => x !== shut, FAKES[0], true)).length;
    const size = sizeOf(l);
    const asks = quiz(l, g);
    const word = l.word[g][0];
    // Each letter floats over plain ground, in order, and no two sit on top of each other.
    const letters = c.letters.length === word.length && c.letters.every(([x, y], i) => c.boxes.some((b) => b.kind === "ground" && x > b.x && x < b.x + b.w && Math.abs(y - b.y - 2.25) < 0.01) && (!i || x - c.letters[i - 1][0] >= 1.4));
    const sums = gates.filter((t) => t === "blocks").length + gates.filter((t) => t === "boss").length * 3;
    // Every gate gets a question of its own kind, every kind of sum in the level gets asked, and the ways to answer are mixed.
    const ways = new Set(c.gates.map((x) => (x.type === "blocks" || x.type === "words" ? (x.how ?? "bump") : x.type)));
    const fits = asks.length === gates.length && asks.every((a, i) => a.type === gates[i]) && l.math[g].length <= sums && (gates.includes("stones") || c.gates.some((x) => x.how === "count") ? !!l.count : true) && (l.id === "first-hop" || ways.size >= 4);
    check(
      easy && !skipped && letters && fits && size.math >= 2 && size.math + size.words >= 3 && size.doors >= 1 && l.story.split(" ").length <= 18 && /^[a-z]{3,7}$/.test(word),
      `Hop Squad, ${l.name}, grade ${g}: ${Math.round(c.end)} long, ${c.stars.length} stars, "${word}", ${gates.join(" ")}${skipped ? `, ${skipped} gates can be skipped` : ""}${easy ? "" : ", can't be finished"}${letters ? "" : ", letters are off"}${fits ? "" : ", questions don't fit"}`,
    );
  }
check(new Set(LEVELS.flatMap((l) => HOP_GRADES.map((g) => l.word[g][0]))).size === LEVELS.length * HOP_GRADES.length, "Hop Squad: every level has its own word");
// Every question says which skill it practices, so a grown-up's list of what a child can do fills in.
check(
  LEVELS.every((l) => (HOP_GRADES).every((g) => quiz(l, g).every((a) => !("asks" in a) || a.asks.every((q) => !!q.skill && q.skill in SKILLS)))),
  "Hop Squad: every question names a skill on the list",
);
for (const k of [...new Set(LEVELS.flatMap((l) => HOP_GRADES.flatMap((g) => l.math[g])))] as Kind[]) {
  // Only 3rd grade goes past 100.
  const limit = LEVELS.some((l) => HOP_GRADES.some((g) => g < 3 && l.math[g].includes(k))) ? 100 : 1000;
  const all = Array.from({ length: 600 }, () => problem(k));
  const top = Math.max(...all.map((p) => p.answer as number));
  check(all.every((p) => p.picks.length === 3 && new Set(p.picks).size === 3 && p.picks.filter((n) => n === p.answer).length === 1 && p.picks.every((n) => (n as number) >= 0 && Number.isInteger(n))) && top <= limit, `Hop Squad blocks, ${k}: ${all[0].ask} (${all[0].picks.join(" ")}), answers up to ${top}`);
}
for (const g of HOP_GRADES) {
  const list = vocabOf(g);
  const long = Math.max(...list.flatMap(([, ...w]) => w.slice(0, 3)).map((w) => w.length));
  // One right word, three different words to pick from, and the question never gives the word away.
  const good = list.every(([ask, right, wrong, other, yes]) => new Set([right, wrong, other]).size === 3 && !ask.toLowerCase().includes(right) && yes.toLowerCase().includes(right) && [right, wrong, other].every((w) => /^[a-z]+$/.test(w)));
  const most = Math.max(...LEVELS.map((l) => sizeOf(l).words));
  check(good && new Set(list.map((v) => v[1])).size === list.length && list.length >= most * 4 && long <= (g >= 2 ? 8 : 6), `Hop Squad words, grade ${g}: ${list.length} questions, words up to ${long} letters`);
}
for (const g of HOP_GRADES) {
  const alike = hearOf(g).every((set) => set.length === 3 && new Set(set).size === 3 && set.every((w) => /^[a-z]+$/.test(w) && w.length <= (g >= 2 ? 8 : 6)));
  const fill = fillOf(g).every(([line, ...w]) => line.split("___").length === 2 && new Set(w).size === 3 && w.every((x) => /^[a-z]+$/.test(x) && x.length <= (g >= 2 ? 8 : 6)));
  check(alike && fill && hearOf(g).length >= 6 && fillOf(g).length >= 6, `Hop Squad, grade ${g}: ${hearOf(g).length} sets of words to hear, ${fillOf(g).length} sentences with a word missing`);
  // Sentences to build: every word is there once for each time it's said, and they start mixed up.
  const lines = linesOf(g).map((p) => popLine(p));
  check(lines.every((p) => p.items.join(" ") === p.yes && [...p.slots].sort().join() === [...p.items].sort().join() && p.slots.join() !== p.items.join() && p.items.length <= 5 && p.items.every((w) => w.length <= 7)) && lines.length >= 12, `Hop Squad bubbles, grade ${g}: ${lines.length} sentences to build`);
}
for (const l of LEVELS.filter((x) => x.count))
  for (const g of HOP_GRADES) {
    const count = l.count![g];
    const all = Array.from({ length: 100 }, () => popCount(count));
    // Five numbers in order, mixed up, with one more that isn't in the count.
    const good = all.every((p) => p.items.every((v, i) => +v === count.from + i * count.by) && p.slots.length === 6 && p.items.every((v) => p.slots.includes(v)) && new Set(p.slots).size === 6 && p.slots.join() !== [...p.items, p.slots.find((v) => !p.items.includes(v))].join());
    check(good, `Hop Squad bubbles, ${l.name}, grade ${g}: ${all[0].slots.join(" ")}`);
  }
for (const l of LEVELS.filter((x) => x.count))
  for (const g of HOP_GRADES) {
    const count = l.count![g];
    const all = Array.from({ length: 200 }, () => stones(count));
    const good = all.every((s) => {
      const right = s.values.filter((_, i) => !s.fake[i]);
      return s.values.length === STONES && new Set(s.values).size === STONES && !s.fake[0] && !s.fake[STONES - 1] && right.length === 5 && right.every((v, i) => v === count.from + i * count.by) && s.values.every((v, i) => !s.fake[i] || (!right.includes(v) && (count.by === 1 || (v - count.from) % count.by !== 0) && !s.fake[i - 1])) && (count.by === 1 || s.values.every((v, i) => !i || v > s.values[i - 1]));
    });
    check(good, `Hop Squad stones, ${l.name}, grade ${g}: ${all[0].values.map((v, i) => (all[0].fake[i] ? `(${v})` : v)).join(" ")}`);
  }
check(
  [["kite", "kit"], ["jumped", "jump"], ["carried", "carry"], ["rabbits", "rabbit"], ["tunneled", "tunnel"], ["gentle", "gentile"], ["butterfly", "butterflies"], ["breeze", "breezy"]].every(([a, b]) => near(a, b) && near(b, a)) &&
    [["cat", "dog"], ["up", "us"], ["hot", "hop"], ["big", "bug"], ["fence", "fans"], ["moon", "soon"], ["garden", "family"], ["the", "a"]].every(([a, b]) => !near(a, b) && !near(b, a)) &&
    heardOn(wordsOn("a family of rabbits tunneled under the garden fence"), "a family of rabbit tunnel under the garden fence", new Set(), true).every(Boolean) &&
    !heardOn(wordsOn("a family of rabbits tunneled under the garden fence"), "a family of rabbit tunnel under the garden fence").every(Boolean),
  "Hop Squad passwords: a close word opens the door, a different word doesn't",
);
for (const g of HOP_GRADES) {
  const list = PASSWORDS[g];
  const sizes = list.map((p) => wordsOn(p).length);
  const heard = list.every((p) => wordsOn(p).every((w) => w.sound) && heardOn(wordsOn(p), p).every(Boolean) && p === p.toLowerCase() && !/[^a-z ]/.test(p));
  // Dropping "a" and "the" still opens the door. Dropping a real word doesn't.
  const kind = list.every((p) => {
    const words = wordsOn(p);
    const said = words.filter((w) => !["a", "an", "the"].includes(w.sound));
    // The door listens loosely, and a missing word still keeps it shut.
    return gentle(heardOn(words, said.map((w) => w.text).join(" ")), p).every(Boolean) && !gentle(heardOn(words, said.slice(1).map((w) => w.text).join(" ")), p).every(Boolean) && !gentle(heardOn(words, said.slice(1).map((w) => w.text).join(" "), new Set(), true), p).every(Boolean);
  });
  check(heard && kind && new Set(list).size === list.length && list.length >= 20 && Math.min(...sizes) >= [3, 3, 5, 7][g] && Math.max(...sizes) <= [5, 5, 8, 9][g], `Hop Squad passwords, grade ${g}: ${list.length}, ${Math.min(...sizes)} to ${Math.max(...sizes)} words`);
}

// Zoom Crew: every race has a question for every stop, every question has one right lane,
// there is always a lane with no cone in it, nothing sits where a question is, and getting
// more right on the first try never finishes lower.
for (const race of RACES) {
  const t = track(race);
  const size = raceSize(race);
  // Where each question starts and how far its road is kept clear.
  const zones = t.stops.map((s) => [s.at - (s.type === "pick" ? ZONE.first : ZONE.see), s.at + (s.type === "pick" ? 5 * ZONE.row : s.type === "sprint" ? 2 * ZONE.rounds + 20 : s.how === "ramp" ? 30 : 12)]);
  const clear = [...t.bolts, ...t.cones, ...t.pads, ...t.hops.map((at) => [at])].every(([at]) => at > 30 && at < t.length - 20 && zones.every(([from, to]) => at < from || at > to));
  const apart = zones.every(([from], i) => !i || from >= zones[i - 1][1]);
  const rows = new Map<number, number[]>();
  for (const [at, lane] of t.cones) rows.set(at, [...(rows.get(at) ?? []), lane]);
  // A cone row leaves a lane open, and no bolt leads into a cone.
  const way = [...rows.values()].every((lanes) => new Set(lanes).size === lanes.length && lanes.length < LANES.length) && t.cones.every(([at, lane]) => !t.bolts.some(([b, l]) => l === lane && Math.abs(b - at) < 3));
  const places = [0, 0.2, 0.4, 0.6, 0.8, 1].map((share) => predict(race, share));
  const fair = places[5] === 1 && predict(race, 1, 0) === 1 && places[0] === 4 && places[3] >= 2 && places.every((p, i) => !i || p <= places[i - 1]);
  check(
    clear && apart && way && fair && size.math >= 2 && size.words >= 1 && size.pits >= 1 && t.bolts.length >= 50 && race.story.split(" ").length <= 18,
    `Zoom Crew, ${race.name}: ${t.length} long, ${t.stops.length} questions, ${t.bolts.length} bolts, ${t.cones.length} cones, finish ${places.join("")}${clear ? "" : ", something sits on a question"}${way ? "" : ", cones block the road"}${fair ? "" : ", places are off"}`,
  );
  for (const g of HOP_GRADES) {
    let good = true;
    const seen = new Set<string>();
    for (let n = 0; n < 40; n++) {
      const asks = raceQuiz(race, g, Math.random, n % 2 === 0);
      good &&= asks.length === t.stops.length && asks.every((a, i) => a.type === t.stops[i].type);
      for (const a of asks) {
        seen.add(a.type);
        if (a.type === "pit") good &&= a.phrase.split(" ").length >= 3;
        else if (a.type === "pick") {
          const { items, slots, kind } = a.pops;
          good &&= items.length >= 3 && items.length <= 5 && (kind === "math" || new Set(items.map((w) => w.toLowerCase())).size >= 3) && items.every((it) => slots.includes(it) && it.length <= 7);
          // Every row has the next one in it exactly once, beside two that aren't it.
          for (let step = 0; step < items.length; step++) {
            const deal = row(a.pops, step);
            good &&= deal.length === 3 && new Set(deal).size === 3 && deal.filter((x) => x === items[step]).length === 1;
          }
        } else
          for (const q of a.asks) {
            const picks = q.picks.map(String);
            good &&= picks.length === 3 && new Set(picks).size === 3 && picks.filter((x) => x === String(q.answer)).length === 1 && picks.every((x) => x.length <= 8) && !!q.hint && !!q.yes && !!q.skill && q.skill in SKILLS;
          }
      }
    }
    check(good, `Zoom Crew questions, ${race.name}, grade ${g}: ${[...seen].join(" ")}`);
  }
}
console.log(bad ? `${bad} to fix` : "Every game can be won.");
process.exit(bad ? 1 : 0);
