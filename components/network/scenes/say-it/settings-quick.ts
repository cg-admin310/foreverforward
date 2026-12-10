// Say It settings for the Quick wins courses: Before You Sign (Home and Car)
// and Hang Up, Look Up. Every person, company and number is made up; rules
// come from Quick wins.md.

import { LEGAL_NOTE, no, ok, type SaySetting } from "./types";

/* Before You Sign, Home: ask the landlord for a repair -------------------- */

export const BEFORE_YOU_SIGN_REPAIR: SaySetting = {
  id: "before-you-sign-repair",
  title: "Say It: ask for a repair",
  intro:
    "The kitchen sink in your made-up apartment has leaked for two weeks. There's water under the cabinet. You see your landlord, Mr. Hale, in the parking lot.",
  who: { name: "Mr. Hale", role: "your landlord" },
  channel: "In person",
  note: LEGAL_NOTE,
  rules: [
    "Ask for repairs in writing, and keep a copy.",
    "For 180 days after you ask, a landlord can't raise your rent or push you out to get back at you.",
  ],
  turns: [
    {
      id: "ask",
      say: ["Hey. What's up?"],
      replies: [
        no("Everything in this place is falling apart.", "Too broad to act on. Name one repair.", [
          "That's not fair. What exactly is broken?",
        ]),
        ok(
          "The kitchen sink has leaked for two weeks, and there's water under the cabinet. Can you get it fixed this week?",
          "The problem, how long, and the ask."
        ),
        no("If you don't fix things, I'm not paying rent.", "Threats about rent can backfire. Ask first, in writing.", [
          "You don't want to go there. Read your lease.",
        ]),
      ],
      hint: "One repair, how long it's been, and what you want.",
    },
    {
      id: "stall",
      say: ["A leak? Just put a bucket under it for now."],
      replies: [
        no("Okay, a bucket's fine.", "The leak keeps going, and so does the damage.", ["Great. I'll get to it when I can."]),
        no("You're the worst landlord I've ever had.", "Insults make a fix less likely, not more.", [
          "Then maybe you should look for another place.",
        ]),
        ok(
          "A bucket won't stop the water under the cabinet. I'd like it fixed this week. Which day works?",
          "Stay calm, say the ask again, and get a day."
        ),
      ],
      hint: "He's stalling. Say the ask again, calmly.",
    },
    {
      id: "writing",
      say: ["Fine. I'll send someone. Maybe next week."],
      replies: [
        ok(
          "Thanks. I'll follow up in writing on what I told you today, so we both have it.",
          "A written request is your record. Keep a copy."
        ),
        no("Great, thanks.", "Without writing, there's no record you asked.", ["Sure thing."]),
        no("I'll just fix it myself and send you the bill.", "Skipping the written ask can leave you paying.", [
          "I never agreed to pay for anything.",
        ]),
      ],
      hint: "A spoken \"maybe next week\" is easy to forget.",
    },
    {
      id: "calm",
      say: ["In writing? What, are you going to sue me?"],
      replies: [
        no("Maybe I will.", "A threat turns a repair into a fight.", ["Then talk to my lawyer."]),
        ok("No. It's so neither of us forgets. I just want the sink fixed.", "Calm, not a threat. The record protects you both."),
        no("Never mind. Forget the writing.", "The writing is your record, and it starts 180 days of protection.", [
          "Good. I'll see when I can get to it.",
        ]),
      ],
      hint: "Keep the writing, lose the fight.",
    },
  ],
  end: ["Fine. Send it. I'll have the plumber come Tuesday."],
  result: "You named the repair, held the ask when he stalled, and kept it in writing, calmly.",
  tasks: [
    {
      id: "ask",
      label: "Name the repair and the ask",
      turns: ["ask"],
      proof: "You named the repair and the ask: the sink, leaking two weeks, fixed this week.",
    },
    {
      id: "hold",
      label: "Hold the ask when he stalls",
      turns: ["stall"],
      proof: "You turned down the bucket and asked for a day, without an insult.",
    },
    {
      id: "writing",
      label: "Put it in writing, calmly",
      turns: ["writing", "calm"],
      proof: "You said you'd follow up in writing and kept it, calmly, when he asked if you'd sue.",
    },
  ],
  why: "A repair asked for in writing is a repair on the record.",
  takeaway: "Write your repair request tonight: the problem, how long, the ask. Keep a copy.",
  share: { headline: "Fixed Tuesday", detail: "Practiced asking a landlord for a repair, in writing" },
  yours: "Draft your repair request with the class template. Send it, and keep a copy with the date.",
};

