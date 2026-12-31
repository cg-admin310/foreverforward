// "The Father Forward Project": Career. Leadership. Brotherhood.
// A Forever Forward signature course, written in TJ Wilform's voice to
// fathers (mostly Black millennial dads, 25-45) weighing a move into IT.
//
// Facts about TJ used here are only what the Forever Forward site states:
// a Black father, born in Compton, who built data centers for a living and
// founded Forever Forward in 2023, starting with fathers.
// Program facts come only from lib/data/programs.ts. Courses live in the
// Learning Network and are taught as classes. Since 2026-12-07 the course's
// next step is the courses coming next to the network (Career Forward was
// retired).
// Pay, outlook and Tech+ facts come only from career-facts.ts, always shown
// with publisher and year, as medians, never as a promise.
// Lines marked STORY are where one of TJ's real stories would land harder.
//
// Version 2.0 (2026-11-30): rewritten end to end. Every step key from 1.0 is
// kept (they are database ids); new steps have new keys.
// Version 2.1 (2026-12-09): real-device practice, a help-desk ticket, job
// posts, family missions, lab coaching and honest minutes. New steps have new
// keys; no key was renamed.

import { FF_FINAL, FF_POSTTEST, FF_PRETEST } from "./tests-father-forward";
import { loop, type SigCourse, type SigItem } from "./signature";

/** Marks one lab made by loop() as one a Proving Ground headset job can stand in for. */
function withHeadset(items: SigItem[], stepKey: string, headsetModules: string[]): SigItem[] {
  return items.map((i) => (i.key === stepKey && i.kind === "interactive" ? { ...i, headsetModules } : i));
}

