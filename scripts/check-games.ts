// Proves the newer LULA games can be won, and that doing nothing doesn't win them.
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
console.log(bad ? `${bad} to fix` : "Every game can be won.");
process.exit(bad ? 1 : 0);
