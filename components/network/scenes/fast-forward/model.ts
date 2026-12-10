// "Fast Forward": set one or two choices, guess what happens, then move time
// forward and watch two lines grow apart. Each setting is one course's
// situation (a payday move, a debt list, a fee, days missed) with its own
// choices, a guess, and three decisions. The numbers are all worked out in
// math.ts from the setting's inputs; nothing is typed in by hand.
//
// Every person, price and plan here is made up and says so. Rates and rules
// that are real come from the course text (sources in the catalog's
// Sources.md); every other rate is labelled a sample. Growth is always an
// example, never a promise. Nothing a learner picks is sent anywhere.

import {
  firstStep,
  loanInterestByYear,
  money,
  moneyShort,
  monthsAsYears,
  payoff,
  putIn,
  rapPlan,
  roughly,
  saveSeries,
  tieredPlan,
  yearlyGrowth,
  type Debt,
} from "./math";

export type Choices = Record<string, string>;
export type ValueKind = "money" | "days" | "percent";

export interface Axis {
  steps: number;
  /** The points the year (or week) buttons jump to. */
  stops: number[];
  /** "Year 5", "Age 20", "Week 6". */
  name: (s: number) => string;
  /** Short label under the chart: "Yr 5", "Wk 6". */
  tick: (s: number) => string;
}

export interface Series {
  id: string;
  label: string;
  /** One value per step, index 0 = now. */
  values: number[];
  /** The step it reached its goal, was paid off or crossed the line, if it did. */
  reached?: number | null;
  /** What reaching means, in a word or two: "Paid off", "Ready", "Crosses 18 days". */
  reachedLabel?: string;
  /** Totals that don't change with time: "Total paid: $4,438". */
  facts?: string[];
}

export interface Model {
  axis: Axis;
  kind: ValueKind;
  /** What the chart's up-down axis measures: "Saved", "Still owed". */
  measure: string;
  series: Series[];
  /** Flat lines to reach (or stay under). */
  goals?: { value: number; label: string }[];
  /** Things that happen on a date: "Old collection comes off". */
  markers?: { step: number; label: string }[];
  /** What's made up, what's a sample rate, what's real. Shown with the chart. */
  notes: string[];
}

export interface Control {
  id: string;
  label: string;
  options: { id: string; label: string }[];
  initial: string;
  /** Only shown when this returns true (a choice that only matters in one mode). */
  show?: (c: Choices) => boolean;
}

export interface PickOption {
  id: string;
  label: string;
  right: boolean;
  /** Why it's right, or why it isn't, in one sentence. */
  why: string;
}

export interface Decision {
  id: string;
  /** The checklist line. */
  label: string;
  /** The question on the stage. */
  ask: string;
  /** Choices the question is about ("Switch to Home first"). Options are worked out with these. */
  needs?: Choices;
  /** What to set, in a short line, when `needs` isn't met. */
  needsLabel?: string;
  /** How far to move time before answering. "end" = the last step. */
  needStep?: number | "end" | ((c: Choices) => number);
  /** A pick: one option is right. */
  options?: (c: Choices) => PickOption[];
  /** A target: set the choices, then lock them in. */
  check?: (c: Choices) => { ok: boolean; why: string };
  /** What the learner did, in second person, past tense, with the real values. */
  proof: (c: Choices) => string;
  /** "Show me": where to look, without giving the answer away. */
  hint: string;
}

export interface PredictSpec {
  question: string;
  options: { id: string; label: string }[];
  /** The choices the guess is about; the guess shows only while they're set. */
  needs?: Choices;
  /** The step that shows the answer. */
  at: number | "end";
  answer: (c: Choices) => string;
  explain: (c: Choices) => string;
}

export interface FFSetting {
  id: string;
  title: string;
  /** The made-up situation, under 40 words. */
  intro: string;
  /** What to do, in one line. */
  how: string;
  controls: Control[];
  model: (c: Choices) => Model;
  predict: PredictSpec;
  tasks: [Decision, Decision, Decision];
  why: string;
  takeaway: string;
  share: { headline: string; detail: string };
  /** What to do with your own numbers, shown when the list is done. */
  yours: string;
  /** Ages 8 to 12: shorter words on the stage. */
  kid?: boolean;
}

const EXAMPLE = "An example, not a promise. Real rates go up and down.";

/* Axes ----------------------------------------------------------------- */

function years(n: number, stops: number[]): Axis {
  return {
    steps: n,
    stops,
    name: (s) => (s === 0 ? "Today" : `Year ${s}`),
    tick: (s) => (s === 0 ? "Now" : `Yr ${s}`),
  };
}

function ages(from: number, n: number, stops: number[]): Axis {
  return { steps: n, stops, name: (s) => `Age ${from + s}`, tick: (s) => `${from + s}` };
}

function monthsAxis(n: number, stops: number[]): Axis {
  return {
    steps: n,
    stops,
    name: (s) => (s === 0 ? "Today" : `Month ${s} (${monthsAsYears(s)})`),
    tick: (s) => (s === 0 ? "Now" : s % 12 === 0 ? `Yr ${s / 12}` : `Mo ${s}`),
  };
}

function weeksAxis(n: number, stops: number[]): Axis {
  return { steps: n, stops, name: (s) => (s === 0 ? "Start" : `Week ${s}`), tick: (s) => (s === 0 ? "0" : `Wk ${s}`) };
}

/** The smallest option of one control that passes, with the other choices as set. */
function smallest(control: Control, base: Choices, pass: (c: Choices) => boolean): string | null {
  const sorted = [...control.options].sort((a, b) => Number(a.id) - Number(b.id));
  return sorted.find((o) => pass({ ...base, [control.id]: o.id }))?.id ?? null;
}

const n = (c: Choices, id: string) => Number(c[id]);

/* 1. Money Forward, session 2: $10 or $25 a paycheck, and when you start --- */

const PAY_RATE = 0.03;
const paycheck = (amount: number, start: number, steps: number, rate = PAY_RATE, stop?: number) =>
  saveSeries({ steps, perStep: 26, deposit: amount, rate, periodsPerYear: 26, startStep: start, stopStep: stop });

const START_LABEL: Record<string, string> = { "0": "from now", "1": "starting in 1 year", "3": "starting in 3 years" };
const PAY_AMOUNT: Control = {
  id: "amount",
  label: "How much moves each payday",
  options: [
    { id: "5", label: "$5" },
    { id: "10", label: "$10" },
    { id: "25", label: "$25" },
  ],
  initial: "25",
};

const MF_PAYCHECK: FFSetting = {
  id: "money-forward-paycheck",
  title: "Fast Forward: your payday move",
  intro:
    "Sam, a made-up dad, is paid every two weeks. He can move $5, $10 or $25 into savings the day after payday. He can start now, or wait until money is less tight.",
  how: "Set the amount and when Sam starts. Guess, then move through the years.",
  controls: [
    PAY_AMOUNT,
    {
      id: "start",
      label: "When Sam starts",
      options: [
        { id: "0", label: "Now" },
        { id: "1", label: "In 1 year" },
        { id: "3", label: "In 3 years" },
      ],
      initial: "0",
    },
  ],
  model: (c) => {
    const amt = n(c, "amount");
    const start = n(c, "start");
    const plan = (a: number, s: number) => [
      `Put in: ${money(putIn({ steps: 10, perStep: 26, deposit: a, startStep: s }))}`,
    ];
    return {
      axis: years(10, [1, 5, 10]),
      kind: "money",
      measure: "Saved",
      series: [
        { id: "base", label: "$10 a paycheck, from now", values: paycheck(10, 0, 10), facts: plan(10, 0) },
        { id: "you", label: `$${amt} a paycheck, ${START_LABEL[c.start]}`, values: paycheck(amt, start, 10), facts: plan(amt, start) },
      ],
      notes: [
        "Sam and his pay are made up. 26 paydays a year.",
        `Sample rate: 3 percent a year in savings. ${EXAMPLE}`,
      ],
    };
  },
  predict: {
    question: "Moving $25 each payday from now: about how much is there by year 10?",
    options: [
      { id: "low", label: "Under $5,000" },
      { id: "mid", label: "$5,000 to $10,000" },
      { id: "high", label: "Over $10,000" },
    ],
    at: 10,
    answer: () => {
      const v = paycheck(25, 0, 10)[10];
      return v < 5000 ? "low" : v <= 10_000 ? "mid" : "high";
    },
    explain: () =>
      `$25 times 26 paydays times 10 years is $6,500 put in. At the sample rate it grows to about ${roughly(paycheck(25, 0, 10)[10])}.`,
  },
  tasks: [
    {
      id: "gap",
      label: "Work out what $15 more a paycheck adds up to",
      ask: "Both started now: at year 10, how far ahead is $25 a paycheck of $10?",
      needStep: 10,
      options: () => {
        const gap = paycheck(25, 0, 10)[10] - paycheck(10, 0, 10)[10];
        return [
          { id: "one-year", label: "About $390: $15 more for a year", right: false, why: "That's one year. The $15 comes every payday for 10 years." },
          { id: "right", label: `About ${roughly(gap)}: $15 more, 260 times, plus what it earned`, right: true, why: `260 paydays of $15 is $3,900, and growth adds the rest.` },
          { id: "fifteen", label: "About $15: it's only $15 a payday", right: false, why: "The $15 doesn't happen once. It happens 26 times a year." },
        ];
      },
      proof: () =>
        `You worked out that $15 more a payday adds about ${roughly(paycheck(25, 0, 10)[10] - paycheck(10, 0, 10)[10])} in 10 years.`,
      hint: "Set $25 from now, move to year 10, and compare the two lines.",
    },
    {
      id: "target",
      label: "Set the plan that has $1,500 by year 3, for the least",
      ask: "Sam wants $1,500 by year 3, moving as little as he can each payday. Set his plan, then lock it in.",
      check: (c) => {
        const v = paycheck(n(c, "amount"), n(c, "start"), 10)[3];
        const best = { amount: "25", start: "0" };
        if (v < 1500) return { ok: false, why: `That plan has ${money(v)} by year 3, short of $1,500.` };
        if (c.amount !== best.amount || c.start !== best.start)
          return { ok: false, why: "That reaches it, but a smaller amount or a later start might too. Try again." };
        return { ok: true, why: `$25 from now has ${money(v)} by year 3. $10 has only ${money(paycheck(10, 0, 10)[3])}, and waiting a year leaves ${money(paycheck(25, 1, 10)[3])}.` };
      },
      proof: () =>
        `You set $25 a payday from now: ${money(paycheck(25, 0, 10)[3])} by year 3, where waiting a year left ${money(paycheck(25, 1, 10)[3])}.`,
      hint: "Try each amount from now, then try waiting. Watch year 3.",
    },
    {
      id: "which",
      label: "Say which adds more here: a year sooner or $15 more",
      ask: "Over 10 years in this example, which adds more: starting $10 a year sooner, or $15 more each payday?",
      needStep: 10,
      options: () => {
        const sooner = paycheck(10, 0, 10)[10] - paycheck(10, 1, 10)[10];
        const more = paycheck(25, 0, 10)[10] - paycheck(10, 0, 10)[10];
        const nums = `A year sooner adds about ${roughly(sooner)}; $15 more adds about ${roughly(more)}.`;
        return [
          { id: "sooner", label: "A year sooner: time does the work", right: false, why: `Not at a savings rate over 10 years. ${nums}` },
          { id: "same", label: "They come out about the same", right: false, why: nums },
          { id: "more", label: `$15 more: about ${roughly(more)}, against ${roughly(sooner)}`, right: true, why: `${nums} At a low rate, what you move matters most.` },
        ];
      },
      proof: () =>
        `You found that $15 more a payday (about ${roughly(paycheck(25, 0, 10)[10] - paycheck(10, 0, 10)[10])}) beats a year's head start (about ${roughly(paycheck(10, 0, 10)[10] - paycheck(10, 1, 10)[10])}) at a savings rate.`,
      hint: "Compare $10 now with $10 in 1 year at year 10. Then $25 now.",
    },
  ],
  why: "The money you never see is the money you keep.",
  takeaway: "Set a transfer for the day after payday. Any amount counts; you can raise it later.",
  share: { headline: "On autopilot", detail: "Worked out what a payday move adds up to" },
  yours:
    "Your turn: pick an amount small enough for a short week. Set it for the day after pay lands, with overdraft off. Raise it later.",
};

/* 2. Money Forward, session 4: a debt list paid three ways --------------- */

