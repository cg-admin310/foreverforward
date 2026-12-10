// "Side by Side": two to five made-up offers for the same thing, on cards.
// Each card leads with what the seller wants you to see (the low payment,
// the "free" thing) and hides the real cost in its small print. For each
// offer the learner finds the catch (or says there isn't one), then works
// out the real number by choosing the right math. The real numbers then sit
// side by side in a table. Last, the learner picks the best offer for a
// stated person, with a reason. A wrong move says why.
//
// Every number shown as a total is worked out in code below from the offer's
// own terms (amortized payments, interest, fees, hours), never typed in.
// People, companies, schools, prices and rates are made up and labelled
// sample; rules come from the course text (sources in brackets).

/* Math ------------------------------------------------------------------ */

export const round2 = (n: number) => Math.round(n * 100) / 100;

/** The monthly payment on an amortized loan, rounded to the cent as a lender bills it. */
export function monthlyPayment(principal: number, aprPct: number, months: number): number {
  const r = aprPct / 100 / 12;
  if (r === 0) return round2(principal / months);
  return round2((principal * r) / (1 - Math.pow(1 + r, -months)));
}

/** Interest paid in the first `over` months of an amortized loan, month by month. */
export function interestPaid(principal: number, aprPct: number, months: number, over: number): number {
  const r = aprPct / 100 / 12;
  const pay = monthlyPayment(principal, aprPct, months);
  let bal = principal;
  let interest = 0;
  for (let i = 0; i < over && bal > 0.004; i++) {
    const int = round2(bal * r);
    interest += int;
    bal = round2(bal + int - Math.min(pay, bal + int));
  }
  return round2(interest);
}

/** Pay a card balance down at a set amount a month, interest added each month. */
export function payDown(balance: number, aprPct: number, perMonth: number): { payments: number[]; paid: number } {
  const r = aprPct / 100 / 12;
  let bal = balance;
  const payments: number[] = [];
  while (bal > 0.004 && payments.length < 600) {
    bal = round2(bal + round2(bal * r));
    const p = Math.min(perMonth, bal);
    payments.push(round2(p));
    bal = round2(bal - p);
  }
  return { payments, paid: round2(payments.reduce((a, b) => a + b, 0)) };
}

/** Dollars: "$1,250", or "$104.69" when there are cents. A negative amount gets a minus sign. */
export function usd(n: number): string {
  const a = Math.abs(round2(n));
  const cents = Math.round(a * 100) % 100 !== 0;
  const s = a.toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 });
  return `${n < 0 ? "-" : ""}$${s}`;
}

/** Minutes as "2 h 30 min", "40 min" or "0 min". */
export function hm(minutes: number): string {
  const m = Math.round(minutes);
  const h = Math.floor(m / 60);
  const r = m % 60;
  if (!h) return `${r} min`;
  return r ? `${h} h ${r} min` : `${h} h`;
}

/** Minutes after midnight as a clock time: 450 → "7:30 a.m.". */
export function clock(min: number): string {
  const h24 = Math.floor(min / 60);
  const m = min % 60;
  const h = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h}:${String(m).padStart(2, "0")} ${h24 < 12 ? "a.m." : "p.m."}`;
}

const n0 = (n: number) => n.toLocaleString("en-US", { maximumFractionDigits: 2 });

/* Types ----------------------------------------------------------------- */

/** One way of working out a number: the math, written out, and its result. */
export interface Calc {
  how: string;
  value: number;
}

/** A wrong way of working it out, and why it's wrong (one sentence). */
export interface Slip extends Calc {
  why: string;
}

export interface FineLine {
  id: string;
  text: string;
  /** A line that hides part of the real cost. */
  catch?: boolean;
  /** For a catch: what it costs you. For any other line: why it isn't the catch. */
  why: string;
}

/** What the offer is, as an object on the desk. */
export type DocKind =
  /** A signed letter: an aid letter, a job offer, a preapproval. */
  | "letter"
  /** A price sheet: a dealer quote, a fee schedule, a store's sign-up sheet. */
  | "quote"
  /** A boxed government form, like a Loan Estimate. */
  | "form"
  /** A card in an app, on a phone. */
  | "app"
  /** A handwritten note or a flyer. */
  | "note";

export interface Offer {
  id: string;
  /** How it lies on the desk. A letter, unless said. */
  doc?: DocKind;
  /** A small label over the name ("Payday loan", "Route A"). */
  kind: string;
  name: string;
  /** What the seller leads with, big. */
  lead: string;
  leadNote?: string;
  /** The small print. Zero, one or two lines are catches. */
  lines: FineLine[];
  /** For an offer with no catch: why it's straight. */
  clean?: string;
  /** "Show me" for finding the catch: where to look, not the answer. */
  hint: string;
  /** The real number, worked out from the terms. */
  right: Calc;
  /** Two wrong ways to work it out. */
  slips: Slip[];
  /** The table's values for this offer, in `columns` order. */
  cells: string[];
}

export interface PickReason {
  id: string;
  label: string;
  right?: boolean;
  why: string;
}

/** "Which would you pick for ___?": the offer, then the reason. */
export interface Pick {
  id: string;
  /** The person's situation, when it differs from the setting's `who`. */
  about?: string;
  /** The question, in one short line. */
  ask: string;
  right: string;
  /** Said when the right offer and reason are chosen. */
  rightWhy: string;
  /** Why each other offer is the wrong pick, by offer id. */
  wrong: Record<string, string>;
  reasons: PickReason[];
  hint: string;
}

export interface SbsTask {
  id: string;
  label: string;
  /** Steps that must each be right the first time: "catch:<offer>", "work:<offer>", "pick:<pick>". */
  steps: string[];
  proof: string;
}

export interface SbsSetting {
  id: string;
  title: string;
  /** The made-up situation, shown before the first tap. Under 40 words. */
  intro: string;
  how: string;
  who: { name: string; text: string };
  offers: Offer[];
  /** The real number every offer is worked out to. */
  measure: {
    label: string;
    better: "lower" | "higher";
    format: (v: number) => string;
    /**
     * What the best number is best at, written on it once all are worked out
     * ("Lowest total"). null drops the mark, for a number that isn't the whole
     * story (year one, when the paths lead to different places).
     */
    best: string | null;
    /** A line under the numbers: what they leave out. */
    note?: string;
  };
  /** Table columns before the measure. */
  columns: string[];
  /** "Show me" for working a number out. */
  workHint: string;
  picks: Pick[];
  tasks: SbsTask[];
  why: string;
  takeaway: string;
  share: { headline: string; detail: string };
  /** What to ask before you sign, shown when the list is done. */
  yours: string[];
}

export const catchStep = (offer: string) => `catch:${offer}`;
export const workStep = (offer: string) => `work:${offer}`;
export const pickStep = (pick: string) => `pick:${pick}`;
const catches = (offers: Offer[]) => offers.map((o) => catchStep(o.id));
const works = (offers: Offer[]) => offers.map((o) => workStep(o.id));

/** Every step in the order "Show me" walks them: each offer's catch then its number, then the picks. */
export function allSteps(s: SbsSetting): string[] {
  return [...s.offers.flatMap((o) => [catchStep(o.id), workStep(o.id)]), ...s.picks.map((p) => pickStep(p.id))];
}


/* Money Forward, session 5: three ways to borrow $300 --------------------- */

const MONEY_FORWARD = ((): SbsSetting => {
  const need = 300;
  const perMonth = 120;
  // California: a payday check can't be over $300, and the fee is capped at 15 percent of it [CK35].
  const pdCheck = 300;
  const pdFee = round2(pdCheck * 0.15);
  const pdCash = round2(pdCheck - pdFee);
  // Card cash advance: sample terms.
  const caFee = round2(need * 0.05);
  const caApr = 29.99;
  const ca = payDown(need + caFee, caApr, perMonth);
  const caCost = round2(ca.paid - need);
  // Credit union small loan: capped at 28 percent a year [M16]. Three payments.
  const cuApr = 28;
  const cuMonths = 3;
  const cuPay = monthlyPayment(need, cuApr, cuMonths);
  const cuTotal = round2(cuPay * cuMonths);
  const cuCost = round2(cuTotal - need);

  const offers: Offer[] = [
    {
      id: "payday",
      doc: "quote",
      kind: "Payday loan",
      name: "QuickCash Now",
      lead: `${usd(need)} today`,
      leadNote: "No credit check.",
      lines: [
        { id: "check", text: `You write a check for ${usd(pdCheck)}.`, why: "That's how a payday loan works: they cash the check later. The catch is in what you get for it." },
        { id: "cash", text: `Fee: ${usd(pdFee)}. You get ${usd(pdCash)} in cash.`, catch: true, why: `The fee comes off the top. Andre gets ${usd(pdCash)}, not ${usd(need)}.` },
        { id: "due", text: "All of it is due in 14 days.", catch: true, why: `The whole ${usd(pdCheck)} comes back in two weeks. Andre can pay about ${usd(perMonth)} a month.` },
        { id: "fast", text: "Cash in 15 minutes.", why: "Fast is true. It isn't a cost." },
      ],
      hint: "Compare what you write the check for with what you walk out with. Then look for when it's due.",
      right: { how: `${usd(pdCheck)} back − ${usd(pdCash)} in hand = ${usd(pdFee)} for 14 days`, value: pdFee },
      slips: [
        { how: `${usd(pdCheck)} − ${usd(pdCheck)} = $0`, value: 0, why: `He only gets ${usd(pdCash)}. The ${usd(pdFee)} fee comes off the top.` },
        { how: `$15 for one $100 = $15`, value: 15, why: `It's 15 percent of the whole ${usd(pdCheck)} check: ${usd(pdFee)}.` },
      ],
      cells: [usd(pdCash), usd(pdCheck), "14 days"],
    },
    {
      id: "advance",
      doc: "app",
      kind: "Card cash advance",
      name: "Summit card at the ATM",
      lead: `${usd(need)} in minutes`,
      leadNote: "Use the card you already have.",
      lines: [
        { id: "limit", text: "Credit limit: $500.", why: "The limit only says how much he can take. It isn't a cost." },
        { id: "fee", text: `Cash advance fee: 5% (${usd(caFee)}).`, catch: true, why: `A fee just for taking cash: ${usd(caFee)}, added to what he owes.` },
        { id: "apr", text: `Cash APR ${caApr}%. Interest starts the day you take it.`, catch: true, why: "On this card, cash has no free days. Interest runs from day one." },
        { id: "min", text: "Minimum payment: $35.", why: `Andre plans to pay ${usd(perMonth)} a month, more than the minimum.` },
      ],
      hint: "Look for what the card charges for cash, and when interest starts.",
      right: {
        how: `${ca.payments.map(usd).join(" + ")} − ${usd(need)} = ${usd(caCost)}`,
        value: caCost,
      },
      slips: [
        { how: `Just the fee: ${usd(caFee)}`, value: caFee, why: `Interest starts the day he takes it, so it adds ${usd(round2(caCost - caFee))} on top of the fee.` },
        { how: `${usd(need)} × ${caApr}% = ${usd(round2(need * caApr / 100))}`, value: round2((need * caApr) / 100), why: "That's a full year of interest. He pays it off in three months." },
      ],
      cells: [usd(need), usd(ca.paid), `${ca.payments.length} months`],
    },
    {
      id: "cu",
      doc: "quote",
      kind: "Credit union small loan",
      name: "Eastside Community Credit Union",
      lead: `${usd(cuPay)} a month`,
      leadNote: `${usd(need)}, paid back in ${cuMonths} months.`,
      lines: [
        { id: "rate", text: `${cuApr}% a year, the most this kind of loan can charge.`, why: "Credit union small loans are capped at 28 percent a year. That's the rule, not a trick." },
        { id: "roll", text: "No rollovers.", why: "No rollovers means the loan can't be stretched into a new fee. That protects him." },
        { id: "join", text: "Join first: put $5 in a savings account.", why: "The $5 stays his, in his own account. It isn't a fee." },
      ],
      clean: `No catch. ${usd(cuPay)} a month for ${cuMonths} months, at the capped rate.`,
      hint: "Read each line and ask: does it cost him money he won't get back?",
      right: { how: `${usd(cuPay)} × ${cuMonths} − ${usd(need)} = ${usd(cuCost)}`, value: cuCost },
      slips: [
        { how: `${usd(need)} × ${cuApr}% = ${usd(round2(need * 0.28))}`, value: round2(need * 0.28), why: "That's a whole year of interest on all $300. He pays it down over three months." },
        { how: "No fee listed = $0", value: 0, why: `Even a fair loan costs something: three payments of ${usd(cuPay)} come to ${usd(cuTotal)}.` },
      ],
      cells: [usd(need), usd(cuTotal), `${cuMonths} months`],
    },
  ];

  return {
    id: "money-forward-300",
    title: "Side by Side: $300, three ways",
    intro: `Andre's car needs a $300 repair by Friday. He can pay back about ${usd(perMonth)} a month. Three places will lend it. Made-up people and offers.`,
    how: "For each offer, find the catch in the small print. Then work out what it really costs.",
    who: { name: "Andre", text: `Needs ${usd(need)} by Friday. Can pay back about ${usd(perMonth)} a month.` },
    offers,
    measure: { label: "What it costs to borrow", better: "lower", format: usd, best: "Costs least" },
    columns: ["He gets", "He pays back", "Pay back in"],
    workHint: "Take what he pays back in total, and subtract what he gets in hand.",
    picks: [
      {
        id: "andre",
        ask: "Which one would you pick for Andre?",
        right: "cu",
        rightWhy: `It costs ${usd(cuCost)}, and three payments of ${usd(cuPay)} fit his month.`,
        wrong: {
          payday: `He'd get ${usd(pdCash)}, and all ${usd(pdCheck)} is due in 14 days. At ${usd(perMonth)} a month, that doesn't fit.`,
          advance: `It fits his month, but it costs ${usd(caCost)}, more than twice the credit union's ${usd(cuCost)}.`,
        },
        reasons: [
          { id: "cost", label: "Lowest cost, and the payments fit his month", right: true, why: "" },
          { id: "payment", label: "It has the lowest payment", why: "The payment isn't the point here. The total cost and the time to pay are." },
          { id: "always", label: "Credit unions always say yes", why: "Any lender can say no. That's why you find one before you need it." },
        ],
        hint: `Look at the table: which costs least, and which can he pay back at ${usd(perMonth)} a month?`,
      },
    ],
    tasks: [
      {
        id: "mf-catch",
        label: "Find the catch in each offer, or see there isn't one",
        steps: catches(offers),
        proof: `You found that the payday loan hands over ${usd(pdCash)} and wants ${usd(pdCheck)} in 14 days, that the cash advance charges a fee and interest from day one, and that the credit union loan was straight.`,
      },
      {
        id: "mf-cost",
        label: "Work out what each one really costs",
        steps: works(offers),
        proof: `You worked out ${usd(pdFee)} for two weeks of payday loan, ${usd(caCost)} for the cash advance and ${usd(cuCost)} for the credit union loan.`,
      },
      {
        id: "mf-pick",
        label: "Pick the one that fits Andre, and say why",
        steps: [pickStep("andre")],
        proof: `You picked the credit union loan for Andre: ${usd(cuCost)} in total, at ${usd(cuPay)} a month.`,
      },
    ],
    why: "Know where to borrow $300 before you need it.",
    takeaway: "Find the credit union nearest you with a small loan. Write its name in your phone.",
    share: { headline: `${usd(cuCost)}, not ${usd(pdFee)}`, detail: "Found the real cost of borrowing $300" },
    yours: ["How much do I get in my hand?", "What do I pay back in total, and by when?", "What happens if I can't pay on time?"],
  };
})();