/* Before You Sign, Car: the finance office and the add-ons ---------------- */

// The made-up deal, worked out like a real loan: each total of payments is the
// monthly payment (rounded to the cent, as a lender does) times the months.
// Taking the add-ons off the amount financed also takes off their interest,
// so the total drops by more than their $3,299 price.
const CAR = {
  /** Amount financed for the car alone, after the down payment. */
  financed: 21_000,
  serviceContract: 2_400,
  coating: 899,
  apr: 0.099,
  months: 72,
} as const;

function monthlyPayment(principal: number): number {
  const r = CAR.apr / 12;
  return Math.round(((principal * r) / (1 - Math.pow(1 + r, -CAR.months))) * 100) / 100;
}

function totalOfPayments(principal: number): number {
  return Math.round(monthlyPayment(principal) * CAR.months * 100) / 100;
}

const dollars = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;

const ADD_ONS = CAR.serviceContract + CAR.coating;
const WITH_ADD_ONS = Math.round(totalOfPayments(CAR.financed + ADD_ONS));
const WITHOUT_ADD_ONS = Math.round(totalOfPayments(CAR.financed));
const SAVED = WITH_ADD_ONS - WITHOUT_ADD_ONS;
const RATE = `${(CAR.apr * 100).toFixed(1)} percent APR`;

