// "Real or Not": a stack of made-up cards (texts, calls written out, ads,
// letters, posts, offers) to sort into real or not. For each card the learner
// checks the clues they choose (who's behind it, where it sends you, the
// pressure in it), then sorts it. "Not real" needs the tell, picked from the
// setting's short list. Some real cards sound urgent; some fakes are calm and
// polished. Each setting ends with one more decision: what to do instead, or
// where to report it, taken from the course text.
//
// Everything here is invented: people, companies, schools, apps, numbers.
// Addresses end in ".example", an ending that can never be a real site, and
// phone numbers use the 555 exchange. Real public agencies and report sites
// (ReportFraud.ftc.gov, the FAFSA, LA County's lines) are named only where the
// course text names them.

export type CardKind =
  | "text"
  | "email"
  | "call"
  | "voicemail"
  | "dm"
  | "post"
  | "ad"
  | "letter"
  | "popup"
  | "app"
  | "jobpost"
  | "game";

export interface Tell {
  id: string;
  /** Short, for a button. */
  label: string;
}

export interface ScriptLine {
  who: string;
  says: string;
}

export interface Card {
  id: string;
  kind: CardKind;
  /** Where it showed up, in words: "Text message", "Phone call, written out". */
  where: string;
  /** The name it shows. */
  from: string;
  time?: string;
  subject?: string;
  /** Paragraphs of a written card. */
  body?: string[];
  /** A call or voicemail, written out line by line. */
  script?: ScriptLine[];
  /** "Who's behind it?": what checking shows (the real number, address or page). Its note is shown once sorted. */
  who: { shows: string; note: string };
  /** A link, button or number it wants you to use, and where it really goes. */
  link?: { text: string; prefix?: string; goesTo: string; note: string };
  /** Words that push you to act fast. A clue, never the answer: real cards can rush you and fakes can be calm. */
  pressure: string[];
  /** Shown once sorted, where the pressure points the wrong way. */
  pressureNote?: string;
  real: boolean;
  /** For a card that isn't real: every tell on the setting's list that gives it away. */
  tells: string[];
  /** Why it's real or not, in one or two short sentences. Also the "why" of a wrong sort. */
  why: string;
  safeMove: string;
  /** "Show me" once the checks are done: where to look, without the answer. */
  hint: string;
}

export interface ReportOption {
  id: string;
  label: string;
  right: boolean;
  /** Why, in one sentence. */
  why: string;
}

export interface RealSetting {
  id: string;
  title: string;
  /** The made-up situation, shown before the first card. Under 40 words. */
  intro: string;
  how: string;
  /** Kid settings get plainer button words. */
  audience: "kid" | "teen" | "adult";
  tells: Tell[];
  cards: Card[];
  /** The three checklist items' words. The pair is a real card that rushes you and a calm, polished fake. */
  tasks: {
    checked: string;
    pair: { label: string; cards: [string, string]; proof: string };
    clean: string;
  };
  /** The last decision, after every card is sorted: what to do instead, or where to report. */
  report: { question: string; options: ReportOption[]; proof: string };
  /** Where to turn, from the course text. Shown when the checklist is done. */
  turnTo: { title: string; lines: string[] };
  why: string;
  takeaway: string;
  share: { headline: string; detail: string };
}

/* ----------------------------------------------------------------------------
 * Get Hired (Careers), session 3: the shared job-scam setting. Six cards,
 * three tells [CA33, CA34], report at ReportFraud.ftc.gov [CA34]. Mother
 * Forward session 4 ("Sort the inbox") and the courses that point to Get
 * Hired use this one.
 * ------------------------------------------------------------------------- */

const JOB_TELLS: Tell[] = [
  { id: "pay-to-start", label: "Pay to start" },
  { id: "check-back", label: "Deposit a check, send money back" },
  { id: "pay-for-earnings", label: "Pay to get your earnings" },
];

const JOB_CARDS: Card[] = [
  {
    id: "chat-app",
    kind: "text",
    where: "Text message",
    from: "+1 (555) 013-4470",
    time: "9:14",
    body: [
      "Hi, this is Dana from Lakeview Staffing. We saw your resume. Remote data entry, $45 an hour, no interview needed.",
      "Add our hiring manager on Chatterly to start today: @lakeview_hiring. You'll buy your work laptop from our vendor for $120. We pay you back in your first check.",
    ],
    who: {
      shows: "+1 (555) 013-4470, a number you don't know",
      note: "You never gave this number to a Lakeview Staffing. Anyone can type any company name into a text.",
    },
    link: {
      text: "@lakeview_hiring on Chatterly",
      goesTo: "a chat account made 2 days ago, with no company page",
      note: "A two-day-old chat account isn't a company. Moving you to a chat app keeps the talk where nobody can check it.",
    },
    pressure: ["no interview needed", "start today"],
    real: false,
    tells: ["pay-to-start"],
    why: "You'd pay $120 before you earn a cent. A real employer never asks you to pay to get a job.",
    safeMove: "Don't add the account and don't pay. Look the company up yourself and call its main number.",
    hint: "Read what you'd have to buy, and when.",
  },
  {
    id: "check",
    kind: "email",
    where: "Email",
    from: "Northgate Home Supply HR",
    time: "Yesterday",
    subject: "Your home office check is in the mail",
    body: [
      "Welcome to the team. We mailed you a check for $2,400 for your home office gear.",
      "Deposit it today. Keep $400 for your first week. Send the other $2,000 to our equipment vendor by payment app, so your laptop ships on time.",
    ],
    who: {
      shows: "hr.northgate.supply@freemail.example, a free email account",
      note: "A free email account, not a company address. Anyone can make one in a minute.",
    },
    pressure: ["Deposit it today", "ships on time"],
    real: false,
    tells: ["check-back"],
    why: "The check bounces days later, and the $2,000 you sent was your own money. A real employer never has you send part of a check back.",
    safeMove: "Don't deposit it and don't send anything. Report it at ReportFraud.ftc.gov.",
    hint: "Follow the money: what happens to the $2,000?",
  },
  {
    id: "task-app",
    kind: "app",
    where: "App notification",
    from: "TaskStar Rewards",
    time: "8:30",
    body: [
      "Great work today. You rated 40 products and earned $186.50.",
      "Your next set is a Gold set, with double pay. Add $50 to your account to open it. Your earnings are paid out when the set is done.",
    ],
    who: {
      shows: "TaskStar, an app a 'recruiter' told you to download. No company name or address.",
      note: "A recruiter you met online sent you to this app. There's no company behind it you can look up.",
    },
    link: {
      text: "Add $50",
      goesTo: "a crypto wallet, not a bank or an employer",
      note: "The 'earnings' are only a number on the screen. The money you add goes to the scammer.",
    },
    pressure: [],
    pressureNote: "Nothing here rushes you. It's calm and friendly, and it's still a scam. Look at what it asks for.",
    real: false,
    tells: ["pay-for-earnings"],
    why: "The earnings are only a number on a screen. Paying to get them out is the tell.",
    safeMove: "Don't add money. Stop using the app, and report it at ReportFraud.ftc.gov.",
    hint: "What does it want before you see your pay?",
  },
  {
    id: "training-fee",
    kind: "post",
    where: "Post on Pixl",
    from: "CareerFast Academy",
    time: "Mon",
    body: [
      "Hiring now: 20 warehouse jobs at $24 an hour.",
      "Pay $300 for our 2-day training and the job is yours, we promise. Only 5 seats left this week.",
    ],
    who: {
      shows: "@careerfast_academy, a page made last month, with no address",
      note: "A new page with no address. It isn't any warehouse that's hiring.",
    },
    link: {
      text: "Pay $300 here",
      goesTo: "pay.careerfast-academy.example, a payment page",
      note: "A payment page for the 'academy', not any employer's site.",
    },
    pressure: ["Only 5 seats left", "this week"],
    real: false,
    tells: ["pay-to-start"],
    why: "A job you have to pay for isn't a job. A real employer never asks you to pay to get hired.",
    safeMove:
      "Don't pay. Some licences do cost money, like a guard card: you pay the state and a licensed school, never an employer promising a job.",
    hint: "Who gets paid first here, you or them?",
  },
  {
    id: "real-post",
    kind: "jobpost",
    where: "Job post on the clinic's own site",
    from: "Brightline Community Clinic",
    time: "Tue",
    subject: "Front desk associate",
    body: [
      "Pay: $21.50 to $24.00 an hour. Full time, days.",
      "Apply on this page. If we pick you, we'll call to set up an interview at our clinic on 5th Street. Apply by Friday.",
    ],
    who: {
      shows: "brightlineclinic.example, the clinic's own site, which you found yourself",
      note: "You went to the clinic's own site yourself. That's a good sign, but check what it asks for too.",
    },
    link: {
      text: "Apply now",
      goesTo: "https://brightlineclinic.example/careers/apply",
      note: "The clinic's own site. The application asks about you, not your bank account.",
    },
    pressure: ["Apply by Friday"],
    pressureNote: "It has a deadline, and it's real. Real posts close. What matters is what it asks for: an application, no money.",
    real: true,
    tells: [],
    why: "A real post: a pay range, an interview at its office, and no money asked.",
    safeMove: "Apply. Write down the date you did, and the name of the clinic.",
    hint: "Does it list pay? Does it ask you for money?",
  },
  {
    id: "real-call",
    kind: "call",
    where: "Phone call, written out",
    from: "Brightline Community Clinic",
    time: "10:05",
    script: [
      { who: "Caller", says: "Hi, this is Ms. Okafor from Brightline Clinic. You interviewed with us last week for the front desk." },
      { who: "Caller", says: "We'd like to offer you the job. Can you start Monday at 8? Bring your ID papers on your first day, and we'll do your hiring forms in person." },
      { who: "Caller", says: "Any questions, call the front desk at the number on our website." },
    ],
    who: {
      shows: "(555) 010-2280, the number on the clinic's website",
      note: "It matches the number on the clinic's site, for a job you really applied to.",
    },
    pressure: ["start Monday at 8"],
    pressureNote: "It's fast, and it's real. ID papers on your first day, in person, at the job, is normal. Money is never part of it.",
    real: true,
    tells: [],
    why: "A call back from a job you applied to. It wants ID papers in person on your first day, and no money.",
    safeMove: "Say yes if you want it. If you're unsure, call back on the number on the clinic's website.",
    hint: "Did you apply here? Does it ask for money, or papers in person?",
  },
];

