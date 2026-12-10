// Say It settings for the Money courses: Money Forward, Credit Comeback, Keys,
// Built to Last and Own It (with its Young Founders teen track). Every person,
// company and number is made up; rules come from Money.md.

import { LEGAL_NOTE, no, ok, type SaySetting } from "./types";

/* Money Forward, session 4: ask a card company for a lower rate ------------ */

export const MONEY_FORWARD_LOWER_RATE: SaySetting = {
  id: "money-forward-lower-rate",
  title: "Say It: ask for a lower rate",
  intro:
    "You have a made-up Northline card: $2,400 owed at 29.99 percent. You've paid on time, but your hours were cut. You call to ask for a lower rate or a hardship plan.",
  who: { name: "Rena", role: "Northline Card customer care" },
  channel: "Phone call",
  turns: [
    {
      id: "open",
      say: ["Thanks for calling Northline Card. This is Rena. How can I help you today?"],
      replies: [
        no("I just want to know why my bill is so high.", "A vague question gets a vague answer. Name your ask.", [
          "Your balance is $2,400 at 29.99 percent. Your minimum this month is $72. Anything else?",
        ]),
        ok(
          "Hi Rena. I've paid on time for two years. I'm calling to ask for a lower interest rate.",
          "Who you are as a customer, then the ask, in one breath."
        ),
        no("You people charge way too much, and I'm sick of it.", "Anger puts her on guard. Calm and clear gets further.", [
          "I hear that you're frustrated. I can read you your balance and rate. Is that what you need?",
        ]),
      ],
      hint: "She can only help with what you ask for. Say what you want.",
    },
    {
      id: "no-rate",
      say: ["I checked your account. I'm not able to lower the rate right now."],
      replies: [
        no("Then I'll just stop paying.", "Missed payments cost you late fees and hurt your credit.", [
          "I'd hate to see that. Missed payments can hurt your credit. Is there another way I can help?",
        ]),
        no("Okay, thanks anyway.", "Ending at the first no leaves the other options on the table.", [
          "You're welcome. Is there anything else before you go?",
        ]),
        ok(
          "I understand. Is there a hardship plan? My hours were cut this year.",
          "A no to one ask isn't a no to all. Ask for the next option."
        ),
      ],
      hint: "You came for a lower rate or a hardship plan. One door just closed.",
    },
    {
      id: "terms",
      say: [
        "We do have a hardship program. It lowers your rate for 12 months while you pay a set amount each month.",
        "Want me to set it up?",
      ],
      replies: [
        ok(
          "Maybe. First, what changes for my card while I'm on it?",
          "Know what you're agreeing to before you say yes."
        ),
        no("Yes, sign me up for whatever.", "Yes before you hear the terms can surprise you later.", [
          "Done. Oh, and the card is closed to new charges while you're on the plan. You knew that, right?",
        ]),
        no("Can you just wipe out the whole balance?", "Asking for what she can't do uses up your call.", [
          "I can't wipe out a balance. The hardship plan is what I can offer.",
        ]),
      ],
      hint: "Before you say yes to a plan, find out what it changes.",
    },
    {
      id: "writing",
      say: ["While you're on the plan, the card is closed to new charges. Your payment would be $60 a month. Want me to enroll you?"],
      replies: [
        no("Can you just put it on my account? No paperwork needed.", "With nothing in writing, it's your word against theirs.", [
          "I can. You won't get the terms in the mail unless you ask, though.",
        ]),
        ok(
          "Yes, please. Can you send me the terms in writing, with your name and today's date?",
          "In writing, with a name and a date, you can hold them to it."
        ),
        no("Sure, sounds fine.", "Fine for now. But nothing's in writing if it goes wrong.", [
          "You're enrolled. Your first plan payment is due on the 15th.",
        ]),
      ],
      hint: "A good deal on the phone is only as good as the proof you keep.",
    },
  ],
  end: ["I'll email the terms today. My name is Rena, and my ID is 4417. Anything else?"],
  result: "You heard no on the rate, asked for the next option, and left with a hardship plan in writing.",
  tasks: [
    {
      id: "ask",
      label: "Open with a clear ask",
      turns: ["open"],
      proof: "You opened with a clear ask: a lower rate, from a customer who pays on time.",
    },
    {
      id: "next",
      label: "Ask for the next option after a no",
      turns: ["no-rate"],
      proof: "You heard no on the rate and asked for a hardship plan instead of hanging up.",
    },
    {
      id: "writing",
      label: "Check the terms, then get them in writing",
      turns: ["terms", "writing"],
      proof: "You asked what the plan changes, then got the terms in writing with a name and a date.",
    },
  ],
  why: "One calm call can lower what your debt costs you.",
  takeaway: "Call one company you pay. Ask for a lower rate, a hardship plan or a later due date.",
  share: { headline: "Asked, and got it", detail: "Practiced the call for a lower rate or a hardship plan" },
  yours: "Before your call: write your ask, your next option if they say no, and a line asking for it in writing.",
};

