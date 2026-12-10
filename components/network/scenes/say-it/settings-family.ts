// Say It settings for the Family and youth courses: Mother Forward, In Your
// Corner and Launch Year. Every person, school and employer is made up; rules
// come from Family and youth.md.

import { LEGAL_NOTE, no, ok, type SaySetting } from "./types";

/* Mother Forward, session 2: asking HR where you'll pump ----------------- */

export const MOTHER_FORWARD_PUMPING: SaySetting = {
  id: "mother-forward-pumping",
  title: "Say It: where will I pump?",
  intro:
    "You go back to work at a made-up warehouse office next month. You'll need to pump. You stop by HR to ask where, and for the written policy.",
  who: { name: "Ms. Alvarez", role: "HR" },
  channel: "In person",
  note: LEGAL_NOTE,
  rules: ["California: break time when you need it, no doctor's note, and a private place that isn't a bathroom."],
  turns: [
    {
      id: "ask",
      say: ["Hi. Welcome back next month. What can I help you with?"],
      replies: [
        no("Um, would it be okay if I maybe pumped sometimes?", "It's not a favor. It's something you're owed.", [
          "I mean, I guess we can figure something out.",
        ]),
        ok(
          "When I'm back, I'll need to pump at work. Where will I pump, and can I have the written policy?",
          "Ask both: the place, and the policy in writing."
        ),
        no("I'll probably just figure it out on my own.", "Asking now means a place is ready on day one.", [
          "Okay. Let us know if you need anything.",
        ]),
      ],
      hint: "Two things to ask for: a place, and a paper.",
    },
    {
      id: "bathroom",
      say: ["Most moms here use the staff bathroom. It has a lock."],
      replies: [
        no("Okay, the bathroom's fine.", "In California, the place can't be a bathroom.", ["Great. The last stall is the biggest."]),
        ok(
          "In California, it has to be a private place that isn't a bathroom. Is there a room that would work?",
          "Say the rule calmly, then ask for a room."
        ),
        no("That's disgusting. I'm going to report you.", "Start with the rule, calmly. Complaints can come later.", [
          "Whoa. I'm trying to help here.",
        ]),
      ],
      hint: "There's a rule about where. Say it calmly.",
    },
    {
      id: "private",
      say: ["Hmm. The small meeting room is free most mornings."],
      replies: [
        no("Only mornings? Then I'll wait till lunch to pump.", "You get break time when you need it, not only at lunch.", [
          "Okay, if that works for you.",
        ]),
        no("I need that room just for me, all day, every day.", "Ask for what you need: private when you're using it.", [
          "We can't give up a whole room. Let me think about it.",
        ]),
        ok(
          "That could work. Can it lock, or have a sign, so it's private when I'm in there? And at other times of day?",
          "Private is the rule. Ask how it will stay private."
        ),
      ],
      hint: "A room is a start. What makes it private, any time you need it?",
    },
    {
      id: "writing",
      say: ["Sure, we can put a lock on it. How often will you need breaks? Will you bring a doctor's note?"],
      replies: [
        no("I'll get a note from my doctor.", "You don't need a doctor's note to pump at work in California.", [
          "Great. Bring it by before you start.",
        ]),
        ok(
          "I'll take a break when I need to pump. I don't need a doctor's note. Can you email me the policy and the room plan?",
          "No note needed. And get it in writing."
        ),
        no("I'll go at lunch so I don't bother anyone.", "You get break time when you need it.", ["That works for us."]),
      ],
      hint: "Two parts of the rule are in her question. Then ask for the paper.",
    },
  ],
  end: ["Fair enough. I'll email you the policy and the room details today."],
  result: "You asked where, held out for a private place that isn't a bathroom, and got it in writing.",
  tasks: [
    {
      id: "ask",
      label: "Ask where, and for the written policy",
      turns: ["ask"],
      proof: "You asked HR where you'll pump and for the written policy, before your first day back.",
    },
    {
      id: "place",
      label: "Hold out for a private place that isn't a bathroom",
      turns: ["bathroom", "private"],
      proof: "You turned down the bathroom and got a meeting room with a lock, any time you need it.",
    },
    {
      id: "writing",
      label: "Get breaks and the policy in writing",
      turns: ["writing"],
      proof: "You said you'll take breaks when you need them, with no doctor's note, and asked for it by email.",
    },
  ],
  why: "Know what you're owed before your first day back.",
  takeaway: "Write your pumping line: where you'll pump, and a request for the written policy.",
  share: { headline: "A room, in writing", detail: "Practiced asking HR where to pump" },
  yours: "Write your pumping line and two questions for an employer, or for your next interview.",
};