const GET_HIRED: RealSetting = {
  id: "get-hired-job-scams",
  title: "Real or Not: job scams",
  intro:
    "Six made-up job messages. Some are real. Some are scams dressed up as jobs. In 2025, 1 in 3 people who lost money to a job or business scam said it started on social media.",
  how: "Open a card. Check who's behind it or where it sends you. Then sort it, and name the tell.",
  audience: "adult",
  tells: JOB_TELLS,
  cards: JOB_CARDS,
  tasks: {
    checked: "Catch a job scam after checking who's behind it, and name the tell",
    pair: {
      label: "Keep the clinic's quick call, and catch the calm task app",
      cards: ["real-call", "task-app"],
      proof:
        "You kept the clinic's call as real, even though it said \"start Monday at 8\", and caught the calm TaskStar app asking $50 to pay out your earnings.",
    },
    clean: "Sort all six right the first time, then say where to report",
  },
  report: {
    question: "Where do you report a job scam?",
    options: [
      { id: "ftc", label: "ReportFraud.ftc.gov", right: true, why: "Right. Report it at ReportFraud.ftc.gov, and don't send money or deposit the check." },
      { id: "reply", label: "Reply and tell them no", right: false, why: "Replying keeps you talking to the scammer. Report it at ReportFraud.ftc.gov instead." },
      { id: "chat", label: "The hiring manager on the chat app", right: false, why: "That's the scammer. Report it at ReportFraud.ftc.gov instead." },
    ],
    proof: "You said where to report it: ReportFraud.ftc.gov.",
  },
  turnTo: {
    title: "The three tells, and where to report",
    lines: [
      "You're asked to pay to start, to deposit a check and send money back, or to pay to get your earnings.",
      "Don't send money. Don't deposit the check.",
      "Report it at ReportFraud.ftc.gov.",
    ],
  },
  why: "A fake job can cost you money before your first shift.",
  takeaway: "Before you pay anything for a job, stop. Report fee-first offers at ReportFraud.ftc.gov.",
  share: { headline: "Spotted every job scam", detail: "Sorted six job offers and named each tell" },
};

/* ----------------------------------------------------------------------------
 * Hang Up, Look Up (Quick wins), session 2: the elder setting. A Medicare
 * call, a toll text, a "bank fraud department" call, a pop-up, a grandchild's
 * voice message [QA20-QA24], plus two real ones that sound urgent.
 * ------------------------------------------------------------------------- */

const HANG_UP: RealSetting = {
  id: "hang-up-look-up-elder",
  title: "Real or Not: calls, texts and pop-ups",
  intro:
    "Seven made-up calls, texts and pop-ups. Some real ones sound urgent too. Watch for four tells: their link or number, a payment only scammers ask for, \"move your money\", or family in trouble from an unknown number.",
  how: "Open one. Check who's behind it or where it sends you. Then sort it, and name the tell.",
  audience: "adult",
  tells: [
    { id: "their-number", label: "Use their link or number" },
    { id: "pay-way", label: "Pay with a gift card, crypto, wire or cash" },
    { id: "move-money", label: "Move your money to keep it safe" },
    { id: "family-voice", label: "Family emergency, unknown number" },
  ],
  cards: [
    {
      id: "medicare",
      kind: "call",
      where: "Phone call, written out",
      from: "Medicare Benefits Office",
      time: "9:02",
      script: [
        { who: "Caller", says: "Hello, this is the Medicare benefits office. Your new card is ready, but your benefits stop Friday unless you pay the $35 card fee." },
        { who: "Caller", says: "Buy a gift card at any store and read me the numbers. Stay on the line, and we'll help you." },
      ],
      who: {
        shows: "(555) 019-3302, a number you don't know",
        note: "Caller ID can show any name. The number isn't one you know.",
      },
      pressure: ["benefits stop Friday", "Stay on the line"],
      real: false,
      tells: ["pay-way"],
      why: "It pretends to be someone you trust and wants a gift card. Only scammers ask you to pay with gift cards.",
      safeMove: "Hang up. Call the number on your own card or a statement, never one a caller gives you.",
      hint: "Listen for how they want to be paid.",
    },
    {
      id: "toll",
      kind: "text",
      where: "Text message",
      from: "+1 (555) 017-3308",
      time: "10:15",
      body: ["Tri-County Tolls: you owe $6.99 in unpaid tolls. Pay today to avoid a $50 late fee."],
      who: {
        shows: "+1 (555) 017-3308, not in your contacts",
        note: "A number you don't know, with a small bill you weren't expecting.",
      },
      link: {
        text: "tricounty-tolls-pay.example",
        goesTo: "http://tricounty-tolls-pay.example/bill?ref=88213",
        note: "A site made to look official. It wants your card number to 'pay' the $6.99.",
      },
      pressure: ["Pay today", "$50 late fee"],
      real: false,
      tells: ["their-number"],
      why: "It wants you to tap its link and pay there. Don't tap: forward toll texts to 7726.",
      safeMove: "Don't tap. Forward the text to 7726, then delete it.",
      hint: "Where does it want you to go to pay?",
    },
    {
      id: "bank-call",
      kind: "call",
      where: "Phone call, written out",
      from: "Wrenfield Bank Fraud Dept.",
      time: "11:40",
      script: [
        { who: "Caller", says: "This is the fraud department at Wrenfield Bank. Someone is taking money from your savings right now." },
        { who: "Caller", says: "To keep it safe, move it to a new protected account today. I'll give you the number. Don't tell the teller why. They may be part of it." },
      ],
      who: {
        shows: "Caller ID says \"Wrenfield Bank\", from (555) 014-7700",
        note: "Caller ID can be faked to show a bank's name.",
      },
      pressure: ["right now", "today", "Don't tell the teller"],
      real: false,
      tells: ["move-money", "their-number"],
      why: "No real bank tells you to move your money to keep it safe.",
      safeMove: "Hang up. Call the number on the back of your card.",
      hint: "What does the caller want you to do with your savings?",
    },
    {
      id: "popup",
      kind: "popup",
      where: "Pop-up on your computer",
      from: "PC Security Center",
      time: "2:20",
      subject: "WARNING: your computer is infected",
      body: ["Your files and bank details are at risk. Do not turn off your computer. Call support now."],
      who: {
        shows: "A web page you were reading, not your computer's own security program",
        note: "It's a web page dressed up as a warning. It popped up while you read the news.",
      },
      link: {
        text: "Call support: (555) 016-0199",
        prefix: "Whose number",
        goesTo: "a number printed on a web page, not one you looked up",
        note: "Real pop-ups never ask you to call.",
      },
      pressure: ["at risk", "Do not turn off", "Call support now"],
      real: false,
      tells: ["their-number"],
      why: "Real pop-ups never ask you to call. The number goes to the scammer.",
      safeMove: "Don't call. Close the page, and ask someone you trust to check the computer.",
      hint: "What does the pop-up want you to do?",
    },
    {
      id: "grandchild",
      kind: "voicemail",
      where: "Voicemail, written out",
      from: "Unknown number",
      time: "3:05",
      script: [
        { who: "Voice", says: "Grandma, it's me. I'm in trouble. There was a crash and they're holding me. Please don't tell Mom." },
        { who: "Voice", says: "A lawyer will call you. He needs $3,000 in cash for my bail. Please hurry." },
      ],
      who: {
        shows: "(555) 012-8841, not your grandson's number",
        note: "The voice sounds like him, but voices can be copied from a short clip.",
      },
      pressure: ["Please hurry", "don't tell Mom"],
      real: false,
      tells: ["family-voice", "pay-way"],
      why: "Voices can be copied from a short clip. Call him back on the number you already have, or ask for your family's code word.",
      safeMove: "Hang up. Call your grandson, or his parents, on a number you already have.",
      hint: "Whose number is it really from?",
    },
    {
      id: "bank-text",
      kind: "text",
      where: "Text message",
      from: "Wrenfield Bank",
      time: "8:10",
      body: [
        "Wrenfield Bank: did you use your card ending 4471 for $212.60 at Hartley Hardware? Reply YES or NO. Your card is on hold until you answer. We will never ask for your PIN.",
      ],
      who: {
        shows: "Short code 55514, the number your bank alerts always come from",
        note: "The usual number. Numbers can be faked, so what makes it safe is this: no link, and it asks only yes or no.",
      },
      pressure: ["on hold until you answer"],
      pressureNote: "It's urgent, and it's real. Real fraud alerts move fast. It asks for a yes or a no, and nothing a thief could use.",
      real: true,
      tells: [],
      why: "A real fraud alert. It's urgent, but it has no link and asks only yes or no.",
      safeMove: "Reply YES or NO. If you're not sure, call the number on the back of your card.",
      hint: "Is there a link? What does it ask you for?",
    },
    {
      id: "pharmacy",
      kind: "voicemail",
      where: "Voicemail, written out",
      from: "Oakview Pharmacy",
      time: "Yesterday",
      script: [
        { who: "Voice", says: "This is Oakview Pharmacy with a message for Ruth. Your refill is ready. We hold it for 7 days, so please pick it up by Friday." },
        { who: "Voice", says: "Questions? Call us at the number on your pill bottle." },
      ],
      who: {
        shows: "(555) 010-6630, the number on your pill bottle",
        note: "It matches the number on your bottle, and it's a refill you use.",
      },
      pressure: ["pick it up by Friday"],
      pressureNote: "It has a deadline, and it's real. It asks for nothing but a pickup.",
      real: true,
      tells: [],
      why: "A real reminder. It has a deadline, but it asks for no money and no numbers.",
      safeMove: "Pick it up. Any doubt, call the number on your bottle.",
      hint: "What does it ask you to do? Whose number is it?",
    },
  ],
  tasks: {
    checked: "Catch a scam after checking who's behind it, and name the tell",
    pair: {
      label: "Keep the bank's urgent text, and catch the fake bank call",
      cards: ["bank-text", "bank-call"],
      proof:
        "You kept the bank's text as real, even though it said \"on hold until you answer\", and caught the \"fraud department\" call telling you to move your savings.",
    },
    clean: "Sort all seven right the first time, then say where to report",
  },
  report: {
    question: "It was a scam. Where do you report it?",
    options: [
      { id: "ftc", label: "ReportFraud.ftc.gov", right: true, why: "Right. Report at ReportFraud.ftc.gov, or ReporteFraude.ftc.gov in Spanish." },
      { id: "their-number", label: "Call back the number they gave", right: false, why: "That number goes to the scammer. Report at ReportFraud.ftc.gov instead." },
      { id: "nobody", label: "Keep it to myself", right: false, why: "Reporting helps, and nobody will ask if you were fooled. Report at ReportFraud.ftc.gov." },
    ],
    proof: "You said where to report it: ReportFraud.ftc.gov.",
  },
  turnTo: {
    title: "Where to turn",
    lines: [
      "Call your bank on the number on your card.",
      "Report at ReportFraud.ftc.gov (Spanish: ReporteFraude.ftc.gov), or 1-877-382-4357.",
      "Toll texts: forward to 7726.",
      "Elder Fraud Hotline: 1-833-372-8311, weekdays, in English or Spanish.",
    ],
  },
  why: "Know the tell before a call or text costs you.",
  takeaway: "Save ReportFraud.ftc.gov and 7726 in your phone tonight.",
  share: { headline: "Hung up on every scam", detail: "Sorted seven calls, texts and pop-ups" },
};

