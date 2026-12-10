// "The Month": live one made-up month on a set amount of money, stop by stop
// (a payday, a bill, a surprise), not day by day. At each stop the learner
// picks what to do: what to pay, the minimum or more, move money to savings
// now or later, call a company before a bill is late. Fees land when a bill
// is late or checking goes below zero (or, where overdraft is off, the card
// is declined). At the end: what got paid, the fees, what's in savings.
//
// The engine here is pure (no React), so it can be checked on its own. Each
// setting is one month: its money, bills, stops and three checklist items.
// Everything is invented: people, businesses, prices, fees and dates. Real
// rules (pay deductions, minimum wage, CalFresh) come from the course text.

export type Tone = "ok" | "wrong" | "info";
export type StopKind = "pay" | "bill" | "surprise" | "want" | "money" | "work" | "end";

export interface Line {
  label: string;
  amount: number;
  /** Money moved out (taken home, not a cost of running things). */
  transfer?: boolean;
}

export interface Bill {
  id: string;
  name: string;
  amount: number;
  /** Day of the month it's due. */
  due: number;
  /** The late fee if it's paid after the due day (sample). 0: none. */
  lateFee: number;
}

/** Things that happen on their own when a stop is reached. */
export interface Arrival {
  /** Money in (a paycheck, cash). A money move, if one is set, runs on each. */
  income?: Line[];
  /** Cups sold at the price the learner set (or `flat` cups at that price, for an order). */
  sell?: { label: string; cups: number; flat?: boolean }[];
  /** On a pay day: the owner's set pay moves to the second pot. */
  payYou?: boolean;
  /** Bills paid on their own (autopay). */
  bills?: string[];
  /** Everyday costs paid on their own (groceries, bus fare, supplies). */
  costs?: Line[];
}

export interface Choice {
  id: string;
  /** May hold {left}, {save} or {owed}. */
  label: string;
  tone: Tone;
  /** Why, in one or two short sentences. Shown when it's picked. */
  why: string;
  /** Paid from the main pot. */
  spend?: Line;
  /** Paid from savings. */
  fromSave?: Line;
  /** Bills paid in full from the main pot. */
  pay?: string[];
  /** Bills paid in full from savings. */
  paySave?: string[];
  /** Called ahead: the bill is paid at stop `to`, with no fee. */
  move?: { bill: string; to: string };
  /** Left late: the bill is paid at stop `to`, with its late fee. */
  late?: { bill: string; to: string };
  /** Moved to savings now. "rest": everything left in the main pot. */
  save?: number | "rest";
  /** Put on the card: what's owed grows. */
  card?: Line;
  /** Paid toward the card. "all": the whole balance. */
  debt?: number | "all";
  /** A money move that runs on every money-in from now on (this stop's included). */
  rule?: { amount?: number; share?: number };
  /** The owner's pay, moved on each pay day. */
  payPlan?: number;
  /** The price a cup, and how many cups sell for every 10 at $1. */
  price?: { each: number; demand: number };
  /** Cups sold because of this choice. */
  sell?: { label: string; cups: number; flat?: boolean };
  /** Costs that land at a later stop. */
  defer?: { line: Line; to: string }[];
  /** Money that comes in at a later stop. */
  later?: { line: Line; to: string };
}

export interface Stop {
  id: string;
  day: number;
  kind: StopKind;
  title: string;
  /** What's going on, in one or two short sentences. May hold {left}, {save}, {owed}. */
  text: string;
  arrive?: Arrival;
  /** Empty: nothing to decide here, just "Next". */
  choices: Choice[];
  /** "Show me": the choice to point at. */
  best?: string;
  /** "Show me": what to weigh, without giving the answer away. */
  hint: string;
}

export interface MonthTask {
  id: string;
  label: string;
  /** Ticks when one of these is picked at that stop, first time, with no fee or decline. */
  at?: { stop: string; choices: string[] };
  /** Ticks when the month is over and this holds. */
  end?: (st: MonthState) => boolean;
  /** What the learner did, with the real values. */
  proof: (st: MonthState) => string;
}

export interface MonthSetting {
  id: string;
  title: string;
  /** The made-up situation, before the first pick. Under 40 words. */
  intro: string;
  how: string;
  /** Heading over the month on the stage. */
  who: string;
  kid?: boolean;
  business?: boolean;
  pots: { main: string; save: string };
  /** Overdraft fee each time a payment takes the main pot below zero (sample). null: overdraft is off, so it's declined. */
  overdraftFee: number | null;
  start: {
    main: number;
    save: number;
    owed?: number;
    rule?: { amount?: number; share?: number };
  };
  days: number;
  bills: Bill[];
  stops: Stop[];
  tasks: MonthTask[];
  why: string;
  takeaway: string;
  share: { headline: string; detail: string };
  /** What to do with your own month, shown when the list is done. */
  yours: string;
}

/* The engine ---------------------------------------------------------------- */

export type BillStatus = "due" | "paid" | "moved" | "late" | "paid-moved" | "paid-late" | "unpaid";

export interface LogEntry {
  day: number;
  text: string;
  /** + in, − out. 0 for a note. */
  amount: number;
  kind: "in" | "out" | "pay" | "fee" | "save" | "declined" | "note";
}

export interface MonthState {
  /** Index of the current stop. stops.length: the month is over. */
  at: number;
  main: number;
  save: number;
  owed: number;
  rule: { amount: number; share: number };
  payPlan: number;
  paidYou: number;
  paidYouTimes: number;
  price: { each: number; demand: number };
  bills: Record<string, BillStatus>;
  /** Bills paid late or moved: the stop they get paid at. */
  billTo: Record<string, string>;
  pending: { line: Line; to: string; dir: "out" | "in" }[];
  fees: Line[];
  declined: number;
  log: LogEntry[];
  /** The choice made at each stop. */
  picks: Record<string, string>;
  /** Stops where a pick was declined first. */
  missed: Record<string, boolean>;
  /** Fees a pick caused, by stop. */
  feeAt: Record<string, number>;
  /** Moved to savings on the day money came in (a money move, or a save at a pay stop). */
  movedFirst: number;
  /** Saved from what was left at the end. */
  savedLast: number;
  /** Paid from savings. */
  usedSave: number;
  moneyIn: number;
  /** Spent from the main pot (not counting fees or moves to savings). */
  costs: number;
  /** What happened on reaching the current stop: fees, declines, and its log lines. */
  arrival: { fees: number; declined: number; from: number };
}

export const r2 = (n: number) => Math.round(n * 100) / 100;

