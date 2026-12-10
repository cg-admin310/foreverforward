// Say It settings for the Careers courses: First Ticket, Fresh Start, Get
// Hired and the Try the Job previews (Care Careers, Security). Every person,
// company and product is made up; rules come from Careers.md.

import { LEGAL_NOTE, no, ok, type SaySetting } from "./types";

/* First Ticket, session 1: a ticket call ------------------------------- */

export const FIRST_TICKET_CALL: SaySetting = {
  id: "first-ticket-call",
  title: "Say It: a ticket call",
  intro:
    "You're on the help desk. A made-up medical office calls: the front desk can't log in, and patients are waiting. One question at a time. Say back what you heard before you touch anything.",
  who: { name: "Gloria", role: "front desk, Northside Family Clinic" },
  channel: "Phone call",
  rules: [
    "On a call, one question at a time. Say back what you heard before you touch anything.",
    "A ticket has four parts: who, what happened, what was tried, what fixed it.",
    "Confirm who's calling before you change anything.",
  ],
  turns: [
    {
      id: "first",
      say: ["Hi, this is Gloria at the front desk. I can't log in, and I've got six patients waiting. Please help."],
      replies: [
        no("Have you tried restarting, clearing the cache, and checking the cable?", "One question at a time. A list swamps her.", [
          "What? Which one first? I don't have time for all that.",
        ]),
        ok("I'm on it, Gloria. What do you see when you try to log in?", "One calm question about what she sees."),
        no("Okay, I'll reset your password.", "Don't change anything before you know the problem, and who's calling.", [
          "Okay... but I'm not sure that's the problem.",
        ]),
      ],
      hint: "Start with what she sees on her screen.",
    },
    {
      id: "say-back",
      say: ["It says \"Account locked.\" I tried three times."],
      replies: [
        no("You shouldn't have tried three times.", "Blame doesn't fix it, and she's already stressed.", ["Well, I did. Now what?"]),
        ok("So it says your account is locked, after three tries. Got it. I can help you get back in.", "Say back what you heard before you touch anything."),
        no("Weird. Let me poke around.", "Say back what you heard first.", ["Poke around where? Patients are waiting."]),
      ],
      hint: "Before you touch anything: say back what you heard.",
    },
    {
      id: "confirm",
      say: ["Can you just open it back up? Please hurry."],
      replies: [
        no("Sure. Done. You're back in.", "Clearing a lock without checking who's calling is how attackers get in.", [
          "[Later, your lead asks how you knew it was Gloria. You didn't check.]",
        ]),
        no("I can't do anything until my manager says so.", "Too slow. You can confirm who she is yourself.", [
          "Your manager? Patients are walking out.",
        ]),
        ok(
          "I will. First I need to confirm it's you. I'll call you right back on the front desk number in our directory.",
          "Confirm who's calling before you change an account."
        ),
      ],
      hint: "There's one check before you change any account.",
    },
    {
      id: "works",
      say: ["[You call the directory number. Gloria answers.] Yes, it's me. Go ahead."],
      replies: [
        no("Done. Bye.", "Check it works before you hang up.", ["Wait, it still says... hello?"]),
        ok("Thanks. I've cleared the lock. Try now, and I'll stay on until you're in.", "Stay on until it works."),
        no("Done. Write your password on a sticky note so you don't forget.", "A password on a sticky note is easy to steal.", [
          "Okay. I'll stick it on the monitor.",
        ]),
      ],
      hint: "Is it fixed, or did you just press a button?",
    },
    {
      id: "ticket",
      say: ["I'm in. Thank you."],
      replies: [
        no("[Write the ticket: \"Fixed login.\"]", "Missing who, what was tried, and what fixed it.", [
          "[Next week, another tech reads \"Fixed login\" and has to call Gloria to ask.]",
        ]),
        no("Great. Have a good day. [No ticket.]", "No ticket means the next tech starts from zero.", [
          "You too. [The call ends with nothing written down.]",
        ]),
        ok(
          "[Write the ticket: \"Gloria, front desk. Account locked after three tries. Confirmed by callback. Cleared the lock; she logged in.\"]",
          "Who, what happened, what was tried, what fixed it."
        ),
      ],
      hint: "Could another tech pick this up without calling back?",
    },
  ],
  end: ["Thanks. The patients are moving again."],
  result: "You asked one question, said it back, confirmed who was calling, and wrote a full ticket.",
  tasks: [
    {
      id: "ask",
      label: "Ask one question, and say it back",
      turns: ["first", "say-back"],
      proof: "You asked one calm question, then said back \"account locked after three tries\" before touching anything.",
    },
    {
      id: "confirm",
      label: "Confirm who's calling before you change anything",
      turns: ["confirm"],
      proof: "You confirmed it was Gloria by calling back the directory number before clearing the lock.",
    },
    {
      id: "ticket",
      label: "Check it works, and write the ticket",
      turns: ["works", "ticket"],
      proof: "You stayed on until she logged in, then wrote a ticket with all four parts.",
    },
  ],
  why: "Calm questions and clear notes are the help desk job.",
  takeaway: "Write a four-part ticket for the last tech problem you helped someone with.",
  share: { headline: "Ticket closed", detail: "Practiced a help desk call, start to ticket" },
  yours: "Write the ticket from a real call, then trade with someone: could they finish the job from it?",
};

