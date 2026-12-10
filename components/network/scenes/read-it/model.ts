// "Read It": a made-up document, read line by line. Every line can be tapped
// to learn what it is; to call a line, the learner picks what they think is
// going on ("Looks right", "Listed twice", ...). A wrong call says why. Each
// setting is one document (a credit report, three AI-drafted letters, ...)
// with three checklist items, each tied to the lines it needs called right.
//
// Everything here is invented: people, companies, numbers and dates. Nothing
// a learner types or taps is sent anywhere or kept beyond this device.

export type ReasonId = string;

export interface Reason {
  id: ReasonId;
  label: string;
}

export interface DocLine {
  id: string;
  /** What's printed on the line. */
  text: string;
  /** Smaller second line (dates, status), shown under the text. */
  detail?: string;
  /** What this part of the document is, in one short line. Shown when the line is opened. */
  about: string;
  /** The right call for this line. */
  answer: ReasonId;
  /** Why the right call is right, in one or two short sentences. */
  why: string;
  /** For a line with a mistake: what it should say. Shown once it's found. */
  fix?: string;
  /** Lines that are the same problem (a debt listed twice): calling one right settles both. */
  same?: string;
  /** "Show me" for this line: where to look, without giving the answer away. */
  hint?: string;
}

export interface DocSection {
  id: string;
  heading: string;
  /** A draft the learner can choose to sign (the AI letters setting). */
  pick?: { right: boolean; why: string };
  lines: DocLine[];
}

export interface ReadTask {
  id: string;
  label: string;
  /** The lines that must be called right, each the first time, for this item to tick. */
  lines: string[];
  /** For the "pick a draft" item: the section to choose. */
  pickSection?: string;
  /** What the learner did, for the "What you just proved" card. */
  proof: string;
}

export interface ReadSetting {
  id: string;
  title: string;
  /** The made-up situation, shown before the first tap. Under 40 words. */
  intro: string;
  /** What to do, in one line. */
  how: string;
  /** The heading over the document (who it's about, what it is). */
  docTitle: string;
  docSubtitle: string;
  reasons: Reason[];
  sections: DocSection[];
  tasks: ReadTask[];
  why: string;
  takeaway: string;
  share: { headline: string; detail: string };
  /** What the learner does with their own document, shown when the list is done. */
  yours: string;
}

const RIGHT: Reason = { id: "right", label: "Looks right" };

/* Pull Your Report: tap the parts, find the closed card reported late ------ */