/* Credit Comeback, session 2: a collector calls about an old card ---------- */

export const CREDIT_COMEBACK_COLLECTOR: SaySetting = {
  id: "credit-comeback-collector",
  title: "Say It: a collector calls",
  intro:
    "A number you don't know. A voice says you owe $1,400 on a card from 2019. You're not sure it's yours. Get the facts, ask for the notice, and promise nothing.",
  who: { name: "Mark", role: "caller from Summit Recovery" },
  channel: "Phone call",
  note: LEGAL_NOTE,
  rules: [
    "A collector has to send a validation notice with an end date for disputing. Dispute in writing before that date and it must pause collecting until it answers.",
    "You can ask for proof, dispute it, or tell the collector to stop contacting you, in writing. The debt doesn't disappear.",
    "California: after four years on a written contract, a collector can't sue. A signed, written promise or acknowledgment can extend that time.",
  ],
  turns: [
    {
      id: "who",
      say: ["Hi, this is Mark with Summit Recovery. Is this Jordan?", "You owe $1,400 on a credit card from 2019."],
      replies: [
        no("Yes, that's my old card. I know I owe it.", "Don't say a debt is yours until you've checked it.", [
          "Great, so you agree you owe $1,400. Can we set up a payment today?",
        ]),
        ok(
          "Before anything else: what's your full name, your company's name, and its mailing address?",
          "First, find out exactly who's calling, and write it down."
        ),
        no("I don't owe anything. Stop calling me.", "A stop request goes in writing. And you haven't checked the debt yet.", [
          "Hanging up won't make it go away. We'll keep trying to reach you.",
        ]),
      ],
      hint: "You don't know who this is yet. Start there.",
    },
    {
      id: "notice",
      say: ["Mark Diaz, Summit Recovery Group, PO Box 2290, Fresno.", "Now, can you pay something today?"],
      replies: [
        no("I can do $50 today to make this go away.", "Don't pay or promise anything before you've checked it's yours.", [
          "$50 today is a good start. Can I get your debit card number?",
        ]),
        no("Can you just tell me everything over the phone?", "A phone call leaves no record. The notice is on paper.", [
          "The balance is $1,400. The original card was Harbor Card. So how much can you pay today?",
        ]),
        ok(
          "I've written that down. Please mail me the validation notice. I'll answer in writing.",
          "The notice shows the debt and the date to dispute by."
        ),
      ],
      hint: "There's a paper a collector has to send. Ask for it.",
    },
    {
      id: "pressure",
      say: ["The notice went out last month. If you pay today, I can take 20 percent off."],
      replies: [
        ok(
          "I didn't get it. Please send it again to my address. I won't pay anything until I've read it.",
          "A deal that ends today is a reason to slow down."
        ),
        no("Fine. Send me something to sign, and I'll sign it.", "A signed promise on an old debt can extend the time they can sue.", [
          "Perfect. I'll email you a payment agreement to sign tonight.",
        ]),
        no("20 percent off? Okay, let's do it.", "A discount doesn't change the rule: check the debt first.", [
          "Great. And for the recording, just say you agree the debt is yours.",
        ]),
      ],
      hint: "He's offering a deal that ends today. What do you still not have?",
    },
    {
      id: "close",
      say: ["So, do you agree the debt is yours?"],
      replies: [
        no("I guess so. It sounds like mine.", "You haven't checked it yet. Don't say it's yours.", [
          "Thank you. I'll note that you agreed. Let's talk about a payment.",
        ]),
        no("[Hang up without a word.]", "Allowed, but you leave without the date or a number to reach them.", [
          "[Ten minutes later, the phone rings again. It's Summit Recovery.]",
        ]),
        ok(
          "I'm not agreeing to anything on this call. What's today's date, and your direct number? I'll watch for the notice.",
          "End with the facts written down and nothing promised."
        ),
      ],
      hint: "End the call with facts on paper and nothing said about the debt.",
    },
  ],
  end: ["It's the 9th. My direct line is 555-0148. Watch your mail."],
  result: "You got the name, company and address, asked for the notice, and paid and promised nothing.",
  tasks: [
    {
      id: "who",
      label: "Find out who's calling first",
      turns: ["who"],
      proof: "You got the caller's full name, company and mailing address before saying anything about the debt.",
    },
    {
      id: "notice",
      label: "Ask for the validation notice",
      turns: ["notice", "pressure"],
      proof: "You asked for the validation notice in writing and turned down the 20 percent pay-today deal.",
    },
    {
      id: "promise",
      label: "End the call without saying it's yours",
      turns: ["close"],
      proof: "You ended the call with the date and a number, without paying or saying the $1,400 was yours.",
    },
  ],
  why: "A collector's call goes better when you know your lines first.",
  takeaway: "Put a pen by the phone. If a collector calls, get the name, company and address first.",
  share: { headline: "Nothing promised", detail: "Practiced a collector call: who, the notice, no promises" },
  yours: "Fill in \"My collector plan\" for each collection. For the one you're least sure of, draft a written request for proof.",
};

