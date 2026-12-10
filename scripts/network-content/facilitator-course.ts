// Leading a Forever Forward Course: the short training every facilitator takes
// before leading The Father Forward Project or Tech Ready Youth with a group.
// Finishing it marks the member as a trained facilitator, which their
// organization and its funders can see.
//
// Written for volunteers, mentors, teachers and staff at partner
// organizations: people who know their community, not necessarily tech.
// Keys are stable ids; never rename one.

import type { SeedQuestion } from "./lessons";
import type { SigCourse } from "./signature";

/** The slug the app uses to recognise this course when it's finished. */
export const FACILITATOR_COURSE_SLUG = "leading-a-forever-forward-course";

const FINAL: (SeedQuestion & { key: string; objective: string })[] = [
  {
    key: "q1",
    objective: "format.1",
    prompt: "A learner finishes a scene and a lesson in the same chapter. What usually comes right after the lesson?",
    options: [
      "The final exam for the whole course",
      "A short segment that brings the lesson back to their life",
      "A sponsor page they have to read",
      "A new chapter with a new topic",
    ],
    correct_index: 1,
    explanation:
      "Each loop goes open, see it, lesson, then a return that ties the lesson to the learner's life. The final exam only comes at the end of the course.",
  },
  {
    key: "q2",
    objective: "format.2",
    prompt: "A father asks if you can read what he wrote in his journal. What do you tell him?",
    options: [
      "Only facilitators can read journals",
      "His organization's admin can read it",
      "Nobody else can read it, not even you",
      "It becomes public once he finishes",
    ],
    correct_index: 2,
    explanation:
      "Journals are private to the learner; facilitators and admins never see them. That's why people can write honestly.",
  },
  {
    key: "q3",
    objective: "session.1",
    prompt: "Your room has eight learners and three working laptops. What's the best plan?",
    options: [
      "Cancel until everyone has a device",
      "Project the scene, work in pairs, and use the printed worksheet",
      "Let the three with laptops go ahead alone",
      "Skip the scenes and lecture instead",
    ],
    correct_index: 1,
    explanation:
      "Projecting the scene, pairing up and using the chapter worksheet keeps everyone in. Splitting the room or lecturing loses the people without devices.",
  },
  {
    key: "q4",
    objective: "session.2",
    prompt: "When should a class take the pre-test?",
    options: [
      "In the first session, before the first lesson",
      "Whenever each learner has time",
      "After the first chapter so they know the format",
      "At the end, together with the post-test",
    ],
    correct_index: 0,
    explanation:
      "The pre-test has to come before teaching so the gain to the post-test means something. Taking it later hides how much people learned.",
  },
  {
    key: "q5",
    objective: "labs.1",
    prompt: "A teen finishes the inbox scene in two minutes. What's the most useful thing you can ask?",
    options: [
      "\"Did you get them all right?\"",
      "\"Which message almost fooled you, and what gave it away?\"",
      "\"Can you do it faster next time?\"",
      "\"Do you want to move on to the next chapter?\"",
    ],
    correct_index: 1,
    explanation:
      "Asking what almost fooled them and why turns the game into the skill. A yes-or-no question about the score ends the conversation.",
  },
  {
    key: "q6",
    objective: "care.1",
    prompt: "During a discussion a 15-year-old says something that makes you worried about their safety at home. What do you do?",
    options: [
      "Ask the group what they think",
      "Write it in the class discussion thread",
      "Follow your organization's safeguarding policy and tell its lead person",
      "Promise to keep it a secret",
    ],
    correct_index: 2,
    explanation:
      "Your organization's safeguarding policy decides what happens next, and you can't promise secrecy. Raising it with the group or online exposes the young person.",
  },
  {
    key: "q7",
    objective: "care.2",
    prompt: "A learner wants help getting into an account and offers you his password. What do you do?",
    options: [
      "Take it and log in for him",
      "Write it down so he won't forget",
      "Decline, and walk him through it while he types",
      "Ask him to post it in the group chat",
    ],
    correct_index: 2,
    explanation:
      "Never take someone's password; coach them while they type. Holding it yourself teaches the exact habit the course warns against.",
  },
  {
    key: "q9",
    objective: "labs.2",
    prompt: "A learner's old phone shows a blank box where the 3D lab should be. What do you do?",
    options: [
      "Tell her to skip the lab and read the lesson",
      "Switch the lab to its Diagram view, which does the same things",
      "Ask her to borrow someone else's phone for the rest of the course",
      "Restart the whole session for everyone",
    ],
    correct_index: 1,
    explanation:
      "Every lab has a Diagram view that works on older phones and by keyboard, so she can do everything the 3D view does. Skipping the lab loses the part people remember most.",
  },
  {
    key: "q10",
    objective: "reports.2",
    prompt: "Your organization's grant asks how much people learned. Where does that number come from?",
    options: [
      "How many lessons each learner opened",
      "The gain from each learner's pre-test to their post-test on the same skills",
      "The final exam pass rate on its own",
      "What learners wrote in their journals",
    ],
    correct_index: 1,
    explanation:
      "The pre-test and post-test measure the same skills before and after, so the gain shows learning. Opening lessons shows activity, not learning, and journals are private.",
  },
  {
    key: "q8",
    objective: "reports.1",
    prompt: "The class dashboard flags a learner as stuck. What does that usually mean?",
    options: [
      "He scored low on the pre-test",
      "He hasn't done anything for a week, or failed the final twice",
      "He wrote something worrying in his journal",
      "He finished faster than everyone else",
    ],
    correct_index: 1,
    explanation:
      "\"Stuck\" means a week with no activity or two failed finals, so it's time to check in. It never comes from journals, which you can't see.",
  },
];