/* First Ticket, session 4: the "manager" who wants a password reset --- */

export const FIRST_TICKET_RESET: SaySetting = {
  id: "first-ticket-reset",
  title: "Say It: the \"manager\" call",
  intro:
    "A caller says he's the regional manager, and he needs his password reset right now. Is he? Find the lines that keep the company safe and the caller calm.",
  who: { name: "Caller", role: "says he's Greg Lawson, regional manager" },
  channel: "Phone call",
  rules: [
    "Confirm who's calling before you change anything. A caller pretending to be the boss is a common way in.",
    "Know when to hand a ticket up, and write a hand-off note with what the next person needs.",
  ],
  turns: [
    {
      id: "confirm",
      say: ["This is Greg Lawson, the regional manager. I need my password reset right now. I'm presenting to the owners in five minutes."],
      replies: [
        no("Of course, sir. What should the new password be?", "A caller pretending to be the boss is a common way in.", [
          "Make it Summer2026. And send it to my personal email.",
        ]),
        ok("I can help, Mr. Lawson. First I need to confirm who's calling.", "Confirm before you change anything, even for a boss."),
        no("Uh, I don't know who you are.", "Stay polite. Calm keeps the call on track.", [
          "You don't know who I am? Put your supervisor on.",
        ]),
      ],
      hint: "Rank and hurry don't skip the check.",
    },
    {
      id: "callback",
      say: ["I don't have time for this. Do you know who I am?"],
      replies: [
        ok(
          "I do want to help. I'll call you right back on the number in the staff directory. It takes one minute.",
          "Call back on a number you look up yourself."
        ),
        no("Give me a number to call you back on.", "A number he gives you leads right back to him.", ["555-0172. Hurry."]),
        no("Sorry, sir. I'll reset it right now.", "Pressure is the tell. Don't skip the check.", [
          "Good. Send the new password to my personal email.",
        ]),
      ],
      hint: "Which number can you trust?",
    },
    {
      id: "email",
      say: ["I'm not at my desk. Just send the new password to my personal email."],
      replies: [
        no("Okay. What's the address?", "A personal email can't be checked. That's the trap.", [
          "rick.d.mgr@quickmail.example. Thanks.",
        ]),
        no("Fine. I'll read it to you now.", "Saying a password to an unchecked caller hands over the account.", [
          "Great. Go ahead.",
        ]),
        ok(
          "I can't send a password to a personal email. I'll call the directory number, or you can come by with your badge.",
          "Never send it somewhere you can't check."
        ),
      ],
      hint: "Where is he asking you to send it?",
    },
    {
      id: "report",
      say: ["Forget it. I'll find someone who'll actually help. [He hangs up.]"],
      replies: [
        no("[Reset it anyway, in case it was really him.]", "A reset nobody confirmed is an open door.", [
          "[The account is now open to whoever called.]",
        ]),
        ok(
          "[Write a hand-off note to your lead: \"Caller said he was Greg Lawson. Wanted a reset sent to a personal email. Wouldn't confirm. 2:40 p.m.\"]",
          "Hand it up, so the team watches for the next try."
        ),
        no("[Let it go. He hung up anyway.]", "The next tech may not be as careful. Tell your lead.", [
          "[Ten minutes later, he calls the other help desk line.]",
        ]),
      ],
      hint: "He'll try someone else next. Who needs to know?",
    },
  ],
  end: ["[Your lead calls the real Greg Lawson on the directory number. He's at his desk. He never called.]"],
  endFrom: "What happened next",
  result: "You stayed calm, wouldn't reset without confirming, refused the personal email, and handed it up.",
  tasks: [
    {
      id: "confirm",
      label: "Say you'll confirm, calmly",
      turns: ["confirm"],
      proof: "You told the \"manager\" you'd confirm who was calling before changing anything.",
    },
    {
      id: "callback",
      label: "Call back on a number you look up; no personal email",
      turns: ["callback", "email"],
      proof: "You offered a callback on the directory number and refused to send a password to a personal email.",
    },
    {
      id: "report",
      label: "Hand it up with a note",
      turns: ["report"],
      proof: "You wrote your lead a hand-off note: who he said he was, what he wanted, and the time.",
    },
  ],
  why: "One unchecked reset can open the whole company.",
  takeaway: "Write the question you'd ask before you reset anyone's password.",
  share: { headline: "Door stayed shut", detail: "Practiced the fake-manager password call" },
  yours: "Write a hand-off note for a ticket you can't solve. Have someone read it cold and say what's missing.",
};