/* Keys, session 4: ask the lender for a second look at the appraisal ------- */

export const KEYS_APPRAISAL: SaySetting = {
  id: "keys-appraisal",
  title: "Say It: a second look at the appraisal",
  intro:
    "Your made-up appraisal came in at $612,000, under your $640,000 offer. It lists 1,180 square feet; the county says 1,420. And it left out a sale three doors down. Call the lender.",
  who: { name: "Priya", role: "loan officer, Crestview Home Loans" },
  channel: "Phone call",
  rules: [
    "The lender must give you a free copy of every appraisal promptly, or at least three business days before closing.",
    "You can ask the lender to have the appraiser look again, with facts. Federal regulators call this a \"reconsideration of value.\" Their 2024 guidance is guidance, not law.",
  ],
  turns: [
    {
      id: "ask",
      say: ["Hi, it's Priya. The appraisal came in at $612,000. What did you want to talk about?"],
      replies: [
        no("I guess we just have to live with it.", "You can ask for a second look. Don't give that up.", [
          "Okay. Then you'd need more cash at closing, or to go back to the seller on price.",
        ]),
        ok(
          "I read it closely. I found two errors, and I'd like to ask for a reconsideration of value.",
          "Name your ask by its real name."
        ),
        no("The appraiser got it wrong. I want a new one.", "Without facts, it sounds like a complaint, not a request.", [
          "I understand it's disappointing. Appraisals are hard to change without new facts.",
        ]),
      ],
      hint: "There's a name for asking the appraiser to look again.",
    },
    {
      id: "facts",
      say: ["Okay. What errors did you find?"],
      replies: [
        no("It just feels low for the neighborhood.", "A feeling isn't a fact. Bring the numbers.", [
          "I hear you. But I can't send a feeling to the appraiser. Do you have specifics?",
        ]),
        no("My cousin sells houses, and he says it's worth way more.", "An opinion isn't a fact. Sales and records are.", [
          "Unless your cousin has sales the appraiser missed, that won't move it.",
        ]),
        ok(
          "It says 1,180 square feet. The county record says 1,420. And it left out 418 Alder St, three doors down, which sold in August for $655,000.",
          "Facts with numbers and where they came from."
        ),
      ],
      hint: "An appraiser can only use facts: sizes, sales, dates.",
    },
    {
      id: "writing",
      say: ["Okay. I can pass that along to the appraiser."],
      replies: [
        ok(
          "Thank you. I'll email you the county record and the sale details today, so it's all in writing.",
          "In writing, your facts can't get lost in a phone note."
        ),
        no("Great. I'll leave it with you.", "Nothing in writing means no proof of what you sent.", [
          "Sure. I'll pass along what I wrote down.",
        ]),
        no("Tell them to fix it, or I'm walking away from this deal.", "Threats don't help an appraiser look again. Facts do.", [
          "I'll send the request. I can't pass along threats, though.",
        ]),
      ],
      hint: "How will the appraiser see your exact numbers?",
    },
    {
      id: "when",
      say: ["Sounds good. I'll send it over."],
      replies: [
        no("I'll just wait and see what happens.", "Without a date, you could be waiting right up to closing.", [
          "Okay. I'll be in touch when I hear something.",
        ]),
        no("Okay, just let me know.", "Ask when you'll hear back, and how.", ["Will do. These can take a while."]),
        ok(
          "When should I hear back? And please send me the answer in writing, with a copy of any new appraisal.",
          "A date to hear back, and the answer in writing."
        ),
      ],
      hint: "Before you hang up: when, and in what form?",
    },
  ],
  end: ["Fair. I'll ask them to answer by next Friday, and I'll email you the result with any new report."],
  result: "You asked for a second look by name, brought facts with numbers, and set a date to hear back.",
  tasks: [
    {
      id: "ask",
      label: "Ask for a second look by name",
      turns: ["ask"],
      proof: "You asked Priya for a reconsideration of value instead of accepting the $612,000.",
    },
    {
      id: "facts",
      label: "Name the facts, with numbers",
      turns: ["facts"],
      proof: "You named the facts: 1,180 square feet against the county's 1,420, and a $655,000 sale left out.",
    },
    {
      id: "writing",
      label: "Put it in writing, with a date to hear back",
      turns: ["writing", "when"],
      proof: "You sent your facts in writing and asked when you'd hear back, with a copy of any new appraisal.",
    },
  ],
  why: "An appraisal is an opinion. Facts can change it.",
  takeaway: "Find three recent sales near a home you'd want: address, size, price and date.",
  share: { headline: "Asked for a second look", detail: "Practiced asking a lender for a reconsideration of value" },
  yours: "When you get an appraisal, check the size, bedrooms and nearby sales. Bring facts, in writing, with a date to hear back.",
};