const DEBTS: Debt[] = [
  { name: "Store card", balance: 800, rate: 0.26, min: 30 },
  { name: "Credit card", balance: 2500, rate: 0.22, min: 65 },
  { name: "Car repair loan", balance: 400, rate: 0.12, min: 25 },
];
const EXTRA: Control = {
  id: "extra",
  label: "Extra each month, on top of the minimums",
  options: [
    { id: "50", label: "$50" },
    { id: "100", label: "$100" },
    { id: "150", label: "$150" },
  ],
  initial: "100",
};
const ways = (extra: number) => ({
  none: payoff(DEBTS, extra, "none", 72),
  rate: payoff(DEBTS, extra, "rate", 72),
  balance: payoff(DEBTS, extra, "balance", 72),
});
const debtFacts = (r: ReturnType<typeof payoff>) => [
  `Debt-free: ${r.doneMonth ? `month ${r.doneMonth}` : "not in 6 years"}`,
  `Interest paid: ${money(r.interest)}`,
  `Total paid: ${money(r.totalPaid)}`,
];

const MF_PAYOFF: FFSetting = {
  id: "money-forward-payoff",
  title: "Fast Forward: the payoff order",
  intro:
    "Three made-up debts: a store card ($800 at 26 percent), a credit card ($2,500 at 22 percent) and a car repair loan ($400 at 12 percent). Minimums: $30, $65 and $25 a month.",
  how: "Set the extra. Guess which way finishes first, then move through the months.",
  controls: [EXTRA],
  model: (c) => {
    const w = ways(n(c, "extra"));
    return {
      axis: monthsAxis(72, [12, 24, 36, 48, 72]),
      kind: "money",
      measure: "Still owed",
      series: [
        { id: "none", label: "Minimums only", values: w.none.owed, reached: w.none.doneMonth, reachedLabel: "Debt-free", facts: debtFacts(w.none) },
        { id: "rate", label: "Highest rate first", values: w.rate.owed, reached: w.rate.doneMonth, reachedLabel: "Debt-free", facts: debtFacts(w.rate) },
        { id: "balance", label: "Smallest balance first", values: w.balance.owed, reached: w.balance.doneMonth, reachedLabel: "Debt-free", facts: debtFacts(w.balance) },
      ],
      notes: [
        "The debts, rates and minimums are made up. Minimums stay the same each month here, to keep it simple.",
        "When a debt is paid off, its minimum goes to the next one in the order.",
      ],
    };
  },
  predict: {
    question: "With $100 extra a month: which way is debt-free first?",
    options: [
      { id: "rate", label: "Highest rate first" },
      { id: "balance", label: "Smallest balance first" },
      { id: "same", label: "Same month" },
    ],
    needs: { extra: "100" },
    at: "end",
    answer: () => {
      const w = ways(100);
      const a = w.rate.doneMonth ?? 999;
      const b = w.balance.doneMonth ?? 999;
      return a === b ? "same" : a < b ? "rate" : "balance";
    },
    explain: () => {
      const w = ways(100);
      const when =
        w.rate.doneMonth === w.balance.doneMonth
          ? `Both finish in month ${w.rate.doneMonth}.`
          : `Highest rate first: month ${w.rate.doneMonth}. Smallest balance first: month ${w.balance.doneMonth}.`;
      return `${when} Highest rate first pays ${money(w.balance.interest - w.rate.interest)} less interest on the way.`;
    },
  },
  tasks: [
    {
      id: "cheapest",
      label: "Pick the order that costs least, and say why",
      ask: "Which way costs the least in all, and why?",
      needStep: "end",
      options: (c) => {
        const w = ways(n(c, "extra"));
        const diff = w.balance.interest - w.rate.interest;
        return [
          { id: "balance", label: "Smallest balance first: fewer accounts means less interest", right: false, why: `It paid ${money(w.balance.interest)} in interest, ${money(diff)} more. Interest follows the rate, not how many accounts you have.` },
          { id: "rate", label: "Highest rate first: each extra dollar stops the costliest interest", right: true, why: `It paid ${money(w.rate.interest)} in interest, the least of the three.` },
          { id: "none", label: "Minimums only: smaller payments cost less", right: false, why: `Minimums only paid ${money(w.none.interest)} in interest and took until month ${w.none.doneMonth}.` },
        ];
      },
      proof: (c) => {
        const w = ways(n(c, "extra"));
        return `You picked highest rate first: ${money(w.rate.interest)} in interest, against ${money(w.none.interest)} paying minimums only.`;
      },
      hint: "Move to the end, then read the interest paid under each line.",
    },
    {
      id: "stick",
      label: "Say when smallest balance first still makes sense",
      ask: "Smallest balance first costs a little more here. When is it still a good pick?",
      needStep: "end",
      options: (c) => {
        const w = ways(n(c, "extra"));
        const diff = money(w.balance.interest - w.rate.interest);
        return [
          { id: "cheaper", label: "When it's cheaper: it usually costs less", right: false, why: `Here it cost ${diff} more. Highest rate first costs the least; that's arithmetic.` },
          { id: "keep", label: "When paying off a whole account keeps you going", right: true, why: `Paying off whole accounts keeps many people paying. The plan you stick with beats the one you quit, even at ${diff} more.` },
          { id: "never", label: "Never: always take the cheapest", right: false, why: "The cheapest plan only works if you keep at it. Small wins keep some people going." },
        ];
      },
      proof: (c) => {
        const w = ways(n(c, "extra"));
        return `You weighed it: smallest balance first cost ${money(w.balance.interest - w.rate.interest)} more here, and can still be right if quick wins keep you going.`;
      },
      hint: "Look at the car repair loan: which order pays it off first?",
    },
    {
      id: "two-years",
      label: "Set the least extra that's debt-free within 2 years",
      ask: "Highest rate first. Set the smallest extra that's debt-free by month 24, then lock it in.",
      check: (c) => {
        const best = smallest(EXTRA, c, (x) => (ways(n(x, "extra")).rate.doneMonth ?? 999) <= 24);
        const done = ways(n(c, "extra")).rate.doneMonth;
        if ((done ?? 999) > 24) return { ok: false, why: `With $${c.extra} extra, highest rate first is debt-free in month ${done}, after month 24.` };
        if (c.extra !== best) return { ok: false, why: `That works, in month ${done}. A smaller extra also makes it by month 24.` };
        return { ok: true, why: `$${c.extra} extra is debt-free in month ${done}. Less than that misses month 24.` };
      },
      proof: (c) => `You set $${c.extra} extra a month: debt-free in month ${ways(n(c, "extra")).rate.doneMonth}, inside two years.`,
      hint: "Try each extra and watch where the highest-rate line hits zero.",
    },
  ],
  why: "Every debt has a price. Find out which one costs you most.",
  takeaway: "List your debts by rate. Put any extra on one, and set it as automatic.",
  share: { headline: "Payoff order set", detail: "Compared three ways to pay a debt list" },
  yours:
    "On your own list: write each debt's rate and balance. Pick the order you'll stick with, and put the extra on one debt at a time.",
};

/* 3. Money Forward, session 6: your payday move over 10 and 20 years ------- */

const GROWTH: Control = {
  id: "growth",
  label: "Where it grows",
  options: [
    { id: "3", label: "Savings, sample 3%" },
    { id: "7", label: "Long-term, sample 7%" },
  ],
  initial: "3",
};

const MF_LONG: FFSetting = {
  id: "money-forward-long-run",
  title: "Fast Forward: keep it going",
  intro:
    "Your made-up payday move, 26 paydays a year. One line keeps it going for 20 years. The other stops after 5 and leaves the money in to grow.",
  how: "Set the amount and where it grows. Guess, then move through the years.",
  controls: [
    { ...PAY_AMOUNT, options: [{ id: "10", label: "$10" }, { id: "25", label: "$25" }, { id: "50", label: "$50" }] },
    GROWTH,
  ],
  model: (c) => {
    const amt = n(c, "amount");
    const rate = n(c, "growth") / 100;
    const kept = paycheck(amt, 0, 20, rate);
    const stopped = paycheck(amt, 0, 20, rate, 5);
    return {
      axis: years(20, [5, 10, 20]),
      kind: "money",
      measure: "Saved",
      series: [
        { id: "kept", label: `$${amt} a payday, kept up`, values: kept, facts: [`Put in: ${money(amt * 26 * 20)}`] },
        { id: "stopped", label: `$${amt} a payday, stopped after 5 years`, values: stopped, facts: [`Put in: ${money(amt * 26 * 5)}`] },
      ],
      notes: [
        "The amounts are examples.",
        rate === 0.07
          ? "Sample 7 percent: the rate the Department of Labor uses in its own example. Long-term accounts can fall too. An example, not a promise."
          : `Sample 3 percent in savings. ${EXAMPLE}`,
      ],
    };
  },
  predict: {
    question: "Stopping after 5 years: at year 20, how does it compare with keeping it up?",
    options: [
      { id: "third", label: "Less than half" },
      { id: "half", label: "About half" },
      { id: "same", label: "About the same" },
    ],
    at: 20,
    answer: (c) => {
      const amt = n(c, "amount");
      const rate = n(c, "growth") / 100;
      const r = paycheck(amt, 0, 20, rate, 5)[20] / paycheck(amt, 0, 20, rate)[20];
      return r < 0.45 ? "third" : r < 0.6 ? "half" : "same";
    },
    explain: (c) => {
      const amt = n(c, "amount");
      const rate = n(c, "growth") / 100;
      return `Kept up: about ${roughly(paycheck(amt, 0, 20, rate)[20])}. Stopped: about ${roughly(paycheck(amt, 0, 20, rate, 5)[20])}. The early money keeps growing, but the new money never comes.`;
    },
  },
  tasks: [
    {
      id: "gap",
      label: "Say what the gap at year 20 is made of",
      ask: "At year 20, what is the gap between the two lines?",
      needStep: 20,
      options: (c) => {
        const amt = n(c, "amount");
        const rate = n(c, "growth") / 100;
        const gap = paycheck(amt, 0, 20, rate)[20] - paycheck(amt, 0, 20, rate, 5)[20];
        const put = amt * 26 * 15;
        return [
          { id: "right", label: `About ${roughly(gap)}: 15 more years of moves, plus what they earned`, right: true, why: `${money(put)} more put in, and about ${roughly(gap - put)} of growth on it.` },
          { id: "put", label: `${money(put)}: just the money put in`, right: false, why: `That's what went in. Growth on it adds about ${roughly(gap - put)} more.` },
          { id: "none", label: "Not much: the early money keeps growing", right: false, why: `The early money grows, but the gap is still about ${roughly(gap)}.` },
        ];
      },
      proof: (c) => {
        const amt = n(c, "amount");
        const rate = n(c, "growth") / 100;
        return `You read the gap at year 20: about ${roughly(paycheck(amt, 0, 20, rate)[20] - paycheck(amt, 0, 20, rate, 5)[20])} from 15 more years of a $${amt} move.`;
      },
      hint: "Move to year 20, then read both lines.",
    },
    {
      id: "target",
      label: "Set the least a payday that could reach $25,000 in 20 years",
      ask: "Set the least a payday, and where it grows, that could reach $25,000 by year 20 if kept up. Then lock it in.",
      check: (c) => {
        const v = paycheck(n(c, "amount"), 0, 20, n(c, "growth") / 100)[20];
        if (v < 25_000) return { ok: false, why: `That reaches about ${roughly(v)} by year 20, short of $25,000.` };
        if (c.amount !== "25" || c.growth !== "7")
          return { ok: false, why: `That reaches about ${roughly(v)}. A smaller amount could get there too.` };
        return { ok: true, why: `$25 a payday at the sample 7 percent reaches about ${roughly(v)}. At 3 percent, only about ${roughly(paycheck(25, 0, 20, 0.03)[20])}.` };
      },
      proof: () =>
        `You found $25 a payday could reach about ${roughly(paycheck(25, 0, 20, 0.07)[20])} in 20 years at a sample 7 percent, against about ${roughly(paycheck(25, 0, 20, 0.03)[20])} in savings.`,
      hint: "Try $25 in each place, and watch year 20.",
    },
    {
      id: "keep",
      label: "Say what keeps a payday move going",
      ask: "What keeps a payday move going for 20 years?",
      options: () => [
        { id: "remember", label: "Remembering to move it each payday", right: false, why: "Automatic beats effort. When saving happens by default, most people keep it going." },
        { id: "big", label: "Starting big, then cutting back", right: false, why: "Start small enough that a short week still covers it. You can raise it later." },
        { id: "auto", label: "Automatic, the day after payday, small enough for a short week", right: true, why: "It happens without you, and a slow week doesn't stop it." },
      ],
      proof: () => "You chose automatic, the day after payday, and small enough for a short week.",
      hint: "Think of the week when money is tightest.",
    },
  ],
  why: "Time does the work if the move keeps going.",
  takeaway: "Check your payday move happened this payday. If it did, leave it alone.",
  share: { headline: "Kept up", detail: "Saw what 20 years of a payday move adds up to" },
  yours: "Your move: check it ran this payday. Write the day you'll raise it by $5.",
};

/* 4. Credit Comeback, session 5: what a score costs (dated) --------------- */