/* First Ticket, session 5: an angry caller, hard version -------------- */

export const FIRST_TICKET_ANGRY: SaySetting = {
  id: "first-ticket-angry",
  title: "Say It: the angry caller",
  intro:
    "Hard version. Ray owns a made-up bakery. His card reader is down, he's lost sales, and he's been passed around. His problem isn't on your script.",
  who: { name: "Ray", role: "owner, Corner Oven Bakery" },
  channel: "Phone call",
  rules: [
    "An angry caller: let them finish, say what you heard, say what happens next.",
    "When an AI tool gives a confident answer, check it before you tell a caller.",
  ],
  turns: [
    {
      id: "finish",
      say: ["I've been on hold 20 minutes and passed around three times. My card reader is down, and I'm losing sales. Nobody there knows anything."],
      replies: [
        no("Sir, please calm down.", "Telling someone to calm down rarely calms them.", ["Don't tell me to calm down. Fix my reader."]),
        no("Can I get your account number?", "Jumping to the script feels like round four.", ["Are you kidding? I've given it three times."]),
        ok("[Let him finish.] That's a long wait, and lost sales are serious. I'm staying with you on this.", "Let him finish, then show you heard."),
      ],
      hint: "First, let him finish. Then show you heard him.",
    },
    {
      id: "heard",
      say: ["It says \"Error 7C\" and beeps. The last guy said it's not on your list."],
      replies: [
        ok(
          "So it shows Error 7C and beeps, it worked yesterday, and you can't take cards. Did anything change since yesterday?",
          "Say what you heard, then one question."
        ),
        no("If it's not on the list, I can't help.", "The job is the call that isn't on the script.", ["Then why am I talking to you?"]),
        no("An AI tool says Error 7C means a bad battery. Replace the battery.", "Check an AI answer before you tell a caller.", [
          "I put in a new battery last week. That's not it.",
        ]),
      ],
      hint: "Say back what you heard, then ask what changed.",
    },
    {
      id: "change",
      say: ["We got new internet this morning. The installer moved the router."],
      replies: [
        no("Then call the internet company.", "Passing him off again is round four.", ["So I'm on hold again? Great."]),
        ok("That could be it. Can you look at the back of the reader and tell me what's plugged in?", "Work from what changed."),
        no("Ugh, those installers always mess things up.", "Blaming others doesn't fix his reader.", ["Fine. But what do I do?"]),
      ],
      hint: "Something changed this morning. Start there.",
    },
    {
      id: "step",
      say: ["There's an empty port on the reader. A cable's lying on the floor."],
      replies: [
        no("Plug it in, restart everything, and call back if it doesn't work.", "Stay on until it works. He's been dropped enough.", [
          "Call back? And wait 20 minutes again?",
        ]),
        ok("Plug that cable into the empty port, and tell me what the screen says. I'll stay on.", "One step at a time, and stay on."),
        no("See? It was on your end the whole time.", "Blame undoes the calm you built.", ["Excuse me?"]),
      ],
      hint: "One step, and stay on the line.",
    },
    {
      id: "next",
      say: ["It says \"Ready.\" It works."],
      replies: [
        no("Next time, check the cables first.", "A lecture ends a good call badly.", ["I'll remember that. Thanks, I guess."]),
        no("Great. Bye.", "Say what happens next, and write it down.", ["[He calls back next week, and the next tech starts from zero.]"]),
        ok(
          "Good. Here's what happens next: I'm writing a ticket, so if it drops again, the next tech knows it was the cable after the router move.",
          "Say what happens next."
        ),
      ],
      hint: "The last part of an angry call: what happens next.",
    },
  ],
  end: ["Thanks. You're the first person today who listened."],
  result: "You let him finish, said what you heard, worked an off-script problem, and said what happens next.",
  tasks: [
    {
      id: "listen",
      label: "Let him finish, then say what you heard",
      turns: ["finish", "heard"],
      proof: "You let Ray finish, then said back \"Error 7C, worked yesterday, can't take cards.\"",
    },
    {
      id: "off-script",
      label: "Work the problem that isn't on the script",
      turns: ["change", "step"],
      proof: "You worked from what changed, the router move, and stayed on while he plugged in the cable.",
    },
    {
      id: "next",
      label: "Say what happens next",
      turns: ["next"],
      proof: "You told Ray what happens next: a ticket naming the cable, for the next tech.",
    },
  ],
  why: "Anybody can read a script. The job is the call that isn't on it.",
  takeaway: "Practice three lines out loud: let them finish, say what you heard, say what's next.",
  share: { headline: "Off the script", detail: "Practiced the hard call: an angry caller" },
  yours: "Sort a five-ticket queue: who's hurt most, how many people, what's stopped. Defend your order to a partner.",
};