/* Built to Last, session 5: the family money talk with a parent ----------- */

export const BUILT_TO_LAST_FAMILY_TALK: SaySetting = {
  id: "built-to-last-family-talk",
  title: "Say It: the family money talk",
  intro:
    "You're at your mom's for Sunday dinner. You want to ask about the will, the deed to the house and where the papers are. In your family, nobody talks about that.",
  who: { name: "Mom", role: "your mother" },
  channel: "In person",
  rules: [
    "The names on the deed decide what happens. With no plan, a home can go to court, or end up owned by many heirs at once.",
    "A transfer on death deed done wrong can start the fight it was meant to stop, so get free legal help first.",
  ],
  turns: [
    {
      id: "open",
      say: ["You came over to talk about papers? What's going on? Is something wrong?"],
      replies: [
        no("Mom, you're getting older. We need to plan for when you die.", "Starting with death puts people on guard.", [
          "Well, I'm not dead yet. Let's not talk about that.",
        ]),
        ok(
          "Nothing's wrong. I just want to make sure what you and Dad built goes where you want it to.",
          "Lead with care, and with what she wants."
        ),
        no("My friend's family lost their house in court. That could happen to us.", "Fear makes the talk feel like an attack.", [
          "Nothing like that is going to happen here. Don't be dramatic.",
        ]),
      ],
      hint: "Start with what she cares about, not what you're afraid of.",
    },
    {
      id: "dont-talk",
      say: ["We don't talk about that in this family. Your grandmother never did."],
      replies: [
        no("Well, we have to. It's not optional.", "Pushing hard makes \"no\" easier to say.", [
          "Don't tell me what's optional in my own house.",
        ]),
        no("Okay. Never mind.", "Dropping it means the question waits for a crisis.", [
          "Good. Now, are you staying for dessert?",
        ]),
        ok(
          "I know it's hard to talk about. I'm not asking about money. Just: is there a will, and where are the papers?",
          "Make the ask small and specific."
        ),
      ],
      hint: "This is the answer you practiced for. Make the ask smaller, not louder.",
    },
    {
      id: "deed",
      say: ["There's a will somewhere. Your father did one years ago."],
      replies: [
        ok(
          "Can we find it together this week? And whose names are on the deed to the house?",
          "Find the will, and check whose names are on the deed."
        ),
        no("Who gets the house? Is it me?", "Asking what you get makes the talk about you.", [
          "So that's what this is about.",
        ]),
        no("Years ago? Then it's probably useless.", "Judging what they did shuts the door.", [
          "Your father worked hard on that. Don't talk like that.",
        ]),
      ],
      hint: "Two things decide what happens to the home. You just heard about one.",
    },
    {
      id: "help",
      say: ["It's just your father's name and mine on the deed. Why does that matter?"],
      replies: [
        no("Just sign the house over to me now. It's easier.", "That's a big legal step. Get free legal help first.", [
          "I'm not signing anything today.",
        ]),
        ok(
          "Because with no plan, a home can end up in court. There's free legal help that can explain the options. Can I set up a visit?",
          "Say why it matters, then point to free legal help."
        ),
        no("I found a form online. I'll print it, and you can sign it.", "A deed form done wrong can start the fight it should stop.", [
          "A form from the internet? I don't trust that.",
        ]),
      ],
      hint: "You don't need to have the answer. You need to know who does.",
    },
    {
      id: "date",
      say: ["Maybe. Let me think about it."],
      replies: [
        no("You always say that.", "Blame turns a maybe into a no.", ["And you always push."]),
        ok(
          "That's fair. Can we pick a day? Sunday after church, and I'll bring a folder for the papers.",
          "A day on the calendar turns \"maybe\" into a step."
        ),
        no("Okay. Whenever you're ready.", "Without a date, \"maybe\" often turns into never.", ["Mm-hm."]),
      ],
      hint: "\"Maybe\" is an opening. What would make it real?",
    },
  ],
  end: ["Sunday, then. Bring the folder. I'll look for your father's will."],
  result: "You got past \"we don't talk about that,\" found out whose names are on the deed, and set a day.",
  tasks: [
    {
      id: "open",
      label: "Open the talk without pressure",
      turns: ["open", "dont-talk"],
      proof: "You led with care and answered \"we don't talk about that\" with a small, specific ask.",
    },
    {
      id: "papers",
      label: "Ask about the will and the deed",
      turns: ["deed", "help"],
      proof: "You asked whose names are on the deed and pointed to free legal help instead of a quick fix.",
    },
    {
      id: "date",
      label: "Leave with a dated next step",
      turns: ["date"],
      proof: "You turned \"maybe\" into a day: Sunday after church, with a folder for the papers.",
    },
  ],
  why: "What your family built should go where they want it.",
  takeaway: "Pick the day for the talk, and write the first question you'll ask.",
  share: { headline: "We talked", detail: "Practiced the family talk about the will, the deed and the papers" },
  yours: "Write your opening line, your answer to \"we don't talk about that,\" and the day you'll ask.",
};