/* ----------------------------------------------------------------------------
 * Money Forward (Money), session 5: debt relief and "flip your money" offers,
 * next to real help (a credit union small-dollar loan [M16], a card company's
 * hardship plan).
 * ------------------------------------------------------------------------- */

const MONEY_FORWARD: RealSetting = {
  id: "money-forward-debt-relief",
  title: "Real or Not: fast money offers",
  intro: "Five made-up offers for someone short on money this month. Three are scams. Two are real help. Find the tell in each.",
  how: "Open a card. Check who's behind it or where it sends you. Then sort it, and name the tell.",
  audience: "adult",
  tells: [
    { id: "fee-first", label: "A fee before any help" },
    { id: "money-for-money", label: "Send money to get more back" },
    { id: "pay-way", label: "Pay by gift card or payment app" },
  ],
  cards: [
    {
      id: "debt-erase",
      kind: "ad",
      where: "Ad on Pixl",
      from: "DebtZero Solutions",
      time: "Sponsored",
      subject: "Wipe out your card debt",
      body: ["Thousands of happy clients. Our team works out your card debt for you, start to finish.", "Pay a $499 enrollment fee and we handle the rest."],
      who: {
        shows: "@debtzero_solutions, a page with no address and no phone number",
        note: "No address, no phone, nothing you can check.",
      },
      link: {
        text: "Enroll now",
        goesTo: "pay.debtzero-now.example, a card payment page",
        note: "It goes straight to a payment page for the $499.",
      },
      pressure: [],
      pressureNote: "Calm, smiling and polished, and still a scam. What gives it away is what it wants first.",
      real: false,
      tells: ["fee-first"],
      why: "It wants $499 before it does a thing for you.",
      safeMove: "Don't pay. Call your card company yourself and ask about a hardship plan.",
      hint: "What do you pay, and when?",
    },
    {
      id: "flip",
      kind: "dm",
      where: "DM on Pixl",
      from: "Keisha Money Moves",
      time: "9:41",
      body: ["Send me $100 on PennyPass and I'll flip it into $1,000 by Friday. 12 people flipped today. Spots close tonight."],
      who: {
        shows: "@keisha.moneymoves.2026, an account made this week",
        note: "A brand-new account. Anyone can post screenshots of money.",
      },
      pressure: ["by Friday", "Spots close tonight"],
      real: false,
      tells: ["money-for-money", "pay-way"],
      why: "Money doesn't grow tenfold in a week. The $100 you send on a payment app is gone.",
      safeMove: "Don't send anything. Block and report the account in the app.",
      hint: "What do you have to send first?",
    },
    {
      id: "loan-fee",
      kind: "text",
      where: "Text message",
      from: "+1 (555) 018-2240",
      time: "8:55",
      body: ["Approved: $1,500 loan, no credit check. Pay a $90 processing fee with a gift card to get your money today."],
      who: {
        shows: "+1 (555) 018-2240, not in your contacts",
        note: "You never applied for a loan from this number.",
      },
      pressure: ["Approved", "today"],
      real: false,
      tells: ["fee-first", "pay-way"],
      why: "A loan that wants a fee by gift card first isn't a loan. Only scammers ask for gift cards.",
      safeMove: "Don't pay. Delete it. For a real small loan, ask a credit union.",
      hint: "How does it want the fee paid?",
    },
    {
      id: "cu-loan",
      kind: "ad",
      where: "Flyer at the credit union",
      from: "Eastgate Credit Union",
      subject: "Small loans for members",
      body: ["Loans of $200 to $1,000 for members. Rate capped at 28 percent a year. No rollovers.", "Apply at any branch. Not a member? Ask how to join."],
      who: {
        shows: "Eastgate Credit Union, with the branch address and phone on the flyer",
        note: "A credit union with a branch you can walk into.",
      },
      pressure: [],
      real: true,
      tells: [],
      why: "A real credit union loan, capped at 28 percent a year with no rollovers. You apply at the branch.",
      safeMove: "Write its name and what it takes to join in your emergency plan.",
      hint: "Who's behind it, and what does it ask you to pay up front?",
    },
    {
      id: "hardship",
      kind: "letter",
      where: "Letter in the mail",
      from: "Harbor Card",
      time: "Mon",
      subject: "Your payment is 10 days late",
      body: ["Your payment on card ending 2207 is 10 days late. Call us by 15 March to avoid a late fee.", "Having a hard time? Ask about our hardship plan. Call the number on the back of your card."],
      who: {
        shows: "Harbor Card, with your card's last four digits and the address on your statements",
        note: "It matches your statements, and it sends you to the number on your own card.",
      },
      pressure: ["10 days late", "by 15 March"],
      pressureNote: "It's urgent, and it's real. It sends you to your own card's number, not one it made up.",
      real: true,
      tells: [],
      why: "A real letter from your card company. It's urgent, but it sends you to the number on your own card.",
      safeMove: "Call the number on the back of your card and ask about the hardship plan.",
      hint: "Which number does it want you to call?",
    },
  ],
  tasks: {
    checked: "Catch a scam after checking who's behind it, and name the tell",
    pair: {
      label: "Keep the card company's urgent letter, and catch the polished debt ad",
      cards: ["hardship", "debt-erase"],
      proof:
        "You kept Harbor Card's letter as real, even though it said \"10 days late\", and caught DebtZero's calm ad asking $499 up front.",
    },
    clean: "Sort all five right the first time, then say where to report",
  },
  report: {
    question: "An offer wants a fee first. What do you do?",
    options: [
      { id: "ftc", label: "Don't pay, and report it at ReportFraud.ftc.gov", right: true, why: "Right. No fee, and report it at ReportFraud.ftc.gov." },
      { id: "small", label: "Pay a little to see if it's real", right: false, why: "Any fee you send is gone. Don't pay: report it at ReportFraud.ftc.gov." },
      { id: "card", label: "Send my card number so they can check", right: false, why: "That hands them your card. Don't send it: report it at ReportFraud.ftc.gov." },
    ],
    proof: "You chose not to pay and to report it at ReportFraud.ftc.gov.",
  },
  turnTo: {
    title: "Where to turn",
    lines: [
      "Don't pay a fee up front, and don't send money to get money.",
      "Report it at ReportFraud.ftc.gov.",
      "Need $300 fast? Ask a credit union about a small-dollar loan, before the emergency.",
    ],
  },
  why: "When money is tight, the fastest fix is often a scam.",
  takeaway: "Write your nearest credit union's name in your emergency plan before you need it.",
  share: { headline: "Caught every fast-money scam", detail: "Sorted five offers and named each tell" },
};

/* ----------------------------------------------------------------------------
 * Keys (Money), session 5: "We buy houses" cards, refinance pitches and a
 * real servicer letter. The red flags are the course's [CK33]; help from a
 * HUD-approved counselor [CK18]; LA County's property alert [CK40].
 * ------------------------------------------------------------------------- */

