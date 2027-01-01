// 2nd grade math, 36 weeks.

import { add, addStory, bars, clock, coins, halves, howManyMore, take, takeStory } from "./math-1";
import { int, mix, NAMES, one, type Gen, type MathUnit } from "./math-kit";

const unit = (skill: string, teach: string, gen: Gen, story: Gen): MathUnit => ({ skill, teach, gen, story });
const num = (n: number) => `${n}`;
const either = (...list: Gen[]): Gen => (r) => one(r, list)(r);
const digits = (n: number) => ({ h: Math.floor(n / 100), t10: Math.floor(n / 10) % 10, o: n % 10 });

/** Two-digit or three-digit adding, with or without a trade. */
function adding(carry: boolean, hundreds = false): Gen {
  return (r) => {
    const o1 = int(r, 1, 8), o2 = carry ? int(r, 10 - o1, 9) : int(r, 1, 9 - o1);
    const t1 = int(r, 1, carry ? 4 : 5), t2 = int(r, 1, carry ? 4 : 4 - (t1 > 5 ? 1 : 0));
    const a = (hundreds ? int(r, 1, 4) * 100 : 0) + t1 * 10 + o1, b = (hundreds ? int(r, 1, 4) * 100 : 0) + t2 * 10 + o2;
    return { ask: `${a} + ${b} = _`, model: { t: "blocks", ...digits(a) }, answer: num(a + b), why: [`Ones: ${o1} + ${o2} = ${o1 + o2}.${carry ? " Trade 10 ones for a ten." : ""}`, `Tens: ${t1} + ${t2}${carry ? " + 1" : ""} = ${t1 + t2 + (carry ? 1 : 0)}.`, `${a} + ${b} = ${a + b}`] };
  };
}
function taking(borrow: boolean, hundreds = false): Gen {
  return (r) => {
    const o1 = borrow ? int(r, 0, 7) : int(r, 2, 9), o2 = borrow ? int(r, o1 + 1, 9) : int(r, 1, o1);
    const t1 = int(r, 4, 9), t2 = int(r, 1, t1 - 2);
    const h1 = hundreds ? int(r, 3, 9) : 0, h2 = hundreds ? int(r, 1, h1 - 1) : 0;
    const a = h1 * 100 + t1 * 10 + o1, b = h2 * 100 + t2 * 10 + o2;
    return { ask: `${a} − ${b} = _`, model: { t: "blocks", ...digits(a) }, answer: num(a - b), why: [borrow ? `You can't take ${o2} from ${o1}, so trade a ten for 10 ones. ${o1 + 10} − ${o2} = ${o1 + 10 - o2}.` : `Ones: ${o1} − ${o2} = ${o1 - o2}.`, `Tens: ${borrow ? t1 - 1 : t1} − ${t2} = ${(borrow ? t1 - 1 : t1) - t2}.`, `${a} − ${b} = ${a - b}`] };
  };
}
const story = (g: Gen, tell: (who: string, a: string, b: string) => string, first: string): Gen => (r) => {
  const p = g(r), [a, b] = p.ask.match(/\d+/g)!;
  return { ask: tell(one(r, NAMES), a, b), answer: p.answer, why: [first, ...p.why.slice(-1)] };
};
const ran = (g: Gen) => story(g, (w, a, b) => `${w} scored ${a} points on Monday and ${b} on Tuesday. How many points in all?`, "In all means add.");
const left = (g: Gen) => story(g, (w, a, b) => `${w} had ${a} cents and spent ${b}. How many cents are left?`, "Spending means subtract.");
const skip = (by: number, hi: number): Gen => (r) => {
  const s = int(r, 1, Math.floor(hi / by) - 3) * by;
  return { ask: `${s}, ${s + by}, ${s + 2 * by}, _`, say: `Count by ${by}s. ${s}, ${s + by}, ${s + 2 * by}. What's next?`, answer: num(s + 3 * by), why: [`Each jump is ${by}.`, `${s + 2 * by} + ${by} = ${s + 3 * by}`] };
};
const place3: Gen = (r) => {
  const n = int(r, 101, 999), d = digits(n), q = int(r, 0, 2);
  return q === 0
    ? { ask: `${d.h} hundreds, ${d.t10} tens and ${d.o} ones make _`, model: { t: "blocks", ...d }, answer: num(n), why: [`${d.h * 100} + ${d.t10 * 10} + ${d.o} = ${n}`] }
    : q === 1
      ? { ask: `In ${n}, how much is the ${d.h} worth?`, answer: num(d.h * 100), choices: mix(r, [num(d.h), num(d.h * 10), num(d.h * 100)]), why: [`The ${d.h} is in the hundreds place.`, `It's worth ${d.h * 100}.`] }
      : { ask: `${d.h * 100} + ${d.t10 * 10} + ${d.o} = _`, answer: num(n), why: ["Put each digit in its place.", `${n}`] };
};
const compare3: Gen = (r) => {
  const a = int(r, 100, 999), b = r() < 0.5 ? Math.floor(a / 100) * 100 + int(r, 0, 99) : int(r, 100, 999);
  return { ask: `${a} _ ${b}`, say: `Which sign fits between ${a} and ${b}?`, answer: a > b ? ">" : a < b ? "<" : "=", choices: [">", "<", "="], why: ["Look at hundreds first, then tens, then ones.", a === b ? "They match." : `${Math.max(a, b)} is bigger.`] };
};
const odd: Gen = (r) => {
  const n = int(r, 3, 20), even = n % 2 === 0;
  return { ask: `Is ${n} odd or even?`, model: { t: "dots", a: n }, answer: even ? "Even" : "Odd", choices: ["Odd", "Even"], why: ["Make pairs. If one is left over, it's odd.", `${n} is ${even ? "even" : "odd"}.`] };
};
const arrays: Gen = (r) => {
  const rows = int(r, 2, 5), cols = int(r, 2, 5);
  return { ask: "How many in all?", model: { t: "array", rows, cols }, answer: num(rows * cols), why: [`There are ${rows} rows of ${cols}.`, `${Array(rows).fill(cols).join(" + ")} = ${rows * cols}`] };
};
const groups: Gen = (r) => {
  const a = int(r, 2, 5), b = int(r, 2, 5), what = one(r, ["bags", "boxes", "plates", "jars"]);
  return { ask: `There are ${a} ${what} with ${b} plums in each. How many plums?`, model: { t: "array", rows: a, cols: b }, answer: num(a * b), why: [`Add ${b}, ${a} times.`, `${Array(a).fill(b).join(" + ")} = ${a * b}`] };
};
const moneyStory: Gen = (r) => {
  const price = int(r, 2, 18) * 5, have = Math.ceil((price + 1) / 25) * 25;
  return { ask: `A snack costs ${price}¢. You pay ${have}¢. How much do you get back?`, answer: num(have - price), why: ["What you paid, take away the price.", `${have} − ${price} = ${have - price}`] };
};
const timeStory: Gen = (r) => {
  const h = int(r, 1, 11), m = one(r, [0, 10, 15, 20, 30]), d = one(r, [10, 15, 20]), t = (x: number) => `${h}:${String(x).padStart(2, "0")}`;
  return { ask: `The show starts at ${t(m)}. It lasts ${d} minutes. When does it end?`, answer: t(m + d), choices: mix(r, [t(m + d), t(m + d + 5), t(Math.max(0, m + d - 5))]), why: [`Count ${d} minutes past ${t(m)}.`, `It ends at ${t(m + d)}.`] };
};
const ruler: Gen = (r) => {
  const a = int(r, 3, 9), b = a + int(r, 1, 6);
  return { ask: "How many blocks longer is the red one?", model: { t: "rods", a: ["Blue", a], b: ["Red", b] }, answer: num(b - a), why: [`Red is ${b}. Blue is ${a}.`, `${b} − ${a} = ${b - a}`] };
};
const rope: Gen = (r) => {
  const a = int(r, 20, 50), b = int(r, 5, a - 5);
  return { ask: `A rope is ${a} inches long. You cut off ${b} inches. How long is it now?`, answer: num(a - b), why: ["Cutting off means subtract.", `${a} − ${b} = ${a - b}`] };
};
const numberLine: Gen = (r) => {
  const by = one(r, [2, 5, 10]), s = int(r, 0, 4) * by, n = int(r, 2, 5);
  return { ask: `Start at ${s}. Hop ${n} times by ${by}. Where do you land?`, model: { t: "line", from: 0, to: 9 * by, step: by, start: s, hops: n, by }, answer: num(s + n * by), why: [`${n} hops of ${by} is ${n * by}.`, `${s} + ${n * by} = ${s + n * by}`] };
};
const hundred: Gen = (r) => {
  const n = int(r, 110, 880), by = one(r, [10, 100]), up = r() < 0.5;
  return { ask: `${n} ${up ? "+" : "−"} ${by} = _`, model: { t: "blocks", ...digits(n) }, answer: num(up ? n + by : n - by), why: [`Only the ${by === 10 ? "tens" : "hundreds"} change, unless they run out.`, `${n} ${up ? "+" : "−"} ${by} = ${up ? n + by : n - by}`] };
};
const four: Gen = (r) => {
  const a = int(r, 1, 4) * 10 + int(r, 1, 9), o = 10 - (a % 10), b = int(r, 1, 3) * 10 + o, c = int(r, 10, 29);
  return { ask: `${a} + ${c} + ${b} = _`, answer: num(a + b + c), why: [`The ones in ${a} and ${b} make 10. Add those first: ${a + b}.`, `${a + b} + ${c} = ${a + b + c}`] };
};
const two: Gen = (r) => {
  const a = int(r, 20, 50), b = int(r, 5, 20), c = int(r, 5, 15), who = one(r, NAMES);
  return { ask: `${who} has ${a} beads, gets ${b} more, and then gives away ${c}. How many now?`, answer: num(a + b - c), why: [`First: ${a} + ${b} = ${a + b}.`, `Then: ${a + b} − ${c} = ${a + b - c}.`] };
};
const SOLID: [string, string, string[]][] = [["a ball", "sphere", ["cube", "cone"]], ["a number cube", "cube", ["sphere", "cone"]], ["a soup can", "cylinder", ["cube", "cone"]], ["a party hat", "cone", ["cube", "sphere"]]];
const shapes: Gen = (r) => {
  if (r() < 0.4) { const [thing, name, no] = one(r, SOLID); return { ask: `What shape is ${thing}?`, answer: name, choices: mix(r, [name, ...no]), why: [`Picture ${thing}.`, `It's a ${name}.`] }; }
  const sides = one(r, [3, 4, 5, 6]);
  return { ask: "How many corners?", model: { t: "shape", sides }, answer: num(sides), why: ["Touch each corner and count.", `It has ${sides}, the same as its sides.`] };
};
const fractionStory: Gen = (r) => {
  const of = one(r, [2, 3, 4]), n = { 2: "halves", 3: "thirds", 4: "fourths" }[of]!;
  return { ask: `How many ${n} make one whole pie?`, model: { t: "parts", of, on: of }, answer: num(of), why: [`${n[0].toUpperCase() + n.slice(1)} means ${of} equal parts.`, `So it takes ${of}.`] };
};

