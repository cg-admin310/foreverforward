// My First Store: who comes in, what they want, and whether they got it right.
// Money is whole dollars or whole cents, never both in one day.

import type { SkillId } from "./skills";

export const STORE = { id: "first-store", name: "My First Store", href: "/lula/little/first-store", bucket: "math", skill: "Adding prices, counting money, making change and planning ahead" } as const;

export type Kind = "food" | "fun";
export const GOODS = [
  { one: "apple", many: "apples", kind: "food" },
  { one: "banana", many: "bananas", kind: "food" },
  { one: "carrot", many: "carrots", kind: "food" },
  { one: "loaf of bread", many: "loaves of bread", kind: "food" },
  { one: "milk", many: "milks", kind: "food" },
  { one: "book", many: "books", kind: "fun" },
  { one: "ball", many: "balls", kind: "fun" },
  { one: "flower", many: "flowers", kind: "fun" },
] as const satisfies readonly { one: string; many: string; kind: Kind }[];
export const count = (n: number, g: number) => `${n} ${n === 1 ? GOODS[g].one : GOODS[g].many}`;
export const and = (list: string[]) => list.join(", ").replace(/, ([^,]*)$/, list.length > 2 ? ", and $1" : " and $1");

export type Grade = 1 | 2;
export type Coin = "dollars" | "cents";
export const PIECES: Record<Coin, number[]> = { dollars: [10, 5, 1], cents: [25, 10, 5, 1] };
export const PIECE_NAME: Record<Coin, Record<number, string>> = { dollars: { 10: "Ten dollars", 5: "Five dollars", 1: "One dollar" }, cents: { 25: "Quarter", 10: "Dime", 5: "Nickel", 1: "Penny" } };
export const cash = (n: number, c: Coin) => (c === "dollars" ? `$${n}` : n === 100 ? "$1" : `${n}¢`);
export const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

/** What a customer needs from you. `count` is counting the money they hand over. */
export type Need = "pick" | "total" | "count" | "change";
export interface Visit {
  /** [good, how many]. Empty when they only said what kind of thing. */
  want: [number, number][];
  kinds?: Kind[];
  /** All they can spend. */
  wallet?: number;
  /** What they hand over, piece by piece. */
  pay: number[];
  ask: string;
}
export interface Order {
  /** How many come in one box. */
  box: number;
  /** Most boxes the truck holds. */
  room: number;
}
export interface Day {
  id: string;
  grade: Grade;
  coin: Coin;
  needs: Need[];
  /** What's for sale today. */
  goods: number[];
  prices: number[];
  visits: Visit[];
  /** A day where the work happens before the doors open. */
  order?: Order;
}

type Rand = () => number;
const int = (r: Rand, a: number, b: number) => a + Math.floor(r() * (b - a + 1));
function some<T>(r: Rand, list: readonly T[], n: number): T[] {
  const from = [...list];
  return Array.from({ length: n }, () => from.splice(Math.min(from.length - 1, Math.floor(r() * from.length)), 1)[0]);
}
export const priceOf = (want: [number, number][], prices: number[]) => sum(want.map(([g, n]) => prices[g] * n));
const ALL = GOODS.map((_, i) => i);

/** Keeps trying until it's a good one. The last resort always works. */
function until<T>(make: () => T, good: (t: T) => boolean, last: () => T): T {
  for (let i = 0; i < 300; i++) {
    const t = make();
    if (good(t)) return t;
  }
  return last();
}
const wants = (r: Rand, kinds: number, most: number): [number, number][] => some(r, ALL, kinds).map((g) => [g, int(r, 1, most)]);
const HELLO = ["Hi there!", "Good morning!", "Hello!", "Hey, nice store!"];
const please = (want: [number, number][], i: number) => `${HELLO[i % HELLO.length]} I need ${and(want.map(([g, n]) => count(n, g)))}, please.`;
/** The next bill or coin up, handed over whole. */
const over = (total: number, coin: Coin) => (coin === "cents" ? 100 : total < 5 ? 5 : total < 10 ? 10 : 20);