/* Before You Sign, car track: three offers for the same car --------------- */

const BEFORE_YOU_SIGN_CAR = ((): SbsSetting => {
  const price = 15000;
  const budget = 375;
  // Lakeview: lowest payment, 72 months, with a $2,400 service contract folded in.
  const aAddOn = 2400;
  const aAmount = price + aAddOn;
  const aApr = 7.9;
  const aMonths = 72;
  const aPay = monthlyPayment(aAmount, aApr, aMonths);
  const aTotal = round2(aPay * aMonths);
  // Dealer's other offer: a $900 coating folded in, 60 months.
  const bAddOn = 900;
  const bAmount = price + bAddOn;
  const bApr = 9.9;
  const bMonths = 60;
  const bPay = monthlyPayment(bAmount, bApr, bMonths);
  const bTotal = round2(bPay * bMonths);
  // Credit union quote: no add-ons, 48 months.
  const cApr = 6.9;
  const cMonths = 48;
  const cPay = monthlyPayment(price, cApr, cMonths);
  const cTotal = round2(cPay * cMonths);

  const offers: Offer[] = [
    {
      id: "a",
      doc: "quote",
      kind: "Offer A",
      name: "Lakeview Motors finance",
      lead: `${usd(aPay)} a month`,
      leadNote: "Our lowest payment.",
      lines: [
        { id: "apr", text: `APR ${aApr}%.`, why: "A fair rate for a sample loan. The catch is elsewhere." },
        { id: "term", text: `Term: ${aMonths} months.`, catch: true, why: `Six years of payments. A longer loan lowers the payment and raises the total.` },
        { id: "svc", text: `Vehicle protection plan: ${usd(aAddOn)}, included.`, catch: true, why: `A service contract, folded into the loan. Add-ons are optional, and you pay interest on them.` },
        { id: "amt", text: `Amount financed: ${usd(aAmount)}.`, why: `That's the car plus the plan. The plan is the line to cross out.` },
      ],
      hint: "Look at how long the loan runs, and at anything added to the car's price.",
      right: { how: `${usd(aPay)} × ${aMonths} = ${usd(aTotal)}`, value: aTotal },
      slips: [
        { how: `${usd(aPay)} × 60 = ${usd(round2(aPay * 60))}`, value: round2(aPay * 60), why: `The term is ${aMonths} months, not 60.` },
        { how: `Car price = ${usd(price)}`, value: price, why: `The loan adds interest, plus ${usd(aAddOn)} for the service contract.` },
      ],
      cells: [usd(aPay), `${aMonths}`, usd(aAddOn)],
    },
    {
      id: "b",
      doc: "quote",
      kind: "Offer B",
      name: "Lakeview Motors, drive today",
      lead: `${usd(bPay)} a month`,
      leadNote: "Zero down. Drive home today.",
      lines: [
        { id: "term", text: `Term: ${bMonths} months.`, why: "Five years. Long, but the other lines matter more here." },
        { id: "apr", text: `APR ${bApr}%.`, why: "Higher than the others, and it's shown plainly. The hidden part is an add-on." },
        { id: "coat", text: `Paint and fabric coating: ${usd(bAddOn)}, included.`, catch: true, why: `A coating folded into the loan. You can refuse it, and you'd pay interest on it.` },
      ],
      hint: "Look for anything added to the price of the car.",
      right: { how: `${usd(bPay)} × ${bMonths} = ${usd(bTotal)}`, value: bTotal },
      slips: [
        { how: `${usd(price)} + ${usd(bAddOn)} = ${usd(bAmount)}`, value: bAmount, why: "That's what's borrowed. Five years of interest come on top." },
        { how: `${usd(bPay)} × 48 = ${usd(round2(bPay * 48))}`, value: round2(bPay * 48), why: `This loan is ${bMonths} months.` },
      ],
      cells: [usd(bPay), `${bMonths}`, usd(bAddOn)],
    },
    {
      id: "c",
      doc: "letter",
      kind: "Offer C",
      name: "Harborview Credit Union quote",
      lead: `${usd(cPay)} a month`,
      leadNote: "Preapproved. Bring it to the dealer.",
      lines: [
        { id: "apr", text: `APR ${cApr}%.`, why: "The lowest rate of the three." },
        { id: "term", text: `Term: ${cMonths} months.`, why: "Four years: the shortest, so the least interest." },
        { id: "add", text: "No add-ons.", why: `Just the car: ${usd(price)}.` },
        { id: "good", text: "Quote good for 30 days.", why: "A date to use it by. It isn't a cost." },
      ],
      clean: `No catch. The highest payment, but just the car, at the lowest rate, for four years.`,
      hint: "Check the term, the rate and the add-ons. Is anything hiding?",
      right: { how: `${usd(cPay)} × ${cMonths} = ${usd(cTotal)}`, value: cTotal },
      slips: [
        { how: `Car price = ${usd(price)}`, value: price, why: "Four years of interest come on top of the price." },
        { how: `${usd(cPay)} × 60 = ${usd(round2(cPay * 60))}`, value: round2(cPay * 60), why: `This loan is ${cMonths} months.` },
      ],
      cells: [usd(cPay), `${cMonths}`, "$0"],
    },
  ];

  const saved = round2(aTotal - cTotal);
  return {
    id: "before-you-sign-car",
    title: "Side by Side: the same car, three ways",
    intro: `Marisol is buying a ${usd(price)} used car. She can pay up to ${usd(budget)} a month. Three offers. Made-up dealer, people and numbers.`,
    how: "Find the catch in each offer. Then work out the total of payments, the number that matters.",
    who: { name: "Marisol", text: `Wants the ${usd(price)} car for the least in total. Can pay up to ${usd(budget)} a month.` },
    offers,
    measure: { label: "Total of payments", better: "lower", format: usd, best: "Lowest total" },
    columns: ["Payment", "Months", "Add-ons"],
    workHint: "Multiply the payment by every month of the loan.",
    picks: [
      {
        id: "marisol",
        ask: "Which offer would you pick for Marisol?",
        right: "c",
        rightWhy: `${usd(cTotal)} in total, ${usd(saved)} less than the lowest-payment offer, and ${usd(cPay)} fits her ${usd(budget)}.`,
        wrong: {
          a: `The lowest payment costs the most: ${usd(aTotal)}, with ${aMonths} months and a ${usd(aAddOn)} plan.`,
          b: `${usd(bTotal)} in total, with a ${usd(bAddOn)} coating she didn't ask for.`,
        },
        reasons: [
          { id: "total", label: "Lowest total, and the payment still fits", right: true, why: "" },
          { id: "cu", label: "Credit union loans are always cheapest", why: "Not always. You know it here because you worked out each total." },
          { id: "short", label: "It's the shortest loan", why: "Shorter helps, but what decides it is the total: no add-ons, lower rate, fewer months." },
        ],
        hint: `Look at the totals, then check the payment fits ${usd(budget)}.`,
      },
    ],
    tasks: [
      {
        id: "car-catch",
        label: "Find what each offer hides",
        steps: catches(offers),
        proof: `You found the ${aMonths}-month term and the ${usd(aAddOn)} plan behind the lowest payment, the ${usd(bAddOn)} coating, and saw the credit union quote was straight.`,
      },
      {
        id: "car-total",
        label: "Work out each total of payments",
        steps: works(offers),
        proof: `You worked out ${usd(aTotal)}, ${usd(bTotal)} and ${usd(cTotal)}: the lowest payment cost the most.`,
      },
      {
        id: "car-pick",
        label: "Pick the offer for Marisol, and say why",
        steps: [pickStep("marisol")],
        proof: `You picked the credit union quote: ${usd(cTotal)} in total, ${usd(saved)} less than the lowest-payment offer.`,
      },
    ],
    why: "The payment is what they show you. The total is what you pay.",
    takeaway: "On your own offer, write the total of payments with and without each add-on.",
    share: { headline: `Saved ${usd(saved)}`, detail: "Found the lowest total, not the lowest payment" },
    yours: [
      "What's the total of payments, not just the payment?",
      "Take that off, and show me the payment without it.",
      "Can I take these papers home tonight?",
    ],
  };
})();

/* Claim What's Yours: one $5,000 refund, two routes ----------------------- */

const CLAIM_REFUND = ((): SbsSetting => {
  const refund = 5000;
  const prepFee = 350; // made-up: there's no verified national figure [Claim What's Yours notes]
  const acctFee = 40; // about $40 each [QB34]
  const aLands = refund - prepFee - acctFee;
  const bLands = refund;

  const offers: Offer[] = [
    {
      id: "store",
      doc: "quote",
      kind: "Route A",
      name: "Fast Refund Tax Shop",
      lead: "$0 out of pocket",
      leadNote: "Walk in. Walk out with your refund.",
      lines: [
        { id: "late", text: "Open evenings and weekends.", why: "Handy hours. Not a cost." },
        { id: "prep", text: `Preparer fee: ${usd(prepFee)}, taken from your refund.`, catch: true, why: `"$0 out of pocket" still costs ${usd(prepFee)}. It comes out of the refund.` },
        { id: "acct", text: `Refund account fee: ${usd(acctFee)}, taken from your refund.`, catch: true, why: `A temporary account just to take the fee out: ${usd(acctFee)} more.` },
      ],
      hint: "Read every line that says \"from your refund.\"",
      right: { how: `${usd(refund)} − ${usd(prepFee)} − ${usd(acctFee)} = ${usd(aLands)}`, value: aLands },
      slips: [
        { how: `"$0 out of pocket" = ${usd(refund)}`, value: refund, why: "The fees still come out. They come out of the refund." },
        { how: `${usd(refund)} − ${usd(acctFee)} = ${usd(refund - acctFee)}`, value: refund - acctFee, why: `The ${usd(prepFee)} preparer fee comes out too.` },
      ],
      cells: [usd(refund), usd(prepFee + acctFee)],
    },
    {
      id: "vita",
      doc: "note",
      kind: "Route B",
      name: "Free tax help (VITA)",
      lead: "Free",
      leadNote: "Book an appointment.",
      lines: [
        { id: "free", text: "IRS-certified volunteers prepare your return free.", why: "That's what a VITA site is." },
        { id: "who", text: "For families earning about $70,244 or less.", why: "The Reyes family earns less than that, so they qualify." },
        { id: "dd", text: "Your refund goes by direct deposit to your own account.", why: "Straight to their account, with no account fee in between." },
      ],
      clean: `No catch. Free help, and all ${usd(refund)} goes straight to their account.`,
      hint: "Look for any fee, or anything taken from the refund.",
      right: { how: `${usd(refund)} − $0 = ${usd(bLands)}`, value: bLands },
      slips: [
        { how: `${usd(refund)} − ${usd(acctFee)} = ${usd(refund - acctFee)}`, value: refund - acctFee, why: "Direct deposit to your own account has no refund account fee." },
        { how: `${usd(refund)} − ${usd(prepFee)} = ${usd(refund - prepFee)}`, value: refund - prepFee, why: "Volunteers prepare it free. There's no preparer fee." },
      ],
      cells: [usd(refund), "$0"],
    },
  ];

  return {
    id: "claim-whats-yours-refund",
    title: "Side by Side: one refund, two routes",
    intro: `The Reyes family is owed a ${usd(refund)} refund, with the EITC. They earn $48,000. Two ways to file. Made-up family, shop and fee.`,
    how: "Find where each route's costs hide. Then work out what lands in the bank.",
    who: { name: "The Reyes family", text: `Owed ${usd(refund)}. Earn $48,000. Want to keep as much as they can.` },
    offers,
    measure: { label: "Lands in the bank", better: "higher", format: usd, best: "Most lands" },
    columns: ["Refund", "Fees taken out"],
    workHint: "Start with the refund. Take off every fee that comes out of it.",
    picks: [
      {
        id: "reyes",
        ask: "Which route would you pick for the Reyes family?",
        right: "vita",
        rightWhy: `All ${usd(bLands)} lands in their account: ${usd(bLands - aLands)} more than Route A.`,
        wrong: { store: `${usd(prepFee + acctFee)} comes out of the refund. "$0 out of pocket" isn't free.` },
        reasons: [
          { id: "all", label: "All of the refund lands, and the help is free", right: true, why: "" },
          { id: "fast", label: "It's faster", why: "Speed isn't the difference. A refund with the EITC can't come before mid-February either way." },
          { id: "pocket", label: "Route A's $0 out of pocket costs nothing", why: `It costs ${usd(prepFee + acctFee)}, taken from the refund.` },
        ],
        hint: "Look at what lands in the bank each way.",
      },
    ],
    tasks: [
      {
        id: "refund-catch",
        label: "Find where Route A's fees hide",
        steps: catches(offers),
        proof: `You found the ${usd(prepFee)} preparer fee and the ${usd(acctFee)} account fee behind "$0 out of pocket," and saw the free route had none.`,
      },
      {
        id: "refund-lands",
        label: "Work out what lands in the bank each way",
        steps: works(offers),
        proof: `You worked out ${usd(aLands)} through the tax shop and ${usd(bLands)} through VITA.`,
      },
      {
        id: "refund-pick",
        label: "Pick the route, and say why",
        steps: [pickStep("reyes")],
        proof: `You picked the free VITA route: ${usd(bLands - aLands)} more lands in the bank.`,
      },
    ],
    why: "Your whole refund is yours. Don't pay to get it.",
    takeaway: "Find a free VITA site near you and book a date.",
    share: { headline: `Kept ${usd(bLands - aLands)}`, detail: "Found the fees hiding in \"$0 out of pocket\"" },
    yours: ["What will this cost in total, in writing, before you start?", "Does any fee come out of my refund?", "Will you sign my return as the preparer?"],
  };
})();

/* Count the Real Cost, Part 2: "Three offers" ----------------------------- */