const SCORE = {
  car: { principal: 25_000, years: 5, good: 0.0881, low: 0.191, goodLabel: "Prime rate, 8.81%", lowLabel: "Subprime rate, 19.10%" },
  home: { principal: 360_000, years: 30, good: 0.05875, low: 0.06125, goodLabel: "700 score, 5.875%", lowLabel: "625 score, 6.125%" },
};
const scoreLoans = (which: "car" | "home") => {
  const s = SCORE[which];
  return { s, a: loanInterestByYear(s.principal, s.good, s.years), b: loanInterestByYear(s.principal, s.low, s.years) };
};

const CC_SCORE: FFSetting = {
  id: "credit-comeback-score-cost",
  title: "Fast Forward: what a score costs",
  intro:
    "The same loan at two rates. A made-up $25,000 used car over 5 years, or a $360,000 home loan over 30. The rates are real averages; they change often.",
  how: "Pick the loan. Guess the gap, then move through the years.",
  controls: [
    {
      id: "loan",
      label: "The loan",
      options: [
        { id: "car", label: "Car, $25,000" },
        { id: "home", label: "Home, $360,000" },
      ],
      initial: "car",
    },
  ],
  model: (c) => {
    const which = c.loan === "home" ? "home" : "car";
    const { s, a, b } = scoreLoans(which);
    const facts = (p: number, i: number) => [`Payment: ${money(p)} a month`, `Interest in all: ${money(i)}`];
    return {
      axis: which === "car" ? years(5, [1, 2, 3, 4, 5]) : years(30, [5, 10, 20, 30]),
      kind: "money",
      measure: "Interest paid so far",
      series: [
        { id: "good", label: s.goodLabel, values: a.interest, facts: facts(a.payment, a.interest[s.years]) },
        { id: "low", label: s.lowLabel, values: b.interest, facts: facts(b.payment, b.interest[s.years]) },
      ],
      notes:
        which === "car"
          ? ["Car rates: average used-car loan rates in mid-2026, for prime and subprime borrowers. Dated: checked again before each class.", "The $25,000 car is made up."]
          : ["Home rates: best offers in a federal rate tool, April 2025 data, on $360,000. Dated: checked again before each class."],
    };
  },
  predict: {
    question: "On the car: how much more interest does the lower score pay over 5 years?",
    options: [
      { id: "1k", label: "About $1,000" },
      { id: "4k", label: "About $4,000" },
      { id: "8k", label: "About $8,000" },
    ],
    needs: { loan: "car" },
    at: 5,
    answer: () => {
      const { a, b } = scoreLoans("car");
      const d = b.interest[5] - a.interest[5];
      return d < 2500 ? "1k" : d < 6000 ? "4k" : "8k";
    },
    explain: () => {
      const { a, b } = scoreLoans("car");
      return `About ${money(a.payment)} against ${money(b.payment)} a month: ${roughly(a.interest[5])} against ${roughly(b.interest[5])} in interest.`;
    },
  },
  tasks: [
    {
      id: "car",
      label: "Work out what the lower score costs on the car",
      ask: "On the car, how much more a month does the subprime rate cost?",
      needs: { loan: "car" },
      needsLabel: "Pick the car first.",
      needStep: 5,
      options: () => {
        const { a, b } = scoreLoans("car");
        const d = b.payment - a.payment;
        return [
          { id: "ten", label: "About $10 a month: the rates are 10 points apart", right: false, why: `Ten points of rate on $25,000 is about ${money(d)} a month.` },
          { id: "whole", label: `About ${money(b.payment)} a month`, right: false, why: "That's the whole payment. The difference is the part the lower score adds." },
          { id: "right", label: `About ${money(d)} a month, ${roughly(b.interest[5] - a.interest[5])} over 5 years`, right: true, why: `${money(a.payment)} against ${money(b.payment)} a month, for 60 months.` },
        ];
      },
      proof: () => {
        const { a, b } = scoreLoans("car");
        return `You worked out the lower score costs about ${money(b.payment - a.payment)} a month on the car, ${roughly(b.interest[5] - a.interest[5])} over 5 years.`;
      },
      hint: "Read the payment under each line.",
    },
    {
      id: "home",
      label: "Work out what a quarter point costs on a home",
      ask: "A quarter point on a home loan sounds small. What is it over 30 years?",
      needs: { loan: "home" },
      needsLabel: "Switch to the home loan first.",
      needStep: 30,
      options: () => {
        const { a, b } = scoreLoans("home");
        const d = b.payment - a.payment;
        return [
          { id: "right", label: `About ${money(d)} a month, ${roughly(b.interest[30] - a.interest[30])} in all`, right: true, why: `A small rate gap on a big loan, paid for 360 months.` },
          { id: "nothing", label: "Almost nothing: a quarter of one percent", right: false, why: `It's about ${money(d)} a month, for 360 months.` },
          { id: "once", label: "About $900, once", right: false, why: `A quarter point of $360,000 is $900. On the rate, it's about ${money(d)} every month for 30 years.` },
        ];
      },
      proof: () => {
        const { a, b } = scoreLoans("home");
        return `You worked out a quarter point costs about ${money(b.payment - a.payment)} a month on the home loan, ${roughly(b.interest[30] - a.interest[30])} over 30 years.`;
      },
      hint: "Switch to Home and move to year 30.",
    },
    {
      id: "habit",
      label: "Pick the habit that moves a score most",
      ask: "Which move this week does the most for the score?",
      options: () => [
        { id: "apply", label: "Apply for a few new cards to raise my limits", right: false, why: "Many applications at once can look like trouble." },
        { id: "autopay", label: "Autopay the minimum on every bill that reports", right: true, why: "Paying on time is about 35 percent of a FICO score. Autopay makes it automatic." },
        { id: "check", label: "Stop checking my own report", right: false, why: "Checking your own report never lowers your score." },
      ],
      proof: () => "You chose autopay on every bill that reports: payment history is about 35 percent of a FICO score.",
      hint: "Which of these does the score count most?",
    },
  ],
  why: "A lower score can cost thousands on the same car.",
  takeaway: "Set autopay for the minimum on every bill that reports, and a balance alert on each card.",
  share: { headline: "Score math", detail: "Worked out what a lower score costs on a car and a home" },
  yours: "On your own: before a car or home loan, check your score, and ask each lender for the rate in writing.",
};

/* 5. Credit Comeback, session 6: a made-up file over 12 months ------------- */

const CARD_LIMIT = 3000;
const CARD_DEBT: Debt = { name: "Cards", balance: 1800, rate: 0.22, min: 60 };
/** The made-up missed payment was 6 years 9 months ago. The 7 years start 180 days (about 6 months) after it. */
const COLLECTION_OFF = 7 * 12 + 6 - (6 * 12 + 9);
const CC_EXTRA: Control = {
  id: "extra",
  label: "Extra on the cards each month",
  options: [
    { id: "50", label: "$50" },
    { id: "100", label: "$100" },
    { id: "150", label: "$150" },
  ],
  initial: "100",
};
const limitPct = (extra: number) => payoff([CARD_DEBT], extra, "rate", 12).owed.map((b) => (b / CARD_LIMIT) * 100);
const under30 = (extra: number) => firstStep(limitPct(extra), (v) => v < 30);

const CC_TWELVE: FFSetting = {
  id: "credit-comeback-twelve-months",
  title: "Fast Forward: your 12 months",
  intro:
    "Jordan's made-up file: $1,800 owed on $3,000 of card limits (60 percent used), at a made-up 22 percent. An old collection from a payment missed 6 years 9 months ago.",
  how: "Set the extra. Guess, then move through the 12 months.",
  controls: [CC_EXTRA],
  model: (c) => {
    const extra = n(c, "extra");
    const base = limitPct(0);
    const you = limitPct(extra);
    const r = payoff([CARD_DEBT], extra, "rate", 12);
    return {
      axis: { steps: 12, stops: [3, 6, 9, 12], name: (s) => (s === 0 ? "Today" : `Month ${s}`), tick: (s) => (s === 0 ? "Now" : `Mo ${s}`) },
      kind: "percent",
      measure: "Card limits used",
      series: [
        { id: "min", label: "Minimum only, $60 a month", values: base, reached: firstStep(base, (v) => v < 30), reachedLabel: "Under 30%" },
        { id: "you", label: `$60 plus $${extra} extra`, values: you, reached: under30(extra), reachedLabel: "Under 30%", facts: [`Interest in 12 months: ${money(r.interest)}`] },
      ],
      goals: [
        { value: 30, label: "30%: experts suggest under this" },
        { value: 10, label: "10%: top scorers often stay under" },
      ],
      markers: [{ step: COLLECTION_OFF, label: "Old collection comes off the report" }],
      notes: ["Jordan, the balances and the rate are made up.", "Percent used = what you owe on cards, divided by your card limits."],
    };
  },
  predict: {
    question: "With $100 extra a month: when does card use drop under 30 percent?",
    options: [
      { id: "early", label: "By month 3" },
      { id: "mid", label: "Months 4 to 8" },
      { id: "late", label: "After month 8" },
    ],
    needs: { extra: "100" },
    at: 12,
    answer: () => {
      const m = under30(100) ?? 99;
      return m <= 3 ? "early" : m <= 8 ? "mid" : "late";
    },
    explain: () => `It drops under 30 percent in month ${under30(100)}. Paying minimums only, it's still ${Math.round(limitPct(0)[12])} percent at month 12.`,
  },
  tasks: [
    {
      id: "under-30",
      label: "Set the least extra that gets card use under 30 percent",
      ask: "Set the smallest extra that gets card use under 30 percent within 12 months. Then lock it in.",
      check: (c) => {
        const best = smallest(CC_EXTRA, c, (x) => under30(n(x, "extra")) !== null);
        const m = under30(n(c, "extra"));
        if (m === null) return { ok: false, why: `With $${c.extra} extra, card use is still ${Math.round(limitPct(n(c, "extra"))[12])} percent at month 12.` };
        if (c.extra !== best) return { ok: false, why: `That works, by month ${m}. A smaller extra gets there too.` };
        return { ok: true, why: `$${c.extra} extra gets under 30 percent in month ${m}.` };
      },
      proof: (c) => `You set $${c.extra} extra a month: card use under 30 percent by month ${under30(n(c, "extra"))}.`,
      hint: "Try each extra. Watch where your line crosses the 30 percent line.",
    },
    {
      id: "old-item",
      label: "Say why the old collection comes off when it does",
      ask: `The old collection comes off in month ${COLLECTION_OFF}. Why then?`,
      needStep: COLLECTION_OFF,
      options: () => [
        { id: "bought", label: "Seven years after a collector bought the debt", right: false, why: "The clock starts 180 days after the missed payment, not when a collector bought it." },
        { id: "ten", label: "Ten years after the missed payment", right: false, why: "Ten years is for bankruptcy. Collections come off after seven." },
        { id: "right", label: "Seven years, starting 180 days after the missed payment", right: true, why: `Missed 6 years 9 months ago, plus about 6 months, plus 7 years: month ${COLLECTION_OFF}.` },
      ],
      proof: () => `You worked out the old collection comes off in month ${COLLECTION_OFF}: seven years from 180 days after the missed payment.`,
      hint: `Move to month ${COLLECTION_OFF} and read the marker.`,
    },
    {
      id: "matters",
      label: "Name the two moves that matter most",
      ask: "Which two things weigh most in a score?",
      options: () => [
        { id: "right", label: "Paying on time and keeping balances low", right: true, why: "In FICO's description, payment history is about 35 percent and amounts owed about 30." },
        { id: "cards", label: "Opening new cards and checking your report", right: false, why: "Many applications at once can look like trouble, and checking your own report doesn't move it." },
        { id: "letters", label: "Sending as many dispute letters as you can", right: false, why: "One true letter per wrong item. A bureau can refuse a dispute with no new facts." },
      ],
      proof: () => "You named the two habits that weigh most: paying on time (about 35 percent) and low balances (about 30 percent).",
      hint: "Think about what the 30 percent line is measuring.",
    },
  ],
  why: "A score moves slowly. A plan shows you it's moving.",
  takeaway: "Put month one's move in your phone calendar, and set a balance alert on each card.",
  share: { headline: "12 months planned", detail: "Saw which credit moves matter most over a year" },
  yours: "On your own report: write the month each old item comes off, and one move for each month.",
};

/* 6. Keys, session 1: saving for 3.5 percent down plus closing costs ------- */

const HOME_PRICE = 450_000;
const DOWN = HOME_PRICE * 0.035;
const CLOSING = 12_000;
const HAVE = 2000;
const KEYS_SAVE: Control = {
  id: "save",
  label: "Saved each month",
  options: [
    { id: "300", label: "$300" },
    { id: "500", label: "$500" },
    { id: "800", label: "$800" },
  ],
  initial: "500",
};
const stillToSave = (goal: number, perMonth: number, months: number) =>
  Array.from({ length: months + 1 }, (_, m) => Math.max(0, goal - HAVE - perMonth * m));