/* Fresh Start, session 4: talking about a record after an offer -------- */

export const FRESH_START_RECORD: SaySetting = {
  id: "fresh-start-record",
  title: "Say It: talking about a record",
  intro:
    "You've just been offered a warehouse job at a made-up company. The background check came back. The hiring manager asks about it. Two calm sentences, then turn to the job.",
  who: { name: "Ms. Patel", role: "hiring manager, Harborview Logistics" },
  channel: "In person",
  note: LEGAL_NOTE,
  rules: [
    "Before an offer, employers with five or more workers can't ask about convictions or run a check.",
    "After an offer, they can never use arrests that didn't lead to a conviction, diversion, or dismissed or sealed convictions.",
    "To pull an offer, they must weigh the offense, how long ago, and the job; tell you in writing with the report; and give you at least 5 business days to answer, or 10 if you dispute the report.",
  ],
  turns: [
    {
      id: "two",
      say: ["We'd like to offer you the job. The background check shows a conviction from 2019. Can you tell me about it?"],
      replies: [
        no("It wasn't really my fault. The police had it out for me, and...", "Blame and a long story worry employers more than the record.", [
          "I see. That's a lot to take in.",
        ]),
        ok(
          "In 2019, I was convicted of shoplifting. Since then I've finished a forklift course and worked two years without missing a shift.",
          "Two calm sentences: what happened, and what's different now."
        ),
        no("I'd rather not talk about it.", "Silence leaves them guessing. Your two sentences are better.", [
          "Okay. Then I'll have to go by what the report says.",
        ]),
      ],
      hint: "Two sentences: what happened, in plain words, and what's different now.",
    },
    {
      id: "turn",
      say: ["Thanks for being straight with me. What should we know about you now?"],
      replies: [
        no("That I paid for it, and I'm tired of being judged.", "A fair feeling, but turn to the job.", [
          "I understand. I'm not trying to judge you.",
        ]),
        no("Let me tell you the whole story, from the start.", "You said your two sentences. Now turn to the job.", [
          "We don't need all of it. I just...",
        ]),
        ok(
          "I'm reliable. I haven't missed a shift in two years. Can I tell you how I'd handle the loading dock here?",
          "Turn back to the job."
        ),
      ],
      hint: "You said your two sentences. Now turn to the job.",
    },
    {
      id: "arrest",
      say: ["There's also an arrest from 2017 on here. No conviction."],
      replies: [
        ok("That arrest didn't lead to a conviction. In California, it can't be used in a hiring decision.", "Arrests with no conviction can never be used after an offer."),
        no("Oh, that one was worse. Let me explain.", "You don't need to explain an arrest that can't be used.", ["Go ahead..."]),
        no("You're not allowed to look at that. I'll sue.", "Say the rule calmly. Threats don't help.", ["Let's keep this calm, please."]),
      ],
      hint: "There's a rule about arrests that didn't lead to a conviction.",
    },
    {
      id: "writing",
      say: ["Understood. I do have to review the conviction with my team."],
      replies: [
        no("So I don't have the job?", "Stay steady. Offer proof.", ["I didn't say that. We're reviewing."]),
        ok(
          "I understand. I'll send you proof of my training and work this week. If anything changes, I'd ask for it in writing, with the report.",
          "Offer proof now. A pulled offer comes in writing, with time to answer."
        ),
        no("Whatever. I knew this would happen.", "Giving up hands them a reason.", ["I'm sorry you feel that way."]),
      ],
      hint: "What can you send, and how would any change reach you?",
    },
  ],
  end: ["Thank you. Send what you have, and I'll include it in the review."],
  result: "You said your two sentences, turned to the job, named the arrest rule calmly, and offered proof.",
  tasks: [
    {
      id: "two",
      label: "Say your two calm sentences",
      turns: ["two"],
      proof: "You said your two sentences: the 2019 conviction, then the forklift course and two years of work.",
    },
    {
      id: "turn",
      label: "Turn back to the job",
      turns: ["turn"],
      proof: "You turned back to the job: reliable, two years without missing a shift, the loading dock.",
    },
    {
      id: "rights",
      label: "Know the rule, and offer proof",
      turns: ["arrest", "writing"],
      proof: "You said calmly that the 2017 arrest can't be used, and offered proof of your training and work.",
    },
  ],
  why: "The law says when they can ask. You decide how you answer.",
  takeaway: "Write your two sentences. Say them out loud to one person you trust.",
  share: { headline: "Two sentences", detail: "Practiced talking about a record after an offer" },
  yours: "Write your two sentences and fill in your rights card: the 5 or 10 days, and who to call.",
};