export const FACILITATOR_COURSE: SigCourse = {
  slug: FACILITATOR_COURSE_SLUG,
  title: "Leading a Forever Forward Course",
  tagline: "Run the room. Keep it real.",
  summary:
    "A short course for anyone leading The Father Forward Project or Tech Ready Youth with a group: how the courses work, how to run a session, how to lead the 3D labs, how to handle hard moments, and how to use the class tools.",
  audience: "Facilitators",
  est_minutes: 50,
  stage_theme: "ember",
  plan_title: "My Facilitator Notes",
  cover_image_url: "/images/programs/ff-event-networking.jpg",
  game_mode: false,
  next_step_label: "Open the facilitator guide",
  next_step_url: "/network",
  version: "1.0",
  changelog: [{ version: "1.0", date: "2026-11-30", note: "First version." }],
  publicSyllabus: false,
  pretest: [],
  final: FINAL,
  chapters: [
    {
      key: "format",
      title: "How the courses work",
      summary: "The loop every chapter follows, what learners see, and what stays private.",
      finished: true,
      contactMinutes: 10,
      objectives: [
        { key: "format.1", text: "Describe the loop each chapter follows and what each part is for" },
        { key: "format.2", text: "Explain to a learner what stays private and who can see what" },
      ],
      items: [
        {
          key: "format-open",
          kind: "segment",
          role: "open",
          title: "You're the reason it works",
          body: `These courses can be taken alone, and plenty of people do. But a room with a good facilitator is where most people finish, and where the learning sticks.

You don't need to be a tech expert. The lessons, labs and tests carry the content. Your job is the room: keeping people coming back, making it safe to say "I don't get it," and connecting what's on the screen to their lives.

This course takes about 50 minutes. At the end you'll be marked as a trained facilitator, and your organization will see it.`,
        },
        {
          key: "format-loop",
          kind: "segment",
          role: "open",
          title: "The loop",
          body: `Every chapter repeats the same pattern a few times:

1. **Open.** The course talks to the learner about their life: a father's week, a teen's phone.
2. **See it.** A 3D lab they can touch: take a laptop apart, fix a network outage, sort a fake message. Each lab asks for a prediction first and has a three-item checklist of results.
3. **Lesson.** The same lesson everyone takes, which each learner can have explained in their own style.
4. **Return.** Back to their life: what this means at home or at work, and where it can lead.
5. **Reflect.** One question they answer in a private journal. Some are a few written sentences; the rest are one tap, with room to add a line.

Each chapter ends with a **mission**: something to do at home, like backing up the family photos. The first two items are for that night, about 15 minutes; the rest are for later in the week.

> [!NOTE] Courses open with a pre-test and close with one sitting of about 20 questions that holds the post-test (the same skills as the pre-test) and the final exam. That's how your organization shows what people learned.`,
        },
        {
          key: "format-private",
          kind: "segment",
          role: "return",
          title: "What stays private",
          body: `Learners write honest things in their journals: money worries, family situations, what they want for their kids. **Nobody else can read the journal.** Not you, not the organization's admins, not Forever Forward.

What you can see as a facilitator: who's on which chapter, test scores, attendance, and who seems stuck. Other learners see only a first name and last initial on leaderboards and certificates.

Say this out loud in your first session. People write more when they know.`,
        },
        {
          key: "format-reflect",
          kind: "reflection",
          title: "Why you're doing this",
          prompt: "Why did you say yes to leading this course? What do you hope changes for the people in your room?",
        },
      ],
    },
    {
      key: "session",
      title: "Running a session",
      summary: "Before, during and after: the plans, the pre-test, and rooms short on devices.",
      finished: true,
      contactMinutes: 10,
      objectives: [
        { key: "session.1", text: "Plan a 60- or 90-minute session from the facilitator guide, including for a room short on devices" },
        { key: "session.2", text: "Run the pre-test, post-test and final at the right points in a class" },
      ],
      items: [
        {
          key: "session-before",
          kind: "segment",
          role: "open",
          title: "Before the first session",
          body: `Open the course's **facilitator guide** from Manage > Courses. Every chapter has a 60-minute and a 90-minute plan, materials, talking points, discussion questions, what to ask after each lab, and notes on sensitive moments.

The week before:

- Create the class, then add your learners: paste their names and emails under **Add learners**, and each gets an email invitation. People on your waiting list show under **Classes**; use **Add to a class**. A join code only works for someone who already has an account.
- Check the room's Wi-Fi and open one 3D lab on the screen you'll project to.
- Print the chapter worksheet for anyone without a device.
- Read the sensitive notes for chapter 1.
- Ask who doesn't have an email address. Signing up needs one, so plan time in the first session to help them create a free email account. Coach while they type, and never type their password for them.
- If teens use school email accounts, some schools block outside emails and invites. Have them use a personal email with a parent's OK, or check with the school's IT first.`,
        },
        {
          key: "session-during",
          kind: "segment",
          role: "open",
          title: "During a session",
          body: `**Session one starts with the pre-test**, before any teaching. It's short and nobody gets a grade on it. Tell people that: it's their starting line.

Then follow the guide's plan. A rhythm that works: open together on the big screen, do the lab in pairs, let people take the lesson on their own device, come back together to talk.

Use **Present** in the course player to put a step on the big screen. It hides names and answers, and moving through steps doesn't mark anything done for you.

> [!TIP] Not enough devices? Project the lab, pair people up, and hand out the worksheet. It covers the same skills without a screen.`,
        },
        {
          key: "session-after",
          kind: "segment",
          role: "return",
          title: "Ending well",
          body: `End every session on the chapter's **mission**. Read it out, ask who'll do it, and open the next session by asking how it went.

**On shared or public computers, everyone signs out** at the end of every session, so the next person can't open their account. Make it the last thing you say before people leave.

**The last session** is one sitting of about 20 questions: the post-test and the final exam together. The post-test part counts only the first time, so give people quiet time. If someone doesn't pass the final, the course shows them which skills to review and lets them try again after a short wait. That's normal. Help them review rather than drilling answers.`,
        },
        {
          key: "session-reflect",
          kind: "reflection",
          title: "Your room",
          prompt: "Picture your first session. What's likely to get in the way (devices, time, energy, trust), and what will you do about it?",
        },
      ],
    },
    {
      key: "labs",
      title: "Leading the 3D labs",
      summary: "How to run a lab with a group, and the three questions that turn a game into a skill.",
      finished: true,
      contactMinutes: 10,
      objectives: [
        { key: "labs.1", text: "Run a lab debrief that connects what learners did to the skill and to their life" },
        { key: "labs.2", text: "Switch a lab to its Diagram view for a learner who needs it" },
      ],
      items: [
        {
          key: "labs-open",
          kind: "segment",
          role: "open",
          title: "The labs are the hook",
          body: `The labs are where people lean in. They're also where people can play without learning, if nobody asks the right questions afterwards.

Every lab works the same way: a prediction first ("Will a faster plan fix the frozen call?"), then three things to get done, each one a result they cause and see. When the checklist is done, the lab shows what they just proved, and the screen after the lesson quotes it back. Until then the button says "Skip for now". Skipping is fine when time is short, but the lab is what people remember, so come back to it.

Every lab has a **Diagram** view: a flat version that works by keyboard and screen reader and on older phones. If a lab won't load on someone's device, it switches to the Diagram by itself.`,
        },
        {
          key: "labs-try",
          kind: "interactive",
          title: "Try one yourself",
          body: "Sort this inbox the way your learners will. Notice which message almost fools you, and why.",
          scene: "spot-the-fake",
          config: { audience: "adult" },
        },
        {
          key: "labs-debrief",
          kind: "segment",
          role: "return",
          title: "Three questions after every lab",
          body: `Ask these, in this order:

1. **What did you see?** Let them describe it. This catches anyone who clicked through.
2. **Why did it happen?** This is the skill: the download that filled the line, the link that didn't match the sender. Ask who predicted it right, and what made them think so.
3. **Where have you seen this in your life?** This is what makes it stick.

The guide lists what a good answer sounds like for every lab. You don't need to know more than that.`,
        },
        {
          key: "labs-reflect",
          kind: "reflection",
          title: "What almost fooled you",
          prompt: "Which message almost fooled you in the inbox, and what would you say to a learner who fell for it?",
        },
      ],
    },
    {
      key: "care",
      title: "Hard moments",
      summary: "Money pressure, scams, young people's safety, and the lines you don't cross.",
      finished: true,
      contactMinutes: 10,
      objectives: [
        { key: "care.1", text: "Respond to a safety concern or disclosure by following your organization's safeguarding policy" },
        { key: "care.2", text: "Help a learner with an account or device without ever handling their password" },
      ],
      items: [
        {
          key: "care-open",
          kind: "segment",
          role: "open",
          title: "People bring their lives into the room",
          body: `These courses talk about money, scams, family and the future. Someone in your room has been scammed. Someone is behind on bills. A teen may be dealing with something at home.

You don't have to fix any of it. You do have to keep the room safe and know what to do.`,
        },
        {
          key: "care-lines",
          kind: "segment",
          role: "open",
          title: "Lines you don't cross",
          body: `- **Never take a password, code or PIN.** Coach people while they type. Holding someone's password teaches the exact habit the course warns against.
- **Never ask anyone to share what they wrote in their journal.** Invite them to share out loud if they want to.
- **Never shame anyone** for falling for a scam. Say what you'd say to a friend: it happens to careful people, here's what to do now.
- **Never promise to keep a secret** about someone's safety.

> [!CAREFUL] If a young person tells you something that worries you about their safety, follow your organization's safeguarding policy and tell its lead person the same day. Don't investigate, and don't post about it anywhere.`,
        },
        {
          key: "care-young",
          kind: "segment",
          role: "return",
          title: "Teens in the network",
          body: `Members aged 13 to 17 can only join organizations that serve teens, and only after a parent or guardian agrees. Other members see only their first name and last initial.

Members can report a post or reply; your organization's admins review reports under Manage > Reports. If something on the wall worries you, report it rather than replying.`,
        },
        {
          key: "care-reflect",
          kind: "reflection",
          title: "Your plan",
          prompt: "Who is your organization's safeguarding lead, and how would you reach them during a session?",
        },
      ],
    },
    {
      key: "reports",
      title: "Classes, attendance and reports",
      summary: "Set up a class, take attendance, spot who's stuck, and what your organization reports to funders.",
      finished: true,
      contactMinutes: 10,
      objectives: [
        { key: "reports.1", text: "Use the class dashboard to take attendance and find learners who need a check-in" },
        { key: "reports.2", text: "Describe what your organization reports to funders and where the numbers come from" },
      ],
      items: [
        {
          key: "reports-open",
          kind: "segment",
          role: "open",
          title: "Your class dashboard",
          body: `Under Manage > Courses, each course has its **Classes**. A class has dates, a facilitator, a join code and its own leaderboard.

The class dashboard shows each learner's chapters, tests, attendance and last activity. It flags anyone **stuck**: no activity for a week, or two failed finals. A quick message to a stuck learner is the most useful thing you'll do all week.

Take attendance in the Sessions tab, one tap per person. It becomes the hours your organization reports.`,
        },
        {
          key: "reports-funders",
          kind: "segment",
          role: "return",
          title: "What funders see",
          body: `Funders usually ask four things: how many people you served, how many hours of instruction, what they learned, and what happened next.

The network answers the first three on its own: enrollment, attended hours and time on task, and the gain from pre-test to post-test on each skill. Your organization records what happened next (more training, a certification, a job) at 30 and 90 days.

That's why attendance and the pre-test matter. Without them, the learning is real but it can't be shown.`,
        },
        {
          key: "reports-mission",
          kind: "action",
          title: "Set up your first class",
          body: "Get everything ready before your first session.",
          checklist: [
            "Open the facilitator guide for your course and read chapter 1's plan",
            "Create your class with dates and add your learners (paste names and emails, or add them from the waiting list)",
            "Plan your sessions in the class's Sessions tab",
            "Print the chapter 1 worksheet",
            "Find out who your safeguarding lead is",
          ],
        },
      ],
    },
  ],
};