/* Own It, session 1: your offer in 30 seconds ----------------------------- */

export const OWN_IT_OFFER: SaySetting = {
  id: "own-it-offer",
  title: "Say It: your offer in 30 seconds",
  intro:
    "Everyone at church asks for your peach cobbler. After service, Ms. Carla asks what you're starting. Say what you sell, then ask the two questions: would you buy this, and what would you pay?",
  who: { name: "Ms. Carla", role: "a neighbor from church" },
  channel: "In person",
  turns: [
    {
      id: "offer",
      say: ["I heard you're starting a little business. What is it?"],
      replies: [
        no("Oh, a few things. Baking, maybe catering, maybe hair later. Still figuring it out.", "Too many things, and nobody knows what to buy.", [
          "That sounds like a lot. Let me know when you decide.",
        ]),
        no("I'm going to be the biggest dessert brand in LA.", "A big dream doesn't tell her what she can buy today.", [
          "Okay. But what are you selling right now?",
        ]),
        ok(
          "I bake peach cobbler for families who want homemade dessert on Sunday, from my grandmother's recipe.",
          "What you sell, who it's for, why from you. One sentence."
        ),
      ],
      hint: "One sentence: what you sell, who buys it, why from you.",
    },
    {
      id: "would-you",
      say: ["Oh, I love your cobbler. Everybody does."],
      replies: [
        ok("Thank you. Would you buy one for a Sunday dinner?", "Compliments aren't sales. Ask the first question."),
        no("Thanks. Tell your friends.", "That skips the two questions you came to ask.", ["I will. Good luck with it."]),
        no("I'll give you one free to try.", "Free tells you nothing about what people would pay.", [
          "Free? I'll take it. Thank you, baby.",
        ]),
      ],
      hint: "She likes it. Does she want to buy it?",
    },
    {
      id: "what-pay",
      say: ["Maybe. What does it cost?"],
      replies: [
        no("Whatever you want to give me.", "That's not a price, and it makes her guess.", ["Oh, I don't know. Ten dollars?"]),
        ok(
          "I'm still setting the price. For a full pan, what would feel fair to you?",
          "Her number is the answer you came for."
        ),
        no("Um, $5? Is that too much?", "Guessing low before the math sells your time short.", ["$5? I'll take two."]),
      ],
      hint: "You came to learn what people would pay. Ask her.",
    },
    {
      id: "follow",
      say: ["For a full pan? Maybe $25. For a holiday, more."],
      replies: [
        no("$25? That's way too low.", "Arguing with an answer stops people telling you the truth.", ["Well, you asked."]),
        no("Great, see you next week.", "Write the answer down, and ask to follow up.", ["See you Sunday."]),
        ok(
          "That helps. Can I write that down, and text you when I take orders for Easter?",
          "Write the answer down, and leave with a next step."
        ),
      ],
      hint: "You got an answer. What do you do with it, and with her?",
    },
  ],
  end: ["Please do. Put me down for one."],
  result: "You said your offer in one sentence, asked both questions, and got a price and a first order.",
  tasks: [
    {
      id: "offer",
      label: "Say your offer in one sentence",
      turns: ["offer"],
      proof: "You said your offer in one sentence: peach cobbler, for Sunday families, from your grandmother's recipe.",
    },
    {
      id: "ask",
      label: "Ask: would you buy it, and what would you pay?",
      turns: ["would-you", "what-pay"],
      proof: "You asked both questions and heard $25 for a full pan.",
    },
    {
      id: "follow",
      label: "Write it down, and set a next step",
      turns: ["follow"],
      proof: "You wrote down her $25 and asked to text her when Easter orders open.",
    },
  ],
  why: "Your first customers already know you. Ask them.",
  takeaway: "Ask three people: would you buy this, and what would you pay? Write down what they say.",
  share: { headline: "First order", detail: "Practiced the 30-second offer and the two questions" },
  yours: "Write your one-sentence offer and ten names. Text one of them before you go to bed.",
};