/** $1,200, $335.43, −$40. */
export function money(n: number): string {
  const v = r2(Math.abs(n));
  const whole = Number.isInteger(v);
  const s = v.toLocaleString("en-US", {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${n < 0 ? "−" : ""}$${s}`;
}

const OVERDRAFT = "Overdraft fee (sample)";

function billOf(s: MonthSetting, id: string): Bill {
  const b = s.bills.find((x) => x.id === id);
  if (!b) throw new Error(`The Month: no bill "${id}" in ${s.id}`);
  return b;
}

export function stopAt(s: MonthSetting, st: MonthState): Stop | null {
  return s.stops[st.at] ?? null;
}

export function isOver(s: MonthSetting, st: MonthState): boolean {
  return st.at >= s.stops.length;
}

function clone(st: MonthState): MonthState {
  return {
    ...st,
    rule: { ...st.rule },
    price: { ...st.price },
    bills: { ...st.bills },
    billTo: { ...st.billTo },
    pending: st.pending.map((p) => ({ ...p, line: { ...p.line } })),
    fees: st.fees.map((f) => ({ ...f })),
    log: st.log.map((l) => ({ ...l })),
    picks: { ...st.picks },
    missed: { ...st.missed },
    feeAt: { ...st.feeAt },
    arrival: { ...st.arrival },
  };
}

/** Money out of the main pot. Returns the fee it caused (0 when overdraft is off: callers check first). */
function out(s: MonthSetting, st: MonthState, day: number, line: Line, kind: LogEntry["kind"] = "out"): number {
  st.main = r2(st.main - line.amount);
  st.log.push({ day, text: line.label, amount: -line.amount, kind });
  if (kind === "out") st.costs = r2(st.costs + line.amount);
  if (s.overdraftFee !== null && st.main < 0) {
    const fee = s.overdraftFee;
    st.main = r2(st.main - fee);
    st.fees.push({ label: OVERDRAFT, amount: fee });
    st.log.push({ day, text: OVERDRAFT, amount: -fee, kind: "fee" });
    return fee;
  }
  return 0;
}

/** With overdraft off, a payment bigger than the main pot is declined. */
function declines(s: MonthSetting, st: MonthState, amount: number): boolean {
  return s.overdraftFee === null && amount > st.main + 0.001;
}

function decline(st: MonthState, day: number, label: string) {
  st.declined += 1;
  st.log.push({ day, text: label, amount: 0, kind: "declined" });
}

function toSave(st: MonthState, day: number, amount: number, text: string, first: boolean) {
  st.save = r2(st.save + amount);
  if (first) st.movedFirst = r2(st.movedFirst + amount);
  else st.savedLast = r2(st.savedLast + amount);
  st.log.push({ day, text, amount, kind: "save" });
}

/** Money in, then the money move (if one is set). */
function moneyIn(s: MonthSetting, st: MonthState, day: number, line: Line) {
  st.main = r2(st.main + line.amount);
  st.moneyIn = r2(st.moneyIn + line.amount);
  st.log.push({ day, text: line.label, amount: line.amount, kind: "in" });
  runRule(s, st, day, line.amount);
}

function runRule(s: MonthSetting, st: MonthState, day: number, amount: number) {
  const move = st.rule.amount > 0 ? Math.min(st.rule.amount, amount) : r2(amount * st.rule.share);
  if (move <= 0) return;
  // A money move never goes through when the money isn't there.
  if (move > st.main + 0.001) return;
  st.main = r2(st.main - move);
  toSave(st, day, move, `Money move to ${s.pots.save.toLowerCase()}`, true);
}

function sell(st: MonthState, s: MonthSetting, day: number, x: { label: string; cups: number; flat?: boolean }) {
  const cups = x.flat ? x.cups : Math.round(x.cups * st.price.demand);
  const amount = r2(cups * st.price.each);
  moneyIn(s, st, day, { label: `${x.label}: ${cups} at ${money(st.price.each)}`, amount });
}

/** Pay a bill from main or savings; late adds its fee. */
function payBill(s: MonthSetting, st: MonthState, day: number, id: string, from: "main" | "save", late: boolean): number {
  const b = billOf(s, id);
  let fee = 0;
  if (from === "save") {
    st.save = r2(st.save - b.amount);
    st.usedSave = r2(st.usedSave + b.amount);
    st.log.push({ day, text: `${b.name} (from ${s.pots.save.toLowerCase()})`, amount: -b.amount, kind: "out" });
    st.costs = r2(st.costs + b.amount);
  } else {
    fee += out(s, st, day, { label: b.name, amount: b.amount });
  }
  if (late && b.lateFee > 0) {
    st.main = r2(st.main - b.lateFee);
    st.fees.push({ label: `${b.name} late fee (sample)`, amount: b.lateFee });
    st.log.push({ day, text: `${b.name} late fee (sample)`, amount: -b.lateFee, kind: "fee" });
    fee += b.lateFee;
  }
  return fee;
}

/** Reach the current stop: everything that happens on its own. */
function arrive(s: MonthSetting, st: MonthState): MonthState {
  const stop = stopAt(s, st);
  st.arrival = { fees: 0, declined: 0, from: st.log.length };
  if (!stop) return st;
  const day = stop.day;
  const a: Arrival = stop.arrive ?? {};
  let fees = 0;
  const declinedBefore = st.declined;

  for (const line of a.income ?? []) moneyIn(s, st, day, line);
  for (const x of a.sell ?? []) sell(st, s, day, x);
  for (const p of st.pending.filter((p) => p.to === stop.id && p.dir === "in")) moneyIn(s, st, day, p.line);

  if (a.payYou && st.payPlan > 0) {
    if (declines(s, st, st.payPlan)) decline(st, day, "Your pay");
    else {
      fees += out(s, st, day, { label: "Your pay", amount: st.payPlan }, "pay");
      st.save = r2(st.save + st.payPlan);
      st.paidYou = r2(st.paidYou + st.payPlan);
      st.paidYouTimes += 1;
    }
  }

  const bills = [
    ...(a.bills ?? []).map((id) => ({ id, late: false })),
    ...Object.entries(st.billTo)
      .filter(([, to]) => to === stop.id)
      .map(([id]) => ({ id, late: st.bills[id] === "late" })),
  ];
  for (const { id, late } of bills) {
    const b = billOf(s, id);
    if (declines(s, st, b.amount + (late ? b.lateFee : 0))) {
      decline(st, day, b.name);
      st.bills[id] = "unpaid";
    } else {
      const moved = st.bills[id] === "moved";
      fees += payBill(s, st, day, id, "main", late);
      st.bills[id] = late ? "paid-late" : moved ? "paid-moved" : "paid";
    }
    delete st.billTo[id];
  }

  const outs = [...st.pending.filter((p) => p.to === stop.id && p.dir === "out").map((p) => p.line), ...(a.costs ?? [])];
  for (const line of outs) {
    if (declines(s, st, line.amount)) decline(st, day, line.label);
    else fees += out(s, st, day, line);
  }
  st.pending = st.pending.filter((p) => p.to !== stop.id);

  st.arrival = { fees, declined: st.declined - declinedBefore, from: st.arrival.from };
  return st;
}

export function startMonth(s: MonthSetting): MonthState {
  const st: MonthState = {
    at: 0,
    main: s.start.main,
    save: s.start.save,
    owed: s.start.owed ?? 0,
    rule: { amount: s.start.rule?.amount ?? 0, share: s.start.rule?.share ?? 0 },
    payPlan: 0,
    paidYou: 0,
    paidYouTimes: 0,
    price: { each: 1, demand: 1 },
    bills: Object.fromEntries(s.bills.map((b) => [b.id, "due" as BillStatus])),
    billTo: {},
    pending: [],
    fees: [],
    declined: 0,
    log: [],
    picks: {},
    missed: {},
    feeAt: {},
    movedFirst: 0,
    savedLast: 0,
    usedSave: 0,
    moneyIn: 0,
    costs: 0,
    arrival: { fees: 0, declined: 0, from: 0 },
  };
  return arrive(s, st);
}

/** Why a choice can't be picked (only savings it doesn't have): the amount in savings, or null. */
export function lockedBy(s: MonthSetting, st: MonthState, c: Choice): number | null {
  const fromSave = (c.fromSave?.amount ?? 0) + (c.paySave ?? []).reduce((t, id) => t + billOf(s, id).amount, 0);
  return fromSave > st.save + 0.001 ? st.save : null;
}

/** What a choice takes out of the main pot right now. */
function mainOut(s: MonthSetting, st: MonthState, c: Choice): number {
  let t = (c.spend?.amount ?? 0) + (c.pay ?? []).reduce((x, id) => x + billOf(s, id).amount, 0);
  if (typeof c.save === "number") t += c.save;
  if (c.debt === "all") t += st.owed;
  else if (typeof c.debt === "number") t += c.debt;
  return r2(t);
}

export type ChooseResult =
  | { kind: "done"; st: MonthState; fees: number }
  | { kind: "declined"; st: MonthState; had: number }
  | { kind: "locked" };

export function choose(s: MonthSetting, prev: MonthState, choiceId: string): ChooseResult {
  const stop = stopAt(s, prev);
  const c = stop?.choices.find((x) => x.id === choiceId);
  if (!stop || !c || prev.picks[stop.id]) return { kind: "locked" };
  if (lockedBy(s, prev, c) !== null) return { kind: "locked" };
  const st = clone(prev);
  const day = stop.day;

  // Overdraft off: too much out is declined, and it counts as a miss here.
  const need = mainOut(s, st, c);
  if (s.overdraftFee === null && need > st.main + 0.001) {
    st.missed[stop.id] = true;
    decline(st, day, c.spend?.label ?? "Payment");
    return { kind: "declined", st, had: prev.main };
  }

  let fees = 0;
  if (c.price) st.price = { ...c.price };
  if (c.spend) fees += out(s, st, day, c.spend, c.spend.transfer ? "pay" : "out");
  if (c.sell) sell(st, s, day, c.sell);
  if (c.fromSave) {
    st.save = r2(st.save - c.fromSave.amount);
    st.usedSave = r2(st.usedSave + c.fromSave.amount);
    st.costs = r2(st.costs + c.fromSave.amount);
    st.log.push({ day, text: `${c.fromSave.label} (from ${s.pots.save.toLowerCase()})`, amount: -c.fromSave.amount, kind: "out" });
  }
  for (const id of c.pay ?? []) {
    fees += payBill(s, st, day, id, "main", false);
    st.bills[id] = "paid";
  }
  for (const id of c.paySave ?? []) {
    payBill(s, st, day, id, "save", false);
    st.bills[id] = "paid";
  }
  if (c.move) {
    st.bills[c.move.bill] = "moved";
    st.billTo[c.move.bill] = c.move.to;
    st.log.push({ day, text: `${billOf(s, c.move.bill).name}: moved by a call`, amount: 0, kind: "note" });
  }
  if (c.late) {
    st.bills[c.late.bill] = "late";
    st.billTo[c.late.bill] = c.late.to;
    st.log.push({ day, text: `${billOf(s, c.late.bill).name}: not paid, now late`, amount: 0, kind: "note" });
  }
  if (c.card) {
    st.owed = r2(st.owed + c.card.amount);
    st.costs = r2(st.costs + c.card.amount);
    st.log.push({ day, text: `${c.card.label} (on the card)`, amount: 0, kind: "note" });
  }
  if (c.debt !== undefined) {
    const amount = c.debt === "all" ? st.owed : Math.min(c.debt, st.owed);
    fees += out(s, st, day, { label: "Card payment", amount }, "pay");
    st.owed = r2(st.owed - amount);
  }
  if (c.rule) {
    st.rule = { amount: c.rule.amount ?? 0, share: c.rule.share ?? 0 };
    // It starts with the money that came in at this stop.
    const here = (stop.arrive?.income ?? []).reduce((t, l) => t + l.amount, 0);
    if (here > 0) runRule(s, st, day, here);
  }
  if (c.save !== undefined) {
    const amount = c.save === "rest" ? Math.max(0, st.main) : c.save;
    if (amount > 0) {
      const first = c.save !== "rest";
      st.main = r2(st.main - amount);
      toSave(st, day, amount, `Moved to ${s.pots.save.toLowerCase()}`, first);
      if (s.overdraftFee !== null && st.main < 0) {
        st.main = r2(st.main - s.overdraftFee);
        st.fees.push({ label: OVERDRAFT, amount: s.overdraftFee });
        st.log.push({ day, text: OVERDRAFT, amount: -s.overdraftFee, kind: "fee" });
        fees += s.overdraftFee;
      }
    }
  }
  if (c.payPlan !== undefined) st.payPlan = c.payPlan;
  for (const d of c.defer ?? []) st.pending.push({ line: { ...d.line }, to: d.to, dir: "out" });
  if (c.later) st.pending.push({ line: { ...c.later.line }, to: c.later.to, dir: "in" });

  st.picks[stop.id] = c.id;
  st.feeAt[stop.id] = fees;
  return { kind: "done", st, fees };
}

/** Go on to the next stop (or the end of the month). */
export function next(s: MonthSetting, prev: MonthState): MonthState {
  const st = clone(prev);
  st.at += 1;
  if (st.at >= s.stops.length) {
    st.arrival = { fees: 0, declined: 0, from: st.log.length };
    return st;
  }
  return arrive(s, st);
}

/** Fill {main} (as is), {left} (never below $0), {save}, {owed} in a label or text. */
export function fill(text: string, st: MonthState): string {
  return text
    .replace(/\{main\}/g, money(st.main))
    .replace(/\{left\}/g, money(Math.max(0, st.main)))
    .replace(/\{save\}/g, money(st.save))
    .replace(/\{owed\}/g, money(st.owed));
}

export function totalFees(st: MonthState): number {
  return r2(st.fees.reduce((t, f) => t + f.amount, 0));
}

export function taskEarned(s: MonthSetting, st: MonthState, t: MonthTask): boolean {
  if (t.at) {
    const p = st.picks[t.at.stop];
    return !!p && t.at.choices.includes(p) && !st.missed[t.at.stop] && !st.feeAt[t.at.stop];
  }
  if (t.end) return isOver(s, st) && t.end(st);
  return false;
}

/** One line of the end summary for the "last try" comparison. */
export interface RunSummary {
  fees: number;
  save: number;
  owed: number;
  declined: number;
  left: number;
}

export function summarize(st: MonthState): RunSummary {
  return { fees: totalFees(st), save: st.save, owed: st.owed, declined: st.declined, left: st.main };
}

/**
 * The month as this run lived it, up to (and arriving at) one stop: the same
 * picks replayed through the engine. Null if the stop isn't in this month.
 */
export function replayTo(s: MonthSetting, st: MonthState, stopId: string): MonthState | null {
  const idx = s.stops.findIndex((x) => x.id === stopId);
  if (idx < 0) return null;
  let cur = startMonth(s);
  for (let i = 0; i < idx; i++) {
    const pick = st.picks[s.stops[i].id];
    if (pick) {
      const res = choose(s, cur, pick);
      if (res.kind === "done") cur = res.st;
    }
    cur = next(s, cur);
  }
  return cur;
}

/** Days on the calendar that have something on them. */
export function calendarMarks(s: MonthSetting): Record<number, StopKind> {
  const marks: Record<number, StopKind> = {};
  for (const b of s.bills) marks[b.due] = "bill";
  for (const stop of s.stops) marks[stop.day] = stop.kind;
  return marks;
}

/* Money Forward: a month on a set paycheck (session 1), and the same month
   with a cushion (session 3). Same bills, same flat tire. ------------------ */

const MF_BILLS: Bill[] = [
  { id: "rent", name: "Rent", amount: 1000, due: 1, lateFee: 0 },
  { id: "lights", name: "Light bill", amount: 120, due: 12, lateFee: 15 },
  { id: "childcare", name: "Child care", amount: 300, due: 16, lateFee: 0 },
  { id: "car", name: "Car payment", amount: 320, due: 17, lateFee: 0 },
  { id: "phone", name: "Phone", amount: 65, due: 25, lateFee: 0 },
];

const GROCERIES = (week: number): Line => ({ label: `Groceries and gas (week ${week})`, amount: 90 });

function mfStops(cushion: boolean): Stop[] {
  return [
    {
      id: "payday-1",
      day: 1,
      kind: "pay",
      title: "Payday",
      text: "Andre's $1,200 check landed. Rent went out on its own. The next check is the 15th.",
      arrive: { income: [{ label: "Paycheck", amount: 1200 }], bills: ["rent"], costs: [GROCERIES(1)] },
      choices: [
        {
          id: "auto25",
          label: "Move $25 every payday, starting now",
          rule: { amount: 25 },
          tone: "ok",
          why: "Small and automatic. $125 is left, and next week's groceries and gas are $90.",
        },
        {
          id: "big",
          label: "Move $100 to savings now",
          save: 100,
          tone: "wrong",
          why: "That leaves $50, and next week's groceries and gas are $90. Start small enough that a short week still covers it.",
        },
        {
          id: "later",
          label: "Save what's left at the end of the month",
          tone: "info",
          why: "Okay. On the 30th you'll see what's left to save.",
        },
      ],
      best: "auto25",
      hint: "Look at what's left for two weeks. Pick a move that still fits.",
    },
    {
      id: "tire",
      day: 9,
      kind: "surprise",
      title: "A flat tire",
      text: "Andre's tire is flat, and he drives to work. A new one is $140 (sample).",
      arrive: { costs: [GROCERIES(2)] },
      choices: [
        {
          id: "cushion",
          label: "Pay $140 from savings",
          fromSave: { label: "New tire", amount: 140 },
          tone: "ok",
          why: "That's what the cushion is for. The tire is an errand, not a crisis.",
        },
        {
          id: "checking",
          label: "Pay $140 from checking",
          spend: { label: "New tire", amount: 140 },
          tone: "info",
          why: "Paid. Checking had enough this time.",
        },
        {
          id: "card",
          label: "Put $140 on the card",
          card: { label: "New tire", amount: 140 },
          tone: "info",
          why: cushion
            ? "No fee today. But the cushion was there for this, and now Andre owes $140 more, with interest."
            : "No fee today. But Andre owes $140 more, and the card charges interest on it.",
        },
        {
          id: "bus",
          label: "Take the bus till payday ($30), then buy the tire",
          spend: { label: "Bus and rides till payday", amount: 30 },
          defer: [{ line: { label: "New tire", amount: 140 }, to: "payday-2" }],
          tone: "info",
          why: "No fee and no debt. It costs time this week, and the tire comes out of the next check.",
        },
      ],
      best: cushion ? "cushion" : "bus",
      hint: cushion ? "Andre has a cushion now. What is it for?" : "Is there $140 in checking? What else could get him to work?",
    },
    {
      id: "lights",
      day: 12,
      kind: "bill",
      title: "Light bill due",
      text: "The light bill is $120, due today. Checking has {main}. Payday is the 15th.",
      choices: [
        {
          id: "pay",
          label: "Pay $120 now",
          pay: ["lights"],
          tone: "info",
          why: "Paid on time.",
        },
        {
          id: "call",
          label: "Call and ask to move it to the 15th",
          move: { bill: "lights", to: "payday-2" },
          tone: "ok",
          why: "In this made-up month, they move it to payday. No late fee, and the lights stay on.",
        },
        {
          id: "late",
          label: "Let it go late and pay on the 15th",
          late: { bill: "lights", to: "payday-2" },
          tone: "wrong",
          why: "Late costs a $15 fee (sample). A call before the due date costs nothing to try.",
        },
        ...(cushion
          ? [
              {
                id: "cushion",
                label: "Pay $120 from savings",
                paySave: ["lights"],
                tone: "info" as Tone,
                why: "It works. A free call would have kept the cushion for real surprises.",
              },
            ]
          : []),
      ],
      best: "call",
      hint: "Is there $120 in checking? If not, what can Andre do before it's late?",
    },
    {
      id: "payday-2",
      day: 15,
      kind: "pay",
      title: "Payday",
      text: cushion
        ? "The second check landed. Child care and the car payment went out on their own. The cushion is at {save}."
        : "The second check landed. Child care and the car payment went out on their own.",
      arrive: { income: [{ label: "Paycheck", amount: 1200 }], bills: ["childcare", "car"], costs: [GROCERIES(3)] },
      choices: [
        {
          id: "refill",
          label: cushion ? "Move $100 back to the cushion now" : "Move $100 to savings now",
          save: 100,
          tone: cushion ? "ok" : "info",
          why: cushion
            ? "Refilled on payday, before the month can use it. The next surprise finds it there."
            : "Moved before the week starts. Make sure the bills ahead still fit.",
        },
        {
          id: "later",
          label: "Save what's left at the end of the month",
          tone: "info",
          why: "Okay. On the 30th you'll see what's left.",
        },
      ],
      best: cushion ? "refill" : "later",
      hint: cushion
        ? "The cushion paid for the tire. When is the best time to put money back?"
        : "Check what's still coming: the card, the phone, groceries. Then decide.",
    },
    {
      id: "card",
      day: 22,
      kind: "bill",
      title: "Card bill",
      text: "Andre owes {owed} on the card. The minimum is $30, due today. Checking has {main}.",
      choices: [
        { id: "min", label: "Pay the $30 minimum", debt: 30, tone: "info", why: "The card stays current. The rest keeps charging interest." },
        { id: "more", label: "Pay $100", debt: 100, tone: "info", why: "More than the minimum means less interest next month." },
        { id: "all", label: "Pay it all ({owed})", debt: "all", tone: "info", why: "Paid off. No more interest on it." },
      ],
      best: "min",
      hint: "The phone bill and a week of groceries are still coming. Pay what fits.",
    },
    {
      id: "weekend",
      day: 24,
      kind: "want",
      title: "A birthday dinner",
      text: "His cousin's birthday dinner is Saturday; Andre's share is $50. The phone bill went out on its own.",
      arrive: { bills: ["phone"], costs: [GROCERIES(4)] },
      choices: [
        { id: "go", label: "Go to the dinner ($50)", spend: { label: "Birthday dinner", amount: 50 }, tone: "info", why: "A good night. It came out of what was left for the month." },
        { id: "card-call", label: "Send a card and call her ($5)", spend: { label: "Birthday card", amount: 5 }, tone: "info", why: "Still there for her, for $5." },
      ],
      best: "card-call",
      hint: "Look at checking after the phone and groceries. Either can be right.",
    },
    {
      id: "month-end",
      day: 30,
      kind: "end",
      title: "Month's end",
      text: "The month is done. Checking has {main}.",
      choices: [
        { id: "rest", label: "Move what's left ({left}) to savings", save: "rest", tone: "ok", why: "Saved. Look at how it compares with what moved on payday." },
        { id: "keep", label: "Leave it in checking", tone: "info", why: "It's there for next month." },
      ],
      best: "rest",
      hint: "The month is over. Where should what's left go?",
    },
  ];
}

const MF_SHARED = {
  how: "Step through the month. At each stop, pick what Andre does.",
  who: "Andre's month (sample)",
  pots: { main: "Checking", save: "Savings" },
  overdraftFee: 35,
  days: 30,
  bills: MF_BILLS,
};

const MONEY_FORWARD: MonthSetting = {
  ...MF_SHARED,
  id: "money-forward-month",
  title: "The Month: one paycheck, one surprise",
  intro:
    "Andre is made up. He's paid $1,200 on the 1st and the 15th, after taxes. Rent, child care, the car and the lights come due. So does a flat tire. Sample numbers.",
  start: { main: 40, save: 0, owed: 600 },
  stops: mfStops(false),
  tasks: [
    {
      id: "payday-move",
      label: "Set a payday move small enough for a short week",
      at: { stop: "payday-1", choices: ["auto25"] },
      proof: () => "You set $25 to move every payday and kept $125 for the next two weeks.",
    },
    {
      id: "call-ahead",
      label: "Call before a bill goes late",
      at: { stop: "lights", choices: ["call"] },
      proof: () => "You called before the 12th and moved the $120 light bill to payday. No late fee.",
    },
    {
      id: "no-fees",
      label: "Finish the month with $0 in fees",
      end: (st) => st.fees.length === 0,
      proof: (st) => `You finished the month with $0 in fees and ${money(st.save)} in savings.`,
    },
  ],
  why: "Most months, some of your money leaves without asking you.",
  takeaway: "Find one fee from last month in your banking app, and stop it this week.",
  share: { headline: "$0 in fees", detail: "Lived a whole month on one paycheck without a late or overdraft fee" },
  yours:
    "Now yours: list your bills and due dates. Mark the ones due before your next payday. Find one fee from last month and stop it.",
};

const MONEY_FORWARD_CUSHION: MonthSetting = {
  ...MF_SHARED,
  id: "money-forward-cushion",
  title: "The Month again: with a cushion",
  intro:
    "Same month, same flat tire. This time Andre starts with a $400 cushion in savings. Sample numbers.",
  start: { main: 40, save: 400, owed: 600 },
  stops: mfStops(true),
  tasks: [
    {
      id: "cushion",
      label: "Cover the surprise from the cushion",
      at: { stop: "tire", choices: ["cushion"] },
      proof: () => "You paid the $140 tire from the cushion. No fee and no new debt.",
    },
    {
      id: "refill",
      label: "Refill the cushion on payday",
      at: { stop: "payday-2", choices: ["refill"] },
      proof: () => "You moved $100 back to the cushion on payday, before the month could use it.",
    },
    {
      id: "no-fees-cushion",
      label: "Finish with $0 in fees and no new debt",
      end: (st) => st.fees.length === 0 && st.owed <= 600,
      proof: (st) => `You finished with $0 in fees, no new debt, and ${money(st.save)} in the cushion.`,
    },
  ],
  why: "A flat tire shouldn't become a payday loan.",
  takeaway: "Name your cushion account tonight and put in a first deposit of any size.",
  share: { headline: "Crisis to errand", detail: "Handled a surprise from a cushion, with no fees and no new debt" },
  yours:
    "Now yours: set a cushion goal, name the account (\"Car fund,\" \"Rent gap\"), and make a first deposit of any size.",
};

/* First Paycheck (self-paced): a teen's part-time paycheck month. The
   course's own stub: 20 hours at $18.42 is $368.40, and $335.43 lands. ------- */

const BUS_LUNCH = (week: number): Line => ({ label: `Bus fare and lunch (week ${week})`, amount: 30 });

const FIRST_PAYCHECK: MonthSetting = {
  id: "first-paycheck-month",
  title: "The Month: your first paychecks",
  intro:
    "A made-up month at a part-time job in Los Angeles, at $18.42 an hour. Paid twice a month. Overdraft is off, so a payment you can't cover is declined. Sample numbers.",
  how: "Set your split on the first payday. Then live the month and see if it holds.",
  who: "Your first month of paychecks (sample)",
  pots: { main: "Checking", save: "Goal" },
  overdraftFee: null,
  start: { main: 15, save: 0 },
  days: 30,
  bills: [],
  stops: [
    {
      id: "payday-1",
      day: 5,
      kind: "pay",
      title: "Your first paycheck",
      text: "20 hours at $18.42 is $368.40. After Social Security, Medicare and SDI, $335.43 lands. Your split repeats every payday.",
      arrive: { income: [{ label: "Paycheck (20 hours)", amount: 335.43 }], costs: [BUS_LUNCH(1)] },
      choices: [
        {
          id: "fifty",
          label: "$50 of every check to my goal",
          rule: { amount: 50 },
          tone: "ok",
          why: "Set once, it moves every payday. $270 still covers bus fare and lunch.",
        },
        {
          id: "most",
          label: "$300 to my goal now",
          save: 300,
          tone: "wrong",
          why: "That leaves about $20, and bus fare and lunch are $30 a week. Start small enough that a short week still covers it.",
        },
        { id: "later", label: "Save what's left at the end of the month", tone: "info", why: "Okay. On the 30th you'll see what's left." },
      ],
      best: "fifty",
      hint: "What do you need before the next check? Pick a split that leaves that.",
    },
    {
      id: "family",
      day: 9,
      kind: "money",
      title: "Helping at home",
      text: "Your mom asks if you can put $40 toward the phone bill at home this month.",
      arrive: { costs: [BUS_LUNCH(2)] },
      choices: [
        { id: "yes", label: "Yes, $40", spend: { label: "Phone bill at home", amount: 40 }, tone: "info", why: "Helping at home is a real line on your money page." },
        { id: "no", label: "Not this month", tone: "info", why: "Your call. It's worth a talk about what you can give, and when." },
      ],
      best: "yes",
      hint: "Look at checking first. Either can be right.",
    },
    {
      id: "shoes",
      day: 12,
      kind: "want",
      title: "Shoes you've wanted",
      text: "The shoes you've had your eye on drop Friday: $120 (sample). Checking has {main}.",
      choices: [
        { id: "buy", label: "Buy them ($120)", spend: { label: "New shoes", amount: 120 }, tone: "info", why: "Bought. Check what's left for the rest of the month." },
        { id: "wait", label: "Wait. Add them to my goal list", tone: "info", why: "They'll still be there. Your money is too." },
      ],
      best: "wait",
      hint: "Look at checking and what's still coming this month.",
    },
    {
      id: "work-shoes",
      day: 16,
      kind: "surprise",
      title: "Work shoes split",
      text: "Your work shoes split. You need non-slip shoes for your shifts: $45 (sample).",
      arrive: { costs: [BUS_LUNCH(3)] },
      choices: [
        { id: "checking", label: "Pay $45 from checking", spend: { label: "Non-slip work shoes", amount: 45 }, tone: "ok", why: "Work costs come first: no shoes, no shifts." },
        { id: "goal", label: "Pay $45 from my goal", fromSave: { label: "Non-slip work shoes", amount: 45 }, tone: "ok", why: "It works. Your goal waits a little, and you keep your shifts." },
        {
          id: "skip",
          label: "Skip a shift till payday",
          defer: [{ line: { label: "Less pay: one 4-hour shift missed", amount: 67.08 }, to: "payday-2" }],
          tone: "wrong",
          why: "A missed 4-hour shift costs about $67 in pay. That's more than the shoes.",
        },
      ],
      best: "checking",
      hint: "Which costs more: the shoes, or the shift you'd miss without them?",
    },
    {
      id: "payday-2",
      day: 20,
      kind: "pay",
      title: "Payday, short week",
      text: "Your hours got cut to 12, so this check is $201.26. Friends want food Saturday: $25.",
      arrive: { income: [{ label: "Paycheck (12 hours)", amount: 201.26 }], costs: [BUS_LUNCH(4)] },
      choices: [
        { id: "go", label: "Go ($25)", spend: { label: "Food with friends", amount: 25 }, tone: "info", why: "A good Saturday, from money you had." },
        { id: "pass", label: "Pass this time", tone: "info", why: "Kept $25. There'll be another Saturday." },
      ],
      best: "go",
      hint: "A short check. Look at checking, then decide.",
    },
    {
      id: "month-end",
      day: 30,
      kind: "end",
      title: "Month's end",
      text: "The month is done. Checking has {main}.",
      choices: [
        { id: "rest", label: "Move what's left ({left}) to my goal", save: "rest", tone: "ok", why: "Saved. Compare it with what moved on payday." },
        { id: "keep", label: "Keep it in checking", tone: "info", why: "It's there for next month." },
      ],
      best: "rest",
      hint: "The month is over. Where should what's left go?",
    },
  ],
  tasks: [
    {
      id: "split",
      label: "Set a split that still covers a short week",
      at: { stop: "payday-1", choices: ["fifty"] },
      proof: () => "You set $50 of every check to go to your goal and kept $270 for the weeks ahead.",
    },
    {
      id: "work-shoes",
      label: "Keep your shifts when the work shoes split",
      at: { stop: "work-shoes", choices: ["checking", "goal"] },
      proof: () => "You got the $45 work shoes and kept every shift.",
    },
    {
      id: "goal-100",
      label: "Finish with $100 or more in your goal, nothing declined",
      end: (st) => st.declined === 0 && st.save >= 100,
      proof: (st) => `You finished with nothing declined and ${money(st.save)} in your goal.`,
    },
  ],
  why: "Your paycheck goes further when it has a plan before it lands.",
  takeaway: "Set your split tonight: a set amount to your goal, the day after payday.",
  share: { headline: "Split set", detail: "Ran a month of paychecks with a split that held through a short week" },
  yours:
    "Now yours: write your split on \"My Paycheck Plan\": for me now, for my goal, for family if you choose. Set it for the day after payday.",
};

/* Money Moves: a teen month with no paycheck (session 1), and the same month
   with the system in place (session 6). Same cracked screen. ---------------- */

function mmStops(system: boolean): Stop[] {
  const birthday: Stop = system
    ? {
        id: "birthday",
        day: 2,
        kind: "money",
        title: "Birthday money, and a DM",
        text: "Your aunt gives you $40. Your money move sent a quarter to your goal on its own. Then a DM: send $20 now, get $200 back by Friday.",
        arrive: { income: [{ label: "Birthday cash from your aunt", amount: 40 }] },
        choices: [
          { id: "pause", label: "Use my pause rule: don't send, block, report", tone: "ok", why: "Who's getting paid? Not you. Your pause rule kept $20." },
          { id: "send", label: "Send $20", spend: { label: "Sent to a stranger", amount: 20 }, tone: "wrong", why: "That $20 is gone. A stranger who promises 10 times back by Friday is the one getting paid." },
        ],
        best: "pause",
        hint: "Before you send money to anyone online, what's your pause rule?",
      }
    : {
        id: "birthday",
        day: 2,
        kind: "money",
        title: "Birthday money",
        text: "Your aunt gives you $40. More money will show up this month, but you don't know when.",
        arrive: { income: [{ label: "Birthday cash from your aunt", amount: 40 }] },
        choices: [
          {
            id: "quarter",
            label: "A quarter of all money in goes to my goal, the day it lands",
            rule: { share: 0.25 },
            tone: "ok",
            why: "That's a money move by hand: the first thing you do when money comes in. $10 goes now.",
          },
          { id: "later", label: "Spend now, save what's left at the end", tone: "info", why: "Okay. On the 30th you'll see what's left." },
          { id: "all", label: "All $40 to my goal", save: 40, tone: "info", why: "Saved. Nothing's left to spend until more comes in." },
        ],
        best: "quarter",
        hint: "Money doesn't come on a schedule this month. What happens each time it lands?",
      };
  return [
    birthday,
    {
      id: "food",
      day: 6,
      kind: "want",
      title: "After school",
      text: "Friends are getting food after school. Your share is $12. You have {left} to spend.",
      choices: [
        { id: "buy", label: "Go ($12)", spend: { label: "Food with friends", amount: 12 }, tone: "info", why: "A good afternoon, from money you had." },
        { id: "skip", label: "Not today", tone: "info", why: "Kept $12. Your call." },
      ],
      best: "buy",
      hint: "Look at what you have to spend. Either can be right.",
    },
    {
      id: "babysit",
      day: 10,
      kind: "money",
      title: "Babysitting",
      text: "You babysit for a neighbor: $30. Then a game you like goes on sale for $20.",
      arrive: { income: [{ label: "Babysitting", amount: 30 }] },
      choices: [
        { id: "buy", label: "Buy the game ($20)", spend: { label: "Game on sale", amount: 20 }, tone: "info", why: "Bought, from money you had." },
        { id: "wait", label: "Wait", tone: "info", why: "Kept $20. It may go on sale again." },
      ],
      best: "wait",
      hint: "Something is coming in week 3. Do you want room for it?",
    },
    {
      id: "screen",
      day: 17,
      kind: "surprise",
      title: "Cracked screen",
      text: "You sell a pair of sneakers for $45. Then you drop your phone, and the screen cracks. Repair: $60 (sample).",
      arrive: { income: [{ label: "Sold a pair of sneakers", amount: 45 }] },
      choices: [
        { id: "spend", label: "Pay $60 from spending money", spend: { label: "Screen repair", amount: 60 }, tone: "ok", why: "Fixed, from money you had. Your goal keeps growing." },
        { id: "goal", label: "Pay $60 from my goal", fromSave: { label: "Screen repair", amount: 60 }, tone: "info", why: "Fixed. Your goal takes a step back." },
        {
          id: "wait",
          label: "Use it cracked till more money comes in",
          defer: [{ line: { label: "Screen repair", amount: 60 }, to: "resale" }],
          tone: "info",
          why: "It still works. The repair waits for the next money in.",
        },
      ],
      best: "spend",
      hint: "Look at your spending money. Can it cover $60 without touching your goal?",
    },
    {
      id: "resale",
      day: 24,
      kind: "money",
      title: "More money in",
      text: "Another babysitting night ($30) and another pair of sneakers sold ($25). A hoodie you like is $35.",
      arrive: {
        income: [
          { label: "Babysitting", amount: 30 },
          { label: "Sold sneakers", amount: 25 },
        ],
      },
      choices: [
        { id: "buy", label: "Buy the hoodie ($35)", spend: { label: "Hoodie", amount: 35 }, tone: "info", why: "Bought, from money you had." },
        { id: "wait", label: "Wait", tone: "info", why: "Kept $35." },
      ],
      best: "wait",
      hint: "Look at what you have to spend, and what's in your goal.",
    },
    {
      id: "month-end",
      day: 30,
      kind: "end",
      title: "Month's end",
      text: "The month is done. You have {left} to spend and {save} in your goal.",
      choices: [
        { id: "rest", label: "Move what's left ({left}) to my goal", save: "rest", tone: "ok", why: "Saved. Compare it with what your money move did." },
        { id: "keep", label: "Keep it to spend", tone: "info", why: "It's there for next month." },
      ],
      best: "rest",
      hint: "The month is over. Where should what's left go?",
    },
  ];
}

const MM_SHARED = {
  who: "Your month, no paycheck (sample)",
  pots: { main: "Spending money", save: "Goal" },
  overdraftFee: null,
  days: 30,
  bills: [] as Bill[],
};

const MONEY_MOVES: MonthSetting = {
  ...MM_SHARED,
  id: "money-moves-uneven",
  title: "The Month: money with no schedule",
  intro:
    "No paycheck this month. Money just shows up: birthday cash, babysitting, sneakers you resell. Overdraft is off, so a payment you can't cover is declined. Sample numbers.",
  how: "At each stop, decide what gets spent, what waits, and what goes to your goal.",
  start: { main: 10, save: 0 },
  stops: mmStops(false),
  tasks: [
    {
      id: "money-move",
      label: "Set a money move for the day money lands",
      at: { stop: "birthday", choices: ["quarter"] },
      proof: () => "You set a quarter of all money in to go to your goal the day it lands. $10 moved right away.",
    },
    {
      id: "screen",
      label: "Fix the screen without touching your goal",
      at: { stop: "screen", choices: ["spend"] },
      proof: () => "You paid the $60 screen from spending money and kept your goal growing.",
    },
    {
      id: "goal-40",
      label: "Finish with $40 or more in your goal, nothing declined",
      end: (st) => st.declined === 0 && st.save >= 40,
      proof: (st) => `You finished with nothing declined and ${money(st.save)} in your goal.`,
    },
  ],
  why: "Money that shows up at random goes fast unless it has a place.",
  takeaway: "Price your goal tonight and set up its separate place.",
  share: { headline: "Goal growing", detail: "Ran a month of uneven money with a money move and a cracked screen" },
  yours:
    "Now yours: name your goal, give it a price and a date, and decide your money move: what goes to the goal each time money lands.",
};

const MONEY_MOVES_SYSTEM: MonthSetting = {
  ...MM_SHARED,
  id: "money-moves-system",
  title: "The Month again: your system on",
  intro:
    "Same kind of month, same cracked screen. This time your system is on: a quarter of all money in goes to your goal on its own, and $60 is already there. Sample numbers.",
  how: "Live the month. Watch what your system does without you.",
  start: { main: 10, save: 60, rule: { share: 0.25 } },
  stops: mmStops(true),
  tasks: [
    {
      id: "pause-rule",
      label: "Use your pause rule on a money DM",
      at: { stop: "birthday", choices: ["pause"] },
      proof: () => "You used your pause rule on a \"$20 into $200\" DM and kept your $20.",
    },
    {
      id: "screen-system",
      label: "Fix the screen without touching your goal",
      at: { stop: "screen", choices: ["spend"] },
      proof: () => "You paid the $60 screen from spending money, and your money move kept running.",
    },
    {
      id: "goal-grew",
      label: "Finish with more in your goal than the $60 you started with",
      end: (st) => st.declined === 0 && st.save > 60,
      proof: (st) => `You finished with nothing declined and your goal up from $60 to ${money(st.save)}.`,
    },
  ],
  why: "Next time money comes in, your system moves it before you do.",
  takeaway: "Check your money move ran this week, and leave it running.",
  share: { headline: "On autopilot", detail: "Ran a month with the system on: a money move, a pause rule, a cracked screen" },
  yours:
    "Now yours: check your money move ran since session 3, keep your pause rule where you'll see it, and finish \"My Money Moves.\"",
};

/* Money Sprouts: a kid's month of $5 a week (session 2), and a lemonade
   stand month (session 4). Tiny amounts, simple choices. -------------------- */

const MONEY_SPROUTS: MonthSetting = {
  id: "money-sprouts-kid",
  title: "The Month: $5 a week",
  intro: "You get $5 every week. Your goal is a kite. It costs $12. Pretend money.",
  how: "Each stop, pick what to do. Watch your jar.",
  who: "Your month (pretend money)",
  kid: true,
  pots: { main: "Spending money", save: "Goal jar" },
  overdraftFee: null,
  start: { main: 0, save: 0 },
  days: 30,
  bills: [],
  stops: [
    {
      id: "week-1",
      day: 1,
      kind: "money",
      title: "Money day",
      text: "You get $5. What goes in the jar first?",
      arrive: { income: [{ label: "Weekly money", amount: 5 }] },
      choices: [
        { id: "two", label: "$2 in the jar first, every week", rule: { amount: 2 }, tone: "ok", why: "Jar first. Now it happens every week." },
        { id: "spend", label: "Spend first. Jar later.", tone: "info", why: "Okay. Let's see what's left later." },
      ],
      best: "two",
      hint: "Your goal is $12. What goes in the jar first?",
    },
    {
      id: "truck-1",
      day: 6,
      kind: "want",
      title: "Ice cream truck",
      text: "The ice cream truck is here. Ice cream is $3. You have {left}.",
      choices: [
        { id: "buy", label: "Buy one ($3)", spend: { label: "Ice cream", amount: 3 }, tone: "info", why: "Yum. That was $3 of spending money." },
        { id: "no", label: "Not today", tone: "info", why: "You kept your $3." },
      ],
      best: "buy",
      hint: "Do you have $3 to spend? Your jar is safe either way.",
    },
    {
      id: "birthday",
      day: 12,
      kind: "money",
      title: "Your birthday",
      text: "Money day, and Grandma gives you $10 for your birthday.",
      arrive: {
        income: [
          { label: "Weekly money", amount: 5 },
          { label: "Birthday money from Grandma", amount: 10 },
        ],
      },
      choices: [
        { id: "half", label: "Put $5 more in the jar", save: 5, tone: "ok", why: "Some for the jar. Some to enjoy." },
        { id: "toy", label: "Buy a toy car ($8)", spend: { label: "Toy car", amount: 8 }, tone: "info", why: "Fun. The kite takes longer." },
        { id: "keep", label: "Keep it to spend later", tone: "info", why: "Okay. It's in your spending money." },
      ],
      best: "half",
      hint: "Birthday money is extra. How could it help the kite?",
    },
    {
      id: "truck-2",
      day: 20,
      kind: "want",
      title: "The truck again",
      text: "Money day. Then the ice cream truck comes back. Ice cream is $3. You have {left}.",
      arrive: { income: [{ label: "Weekly money", amount: 5 }] },
      choices: [
        { id: "buy", label: "Buy one ($3)", spend: { label: "Ice cream", amount: 3 }, tone: "info", why: "Yum. Your jar is still there." },
        { id: "no", label: "Not today", tone: "info", why: "You kept your $3." },
      ],
      best: "buy",
      hint: "Look at your spending money. Your jar is safe either way.",
    },
    {
      id: "month-end",
      day: 29,
      kind: "end",
      title: "End of the month",
      text: "Two more money days. Your jar has {save}. You have {left} to spend.",
      arrive: {
        income: [
          { label: "Weekly money (week 4)", amount: 5 },
          { label: "Weekly money (week 5)", amount: 5 },
        ],
      },
      choices: [
        { id: "rest", label: "Put my spending money in the jar too", save: "rest", tone: "ok", why: "All in the jar. Count it up." },
        { id: "keep", label: "Keep it to spend", tone: "info", why: "Okay. It's yours to spend." },
      ],
      best: "rest",
      hint: "Is the kite in reach? Count your jar.",
    },
  ],
  tasks: [
    {
      id: "jar-first",
      label: "Put money in the jar first",
      at: { stop: "week-1", choices: ["two"] },
      proof: () => "You put $2 in the jar first, every week.",
    },
    {
      id: "birthday-split",
      label: "Use some birthday money for your goal",
      at: { stop: "birthday", choices: ["half"] },
      proof: () => "You put $5 more of your birthday money in the jar.",
    },
    {
      id: "kite",
      label: "Get the jar to $12 for the kite",
      end: (st) => st.save >= 12,
      proof: (st) => `Your jar has ${money(st.save)}. The $12 kite is yours.`,
    },
  ],
  why: "Jar first, and your goal comes faster.",
  takeaway: "Tonight, write your family's jar rule: how much goes in first.",
  share: { headline: "Jar first", detail: "Saved for a kite with $5 a week, ice cream and all" },
  yours: "Now yours: write your jar rule on \"Our Savings Plan.\" Follow it on the day money comes.",
};

const LEMONADE: MonthSetting = {
  id: "money-sprouts-lemonade",
  title: "The Month: a lemonade stand",
  intro:
    "Run a lemonade stand on Saturdays this month. Lemons, sugar and cups cost $4 a Saturday. You start with $4 from your jar. Pretend money.",
  how: "Set a price, then decide what to do each week. See what's left after costs.",
  who: "Your lemonade stand (pretend money)",
  kid: true,
  business: true,
  pots: { main: "Cash box", save: "Goal jar" },
  overdraftFee: null,
  start: { main: 4, save: 0 },
  days: 30,
  bills: [],
  stops: [
    {
      id: "price",
      day: 5,
      kind: "work",
      title: "Set your price",
      text: "Supplies for one Saturday cost $4. How much for a cup?",
      choices: [
        {
          id: "p50",
          label: "50¢ a cup: about 15 cups sell",
          price: { each: 0.5, demand: 1.5 },
          tone: "wrong",
          why: "15 cups is $7.50. Take off $4: $3.50 left. $1 a cup leaves more.",
        },
        { id: "p1", label: "$1 a cup: about 10 cups sell", price: { each: 1, demand: 1 }, tone: "ok", why: "10 cups is $10. Take off $4: $6 left. That's the most." },
        {
          id: "p3",
          label: "$3 a cup: about 3 cups sell",
          price: { each: 3, demand: 0.3 },
          tone: "wrong",
          why: "3 cups is $9. Take off $4: $5 left. Fewer people buy, and $1 a cup leaves more.",
        },
      ],
      best: "p1",
      hint: "For each price: cups times price. Then take away $4. Which leaves most?",
    },
    {
      id: "sat-1",
      day: 6,
      kind: "work",
      title: "First Saturday",
      text: "Sunny. People are thirsty. Pay yourself first?",
      arrive: { sell: [{ label: "Cups sold", cups: 10 }], costs: [{ label: "Lemons, sugar and cups", amount: 4 }] },
      choices: [
        { id: "jar", label: "Put $2 in the jar now", save: 2, tone: "ok", why: "Jar first. The rest runs the stand." },
        { id: "keep", label: "Keep it all in the cash box", tone: "info", why: "Okay. Count it at the end." },
      ],
      best: "jar",
      hint: "What goes in the jar first?",
    },
    {
      id: "sat-2",
      day: 13,
      kind: "work",
      title: "A big order",
      text: "Another sunny Saturday. Then a neighbor buys five cups for a party.",
      arrive: {
        sell: [
          { label: "Cups sold", cups: 10 },
          { label: "Five cups for a neighbor", cups: 5, flat: true },
        ],
        costs: [
          { label: "Lemons, sugar and cups", amount: 4 },
          { label: "More lemons and cups for the order", amount: 2 },
        ],
      },
      choices: [],
      hint: "Tap Next.",
    },
    {
      id: "rain",
      day: 20,
      kind: "surprise",
      title: "Rainy Saturday",
      text: "It's raining. Not many people walk by. Maybe 2 cups would sell.",
      choices: [
        {
          id: "open",
          label: "Open anyway: buy $4 of supplies",
          spend: { label: "Lemons, sugar and cups", amount: 4 },
          sell: { label: "Cups sold in the rain", cups: 2, flat: true },
          tone: "wrong",
          why: "Two cups don't pay for $4 of supplies.",
        },
        { id: "closed", label: "Stay closed today", tone: "ok", why: "You saved $4 of lemons for a sunny day." },
      ],
      best: "closed",
      hint: "2 cups. What do they make? What do supplies cost?",
    },
    {
      id: "sat-4",
      day: 27,
      kind: "work",
      title: "Last Saturday",
      text: "Sunny again. The last Saturday of the month.",
      arrive: { sell: [{ label: "Cups sold", cups: 10 }], costs: [{ label: "Lemons, sugar and cups", amount: 4 }] },
      choices: [],
      hint: "Tap Next.",
    },
    {
      id: "month-end",
      day: 30,
      kind: "end",
      title: "Count it up",
      text: "The cash box has {main}. Your time counts too: you worked the stand all month.",
      choices: [
        { id: "jar", label: "Put what's left in the jar ({left})", save: "rest", tone: "ok", why: "In the jar. That's what the stand earned." },
        { id: "treat", label: "Buy a treat ($5)", spend: { label: "Treat", amount: 5 }, tone: "info", why: "A treat for your work." },
      ],
      best: "jar",
      hint: "Where should what's left go?",
    },
  ],
  tasks: [
    {
      id: "price",
      label: "Pick the price that leaves the most after costs",
      at: { stop: "price", choices: ["p1"] },
      proof: () => "You picked $1 a cup: about 10 cups, $10 in, $6 left after $4 of supplies.",
    },
    {
      id: "rain",
      label: "Decide about the rainy Saturday",
      at: { stop: "rain", choices: ["closed"] },
      proof: () => "You stayed closed in the rain and saved $4 of supplies.",
    },
    {
      id: "whats-left",
      label: "Finish with money left after costs, in your jar",
      end: (st) => st.declined === 0 && st.picks["month-end"] === "jar" && st.moneyIn > st.costs,
      proof: (st) => `You sold ${money(st.moneyIn)}, spent ${money(st.costs)} on supplies, and put ${money(st.save)} in your jar.`,
    },
  ],
  why: "If you sold something, how much would you really keep?",
  takeaway: "Tonight, pick one small way to earn toward your goal, with an adult.",
  share: { headline: "What's left", detail: "Ran a lemonade stand for a month and counted what was left after costs" },
  yours: "Now yours: pick one small way to earn toward the goal, if you want to. Write what it costs and what you'd charge.",
};

/* Own It: a business month (session 3). Business money in one place; pay
   yourself a set amount on a set day. --------------------------------------- */

const GAS = (week: number): Line => ({ label: `Gas for the van (week ${week})`, amount: 60 });

const OWN_IT: MonthSetting = {
  id: "own-it-business",
  title: "The Month: a business month",
  intro:
    "You run a made-up mobile car detailing business. Jobs pay $120 each. Business money lives in its own account. Supplies run out, a customer pays late, and a slow week hits. Sample numbers.",
  how: "At each stop, decide what to restock, what waits, and what you pay yourself.",
  who: "Your detailing business: one month (sample)",
  business: true,
  pots: { main: "Business account", save: "Paid to you" },
  overdraftFee: 35,
  start: { main: 150, save: 0 },
  days: 30,
  bills: [{ id: "insurance", name: "Business insurance", amount: 120, due: 22, lateFee: 25 }],
  stops: [
    {
      id: "plan",
      day: 1,
      kind: "pay",
      title: "Your pay plan",
      text: "Two jobs done: $240 in. How do you pay yourself this month?",
      arrive: { income: [{ label: "Two jobs", amount: 240 }], costs: [GAS(1)] },
      choices: [
        { id: "set", label: "$300 on the 15th and the 30th", payPlan: 300, tone: "ok", why: "A set amount on a set day. Home gets a steady check; the business keeps the rest." },
        { id: "whenever", label: "Take money out when home needs it", tone: "info", why: "Okay. Watch what's left in the business." },
        {
          id: "now",
          label: "Take $250 home now",
          spend: { label: "Taken out for home", amount: 250, transfer: true },
          tone: "wrong",
          why: "That leaves $80 to run the business, and supplies are low. Pay yourself a set amount on a set day.",
        },
      ],
      best: "set",
      hint: "What does the business need this month? What does home need, and when?",
    },
    {
      id: "restock",
      day: 5,
      kind: "work",
      title: "Out of supplies",
      text: "You're out of wax and towels. Restock is $90 (sample). Three jobs are booked this week.",
      choices: [
        {
          id: "now",
          label: "Restock now ($90)",
          spend: { label: "Wax and towels", amount: 90 },
          later: { line: { label: "Three jobs", amount: 360 }, to: "week-2" },
          tone: "ok",
          why: "Restocked. Three jobs at $120 is $360 in.",
        },
        {
          id: "wait",
          label: "Wait till next week",
          later: { line: { label: "One job (the only one you had supplies for)", amount: 120 }, to: "week-2" },
          tone: "wrong",
          why: "No supplies, no jobs. Waiting cost two jobs: far more than the $90 restock.",
        },
      ],
      best: "now",
      hint: "What do three jobs bring in? What does the restock cost?",
    },
    {
      id: "week-2",
      day: 10,
      kind: "money",
      title: "Home asks",
      text: "The jobs are paid. Then the car insurance at home is due: $150.",
      arrive: { costs: [GAS(2)] },
      choices: [
        { id: "take", label: "Take $150 from the business", spend: { label: "Taken out for home", amount: 150, transfer: true }, tone: "info", why: "Done. The business has $150 less for supplies and bills." },
        { id: "wait", label: "Pay it from your pay on the 15th", tone: "ok", why: "Business money stays business money. Your pay comes on the 15th." },
      ],
      best: "wait",
      hint: "When is your pay day? Is the home bill due before it?",
    },
    {
      id: "payday",
      day: 15,
      kind: "pay",
      title: "Pay day, and a late payer",
      text: "Your pay goes out on its own if you set one. A shop you did four cars for owes $480 and hasn't paid.",
      arrive: { payYou: true, costs: [GAS(3)] },
      choices: [
        {
          id: "remind",
          label: "Send the invoice again with a pay-by date",
          later: { line: { label: "The shop paid the invoice", amount: 480 }, to: "slow" },
          tone: "ok",
          why: "A clear date gets you paid. The shop pays on the 20th.",
        },
        {
          id: "wait",
          label: "Wait and hope they pay",
          later: { line: { label: "The shop paid the invoice", amount: 480 }, to: "month-end" },
          tone: "info",
          why: "They pay, but not till the 30th. Money you're owed can't pay this month's bills.",
        },
      ],
      best: "remind",
      hint: "Money you're owed doesn't help till it's in. What gets it in sooner?",
    },
    {
      id: "slow",
      day: 20,
      kind: "bill",
      title: "A slow week",
      text: "Rain all week: one job, $120. Business insurance, $120, is due the 22nd. The account has {main}.",
      arrive: { income: [{ label: "One job", amount: 120 }] },
      choices: [
        { id: "pay", label: "Pay the insurance now", pay: ["insurance"], tone: "ok", why: "Paid on time. The business stays covered." },
        { id: "call", label: "Call and ask to move it to the 30th", move: { bill: "insurance", to: "month-end" }, tone: "info", why: "In this made-up month, they move it. No fee, but it lands on your pay day." },
        { id: "late", label: "Let it go late", late: { bill: "insurance", to: "month-end" }, tone: "wrong", why: "Late costs a $25 fee (sample). If the money's there, pay on time." },
      ],
      best: "pay",
      hint: "Is the money in the account? Then what's the cheapest way?",
    },
    {
      id: "restock-2",
      day: 25,
      kind: "work",
      title: "Supplies again",
      text: "Supplies are low again, and next week is booked. Restock now for $90?",
      arrive: { costs: [GAS(4)] },
      choices: [
        { id: "now", label: "Restock now ($90)", spend: { label: "Wax and towels", amount: 90 }, tone: "ok", why: "Ready for next week's jobs." },
        { id: "wait", label: "Wait till the 1st", tone: "info", why: "Okay. A busy first day could catch you short." },
      ],
      best: "now",
      hint: "Next week is booked. What do those jobs need?",
    },
    {
      id: "month-end",
      day: 30,
      kind: "end",
      title: "Pay day and month's end",
      text: "Your second pay day. The business account has {main}.",
      arrive: { payYou: true },
      choices: [
        { id: "keep", label: "Keep the rest in the business", tone: "ok", why: "Next month starts with money for supplies and bills." },
        { id: "take", label: "Take the rest home too ({left})", save: "rest", tone: "info", why: "Home gets more now. The business starts next month from zero." },
      ],
      best: "keep",
      hint: "What does the business need on the 1st?",
    },
  ],
  tasks: [
    {
      id: "pay-day",
      label: "Set a pay day and an amount",
      at: { stop: "plan", choices: ["set"] },
      proof: () => "You set your pay: $300 on the 15th and the 30th, from the business account.",
    },
    {
      id: "restock",
      label: "Restock before you run out of work",
      at: { stop: "restock", choices: ["now"] },
      proof: () => "You restocked for $90 and did all three jobs: $360 in.",
    },
    {
      id: "paid-twice",
      label: "Pay yourself twice with $0 in business fees",
      end: (st) => st.fees.length === 0 && st.paidYouTimes === 2,
      proof: (st) => `You paid yourself twice (${money(st.paidYou)}), and the business paid $0 in fees.`,
    },
  ],
  why: "Saturday's money shouldn't vanish by Wednesday.",
  takeaway: "Name where business money lives, and set your pay-yourself day.",
  share: { headline: "Paid on a set day", detail: "Ran a business month with one account and a set pay day" },
  yours:
    "Now yours: name where business money will live and set your pay-yourself day. This week, keep every business dollar in one place, written down.",
};

/* Launch Year: the first month after graduation on a summer job, with a
   deposit due for school (session 6). ------------------------------------- */

/** Social Security 6.2% and Medicare 1.45%, as on every stub in this lab. */
const FICA = 0.062 + 0.0145;
/** California SDI in 2027, graduation summer (Sources.md QA36). First Paycheck stays on 2026's 1.3%. */
const SDI_2027 = 0.014;
const LY_GROSS = r2(30 * 18.42);
const LY_CHECK = r2(LY_GROSS * (1 - FICA - SDI_2027));

const LAUNCH_YEAR: MonthSetting = {
  id: "launch-year-summer",
  title: "The Month: your first summer",
  intro:
    "Your first month after graduation. A summer job at $18.42 an hour, paid on the 8th and the 22nd. Your school wants a $150 deposit by the 25th to hold your spot. Overdraft is off. Sample numbers.",
  how: "Plan for the deposit on the first payday. Then live the month.",
  who: "Your first month after graduation (sample)",
  pots: { main: "Checking", save: "Savings" },
  overdraftFee: null,
  start: { main: 60, save: 0 },
  days: 30,
  bills: [
    { id: "phone", name: "Phone (your own line now)", amount: 40, due: 15, lateFee: 0 },
    { id: "deposit", name: "School deposit", amount: 150, due: 25, lateFee: 25 },
  ],
  stops: [
    {
      id: "payday-1",
      day: 8,
      kind: "pay",
      title: "First summer check",
      text: `30 hours at $18.42 is ${money(LY_GROSS)}. After Social Security, Medicare and SDI, ${money(LY_CHECK)} lands. The $150 deposit is due the 25th.`,
      arrive: { income: [{ label: "Paycheck (30 hours)", amount: LY_CHECK }], costs: [{ label: "Bus and food (weeks 1 and 2)", amount: 60 }] },
      choices: [
        { id: "split", label: "Move $75 from this check and the next", rule: { amount: 75 }, tone: "ok", why: "Two checks, $75 each: the deposit is set aside before the 25th." },
        { id: "later", label: "Pay the deposit from what's left on the 25th", tone: "info", why: "Okay. Watch what's left between now and then." },
        {
          id: "all",
          label: "Move $480 to savings now",
          save: 480,
          tone: "wrong",
          why: "That leaves about $23 for two weeks, and the phone bill is $40. Start small enough that the weeks ahead still fit.",
        },
      ],
      best: "split",
      hint: "$150 by the 25th, and two checks before then. How could you split it?",
    },
    {
      id: "beach",
      day: 13,
      kind: "want",
      title: "Beach day",
      text: "Friends plan a beach day Saturday. Gas and food: $40. Checking has {main}.",
      choices: [
        { id: "go", label: "Go ($40)", spend: { label: "Beach day", amount: 40 }, tone: "info", why: "A good day, from money you had." },
        { id: "skip", label: "Not this time", tone: "info", why: "Kept $40. Your call." },
      ],
      best: "go",
      hint: "Look at checking and what's still due. Either can be right.",
    },
    {
      id: "charger",
      day: 17,
      kind: "surprise",
      title: "Laptop charger dies",
      text: "Your phone bill went out. Then your laptop charger dies, and you need it for school forms: $45 (sample).",
      arrive: { bills: ["phone"], costs: [{ label: "Bus and food (week 3)", amount: 30 }] },
      choices: [
        { id: "checking", label: "Pay $45 from checking", spend: { label: "Laptop charger", amount: 45 }, tone: "ok", why: "Paid from checking. The deposit money stays put." },
        { id: "savings", label: "Pay $45 from savings", fromSave: { label: "Laptop charger", amount: 45 }, tone: "info", why: "It works, but now the deposit money is short." },
        {
          id: "wait",
          label: "Use the library computers till payday",
          defer: [{ line: { label: "Laptop charger", amount: 45 }, to: "payday-2" }],
          tone: "info",
          why: "It works. It costs you time this week.",
        },
      ],
      best: "checking",
      hint: "Which money is for the deposit? Which money is for this?",
    },
    {
      id: "payday-2",
      day: 22,
      kind: "pay",
      title: "Second check",
      text: "Your second check lands. Shoes you want are on sale: $80. The deposit is due in 3 days.",
      arrive: { income: [{ label: "Paycheck (30 hours)", amount: LY_CHECK }], costs: [{ label: "Bus and food (week 4)", amount: 30 }] },
      choices: [
        { id: "buy", label: "Buy the shoes ($80)", spend: { label: "Shoes on sale", amount: 80 }, tone: "info", why: "Bought, from money you had." },
        { id: "wait", label: "Wait", tone: "info", why: "Kept $80." },
      ],
      best: "wait",
      hint: "Look at checking and savings. Is the deposit covered?",
    },
    {
      id: "deposit",
      day: 25,
      kind: "bill",
      title: "Deposit due",
      text: "The $150 deposit is due today to hold your spot. Savings has {save}. Checking has {main}.",
      choices: [
        { id: "savings", label: "Pay $150 from savings", paySave: ["deposit"], tone: "ok", why: "Set aside on payday, paid on time. Your spot is held." },
        { id: "checking", label: "Pay $150 from checking", pay: ["deposit"], tone: "ok", why: "Paid on time. Your spot is held." },
        {
          id: "ask",
          label: "Ask the school for more time",
          move: { bill: "deposit", to: "month-end" },
          tone: "info",
          why: "This made-up school gives you till the 30th. Ask before the due date, not after.",
        },
        {
          id: "late",
          label: "Pay it next week",
          late: { bill: "deposit", to: "month-end" },
          tone: "wrong",
          why: "Late costs a $25 fee (sample), and your spot isn't held till it's paid.",
        },
      ],
      best: "savings",
      hint: "Where did you set the deposit money aside?",
    },
    {
      id: "month-end",
      day: 30,
      kind: "end",
      title: "Month's end",
      text: "Your first month is done. Checking has {main}. Savings has {save}.",
      choices: [
        { id: "half", label: "Move $100 to savings for next month", save: 100, tone: "ok", why: "A start on next month's cushion." },
        { id: "keep", label: "Keep it in checking", tone: "info", why: "It's there for next month." },
      ],
      best: "half",
      hint: "Next month will have its own surprise. Where should some of this go?",
    },
  ],
  tasks: [
    {
      id: "deposit-plan",
      label: "Set the deposit money aside on payday",
      at: { stop: "payday-1", choices: ["split"] },
      proof: () => "You set $75 from each check aside for the $150 deposit.",
    },
    {
      id: "deposit-paid",
      label: "Pay the deposit on time",
      at: { stop: "deposit", choices: ["savings", "checking"] },
      proof: () => "You paid the $150 school deposit on the 25th, on time.",
    },
    {
      id: "clean-month",
      label: "Finish with no fees and nothing declined",
      end: (st) => st.declined === 0 && st.fees.length === 0,
      proof: (st) => `You finished with no fees, nothing declined, and ${money(st.save)} in savings.`,
    },
  ],
  why: "The first summer after graduation has bills, and a deadline.",
  takeaway: "Put the date of your school deposit in your phone, with an alarm a week early.",
  share: { headline: "Deposit paid", detail: "Ran a first summer month and paid the school deposit on time" },
  yours:
    "Now yours: list what's due before school starts, with dates. Set money aside from each check for the biggest one.",
};

/* Fresh Start: a first month home (session 6). A first paycheck, a bus
   pass, a court fee, a surprise. ------------------------------------------- */

const FRESH_START: MonthSetting = {
  id: "fresh-start-first-month",
  title: "The Month: a first month home",
  intro:
    "Marcus is made up. He's home and starting a job. CalFresh helps with groceries. He has $120 till his first check on the 12th. A court fee is due the 20th. Sample numbers.",
  how: "Step through his first month. At each stop, pick what Marcus does.",
  who: "Marcus's first month home (sample)",
  pots: { main: "Checking", save: "Savings" },
  overdraftFee: 35,
  start: { main: 120, save: 0 },
  days: 30,
  bills: [
    { id: "phone", name: "Prepaid phone", amount: 40, due: 10, lateFee: 0 },
    { id: "court", name: "Court fee", amount: 150, due: 20, lateFee: 30 },
  ],
  stops: [
    {
      id: "bus",
      day: 2,
      kind: "work",
      title: "Getting to work",
      text: "The job is two buses away. A monthly pass is $50. Single rides are $2, about $80 this month (sample).",
      choices: [
        { id: "pass", label: "Buy the monthly pass ($50)", spend: { label: "Monthly bus pass", amount: 50 }, tone: "ok", why: "$50 now beats about $80 in single rides. $30 stays his." },
        {
          id: "rides",
          label: "Pay each ride ($20 a week)",
          spend: { label: "Bus rides (week 1)", amount: 20 },
          defer: [
            { line: { label: "Bus rides (week 2)", amount: 20 }, to: "phone" },
            { line: { label: "Bus rides (week 3)", amount: 20 }, to: "boots" },
            { line: { label: "Bus rides (week 4)", amount: 20 }, to: "gift" },
          ],
          tone: "wrong",
          why: "Single rides add up to about $80 this month: $30 more than the pass.",
        },
      ],
      best: "pass",
      hint: "Add up the rides for the month. Then compare with the pass.",
    },
    {
      id: "phone",
      day: 10,
      kind: "bill",
      title: "Phone bill",
      text: "His prepaid phone is $40, due today. Employers call that number. Checking has {main}.",
      arrive: { costs: [{ label: "Food and basics (not on CalFresh)", amount: 25 }] },
      choices: [
        { id: "pay", label: "Pay $40 now", pay: ["phone"], tone: "ok", why: "Paid. Employers can still reach him." },
        {
          id: "lapse",
          label: "Let it lapse till payday",
          late: { bill: "phone", to: "payday-1" },
          tone: "wrong",
          why: "No phone for two days means missed calls from work. It's a must-pay.",
        },
      ],
      best: "pay",
      hint: "What does he need to get and keep the job?",
    },
    {
      id: "payday-1",
      day: 12,
      kind: "pay",
      title: "First paycheck",
      text: "His first check: $380 for a short first week and a half (sample). The court fee is $150 on the 20th.",
      arrive: { income: [{ label: "First paycheck", amount: 380 }] },
      choices: [
        { id: "auto", label: "Move $25 every payday, starting now", rule: { amount: 25 }, tone: "ok", why: "Small and automatic. A short week still covers it." },
        {
          id: "big",
          label: "Move $300 to savings now",
          save: 300,
          tone: "wrong",
          why: "That leaves about $85, and the court fee is $150 on the 20th. Start small enough that the month still fits.",
        },
        { id: "later", label: "Save what's left at the end of the month", tone: "info", why: "Okay. On the 30th he'll see what's left." },
      ],
      best: "auto",
      hint: "What's due before the next check? Pick a move that leaves room for it.",
    },
    {
      id: "boots",
      day: 16,
      kind: "surprise",
      title: "Work boots",
      text: "His job needs steel-toe boots by Monday: $60 (sample). Checking has {main}.",
      arrive: { costs: [{ label: "Food and basics (not on CalFresh)", amount: 25 }] },
      choices: [
        { id: "checking", label: "Pay $60 from checking", spend: { label: "Steel-toe boots", amount: 60 }, tone: "ok", why: "Paid. Work costs come first: no boots, no shifts." },
        { id: "savings", label: "Pay $60 from savings", fromSave: { label: "Steel-toe boots", amount: 60 }, tone: "ok", why: "That's what savings is for. No boots, no shifts." },
        {
          id: "skip",
          label: "Go without and miss a shift",
          defer: [{ line: { label: "Less pay: one shift missed", amount: 90 }, to: "month-end" }],
          tone: "wrong",
          why: "A missed shift costs about $90 in pay (sample). That's more than the boots.",
        },
      ],
      best: "checking",
      hint: "Which costs more: the boots, or the shift he'd miss?",
    },
    {
      id: "court",
      day: 20,
      kind: "bill",
      title: "Court fee due",
      text: "The court fee is $150, due today. Checking has {main}.",
      choices: [
        { id: "pay", label: "Pay $150 now", pay: ["court"], tone: "ok", why: "Paid on time. One less thing following him." },
        { id: "late", label: "Pay it after the next check", late: { bill: "court", to: "month-end" }, tone: "wrong", why: "Late adds a $30 fee (sample). Court money is one to pay on time." },
      ],
      best: "pay",
      hint: "Is the money in checking? What does late cost?",
    },
    {
      id: "gift",
      day: 24,
      kind: "want",
      title: "His daughter's birthday",
      text: "His daughter turns 9 on Saturday. Checking has {main}.",
      arrive: { costs: [{ label: "Food and basics (not on CalFresh)", amount: 25 }] },
      choices: [
        { id: "gift", label: "A gift and cake ($40)", spend: { label: "Birthday gift and cake", amount: 40 }, tone: "info", why: "A good day for both of them." },
        { id: "small", label: "A small gift and a visit ($15)", spend: { label: "Birthday gift", amount: 15 }, tone: "info", why: "He's there. That's the part she'll remember." },
      ],
      best: "small",
      hint: "Look at checking. Either can be right.",
    },
    {
      id: "month-end",
      day: 30,
      kind: "end",
      title: "Month's end",
      text: "His second check came on the 26th. Checking has {main}. Savings has {save}.",
      arrive: { income: [{ label: "Paycheck (the 26th)", amount: 560 }], costs: [{ label: "Food and basics (not on CalFresh)", amount: 25 }] },
      choices: [
        { id: "save", label: "Move $150 to savings", save: 150, tone: "ok", why: "A start on a cushion for next month's surprise." },
        { id: "keep", label: "Keep it in checking", tone: "info", why: "It's there for next month." },
      ],
      best: "save",
      hint: "Next month will have a surprise too. Where should some of this go?",
    },
  ],
  tasks: [
    {
      id: "bus-pass",
      label: "Get to work for less",
      at: { stop: "bus", choices: ["pass"] },
      proof: () => "You bought the $50 bus pass instead of about $80 in single rides.",
    },
    {
      id: "boots",
      label: "Get the work boots without missing a shift",
      at: { stop: "boots", choices: ["checking", "savings"] },
      proof: () => "You bought the $60 boots and kept every shift.",
    },
    {
      id: "court-on-time",
      label: "Pay the court fee on time, with $0 in fees all month",
      end: (st) => st.bills.court === "paid" && st.fees.length === 0,
      proof: () => "You paid the $150 court fee on the 20th and finished with $0 in fees.",
    },
  ],
  why: "The first paycheck home: where it goes before you see it.",
  takeaway: "List what's due before your next payday, and the date for each.",
  share: { headline: "First month held", detail: "Ran a first month home: bus pass, court fee on time, no fees" },
  yours:
    "Now yours: on \"My Fresh Start Page,\" list what's due this month with dates: phone, bus, court, anything else. Put the must-pays first.",
};

export const SETTINGS: Record<string, MonthSetting> = {
  [MONEY_FORWARD.id]: MONEY_FORWARD,
  [MONEY_FORWARD_CUSHION.id]: MONEY_FORWARD_CUSHION,
  [FIRST_PAYCHECK.id]: FIRST_PAYCHECK,
  [MONEY_MOVES.id]: MONEY_MOVES,
  [MONEY_MOVES_SYSTEM.id]: MONEY_MOVES_SYSTEM,
  [MONEY_SPROUTS.id]: MONEY_SPROUTS,
  [LEMONADE.id]: LEMONADE,
  [OWN_IT.id]: OWN_IT,
  [LAUNCH_YEAR.id]: LAUNCH_YEAR,
  [FRESH_START.id]: FRESH_START,
};

export const DEFAULT_SETTING = MONEY_FORWARD.id;

export function settingFor(config: Record<string, unknown>): MonthSetting {
  const id = typeof config.setting === "string" ? config.setting : DEFAULT_SETTING;
  return SETTINGS[id] ?? SETTINGS[DEFAULT_SETTING];
}