/** An amount in real coins, sometimes with a big one swapped for smaller ones. */
export function purse(r: Rand, total: number, coin: Coin): number[] {
  const out: number[] = [];
  let left = total;
  for (const p of PIECES[coin])
    while (left >= p) {
      out.push(p);
      left -= p;
    }
  // One lonely quarter isn't much to count.
  if (coin === "cents" && out.length < 3 && out[0] === 25) out.splice(0, 1, 10, 10, 5);
  const dime = out.indexOf(10);
  if (dime >= 0 && r() < 0.5) out.splice(dime, 1, 5, 5);
  return out.sort((a, b) => b - a);
}

export interface Plan {
  id: string;
  grade: Grade;
  title: string;
  about: string;
  /** What Kairon says when the doors open. */
  hello: string;
  bye: string;
  make: (r: Rand) => Omit<Day, "id" | "grade">;
}
/** A day where they pick things, and `lo` to `hi` is how much each customer spends. */
const shop = (r: Rand, coin: Coin, needs: Need[], price: () => number, visits: { kinds: number; most: number; lo: number; hi: number }[]): Omit<Day, "id" | "grade"> => {
  const made = until(
    () => {
      const prices = ALL.map(price);
      const list = visits.map((v) => until(() => wants(r, v.kinds, v.most), (w) => priceOf(w, prices) >= v.lo && priceOf(w, prices) <= v.hi, () => []));
      return { prices, list };
    },
    (m) => m.list.every((w) => w.length > 0),
    () => ({ prices: ALL.map(() => Math.ceil(visits[0].lo / 2)), list: visits.map((v): [number, number][] => [[0, Math.max(1, Math.ceil(v.lo / Math.ceil(visits[0].lo / 2)))]]) })
  );
  return {
    coin,
    needs,
    goods: ALL,
    prices: made.prices,
    visits: made.list.map((want, i) => {
      const total = priceOf(want, made.prices);
      return { want, ask: please(want, i), pay: needs.includes("change") ? [over(total, coin)] : purse(r, total, coin) };
    }),
  };
};
/** A day where they read the notes and fill the truck. */
function stock(r: Rand, box: number, kinds: number, per: [number, number], room: number): Omit<Day, "id" | "grade"> {
  const goods = some(r, ALL, kinds).sort((a, b) => a - b);
  const visits = Array.from({ length: 4 }, (_, i): Visit => {
    // Everything gets asked for at least twice, so there's something to add.
    const want = [goods[i % kinds], goods[(i + 1) % kinds]].map((g): [number, number] => [g, int(r, ...per)]);
    return { want, pay: [], ask: `I'm coming for ${and(want.map(([g, n]) => count(n, g)))}.` };
  });
  const day = { coin: "dollars" as const, needs: [], goods, prices: ALL.map(() => 1), visits };
  return { ...day, order: { box, room: sum(goods.map((g) => Math.ceil(needed(day, g) / box))) + room } };
}
export const needed = (d: Pick<Day, "visits">, g: number) => sum(d.visits.flatMap((v) => v.want.filter(([x]) => x === g).map(([, n]) => n)));

