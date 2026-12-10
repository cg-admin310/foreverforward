// Say It settings for the Health and life courses: Know Your Numbers and
// Heavy Days (with its teen version). Health settings are education only:
// they practice words, never diagnose or advise treatment. Heavy Days never
// simulates a crisis, and always shows 988. Every person and clinic is made
// up; rules come from Health and life.md.

import { HEALTH_NOTE, HELP_NOTE, no, ok, type SaySetting } from "./types";

/* Know Your Numbers, session 3: book a clinic visit and ask the cost ----- */

export const KNOW_YOUR_NUMBERS_CLINIC: SaySetting = {
  id: "know-your-numbers-clinic",
  title: "Say It: book a visit, ask the cost",
  intro:
    "You haven't seen a doctor since the job with insurance ended. You pick a made-up community health center from the list and call to book a checkup.",
  who: { name: "Lena", role: "front desk, Eastside Community Clinic" },
  channel: "Phone call",
  note: HEALTH_NOTE,
  rules: [
    "Community health centers that get federal funding must lower fees based on what you can pay, and can't turn you away because you can't pay.",
    "Medi-Cal is California's free or low-cost health coverage. Call (800) 541-5555, or your county office, to apply or ask what changed.",
  ],
  turns: [
    {
      id: "ask",
      say: ["Eastside Community Clinic, this is Lena. How can I help you?"],
      replies: [
        no("Um, I think I need to see somebody, maybe.", "Say clearly what you need.", [
          "Okay. Are you a patient here? What's this about?",
        ]),
        ok("Hi. I'd like to book a checkup. I don't have insurance right now.", "What you need, and your coverage, up front."),
        no("How much is a visit? Never mind, I probably can't afford it.", "Don't hang up before you ask about the sliding fee.", [
          "Wait, before you go. Did you want to book?",
        ]),
      ],
      hint: "Say what you need, and whether you have coverage.",
    },
    {
      id: "fee",
      say: ["Okay. Without insurance, a visit is $150."],
      replies: [
        no("$150? I can't do that. Bye.", "Ask about a sliding fee first.", ["Oh, wait, we also have..."]),
        no("Okay. I'll pay the $150.", "Ask about a sliding fee before you agree to a price.", [
          "Great. When would you like to come in?",
        ]),
        ok("Do you have a sliding fee? What do I bring to show my income?", "Funded health centers must lower fees to what you can pay."),
      ],
      hint: "There's a question that can change that price.",
    },
    {
      id: "book",
      say: ["We do. Bring a pay stub or a letter about your income. For a lot of people, it comes out much lower."],
      replies: [
        ok("Thanks. What's the first open appointment?", "Book it while you're on the phone."),
        no("Okay. I'll call back when I'm ready.", "Book now. You can always move it.", ["Sure. Appointments fill up fast, though."]),
        no("Can I just walk in sometime?", "A booked time is sure. Walk-ins can mean long waits.", [
          "You can, but the wait can be hours.",
        ]),
      ],
      hint: "You called to book. Do it now.",
    },
    {
      id: "say-back",
      say: ["Tuesday the 14th at 9:30 a.m. Anything else?"],
      replies: [
        no("No, that's it.", "Say it back, so nothing gets lost.", ["Okay. See you then."]),
        no("I'll remember.", "Write it down, or say it back, while you're on the phone.", ["Okay. See you Tuesday."]),
        ok("Let me say it back: Tuesday the 14th, 9:30, and I bring a pay stub. And your name was Lena?", "Say it back, so nothing gets lost."),
      ],
      hint: "Before you hang up: the day, the time, what to bring.",
    },
  ],
  end: ["That's right. I'm Lena. See you Tuesday the 14th."],
  result: "You asked about the sliding fee, booked the visit, and said back the day, time and what to bring.",
  tasks: [
    {
      id: "ask",
      label: "Say what you need and your coverage",
      turns: ["ask"],
      proof: "You asked for a checkup and said up front that you don't have insurance.",
    },
    {
      id: "fee",
      label: "Ask about the sliding fee",
      turns: ["fee"],
      proof: "You heard $150 and asked about a sliding fee and what to bring to show your income.",
    },
    {
      id: "book",
      label: "Book it, and say it back",
      turns: ["book", "say-back"],
      proof: "You booked Tuesday the 14th at 9:30 and said it back, with the pay stub to bring.",
    },
  ],
  why: "A clinic can lower the price, if you ask.",
  takeaway: "Pick a clinic, write its number, and call to book. Ask: \"Do you have a sliding fee?\"",
  share: { headline: "Booked", detail: "Practiced booking a clinic visit and asking the cost" },
  yours: "Write your clinic's name and number. Your lines: what you need, your coverage, and the sliding fee question.",
};