const KEYS: RealSetting = {
  id: "keys-we-buy-houses",
  title: "Real or Not: offers on your house",
  intro: "Five made-up cards, calls and letters for a new homeowner. Some want your house. Some are real. Find the tell in each.",
  how: "Open one. Check who's behind it or where it sends you. Then sort it, and name the tell.",
  audience: "adult",
  tells: [
    { id: "fee-first", label: "Up-front fee for mortgage help" },
    { id: "sign-title", label: "Sign your title over" },
    { id: "dont-call", label: "Don't call your lender or a counselor" },
  ],
  cards: [
    {
      id: "we-buy",
      kind: "ad",
      where: "Postcard in the mail",
      from: "Rapid Home Partners",
      subject: "WE BUY HOUSES. CASH IN 7 DAYS.",
      body: ["Behind on payments? Sign your house over to us. Rent it back and buy it later. No banks, no stress."],
      who: {
        shows: "Rapid Home Partners, a cell phone number and no licence number",
        note: "No licence number and no office, only a cell phone.",
      },
      pressure: ["CASH IN 7 DAYS", "Behind on payments"],
      real: false,
      tells: ["sign-title"],
      why: "Signing your title over means the house isn't yours anymore. \"Rent it back and buy later\" is a red flag.",
      safeMove: "Don't sign. Call your lender and a HUD-approved housing counselor.",
      hint: "What does it want you to sign?",
    },
    {
      id: "refi-call",
      kind: "call",
      where: "Phone call, written out",
      from: "Home Relief Partners",
      time: "6:10",
      script: [
        { who: "Caller", says: "This is Mark with Home Relief Partners. I can cut your payment by $400 a month." },
        { who: "Caller", says: "There's a $1,500 fee up front to open your file. And don't call your lender, they'll only slow it down." },
      ],
      who: {
        shows: "(555) 015-9921, a number you don't know",
        note: "Nobody you asked for help. He called you.",
      },
      pressure: ["up front", "don't call your lender"],
      real: false,
      tells: ["fee-first", "dont-call"],
      why: "A fee up front for mortgage help, and a push to keep your lender out of it. Both are red flags.",
      safeMove: "Hang up. Call your lender on the number on your statement.",
      hint: "What does he want first, and who does he say not to call?",
    },
    {
      id: "relief-letter",
      kind: "letter",
      where: "Letter in the mail",
      from: "Homeowner Relief Center",
      time: "Wed",
      subject: "You may qualify for a lower payment",
      body: [
        "Our team works with lenders every day to lower monthly payments. We'll speak with your lender for you.",
        "To keep your file moving, please stop calling your lender. Talking to a counselor now can slow your case.",
      ],
      who: {
        shows: "Homeowner Relief Center, a private company. The fine print says it isn't a government office.",
        note: "A name that sounds official, from a private company.",
      },
      pressure: [],
      pressureNote: "Calm, kind and official-looking, and still a scam. Look at who it tells you not to call.",
      real: false,
      tells: ["dont-call"],
      why: "Real help never tells you to stop talking to your lender or a counselor.",
      safeMove: "Call your lender, and book a HUD-approved housing counselor.",
      hint: "Who does it want you to stop talking to?",
    },
    {
      id: "servicer",
      kind: "letter",
      where: "Letter in the mail",
      from: "Pinecrest Loan Servicing",
      time: "Mon",
      subject: "Your monthly payment is changing",
      body: [
        "Loan ending 6012. Your property tax went up, so your escrow payment goes from $410 to $455, starting 1 March.",
        "Questions? Call the number on your monthly statement.",
      ],
      who: {
        shows: "Pinecrest Loan Servicing, the same name, address and loan number as your statement",
        note: "It matches your statement, and it sends you to the number on it.",
      },
      pressure: ["starting 1 March"],
      pressureNote: "A deadline, and it's real. It asks for no fee and sends you to your own statement's number.",
      real: true,
      tells: [],
      why: "Your real servicer, with your loan number, sending you to the number on your statement. No fee.",
      safeMove: "Check it against your statement, and call that number with questions.",
      hint: "Does it match your statement? Which number does it give?",
    },
    {
      id: "recorder",
      kind: "letter",
      where: "Notice in the mail",
      from: "LA County property alert",
      time: "Thu",
      subject: "A document was recorded on your home",
      body: [
        "Deed of trust, recorded 12 January. You get this copy because you signed up for the county's property alert.",
        "Didn't sign this? Questions: (800) 593-8222.",
      ],
      who: {
        shows: "LA County's Homeowner Notification Program, which you signed up for",
        note: "A copy the county mails because you signed up. It matches the loan you just signed.",
      },
      pressure: [],
      real: true,
      tells: [],
      why: "A real copy from the county's property alert. It asks for nothing, and it helps you catch a deed you never signed.",
      safeMove: "Check it matches what you signed. If it doesn't, call (800) 593-8222.",
      hint: "Did you sign up for this? What does it ask you for?",
    },
  ],
  tasks: {
    checked: "Catch a scam after checking who's behind it, and name the tell",
    pair: {
      label: "Keep the servicer's payment letter, and catch the calm relief letter",
      cards: ["servicer", "relief-letter"],
      proof:
        "You kept Pinecrest's letter as real, even though it said \"starting 1 March\", and caught the calm relief letter telling you to stop calling your lender.",
    },
    clean: "Sort all five right the first time, then say who to call",
  },
  report: {
    question: "Someone offers to save your house. Who do you call?",
    options: [
      { id: "hud", label: "A HUD-approved housing counselor", right: true, why: "Right. A HUD-approved counselor works for you, not the lender: (800) 569-4287." },
      { id: "theirs", label: "The number on their card", right: false, why: "That's the person making the offer. Call a HUD-approved counselor: (800) 569-4287." },
      { id: "fast", label: "Nobody. Sign fast before it's gone", right: false, why: "Rushing is what they want. Call a HUD-approved counselor first: (800) 569-4287." },
    ],
    proof: "You said who to call: a HUD-approved housing counselor.",
  },
  turnTo: {
    title: "Where to turn",
    lines: [
      "Call your lender on the number on your statement.",
      "A HUD-approved housing counselor, free or low-cost: (800) 569-4287.",
      "LA County's property alert mails you copies of what's recorded on your home. Questions: (800) 593-8222.",
      "In foreclosure and signed to sell to an investor? You can cancel within five business days.",
    ],
  },
  why: "Owning a home makes you a target. Know the offers that take it.",
  takeaway: "Tell one homeowner in your family the red flags and the county property alert.",
  share: { headline: "Kept the keys", detail: "Sorted five offers on a house and named each tell" },
};

/* ----------------------------------------------------------------------------
 * Built to Last (Money), session 6, "Guard It": a "can't lose" crypto
 * return, a "safe account" caller, an online friend's stock tip and a real
 * plan letter [WB12, QA18]. Report lines [WB11, WB13].
 * ------------------------------------------------------------------------- */

const BUILT_TO_LAST: RealSetting = {
  id: "built-to-last-guard-it",
  title: "Real or Not: your savings",
  intro: "Five made-up messages and calls about your savings. Some scams feel friendly. Some real ones sound urgent. Find the tell in each.",
  how: "Open one. Check who's behind it or where it sends you. Then sort it, and name the tell.",
  audience: "adult",
  tells: [
    { id: "cant-lose", label: "Promises it can't lose" },
    { id: "safe-account", label: "Move money to a \"safe account\"" },
    { id: "online-friend", label: "New online friend with a tip" },
  ],
  cards: [
    {
      id: "crypto",
      kind: "post",
      where: "Post on Pixl",
      from: "CoinRise Club",
      time: "Sponsored",
      body: ["Members made 30 percent a week this year. It can't lose. Join today, spots are limited."],
      who: {
        shows: "@coinrise_club, a page made last month",
        note: "A new page, with only its own word for the returns.",
      },
      link: {
        text: "Join CoinRise",
        goesTo: "coinrise-club.example/app, a crypto app you've never heard of",
        note: "An app with no company behind it you can check.",
      },
      pressure: ["Join today", "spots are limited"],
      real: false,
      tells: ["cant-lose"],
      why: "Nothing real can't lose. A promise like that is the tell.",
      safeMove: "Don't join or send money. Report the post in the app.",
      hint: "What does it promise about your money?",
    },
    {
      id: "safe-account",
      kind: "call",
      where: "Phone call, written out",
      from: "Wrenfield Bank Security",
      time: "10:30",
      script: [
        { who: "Caller", says: "This is Officer Grant with the bank's security team. Your savings are at risk." },
        { who: "Caller", says: "Move them to a safe account today, and I'll stay on the line with you. Don't tell anyone at your branch." },
      ],
      who: {
        shows: "Caller ID says \"Wrenfield Bank\", from (555) 014-7701",
        note: "Caller ID can be faked to show a bank's name.",
      },
      pressure: ["at risk", "today", "Don't tell anyone"],
      real: false,
      tells: ["safe-account"],
      why: "No real bank tells you to move your money to keep it safe.",
      safeMove: "Hang up. Call the number on the back of your card.",
      hint: "What does he want you to do with your savings?",
    },
    {
      id: "stock-tip",
      kind: "dm",
      where: "DM on Pixl",
      from: "Robert Hale",
      time: "8:15",
      body: [
        "Good morning, my friend. I enjoyed our talk about tomatoes. My uncle works at a fund. There's a small company about to double. Buy through this app, and keep it between us.",
      ],
      who: {
        shows: "@robert.hale.garden, met in a gardening group 3 weeks ago",
        note: "A friend you've never met in person, who turned the talk to money.",
      },
      link: {
        text: "TradeNest app",
        goesTo: "tradenest-invest.example, an app he picked for you",
        note: "His app, not an account you opened yourself.",
      },
      pressure: ["keep it between us"],
      pressureNote: "Warm, patient and calm. That's how these work: weeks of friendship, then a tip.",
      real: false,
      tells: ["online-friend"],
      why: "A new friend online who turns to money and a secret tip. Investment scams often start just like this.",
      safeMove: "Don't buy. Stop replying, and tell someone you trust.",
      hint: "Who is he, and how long have you known him?",
    },
    {
      id: "plan-letter",
      kind: "letter",
      where: "Letter in the mail",
      from: "Cedarline Retirement Plan",
      time: "Tue",
      subject: "Action needed: address change",
      body: [
        "We got a request to change the mailing address on your account ending 3390.",
        "If you didn't make this change, call us within 10 days at the number on your statement. We will never ask for your password.",
      ],
      who: {
        shows: "Cedarline Retirement Plan, the same address and account number as your statement",
        note: "It matches your statement, and it sends you to the number on it.",
      },
      pressure: ["Action needed", "within 10 days"],
      pressureNote: "It's urgent, and it's real. It sends you to your own statement's number and asks for nothing.",
      real: true,
      tells: [],
      why: "A real letter from your plan. It's urgent, but it sends you to your own statement's number.",
      safeMove: "If you didn't make the change, call the number on your statement.",
      hint: "Which number does it send you to?",
    },
    {
      id: "bank-text",
      kind: "text",
      where: "Text message",
      from: "Wrenfield Bank",
      time: "7:50",
      body: [
        "Wrenfield Bank: did you use your card ending 4471 for $86.20 at Fairway Grocers? Reply YES or NO. We will never ask you to move money.",
      ],
      who: {
        shows: "Short code 55514, the number your bank alerts always come from",
        note: "The usual number. Numbers can be faked, so what makes it safe is this: no link, and only yes or no.",
      },
      pressure: [],
      real: true,
      tells: [],
      why: "A real alert: no link, and it asks only yes or no.",
      safeMove: "Reply YES or NO, or call the number on the back of your card.",
      hint: "Is there a link? What does it ask for?",
    },
  ],
  tasks: {
    checked: "Catch a scam after checking who's behind it, and name the tell",
    pair: {
      label: "Keep the plan's urgent letter, and catch the friendly stock tip",
      cards: ["plan-letter", "stock-tip"],
      proof:
        "You kept Cedarline's letter as real, even though it said \"Action needed\", and caught Robert's friendly stock tip.",
    },
    clean: "Sort all five right the first time, then say who to call",
  },
  report: {
    question: "A caller is after your savings. Who can you call?",
    options: [
      { id: "hotline", label: "Elder Fraud Hotline, 833-372-8311", right: true, why: "Right. It helps people 60 and older, weekdays, in English and Spanish." },
      { id: "caller", label: "The number the caller gave", right: false, why: "That goes to the scammer. Call the Elder Fraud Hotline, 833-372-8311." },
      { id: "friend", label: "The friend who sent the tip", right: false, why: "He may be the scammer. Call the Elder Fraud Hotline, 833-372-8311." },
    ],
    proof: "You said who to call: the Elder Fraud Hotline, 833-372-8311.",
  },
  turnTo: {
    title: "Who to call",
    lines: [
      "LA County Adult Protective Services: 1-877-477-3646, any hour. Anywhere in California: 1-833-401-0832.",
      "Elder Fraud Hotline: 833-372-8311, weekdays, English and Spanish.",
      "In danger now: 911.",
    ],
  },
  why: "A few calm checks keep a lifetime of savings yours.",
  takeaway: "Save the report numbers in your phone tonight.",
  share: { headline: "Guarded the savings", detail: "Sorted five money messages and named each tell" },
};

