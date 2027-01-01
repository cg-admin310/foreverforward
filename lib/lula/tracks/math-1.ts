// 1st grade math, 36 weeks.

import { choose, int, mix, NAMES, near, one, THINGS, type Gen, type MathUnit, type Rng } from "./math-kit";

const unit = (skill: string, teach: string, gen: Gen, story?: Gen): MathUnit => ({ skill, teach, gen, story: story ?? gen });
const num = (n: number) => `${n}`;

export const add = (lo: number, hi: number, top: number): Gen => (r) => {
  const a = int(r, lo, hi), b = int(r, 1, Math.max(1, Math.min(hi, top - a)));
  return { ask: `${a} + ${b} = _`, model: a + b <= 20 ? { t: "dots", a, b } : undefined, answer: num(a + b), why: [`Start at ${Math.max(a, b)}.`, `Count up ${Math.min(a, b)} more.`, `${a} + ${b} = ${a + b}`] };
};
export const take = (lo: number, hi: number): Gen => (r) => {
  const a = int(r, lo, hi), b = int(r, 1, Math.min(a, 10));
  return { ask: `${a} − ${b} = _`, model: a <= 20 ? { t: "dots", a, cross: b } : undefined, answer: num(a - b), why: [`Start with ${a}.`, `Take away ${b}.`, `${a} − ${b} = ${a - b}`] };
};
export const addStory = (lo: number, hi: number, top: number): Gen => (r) => {
  const a = int(r, Math.max(2, lo), hi), b = int(r, 1, Math.max(1, Math.min(hi, top - a))), who = one(r, NAMES), what = one(r, THINGS);
  return { ask: `${who} has ${a} ${what}. Then ${who} gets ${b} more. How many now?`, model: a + b <= 20 ? { t: "dots", a, b } : undefined, answer: num(a + b), why: ["Getting more means add.", `${a} + ${b} = ${a + b}`] };
};
export const takeStory = (lo: number, hi: number): Gen => (r) => {
  const a = int(r, lo, hi), b = int(r, 1, Math.min(a - 1, 10)), who = one(r, NAMES), what = one(r, THINGS);
  return { ask: `${who} has ${a} ${what}. ${who} gives away ${b}. How many are left?`, model: a <= 20 ? { t: "dots", a, cross: b } : undefined, answer: num(a - b), why: ["Giving away means subtract.", `${a} − ${b} = ${a - b}`] };
};
export const howManyMore = (hi: number): Gen => (r) => {
  const b = int(r, 1, hi - 2), a = int(r, b + 1, hi), [x, y] = mix(r, NAMES);
  return { ask: `${x} has ${a} stickers. ${y} has ${b}. How many more does ${x} have?`, model: { t: "rods", a: [x, a], b: [y, b] }, answer: num(a - b), why: ["Line them up. Count the part that sticks out.", `${a} − ${b} = ${a - b}`] };
};
const missing = (top: number): Gen => (r) => {
  const c = int(r, 4, top), a = int(r, 1, c - 1);
  return { ask: `${a} + _ = ${c}`, say: `${a} plus what makes ${c}?`, model: { t: "line", from: 0, to: top, step: 1, start: a, hops: c - a, by: 1 }, answer: num(c - a), why: [`Start at ${a} and hop to ${c}.`, `That's ${c - a} ${c - a === 1 ? "hop" : "hops"}.`] };
};
const missingStory = (top: number): Gen => (r) => {
  const c = int(r, 5, top), a = int(r, 1, c - 2), who = one(r, NAMES), what = one(r, THINGS);
  return { ask: `${who} wants ${c} ${what}. ${who} has ${a}. How many more does ${who} need?`, answer: num(c - a), why: [`Think: ${a} plus what makes ${c}?`, `${a} + ${c - a} = ${c}`] };
};
const count = (lo: number, hi: number, by: number): Gen => (r) => {
  const start = Math.ceil(int(r, lo, hi - 3 * by) / Math.abs(by)) * Math.abs(by), list = [0, 1, 2].map((i) => start + i * by);
  return { ask: `${list.join(", ")}, _`, say: `What comes next? ${list.join(", ")}`, answer: num(start + 3 * by), why: [by === 1 ? "Count up by ones." : `Count up by ${by}s.`, `After ${start + 2 * by} comes ${start + 3 * by}.`] };
};
const back = (lo: number, hi: number): Gen => (r) => {
  const s = int(r, lo + 3, hi);
  return { ask: `${s}, ${s - 1}, ${s - 2}, _`, say: `Count back. ${s}, ${s - 1}, ${s - 2}. What comes next?`, answer: num(s - 3), why: ["Count back by ones.", `Before ${s - 2} comes ${s - 3}.`] };
};
const more = (lo: number, hi: number, step = 1): Gen => (r) => {
  const a = int(r, lo, hi) * step, d = mix(r, [1, 2, 3, 5, 9].filter((x) => a + x * step <= hi * step || a - x * step >= 0))[0] * step;
  const b = a + d <= hi * step ? a + d : a - d, big = r() < 0.5;
  const ans = num(big ? Math.max(a, b) : Math.min(a, b));
  return { ask: `Which is ${big ? "more" : "less"}, ${a} or ${b}?`, answer: ans, choices: mix(r, [num(a), num(b)]), why: [`Count. You say ${Math.min(a, b)} first and ${Math.max(a, b)} later.`, `So ${Math.max(a, b)} is more.`] };
};
const signs = (lo: number, hi: number): Gen => (r) => {
  const a = int(r, lo, hi), b = r() < 0.2 ? a : int(r, lo, hi);
  return { ask: `${a} _ ${b}`, say: `Which sign fits between ${a} and ${b}?`, answer: a > b ? ">" : a < b ? "<" : "=", choices: [">", "<", "="], why: ["The open side faces the bigger number.", a === b ? "They're the same, so use =." : `${Math.max(a, b)} is bigger.`] };
};
const place = (hi: number): Gen => (r) => {
  const n = int(r, 11, hi), t10 = Math.floor(n / 10), o = n % 10;
  const q = int(r, 0, 2);
  return q === 0
    ? { ask: `${t10} ${t10 === 1 ? "ten" : "tens"} and ${o} ${o === 1 ? "one" : "ones"} make _`, model: { t: "blocks", h: 0, t10, o }, answer: num(n), why: [`${t10} ${t10 === 1 ? "ten is" : "tens are"} ${t10 * 10}.`, `${t10 * 10} + ${o} = ${n}`] }
    : q === 1
      ? { ask: `How many tens are in ${n}?`, model: { t: "blocks", h: 0, t10, o }, answer: num(t10), why: [`${n} is ${t10} tens and ${o} ones.`] }
      : { ask: `${n} = ${t10 * 10} + _`, answer: num(o), why: [`${n} is ${t10 * 10} and ${o} more.`] };
};
const tens = (r: Rng) => {
  const n = int(r, 11, 89), up = r() < 0.5 || n < 20;
  return { ask: `${n} ${up ? "+" : "−"} 10 = _`, model: { t: "blocks" as const, h: 0, t10: Math.floor(n / 10), o: n % 10 }, answer: num(up ? n + 10 : n - 10), why: [`Only the tens change. The ones stay ${n % 10}.`, `${n} ${up ? "+" : "−"} 10 = ${up ? n + 10 : n - 10}`] };
};
const makeTen: Gen = (r) => {
  const a = int(r, 7, 9), b = int(r, 11 - a, 9), need = 10 - a;
  return { ask: `${a} + ${b} = _`, model: { t: "dots", a, b }, answer: num(a + b), why: [`${a} needs ${need} to make 10.`, `Take ${need} from ${b}. That leaves ${b - need}.`, `10 + ${b - need} = ${a + b}`] };
};
const doubles: Gen = (r) => {
  const a = int(r, 2, 9), up = r() < 0.5;
  return up
    ? { ask: `${a} + ${a + 1} = _`, model: { t: "dots", a, b: a + 1 }, answer: num(2 * a + 1), why: [`${a} + ${a} = ${2 * a}`, `One more is ${2 * a + 1}.`] }
    : { ask: `${a} + ${a} = _`, model: { t: "dots", a, b: a }, answer: num(2 * a), why: [`Double ${a} is ${2 * a}.`] };
};
const three: Gen = (r) => {
  const a = int(r, 1, 9), c = int(r, 1, 8), list = mix(r, [a, 10 - a, c]);
  return { ask: `${list.join(" + ")} = _`, answer: num(10 + c), why: [`Look for a pair that makes 10: ${a} + ${10 - a}.`, `10 + ${c} = ${10 + c}`] };
};
const equal: Gen = (r) => {
  const a = int(r, 1, 7), b = int(r, 1, 7), yes = r() < 0.5, c = int(r, 1, a + b - 1), d = a + b - c + (yes ? 0 : one(r, [1, 2]));
  return { ask: `${a} + ${b} = ${c} + ${d}. True or not true?`, answer: yes ? "True" : "Not true", choices: ["True", "Not true"], why: [`${a} + ${b} = ${a + b}`, `${c} + ${d} = ${c + d}`, yes ? "Both sides match." : "The sides don't match."] };
};
const family: Gen = (r) => {
  const a = int(r, 2, 9), b = int(r, 2, 9);
  return { ask: `${a} + ${b} = ${a + b}. So ${a + b} − ${a} = _`, answer: num(b), why: [`The same three numbers go together: ${a}, ${b} and ${a + b}.`, `${a + b} − ${a} = ${b}`] };
};
export const clock = (steps: number[]): Gen => (r) => {
  const h = int(r, 1, 12), m = one(r, steps), t = (x: number, y: number) => `${((x - 1 + 12) % 12) + 1}:${String(y).padStart(2, "0")}`;
  const ans = t(h, m);
  const swap = m % 5 === 0 && m > 0 ? t(m / 5, (h * 5) % 60) : t(12, (h * 5) % 60);
  return { ask: "What time is it?", model: { t: "clock", h, m }, answer: ans, choices: choose(r, ans, [t(h + 1, m), swap, t(h, (m + 30) % 60), t(h - 1, m)]), why: ["The short hand tells the hour. The long hand tells the minutes.", m === 0 ? "The long hand is on 12, so it's o'clock." : m === 30 ? "The long hand is on 6, so it's half past." : `The long hand is on ${m / 5}. Count by fives: ${m}.`, `It's ${ans}.`] };
};
const SHAPES: [string, number][] = [["triangle", 3], ["square", 4], ["pentagon", 5], ["hexagon", 6]];
const shapes: Gen = (r) => {
  const [name, n] = one(r, SHAPES);
  return r() < 0.5
    ? { ask: "How many sides?", model: { t: "shape", sides: n }, answer: num(n), why: ["Touch each side one time and count.", `A ${name} has ${n}.`] }
    : { ask: "What shape is this?", model: { t: "shape", sides: n }, answer: name, choices: mix(r, SHAPES.map((s) => s[0])), why: [`Count the sides: ${n}.`, `That's a ${name}.`] };
};
const shapeStory: Gen = (r) => {
  const [name, n] = one(r, SHAPES), k = int(r, 1, 3);
  return { ask: `A ${name} has ${n} sides. ${one(r, NAMES)} puts ${k} more ${k === 1 ? "stick" : "sticks"} next to it. How many sticks in all, with one for each side?`, answer: num(n + k), why: [`${n} sides is ${n} sticks.`, `${n} + ${k} = ${n + k}`] };
};
export const halves = (list: number[]): Gen => (r) => {
  const of = one(r, list), names: Record<number, string> = { 2: "halves", 3: "thirds", 4: "fourths" };
  return { ask: "The circle is cut into equal parts. What are they called?", model: { t: "parts", of, on: 1 }, answer: names[of], choices: mix(r, ["halves", "thirds", "fourths"]), why: [`There are ${of} equal parts.`, `${of} equal parts are ${names[of]}.`] };
};
const share = (list: number[]): Gen => (r) => {
  const of = one(r, list), who = one(r, NAMES);
  return { ask: `${who} cuts a pie into ${of} equal parts and eats 1. How many parts are left?`, model: { t: "parts", of, on: of - 1 }, answer: num(of - 1), why: [`${of} parts take away 1.`, `${of} − 1 = ${of - 1}`] };
};
const longer: Gen = (r) => {
  const a = int(r, 3, 10), b = a + int(r, 1, 5), [x, y] = mix(r, ["pencil", "crayon", "stick", "spoon"]), q = r() < 0.5;
  const model = { t: "rods" as const, a: [x, a] as [string, number], b: [y, b] as [string, number] };
  return q ? { ask: `How many blocks longer is the ${y}?`, model, answer: num(b - a), why: [`The ${y} is ${b} blocks. The ${x} is ${a}.`, `${b} − ${a} = ${b - a}`] } : { ask: "Which one is longer?", model, answer: y, choices: mix(r, [x, y]), why: [`Line up the ends. The ${y} sticks out more.`] };
};
export const bars = (hi: number, step = 1): Gen => (r) => {
  const names = mix(r, ["Dogs", "Cats", "Fish", "Birds"]).slice(0, 3);
  const rows = names.map((n) => [n, int(r, 1, hi) * step] as [string, number]);
  if (rows[0][1] === rows[1][1]) rows[0][1] += step;
  const [hi2, lo2] = rows[0][1] > rows[1][1] ? [rows[0], rows[1]] : [rows[1], rows[0]];
  return r() < 0.5
    ? { ask: `How many more picked ${hi2[0].toLowerCase()} than ${lo2[0].toLowerCase()}?`, model: { t: "bars", rows }, answer: num(hi2[1] - lo2[1]), why: [`${hi2[0]}: ${hi2[1]}. ${lo2[0]}: ${lo2[1]}.`, `${hi2[1]} − ${lo2[1]} = ${hi2[1] - lo2[1]}`] }
    : { ask: `How many picked ${rows[2][0].toLowerCase()} or ${rows[1][0].toLowerCase()}?`, model: { t: "bars", rows }, answer: num(rows[1][1] + rows[2][1]), why: [`${rows[2][0]}: ${rows[2][1]}. ${rows[1][0]}: ${rows[1][1]}.`, `${rows[2][1]} + ${rows[1][1]} = ${rows[1][1] + rows[2][1]}`] };
};
export const coins = (kinds: number[], most: number): Gen => (r) => {
  const list = Array.from({ length: int(r, 2, most) }, () => one(r, kinds)).sort((a, b) => b - a), sum = list.reduce((a, b) => a + b, 0);
  return { ask: "How many cents?", model: { t: "coins", list }, answer: num(sum), why: ["Start with the biggest coin, then count on.", `${list.join(" + ")} = ${sum}`] };
};
const addTwo = (carry: boolean): Gen => (r) => {
  const a10 = int(r, 1, 7), ao = int(r, 1, 8), b = carry ? int(r, 10 - ao, 9) : int(r, 1, 9 - ao), a = a10 * 10 + ao;
  return { ask: `${a} + ${b} = _`, model: { t: "blocks", h: 0, t10: a10, o: ao }, answer: num(a + b), why: [`Add the ones: ${ao} + ${b} = ${ao + b}.`, carry ? `${ao + b} is 1 ten and ${ao + b - 10} ones.` : `The tens stay ${a10}.`, `${a} + ${b} = ${a + b}`] };
};
const wholeTens = (up: boolean): Gen => (r) => {
  const a = int(r, 2, 8), b = up ? int(r, 1, 9 - a) : int(r, 1, a);
  const n = up ? a + b : a - b;
  return { ask: `${a * 10} ${up ? "+" : "−"} ${b * 10} = _`, model: { t: "blocks", h: 0, t10: a, o: 0 }, answer: num(n * 10), why: [`Think of tens: ${a} ${up ? "+" : "−"} ${b} = ${n}.`, `${n} tens is ${n * 10}.`] };
};
const either = (...list: Gen[]): Gen => (r) => one(r, list)(r);
const tensStory: Gen = (r) => {
  const t = int(r, 1, 8), o = int(r, 1, 9), who = one(r, NAMES);
  return { ask: `${who} has ${t} ${t === 1 ? "pack" : "packs"} of 10 cards and ${o} more. How many cards?`, model: { t: "blocks", h: 0, t10: t, o }, answer: num(t * 10 + o), why: [`${t} tens is ${t * 10}.`, `${t * 10} + ${o} = ${t * 10 + o}`] };
};
const clockStory: Gen = (r) => {
  const h = int(r, 1, 8), n = int(r, 1, 3);
  return { ask: `Lunch is at ${h}:00. The game is ${n} ${n === 1 ? "hour" : "hours"} later. What time is the game?`, answer: `${h + n}:00`, choices: choose(r, `${h + n}:00`, [`${h + n + 1}:00`, `${h}:30`, `${h}:00`]), why: [`Start at ${h} and count ${n} more.`, `It's ${h + n}:00.`] };
};
void near;