const COUNT_AID = ((): SbsSetting => {
  const a = { cost: 34000, grants: 10000, loan: 5500, plus: 12500, ws: 2000 };
  const aAward = a.grants + a.loan + a.plus + a.ws;
  const aPay = a.cost - a.grants;
  const b = { listed: 17000, housing: 9000, grants: 10000, loan: 2000 };
  const bAward = b.grants + b.loan;
  const bPay = b.listed + b.housing - b.grants;
  const c = { cost: 32000, grants: 14000, ws: 4000 };
  const cAward = c.grants + c.ws;
  const cOwe = c.cost - cAward;
  const cPay = c.cost - c.grants;

  const offers: Offer[] = [
    {
      id: "ridge",
      doc: "letter",
      kind: "School 1",
      name: "Ridgecrest University",
      lead: `Your award: ${usd(aAward)}`,
      leadNote: `Cost of attendance: ${usd(a.cost)}.`,
      lines: [
        { id: "grant", text: `Grants and scholarships: ${usd(a.grants)}.`, why: "Free money. This one really lowers the price." },
        { id: "loan", text: `Student loan: ${usd(a.loan)}.`, why: "A loan, clearly named. It delays the price, but it isn't hidden." },
        { id: "plus", text: `Parent PLUS: ${usd(a.plus)}.`, catch: true, why: `A loan to his parent, counted in the "award." Loans don't lower the price; they delay it.` },
        { id: "ws", text: `Work-study: ${usd(a.ws)}.`, why: "A job he'd find and work. Worth knowing, but the big hidden piece is a loan." },
      ],
      hint: "Ask of each line: is it free money, a loan, or a job?",
      right: { how: `${usd(a.cost)} − ${usd(a.grants)} grants = ${usd(aPay)}`, value: aPay },
      slips: [
        { how: `${usd(a.cost)} − ${usd(aAward)} award = ${usd(a.cost - aAward)}`, value: a.cost - aAward, why: `The award counts ${usd(a.loan + a.plus)} of loans. Loans delay the price; they don't lower it.` },
        { how: `${usd(a.cost)} − ${usd(a.grants)} − ${usd(a.ws)} = ${usd(a.cost - a.grants - a.ws)}`, value: a.cost - a.grants - a.ws, why: "Work-study is pay for a job he has to find and work. It isn't taken off the price." },
      ],
      cells: [usd(aAward), usd(a.cost), usd(a.grants)],
    },
    {
      id: "valley",
      doc: "letter",
      kind: "School 2",
      name: "Valley State",
      lead: `Your award: ${usd(bAward)}`,
      leadNote: `Cost: ${usd(b.listed)}.`,
      lines: [
        { id: "cost", text: `Cost shown: ${usd(b.listed)}, tuition and fees.`, why: "True as far as it goes. Look at what it leaves out." },
        { id: "house", text: `Housing and food: not in the cost shown (about ${usd(b.housing)} on campus).`, catch: true, why: `He'll live on campus, so the real cost is ${usd(b.housing)} higher than shown.` },
        { id: "grant", text: `Grants: ${usd(b.grants)}.`, why: "Free money. This lowers the price." },
        { id: "loan", text: `Student loan: ${usd(b.loan)}.`, why: "A loan, named as one. Not the hidden part." },
      ],
      hint: "Ask: does the cost shown include everything he'll pay to live there?",
      right: { how: `${usd(b.listed)} + ${usd(b.housing)} − ${usd(b.grants)} grants = ${usd(bPay)}`, value: bPay },
      slips: [
        { how: `${usd(b.listed)} − ${usd(bAward)} award = ${usd(b.listed - bAward)}`, value: b.listed - bAward, why: `That leaves out housing and counts the ${usd(b.loan)} loan as aid.` },
        { how: `${usd(b.listed)} − ${usd(b.grants)} = ${usd(b.listed - b.grants)}`, value: b.listed - b.grants, why: `Housing and food are part of the cost: ${usd(b.housing)} more.` },
      ],
      cells: [usd(bAward), usd(b.listed + b.housing), usd(b.grants)],
    },
    {
      id: "harbor",
      doc: "letter",
      kind: "School 3",
      name: "Harbor College",
      lead: `You owe only ${usd(cOwe)}`,
      leadNote: `Cost of attendance: ${usd(c.cost)}. Award: ${usd(cAward)}.`,
      lines: [
        { id: "grant", text: `Grants and scholarships: ${usd(c.grants)}.`, why: "Free money. This lowers the price." },
        { id: "ws", text: `Work-study: ${usd(c.ws)}, already taken off what you owe.`, catch: true, why: `Work-study is a job he'd have to find and work. "You owe" hides ${usd(c.ws)} of his own work.` },
        { id: "renew", text: "This offer's grants renew each year.", why: "Good to know, and worth asking about. Not a hidden cost." },
      ],
      hint: "Find what was taken off \"what you owe\" that isn't free money.",
      right: { how: `${usd(c.cost)} − ${usd(c.grants)} grants = ${usd(cPay)}`, value: cPay },
      slips: [
        { how: `What it says you owe = ${usd(cOwe)}`, value: cOwe, why: `That takes off ${usd(c.ws)} of work-study, which is pay for a job he still has to find and work.` },
        { how: `Full cost = ${usd(c.cost)}`, value: c.cost, why: `Grants come off the price: ${usd(c.grants)} of them.` },
      ],
      cells: [usd(cAward), usd(c.cost), usd(c.grants)],
    },
  ];

  return {
    id: "count-the-real-cost-aid",
    title: "Side by Side: three aid offers",
    intro: "Jaylen got into three schools. He'll live on campus at any of them. Each sent an aid offer. Made-up student, schools and numbers.",
    how: "Find what each offer hides. Then work out what he'd really pay for one year.",
    who: { name: "Jaylen", text: "Living on campus. His family wants the lowest real price for one year." },
    offers,
    measure: { label: "What he'd really pay", better: "lower", format: usd, best: "Lowest price" },
    columns: ["Award shown", "Full cost", "Grants"],
    workHint: "What you'd really pay = the full cost minus grants and scholarships. Loans and work-study don't come off.",
    picks: [
      {
        id: "jaylen",
        ask: "Which offer costs Jaylen least?",
        right: "valley",
        rightWhy: `${usd(bPay)} for the year, the lowest, though its award looked smallest.`,
        wrong: {
          ridge: `The biggest award is the most expensive: ${usd(aPay)}, because ${usd(a.loan + a.plus)} of it is loans.`,
          harbor: `${usd(cPay)} once you add back the work-study he'd have to earn.`,
        },
        reasons: [
          { id: "grants", label: "Lowest price after grants, the money you don't pay back", right: true, why: "" },
          { id: "award", label: "It has the most aid", why: `It has the smallest award: ${usd(bAward)}. What counts is the price after grants.` },
          { id: "loan", label: "Its loan is smallest", why: "A small loan helps, but loans don't set the price. Grants do." },
        ],
        hint: "Look at the last column of the table.",
      },
    ],
    tasks: [
      {
        id: "aid-catch",
        label: "Find what each offer hides",
        steps: catches(offers),
        proof: `You found the ${usd(a.plus)} Parent PLUS loan counted as an award, the ${usd(b.housing)} of housing left out of a cost, and ${usd(c.ws)} of work-study taken off "what you owe."`,
      },
      {
        id: "aid-real",
        label: "Work out what he'd really pay at each school",
        steps: works(offers),
        proof: `You worked out ${usd(aPay)}, ${usd(bPay)} and ${usd(cPay)} for one year.`,
      },
      {
        id: "aid-pick",
        label: "Pick the offer that costs least, and say why",
        steps: [pickStep("jaylen")],
        proof: `You picked Valley State at ${usd(bPay)}, though its ${usd(bAward)} award looked smallest.`,
      },
    ],
    why: "The biggest award can be the most expensive school.",
    takeaway: "On your own offer, take the full cost minus grants. Write that number down.",
    share: { headline: `${usd(bPay)}, not ${usd(aPay)}`, detail: "Found the real price behind three aid offers" },
    yours: [
      "Ridgecrest: what's my price if we don't take the Parent PLUS loan?",
      "Valley State: what does housing and food cost on campus?",
      "Harbor: what happens if I can't find a work-study job?",
    ],
  };
})();

/* Credit Comeback, session 4: three people, five tools ------------------- */

const CREDIT_BUILDERS = ((): SbsSetting => {
  const secFee = 39;
  const secDeposit = 500; // a deposit, say $500, sets the limit [CK10]
  const cbAmount = 600;
  const cbApr = 12;
  const cbSetup = 15;
  const cbPay = monthlyPayment(cbAmount, cbApr, 12);
  const cbCost = round2(cbPay * 12 - cbAmount + cbSetup);
  const circlePay = 50;
  const circlePeople = 10;
  const rentFee = 10; // $10 a month at most [C8]
  const rentCost = rentFee * 12;
  const auntFee = 25;

  const offers: Offer[] = [
    {
      id: "secured",
      doc: "quote",
      kind: "Secured card",
      name: "Anchor Secured Card",
      lead: `Build credit with a ${usd(secDeposit)} deposit`,
      lines: [
        { id: "dep", text: `Your ${usd(secDeposit)} deposit sets your limit.`, why: "That's how a secured card works. The deposit is still your money." },
        { id: "fee", text: `Annual fee: ${usd(secFee)}. Reports to one of the three bureaus.`, catch: true, why: `Both questions, two bad answers: ${usd(secFee)} a year, every year, and only one bureau hears about it.` },
      ],
      hint: "Ask the two questions: what does it cost, and does it report to all three bureaus?",
      right: { how: `Annual fee = ${usd(secFee)}`, value: secFee },
      slips: [
        { how: `${usd(secDeposit)} + ${usd(secFee)} = ${usd(secDeposit + secFee)}`, value: secDeposit + secFee, why: `The ${usd(secDeposit)} deposit is still your money. Only the fee is a cost.` },
        { how: "$0", value: 0, why: `The ${usd(secFee)} annual fee is a cost every year.` },
      ],
      cells: [`${usd(secDeposit)} deposit`, "1 bureau"],
    },
    {
      id: "builder",
      doc: "app",
      kind: "Credit-builder loan",
      name: "Step Up loan",
      lead: `Build credit for ${usd(cbPay)} a month`,
      lines: [
        { id: "end", text: `The ${usd(cbAmount)} sits in savings. You get it after the last payment.`, why: "That's how these loans work: you pay first and get the money at the end." },
        { id: "pay", text: `A new payment every month for 12 months, at ${cbApr}% APR plus a ${usd(cbSetup)} setup fee.`, catch: true, why: `A new payment for a year, and ${usd(cbCost)} in interest and fees. In a trial, these loans hurt people already juggling loans.` },
        { id: "rep", text: "Reports to all three bureaus.", why: "That's what you want to hear." },
      ],
      hint: "Look for what it adds to your month, and what that costs.",
      right: { how: `${usd(cbPay)} × 12 − ${usd(cbAmount)} + ${usd(cbSetup)} = ${usd(cbCost)}`, value: cbCost },
      slips: [
        { how: `${usd(cbPay)} × 12 = ${usd(round2(cbPay * 12))}`, value: round2(cbPay * 12), why: `You get the ${usd(cbAmount)} back at the end. The cost is what's above it.` },
        { how: `Setup fee = ${usd(cbSetup)}`, value: cbSetup, why: `Interest counts too: ${usd(round2(cbPay * 12 - cbAmount))} over the year.` },
      ],
      cells: [`${usd(cbPay)} a month`, "3 bureaus"],
    },
    {
      id: "circle",
      doc: "note",
      kind: "Lending circle",
      name: "Neighbors Circle",
      lead: "No fees. Reports to all three bureaus.",
      lines: [
        { id: "in", text: `${circlePeople} people each put in ${usd(circlePay)} a month.`, why: "That's the circle: the same idea as a tanda or sou-sou." },
        { id: "turn", text: `Each month, one person gets ${usd(circlePay * circlePeople)}.`, why: "Everyone gets a turn. The money is the group's own." },
        { id: "rep", text: "On-time payments go to all three bureaus.", why: "That's the part that builds credit." },
      ],
      clean: `No catch. No fee, and it reports to all three. The ${usd(circlePay)} a month is your own money going around.`,
      hint: "Look for a fee, or a bureau it doesn't report to.",
      right: { how: "No fees = $0", value: 0 },
      slips: [
        { how: `${usd(circlePay)} × ${circlePeople} = ${usd(circlePay * circlePeople)}`, value: circlePay * circlePeople, why: "That money comes back to you on your turn. It isn't a cost." },
        { how: `${usd(circlePay)} × 12 = ${usd(circlePay * 12)}`, value: circlePay * 12, why: "Payments go around the circle and come back. There's no fee." },
      ],
      cells: [`${usd(circlePay)} a month`, "3 bureaus"],
    },
    {
      id: "rent",
      doc: "letter",
      kind: "Rent reporting",
      name: "Maple Court rent reporting",
      lead: "Your rent can build your credit",
      lines: [
        { id: "rent", text: "Reports the rent you already pay on time.", why: "No new bill to pay, just your rent, counted." },
        { id: "fee", text: `Fee: ${usd(rentFee)} a month, on top of rent.`, catch: true, why: `${usd(rentFee)} a month is ${usd(rentCost)} a year. In California, that's the most it can be.` },
        { id: "who", text: "Offered by the landlord of a large building.", why: "In California, landlords of larger buildings must offer this." },
      ],
      hint: "Look for what it adds to your rent.",
      right: { how: `${usd(rentFee)} × 12 = ${usd(rentCost)}`, value: rentCost },
      slips: [
        { how: `${usd(rentFee)}`, value: rentFee, why: "It's every month: 12 times a year." },
        { how: "$0: rent is paid anyway", value: 0, why: `Rent you'd pay anyway. The ${usd(rentFee)} fee is extra.` },
      ],
      cells: [`${usd(rentFee)} a month`, "3 bureaus"],
    },
    {
      id: "au",
      doc: "app",
      kind: "Authorized user",
      name: "Aunt Denise's card",
      lead: "Free. Her 15 years of on-time history on your report.",
      lines: [
        { id: "hist", text: "Her card's whole history lands on your report, good or bad.", why: "Hers is good: 15 years on time. That's why it helps." },
        { id: "fee", text: `Her card's annual fee: ${usd(auntFee)}. She pays it.`, why: "Her fee, her card. Adding you costs nothing." },
        { id: "less", text: "Newer scores count it less than an account of your own.", catch: true, why: "It helps a short history, but it's not the same as your own account." },
      ],
      hint: "Look for what it doesn't do as well as your own account.",
      right: { how: "Cost to you = $0", value: 0 },
      slips: [
        { how: `Her fee = ${usd(auntFee)}`, value: auntFee, why: "Her card's fee is hers. Adding you costs nothing." },
        { how: "Her balance = $1,200", value: 1200, why: "Her balance is hers to pay. Being an authorized user costs you nothing." },
      ],
      cells: ["$0", "Ask the card company"],
    },
  ];

  const pickLuis: Pick = {
    id: "luis",
    about: "Luis again. His month is tight, and he rents in a 40-unit building.",
    ask: "Which tool fits Luis?",
    right: "rent",
    rightWhy: `${usd(rentFee)} a month for rent he already pays on time: the smallest new cost.`,
    wrong: {
      secured: `It ties up ${usd(secDeposit)} he doesn't have spare, and reports to only one bureau.`,
      builder: "A new monthly payment on top of his loans. In a trial, that hurt people like him.",
      circle: `${usd(circlePay)} a month is a new payment his tight month may not hold.`,
      au: "No one has offered to add him to a card.",
    },
    reasons: [
      { id: "small", label: "Smallest new cost, on rent he already pays", right: true, why: "" },
      { id: "free", label: "It's free", why: `It costs ${usd(rentFee)} a month: ${usd(rentCost)} a year.` },
      { id: "most", label: "It reports to the most bureaus", why: "Three of these tools report to all three. What fits Luis is the small cost." },
    ],
    hint: "His month is tight. Which tool adds the least to it?",
  };
  const pickTasha: Pick = {
    id: "tasha",
    about: `Tasha's family already runs a tanda. She has no score yet and ${usd(circlePay)} a month to spare.`,
    ask: "Which tool fits Tasha?",
    right: "circle",
    rightWhy: "The tanda she knows, now reported to all three bureaus, with no fee.",
    wrong: {
      secured: `It costs ${usd(secFee)} a year and reports to one bureau.`,
      builder: `It works, but costs ${usd(cbCost)}. The circle does the same for $0.`,
      rent: "She doesn't rent from a large building that offers it.",
      au: "No one has offered to add her to a card.",
    },
    reasons: [
      { id: "fit", label: "Like her family's tanda, no fee, reports to all three", right: true, why: "" },
      { id: "free", label: `It pays her ${usd(circlePay * circlePeople)}`, why: "That's everyone's payments coming around. It's her own money back." },
      { id: "proven", label: "Lending circles always raise scores", why: "Score gains are promising, not proven." },
    ],
    hint: "What does Tasha's family already do?",
  };
  const pickRay: Pick = {
    id: "ray",
    about: "Ray is 20 with one year of history. His aunt has paid her card on time for 15 years and offers to add him.",
    ask: "Which tool fits Ray?",
    right: "au",
    rightWhy: "A short history gains the most from her long, clean one, at no cost.",
    wrong: {
      secured: `It costs ${usd(secFee)} a year and reports to one bureau. His aunt's offer is free.`,
      builder: `${usd(cbCost)} and a new payment, when a free option is on the table.`,
      circle: "It could help, but his aunt's offer adds 15 years of history at no cost.",
      rent: `${usd(rentCost)} a year, when his aunt's offer is free.`,
    },
    reasons: [
      { id: "short", label: "Short history: her long, clean record helps most, free", right: true, why: "" },
      { id: "full", label: "Scores count it the same as his own account", why: "Newer scores count it less than your own account. It still helps a short history." },
      { id: "own", label: "It's his own account", why: "It's her account. Her history lands on his report, good or bad." },
    ],
    hint: "Ray's history is short. Whose history could he borrow?",
  };
  const pickHurt: Pick = {
    id: "hurt",
    about: "Luis pays a car loan and a phone plan, and his month is tight.",
    ask: "Which tool would hurt Luis?",
    right: "builder",
    rightWhy: "A new monthly payment on top of his loans. In a trial, that hurt people already juggling loans.",
    wrong: {
      secured: "It costs a little, but it's not the one the research warns about.",
      circle: "A new payment, but it's not the one the trial found hurt people juggling loans.",
      rent: `It adds ${usd(rentFee)} a month to rent he already pays, not a new loan payment.`,
      au: "No one has offered, and it costs nothing.",
    },
    reasons: [
      { id: "juggle", label: "He's already juggling loans, and it adds a new payment", right: true, why: "" },
      { id: "cost", label: "It costs the most", why: "Rent reporting costs more in a year. The harm is the new payment." },
      { id: "report", label: "It doesn't report", why: "It reports to all three. The harm is the new payment for someone already juggling." },
    ],
    hint: "In a trial, one tool hurt people already juggling loans.",
  };

  return {
    id: "credit-comeback-builders",
    title: "Side by Side: five ways to build credit",
    intro: "Five credit-building tools, and three people who each need one. Every tool has something to ask about. Made-up people and offers.",
    how: "Find the catch in each tool and work out its cost for a year. Then match each person to a tool.",
    who: { name: "Luis, Tasha and Ray", text: "Three people, three different months. One tool would hurt one of them." },
    offers,
    measure: { label: "Cost for a year", better: "lower", format: usd, best: "Costs least", note: "Cost is one question. The other: does it fit the person's month?" },
    columns: ["Money in", "Reports to"],
    workHint: "Count only money you don't get back: fees and interest. A deposit or savings that comes back isn't a cost.",
    // Luis first: the tool that would hurt him, then the one that fits.
    picks: [pickHurt, pickLuis, pickTasha, pickRay],
    tasks: [
      {
        id: "builder-cost",
        label: "Find each tool's catch and its cost for a year",
        steps: [...catches(offers), ...works(offers)],
        proof: `You found each tool's catch and worked out a year's cost: ${usd(secFee)} for the secured card, ${usd(cbCost)} for the credit-builder loan, $0 for the circle, ${usd(rentCost)} for rent reporting, $0 as an authorized user.`,
      },
      {
        id: "builder-match",
        label: "Match each person to a tool, with a reason",
        steps: [pickStep("luis"), pickStep("tasha"), pickStep("ray")],
        proof: "You matched Luis to rent reporting, Tasha to the lending circle and Ray to his aunt's card, each with a reason.",
      },
      {
        id: "builder-hurt",
        label: "Name the tool that would hurt, and why",
        steps: [pickStep("hurt")],
        proof: "You named the credit-builder loan as the one that would hurt Luis, who's already juggling loans.",
      },
    ],
    why: "The right credit tool depends on what you already carry.",
    takeaway: "Pick your tool. Ask: does it report to all three bureaus, and what does it cost?",
    share: { headline: "3 matched", detail: "Matched three people to credit tools, and found the one that would hurt" },
    yours: ["Does it report to all three bureaus?", "What does it cost, in fees and interest, for a year?", "Does it add a payment my month can't hold?"],
  };
})();