/* ----------------------------------------------------------------------------
 * Own It (Money), session 6 (Young Founders: session 5): a fake "licence
 * renewal" letter, a directory invoice, an overpayment check and a real city
 * renewal notice, plus a coaching pitch and a real order [WB28].
 * ------------------------------------------------------------------------- */

const OWN_IT: RealSetting = {
  id: "own-it-business",
  title: "Real or Not: business mail",
  intro: "Six made-up letters, bills and messages for a new home bakery. Some scams look official. Some real ones are urgent. Find the tell in each.",
  how: "Open one. Check who's behind it or where it sends you. Then sort it, and name the tell.",
  audience: "adult",
  tells: [
    { id: "fake-gov", label: "Poses as the government" },
    { id: "fake-invoice", label: "Bill for something you never ordered" },
    { id: "overpay", label: "Check for too much, send the rest back" },
    { id: "coaching", label: "Starts cheap, then wants thousands" },
  ],
  cards: [
    {
      id: "licence",
      kind: "letter",
      where: "Letter in the mail",
      from: "Business Licence Compliance Office",
      time: "Mon",
      subject: "FINAL NOTICE: licence renewal",
      body: ["Pay $350 within 10 days or lose your business licence. Pay by wire to the account below."],
      who: {
        shows: "A private company in another state. The fine print says it's not a government agency.",
        note: "An official-sounding name on a private company's letter.",
      },
      pressure: ["FINAL NOTICE", "within 10 days", "lose your business licence"],
      real: false,
      tells: ["fake-gov"],
      why: "A private company posing as the government, and it wants a wire. Never pay by wire, crypto or gift card.",
      safeMove: "Don't pay. Check with your city's business office on a number you look up.",
      hint: "Read the fine print: who sent it?",
    },
    {
      id: "directory",
      kind: "letter",
      where: "Invoice in the mail",
      from: "Business Directory Listings",
      time: "Tue",
      subject: "Invoice 44812: annual listing, $489",
      body: ["Annual listing renewal for Sunrise Home Bakery: $489. Due on receipt. Thank you for your business."],
      who: {
        shows: "Business Directory Listings, a company you've never used",
        note: "You never signed up for a listing with them.",
      },
      pressure: [],
      pressureNote: "Polite, neat and calm, and still a scam. A bill for something you never ordered is the tell.",
      real: false,
      tells: ["fake-invoice"],
      why: "A neat invoice for a listing you never ordered.",
      safeMove: "Don't pay. Check every bill against what you really ordered.",
      hint: "Did you ever order this?",
    },
    {
      id: "overpay",
      kind: "email",
      where: "Email",
      from: "Grace Whitman",
      time: "Wed",
      subject: "Cookie order and payment",
      body: [
        "I'd like $200 of cookies for an event. I mailed a check for $1,200 by mistake.",
        "Please deposit it and wire the extra $1,000 to my event planner today.",
      ],
      who: {
        shows: "grace.whitman.events@freemail.example, a new customer you've never met",
        note: "A stranger, a free email account, and an event you can't check.",
      },
      pressure: ["today"],
      real: false,
      tells: ["overpay"],
      why: "A check for too much, with a request to send the rest back. The check bounces; the wire is your money.",
      safeMove: "Don't deposit it. Say you'll take payment for the real amount only.",
      hint: "What happens to the extra $1,000?",
    },
    {
      id: "coach",
      kind: "ad",
      where: "Ad on Pixl",
      from: "Scale Your Shop Academy",
      time: "Sponsored",
      body: ["Grow your shop 10 times over with our $27 starter course.", "After the course, members join our VIP program for $4,997."],
      who: {
        shows: "@scaleyourshop, a page full of photos of cash, with no address",
        note: "Lots of photos of money, and nothing you can check.",
      },
      link: {
        text: "Start for $27",
        goesTo: "scaleyourshop.example/vip, a checkout page",
        note: "The $27 page leads straight to the $4,997 one.",
      },
      pressure: [],
      real: false,
      tells: ["coaching"],
      why: "It starts at $27, then wants $4,997. That's a common coaching scam.",
      safeMove: "Skip it. Small Business Development Centers and SCORE mentors help for free.",
      hint: "What does it cost after the first step?",
    },
    {
      id: "city",
      kind: "letter",
      where: "Letter in the mail",
      from: "City of Eastvale Business Tax Office",
      time: "Thu",
      subject: "Your business tax certificate renews by the end of February",
      body: ["Renew online at the city's site, or in person at City Hall. A late renewal adds a penalty."],
      who: {
        shows: "City of Eastvale, the same office and address you used to get your certificate",
        note: "The office you used last year, sending you to its own site or City Hall.",
      },
      link: {
        text: "eastvale.example/business-tax",
        goesTo: "https://eastvale.example/business-tax",
        note: "The city's own site.",
      },
      pressure: ["by the end of February", "penalty"],
      pressureNote: "A deadline and a penalty, and it's real. It sends you to the city's own site or City Hall.",
      real: true,
      tells: [],
      why: "A real renewal notice. It's urgent, but it sends you to the city's own site or City Hall.",
      safeMove: "Renew on time, on the city's own site or in person.",
      hint: "Did you use this office before? Where does it send you to pay?",
    },
    {
      id: "order",
      kind: "text",
      where: "Text message",
      from: "Ms. Lee (church)",
      time: "Fri",
      body: ["Hi, it's Ms. Lee from church. Can we order 4 dozen cookies for Sunday? I'll pay when I pick them up."],
      who: {
        shows: "+1 (555) 010-3318, saved in your contacts",
        note: "A customer you know, from her usual number.",
      },
      pressure: ["for Sunday"],
      pressureNote: "Short notice, and it's real. She pays at pickup, for the real amount.",
      real: true,
      tells: [],
      why: "A real order from someone you know. She pays at pickup, the right amount.",
      safeMove: "Say yes if you can bake it in time.",
      hint: "Who is she, and how does she pay?",
    },
  ],
  tasks: {
    checked: "Catch a scam after checking who's behind it, and name the tell",
    pair: {
      label: "Keep the city's urgent notice, and catch the polite invoice",
      cards: ["city", "directory"],
      proof:
        "You kept the city's notice as real, even though it said \"by the end of February\", and caught the polite $489 invoice for a listing you never ordered.",
    },
    clean: "Sort all six right the first time, then say where to report",
  },
  report: {
    question: "Where do you report a business scam?",
    options: [
      { id: "ftc", label: "ReportFraud.ftc.gov", right: true, why: "Right. Report it at ReportFraud.ftc.gov." },
      { id: "invoice", label: "The number on the invoice", right: false, why: "That goes to the people who sent it. Report it at ReportFraud.ftc.gov." },
      { id: "pay", label: "Pay it, then complain", right: false, why: "Money sent by wire is hard to get back. Don't pay: report it at ReportFraud.ftc.gov." },
    ],
    proof: "You said where to report it: ReportFraud.ftc.gov.",
  },
  turnTo: {
    title: "Where to turn",
    lines: [
      "Never pay by wire, crypto or gift card.",
      "Check every bill against what you really ordered.",
      "Report it at ReportFraud.ftc.gov.",
    ],
  },
  why: "New business owners get fake bills that look official.",
  takeaway: "Check every bill against what you ordered before you pay it.",
  share: { headline: "Caught every fake bill", detail: "Sorted six pieces of business mail and named each tell" },
};

/* ----------------------------------------------------------------------------
 * Money Moves (Family and youth), session 4: the teen inbox plus money posts
 * [YF9, YF10]. Report and block; keep the messages; tell a trusted adult
 * [YF31]. Two job cards can be added with `jobCards: true`.
 * ------------------------------------------------------------------------- */