export const BEFORE_YOU_SIGN_ADD_ON: SaySetting = {
  id: "before-you-sign-add-on",
  title: "Say It: the finance office",
  intro:
    "You've picked a made-up used car. Now you're in the finance office with Dev. The add-ons haven't come up yet. Say no twice if you need to.",
  who: { name: "Dev", role: "finance manager" },
  channel: "In person",
  note: LEGAL_NOTE,
  rules: [
    "Add-ons are optional. Service contracts, GAP, theft devices and coatings can be refused, and their prices are negotiable.",
    "Before you sign, the dealer must give you a sheet with each add-on's price and your payment with and without them.",
    "A dealer can't charge for an add-on you can't use, like oil changes on an electric car.",
  ],
  turns: [
    {
      id: "payment",
      say: ["So, what monthly payment are you looking for?"],
      replies: [
        no("Around $450 a month.", "Name a payment, and the loan can be stretched to hit it.", [
          `I can get you to ${dollars(monthlyPayment(CAR.financed + ADD_ONS))}. That's ${CAR.months} months, with a few protections built in.`,
        ]),
        ok("I'd rather talk about the total. What's the total of payments?", "The payment can hide a long loan and add-ons."),
        no("As low as you can get it.", "Low payments usually mean a longer loan that costs more in total.", [
          "Great. Let's stretch it to 84 months.",
        ]),
      ],
      hint: "It's the first question in the finance office, and the wrong one.",
    },
    {
      id: "sheet",
      say: [
        `Total of payments is ${dollars(WITH_ADD_ONS)}: ${CAR.months} months at ${RATE}. That includes our service contract and the paint coating.`,
      ],
      replies: [
        no("I didn't ask for those. Are you trying to scam me?", "Calling it a scam starts a fight. Ask for the sheet.", [
          "Whoa. Everybody gets these. Let's not make this a thing.",
        ]),
        no("Okay, that sounds normal.", "Add-ons are optional. Check each one.", ["Great. Sign here, and here."]),
        ok(
          "Please show me the add-on sheet: each add-on's price, and my payment with and without them.",
          "The dealer has to give you that sheet before you sign."
        ),
      ],
      hint: "There's a sheet the dealer must give you before you sign.",
    },
    {
      id: "take-off",
      say: [
        `Here you go. Service contract, ${dollars(CAR.serviceContract)}. Paint coating, ${dollars(CAR.coating)}. Most people keep both.`,
      ],
      replies: [
        ok(
          "Take off the service contract and the coating, and show me the payment without them.",
          "Add-ons can be refused. Say it plainly."
        ),
        no("If most people keep them, I guess I will.", `What most people do isn't a reason to pay ${dollars(ADD_ONS)}, plus interest.`, [
          "Smart move. Sign here.",
        ]),
        no("Whatever you think I need.", "You decide what you need. They're optional.", ["Then I'd keep both."]),
      ],
      hint: "You've seen the prices. Do you want them?",
    },
    {
      id: "twice",
      say: ["Without the service contract, a big repair is all on you. Are you sure?"],
      replies: [
        no("Well, when you put it like that, keep it.", "A scary line is a sales line. You already decided.", [
          "Good choice. Sign here.",
        ]),
        no("Why are you pressuring me?", "Arguing gives him more time to sell. Repeat your no.", [
          "I'm not pressuring you. I'm making sure you're protected.",
        ]),
        ok("I'm sure. Please take it off, and show me the new total.", "Say no twice. Calm and short."),
      ],
      hint: "This is the second ask. You already know your answer.",
    },
  ],
  end: [`Okay. Both off. New total of payments: ${dollars(WITHOUT_ADD_ONS)}.`],
  result: `You talked total, not payment, got the add-on sheet, and said no twice: ${dollars(SAVED)} off the total. That's the ${dollars(ADD_ONS)} price plus the interest on it.`,
  tasks: [
    {
      id: "total",
      label: "Talk total, not payment",
      turns: ["payment"],
      proof: "You answered \"what payment?\" by asking for the total of payments.",
    },
    {
      id: "sheet",
      label: "Ask for the add-on sheet",
      turns: ["sheet"],
      proof: "You asked for the add-on sheet, with the payment with and without each one.",
    },
    {
      id: "no-twice",
      label: "Say no twice",
      turns: ["take-off", "twice"],
      proof: `You said no twice and took ${dollars(SAVED)} off: the total went from ${dollars(WITH_ADD_ONS)} to ${dollars(WITHOUT_ADD_ONS)}.`,
    },
  ],
  why: "The payment isn't the price. The total is.",
  takeaway: "Say it once out loud: \"Take that off, and show me the payment without it.\"",
  share: { headline: `${dollars(SAVED)} off`, detail: "Practiced saying no twice in the finance office" },
  yours: "With your own offer, write the total with and without each add-on. Cross out what you don't want.",
};

/* Hang Up, Look Up, session 1: the grandchild call ------------------------ */