/* Own It, session 2: hold your price ------------------------------------- */

export const OWN_IT_PRICE: SaySetting = {
  id: "own-it-price",
  title: "Say It: \"That's too much\"",
  intro:
    "You quoted $140 for a yard cleanup: four hours, $20 in bags and dump fees, and your time. Mr. Owens says that's too much. Hold your price, offer a smaller job, or walk away.",
  who: { name: "Mr. Owens", role: "a customer" },
  channel: "In person",
  turns: [
    {
      id: "covers",
      say: ["$140 for the yard? That's too much. The last guy did it for $60."],
      replies: [
        ok(
          "I hear you. My price covers four hours, the bags and the dump fees, and hauling it all away.",
          "Say what the price covers. Calmly."
        ),
        no("Okay, $60 is fine.", "At $60 you work four hours for almost nothing.", [
          "Great. And while you're here, can you trim the hedges too?",
        ]),
        no("Then go call the last guy.", "You can walk away without burning the bridge.", ["Maybe I will."]),
      ],
      hint: "He's comparing a number. Show him what's inside yours.",
    },
    {
      id: "smaller",
      say: ["I still can't do $140 this month."],
      replies: [
        no("Fine, $100 for the whole thing.", "Same work for less teaches him to push.", ["$100? How about $90?"]),
        ok(
          "I understand. For $80, I can do the front yard now, and the back next month.",
          "A smaller job keeps your price whole."
        ),
        no("Everyone charges $140.", "You don't know that, and it isn't the point.", ["Not the guy I used."]),
      ],
      hint: "Change the size of the job, not the price of your time.",
    },
    {
      id: "extra",
      say: ["Hmm. Can you throw in the hedges for that?"],
      replies: [
        no("Sure, no problem.", "Free extra work cuts what you earn an hour.", ["Great. And the gutters?"]),
        no("No. Take it or leave it.", "A flat no with no option can lose a customer you could keep.", [
          "Leave it, then.",
        ]),
        ok(
          "The hedges are another hour. I can add them for $35, or do them next time.",
          "Extra work is extra pay. Say it kindly."
        ),
      ],
      hint: "More work, same price? Your price per hour just dropped.",
    },
    {
      id: "close",
      say: ["Let me think about it."],
      replies: [
        ok(
          "Sure. The $80 front-yard price is good through Friday. Here's my number.",
          "A clear offer with a date, and no begging."
        ),
        no("Please, I really need the work.", "Begging tells him your price can drop.", ["Then do it for $50."]),
        no("If you don't book now, the price goes up.", "Made-up pressure costs you trust.", ["Then I'll find someone else."]),
      ],
      hint: "Leave him something clear to say yes to.",
    },
  ],
  end: ["Friday, then. Front yard for $80. I'll call you."],
  result: "You held your price, offered a smaller job, charged for the extra, and left a clear offer.",
  tasks: [
    {
      id: "explain",
      label: "Say what your price covers",
      turns: ["covers"],
      proof: "You answered \"$60\" by saying what $140 covers: four hours, bags, dump fees and hauling.",
    },
    {
      id: "smaller",
      label: "Offer a smaller job, not a lower price",
      turns: ["smaller", "extra"],
      proof: "You offered the front yard for $80 and priced the hedges at $35 instead of throwing them in.",
    },
    {
      id: "close",
      label: "Leave a clear offer with a date",
      turns: ["close"],
      proof: "You left a clear offer, good through Friday, without begging or pressure.",
    },
  ],
  why: "Every time you drop your price, you pay for the job.",
  takeaway: "Quote your worked-out price to one real customer this week.",
  share: { headline: "Held my price", detail: "Practiced answering \"That's too much\"" },
  yours: "Price your job on the worksheet. Write what it covers in one line, and a smaller job you could offer.",
};