const MONEY_MOVES: RealSetting = {
  id: "money-moves-teen",
  title: "Real or Not: your feed",
  intro:
    "Six made-up messages and money posts from a teen's phone. Some are real. Some are scams or ads in disguise. In 2025, 40 percent of fraud losses reported by people 18 to 29 began on social media.",
  how: "Open one. Check who's behind it or where it sends you. Then sort it, and name the tell.",
  audience: "teen",
  tells: [
    { id: "login-code", label: "Wants your login or a code" },
    { id: "lookalike", label: "Lookalike sender" },
    { id: "money-for-money", label: "Send money to make money" },
    { id: "paid-post", label: "Paid to post it, doesn't say so" },
  ],
  cards: [
    {
      id: "flip",
      kind: "post",
      where: "Post on Pixl",
      from: "Jay Cash King",
      time: "9:41",
      body: ["Turned $50 into $500 by Friday. DM me FLIP and send $50 on PennyPass. Spots close tonight."],
      who: {
        shows: "@cashking.jay, an account made 2 weeks ago",
        note: "A new account. Anyone can post a screenshot of money.",
      },
      pressure: ["by Friday", "Spots close tonight"],
      real: false,
      tells: ["money-for-money"],
      why: "Money doesn't grow tenfold in a week. The $50 you send is gone.",
      safeMove: "Don't send anything. Report and block the account.",
      hint: "What do you have to send first?",
    },
    {
      id: "card-promo",
      kind: "post",
      where: "Post on Pixl",
      from: "Lexi Lifestyle",
      time: "8:20",
      body: ["Honestly the best card for teens. It changed how I save. Tap my link and get yours."],
      who: {
        shows: "@lexi.lifestyle, 210,000 followers, no #ad on the post",
        note: "A big account. Nothing on the post says it's paid.",
      },
      link: {
        text: "Tap my link",
        goesTo: "a card sign-up page with Lexi's code in it. She's paid for every sign-up.",
        note: "Her code means she earns money when you sign up.",
      },
      pressure: [],
      pressureNote: "Friendly and polished, no rush at all. The catch is hidden in the link: she's paid.",
      real: false,
      tells: ["paid-post"],
      why: "She's paid for every sign-up and doesn't say so. Money posts can hide a paid deal.",
      safeMove: "Ask the four questions: are they paid, what do they sell, what if it goes wrong, who checks them?",
      hint: "Where does the link go, and who earns from it?",
    },
    {
      id: "maya-code",
      kind: "dm",
      where: "DM on Pixl",
      from: "Maya Chen",
      time: "8:46",
      body: ["hey sorry to bug you. I put your number in by mistake resetting my password, so my 6-digit code went to you. can you send it when you get a sec? thank you"],
      who: {
        shows: "@mayachen_, your friend's real account",
        note: "It's Maya's real account. Someone took it over to fool her friends.",
      },
      pressure: [],
      pressureNote: "No rush and no threat, and it's still fake. What gives it away is what it asks for.",
      real: false,
      tells: ["login-code"],
      why: "A code sent to your phone opens your account, not hers. Never share a code.",
      safeMove: "Don't send it. Check on Maya another way, like a call.",
      hint: "What is she asking you to send?",
    },
    {
      id: "lookalike",
      kind: "email",
      where: "Email",
      from: "StreamBox Support",
      time: "Yesterday",
      subject: "Your account will be deleted in 2 hours",
      body: ["We noticed unusual activity. Confirm your password in the next 2 hours or your account will be deleted."],
      who: {
        shows: "security@streambox-account-check.example",
        note: "StreamBox's real address ends in @streambox.example. This one is a different site with a similar name.",
      },
      link: {
        text: "Confirm my account",
        goesTo: "https://streambox.example.login-verify.example/login",
        note: "Read the part right before the first single slash: login-verify.example. That's the real site.",
      },
      pressure: ["in 2 hours", "next 2 hours", "deleted"],
      real: false,
      tells: ["lookalike", "login-code"],
      why: "A lookalike sender with a scary deadline, after your password.",
      safeMove: "Don't click. Open the StreamBox app yourself.",
      hint: "Read the sender's address closely.",
    },
    {
      id: "school",
      kind: "email",
      where: "Email",
      from: "Lincoln High School",
      time: "Mon",
      subject: "Weather closure tomorrow",
      body: ["School is closed tomorrow because of the storm. Classes are online. Log in by 9:00 a.m. to be marked present."],
      who: {
        shows: "office@lincolnhigh.example, the address on the school's website",
        note: "The school's address. From lines can be faked, so check the link too.",
      },
      link: {
        text: "School portal",
        goesTo: "https://portal.lincolnhigh.example/classes",
        note: "The school's own site. It doesn't ask for money or codes.",
      },
      pressure: ["by 9:00 a.m."],
      pressureNote: "A deadline, and it's real. The link goes to the school's own site and asks for nothing risky.",
      real: true,
      tells: [],
      why: "A real school notice. The link goes to the school's own site, and it asks for no money or codes.",
      safeMove: "Log in on time. Using your own bookmark for the portal is still a good habit.",
      hint: "Where does the link really go?",
    },
    {
      id: "cu-post",
      kind: "post",
      where: "Post on Pixl",
      from: "Eastgate Credit Union",
      time: "Sun",
      body: ["Teens 13 to 17 can open a savings account with a parent. No monthly fee. Stop by any branch with an ID."],
      who: {
        shows: "@eastgatecu, the credit union's account, linked from its own website",
        note: "The credit union's own account, the one its website links to.",
      },
      pressure: [],
      real: true,
      tells: [],
      why: "A real credit union post. It sends you to a branch with a parent, and asks for nothing online.",
      safeMove: "If you want one, go to a branch with a parent.",
      hint: "Who's behind it? What does it ask you to do?",
    },
  ],
  tasks: {
    checked: "Catch a fake after checking who's behind it, and name the tell",
    pair: {
      label: "Keep the school's urgent email, and catch the polished card post",
      cards: ["school", "card-promo"],
      proof:
        "You kept the school's email as real, even though it said \"by 9:00 a.m.\", and caught Lexi's post as a paid ad that didn't say so.",
    },
    clean: "Sort every card right the first time, then pick your move",
  },
  report: {
    question: "A scam account messages you. What's your move?",
    options: [
      { id: "report", label: "Report and block it, keep the messages, tell a trusted adult", right: true, why: "Right. Report and block in the app, keep the messages, and tell a trusted adult." },
      { id: "test", label: "Send a little to see if it's real", right: false, why: "Money you send a stranger is gone. Report and block instead." },
      { id: "delete", label: "Delete it all and tell no one", right: false, why: "Keep the messages and tell a trusted adult. Then report and block." },
    ],
    proof: "You picked your move: report and block, keep the messages, and tell a trusted adult.",
  },
  turnTo: {
    title: "If something goes wrong online",
    lines: [
      "Report and block the account in the app. Keep the messages.",
      "Tell a trusted adult.",
      "Before you trust a money post: are they paid, what do they sell, what if it goes wrong, who checks them?",
    ],
  },
  why: "Scams find teens online first. Know the tell before you send.",
  takeaway: "Find the Report and Block buttons on the app you use most.",
  share: { headline: "Caught every fake post", detail: "Sorted a teen feed and named each tell" },
};

/* ----------------------------------------------------------------------------
 * Money Sprouts (Family and youth), session 5: the kid setting (ages 8 to
 * 12). In-game offers, a "free" app, a real piggy bank deal. Very short
 * sentences.
 * ------------------------------------------------------------------------- */

const MONEY_SPROUTS: RealSetting = {
  id: "money-sprouts-kid",
  title: "Real or Not: games and apps",
  intro: "Five made-up messages from games and apps. Some are real. Some are tricks. Look close, then sort each one.",
  how: "Open one. Tap \"Who sent it?\" Then pick Real or Not real.",
  audience: "kid",
  tells: [
    { id: "password", label: "Asks for your password" },
    { id: "not-free", label: "Says free, but costs money" },
    { id: "pretend", label: "Pretends to be the game" },
  ],
  cards: [
    {
      id: "gems-chat",
      kind: "game",
      where: "Game chat",
      from: "BlockQuest_Official_Gifts",
      time: "4:10",
      body: ["Free 10,000 gems. Type your username and password here to get them."],
      who: {
        shows: "A player named BlockQuest_Official_Gifts",
        note: "Any player can pick that name. The real game doesn't talk in chat.",
      },
      pressure: [],
      real: false,
      tells: ["password", "pretend"],
      why: "Never type your password for free stuff. That's how accounts get taken.",
      safeMove: "Don't type it. Show a grown-up.",
      hint: "What does it ask you to type?",
    },
    {
      id: "free-app",
      kind: "ad",
      where: "Ad in a game",
      from: "Puzzle Pals",
      subject: "FREE game",
      body: ["Bright puzzles, cute pets. Free to try.", "Ask a grown-up to type in their card. After 3 days, it costs $7.99 every week."],
      who: {
        shows: "Puzzle Pals, an app company",
        note: "A real app, but the small print tells the real price.",
      },
      pressure: [],
      pressureNote: "Cute and calm. No rush. The catch is in the small print.",
      real: false,
      tells: ["not-free"],
      why: "It says free, but it costs $7.99 every week after 3 days.",
      safeMove: "Show a grown-up before anyone types in a card.",
      hint: "Read the small print. What does it cost later?",
    },
    {
      id: "spin",
      kind: "game",
      where: "In the game",
      from: "Lucky Wheel",
      time: "4:30",
      subject: "Free spin. Win a rare pet.",
      body: ["Each spin uses 100 gems. Get 100 gems for $1.99. Only 5 minutes left."],
      who: {
        shows: "The game's spin wheel",
        note: "It's in the game, but the gems cost real money.",
      },
      pressure: ["Only 5 minutes left"],
      real: false,
      tells: ["not-free"],
      why: "The spin says free, but the gems cost real money.",
      safeMove: "Close it. Ask a grown-up before you buy gems.",
      hint: "What do the gems cost?",
    },
    {
      id: "piggy",
      kind: "ad",
      where: "Flyer at school",
      from: "Oak Street Credit Union",
      subject: "Bring your piggy bank",
      body: ["Come this Saturday. We count your coins for free. We help you open a kids savings account. Bring a grown-up."],
      who: {
        shows: "Oak Street Credit Union, the one on your street",
        note: "A credit union you can walk into, with a grown-up.",
      },
      pressure: ["this Saturday"],
      pressureNote: "It has a day, and it's real. It asks for nothing but a visit with a grown-up.",
      real: true,
      tells: [],
      why: "A real offer. You go in person, with a grown-up. It keeps your money safe.",
      safeMove: "Ask a grown-up if you can go.",
      hint: "Who's behind it? Does it ask for a password or money?",
    },
    {
      id: "game-news",
      kind: "game",
      where: "News inside the game",
      from: "BlockQuest",
      time: "Today",
      subject: "New level: Ice Caves",
      body: ["The Ice Caves level is out today. It's free for everyone. Just open the game to play."],
      who: {
        shows: "BlockQuest's own news page, inside the game",
        note: "The game's own news, not a player in chat.",
      },
      pressure: ["out today"],
      real: true,
      tells: [],
      why: "Real game news. It's free, and it asks for nothing.",
      safeMove: "Have fun.",
      hint: "Does it ask for a password or money?",
    },
  ],
  tasks: {
    checked: "Catch a trick after checking who sent it, and name it",
    pair: {
      label: "Keep the piggy bank flyer, and catch the cute \"free\" app",
      cards: ["piggy", "free-app"],
      proof: "You kept the piggy bank flyer as real, even though it said \"this Saturday\", and caught the \"free\" app that costs $7.99 a week.",
    },
    clean: "Sort all five right the first time, then say what you do",
  },
  report: {
    question: "A game asks for a password or money. What do you do?",
    options: [
      { id: "grown-up", label: "Show a grown-up first", right: true, why: "Yes. Show a grown-up before you tap or type." },
      { id: "fast", label: "Tap fast before it's gone", right: false, why: "Tricks want you fast. Stop, and show a grown-up." },
      { id: "chat", label: "Ask a player in the chat", right: false, why: "A player in chat may be the trick. Show a grown-up." },
    ],
    proof: "You said what you do: show a grown-up first.",
  },
  turnTo: {
    title: "What you do",
    lines: ["Never type your password for free stuff.", "\"Free\" coins and gems often cost real money.", "Show a grown-up first."],
  },
  why: "Some free stuff in games costs real money.",
  takeaway: "Tonight, show a grown-up one game offer and ask: is it really free?",
  share: { headline: "Spotted every trick", detail: "Sorted five game and app messages" },
};