/* In Your Corner, session 4: asking for a special education evaluation --- */

export const IN_YOUR_CORNER_EVALUATION: SaySetting = {
  id: "in-your-corner-evaluation",
  title: "Say It: asking for an evaluation",
  intro:
    "Your son Eli is in third grade at a made-up school. He's struggling to read, and it isn't getting better. You stop by the front office.",
  who: { name: "Ms. Grant", role: "front office, Hillview Elementary" },
  channel: "In person",
  note: LEGAL_NOTE,
  rules: [
    "In California, a written request starts the process.",
    "The school has 15 days to send a plan for testing. You get at least 15 days to decide. Then 60 days from your signature to the IEP meeting. School breaks don't count.",
  ],
  turns: [
    {
      id: "ask",
      say: ["Hi. What can I do for you?"],
      replies: [
        ok(
          "My son Eli is in third grade. He's struggling to read, and I'd like to ask for a special education evaluation.",
          "Your child, what you've seen, and the ask."
        ),
        no("Eli's having a hard time. I don't know what to do.", "Without a clear ask, nothing starts.", [
          "Lots of kids struggle in third grade. Have you talked to his teacher?",
        ]),
        no("I want him tested for everything, today.", "Calm and specific gets further than demanding.", [
          "Nobody can be tested today. Let's slow down.",
        ]),
      ],
      hint: "Say who, what you've seen, and the ask, by its name.",
    },
    {
      id: "wait",
      say: ["Let's wait and see. A lot of kids catch up by spring."],
      replies: [
        no("Okay. We'll wait till spring.", "Waiting can cost months. You can ask now.", ["Great. Check back with us then."]),
        ok(
          "I hear you. I'd still like to make the request now, in writing. Who do I give it to?",
          "A written request starts the process. You don't have to wait."
        ),
        no("You don't care about my kid.", "Blame makes it harder to get help.", ["That's not fair. I'm trying to help."]),
      ],
      hint: "\"Wait and see\" is a suggestion, not a rule. What starts the process?",
    },
    {
      id: "written",
      say: ["You can just tell me, and I'll let the principal know."],
      replies: [
        no("Great. Thanks for passing it on.", "Spoken requests are easy to lose.", ["Sure. I'll mention it when I see her."]),
        no("Could you write it up for me?", "Your own written request is your record.", [
          "Oh, I don't really do that. Maybe ask his teacher.",
        ]),
        ok(
          "Thank you. I'll put it in writing too: \"I request a full evaluation for special education,\" with the date and my signature.",
          "Spoken requests get lost. Written ones start the clock."
        ),
      ],
      hint: "Telling her is a start. What makes it count?",
    },
    {
      id: "proof",
      say: ["Okay. Give it to me, and I'll get it to the right people."],
      replies: [
        ok(
          "Thanks. Could you stamp a copy with today's date for me? I'll take a photo of it too.",
          "Proof of the date tells you when the 15 days end."
        ),
        no("Here you go. Bye.", "Keep proof of the day you handed it in.", ["Got it. Have a nice day."]),
        no("So he'll be tested next week?", "The school has 15 days to send a plan for testing, not to test.", [
          "Oh, I couldn't say. That's not up to me.",
        ]),
      ],
      hint: "The clock starts today. How will you prove it?",
    },
  ],
  end: ["Here's your stamped copy. The school will send you a plan for testing."],
  result: "You asked for an evaluation by name, didn't wait and see, and left with a dated copy.",
  tasks: [
    {
      id: "ask",
      label: "Make a clear ask",
      turns: ["ask"],
      proof: "You named your child, what you've seen, and asked for a special education evaluation.",
    },
    {
      id: "written",
      label: "Put the request in writing, now",
      turns: ["wait", "written"],
      proof: "You answered \"let's wait and see\" by putting the request in writing, with the date and your signature.",
    },
    {
      id: "proof",
      label: "Keep proof of the date",
      turns: ["proof"],
      proof: "You asked for a stamped, dated copy, so you know when the school's 15 days end.",
    },
  ],
  why: "You can ask for an evaluation, in writing, today.",
  takeaway: "If you need one, write the request tonight. Take a photo, and set a 15-day reminder.",
  share: { headline: "Request in", detail: "Practiced asking for a special education evaluation" },
  yours: "Write it by hand: your child's name, the school, what you've seen, the request, the date, your signature.",
};