const readyMonth = (goal: number, perMonth: number) => Math.max(0, Math.ceil((goal - HAVE) / perMonth));

const KEYS_DOWN: FFSetting = {
  id: "keys-down-payment",
  title: "Fast Forward: down payment and closing costs",
  intro: `A made-up family wants a made-up ${money(HOME_PRICE)} condo with an FHA loan: 3.5 percent down (${money(DOWN)}) plus a made-up ${money(CLOSING)} in closing costs. They have ${money(HAVE)} saved.`,
  how: "Set what they save each month. Guess, then move through the years.",
  controls: [KEYS_SAVE],
  model: (c) => {
    const per = n(c, "save");
    const alone = DOWN + CLOSING;
    return {
      axis: monthsAxis(96, [12, 24, 36, 48, 72, 96]),
      kind: "money",
      measure: "Still to save",
      series: [
        { id: "alone", label: "On their own", values: stillToSave(alone, per, 96), reached: readyMonth(alone, per), reachedLabel: "Ready", facts: [`Goal: ${money(alone)}`] },
        { id: "help", label: "With CalHFA MyHome", values: stillToSave(CLOSING, per, 96), reached: readyMonth(CLOSING, per), reachedLabel: "Ready", facts: [`Goal: ${money(CLOSING)}, closing costs`] },
      ],
      notes: [
        "The family, the condo and the closing costs are made up. No interest is counted on savings.",
        "CalHFA MyHome: a deferred loan of up to 3.5 percent of the price with FHA, paid back later. This example assumes the full 3.5 percent. It has income limits and a homebuyer class.",
      ],
    };
  },
  predict: {
    question: "How much sooner is the family ready with the help program?",
    options: [
      { id: "under1", label: "Under a year" },
      { id: "1to3", label: "1 to 3 years" },
      { id: "over3", label: "More than 3 years" },
    ],
    at: "end",
    answer: (c) => {
      const per = n(c, "save");
      const d = readyMonth(DOWN + CLOSING, per) - readyMonth(CLOSING, per);
      return d < 12 ? "under1" : d <= 36 ? "1to3" : "over3";
    },
    explain: (c) => {
      const per = n(c, "save");
      const a = readyMonth(DOWN + CLOSING, per);
      const b = readyMonth(CLOSING, per);
      return `Saving $${per} a month: ready in month ${a} alone, month ${b} with help. That's ${monthsAsYears(a - b)} sooner.`;
    },
  },
  tasks: [
    {
      id: "two-years",
      label: "Set the least a month that's ready within 2 years with help",
      ask: "With the help program, set the smallest amount a month that has them ready by month 24. Then lock it in.",
      check: (c) => {
        const best = smallest(KEYS_SAVE, c, (x) => readyMonth(CLOSING, n(x, "save")) <= 24);
        const m = readyMonth(CLOSING, n(c, "save"));
        if (m > 24) return { ok: false, why: `At $${c.save} a month, they're ready with help in month ${m}, after month 24.` };
        if (c.save !== best) return { ok: false, why: `That works, by month ${m}. Less a month also makes month 24.` };
        return { ok: true, why: `$${c.save} a month: ready with help in month ${m}. On their own: month ${readyMonth(DOWN + CLOSING, n(c, "save"))}.` };
      },
      proof: (c) => `You set $${c.save} a month: ready with help in month ${readyMonth(CLOSING, n(c, "save"))}, against month ${readyMonth(DOWN + CLOSING, n(c, "save"))} alone.`,
      hint: "Watch where the help line reaches zero, for each amount.",
    },
    {
      id: "sooner",
      label: "Say how much sooner help makes it, and why",
      ask: "Saving $500 a month: how much sooner are they ready with help, and why?",
      needs: { save: "500" },
      needsLabel: "Set $500 a month first.",
      needStep: "end",
      options: () => {
        const d = readyMonth(DOWN + CLOSING, 500) - readyMonth(CLOSING, 500);
        return [
          { id: "closing", label: `${d} months: the help pays the closing costs`, right: false, why: "MyHome covers the down payment, up to 3.5 percent. The closing costs are still theirs here." },
          { id: "right", label: `${d} months: the help covers the 3.5 percent down`, right: true, why: `Only the ${money(CLOSING)} in closing costs is left to save.` },
          { id: "gift", label: `${d} months: the help is a gift`, right: false, why: "It's a loan you pay back later, not a gift." },
        ];
      },
      proof: () => `You worked out help makes them ready ${readyMonth(DOWN + CLOSING, 500) - readyMonth(CLOSING, 500)} months sooner at $500 a month, because it covers the down payment.`,
      hint: "Read each line's goal under the chart.",
    },
    {
      id: "catch",
      label: "Name the catch with this kind of help",
      ask: "What's the catch with help like this?",
      options: () => [
        { id: "free", label: "None: it's free money with no rules", right: false, why: "Every program has an income limit, a price cap, a class and a date." },
        { id: "right", label: "You pay it back later; some take a share of the gain", right: true, why: "Most help here is a loan you don't pay monthly. Some take a share of the home's gain when you sell." },
        { id: "monthly", label: "You pay it monthly, like a second mortgage", right: false, why: "Most help here isn't paid monthly. You pay it back later." },
      ],
      proof: () => "You named the catch: help is a loan paid back later, and some programs take a share of the gain.",
      hint: "Think about when the money is paid back.",
    },
  ],
  why: "Help programs can bring your keys years closer.",
  takeaway: "Work out your debt-to-income on paper tonight, and write it on your checklist.",
  share: { headline: "Years closer", detail: "Saw how a help program changes the savings timeline" },
  yours: "Your own numbers: the price you're aiming for, 3.5 percent of it, and the date you'd have it saving what you can.",
};

/* 7. Keys, session 6: your checklist dates on a timeline ------------------ */

const DANA_NEED = 14_000;
const DANA_HAVE = 3000;
const CAR_PAYMENT = 250;
const CAR_DONE = 10;
/** Made-up collection: payment missed 6 years 3 months ago; off 7 years after 180 days. */
const DANA_OFF = 7 * 12 + 6 - (6 * 12 + 3);
const DANA_SAVE: Control = {
  id: "save",
  label: "Dana saves each month",
  options: [
    { id: "300", label: "$300" },
    { id: "450", label: "$450" },
    { id: "600", label: "$600" },
  ],
  initial: "450",
};
const danaLine = (per: number, rollCar: boolean) =>
  Array.from({ length: 37 }, (_, m) => DANA_HAVE + per * m + (rollCar ? CAR_PAYMENT * Math.max(0, m - CAR_DONE) : 0));
const danaReady = (per: number, rollCar: boolean) => firstStep(danaLine(per, rollCar), (v) => v >= DANA_NEED);

const KEYS_TIMELINE: FFSetting = {
  id: "keys-timeline",
  title: "Fast Forward: your checklist on a timeline",
  intro: `Dana, a made-up buyer, needs ${money(DANA_NEED)} cash and has ${money(DANA_HAVE)}. A $250 car payment ends in month 10. An old collection comes off in month ${DANA_OFF}.`,
  how: "Set what Dana saves. Then move through the months and read the dates.",
  controls: [DANA_SAVE],
  model: (c) => {
    const per = n(c, "save");
    return {
      axis: { steps: 36, stops: [6, 12, 18, 24, 36], name: (s) => (s === 0 ? "Today" : `Month ${s}`), tick: (s) => (s === 0 ? "Now" : `Mo ${s}`) },
      kind: "money",
      measure: "Cash saved",
      series: [
        { id: "spend", label: `$${per} a month, car money spent`, values: danaLine(per, false), reached: danaReady(per, false), reachedLabel: "Cash ready" },
        { id: "save", label: `$${per} a month, plus the old car payment`, values: danaLine(per, true), reached: danaReady(per, true), reachedLabel: "Cash ready" },
      ],
      goals: [{ value: DANA_NEED, label: `Cash needed: ${money(DANA_NEED)}` }],
      markers: [
        { step: CAR_DONE, label: "Car loan paid off" },
        { step: DANA_OFF, label: "Old collection comes off" },
      ],
      notes: ["Dana, the cash goal and the car loan are made up. No interest is counted on savings."],
    };
  },
  predict: {
    question: "Saving $450 and the old car payment: is Dana's cash ready before the collection comes off?",
    options: [
      { id: "before", label: "Yes, before" },
      { id: "after", label: "No, after" },
    ],
    needs: { save: "450" },
    at: 36,
    answer: () => ((danaReady(450, true) ?? 99) < DANA_OFF ? "before" : "after"),
    explain: () => `Cash is ready in month ${danaReady(450, true)}. The collection comes off in month ${DANA_OFF}.`,
  },
  tasks: [
    {
      id: "last",
      label: "Find the line that sets Dana's date",
      ask: "Saving the old car payment too: which checklist line finishes last, and so sets Dana's date?",
      needStep: 36,
      options: (c) => {
        const per = n(c, "save");
        const cash = danaReady(per, true) ?? 99;
        const cashLast = cash >= DANA_OFF;
        return [
          { id: "car", label: "The car loan, month 10: it's the biggest payment", right: false, why: "The car is done in month 10. The date is set by the line that finishes last." },
          { id: "cash", label: `Cash, month ${cash}: the last line to finish sets the date`, right: cashLast, why: cashLast ? `Cash is ready in month ${cash}, after the collection comes off in month ${DANA_OFF}.` : `Cash is ready in month ${cash}, but the collection isn't off until month ${DANA_OFF}.` },
          { id: "item", label: `The old collection, month ${DANA_OFF}: the last line to finish sets the date`, right: !cashLast, why: cashLast ? `The collection is off in month ${DANA_OFF}, but cash isn't ready until month ${cash}.` : `Cash is ready in month ${cash}, so the collection, in month ${DANA_OFF}, is last.` },
        ];
      },
      proof: (c) => {
        const cash = danaReady(n(c, "save"), true) ?? 99;
        return cash >= DANA_OFF
          ? `You found cash, in month ${cash}, finishes last and sets Dana's date.`
          : `You found the old collection, in month ${DANA_OFF}, finishes last and sets Dana's date.`;
      },
      hint: "Read the dates under the chart. Which comes last?",
    },
    {
      id: "eighteen",
      label: "Set the least Dana can save to have cash by month 18",
      ask: "Dana saves the old car payment too. Set the least a month that has cash ready by month 18. Then lock it in.",
      check: (c) => {
        const best = smallest(DANA_SAVE, c, (x) => (danaReady(n(x, "save"), true) ?? 99) <= 18);
        const m = danaReady(n(c, "save"), true);
        if ((m ?? 99) > 18) return { ok: false, why: `At $${c.save} a month, cash is ready in month ${m ?? "after 36"}, after month 18.` };
        if (c.save !== best) return { ok: false, why: `That works, by month ${m}. Less a month also makes month 18.` };
        return { ok: true, why: `$${c.save} a month plus the car payment: cash ready in month ${m}.` };
      },
      proof: (c) => `You set $${c.save} a month plus the old car payment: cash ready in month ${danaReady(n(c, "save"), true)}.`,
      hint: "Watch where the second line crosses the cash line.",
    },
    {
      id: "who",
      label: "Choose who sees the timeline next",
      ask: "Who should see this timeline next?",
      options: () => [
        { id: "lender", label: "A loan officer, so they can fill it in", right: false, why: "A loan officer works for the lender. A HUD-approved counselor works for you." },
        { id: "nobody", label: "Nobody, until every line is done", right: false, why: "A counselor helps you finish it. Booking early is the point." },
        { id: "right", label: "A HUD-approved housing counselor", right: true, why: "They work for you, not the lender, and are free or low-cost." },
      ],
      proof: () => "You chose a HUD-approved housing counselor: they work for you, not the lender.",
      hint: "Who works for you, not the lender?",
    },
  ],
  why: "The last line on your checklist sets the day you can buy.",
  takeaway: "Book your first counselor appointment, and bring your checklist.",
  share: { headline: "Dates set", detail: "Put a homebuying checklist on a timeline" },
  yours: "Your checklist: write a date next to each line. The latest date is your date. Take it to your counselor.",
};

/* 8. Built to Last, session 3: $25,000 at two fee levels ------------------ */

const BTL_CHANGE: Control = {
  id: "change",
  label: "Change one thing",
  options: [
    { id: "fee", label: "Cut the fee to 0.5%" },
    { id: "sooner", label: "Start 5 years sooner" },
    { id: "match", label: "Add a $100 a month match" },
  ],
  initial: "fee",
};
const asIs = () => yearlyGrowth({ years: 35, start: 25_000, rate: 0.055 });
const changed = (k: string) =>
  k === "sooner"
    ? yearlyGrowth({ years: 35, start: 25_000 * Math.pow(1.055, 5), rate: 0.055 })
    : k === "match"
      ? yearlyGrowth({ years: 35, start: 25_000, rate: 0.055, addEachYear: 1200 })
      : yearlyGrowth({ years: 35, start: 25_000, rate: 0.065 });