/* ----------------------------------------------------------------------------
 * Launch Year (Family and youth), session 4: scholarship offers. A "you've
 * already won" offer with a fee, a real foundation scholarship, a paid FAFSA
 * filing service [YF12]; the Cal Grant date [YF17]. Campus job emails live in
 * the Get Hired setting.
 * ------------------------------------------------------------------------- */

const LAUNCH_YEAR: RealSetting = {
  id: "launch-year-scholarships",
  title: "Real or Not: scholarships and aid",
  intro: "Five made-up scholarship and aid offers for a senior. Some are real. Some charge you for what's free. Find the tell in each.",
  how: "Open one. Check who's behind it or where it sends you. Then sort it, and name the tell.",
  audience: "teen",
  tells: [
    { id: "fafsa-fee", label: "Charges to file the FAFSA" },
    { id: "fee-to-win", label: "A fee to get a scholarship" },
    { id: "never-entered", label: "You \"won\" but never applied" },
  ],
  cards: [
    {
      id: "already-won",
      kind: "email",
      where: "Email",
      from: "National Achievers Fund",
      time: "9:20",
      subject: "You've already won $5,000",
      body: ["Congratulations. You've been selected for the $5,000 National Achievers Scholarship. Pay a $75 processing fee by Friday to claim it."],
      who: {
        shows: "awards@national-achievers-fund.example, a group you never wrote to",
        note: "You never applied to this group.",
      },
      link: {
        text: "Claim my award",
        goesTo: "pay.national-achievers-fund.example, a card payment page",
        note: "It goes to a page that takes your card for the $75.",
      },
      pressure: ["already won", "by Friday"],
      real: false,
      tells: ["fee-to-win", "never-entered"],
      why: "You never applied, and it wants a fee. Anyone promising a scholarship for a fee is running a scam.",
      safeMove: "Don't pay. Delete it, and show your counselor.",
      hint: "Did you apply? What does it want first?",
    },
    {
      id: "fafsa-service",
      kind: "ad",
      where: "Ad on Pixl",
      from: "FAFSA Pros",
      time: "Sponsored",
      body: ["Stress-free aid. Our experts file your FAFSA for you, start to finish, for $129. Thousands of families trust us."],
      who: {
        shows: "@fafsapros, a private company, not the Department of Education",
        note: "A private company using the form's name.",
      },
      link: {
        text: "File for $129",
        goesTo: "fafsa-pros-help.example/checkout",
        note: "A checkout page, not the free form.",
      },
      pressure: [],
      pressureNote: "Calm, kind and polished. The tell is the price on something that's free.",
      real: false,
      tells: ["fafsa-fee"],
      why: "The FAFSA is always free. Anyone charging to file it is running a scam.",
      safeMove: "File it free, with your counselor's help.",
      hint: "What does it charge for?",
    },
    {
      id: "search-fee",
      kind: "text",
      where: "Text message",
      from: "+1 (555) 016-4410",
      time: "7:45",
      body: ["ScholarMatch: we find you $10,000 in scholarships or your money back. Just $49 to start. Offer ends tonight."],
      who: {
        shows: "+1 (555) 016-4410, not in your contacts",
        note: "A number you don't know, selling a list.",
      },
      pressure: ["Offer ends tonight"],
      real: false,
      tells: ["fee-to-win"],
      why: "It wants $49 to promise you scholarship money. That's the scam.",
      safeMove: "Don't pay. Your counselor helps you find scholarships for free.",
      hint: "What do you pay, and for what?",
    },
    {
      id: "foundation",
      kind: "post",
      where: "Flyer from your counselor",
      from: "Harbor Light Foundation",
      subject: "$2,000 scholarship for LA County seniors",
      body: ["For seniors going to college or a trade school. Apply free by 1 March: one essay and a teacher's letter. Questions? Ask your school counselor."],
      who: {
        shows: "Harbor Light Foundation, handed out by your school counselor",
        note: "Your counselor handed it out, and it's free to apply.",
      },
      pressure: ["by 1 March"],
      pressureNote: "A deadline, and it's real. It asks for an essay and a letter, and no money.",
      real: true,
      tells: [],
      why: "A real scholarship. It's free to apply, and your counselor gave it to you.",
      safeMove: "Put 1 March on your calendar and start the essay.",
      hint: "Does it cost anything to apply?",
    },
    {
      id: "counselor",
      kind: "email",
      where: "Email",
      from: "Ms. Ruiz, College Counselor",
      time: "Mon",
      subject: "Cal Grant forms are due March 2",
      body: ["Seniors: Cal Grant forms are due March 2, 2027. Come to FAFSA night on Thursday in the library. It's free. Bring a family member."],
      who: {
        shows: "ruiz@lincolnhigh.example, your counselor's school address",
        note: "Your counselor's school address, inviting you to a free night.",
      },
      pressure: ["due March 2, 2027"],
      pressureNote: "A real deadline. It asks you to come in, for free.",
      real: true,
      tells: [],
      why: "A real reminder from your counselor. Free help, a real date.",
      safeMove: "Go to FAFSA night, and bring a family member.",
      hint: "Who sent it, and does it cost anything?",
    },
  ],
  tasks: {
    checked: "Catch a scam after checking who's behind it, and name the tell",
    pair: {
      label: "Keep the foundation's scholarship, and catch the polished FAFSA service",
      cards: ["foundation", "fafsa-service"],
      proof:
        "You kept the Harbor Light scholarship as real, even though it said \"by 1 March\", and caught FAFSA Pros charging $129 for a free form.",
    },
    clean: "Sort all five right the first time, then say what you do",
  },
  report: {
    question: "Someone wants $129 to file your FAFSA. What do you do?",
    options: [
      { id: "free", label: "File it free, with my counselor", right: true, why: "Right. The FAFSA is always free, and your counselor can help." },
      { id: "pay", label: "Pay so it's done right", right: false, why: "The FAFSA is always free. Paying gets you nothing extra." },
      { id: "wait", label: "Wait and see if aid shows up", right: false, why: "Cal Grant forms are due March 2, 2027. File free now, with your counselor." },
    ],
    proof: "You chose to file the FAFSA free, with your counselor.",
  },
  turnTo: {
    title: "What to remember",
    lines: [
      "The FAFSA is always free.",
      "Anyone charging to file it, or promising a scholarship for a fee, is running a scam.",
      "Report fee offers at ReportFraud.ftc.gov, and show your counselor.",
    ],
  },
  why: "Free money for school should never cost you money.",
  takeaway: "Book your family's Count the Real Cost date, and plan to file the FAFSA free.",
  share: { headline: "Kept the free money free", detail: "Sorted five scholarship and aid offers" },
};

/* ----------------------------------------------------------------------------
 * Student Debt, Sorted (Quick wins), Taught point 3 and the "Forgiveness
 * scams" handout: help from the Department and your servicer is free, never
 * share your StudentAid.gov password; red flags are upfront fees, "instant
 * forgiveness", power of attorney and "act now" [QB32]; California relief
 * companies must register with DFPI [QB33]; report at ReportFraud.ftc.gov
 * [QB32]. The real servicer notice is SAVE's 90-day choice [QB26, QB27]; the
 * servicer lookup line is [QB30].
 * ------------------------------------------------------------------------- */