export const MATH_1: MathUnit[] = [
  unit("Count to 20", "Say each number one time. Point as you count.", either(count(1, 20, 1), back(1, 20)), addStory(1, 5, 8)),
  unit("More and less", "The number you say later when you count is more.", more(1, 20), howManyMore(8)),
  unit("Add to 5", "Put the two groups together, then count them all.", add(1, 4, 5), addStory(1, 4, 5)),
  unit("Take away from 5", "Start with the whole group. Cross some out. Count what's left.", take(2, 5), takeStory(3, 5)),
  unit("Add to 10", "Start at the bigger number and count on.", add(2, 8, 10), addStory(2, 8, 10)),
  unit("Take away from 10", "Start at the big number and count back.", take(5, 10), takeStory(5, 10)),
  unit("Make 10", "These pairs make 10: 9 and 1, 8 and 2, 7 and 3, 6 and 4, 5 and 5.", (r) => { const a = int(r, 1, 9); return { ask: `${a} + _ = 10`, say: `${a} plus what makes 10?`, model: { t: "dots", a }, answer: num(10 - a), why: ["Look at the empty spots in the ten frame.", `${a} + ${10 - a} = 10`] }; }, missingStory(10)),
  unit("The missing part", "You know the whole and one part. Hop from the part to the whole.", missing(10), missingStory(10)),
  unit("Add or take away?", "Getting more? Add. Losing some? Take away.", either(add(2, 8, 10), take(4, 10)), either(addStory(2, 8, 10), takeStory(4, 10))),
  unit("Add doubles", "Doubles are twins. 4 and 4 is 8. Use them to get the next one: 4 and 5 is 9.", doubles, (r) => { const n = int(r, 2, 9), [x, y] = mix(r, NAMES); return { ask: `${x} has ${n} beads. ${y} has the same number. How many together?`, answer: num(2 * n), why: ["The same number means double.", `${n} + ${n} = ${2 * n}`] }; }),
  unit("Ten and some more", "11 to 19 are all one ten and some ones. 14 is 10 and 4.", (r) => { const o = int(r, 1, 9); return r() < 0.5 ? { ask: `10 + ${o} = _`, model: { t: "dots", a: 10, b: o }, answer: num(10 + o), why: [`One ten and ${o} ones is ${10 + o}.`] } : { ask: `${10 + o} = 10 + _`, model: { t: "dots", a: 10, b: o }, answer: num(o), why: [`${10 + o} is one ten and ${o} ones.`] }; }, tensStory),
  unit("Same on both sides", "The equals sign means both sides are the same amount.", equal, missingStory(12)),
  unit("Add past 10", "Make a ten first. Then add what's left.", makeTen, addStory(6, 9, 18)),
  unit("Add three numbers", "Look for two that make 10. Add those first.", three, (r) => { const a = int(r, 1, 9), c = int(r, 1, 6); return { ask: `There are ${a} red, ${10 - a} blue and ${c} green balls. How many balls?`, answer: num(10 + c), why: [`${a} + ${10 - a} = 10`, `10 + ${c} = ${10 + c}`] }; }),
  unit("Take away from teens", "Get to 10 first, then take away the rest.", (r) => { const a = int(r, 11, 18), b = int(r, a - 9, 9), to = a - 10; return { ask: `${a} − ${b} = _`, model: { t: "dots", a, cross: b }, answer: num(a - b), why: [`Take ${to} to get to 10.`, b === to ? "That's all of it." : `Take ${b - to} more.`, `${a} − ${b} = ${a - b}`] }; }, takeStory(11, 18)),
  unit("Number families", "Three numbers, four facts. 3 and 4 and 7 go together every time.", family, missingStory(18)),
  unit("How many more?", "Line up the two groups. Count the part that sticks out.", howManyMore(12), howManyMore(18)),
  unit("Add and take away to 20", "Pick your best trick: count on, doubles, or make ten.", either(add(5, 10, 20), take(10, 20)), either(addStory(5, 10, 20), takeStory(10, 20))),
  unit("Count to 120", "After 99 comes 100. Then it starts again: 101, 102.", either(count(85, 120, 1), count(25, 80, 1)), tensStory),
  unit("Count by tens", "10, 20, 30. The ones stay the same.", count(10, 120, 10), tensStory),
  unit("Tens and ones", "The first digit tells how many tens. The next tells how many ones.", place(50), tensStory),
  unit("Tens and ones to 99", "47 is 4 tens and 7 ones.", place(99), tensStory),
  unit("Compare big numbers", "Look at the tens first. If they match, look at the ones.", more(20, 99), howManyMore(20)),
  unit("Greater, less, equal", "The open side of the sign faces the bigger number.", signs(10, 99), howManyMore(20)),
  unit("10 more, 10 less", "Only the tens digit changes.", tens, (r) => { const n = int(r, 11, 80), who = one(r, NAMES); return { ask: `${who} has ${n} cents and finds 10 more. How many cents now?`, answer: num(n + 10), why: ["Add one ten.", `${n} + 10 = ${n + 10}`] }; }),
  unit("Add tens", "3 tens and 2 tens is 5 tens. So 30 + 20 = 50.", wholeTens(true), (r) => { const a = int(r, 1, 5), b = int(r, 1, 4); return { ask: `One box has ${a * 10} books. Another has ${b * 10}. How many books?`, answer: num((a + b) * 10), why: [`${a} tens and ${b} tens is ${a + b} tens.`, `That's ${(a + b) * 10}.`] }; }),
  unit("Take away tens", "7 tens take away 2 tens is 5 tens.", wholeTens(false), (r) => { const a = int(r, 3, 9), b = int(r, 1, a - 1); return { ask: `There are ${a * 10} chairs. We fold up ${b * 10}. How many are still out?`, answer: num((a - b) * 10), why: [`${a} tens take away ${b} tens is ${a - b} tens.`, `That's ${(a - b) * 10}.`] }; }),
  unit("Add to a two-digit number", "Add ones to ones. Leave the tens alone.", addTwo(false), addStory(21, 28, 29)),
  unit("Add and make a new ten", "When the ones make 10 or more, trade them for a ten.", addTwo(true), (r) => { const a = int(r, 2, 6) * 10 + int(r, 5, 9), b = int(r, 5, 9), who = one(r, NAMES); return { ask: `${who} read ${a} pages, then ${b} more. How many pages?`, answer: num(a + b), why: ["Reading more means add.", `${a} + ${b} = ${a + b}`] }; }),
  unit("Tell time: o'clock", "Short hand, hour. Long hand on 12 means o'clock.", clock([0]), clockStory),
  unit("Tell time: half past", "Long hand on 6 means half past, or 30 minutes.", clock([0, 30]), clockStory),
  unit("Pennies, nickels, dimes", "A penny is 1 cent. A nickel is 5. A dime is 10. Start with the biggest.", coins([1, 5, 10], 4), coins([1, 10], 5)),
  unit("How long is it?", "Line up one end. Then see which one goes farther.", longer, longer),
  unit("Read a graph", "Each box is one. Count the boxes in each row.", bars(9), bars(9)),
  unit("Shapes", "Count the sides and the corners. Color and size don't matter.", shapes, shapeStory),
  unit("Halves and fourths", "Equal parts are the same size. Two equal parts are halves. Four are fourths.", halves([2, 4]), share([2, 4])),
];