const CHANGE_LABEL: Record<string, string> = {
  fee: "Fee cut to 0.5%",
  sooner: "Started 5 years sooner, 1.5% fee",
  match: "Plus a $100 a month match, 1.5% fee",
};

const BTL_FEES: FFSetting = {
  id: "built-to-last-fees",
  title: "Fast Forward: what a fee costs",
  intro:
    "The Department of Labor's example: $25,000 left to grow for 35 years at 7 percent a year, before fees. Your statement says the fee is 1.5 percent.",
  how: "Change one thing. Guess, then move through the years.",
  controls: [BTL_CHANGE],
  model: (c) => {
    const k = c.change in CHANGE_LABEL ? c.change : "fee";
    return {
      axis: years(35, [10, 20, 35]),
      kind: "money",
      measure: "In the account",
      series: [
        { id: "as-is", label: "As is, 1.5% fee", values: asIs() },
        { id: "changed", label: CHANGE_LABEL[k], values: changed(k), facts: k === "sooner" ? [`Today: ${money(25_000 * Math.pow(1.055, 5))}, from 5 more years`] : undefined },
      ],
      notes: [
        "7 percent before fees is the Department of Labor's example rate. Real returns go up and down. An example, not a promise.",
        "Starting sooner means the same $25,000 went in 5 years earlier. The $100 match is made up: ask HR what yours is.",
      ],
    };
  },
  predict: {
    question: "Over 35 years: how much less does the 1.5% fee leave than 0.5%?",
    options: [
      { id: "5", label: "About 5 percent less" },
      { id: "28", label: "About 28 percent less" },
      { id: "60", label: "About 60 percent less" },
    ],
    needs: { change: "fee" },
    at: 35,
    answer: () => {
      const cut = 1 - asIs()[35] / changed("fee")[35];
      return cut < 0.15 ? "5" : cut < 0.45 ? "28" : "60";
    },
    explain: () => `About ${roughly(changed("fee")[35])} against ${roughly(asIs()[35])}. One point of fee took ${Math.round((1 - asIs()[35] / changed("fee")[35]) * 100)} percent.`,
  },
  tasks: [
    {
      id: "point",
      label: "Work out what one point of fee costs",
      ask: "One point of fee: what does it cost by year 35, and why so much?",
      needs: { change: "fee" },
      needsLabel: "Pick Cut the fee first.",
      needStep: 35,
      options: () => {
        const d = changed("fee")[35] - asIs()[35];
        return [
          { id: "simple", label: "About $8,750: 1 percent of $25,000 for 35 years", right: false, why: "That counts only the fee itself. The money the fee took would have grown too." },
          { id: "right", label: `About ${roughly(d)}: the fee, plus what it would have earned`, right: true, why: `A fee takes its own amount and that money's growth, every year for 35 years.` },
          { id: "small", label: "Not much: 1 percent is small", right: false, why: `In this example it's about ${roughly(d)}, about 28 percent of the account.` },
        ];
      },
      proof: () => `You worked out one point of fee costs about ${roughly(changed("fee")[35] - asIs()[35])} over 35 years on $25,000.`,
      hint: "Move to year 35 and read both lines.",
    },
    {
      id: "best",
      label: "Set the one change worth the most here",
      ask: "Set the one change that leaves the most at year 35 in this example. Then lock it in.",
      check: (c) => {
        const k = c.change in CHANGE_LABEL ? c.change : "fee";
        const best = ["fee", "sooner", "match"].reduce((a, b) => (changed(b)[35] > changed(a)[35] ? b : a));
        if (k !== best) return { ok: false, why: `That change ends at about ${roughly(changed(k)[35])}. Another ends higher.` };
        return { ok: true, why: `About ${roughly(changed(k)[35])}: a match adds new money every month, more than the fee takes.` };
      },
      proof: () =>
        `You found the match was worth most here: about ${roughly(changed("match")[35])}, against ${roughly(changed("fee")[35])} for cutting the fee and ${roughly(changed("sooner")[35])} for starting sooner.`,
      hint: "Try each change and compare year 35.",
    },
    {
      id: "first",
      label: "Choose your first move on a fee",
      ask: "Your own statement says 1 percent. What's your first move?",
      options: () => [
        { id: "cheapest", label: "Move it all to the cheapest fund today", right: false, why: "Cheaper isn't always better. Ask first, and compare using the fee chart." },
        { id: "right", label: "Ask the plan for its fee chart and what I pay a year", right: true, why: "Fees sit in each fund and in account charges. The fee chart shows both." },
        { id: "nothing", label: "Nothing: 1 percent is too small to matter", right: false, why: "Over 35 years in this example, one point took about 28 percent." },
      ],
      proof: () => "You chose to ask your plan for its fee chart before changing anything.",
      hint: "What would you need to know before you change anything?",
    },
  ],
  why: "In this example, one point of fee took 28 percent over 35 years.",
  takeaway: "Find the fee on one account tonight. Can't find it? Write the question to your plan.",
  share: { headline: "Fee found", detail: "Worked out what one point of fee costs over 35 years" },
  yours: "Your account: find the yearly fee and write it down. Then ask HR if there's a match, and if you get all of it.",
};

/* 9. Student Debt, Sorted: one loan under RAP and Tiered Standard --------- */

const LOAN = 30_000;
const LOAN_RATE = 0.06;
const SD_CHANGE: Control = {
  id: "change",
  label: "Change one thing",
  options: [
    { id: "as-is", label: "As is" },
    { id: "baby", label: "A new baby" },
    { id: "raise", label: "A raise" },
    { id: "nonprofit", label: "A nonprofit job" },
  ],
  initial: "as-is",
};
const borrower = (k: string) => ({ agi: k === "raise" ? 55_000 : 35_000, kids: k === "baby" ? 3 : 2 });
const plans = (k: string) => {
  const b = borrower(k);
  return { rap: rapPlan(LOAN, LOAN_RATE, b.agi, b.kids), tiered: tieredPlan(LOAN, LOAN_RATE, 30), ...b };
};

const SD_PLANS: FFSetting = {
  id: "student-debt-plans",
  title: "Fast Forward: one loan, two plans",
  intro:
    "Robin, a made-up parent, owes $30,000 in federal loans at a made-up 6 percent. Robin earns $35,000 a year and has two children. The plan rules are current; check StudentAid.gov.",
  how: "Change one thing. Guess, then move through 30 years.",
  controls: [SD_CHANGE],
  model: (c) => {
    const k = c.change ?? "as-is";
    const p = plans(k);
    const pslf = k === "nonprofit";
    return {
      axis: years(30, [5, 10, 15, 20, 30]),
      kind: "money",
      measure: "Still owed",
      series: [
        {
          id: "tiered",
          label: "Tiered Standard",
          values: p.tiered.owed,
          reached: p.tiered.paidYear,
          reachedLabel: "Paid off",
          facts: [`${money(p.tiered.payment)} a month`, `Total paid: ${money(p.tiered.totalPaid)}`, ...(pslf ? ["Payments don't count for PSLF"] : [])],
        },
        {
          id: "rap",
          label: "RAP",
          values: p.rap.owed,
          reached: p.rap.paidYear,
          reachedLabel: "Paid off",
          facts: [
            `${money(p.rap.payment, true)} a month`,
            `Total paid: ${money(p.rap.totalPaid)}`,
            ...(p.rap.forgiven > 0 ? [`Left after 30 years, forgiven: ${money(p.rap.forgiven)} (may be taxed)`] : []),
            ...(pslf ? ["Payments count toward PSLF"] : []),
          ],
        },
      ],
      notes: [
        `Robin: ${money(p.agi)} a year, ${p.kids} children. Income stays the same here, to keep it simple. Rules dated: checked on StudentAid.gov before each class.`,
        "IBR is open too, but its payment rule isn't in this course. Compare it in StudentAid.gov's Repayment Calculator.",
      ],
    };
  },
  predict: {
    question: "For Robin as is: which plan pays less in all?",
    options: [
      { id: "tiered", label: "Tiered Standard" },
      { id: "rap", label: "RAP" },
      { id: "same", label: "About the same" },
    ],
    needs: { change: "as-is" },
    at: 30,
    answer: () => {
      const p = plans("as-is");
      return p.rap.totalPaid < p.tiered.totalPaid * 0.95 ? "rap" : p.tiered.totalPaid < p.rap.totalPaid * 0.95 ? "tiered" : "same";
    },
    explain: () => {
      const p = plans("as-is");
      return `RAP: ${money(p.rap.payment)} a month, ${money(p.rap.totalPaid)} in all, ${money(p.rap.forgiven)} left after 30 years. Tiered Standard: ${money(p.tiered.totalPaid)} over 15 years.`;
    },
  },
  tasks: [
    {
      id: "why-ten",
      label: "Say why Robin's RAP payment is $10",
      ask: "Why is Robin's RAP payment $10 a month?",
      needs: { change: "as-is" },
      needsLabel: "Set As is first.",
      options: () => [
        { id: "always", label: "RAP is always $10 a month", right: false, why: "RAP is 1 to 10 percent of income. $10 is the lowest it goes." },
        { id: "right", label: "3% of $35,000 is $87.50 a month, minus $50 a child: the $10 floor", right: true, why: `$87.50 minus $100 is under $10, so the payment is $10.` },
        { id: "small", label: "The loan is small", right: false, why: "RAP is set by income and family, not the balance." },
      ],
      proof: () => `You worked out Robin's RAP payment: 3% of $35,000 is $87.50 a month, minus $100 for two children, so the $10 floor.`,
      hint: "RAP uses income and children. Which line uses both?",
    },
    {
      id: "raise",
      label: "Pick the plan that pays less after a raise",
      ask: "Robin gets a raise to $55,000. Which plan pays less in all?",
      needs: { change: "raise" },
      needsLabel: "Pick A raise first.",
      needStep: 30,
      options: () => {
        const p = plans("raise");
        const tieredLess = p.tiered.totalPaid < p.rap.totalPaid;
        return [
          { id: "tiered", label: `Tiered Standard: ${money(p.tiered.totalPaid)}, done in year ${p.tiered.paidYear}`, right: tieredLess, why: tieredLess ? `RAP is ${money(p.rap.payment, true)} a month for 30 years: ${money(p.rap.totalPaid)}.` : `RAP pays ${money(p.rap.totalPaid)}, less in all.` },
          { id: "rap", label: `RAP: ${money(p.rap.totalPaid)} over 30 years`, right: !tieredLess, why: tieredLess ? `RAP pays ${money(p.rap.totalPaid - p.tiered.totalPaid)} more, though its monthly payment is lower.` : `Tiered Standard pays ${money(p.tiered.totalPaid)}.` },
          { id: "same", label: "Exactly the same: the loan is the same", right: false, why: "Each plan sets a different payment for a different number of years." },
        ];
      },
      proof: () => {
        const p = plans("raise");
        const t = p.tiered.totalPaid < p.rap.totalPaid;
        return `You compared them at $55,000: Tiered Standard ${money(p.tiered.totalPaid)}, RAP ${money(p.rap.totalPaid)}, so ${t ? "Tiered Standard" : "RAP"} pays less in all.`;
      },
      hint: "Pick A raise, move to year 30, and read the totals.",
    },
    {
      id: "nonprofit",
      label: "Pick the plan for a nonprofit job, and say why",
      ask: "Robin takes a nonprofit job. Which plan, and why?",
      needs: { change: "nonprofit" },
      needsLabel: "Pick A nonprofit job first.",
      options: () => [
        { id: "tiered", label: "Tiered Standard: a fixed payment counts for PSLF", right: false, why: "Tiered Standard payments don't count for Public Service Loan Forgiveness." },
        { id: "either", label: "Either: every plan counts for PSLF", right: false, why: "RAP payments count for PSLF. Tiered Standard payments don't." },
        { id: "right", label: "RAP: its payments count toward PSLF", right: true, why: "RAP payments count toward Public Service Loan Forgiveness; Tiered Standard's don't." },
      ],
      proof: () => "You chose RAP for a nonprofit job: its payments count toward Public Service Loan Forgiveness, and Tiered Standard's don't.",
      hint: "Read the line under each plan.",
    },
  ],
  why: "The right plan can mean $10 a month, not $250.",
  takeaway: "Run your own numbers in StudentAid.gov's Repayment Calculator, and start the application.",
  share: { headline: "Plan compared", detail: "Compared RAP and Tiered Standard for one loan" },
  yours: "Your loans: run the Repayment Calculator on StudentAid.gov with your own income and family. Never give anyone your password.",
};

/* 10. Money Moves, session 3: interest, both ways ------------------------- */

