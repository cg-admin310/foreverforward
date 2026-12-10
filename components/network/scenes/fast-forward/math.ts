// The arithmetic behind "Fast Forward". Every number a learner sees is worked
// out here from a setting's inputs: savings that grow, loans that shrink, fees
// that drag. Nothing is looked up or guessed. Each function returns one value
// per step of the lab's time axis (index 0 is "now").

/** Money put in on a schedule, growing at a yearly rate compounded every period. */
export function saveSeries(o: {
  /** Steps on the time axis (years, months, weeks). */
  steps: number;
  /** Deposit periods in one step (26 paychecks in a year, 1 week in a week). */
  perStep: number;
  /** Put in at the end of each period. */
  deposit: number;
  /** Yearly rate, 0.03 for 3 percent. */
  rate: number;
  /** Periods in a year, for the rate. */
  periodsPerYear: number;
  /** First step with deposits (0 = from now). */
  startStep?: number;
  /** First step with no more deposits (money already in keeps growing). */
  stopStep?: number;
  initial?: number;
}): number[] {
  const { steps, perStep, deposit, rate, periodsPerYear, startStep = 0, stopStep = Infinity, initial = 0 } = o;
  const r = rate / periodsPerYear;
  let bal = initial;
  const out = [bal];
  for (let s = 0; s < steps; s++) {
    for (let k = 0; k < perStep; k++) {
      bal *= 1 + r;
      if (s >= startStep && s < stopStep) bal += deposit;
    }
    out.push(bal);
  }
  return out;
}

/** Total put in by a saveSeries schedule, without growth. */
export function putIn(o: { steps: number; perStep: number; deposit: number; startStep?: number; stopStep?: number }): number {
  const start = o.startStep ?? 0;
  const stop = Math.min(o.stopStep ?? Infinity, o.steps);
  return Math.max(0, stop - start) * o.perStep * o.deposit;
}

/** A lump sum growing once a year at a net rate, plus an optional amount added at each year's end. */
export function yearlyGrowth(o: { years: number; start: number; rate: number; addEachYear?: number }): number[] {
  const out = [o.start];
  let bal = o.start;
  for (let y = 0; y < o.years; y++) {
    bal = bal * (1 + o.rate) + (o.addEachYear ?? 0);
    out.push(bal);
  }
  return out;
}