export const MATH_2: MathUnit[] = [
  unit("Add to 20, fast", "Make a ten, or use a double. Find the trick that's quickest for you.", add(5, 10, 20), addStory(5, 10, 20)),
  unit("Take away to 20, fast", "Think of the adding fact. 15 − 7? What plus 7 makes 15?", take(10, 20), takeStory(10, 20)),
  unit("Odd and even", "Even numbers make pairs. Odd numbers have one left over.", odd, howManyMore(18)),
  unit("Count by 5s and 10s", "By 5s, the ones go 5, 0, 5, 0. By 10s, the ones stay the same.", either(skip(5, 100), skip(10, 200)), numberLine),
  unit("Rows and columns", "An array has equal rows. Add the rows.", arrays, groups),
  unit("Add two digits, no trade", "Ones with ones. Tens with tens.", adding(false), ran(adding(false))),
  unit("Add two digits with a trade", "If the ones make 10 or more, trade 10 ones for a ten.", adding(true), ran(adding(true))),
  unit("Subtract two digits, no trade", "Take ones from ones, and tens from tens.", taking(false), left(taking(false))),
  unit("Subtract with a trade", "Not enough ones? Open up a ten.", taking(true), left(taking(true))),
  unit("Add or subtract?", "Read it twice. Is the amount growing or shrinking?", either(adding(true), taking(true)), either(ran(adding(true)), left(taking(true)))),
  unit("Jumps on a number line", "Hops show adding. Count each hop, not each mark.", numberLine, numberLine),
  unit("Add a few numbers", "Look for ones that make 10.", four, two),
  unit("Hundreds, tens and ones", "Ten tens make one hundred. 352 is 3 hundreds, 5 tens and 2 ones.", place3, (r) => { const h = int(r, 1, 8), t = int(r, 1, 9); return { ask: `${h} boxes hold 100 pencils each. ${t} packs hold 10 each. How many pencils?`, model: { t: "blocks", h, t10: t, o: 0 }, answer: num(h * 100 + t * 10), why: [`${h * 100} + ${t * 10} = ${h * 100 + t * 10}`] }; }),
  unit("Compare to 1,000", "Hundreds first. If they match, look at the tens.", compare3, howManyMore(20)),
  unit("Count by 100s", "Only the hundreds digit changes.", either(skip(100, 1000), skip(10, 400)), numberLine),
  unit("10 or 100 more or less", "Find the digit that changes, and leave the others alone.", hundred, ran(adding(false, true))),
  unit("Two-step stories", "Do the first thing that happened. Then do the next.", two, two),
  unit("Read a bar graph", "Find the end of each bar. Then look at the number.", bars(10), bars(8, 2)),
  unit("Quarters and dimes", "Quarter, 25. Dime, 10. Nickel, 5. Penny, 1. Start big.", coins([10, 25], 4), moneyStory),
  unit("Count mixed coins", "Sort them big to small, then count on.", coins([1, 5, 10, 25], 5), moneyStory),
  unit("Tell time to 5 minutes", "The long hand counts by fives. On the 3, it's 15 minutes.", clock([0, 15, 30, 45]), timeStory),
  unit("Tell time, any five", "Count by fives from 12 until you reach the long hand.", clock([5, 10, 20, 25, 35, 40, 50, 55]), timeStory),
  unit("Measure and compare", "Line up the ends. Subtract to find how much longer.", ruler, rope),
  unit("Length stories", "Draw a line for each length. It helps you see what to do.", rope, rope),
  unit("Add three digits, no trade", "Ones, then tens, then hundreds.", adding(false, true), ran(adding(false, true))),
  unit("Add three digits with a trade", "Trade 10 ones for a ten, and keep going.", adding(true, true), ran(adding(true, true))),
  unit("Subtract three digits, no trade", "Ones, then tens, then hundreds.", taking(false, true), left(taking(false, true))),
  unit("Subtract three digits with a trade", "Open a ten when you run out of ones.", taking(true, true), left(taking(true, true))),
  unit("Equal groups", "3 groups of 4 is 4 + 4 + 4. That's where times tables start.", groups, groups),
  unit("Count by 2s, 3s and 4s", "Skip counting is adding the same number again.", either(skip(2, 40), skip(3, 36), skip(4, 48)), groups),
  unit("Shapes and solids", "Flat shapes have sides and corners. Solid shapes can be held.", shapes, shapes),
  unit("Halves, thirds and fourths", "The name tells how many equal parts.", halves([2, 3, 4]), fractionStory),
  unit("Add and subtract review", "Check your work by doing the opposite.", either(adding(true), taking(true)), two),
  unit("Big number review", "Say the number out loud first. It tells you the hundreds, tens and ones.", either(place3, compare3, hundred), ran(adding(true, true))),
  unit("Money and time review", "Count on by fives for both of them.", either(coins([5, 10, 25], 5), clock([5, 15, 30, 40, 55])), either(moneyStory, timeStory)),
  unit("Everything mixed", "No hints now. Read it, pick a plan, and check it.", either(adding(true), taking(true), arrays, place3, numberLine), either(two, groups, rope)),
];