/* Know Your Numbers, session 4: the doctor visit ------------------------ */

export const KNOW_YOUR_NUMBERS_VISIT: SaySetting = {
  id: "know-your-numbers-visit",
  title: "Say It: the doctor visit",
  intro:
    "You wrote three questions: what does this number mean for me, what do I do first, and when do I come back? The doctor is rushed. Get all three in.",
  who: { name: "Dr. Lin", role: "your doctor" },
  channel: "In person",
  note: HEALTH_NOTE,
  turns: [
    {
      id: "mean",
      say: ["Okay. Your blood pressure today was 148 over 92. Everything else looks fine. Any questions?", "[The doctor's hand is on the door.]"],
      replies: [
        no("No, I'm okay.", "That's when the question comes back to you in the parking lot.", ["Great. See you next year."]),
        ok("Yes, three quick ones. First: what does that number mean for me?", "Say you have three, so the doctor makes room."),
        no("Well, it's a long story. My uncle had a stroke, and back in...", "Lead with your question. Keep it short.", [
          "I'm sorry to hear that. I have a couple of minutes. What's your question?",
        ]),
      ],
      hint: "The hand is on the door. Say how many questions you have.",
    },
    {
      id: "first",
      say: ["It's higher than we'd like. It could be a one-off. We'll keep an eye on it."],
      replies: [
        ok("What do I do first?", "\"Keep an eye on it\" isn't a step yet. Ask for one."),
        no("Okay.", "\"Keep an eye on it\" isn't a plan yet.", ["Okay. Anything else?"]),
        no("Should I just stop eating salt?", "Ask what to do first, instead of guessing.", [
          "That can be part of it. Let's talk about it next time.",
        ]),
      ],
      hint: "Your second question.",
    },
    {
      id: "come-back",
      say: ["Check it at home for two weeks, and bring the readings in."],
      replies: [
        no("Got it. Bye.", "Get the come-back date before you leave.", ["Bye now. The front desk can help you."]),
        ok("When do I come back?", "A date makes the plan real."),
        no("Can I skip that? I'm really busy.", "Home readings help the doctor check the office number.", [
          "It really helps me. Even a few days would be good.",
        ]),
      ],
      hint: "One question left.",
    },
    {
      id: "say-back",
      say: ["In four weeks. The front desk will book it."],
      replies: [
        no("Okay. I'll figure out the rest.", "Say it back, so you both agree.", ["Okay. Take care."]),
        ok("Let me say it back: check it at home for two weeks, bring the readings, come back in four weeks.", "Saying it back catches anything you misheard."),
        no("I'll remember.", "Say it back now, while the doctor's here.", ["Okay. See you in four weeks."]),
      ],
      hint: "Before the door closes: say the plan back.",
    },
  ],
  end: ["That's it exactly. See you in four weeks."],
  result: "You got all three questions in before the door closed, and said the plan back.",
  tasks: [
    {
      id: "mean",
      label: "Stop the doctor for your questions",
      turns: ["mean"],
      proof: "You said you had three questions and asked what 148 over 92 means for you.",
    },
    {
      id: "three",
      label: "Ask what to do first, and when to come back",
      turns: ["first", "come-back"],
      proof: "You asked what to do first and when to come back, and got a step and a date.",
    },
    {
      id: "say-back",
      label: "Say the plan back",
      turns: ["say-back"],
      proof: "You said the plan back: two weeks of home readings, then back in four weeks.",
    },
  ],
  why: "Your questions matter most before the doctor leaves the room.",
  takeaway: "Write your three questions, most important first. Practice saying them out loud.",
  share: { headline: "All three in", detail: "Practiced getting three questions in at a rushed visit" },
  yours: "Write your top three questions, most important first. Bring your medicines, or a list, and any home readings.",
};