export const HANG_UP_LOOK_UP_GRANDCHILD: SaySetting = {
  id: "hang-up-look-up-grandchild",
  title: "Say It: the grandchild call",
  intro:
    "Tuesday afternoon, your phone rings. A young man is crying. It sounds a little like your grandson, Marcus. This is the call to practice before it comes.",
  who: { name: "Caller", role: "says he's your grandson" },
  channel: "Phone call",
  rules: [
    "Four signs, every time: they pretend to be someone you trust, there's a problem or a prize, they push you to act now, and they want you to pay a certain way.",
    "Hang up, look up: call back on a number from your own contacts, never one they give you.",
    "Only scammers ask for gift cards, crypto, a Bitcoin ATM, a wire or cash in a box.",
    "Report a scam at ReportFraud.ftc.gov (Spanish: ReporteFraude.ftc.gov). The Elder Fraud Hotline is 1-833-372-8311.",
  ],
  turns: [
    {
      id: "code",
      say: ["Grandma? It's me. I'm in trouble. I got arrested."],
      replies: [
        no("Marcus? Is that you, baby?", "Saying a name hands the caller the name to use.", [
          "Yes, Grandma, it's Marcus. Please don't tell Mom.",
        ]),
        ok("Who is this? Tell me our family code word.", "A voice can be copied. Your code word can't."),
        no("Oh no. What do you need? I'll do anything.", "Panic is what this call is built for. Slow down.", [
          "I need bail money right now. Please hurry, Grandma.",
        ]),
      ],
      hint: "Voices can be copied from a short clip. What can't be copied?",
    },
    {
      id: "line",
      say: [
        "I forgot the word, Grandma. There's no time.",
        "[A new voice] Ma'am, I'm his lawyer. He needs $3,000 bail today. Don't tell his parents. It could hurt his case.",
      ],
      replies: [
        no("Okay, I won't tell anyone. How do I pay?", "\"Don't tell anyone\" is a sign. Secrets protect scammers.", [
          "Go to the store and buy $3,000 in gift cards. Stay on the line with me.",
        ]),
        no("What's your name and bar number?", "He'll make one up, and you're still on the call.", [
          "David Ross, bar number 55210. Now, about the bail.",
        ]),
        ok("I'm going to hang up and call you back.", "This is the line that ends it."),
      ],
      hint: "Count the signs: someone you trust, a problem, a rush, a secret. You have your line.",
    },
    {
      id: "hang-up",
      say: ["No, don't hang up. If you hang up, he stays in jail tonight."],
      replies: [
        ok("[Hang up. Then call Marcus on the number saved in my own phone.]", "Call back on a number you already had."),
        no("Give me a number to call you back on.", "A number they give you leads right back to them.", [
          "Sure. 555-0199. That's my direct line. But hurry.",
        ]),
        no("Okay, okay. I'll stay on.", "Pressure to stay on the line is a sign.", [
          "Good. Do you have a pen? You'll need to go to the store for gift cards.",
        ]),
      ],
      hint: "You said your line. Now do it, and call a number you trust.",
    },
    {
      id: "family",
      from: "Marcus (on his own number)",
      say: ["Grandma? I'm at work. I'm fine. What's going on?"],
      replies: [
        no("Oh, nothing. Never mind.", "Telling family helps them watch for the next call.", [
          "Okay... call me if you need anything.",
        ]),
        ok(
          "Someone called pretending to be you. I hung up. Let's pick a family code word tonight.",
          "Tell the family, and set the code word together."
        ),
        no("I'm going to call that lawyer back and sort it out.", "Don't call them back. You already have the truth.", [
          "Grandma, no. That's not my lawyer. Please don't call them.",
        ]),
      ],
      hint: "The real Marcus is fine. What stops the next call from working?",
    },
  ],
  end: ["Wow. Okay. Let's pick the word tonight. I'm glad you hung up."],
  endFrom: "Marcus",
  result: "You asked for the code word, said your line, hung up, and called Marcus on your own number.",
  tasks: [
    {
      id: "code",
      label: "Ask for the code word",
      turns: ["code"],
      proof: "You asked for the family code word instead of saying your grandson's name.",
    },
    {
      id: "hang-up",
      label: "Say the line, hang up, and call back on your own number",
      turns: ["line", "hang-up"],
      proof: "You said \"I'm going to hang up and call you back,\" then called Marcus on the number in your phone.",
    },
    {
      id: "family",
      label: "Tell the family, and set a code word",
      turns: ["family"],
      proof: "You told the real Marcus what happened and set a day to pick the code word.",
    },
  ],
  why: "Scam calls are built to make you hurry. Your line slows them down.",
  takeaway: "Say your hang-up line to one person, and pick a family code word together.",
  share: { headline: "Hung up", detail: "Practiced the grandchild scam call: code word, hang up, call back" },
  yours: "Write the real numbers in your phone: your bank, from the back of your card, and your family. Set the code word.",
};

/* Hang Up, Look Up, session 1: the "bank" call --------------------------- */