const MM_PAY: Control = {
  id: "pay",
  label: "Your payment a month",
  options: [
    { id: "25", label: "$25" },
    { id: "50", label: "$50" },
    { id: "75", label: "$75" },
  ],
  initial: "50",
  show: (c) => c.side === "card",
};
const teenSave = (start: number) => saveSeries({ steps: 10, perStep: 52, deposit: 10, rate: PAY_RATE, periodsPerYear: 52, startStep: start });
const card = (pay: number) => payoff([{ name: "Card", balance: 500, rate: 0.22, min: pay }], 0, "none", 60);

const MM_INTEREST: FFSetting = {
  id: "money-moves-interest",
  title: "Fast Forward: interest, both ways",
  intro:
    "Two made-up teens save $10 a week. One starts at 15, one at 20. Then flip it: a $500 card balance at 22 percent, paid a little or a lot each month.",
  how: "Pick a side. Guess, then move through the years.",
  controls: [
    {
      id: "side",
      label: "Which side",
      options: [
        { id: "save", label: "Saving $10 a week" },
        { id: "card", label: "A $500 card balance" },
      ],
      initial: "save",
    },
    MM_PAY,
  ],
  model: (c) => {
    if (c.side === "card") {
      const pay = n(c, "pay");
      const a = card(15);
      const b = card(pay);
      const facts = (r: ReturnType<typeof card>) => [`Paid off: ${r.doneMonth ? `month ${r.doneMonth}` : "not in 5 years"}`, `Total paid: ${money(r.totalPaid)}`, `Interest: ${money(r.interest)}`];
      return {
        axis: monthsAxis(60, [12, 24, 36, 48, 60]),
        kind: "money",
        measure: "Still owed",
        series: [
          { id: "fifteen", label: "$15 a month", values: a.owed, reached: a.doneMonth, reachedLabel: "Paid off", facts: facts(a) },
          { id: "you", label: `$${pay} a month`, values: b.owed, reached: b.doneMonth, reachedLabel: "Paid off", facts: facts(b) },
        ],
        notes: ["22 percent: about the average card rate on accounts that paid interest, late 2026. Dated.", "No new charges on the card, to keep it simple."],
      };
    }
    return {
      axis: ages(15, 10, [3, 5, 10]),
      kind: "money",
      measure: "Saved",
      series: [
        { id: "fifteen", label: "Starts at 15", values: teenSave(0), facts: [`Put in: ${money(520 * 10)}`] },
        { id: "twenty", label: "Starts at 20", values: teenSave(5), facts: [`Put in: ${money(520 * 5)}`] },
      ],
      notes: ["The teens are made up.", `Sample rate: 3 percent a year in savings. ${EXAMPLE}`],
    };
  },
  predict: {
    question: "At 25: how much more does the teen who started at 15 have?",
    options: [
      { id: "500", label: "About $500" },
      { id: "3000", label: "About $3,000" },
      { id: "10000", label: "About $10,000" },
    ],
    needs: { side: "save" },
    at: 10,
    answer: () => {
      const d = teenSave(0)[10] - teenSave(5)[10];
      return d < 1500 ? "500" : d < 6000 ? "3000" : "10000";
    },
    explain: () => `About ${roughly(teenSave(0)[10])} against ${roughly(teenSave(5)[10])}: five more years of $10 a week, plus what it earned.`,
  },
  tasks: [
    {
      id: "start",
      label: "Work out what starting at 15 is worth by 25",
      ask: "At 25, how much more does the teen who started at 15 have, and why?",
      needs: { side: "save" },
      needsLabel: "Pick Saving first.",
      needStep: 10,
      options: () => {
        const d = teenSave(0)[10] - teenSave(5)[10];
        return [
          { id: "year", label: "About $520: one year of $10 a week", right: false, why: "They started five years sooner, not one." },
          { id: "same", label: "Nothing: they both stop at 25", right: false, why: `The one who started at 15 had five more years of saving: about ${roughly(d)} more.` },
          { id: "right", label: `About ${roughly(d)}: five more years of $10 a week, plus what it earned`, right: true, why: `$2,600 more put in, plus growth on it.` },
        ];
      },
      proof: () => `You worked out starting at 15 instead of 20 means about ${roughly(teenSave(0)[10] - teenSave(5)[10])} more by 25.`,
      hint: "Move to age 25 and read both lines.",
    },
    {
      id: "card",
      label: "Compare $15 and $50 a month on the card",
      ask: "On $500 at 22 percent: what does paying $15 a month cost, compared with $50?",
      needs: { side: "card", pay: "50" },
      needsLabel: "Pick the card, at $50 a month.",
      needStep: 60,
      options: () => {
        const a = card(15);
        const b = card(50);
        return [
          { id: "same", label: "About the same: it's $500 either way", right: false, why: `Interest adds up each month you owe: ${money(a.interest)} at $15 against ${money(b.interest)} at $50.` },
          { id: "right", label: `$15: ${a.doneMonth} months and ${money(a.totalPaid)}. $50: ${b.doneMonth} months and ${money(b.totalPaid)}`, right: true, why: `Paying $15 takes ${a.doneMonth! - b.doneMonth!} more months and ${money(a.interest - b.interest)} more interest.` },
          { id: "cheaper", label: "$15 is cheaper: smaller payments cost less", right: false, why: `$15 a month pays ${money(a.totalPaid)} in all, against ${money(b.totalPaid)}.` },
        ];
      },
      proof: () => {
        const a = card(15);
        const b = card(50);
        return `You compared them: $15 a month takes ${a.doneMonth} months and ${money(a.totalPaid)}; $50 takes ${b.doneMonth} months and ${money(b.totalPaid)}.`;
      },
      hint: "Pick the card at $50, then read the totals under each line.",
    },
    {
      id: "year",
      label: "Set the least payment that clears the card in a year",
      ask: "Set the smallest payment that clears the $500 within 12 months. Then lock it in.",
      needs: { side: "card" },
      needsLabel: "Pick the card first.",
      check: (c) => {
        const pay = n(c, "pay");
        const best = smallest(MM_PAY, c, (x) => (card(n(x, "pay")).doneMonth ?? 99) <= 12);
        const m = card(pay).doneMonth;
        if ((m ?? 99) > 12) return { ok: false, why: `At $${pay} a month, it's paid off in month ${m}, after a year.` };
        if (c.pay !== best) return { ok: false, why: `That works, in month ${m}. A smaller payment also clears it in a year.` };
        return { ok: true, why: `$${pay} a month clears it in month ${m}, with ${money(card(pay).interest)} in interest.` };
      },
      proof: (c) => `You set $${c.pay} a month: the $500 is paid off in month ${card(n(c, "pay")).doneMonth}, with ${money(card(n(c, "pay")).interest)} in interest.`,
      hint: "Try each payment. Watch where your line hits zero.",
    },
  ],
  why: "Same math, two sides. One side pays you.",
  takeaway: "Set your money move for the day money lands, small enough for a slow week.",
  share: { headline: "Both ways", detail: "Saw interest grow savings and grow debt" },
  yours: "Your move: pick an amount a week and a day. Write what stops you pulling it back out.",
};

/* 11. Money Moves, session 5: saving from 15 to 18, next to year one ------ */

const CC_UNITS = 30;
const CC_FEE = 46 * CC_UNITS;
const CC_OTHER = 900;
const MM_MOVE: Control = {
  id: "move",
  label: "Your money move each week",
  options: [
    { id: "10", label: "$10" },
    { id: "15", label: "$15" },
    { id: "20", label: "$20" },
  ],
  initial: "10",
};
const weekly = (w: number) => Array.from({ length: 37 }, (_, m) => (w * 52 * m) / 12);
const reach = (w: number, goal: number) => firstStep(weekly(w), (v) => v >= goal - 0.005);
/** "age 16 and 9 months", for the middle of a sentence. */
const ageName = (s: number) => (s % 12 === 0 ? `age ${15 + s / 12}` : `age ${15 + Math.floor(s / 12)} and ${s % 12} ${s % 12 === 1 ? "month" : "months"}`);
const AgeName = (s: number) => ageName(s).replace(/^a/, "A");

const MM_FUTURE: FFSetting = {
  id: "money-moves-future-me",
  title: "Fast Forward: future me",
  intro: `Save from 15 to 18, next to year one at a California community college: ${money(CC_FEE)} in fees ($46 a unit, 30 units) plus a made-up ${money(CC_OTHER)} for books and a bus pass.`,
  how: "Set your money move. Guess, then move from 15 to 18.",
  controls: [MM_MOVE],
  model: (c) => {
    const w = n(c, "move");
    return {
      axis: { steps: 36, stops: [12, 24, 36], name: AgeName, tick: (s) => (s % 12 === 0 ? `${15 + s / 12}` : "") },
      kind: "money",
      measure: "Saved",
      series: [
        { id: "five", label: "$5 a week", values: weekly(5), facts: [`By 18: ${money(5 * 52 * 3)}`] },
        { id: "you", label: `$${w} a week`, values: weekly(w), facts: [`By 18: ${money(w * 52 * 3)}`] },
      ],
      goals: [
        { value: CC_FEE + CC_OTHER, label: `Year one, fee paid: ${money(CC_FEE + CC_OTHER)}` },
        { value: CC_OTHER, label: `Year one, fee waived: ${money(CC_OTHER)}` },
      ],
      notes: [
        "Enrollment is $46 a unit; 30 units is a full year here. Books and bus pass are made up. No interest counted.",
        "The California College Promise Grant waives the fee for many students.",
      ],
    };
  },
  predict: {
    question: "Saving $10 a week from 15: do you have year one, fee paid, by 18?",
    options: [
      { id: "17", label: "Yes, by 17" },
      { id: "18", label: "Yes, just before 18" },
      { id: "no", label: "Not by 18" },
    ],
    needs: { move: "10" },
    at: 36,
    answer: () => {
      const m = reach(10, CC_FEE + CC_OTHER);
      return m === null ? "no" : m <= 24 ? "17" : "18";
    },
    explain: () => `$10 a week is ${money(10 * 52 * 3)} by 18. Year one with the fee is ${money(CC_FEE + CC_OTHER)}. With the fee waived, it's ${money(CC_OTHER)}.`,
  },
  tasks: [
    {
      id: "enough",
      label: "Set the least a week that covers year one by 18",
      ask: "Set the smallest weekly move that covers year one, fee paid, by 18. Then lock it in.",
      check: (c) => {
        const best = smallest(MM_MOVE, c, (x) => reach(n(x, "move"), CC_FEE + CC_OTHER) !== null);
        const w = n(c, "move");
        const m = reach(w, CC_FEE + CC_OTHER);
        if (m === null) return { ok: false, why: `$${w} a week is ${money(w * 52 * 3)} by 18, short of ${money(CC_FEE + CC_OTHER)}.` };
        if (c.move !== best) return { ok: false, why: `That works, by ${ageName(m)}. A smaller move gets there too.` };
        return { ok: true, why: `$${w} a week is ${money(w * 52 * 3)} by 18, enough for ${money(CC_FEE + CC_OTHER)}.` };
      },
      proof: (c) => `You set $${c.move} a week: ${money(n(c, "move") * 52 * 3)} by 18, enough for year one with the fee.`,
      hint: "Watch which line reaches the top goal line by 18.",
    },
    {
      id: "waived",
      label: "Work out what the fee waiver changes",
      ask: "At $10 a week, when do you have year one if the fee is waived?",
      needs: { move: "10" },
      needsLabel: "Set $10 a week first.",
      needStep: 36,
      options: () => {
        const m = reach(10, CC_OTHER) ?? 36;
        return [
          { id: "never", label: "Not by 18: it's too much either way", right: false, why: `With the fee waived you need ${money(CC_OTHER)}. $10 a week gets there by ${ageName(m)}.` },
          { id: "right", label: `${AgeName(m)}: without the ${money(CC_FEE)} fee, you need ${money(CC_OTHER)}`, right: true, why: `The waiver takes ${money(CC_FEE)} off what you need to save.` },
          { id: "after", label: "Only at 18: the waiver comes after you apply", right: false, why: `The waiver lowers what you need. Saving the same $10 a week, you get there by ${ageName(m)}.` },
        ];
      },
      proof: () => `You found that with the fee waived, $10 a week covers year one by ${ageName(reach(10, CC_OTHER) ?? 36)}.`,
      hint: "Find where your line crosses the lower goal line.",
    },
    {
      id: "qualify",
      label: "Say how the fee gets waived",
      ask: "Who gets the enrollment fee waived?",
      options: () => [
        { id: "grades", label: "Only students with straight A's", right: false, why: "It's based on money, not grades. Keeping it needs a 2.0 GPA." },
        { id: "right", label: "Students on public benefits, with low income, or need shown on the FAFSA or Dream Act form", right: true, why: "That's the California College Promise Grant." },
        { id: "all", label: "Everyone, and it covers books too", right: false, why: "Not everyone qualifies, and it waives the enrollment fee, not books." },
      ],
      proof: () => "You named who the California College Promise Grant covers: benefits, low income, or need shown on the FAFSA or Dream Act form.",
      hint: "It's a grant based on money.",
    },
  ],
  why: "What you save at 15 can pay for year one.",
  takeaway: "Start your CalKIDS check at CalKIDS.org, or write the day you'll ask the school office.",
  share: { headline: "Future me", detail: "Saw what saving from 15 to 18 covers" },
  yours: "Your plan: write your weekly move, where it goes, and three dated steps toward what you want after high school.",
};