/* Keys, session 3: two Loan Estimates for the same house ------------------ */

const KEYS_LOAN = ((): SbsSetting => {
  const loan = 400000;
  const years = 30;
  const months = years * 12;
  const a = { rate: 6.25, points: 8000, other: 7000 };
  const aClose = a.points + a.other;
  const b = { rate: 6.625, close: 6500 };
  const aPay = monthlyPayment(loan, a.rate, months);
  const bPay = monthlyPayment(loan, b.rate, months);
  const aInt5 = interestPaid(loan, a.rate, months, 60);
  const bInt5 = interestPaid(loan, b.rate, months, 60);
  const aCost5 = round2(aClose + aInt5);
  const bCost5 = round2(b.close + bInt5);
  // How many months until A's lower interest wins back its higher closing costs.
  let breakEven = 0;
  for (let m = 1; m <= months; m++) {
    if (interestPaid(loan, b.rate, months, m) - interestPaid(loan, a.rate, months, m) >= aClose - b.close) {
      breakEven = m;
      break;
    }
  }
  const beYears = Math.floor(breakEven / 12);
  const beMonths = breakEven % 12;
  const beText = `${beYears} years${beMonths ? ` and ${beMonths} months` : ""}`;

  const offers: Offer[] = [
    {
      id: "a",
      doc: "form",
      kind: "Loan Estimate A",
      name: "Bayline Home Loans",
      lead: `Lower rate: ${a.rate}%`,
      leadNote: `${usd(aPay)} a month, ${years}-year fixed.`,
      lines: [
        { id: "amt", text: `Loan amount: ${usd(loan)}.`, why: "The same loan amount on both. Not the catch." },
        { id: "pts", text: `Points: ${usd(a.points)} (2% of the loan) to buy the lower rate.`, catch: true, why: `The lower rate costs ${usd(a.points)} up front, at closing.` },
        { id: "close", text: `Other closing costs: ${usd(a.other)}.`, why: "Normal fees. The points are what make this one cost more to close." },
        { id: "warn", text: "Prepayment penalty: No. Balloon payment: No.", why: "Good: neither warning applies." },
      ],
      hint: "Page 2 of a Loan Estimate lists fees and points. Look there.",
      right: { how: `${usd(aClose)} to close + ${usd(aInt5)} interest = ${usd(aCost5)}`, value: aCost5 },
      slips: [
        { how: `${usd(aPay)} × 60 = ${usd(round2(aPay * 60))}`, value: round2(aPay * 60), why: "Part of each payment pays down the loan. Count interest plus closing costs." },
        { how: `Closing costs only = ${usd(aClose)}`, value: aClose, why: `Five years of interest count too: ${usd(aInt5)}.` },
      ],
      cells: [`${a.rate}%`, usd(aPay), usd(aClose)],
    },
    {
      id: "b",
      doc: "form",
      kind: "Loan Estimate B",
      name: "Crestview Mortgage",
      lead: `Low closing costs: ${usd(b.close)}`,
      leadNote: `${usd(bPay)} a month, ${years}-year fixed.`,
      lines: [
        { id: "amt", text: `Loan amount: ${usd(loan)}.`, why: "The same loan amount on both." },
        { id: "rate", text: `Rate: ${b.rate}%.`, why: "Higher than A, and shown plainly on page 1." },
        { id: "pts", text: "Points: $0.", why: "No points: the rate isn't bought down." },
        { id: "warn", text: "Prepayment penalty: No. Balloon payment: No.", why: "Good: neither warning applies." },
      ],
      clean: `No catch. A higher rate, said plainly, and ${usd(aClose - b.close)} less to close.`,
      hint: "Check page 1's warnings and page 2's fees. Is anything hiding?",
      right: { how: `${usd(b.close)} to close + ${usd(bInt5)} interest = ${usd(bCost5)}`, value: bCost5 },
      slips: [
        { how: `${usd(bPay)} × 60 = ${usd(round2(bPay * 60))}`, value: round2(bPay * 60), why: "Part of each payment pays down the loan. Count interest plus closing costs." },
        { how: `Closing costs only = ${usd(b.close)}`, value: b.close, why: `Five years of interest count too: ${usd(bInt5)}.` },
      ],
      cells: [`${b.rate}%`, usd(bPay), usd(b.close)],
    },
  ];

  return {
    id: "keys-loan-estimates",
    title: "Side by Side: two Loan Estimates",
    intro: `The Okafors are buying a $500,000 home with ${usd(loan)} borrowed. They plan to stay about five years. Two lenders, same form. Made-up family, lenders and numbers.`,
    how: "Find what each Loan Estimate hides. Then work out what each costs over five years.",
    who: { name: "The Okafors", text: "Plan to stay about five years, then move closer to family." },
    offers,
    measure: { label: "Cost over 5 years", better: "lower", format: usd, best: "Least over 5 years" },
    columns: ["Rate", "Payment", "Closing costs"],
    workHint: "Cost over 5 years = closing costs + the interest in the first 60 payments.",
    picks: [
      {
        id: "okafor",
        ask: "Which loan would you pick for the Okafors?",
        right: "b",
        rightWhy: `${usd(round2(aCost5 - bCost5))} less over five years. A's lower rate takes ${beText} to win back its points.`,
        wrong: { a: `Its points take ${beText} to win back. Over five years it costs ${usd(round2(aCost5 - bCost5))} more.` },
        reasons: [
          { id: "five", label: "Lower cost over the five years they'll stay", right: true, why: "" },
          { id: "rate", label: "A lower rate always wins", why: `Only if you stay long enough. Here that's ${beText}.` },
          { id: "pay", label: "Its payment is lower", why: "B's payment is higher. It wins on closing costs." },
        ],
        hint: "Look at the cost over five years, and how long they'll stay.",
      },
    ],
    tasks: [
      {
        id: "le-catch",
        label: "Find what each Loan Estimate hides",
        steps: catches(offers),
        proof: `You found the ${usd(a.points)} in points behind the lower rate, and saw B was straight.`,
      },
      {
        id: "le-five",
        label: "Work out each loan's cost over five years",
        steps: works(offers),
        proof: `You worked out ${usd(aCost5)} for A and ${usd(bCost5)} for B over five years.`,
      },
      {
        id: "le-pick",
        label: "Pick the loan for the Okafors, and say why",
        steps: [pickStep("okafor")],
        proof: `You picked B: ${usd(round2(aCost5 - bCost5))} less over the five years they'll stay.`,
      },
    ],
    why: "The same house can cost very different amounts, by loan.",
    takeaway: "Write three questions to ask a lender about its Loan Estimate.",
    share: { headline: `Saved ${usd(round2(aCost5 - bCost5))}`, detail: "Compared two Loan Estimates over five years" },
    yours: ["What would my rate be with no points?", "Which of these fees can I shop for?", "Is there a prepayment penalty or a balloon payment?"],
  };
})();

/* Money Moves, session 2: teen accounts ----------------------------------- */