/* In Your Corner, session 5: a ten-minute parent-teacher conference ----- */

export const IN_YOUR_CORNER_CONFERENCE: SaySetting = {
  id: "in-your-corner-conference",
  title: "Say It: ten minutes with the teacher",
  intro:
    "It's conference night. Your daughter Aaliyah's teacher has ten minutes for you. Walk in with three questions. Walk out with a date.",
  who: { name: "Mr. Okafor", role: "Aaliyah's teacher" },
  channel: "In person",
  turns: [
    {
      id: "where",
      say: ["Thanks for coming. I have about ten minutes before my next family."],
      replies: [
        no("So, how's she doing? Is she being good?", "A vague question gets a vague answer.", ["She's a sweet kid. Very social."]),
        no("First, I need to talk about her teacher last year.", "Last year uses up your ten minutes.", [
          "I can't really speak to last year. We have nine minutes.",
        ]),
        ok("Thank you. First question: where is Aaliyah now in reading and math?", "Start with where she is now."),
      ],
      hint: "Your first question: where is my child now?",
    },
    {
      id: "one-thing",
      say: ["She's about half a year behind in reading. Math is on track."],
      replies: [
        ok("What's the one thing to work on first?", "One focus beats a long list."),
        no("Half a year? Why didn't anyone tell me?", "Fair to feel it. But the clock is running.", [
          "It was on the report card. But let's talk about it now.",
        ]),
        no("Okay. Math is fine, so that's good.", "Don't skip past the problem.", ["Yes, math is going well. Any other questions?"]),
      ],
      hint: "Your second question narrows it to one thing.",
    },
    {
      id: "who-when",
      say: ["Reading speed. She reads slowly, so she runs out of time."],
      replies: [
        no("Okay. I'll make her read more.", "Without a plan from both sides and a check date, it fades.", ["Sure, that can help."]),
        ok("What will you do, what can I do at home, and when do we check how it's going?", "Who does what, and a date to check."),
        no("Can you just give her extra time on tests?", "First, the plan to help her read faster.", [
          "That's a bigger conversation. We'd have to talk about a plan.",
        ]),
      ],
      hint: "Your third question: who does what, and when do we check?",
    },
    {
      id: "say-back",
      say: ["I'll do small-group reading with her three days a week. You read with her 15 minutes a night. Let's check in six weeks."],
      replies: [
        no("Sounds good, thanks.", "Without a date and a note, both sides can forget.", ["Great. Thanks for coming."]),
        no("Can we meet again next week to talk more?", "You have a plan. Lock in the date you agreed.", [
          "Next week's full. Let's stick with six weeks.",
        ]),
        ok(
          "Let me say it back: small group three days a week, 15 minutes a night at home, check-in on March 20. I'll email you a note today.",
          "Say it back, and send a note that day."
        ),
      ],
      hint: "Close by saying back what was agreed.",
    },
  ],
  end: ["That's right. March 20. I'll watch for your email."],
  result: "You asked all three questions in ten minutes and walked out with a plan and a date: March 20.",
  tasks: [
    {
      id: "first",
      label: "Ask where she is, and the one thing to work on",
      turns: ["where", "one-thing"],
      proof: "You asked where Aaliyah is now and the one thing to work on: reading speed.",
    },
    {
      id: "plan",
      label: "Ask who does what, and when you check",
      turns: ["who-when"],
      proof: "You asked what the teacher will do, what you can do at home, and when you'll check.",
    },
    {
      id: "say-back",
      label: "Say it back, with a date",
      turns: ["say-back"],
      proof: "You said the plan back with a date, March 20, and said you'd send a note that day.",
    },
  ],
  why: "Ten minutes is enough, if you walk in with a plan.",
  takeaway: "Write your three questions, and request the meeting by message, email or portal.",
  share: { headline: "Out with a date", detail: "Practiced a ten-minute parent-teacher conference" },
  yours: "Write your three questions in order. At the meeting, say the plan back, then send a short note that day.",
};

/* Launch Year, session 5: a ten-minute counselor meeting (teens) -------- */