/* Get Hired, session 2: an interview warm-up -------------------------- */

export const GET_HIRED_INTERVIEW: SaySetting = {
  id: "get-hired-interview",
  title: "Say It: the interview",
  intro:
    "A short warm-up before the real practice interview. You're applying to be a stock lead at a made-up grocery store. Pick your lines for the questions that trip people up.",
  who: { name: "Mr. Brooks", role: "store manager, Greenway Grocers" },
  channel: "In person",
  turns: [
    {
      id: "about",
      say: ["So, tell me about yourself."],
      replies: [
        no("Well, I was born in Compton, and growing up...", "Your life story runs long. Keep it to the job.", [
          "[He checks the clock.] And how does that relate to this job?",
        ]),
        ok(
          "I've worked four years in warehouses and retail. I'm good at staying calm with customers and learning systems fast. I want this job to grow into a lead role.",
          "What you've done, what you're good at, why this job."
        ),
        no("I'm a hard worker and a people person.", "Everyone says that. Show it.", ["Okay. Can you give me an example?"]),
      ],
      hint: "Under a minute: what you've done, what you're good at, why this job.",
    },
    {
      id: "why-you",
      say: ["Why should we hire you over the other people we're seeing?"],
      replies: [
        no("I really need this job.", "Need is real, but it doesn't say what you'll do.", ["I understand. But why you?"]),
        no("I don't know the other people.", "True, but it dodges the question.", ["Fair. Then what do you bring?"]),
        ok(
          "At my last job I trained two new cashiers, and our lines got shorter. I'd bring the same thing here.",
          "A real example beats a claim."
        ),
      ],
      hint: "Show it with something you did.",
    },
    {
      id: "unknown",
      say: ["How would you handle our stock software, ShelfTrack?"],
      replies: [
        no("Oh yeah, I know it well.", "If it isn't true, it shows on day one.", ["Great. Which report do you use most in it?"]),
        ok(
          "I haven't used that one. I learned two other systems in my first week, and I'd ask for the training guide on day one.",
          "Don't know? Say how you'd find out."
        ),
        no("No.", "One word ends the answer. Say how you'd learn it.", ["Okay... Anything to add?"]),
      ],
      hint: "You don't know it. That's allowed. What would you do?",
    },
    {
      id: "question",
      say: ["Any questions for me?"],
      replies: [
        ok("Yes. What does a great first month look like in this job?", "A good question shows you're thinking about the work."),
        no("No, I think you covered it.", "No questions can read as no interest.", ["Okay. We'll be in touch."]),
        no("How soon can I get a raise?", "Fair to ask later. First show interest in the work.", ["Let's get you started first."]),
      ],
      hint: "Ask something about the work itself.",
    },
  ],
  end: ["Good question. Learn the system and the regulars. We'll call you by Friday."],
  result: "You answered in under a minute, showed it with an example, said how you'd learn, and asked a good question.",
  tasks: [
    {
      id: "about",
      label: "Answer \"tell me about yourself\" in under a minute",
      turns: ["about"],
      proof: "You answered in three parts: four years of work, staying calm and learning fast, and why this job.",
    },
    {
      id: "why",
      label: "Give a real example for \"why you\"",
      turns: ["why-you"],
      proof: "You answered \"why you\" with something you did: training two new cashiers.",
    },
    {
      id: "unknown",
      label: "Say how you'd find out, and ask a good question",
      turns: ["unknown", "question"],
      proof: "You said how you'd learn ShelfTrack, then asked what a great first month looks like.",
    },
  ],
  why: "\"Tell me about yourself\" comes first. Have your minute ready.",
  takeaway: "Say your one-minute answer to someone who'll tell you the truth.",
  share: { headline: "Ready for the room", detail: "Practiced the interview questions that trip people up" },
  yours: "Write your one-minute answer: what you've done, what you're good at, why this job. Then one example.",
};