/* 12. Money Sprouts, session 1: weeks to a goal (kid) --------------------- */

const GOALS: Record<string, { name: string; price: number }> = {
  book: { name: "book", price: 8 },
  ball: { name: "ball", price: 12 },
  game: { name: "game", price: 30 },
};
const SPROUT_AMOUNT: Control = {
  id: "amount",
  label: "How much a week",
  options: [
    { id: "2", label: "$2" },
    { id: "3", label: "$3" },
    { id: "5", label: "$5" },
  ],
  initial: "3",
};
const jar = (a: number, weeks: number) => Array.from({ length: weeks + 1 }, (_, w) => a * w);
const weeksTo = (price: number, a: number) => Math.ceil(price / a);

const SPROUTS_GOAL: FFSetting = {
  id: "money-sprouts-goal",
  title: "Fast Forward: weeks to your goal",
  intro: "Pick a goal. Pick how much goes in the jar each week. The prices are pretend.",
  how: "Pick, guess, then move the weeks.",
  kid: true,
  controls: [
    {
      id: "goal",
      label: "Your goal",
      options: [
        { id: "book", label: "Book, $8" },
        { id: "ball", label: "Ball, $12" },
        { id: "game", label: "Game, $30" },
      ],
      initial: "ball",
    },
    SPROUT_AMOUNT,
  ],
  model: (c) => {
    const g = GOALS[c.goal] ?? GOALS.ball;
    const a = n(c, "amount");
    const values = jar(a, 16);
    return {
      axis: weeksAxis(16, [4, 8, 12, 16]),
      kind: "money",
      measure: "In the jar",
      series: [{ id: "jar", label: `Your jar, $${a} a week`, values, reached: weeksTo(g.price, a), reachedLabel: "Got it" }],
      goals: [{ value: g.price, label: `The ${g.name}: $${g.price}` }],
      notes: ["Pretend prices. Real ones are on the tag."],
    };
  },
  predict: {
    question: "$3 a week for the $12 ball. How many weeks?",
    options: [
      { id: "3", label: "3 weeks" },
      { id: "4", label: "4 weeks" },
      { id: "12", label: "12 weeks" },
    ],
    needs: { goal: "ball", amount: "3" },
    at: 4,
    answer: () => "4",
    explain: () => "$3, $6, $9, $12. Four weeks.",
  },
  tasks: [
    {
      id: "count",
      label: "Count the weeks to your goal",
      ask: "How many weeks to your goal? How do you know?",
      needStep: (c) => weeksTo((GOALS[c.goal] ?? GOALS.ball).price, n(c, "amount")),
      options: (c) => {
        const g = GOALS[c.goal] ?? GOALS.ball;
        const a = n(c, "amount");
        const w = weeksTo(g.price, a);
        const short = Math.floor(g.price / a);
        const third =
          short !== w && short > 0
            ? { id: "short", label: `${short} weeks`, right: false, why: `After ${short} weeks you have $${short * a}. Still short of $${g.price}.` }
            : { id: "double", label: `${w * 2} weeks`, right: false, why: `That's twice as long. You have $${g.price} after ${w}.` };
        return [
          { id: "dollar", label: `${g.price} weeks: one for each dollar`, right: false, why: `You put in $${a} a week, not $1.` },
          { id: "right", label: `${w} weeks: $${a} each week until I have $${g.price}`, right: true, why: `After ${w} weeks the jar has $${w * a}.` },
          third,
        ];
      },
      proof: (c) => {
        const g = GOALS[c.goal] ?? GOALS.ball;
        return `You counted it: $${c.amount} a week gets the $${g.price} ${g.name} in ${weeksTo(g.price, n(c, "amount"))} weeks.`;
      },
      hint: "Move the weeks until the jar line reaches the goal line.",
    },
    {
      id: "game",
      label: "Find the least a week for the game in 10 weeks",
      ask: "Pick the game. Find the least a week that gets it in 10 weeks. Then lock it in.",
      check: (c) => {
        const a = n(c, "amount");
        if (c.goal !== "game") return { ok: false, why: "Pick the game first." };
        const w = weeksTo(30, a);
        if (w > 10) return { ok: false, why: `$${a} a week takes ${w} weeks. That's more than 10.` };
        if (a !== 3) return { ok: false, why: `That works, in ${w} weeks. Less a week works too.` };
        return { ok: true, why: "$3 a week: $30 in 10 weeks." };
      },
      proof: () => "You found $3 a week gets the $30 game in 10 weeks, and $2 would take 15.",
      hint: "Pick the game. Try each amount. Count to 10 weeks.",
    },
    {
      id: "first",
      label: "Say when money goes in the jar",
      ask: "When does the money go in the jar?",
      options: () => [
        { id: "end", label: "At the end of the week, if some is left", right: false, why: "By the end of the week, it's often gone." },
        { id: "right", label: "First, on the day it comes", right: true, why: "Jar first, then spend. That's how the weeks fill." },
        { id: "want", label: "When I feel like it", right: false, why: "Some weeks you won't feel like it. Jar first works every week." },
      ],
      proof: () => "You said the jar comes first, on the day money comes.",
      hint: "Think about what happens to money by Friday.",
    },
  ],
  why: "You can get there. Count the weeks.",
  takeaway: "Label the jar, put the first coin in, and draw one square for each week.",
  share: { headline: "Goal set", detail: "Counted the weeks to a goal" },
  yours: "Your jar: write the goal and the price. Draw one square for each week. Fill one in every time.",
};

/* 13. Money Sprouts, session 3: $2 a week or $3 a week (kid) --------------- */

const BIG_GOALS: Record<string, { name: string; price: number }> = {
  book: { name: "book", price: 8 },
  ball: { name: "ball", price: 12 },
  board: { name: "skateboard", price: 24 },
};
const sooner = (price: number) => weeksTo(price, 2) - weeksTo(price, 3);

const SPROUTS_TWO_THREE: FFSetting = {
  id: "money-sprouts-two-or-three",
  title: "Fast Forward: $2 or $3 a week",
  intro: "Two jars. One gets $2 a week. One gets $3 a week. Which gets there first? The prices are pretend.",
  how: "Pick a goal, guess, then move the weeks.",
  kid: true,
  controls: [
    {
      id: "goal",
      label: "Your goal",
      options: [
        { id: "book", label: "Book, $8" },
        { id: "ball", label: "Ball, $12" },
        { id: "board", label: "Skateboard, $24" },
      ],
      initial: "ball",
    },
  ],
  model: (c) => {
    const g = BIG_GOALS[c.goal] ?? BIG_GOALS.ball;
    return {
      axis: weeksAxis(12, [4, 6, 8, 12]),
      kind: "money",
      measure: "In the jar",
      series: [
        { id: "two", label: "$2 a week", values: jar(2, 12), reached: weeksTo(g.price, 2), reachedLabel: "Got it" },
        { id: "three", label: "$3 a week", values: jar(3, 12), reached: weeksTo(g.price, 3), reachedLabel: "Got it" },
      ],
      goals: [{ value: g.price, label: `The ${g.name}: $${g.price}` }],
      notes: ["Pretend prices."],
    };
  },
  predict: {
    question: "The $12 ball. How many weeks sooner with $3 a week?",
    options: [
      { id: "1", label: "1 week" },
      { id: "2", label: "2 weeks" },
      { id: "4", label: "4 weeks" },
    ],
    needs: { goal: "ball" },
    at: 6,
    answer: () => String(sooner(12)),
    explain: () => "$2 a week: 6 weeks. $3 a week: 4 weeks. 2 weeks sooner.",
  },
  tasks: [
    {
      id: "book",
      label: "Count how much sooner for the book",
      ask: "The $8 book. How many weeks sooner with $3 a week?",
      needs: { goal: "book" },
      needsLabel: "Pick the book first.",
      needStep: 4,
      options: () => [
        { id: "two", label: "2 weeks sooner: $3 is more", right: false, why: "After 2 weeks at $3 you have $6. Not $8 yet. It takes 3 weeks." },
        { id: "right", label: "1 week sooner: 4 weeks at $2, 3 weeks at $3", right: true, why: "$2 gets $8 in week 4. $3 gets past $8 in week 3." },
        { id: "none", label: "No sooner: $8 is small", right: false, why: "$3 a week gets there in 3 weeks. $2 takes 4." },
      ],
      proof: () => "You counted it: the $8 book takes 4 weeks at $2 and 3 weeks at $3. One week sooner.",
      hint: "Pick the book. Move to week 3, then week 4.",
    },
    {
      id: "most",
      label: "Find the goal where $3 saves the most weeks",
      ask: "Pick the goal where $3 a week saves the most weeks. Then lock it in.",
      check: (c) => {
        const g = BIG_GOALS[c.goal] ?? BIG_GOALS.ball;
        const best = Object.keys(BIG_GOALS).reduce((a, b) => (sooner(BIG_GOALS[b].price) > sooner(BIG_GOALS[a].price) ? b : a));
        if (c.goal !== best) return { ok: false, why: `For the ${g.name}, $3 saves ${sooner(g.price)} ${sooner(g.price) === 1 ? "week" : "weeks"}. Another goal saves more.` };
        return { ok: true, why: `For the ${g.name}, $3 saves ${sooner(g.price)} weeks. Bigger goals, bigger difference.` };
      },
      proof: () => `You found the $24 skateboard: 12 weeks at $2, 8 weeks at $3. Four weeks sooner.`,
      hint: "Try each goal. Count the weeks between the two lines.",
    },
    {
      id: "wait",
      label: "Pick what helps you wait",
      ask: "You want to spend it now. What helps you wait?",
      options: () => [
        { id: "pocket", label: "Keep the jar in my pocket", right: false, why: "Out of reach is easier. Keep the jar where you can't grab it fast." },
        { id: "right", label: "Look at the chart and say my goal out loud", right: true, why: "Seeing the squares fill up helps you wait." },
        { id: "forget", label: "Forget about the goal for a while", right: false, why: "Saying the goal out loud helps more than forgetting it." },
      ],
      proof: () => "You picked a trick that helps you wait: look at the chart and say the goal out loud.",
      hint: "What do you see on the chart?",
    },
  ],
  why: "A little more each week gets you there sooner.",
  takeaway: "Make your if-then plan for the next time you want to spend it now.",
  share: { headline: "Weeks sooner", detail: "Compared $2 and $3 a week" },
  yours: "Your jar: count the weeks at your amount. Then count them with $1 more. Write both on the chart.",
};

/* 14. In Your Corner, session 3: days missed --------------------------- */

const IYC_DAYS: Control = {
  id: "days",
  label: "Days missed a month",
  options: [
    { id: "1.5", label: "3 every 2 months" },
    { id: "2", label: "2 a month" },
    { id: "3", label: "3 a month" },
  ],
  initial: "2",
};
const DAYS_IN_MONTH = 18;
const daysLine = (d: number) => Array.from({ length: 11 }, (_, m) => d * m);
const crosses = (d: number) => firstStep(daysLine(d), (v) => v >= 18);
const daysWord = (d: number) => (d === 1.5 ? "3 days every 2 months" : `${d} ${d === 1 ? "day" : "days"} a month`);