export const LAUNCH_YEAR_COUNSELOR: SaySetting = {
  id: "launch-year-counselor",
  title: "Say It: ten minutes with your counselor",
  intro:
    "Your counselor has hundreds of students and ten minutes for you. You've got three questions: am I on track for A-G, which deadlines apply to me, and who can check my application?",
  who: { name: "Ms. Reyes", role: "school counselor" },
  channel: "In person",
  rules: [
    "For Cal Grants, the aid forms are due March 2, 2027, or September 2, 2027 if you're going to a California community college.",
    "The FAFSA is always free. Anyone charging to file it is running a scam.",
  ],
  turns: [
    {
      id: "first",
      say: ["Hey, come on in. I've got about ten minutes. What's up?"],
      replies: [
        no("I don't know. I just wanted to talk about college stuff.", "Vague in, vague out. Bring the question.", [
          "Okay. College is a big topic. Where do you want to start?",
        ]),
        ok("Thanks. First question: am I on track for A-G?", "Lead with the question that decides the rest."),
        no("Can you just tell me where I should apply?", "Too big for ten minutes. Start with whether you're on track.", [
          "That depends on a lot. Let's start with your transcript.",
        ]),
      ],
      hint: "Your first question decides what's possible.",
    },
    {
      id: "get-back",
      say: ["Let me look... I'd have to check your transcript properly. I'll get back to you."],
      replies: [
        no("Okay, cool.", "Without a date, it can slide for weeks.", ["Great. What else?"]),
        ok("Okay. Could you email me what you find by Friday?", "Turn \"I'll get back to you\" into a date, in writing."),
        no("Can't you just check right now?", "She may not have time. A date in writing works better.", [
          "Not right now. I have someone after you.",
        ]),
      ],
      hint: "\"I'll get back to you\" needs a when, and a how.",
    },
    {
      id: "deadlines",
      say: ["Friday works. What else?"],
      replies: [
        no("That's it, I think.", "You came with three questions. Use them.", ["Okay. Come back anytime."]),
        no("What's the easiest college to get into?", "Easy isn't a plan. Ask about your dates.", ["That's not really how it works."]),
        ok("Which deadlines apply to me?", "Know your dates before they pass."),
      ],
      hint: "You have two questions left.",
    },
    {
      id: "check",
      say: ["For Cal Grants, the aid form is due March 2. Or September 2, if you're going to a California community college."],
      replies: [
        ok("Got it, I'm writing those down. Last one: who can check my application before I send it?", "Write the dates down, then ask your last question."),
        no("I'll remember those.", "Dates you don't write down are dates you miss.", ["Hope so. They come fast."]),
        no("Can you fill out the aid form for me?", "It's yours to fill in. Ask who can check it.", [
          "I can't fill it out for you. But I can point you to help.",
        ]),
      ],
      hint: "Write it down, and one question to go.",
    },
    {
      id: "close",
      say: ["I can look at it, or the college center checks applications Tuesdays at lunch."],
      replies: [
        no("Cool, bye.", "Say your next step and the date out loud.", ["Bye."]),
        no("Do I have to?", "Using the help is how mistakes get caught.", ["You don't have to. But I'd go."]),
        ok("Great. I'll book a Tuesday. And I'll watch for your email on Friday.", "Close with your next step and what you're waiting on."),
      ],
      hint: "Leave with your next step and what you're waiting for.",
    },
  ],
  end: ["Sounds like a plan. Friday, look for my email."],
  result: "You got all three questions in, turned \"I'll get back to you\" into Friday, and booked a check.",
  tasks: [
    {
      id: "first",
      label: "Ask the most important question first",
      turns: ["first"],
      proof: "You opened with your most important question: am I on track for A-G?",
    },
    {
      id: "date",
      label: "Turn \"I'll get back to you\" into a date",
      turns: ["get-back"],
      proof: "You turned \"I'll get back to you\" into an email by Friday.",
    },
    {
      id: "three",
      label: "Ask all three, and leave with a next step",
      turns: ["deadlines", "check", "close"],
      proof: "You asked about your deadlines and who can check your application, and booked a Tuesday.",
    },
  ],
  why: "Ten minutes with a counselor can set your whole year.",
  takeaway: "Write your three questions, and send the meeting request.",
  share: { headline: "Got it in writing", detail: "Practiced a ten-minute counselor meeting" },
  yours: "Write your three questions in order. After the meeting, ask for the answer in writing, even a two-line email.",
};