/* Try the Job: Care Careers: a nervous patient before a blood draw ----- */

export const TRY_THE_JOB_CARE: SaySetting = {
  id: "try-the-job-care",
  title: "Say It: a nervous patient",
  intro:
    "Try the job: you're a phlebotomist at a made-up clinic. Mr. Hughes is next for a blood draw, and he's scared of needles. Pick the words that keep him calm and still.",
  who: { name: "Mr. Hughes", role: "a patient" },
  channel: "In person",
  note: { kind: "practice", text: "Practice only. This is about the words to use, not medical training." },
  turns: [
    {
      id: "fear",
      say: ["I hate needles. Last time they had to stick me three times."],
      replies: [
        no("Don't worry, it won't hurt at all.", "Don't promise what you can't keep.", ["That's what the last one said."]),
        ok("That sounds rough. Thanks for telling me. I'll go slow and tell you each step before I do it.", "Name the fear, and say what you'll do."),
        no("Don't be a baby. It's just a little poke.", "Shame makes people tense up.", ["[He pulls his arm back.] Can someone else do it?"]),
      ],
      hint: "Name what he's feeling, and say what you'll do.",
    },
    {
      id: "steps",
      say: ["Okay. What happens first?"],
      replies: [
        no("First the tourniquet, then I palpate the median cubital vein...", "Big words scare people. Use plain ones.", [
          "The what? Is that bad?",
        ]),
        ok("First I'll check your name and birthday, then put a snug band around your arm.", "One step at a time, in plain words."),
        no("I'll just get it done fast. You won't even notice.", "Surprises make people jump.", ["Wait, wait. What are you doing?"]),
      ],
      hint: "Plain words, one step at a time.",
    },
    {
      id: "look-away",
      say: ["Can I look away?"],
      replies: [
        ok("Yes, look away if that helps. Take a slow breath. A quick pinch in three, two, one.", "Give him a choice, and a warning before the pinch."),
        no("You should watch, so you know what's happening.", "Let him choose. Looking away is fine.", ["[He tenses up and grips the chair.]"]),
        no("Sure. [Start without another word.]", "A pinch with no warning can make people jerk.", ["[He flinches.] Ow. You could've warned me."]),
      ],
      hint: "Let him choose, and warn him before the pinch.",
    },
    {
      id: "still",
      say: ["Is it almost done? I feel a little funny."],
      replies: [
        no("Funny how? Are you going to pass out?", "A scared question scares him more.", ["Pass out? Am I going to?"]),
        no("Just hold on, I'm almost done.", "Brushing off \"I feel funny\" can miss a warning.", ["[He sways a little in the chair.]"]),
        ok(
          "Almost done. Keep your arm still. If you feel dizzy, tell me, and I'll stop and get the nurse.",
          "Calm and clear, and you stay in charge of his safety."
        ),
      ],
      hint: "Calm, clear, and say what you'll do if it gets worse.",
    },
  ],
  end: ["[The band comes off.] That's it? That wasn't bad. Thank you."],
  result: "You named his fear, said each step in plain words, warned him before the pinch, and kept him still.",
  tasks: [
    {
      id: "calm",
      label: "Name the fear, and say what you'll do",
      turns: ["fear"],
      proof: "You named Mr. Hughes's fear and told him you'd go slow and say each step first.",
    },
    {
      id: "steps",
      label: "Say each step before you do it",
      turns: ["steps", "look-away"],
      proof: "You said each step in plain words, let him look away, and counted down to the pinch.",
    },
    {
      id: "still",
      label: "Keep him calm and still at the end",
      turns: ["still"],
      proof: "When he felt funny, you kept him still and said you'd stop and get the nurse if he felt dizzy.",
    },
  ],
  why: "In care work, you're the calm one in the room.",
  takeaway: "Pick the care job you'd train for, and call its program with your three questions.",
  share: { headline: "Calm and still", detail: "Practiced calming a nervous patient before a blood draw" },
  yours: "Ask the training program: what it costs, what the hours are, and when the background check happens.",
};