/* Heavy Days, session 4: ask a supervisor for a schedule change -------- */

export const HEAVY_DAYS_SCHEDULE: SaySetting = {
  id: "heavy-days-schedule",
  title: "Say It: ask for a schedule change",
  intro:
    "Your mom has appointments on Thursdays for two months, and you're her ride. Your coworker Kim said she'd trade. One problem, one first step: ask your supervisor.",
  who: { name: "Tony", role: "your supervisor" },
  channel: "In person",
  note: HELP_NOTE,
  turns: [
    {
      id: "ask",
      say: ["You wanted to see me? I've got five minutes."],
      replies: [
        no("Everything's just a lot right now. I don't know.", "What you feel is real, but he needs the ask.", [
          "Okay... what do you need from me?",
        ]),
        ok(
          "Thanks. Can I switch my Thursday shift to Saturday for the next two months?",
          "One clear ask, with how long."
        ),
        no("I can't do Thursdays anymore.", "That sounds like a no, not an ask.", ["That's a problem. Thursdays are busy."]),
      ],
      hint: "One problem, one ask. Say what you want and for how long.",
    },
    {
      id: "why",
      say: ["What's the change for?"],
      replies: [
        ok("My mom has appointments on Thursdays, and I'm her ride. It's for two months.", "Say what's needed. You don't owe every detail."),
        no("Honestly, it's a long story. My mom, my car, my landlord, all of it.", "Too much at once. Name the one reason.", [
          "That's a lot. What does it mean for your shifts?",
        ]),
        no("Does it matter? Just say yes or no.", "Short with your boss makes yes harder.", [
          "It matters if I'm the one covering Thursdays.",
        ]),
      ],
      hint: "One reason, short.",
    },
    {
      id: "fix",
      say: ["Saturdays are full. I'd have to find someone for Thursday."],
      replies: [
        no("That's not my problem.", "Helping him solve it helps you get it.", ["Then I can't promise anything."]),
        no("Never mind. Forget it.", "One hard answer isn't a no. Offer an option.", ["Okay. Let me know if anything changes."]),
        ok("Kim said she'd trade her Saturday for my Thursday. Would that work?", "Bring a fix, not just the problem."),
      ],
      hint: "You already have an option. Offer it.",
    },
    {
      id: "step",
      say: ["If Kim's good with it, I'm good with it."],
      replies: [
        ok("Thanks. I'll check with Kim today and email you both, so it's on the schedule.", "A first step today, in writing."),
        no("Great, thanks.", "Without writing, the schedule can miss it.", ["Sure. Remind me if I forget."]),
        no("So it's done?", "It isn't done until Kim says yes. Take the first step.", ["Not until Kim says yes."]),
      ],
      hint: "What's the first step, and when?",
    },
  ],
  end: ["Sounds good. Send it, and I'll update the schedule."],
  result: "You made one clear ask, brought a fix, and set a first step for today.",
  tasks: [
    {
      id: "ask",
      label: "Make one clear ask, with one reason",
      turns: ["ask", "why"],
      proof: "You asked to switch Thursdays to Saturdays for two months, with one short reason.",
    },
    {
      id: "fix",
      label: "Bring a fix, not just the problem",
      turns: ["fix"],
      proof: "When Saturdays were full, you offered the trade with Kim.",
    },
    {
      id: "step",
      label: "Set a first step, in writing",
      turns: ["step"],
      proof: "You set a first step for today: check with Kim, then email you both.",
    },
  ],
  why: "One clear ask can take a weight off your week.",
  takeaway: "Work one real problem through the five steps. Write the first step with a day and time.",
  share: { headline: "Asked, and sorted", detail: "Practiced asking a supervisor for a schedule change" },
  yours: "Name one problem, list your options, pick one, and write the first step with a day and time.",
};

/* Heavy Days, session 5: asking for help ------------------------------- */