const TEEN_ACCOUNTS = ((): SbsSetting => {
  const months = 48; // age 15 to 19
  const aFee = 12;
  const aMonthsAfter18 = 12;
  const aCost = aFee * aMonthsAfter18;
  const bFee = 5;
  const bMin = 100;
  const bCost = bFee * months;
  const odFee = 35; // often $35 or more [YF13]
  const odPerYear = 2;
  const cCost = odFee * odPerYear * (months / 12);

  const offers: Offer[] = [
    {
      id: "a",
      doc: "quote",
      kind: "Account 1",
      name: "Pine Street Teen Checking",
      lead: "No monthly fee",
      lines: [
        { id: "card", text: "Debit card in your name.", why: "What you'd want. Not a cost." },
        { id: "od", text: "Overdraft: off.", why: "Good. Off means no $35 surprise." },
        { id: "at18", text: `At 18 it becomes Everyday Checking: ${usd(aFee)} a month.`, catch: true, why: `The free part ends at 18. Then it's ${usd(aFee)} a month.` },
      ],
      hint: "Look for what changes when you turn 18.",
      right: { how: `${usd(aFee)} × ${aMonthsAfter18} months (18 to 19) = ${usd(aCost)}`, value: aCost },
      slips: [
        { how: "No monthly fee = $0", value: 0, why: `No fee until 18. Then ${usd(aFee)} a month.` },
        { how: `${usd(aFee)} × ${months} = ${usd(aFee * months)}`, value: aFee * months, why: "The fee starts at 18, so only the last 12 of the 48 months." },
      ],
      cells: [`$0, then ${usd(aFee)} at 18`, "Fee at 18"],
    },
    {
      id: "b",
      doc: "letter",
      kind: "Account 2",
      name: "Harbor Credit Union Youth Account",
      lead: "Stays free at 18",
      lines: [
        { id: "min", text: `Minimum balance: ${usd(bMin)}, or a ${usd(bFee)} fee that month.`, catch: true, why: `Maya usually has $40 to $80, so the ${usd(bFee)} fee hits every month.` },
        { id: "od", text: "Overdraft: off.", why: "Good. Off means no $35 surprise." },
        { id: "18", text: "No change at 18.", why: "True: nothing changes at 18." },
      ],
      hint: "Compare what it asks you to keep in it with what Maya usually has.",
      right: { how: `${usd(bFee)} × ${months} months = ${usd(bCost)}`, value: bCost },
      slips: [
        { how: "Free at 18 = $0", value: 0, why: `Her balance is usually under ${usd(bMin)}, so the ${usd(bFee)} fee hits most months.` },
        { how: `Minimum = ${usd(bMin)}`, value: bMin, why: `The ${usd(bMin)} is a balance to keep, not a fee. The fee is ${usd(bFee)} a month.` },
      ],
      cells: [`${usd(bFee)} under ${usd(bMin)}`, "Minimum balance"],
    },
    {
      id: "c",
      doc: "app",
      kind: "Account 3",
      name: "Swift Teen Debit",
      lead: "Free debit card, no monthly fee",
      lines: [
        { id: "fee", text: "No monthly fee. No minimum.", why: "True. The catch is somewhere else." },
        { id: "od", text: `Overdraft: on. ${usd(odFee)} each time.`, catch: true, why: `Overdraft is on, so every time she goes over costs ${usd(odFee)}.` },
        { id: "app", text: "App with spending alerts.", why: "Useful. Not a cost." },
      ],
      hint: "Look for what happens if a card buy is more than what's in the account.",
      right: { how: `${odPerYear} × ${usd(odFee)} × 4 years = ${usd(cCost)}`, value: cCost },
      slips: [
        { how: "No monthly fee = $0", value: 0, why: `Overdraft is on, so each time she goes over costs ${usd(odFee)}.` },
        { how: `${usd(odFee)} once`, value: odFee, why: `It's ${usd(odFee)} each time, twice a year, for four years.` },
      ],
      cells: ["$0", `Overdraft on, ${usd(odFee)}`],
    },
  ];

  return {
    id: "money-moves-accounts",
    title: "Side by Side: three accounts for a 15-year-old",
    intro: "Maya is 15. She babysits, and usually has $40 to $80 in her account. Twice last year, a card buy would have gone over. Made-up person and accounts.",
    how: "Find the catch in each account. Then work out its fees from now until she's 19.",
    who: { name: "Maya, 15", text: "Usually has $40 to $80. Would have gone over twice last year." },
    offers,
    measure: { label: "Fees, age 15 to 19", better: "lower", format: usd, best: "Fewest fees" },
    columns: ["Monthly fee", "The catch"],
    workHint: "Count every fee she'd pay over 48 months, with her habits: $40 to $80, and two slips a year.",
    picks: [
      {
        id: "maya",
        ask: "Which account would you open, if you were Maya?",
        right: "a",
        rightWhy: `${usd(aCost)} at most, and a reminder before 18 lets her switch before the fee starts.`,
        wrong: {
          b: `Her balance sits under ${usd(bMin)}, so it's ${usd(bFee)} most months: ${usd(bCost)} over four years.`,
          c: `Overdraft is on: two slips a year at ${usd(odFee)} is ${usd(cCost)}. If you open it, turn overdraft off first.`,
        },
        reasons: [
          { id: "least", label: "Lowest fees, and she can switch before 18", right: true, why: "" },
          { id: "free", label: "It's free forever", why: `It's free until 18. Then it's ${usd(aFee)} a month.` },
          { id: "card", label: "It has a debit card", why: "All three have a card. The difference is the fees." },
        ],
        hint: "Look at the fees column. Then think about what she can do before 18.",
      },
    ],
    tasks: [
      {
        id: "teen-catch",
        label: "Find the catch in each account",
        steps: catches(offers),
        proof: `You found the ${usd(aFee)} fee at 18, the ${usd(bMin)} minimum, and overdraft turned on at ${usd(odFee)} a time.`,
      },
      {
        id: "teen-fees",
        label: "Work out each account's fees to age 19",
        steps: works(offers),
        proof: `You worked out ${usd(aCost)}, ${usd(bCost)} and ${usd(cCost)} in fees over four years.`,
      },
      {
        id: "teen-pick",
        label: "Pick the account you'd open, and say why",
        steps: [pickStep("maya")],
        proof: `You picked Pine Street: ${usd(aCost)} at most, with time to switch before 18.`,
      },
    ],
    why: "A free account can cost more than you think.",
    takeaway: "Check your account: is overdraft on or off? Ask, and turn it off.",
    share: { headline: "Caught 3 catches", detail: "Found the fee hiding in three teen accounts" },
    yours: ["Is overdraft on or off?", "Is there a minimum balance, and what's the fee under it?", "What changes when I turn 18?"],
  };
})();

/* Launch Year, session 2: three paths for one student --------------------- */

const LAUNCH_PATHS = ((): SbsSetting => {
  const weekBachelor = 1578; // typical week with a bachelor's, 2025 [YF24]
  const bachelorYear = weekBachelor * 52;
  const a = { tuition: 6000, grants: 6000, housing: 16000, books: 1200 };
  const aYear1 = a.tuition + a.housing + a.books - a.grants;
  const units = 30;
  const perUnit = 46; // [YF19]
  const b = { enroll: units * perUnit, books: 1000, bus: 600 };
  const bYear1 = b.enroll - b.enroll + b.books + b.bus;
  const c = { wage: 20, hours: 2000, tools: 800, needHours: 8000 }; // 8,000 hours to sit the exam [CA60]
  const cPay = c.wage * c.hours;
  const cYear1 = c.tools - cPay; // negative: she earns
  const cYears = c.needHours / c.hours;
  const year1 = (v: number) => (v < 0 ? `Earns ${usd(-v)}` : `Costs ${usd(v)}`);

  const offers: Offer[] = [
    {
      id: "csu",
      doc: "letter",
      kind: "Path 1",
      name: "A Cal State campus",
      lead: "Grants cover tuition",
      lines: [
        { id: "tuit", text: `Tuition and fees: ${usd(a.tuition)}. Grants: ${usd(a.grants)}.`, why: "True: grants cover tuition. Look at what they don't cover." },
        { id: "house", text: `Housing and food on campus: ${usd(a.housing)}.`, catch: true, why: `Grants cover tuition, not living there: ${usd(a.housing)} a year.` },
        { id: "books", text: `Books and supplies: ${usd(a.books)}.`, why: "A real cost, and it's listed. The big one is housing." },
        { id: "yrs", text: "Bachelor's degree in 4 years.", why: "Four years, if she finishes on time." },
      ],
      hint: "Grants cover tuition. What else does living on campus cost?",
      right: { how: `${usd(a.tuition)} + ${usd(a.housing)} + ${usd(a.books)} − ${usd(a.grants)} = ${usd(aYear1)}`, value: aYear1 },
      slips: [
        { how: `${usd(a.tuition)} − ${usd(a.grants)} = $0`, value: 0, why: `Grants cover tuition. Housing, food and books are ${usd(aYear1)} more.` },
        { how: `${usd(a.tuition)} + ${usd(a.housing)} + ${usd(a.books)} = ${usd(a.tuition + a.housing + a.books)}`, value: a.tuition + a.housing + a.books, why: `The grants come off: ${usd(a.grants)}.` },
      ],
      cells: ["4", `${usd(bachelorYear)} a year (U.S. median)`],
    },
    {
      id: "cc",
      doc: "letter",
      kind: "Path 2",
      name: "Community college, then transfer",
      lead: `$${perUnit} a unit, waived by the Promise Grant`,
      lines: [
        { id: "waive", text: `${units} units × $${perUnit} = ${usd(b.enroll)}, waived for her.`, why: "She qualifies for the Promise Grant, so enrollment is $0." },
        { id: "books", text: `Books and bus pass: about ${usd(b.books + b.bus)}, not covered.`, catch: true, why: `The grant waives enrollment only. Books and the bus are ${usd(b.books + b.bus)}.` },
        { id: "xfer", text: "Transfer degree: a promised place at a Cal State, but not always the campus or major she wants.", catch: true, why: "The place is promised. Her first-choice campus and major aren't." },
        { id: "yrs", text: "2 years, then 2 more after transfer.", why: "Four years to the same bachelor's." },
      ],
      hint: "What does the grant cover, and what does the transfer promise leave out?",
      right: { how: `${usd(b.enroll)} − ${usd(b.enroll)} + ${usd(b.books)} + ${usd(b.bus)} = ${usd(bYear1)}`, value: bYear1 },
      slips: [
        { how: "Waived = $0", value: 0, why: `The grant covers enrollment, not books and the bus: ${usd(bYear1)}.` },
        { how: `${units} × $${perUnit} = ${usd(b.enroll)}`, value: b.enroll, why: "The Promise Grant waives that. Books and the bus are what she pays." },
      ],
      cells: ["2 + 2", `${usd(bachelorYear)} a year (U.S. median)`],
    },
    {
      id: "appr",
      doc: "letter",
      kind: "Path 3",
      name: "Electrical apprenticeship",
      lead: `Paid while you learn: ${usd(c.wage)} an hour`,
      lines: [
        { id: "pay", text: `${usd(c.wage)} an hour, about ${n0(c.hours)} hours a year.`, why: "She earns from day one. That's the point of an apprenticeship." },
        { id: "tools", text: `Tools you buy: ${usd(c.tools)} in year one.`, catch: true, why: `A cost that comes out of her pay: ${usd(c.tools)}.` },
        { id: "done", text: "Completion rate: ask the program.", catch: true, why: "Not everyone finishes. Ask each program its completion rate." },
        { id: "hrs", text: `${n0(c.needHours)} hours of work to sit the electrician's exam.`, why: `At ${n0(c.hours)} hours a year, that's ${cYears} years.` },
      ],
      hint: "Look for what she pays for, and what the program doesn't say.",
      right: { how: `${usd(cPay)} pay − ${usd(c.tools)} tools = earns ${usd(-cYear1)}`, value: cYear1 },
      slips: [
        { how: `${usd(c.wage)} × ${n0(c.hours)} = earns ${usd(cPay)}`, value: -cPay, why: `Tools come out of it: ${usd(c.tools)}.` },
        { how: `Tools = costs ${usd(c.tools)}`, value: c.tools, why: `She's paid while she learns: ${n0(c.hours)} hours × ${usd(c.wage)}.` },
      ],
      cells: [`${cYears}`, "About $80,000 (first year after, U.S. average)"],
    },
  ];

  return {
    id: "launch-year-paths",
    title: "Side by Side: three paths for one student",
    intro: "Daniela is a senior. She wants a bachelor's degree, and her family can't pay for housing. Three paths. Made-up student and costs; the pay figures are real national ones.",
    how: "Find the hidden cost in each path. Then work out what year one costs her, or pays her.",
    who: { name: "Daniela, 17", text: "Wants a bachelor's degree. Her family can't pay for housing." },
    offers,
    measure: { label: "Year one", better: "lower", format: year1, best: null, note: "Year one only. Check where each path leads." },
    columns: ["Years to finish", "Pay after"],
    workHint: "Add what she pays in year one. Take off grants, or her pay.",
    picks: [
      {
        id: "daniela",
        ask: "Which path gets Daniela to a bachelor's for the least?",
        right: "cc",
        rightWhy: `The same bachelor's in four years, for ${usd(aYear1 - bYear1)} less in year one than the Cal State.`,
        wrong: {
          csu: `Housing and food push year one to ${usd(aYear1)}, which her family can't cover.`,
          appr: "It pays now, but it doesn't lead to the bachelor's she wants.",
        },
        reasons: [
          { id: "same", label: "Same degree, much less in year one", right: true, why: "" },
          { id: "free", label: "It's free", why: `The grant covers enrollment, not books and the bus: ${usd(bYear1)}.` },
          { id: "any", label: "She can transfer to any campus she wants", why: "A place is promised, but not always the campus or major she wants." },
        ],
        hint: "She wants a bachelor's. Of the paths that lead there, which costs least?",
      },
    ],
    tasks: [
      {
        id: "path-catch",
        label: "Find the hidden cost in each path",
        steps: catches(offers),
        proof: `You found the Cal State's ${usd(a.housing)} for housing, the books and bus the Promise Grant skips, the transfer's limits, and the apprenticeship's tools and completion rate.`,
      },
      {
        id: "path-year1",
        label: "Work out year one for each path",
        steps: works(offers),
        proof: `You worked out year one: the Cal State costs ${usd(aYear1)}, community college ${usd(bYear1)}, and the apprenticeship earns ${usd(-cYear1)}.`,
      },
      {
        id: "path-pick",
        label: "Pick Daniela's path, and say why",
        steps: [pickStep("daniela")],
        proof: `You picked community college then transfer: the same bachelor's, ${usd(aYear1 - bYear1)} less in year one.`,
      },
    ],
    why: "The cheapest road isn't always the one that costs least.",
    takeaway: "Pick a Plan A and a Plan B, and find one real program for each.",
    share: { headline: "Plan A, priced", detail: "Compared three paths by year one, years and pay" },
    yours: ["What does year one cost in total, with housing and books?", "What's your completion rate?", "What doesn't the grant cover?"],
  };
})();

/* Own It, Young Founders: three ways to pay for supplies ------------------ */