export const PLANS: Plan[] = [
  { id: "open", grade: 1, title: "Opening day", about: "Read the list and count", hello: "Today's the day! Read what each customer needs, and put it on the counter.", bye: "Three happy customers, and it's only day one!", make: (r) => {
    const visits = [1, 2, 3].map((k, i): Visit => { const want = wants(r, k, i ? 3 : 5).map(([g, n]): [number, number] => [g, i ? n : Math.max(2, n)]); return { want, ask: please(want, i), pay: [] }; });
    return { coin: "dollars", needs: ["pick"], goods: ALL, prices: ALL.map(() => 1), visits };
  } },
  { id: "add", grade: 1, title: "Ring it up", about: "Add the prices", hello: "Everything has a price tag now. Add it up and tell them how much.", bye: "You added every one of those up. The register likes you.", make: (r) => shop(r, "dollars", ["pick", "total"], () => int(r, 1, 5), [{ kinds: 1, most: 3, lo: 2, hi: 9 }, { kinds: 2, most: 2, lo: 4, hi: 12 }, { kinds: 3, most: 2, lo: 8, hi: 18 }]) },
  { id: "change", grade: 1, title: "Here's your change", about: "Give back what's left", hello: "Sometimes they hand you too much money. Give back what's left over!", bye: "They got every dollar back. That's a store people trust.", make: (r) => shop(r, "dollars", ["pick", "change"], () => int(r, 1, 6), [{ kinds: 1, most: 1, lo: 2, hi: 4 }, { kinds: 2, most: 2, lo: 5, hi: 9 }, { kinds: 2, most: 3, lo: 11, hi: 18 }]) },
  { id: "stock", grade: 1, title: "Tomorrow's truck", about: "Plan ahead", hello: "Four friends left notes for tomorrow. Read them, then fill the truck so nobody goes home with nothing.", bye: "Everybody got what they came for. You planned that yesterday!", make: (r) => stock(r, 1, 3, [1, 3], 1) },
  { id: "sale", grade: 1, title: "The big sale", about: "Everything you know", hello: "It's the big sale! Find it, add it up and give the change. You've got this.", bye: "Sold! You ran the whole store by yourself.", make: (r) => shop(r, "dollars", ["pick", "total", "change"], () => int(r, 1, 6), [{ kinds: 2, most: 1, lo: 3, hi: 9 }, { kinds: 2, most: 2, lo: 6, hi: 14 }, { kinds: 3, most: 2, lo: 11, hi: 19 }]) },

  { id: "coins", grade: 2, title: "A pocketful of coins", about: "Count the coins", hello: "Everything costs less than a dollar today, so here come the coins. Count what they give you.", bye: "You counted every coin. Nobody's pockets are jingling now.", make: (r) => shop(r, "cents", ["pick", "count"], () => int(r, 2, 9) * 5 + int(r, 0, 4), [{ kinds: 1, most: 1, lo: 16, hi: 49 }, { kinds: 2, most: 1, lo: 31, hi: 79 }, { kinds: 2, most: 2, lo: 51, hi: 97 }]) },
  { id: "tens", grade: 2, title: "Bigger price tags", about: "Add tens and ones", hello: "The prices are bigger today. Add the tens first, and then the ones.", bye: "Those were big numbers, and you got every one.", make: (r) => shop(r, "cents", ["pick", "total"], () => int(r, 11, 38), [{ kinds: 2, most: 1, lo: 25, hi: 60 }, { kinds: 2, most: 1, lo: 41, hi: 80 }, { kinds: 3, most: 1, lo: 50, hi: 99 }]) },
  { id: "enough", grade: 2, title: "Just enough", about: "Stay under what they have", hello: "These customers aren't sure what to get. Help them pick something they can pay for.", bye: "Nobody spent more than they had. That's a good helper.", make: (r) => {
    const asks: Kind[][] = [["food", "food"], ["food", "fun"], ["food", "food", "fun"]];
    const ways = (kinds: Kind[], p: number[]) => combos(kinds).map((b) => sum(b.map((g) => p[g]))).sort((a, b) => a - b);
    // About a third of the ways fit, so grabbing anything probably won't.
    const purseFor = (all: number[]) => Math.ceil(all[Math.floor(all.length / 3)] / 5) * 5;
    const fair = (p: number[]) => new Set(p).size === p.length && asks.every((k) => { const all = ways(k, p); return all.filter((t) => t <= purseFor(all)).length <= all.length / 2; });
    const prices = until(() => ALL.map(() => int(r, 6, 39)), fair, () => [8, 12, 17, 21, 26, 14, 24, 33]);
    const visits = asks.map((kinds, i): Visit => {
      const wallet = purseFor(ways(kinds, prices));
      const food = kinds.filter((k) => k === "food").length;
      return { want: [], kinds, wallet, pay: [wallet], ask: `${HELLO[i]} I have ${cash(wallet, "cents")}. Can you pick me ${food === 1 ? "1 thing to eat" : `${food} different things to eat`}${kinds.includes("fun") ? " and 1 fun thing" : ""}?` };
    });
    return { coin: "cents", needs: ["pick", "total"], goods: ALL, prices, visits };
  } },
  { id: "boxes", grade: 2, title: "Boxes of five", about: "Plan ahead by fives", hello: "Four friends left notes for tomorrow, and everything comes in boxes of 5. How many boxes will it take?", bye: "Not one empty shelf all day. You planned that!", make: (r) => stock(r, 5, 4, [2, 8], 0) },
  { id: "grand", grade: 2, title: "Change from a dollar", about: "Everything you know", hello: "They'll all pay with one dollar. That's 100 cents! Count up to find the change.", bye: "Change from a dollar, every time. You could teach this!", make: (r) => shop(r, "cents", ["pick", "total", "change"], () => int(r, 1, 6) * 5 + int(r, 0, 1) * int(r, 0, 4), [{ kinds: 2, most: 1, lo: 20, hi: 55 }, { kinds: 2, most: 2, lo: 35, hi: 80 }, { kinds: 3, most: 2, lo: 50, hi: 95 }]) },
];
export const plan = (id: string) => PLANS.find((p) => p.id === id);
export const dayKey = (p: Pick<Plan, "id">) => `store:${p.id}`;
export const makeDay = (p: Plan, r: Rand = Math.random): Day => ({ id: p.id, grade: p.grade, ...p.make(r) });