export const HEAVY_DAYS_ASK_HELP: SaySetting = {
  id: "heavy-days-ask-help",
  title: "Say It: telling your doctor",
  intro:
    "You're at a checkup for something else. For two months you've felt low and haven't slept well. You decided to say it today: \"I've been having a hard time.\"",
  who: { name: "Dr. Ruiz", role: "your doctor" },
  channel: "In person",
  note: HELP_NOTE,
  rules: [
    "In LA County, the Help Line, (800) 854-7771, is open all day, every day.",
    "Medi-Cal covers therapy. There's no wrong door: the clinic or plan you reach first must get you care without delay.",
    "Insurance through work: call the number on your card. Ask which in-network therapists are taking new patients, and what your copay is.",
  ],
  turns: [
    {
      id: "say",
      say: ["So, anything else today before I let you go?"],
      replies: [
        no("Just tired, I guess. Work stuff.", "Making it small makes it easy to miss.", ["Rest up. Let's see how you feel next time."]),
        ok("Yes. I've been having a hard time. Low mood and bad sleep, for about two months.", "Say it plainly: what, and how long."),
        no("No, I'm good.", "Many people stop here. This is a good place to say it.", ["Okay. See you next time."]),
      ],
      hint: "This is the moment you planned. Say what, and how long.",
    },
    {
      id: "what-changed",
      say: ["I'm sorry to hear that. It happens to a lot of people. How is it affecting your days?"],
      replies: [
        no("It's fine. I can handle it.", "Taking it back closes the door you just opened.", ["Okay. Let me know if it gets worse."]),
        no("I don't know. Forget I said anything.", "You said the hard part. Keep going.", ["It's okay. We have a few minutes."]),
        ok(
          "I'm snapping at my kids, and I've stopped calling people back. I'd like to talk to someone.",
          "Say what's changed, and what you want."
        ),
      ],
      hint: "Say what's different in your days, and what you'd like.",
    },
    {
      id: "follow",
      say: ["I can refer you to a counselor. Some of them have a wait."],
      replies: [
        ok("Thank you. How long is the wait, and who do I call if I haven't heard back in a week?", "Ask what happens next, so it doesn't stall."),
        no("Okay. They'll call me.", "The first number may not call back. Get one to follow up.", ["Yes, they should call you."]),
        no("A wait? Never mind, then.", "A wait isn't a no. Get on the list.", ["Are you sure? Let's at least get you on the list."]),
      ],
      hint: "What if nobody calls back?",
    },
    {
      id: "save",
      say: [
        "About two weeks. Call this number if you don't hear back.",
        "And if things get worse, or you need help right away, call or text 988.",
      ],
      replies: [
        no("I don't think I'll ever need 988.", "Hope not. Saving it costs nothing.", ["I hope not. Save it anyway."]),
        ok("Okay. I'll save both numbers in my phone now, before I leave.", "Save them now, while you're here."),
        no("I'll look them up later.", "Later is easy to miss. Save them now.", ["Okay. They're on your visit summary too."]),
      ],
      hint: "Two numbers. Where will they be when you need them?",
    },
  ],
  end: ["Good. I'll see you in a month, and we'll check in on how it's going."],
  result: "You said it plainly, asked to talk to someone, and left with a next step and two numbers saved.",
  tasks: [
    {
      id: "say",
      label: "Say it plainly",
      turns: ["say"],
      proof: "You said it plainly: low mood and bad sleep, for about two months.",
    },
    {
      id: "ask",
      label: "Say what's changed, and ask to talk to someone",
      turns: ["what-changed"],
      proof: "You said what's changed in your days and asked to talk to someone.",
    },
    {
      id: "next",
      label: "Get the next step, and save the numbers",
      turns: ["follow", "save"],
      proof: "You asked who to call if no one calls back, and saved that number and 988 before you left.",
    },
  ],
  why: "Saying \"I've been having a hard time\" opens the door to help.",
  takeaway: "Find one counselor, clinic or plan number, and save it in your phone with 988.",
  share: { headline: "I asked", detail: "Practiced telling a doctor \"I've been having a hard time\"" },
  yours: "Write your route to help: Medi-Cal, your job's plan or a clinic, with the number. Save 988 too.",
};

/* Heavy Days, session 6: supporting a friend who says "I'm done" ------- */