const FOUNDER_SUPPLIES = ((): SbsSetting => {
  const shirts = 25;
  const price = 24;
  const supplies = 400;
  const cushion = 500;
  const sales = shirts * price;
  const loanBack = 450;
  const aProfit = sales - supplies;
  const bProfit = sales - loanBack;
  const cProfit = sales - supplies;
  const aCushion = cushion - supplies;

  const offers: Offer[] = [
    {
      id: "save",
      doc: "app",
      kind: "Way 1",
      name: "Her own savings",
      lead: "No one to pay back",
      lines: [
        { id: "use", text: `Uses ${usd(supplies)} of her ${usd(cushion)} cushion.`, catch: true, why: `Her cushion drops to ${usd(aCushion)} until the shirts sell.` },
        { id: "int", text: "No interest.", why: "True. Nothing extra to pay." },
        { id: "now", text: "Supplies today.", why: "Fast. Not a cost." },
      ],
      hint: "Look at what's left for a surprise while she waits for sales.",
      right: { how: `${shirts} × ${usd(price)} − ${usd(supplies)} = ${usd(aProfit)}`, value: aProfit },
      slips: [
        { how: `${shirts} × ${usd(price)} = ${usd(sales)}`, value: sales, why: `That's sales. The ${usd(supplies)} of supplies comes out.` },
        { how: `${usd(cushion)} − ${usd(supplies)} = ${usd(aCushion)}`, value: aCushion, why: "That's her cushion, not her profit. Profit is sales minus supplies." },
      ],
      cells: [usd(aCushion), "No one"],
    },
    {
      id: "aunt",
      doc: "note",
      kind: "Way 2",
      name: "A loan from her aunt",
      lead: "Family helps family",
      lines: [
        { id: "amt", text: `Aunt lends ${usd(supplies)}.`, why: "The amount she needs." },
        { id: "back", text: `Pay back ${usd(loanBack)} when the shirts sell.`, catch: true, why: `${usd(loanBack - supplies)} more than she borrowed, out of her profit.` },
        { id: "keep", text: "Her cushion stays untouched.", why: "True. That's the good part." },
      ],
      hint: "Compare what she borrows with what she pays back.",
      right: { how: `${shirts} × ${usd(price)} − ${usd(loanBack)} = ${usd(bProfit)}`, value: bProfit },
      slips: [
        { how: `${shirts} × ${usd(price)} − ${usd(supplies)} = ${usd(sales - supplies)}`, value: sales - supplies, why: `She pays back ${usd(loanBack)}, not ${usd(supplies)}.` },
        { how: `${usd(loanBack)} − ${usd(supplies)} = ${usd(loanBack - supplies)}`, value: loanBack - supplies, why: "That's the extra she pays. Profit is sales minus what she pays back." },
      ],
      cells: [usd(cushion), usd(loanBack)],
    },
    {
      id: "pre",
      doc: "app",
      kind: "Way 3",
      name: "Pre-orders",
      lead: "Customers pay first",
      lines: [
        { id: "pay", text: `${shirts} buyers pay ${usd(price)} up front.`, why: `${usd(sales)} in before she buys a thing.` },
        { id: "app", text: "Paid into her teen payment app account.", catch: true, why: "This app's teen accounts can't take payment for goods. Use cash or a parent-held account." },
        { id: "late", text: "Shirts delivered in two weeks.", why: "A promise to keep. If she's late, she owes refunds." },
      ],
      hint: "Check how the money comes in, and whether that's allowed.",
      right: { how: `${shirts} × ${usd(price)} − ${usd(supplies)} = ${usd(cProfit)}`, value: cProfit },
      slips: [
        { how: `${shirts} × ${usd(price)} = ${usd(sales)}`, value: sales, why: `That's what comes in. Supplies still cost ${usd(supplies)}.` },
        { how: `${usd(sales)} − ${usd(loanBack)} = ${usd(sales - loanBack)}`, value: sales - loanBack, why: "There's no loan here. Only supplies come out." },
      ],
      cells: [usd(cushion), "No one"],
    },
  ];

  return {
    id: "young-founders-supplies",
    title: "Side by Side: three ways to pay for supplies",
    intro: `Nia, 16, has ${shirts} orders for printed shirts at ${usd(price)} each. Supplies cost ${usd(supplies)}. She has a ${usd(cushion)} cushion. A parent signs off. Made-up person and numbers.`,
    how: "Find the catch in each way to pay. Then work out her profit on the first shirts.",
    who: { name: "Nia, 16", text: `${shirts} orders. Needs ${usd(supplies)} for supplies. Wants to keep her ${usd(cushion)} cushion.` },
    offers,
    measure: { label: `Profit on ${shirts} shirts`, better: "higher", format: usd, best: "Most profit" },
    columns: ["Cushion while she waits", "Pays back"],
    workHint: "Profit = what the shirts sell for, minus what she pays out for them.",
    picks: [
      {
        id: "nia",
        ask: "Which way would you pick for Nia?",
        right: "pre",
        rightWhy: `${usd(cProfit)} profit, her cushion stays ${usd(cushion)}, and she owes no one. Take it in cash or a parent-held account.`,
        wrong: {
          save: `Same ${usd(aProfit)} profit, but her cushion drops to ${usd(aCushion)} until the shirts sell.`,
          aunt: `She keeps her cushion, but pays ${usd(loanBack - supplies)} extra: ${usd(bProfit)} profit.`,
        },
        reasons: [
          { id: "first", label: "Customers pay first: full profit, cushion untouched", right: true, why: "" },
          { id: "app", label: "Her payment app makes it easy", why: "Her teen app account can't take payment for goods. Cash or a parent-held account can." },
          { id: "most", label: "It brings in the most money", why: `Every way brings in ${usd(sales)}. The difference is what goes out, and her cushion.` },
        ],
        hint: "Two ways tie on profit. Which one keeps her cushion?",
      },
    ],
    tasks: [
      {
        id: "founder-catch",
        label: "Find the catch in each way to pay",
        steps: catches(offers),
        proof: `You found the cushion dropping to ${usd(aCushion)}, the ${usd(loanBack - supplies)} extra on the family loan, and the app that can't take payment for goods.`,
      },
      {
        id: "founder-profit",
        label: "Work out her profit each way",
        steps: works(offers),
        proof: `You worked out ${usd(aProfit)}, ${usd(bProfit)} and ${usd(cProfit)} in profit.`,
      },
      {
        id: "founder-pick",
        label: "Pick a way for Nia, and say why",
        steps: [pickStep("nia")],
        proof: `You picked pre-orders: ${usd(cProfit)} profit, with her ${usd(cushion)} cushion untouched.`,
      },
    ],
    why: "How you pay for supplies decides what you keep.",
    takeaway: "Price your first order. Then ask a parent how buyers can pay you.",
    share: { headline: `${usd(cProfit)}, cushion kept`, detail: "Compared three ways to pay for supplies" },
    yours: ["How will buyers pay me, and is that allowed for a teen account?", "What do I pay back, and when?", "What's left in my cushion while I wait?"],
  };
})();

/* Get Hired, session 3: two offers ---------------------------------------- */

const GET_HIRED = ((): SbsSetting => {
  const a = { wage: 22, hours: 40, commuteMin: 105, busDay: 5, days: 5 };
  const aWeek = a.wage * a.hours;
  const aBus = a.busDay * a.days;
  const aAway = a.hours + (a.commuteMin * 2 * a.days) / 60;
  const aPerHour = round2((aWeek - aBus) / aAway);
  const b = { wage: 19, hours: 32, laterHours: 40, commuteMin: 15, days: 5, rung: 23 };
  const bWeek = b.wage * b.hours;
  const bAway = b.hours + (b.commuteMin * 2 * b.days) / 60;
  const bPerHour = round2(bWeek / bAway);
  const bLater = round2((b.wage * b.laterHours) / (b.laterHours + (b.commuteMin * 2 * b.days) / 60));

  const offers: Offer[] = [
    {
      id: "far",
      doc: "letter",
      kind: "Offer 1",
      name: "Northgate Warehouse",
      lead: `${usd(a.wage)} an hour`,
      leadNote: `${a.hours} hours a week.`,
      lines: [
        { id: "shift", text: "Shift: 9:00 a.m. to 5:30 p.m.", why: "A normal shift. The time around it is the catch." },
        { id: "bus", text: `Two buses: ${hm(a.commuteMin)} each way, ${usd(a.busDay)} a day.`, catch: true, why: `${n0(aAway - a.hours)} unpaid hours a week on the bus, plus ${usd(aBus)} in fares.` },
        { id: "rung", text: "Training or raises: not listed.", catch: true, why: "No next rung on the page. Ask before you count on one." },
      ],
      hint: "Look at the time and money it takes to get there, and where it leads.",
      right: { how: `(${usd(aWeek)} − ${usd(aBus)} bus) ÷ ${n0(aAway)} hours away = ${usd(aPerHour)}`, value: aPerHour },
      slips: [
        { how: `${usd(a.wage)} an hour`, value: a.wage, why: `That's the rate. Count the ${usd(aBus)} in fares and ${n0(aAway - a.hours)} hours on the bus.` },
        { how: `(${usd(aWeek)} − ${usd(aBus)}) ÷ ${a.hours} = ${usd(round2((aWeek - aBus) / a.hours))}`, value: round2((aWeek - aBus) / a.hours), why: `Hours on the bus are time away too: ${n0(aAway - a.hours)} more a week.` },
      ],
      cells: [usd(aWeek), n0(aAway), "Not listed"],
    },
    {
      id: "near",
      doc: "letter",
      kind: "Offer 2",
      name: "Eastside Clinic front desk",
      lead: `${usd(b.wage)} an hour, with training`,
      leadNote: `${hm(b.commuteMin)} walk from home.`,
      lines: [
        { id: "hours", text: `${b.hours} hours a week for the first 90 days, then ${b.laterHours}.`, catch: true, why: `Fewer hours at first: ${usd(bWeek)} a week until day 90.` },
        { id: "shift", text: "Shift: 8:00 a.m. to 4:30 p.m.", why: "Home by five. Good for his kids." },
        { id: "rung", text: `Paid training to a ${usd(b.rung)}-an-hour role in six months.`, why: "A next rung, in writing. That's a plus." },
      ],
      hint: "Look for anything that's less at the start.",
      right: { how: `${usd(bWeek)} ÷ ${n0(bAway)} hours away = ${usd(bPerHour)}`, value: bPerHour },
      slips: [
        { how: `${usd(b.wage)} an hour`, value: b.wage, why: "Start with what he takes home for all the time he's away." },
        { how: `${usd(b.wage * b.laterHours)} ÷ ${n0(b.laterHours + (bAway - b.hours))} = ${usd(bLater)}`, value: bLater, why: `For the first 90 days it's ${b.hours} hours, not ${b.laterHours}.` },
      ],
      cells: [usd(bWeek), n0(bAway), `${usd(b.rung)} in six months`],
    },
  ];

  return {
    id: "get-hired-offers",
    title: "Side by Side: two job offers",
    intro: "Marcus has two offers. One pays more, far away. One pays less, close by, with training. He wants to be home by six for his kids. Made-up person and offers.",
    how: "Find what each offer hides. Then work out the pay for every hour he's away from home.",
    who: { name: "Marcus", text: "Wants to be home by six for his kids, and a way up." },
    offers,
    measure: { label: "Pay per hour away", better: "higher", format: usd, best: "Most per hour away" },
    columns: ["Pay a week", "Hours away a week", "Next rung"],
    workHint: "Take the week's pay, minus bus fare. Divide by the hours at work plus the hours getting there and back.",
    picks: [
      {
        id: "marcus",
        ask: "Which offer would you pick for Marcus?",
        right: "near",
        rightWhy: `${usd(bPerHour)} for every hour away, home before five, and a ${usd(b.rung)} rung in six months.`,
        wrong: {
          far: `After the bus, it's ${usd(aPerHour)} for every hour away, and he's home after seven.`,
        },
        reasons: [
          { id: "all", label: "More per hour away, home by five, and a next rung", right: true, why: "" },
          { id: "rate", label: "It pays more per hour", why: `Its rate is lower: ${usd(b.wage)}. It wins after the bus and the hours.` },
          { id: "week", label: "It pays more a week", why: `At first it pays ${usd(aWeek - bWeek)} less a week. It wins on time and the next rung.` },
        ],
        hint: "Look at pay per hour away, then think about six o'clock.",
      },
    ],
    tasks: [
      {
        id: "offer-catch",
        label: "Find what each offer hides",
        steps: catches(offers),
        proof: `You found the ${hm(a.commuteMin)} bus each way and no next rung, and the ${b.hours}-hour start.`,
      },
      {
        id: "offer-real",
        label: "Work out the pay for every hour away",
        steps: works(offers),
        proof: `You worked out ${usd(aPerHour)} an hour away for the ${usd(a.wage)} job, and ${usd(bPerHour)} for the ${usd(b.wage)} job.`,
      },
      {
        id: "offer-pick",
        label: "Pick the offer for Marcus, and say why",
        steps: [pickStep("marcus")],
        proof: `You picked the clinic: ${usd(bPerHour)} per hour away, home by five, and a ${usd(b.rung)} rung.`,
      },
    ],
    why: "The higher wage isn't always the better job.",
    takeaway: "For your next offer, write the bus time, the hours and the next rung.",
    share: { headline: `${usd(bPerHour)} beats ${usd(aPerHour)}`, detail: "Found the real pay after the bus and the hours" },
    yours: ["How many hours a week, from day one?", "Is there training, or a next role, in writing?", "What time does the shift end?"],
  };
})();

/* Mother Forward, session 1: care options --------------------------------- */

interface CareDay {
  open: number;
  close: number;
}