const IYC_DAYS_MISSED: FFSetting = {
  id: "in-your-corner-days-missed",
  title: "Fast Forward: every day counts",
  intro:
    "Missing at least 10 percent of the school year, about 18 days, is called chronically absent. Excused days count too. A made-up school year: 10 months, about 18 school days a month.",
  how: "Set the days missed. Guess, then move through the school year.",
  controls: [IYC_DAYS],
  model: (c) => {
    const d = n(c, "days");
    const facts = (x: number) => [`${Math.round((x / DAYS_IN_MONTH) * 100)}% of school days`, `Whole year: ${x * 10} days`];
    return {
      axis: { steps: 10, stops: [2, 4, 6, 8, 10], name: (s) => (s === 0 ? "First day" : `Month ${s} of school`), tick: (s) => (s === 0 ? "0" : `Mo ${s}`) },
      kind: "days",
      measure: "Days missed so far",
      series: [
        { id: "one", label: "1 day a month", values: daysLine(1), reached: crosses(1), reachedLabel: "Crosses 18 days", facts: facts(1) },
        { id: "you", label: daysWord(d), values: daysLine(d), reached: crosses(d), reachedLabel: "Crosses 18 days", facts: facts(d) },
      ],
      goals: [{ value: 18, label: "18 days: chronically absent" }],
      notes: ["The child and the year are made up. School years differ; check your school's calendar."],
    };
  },
  predict: {
    question: "Two days a month. When does the year cross 18 days?",
    options: [
      { id: "never", label: "It never does" },
      { id: "9", label: "Month 9" },
      { id: "5", label: "Month 5" },
    ],
    needs: { days: "2" },
    at: 10,
    answer: () => String(crosses(2) ?? "never"),
    explain: () => `2 a month is 18 days by month ${crosses(2)}, and 20 by the end of the year.`,
  },
  tasks: [
    {
      id: "on-track",
      label: "Say whether 2 days a month is on track to cross the line",
      ask: "Two days a month. Is this child on track to be chronically absent?",
      needs: { days: "2" },
      needsLabel: "Set 2 a month first.",
      needStep: 2,
      options: () => [
        { id: "under", label: "No: it's under 18 days until month 9", right: false, why: `The pace is what counts. 2 a month passes 18 by month ${crosses(2)}.` },
        { id: "right", label: "Yes: 2 of about 18 school days is 11 percent, over 10", right: true, why: `At that pace the year ends at 20 days, crossing 18 in month ${crosses(2)}.` },
        { id: "excused", label: "No, if the days are excused", right: false, why: "Excused days count too." },
      ],
      proof: () => `You saw that 2 days a month is 11 percent of school days, on track to cross 18 by month ${crosses(2)}.`,
      hint: "Look at the percent of school days under each line.",
    },
    {
      id: "under-18",
      label: "Set the most days a month that stays under 18",
      ask: "Set the most days missed a month that stays under 18 for the year. Then lock it in.",
      check: (c) => {
        const d = n(c, "days");
        const year = d * 10;
        if (year >= 18) return { ok: false, why: `${daysWord(d)} is ${year} days by the end of the year.` };
        return { ok: true, why: `${daysWord(d)} is ${year} days for the year, under 18.` };
      },
      proof: () => "You found the line: 3 days every 2 months is 15 days a year, under 18. Two a month is 20.",
      hint: "Try each one and read the whole year.",
    },
    {
      id: "fix",
      label: "Choose where the fix starts",
      ask: "Your child is missing days. Where does the fix start?",
      options: () => [
        { id: "wait", label: "Wait to see if it gets better", right: false, why: "Early absences tend to continue." },
        { id: "right", label: "With the one cause behind most missed days", right: true, why: "Health, the bus, housing: start with the one cause behind most of them." },
        { id: "all", label: "Fix every cause at once", right: false, why: "Start with one cause. One fix is easier to keep." },
      ],
      proof: () => "You chose to start with the one cause behind most missed days.",
      hint: "Think about the one thing behind most of the days.",
    },
  ],
  why: "Two days a month doesn't feel like much. Add it up.",
  takeaway: "Count this year's absences in the portal tonight. Write the number and the date.",
  share: { headline: "Every day counts", detail: "Saw when missed days add up to 18" },
  yours: "Your child: count the days missed so far, and the school days so far. Divide. Over 10 percent? Name the one cause.",
};

/* 15. Launch Year, session 1: five roads over 10 years ---------------------- */

interface Road {
  label: string;
  /** Years in school or training. */
  years: number;
  /** Earned each year of school or training (0 if none). */
  during: number;
  /** Paid for school each year. */
  cost: (y: number) => number;
  /** Pay a year after. */
  after: number;
  source: string;
}
const HS = 966 * 52;
const BA = 1578 * 52;
const UNI_COST = 9000;
const ROADS: Record<string, Road> = {
  job: { label: "A job now", years: 0, during: 0, cost: () => 0, after: HS, source: `${money(HS)} a year: the 2025 median with a high school diploma` },
  cc: {
    label: "Community college, then transfer",
    years: 4,
    during: 0,
    cost: (y) => (y < 2 ? CC_FEE : UNI_COST),
    after: BA,
    source: `${money(BA)} a year after: the 2025 median with a bachelor's`,
  },
  uni: { label: "Four-year university", years: 4, during: 0, cost: () => UNI_COST, after: BA, source: `${money(BA)} a year after: the 2025 median with a bachelor's` },
  appr: { label: "Apprenticeship", years: 4, during: 36_000, cost: () => 0, after: 80_000, source: "About $80,000 a year after: the national average for finishers, 2022 to 2023" },
  mil: { label: "Military", years: 0, during: 0, cost: () => 0, after: 32_000, source: "Made-up $32,000 a year. Ask a recruiter for real pay, in writing" },
};
const roadLine = (r: Road) => {
  const out = [0];
  let total = 0;
  for (let y = 0; y < 10; y++) {
    total += y < r.years ? r.during - r.cost(y) : r.after;
    out.push(total);
  }
  return out;
};
const ROAD_OPTIONS = Object.entries(ROADS).map(([id, r]) => ({ id, label: r.label }));

const LY_ROADS: FFSetting = {
  id: "launch-year-five-roads",
  title: "Fast Forward: five roads",
  intro:
    "Five made-up 18-year-olds take five roads. Pay is the real middle figure for each, where there is one. Watch what each earns, minus school costs, up to 28.",
  how: "Pick two roads. Guess, then move through the years.",
  controls: [
    { id: "road1", label: "First road", options: ROAD_OPTIONS, initial: "job" },
    { id: "road2", label: "Second road", options: ROAD_OPTIONS, initial: "uni" },
  ],
  model: (c) => {
    const pick = (id: string, fallback: string) => ({ id: ROADS[id] ? id : fallback, r: ROADS[id] ?? ROADS[fallback] });
    const a = pick(c.road1, "job");
    const b = pick(c.road2, "uni");
    const facts = (r: Road) => [`Years in school or training: ${r.years}`, r.source];
    return {
      axis: ages(18, 10, [2, 4, 6, 10]),
      kind: "money",
      measure: "Earned minus school costs",
      series: [
        { id: `a-${a.id}`, label: a.r.label, values: roadLine(a.r), facts: facts(a.r) },
        { id: `b-${b.id}`, label: b.r.label, values: roadLine(b.r), facts: facts(b.r) },
      ],
      notes: [
        "Medians are middle figures, not promises (dated). The people are made up. School costs after aid ($9,000 a year at a university) are made up; community college is $46 a unit, often waived.",
        "Apprentice pay while training ($36,000) is made up. No pay is counted during school, to keep it simple.",
      ],
    };
  },
  predict: {
    question: "A job now, or a four-year university: who's ahead at 28 in this example?",
    options: [
      { id: "job", label: "The job" },
      { id: "uni", label: "The university" },
      { id: "even", label: "About even" },
    ],
    needs: { road1: "job", road2: "uni" },
    at: 10,
    answer: () => {
      const j = roadLine(ROADS.job)[10];
      const u = roadLine(ROADS.uni)[10];
      return Math.abs(j - u) < 10_000 ? "even" : j > u ? "job" : "uni";
    },
    explain: () =>
      `At 28: about ${roughly(roadLine(ROADS.job)[10])} for the job, ${roughly(roadLine(ROADS.uni)[10])} for the university. But the degree pays ${money(BA - HS)} more every year after.`,
  },
  tasks: [
    {
      id: "ahead",
      label: "Say who's ahead at 28, and why",
      ask: "Job now or four-year university: who's ahead at 28, and why?",
      needs: { road1: "job", road2: "uni" },
      needsLabel: "Set A job now and Four-year university.",
      needStep: 10,
      options: () => {
        const d = roadLine(ROADS.job)[10] - roadLine(ROADS.uni)[10];
        return [
          { id: "uni", label: "The university: a degree always pays more", right: false, why: `Not by 28 here. The job had four more years of pay, and is about ${roughly(d)} ahead.` },
          { id: "right", label: `The job, by about ${roughly(d)}: four more years of pay`, right: true, why: `But the degree pays ${money(BA - HS)} more a year, so the gap keeps shrinking after 28.` },
          { id: "even", label: "Even: they earn the same", right: false, why: `The degree pays ${money(BA - HS)} a year more once it's done; the job started four years sooner.` },
        ];
      },
      proof: () =>
        `You read it right: at 28 the job is about ${roughly(roadLine(ROADS.job)[10] - roadLine(ROADS.uni)[10])} ahead, but the degree pays ${money(BA - HS)} more every year after.`,
      hint: "Move to age 28. Then read each road's pay after.",
    },
    {
      id: "pulls-ahead",
      label: "Find the road with training that passes a job by 28",
      ask: "Set A job now against one road with years of training that pulls ahead of it by 28. Then lock it in.",
      check: (c) => {
        const ids = [c.road1, c.road2];
        if (!ids.includes("job")) return { ok: false, why: "Set A job now as one of the two roads." };
        const other = ids[0] === "job" ? ids[1] : ids[0];
        const r = ROADS[other];
        if (!r || other === "job") return { ok: false, why: "Pick a different second road." };
        if (r.years === 0) return { ok: false, why: `${r.label} has no years of school or training here.` };
        const v = roadLine(r)[10];
        const j = roadLine(ROADS.job)[10];
        if (v <= j) return { ok: false, why: `${r.label} is about ${roughly(v)} at 28, behind the job's ${roughly(j)}.` };
        return { ok: true, why: `${r.label} is about ${roughly(v)} at 28, past the job's ${roughly(j)}: paid while training.` };
      },
      proof: () =>
        `You found the apprenticeship: paid while training, about ${roughly(roadLine(ROADS.appr)[10])} by 28, past a job now at ${roughly(roadLine(ROADS.job)[10])}.`,
      hint: "Keep A job now. Try each road with training against it.",
    },
    {
      id: "finish",
      label: "Say what some college with no degree tells you",
      ask: "Some college, no degree, paid $1,062 a week in 2025. A bachelor's paid $1,578. What does that tell you?",
      options: () => [
        { id: "any", label: "Any college pays like a degree", right: false, why: "Some college with no degree paid $1,062 a week, against $1,578 with a bachelor's." },
        { id: "right", label: "Starting isn't finishing: finishing is what pays", right: true, why: `The gap is ${money((1578 - 1062) * 52)} a year between starting and finishing.` },
        { id: "never", label: "College never pays off", right: false, why: `A finished bachelor's paid ${money(BA - HS)} a year more than a diploma.` },
      ],
      proof: () => `You saw that starting isn't finishing: $1,062 a week with some college, $1,578 with a bachelor's.`,
      hint: "Compare the two weekly figures.",
    },
  ],
  why: "Know what each road costs before your uncle asks.",
  takeaway: "Check your transcript against A-G tonight, or book a counselor meeting with a date.",
  share: { headline: "Roads compared", detail: "Compared roads after high school over 10 years" },
  yours: "Your road: write the first-year cost, the years to finish, and the typical pay after. Ask one adult what road they took.",
};

/* Registry --------------------------------------------------------------- */

export const SETTINGS: Record<string, FFSetting> = Object.fromEntries(
  [
    MF_PAYCHECK,
    MF_PAYOFF,
    MF_LONG,
    CC_SCORE,
    CC_TWELVE,
    KEYS_DOWN,
    KEYS_TIMELINE,
    BTL_FEES,
    SD_PLANS,
    MM_INTEREST,
    MM_FUTURE,
    SPROUTS_GOAL,
    SPROUTS_TWO_THREE,
    IYC_DAYS_MISSED,
    LY_ROADS,
  ].map((s) => [s.id, s])
);

export const DEFAULT_SETTING = MF_PAYCHECK.id;

export function settingFor(config: Record<string, unknown>): FFSetting {
  const id = typeof config.setting === "string" ? config.setting : DEFAULT_SETTING;
  return SETTINGS[id] ?? SETTINGS[DEFAULT_SETTING];
}

export function initialChoices(s: FFSetting): Choices {
  return Object.fromEntries(s.controls.map((c) => [c.id, c.initial]));
}

/** True when every choice in `needs` is set. */
export function meets(c: Choices, needs?: Choices): boolean {
  return !needs || Object.entries(needs).every(([k, v]) => c[k] === v);
}

/** The step a decision or guess needs, on this model's axis. */
export function stepFor(need: number | "end" | ((c: Choices) => number) | undefined, c: Choices, m: Model): number {
  if (need === undefined) return 0;
  if (need === "end") return m.axis.steps;
  return Math.min(m.axis.steps, typeof need === "function" ? need(c) : need);
}

/** A value as text: "$1,234", "12 days", "45%". */
export function formatValue(kind: ValueKind, v: number): string {
  if (kind === "days") {
    const r = Math.round(v * 10) / 10;
    return `${r} ${r === 1 ? "day" : "days"}`;
  }
  if (kind === "percent") return `${Math.round(v)}%`;
  return money(v);
}

/** A value for a chart tick. */
export function formatTick(kind: ValueKind, v: number): string {
  if (kind === "days") return String(Math.round(v));
  if (kind === "percent") return `${Math.round(v)}%`;
  return moneyShort(v);
}