export const HEAVY_DAYS_FRIEND: SaySetting = {
  id: "heavy-days-friend",
  title: "Say It: a friend who says \"I'm done\"",
  intro:
    "Your friend Andre lost his job last month. Today, over coffee, he goes quiet, then says something that worries you. This is practice for the words to ask, not a crisis scene.",
  who: { name: "Andre", role: "your friend" },
  channel: "In person",
  note: HELP_NOTE,
  rules: [
    "Five steps: ask directly about suicide; be there; help keep them safe, with time and distance from anything they could use to hurt themselves; help them connect, to 988 or a professional; follow up.",
    "Never promise to keep it secret. Asking doesn't plant the idea.",
    "If a friend says yes, they are thinking about suicide: stay with them, and call or text 988 together. If a life is in danger now, call 911.",
  ],
  turns: [
    {
      id: "there",
      say: ["Honestly, man, I'm done. With all of it."],
      replies: [
        no("Come on, don't talk like that. You'll be fine.", "Brushing it off tells him to stop talking.", ["Yeah. Forget it."]),
        ok("That sounds heavy. I'm here. What's going on?", "Be there first, and listen."),
        no("Done? Same. Work is killing me too.", "Turning it to you stops him from saying more.", ["Yeah. Everybody's got stuff."]),
      ],
      hint: "Before anything else: be there.",
    },
    {
      id: "ask",
      say: ["Lost the job, rent's late, and Tasha left. I don't see the point anymore."],
      replies: [
        no("You just need a new job, that's all.", "Fixing it skips the question that matters.", ["Like it's that easy."]),
        no("Don't say stuff like that.", "That shuts the door. Ask him straight.", ["Fine. I won't."]),
        ok(
          "When you say you don't see the point, are you thinking about suicide?",
          "Ask directly. Asking doesn't plant the idea."
        ),
      ],
      hint: "You've listened. Now ask him straight.",
    },
    {
      id: "secret",
      say: ["No. Not like that. I'm just so tired of everything going wrong.", "Don't tell anyone I said all this, okay?"],
      replies: [
        ok("I'm glad you told me. I can't promise to keep it secret, but I'm not going anywhere.", "Never promise to keep it secret."),
        no("I promise. It stays between us.", "Never promise secrecy. He may need more help than you.", ["Thanks. Let's just drop it."]),
        no("Okay, but you're kind of scaring me.", "Keep it about him. Stay steady.", ["Sorry. I shouldn't have said anything."]),
      ],
      hint: "There's one promise you never make.",
    },
    {
      id: "connect",
      say: ["I don't even know who I'd talk to."],
      replies: [
        no("Just talk to me. You don't need anybody else.", "You're one support. Help him reach more.", ["Yeah, I guess."]),
        ok(
          "You can call or text 988. It's free and confidential. Or I'll sit with you while you call your doctor.",
          "Help him connect to 988 or a professional."
        ),
        no("Look it up. There's a ton of stuff online.", "Give him a real number, and offer to stay.", ["Maybe later."]),
      ],
      hint: "Help him connect: a number, and you beside him.",
    },
    {
      id: "follow",
      say: ["Maybe. Not tonight."],
      replies: [
        no("You have to call tonight.", "Pushing can make him pull away. Set a time to check in.", [
          "Don't tell me what I have to do.",
        ]),
        ok("Okay. I'll check on you tomorrow at lunch. If it gets worse, call me or 988 any time.", "Follow up, with a time."),
        no("Okay. Let me know if you need anything.", "He may not reach out. You reach out.", ["Yeah. Sure."]),
      ],
      hint: "The last step: follow up. When?",
    },
  ],
  end: ["Alright. Lunch. Thanks for asking, man."],
  result: "You were there, asked directly, didn't promise secrecy, pointed him to 988, and set a time to check in.",
  tasks: [
    {
      id: "ask",
      label: "Be there, and ask directly",
      turns: ["there", "ask"],
      proof: "You listened first, then asked Andre directly if he was thinking about suicide.",
    },
    {
      id: "secret",
      label: "Don't promise to keep it secret",
      turns: ["secret"],
      proof: "You told him you can't promise secrecy, and that you're not going anywhere.",
    },
    {
      id: "connect",
      label: "Help him connect, and follow up",
      turns: ["connect", "follow"],
      proof: "You gave him 988, offered to sit with him, and set a check-in for lunch tomorrow.",
    },
  ],
  why: "The right words can help a friend on a hard day.",
  takeaway: "Write down your two people, and save 988 in your phone.",
  share: { headline: "I asked", detail: "Practiced the words to support a friend" },
  yours: "Finish \"My Hard Days Plan\": your two people, your help numbers, and your if-then plan.",
};