const MOTHER_CARE = ((): SbsSetting => {
  const leave = 7 * 60; // leaves home 7:00
  const back = 17 * 60 + 30; // home 5:30
  const days = ["Mon", "Tue", "Wed", "Thu", "Fri"];
  const week = (d: Partial<Record<string, CareDay>>, all: CareDay) => days.map((x) => d[x] ?? all);
  const gap = (sched: CareDay[], extra: number) =>
    sched.reduce((sum, d) => sum + Math.max(0, d.open - (leave - extra)) + Math.max(0, back + extra - d.close), 0);

  const center = { sched: week({}, { open: 7 * 60 + 30, close: 18 * 60 }), extra: 0 };
  const home = { sched: week({ Fri: { open: 6 * 60 + 30, close: 16 * 60 } }, { open: 6 * 60 + 30, close: 18 * 60 }), extra: 10 };
  const aunt = { sched: week({ Wed: { open: 12 * 60, close: 20 * 60 } }, { open: 6 * 60, close: 20 * 60 }), extra: 20 };
  const gC = gap(center.sched, center.extra);
  const gH = gap(home.sched, home.extra);
  const gA = gap(aunt.sched, aunt.extra);
  const auntGas = 20;
  const perDayC = center.sched[0].open - leave;

  const offers: Offer[] = [
    {
      id: "center",
      doc: "quote",
      kind: "Option 1",
      name: "Little Oaks Center",
      lead: "On her bus line",
      lines: [
        { id: "hours", text: `Open ${clock(center.sched[0].open)} to ${clock(center.sched[0].close)}.`, catch: true, why: `Her bus leaves at ${clock(leave)}. It opens ${perDayC} minutes later, every weekday.` },
        { id: "fee", text: "Fee: $0 for Keisha, with the county's help.", why: "Below 75 percent of the state's median income, there's no fee." },
        { id: "near", text: "On the way to her bus. No extra travel.", why: "Good: no extra minutes." },
      ],
      hint: "Compare when it opens with when her bus leaves.",
      right: { how: `${perDayC} min × 5 days = ${hm(gC)}`, value: gC },
      slips: [
        { how: `${perDayC} min`, value: perDayC, why: "It's every weekday: 5 times a week." },
        { how: "0: open until 6:00 p.m.", value: 0, why: `The gap is in the morning: it opens ${perDayC} minutes after she leaves.` },
      ],
      cells: [`${clock(center.sched[0].open)}–${clock(center.sched[0].close)}`, "0 min", "$0"],
    },
    {
      id: "home",
      doc: "note",
      kind: "Option 2",
      name: "Rosa's family child care home",
      lead: `Opens ${clock(home.sched[0].open)}`,
      lines: [
        { id: "hours", text: `Mon to Thu: ${clock(home.sched[0].open)} to ${clock(home.sched[0].close)}.`, why: "Covers her whole day, even with the walk." },
        { id: "fri", text: `Fridays: closes at ${clock(home.sched[4].close)}.`, catch: true, why: `She gets there at ${clock(back + home.extra)} on Fridays: ${hm(gH)} with no one.` },
        { id: "walk", text: `${home.extra}-minute walk the other way, each way.`, why: `${home.extra} extra minutes. Fine on Monday to Thursday.` },
        { id: "fee", text: "Fee: $0 for Keisha, with the county's help.", why: "Below 75 percent of the state's median income, there's no fee." },
      ],
      hint: "Check every day of the week, not just Monday.",
      right: { how: `Friday: ${clock(back + home.extra)} − ${clock(home.sched[4].close)} = ${hm(gH)}`, value: gH },
      slips: [
        { how: "0: open till 6:00", value: 0, why: `Fridays close at ${clock(home.sched[4].close)}. With the walk, she gets there at ${clock(back + home.extra)}.` },
        { how: `${clock(back)} − ${clock(home.sched[4].close)} = ${hm(back - home.sched[4].close)}`, value: back - home.sched[4].close, why: `Add the ${home.extra}-minute walk: she gets there at ${clock(back + home.extra)}.` },
      ],
      cells: [`${clock(home.sched[0].open)}–${clock(home.sched[0].close)}, Fri to ${clock(home.sched[4].close)}`, `${home.extra * 2} min`, "$0"],
    },
    {
      id: "aunt",
      doc: "note",
      kind: "Option 3",
      name: "Aunt Gloria",
      lead: "Family. Free. Any hours.",
      lines: [
        { id: "fee", text: `Free. Keisha buys her gas: ${usd(auntGas)} a week.`, why: `A small cost: ${usd(auntGas)} a week.` },
        { id: "wed", text: "Wednesdays: at her class until noon.", catch: true, why: `Keisha leaves her at ${clock(leave - aunt.extra)}. No one is there until noon on Wednesdays.` },
        { id: "ride", text: `${aunt.extra} minutes away by bus, each way.`, why: `${aunt.extra} extra minutes each way. It fits her other days.` },
      ],
      hint: "Look for a day the aunt isn't there.",
      right: { how: `Wednesday: ${clock(leave - aunt.extra)} to 12:00 p.m. = ${hm(gA)}`, value: gA },
      slips: [
        { how: "0: family is always there", value: 0, why: "Wednesday mornings she's at class until noon." },
        { how: `${clock(leave)} to 12:00 p.m. = ${hm(12 * 60 - leave)}`, value: 12 * 60 - leave, why: `Add the ${aunt.extra}-minute ride: Keisha has to drop off at ${clock(leave - aunt.extra)}.` },
      ],
      cells: ["Any, not Wed mornings", `${aunt.extra * 2} min`, usd(auntGas)],
    },
  ];

  return {
    id: "mother-forward-care",
    title: "Side by Side: three ways to cover her week",
    intro: `Keisha starts work at 8:00. She leaves home at ${clock(leave)} and gets back at ${clock(back)}. Three ways to cover her week. Made-up people and places.`,
    how: "Find the gap in each option. Then work out the hours a week with no care.",
    who: { name: "Keisha", text: `Leaves at ${clock(leave)}, back at ${clock(back)}, Monday to Friday. Needs a backup too.` },
    offers,
    measure: { label: "Hours a week with no care", better: "lower", format: hm, best: "Smallest gap" },
    columns: ["Hours", "Extra travel a day", "Fee a week"],
    workHint: "For each day: is care open by the time she must drop off, and still open when she gets there after work? Add the gaps.",
    picks: [
      {
        id: "keisha",
        ask: "Which option would you pick for Keisha?",
        right: "home",
        rightWhy: `The smallest gap, ${hm(gH)} on Fridays, and Aunt Gloria is free Friday afternoons to cover it.`,
        wrong: {
          center: `It opens after her bus leaves, every day: ${hm(gC)} a week with no plan.`,
          aunt: `Wednesday mornings leave ${hm(gA)} with no one, and there's no backup if her aunt gets sick.`,
        },
        reasons: [
          { id: "gap", label: "Smallest gap, and her aunt can cover it", right: true, why: "" },
          { id: "free", label: "It's the only free one", why: "Two options are $0 with the county's help. The gap decides it." },
          { id: "near", label: "It's closest", why: "The center is closer. The hours decide it." },
        ],
        hint: "Which gap is smallest, and who could cover it?",
      },
    ],
    tasks: [
      {
        id: "care-catch",
        label: "Find the gap in each option",
        steps: catches(offers),
        proof: `You found the center opening at ${clock(center.sched[0].open)}, the home closing at ${clock(home.sched[4].close)} on Fridays, and the aunt's Wednesday class.`,
      },
      {
        id: "care-hours",
        label: "Work out the hours a week with no care",
        steps: works(offers),
        proof: `You worked out ${hm(gC)}, ${hm(gH)} and ${hm(gA)} a week with no care.`,
      },
      {
        id: "care-pick",
        label: "Pick the option for Keisha, and say why",
        steps: [pickStep("keisha")],
        proof: `You picked the family child care home, with her aunt covering the ${hm(gH)} on Fridays.`,
      },
    ],
    why: "Before anything else, the child care math has to work.",
    takeaway: "Ask one person to be your sick-day backup, and save their number.",
    share: { headline: "The week is covered", detail: "Found the gap in three child care options" },
    yours: ["What hours are you open, every day of the week?", "Is there a wait for a spot, and how long?", "Who covers if my child or the provider is sick?"],
  };
})();

/* Mother Forward, session 6 (optional at home): two offers, plus care ----- */

const MOTHER_OFFERS = ((): SbsSetting => {
  const busDay = 5;
  const lateCareDay = 15;
  const a = { wage: 25, hours: 40, days: 5 };
  const aWeek = a.wage * a.hours;
  const aBus = busDay * a.days;
  const aCare = lateCareDay * a.days;
  const aLeft = aWeek - aBus - aCare;
  const b = { wage: 23, hours: 40, onsite: 3, leave: 10 };
  const bWeek = b.wage * b.hours;
  const bBus = busDay * b.onsite;
  const bLeft = bWeek - bBus;
  const bFirst = bWeek - busDay * 5;

  const offers: Offer[] = [
    {
      id: "north",
      doc: "letter",
      kind: "Offer 1",
      name: "Northgate Logistics help desk",
      lead: `${usd(a.wage)} an hour`,
      leadNote: "On site, five days.",
      lines: [
        { id: "shift", text: "Shift: 9:00 a.m. to 5:30 p.m. Home about 6:20.", catch: true, why: `Her care closes at 6:00. Late care is ${usd(lateCareDay)} a day: ${usd(aCare)} a week.` },
        { id: "bus", text: `Bus: ${usd(busDay)} a day, five days.`, why: `${usd(aBus)} a week. Counted, but not hidden.` },
        { id: "leave", text: "Paid leave: none in year one.", catch: true, why: "No paid days when her son is sick, all year." },
      ],
      hint: "Check when she gets home against when care closes. Then check the leave.",
      right: { how: `${usd(aWeek)} − ${usd(aBus)} bus − ${usd(aCare)} late care = ${usd(aLeft)}`, value: aLeft },
      slips: [
        { how: `${usd(a.wage)} × ${a.hours} = ${usd(aWeek)}`, value: aWeek, why: `Bus and late care come out: ${usd(aBus + aCare)} a week.` },
        { how: `${usd(aWeek)} − ${usd(aBus)} = ${usd(aWeek - aBus)}`, value: aWeek - aBus, why: `Late care comes out too: ${usd(aCare)} a week.` },
      ],
      cells: [usd(aWeek), usd(aBus + aCare), "None in year one"],
    },
    {
      id: "clinic",
      doc: "letter",
      kind: "Offer 2",
      name: "Eastside Clinic IT support",
      lead: `${usd(b.wage)} an hour, 2 remote days`,
      leadNote: "Three days on site.",
      lines: [
        { id: "shift", text: "Shift: 8:00 a.m. to 4:30 p.m. Home about 5:20.", why: "Home before care closes. No late fee." },
        { id: "remote", text: "Remote days start after 90 days.", catch: true, why: `Five bus days at first: ${usd(bFirst)} left a week until day 90.` },
        { id: "leave", text: `Paid leave: ${b.leave} days a year.`, why: "Paid days for when her son is sick." },
      ],
      hint: "Check when each part of the offer starts.",
      right: { how: `${usd(bWeek)} − ${usd(bBus)} bus (3 days) = ${usd(bLeft)}`, value: bLeft },
      slips: [
        { how: `${usd(b.wage)} × ${b.hours} = ${usd(bWeek)}`, value: bWeek, why: `The bus still costs ${usd(bBus)} on her three on-site days.` },
        { how: `${usd(bWeek)} − ${usd(bBus)} − ${usd(aCare)} = ${usd(bLeft - aCare)}`, value: bLeft - aCare, why: "She's home before care closes, so there's no late fee." },
      ],
      cells: [usd(bWeek), usd(bBus), `${b.leave} days`],
    },
  ];

  return {
    id: "mother-forward-offers",
    title: "Side by Side: two offers, plus care",
    intro: "Keisha has two IT support offers. Her son's care closes at 6:00, and he gets sick a few times each winter. Made-up person and offers.",
    how: "Find what each offer hides. Then work out what's left each week after the bus and care.",
    who: { name: "Keisha", text: "Care closes at 6:00. Her son gets sick a few times each winter." },
    offers,
    measure: { label: "Left a week after bus and care", better: "higher", format: usd, best: "Most left" },
    columns: ["Pay a week", "Bus and extra care", "Paid leave"],
    workHint: "Start with the week's pay. Take off the bus and any late care.",
    picks: [
      {
        id: "keisha",
        ask: "Which offer would you pick for Keisha?",
        right: "clinic",
        rightWhy: `${usd(bLeft)} left a week, home before care closes, and ${b.leave} paid days for sick days.`,
        wrong: {
          north: `The $2 more an hour vanishes: ${usd(aLeft)} left after late care, and no paid leave this year.`,
        },
        reasons: [
          { id: "all", label: "More left each week, home in time, paid sick days", right: true, why: "" },
          { id: "remote", label: "Remote days mean no child care", why: "Working from home is still working. She still needs care those days." },
          { id: "rate", label: "It pays more an hour", why: `It pays less an hour: ${usd(b.wage)}. It wins after bus and care.` },
        ],
        hint: "Look at what's left each week, and at the leave.",
      },
    ],
    tasks: [
      {
        id: "mo-catch",
        label: "Find what each offer hides",
        steps: catches(offers),
        proof: `You found the late pickup and no leave behind ${usd(a.wage)} an hour, and the remote days that start after 90.`,
      },
      {
        id: "mo-left",
        label: "Work out what's left each week",
        steps: works(offers),
        proof: `You worked out ${usd(aLeft)} left at ${usd(a.wage)} an hour, and ${usd(bLeft)} at ${usd(b.wage)}.`,
      },
      {
        id: "mo-pick",
        label: "Pick the offer for Keisha, and say why",
        steps: [pickStep("keisha")],
        proof: `You picked the clinic: ${usd(bLeft)} left a week, home in time, ${b.leave} paid days.`,
      },
    ],
    why: "An offer's real pay is what's left after care.",
    takeaway: "When an offer comes, write the care cost, the leave and the remote days.",
    share: { headline: `${usd(bLeft)} beats ${usd(aLeft)}`, detail: "Compared two offers after bus, care and leave" },
    yours: ["What time does the shift end, every day?", "How much paid leave, and from when?", "Are remote days in writing, and when do they start?"],
  };
})();

/* Fresh Start, session 5: three job offers -------------------------------- */