export const HANG_UP_LOOK_UP_BANK: SaySetting = {
  id: "hang-up-look-up-bank",
  title: "Say It: the \"bank\" call",
  intro:
    "Noon. A caller says he's from your bank's fraud department and your account is under attack. Your bank in this practice is the made-up Bayline Bank.",
  who: { name: "Caller", role: "says he's from Bayline Bank" },
  channel: "Phone call",
  rules: [
    "Hang up, look up: call back on a number from your card, a statement or your own contacts, never one they give you.",
    "No real bank tells you to move your money to keep it safe.",
    "Only scammers ask for gift cards, crypto, a Bitcoin ATM, a wire or cash in a box.",
    "Report a scam at ReportFraud.ftc.gov (Spanish: ReporteFraude.ftc.gov).",
  ],
  turns: [
    {
      id: "check",
      say: ["This is the fraud department at Bayline Bank. We see a $1,900 charge in Miami. Did you make it?"],
      replies: [
        no("No, I didn't. Please stop it.", "Answering his story keeps you on his script.", [
          "Okay. To stop it, I need to verify you. Read me the code we just texted you.",
        ]),
        ok(
          "I'll check that myself. I'm going to hang up and call the number on the back of my card.",
          "Your bank's real number is on your card."
        ),
        no("Oh no. What do I do?", "Panic is the point. Slow down.", [
          "Stay calm. I'll walk you through it. First, read me the code we just texted you.",
        ]),
      ],
      hint: "Someone you trust, a problem, a rush. Where is your bank's real number?",
    },
    {
      id: "code",
      say: ["Wait, don't hang up. If you do, the thieves will empty your account. Just read me the code we texted you."],
      replies: [
        no("Okay. It says 482913.", "In this call, that code is how they get into your account.", [
          "Thank you. Now, to protect your money, we need to move it to a safe account.",
        ]),
        ok("No. I don't read codes to callers. I'm hanging up now.", "Pressure to stay on and share a code is the sign."),
        no("Can you prove you're the bank?", "Anything he says can be faked. Look it up yourself.", [
          "Of course. Your card ends in 2207. See? Now, the code.",
        ]),
      ],
      hint: "He's pushing you to stay on and hand something over.",
    },
    {
      id: "move",
      say: ["Your account isn't safe. You need to move your money to a protected account today."],
      replies: [
        no("How much should I move?", "No real bank tells you to move your money to keep it safe.", [
          "All of it. I'll give you the account number. Or we can do it with gift cards at the store.",
        ]),
        no("Can I go to the branch tomorrow and do it there?", "The \"safe account\" is the scam itself. Say no.", [
          "No, it has to be today. By tomorrow it's gone.",
        ]),
        ok("No real bank tells me to move my money to keep it safe. Goodbye. [Hang up.]", "Every \"move your money\" scam needs this. Refuse it."),
      ],
      hint: "There's one thing no real bank ever tells you to do.",
    },
    {
      id: "real-bank",
      from: "Teresa (Bayline Bank, on the number from your card)",
      say: ["Bayline Bank, this is Teresa. How can I help?"],
      replies: [
        ok(
          "Someone called saying he was your fraud department. He wanted a code, and wanted me to move my money. Can you check my account?",
          "Tell the real bank what happened, so they can check."
        ),
        no("Your fraud department just called me. Can you put me back through to them?", "That call wasn't the bank. Tell the real one.", [
          "Ma'am, our records show no call to you today. What did the caller ask for?",
        ]),
        no("Never mind. I'm sure it's fine.", "Check with the real bank. It takes five minutes.", [
          "Okay. Is there anything else I can help with?",
        ]),
      ],
      hint: "You're on the real number now. Tell them everything.",
    },
  ],
  end: ["Thank you for calling. There's no charge in Miami, and we didn't call you. You did the right thing."],
  endFrom: "Teresa",
  result: "You hung up, refused the code and the \"safe account,\" and called the real number on your card.",
  tasks: [
    {
      id: "hang-up",
      label: "Hang up and use the number on your card",
      turns: ["check"],
      proof: "You said you'd hang up and call the number on the back of your card.",
    },
    {
      id: "refuse",
      label: "Refuse the code and the money move",
      turns: ["code", "move"],
      proof: "You refused to read the code and refused to move your money to a \"safe account.\"",
    },
    {
      id: "report",
      label: "Tell the real bank what happened",
      turns: ["real-bank"],
      proof: "You called the real number and told Bayline Bank about the code and the money move.",
    },
  ],
  why: "No real bank tells you to move your money to keep it safe.",
  takeaway: "Write your bank's number from the back of your card on \"My Scam Plan.\"",
  share: { headline: "Hung up", detail: "Practiced the \"move your money\" bank call" },
  yours: "Write your bank's real number from your card. If a caller pushes, say your line, hang up, and call it.",
};