/* Heavy Days teen version: telling a trusted adult --------------------- */

export const HEAVY_DAYS_TEEN_ADULT: SaySetting = {
  id: "heavy-days-teen-adult",
  title: "Say It: telling a trusted adult",
  intro:
    "For a few weeks you haven't slept well, and you feel down most days. Your aunt Dee picks you up from practice. You decided to tell her.",
  who: { name: "Aunt Dee", role: "your aunt" },
  channel: "In person",
  note: HELP_NOTE,
  rules: [
    "988 works the same for teens: call, text or chat, free and confidential. Spanish: call and press 2, or text AYUDA to 988.",
    "Your school counselor or wellness center is a place to start. Ask where they are and when they're open.",
  ],
  turns: [
    {
      id: "open",
      say: ["You've been quiet all week. Everything good?"],
      replies: [
        ok("Not really. Can I talk to you about something? It's been a hard few weeks.", "Open the door. Say it's been hard."),
        no("Yeah, I'm fine.", "That keeps it inside. She asked, so tell her.", ["Okay. You know where to find me."]),
        no("Why does everybody keep asking me that?", "Snapping pushes away the person checking on you.", ["Whoa. Okay. Just asking."]),
      ],
      hint: "She just opened the door. Walk through it.",
    },
    {
      id: "changed",
      say: ["Of course. What's going on?"],
      replies: [
        no("Nothing. It's dumb.", "If it's weighing on you, it isn't dumb.", ["If it's bugging you, it's not dumb."]),
        no("School, I guess.", "Too small to help with. Say what's changed.", ["School's tough. Study a bit more, you'll be fine."]),
        ok("I can't sleep, I feel down most days, and I've stopped hanging out with anyone.", "Say what's changed. That's what helps an adult help."),
      ],
      hint: "Say what's different lately.",
    },
    {
      id: "again",
      say: ["Oh, everybody your age is stressed. You'll be fine."],
      replies: [
        no("Yeah, you're right. Never mind.", "One brush-off isn't the end. Say it again.", ["Good. Want to grab some food?"]),
        ok("Maybe. But this feels different. It's been weeks. I think I need to talk to someone.", "If they brush it off, say it again, clearly."),
        no("You never listen to me.", "Fair to be hurt. Say it again, clearly.", ["That's not true. I'm listening right now."]),
      ],
      hint: "Adults brush things off sometimes. Say it again.",
    },
    {
      id: "ask",
      say: ["Okay. I hear you. What would help?"],
      replies: [
        no("I don't know. Nothing, probably.", "Name one thing, even something small.", ["Well, think about it, okay?"]),
        no("Just don't tell my mom.", "Asking for secrets makes help harder to get.", [
          "I can't promise that. But we'll figure it out together.",
        ]),
        ok("Can you come with me to see the school counselor this week?", "Ask for one specific thing."),
      ],
      hint: "Ask for one thing she can do.",
    },
  ],
  end: ["Yes. Let's go Wednesday. And thank you for telling me."],
  result: "You opened up, said what's changed, said it again when she brushed it off, and asked for one thing.",
  tasks: [
    {
      id: "open",
      label: "Open up, and say what's changed",
      turns: ["open", "changed"],
      proof: "You told your aunt it's been hard, and what's changed: sleep, mood, friends.",
    },
    {
      id: "again",
      label: "Say it again when they brush it off",
      turns: ["again"],
      proof: "When she said you'd be fine, you said it again: it's been weeks, and you want to talk to someone.",
    },
    {
      id: "ask",
      label: "Ask for one specific thing",
      turns: ["ask"],
      proof: "You asked her to come with you to the school counselor this week.",
    },
  ],
  why: "Telling one adult can make a hard stretch lighter.",
  takeaway: "Name one adult you trust, and save 988 in your phone.",
  share: { headline: "I told someone", detail: "Practiced telling a trusted adult" },
  yours: "Write the name of one adult you trust, and your first line: \"It's been a hard few weeks.\"",
};

/* Heavy Days teen version: a friend posts something worrying ----------- */

