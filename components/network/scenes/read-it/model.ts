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
          why: "Most negative items come off seven years after a 180-day wait from the first missed payment. February 2018 ran out in August 2025.",
          hint: "From the first missed payment: wait 180 days, then count seven years.",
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
      proof: "You counted from a February 2018 missed payment, 180 days and then seven years, and caught a collection that should be gone.",
    },
    {
      id: "clean",
      label: "Find all three problems with no wrong calls",
      lines: ["dup-a", "old", "medical", "auto"],
      proof: "You found all three problems, left the true late payment alone, and made no wrong calls.",
    },
  ],
  why: "Old, doubled and paid debts can sit on your report and cost you.",
  takeaway: "Check every collection on your report: is it yours, listed once, and inside its time limit?",
  share: { headline: "Three for three", detail: "Found every problem on a credit report" },
  yours:
    "On your own report, check every collection three ways: is it yours, is it listed once, and did the first missed payment happen less than seven and a half years ago?",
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

/* First Paycheck: a teen's pay stub, short on hours and under the city minimum */

const FIRST_PAYCHECK_STUB: ReadSetting = {
  id: "first-paycheck-stub",
  title: "Read It: a pay stub",
  intro:
    "Maya Torres is 16. She has worked at a made-up café in the City of Los Angeles since June. Her schedule for 1 to 15 December said 23 hours. Here is her stub.",
  how: "Tap a line to see what it is. Then say if it's right, or what's wrong.",
  docTitle: "Pay stub: Maya Torres",
  docSubtitle: "Sample only. Sunrise Bowl Café, pay date 18 December 2026.",
  reasons: [
    RIGHT,
    { id: "hours", label: "Hours short" },
    { id: "rate", label: "Below the minimum" },
    { id: "taken", label: "Wrong amount taken out" },
  ],
  sections: [
    {
      id: "who",
      heading: "Who and when",
      lines: [
        {
          id: "employer",
          text: "Sunrise Bowl Café, 2210 W Pico Blvd, Los Angeles, CA",
          about: "Your employer's name and address. A California stub must show both.",
          answer: "right",
          why: "Name and address are both here. The address also tells you the café is in the City of Los Angeles.",
        },
        {
          id: "employee",
          text: "Maya Torres · SSN ending 4821",
          about: "Who was paid. Only the last four digits of a Social Security number may show.",
          answer: "right",
          why: "Only the last four digits show. That's the rule, and it keeps Maya's number safe.",
        },
        {
          id: "period",
          text: "Pay period: 1 to 15 December 2026",
          about: "The days this check covers. California paydays come at least twice a month.",
          answer: "right",
          why: "Half a month, matching the schedule Maya was given.",
        },
      ],
    },
    {
      id: "earnings",
      heading: "Earnings",
      lines: [
        {
          id: "hours",
          text: "Regular hours: 20.00",
          about: "The hours you're being paid for. Check them against your schedule or your own notes.",
          answer: "hours",
          fix: "Regular hours: 23.00",
          why: "Maya's schedule said 23 hours. The stub pays 20. That's 3 hours of pay missing.",
          hint: "Compare this with the 23 hours on Maya's schedule.",
        },
        {
          id: "rate",
          text: "Rate: $16.90 an hour",
          about: "Your pay for each hour. It can't be under the minimum wage where you work.",
          answer: "rate",
          fix: "Rate: $18.42 an hour",
          why: "$16.90 is the state minimum. The café is in the City of Los Angeles, where the minimum is $18.42 from July 2026. Teens get the same minimum as adults.",
          hint: "The minimum is set by where you work. Where is the café?",
        },
        {
          id: "gross",
          text: "Gross pay: $338.00",
          about: "Pay before anything comes out: hours times rate.",
          answer: "right",
          why: "20 hours times $16.90 is $338.00, so the math is right. It's the hours and rate under it that are wrong.",
        },
      ],
    },
    {
      id: "deductions",
      heading: "Taken out",
      lines: [
        {
          id: "ss",
          text: "Social Security: $20.96",
          about: "Social Security takes 6.2 percent of gross pay.",
          answer: "right",
          why: "6.2 percent of $338.00 is $20.96. Right for the gross shown.",
        },
        {
          id: "medicare",
          text: "Medicare: $4.90",
          about: "Medicare takes 1.45 percent of gross pay.",
          answer: "right",
          why: "1.45 percent of $338.00 is $4.90. Right for the gross shown.",
        },
        {
          id: "sdi",
          text: "CA SDI: $4.39",
          about: "California state disability insurance takes 1.3 percent in 2026.",
          answer: "right",
          why: "1.3 percent of $338.00 is $4.39. Right for the gross shown.",
        },
        {
          id: "net",
          text: "Net pay: $307.75",
          detail: "Sick leave available: 14 hours",
          about: "What lands in your account, and your sick leave balance, which the stub must show.",
          answer: "right",
          why: "$338.00 minus $30.25 taken out is $307.75. About 9 cents of every dollar went to those three.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "hours",
      label: "Check the hours against the schedule",
      lines: ["hours"],
      proof: "You caught 20 hours paid on a 23-hour schedule: 3 hours short.",
    },
    {
      id: "rate",
      label: "Check the rate against the minimum where Maya works",
      lines: ["rate"],
      proof: "You caught $16.90 an hour in the City of Los Angeles, where the minimum is $18.42.",
    },
    {
      id: "taken",
      label: "Check what was taken out, and the net, right the first time",
      lines: ["ss", "medicare", "sdi", "net"],
      proof: "You checked Social Security, Medicare, SDI and the $307.75 net, and called each right.",
    },
  ],
  why: "Your pay stub can be wrong. Nobody checks it but you.",
  takeaway: "Check your next stub: rate, hours, what's taken out, net and sick leave.",
  share: { headline: "Checked my pay", detail: "Found two errors on a pay stub" },
  yours:
    "Check your own stub five ways: rate, hours, what's taken out, net pay and sick leave. Paid wrong? The Labor Commissioner's LA office is (213) 620-6330, whatever your immigration status.",
};

/* Before You Sign (Home): an apartment lease from a big company ----------- */

const BEFORE_YOU_SIGN_LEASE: ReadSetting = {
  id: "before-you-sign-lease",
  title: "Read It: an apartment lease",
  intro:
    "Andre Wilson wants a one-bedroom in Los Angeles. The landlord is a made-up company that owns 14 buildings. The lease is due back Friday. Three lines are traps.",
  how: "Tap a line to see what it is. Then say if it's fine, breaks a rule, or needs a question.",
  docTitle: "Lease: Unit 3B, 815 S Alvarado Terrace",
  docSubtitle: "Sample only. Crestline Property Group LLC and Andre Wilson.",
  reasons: [
    RIGHT,
    { id: "rule", label: "Breaks a rule" },
    { id: "ask", label: "Ask before you sign" },
  ],
  sections: [
    {
      id: "money",
      heading: "Money",
      lines: [
        {
          id: "rent",
          text: "Rent: $1,850 a month, due on the 1st",
          about: "What you pay and when.",
          answer: "right",
          why: "A clear amount and a clear due date. Nothing to fix.",
        },
        {
          id: "deposit",
          text: "Security deposit: $3,700 (two months' rent)",
          about: "Money held against damage, paid back when you move out.",
          answer: "rule",
          fix: "Security deposit: $1,850 (one month's rent)",
          why: "Most landlords can charge one month at most. Only a small landlord can ask for two, and a company with 14 buildings isn't one.",
          hint: "Who's the landlord here, and how much do they own?",
        },
        {
          id: "check-fee",
          text: "A $25 fee applies to any rent paid by check.",
          about: "Extra fees on top of rent.",
          answer: "rule",
          fix: "(Line crossed out: no fee for paying by check.)",
          why: "A California landlord can't charge you a fee for paying by check.",
          hint: "Can a landlord charge you for how you pay?",
        },
        {
          id: "app-fee",
          text: "Application fee: $45, with an itemized receipt",
          about: "A fee to check your application.",
          answer: "right",
          why: "Application fees are capped. $45 is under the state's latest figure, and a receipt comes with it.",
        },
      ],
    },
    {
      id: "terms",
      heading: "Terms",
      lines: [
        {
          id: "length",
          text: "Term: 12 months, starting 1 January 2027",
          about: "How long the lease runs.",
          answer: "right",
          why: "A clear start and a clear length.",
        },
        {
          id: "repairs",
          text: "Tenant does all repairs, including heat, plumbing and appliances.",
          about: "Who fixes what.",
          answer: "ask",
          why: "A home has to have working basics, like heat and water, and leases from 2026 a working stove and fridge. A line putting every repair on you is one to question, in writing, before you sign.",
          hint: "Who should fix the heat?",
        },
        {
          id: "return",
          text: "Deposit returned within 21 days of move-out, with a list of any deductions.",
          about: "When and how the deposit comes back.",
          answer: "right",
          why: "21 days, with a list of deductions, is the California rule. This line follows it.",
        },
        {
          id: "appliances",
          text: "Unit comes with a working stove and refrigerator.",
          about: "What comes with the home.",
          answer: "right",
          why: "Leases from 2026 must include a working stove and refrigerator. This one does.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "deposit",
      label: "Check the deposit against who the landlord is",
      lines: ["deposit"],
      proof: "You caught a $3,700 deposit, two months, from a company that can ask for one.",
    },
    {
      id: "fee",
      label: "Find the fee that isn't allowed",
      lines: ["check-fee"],
      proof: "You crossed out a $25 fee for paying rent by check.",
    },
    {
      id: "repairs",
      label: "Find the repair trap, and check the deposit return line",
      lines: ["repairs", "return"],
      proof: "You marked the 'tenant does all repairs' line to ask about, and confirmed the 21-day deposit return.",
    },
  ],
  why: "A lease can cost you thousands. The traps sit in three lines.",
  takeaway: "Mark three lines in your own lease and write the question for each.",
  share: { headline: "Found the traps", detail: "Read a lease before signing" },
  yours:
    "Read your own lease for rent, deposit, fees, length and who fixes what. Write your question next to each line you mark. Stay Housed LA: 1-888-694-0040.",
};

/* Before You Sign (Home): a room in an owner's house ---------------------- */

const BEFORE_YOU_SIGN_ROOM: ReadSetting = {
  id: "before-you-sign-room",
  title: "Read It: a room rental",
  intro:
    "Kiara Lee is renting a room in a house in Los Angeles. The owner, Gloria Mendez, lives there and owns no other rental. The rules here aren't the same as for a big building.",
  how: "Tap a line to see what it is. Then say if it's fine, breaks a rule, or needs a question.",
  docTitle: "Room rental agreement: 4120 Garnet St",
  docSubtitle: "Sample only. Gloria Mendez (owner) and Kiara Lee (renter).",
  reasons: [
    RIGHT,
    { id: "rule", label: "Breaks a rule" },
    { id: "ask", label: "Ask before you sign" },
  ],
  sections: [
    {
      id: "who",
      heading: "Who",
      lines: [
        {
          id: "owner",
          text: "Owner: Gloria Mendez, who lives in the home",
          detail: "Owns this house only",
          about: "Who you're renting from. It decides which rules apply.",
          answer: "right",
          why: "A person who owns no more than two rentals with four units in all counts as a small landlord. Gloria does.",
        },
      ],
    },
    {
      id: "money",
      heading: "Money",
      lines: [
        {
          id: "rent",
          text: "Rent: $1,000 a month, due on the 1st",
          about: "What you pay and when.",
          answer: "right",
          why: "A clear amount and a clear due date.",
        },
        {
          id: "deposit",
          text: "Deposit: $2,000 (two months' rent)",
          about: "Money held against damage, paid back when you move out.",
          answer: "right",
          why: "A small landlord can ask for two months. Gloria is one, so this is allowed, unless the renter is a service member.",
          hint: "Two months is too much for a big company. Is Gloria a big company?",
        },
        {
          id: "check-fee",
          text: "Add $25 if you pay by check.",
          about: "Extra fees on top of rent.",
          answer: "rule",
          fix: "(Line crossed out: no fee for paying by check.)",
          why: "No California landlord can charge a fee for paying by check, small or not.",
          hint: "Does the small-landlord rule change this one?",
        },
        {
          id: "return",
          text: "Deposit returned within 60 days of move-out.",
          about: "When the deposit comes back.",
          answer: "rule",
          fix: "Deposit returned within 21 days of move-out, with a list of any deductions.",
          why: "The rule is 21 days, with a list of anything taken out. 60 days is too long.",
          hint: "How many days does a landlord have to return a deposit?",
        },
      ],
    },
    {
      id: "terms",
      heading: "Terms",
      lines: [
        {
          id: "rent-up",
          text: "Owner may raise the rent at any time.",
          about: "How rent can change.",
          answer: "ask",
          why: "A room in the owner's home often falls under neither rent limit. So ask how much and how often, and get the answer in writing.",
          hint: "Does LA rent control or the state cap cover a room in the owner's home?",
        },
        {
          id: "notice",
          text: "Either of us can end this agreement with written notice.",
          about: "How the agreement ends.",
          answer: "right",
          why: "A single lodger can be asked to leave with written notice. Knowing that up front is part of the deal.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "small-landlord",
      label: "Decide if the two-month deposit is allowed here",
      lines: ["owner", "deposit"],
      proof: "You saw Gloria is a small landlord, so her $2,000 two-month deposit is allowed.",
    },
    {
      id: "rules",
      label: "Find the two lines that break a rule",
      lines: ["check-fee", "return"],
      proof: "You caught a $25 check fee and a 60-day deposit return that should be 21 days.",
    },
    {
      id: "rent-up",
      label: "Find the line to ask about before you sign",
      lines: ["rent-up"],
      proof: "You marked 'raise the rent at any time' as the question to settle in writing.",
    },
  ],
  why: "A room rental plays by different rules. Know which ones before you sign.",
  takeaway: "Before you sign for a room, ask in writing how and when the rent can go up.",
  share: { headline: "Read the fine print", detail: "Checked a room rental agreement" },
  yours:
    "Find out who owns your place and what else they own. That decides the deposit limit and which rent rule covers you. Stay Housed LA: 1-888-694-0040.",
};

/* Credit Comeback, session 3: three answers to a dispute ------------------ */

const CREDIT_COMEBACK_ANSWERS: ReadSetting = {
  id: "credit-comeback-answers",
  title: "Read It: three dispute answers",
  intro:
    "Jordan Ellis sent three dispute letters in March. Three answers came back. One fixed it. One says 'verified' but is still wrong. One wants more proof.",
  how: "Read each answer. Tap the result line and choose the next move.",
  docTitle: "Three answers from a credit bureau",
  docSubtitle: "Sample only. Northpoint Credit Bureau to Jordan Ellis, spring 2026.",
  reasons: [
    RIGHT,
    { id: "fixed", label: "Fixed: keep a copy" },
    { id: "again", label: "Still wrong: dispute with the business" },
    { id: "proof", label: "Send what they asked for" },
  ],
  sections: [
    {
      id: "a",
      heading: "Answer 1: the duplicate",
      lines: [
        {
          id: "a-dates",
          text: "Your dispute arrived 3 March. This answer is dated 27 March.",
          about: "When the bureau got your letter, and when it answered.",
          answer: "right",
          why: "The bureau has 30 days. This came in 24.",
        },
        {
          id: "a-result",
          text: "Result: deleted. The second Summit Collections entry, ending 4471, has been removed.",
          about: "What the bureau did.",
          answer: "fixed",
          why: "That's the fix Jordan asked for. Pull a fresh report to see it's gone, and keep this letter.",
        },
      ],
    },
    {
      id: "b",
      heading: "Answer 2: the old collection",
      lines: [
        {
          id: "b-result",
          text: "Result: verified. Crest Recovery, ending 0938, is reported correctly.",
          detail: "First missed payment, from Jordan's own records: February 2018",
          about: "What the bureau decided.",
          answer: "again",
          why: "'Verified' doesn't make it right. From February 2018, 180 days plus seven years ran out in August 2025. Dispute it with the business that reported it.",
          hint: "From the first missed payment: wait 180 days, then count seven years.",
        },
        {
          id: "b-why",
          text: "The business that reported it confirmed the information.",
          about: "How the bureau checked.",
          answer: "right",
          why: "That's what the bureau did. It tells you who to write to next: the business that reported it.",
        },
      ],
    },
    {
      id: "c",
      heading: "Answer 3: the medical bill",
      lines: [
        {
          id: "c-result",
          text: "We need more information: send a copy of a bill that shows your current address.",
          about: "What the bureau needs before it can finish.",
          answer: "proof",
          why: "The bureau isn't saying no. Send a copy, never the original, and keep a note of the date you sent it.",
          hint: "What is this letter asking Jordan to do?",
        },
        {
          id: "c-time",
          text: "We'll finish within 45 days of getting what you send.",
          about: "How long the bureau has now.",
          answer: "right",
          why: "The bureau has 45 days when you send more information. Set a reminder.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "fixed",
      label: "Find the answer that fixed it, and the next move",
      lines: ["a-result"],
      proof: "You saw the duplicate ending 4471 was deleted, and kept the letter.",
    },
    {
      id: "verified",
      label: "Find the 'verified' answer that's still wrong",
      lines: ["b-result"],
      proof: "You counted from February 2018, saw 'verified' was still wrong, and chose to dispute with the business.",
    },
    {
      id: "proof",
      label: "Find the answer asking for proof, and its new deadline",
      lines: ["c-result", "c-time"],
      proof: "You chose to send a copy of a bill, and noted the bureau's 45 days.",
    },
  ],
  why: "An answer to your dispute isn't the end. Read it, then move.",
  takeaway: "Read each dispute answer, write your next move, and set a 30-day reminder.",
  share: { headline: "Next move, every time", detail: "Read three dispute answers" },
  yours:
    "When your answers come, sort each one: fixed, still wrong, or asking for more. Still wrong? Dispute with the business that reported it, or add a statement of up to 100 words.",
};

/* Keys, session 2: a down payment help flyer ------------------------------ */

const KEYS_FLYER: ReadSetting = {
  id: "keys-flyer",
  title: "Read It: a help program flyer",
  intro:
    "A made-up down payment program put out this flyer. Every program has four things to check: an income limit, a price cap, a class rule and a payback rule.",
  how: "Tap a line to see what it is. Then say which of the four it is, or if it's something else.",
  docTitle: "Home Start Loan: up to $85,000 toward your down payment",
  docSubtitle: "Sample only. Eastside Housing Fund. Numbers made up.",
  reasons: [
    { id: "right", label: "Something else" },
    { id: "income", label: "Income limit" },
    { id: "price", label: "Price cap" },
    { id: "class", label: "Class rule" },
    { id: "payback", label: "Payback rule" },
    { id: "headline", label: "Fine print says otherwise" },
  ],
  sections: [
    {
      id: "top",
      heading: "The big print",
      lines: [
        {
          id: "headline",
          text: "FREE money for your down payment.",
          about: "The headline: what the program wants you to notice.",
          answer: "headline",
          why: "It's a loan you don't pay monthly, not free money. The payback rule below says when it comes due.",
          hint: "Read the payback line, then come back to this one.",
        },
        {
          id: "amount",
          text: "Up to $85,000 for first-time buyers",
          about: "How much help, and for whom.",
          answer: "right",
          why: "The amount. It matters, but it's not one of the four rules that decide if you qualify.",
        },
      ],
    },
    {
      id: "rules",
      heading: "Who can apply",
      lines: [
        {
          id: "income",
          text: "Household income up to $142,000 for a family of four",
          about: "The most your household can earn.",
          answer: "income",
          why: "This is the income limit. It changes with family size.",
        },
        {
          id: "price",
          text: "Home price up to $750,000",
          about: "The most the home can cost.",
          answer: "price",
          why: "This is the price cap. A home over it doesn't qualify, however much you earn.",
        },
        {
          id: "class",
          text: "Finish an 8-hour homebuyer class before you apply.",
          about: "Training you must finish first.",
          answer: "class",
          why: "This is the class rule. Check which classes the program accepts before you book one.",
        },
        {
          id: "score",
          text: "Middle credit score of 640 or higher",
          about: "The credit you need: the middle of your three scores.",
          answer: "right",
          why: "A credit rule. Worth checking, but not one of the four.",
        },
      ],
    },
    {
      id: "fine",
      heading: "The fine print",
      lines: [
        {
          id: "payback",
          text: "No monthly payments. Repay when you sell, refinance or pay off your loan, plus 15% of your home's gain.",
          about: "When the money comes back, and how much.",
          answer: "payback",
          why: "This is the payback rule. You repay it later, and this one also takes a share of your gain.",
          hint: "Look for when the money has to come back.",
        },
        {
          id: "date",
          text: "Next round: 12 slots open 20 January 2027, first come, first served.",
          about: "When you can apply.",
          answer: "right",
          why: "The date. Dates decide it: miss the round and you wait for the next.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "limits",
      label: "Find the income limit and the price cap",
      lines: ["income", "price"],
      proof: "You found the $142,000 income limit and the $750,000 price cap.",
    },
    {
      id: "class",
      label: "Find the class rule",
      lines: ["class"],
      proof: "You found the 8-hour homebuyer class you'd need before applying.",
    },
    {
      id: "payback",
      label: "Find the payback rule, and the headline it doesn't match",
      lines: ["payback", "headline"],
      proof: "You saw 'free money' is a loan repaid when you sell, plus 15 percent of the gain.",
    },
  ],
  why: "Down payment help exists. It comes with rules you need to find.",
  takeaway: "Pick one program and write its income limit, price cap, class rule and next date.",
  share: { headline: "Read the rules", detail: "Found the four rules on a help program flyer" },
  yours:
    "For each real program you look at, write the four things: income limit, price cap, class rule, payback rule. Then its next date.",
};

/* Built to Last, session 1: a beneficiary form ---------------------------- */

const BUILT_TO_LAST_BENEFICIARY: ReadSetting = {
  id: "built-to-last-beneficiary",
  title: "Read It: a beneficiary form",
  intro:
    "Marcus Reed divorced Denise in 2014 and married Tanya in 2019. His son Jaylen is 6. Marcus last changed this life insurance form in 2021. It has three mistakes.",
  how: "Tap a line to see what it is. Then say if it's right, or what's wrong.",
  docTitle: "Beneficiary form: life insurance policy ending 3307",
  docSubtitle: "Sample only. Cedar Mutual Life. Last changed March 2021.",
  reasons: [
    RIGHT,
    { id: "ex", label: "Ex-spouse still named" },
    { id: "backup", label: "No backup" },
    { id: "child", label: "Child, no plan" },
  ],
  sections: [
    {
      id: "policy",
      heading: "The policy",
      lines: [
        {
          id: "owner",
          text: "Policy owner and insured: Marcus Reed",
          about: "Whose policy this is.",
          answer: "right",
          why: "Marcus owns the policy, so only Marcus can change who gets it.",
        },
        {
          id: "amount",
          text: "Death benefit: $250,000",
          about: "What's paid out.",
          answer: "right",
          why: "The amount. Who gets it is decided below, not by Marcus's will.",
        },
      ],
    },
    {
      id: "primary",
      heading: "Primary beneficiaries",
      lines: [
        {
          id: "denise",
          text: "Denise Reed · Spouse · 50%",
          about: "Who gets the money first, and how much each gets.",
          answer: "ex",
          why: "Denise is Marcus's ex-wife. In California a divorce doesn't cancel a life insurance beneficiary. Marcus has to change it himself.",
          hint: "When did Marcus and Denise divorce?",
        },
        {
          id: "jaylen",
          text: "Jaylen Reed · Son, age 6 · 50%",
          about: "Who gets the money first, and how much each gets.",
          answer: "child",
          why: "Jaylen is a young child, and the form names no plan for him. Ask the insurer what the form needs when you name a child.",
          hint: "How old is Jaylen?",
        },
      ],
    },
    {
      id: "contingent",
      heading: "Backup (contingent) beneficiaries",
      lines: [
        {
          id: "backup",
          text: "(blank)",
          about: "Who gets the money if no primary beneficiary can.",
          answer: "backup",
          why: "No backup is named. Every form should have one.",
          hint: "What happens if no one above can take it?",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "ex",
      label: "Find the person who shouldn't still be named",
      lines: ["denise"],
      proof: "You found Denise, an ex-wife since 2014, still named for half of $250,000.",
    },
    {
      id: "backup",
      label: "Find what's missing",
      lines: ["backup"],
      proof: "You caught a blank backup line.",
    },
    {
      id: "child",
      label: "Find the child named with no plan",
      lines: ["jaylen"],
      proof: "You found Jaylen, age 6, named for half with no plan for a child.",
    },
  ],
  why: "This form decides who gets your money. It doesn't update itself.",
  takeaway: "Tonight, check who's named on one account or policy, and change it if it's wrong.",
  share: { headline: "Checked the form", detail: "Found three mistakes on a beneficiary form" },
  yours:
    "Check every account and policy you have: who's named, is there a backup, and is a young child named with no plan? Change it yourself after a divorce.",
};

/* Built to Last, session 2: a retirement statement with a $50 charge ----- */

const BUILT_TO_LAST_STATEMENT: ReadSetting = {
  id: "built-to-last-statement",
  title: "Read It: a retirement statement",
  intro:
    "Teresa Hall has a 401(k) from her job at a made-up warehouse. Here is her statement for the year. Find the parts that matter, and a $50 charge hiding in it.",
  how: "Tap a line to see what it is. Then say what it is.",
  docTitle: "Retirement statement: Teresa Hall",
  docSubtitle: "Sample only. Lakeside Logistics 401(k) Plan, 1 January to 30 November 2026.",
  reasons: [
    { id: "right", label: "Other detail" },
    { id: "balance", label: "Your balance" },
    { id: "yours", label: "Your money in" },
    { id: "match", label: "The match" },
    { id: "fee", label: "A fee" },
  ],
  sections: [
    {
      id: "summary",
      heading: "Account summary",
      lines: [
        {
          id: "start",
          text: "Beginning balance: $8,420.00",
          about: "What the account held on 1 January.",
          answer: "right",
          why: "That's where the year started. Your balance now is the ending line.",
        },
        {
          id: "yours",
          text: "Your contributions: $1,560.00",
          about: "Money taken from your pay and put in.",
          answer: "yours",
          why: "This is your money in, from each paycheck.",
        },
        {
          id: "match",
          text: "Employer contributions: $780.00",
          about: "Money your employer added.",
          answer: "match",
          why: "This is the match: money your employer adds when you save. Ask HR if you're getting all of it.",
        },
        {
          id: "gain",
          text: "Investment gain: $612.40",
          about: "What the money earned this year.",
          answer: "right",
          why: "What your investments earned. It goes up and down.",
        },
        {
          id: "end",
          text: "Ending balance: $11,322.40",
          about: "What the account holds now.",
          answer: "balance",
          why: "This is your balance today. $8,420 plus $1,560, $780 and $612.40, minus $50.",
        },
      ],
    },
    {
      id: "other",
      heading: "Other account activity",
      lines: [
        {
          id: "service",
          text: "Recordkeeping service: −$50.00 (yearly)",
          about: "A charge taken from the account.",
          answer: "fee",
          why: "'Service' is a fee: $50 a year out of Teresa's money. Ask the plan for its fee chart.",
          hint: "Look for money going out that isn't called a fee.",
        },
        {
          id: "expense",
          text: "Fund expense ratio: 0.45% a year, taken inside the fund",
          about: "What the fund charges each year, as a share of what you have in it.",
          answer: "fee",
          why: "An expense ratio is a fee too. You don't see it come out; it's taken inside the fund.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "balance",
      label: "Find the balance and your money in",
      lines: ["end", "yours"],
      proof: "You found the $11,322.40 balance and Teresa's $1,560 in.",
    },
    {
      id: "match",
      label: "Find the match",
      lines: ["match"],
      proof: "You found the $780 her employer added.",
    },
    {
      id: "fee",
      label: "Find both fees, including the one not called a fee",
      lines: ["service", "expense"],
      proof: "You caught the $50 yearly 'service' charge and the 0.45 percent fund fee.",
    },
  ],
  why: "Fees grow over the years. Find them on your statement.",
  takeaway: "Find the fees on one retirement statement, and write them down tonight.",
  share: { headline: "Found the fee", detail: "Read a retirement statement line by line" },
  yours:
    "On your own statement, find the balance, your money in, the match and every fee, whatever it's called. Can't find the fee? Ask your plan for its fee chart.",
};

/* Built to Last, session 4: a statutory will with two problems ----------- */

const BUILT_TO_LAST_WILL: ReadSetting = {
  id: "built-to-last-will",
  title: "Read It: a statutory will",
  intro:
    "Evelyn Brooks, 34, of Los Angeles, filled in California's free statutory will form. It has two problems that could cause trouble later.",
  how: "Tap a line to see what it is. Then say if it's right, or what's wrong.",
  docTitle: "California Statutory Will of Evelyn Brooks",
  docSubtitle: "Sample only. Made-up names.",
  reasons: [
    RIGHT,
    { id: "added", label: "Words added" },
    { id: "witness", label: "Witness missing" },
  ],
  sections: [
    {
      id: "form",
      heading: "The form",
      lines: [
        {
          id: "who",
          text: "I am 18 or older and a California resident.",
          about: "Who can use this form.",
          answer: "right",
          why: "The statutory will is for California residents 18 and older. Evelyn is both.",
        },
        {
          id: "guardian",
          text: "Guardian of my children: Carla Brooks (my sister)",
          about: "Who would raise your children. Filled in on the blank.",
          answer: "right",
          why: "Filled in on the blank, as the form says. A will can name a guardian.",
        },
        {
          id: "car",
          text: "My car goes to: Leon Brooks (my brother)",
          about: "A gift, filled in on the blank.",
          answer: "right",
          why: "Written on the blank. That's how this form works: blanks only.",
        },
        {
          id: "margin",
          text: "Handwritten in the margin: 'and $5,000 to my neighbor Ruth'",
          about: "Something written outside the blanks.",
          answer: "added",
          why: "The form is fill in the blanks only. Words added in the margin can cause trouble.",
          hint: "Where on the page was this written?",
        },
      ],
    },
    {
      id: "signing",
      heading: "Signatures",
      lines: [
        {
          id: "signed",
          text: "Signed: Evelyn Brooks, 2 May 2026",
          about: "The person making the will signs here.",
          answer: "right",
          why: "Evelyn signed and dated it.",
        },
        {
          id: "w1",
          text: "Witness 1: Samuel Ortiz, signed 2 May 2026",
          about: "An adult who watched you sign.",
          answer: "right",
          why: "One adult witness signed. The form needs two.",
        },
        {
          id: "w2",
          text: "Witness 2: (no signature). A notary stamp is in the box instead.",
          about: "A second adult who watched you sign.",
          answer: "witness",
          why: "Two adult witnesses must sign. A notary doesn't count.",
          hint: "How many witnesses does the form need, and does a notary count?",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "witness",
      label: "Find the missing signature",
      lines: ["w2"],
      proof: "You saw only one witness signed, and that a notary stamp doesn't take the second's place.",
    },
    {
      id: "margin",
      label: "Find the words that shouldn't be there",
      lines: ["margin"],
      proof: "You caught the $5,000 gift written in the margin, outside the blanks.",
    },
    {
      id: "clean",
      label: "Call every line of the will right the first time",
      lines: ["who", "guardian", "car", "margin", "signed", "w1", "w2"],
      proof: "You read every line of the will and called each one right the first time.",
    },
  ],
  why: "A will with a small mistake can fail when your family needs it.",
  takeaway: "Tell one person tonight where your family papers will live.",
  share: { headline: "Checked the will", detail: "Found two problems in a statutory will" },
  yours:
    "If you use the statutory will: blanks only, two adult witnesses, no notary in their place. It doesn't control accounts with a named beneficiary. Anything more than simple needs a lawyer.",
};

/* Own It, session 4: a permit checklist for three businesses ------------- */

const OWN_IT_PERMITS: ReadSetting = {
  id: "own-it-permits",
  title: "Read It: a permit checklist",
  intro:
    "Three made-up businesses in the City of Los Angeles filled in a permit checklist. Each one says it's ready. Each one is missing a permit.",
  how: "Tap a line to see what it is. On each 'ready' line, say what's missing.",
  docTitle: "Permit checklist: three small businesses",
  docSubtitle: "Sample only. City of Los Angeles. Check today's rules before you file.",
  reasons: [
    { id: "right", label: "Has it" },
    { id: "health", label: "Needs a county health permit" },
    { id: "cottage", label: "Needs a cottage food registration" },
    { id: "tax", label: "Needs a city tax certificate" },
  ],
  sections: [
    {
      id: "taco",
      heading: "Taco cart (sidewalk)",
      lines: [
        {
          id: "taco-tax",
          text: "City business tax certificate: have it",
          about: "Almost every business in the City of LA needs one.",
          answer: "right",
          why: "Done. Under $100,000 in sales and on time, the renewal costs nothing.",
        },
        {
          id: "taco-seller",
          text: "Seller's permit: have it",
          about: "A free state permit for selling taxable goods.",
          answer: "right",
          why: "Done. It's free.",
        },
        {
          id: "taco-vending",
          text: "City sidewalk vending permit: have it",
          detail: "Renew every 12 months",
          about: "A city permit to sell on the sidewalk.",
          answer: "right",
          why: "Done. It renews every 12 months.",
        },
        {
          id: "taco-ready",
          text: "Ready to sell: yes",
          about: "The owner's own check.",
          answer: "health",
          fix: "Ready to sell: not yet. Needs a county health permit.",
          why: "Selling food on the sidewalk also needs a county health permit.",
          hint: "This cart sells food. Which permit covers food?",
        },
      ],
    },
    {
      id: "cake",
      heading: "Cake maker (from home)",
      lines: [
        {
          id: "cake-tax",
          text: "City business tax certificate: have it",
          about: "Almost every business in the City of LA needs one.",
          answer: "right",
          why: "Done.",
        },
        {
          id: "cake-seller",
          text: "Seller's permit: have it",
          about: "A free state permit for selling taxable goods.",
          answer: "right",
          why: "Done.",
        },
        {
          id: "cake-ready",
          text: "Ready to sell: yes",
          about: "The owner's own check.",
          answer: "cottage",
          fix: "Ready to sell: not yet. Needs a county cottage food registration.",
          why: "Food made at home needs a county registration: approved foods, training within three months, registered with environmental health.",
          hint: "These cakes are made at home. What does food from home need?",
        },
      ],
    },
    {
      id: "detail",
      heading: "Mobile car detailer",
      lines: [
        {
          id: "detail-ein",
          text: "Federal employer number (EIN): have it",
          about: "A free number from the IRS. With a business name, it opens a business bank account.",
          answer: "right",
          why: "Done. It's free at IRS.gov.",
        },
        {
          id: "detail-bank",
          text: "Business bank account: have it",
          about: "Where business money lives.",
          answer: "right",
          why: "Done. Business money in one place.",
        },
        {
          id: "detail-ready",
          text: "Ready to start: yes",
          about: "The owner's own check.",
          answer: "tax",
          fix: "Ready to start: not yet. Needs a city business tax certificate.",
          why: "Almost every business in the City of LA needs a business tax certificate. A detailer sells a service, so it usually needs no seller's permit.",
          hint: "Which permit does almost every LA business need?",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "taco",
      label: "Find the permit the taco cart is missing",
      lines: ["taco-ready"],
      proof: "You saw the taco cart still needs a county health permit.",
    },
    {
      id: "cake",
      label: "Find the permit the cake maker is missing",
      lines: ["cake-ready"],
      proof: "You saw the home cake maker still needs a county cottage food registration.",
    },
    {
      id: "detail",
      label: "Find the permit the detailer is missing",
      lines: ["detail-ready"],
      proof: "You saw the detailer still needs a city business tax certificate.",
    },
  ],
  why: "The right permits cost less than a ticket. Find yours.",
  takeaway: "Start one permit filing this week: the city certificate, a seller's permit or an EIN.",
  share: { headline: "Permits checked", detail: "Found the missing permit for three businesses" },
  yours:
    "List what your business sells and where. Then check the city tax certificate, a seller's permit for goods, and any county food or vending permit. Private numbers go only into the government site.",
};

/* Own It, session 5: a profit and loss with no pay for the owner --------- */

const OWN_IT_PROFIT: ReadSetting = {
  id: "own-it-profit",
  title: "Read It: a profit and loss",
  intro:
    "Rosa Díaz runs a made-up mobile detailing business. She works about 160 hours a month and plans to pay herself $600 a week. Here is her November.",
  how: "Tap a line to see what it is. Then say if it's right, or what's wrong.",
  docTitle: "Profit and loss: Rosa's Shine Mobile Detailing",
  docSubtitle: "Sample only. November 2026.",
  reasons: [
    RIGHT,
    { id: "math", label: "Doesn't add up" },
    { id: "missing", label: "Leaves something out" },
  ],
  sections: [
    {
      id: "in",
      heading: "Money in",
      lines: [
        {
          id: "sales",
          text: "Sales: $4,200",
          about: "Everything customers paid this month.",
          answer: "right",
          why: "All of November's sales, in one place.",
        },
      ],
    },
    {
      id: "out",
      heading: "Money out",
      lines: [
        {
          id: "supplies",
          text: "Supplies: $620",
          about: "Soap, wax, towels.",
          answer: "right",
          why: "A real cost of the work.",
        },
        {
          id: "gas",
          text: "Gas: $380",
          about: "Driving to customers.",
          answer: "right",
          why: "A real cost of the work.",
        },
        {
          id: "phone",
          text: "Phone: $65",
          about: "The business phone.",
          answer: "right",
          why: "A real cost of the work.",
        },
        {
          id: "insurance",
          text: "Insurance: $140",
          about: "Business insurance.",
          answer: "right",
          why: "A real cost of the work.",
        },
        {
          id: "card",
          text: "Card fees: $95",
          about: "What it costs to take cards: a fee on every sale.",
          answer: "right",
          why: "Easy to forget, but it's here.",
        },
        {
          id: "total-out",
          text: "Total money out: $1,300",
          about: "Every cost of the month, added up.",
          answer: "missing",
          fix: "Total money out: $3,700, with Rosa's $2,400 pay",
          why: "$620, $380, $65, $140 and $95 do add up to $1,300. But Rosa's own pay isn't in it, and she worked 160 hours.",
          hint: "The math is right. Who isn't on the list?",
        },
      ],
    },
    {
      id: "left",
      heading: "What's left",
      lines: [
        {
          id: "profit",
          text: "Profit: $2,900",
          about: "What's left after money out.",
          answer: "missing",
          fix: "Profit: $500, after Rosa's $2,400 pay",
          why: "Pay Rosa her $600 a week, $2,400 for the month, and the real profit is $500.",
          hint: "What's left once Rosa pays herself?",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "check",
      label: "Check money in and each cost",
      lines: ["sales", "supplies", "gas", "phone", "insurance", "card"],
      proof: "You checked $4,200 in and five costs, and called each right the first time.",
    },
    {
      id: "missing",
      label: "Find what money out leaves out",
      lines: ["total-out"],
      proof: "You saw the $1,300 total leaves out Rosa's $2,400 pay.",
    },
    {
      id: "real",
      label: "Find the real profit",
      lines: ["profit"],
      proof: "You turned a $2,900 'profit' into the real one: $500 after Rosa is paid.",
    },
  ],
  why: "Busy isn't the same as profitable. Pay yourself first, on paper.",
  takeaway: "Fill in last month's profit and loss, with your own pay as a cost.",
  share: { headline: "Found the real profit", detail: "Read a profit and loss" },
  yours:
    "On your own profit and loss, put your pay in money out, at a set amount. If nothing's left after that, the business isn't paying you yet.",
};

/* In Your Corner, session 1: a parent portal page ------------------------- */

const IN_YOUR_CORNER_PORTAL: ReadSetting = {
  id: "in-your-corner-portal",
  title: "Read It: a parent portal page",
  intro:
    "This is a made-up parent portal page for Amari Johnson, grade 7. Most of it is fine. Find the missing work, the absence, and the alerts that are off.",
  how: "Tap a line to see what it is. Then say what you see.",
  docTitle: "Parent portal: Amari Johnson, grade 7",
  docSubtitle: "Sample only. Lincoln Grove Middle School. Week of 30 November 2026.",
  reasons: [
    { id: "right", label: "Looks fine" },
    { id: "missing", label: "Missing work" },
    { id: "absent", label: "Absence" },
    { id: "off", label: "Alert is off" },
  ],
  sections: [
    {
      id: "grades",
      heading: "Math 7: assignments",
      lines: [
        {
          id: "quiz",
          text: "Chapter 4 quiz: 18 out of 20",
          about: "A graded assignment and the score.",
          answer: "right",
          why: "Turned in and scored. Nothing to chase.",
        },
        {
          id: "homework",
          text: "Fractions homework, due 2 December: missing",
          about: "An assignment and whether it was turned in.",
          answer: "missing",
          why: "Not turned in. Missing work that starts small can become a D by the report card.",
          hint: "Look for an assignment with no score.",
        },
        {
          id: "grade",
          text: "Grade so far: 82%, B-",
          about: "The class grade right now.",
          answer: "right",
          why: "A fair grade today. The missing homework hasn't pulled it down yet.",
        },
      ],
    },
    {
      id: "attendance",
      heading: "Attendance",
      lines: [
        {
          id: "mon",
          text: "Monday 30 November: present, all periods",
          about: "Whether your child was in class.",
          answer: "right",
          why: "In every class.",
        },
        {
          id: "tue",
          text: "Tuesday 1 December: absent, periods 1 to 6",
          about: "Whether your child was in class.",
          answer: "absent",
          why: "A full day missed. Excused or not, every absence counts toward the year.",
          hint: "Look for a day not marked present.",
        },
        {
          id: "wed",
          text: "Wednesday 2 December: present, all periods",
          about: "Whether your child was in class.",
          answer: "right",
          why: "In every class.",
        },
      ],
    },
    {
      id: "alerts",
      heading: "My alert settings",
      lines: [
        {
          id: "alert-grades",
          text: "Grade alerts: on, weekly, by text",
          about: "Messages the school sends you.",
          answer: "right",
          why: "On, and weekly. Weekly texts are what moved grades in the research.",
        },
        {
          id: "alert-missing",
          text: "Missing assignment alerts: off",
          about: "Messages the school sends you.",
          answer: "off",
          fix: "Missing assignment alerts: on, by text",
          why: "If this were on, the fractions homework would have reached your phone. Turn it on.",
          hint: "Which alerts would have told you about the homework and the absence?",
        },
        {
          id: "alert-absence",
          text: "Absence alerts: off",
          about: "Messages the school sends you.",
          answer: "off",
          fix: "Absence alerts: on, by text",
          why: "Tuesday's absence would have reached your phone that day. Turn it on.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "missing",
      label: "Find the missing assignment",
      lines: ["homework"],
      proof: "You found the fractions homework, due 2 December, never turned in.",
    },
    {
      id: "absence",
      label: "Find the absence",
      lines: ["tue"],
      proof: "You found Tuesday 1 December, absent all six periods.",
    },
    {
      id: "alerts",
      label: "Check the alert settings, and find the ones that are off",
      lines: ["alert-grades", "alert-missing", "alert-absence"],
      proof: "You found missing-work and absence alerts off, and turned them on.",
    },
  ],
  why: "The portal can tell you about missed work the week it happens.",
  takeaway: "Sign in to your school's portal tonight and turn on every alert.",
  share: { headline: "Alerts on", detail: "Read a parent portal page" },
  yours:
    "Sign in to your own child's portal, then turn on alerts for grades, missing work and absences, sent to the phone you check. Can't sign in? Call the school office.",
};

/* In Your Corner, session 2: a CAASPP report and a report card ----------- */

const IN_YOUR_CORNER_SCORES: ReadSetting = {
  id: "in-your-corner-scores",
  title: "Read It: a score report and report card",
  intro:
    "Made-up papers for Sofia Ramirez, grade 6: her state test (CAASPP) report and her report card. Find her level, her weakest area, and the one subject to ask about.",
  how: "Tap a line to see what it is. Then say what it tells you.",
  docTitle: "Sofia Ramirez, grade 6",
  docSubtitle: "Sample only. CAASPP spring 2026 and fall 2026 report card.",
  reasons: [
    { id: "right", label: "Good to know" },
    { id: "level", label: "Her level" },
    { id: "weak", label: "Weakest area" },
    { id: "ask", label: "Ask the teacher" },
  ],
  sections: [
    {
      id: "caaspp",
      heading: "CAASPP score report",
      lines: [
        {
          id: "ela",
          text: "English: Standard Met",
          about: "The overall result. Four levels: Standard Exceeded, Met, Nearly Met, Not Met.",
          answer: "level",
          why: "Met is the second of four levels, from the top.",
        },
        {
          id: "math",
          text: "Math: Standard Nearly Met",
          about: "The overall result. Four levels: Standard Exceeded, Met, Nearly Met, Not Met.",
          answer: "level",
          why: "Nearly Met is the third of four levels: close, not there yet.",
        },
        {
          id: "math-concepts",
          text: "Math area, concepts and procedures: below standard",
          about: "How your child did in one part of the subject.",
          answer: "weak",
          why: "The lowest result on the page. This is where math is slipping.",
          hint: "Look for the lowest result in any area.",
        },
        {
          id: "math-problem",
          text: "Math area, problem solving and data: near standard",
          about: "How your child did in one part of the subject.",
          answer: "right",
          why: "Near standard. Not the weakest.",
        },
        {
          id: "math-reasoning",
          text: "Math area, explaining her reasoning: near standard",
          about: "How your child did in one part of the subject.",
          answer: "right",
          why: "Near standard. Not the weakest.",
        },
      ],
    },
    {
      id: "card",
      heading: "Report card, fall",
      lines: [
        {
          id: "key",
          text: "Key: 4 exceeds · 3 meets · 2 progressing · 1 beginning",
          about: "What each mark means. Every district's card is different; the key is on the card or in the portal.",
          answer: "right",
          why: "Read this first. Without the key, a 2 means nothing.",
        },
        {
          id: "card-english",
          text: "English: 3",
          about: "A subject and its mark.",
          answer: "right",
          why: "Meets the standard, and it matches the test.",
        },
        {
          id: "card-math",
          text: "Math: 2, progressing",
          detail: "Teacher's note: 'Struggles with fraction steps.'",
          about: "A subject and its mark.",
          answer: "ask",
          why: "The lowest mark, and it matches the weakest test area. Ask: what can we practise at home on fraction steps?",
          hint: "Which subject has the lowest mark and a matching weak area?",
        },
        {
          id: "card-science",
          text: "Science: 3",
          about: "A subject and its mark.",
          answer: "right",
          why: "Meets the standard.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "level",
      label: "Find her level in each subject",
      lines: ["ela", "math"],
      proof: "You found Standard Met in English and Standard Nearly Met in math.",
    },
    {
      id: "weak",
      label: "Find the weakest area",
      lines: ["math-concepts"],
      proof: "You found math concepts and procedures, below standard.",
    },
    {
      id: "ask",
      label: "Choose the one subject to ask the teacher about",
      lines: ["card-math"],
      proof: "You picked math, a 2 that matches the weak test area, as the one to ask about.",
    },
  ],
  why: "Every report has one line that matters. Find it.",
  takeaway: "Find your child's latest score report and write down the level.",
  share: { headline: "Found the line", detail: "Read a score report and report card" },
  yours:
    "On your child's own report, write the level, the weakest area, and the one subject to ask about. Then ask your child which subject feels hardest.",
};

/* Launch Year, session 3: an application checklist ----------------------- */

const LAUNCH_YEAR_CHECKLIST: ReadSetting = {
  id: "launch-year-checklist",
  title: "Read It: an application checklist",
  intro:
    "Destiny Ramos, a senior, is applying to a Cal State campus that extended its deadline to 15 January 2027. Her checklist says she's almost done. Two pieces are still missing.",
  how: "Tap a line to see what it is. Then say if it's done or still missing.",
  docTitle: "Application checklist: Destiny Ramos",
  docSubtitle: "Sample only. Cal State application, fall 2027. Checked 9 December 2026.",
  reasons: [
    { id: "right", label: "Done" },
    { id: "missing", label: "Still missing" },
  ],
  sections: [
    {
      id: "list",
      heading: "My checklist",
      lines: [
        {
          id: "account",
          text: "Account made: done",
          detail: "Started 2 November",
          about: "The application account.",
          answer: "right",
          why: "Started and saved.",
        },
        {
          id: "courses",
          text: "Courses and grades entered: done",
          detail: "Grades 9 to 11 entered. Grade 12: 0 of 6 courses entered.",
          about: "Every class you've taken or are taking, from your transcript.",
          answer: "missing",
          fix: "Courses and grades: grade 12 still to enter (6 courses)",
          why: "Marked done, but none of her senior-year courses are in. Check the detail, not just the word 'done'.",
          hint: "Read the small print under the word 'done'.",
        },
        {
          id: "waiver",
          text: "Fee waiver: done",
          detail: "Checked inside the application: she qualifies",
          about: "Whether you pay the application fee.",
          answer: "right",
          why: "Cal State Apply checks for a waiver as you fill it in. She qualifies.",
        },
        {
          id: "campus",
          text: "Campus picked: done",
          detail: "Deadline for this campus: 15 January 2027",
          about: "Where you're applying, and its date.",
          answer: "right",
          why: "Some campuses extended past 30 November. This one runs to 15 January 2027. Check each campus.",
        },
        {
          id: "submit",
          text: "Submitted: done",
          detail: "Status: saved, not submitted",
          about: "Whether the school has your application.",
          answer: "missing",
          fix: "Submitted: not yet",
          why: "Saved isn't sent. Until it says submitted, the school doesn't have it.",
          hint: "What does the status line say?",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "courses",
      label: "Find the piece marked done that isn't",
      lines: ["courses"],
      proof: "You caught 'done' with 0 of 6 senior-year courses entered.",
    },
    {
      id: "submit",
      label: "Find the application that isn't really in",
      lines: ["submit"],
      proof: "You saw 'saved, not submitted' under a line marked done.",
    },
    {
      id: "date",
      label: "Check the deadline and the fee waiver",
      lines: ["campus", "waiver"],
      proof: "You checked the 15 January 2027 deadline and the fee waiver she qualifies for.",
    },
  ],
  why: "A deadline you know about is a deadline you can beat.",
  takeaway: "Open your application tonight and read the status line on every piece.",
  share: { headline: "Nothing missing", detail: "Checked an application checklist" },
  yours:
    "On your own application, read the detail under every 'done', check each campus's date, and don't stop until the status says submitted.",
};

/* Mother Forward, session 6: three job posts ------------------------------ */

const MOTHER_FORWARD_JOBS: ReadSetting = {
  id: "mother-forward-job-posts",
  title: "Read It: three job posts",
  intro:
    "Three made-up job posts, written like real ones. Circle what you've practised in this course. Mark what to ask about, and what you haven't done yet.",
  how: "Tap a line in a post. Then say: practised, ask, or not yet.",
  docTitle: "Three IT support job posts",
  docSubtitle: "Sample only. Made-up employers.",
  reasons: [
    { id: "right", label: "I've practised this" },
    { id: "ask", label: "Ask before you count on it" },
    { id: "not-yet", label: "Not practised yet" },
  ],
  sections: [
    {
      id: "p1",
      heading: "IT Support Technician · Harbor Family Clinics",
      lines: [
        {
          id: "p1-ticket",
          text: "Log, update and close help desk tickets.",
          about: "What you'd do every day.",
          answer: "right",
          why: "You wrote a four-part ticket in this course. That's this job.",
        },
        {
          id: "p1-mfa",
          text: "Help staff set up two-step sign-in.",
          about: "What you'd do every day.",
          answer: "right",
          why: "You turned on two-step sign-in, for you and a family member.",
        },
        {
          id: "p1-remote",
          text: "Hybrid: some remote days",
          about: "Where you'd work.",
          answer: "ask",
          why: "Some support jobs telework; others are on site. Ask how many days, before you plan child care around it.",
          hint: "Could this change your child care plan?",
        },
        {
          id: "p1-cert",
          text: "Tech+ certification preferred",
          about: "What they'd like you to have.",
          answer: "not-yet",
          why: "Tech+ is the first exam on this path. This course touched all six areas, but you haven't taken it yet.",
        },
      ],
    },
    {
      id: "p2",
      heading: "Help Desk Associate · Northgate Logistics",
      lines: [
        {
          id: "p2-ip",
          text: "Find a device's IP address and test its connection.",
          about: "What you'd do every day.",
          answer: "right",
          why: "You found an IP address and used ping. You've done it.",
        },
        {
          id: "p2-backup",
          text: "Check that nightly backups ran.",
          about: "What you'd do every day.",
          answer: "right",
          why: "You checked your phone backup ran and what it saved.",
        },
        {
          id: "p2-hours",
          text: "Rotating shifts, some nights and weekends",
          about: "When you'd work.",
          answer: "ask",
          why: "Ask which nights and how often before you count on it. It decides your child care.",
          hint: "Could this change your child care plan?",
        },
      ],
    },
    {
      id: "p3",
      heading: "Desktop Support · Westlake Unified Office",
      lines: [
        {
          id: "p3-phish",
          text: "Spot and report phishing emails.",
          about: "What you'd do every day.",
          answer: "right",
          why: "You sorted an inbox and named each fake's tell.",
        },
        {
          id: "p3-image",
          text: "Set up new laptops with company deployment tools.",
          about: "What you'd do every day.",
          answer: "not-yet",
          why: "This course didn't cover it. Write it on your study list.",
        },
        {
          id: "p3-travel",
          text: "On site, with travel between four offices",
          about: "Where you'd work.",
          answer: "ask",
          why: "Ask how far, and whether a car is needed, before you count on it.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "practised",
      label: "Circle what you've practised",
      lines: ["p1-ticket", "p1-mfa", "p2-ip", "p2-backup", "p3-phish"],
      proof: "You circled tickets, two-step sign-in, IP and ping, backups and phishing: five lines you've practised.",
    },
    {
      id: "ask",
      label: "Find what to ask before you count on it",
      lines: ["p1-remote", "p2-hours", "p3-travel"],
      proof: "You marked remote days, night shifts and travel as questions to ask first.",
    },
    {
      id: "not-yet",
      label: "Find what you haven't practised yet",
      lines: ["p1-cert", "p3-image"],
      proof: "You named Tech+ and laptop setup as your next things to learn.",
    },
  ],
  why: "You've practised more of these jobs than you think.",
  takeaway: "Pick the day and time of your next step: a First Ticket start or a Tech+ study night.",
  share: { headline: "I've done this", detail: "Read three IT job posts" },
  yours:
    "Print one real job post. Circle every line you've practised, mark what to ask, and write the one thing you'll learn next.",
};

/* Know Your Numbers, session 1: a week of home blood pressure readings --- */

const HEALTH_NOTE = "Education only. Ask your doctor what your numbers mean for you.";

const KNOW_YOUR_NUMBERS_BP: ReadSetting = {
  id: "know-your-numbers-bp",
  title: "Read It: a week of blood pressure",
  intro:
    "Ray Coleman checked his blood pressure at home for a week. The readings are made up. One was taken wrong, and one more doesn't count. Then find his category.",
  how: "Tap a reading. Say if it was taken right or doesn't count. Then name the category.",
  docTitle: "Home blood pressure log: Ray Coleman",
  docSubtitle: `Sample only. Made-up readings. ${HEALTH_NOTE}`,
  reasons: [
    { id: "right", label: "Taken right" },
    { id: "skip", label: "Doesn't count" },
    { id: "normal", label: "Normal" },
    { id: "elevated", label: "Elevated" },
    { id: "stage1", label: "Stage 1" },
    { id: "stage2", label: "Stage 2" },
  ],
  sections: [
    {
      id: "week",
      heading: "This week, 7 a.m., upper-arm cuff",
      lines: [
        {
          id: "mon",
          text: "Mon: 134/84, then 132/82",
          detail: "Sat 5 min, feet flat, arm on table",
          about: "Two readings, a minute or two apart.",
          answer: "right",
          why: "Sat still first, two readings, same time of day. Taken right.",
        },
        {
          id: "tue",
          text: "Tue: 136/86, then 134/84",
          detail: "Sat 5 min, feet flat, arm on table",
          about: "Two readings, a minute or two apart.",
          answer: "right",
          why: "Same steps, same time. Taken right.",
        },
        {
          id: "wed",
          text: "Wed: 152/94",
          detail: "Right after the stairs, coffee in hand",
          about: "One reading.",
          answer: "skip",
          why: "No exercise or coffee for 30 minutes before, then sit 5 minutes. This one was taken wrong, so leave it out.",
          hint: "Read the note under the numbers.",
        },
        {
          id: "thu",
          text: "Thu: 133/83, then 132/84",
          detail: "Sat 5 min, feet flat, arm on table",
          about: "Two readings, a minute or two apart.",
          answer: "right",
          why: "Taken right.",
        },
        {
          id: "sat",
          text: "Sat: 118/76",
          detail: "From a smartwatch",
          about: "One reading, from a different device.",
          answer: "skip",
          why: "Smartwatches aren't reliable enough for blood pressure yet. Leave it out.",
          hint: "What took this reading?",
        },
      ],
    },
    {
      id: "result",
      heading: "What it means",
      lines: [
        {
          id: "category",
          text: "Ray's category, from the readings that count",
          detail: "132 to 136 on top, 82 to 86 on the bottom",
          about: "Four categories: normal, elevated, stage 1, stage 2.",
          answer: "stage1",
          why: `Stage 1 is 130 to 139 on top or 80 to 89 on the bottom. ${HEALTH_NOTE}`,
          hint: "Use only the readings taken right.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "wrong",
      label: "Find the reading taken wrong",
      lines: ["wed"],
      proof: "You left out 152/94, taken right after the stairs with a coffee.",
    },
    {
      id: "watch",
      label: "Find the other reading that doesn't count",
      lines: ["sat"],
      proof: "You left out the smartwatch's 118/76.",
    },
    {
      id: "category",
      label: "Name the category from the readings that count",
      lines: ["mon", "tue", "thu", "category"],
      proof: "You used only the readings taken right, 132 to 136 over 82 to 86, and named stage 1.",
    },
  ],
  why: "A reading is only as good as how it's taken.",
  takeaway: "Check your blood pressure once more this week, the right way, at the same time of day.",
  share: { headline: "Read it right", detail: "Sorted a week of blood pressure readings" },
  yours:
    "At home: no coffee or exercise for 30 minutes, sit 5 minutes, feet flat, arm on a table, two readings. Take your log to your visit. Ask your doctor what your numbers mean for you.",
};

/* Know Your Numbers, session 2: a lab report with an A1C ------------------ */

const KNOW_YOUR_NUMBERS_LAB: ReadSetting = {
  id: "know-your-numbers-lab",
  title: "Read It: a lab report",
  intro:
    "Patricia Owens got her blood test back. The results are made up. Find the A1C, see which range it's in, and choose the questions for her visit.",
  how: "Tap a line to see what it is. Then say what it tells you.",
  docTitle: "Lab report: Patricia Owens",
  docSubtitle: `Sample only. Made-up results. ${HEALTH_NOTE}`,
  reasons: [
    RIGHT,
    { id: "normal", label: "Normal range" },
    { id: "pre", label: "Prediabetes range" },
    { id: "diabetes", label: "Diabetes range" },
    { id: "untrue", label: "Doesn't match the ranges" },
    { id: "ask", label: "Ask your doctor" },
  ],
  sections: [
    {
      id: "report",
      heading: "Eastgate Community Clinic lab",
      lines: [
        {
          id: "patient",
          text: "Patient: Patricia Owens · Collected 1 December 2026",
          about: "Whose test, and when.",
          answer: "right",
          why: "Check it's your name and the right date before you read anything else.",
        },
        {
          id: "a1c",
          text: "Hemoglobin A1C: 6.1 %",
          detail: "Flag: H",
          about: "A1C is your average blood sugar over the last 2 to 3 months.",
          answer: "pre",
          why: `5.7 to 6.4 is the prediabetes range, and 6.1 is in it. ${HEALTH_NOTE}`,
          hint: "Under 5.7 is normal; 5.7 to 6.4 is prediabetes; 6.5 or higher is diabetes.",
        },
        {
          id: "range",
          text: "Reference range: below 5.7 %",
          about: "The range the lab calls normal.",
          answer: "normal",
          why: "This is the normal range. The H flag means the result is above it.",
        },
      ],
    },
    {
      id: "notes",
      heading: "Patricia's notes",
      lines: [
        {
          id: "sister",
          text: "My sister says 6.1 is fine because it's under 7.",
          about: "Something someone told her.",
          answer: "untrue",
          why: "The ranges say otherwise: 6.1 is in the prediabetes range, not the normal one.",
          hint: "Check 6.1 against the three ranges.",
        },
        {
          id: "q1",
          text: "What does 6.1 mean for me, and what do I do first?",
          about: "A question for the visit.",
          answer: "ask",
          why: "A strong first question. Only your doctor can say what it means for you.",
        },
        {
          id: "q2",
          text: "Can I join the Diabetes Prevention Program?",
          about: "A question for the visit.",
          answer: "ask",
          why: "A blood test in the prediabetes range in the past year is one way to qualify. Ask your doctor or your plan.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "a1c",
      label: "Find the A1C and its range",
      lines: ["a1c"],
      proof: "You found an A1C of 6.1 and placed it in the prediabetes range, 5.7 to 6.4.",
    },
    {
      id: "range",
      label: "Find the normal range, and check what the sister said",
      lines: ["range", "sister"],
      proof: "You found the normal range, below 5.7, and saw 'fine because it's under 7' doesn't match it.",
    },
    {
      id: "ask",
      label: "Choose the questions to ask",
      lines: ["q1", "q2"],
      proof: "You took two questions to the visit: what 6.1 means for her, and the prevention program.",
    },
  ],
  why: "Prediabetes often has no symptoms. The number is how you find out.",
  takeaway: "Call your clinic or plan this week and ask for an A1C test.",
  share: { headline: "Found the number", detail: "Read a lab report" },
  yours:
    "On your own report, find the A1C and the range, and write your top question. Ask your doctor what your numbers mean for you.",
};

/* Know Your Numbers, session 5: a prescription label ---------------------- */

const KNOW_YOUR_NUMBERS_LABEL: ReadSetting = {
  id: "know-your-numbers-label",
  title: "Read It: a medicine label",
  intro:
    "A made-up California prescription label for a made-up medicine. Four things must be grouped together, in big type, on at least half the label. Find them, and the one direction that's easy to miss.",
  how: "Tap a line to see what it is. Then say which part of the label it is.",
  docTitle: "Valley Pharmacy · (555) 014-2290",
  docSubtitle: `Sample only. Made-up medicine and label. ${HEALTH_NOTE}`,
  reasons: [
    { id: "right", label: "Other label detail" },
    { id: "name", label: "Your name" },
    { id: "drug", label: "Drug and strength" },
    { id: "how", label: "How to take it" },
    { id: "for", label: "What it's for" },
    { id: "miss", label: "Easy to miss" },
  ],
  sections: [
    {
      id: "top",
      heading: "The four big-type items",
      lines: [
        {
          id: "name",
          text: "James Carter",
          about: "Who the medicine is for.",
          answer: "name",
          why: "Your name. Check it's yours every time.",
        },
        {
          id: "drug",
          text: "Norvalix 10 mg tablets",
          about: "The medicine and how strong each tablet is.",
          answer: "drug",
          why: "The drug and its strength. Norvalix is made up for this lab.",
        },
        {
          id: "how",
          text: "Take 1 tablet by mouth once a day.",
          about: "How much, how, and how often.",
          answer: "how",
          why: "How to take it.",
        },
        {
          id: "for",
          text: "For blood pressure",
          about: "Why you take it. It prints only if the prescriber wrote it down.",
          answer: "for",
          why: "What it's for. Ask your prescriber to write this on every prescription.",
        },
      ],
    },
    {
      id: "bottom",
      heading: "Bottom half, small type",
      lines: [
        {
          id: "rx",
          text: "Rx 4471029 · Dr. A. Patel · Filled 2 December 2026",
          about: "The prescription number, the prescriber and the date.",
          answer: "right",
          why: "Useful when you call for a refill.",
        },
        {
          id: "refills",
          text: "Qty 30 · Refills: 2",
          about: "How many tablets, and how many refills are left.",
          answer: "right",
          why: "Thirty days, two refills left.",
        },
        {
          id: "food",
          text: "Sticker on the side: Take with food.",
          about: "An extra direction, printed away from the big type.",
          answer: "miss",
          why: "An extra direction, off to the side in small print. Read the whole label, not just the top. Not sure what it means? Ask the pharmacist.",
          hint: "Turn the bottle. Is there anything printed off to the side?",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "who-what",
      label: "Find whose medicine it is, and the drug and strength",
      lines: ["name", "drug"],
      proof: "You found James Carter's name and Norvalix 10 mg.",
    },
    {
      id: "how-why",
      label: "Find how to take it, and what it's for",
      lines: ["how", "for"],
      proof: "You found 'once a day' and 'for blood pressure'.",
    },
    {
      id: "miss",
      label: "Find the direction that's easy to miss",
      lines: ["food"],
      proof: "You found 'take with food' on a side sticker.",
    },
  ],
  why: "Two white pills, both twice a day. Know which is which.",
  takeaway: "Write each medicine you take and what it's for. Ask about any you can't name.",
  share: { headline: "Read the label", detail: "Found the four things on a medicine label" },
  yours:
    "For each of your own medicines, find the four things and any sticker on the side. Don't know what one is for? That's your question for the pharmacist. You can ask for an interpreter.",
};

/* Know Your Numbers, session 6: a food label ------------------------------ */

const KNOW_YOUR_NUMBERS_FOOD: ReadSetting = {
  id: "know-your-numbers-food",
  title: "Read It: a food label",
  intro:
    "A made-up can of soup. Marcus wants to keep sodium under 2,300 mg a day. Find the sodium, the line that changes the math, and check his note.",
  how: "Tap a line to see what it is. Then say what it tells you.",
  docTitle: "Nutrition Facts: Hearty Chicken Noodle Soup",
  docSubtitle: `Sample only. Made-up product. ${HEALTH_NOTE}`,
  reasons: [
    { id: "right", label: "Not the sodium" },
    { id: "salt", label: "The sodium" },
    { id: "servings", label: "Changes the math" },
    { id: "untrue", label: "Doesn't add up" },
  ],
  sections: [
    {
      id: "label",
      heading: "Nutrition Facts",
      lines: [
        {
          id: "servings",
          text: "2 servings per container",
          about: "How many servings are in the whole can.",
          answer: "servings",
          why: "Every number below is for one serving. Eat the whole can and you double them.",
          hint: "Everything below is per serving. How many are in the can?",
        },
        {
          id: "size",
          text: "Serving size: 1 cup",
          about: "How much one serving is.",
          answer: "right",
          why: "One cup. The can holds two.",
        },
        {
          id: "calories",
          text: "Calories: 110",
          about: "Energy in one serving.",
          answer: "right",
          why: "Per serving. Not the sodium.",
        },
        {
          id: "sodium",
          text: "Sodium: 890 mg",
          about: "Sodium: the number to watch when you cut back on salt.",
          answer: "salt",
          why: "That's the sodium: 890 mg in one cup.",
          hint: "On the label, look for sodium, not salt.",
        },
        {
          id: "carbs",
          text: "Total carbohydrate: 15 g",
          about: "Carbs in one serving.",
          answer: "right",
          why: "Not the sodium.",
        },
      ],
    },
    {
      id: "note",
      heading: "Marcus's note",
      lines: [
        {
          id: "note",
          text: "One can is 890 mg, so I'm way under 2,300 for the day.",
          about: "What Marcus worked out.",
          answer: "untrue",
          fix: "One can is 1,780 mg: most of a 2,300 mg day.",
          why: "890 mg is one cup. The can is two, so 1,780 mg, most of a 2,300 mg day in one lunch.",
          hint: "How many servings did Marcus eat?",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "salt",
      label: "Find the sodium",
      lines: ["sodium"],
      proof: "You found sodium, 890 mg per cup.",
    },
    {
      id: "servings",
      label: "Find the line that changes the math",
      lines: ["servings"],
      proof: "You saw the can holds 2 servings, so every number doubles.",
    },
    {
      id: "note",
      label: "Check Marcus's math",
      lines: ["note"],
      proof: "You fixed Marcus's note: one can is 1,780 mg, not 890.",
    },
  ],
  why: "Sodium hides in plain sight. The label shows where.",
  takeaway: "Check the sodium and the servings on one can or box at home tonight.",
  share: { headline: "Found the sodium", detail: "Read a food label" },
  yours:
    "On your own food, find sodium and servings per container, then multiply. Sodium under 2,300 mg a day, working toward 1,500, is the guideline. Ask your doctor what's right for you.",
};

/* Fresh Start, session 2: a made-up rap sheet ----------------------------- */

const FRESH_START_RECORD: ReadSetting = {
  id: "fresh-start-record",
  title: "Read It: a rap sheet",
  intro:
    "A made-up state record for a made-up person, Darnell Price. Read it the way the course says: Is it me? Is each case right? What shows as cleared?",
  how: "Tap a line to see what it is. Then say what you see.",
  docTitle: "State criminal record: Darnell Price",
  docSubtitle: "Sample only. Made up. Record Review copy.",
  reasons: [
    RIGHT,
    { id: "cleared", label: "Shows as cleared" },
    { id: "no-outcome", label: "Arrest with no outcome" },
    { id: "not-me", label: "Not me" },
  ],
  sections: [
    {
      id: "id",
      heading: "Who",
      lines: [
        {
          id: "name",
          text: "Darnell Price · also listed as: Darnel Pryce",
          about: "Your name, and other spellings on file.",
          answer: "right",
          why: "Both are Darnell. A misspelling alone isn't someone else's record.",
        },
      ],
    },
    {
      id: "c1",
      heading: "Case 1",
      lines: [
        {
          id: "c1-arrest",
          text: "Arrest: 12 March 2014 · Eastvale Police · petty theft",
          about: "An arrest: when, by whom, and the charge.",
          answer: "right",
          why: "It happened. An arrest line stays; what matters is the outcome under it.",
        },
        {
          id: "c1-court",
          text: "Court: convicted, misdemeanor, probation 1 year · Relief granted, 2023",
          about: "What the court decided, and any relief since.",
          answer: "cleared",
          why: "'Relief granted' means automatic relief. It isn't a dismissal, and police and some others still see it.",
        },
      ],
    },
    {
      id: "c2",
      heading: "Case 2",
      lines: [
        {
          id: "c2-arrest",
          text: "Arrest: 8 June 2017 · Eastvale Police · possession",
          about: "An arrest: when, by whom, and the charge.",
          answer: "right",
          why: "It happened. Read the outcome under it.",
        },
        {
          id: "c2-court",
          text: "Court: dismissed · Relief granted, 2024",
          about: "What the court decided, and any relief since.",
          answer: "cleared",
          why: "Dismissed, and marked relief granted. The state doesn't tell you; you check.",
        },
      ],
    },
    {
      id: "c3",
      heading: "Case 3",
      lines: [
        {
          id: "c3-arrest",
          text: "Arrest: 22 September 2019 · Harbor County Sheriff · burglary",
          about: "An arrest: when, by whom, and the charge.",
          answer: "right",
          why: "Darnell remembers this arrest. The problem is under it.",
        },
        {
          id: "c3-court",
          text: "Court: (no outcome on file)",
          about: "What the court decided.",
          answer: "no-outcome",
          why: "An arrest with no outcome can block relief. The record comes with a claim form to dispute it, and a clinic can help.",
          hint: "Every arrest should have an outcome under it. Which one doesn't?",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "no-outcome",
      label: "Find the arrest with no outcome",
      lines: ["c3-court"],
      proof: "You found the September 2019 arrest with no outcome on file.",
    },
    {
      id: "cleared",
      label: "Find what shows as cleared",
      lines: ["c1-court", "c2-court"],
      proof: "You found two cases marked relief granted, in 2023 and 2024.",
    },
    {
      id: "clean",
      label: "Check it's you, and call every case right the first time",
      lines: ["name", "c1-arrest", "c2-arrest", "c3-arrest", "c3-court"],
      proof: "You checked the name and every arrest, and called each one right the first time.",
    },
  ],
  why: "An employer may read a version of your story. Read it first.",
  takeaway: "Find your nearest Live Scan site, or fill out the fee waiver for your record.",
  share: { headline: "Read my record", detail: "Checked a rap sheet line by line" },
  yours:
    "When your record comes, ask three things: Is it me? Is each case right? What shows as cleared? An error goes on the claim form that comes with it. A clinic can help.",
};

/* Trades: a work order for an air conditioner "not cooling" -------------- */

const TRADES_WORK_ORDER: ReadSetting = {
  id: "trades-work-order",
  title: "Read It: a work order",
  intro:
    "Your first call of the day: a made-up work order. The customer says the air conditioner isn't cooling. Another tech came out last month. Read it before you knock.",
  how: "Tap a line to see what it is. Then say what it tells you.",
  docTitle: "Work order: AC not cooling",
  docSubtitle: "Sample only. Bright Air Heating & Cooling. Made-up customer.",
  reasons: [
    { id: "right", label: "Just noted" },
    { id: "need", label: "What she really needs" },
    { id: "missed", label: "What the last tech missed" },
  ],
  sections: [
    {
      id: "call",
      heading: "The call",
      lines: [
        {
          id: "customer",
          text: "Customer: Linda Alvarez · two-story house",
          about: "Who and where.",
          answer: "right",
          why: "Two stories. Keep that in mind.",
        },
        {
          id: "complaint",
          text: "Complaint: 'AC isn't cooling.'",
          about: "What the customer said on the phone.",
          answer: "right",
          why: "The start of the story, not the whole thing. Listen and ask.",
        },
        {
          id: "upstairs",
          text: "Customer adds: 'Downstairs is fine. The kids' rooms upstairs are hot by 4.'",
          about: "What she told the office when asked more.",
          answer: "need",
          why: "She doesn't need a whole new system. She needs the upstairs rooms cool.",
          hint: "Where in the house is it actually hot?",
        },
        {
          id: "attic",
          text: "Customer adds: 'It started after the attic was redone in October.'",
          about: "When the problem started.",
          answer: "missed",
          why: "The last tech never looked in the attic. Work in the attic is where to start looking.",
          hint: "What changed right before it started?",
        },
      ],
    },
    {
      id: "last",
      heading: "Last visit, 28 October",
      lines: [
        {
          id: "last-visit",
          text: "Added refrigerant. Air at the unit is cold. Closed.",
          about: "What the last tech did.",
          answer: "right",
          why: "It tells you what was done. Cold at the unit and hot upstairs points you past the unit.",
        },
        {
          id: "cert",
          text: "Refrigerant work by: tech with EPA Section 608 certification",
          about: "Who can handle refrigerant.",
          answer: "right",
          why: "Anyone who services equipment that could leak refrigerant needs EPA 608 certification. This was done right.",
        },
        {
          id: "thermostat",
          text: "Thermostat set to 72 · reads 79 upstairs",
          about: "What the house is asking for, and what it's getting.",
          answer: "right",
          why: "Seven degrees off, upstairs. It backs up what Linda said.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "need",
      label: "Find what the customer really needs",
      lines: ["upstairs"],
      proof: "You saw she needs the upstairs rooms cool, not a new system.",
    },
    {
      id: "missed",
      label: "Find the detail the last tech missed",
      lines: ["attic"],
      proof: "You caught the attic redo in October, right before the problem began.",
    },
    {
      id: "clean",
      label: "Read every line of the work order right the first time",
      lines: ["customer", "complaint", "upstairs", "attic", "last-visit", "cert", "thermostat"],
      proof: "You read the whole work order and called every line right the first time.",
    },
  ],
  why: "The fix starts with reading the ticket, not grabbing tools.",
  takeaway: "Pick your trade, and write the program, its start date and the tool list's cost.",
  share: { headline: "Read the ticket", detail: "Found what the last tech missed" },
  yours:
    "On any job, read the whole order first: what they said, what they really need, and what changed right before it started.",
};

/* Use It, Check It, session 2: three AI answers --------------------------- */

const USE_IT_AI_ANSWERS: ReadSetting = {
  id: "use-it-ai-answers",
  title: "Read It: three AI answers",
  intro:
    "Three made-up answers from an AI tool: a work email, a week's plan, and a fact question. Each one sounds sure. Check each line against what was asked, or a second source.",
  how: "Tap a line in an answer. Then say if it's right, or what's wrong.",
  docTitle: "Three answers from an AI tool",
  docSubtitle: "Sample only. What was asked is the first line of each answer.",
  reasons: [
    RIGHT,
    { id: "mismatch", label: "Doesn't match what I asked" },
    { id: "untrue", label: "Not true" },
    { id: "math", label: "Doesn't add up" },
  ],
  sections: [
    {
      id: "email",
      heading: "Answer 1: a work email",
      lines: [
        {
          id: "e0",
          text: "You asked: an email to Ms. Grant to swap my Friday, 18 December shift with Luis. Luis said yes.",
          about: "What you asked for. Check the answer against it.",
          answer: "right",
          why: "This is what you asked. Every line below gets checked against it.",
        },
        {
          id: "e1",
          text: "Dear Ms. Grant, could I swap my Thursday, 17 December shift with Luis?",
          about: "The ask.",
          answer: "mismatch",
          fix: "Dear Ms. Grant, could I swap my Friday, 18 December shift with Luis?",
          why: "You asked about Friday the 18th. The AI wrote Thursday the 17th. AI tools often get dates wrong.",
          hint: "Check the day and date against what was asked.",
        },
        {
          id: "e2",
          text: "Luis has agreed to cover it.",
          about: "A detail.",
          answer: "right",
          why: "True: you said Luis said yes.",
        },
      ],
    },
    {
      id: "week",
      heading: "Answer 2: a week's plan",
      lines: [
        {
          id: "w0",
          text: "You asked: plan my week. Work Monday to Wednesday, 9 to 5. Class Thursday, 6 to 9 p.m.",
          about: "What you asked for. Check the answer against it.",
          answer: "right",
          why: "This is what you asked. Every line below gets checked against it.",
        },
        {
          id: "w1",
          text: "Thursday: class, 6 to 8 p.m.",
          about: "One day of the plan.",
          answer: "mismatch",
          fix: "Thursday: class, 6 to 9 p.m.",
          why: "Class runs to 9, not 8. Plan around the wrong time and you're late for what comes after.",
        },
        {
          id: "w2",
          text: "Work hours this week: 30",
          about: "A total.",
          answer: "math",
          fix: "Work hours this week: 24",
          why: "Three days of 9 to 5 is 8 hours times 3: 24, not 30.",
          hint: "Count the hours yourself.",
        },
      ],
    },
    {
      id: "fact",
      heading: "Answer 3: a fact question",
      lines: [
        {
          id: "f0",
          text: "You asked: what's the minimum wage where I work, in the City of Los Angeles?",
          about: "What you asked. A fact answer gets checked against a second source.",
          answer: "right",
          why: "This is what you asked. Check each claim below against a second source.",
        },
        {
          id: "f1",
          text: "The minimum wage is set by where you work, not where you live.",
          about: "A claim.",
          answer: "right",
          why: "True. That's the rule.",
        },
        {
          id: "f2",
          text: "In Los Angeles it's $16.90 an hour.",
          about: "A claim.",
          answer: "untrue",
          fix: "In the City of Los Angeles it's $18.42 an hour, from July 2026.",
          why: "$16.90 is the state minimum for 2026. The City of LA is $18.42. Check a second source, like the city's own page.",
          hint: "Is that the state's number or the city's?",
        },
        {
          id: "f3",
          text: "Teens can be paid less than adults.",
          about: "A claim.",
          answer: "untrue",
          fix: "Teens get the same minimum as adults.",
          why: "Not true in California: teens get the same minimum as adults.",
        },
      ],
    },
  ],
  tasks: [
    {
      id: "email",
      label: "Fix the email before it goes",
      lines: ["e1", "e2"],
      proof: "You fixed Thursday the 17th to Friday the 18th, and kept the true line about Luis.",
    },
    {
      id: "week",
      label: "Check the week's plan against what you asked",
      lines: ["w1", "w2"],
      proof: "You fixed class to 6 to 9 p.m. and the work hours from 30 to 24.",
    },
    {
      id: "fact",
      label: "Check each claim in the fact answer",
      lines: ["f1", "f2", "f3"],
      proof: "You kept the true rule, fixed $16.90 to $18.42, and caught that teens get the same minimum.",
    },
  ],
  why: "AI sounds sure even when it's wrong. You're the one who checks.",
  takeaway: "Use AI for one real task this week, and check every claim before it counts.",
  share: { headline: "Checked the AI", detail: "Found the mistakes in three AI answers" },
  yours:
    "For your own task: find each claim, check it against what you asked or a second source, and fix it. Never type private numbers, health details or passwords into the tool.",
};

export const SETTINGS: Record<string, ReadSetting> = {
  [CREDIT_REPORT.id]: CREDIT_REPORT,
  [CREDIT_REPORT_FULL.id]: CREDIT_REPORT_FULL,
  [AI_LETTERS.id]: AI_LETTERS,
  [FIRST_PAYCHECK_STUB.id]: FIRST_PAYCHECK_STUB,
  [BEFORE_YOU_SIGN_LEASE.id]: BEFORE_YOU_SIGN_LEASE,
  [BEFORE_YOU_SIGN_ROOM.id]: BEFORE_YOU_SIGN_ROOM,
  [CREDIT_COMEBACK_ANSWERS.id]: CREDIT_COMEBACK_ANSWERS,
  [KEYS_FLYER.id]: KEYS_FLYER,
  [BUILT_TO_LAST_BENEFICIARY.id]: BUILT_TO_LAST_BENEFICIARY,
  [BUILT_TO_LAST_STATEMENT.id]: BUILT_TO_LAST_STATEMENT,
  [BUILT_TO_LAST_WILL.id]: BUILT_TO_LAST_WILL,
  [OWN_IT_PERMITS.id]: OWN_IT_PERMITS,
  [OWN_IT_PROFIT.id]: OWN_IT_PROFIT,
  [IN_YOUR_CORNER_PORTAL.id]: IN_YOUR_CORNER_PORTAL,
  [IN_YOUR_CORNER_SCORES.id]: IN_YOUR_CORNER_SCORES,
  [LAUNCH_YEAR_CHECKLIST.id]: LAUNCH_YEAR_CHECKLIST,
  [MOTHER_FORWARD_JOBS.id]: MOTHER_FORWARD_JOBS,
  [KNOW_YOUR_NUMBERS_BP.id]: KNOW_YOUR_NUMBERS_BP,
  [KNOW_YOUR_NUMBERS_LAB.id]: KNOW_YOUR_NUMBERS_LAB,
  [KNOW_YOUR_NUMBERS_LABEL.id]: KNOW_YOUR_NUMBERS_LABEL,
  [KNOW_YOUR_NUMBERS_FOOD.id]: KNOW_YOUR_NUMBERS_FOOD,
  [FRESH_START_RECORD.id]: FRESH_START_RECORD,
  [TRADES_WORK_ORDER.id]: TRADES_WORK_ORDER,
  [USE_IT_AI_ANSWERS.id]: USE_IT_AI_ANSWERS,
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