/** Every different basket that has these kinds of things in it. */
export function combos(kinds: Kind[]): number[][] {
  const grow = (left: Kind[], have: number[]): number[][] => (left.length ? ALL.filter((g) => GOODS[g].kind === left[0] && !have.includes(g)).flatMap((g) => grow(left.slice(1), [...have, g])) : [[...have].sort((a, b) => a - b)]);
  return [...new Map(grow(kinds, []).map((b) => [b.join(), b])).values()];
}

/* ---------- did it go right? ---------- */

export type Miss = { why: "few" | "many" | "extra"; good: number; have: number; need: number } | { why: "kind"; kind: Kind; have: number; need: number } | { why: "twice"; good: number } | { why: "over"; by: number } | { why: "low" | "high" };
export const totalOf = (basket: number[], d: Day) => sum(basket.map((g) => d.prices[g]));

export function checkPick(v: Visit, basket: number[], d: Day): Miss | null {
  const has = (g: number) => basket.filter((x) => x === g).length;
  if (v.kinds) {
    const twice = basket.find((g) => has(g) > 1);
    if (twice !== undefined) return { why: "twice", good: twice };
    for (const kind of ["food", "fun"] as const) {
      const [have, need] = [basket.filter((g) => GOODS[g].kind === kind).length, v.kinds.filter((k) => k === kind).length];
      if (have !== need) return { why: "kind", kind, have, need };
    }
    const by = totalOf(basket, d) - v.wallet!;
    return by > 0 ? { why: "over", by } : null;
  }
  for (const [good, need] of v.want) {
    const have = has(good);
    if (have !== need) return { why: have < need ? "few" : "many", good, have, need };
  }
  const extra = basket.find((g) => !v.want.some(([x]) => x === g));
  return extra === undefined ? null : { why: "extra", good: extra, have: has(extra), need: 0 };
}
export const checkNumber = (said: number, right: number): Miss | null => (said === right ? null : { why: said < right ? "low" : "high" });
/** What the answer is, for each thing they need. */
export const answer = (need: Need, v: Visit, basket: number[], d: Day) => (need === "change" ? sum(v.pay) - totalOf(basket, d) : need === "count" ? sum(v.pay) : totalOf(basket, d));

/** What the customer or Kairon says. The second time there's more help, but never the answer. */
export function told(need: Need, m: Miss, v: Visit, basket: number[], d: Day, again: boolean): string {
  const total = totalOf(basket, d);
  const c = (n: number) => cash(n, d.coin);
  switch (m.why) {
    case "few":
      return `I asked for ${count(m.need, m.good)}. ${m.have ? `I see ${m.have}.` : "I don't see any yet."}` + (again ? " Touch each one and count out loud." : "");
    case "many":
      return `I asked for ${count(m.need, m.good)}. I see ${m.have}!` + (again ? " Touch each one and count out loud." : "");
    case "extra":
      return `Oh, I didn't ask for ${GOODS[m.good].kind === "food" && m.good === 4 ? "milk" : GOODS[m.good].many}.` + (again ? " Check my list one more time?" : "");
    case "kind":
      return `I'd like ${m.need} ${m.kind === "food" ? (m.need === 1 ? "thing to eat" : "things to eat") : m.need === 1 ? "fun thing" : "fun things"}. I see ${m.have}.`;
    case "twice":
      return `Two of the same? I'd like different things, please.`;
    case "over":
      return `That's more than I have! I only have ${c(v.wallet!)}.` + (again ? ` It's ${c(m.by)} too much. What could we trade for something smaller?` : " What could we trade?");
  }
  const small = m.why === "low";
  if (need === "total") return `Hmm, that's ${small ? "not quite enough" : "too much"}.` + (again ? (total > 20 ? " Add up all the tens, then add the ones." : " Use the dots. Count every one.") : " Check the price tags and add again.");
  if (need === "count") return `Hmm, I count ${small ? "more" : "less"} than that.` + (again ? " Start with the biggest coins. Then keep counting on." : " Try again, biggest coins first.");
  return `That's ${small ? "not all of my change" : "too much change. You keep some"}.` + (again ? ` Start at ${c(total)} and count up until you get to ${c(sum(v.pay))}.` : ` I gave you ${c(sum(v.pay))}, and it costs ${c(total)}.`);
}