const CREDIT_REPORT: ReadSetting = {
  id: "credit-report",
  title: "Read It: a credit report",
  intro:
    "This is a made-up credit report for a made-up person, Jordan Ellis. Most of it is right. One line is wrong, and one bad line is true.",
  how: "Tap a line to see what it is. Then say what you think: right, or wrong and why.",
  docTitle: "Credit report: Jordan Ellis",
  docSubtitle: "Sample only. Pulled 9 December 2026.",
  reasons: [
    RIGHT,
    { id: "not-mine", label: "Not mine" },
    { id: "not-late", label: "Late that wasn't late" },
    { id: "twice", label: "Listed twice" },
  ],
  sections: [
    {
      id: "personal",
      heading: "About you",
      lines: [
        {
          id: "name",
          text: "Jordan A. Ellis",
          detail: "Also reported as: Jordan Ellis",
          about: "Your name, and other ways lenders have spelled it.",
          answer: "right",
          why: "Both are Jordan's name. A middle initial on one and not the other is normal.",
        },
        {
          id: "address",
          text: "1420 W 54th St, Los Angeles, CA",
          detail: "Reported March 2023",
          about: "Addresses lenders have on file for you.",
          answer: "right",
          why: "Jordan lives here. An address you don't know is worth a dispute: it can be a sign of someone else's file mixed into yours.",
        },
      ],
    },
    {
      id: "accounts",
      heading: "Accounts",
      lines: [
        {
          id: "harbor",
          text: "Harbor Card, credit card ending 2207",
          detail: "Closed by you: March 2025 · Balance $0 · 30 days late: June 2025",
          about: "A credit card: when it opened or closed, what's owed, and any late payments.",
          answer: "not-late",
          why: "The card was closed in March with nothing owed. A payment can't be late three months after that. That's the error to dispute.",
          hint: "Compare the month it closed with the month it says a payment was late.",
        },
        {
          id: "auto",
          text: "Westside Auto Finance, car loan ending 8830",
          detail: "Open · Balance $9,340 · 30 days late: August 2024",
          about: "A car loan: what's left to pay, and any late payments.",
          answer: "right",
          why: "Jordan really did pay late that August. A true late payment stays on the report. Disputing it won't remove it, however the letter is written.",
          hint: "Jordan remembers paying this one late in August 2024.",
        },
        {
          id: "secured",
          text: "Union Street Credit Union, secured card ending 5512",
          detail: "Open · Balance $85 · Paid as agreed",
          about: "A card backed by a deposit, often used to build credit.",
          answer: "right",
          why: "Open, paid on time, small balance. Nothing to fix here.",
        },
      ],
    },
    {
      id: "inquiries",
      heading: "Who checked your credit",
      lines: [
        {
          id: "inquiry",
          text: "Westside Auto Finance",
          detail: "February 2024 · You applied for credit",
          about: "Lenders who checked your credit when you applied. Checking your own report never shows here.",
          answer: "right",
          why: "Jordan applied for the car loan that month, so this check is real.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "error",
      label: "Find the line that's wrong, and say why",
      lines: ["harbor"],
      proof: "You found the error: a closed card with $0 owed, reported late three months after it closed.",
    },
    {
      id: "true-late",
      label: "Find the bad line that's true, and leave it",
      lines: ["auto"],
      proof: "You left a true late payment alone. Disputing what's accurate doesn't work.",
    },
    {
      id: "clean",
      label: "Call every account line right the first time",
      lines: ["harbor", "auto", "secured"],
      proof: "You read every account line and called each one right the first time.",
    },
  ],
  why: "Landlords and lenders read your credit report. Read it before they do.",
  takeaway: "Get your free reports at AnnualCreditReport.com and check every account line.",
  share: { headline: "Found the error", detail: "Read a credit report line by line" },
  yours:
    "Now read your own the same way: every name, every account, every late payment. Anything wrong gets a dispute to the bureau and to the business that reported it.",
};

/* Credit Comeback: three kinds of problem in one report ------------------- */

const CREDIT_REPORT_FULL: ReadSetting = {
  id: "credit-report-full",
  title: "Read It: three problems",
  intro:
    "Made-up report, made-up person: Jordan Ellis again, a year later. This time there are three problems, and one true late payment that stays.",
  how: "Tap a line to see what it is. Then say what you think it is.",
  docTitle: "Credit report: Jordan Ellis",
  docSubtitle: "Sample only. Pulled 9 December 2026.",
  reasons: [
    RIGHT,
    { id: "twice", label: "Listed twice" },
    { id: "too-old", label: "Too old to be here" },
    { id: "medical", label: "Paid medical bill" },
    { id: "not-mine", label: "Not mine" },
  ],
  sections: [
    {
      id: "accounts",
      heading: "Accounts",
      lines: [
        {
          id: "auto",
          text: "Westside Auto Finance, car loan ending 8830",
          detail: "Open · Balance $6,120 · 30 days late: August 2024",
          about: "A car loan, with one late payment.",
          answer: "right",
          why: "That late payment really happened. A true late stays for seven years from when it happened.",
        },
        {
          id: "secured",
          text: "Union Street Credit Union, secured card ending 5512",
          detail: "Open · Balance $40 · Paid as agreed",
          about: "A card backed by a deposit.",
          answer: "right",
          why: "Open and paid on time. This line is helping Jordan.",
        },
      ],
    },
    {
      id: "collections",
      heading: "Collections",
      lines: [
        {
          id: "dup-a",
          text: "Summit Collections (for Metro Mobile), ending 4471",
          detail: "Added March 2026 · Balance $412",
          about: "A debt a collector says you owe, and who it was first owed to.",
          answer: "twice",
          same: "dup-b",
          why: "The same debt shows up twice: same collector, same account, same amount. Jordan owes it once. Ask the bureau to remove the copy.",
          hint: "Compare this line with the next one, number by number.",
        },
        {
          id: "dup-b",
          text: "Summit Collections (for Metro Mobile), ending 4471",
          detail: "Added March 2026 · Balance $412",
          about: "A debt a collector says you owe, and who it was first owed to.",
          answer: "twice",
          same: "dup-a",
          why: "The same debt shows up twice: same collector, same account, same amount. Jordan owes it once. Ask the bureau to remove the copy.",
          hint: "Compare this line with the one above it, number by number.",
        },
        {
          id: "old",
          text: "Crest Recovery (for Eastline Utilities), ending 0938",
          detail: "First missed payment: February 2018 · Balance $260",
          about: "An old utility bill sent to a collector.",
          answer: "too-old",
          why: "Most negative items can't be reported more than seven years after the first missed payment. February 2018 plus seven years ended in 2025.",
          hint: "Count seven years from the first missed payment.",
        },
        {
          id: "medical",
          text: "Valley Medical Group, medical collection",
          detail: "Paid in full: January 2026 · Balance $0",
          about: "A medical bill that went to collections.",
          answer: "medical",
          why: "Paid medical collections come off reports, and in California medical debt shouldn't be on a report at all. Dispute it.",
          hint: "Look at what kind of bill this is, and whether it's paid.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "twice",
      label: "Find the debt listed twice",
      lines: ["dup-a"],
      proof: "You found one $412 debt listed twice, and called it what it is.",
    },
    {
      id: "too-old",
      label: "Find the debt that's too old to be reported",
      lines: ["old"],
      proof: "You counted seven years from a February 2018 missed payment and caught a collection that should be gone.",
    },
    {
      id: "clean",
      label: "Find all three problems with no wrong calls",
      lines: ["dup-a", "old", "medical", "auto"],
      proof: "You found all three problems, left the true late payment alone, and made no wrong calls.",
    },
  ],
  why: "Old, doubled and paid debts can sit on your report and cost you.",
  takeaway: "Check every collection on your report: is it yours, listed once, and under seven years old?",
  share: { headline: "Three for three", detail: "Found every problem on a credit report" },
  yours:
    "On your own report, check every collection three ways: is it yours, is it listed once, and is the first missed payment under seven years ago?",
};

/* AI letters: pick the draft you'd sign, fix its two mistakes -------------- */

const AI_LETTERS: ReadSetting = {
  id: "ai-letters",
  title: "Read It: three AI drafts",
  intro:
    "Jordan's report lists the same $412 Summit Collections debt twice, both added in March 2026. Jordan owes it once. Jordan asked an AI tool for a dispute letter three times.",
  how: "Read all three. Call any line that's wrong. Then choose the one you'd sign, and fix it.",
  docTitle: "Three drafts from an AI tool",
  docSubtitle: "The error: one $412 debt, ending 4471, listed twice since March 2026.",
  reasons: [
    RIGHT,
    { id: "untrue", label: "Not true" },
    { id: "mismatch", label: "Doesn't match the report" },
    { id: "private", label: "Private number" },
  ],
  sections: [
    {
      id: "a",
      heading: "Draft A",
      pick: {
        right: false,
        why: "Draft A says Jordan never had the account. That's not true, and Jordan's name goes on it. A bureau can refuse a dispute that isn't real.",
      },
      lines: [
        {
          id: "a1",
          text: "I have never had any account with Metro Mobile.",
          about: "The claim the letter makes.",
          answer: "untrue",
          why: "Jordan did have the phone account and owes the debt once. The problem is the copy, not the debt.",
          hint: "Does Jordan owe this debt at all?",
        },
        {
          id: "a2",
          text: "Please remove both Summit Collections entries from my report.",
          about: "What the letter asks for.",
          answer: "untrue",
          why: "One entry is real. Asking to remove a true debt doesn't work, and it makes the whole letter easier to refuse.",
        },
      ],
    },
    {
      id: "b",
      heading: "Draft B",
      pick: { right: true, why: "Draft B is true, asks for the right fix, and keeps private numbers out. Check its dates and amounts against the report before you sign." },
      lines: [
        {
          id: "b1",
          text: "My name is [my name]. My date of birth is [my date of birth].",
          about: "Who's writing. The brackets get filled in by hand.",
          answer: "right",
          why: "Placeholders in brackets are the safe way: you fill these in on the printed copy, not in the AI tool.",
        },
        {
          id: "b2",
          text: "My report lists the same Summit Collections debt twice, account ending 4471.",
          about: "What's wrong, in one sentence.",
          answer: "right",
          why: "Clear and true. Ending 4471 is all the bureau needs, not the full number.",
        },
        {
          id: "b3",
          text: "Both entries show a balance of $214.",
          about: "The details from the report.",
          answer: "mismatch",
          fix: "Both entries show a balance of $412.",
          why: "The report says $412. The AI flipped the numbers. A wrong amount makes the letter look careless.",
          hint: "Check the amount against the line at the top.",
        },
        {
          id: "b4",
          text: "The second entry was added in May 2026.",
          about: "The details from the report.",
          answer: "mismatch",
          fix: "The second entry was added in March 2026.",
          why: "Both were added in March 2026. AI tools often get dates wrong. Check each one against your report.",
          hint: "Check the month against the line at the top.",
        },
        {
          id: "b5",
          text: "Please remove the duplicate and keep one correct entry. A copy of my report is enclosed, with both entries circled.",
          about: "The ask, and the proof.",
          answer: "right",
          why: "The right ask, with proof. Send a copy of the report, never the original.",
        },
      ],
    },
    {
      id: "c",
      heading: "Draft C",
      pick: {
        right: false,
        why: "Draft C has a full Social Security number in it, so it was pasted into the AI tool. It also disputes everything, which a bureau can refuse.",
      },
      lines: [
        {
          id: "c1",
          text: "My Social Security number is 000-12-3456.",
          about: "Who's writing.",
          answer: "private",
          why: "A full Social Security number means it was typed into the AI tool. Never do that. Write [my SSN] and fill it in by hand.",
          hint: "Which numbers should never go into an AI tool?",
        },
        {
          id: "c2",
          text: "Please investigate every negative item on my report.",
          about: "What the letter asks for.",
          answer: "untrue",
          why: "Most of Jordan's report is right. A letter that disputes everything, with no reason, can be refused. One true letter per error.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "pick",
      label: "Choose the draft you'd sign",
      lines: [],
      pickSection: "b",
      proof: "You chose the draft that tells the truth and keeps private numbers out.",
    },
    {
      id: "fix",
      label: "Fix the two mistakes in it",
      lines: ["b3", "b4"],
      proof: "You caught the AI's wrong amount ($214, not $412) and wrong month (May, not March).",
    },
    {
      id: "why-not",
      label: "Say what's wrong with the other two",
      lines: ["a1", "c1"],
      proof: "You caught a claim that isn't true and a Social Security number pasted into an AI tool.",
    },
  ],
  why: "AI can write your dispute letter fast. You still have to check it.",
  takeaway: "Use [brackets] for private numbers, and check every date and amount against your report.",
  share: { headline: "Ready to sign", detail: "Checked an AI-drafted dispute letter line by line" },
  yours:
    "When you use AI for your own letter: brackets for every private number, one letter per error, and every date and amount checked against your report before you sign.",
};

export const SETTINGS: Record<string, ReadSetting> = {
  [CREDIT_REPORT.id]: CREDIT_REPORT,
  [CREDIT_REPORT_FULL.id]: CREDIT_REPORT_FULL,
  [AI_LETTERS.id]: AI_LETTERS,
};

export const DEFAULT_SETTING = CREDIT_REPORT.id;

export function settingFor(config: Record<string, unknown>): ReadSetting {
  const id = typeof config.setting === "string" ? config.setting : DEFAULT_SETTING;
  return SETTINGS[id] ?? SETTINGS[DEFAULT_SETTING];
}

export function allLines(s: ReadSetting): DocLine[] {
  return s.sections.flatMap((sec) => sec.lines);
}

export function sectionOf(s: ReadSetting, lineId: string): DocSection | undefined {
  return s.sections.find((sec) => sec.lines.some((l) => l.id === lineId));
}

export function reasonLabel(s: ReadSetting, id: ReasonId): string {
  return s.reasons.find((r) => r.id === id)?.label ?? id;
}

/** Every line with a problem (any answer but "right"), counting a pair listed twice once. */
export function problemLines(s: ReadSetting): DocLine[] {
  const seen = new Set<string>();
  return allLines(s).filter((l) => {
    if (l.answer === "right" || seen.has(l.id)) return false;
    if (l.same) seen.add(l.same);
    return true;
  });
}

/** True when a line (or its twin) has been called right. */
export function isCalled(line: DocLine, called: Record<string, ReasonId>): boolean {
  return called[line.id] === line.answer || (!!line.same && called[line.same] === line.answer);
}