/** The fixed monthly payment that pays off a loan in n months. */
export function amortPayment(principal: number, yearlyRate: number, months: number): number {
  const r = yearlyRate / 12;
  if (r === 0) return principal / months;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

export interface Debt {
  name: string;
  balance: number;
  /** Yearly rate, 0.22 for 22 percent. */
  rate: number;
  /** Minimum payment a month, kept the same each month (a simplification). */
  min: number;
}

export interface PayoffResult {
  /** Total still owed at the end of each month (index 0 = now). */
  owed: number[];
  totalPaid: number;
  interest: number;
  /** Month the last debt is paid off, or null if not within the months run. */
  doneMonth: number | null;
  /** Month each debt was paid off, by name. */
  paidOff: Record<string, number | null>;
}

/**
 * Pay a list of debts month by month. "none": each debt gets its minimum and
 * nothing more. "rate" (highest rate first) and "balance" (smallest balance
 * first): every minimum is paid, and the extra, plus each minimum freed when a
 * debt is paid off, goes to the first debt still open in that order.
 */
export function payoff(debts: Debt[], extra: number, order: "none" | "rate" | "balance", months: number): PayoffResult {
  const bal = debts.map((d) => d.balance);
  const sorted = debts
    .map((d, i) => ({ d, i }))
    .sort((a, b) => (order === "balance" ? a.d.balance - b.d.balance : b.d.rate - a.d.rate))
    .map((x) => x.i);
  const budget = debts.reduce((s, d) => s + d.min, 0) + (order === "none" ? 0 : extra);
  const paidOff: Record<string, number | null> = Object.fromEntries(debts.map((d) => [d.name, null]));
  let totalPaid = 0;
  let interest = 0;
  let doneMonth: number | null = null;
  const owed = [bal.reduce((s, b) => s + b, 0)];
  for (let m = 1; m <= months; m++) {
    debts.forEach((d, i) => {
      if (bal[i] <= 0) return;
      const int = (bal[i] * d.rate) / 12;
      bal[i] += int;
      interest += int;
    });
    let left = budget;
    debts.forEach((d, i) => {
      if (bal[i] <= 0) return;
      const pay = Math.min(bal[i], d.min);
      bal[i] -= pay;
      left -= pay;
      totalPaid += pay;
    });
    if (order !== "none") {
      for (const i of sorted) {
        if (left <= 0) break;
        if (bal[i] <= 0) continue;
        const pay = Math.min(bal[i], left);
        bal[i] -= pay;
        left -= pay;
        totalPaid += pay;
      }
    }
    debts.forEach((d, i) => {
      if (bal[i] < 0.005) bal[i] = 0;
      if (bal[i] === 0 && paidOff[d.name] === null) paidOff[d.name] = m;
    });
    const total = bal.reduce((s, b) => s + b, 0);
    owed.push(total);
    if (total === 0 && doneMonth === null) doneMonth = m;
  }
  return { owed, totalPaid, interest, doneMonth, paidOff };
}

/** One loan paid with a fixed payment: interest paid so far at the end of each year. */
export function loanInterestByYear(principal: number, yearlyRate: number, years: number): { payment: number; interest: number[] } {
  const months = years * 12;
  const payment = amortPayment(principal, yearlyRate, months);
  let bal = principal;
  let interest = 0;
  const out = [0];
  for (let m = 1; m <= months; m++) {
    const int = (bal * yearlyRate) / 12;
    interest += int;
    bal = bal + int - Math.min(payment, bal + int);
    if (m % 12 === 0) out.push(interest);
  }
  return { payment, interest: out };
}

/* Student loans: the two plans whose rules the course gives (Quick wins, Student Debt, Sorted) */

/**
 * RAP's monthly payment: 1 to 10 percent of yearly income (each $10,000 adds
 * 1 percent, 10 percent over $100,000; $10,000 or less pays $10 a month),
 * divided by 12, minus $50 for each dependent, never under $10.
 */
export function rapPayment(agi: number, dependents: number): number {
  if (agi <= 10_000) return 10;
  const pct = Math.min(10, Math.floor(agi / 10_000));
  return Math.max(10, (agi * pct) / 100 / 12 - 50 * dependents);
}

export interface PlanResult {
  /** Balance owed at the end of each year (index 0 = now). */
  owed: number[];
  payment: number;
  totalPaid: number;
  /** Year it was paid off, or null if not paid off by the end. */
  paidYear: number | null;
  /** Left at the end and forgiven (RAP, after 360 payments). */
  forgiven: number;
}

/**
 * RAP, month by month, income kept the same (a simplification). Unpaid
 * interest is waived for each on-time payment. The balance goes down by at
 * least $50 a month, or by the full payment if it's under $50. After 360
 * payments, what's left is forgiven.
 */
export function rapPlan(balance: number, yearlyRate: number, agi: number, dependents: number): PlanResult {
  const payment = rapPayment(agi, dependents);
  let bal = balance;
  let totalPaid = 0;
  let paidYear: number | null = null;
  const owed = [bal];
  for (let m = 1; m <= 360; m++) {
    if (bal > 0) {
      const int = (bal * yearlyRate) / 12;
      if (bal + int <= payment) {
        totalPaid += bal + int;
        bal = 0;
      } else {
        totalPaid += payment;
        const toPrincipal = Math.max(payment - int, Math.min(50, payment));
        bal = Math.max(0, bal - toPrincipal);
      }
      if (bal === 0 && paidYear === null) paidYear = Math.ceil(m / 12);
    }
    if (m % 12 === 0) owed.push(bal);
  }
  return { owed, payment, totalPaid, paidYear, forgiven: bal };
}

/** Tiered Standard's payoff years by balance: 10 under $25,000, 15 under $50,000, 20 under $100,000, else 25. */
export function tieredYears(balance: number): number {
  if (balance < 25_000) return 10;
  if (balance < 50_000) return 15;
  if (balance < 100_000) return 20;
  return 25;
}

/** Tiered Standard: a fixed payment of at least $50 that pays the loan off in its set years. Run for `years` on the axis. */
export function tieredPlan(balance: number, yearlyRate: number, years: number): PlanResult {
  const term = tieredYears(balance);
  const payment = Math.max(50, amortPayment(balance, yearlyRate, term * 12));
  let bal = balance;
  let totalPaid = 0;
  let paidYear: number | null = null;
  const owed = [bal];
  for (let m = 1; m <= years * 12; m++) {
    if (bal > 0) {
      const int = (bal * yearlyRate) / 12;
      const pay = Math.min(payment, bal + int);
      totalPaid += pay;
      bal = bal + int - pay;
      if (bal < 0.005) bal = 0;
      if (bal === 0 && paidYear === null) paidYear = Math.ceil(m / 12);
    }
    if (m % 12 === 0) owed.push(bal);
  }
  return { owed, payment, totalPaid, paidYear, forgiven: 0 };
}

/* Helpers */

/** First step where a test passes, or null. */
export function firstStep(values: number[], test: (v: number) => boolean): number | null {
  const i = values.findIndex(test);
  return i < 0 ? null : i;
}

/** Whole dollars: "$1,234". With cents only when they aren't zero. */
export function money(n: number, cents = false): string {
  const v = cents ? Math.round(n * 100) / 100 : Math.round(n);
  const showCents = cents && Math.abs(v % 1) > 0.001;
  const s = Math.abs(v).toLocaleString("en-US", {
    minimumFractionDigits: showCents ? 2 : 0,
    maximumFractionDigits: showCents ? 2 : 0,
  });
  return `${v < 0 ? "-" : ""}$${s}`;
}

/** Rounded for prose: "$227,000", "$6,500", "$390". */
export function roughly(n: number): string {
  const a = Math.abs(n);
  const step = a >= 100_000 ? 1000 : a >= 10_000 ? 100 : a >= 1000 ? 10 : 1;
  return money(Math.round(n / step) * step);
}

/** Short money for chart ticks: "$12k", "$1.5k", "$500". */
export function moneyShort(n: number): string {
  const a = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (a >= 1_000_000) return `${sign}$${trim(a / 1_000_000)}m`;
  if (a >= 1000) return `${sign}$${trim(a / 1000)}k`;
  return `${sign}$${Math.round(a)}`;
}

function trim(n: number): string {
  return n >= 10 ? String(Math.round(n)) : String(Math.round(n * 10) / 10);
}

/** "1 year", "2 years 3 months", "7 months". */
export function monthsAsYears(m: number): string {
  const y = Math.floor(m / 12);
  const r = m % 12;
  const ys = y ? `${y} ${y === 1 ? "year" : "years"}` : "";
  const ms = r ? `${r} ${r === 1 ? "month" : "months"}` : "";
  return [ys, ms].filter(Boolean).join(" ") || "0 months";
}