/* Own It, Young Founders: pricing a job to a neighbor -------------------- */

export const OWN_IT_TEEN_PRICE: SaySetting = {
  id: "own-it-teen-price",
  title: "Say It: pricing a job to a neighbor",
  intro:
    "You walk dogs after school: $12 for a 30-minute walk. Your parent knows who you're talking to. Mrs. Park next door asks what you charge.",
  who: { name: "Mrs. Park", role: "your neighbor" },
  channel: "In person",
  rules: [
    "A teen can sign a contract in California but can cancel it before 18 or soon after, so suppliers and banks often want a parent on it.",
    "Payment apps have their own rules: some teen accounts can't take payment for goods or services. Cash, pre-orders or a parent-held account are the simple routes.",
  ],
  turns: [
    {
      id: "price",
      say: ["Your mom said you're walking dogs now. What do you charge?"],
      replies: [
        no("Um, whatever you think is fair?", "That hands her your price. Know it before you knock.", [
          "Oh. How about $5 a walk?",
        ]),
        ok("$12 for a 30-minute walk. I can do weekdays after school.", "Say the price plainly, with what she gets."),
        no("Depends. How much do you have?", "It sounds like the price changes with who's asking.", [
          "That's an odd thing to ask your neighbor.",
        ]),
      ],
      hint: "You already worked out your price. Say it.",
    },
    {
      id: "too-much",
      say: ["$12? That's a lot for a kid walking a dog."],
      replies: [
        no("I'm not a kid.", "Taking it personally pulls the talk off the price.", ["Okay, okay. Still seems like a lot."]),
        no("Fine. $5.", "Dropping that fast means working for less than your time.", ["Great. Can you do weekends too?"]),
        ok(
          "I get it. I'm on time, I text you a photo after every walk, and I clean up after him. That's what $12 covers.",
          "Say what she's paying for, calmly."
        ),
      ],
      hint: "Show her what she gets for $12.",
    },
    {
      id: "smaller",
      say: ["I don't need five days a week, though."],
      replies: [
        ok("Then how about three walks: Monday, Wednesday and Friday, for $36 a week?", "A smaller job at the same price per walk."),
        no("Okay, I'll do five for the price of three.", "That's two walks for free.", ["Deal."]),
        no("Then never mind.", "She just told you what she does want.", ["Oh. Okay."]),
      ],
      hint: "Fewer walks is still a job.",
    },
    {
      id: "pay",
      say: ["Okay. How do I pay you?"],
      replies: [
        no("You can pay me whenever.", "No set day makes it easy to forget, for both of you.", ["Okay. I'll remember. Probably."]),
        no("Just send it to my teen account on my payment app.", "Some teen app accounts can't take pay for a job. Check first.", [
          "Which app is that? Are you sure it takes payments?",
        ]),
        ok(
          "Cash every Friday works. My mom can be on the text too, so we're all clear.",
          "A simple way to pay, with a parent in the loop."
        ),
      ],
      hint: "Keep it simple, and keep your parent in it.",
    },
  ],
  end: ["Cash on Fridays it is. Start Monday? I'll text your mom."],
  result: "You named your price, held it, offered three walks a week, and set a simple way to get paid.",
  tasks: [
    {
      id: "price",
      label: "Say your price plainly",
      turns: ["price"],
      proof: "You said your price plainly: $12 for a 30-minute walk.",
    },
    {
      id: "hold",
      label: "Hold the price, offer a smaller job",
      turns: ["too-much", "smaller"],
      proof: "You held $12 a walk and offered three walks a week for $36.",
    },
    {
      id: "pay",
      label: "Set how you get paid, with a parent in the loop",
      turns: ["pay"],
      proof: "You set cash on Fridays, with your parent on the text.",
    },
  ],
  why: "Your time is worth a real price, at any age.",
  takeaway: "Say your price out loud to a parent. Then quote it to one neighbor they OK.",
  share: { headline: "$36 a week", detail: "Practiced pricing a job to a neighbor" },
  yours: "Write your price, what it covers, a smaller job you could offer, and how you'll get paid. Show a parent.",
};