/* ---------- the truck ---------- */

/** Boxes of each thing, in the same order as `goods`. */
export type Boxes = number[];
export interface Turn {
  /** What was on the shelves when they walked in. */
  shelf: number[];
  /** What wasn't there for them. */
  short?: { good: number; have: number; need: number };
}
/** Opens the doors and lets everybody shop, until somebody can't get what they came for. */
export function runDay(d: Day, boxes: Boxes): Turn[] {
  const shelf = boxes.map((b) => b * d.order!.box);
  const out: Turn[] = [];
  for (const v of d.visits) {
    const now = [...shelf];
    for (const [good, need] of v.want) {
      const i = d.goods.indexOf(good);
      if (shelf[i] < need) return [...out, { shelf: now, short: { good, have: shelf[i], need } }];
      shelf[i] -= need;
    }
    out.push({ shelf: now });
  }
  return out;
}
export const ranOut = ({ good, have, need }: NonNullable<Turn["short"]>, d: Day, again: boolean) =>
  `I came for ${count(need, good)}, but ${have ? `there ${have === 1 ? "is" : "are"} only ${have} left` : "the shelf is empty"}.` + (again ? ` Go back to the notes and add up all the ${GOODS[good].many}.${d.order!.box > 1 ? " Then count by fives until you have enough." : ""}` : " Maybe the truck needs more?");

/* ---------- what they learned ---------- */

const SKILL: Record<Need, SkillId> = { pick: "list", total: "add", count: "coins", change: "change" };
/** `misses` is every need that went wrong at least once, over the whole day. */
export function learned(d: Day, misses: Need[], runs: number): [SkillId, boolean][] {
  if (d.order) return [["plan", runs === 1], ...(runs > 1 ? [["fix", runs === 2] as [SkillId, boolean]] : [])];
  return d.needs.map((n): [SkillId, boolean] => [n === "pick" && d.visits[0].kinds ? "afford" : SKILL[n], !misses.includes(n)]);
}

/* ---------- the store itself ---------- */

export const PAINTS = [["Red", "#e5543f"], ["Gold", "#ffb92e"], ["Green", "#2fb59b"], ["Blue", "#3f7fe0"], ["Purple", "#8a63d6"]] as const;
export const FIRST = ["Sunny", "Rocket", "Lucky", "Cosmic", "Happy", "Golden"] as const;
export const LAST = ["Market", "Corner", "Shop", "Stand"] as const;
export interface Shop { paint: number; a: number; b: number }
export const NEW_SHOP: Shop = { paint: 0, a: 1, b: 0 };
export const shopName = (s: Shop) => `${FIRST[s.a]} ${LAST[s.b]}`;
export const packShop = (s: Shop) => `${s.paint}-${s.a}-${s.b}`;
export function openShop(v: unknown): Shop | null {
  if (typeof v !== "string" || !/^\d-\d-\d$/.test(v)) return null;
  const [paint, a, b] = v.split("-").map(Number);
  return paint < PAINTS.length && a < FIRST.length && b < LAST.length ? { paint, a, b } : null;
}
export const cleanShop = (v: unknown) => (openShop(v) ? (v as string) : "");
/** One new thing for each day they finish. */
export const EXTRAS = ["a plant by the door", "lights on a string", "a clock on the wall", "a radio", "a fish tank"] as const;
export const daysDone = (keys: string[]) => PLANS.filter((p) => keys.includes(dayKey(p))).length;