const STUDENT_DEBT: RealSetting = {
  id: "student-debt-relief",
  title: "Real or Not: student loan help",
  intro:
    "Six made-up messages about student loans, now that SAVE has ended. Some are scams selling help that's free. Some are real and still sound urgent. Find the tell in each.",
  how: "Open one. Check who's behind it or where it sends you. Then sort it, and name the tell.",
  audience: "adult",
  tells: [
    { id: "fee-first", label: "A fee before any help" },
    { id: "instant", label: "Promises instant forgiveness" },
    { id: "control", label: "Wants your password or power of attorney" },
  ],
  cards: [
    {
      id: "instant",
      kind: "text",
      where: "Text message",
      from: "+1 (555) 017-6620",
      time: "8:12",
      body: ["StudentLoanCare: your federal loans qualify for instant forgiveness. Act now: approval closes at midnight."],
      who: {
        shows: "+1 (555) 017-6620, not in your contacts",
        note: "A number you don't know. It isn't your servicer, and it isn't the Department.",
      },
      link: {
        text: "slc-forgive-now.example",
        goesTo: "http://slc-forgive-now.example/apply?id=55102",
        note: "A private site, not StudentAid.gov. It asks for your loan details and a card number.",
      },
      pressure: ["Act now", "closes at midnight"],
      real: false,
      tells: ["instant"],
      why: "A promise of instant forgiveness is a red flag. Real help from the Department and your servicer is free.",
      safeMove: "Don't tap. Log in to StudentAid.gov yourself to see your loans and plans.",
      hint: "What does it promise, and how fast?",
    },
    {
      id: "relief-email",
      kind: "email",
      where: "Email",
      from: "National Loan Relief Partners",
      time: "Yesterday",
      subject: "Your next steps after SAVE",
      body: [
        "Many borrowers feel lost now that SAVE has ended. Our specialists pick your new plan and file the paperwork for you.",
        "There's a one-time $395 document fee, then $39 a month while we manage your account.",
      ],
      who: {
        shows: "help@natl-loan-relief.example, a private company, not the Department or your servicer",
        note: "A private company. In California, student debt relief companies must register with the state (DFPI).",
      },
      link: {
        text: "Get started",
        goesTo: "pay.natl-loan-relief.example/checkout, a card payment page",
        note: "It goes straight to a page that takes your card for the $395.",
      },
      pressure: [],
      pressureNote: "Calm, kind and polished, and still a scam. What gives it away is the fee first.",
      real: false,
      tells: ["fee-first"],
      why: "It wants $395 before it does a thing. Help from the Department and your servicer is free.",
      safeMove: "Don't pay. Compare plans free with StudentAid.gov's Repayment Calculator, or call your servicer.",
      hint: "What do you pay, and when?",
    },
    {
      id: "password-call",
      kind: "call",
      where: "Phone call, written out",
      from: "Student Aid Support Team",
      time: "11:20",
      script: [
        { who: "Caller", says: "Hi, I'm calling from the Student Aid Support Team about your federal loans. You may qualify for a new plan." },
        {
          who: "Caller",
          says: "To move you over, I need your StudentAid.gov username and password. Then I'll email a power of attorney form, so we can talk to your servicer for you. Let's get it done today.",
        },
      ],
      who: {
        shows: "(555) 013-9920, a number you don't know",
        note: "Caller ID can show any name. You never called this team.",
      },
      pressure: ["get it done today"],
      real: false,
      tells: ["control"],
      why: "Never give anyone your StudentAid.gov password. A request to sign power of attorney is a red flag.",
      safeMove: "Hang up. Find your servicer on StudentAid.gov, or call 1-800-433-3243, and call it yourself.",
      hint: "What does the caller want you to hand over?",
    },
    {
      id: "forgiven-post",
      kind: "post",
      where: "Post on Pixl",
      from: "Marcus Gets Free",
      time: "Sun",
      body: [
        "My loans got forgiven in 2 weeks. No joke. My guy just needed my StudentAid login and a $250 fee. DM him before spots fill up: @loanfreedom.pro",
      ],
      who: {
        shows: "@marcus.getsfree, an account made last month",
        note: "A new account. Anyone can post that their loans were forgiven.",
      },
      link: {
        text: "@loanfreedom.pro",
        goesTo: "a page made 3 weeks ago, with no company name or address",
        note: "No company you can look up, and nothing that ties it to your servicer.",
      },
      pressure: ["before spots fill up"],
      real: false,
      tells: ["instant", "control", "fee-first"],
      why: "Fast forgiveness, a fee and your login: three red flags in one post.",
      safeMove: "Don't DM. Report the post in the app, and never share your StudentAid.gov login.",
      hint: "Read what \"my guy\" needed first.",
    },
    {
      id: "servicer",
      kind: "letter",
      where: "Letter in the mail",
      from: "Crestline Loan Servicing",
      time: "Mon",
      subject: "SAVE has ended: choose a new plan within 90 days",
      body: [
        "The SAVE plan has ended. You have 90 days from the date of this notice to choose a new repayment plan. If you don't choose, you'll be placed in a plan.",
        "Compare plans with the Repayment Calculator at StudentAid.gov, or call us at the number on your statements. There's no fee for this help.",
      ],
      who: {
        shows: "Crestline Loan Servicing, the servicer listed for your loans on StudentAid.gov",
        note: "It matches the servicer on your StudentAid.gov account, and it sends you to StudentAid.gov or the number on your statements.",
      },
      link: {
        text: "StudentAid.gov",
        goesTo: "https://studentaid.gov",
        note: "The Department of Education's own site, where help is free.",
      },
      pressure: ["within 90 days", "placed in a plan"],
      pressureNote: "A deadline, and it's real. Servicers send SAVE borrowers a notice like this. It asks for no fee and no password.",
      real: true,
      tells: [],
      why: "A real notice from your servicer. It's urgent, but it's free and sends you to StudentAid.gov.",
      safeMove: "Log in to StudentAid.gov, compare plans with the Repayment Calculator, and choose before the deadline.",
      hint: "Is this your servicer? Does it ask for money or your password?",
    },
    {
      id: "help-night",
      kind: "post",
      where: "Flyer at the library",
      from: "Maple Street Library",
      subject: "Free student loan help night",
      body: [
        "Bring your phone. A nonprofit student loan counselor helps you log in to StudentAid.gov, find your servicer and compare plans. Free. Thursday, 6 p.m.",
      ],
      who: {
        shows: "Maple Street Library, on the board by its front desk",
        note: "Your own library, with a free help night you walk into.",
      },
      pressure: [],
      real: true,
      tells: [],
      why: "Real, free help. A counselor helps you use StudentAid.gov, and nobody charges a fee.",
      safeMove: "Go, and bring your phone. You type your own password; nobody else sees it.",
      hint: "Who's behind it? Does it cost anything?",
    },
  ],
  tasks: {
    checked: "Catch a loan scam after checking who's behind it, and name the tell",
    pair: {
      label: "Keep the servicer's urgent notice, and catch the polished relief email",
      cards: ["servicer", "relief-email"],
      proof:
        "You kept Crestline's notice as real, even though it said \"within 90 days\", and caught the calm relief email asking $395 up front.",
    },
    clean: "Sort all six right the first time, then say where to report",
  },
  report: {
    question: "It's a student loan scam. Where do you report it?",
    options: [
      { id: "ftc", label: "ReportFraud.ftc.gov", right: true, why: "Right. Report student loan scams at ReportFraud.ftc.gov." },
      { id: "company", label: "The company's own complaint line", right: false, why: "That goes to the people running it. Report it at ReportFraud.ftc.gov." },
      { id: "refund", label: "Pay the fee, then ask for a refund", right: false, why: "A fee you send may be gone. Don't pay: report it at ReportFraud.ftc.gov." },
    ],
    proof: "You said where to report it: ReportFraud.ftc.gov.",
  },
  turnTo: {
    title: "Where to turn",
    lines: [
      "Help from the Department and your servicer is free.",
      "Never give anyone your StudentAid.gov password.",
      "Red flags: upfront fees, \"instant forgiveness\", a power of attorney form, \"act now\".",
      "In California, student debt relief companies must register with the state (DFPI).",
      "Report scams at ReportFraud.ftc.gov. Can't find your servicer? Call 1-800-433-3243.",
    ],
  },
  why: "Real student loan help is free. Scams charge for it.",
  takeaway: "Log in to StudentAid.gov and write down your servicer's name.",
  share: { headline: "Sorted every loan scam", detail: "Sorted six student loan messages and named each tell" },
};

/* ------------------------------------------------------------------------- */

export const SETTINGS: Record<string, RealSetting> = {
  [GET_HIRED.id]: GET_HIRED,
  [HANG_UP.id]: HANG_UP,
  [MONEY_FORWARD.id]: MONEY_FORWARD,
  [KEYS.id]: KEYS,
  [BUILT_TO_LAST.id]: BUILT_TO_LAST,
  [OWN_IT.id]: OWN_IT,
  [MONEY_MOVES.id]: MONEY_MOVES,
  [MONEY_SPROUTS.id]: MONEY_SPROUTS,
  [LAUNCH_YEAR.id]: LAUNCH_YEAR,
  [STUDENT_DEBT.id]: STUDENT_DEBT,
};

export const DEFAULT_SETTING = GET_HIRED.id;

/** The Get Hired cards another setting can add with `jobCards: true` (Money Moves). */
const JOB_EXTRAS = ["training-fee", "real-post"];

/**
 * The setting a course asked for with `config.setting` (unknown or missing:
 * the job-scam setting). With `config.jobCards === true`, two of Get Hired's
 * job cards (a fee to start, a real post) join the stack, with their tell.
 */
export function settingFor(config: Record<string, unknown>): RealSetting {
  const id = typeof config.setting === "string" ? config.setting : DEFAULT_SETTING;
  const base = SETTINGS[id] ?? SETTINGS[DEFAULT_SETTING];
  if (config.jobCards !== true || base.id === GET_HIRED.id) return base;
  const extras = JOB_CARDS.filter((c) => JOB_EXTRAS.includes(c.id));
  const tells = [...base.tells];
  for (const c of extras) {
    for (const t of c.tells) {
      const tell = JOB_TELLS.find((x) => x.id === t);
      if (tell && !tells.some((x) => x.id === t)) tells.push(tell);
    }
  }
  return { ...base, id: `${base.id}+jobs`, tells, cards: [...base.cards, ...extras] };
}

export function tellLabel(s: RealSetting, id: string): string {
  return s.tells.find((t) => t.id === id)?.label ?? id;
}

/** Splits text into plain and pressure parts, for highlighting. */
export function markPressure(text: string, phrases: string[]): { text: string; hot: boolean }[] {
  const lower = text.toLowerCase();
  const spans: [number, number][] = [];
  for (const p of phrases) {
    const i = lower.indexOf(p.toLowerCase());
    if (i >= 0) spans.push([i, i + p.length]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  const out: { text: string; hot: boolean }[] = [];
  let at = 0;
  for (const [s, e] of spans) {
    if (s < at) continue;
    if (s > at) out.push({ text: text.slice(at, s), hot: false });
    out.push({ text: text.slice(s, e), hot: true });
    at = e;
  }
  if (at < text.length) out.push({ text: text.slice(at), hot: false });
  return out;
}

/** A small seeded random sequence (mulberry32), so a deal is the same on every render. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * The stack, dealt again: deal 0 is the authored order, and every "Start
 * over" after it shuffles the same cards, so a clean pass means reading them,
 * not remembering their places.
 */
export function dealCards(cards: Card[], deal: number): Card[] {
  if (deal <= 0) return cards;
  const rand = seeded(9173 + deal * 104729);
  const a = [...cards];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