export const HEAVY_DAYS_TEEN_POST: SaySetting = {
  id: "heavy-days-teen-post",
  title: "Say It: a friend's worrying post",
  intro:
    "Late on a school night, your friend Jay posts: \"tired of all of it. honestly whats even the point.\" This is practice for the words to use, not a crisis scene.",
  who: { name: "Jay", role: "your friend" },
  channel: "Messages",
  note: HELP_NOTE,
  rules: [
    "Five steps: ask directly about suicide; be there; help keep them safe; help them connect, to 988 or a trusted adult; follow up.",
    "Never promise to keep it secret. Asking doesn't plant the idea.",
    "If a friend says yes, they are thinking about suicide: stay with them, tell a trusted adult right away, and call or text 988 together. If a life is in danger now, call 911.",
  ],
  turns: [
    {
      id: "reach",
      say: ["[Jay's post] tired of all of it. honestly whats even the point"],
      replies: [
        no("[Reply on the post] lol same", "A joke in public can make him feel unseen.", ["[Jay deletes the post.]"]),
        ok("[Message Jay privately] hey, saw your post. you ok? I'm here", "Reach out privately, and directly."),
        no("[Scroll past. Someone else will say something.]", "Everyone thinks someone else will. Be the one.", [
          "[The post gets two likes and no replies.]",
        ]),
      ],
      hint: "Reach out where it's just the two of you.",
    },
    {
      id: "ask",
      say: ["idk. everything's just bad. school, home, all of it"],
      replies: [
        ok(
          "that sounds really heavy. when you say whats the point, are you thinking about suicide?",
          "Ask directly. Asking doesn't plant the idea."
        ),
        no("same tho, school is the worst", "Turning it to you stops him from saying more.", ["yeah"]),
        no("you'll be fine, it'll get better", "That can feel like you didn't hear him.", ["sure"]),
      ],
      hint: "You're alone together. Now ask straight out.",
    },
    {
      id: "secret",
      say: ["no not like that. im just really tired of everything", "dont tell anyone ok?"],
      replies: [
        no("ok I won't tell anyone", "Never promise secrecy. A trusted adult may need to know.", ["thanks. forget it"]),
        no("then why'd you post that", "That sounds like blame. Stay kind.", ["forget it. i'll delete it"]),
        ok("glad you told me. I can't promise to keep it secret, but I'm with you", "Never promise to keep it secret."),
      ],
      hint: "There's one promise you never make.",
    },
    {
      id: "connect",
      say: ["who would i even talk to"],
      replies: [
        ok(
          "what about Ms. Cole, the school counselor? I'll walk there with you tomorrow. and you can text 988 any time",
          "Connect him to a trusted adult and to 988."
        ),
        no("just talk to me, that's enough", "You're one support. Help him reach more.", ["ok i guess"]),
        no("idk, google it", "Give a real name or number, and go with him.", ["nah"]),
      ],
      hint: "A real person and a real number.",
    },
    {
      id: "follow",
      say: ["maybe. ok"],
      replies: [
        no("cool. hmu if you need anything", "He may not reach out. You check in.", ["k"]),
        ok("I'll meet you at your locker before first period. text me tonight if you want", "Follow up, with a time and a place."),
        no("you better go or I'm telling everyone", "Threats break trust. Set a time to check in.", ["wow ok. never mind"]),
      ],
      hint: "The last step: follow up. When and where?",
    },
  ],
  end: ["ok. locker. thanks for checking on me"],
  result: "You reached out privately, asked directly, didn't promise secrecy, and set a time to go with him.",
  tasks: [
    {
      id: "reach",
      label: "Reach out privately, and ask directly",
      turns: ["reach", "ask"],
      proof: "You messaged Jay privately and asked him directly if he was thinking about suicide.",
    },
    {
      id: "secret",
      label: "Don't promise to keep it secret",
      turns: ["secret"],
      proof: "You told Jay you can't promise to keep it secret, and that you're with him.",
    },
    {
      id: "connect",
      label: "Connect him to an adult and 988, and follow up",
      turns: ["connect", "follow"],
      proof: "You named the school counselor and 988, and set a time: his locker before first period.",
    },
  ],
  why: "You might be the one who notices. Know what to say.",
  takeaway: "Save 988 in your phone, and find out where your school counselor's office is.",
  share: { headline: "I reached out", detail: "Practiced helping a friend after a worrying post" },
  yours: "Write the name of the trusted adult you'd go to with a friend, and save 988 in your phone.",
};