const FRESH_START = ((): SbsSetting => {
  const weeks = 8;
  const rent = 1200;
  const a = { wage: 18, hours: 30, months: 6 };
  const b = { wage: 21, avg: 24 };
  const c = { wage: 24, hours: 40, unpaid: 8 };
  const aWeek = a.wage * a.hours;
  const bWeek = b.wage * b.avg;
  const a8 = aWeek * weeks;
  const b8 = bWeek * weeks;
  const c8 = c.wage * c.hours * Math.max(0, weeks - c.unpaid);
  const a4 = aWeek * 4;

  const offers: Offer[] = [
    {
      id: "trans",
      doc: "letter",
      kind: "Offer 1",
      name: "Second Step Works (transitional job)",
      lead: "Starts Monday",
      leadNote: `${usd(a.wage)} an hour, ${a.hours} hours a week.`,
      lines: [
        { id: "hours", text: `${a.hours} set hours a week.`, why: "Steady hours he can plan around." },
        { id: "end", text: `Ends after ${a.months} months.`, catch: true, why: "The pay stops at six months. He'll need the next job by then." },
        { id: "coach", text: "Job coach helps you find a lasting job.", why: "That's where this one leads. A plus." },
      ],
      hint: "Look for when it ends.",
      right: { how: `${usd(a.wage)} × ${a.hours} × ${weeks} weeks = ${usd(a8)}`, value: a8 },
      slips: [
        { how: `${usd(a.wage)} × 40 × ${weeks} = ${usd(a.wage * 40 * weeks)}`, value: a.wage * 40 * weeks, why: `It's ${a.hours} hours a week, not 40.` },
        { how: `${usd(a.wage)} × ${a.hours} = ${usd(aWeek)}`, value: aWeek, why: `That's one week. Count all ${weeks}.` },
      ],
      cells: [usd(aWeek), `Ends at ${a.months} months, coach helps`],
    },
    {
      id: "temp",
      doc: "quote",
      kind: "Offer 2",
      name: "QuickStaff Temps",
      lead: `${usd(b.wage)} an hour`,
      leadNote: "The highest rate.",
      lines: [
        { id: "hours", text: `Hours: 0 to 40 a week, no set schedule. Average last month: ${b.avg}.`, catch: true, why: `The rate is high, but the hours aren't set: about ${b.avg} a week.` },
        { id: "end", text: "Can end any day.", catch: true, why: "No notice. Hard to plan rent around." },
        { id: "fee", text: "No fee to sign up.", why: "Good. A real employer never asks you to pay to get a job." },
      ],
      hint: "Look at the hours, and how long it lasts.",
      right: { how: `${usd(b.wage)} × ${b.avg} × ${weeks} weeks = ${usd(b8)}`, value: b8 },
      slips: [
        { how: `${usd(b.wage)} × 40 × ${weeks} = ${usd(b.wage * 40 * weeks)}`, value: b.wage * 40 * weeks, why: `Hours aren't set. Last month averaged ${b.avg}.` },
        { how: `${usd(b.wage)} × ${b.avg} = ${usd(bWeek)}`, value: bWeek, why: `That's one week. Count all ${weeks}.` },
      ],
      cells: [`About ${usd(bWeek)}`, "Hours not set, can end any day"],
    },
    {
      id: "train",
      doc: "letter",
      kind: "Offer 3",
      name: "Metro Bus Mechanic Training",
      lead: `${usd(c.wage)} an hour`,
      leadNote: `${c.hours} hours a week.`,
      lines: [
        { id: "unpaid", text: `First ${c.unpaid} weeks: training, unpaid.`, catch: true, why: `No pay for ${c.unpaid} weeks. That's a whole month of rent with nothing coming in.` },
        { id: "job", text: `Then a job at ${usd(c.wage)} an hour, ${c.hours} hours.`, why: "Where it leads: full time at the highest rate." },
        { id: "bond", text: "Hires people with records.", why: "Good to know. Not a cost." },
      ],
      hint: "Look at when the pay starts.",
      right: { how: `${c.unpaid} weeks of unpaid training = ${usd(c8)}`, value: c8 },
      slips: [
        { how: `${usd(c.wage)} × ${c.hours} × ${weeks} = ${usd(c.wage * c.hours * weeks)}`, value: c.wage * c.hours * weeks, why: `The first ${c.unpaid} weeks are unpaid training.` },
        { how: `${usd(c.wage)} × ${c.hours} = ${usd(c.wage * c.hours)}`, value: c.wage * c.hours, why: `None of the first ${weeks} weeks are paid.` },
      ],
      cells: [`$0 for ${c.unpaid} weeks, then ${usd(c.wage * c.hours)}`, `${usd(c.wage)} an hour, full time`],
    },
  ];

  return {
    id: "fresh-start-jobs",
    title: "Side by Side: three job offers",
    intro: `Darnell just got home. Rent of ${usd(rent)} is due in four weeks, and he has no savings. Three offers. Made-up person and offers.`,
    how: "Find what each offer hides. Work out the pay in the first 8 weeks. Then pick for this month and for later.",
    who: { name: "Darnell", text: `Rent of ${usd(rent)} due in four weeks. No savings yet.` },
    offers,
    measure: { label: `Pay in the first ${weeks} weeks`, better: "higher", format: usd, best: "Most pay now", note: "Pay now is one question. Where it leads is the other." },
    columns: ["Pay a week", "Where it leads"],
    workHint: "Rate × hours a week × the weeks that are paid.",
    picks: [
      {
        id: "month",
        ask: "Which offer fits Darnell's month?",
        right: "trans",
        rightWhy: `Steady from Monday: ${usd(a4)} in four weeks, enough for ${usd(rent)} rent.`,
        wrong: {
          temp: `The rate is higher, but the hours aren't set. Rent can't wait on a slow week.`,
          train: `Nothing comes in for ${c.unpaid} weeks, and rent is due in four.`,
        },
        reasons: [
          { id: "steady", label: "Steady hours from Monday cover rent", right: true, why: "" },
          { id: "rate", label: "It pays the most per hour", why: `It pays the least per hour: ${usd(a.wage)}. It wins on steady hours.` },
          { id: "forever", label: "It lasts the longest", why: `It ends at ${a.months} months. It wins on this month.` },
        ],
        hint: "Rent is due in four weeks. Which pay can he count on?",
      },
      {
        id: "lead",
        ask: "Once his month holds, which offer leads furthest?",
        right: "train",
        rightWhy: `${usd(c.wage)} an hour, full time, after ${c.unpaid} weeks of training.`,
        wrong: {
          trans: `It ends at ${a.months} months. The coach helps, but the pay stops.`,
          temp: "Hours aren't set and it can end any day. It doesn't lead anywhere sure.",
        },
        reasons: [
          { id: "far", label: "The highest rate, full time, once training's done", right: true, why: "" },
          { id: "now", label: "It pays right away", why: `It pays nothing for the first ${c.unpaid} weeks.` },
          { id: "easy", label: "It's the easiest", why: "Eight weeks of training isn't easy. It's where it leads that counts." },
        ],
        hint: "Look at the last column: where each one leads.",
      },
    ],
    tasks: [
      {
        id: "fresh-catch",
        label: "Find what each offer hides",
        steps: catches(offers),
        proof: `You found the ${a.months}-month end, the temp hours that aren't set, and the ${c.unpaid} unpaid weeks of training.`,
      },
      {
        id: "fresh-pay",
        label: "Work out the pay in the first 8 weeks",
        steps: works(offers),
        proof: `You worked out ${usd(a8)}, about ${usd(b8)}, and ${usd(c8)} in the first ${weeks} weeks.`,
      },
      {
        id: "fresh-pick",
        label: "Pick for this month, and for later, with reasons",
        steps: [pickStep("month"), pickStep("lead")],
        proof: `You picked the transitional job for this month (${usd(a4)} in four weeks) and the training for later (${usd(c.wage)} an hour).`,
      },
    ],
    why: "The right first job fits this month and leads somewhere.",
    takeaway: "Contact two employers who hire people with records. Write what they said.",
    share: { headline: "This month, then next", detail: "Picked a job for now and a path for later" },
    yours: ["How many hours a week, for sure?", "When does the first paycheck come?", "Where does this job lead in six months?"],
  };
})();

/* Try the Job: Green Jobs: apprenticeship or a short course --------------- */

const GREEN_JOBS = ((): SbsSetting => {
  const hoursYear = 2080; // 40 hours × 52 weeks
  const a = { wages: [20, 23, 26], reg: 25, tools: 600 }; // trainee registration $25 [CA60]
  const aPay = a.wages.map((w) => w * hoursYear);
  const aTotal = aPay.reduce((s, x) => s + x, 0) - a.reg - a.tools;
  const b = { fee: 2500, courseWeeks: 8, searchWeeks: 8, wages: [22, 23, 24] };
  const bYear1Hours = 40 * (52 - b.courseWeeks - b.searchWeeks);
  const bPay = [b.wages[0] * bYear1Hours, b.wages[1] * hoursYear, b.wages[2] * hoursYear];
  const bTotal = bPay.reduce((s, x) => s + x, 0) - b.fee;
  const bFull = b.wages.reduce((s, w) => s + w * hoursYear, 0);

  const offers: Offer[] = [
    {
      id: "appr",
      doc: "letter",
      kind: "Path 1",
      name: "Southland electrical apprenticeship",
      lead: "Paid while you learn",
      leadNote: `${usd(a.wages[0])}, ${usd(a.wages[1])}, then ${usd(a.wages[2])} an hour.`,
      lines: [
        { id: "pay", text: `Pay: ${usd(a.wages[0])} an hour in year one, more each year.`, why: "Paid from day one. That's the point." },
        { id: "reg", text: `Register as a state trainee: ${usd(a.reg)}.`, catch: true, why: `A cost to start: ${usd(a.reg)}.` },
        { id: "tools", text: `Tools you buy: about ${usd(a.tools)}.`, catch: true, why: `Another start-up cost: ${usd(a.tools)}.` },
        { id: "hrs", text: "8,000 hours of work to sit the electrician's exam.", why: "The long road to a license. Not a cost." },
      ],
      hint: "Look for what you pay to start.",
      right: { how: `${aPay.map(usd).join(" + ")} − ${usd(a.reg + a.tools)} = ${usd(aTotal)}`, value: aTotal },
      slips: [
        { how: `${usd(a.wages[0])} × ${n0(hoursYear)} × 3 = ${usd(a.wages[0] * hoursYear * 3)}`, value: a.wages[0] * hoursYear * 3, why: `The pay goes up each year: ${a.wages.map(usd).join(", then ")}.` },
        { how: `${aPay.map(usd).join(" + ")} = ${usd(aTotal + a.reg + a.tools)}`, value: aTotal + a.reg + a.tools, why: `Registration and tools come out: ${usd(a.reg + a.tools)}.` },
      ],
      cells: [usd(a.reg + a.tools), "0 weeks"],
    },
    {
      id: "course",
      doc: "quote",
      kind: "Path 2",
      name: "SunReady solar course",
      lead: `Job-ready in ${b.courseWeeks} weeks`,
      leadNote: `Installers start at ${usd(b.wages[0])} an hour.`,
      lines: [
        { id: "fee", text: `Course fee: ${usd(b.fee)}.`, catch: true, why: `${usd(b.fee)} before the first paycheck.` },
        { id: "search", text: `Then find a job: plan on about ${b.searchWeeks} weeks.`, catch: true, why: `${b.courseWeeks + b.searchWeeks} weeks of year one with no pay: the course, then the search.` },
        { id: "pay", text: `Pay: ${usd(b.wages[0])} an hour to start, about $1 more each year.`, why: "A fair starting rate. The catches are before it." },
      ],
      hint: "Look for what it costs, and how long until the first paycheck.",
      right: { how: `${bPay.map(usd).join(" + ")} − ${usd(b.fee)} = ${usd(bTotal)}`, value: bTotal },
      slips: [
        { how: `(${b.wages.map(usd).join(" + ")}) × ${n0(hoursYear)} = ${usd(bFull)}`, value: bFull, why: `The course and the search take ${b.courseWeeks + b.searchWeeks} weeks of year one, and the course costs ${usd(b.fee)}.` },
        { how: `${usd(bFull)} − ${usd(b.fee)} = ${usd(bFull - b.fee)}`, value: bFull - b.fee, why: `The course and the job search take ${b.courseWeeks + b.searchWeeks} weeks without pay.` },
      ],
      cells: [usd(b.fee), `${b.courseWeeks + b.searchWeeks} weeks`],
    },
  ];

  return {
    id: "green-jobs-paths",
    title: "Side by Side: two ways into green jobs",
    intro: "José is 24 and likes working with his hands. He can live on $20 an hour. Two ways in. Made-up person, programs and pay.",
    how: "Find what each path costs to start. Then work out what each pays by the end of year three.",
    who: { name: "José, 24", text: "Can live on $20 an hour. Wants the most by year three, and a license later." },
    offers,
    measure: { label: "Earned by end of year three", better: "higher", format: usd, best: "Most by year three" },
    columns: ["Cost to start", "Weeks with no pay"],
    workHint: "Add each year's pay (rate × hours worked), then take off what it costs to start.",
    picks: [
      {
        id: "jose",
        ask: "Which path would you pick for José?",
        right: "appr",
        rightWhy: `${usd(aTotal - bTotal)} more by year three, paid from day one, on the road to a license.`,
        wrong: { course: `The fee and ${b.courseWeeks + b.searchWeeks} unpaid weeks leave it ${usd(aTotal - bTotal)} behind by year three.` },
        reasons: [
          { id: "more", label: "More by year three, paid from day one", right: true, why: "" },
          { id: "start", label: "It starts at a higher rate", why: `It starts lower: ${usd(a.wages[0])} against ${usd(b.wages[0])}. It wins on paid weeks and raises.` },
          { id: "free", label: "It costs nothing to start", why: `It costs ${usd(a.reg + a.tools)} to start. Far less than ${usd(b.fee)}.` },
        ],
        hint: "Look at the totals for year three.",
      },
    ],
    tasks: [
      {
        id: "green-catch",
        label: "Find what each path costs to start",
        steps: catches(offers),
        proof: `You found ${usd(a.reg + a.tools)} to start the apprenticeship, and the ${usd(b.fee)} course plus ${b.courseWeeks + b.searchWeeks} unpaid weeks.`,
      },
      {
        id: "green-total",
        label: "Work out what each pays by year three",
        steps: works(offers),
        proof: `You worked out ${usd(aTotal)} for the apprenticeship and ${usd(bTotal)} for the course.`,
      },
      {
        id: "green-pick",
        label: "Pick José's path, and say why",
        steps: [pickStep("jose")],
        proof: `You picked the apprenticeship: ${usd(aTotal - bTotal)} more by year three.`,
      },
    ],
    why: "Paid while you learn can beat a fast course.",
    takeaway: "Find one apprenticeship's next start date, and write the first step to apply.",
    share: { headline: `${usd(aTotal - bTotal)} more`, detail: "Compared two ways into green jobs over three years" },
    yours: ["When is the next start date?", "What does it cost to start, all in?", "What's your completion rate?"],
  };
})();

/* Lookup ------------------------------------------------------------------ */

export const SETTINGS: Record<string, SbsSetting> = Object.fromEntries(
  [
    MONEY_FORWARD,
    BEFORE_YOU_SIGN_CAR,
    CLAIM_REFUND,
    COUNT_AID,
    CREDIT_BUILDERS,
    KEYS_LOAN,
    TEEN_ACCOUNTS,
    LAUNCH_PATHS,
    FOUNDER_SUPPLIES,
    GET_HIRED,
    MOTHER_CARE,
    MOTHER_OFFERS,
    FRESH_START,
    GREEN_JOBS,
  ].map((s) => [s.id, s])
);

export const DEFAULT_SETTING = MONEY_FORWARD.id;

export function settingFor(config: Record<string, unknown>): SbsSetting {
  const id = typeof config.setting === "string" ? config.setting : DEFAULT_SETTING;
  return SETTINGS[id] ?? SETTINGS[DEFAULT_SETTING];
}

export function offerOf(s: SbsSetting, id: string | null): Offer | undefined {
  return id ? s.offers.find((o) => o.id === id) : undefined;
}

/** The catch lines of an offer (none for a straight offer). */
export function catchLines(o: Offer): FineLine[] {
  return o.lines.filter((l) => l.catch);
}

/** The right answer and the two slips, in value order, so position gives nothing away. */
export function workOptions(o: Offer): (Calc & { id: string; why?: string })[] {
  return [{ id: "right", ...o.right }, ...o.slips.map((s, i) => ({ id: `slip${i}`, ...s }))].sort((x, y) => x.value - y.value);
}

/** The best real value among the offers. */
export function bestValue(s: SbsSetting): number {
  const vals = s.offers.map((o) => o.right.value);
  return s.measure.better === "lower" ? Math.min(...vals) : Math.max(...vals);
}

/**
 * The offers holding the best number, for the mark written on them once every
 * number is worked out. It says what the number is best at, not "best"; two or
 * more at the same number are each marked as tied. Empty when the setting
 * drops the mark.
 */
export function bestMarks(s: SbsSetting): { ids: string[]; text: string; tied: boolean } {
  if (!s.measure.best) return { ids: [], text: "", tied: false };
  const best = bestValue(s);
  const ids = s.offers.filter((o) => Math.abs(o.right.value - best) < 0.005).map((o) => o.id);
  return { ids, text: s.measure.best, tied: ids.length > 1 };
}


/** The letter for a work-it-out option, by its place in `workOptions`: A, B, C. */
export const workLetter = (i: number) => String.fromCharCode(65 + i);