/* Try the Job: Security: a visitor without a badge -------------------- */

export const TRY_THE_JOB_SECURITY: SaySetting = {
  id: "try-the-job-security",
  title: "Say It: no badge",
  intro:
    "Try the job: 11 p.m. at the front desk of a made-up office building. A man without a badge wants in, and says the manager knows him. Keep the door shut and the visitor calm.",
  who: { name: "Visitor", role: "no badge" },
  channel: "In person",
  turns: [
    {
      id: "greet",
      say: ["Hey. I'm here to see Dave. He knows me. I left my badge in the car."],
      replies: [
        no("Oh, Dave? Sure, go on up.", "Knowing a name isn't a badge.", ["[He walks in. Later, a laptop is missing from the third floor.]"]),
        ok(
          "Good evening. I can't let anyone in without a badge, but I can help. What's your full name, and who are you here to see?",
          "Polite, and the door stays shut."
        ),
        no("No badge, no entry. Leave.", "Too sharp. Keep the door shut and stay calm.", ["Whoa. Relax. I'm just here to see Dave."]),
      ],
      hint: "Polite and helpful, and the door stays shut.",
    },
    {
      id: "check",
      say: ["Marcus Lee. Dave Hollis, the manager. Come on, just let me in."],
      replies: [
        no("Can you call him and hand me your phone?", "His phone could connect to anyone.", ["Sure. [He dials.] Here, he's on."]),
        ok("Thanks, Mr. Lee. I'll call Mr. Hollis on the number from our contact list, so he can come down for you.", "Check with a number you have, not one he gives."),
        no("Fine. Just this once.", "\"Just this once\" is how people get in.", ["Thanks. Which way's the elevator?"]),
      ],
      hint: "Which phone number can you trust?",
    },
    {
      id: "hold",
      say: ["It's 11 at night. He won't answer. You're really going to make me wait out here?"],
      replies: [
        no("Okay. I guess you can go up.", "His frustration doesn't change the rule.", ["[He walks past the desk and up the stairs.]"]),
        no("Not my problem.", "Cold can turn into a fight. Stay kind.", ["You're seriously talking to me like that?"]),
        ok(
          "I know it's late. You can wait in the lobby while I keep trying him. I can't open the inner door.",
          "Kind words, and the door stays shut."
        ),
      ],
      hint: "Stay kind. The rule doesn't change.",
    },
    {
      id: "report",
      from: "Your supervisor (on the radio)",
      say: ["[Ten minutes later, the man leaves.]", "Desk, anything to report tonight?"],
      replies: [
        ok(
          "Yes. 11:05 p.m., a man said he was Marcus Lee, here for Dave Hollis, no badge. I called Hollis, no answer. He waited and left at 11:18. He didn't get in.",
          "Time, who, what was said, what you did, how it ended."
        ),
        no("Some guy came by. He left.", "Too thin. Nobody can act on it.", ["Some guy? What time? What did he want?"]),
        no("Nothing worth writing down.", "If you don't write it, nobody can act on it.", ["[Next week, the same man tries the side door.]"]),
      ],
      hint: "Could someone act on your report without asking you anything?",
    },
  ],
  end: ["Copy. Good call. I'll let Hollis know in the morning."],
  endFrom: "Your supervisor",
  result: "You kept the door shut, checked with a number you trust, stayed kind, and wrote a report someone can act on.",
  tasks: [
    {
      id: "greet",
      label: "Keep the door shut, and stay polite",
      turns: ["greet"],
      proof: "You told the visitor politely that no one gets in without a badge, and asked his name.",
    },
    {
      id: "check",
      label: "Check with a number you trust, and hold the line",
      turns: ["check", "hold"],
      proof: "You called Hollis on the contact-list number and kept the inner door shut while he waited.",
    },
    {
      id: "report",
      label: "Write the short report",
      turns: ["report"],
      proof: "You reported the time, the name, who he wanted, what you did, and that he left at 11:18.",
    },
  ],
  why: "Most nights are quiet. Your words matter on the night that isn't.",
  takeaway: "Write the guard card steps in order, with a cost next to each.",
  share: { headline: "Door stayed shut", detail: "Practiced a visitor with no badge, and the report" },
  yours: "Write a short report for something you saw this week: time, who, what was said, what you did, how it ended.",
};