export const FATHER_FORWARD: SigCourse = {
  slug: "father-forward-project",
  title: "The Father Forward Project",
  tagline: "Career. Leadership. Brotherhood.",
  summary:
    "Learn the technology running your house and your job, see what IT work really asks and pays, and build a plan for your career, your family and your money, with someone from your class checking in on you every week.",
  audience: "Fathers and other adults",
  est_minutes: 420,
  stage_theme: "ember",
  plan_title: "My Path Forward Plan",
  cover_image_url: "/images/authentic/fathers/father-teaching-daughter.jpg",
  game_mode: false,
  next_step_label: "See the courses coming next",
  next_step_url: "/network#coming-soon",
  pretest: FF_PRETEST,
  posttest: FF_POSTTEST,
  final: FF_FINAL,
  version: "2.1",
  changelog: [
    {
      version: "2.1",
      date: "2026-12-09",
      note: "Practice on real devices, not only in the browser labs: find your own specs, see what's using memory and check for updates (chapter 2); find your IP address and run ping (chapter 3); check that your phone backup really ran and turn on two-step sign-in for email (chapter 4). A help-desk call role-play and a ticket to write (chapter 1), three real job posts to read (chapter 6), and an optional guest from IT in the last session. Chapters 2 to 5 have a mission to do with your child or another family member, and every mission asks one short question to show it was done. Lab descriptions now match the labs (the code lab programs a delivery robot with cards). The post-test now asks about the same skill as the pre-test for each objective, and the last sitting covers phishing, two-step sign-in on email, upload speed and finding a bug in a set of steps. A short live skills check for the last session. Session plans give the final its own time, and the time estimate for the online steps now counts the labs and the real-device practice (about 7 hours).",
    },
    {
      version: "2.0",
      date: "2026-12-03",
      note: "Six chapters in TJ's voice, from where you stand to your path forward: hands-on 3D labs (each with a prediction, a checklist of results and a card of what you proved), real pay and job-outlook figures with their sources, straight talk on the fears of switching careers, a money thread through four chapters, a weekly check-in partner, and missions that start with two things to do that night. Objectives are aligned to CompTIA Tech+ and California CTE standards. Every chapter has a facilitator guide with 60- and 90-minute plans and a printable worksheet. A pre-test at the start; one sitting at the end holds the post-test and the final exam.",
    },
  ],
  publicSyllabus: true,
  alignment: {
    credential: {
      name: "CompTIA Tech+",
      note: "Introduces all six CompTIA Tech+ exam areas. It is not exam preparation on its own.",
    },
    frameworks: ["techplus", "cacte", "cluster"],
    logicModel: {
      inputs: [
        "The course: 6 chapters, taught in 6 weekly class sessions (about 7.5 hours of class time)",
        "A trained facilitator (Forever Forward's free facilitator course)",
        "A partner organization's space, devices and outreach",
        "Forever Forward's learning network (free)",
      ],
      activities: [
        "Weekly class sessions led by a trained facilitator or a Forever Forward instructor",
        "Interactive 3D labs: take a laptop apart, map a home network, sort phishing messages, query a table, program and debug a delivery robot with cards",
        "Practice on real devices in class: read your own specs, see what's using memory, find your IP address, run ping, check a phone backup, turn on two-step sign-in",
        "Help-desk practice: a call role-play and a written ticket; reading real IT job posts; an optional guest who works in IT",
        "Weekly missions at home with family: back up photos, lock down accounts, check the internet bill",
        "Brotherhood circles: group discussion and a weekly check-in partner",
      ],
      outputs: [
        "Number enrolled, by class",
        "Hours of instruction attended (attendance log)",
        "Number who completed, by class",
        "Missions completed, with a short answer as proof",
        "Live skills check passed (instructor-marked, last session)",
      ],
      outcomes: [
        "By course end: skill gain from pre-test to post-test on the course objectives",
        "By course end: passed the final exam; certificate issued",
        "By course end: a written career, family and money plan (journal)",
        "By course end: confidence and satisfaction (end-of-course survey)",
        "30 to 90 days: enrolled in further training, for example a CompTIA Tech+ prep course or a Learning Network trade course",
        "30 to 90 days: earned an industry credential (CompTIA Tech+, A+)",
        "30 to 90 days: employed in an IT role, or promoted",
        "30 to 90 days: brought another father into the program",
      ],
    },
  },
  handsOnCheck: {
    title: "Show what you can do",
    intro:
      "In the last session, the instructor watches each man do these five things, one at a time, and marks each one passed or not yet. Not yet just means another try before you leave.",
    tasks: [
      {
        key: "ff-check-1",
        text: "Trace the break: in the network lab's ticket, find the broken cable by working back from the dark devices, and say why it's that one.",
      },
      {
        key: "ff-check-2",
        text: "Sort the inbox: sort every message in the fake-message lab with no misses, and name the tell on one fake.",
      },
      {
        key: "ff-check-3",
        text: "On the spec line '8-core CPU, 8 GB RAM, 256 GB SSD', point to the memory and the storage, and say which one lots of open tabs use up.",
      },
      {
        key: "ff-check-4",
        text: "On your own phone or computer, open the network settings and show the instructor your device's IP address.",
      },
      {
        key: "ff-check-5",
        text: "Listen to a short help-desk call the instructor reads, then write the ticket: who called, what happened, what was tried, and what fixed it.",
      },
    ],
  },
  chapters: [
    /* ------------------------------------------------------------------ */
    {
      key: "start",
      title: "Start where you stand",
      summary:
        "Why this course exists, what IT work really looks like and pays, the honest outlook, and straight answers to the worries that keep men from starting, including having a record.",
      coverImageUrl: "/images/programs/ff-orientation.jpg",
      finished: true,
      objectives: [
        {
          key: "start.1",
          text: "Describe what help desk, network technician and systems administrator jobs do day to day, and put them in order on the career ladder.",
          standards: ["cacte:3.0", "cluster:DT-ITSS", "cluster:DT-NSC"],
        },
        {
          key: "start.2",
          text: "Read a pay or job-outlook figure honestly: say what a median is, where the figure came from, and what a projected drop means for which jobs to aim for.",
          standards: ["cacte:3.0"],
        },
        {
          key: "start.3",
          text: "Identify what could get in the way of a career switch in your own life (time, child care, money, a record, doubt) and name one practical step for each.",
          standards: ["cacte:3.0", "cacte:7.0"],
        },
      ],
      contactMinutes: 40,
      ledMinutes: 60,
      glossary: [
        { term: "Median", meaning: "The middle figure: half the people in a job earn more and half earn less. It is not starting pay and not a promise." },
        { term: "Average", meaning: "All the pay added up and divided by the number of people. A few very high earners can pull it up, so it isn't the same as a median." },
        { term: "Job outlook", meaning: "A government projection of how much the number of jobs in a field will grow or shrink over about ten years." },
        { term: "Certification", meaning: "A credential you earn by passing an exam, which shows an employer you know a set of skills." },
      ],
      guide: {
        materials: [
          "A TV or projector to show the chapter",
          "Learner phones or laptops, or printed worksheets for rooms short on devices",
          "Name tags, pens and index cards for the partner swap",
          "The three pay figures from this chapter, printed with their sources, for the wall",
          "Caller cards and blank ticket cards for the help-desk role-play: one of each per pair (the two caller scripts are in the role-play row of the plan)",
        ],
        plan60: [
          {
            minutes: 15,
            label: "Welcome and the pre-test",
            stepKeys: ["start-why"],
            how: "Read 'Why I built this' aloud or play it on screen. Then everyone takes the 12-question pre-test on a device or on paper; give it a full ten minutes. Say plainly that it's a starting line, not a grade, and nobody sees anyone else's score.",
          },
          {
            minutes: 15,
            label: "The ladder, a first ticket and the numbers",
            stepKeys: ["start-ladder", "start-try", "start-pay"],
            how: "Put the three rungs on screen. Ask who has ever been 'the help desk' for their family or their job. Then run 'Try the work' on the big screen: the room calls out which devices went dark and which cable to check, and one man taps. Then show the pay figures and read each source line out loud. Stop on the word median and have someone explain it back in his own words.",
          },
          {
            minutes: 12,
            label: "Take a call: help-desk role-play",
            stepKeys: ["start-ticket"],
            how: "Pairs. One man is the caller and reads only from his caller card. The other is the help desk: he asks calm questions, one at a time, and fills in the ticket card (who, what happened, what was tried, what fixed it). Five minutes, then swap with the second card. Card 1, the caller: 'Front desk at a dental office. The printer won't print, and patients are waiting on their forms.' Say only if asked: it started this morning; the printer's screen shows a paper jam in tray 2; when you open tray 2 there's a crumpled page; pull it out and a test page prints. Card 2, the caller: 'I changed my email password this morning, and now my email won't come in on my phone.' Say only if asked: email works on the computer; the phone says 'password incorrect'; in the phone's mail settings, type the new password and email comes in. Close by reading one ticket aloud and asking: could the next tech pick this up cold?",
          },
          {
            minutes: 5,
            label: "The honest outlook",
            stepKeys: ["start-outlook"],
            how: "Read the outlook segment on screen. Ask the room what 'down 3%' should change about a man's plan. Steer toward the two answers in the text: handle the hard calls, and plan to climb.",
          },
          {
            minutes: 8,
            label: "Straight talk",
            stepKeys: ["start-fears", "start-time"],
            how: "In pairs, each man picks the question from the two segments that's closest to his own and talks it through for three minutes. Walk the room. Nobody reports back unless he wants to.",
          },
          {
            minutes: 5,
            label: "Pick your partner",
            stepKeys: ["start-partner"],
            how: "If partners are in the room, pair up now and swap numbers on index cards. If not, each man writes down who he'll ask and when. 'Your why' is homework this week, because quiet writing doesn't fit in 60 minutes and it matters more than a rushed answer. Close with the day and time of the next session.",
          },
        ],
        plan90: [
          {
            minutes: 20,
            label: "Welcome, introductions and the pre-test",
            stepKeys: ["start-why"],
            how: "Go around the room: first name, what he does now, and the ages of his kids if he wants to share. Read 'Why I built this' aloud, then everyone takes the 12-question pre-test, with a full ten minutes. It's a starting line, not a grade.",
          },
          {
            minutes: 20,
            label: "The ladder, a first ticket and the numbers",
            stepKeys: ["start-ladder", "start-try", "start-pay"],
            how: "Walk the three rungs on screen and ask for real examples of each from anyone who's seen the work. Run 'Try the work' in pairs on phones or laptops, then once on the big screen. Ask how they knew where to look. Have the room guess each median before you show it, then show the figure with its source. Have someone explain median back.",
          },
          {
            minutes: 15,
            label: "Take a call: help-desk role-play",
            stepKeys: ["start-ticket"],
            how: "Run the role-play as in the 60-minute plan, with both caller cards and a swap. Then each pair reads its best ticket aloud, and the room says what the next tech would still need to know. Point out the calm moves: one question at a time, repeat back what you heard, never blame the caller.",
          },
          {
            minutes: 8,
            label: "The honest outlook",
            stepKeys: ["start-outlook"],
            how: "Read the outlook segment. Small groups of three answer one question: what kind of call would you want to be the person who can handle? Each group shares one answer.",
          },
          {
            minutes: 12,
            label: "Straight talk",
            stepKeys: ["start-fears", "start-time"],
            how: "Pairs first, as in the 60-minute plan, then open floor. Write the worries on a whiteboard without names and point to the practical answer for each from the text.",
          },
          {
            minutes: 5,
            label: "Your why",
            stepKeys: ["start-reflect"],
            how: "Quiet writing. Journals are private.",
          },
          {
            minutes: 10,
            label: "Pick your partner",
            stepKeys: ["start-partner"],
            how: "Pair up in the room or write down a name. Partners swap numbers and set their check-in day before they leave. Anyone without a partner yet gets a name from you by the end of the week.",
          },
        ],
        talkingPoints: [
          "Most IT work is helping people and keeping things running. The first rung is help desk, and many employers ask for a certification or some college instead of a four-year degree.",
          "Every pay figure in this course is a median from the US Bureau of Labor Statistics. Half the people in the job make more and half make less. It's not a promise.",
          "Computer support jobs are projected to go down 3% from 2025 to 2035. The routine work is shrinking. The hard calls aren't, and the plan is to climb past the first rung.",
          "This course is taught as a class, one chapter per session, and it's free for the people in it. More are coming to the Learning Network, including On Post for security careers and the trades.",
          "Nobody does this alone. Before you leave today, you'll have one man who checks on you every week.",
        ],
        discussion: [
          "Who already calls you when something breaks, at home or at work? What do you do?",
          "Which of the three rungs sounds most like work you'd want, and why?",
          "When you hear 'down 3%,' what's your first reaction? What would you do with that information?",
          "Circle: which worry in this chapter is closest to yours? Say it out loud if you can. You'll probably find you're not the only one.",
          "Circle: who are you going to ask to be your partner, and what makes that ask hard?",
        ],
        debriefs: [
          {
            stepKey: "start-try",
            ask: ["Which cable was broken, and how did you find it?", "Where did you start looking, and why there?"],
            lookFor: "He started at a dark device and worked back toward the internet. Checking boxes at random is the habit to unlearn.",
          },
          {
            stepKey: "start-ticket",
            ask: ["What was the first question you asked the caller?", "Could another tech pick up your ticket and know what happened without calling back?"],
            lookFor:
              "He asked what happened and when before he tried to fix anything, one question at a time, and stayed calm. The ticket has all four parts: who called, what happened, what was tried, and what fixed it, in plain words another tech could follow.",
          },
          {
            stepKey: "start-partner",
            ask: ["Who did you pick, and why him?", "What day and time did you set?"],
            lookFor: "A real name and a real day. 'I'll figure it out' means help him pick someone before he leaves the room.",
          },
        ],
        labCoaching: [
          {
            stepKey: "start-try",
            commonMistakes: [
              {
                mistake: "Taps cables at random, starting near the internet.",
                say: "Look at the dark devices first. Follow one back toward the internet until you reach a box that still works. The break is the cable just past it.",
              },
              {
                mistake: "Several devices are dark, and he taps the cable into one of them.",
                say: "If one cable into one device broke, only that device would be dark. Several dark devices share a box upstream. Find the dark box closest to the internet.",
              },
              {
                mistake: "Gets a 'that cable is fine' message and starts to feel he's failing.",
                say: "That's part of it. A wrong check tells you where the break isn't. There's no clock and no score here.",
              },
            ],
          },
        ],
        sensitive: [
          "Money pressure: some men in the room are behind on bills. Talk about a pay dip practically, never as a judgment.",
          "A record: never ask who has one. Speak about it as something some people carry, and point to asking programs and employers early and directly.",
          "Custody and family situations vary. Say 'the kids in your life' when you can, and never assume who lives in the house.",
          "Age: don't joke about it. Several men may be worried they're too old.",
          "Journals are private. Invite sharing, never ask for it.",
          "Never ask anyone to share a password, a sign-in code or an account number, even as an example.",
        ],
        followUp:
          "Open next week by going around the room: did you and your partner check in? One sentence each. Then ask who looked at a job post since last week and what it asked for.",
        worksheet: {
          title: "Start where you stand",
          intro: "Do this on paper if there aren't enough screens. Keep it: you'll come back to it in the last chapter.",
          prompts: [
            {
              kind: "match",
              text: "Draw a line from each job to what it does day to day.",
              items: [
                "Help desk",
                "Network technician",
                "Systems and network administrator",
                "Keeps routers, switches and Wi-Fi working",
                "Runs servers, accounts and backups",
                "First call when something breaks",
              ],
              answer: "Help desk → first call when something breaks; Network technician → keeps routers, switches and Wi-Fi working; Systems and network administrator → runs servers, accounts and backups.",
            },
            { kind: "write", text: "In your own words, what does 'median' mean, and why isn't it a promise of what you'll earn?", lines: 3, answer: "Look for: the middle figure, where half the people in the job earn more and half earn less. It counts people with twenty years in, so first-year pay is often below it. It's not a promise." },
            {
              kind: "write",
              text: "Computer support jobs are projected to go down 3% from 2025 to 2035 (US Bureau of Labor Statistics). What will you do about that in your own plan?",
              lines: 3,
              answer: "Look for one or both moves from the chapter: be the person who handles the hard calls the tools can't, like the angry caller or the new problem, and plan to climb past help desk instead of staying on the first rung.",
            },
            {
              kind: "check",
              text: "Which of these could get in the way of a switch for you? Check all that fit, then write one step for each one you checked.",
              items: ["Time", "Child care or custody schedule", "A pay dip", "No degree", "A record", "Feeling like I don't belong"],
              answer: "Personal, no wrong answer. Look for one practical step for each box checked, like keeping the current job while training, asking for a class time that fits his shifts, or asking employers early and directly about a record.",
            },
            { kind: "write", text: "Your why: a year from now, what do you want to be different, and why?", lines: 4, answer: "Personal, no wrong answer, and he never has to read it aloud. Look for something specific (not just 'more money') and a reason that's his own. He'll come back to it in the last chapter." },
            { kind: "write", text: "Your partner: his name, the day you'll check in, and when you'll ask him.", lines: 2, answer: "Personal. Look for a real name, a real day and time for the check-in, and when he'll ask. 'I'll figure it out' means help him pick someone before he leaves." },
          ],
        },
      },
      items: [
        {
          key: "start-why",
          kind: "segment",
          role: "open",
          title: "Why I built this",
          // STORY: the moment TJ decided to start with fathers.
          body: `I'm a Black father, born in Compton. I built data centers for a living, the buildings the internet actually lives in. I started Forever Forward in 2023, and I started it with fathers.

Here's why. A lot of us are carrying more than anyone sees. Bills. Kids. A job that pays but doesn't build anything. And a feeling that the future is being decided somewhere we weren't invited.

This course is for the man weighing a move into IT, and for the man who just wants to understand the technology his family runs on. Both belong here.

Six chapters. Each one starts with your life, moves into the tech with your hands on it, and comes back to you. A weekly mission takes it home. And you won't do it alone: before this chapter ends, you'll pick one man to check in with every week.

You don't need to be a tech person. You need to be the person your family counts on. You already are.

First, a quick check-in, so at the end you can see how far you've come.`,
        },
        {
          key: "start-ladder",
          kind: "segment",
          role: "open",
          title: "What the work actually is",
          body: `When most people hear "IT," they picture somebody who's been writing code since he was ten. That's not most of the job. Most IT work is helping people and keeping things running: the computers, the networks, the accounts and the security that hold a business together.

There's a ladder, and for the first rung many employers ask for a certification or some college, not a four-year degree.

1. **Help desk.** You're the first call when something breaks. A password won't reset, a laptop won't connect, the printer jams before a big meeting. You ask calm questions, fix what you can, and pass the rest up with good notes.
2. **Network technician.** You keep the connections working: routers, switches, Wi-Fi, cable. When a store's registers drop offline, you trace it back link by link.
3. **Systems and network administrator.** You run the bigger picture: the servers, the accounts, the backups and the network a whole company depends on.

Every chapter in this course points at one of these rungs. Before the numbers, try the second one.`,
        },
        {
          key: "start-try",
          kind: "interactive",
          title: "Try the work",
          body: "Five minutes, no clock, no score. A business just lost part of its network. Find the cable that broke the way a network technician would: start from what went dark and work back toward the internet.",
          scene: "network-map",
          config: { layouts: ["business"], ticket: true },
        },
        {
          key: "start-pay",
          kind: "segment",
          role: "open",
          title: "What it pays, read straight",
          body: `Here are the numbers, with where they come from. Each one is a **median**: half the people in that job make more, half make less. It counts people who've done the work for twenty years, so pay in your first year is often below it. It is not a promise of what you'll earn.

- **Help desk** (computer user support specialists): $61,860 a year, national median (US Bureau of Labor Statistics, May 2025).
- **Network technician** (computer network support specialists): $76,220, national median (US Bureau of Labor Statistics, May 2025).
- **Systems and network administrator:** $99,130, national median (US Bureau of Labor Statistics, May 2025).

In the Los Angeles area, the average for help-desk work was $73,780 (US Bureau of Labor Statistics, May 2023). An average and a median are different measures from different years, and LA costs more to live in, so don't compare them dollar for dollar.

> [!NOTE] These figures are updated every spring. Look at the source again before you make a decision based on them.`,
        },
        {
          key: "start-ticket",
          kind: "action",
          title: "Take a call, write the ticket",
          body: `Help-desk work is mostly two things: asking calm questions, and writing down what happened so the next person doesn't start from zero. That written note is called a ticket. A good one has four parts:

**Who:** who called and where they are. **What happened:** in their words, and when it started. **What was tried:** each step, in order. **What fixed it:** or who you passed it to, and why.

Here's a call. A woman at a dental office's front desk says the printer won't print and patients are waiting on their forms. You ask when it started: this morning. You ask what the printer's screen says: a paper jam in tray 2.

You ask her to open tray 2. There's a crumpled page inside. She pulls it out, closes the tray, and a test page prints. She thanks you and hangs up.

Write that ticket now, in four short lines. Then practice the call out loud with your partner: he plays the caller, you ask the questions.`,
          checklist: [
            "Write who called and where they are.",
            "Write what happened and when it started, in plain words.",
            "Write what was tried, in order.",
            "Write what fixed it.",
            "Practice the call out loud with your partner: he's the caller, you ask one calm question at a time.",
          ],
          proofPrompt: "Write your ticket here in four short lines: who, what happened, what was tried, what fixed it.",
        },
        {
          key: "start-outlook",
          kind: "segment",
          role: "open",
          title: "The honest outlook, AI included",
          body: `Now the part a recruiter might skip. The US Bureau of Labor Statistics projects that computer support jobs will go **down 3%** from 2025 to 2035. For systems and network administrators, it projects down 4% over the same years.

What that means in plain words: fewer jobs that are only routine. Password resets, simple fixes and common questions are more and more handled by software and AI tools.

What it doesn't mean: that the work disappears. Somebody still has to handle what the tools can't. The angry caller. The problem nobody's seen before. The network that's down at a clinic with patients waiting. The AI tool that gave a confident wrong answer.

So two things matter. Be the person who can handle the hard calls, not only the scripted ones. And don't plan to stay on the first rung. Help desk is where you learn. The ladder is the plan.`,
        },
        {
          key: "start-fears",
          kind: "segment",
          role: "open",
          title: "The questions men don't say out loud",
          // STORY: if TJ has a real moment of feeling out of place in a room where everyone else already knew the jargon, and what he did next, it belongs here.
          body: `**"Am I too old?"** Starting at 35 or 45 isn't the problem people think it is. The person calling the help desk doesn't care how old you are. They care whether you stay calm and fix it.

A grown man brings things a 22-year-old is still learning: showing up on time, talking a stressed person down, explaining something twice without an attitude.

**"I don't have a degree."** For the first rung, many employers ask for some college or a certification instead of a four-year degree. It varies by employer, so read the job posts where you'd actually want to work.

**"I have a record."** Be straight with yourself on this one. Some IT jobs come with background checks, especially jobs near money, health records or government systems. A record can close some doors and not others, depending on the employer and the role. Ask early and ask directly, before you put months in.`,
        },
        {
          key: "start-time",
          kind: "segment",
          role: "open",
          title: "Time, money and the voice in your head",
          body: `**"I can't afford a pay dip."** Some men make more right now, with overtime or a trade, than a first IT job pays. That's real.

What people in this spot usually do: keep the current job while they train, put a little aside first, and don't quit until there's an offer in hand. Then they weigh the first job against where the ladder goes, not against this month's overtime.

**"Child care. My shifts."** This course meets six times, and the organization running your class sets the time, so ask for one that fits your shifts. It's free for the people in it. Some help desks run nights and weekends. That can clash with a custody schedule, or fit one. Ask before you apply.

**"I'll feel like a fraud."** Most people who start this course walk in not knowing what an IP address is. Nobody in that room was born knowing this. You'll learn it the way you learned everything else you're good at.`,
        },
        {
          key: "start-reflect",
          kind: "reflection",
          title: "Your why",
          prompt:
            "A year from now, what do you want to be different: at work, at home, or with money? Pick the one that matters most and say why. Be specific. 'More money' is a start. 'Enough that I'm not choosing between the light bill and my son's cleats' is a why. You'll come back to this in the last chapter.",
        },
        {
          key: "start-partner",
          kind: "action",
          title: "Pick your partner",
          body: "Men don't usually ask each other for this. Ask anyway. Pick one man (a friend, a brother, a cousin or a coworker) to check in with once a week during this course. He doesn't have to take it. Each week he asks whether you did what you said, and you ask him the same. Do the first two today.",
          checklist: [
            "Ask him. Tell him it's five minutes a week for as long as the course takes.",
            "Swap numbers, or start a text thread just for this.",
            "Set a day and a time for the check-in, like Sunday night after the kids are down.",
            "Tell him your why, the answer you just wrote, out loud or in a text.",
          ],
          proofPrompt: "Who is your partner (a first name is enough), and what day will you check in?",
        },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "tools",
      title: "Own your tools",
      summary:
        "Know what's inside the machines you pay for, tell a hardware problem from a software one, and stop paying for what nobody uses.",
      coverImageUrl: "/images/programs/ff-certprep.jpg",
      sponsorSlot: 2,
      finished: true,
      objectives: [
        {
          key: "tools.1",
          text: "Identify the processor, memory and storage on a device's label, and decide which one matters for the job before you spend.",
          standards: ["techplus:2.2", "techplus:2.3", "techplus:1.3"],
        },
        {
          key: "tools.2",
          text: "Decide whether a device problem is hardware or software, and choose the free fix to try first.",
          standards: ["techplus:1.4", "techplus:3.2", "cacte:A6.0"],
        },
      ],
      contactMinutes: 60,
      ledMinutes: 60,
      guide: {
        materials: [
          "A TV or projector",
          "Learner phones or laptops",
          "For the real-computer block: one Windows or Mac computer for every two learners, signed in and connected. If you don't have them, run it on your own computer on the projector while each man follows along on his phone (Settings, then About, and the phone's software update screen).",
          "An old desktop or laptop to open up, powered down and unplugged, and a small screwdriver",
          "Two laptop listings written on the board or printed (memory, storage, price)",
          "A made-up monthly bank statement with a few repeating charges (never a real one)",
          "Printed worksheets for anyone without a device",
        ],
        plan60: [
          {
            minutes: 5,
            label: "Partner check-ins and last week's ticket",
            how: "Quick round: one sentence each about how the partner check-in went, or didn't. Ask two men to read the ticket they wrote in chapter 1.",
          },
          {
            minutes: 12,
            label: "Take it apart",
            stepKeys: ["computer-open", "computer-see"],
            how: "Read the open on screen. One volunteer drives the take-apart scene on the big screen while the room calls out each part. If you brought an old computer, open it now and pass the parts around.",
          },
          {
            minutes: 8,
            label: "Read the label",
            stepKeys: ["computer-lesson", "computer-back"],
            how: "Read 'Read the label like you own it' on screen. Then show the two laptop listings side by side and have the room pick one for a kid's homework, and say why. The library lesson goes home: the segment carries its core.",
          },
          {
            minutes: 15,
            label: "On a real computer",
            stepKeys: ["tools-real"],
            how: "Pairs at one computer each, or follow your screen on the projector with phones. 1) Find the specs: on Windows, Settings, then System, then About; on a Mac, the Apple menu, then About This Mac; on a phone, Settings, then About (iPhone: General, then About). Each pair says its memory and storage numbers out loud. 2) See what's using memory: on Windows, press Ctrl, Shift and Esc together for Task Manager, then Performance, then Memory; on a Mac, open Activity Monitor (in Applications, then Utilities) and choose Memory. Open ten browser tabs and watch the number climb, then close them. 3) Check for updates: on Windows, Settings, then Windows Update; on a Mac, System Settings, then General, then Software Update. Don't start a big update in class; just see what's waiting.",
          },
          {
            minutes: 8,
            label: "Hardware or software?",
            stepKeys: ["hwsw-open", "hwsw-lesson", "hwsw-back"],
            how: "Call out problems: cracked screen, app keeps crashing, battery won't hold a charge, slow after an update. The room votes hardware or software, then names the free fix to try first.",
          },
          {
            minutes: 7,
            label: "What you're paying for",
            stepKeys: ["tools-money"],
            how: "Hand out the made-up statement. In pairs, circle every charge that repeats and decide which one this family would cancel first.",
          },
          {
            minutes: 5,
            label: "The mission",
            stepKeys: ["tools-mission"],
            how: "Walk the checklist on screen: it's done with a kid or someone in the house. The two reflections go home with it, since quiet writing doesn't fit today.",
          },
        ],
        plan90: [
          {
            minutes: 10,
            label: "Partner check-ins and last week's ticket",
            how: "Round the room: did you and your partner talk? Then three men read the ticket they wrote in chapter 1, and the room says whether another tech could pick it up cold.",
          },
          {
            minutes: 15,
            label: "Take it apart",
            stepKeys: ["computer-open", "computer-see"],
            how: "Run the scene on the big screen, then open the old computer. Let people hold the processor, the memory sticks and the drive and name each one before you do.",
          },
          {
            minutes: 10,
            label: "Read the label",
            stepKeys: ["computer-lesson", "computer-back"],
            how: "Skim the lesson's main points together, then the two listings.",
          },
          {
            minutes: 20,
            label: "On a real computer",
            stepKeys: ["tools-real"],
            how: "As in the 60-minute plan: specs in Settings, memory in Task Manager or Activity Monitor, and the update screen. With the extra time, each man also finds the same specs on his own phone, and the pairs compare: whose memory filled fastest with ten tabs open, and why?",
          },
          {
            minutes: 10,
            label: "Hardware or software?",
            stepKeys: ["hwsw-open", "hwsw-lesson", "hwsw-back"],
            how: "Run the vote as in the 60-minute plan, then ask each man for one real problem from his house this month and let the room sort it.",
          },
          {
            minutes: 10,
            label: "What you're paying for",
            stepKeys: ["tools-money"],
            how: "Pairs work the made-up statement, then the room compares which charges they'd cancel and why. Nobody shares his own statement.",
          },
          {
            minutes: 5,
            label: "Reflect",
            stepKeys: ["computer-reflect", "hwsw-reflect"],
            how: "Quiet time: one short journal entry and one quick tap. Journals are private.",
          },
          {
            minutes: 10,
            label: "The mission",
            stepKeys: ["tools-mission"],
            how: "Walk the checklist. Each man picks the night he'll do it with his kid or someone in the house, and texts his partner that night before he leaves the room.",
          },
        ],
        talkingPoints: [
          "Three parts do most of the work: the processor thinks, memory holds what's open right now, and storage keeps everything when the power is off.",
          "Memory and storage are both measured in gigabytes, but they're different parts. 8 GB of memory and 256 GB of storage aren't the same number twice.",
          "Ask 'hardware or software?' before you spend a dollar. Software problems often get fixed free: restart, update, reinstall.",
          "Updates close the weak spots crooks use. Turn on automatic updates.",
          "Buy for the job the computer will actually do, and check the repeating charges on your statement once a month.",
        ],
        discussion: [
          "What's something you bought that was more than you needed, or less? How did you decide?",
          "Who in your house makes the calls about devices and updates? Is that working?",
          "What's a repeating charge you'd be surprised to find on your statement?",
          "Circle: when was the last time you got sold a story because you didn't know enough to push back? What would you do now?",
          "Circle: what did your partner check-in look like this week? What made it easy or hard?",
        ],
        debriefs: [
          {
            stepKey: "computer-see",
            ask: [
              "Which part holds what you're working on right now, and what happens to it when the power goes off?",
              "If a laptop slows down with lots of tabs open, which part is struggling?",
            ],
            lookFor:
              "Memory (RAM) holds what's open and empties when the power goes off. Lots of tabs fill memory, so memory is the part struggling, not storage.",
          },
          {
            stepKey: "tools-real",
            ask: ["What did your computer say its memory and storage were?", "What happened to the memory number when you opened ten tabs?"],
            lookFor:
              "He reads two different numbers, for example 8 GB of memory and 256 GB of storage, and knows which is which. The memory in use climbed with the tabs and dropped when he closed them, which is the lab's 'too many tabs' lesson on his own machine.",
          },
        ],
        labCoaching: [
          {
            stepKey: "computer-see",
            commonMistakes: [
              {
                mistake: "Looks for parts before the laptop is open, and nothing happens.",
                say: "Press 'Pull it apart' first. The three finds only start once you can see inside.",
              },
              {
                mistake: "For 'too many tabs and it crawls', taps the storage drive.",
                say: "Storage is where files sleep when it's off. Everything open right now sits in memory, the RAM. That's what runs out with forty tabs.",
              },
              {
                mistake: "Reads '8 GB RAM' and '256 GB SSD' as the same kind of number.",
                say: "Tap each number on the spec sheet and watch which part lights up. Both are gigabytes, but they're two different parts.",
              },
              {
                mistake: "Taps the battery when asked for the brain.",
                say: "The battery powers everything, but the brain is the processor, the CPU. It carries out every step of every app.",
              },
            ],
          },
        ],
        sensitive: [
          "Money: some men can't replace a device right now. Keep the focus on free fixes and paying on purpose, not on what anyone owns.",
          "Never pass around a real bank statement, and never ask anyone to show his own. Use the made-up one.",
          "Kids live in different houses on different days. Say 'a kid in your life' when you can.",
          "Never ask for a password or a sign-in code, even to help someone find a device's settings.",
          "Reflections are private. Invite sharing, never ask for it.",
        ],
        followUp:
          "Open next week with partner check-ins, then ask who found their computer's memory and storage and who cancelled a charge. Let one man tell what surprised him.",
        worksheet: {
          title: "Own your tools",
          intro: "For rooms without enough screens. Everything here is in the chapter.",
          prompts: [
            {
              kind: "match",
              text: "Draw a line from each part to its job.",
              items: [
                "Processor (CPU)",
                "Memory (RAM)",
                "Storage (SSD or hard drive)",
                "Keeps files when the power is off",
                "Does the thinking",
                "Holds what's open right now",
              ],
              answer: "Processor (CPU) → does the thinking; Memory (RAM) → holds what's open right now; Storage (SSD or hard drive) → keeps files when the power is off.",
            },
            {
              kind: "write",
              text: "A laptop says '8 GB RAM, 256 GB SSD.' Which number is memory and which is storage? Which would matter more for a kid who keeps a lot of tabs open?",
              lines: 3,
              answer: "8 GB RAM is memory; 256 GB SSD is storage. They're two different parts. For a kid who keeps a lot of tabs open, memory matters more.",
            },
            {
              kind: "check",
              text: "Hardware or software? Write H or S next to each one.",
              items: ["Cracked screen", "App freezes after an update", "Battery won't hold a charge", "Laptop slow for no clear reason", "Key missing from the keyboard"],
              answer: "H: cracked screen, battery won't hold a charge, key missing. S: app freezes after an update, laptop slow for no clear reason. Software problems usually have free fixes; hardware needs a repair.",
            },
            { kind: "write", text: "Name the free fixes to try first for a software problem, in order.", lines: 2, answer: "Restart it, then update it, then reinstall the app. All three cost nothing. Clearing out a full storage drive is free too." },
            { kind: "write", text: "List the charges that repeat on your statement each month. Circle one nobody in the house uses.", lines: 5, answer: "Personal, no wrong answer. Look for repeating charges like streaming, cloud storage, apps, games, or a free trial that turned into a bill, with one circled. No account numbers on the page." },
            { kind: "draw", text: "Sketch the inside of a computer and label the three main parts.", answer: "Look for three parts drawn and labeled: the processor (does the thinking), the memory or RAM (holds what's open) and the storage drive (keeps files when it's off). Neatness doesn't matter." },
          ],
        },
      },
      items: [
        ...withHeadset(loop("computer", {
          open: {
            title: "Knowing what's under the hood",
            body: `If you've ever popped a hood, traced a leak under the sink, or taken apart something broken just to see inside, you know what changes. You stop being at the mercy of the thing.

A lot of us don't have that with computers. The laptop is slow, your kid needs it for school by Monday, and you're standing in a store looking at a wall of numbers, hoping the salesperson is being straight with you. That's a bad spot to be in when it's your family's money on the counter.

Here's what I believe about ownership. You don't really own something until you understand it well enough that nobody can sell you a story about it. That goes for your car, your lease, and the machines your kids learn on.

Every computer, from a phone to a gaming rig, has three parts doing most of the work. Open one up and find them.`,
          },
          see: {
            title: "Take it apart",
            body: "Pull a laptop apart. Find the part that thinks, the part that holds what you're working on right now, and the part that keeps your files when it's off.",
            scene: "exploded-computer",
            config: { device: "laptop" },
          },
          lesson: "inside-a-computer",
          back: {
            title: "Read the label like you own it",
            body: `Go back to that wall of laptops. Now you can read it. The processor is the thinker. The RAM is the counter space for whatever's open right now. The storage is where everything lives when the power is off, and an SSD beats a spinning hard drive for speed and toughness.

8 GB of memory and 256 GB of storage aren't the same number twice. They're two different parts.

That changes how you spend. Buy for the work the computer will actually do. Homework, email and video calls don't need a gaming machine. A kid who keeps forty tabs open needs memory more than a bigger screen. And a slow laptop isn't always a dead one: too many tabs, or an old hard drive, might be the whole story.

Next time you shop, bring your kid and read the label together. Let them watch you decide, not get sold.`,
          },
          reflect: {
            title: "What you put up with",
            prompt:
              "What's one thing in your house, tech or not, that you've been paying for or putting up with without really understanding it? Keep it in mind for the money part of your plan.",
          },
        }), "computer-see", ["lab_hw_swap"]),
        ...loop("hwsw", {
          open: {
            title: "The house and the house rules",
            body: `A home is two things. There's the building: walls, roof, plumbing. And there's how the home runs: who cooks on Tuesdays, when homework gets done, what time the phones go on the counter. You can't see the second part, but it decides whether a house works.

A father spends a lot of energy on that invisible half. Routines, expectations, the way people in your house talk to each other. Nobody hands you those rules. You set them, you adjust them, and you own how they turn out.

When something's off at home, a good first question is whether it's the building or the way it's being run. A leaking roof needs a repair. A morning that falls apart every school day probably needs a better routine, and a bigger house wouldn't fix it.

Devices split the same way: the part you can hold, and the instructions running on it. Knowing which side a problem is on saves you money.`,
          },
          lesson: "hardware-and-software",
          back: {
            title: "Restart before you replace",
            body: `Here's the move that saves real money: before you replace anything, ask which side the problem is on.

A cracked screen or a battery that won't hold a charge is hardware. Something gets repaired or replaced. An app that freezes, a phone acting strange after a change, a laptop that's sluggish for no clear reason: that's usually software. Restart it. Update it. Reinstall the app. Those cost nothing.

And the updates you keep pushing to "remind me later"? They close the weak spots crooks use. Somebody in the house has to make sure they get installed. That's probably you, and soon it can be you and your kid together.

> **Where this goes:** Help desk, the first rung. "Hardware or software?" is the first question on almost every call, and the answer goes on the ticket. Get the method in this chapter down and you have the habit the whole job runs on.`,
          },
          reflect: {
            title: "Who makes the call",
            prompt: "Who in your house decides when devices get updated, replaced or set up? Pick the closest, then ask yourself if that's the way you want it.",
            quick: ["Me", "Another adult in the house", "The kids, mostly", "Nobody, it just happens"],
          },
        }),
        {
          key: "tools-real",
          kind: "action",
          title: "On your own computer",
          body: `The lab was a model. Now do it on a machine you own. Use a computer if you have one, or your phone if that's what you've got. About fifteen minutes.

This is real help-desk work. "What are the specs?" and "What's using the memory?" are questions techs ask every day, and the answers are already on your screen.`,
          checklist: [
            "Find the specs. On Windows: Settings, then System, then About. On a Mac: the Apple menu, then About This Mac. On an iPhone: Settings, then General, then About. On Android: Settings, then About phone.",
            "Write down the processor, the memory (RAM) and the storage. Say out loud which number is memory and which is storage.",
            "See what's using memory. On Windows, press Ctrl, Shift and Esc together to open Task Manager, then choose Performance, then Memory. On a Mac, open Activity Monitor (in Applications, then Utilities) and choose Memory.",
            "Open ten browser tabs and watch the memory in use climb. Close them and watch it come back down.",
            "Check for updates. Windows: Settings, then Windows Update. Mac: System Settings, then General, then Software Update. iPhone: Settings, then General, then Software Update. Android: Settings, then System or Software update.",
            "Install what's waiting, at a time you won't need the device for an hour.",
          ],
          proofPrompt: "What does your device say its memory (RAM) and storage are? For example: 8 GB memory, 256 GB storage.",
        },
        {
          key: "tools-money",
          kind: "segment",
          role: "return",
          title: "What you're actually paying for",
          body: `Here's where this chapter pays for itself.

**Before you buy a device,** write down what it's for. Then match the parts to the job, not to the price tag or the biggest number on the box. The most expensive laptop on the wall is often built for work your house doesn't do.

**Before you replace one,** check whether it's hardware or software. A restart, an update, or clearing out a full storage drive costs nothing.

**Then look at what you pay every month.** Pull up your bank or card statement and find every charge that repeats: streaming, cloud storage, apps, games, the free trial that quietly turned into a bill. For each one ask: who uses this, and would we notice if it was gone?

> [!TIP] Cancel from inside the account itself, then check next month's statement to make sure the charge really stopped.

Nobody's asking your family to live without anything. Just pay on purpose.`,
        },
        {
          key: "tools-mission",
          kind: "action",
          title: "Know what you own",
          body: "Take stock of the devices in your house with one of your kids, or whoever shares the house with you, and let them do the looking up. You already know where the specs and updates live. Now teach it. The first two are for tonight, about fifteen minutes together. Do the rest later in the week.",
          checklist: [
            "List every computer, tablet and phone in the house, and who uses each one.",
            "Show your kid where one device's specs live, then let them find memory and storage on another device themselves and explain the difference back to you.",
            "Turn on automatic updates on every device in the house, together.",
            "Go through one month of your bank or card statement and circle every charge that repeats. Cancel one nobody uses.",
            "Tell your partner what you found: one thing about your devices and one charge you circled.",
          ],
          proofPrompt: "How did your kid (or whoever you did this with) explain memory and storage back to you?",
          together: true,
        },
        { key: "tools-sponsor", kind: "sponsor", slot: 2 },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "connected",
      title: "Stay connected",
      summary:
        "Being present at home, and the connections that carry your family's day: ports, Wi-Fi, the line into the house, and what stays private along the way.",
      coverImageUrl: "/images/authentic/fathers/father-child-shoulders.jpg",
      sponsorSlot: 1,
      finished: true,
      objectives: [
        {
          key: "connected.1",
          text: "Trace a connection problem in order: the device and its port, cable or pairing first, then the router, the modem and the line into the house.",
          standards: ["techplus:2.5", "techplus:2.9", "cacte:A6.0"],
        },
        {
          key: "connected.2",
          text: "Decide whether a slow connection needs a bigger plan or a free fix, using download, upload and delay.",
          standards: ["techplus:2.7", "techplus:1.3", "cacte:B6.0"],
        },
        {
          key: "connected.3",
          text: "Explain how a website name becomes an address, and decide what's safe to do on public Wi-Fi.",
          standards: ["techplus:2.8", "techplus:6.4", "cacte:A5.0"],
        },
      ],
      contactMinutes: 95,
      ledMinutes: 90,
      guide: {
        materials: [
          "A TV or projector",
          "Learner phones or laptops",
          "For the real-computer block: one Windows or Mac computer for every two learners, on the room's Wi-Fi. Without them, run ping on your own computer on the projector, and each man finds his phone's IP address in its Wi-Fi settings. Phones can't run ping without an extra app, so don't ask anyone to install one.",
          "A home router, and a modem if you have one, unplugged, to pass around",
          "A few cables to hold up: USB-A, USB-C, HDMI and ethernet",
          "A made-up internet bill with a plan speed, an equipment fee and a promo end date (never a real one)",
          "Printed worksheets",
        ],
        plan60: [
          {
            minutes: 5,
            label: "Partner check-ins",
            how: "One sentence each: what you found in last week's mission, what your kid said about memory and storage, and whether you told your partner.",
          },
          {
            minutes: 7,
            label: "Present, then the desk",
            stepKeys: ["present-open", "present-see", "present-back"],
            how: "Read the first paragraph of the open aloud and let it sit for a moment. Then one volunteer runs the desk scene on the big screen while the room tells him where each device goes. Read the troubleshooting order from 'Name it, then fix it' out loud.",
          },
          {
            minutes: 12,
            label: "Follow the signal",
            stepKeys: ["signal-open", "signal-see", "signal-back"],
            how: "Pass the router around. Run the network map on screen and have the room predict what goes dark before you cut each link. Write the order on the board: device, router, modem, line.",
          },
          {
            minutes: 12,
            label: "Why the call freezes",
            stepKeys: ["speed-open", "signal-speed", "speed-back"],
            how: "Run the speed lab on screen. Ask someone to fix the freeze without buying a bigger plan. Then read 'Check first, spend last' together: download, upload, the three checks and where the router goes.",
          },
          {
            minutes: 14,
            label: "On a real computer",
            stepKeys: ["connected-real"],
            how: "1) Find the IP address: on Windows, Settings, then Network and internet, then Wi-Fi, then the network's properties; on a Mac, System Settings, then Wi-Fi, then Details next to the network; on a phone, Wi-Fi settings, then tap the network you're on. It usually starts 192.168 or 10: a private address the router handed out, just like the network map showed. 2) Run ping: on Windows, open Command Prompt (search for cmd) and type ping and a website name, for example the site of your kid's school, without the https part; on a Mac, open Terminal and type ping -c 4 and the site name. Read the time in ms: that's the delay from the speed lab. If it says the request timed out, that site may not answer pings; try another. 3) Optional, on Windows: type ipconfig and find the IPv4 address and the default gateway, which is your router.",
          },
          {
            minutes: 5,
            label: "Follow a request",
            stepKeys: ["private-open", "private-see", "private-back"],
            how: "Run the request scene once at the café with the tunnel off. Ask: what can other people on this Wi-Fi see, and what can't they?",
          },
          {
            minutes: 5,
            label: "The mission",
            stepKeys: ["connected-mission"],
            how: "Walk the checklist: it's done with a kid or someone in the house, and the first two are for tonight. The three library lessons and the reflections go home: the core of each lesson is taught here through its lab and its 'back' segment, and the lessons add the details (fiber, mesh, public and private addresses).",
          },
        ],
        plan90: [
          {
            minutes: 10,
            label: "Partner check-ins",
            how: "Round the room: what did you find in last week's mission, what did your kid explain back, and what did your partner do?",
          },
          {
            minutes: 12,
            label: "Present, then the desk",
            stepKeys: ["present-open", "present-see", "present-back"],
            how: "Read the open, run the desk scene on screen, then hold up each cable and have the room name it and what it carries.",
          },
          {
            minutes: 15,
            label: "Follow the signal",
            stepKeys: ["signal-open", "signal-see", "signal-lesson", "signal-back"],
            how: "Pass the router around and find its ports. Run the network map, home first, then business. Pairs talk through how they'd trace a dead connection at home.",
          },
          {
            minutes: 16,
            label: "Why the call freezes",
            stepKeys: ["speed-open", "signal-speed", "speed-lesson", "speed-back"],
            how: "Run the speed lab, then have anyone willing run a free speed test on his phone and compare it with what his plan promises. Work through the made-up bill line by line.",
          },
          {
            minutes: 20,
            label: "On a real computer",
            stepKeys: ["connected-real"],
            how: "Run the three parts from the 60-minute plan: the IP address, ping and ipconfig. With the extra time, ping two sites and compare the times, then ping the default gateway (the router) and see how much faster it answers. Ask why: it's one hop away instead of many.",
          },
          {
            minutes: 12,
            label: "Follow a request",
            stepKeys: ["private-open", "private-see", "private-lesson", "private-back"],
            how: "Run the request scene, then the café Wi-Fi with the tunnel off and on. Each man writes one rule about free Wi-Fi he'll give his kids.",
          },
          {
            minutes: 5,
            label: "The mission",
            stepKeys: ["connected-mission"],
            how: "Walk the checklist and set the night for it, with a kid or someone in the house. The reflections go home with it.",
          },
        ],
        talkingPoints: [
          "When something won't connect: check the power, then the cable or pairing, then restart, and only then call it broken.",
          "The path into the house is the line, the modem, the router, then your device. When it drops, start at the dark device and work back.",
          "'Slow' comes in three kinds: download, upload and delay. A big download can freeze a call, and a bigger plan often doesn't fix that.",
          "Run a free speed test when the house is quiet and compare it with the plan on your bill before you pay for more.",
          "The padlock means the connection is private, not that the site is real. On free Wi-Fi the bigger risks are fake hotspots and fake sites.",
        ],
        discussion: [
          "What pulls you out of the room when you're home? What's one thing that would help?",
          "When the Wi-Fi drops at your house, what happens next? Who fixes it, and how?",
          "Has anyone paid for a faster plan that didn't fix the problem? What was really going on?",
          "What will you tell the kids in your life about free Wi-Fi?",
          "Circle: when something breaks and everybody looks at you, how do you want to handle it? Who taught you the way you handle it now?",
          "Circle: what did you tell your partner this week, and what did he tell you?",
        ],
        debriefs: [
          {
            stepKey: "present-see",
            ask: ["What did you do when you ran out of the right ports?", "If a monitor stayed dark, what would you check, in what order?"],
            lookFor:
              "He found another way in, like a hub, an adapter, a different port or a wireless link, instead of forcing it. He checks power, then the cable, then restarts before calling it broken.",
          },
          {
            stepKey: "signal-see",
            ask: [
              "When you cut the link between the modem and the router, what went dark, and why?",
              "What does the business spread across several boxes that your home router does in one?",
            ],
            lookFor:
              "Everything past the cut loses the internet, because the router can no longer reach the modem. A business uses separate boxes for jobs a home router squeezes into one.",
          },
          {
            stepKey: "signal-speed",
            ask: ["Who got squeezed when everything was on at once, and why?", "How did you fix the freeze without a bigger plan?"],
            lookFor:
              "The big download filled the whole line, so the call's packets waited in line behind it and arrived late. Fiber didn't fix it, because the download fills a bigger line too. Pausing the download (or running it overnight) or turning on the router's traffic priority fixed it on the same plan, at no cost.",
          },
          {
            stepKey: "private-see",
            ask: ["What could other people on the café Wi-Fi see, and what couldn't they?", "What's the bigger risk on free Wi-Fi?"],
            lookFor:
              "They can see which sites you visit, but HTTPS keeps what you send scrambled. The bigger risks are a fake hotspot or a fake site.",
          },
          {
            stepKey: "connected-real",
            ask: ["What did your IP address start with, and who gave it to your device?", "What time did ping show, and what is that number?"],
            lookFor:
              "Something like 192.168 or 10: a private address the router handed out, the same idea as the network map. The ping time in ms is the delay, the same thing the speed lab showed rising when a download filled the line.",
          },
        ],
        labCoaching: [
          {
            stepKey: "present-see",
            commonMistakes: [
              {
                mistake: "Tries a plug in every port until one takes it.",
                say: "Match the shape of the plug to the shape of the port. Press Hint and the ports it fits light up.",
              },
              {
                mistake: "Runs out of USB-A ports and decides it can't be done.",
                say: "Which of these could connect without a cable? The keyboard can pair over Bluetooth, or the printer can join the Wi-Fi. That frees a port.",
              },
              {
                mistake: "Tries to put the flash drive on Bluetooth.",
                say: "A flash drive has no wireless. It has to have a USB-A port, so something else gives up its port.",
              },
              {
                mistake: "Plugs the monitor in somewhere it can't show a picture.",
                say: "A monitor needs a port that carries a picture: HDMI, or USB-C on many laptops. USB-A won't do it.",
              },
            ],
          },
          {
            stepKey: "signal-see",
            commonMistakes: [
              {
                mistake: "Predicts that cutting the router only knocks out the wired devices.",
                say: "Wi-Fi is only the last hop. Every device, wired or not, reaches the internet through the router, so everything behind it goes dark.",
              },
              {
                mistake: "Cuts one device's cable and thinks the router is broken.",
                say: "Look at what else is still lit. If everything else works, the problem is at the dark device or its own cable.",
              },
              {
                mistake: "Taps around the business map without a plan.",
                say: "Tap a dark device to trace its path. The break is just past the last box that still works.",
              },
              {
                mistake: "Can't find the router in the business layout.",
                say: "A business splits the home router's jobs into separate boxes: a firewall, a router, switches and Wi-Fi access points. Tap each to read its job.",
              },
            ],
          },
          {
            stepKey: "signal-speed",
            commonMistakes: [
              {
                mistake: "Switches to Fiber to fix the frozen call.",
                say: "Watch the delay number. The download fills a bigger line too, so the call still waits behind it. What could you change that costs nothing?",
              },
              {
                mistake: "Turns off the video call to make the freezing stop.",
                say: "The call is the thing you need. Find what's crowding it: tap the game download to pause it, or turn on traffic priority on the router.",
              },
              {
                mistake: "Can't find traffic priority.",
                say: "It's the one setting on the router panel. Many real routers call it QoS or Smart Queue.",
              },
              {
                mistake: "Mixes up upload and download.",
                say: "Download comes to you, like the game or a show. Upload leaves you, like your face on the call or a video you post. Most plans give far less upload.",
              },
            ],
          },
          {
            stepKey: "private-see",
            commonMistakes: [
              {
                mistake: "Predicts that with the tunnel on, nobody can see where he went.",
                say: "The VPN company unwraps every packet to pass it on, so it sees where you went. A tunnel moves your trust. It doesn't make it disappear.",
              },
              {
                mistake: "Thinks the person on the café Wi-Fi can read what he types.",
                say: "Tap 'Someone on the same Wi-Fi' and read the card. With the padlock, they see which site, not what you type.",
              },
              {
                mistake: "Thinks the padlock means the site is the real one.",
                say: "The padlock protects the trip, not the destination. A fake site can have one too.",
              },
              {
                mistake: "Sends the request without tapping any stops.",
                say: "The point is in the stops. Tap DNS, the router and the café Wi-Fi to see what each one knows about you.",
              },
            ],
          },
        ],
        sensitive: [
          "Presence can hurt. Some men don't see their kids every night, or at all right now. Keep it about the time you do have, and never ask who lives where.",
          "An internet bill can be a stretch. Talk about checking before paying, not about what anyone should be able to afford.",
          "Use the made-up bill. Never ask anyone to show a real one.",
          "Never ask for a Wi-Fi password, a router login or any sign-in code, even to help.",
          "Reflections are private. Invite sharing, never ask for it.",
        ],
        followUp:
          "Open next week with partner check-ins, then ask who changed a Wi-Fi password off the sticker and who ran a speed test. Ask what number they got against what their bill says.",
        worksheet: {
          title: "Stay connected",
          intro: "For rooms without enough screens. Use your own house for the answers.",
          prompts: [
            { kind: "write", text: "Write the path into your house in order, from the line outside to your phone.", lines: 2, answer: "Look for: the line outside → modem → router → Wi-Fi or a cable → phone. In some houses the modem and router are one box; that still counts." },
            {
              kind: "match",
              text: "Draw a line from each problem to the first thing to check.",
              items: [
                "Monitor stays dark",
                "Wireless headset won't connect",
                "Whole house lost internet",
                "Is it paired?",
                "Do the modem's lights look normal?",
                "Is it plugged in and switched on?",
              ],
              answer: "Monitor stays dark → Is it plugged in and switched on?; Wireless headset won't connect → Is it paired?; Whole house lost internet → Do the modem's lights look normal?",
            },
            {
              kind: "check",
              text: "Your call freezes while a game downloads. Check everything you'd try before paying for a bigger plan.",
              items: ["Pause the download or set it for overnight", "Move closer to the router or plug in a cable", "Run a speed test when the house is quiet", "Buy a new laptop"],
              answer: "Check the first three: pause the download, move closer or plug in a cable, and run a speed test when the house is quiet. Not: 'Buy a new laptop' — the download is filling the line; try the free fixes first.",
            },
            { kind: "write", text: "What does the padlock (https) in the address bar protect, and what doesn't it protect?", lines: 3, answer: "Look for: it scrambles what you send, so others on the Wi-Fi mostly can't read it. It doesn't prove the site is the real one, and the network can still see which sites you visit." },
            { kind: "draw", text: "Draw your home network: the line, the modem, the router, and every device you can name.", answer: "Look for: line → modem → router → each device, labeled, with Wi-Fi or cable shown. The modem and router may be one box. Every device he can name counts; there's no wrong house." },
            { kind: "write", text: "One thing you'll tell your kids about free Wi-Fi, written the way you'd say it.", lines: 2, answer: "Personal wording; any voice works. Look for at least one point from the chapter: ask staff for the network's real name, use the real app, and save banking for home. A padlock doesn't mean the site is real." },
          ],
        },
      },
      items: [
        ...loop("present", {
          open: {
            title: "Present is a choice you make every night",
            body: `Here's something nobody tells you about being a father: you can be in the house every night and still be missing.

You know the version I mean. Phone in your hand, game on, half listening while your kid tells you about their day. Most of us did it this week.

No 3D scene fixes that, and I won't pretend a cable teaches it. What works is simpler: one hour this week with the phone in another room, and whoever's in front of you gets all of you. Notice what you hear.

The rest of this chapter is the kind of connection I can teach: the cables, the Wi-Fi and the line into the house that carry your family's day. Start at the desk. Getting the right thing plugged into the right place is half of help-desk work.`,
          },
          see: {
            title: "Set up the desk",
            body: "Seven devices, one laptop, and not enough of the right ports. Plug each thing in where it belongs. When you run out of room, find another way.",
            scene: "plug-in-bench",
          },
          back: {
            title: "Name it, then fix it",
            body: `You didn't force the third USB device. You worked out what it needed and gave it another way in. That's the skill: name the port, then fix the problem.

Three ports you'll see everywhere:

- **USB-A**, the flat rectangle: data and power, for a mouse, a keyboard or a charger.
- **USB-C**, the small oval that goes in either way up: data and power, and on many laptops a picture to a monitor too.
- **HDMI**, wide with two slanted corners: picture and sound to a TV or monitor.

Wireless gear like earbuds and headsets uses **Bluetooth**, which links two nearby devices to each other. They have to be introduced once, which is called pairing. Bluetooth isn't Wi-Fi, so restarting the router won't fix a headset.

When something won't connect, a tech goes in order: the power, then the cable or the pairing, then a restart, and only then does he call it broken. Do it out loud in front of your kids. And check the drawer before you buy an adapter. The fix is often already in the house.`,
          },
          reflect: {
            title: "Be honest with yourself",
            prompt:
              "Think about this past week. When were you in the room but not really there, and what pulled you away? You'll come back to this when you write the family part of your plan.",
          },
        }),
        ...withHeadset(loop("signal", {
          open: {
            title: "The house runs on a signal",
            body: `Count what runs through your Wi-Fi on a normal night. Homework. A video call with grandma. Somebody's game. Maybe your own job search, after everyone's asleep. When it drops, every head in the house turns toward you.

The biggest networks in the world run on the same few ideas as the box blinking in your hallway. A line brings the internet in from outside. A **modem** connects your house to that line. A **router** shares the connection with every device and gives each one an address. Learn it at home and you can read a network anywhere.

Look at yours first, then at a business that runs on the same path.`,
          },
          see: {
            title: "Follow the signal",
            body: "Tap each box to see its job. Cut a link and watch what goes dark. Then switch to the business and find the boxes your home router squeezes into one.",
            scene: "network-map",
            config: { layouts: ["home", "business"], start: "home" },
          },
          lesson: "home-gets-online",
          back: {
            title: "The next rung on the ladder",
            body: `What you just traced is a network technician's day: the modem, the router, the switches, the Wi-Fi and every cable in between. When a store's registers go down or an office loses email, a network tech works back link by link, the way you just did.

At home the move is the same. When the Wi-Fi drops, don't guess. Start at the device that's dark and work back toward the internet: the device, the router, the modem, the line.

If the other devices still work, the problem is at the dark one. If nothing works and the modem's lights look wrong, it's the modem or the line. Say each step out loud so the kids learn the order too.

> **Where this goes:** Network technician, the second rung. The national median pay for computer network support specialists is $76,220 a year (US Bureau of Labor Statistics, May 2025). People usually get there after time in support work.`,
          },
          reflect: {
            title: "Under pressure",
            prompt: "When something breaks at home and everyone looks at you, what do you usually do? Then ask yourself whether it's what you want your kids to copy.",
            quick: [
              "I get short with people, then fix it",
              "I fix it fast, and nobody sees how",
              "I hand it to someone else",
              "I stay calm and talk it through",
            ],
          },
        }), "signal-see", ["lab_cabling", "lab_patching"]),
        {
          key: "speed-open",
          kind: "segment",
          role: "open",
          title: "Before you pay for a bigger plan",
          body: `You know this one. You're on a video call for work, the kids are gaming in the next room, and your face freezes mid-sentence.

Most people blame the plan. But "slow" comes in more than one kind, and the speed on your bill only tells you about one of them. Before you spend anything, see what's really happening on the line.`,
        },
        {
          key: "signal-speed",
          kind: "interactive",
          title: "Why the call freezes when the kids are gaming",
          body: "Your work call, a game download, a show in 4K and somebody going live, all on one connection. Pick a plan, turn things on, and see who gets squeezed and why. Then fix the freeze without changing the plan.",
          scene: "speed-lab",
          config: { audience: "adult" },
        },
        { key: "speed-lesson", kind: "lesson", lessonKey: "internet-speed" },
        {
          key: "speed-back",
          kind: "segment",
          role: "return",
          title: "Check first, spend last",
          body: `Here's the money point. A big download takes everything it can get, and your call waits in line behind it. A bigger plan often doesn't fix that, because the download fills the bigger pipe too. The internet company will still gladly sell you one.

Know the two directions. **Download** is data coming to you: a show, a game, a web page. **Upload** is data leaving you: your face on a video call, a live stream, a phone backing up its photos. Most plans give you far less upload than download, so those suffer first.

So when the call freezes, check three things before you call them:

1. Is a big download or upload running? Pause it, set it for overnight, or turn on your router's traffic priority (many routers call it QoS), so calls go first.
2. Is your laptop far from the router? Move closer, or plug in with a cable.
3. Does a free speed test, run when the house is quiet, match the plan on your bill?

Where the router sits matters too. Wi-Fi gets weaker through walls, floors and distance, so a router in a closet at one end of the house leaves the far rooms weak. Put it up high, near the middle and out in the open.

In a big home, a mesh system, several Wi-Fi boxes working as one, carries it further.

If the call still freezes in a quiet house, then a bigger plan, or one with more upload, is worth pricing. That's when paying more actually buys you something.

> [!TIP] While the bill is out, read every line: the plan, any equipment fee, and any promo price with an end date. Put that date on your calendar so the bill doesn't surprise you.`,
        },
        ...loop("private", {
          open: {
            title: "Some conversations are just for us",
            body: `Every family has things that stay in the family. You don't talk about money trouble in the grocery line. You don't get into your kid's struggles where strangers can hear. You wait until you're home, or you step outside and lower your voice.

Your phone makes that same call thousands of times a day. Your bank login, your pay stub, a message from the doctor: each one crosses a lot of other people's equipment to get where it's going.

So how does it find the right place, and who can see it on the way? Follow one and find out.`,
          },
          see: {
            title: "Follow a request",
            body: "Look up a website, send the request, and watch the pieces travel. Then move to a café's Wi-Fi and see who else is on the network.",
            scene: "message-journey",
          },
          lesson: "addresses-and-tunnels",
          back: {
            title: "Privacy is part of protecting the house",
            body: `You just watched something most adults never see. A request split into packets, took different roads and landed in the right place because of an address. DNS turned the name you typed into that address, like the contacts list on your phone.

You also saw the catch: on shared Wi-Fi, other people can see which sites you visit. They mostly can't read what you send, because most sites and apps scramble it. That's what the padlock or "https" in the address means.

So on free Wi-Fi, the bigger dangers are a fake hotspot and a fake site. The padlock means the connection is private, not that the site is the real one.

A VPN, a private tunnel, hides where you're going from whoever runs the Wi-Fi. It's one more layer, not the thing that makes banking safe.

The family version: free Wi-Fi isn't free of risk. Ask the staff for the network's real name, use the real app, and save the banking for home when you can.`,
          },
          reflect: {
            title: "Say it the way you'd say it",
            prompt: "What's one thing your kids should know before they ever join public Wi-Fi? Write it the way you'd actually say it to them.",
          },
        }),
        {
          key: "connected-real",
          kind: "action",
          title: "On your own computer",
          body: `Every device on a network has an address, and you can see yours. You can also measure the delay the speed lab showed you. About fifteen minutes.

Finding the address works on a phone. Running ping needs a Windows or Mac computer. If you only have a phone, do the first item, and do the rest in class or on a library computer if it lets you open Command Prompt or Terminal.`,
          checklist: [
            "Find your IP address. On Windows: Settings, then Network and internet, then Wi-Fi, then your network's properties. On a Mac: System Settings, then Wi-Fi, then Details next to your network. On a phone: Wi-Fi settings, then tap the network you're on.",
            "Look at how it starts. Most homes hand out private addresses that start with 192.168 or 10. Your router gave it to your device, the way the network map showed.",
            "Run ping. On Windows, open Command Prompt (search for cmd) and type ping followed by a website name, without the https part. On a Mac, open Terminal and type ping -c 4 followed by the site name.",
            "Read the time it shows in ms. That's the delay, how long a small message takes to get there and back. If it says the request timed out, that site may not answer pings, so try another.",
            "Optional, on Windows: type ipconfig. Find the IPv4 address (yours) and the default gateway (your router).",
          ],
          proofPrompt: "What did your device's IP address start with, and about how many ms did ping show?",
        },
        {
          key: "connected-mission",
          kind: "action",
          title: "Map your home network",
          body: "Walk through your own network with your kid or someone in your house, and let them find things before you explain them. The first two are for tonight, about fifteen minutes together. Do the rest later in the week.",
          checklist: [
            "Find your modem and router (one box or two?) and let your kid walk you through the path: the line, the modem, the router, the device.",
            "Teach the plug-in idea: have your kid find a USB-A, a USB-C and an HDMI port in the house, and say what each one carries.",
            "Run a free speed test when the house is quiet and compare it with the plan on your bill.",
            "Open your router's app or settings page and count the devices on your network. If your Wi-Fi password is still the one on the sticker, change it on a night when that's easy.",
            "Take one hour with your phone in another room, and give whoever's in front of you all of you.",
            "Tell your partner what you found: one box, one number, one thing you changed.",
          ],
          proofPrompt: "What did your speed test show, next to what your bill says you pay for?",
          together: true,
        },
        { key: "connected-sponsor", kind: "sponsor", slot: 1 },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "protect",
      title: "Protect the house",
      summary:
        "Stewardship: your family's photos, records and money, the buildings and tables that hold them, and the habits that keep them safe.",
      coverImageUrl: "/images/programs/ff-datacenter.jpg",
      sponsorSlot: 3,
      finished: true,
      objectives: [
        {
          key: "protect.1",
          text: "Set up a backup so what matters lives in two places, and explain where cloud data is kept and what keeps it running through a power cut.",
          standards: ["techplus:2.6", "techplus:5.4", "cluster:DT-WC"],
        },
        {
          key: "protect.2",
          text: "Sort and filter a table to answer a question, and decide who should be allowed to see or change a record.",
          standards: ["techplus:5.2", "techplus:5.3", "techplus:6.1"],
        },
        {
          key: "protect.3",
          text: "Spot the signs of a scam message, and lock down an account with a strong password and two-step sign-in.",
          standards: ["techplus:6.2", "techplus:6.3", "cacte:A5.0"],
        },
      ],
      contactMinutes: 90,
      ledMinutes: 90,
      guide: {
        materials: [
          "A TV or projector",
          "Learner phones or laptops",
          "For the phone block: each man's own phone, charged, with the password to his email account (he types it himself; nobody else sees it). If a man doesn't have his email password, he does the backup check today and the two-step sign-in at home.",
          "Two or three printed scam messages with names and numbers changed, and one real message for contrast",
          "A printed sample table with made-up names (Name, Age, Paid) for the sort-and-filter warm-up",
          "Printed worksheets",
        ],
        plan60: [
          {
            minutes: 5,
            label: "Partner check-ins",
            how: "One sentence each: what did your speed test show against your bill, and what did your kid find?",
          },
          {
            minutes: 10,
            label: "Walk into the cloud",
            stepKeys: ["datacenter-open", "datacenter-see", "datacenter-back"],
            how: "Run the data center scene on the big screen and pause before the power gets cut. Ask the room what keeps it running, then show them.",
          },
          {
            minutes: 5,
            label: "What you'd grab in a fire",
            stepKeys: ["cloud-open", "cloud-back"],
            how: "Ask the room, privately in their heads: if your phone went in a lake tonight, what's gone for good? Then put the two-places rule and its three points on screen.",
          },
          {
            minutes: 8,
            label: "Ask the table",
            stepKeys: ["data-open", "data-see", "data-back"],
            how: "One volunteer drives the table scene while the room calls the filter and the sort. Then go through the three habits in 'Who gets to see what.'",
          },
          {
            minutes: 12,
            label: "Sort the inbox",
            stepKeys: ["safety-open", "safety-see", "safety-back"],
            how: "Run Sort the inbox as a group vote. Read each message out loud, let the room call real or fake, then check the sender and the link together. Close on the family rule about sign-in codes.",
          },
          {
            minutes: 17,
            label: "On your phone: backup and two-step sign-in",
            stepKeys: ["protect-real"],
            how: "Phones out. 1) The backup check: on an iPhone, Settings, then your name, then iCloud, then iCloud Backup, and read the date of the last backup; on Android, open Settings and search for 'backup' to find the last backup date, and in the photos app check that backup is on. A backup that's on but last ran months ago isn't protecting anything. 2) Two-step sign-in for email: each man opens his email account's security settings (often under his account or profile, then Security) and turns on two-step verification, also called two-factor. He types his own password; you help by pointing, never by taking the phone. Have him save the backup codes somewhere safe that isn't that email. Anyone without his password today does it at home.",
          },
          {
            minutes: 3,
            label: "The mission",
            stepKeys: ["protect-mission"],
            how: "Walk the checklist: it's done with someone in the house. The three library lessons and the reflections go home: the core of each is taught here through its lab and its 'back' segment.",
          },
        ],
        plan90: [
          {
            minutes: 10,
            label: "Partner check-ins",
            how: "Round the room: what did your speed test show, what did your kid find, and what did your partner find?",
          },
          {
            minutes: 15,
            label: "Walk into the cloud",
            stepKeys: ["datacenter-open", "datacenter-see", "datacenter-lesson", "datacenter-back"],
            how: "Run the scene with the pause before the power cut. Then ask what the household version of each backup is: power, copies, a spare key.",
          },
          {
            minutes: 8,
            label: "What you'd grab in a fire",
            stepKeys: ["cloud-open", "cloud-back"],
            how: "Read the open, then go through the three things in 'Two copies, two places' together.",
          },
          {
            minutes: 12,
            label: "Ask the table",
            stepKeys: ["data-open", "data-see", "data-lesson", "data-back"],
            how: "Pairs answer two questions from the printed sample table by hand first, then run the table scene on screen and compare.",
          },
          {
            minutes: 18,
            label: "Sort the inbox",
            stepKeys: ["safety-open", "safety-see", "safety-lesson", "safety-back"],
            how: "Group vote on the scene, then the printed messages. Each pair writes the tells they found. Close on the family rule about sign-in codes.",
          },
          {
            minutes: 20,
            label: "On your phone: backup and two-step sign-in",
            stepKeys: ["protect-real"],
            how: "As in the 60-minute plan: the last-backup date, then two-step sign-in for email. With the extra time, each man opens his cloud photos from the web on a laptop or another phone, signed in as himself, and finds a photo he took this week. That's proof the backup is really working, not just switched on.",
          },
          {
            minutes: 4,
            label: "Reflect",
            stepKeys: ["cloud-reflect", "datacenter-reflect", "safety-reflect"],
            how: "Quiet time: one short journal entry and two quick taps. Journals are private.",
          },
          {
            minutes: 3,
            label: "The mission",
            stepKeys: ["protect-mission"],
            how: "Walk the rest of the checklist and set the night for it with someone in the house.",
          },
        ],
        talkingPoints: [
          "The cloud is somebody else's computers, in buildings called data centers, reached over the internet.",
          "Anything that matters lives in at least two places. One copy is one bad day away from gone.",
          "Data centers plan for the bad day: batteries carry the load at once, generators take over, and copies live in a second building.",
          "Filtering and sorting change what you see, not the data. Permissions decide who can see or change what.",
          "Scam messages run on pressure, an unexpected link, and a request for money or a code. Go to the real app or number yourself.",
          "Two-step sign-in on your email first. Never read a sign-in code to anyone who asks for it.",
        ],
        discussion: [
          "If your phone went in a lake tonight, what would your family lose for good?",
          "Which places hold your family's information that you'd never really thought about?",
          "What scam messages have you or your family gotten lately? What made them convincing?",
          "How will you bring this up with your parents or your kids without making them feel foolish?",
          "Circle: what's one bad day your household isn't ready for? What's the smallest step that covers it?",
          "Circle: what did you lock down this week, and what did your partner say he'd do?",
        ],
        debriefs: [
          {
            stepKey: "datacenter-see",
            ask: ["When the power was cut, what kept the servers running, and in what order?", "Why does the photo get copied to a second building?"],
            lookFor:
              "Batteries carried the load right away, then generators took over. The second copy means one fire or flood can't destroy both.",
          },
          {
            stepKey: "data-see",
            ask: ["Did you use a sort, a filter, or both to answer the question?", "Did any of that change the data?"],
            lookFor:
              "Filter to keep only the rows that match, sort to put them in order, and neither one changes the data. Strong answers name the column they used.",
          },
          {
            stepKey: "safety-see",
            ask: ["Which message fooled the most people, and what gave it away?", "What's the safe move when a message says your account is locked?"],
            lookFor:
              "Pressure, an unexpected link, a sender that's a little off, a request for money or a code. The safe move is to open the real app or call the number you already have.",
          },
          {
            stepKey: "protect-real",
            ask: ["When did your phone last back up, and how did you know?", "Why does two-step sign-in go on your email before anything else?"],
            lookFor:
              "He read an actual date and time off the backup screen, not just a switch that says on. Email comes first because every other account's password gets reset through it, so whoever holds the email holds the rest.",
          },
        ],
        labCoaching: [
          {
            stepKey: "datacenter-see",
            commonMistakes: [
              {
                mistake: "Taps the switchgear to move the load while the generator is still starting.",
                say: "The lab stops you for a reason: a generator that isn't up to speed would drop every server. Confirm it's running steady first, then move the load.",
              },
              {
                mistake: "Waits and watches, and the batteries run out.",
                say: "The batteries only last minutes. Go straight to the generator, confirm it, then the switchgear. Calm, but no pause.",
              },
              {
                mistake: "Switches back to utility power while the utility is still out.",
                say: "Wait until the utility is back and holding steady. Switching back early puts the building on a dead feed.",
              },
              {
                mistake: "Moves work onto the row that's heating up, or opens healthy racks looking for the bad drive.",
                say: "Read the temperatures and move work to the cool row, or bring the spare cooling unit online. For the drive, scan the rack tops for the amber light before you open anything.",
              },
            ],
          },
          {
            stepKey: "data-see",
            commonMistakes: [
              {
                mistake: "Predicts a second condition will show more rows.",
                say: "A row has to pass every condition. A second one can only hide rows, never bring them back. That's what AND means.",
              },
              {
                mistake: "Ticks every column under Show.",
                say: "Ask only for what the card needs. The lab will tell you which columns don't belong.",
              },
              {
                mistake: "Gets the right rows in the wrong order.",
                say: "The filter picked the rows. Now set the sort the card asks for, like oldest first.",
              },
              {
                mistake: "Lets every family see the whole Paid column.",
                say: "A family sees only their own child's row. Who owes money is nobody else's business. The coach sees every row so he can follow up.",
              },
            ],
          },
          {
            stepKey: "safety-see",
            commonMistakes: [
              {
                mistake: "Predicts that any message that rushes you is fake, then marks the real urgent one fake.",
                say: "Real messages can be urgent too. Rushing is one clue of three: check who really sent it, where the link goes, and what it asks for.",
              },
              {
                mistake: "Judges by how official it looks.",
                say: "Logos are easy to copy. Tap to see the real sender address, and preview where the link really goes.",
              },
              {
                mistake: "Trusts a message because it's from a name he knows.",
                say: "Accounts get taken over. A familiar name asking for a code or money is still a tell. Call that person on the number you already have.",
              },
              {
                mistake: "Finishes with a miss and thinks the task is done.",
                say: "The last task needs no misses. Press Start over and sort the inbox again, checking every sender.",
              },
            ],
          },
        ],
        sensitive: [
          "Some men in the room have lost money to a scam, or have family who did. Never make anyone feel foolish. Clicking happens to careful people.",
          "Money pressure makes scams land harder. Keep it practical and never ask what anyone lost.",
          "Never ask anyone to show or say a password, a sign-in code or an account detail, even as an example. Help with settings by pointing, never by taking the phone.",
          "Photos and records can bring up loss or custody situations. Keep the 'what would you lose' question private unless someone wants to share.",
          "Reflections are private. Invite sharing, never ask for it.",
        ],
        followUp:
          "Open next week with partner check-ins, then ask who turned on two-step sign-in with a family member and whose family photos are now really in two places. Say the small wins out loud. If a data center visit is planned, remind everyone of the site's rules and the meeting time.",
        notes:
          "A data center visit. Classes Forever Forward leads include one. In a class your organization leads, it happens only when Forever Forward or your organization has arranged one with a site. If nothing is arranged, don't mention a visit as if it's coming. The stand-in when there's no visit: in a class with headsets, run the Proving Ground data center jobs (power up the rack, replace a failed drive); otherwise, run the data center lab on the projector with a pause before each incident.\n\nBefore the visit: confirm the date, the time, the head count and who your host is. Ask the site for its rules and pass them on a week ahead: what ID to bring, what to wear on your feet, and whether phones and photos are allowed. Don't guess at a site's rules. Sort out rides and child care early, since those are what keep men home.\n\nOn the floor, look for five things that match the lab: 1) where the power comes in from the utility, and the generators; 2) the UPS batteries; 3) the cooling, and the cold and hot aisles; 4) the racks and the cabling, and the status lights on the servers; 5) the people, and what each one's job is.\n\nFour questions for the host: What does a normal shift look like here? What jobs work in this building, and how did the people in them get started? What happens here when the power goes out? What would you tell a man starting at help desk who wants to work in a place like this?\n\nAfterward, a 10-minute debrief: Which of the five did you see? What matched the lab, and what surprised you? Which job in that building could you see yourself doing, and what's one step toward it?",
        worksheet: {
          title: "Protect the house",
          intro: "For rooms without enough screens. Never write a real password or account number on this page.",
          prompts: [
            { kind: "write", text: "Name three things your family would lose for good if your phone went in a lake tonight.", lines: 3, answer: "Personal, no wrong answer. Look for specific things, like photos that aren't backed up anywhere or papers he couldn't replace quickly. Whatever he names is what this week's mission fixes." },
            {
              kind: "check",
              text: "Which of these are in two places today? Check the ones that are.",
              items: ["Family photos", "Birth certificates", "Tax returns", "The lease or mortgage papers", "Insurance cards"],
              answer: "Personal, no wrong answer. The goal is all five: originals in one safe spot at home, plus a clear photo or scan in a protected cloud folder. Each unchecked box is a step for the mission.",
            },
            {
              kind: "match",
              text: "Draw a line from each data center part to its job.",
              items: [
                "UPS batteries",
                "Generators",
                "A second building",
                "Keeps a copy if the first building is lost",
                "Carry the load the instant the power fails",
                "Take over for the long haul",
              ],
              answer: "UPS batteries → carry the load the instant the power fails; Generators → take over for the long haul; A second building → keeps a copy if the first building is lost.",
            },
            { kind: "write", text: "A table has the columns Name, Age and Paid. How would you find who still owes, oldest first?", lines: 2, answer: "Filter the Paid column to 'no' so only the people who still owe are left, then sort by Age, largest first. Neither step changes the data." },
            {
              kind: "check",
              text: "Which signs say a message is probably a scam? Check all that fit.",
              items: [
                "It says act now or lose your account",
                "It has a link you didn't expect",
                "It asks for a sign-in code",
                "It asks you to pay a fee to start a job",
                "It came from your bank's app, which you opened yourself",
              ],
              answer: "Check the first four: act now, an unexpected link, asking for a sign-in code, a fee to start a job. Not: the message in your bank's app — you opened that app yourself.",
            },
            { kind: "write", text: "Write your family's rule about sign-in codes the way you'll say it at the table.", lines: 2, answer: "Personal wording. Look for: nobody shares a sign-in code with anyone who calls or texts for it — not the bank, the phone company or family — and we check with each other before acting on an urgent message." },
          ],
        },
      },
      items: [
        ...withHeadset(loop("datacenter", {
          open: {
            title: "I built the buildings",
            // STORY: TJ, a real moment from building data centers (walking a finished floor for the first time, or a power test that held) would land here.
            body: `This is the part of the course closest to my own work.

You've heard people say a photo is "saved to the cloud." The cloud is a real building. You may have driven past one without knowing it: big and plain, few windows, a serious fence, and a lot of power running in.

Inside are rows of servers, the cooling that keeps them from overheating, and the backup power that keeps them running when the grid doesn't.

I want you to see it because it changes how you think about your family's things. It's concrete, steel, cable, and people who show up every day to keep it running. A lot of that work is hands-on.

Follow a photo in, then take a shift keeping it safe.`,
          },
          see: {
            title: "Walk into the cloud",
            body: "Follow a family photo into a data center, then run the floor for a shift: the power fails, a cooling unit quits and a drive goes bad. Keep every server up.",
            scene: "data-center",
          },
          lesson: "data-centers",
          back: {
            title: "The work nobody sees",
            body: `Every save on your shift was planned before the bad day came: batteries for the first minutes, a generator for the long haul, a copy of the photo in another building. Nobody at home ever knew there was a problem.

That's the thinking behind a data center: a spare for everything that matters. Power, cooling, network, copies of the data.

It's a good way to run a household. A little money set aside. A spare key with someone you trust. The important papers in two places. Your kids won't thank you for the emergency that never happened, but they'll grow up in a house that held steady.

> **Where this goes:** Data center technician, on the climb from help desk toward systems work. Technicians install servers in the racks, run and label cable, swap failed parts and keep watch around the clock. Classes Forever Forward leads include a visit to a real data center, and Proving Ground lets you practice the job first.`,
          },
          reflect: {
            title: "The bad day",
            prompt:
              "What's one bad day your family isn't ready for yet (a lost phone, a lost job, a car that won't start), and what's the smallest step that would cover it? Keep it: it may become the money part of your plan.",
          },
        }), "datacenter-see", ["lab_power", "lab_storage", "drive_swap"]),
        ...loop("cloud", {
          open: {
            title: "What you'd grab in a fire",
            body: `Ask anyone what they'd grab if the house were on fire, after the people, and the answer is almost always the same: the pictures.

First steps. Birthday candles. The one photo you have of your own father. For most families, all of that lives on one phone: the same phone that rides in a back pocket, sits on the edge of the sink, and gets handed to a three-year-old.

The papers are the same story: birth certificates, tax returns, the lease, the insurance cards. A lot of us couldn't put our hands on all of them in ten minutes.

I call this stewardship: taking care of what's been put in your hands so it's still there for the people coming after you. It's quiet work nobody notices until the day it matters.

You just walked through the building where "the cloud" lives: somebody else's computers, reached over the internet. Here's how to use it for what your family can't replace.`,
          },
          back: {
            title: "Two copies, two places",
            body: `The rule I want you to keep: **anything that matters lives in at least two places.** Photos on the phone and in the cloud.

Papers in a safe spot at home, and a clear photo or scan of each in a protected cloud folder, so if an original is lost you still have the numbers and details to replace it. One copy is one bad day away from gone.

Three things to know before you count on it:

- **A backup only saves what it has already copied.** Most phones copy new photos when they're on Wi-Fi, so a day of pictures with no signal isn't saved until the phone gets back on. Check that backup is really on: on an iPhone, open Settings, tap your name, then iCloud. On most Android phones, open the Photos app and tap your profile picture.
- **Your account is the key.** A reused password and no two-step sign-in moves the family photos from the edge of the sink to a storage unit with a cheap lock. We'll fix that before this chapter is done.
- **Extra space costs money.** Before you pay for more, clear out the duplicates and the blurry ones, and check whether a plan you already pay for includes storage.`,
          },
          reflect: {
            title: "If it all went in the lake",
            prompt: "If your phone went in a lake tonight, what would your family lose for good? Pick the closest, then fix it in this week's mission.",
            quick: [
              "Photos that aren't backed up anywhere",
              "Papers I couldn't replace quickly",
              "Not much, it's already in two places",
              "Honestly, I don't know yet",
            ],
          },
        }),
        {
          key: "data-open",
          kind: "segment",
          role: "open",
          title: "Who has your family's information",
          body: `Think about every place your family's information lives. The school has your kid's name, birthday, address and who's allowed to pick them up. The clinic has your health history. The bank has every dollar in and out.

Each of those is a row in somebody's table: one row per person, one column per fact. When the school pulls up the pickup list, or the bank flags a strange charge, a program is asking that table a question.

That matters two ways. At work, it's everyday IT: pulling records, fixing wrong ones, deciding who can see what. At home, it's your family's information, and you get a say in who has it.

Start with a small table and ask it your own questions.`,
        },
        {
          key: "data-see",
          kind: "interactive",
          title: "Ask the table",
          body: "A small table of sign-ups. Build your own question one part at a time, and watch it turn into the query a database runs and come back with exactly the right rows.",
          scene: "data-table",
          config: {},
        },
        { key: "data-lesson", kind: "lesson", lessonKey: "data-and-databases" },
        {
          key: "data-back",
          kind: "segment",
          role: "return",
          title: "Who gets to see what",
          body: `That's a lot of IT work up close: a precise question, run against a table, bringing back exactly the rows you asked for. None of it changed the data, only what you were looking at.

The part to carry home is **permissions**: the rules for who can see or change what. A coach sees every player. A parent sees only their own kid. The same idea runs your family's records:

- **Fewer copies of your card.** Every app or site with your card saved is one more place it can leak. Remove the ones you don't use.
- **Ask why.** When a form wants your Social Security number, ask whether it's required and how it's kept.
- **Get wrong records fixed.** A wrong row can cost real money, like a bill marked unpaid after you paid it. Find out who keeps that table and ask them to correct it.`,
        },
        ...loop("safety", {
          open: {
            title: "Locking the door",
            // STORY: a scam message that reached someone in TJ's family, and how they caught it (or didn't), would land here.
            body: `You lock the door at night. You check that the stove is off. You know who your kids are riding with. None of that is fear. It's part of looking after people.

The front door isn't the only way in anymore. Your bank account, your kids' photos, your tax records and your name can all be reached from the phone in your hand.

The people trying to get in aren't picking locks. They send texts that look like they came from your bank, and they count on you being busy, tired and worried about money. A fake overdraft alert is a lot harder to ignore when the account really is tight.

Everything we just put in the cloud is only as safe as the account that holds it. Protecting it takes a few habits, about as hard as locking a door. First, see how convincing the fakes have gotten.`,
          },
          see: {
            title: "Sort the inbox",
            body: "An overdraft alert, an unpaid toll, a job offer, a message from a cousin's account. Check who really sent each one and where its link goes, then sort it: real or fake.",
            scene: "spot-the-fake",
            config: { audience: "adult" },
          },
          lesson: "staying-safe-online",
          back: {
            title: "Lock it down, then teach it",
            body: `You just did what a help-desk tech does when someone forwards a strange message: slowed down, checked the sender, checked the link, and didn't let pressure decide.

Now lock the house:

- Long, different passwords, kept in a password manager.
- Two-step sign-in, starting with your email, because email is how every other account gets reset. A passkey or an authenticator app is stronger than a texted code, but a texted code beats nothing.
- Updates installed.
- One family rule, said out loud: nobody reads a sign-in code to anyone who calls or texts asking for it. Not the bank, not the phone company, not someone claiming to be family.

> [!CAREFUL] The scams that work best are about money: a fee to start a new job, a last chance to settle a debt, an unpaid toll, a relative who needs cash today. A real one will still be real after you hang up and call the number you already have.

Then teach it to your kids and your parents. Show them a real fake and let them find the tells.`,
          },
          reflect: {
            title: "Bring it up right",
            prompt: "Who in your family is most likely to fall for a scam message? Pick one, then think about how you'll bring it up without making them feel foolish.",
            quick: ["My parents or an older relative", "My kids", "Another adult in my house", "Me, if I'm honest"],
          },
        }),
        {
          key: "protect-real",
          kind: "action",
          title: "On your phone",
          body: `"Backup is on" and "backup worked" aren't the same thing. Check your own phone first, then lock the account it all hangs on. About fifteen minutes, with your email password handy. Type it yourself, and never read a sign-in code to anyone.`,
          checklist: [
            "Find when your phone last backed up. On an iPhone: Settings, then your name, then iCloud, then iCloud Backup. On Android: open Settings and search for 'backup'.",
            "If the last backup is more than a few days old, or there isn't one, turn backup on and let it run tonight on Wi-Fi and the charger.",
            "In your photos app, check that photo backup is on. Then open your cloud photos on another device or on the web and find a photo you took this week.",
            "Turn on two-step sign-in for your email. Open your email account's security settings (often under your account or profile, then Security) and look for two-step verification or two-factor.",
            "Save the backup codes it gives you somewhere safe that isn't that same email, like printed in a drawer or in a password manager.",
          ],
          proofPrompt: "What date did your phone say it last backed up?",
        },
        {
          key: "protect-mission",
          kind: "action",
          title: "Back up and lock down",
          body: "Now do it for the family. Sit down with someone in your house, your kid, your partner or a parent, and let them do the tapping while you talk it through. The first two are for tonight, about fifteen minutes together. Do the rest later in the week.",
          checklist: [
            "Do the backup check on their phone together: find the last backup date, and turn backup on if it's off.",
            "Set up two-step sign-in on their email together. They type their own password, and you point.",
            "Turn on two-step sign-in for your bank.",
            "Start using a password manager (your phone or browser has one built in) and move your most important accounts to long, different passwords.",
            "Keep your key papers in two places: originals in one safe spot at home, clear photos or scans in a protected cloud folder.",
            "Agree on a family rule out loud: we never share a sign-in code with anyone who calls or texts, and we check with each other before acting on an urgent message.",
            "Tell your partner which two things you locked down, and ask him what he did.",
          ],
          proofPrompt: "Who did you set up two-step sign-in with, and what did their phone say about its last backup?",
          together: true,
        },
        { key: "protect-sponsor", kind: "sponsor", slot: 3 },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "lead",
      title: "Lead what's next",
      summary:
        "Being the example your kids learn from, and leading your family through AI, chatbots, the software that runs everything, and the smart devices already on your Wi-Fi.",
      coverImageUrl: "/images/future/hero-father-future.jpg",
      sponsorSlot: 4,
      finished: true,
      objectives: [
        {
          key: "lead.1",
          text: "Explain how an AI learns from examples, and spot how lopsided training data leads to unfair results.",
          standards: ["techplus:3.5", "cluster:DT-DSAI", "cacte:8.0"],
        },
        {
          key: "lead.2",
          text: "Decide when to use, check or skip a chatbot's answer, and what never to type into one.",
          standards: ["techplus:3.5", "techplus:6.1", "cacte:5.0"],
        },
        {
          key: "lead.3",
          text: "Put exact steps in order to make a simple program work, find and fix the bug when it doesn't, and explain why a person still has to read and test code an AI writes.",
          standards: ["techplus:4.4", "cacte:C5.0", "cluster:DT-SS"],
        },
        {
          key: "lead.4",
          text: "Identify the small computers and smart devices in a home, and set each one up with its own password and updates.",
          standards: ["techplus:2.1", "techplus:6.2"],
        },
      ],
      contactMinutes: 75,
      ledMinutes: 90,
      guide: {
        materials: [
          "A TV or projector",
          "Learner phones or laptops, with a free chatbot open on at least one",
          "Index cards with the steps for a simple job (for example, making a sandwich), cut apart and shuffled, one set per pair",
          "Printed worksheets",
        ],
        plan60: [
          {
            minutes: 5,
            label: "Partner check-ins",
            how: "One sentence each: what did you lock down last week, and what did your partner lock down?",
          },
          {
            minutes: 15,
            label: "Teach the machine",
            stepKeys: ["ai-learns-open", "ai-learns-see", "ai-learns-back"],
            how: "Put the scene on the big screen and let the room pick the examples. Then make the examples lopsided on purpose and ask what changed, and who that would hurt in real life.",
          },
          {
            minutes: 15,
            label: "Build a sentence like a chatbot",
            stepKeys: ["chatbots-open", "chatbots-see", "chatbots-back"],
            how: "Have someone guess the next word before the machine does. The point lands when the room watches a confident wrong answer get built one word at a time. Then read the 'sharp coworker' rules on screen.",
          },
          {
            minutes: 15,
            label: "Put the steps in order",
            stepKeys: ["software-open", "software-see", "software-back"],
            how: "Pairs put the shuffled index cards in order first. Then run the robot scene on screen: the room calls out each card for Mission 1, then everyone predicts and runs 'Find the bug' together. Ask: did the computer make a mistake, or did the steps?",
          },
          {
            minutes: 10,
            label: "Smart devices, then the mission",
            stepKeys: ["lead-mission"],
            how: "Read the smart-device part of 'The thinking is the job' on screen. Show of hands: how many smart devices are on your Wi-Fi? Nobody knows for sure. Walk the checklist, done with a kid; the first two are for tonight. The three library lessons and the reflections go home: the core of each is taught here through its lab and its 'back' segment, and the lessons add the details (variables, loops, which languages do what). Ask each man to find three job posts before next week: it's the job-post mission in chapter 6.",
          },
        ],
        plan90: [
          {
            minutes: 10,
            label: "Partner check-ins",
            how: "Round the room: what did you lock down, and did anyone at home push back?",
          },
          {
            minutes: 20,
            label: "Teach the machine",
            stepKeys: ["ai-learns-open", "ai-learns-see", "ai-learns-lesson", "ai-learns-back"],
            how: "Run the scene as in the 60-minute plan, then skim the lesson. Small groups name one real tool that decides something about them and ask what it was trained on.",
          },
          {
            minutes: 20,
            label: "Build a sentence like a chatbot",
            stepKeys: ["chatbots-open", "chatbots-see", "chatbots-lesson", "chatbots-back"],
            how: "Run the scene, then ask a real chatbot something the room already knows the answer to, live on screen, and check it together. Never type anyone's private information.",
          },
          {
            minutes: 25,
            label: "Put the steps in order",
            stepKeys: ["software-open", "software-see", "software-lesson", "software-back"],
            how: "Index cards in pairs, then the robot scene in pairs on phones or laptops: Mission 1, then 'Find the bug'. Then the sandwich test from the lesson: one man reads steps, another follows them word for word.",
          },
          {
            minutes: 5,
            label: "Reflect",
            stepKeys: ["ai-learns-reflect", "chatbots-reflect"],
            how: "Quiet time: one short journal entry and one quick tap. Journals are private.",
          },
          {
            minutes: 10,
            label: "The mission",
            stepKeys: ["lead-mission"],
            how: "Each man lists the smart devices in his own house and car, then walk the checklist and set the night for it with a kid. Ask each man to find three job posts before next week: it's the job-post mission in chapter 6.",
          },
        ],
        talkingPoints: [
          "Today's AI learns patterns from examples. Lopsided examples, lopsided results. Ask what it was trained on.",
          "A chatbot picks likely next words, and it sounds just as sure when it's wrong. Check anything about health, money or the law.",
          "Nothing private goes into a chatbot: no passwords, no Social Security numbers, nobody else's business.",
          "AI can write code now. A person still decides what's wanted, reads the code and tests it. The thinking is the job.",
          "Every smart device is a small computer on your Wi-Fi. It needs a password you chose and updates.",
        ],
        discussion: [
          "What's one pattern your kids are picking up from you, good or bad?",
          "Where has an AI tool made a decision about you: a job application, a loan, a charge flagged at the bank?",
          "What family rule would you set for chatbots? How would you say it?",
          "Does AI writing code change whether you'd want to learn this work? Why or why not?",
          "Circle: when was the last time you said 'I don't know, let's find out' in front of your kids? What makes it hard to say?",
          "Circle: what did you and your partner each get done this week, and what's in the way of the rest?",
        ],
        debriefs: [
          {
            stepKey: "ai-learns-see",
            ask: ["What happened when the examples were lopsided?", "Where in real life could that hurt someone?"],
            lookFor:
              "The machine learned the lopsided pattern and repeated it with confidence. Strong answers name a real case, like a hiring tool, a bank flag or face recognition.",
          },
          {
            stepKey: "chatbots-see",
            ask: ["How did the machine pick each word?", "Why did the wrong answer sound as sure as the right one?"],
            lookFor:
              "It picks a likely next word, over and over. Likely isn't the same as true, so a wrong answer comes out in the same confident voice.",
          },
          {
            stepKey: "software-see",
            ask: ["Where did the robot go wrong, and which card was the bug?", "How did you find it?"],
            lookFor:
              "The robot did exactly what the cards said, not what was meant. In 'Find the bug', card 5 turns it left toward the park, so the next Move forward crashes. He found it by running it, watching where it went wrong, and looking at the card just before the crash.",
          },
        ],
        labCoaching: [
          {
            stepKey: "ai-learns-see",
            commonMistakes: [
              {
                mistake: "Labels a shoe against where it sits on the chart.",
                say: "That spot is where the other kind of shoe lives, so the label teaches it the wrong thing. Undo it. Undo is free.",
              },
              {
                mistake: "Keeps adding more of the same kind of shoe and the score won't climb.",
                say: "Look at the test shoes marked in red. What kind are most of them? Show it one of those. One good example of each kind beats ten of the same.",
              },
              {
                mistake: "Predicts the lopsided set will get high-tops wrong.",
                say: "Every basketball example was a high-top, so it learned 'high ankle means basketball'. The ones it misses are the low-top basketball shoes.",
              },
              {
                mistake: "Sees a good overall score and decides the lopsided machine is fine.",
                say: "Look at the low-top group on its own. The overall score still looked fine, and that's exactly how a gap like this hides.",
              },
            ],
          },
          {
            stepKey: "chatbots-see",
            commonMistakes: [
              {
                mistake: "Marks the answer true because it sounds sure.",
                say: "It sounds just as sure when it's wrong. Ask: how would we know? Then look at where to check.",
              },
              {
                mistake: "Thinks the machine looked the answer up.",
                say: "It picked the most likely next word, one at a time. Unless a chatbot is connected to a source like a search, it isn't checking facts.",
              },
              {
                mistake: "Predicts turning creativity up makes it pick the top word more often.",
                say: "Watch the bars. Turning creativity up flattens them, so the top word gets picked less often and the less likely words get a chance.",
              },
            ],
          },
          {
            stepKey: "software-see",
            commonMistakes: [
              {
                mistake: "Guesses the number of Move forward cards instead of counting tiles.",
                say: "Count the tiles on the map, or tap the robot to run one card at a time. It does exactly what the cards say and nothing else.",
              },
              {
                mistake: "In 'Find the bug', changes the card where the robot crashed.",
                say: "The step where it crashes isn't always the step that's wrong. Look at the card just before: which way was it facing?",
              },
              {
                mistake: "Writes the same steps out three times instead of using Repeat.",
                say: "It works, and that counts. Now put the steps you do at each door inside Repeat 3 times, so you write them once.",
              },
              {
                mistake: "Drives around the closed road with turns instead of the If card.",
                say: "That only works because you already knew the road was closed. Use the If card where the robot reaches the cones, so it checks for itself.",
              },
            ],
          },
        ],
        sensitive: [
          "Some fathers are worried about AI and their jobs or their kids' futures. Take it seriously and keep it factual. Nobody in the room needs a prediction they can't check.",
          "Talking about the patterns kids learn can bring up how men were raised. Let people keep that private.",
          "Never paste anyone's private information into a chatbot during the session, including your own.",
          "Never ask for passwords or sign-in codes.",
          "Reflections are private. Invite sharing, never ask for it.",
        ],
        followUp:
          "This chapter hands off to Your Path Forward. Open next week with partner check-ins, and ask each man ahead of time to bring his 'Your why' answer from chapter 1 and the three job posts he found, on his phone or on paper. If you've lined up a guest for the last session, confirm the time this week.",
        worksheet: {
          title: "Lead what's next",
          intro: "For rooms without enough screens. No chatbot needed.",
          prompts: [
            {
              kind: "write",
              text: "A hiring tool learned from a company's old hiring decisions. What question would you ask about it, and why?",
              lines: 3,
              answer: "Look for: 'What was it trained on?' Old hiring decisions can hold unfair patterns, and the tool learns and repeats them, so the people left out before can get worse results.",
            },
            {
              kind: "check",
              text: "Which of these would you check somewhere you trust before acting on a chatbot's answer? Check all that fit.",
              items: ["A dose of medicine", "A late fee in your lease", "Another word for 'reliable'", "A court case it named", "What you owe in taxes"],
              answer: "Check four: the medicine dose, the lease late fee, the court case and the taxes — health, money and the law get checked first. Not: another word for 'reliable' — that's low stakes and easy to judge yourself.",
            },
            { kind: "write", text: "List three things that never go into a chatbot.", lines: 3, answer: "Look for: passwords, Social Security numbers, and other people's private business. Any private detail counts, like an account number or a sign-in code." },
            {
              kind: "match",
              text: "Draw a line from each building block of code to its everyday version.",
              items: ["Variable", "If/else", "Loop", "Function", "Check every seat on the bus", "Make a sandwich", "The score on a scoreboard", "If it rains, take the bus"],
              answer: "Variable → the score on a scoreboard; If/else → if it rains, take the bus; Loop → check every seat on the bus; Function → make a sandwich.",
            },
            {
              kind: "write",
              text: "Write exact steps for brushing your teeth. Then circle any step someone could follow the wrong way.",
              lines: 5,
              answer: "Look for small, exact steps in order (pick up the brush, take the cap off, how much toothpaste, how long, rinse). Circled steps should be vague ones like 'brush your teeth' or 'use some toothpaste.'",
            },
            { kind: "draw", text: "Draw a map of your home and mark every smart device on your Wi-Fi.", answer: "Personal; there's no wrong home. Look for smart devices marked, like the doorbell, cameras, TV, speakers and smart plugs. Each one needs a password he chose and updates turned on." },
          ],
        },
      },
      items: [
        ...loop("ai-learns", {
          open: {
            title: "They learn from what they see",
            body: `Your kids are learning from you all the time, and mostly not from what you tell them. They learn from what they see. How you talk to the people you love. What you do when you're angry. Whether you finish what you start. Whether you apologize when you're wrong.

That's heavy. It's also good news. You don't have to give perfect speeches. You have to give them good examples, over and over, for years.

The biggest technology story of your lifetime runs on the same idea. Artificial intelligence isn't handed rules the way older software was. It's shown a huge number of examples, and it learns patterns from them. Good examples, better results. Lopsided examples, lopsided results.

You already know that better than a lot of people talking about AI on the news. Now try it on a machine.`,
          },
          see: {
            title: "Teach the machine",
            body: "Give it examples and watch it learn. Then see what lopsided examples do to it, and try to fool it.",
            scene: "teach-the-machine",
          },
          lesson: "how-ai-learns",
          back: {
            title: "You are the training data",
            body: `The machine learned exactly what it was shown, lopsided parts included. It didn't decide to be unfair. It found the pattern in front of it and repeated it with confidence.

So ask one question about any AI that makes decisions touching your family: what was it trained on? A tool that screens job applications, flags a bank charge or recognizes faces is only as good as its examples.

When the examples leave people out, the people left out get worse results. Asking that question makes you useful at work, at the bank and at your kid's school.

At home, the lesson runs the other way. You are your kids' training data. Not your speeches: your patterns. If you want them to handle frustration, money and mistakes a certain way, the surest way is to let them watch you do it.`,
          },
          reflect: {
            title: "Your patterns",
            prompt:
              "What's one pattern your kids are learning from you right now, on purpose or not? Name one you want to keep and one you want to change. The one to change may be your family step in the last chapter.",
          },
        }),
        ...loop("chatbots", {
          open: {
            title: "Sounding sure and being right",
            // STORY: a time TJ answered one of his kids with total confidence and turned out to be wrong, and what he said after.
            body: `Every father has done it. Your kid asks a question, you don't really know, and you answer anyway in your sure-of-yourself voice. Sometimes you're right. Sometimes they repeat it at school and find out you weren't.

One of the better things you can show a child is a grown man saying "I'm not sure. Let's check." It costs you nothing, and it teaches the difference between sounding sure and being right.

That difference matters more now. Your kids can reach AI chatbots that answer any question instantly, in clean sentences, with total confidence. Often the answers are good. Sometimes they're made up. The tone is the same either way.

These tools are also useful: a résumé, a hard email to the landlord, fractions explained at 9 p.m. when you've forgotten how. So don't run from them. Build a sentence the way a chatbot does, and see where the confidence comes from.`,
          },
          see: {
            title: "Build a sentence like a chatbot",
            body: "Choose the next word or let it choose, and catch it sounding sure while being wrong.",
            scene: "next-word",
          },
          lesson: "how-chatbots-answer",
          back: {
            title: "How do we know that's true",
            body: `At its core, a chatbot picks a likely next word, then another, then another. Some can search the web and show sources, but they can misread a page or skip the search and still sound sure. Right or wrong, it sounds the same.

So use it the way you'd use a sharp coworker who sometimes makes things up:

- Let it draft the cover letter, then make it yours.
- Ask it to explain a term from a job posting, then confirm it somewhere you trust.
- If it shows a source, open it and see whether it says what the chatbot claims.
- Anything about health, money or the law gets checked before you act on it.
- Nothing private goes in: no passwords, no Social Security numbers, nobody else's business.

With your kids, don't ban it and don't just hand it over. Sit next to them and ask: how do we know that's true? Asked often enough, that question becomes theirs.

It's a job skill too. Help desks use AI tools, and the tech who catches a wrong answer before it reaches a customer is the one people trust.`,
          },
          reflect: {
            title: "Let's find out",
            prompt: `How easy is it for you to say "I don't know, let's find out" in front of your kids? Pick the closest, then think about what would make it easier.`,
            quick: ["Easy, I say it a lot", "I say it, but it doesn't come easy", "I usually answer anyway", "I can't remember the last time"],
          },
        }),
        {
          key: "software-open",
          kind: "segment",
          role: "open",
          title: "Somebody still has to say what we want",
          body: `AI tools can write computer code now. You type what you want in plain English, and code comes back.

So is programming over? Not the way people think. A program is a list of exact steps, and a computer follows them exactly, whether or not they're what you meant. Somebody has to decide what's wanted, say it clearly, read what comes back and test it before anyone depends on it.

You do this already. Tell a ten-year-old to "clean your room" and see what you get. Then try "clothes in the hamper, books on the shelf, trash in the can, then come get me." Same kid, different result.

Now give a delivery robot exact steps, run them, and find where they go wrong.`,
        },
        {
          key: "software-see",
          kind: "interactive",
          title: "Put the steps in order",
          body: "A delivery robot on a small city grid, and a tray of cards: move forward, turn, pick up, drop off, repeat, and 'if the road is blocked'. Deliver a package, save work with Repeat, and let the robot decide with If. Then run someone else's program, watch where it crashes, and fix the wrong card.",
          scene: "code-steps",
          config: {},
        },
        { key: "software-lesson", kind: "lesson", lessonKey: "how-software-is-made" },
        {
          key: "software-back",
          kind: "segment",
          role: "return",
          title: "The thinking is the job",
          body: `The robot didn't slip. It did exactly what the cards said, and the cards didn't say what was meant.

That's why AI writing code doesn't take the person out of it. A vague request gets a program that runs fine and does the wrong thing, like the coach who asked for "over 100" and meant "100 or more." The typing is getting cheaper. The thinking is the job.

It's the same at a help desk. A user says "the system is broken." You find out what they did, what they expected, and where the two split. That's debugging, with a person instead of a program.

Now look around your house. The doorbell, the cameras, the TV, the smart plugs: each one is a small computer running somebody's steps, on the same Wi-Fi as your bank app. A weak one is a way into the same network as everything else.

So each one needs three things. Change the password it came with to one you chose. Turn on automatic updates in its app. And if your router offers a guest network, put the smart devices on it, apart from your computers and phones. That's in this week's mission.

> **Where this goes:** Systems and network administrator, the third rung: the servers, accounts and networks everything else depends on. The national median pay is $99,130 a year (US Bureau of Labor Statistics, May 2025). Many get there from support work, with experience and certifications.`,
        },
        {
          key: "lead-mission",
          kind: "action",
          title: "Lead the AI conversation",
          body: "Sit down with your kids, or a niece, nephew or younger cousin, and let them do most of the finding. The first two are for tonight, about fifteen minutes together. Do the rest later in the week.",
          checklist: [
            "Test a chatbot together: let your kid ask it something they already know the answer to, then something you can check, like a fact in their schoolbook. Check it together and ask: how do we know that's true?",
            "Set one family rule for AI tools, like 'we check anything important' or 'nothing private goes in,' and say it out loud.",
            "Walk the house together and count the smart devices on your Wi-Fi: doorbell, cameras, TV, speakers, smart plugs. Make sure each one has a password you chose and updates turned on.",
            "Do the sandwich test: write exact steps for a simple job, have your kid follow them word for word, and fix the steps that fail.",
            "Use a chatbot to draft one real thing for yourself, like a résumé summary, then rewrite it in your own voice.",
            "Tell your partner one thing the chatbot got wrong, or one bug you found in your steps.",
          ],
          proofPrompt: "What did you and your kid ask the chatbot, and was it right when you checked?",
          together: true,
        },
        { key: "lead-sponsor", kind: "sponsor", slot: 4 },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "path",
      title: "Your Path Forward",
      summary:
        "The road from here laid out step by step, what a switch really costs, and a plan for your career, your family and your money. Then bring the next man in.",
      coverImageUrl: "/images/programs/ff-graduation.jpg",
      finished: true,
      objectives: [
        {
          key: "path.1",
          text: "Lay out the road from here to a first IT job in order: this course, Tech+, then A+ or Network+, and the rung each one leads to.",
          standards: ["cacte:3.0", "cluster:DT-ITSS"],
        },
        {
          key: "path.2",
          text: "Decide on one dated next step each for career, family and money, count what a switch would cost in time and money, and name who will hold you to it.",
          standards: ["cacte:3.0", "cacte:9.0"],
        },
      ],
      contactMinutes: 60,
      ledMinutes: 60,
      glossary: [
        { term: "Exam voucher", meaning: "What you buy to sit a certification exam. Check the price on the certifier's own store." },
        { term: "CompTIA A+", meaning: "A certification most help-desk job posts ask for. It usually comes after Tech+." },
        { term: "CompTIA Network+", meaning: "A certification that network roles often ask for." },
      ],
      guide: {
        materials: [
          "A TV or projector",
          "Each man's 'Your why' answer from chapter 1, on his phone or on paper",
          "The printed worksheet (the plan page), one per person",
          "A printout of the courses coming next to the Learning Network, from the Forever Forward site",
          "Index cards for the 'next man' names",
          "The three job posts each man found (on his phone or printed), and highlighters or pens to circle with",
          "For the skills check: the network lab and the fake-message lab open on a device, a printed spec line ('8-core CPU, 8 GB RAM, 256 GB SSD'), each man's own phone, and one short help-desk call to read aloud (use a caller card from chapter 1)",
        ],
        plan60: [
          {
            minutes: 5,
            label: "Partner check-ins and job posts",
            how: "One sentence each: what did your kid find in the AI mission, and what did your three job posts have in common?",
          },
          {
            minutes: 8,
            label: "The steps, in order",
            stepKeys: ["path-open", "path-steps"],
            how: "Put the steps on screen and read each one. Take questions about Tech+ or the courses coming next. Don't answer what you don't know: write it down and find out by next week.",
          },
          {
            minutes: 5,
            label: "What it really costs",
            stepKeys: ["path-cost"],
            how: "Go through the four parts on screen. Each man tells his partner the cost he's most worried about and one way to handle it. Nobody shares numbers.",
          },
          {
            minutes: 12,
            label: "The plan",
            stepKeys: ["path-why", "path-career"],
            how: "Quiet writing with the examples on screen: the why, sharper, then the career step with a date. Walk the room and help anyone stuck turn 'someday' into a date. The family and money parts of the plan go home tonight, since the final needs its own time.",
          },
          {
            minutes: 5,
            label: "Bring the next man in",
            stepKeys: ["path-next"],
            how: "Each man writes one name on an index card. Partners set their next check-in.",
          },
          {
            minutes: 25,
            label: "Close, then the final",
            stepKeys: ["path-close"],
            how: "Read the close aloud. Then the last sitting: 20 questions (the post-test and the final together), on devices or paper. Give it a full 20 minutes and keep the room quiet. The live skills check takes about five minutes a man: run it one at a time at a side table while the others finish, or set a time right after the session.",
          },
        ],
        plan90: [
          {
            minutes: 8,
            label: "Partner check-ins",
            how: "Round the room: what did your kid find in the AI mission, and what did they get right that surprised you?",
          },
          {
            minutes: 10,
            label: "The steps, in order",
            stepKeys: ["path-open", "path-steps"],
            how: "Walk the steps on screen, then hand out the printout of the courses coming next and read it together. Collect questions you can't answer and follow up.",
          },
          {
            minutes: 7,
            label: "What it really costs",
            stepKeys: ["path-cost"],
            how: "Pairs, as in the 60-minute plan, then a few minutes of open floor on the practical answers: child care, getting there, keeping the current job while training.",
          },
          {
            minutes: 15,
            label: "A guest from IT, or the job posts (optional guest)",
            stepKeys: ["path-jobs"],
            how: "With a guest: ten minutes of the five questions in the notes, then the guest reads one or two of the job posts the men brought and says what they'd look for. With no guest: pairs lay out their job posts side by side, circle everything they already practiced in this course, and each man names the one thing he'll learn next. Either way, read the 'one thing all three asked for' answers out loud.",
          },
          {
            minutes: 15,
            label: "The plan",
            stepKeys: ["path-why", "path-career", "path-family", "path-money"],
            how: "Quiet writing with the examples on screen, then partners read each other's career step and push for a date if it doesn't have one. Whatever isn't finished goes home tonight.",
          },
          {
            minutes: 5,
            label: "Bring the next man in",
            stepKeys: ["path-next"],
            how: "Index cards, then the room agrees on a date about 30 days out to check in together.",
          },
          {
            minutes: 25,
            label: "Close, then the final",
            stepKeys: ["path-close"],
            how: "Read the close aloud. Then the last sitting: 20 questions, the post-test and the final together. Give it a full 20 minutes. While men finish, run the live skills check one at a time at a side table (the five tasks on the course's skills check).",
          },
          {
            minutes: 5,
            label: "Send-off",
            how: "Thank the room. Say the 30-day check-in date out loud again, and how to reach you.",
          },
        ],
        talkingPoints: [
          "The road in order: this course, Tech+, then A+ or Network+. Help desk first, then network, then systems.",
          "Tech+ is up to 70 questions in 60 minutes. It's a first certification, not the last one.",
          "Free isn't the same as costing nothing. Count the time, getting there, child care and a possible pay dip.",
          "A step you'll actually take in 30 days beats a big plan you never start. Put a date on it.",
          "Somebody pointed you here. Point one more father here.",
        ],
        discussion: [
          "What part of your plan are you most sure about? Least sure?",
          "Which cost of a switch worries you most, and who could help with it?",
          "What's changed at home since chapter 1, even a little?",
          "Circle: read your why to the man next to you, if you're willing. What did he hear in it?",
          "Circle: what will keep this group, or you and your partner, checking in after today?",
        ],
        debriefs: [
          {
            stepKey: "path-next",
            ask: ["Who's the man you named, and what will you tell him first?", "When will you tell him?"],
            lookFor: "A real name, one concrete thing he learned (two-step sign-in, the speed test, reading a spec label), and a day this week.",
          },
          {
            stepKey: "path-jobs",
            ask: ["What did all three posts ask for?", "What did you circle that you've already practiced here, and what's the one thing you'll learn next?"],
            lookFor:
              "Real posts with real asks, often A+ or 'a certification', customer service, and a ticket system. He circled things he has actually done in this course, like following the troubleshooting order, writing a ticket, two-step sign-in or reading specs, and names one gap with a step to close it.",
          },
        ],
        sensitive: [
          "Plans are private. Never ask anyone to share income, debt or savings numbers.",
          "A switch may not be right for everyone in the room right now. A family plan and a money plan count as much as a career plan.",
          "A record or a custody situation may shape someone's plan. Don't ask about it; point to asking programs and employers directly.",
          "Journals are private. Invite sharing, never require it.",
          "Never ask for passwords or account details.",
        ],
        followUp:
          "There's no next chapter, so set the follow-up before anyone leaves: a date about 30 days out to check on the 30-day steps, in person or in a group text. Every pair of partners sets their next check-in before they go.",
        notes:
          "Optional: a guest from IT in the 90-minute session. The best guest is someone who works a help desk or IT support job now, or someone who hires for one. Ask your partner organization, local employers, a community college's IT program, or a past Forever Forward participant who's working in IT. Ask two weeks ahead, tell them it's 15 minutes with a room of fathers thinking about IT, and send them these five questions: 1) What did your first IT job look like, day to day? 2) How did you get it, and what did the job post ask for? 3) What does a good help-desk ticket or call look like to you? 4) What do you wish people knew before they applied? 5) What would make you call back someone like the men in this room? Never promise the room a job or an interview from the guest. If no guest is available, run the job-post row without one; the session works either way.",
        worksheet: {
          title: "Your Path Forward",
          intro: "Your plan on one page. Keep it where you'll see it.",
          prompts: [
            {
              kind: "check",
              text: "Check each step you've already taken.",
              items: ["Talked to someone who works in IT", "Looked over the six Tech+ areas", "Talked to my partner about my next step", "Picked a date"],
              answer: "Personal, no wrong answer, and nobody is graded on it. Any empty box is a ready-made next step. 'Picked a date' matters most, so help him put one on paper.",
            },
            {
              kind: "match",
              text: "Draw a line from each certification to where it usually fits.",
              items: ["Tech+", "A+", "Network+", "What most help-desk job posts ask for", "What network roles often ask for", "A first certification that shows you know the basics"],
              answer: "Tech+ → a first certification that shows you know the basics; A+ → what most help-desk job posts ask for; Network+ → what network roles often ask for.",
            },
            { kind: "write", text: "Your why, rewritten from chapter 1, in one sentence.", lines: 2, answer: "Personal, no wrong answer. Look for one sentence that's sharper and more specific than his chapter 1 answer: what he wants different, and why it matters to him." },
            { kind: "write", text: "Career: my next step, and the date I'll take it.", lines: 2, answer: "Personal, no wrong answer. Look for one real step and an actual date on the calendar, not 'someday.' Help anyone stuck turn it into a date." },
            { kind: "write", text: "Family: one thing I'll do differently, starting this week.", lines: 2, answer: "Personal, no wrong answer. Look for something he could check off, that starts this week, and that fits his real schedule." },
            { kind: "write", text: "Money: my move in the next 30 days.", lines: 2, answer: "Personal, no wrong answer, and nobody shares numbers. Look for one small, specific move with a date inside the next 30 days. Small is fine." },
            { kind: "write", text: "What a switch would cost me in time and in money, and one way I'll handle each.", lines: 4, answer: "Personal, no wrong answer. Look for time (study hours every week) and money (getting there, child care, the exam voucher if it isn't covered, a possible pay dip), each with one realistic way to handle it." },
            { kind: "write", text: "The father I'll bring in, and the day I'll tell him.", lines: 1, answer: "Personal. Look for a real name and a real day, not 'somebody at work.'" },
          ],
        },
      },
      items: [
        {
          key: "path-open",
          kind: "segment",
          role: "open",
          title: "Build your plan",
          body: `When you started, a computer was a box and the cloud was a word other people used. Now you can read a spec label, trace a dead connection, back up what matters, ask a table a question, spot a fake, and ask a chatbot how it knows.

This chapter turns that into a plan in three parts: your career, your family and your money. Keep it real and keep it small. One step you'll actually take in the next 30 days beats ten you never start.

First, the steps in front of you, laid out plainly. Then what a switch really costs. Then your plan, in your own words. When it's written, take the final check and see how far you've come since the first one.`,
        },
        {
          key: "path-steps",
          kind: "segment",
          role: "open",
          title: "The steps, in order",
          body: `If you're seriously thinking about IT, here's the road. You don't have to walk all of it this month. You just have to know where it goes.

1. **Talk to someone who does the work.** Ask your class leader to connect you with someone in IT, or ask around at work or church. Ask what their first job was and what they'd do first if they were starting today. Bring your partner.
2. **Look at what Tech+ covers.** Six areas: IT concepts and terminology, infrastructure, applications and software, software development, data and databases, and security. This course touched every one. Circle the ones that felt hardest.
3. **Know the test.** Tech+ is up to 70 questions in 60 minutes, with a passing score of 650 on a scale of 100 to 900 (CompTIA, checked November 2026). For the price, check CompTIA's store. Students can often get a discount, and many training programs cover the voucher, so ask.
4. **Know what comes after.** Tech+ is a first certification. Most help-desk job posts ask for CompTIA A+, and network roles often ask for Network+.
5. **Talk to your partner** about which step is yours, then **pick a date** for it.`,
        },
        {
          key: "path-cost",
          kind: "segment",
          role: "open",
          title: "What a switch really costs",
          body: `Free doesn't mean it costs nothing. Here's the honest bill.

**Time.** Studying for a certification takes hours every week, on top of work. That's time away from overtime, side work and your kids. Say it out loud at home before you start, so nobody's surprised.

**Money.** No tuition. But count the rest: getting to class and events, child care, the exam voucher if it isn't covered, and a possible pay dip if your first IT job pays less than you make now.

**What it could lead to.** The first rung's national median is $61,860 a year (US Bureau of Labor Statistics, May 2025). A median isn't a promise, and first-year pay is often below it. The bigger number is where the ladder goes.

**The 30-day money move.** Before any switch, give yourself a little room. Use what you found in chapter 2: cancel what nobody uses, and set that amount aside every month somewhere you don't touch.`,
        },
        {
          key: "path-jobs",
          kind: "action",
          title: "Read three real job posts",
          body: `Before you write your plan, see what employers near you actually ask for. Search a job site or your city's job listings for "help desk" or "IT support" near where you live. About twenty minutes.

Read each post slowly. You'll find you already know more of it than you'd guess. You'll also find the gaps, and that's the point: a gap you can name is a step you can plan.

> [!CAREFUL] A real employer never charges you a fee to apply, to train or to start. A post that asks for money is a scam.`,
          checklist: [
            "Find three real posts for help desk or IT support jobs near you.",
            "For each one, write the job title, the pay if it's listed, and any certification it asks for.",
            "Circle everything you've already practiced in this course: the troubleshooting order, writing a ticket, two-step sign-in, reading specs, backups, spotting a scam.",
            "Write down one thing that showed up in more than one post that you don't know yet. That's the next thing to learn.",
            "Note the schedule and any background check each one mentions, so you can ask early.",
            "Tell your partner what you found.",
          ],
          proofPrompt: "What's one thing all three posts asked for, and the one thing you'll learn next?",
        },
        {
          key: "path-why",
          kind: "reflection",
          title: "Read your why again",
          prompt:
            "Go back and read what you wrote in chapter 1 under 'Your why.' Is it still true? Write it again in one sentence, sharper than before, and add anything you'd change now.",
        },
        {
          key: "path-career",
          kind: "reflection",
          title: "Career",
          prompt:
            "What's the next step toward the work you want, and the date you'll take it? Pick from the steps above or name your own. Example: 'Sunday night, look over the six Tech+ areas and the courses coming next, and decide by the 15th which one I'll ask about.'",
        },
        {
          key: "path-family",
          kind: "reflection",
          title: "Family",
          prompt:
            "What's one thing you'll do differently at home, starting this week? Make it something you could check off. Example: 'Phone in the other room from dinner to bedtime, three nights a week, and one Saturday a month the kids pick something we build or fix together.'",
        },
        {
          key: "path-money",
          kind: "reflection",
          title: "Money",
          prompt:
            "What's one money move you'll make in the next 30 days? Small is fine. Example: 'Cancel the two subscriptions I found in chapter 2, and on the 1st move that same amount into a separate account for the switch.'",
        },
        {
          key: "path-next",
          kind: "action",
          title: "Bring the next man in",
          // STORY: the man who first pointed TJ toward this work, or the first father TJ told about Forever Forward, belongs here.
          body: "Somebody probably pointed you here. Do the same for one more father. No speech. Just tell him what you learned and what you're doing about it. Do the first two this week, while it's fresh.",
          checklist: [
            "Write down the name of one father who'd get something out of this course.",
            "Tell him one thing you learned that he could use this week, like turning on two-step sign-in for his email.",
            "Send him the course, or bring him to the next session.",
            "Tell your partner your next step and its date, and set your next check-in anyway.",
          ],
          proofPrompt: "What's the one thing you told him, and when did you tell him?",
        },
        {
          key: "path-close",
          kind: "segment",
          role: "open",
          title: "What you carry out of here",
          body: `Think back to where you started. A computer was a box. The internet either worked or it didn't. The cloud and AI were words other people used.

Now you can read a spec label, find your own device's memory and IP address, trace a problem back to where it starts, write it up as a ticket, and keep your family's information where it belongs. You can sit next to your kid while they use a chatbot and ask the right question: how do we know that's true?

None of that makes you a technician yet. It makes you harder to fool and easier to count on.

You also didn't do it alone. Somebody asked you every week whether you did what you said. Keep that going after the course ends. A plan somebody asks about every week is a lot harder to drop.

Your plan is in your journal. Go do the first thing on it.`,
        },
      ],
    },
  ],
};
