// "Tech Ready Youth": The future, in their hands.
// A Forever Forward signature course for teens 13-18, with the game turned
// on: XP, levels, a machine that gains a part each chapter, timed chapter
// challenges and a class leaderboard (first name and last initial only).
// The voice is a mentor talking straight about what's coming and who gets
// to build it.
//
// Program facts come only from lib/data/programs.ts:
//   - Future Tech Lab: 8 weeks, ages 16+, after school and Saturdays, free
//     for qualifying participants. PC teardown and rebuild, robots (assemble,
//     program, first autonomous run), AI as a tool, CAD design and 3D
//     printing, a field trip inside a tech company, networking fundamentals
//     and live satellite tracking in low Earth orbit, and a capstone gaming
//     tournament where they configure the rigs and run the network.
//   - Future Tech Sessions: free 90-minute hands-on sessions at community
//     sites across Greater Los Angeles, all ages (kids with an adult).
// Game facts (points, levels, machine parts, the 90-second challenge bonus)
// come from lib/network/game.ts.
//
// Pay figures come only from career-facts.ts (BLS, with the release named),
// as in The Father Forward Project. Real-device steps name generic operating
// systems only (Windows, Mac, iPhone, Android, Chromebook); menu names shift
// between versions, so each step says to search Settings when a menu moves.
//
// Outside tools named in the course were checked on 2026-11-30: free, run in
// a web browser, nothing to buy. Scratch (Scratch Foundation, a nonprofit),
// MakeCode Arcade (Microsoft, no sign-in needed), Tinkercad (Autodesk, needs
// an account), Teachable Machine (Google, no sign-in, trains on the device)
// and NASA's Spot the Station.
//
// Chapter and step keys are database ids: never rename or delete one.

import { TRY_FINAL, TRY_POSTTEST, TRY_PRETEST } from "./tests-tech-ready-youth";
import { loop, type SigCourse, type SigItem } from "./signature";

/**
 * Marks a loop's lab as one a Proving Ground headset job can stand in for
 * (module names from XR_SCENARIOS in lib/network/xr.ts). Only for real
 * matches: the headset job practices the same skill with your hands.
 */
function headset(items: SigItem[], modules: string[]): SigItem[] {
  return items.map((i) => (i.kind === "interactive" ? { ...i, headsetModules: modules } : i));
}

/** Safeguarding lines every chapter's guide starts from. */
const CARE = {
  private: "Journal entries (My Future File) are private. Ask who wants to share; never call on anyone, and never ask to see a teen's screen or journal.",
  disclosure:
    "If a teen tells you about harm, a threat, bullying or a scam happening to them, listen, don't promise to keep it secret, and follow your organization's safeguarding and reporting policy that day.",
  noData:
    "Never collect personal details: no phone numbers, addresses, account names, passwords, school IDs or photos of anyone's screen. Nothing in this course needs them.",
  devices:
    "Some teens have no device or internet at home. Missions say 'if you can' for a reason: offer the printed worksheet, pair them up in session, and never mark anyone down for skipping a home step.",
  family:
    "Respect family rules on devices, accounts and AI. 'My family doesn't allow that' is a complete answer, and the course always has another way to do the step.",
};

export const TECH_READY_YOUTH: SigCourse = {
  slug: "tech-ready-youth",
  title: "Tech Ready Youth",
  tagline: "The future, in their hands.",
  summary:
    "Take apart the technology you use every day in interactive labs, try it on a real device, see where it's heading, and find out what you could build with it.",
  audience: "Teens 13-18",
  est_minutes: 490,
  stage_theme: "orbit",
  plan_title: "My Future File",
  cover_image_url: "/images/programs/try-satellite.jpg",
  game_mode: true,
  next_step_label: "Find a free Future Tech Session",
  next_step_url: "/programs/future-tech-sessions",
  pretest: TRY_PRETEST,
  posttest: TRY_POSTTEST,
  final: TRY_FINAL,
  version: "2.1",
  changelog: [
    {
      version: "2.1",
      date: "2026-12-09",
      note: "Honesty and real practice. The labs are now described as what they are: interactive simulations. New real-device steps: read your own specs, storage and memory use in Settings and check for updates (chapter 2), find your IP address and run a speed test (chapter 3), and build a small program with a loop and an if in MakeCode Arcade or Scratch, on that free outside site (chapter 6). Every mission asks for one short answer as proof, and one mission per chapter from 2 to 6 is done with a parent, guardian or family member. Ages 16 to 18 get real pay figures (BLS, May 2025) and the routes in: school CTE, community college certificates, CompTIA Tech+ then A+, apprenticeships and Future Tech Lab. The next step now always exists: free tools, school clubs and Future Tech Sessions, with Future Tech Lab named where it fits rather than in every chapter. Session times now include the pre-test and give the final sitting 25 to 30 minutes, and the chapter 3 short plan is realistic. The online steps now add up to about 8 hours, beside 9.5 hours of class time. Every lab has coaching notes for common wrong moves, every debrief says what a good answer sounds like, an optional data center visit plan was added, and a five-task hands-on check runs in the last session. The tests rebuilt on 2026-12-07 (plausible wrong answers, CompTIA Tech+ terms) stay; on top of them, the post-test now asks about the same skill as the pre-test for every objective, and the 20 questions of the last sitting now include phishing, two-step sign-in, filter and sort, robot rules, honest use of AI and reading a speed test. The catch-the-chatbot challenge no longer needs outside trivia.",
    },
    {
      version: "2.0",
      date: "2026-12-03",
      note: "Seven chapters for ages 13 to 18: interactive 3D labs (each with a prediction, a checklist of results and a card to show someone), five timed chapter challenges with a new puzzle every round, lessons you can test out of, a machine that gains a part every chapter and launches when you finish, a level every chapter, and a real next step at every age. Objectives are aligned to standards. Every chapter has a facilitator guide with 60- and 90-minute plans and a printable worksheet. A baseline run at the start; one sitting at the end holds the post-test and the final exam.",
    },
  ],
  publicSyllabus: true,
  alignment: {
    credential: {
      name: "CompTIA Tech+",
      note: "Introduces all six CompTIA Tech+ exam areas. It is not exam preparation on its own.",
    },
    frameworks: ["techplus", "cacte", "iste", "csta", "cluster"],
    logicModel: {
      inputs: [
        "The course: 7 chapters, taught in 7 class sessions (about 9.5 hours of class time)",
        "A trained facilitator or mentor",
        "A partner: a school, youth organization or after-school program",
        "Guardian consent and youth safety settings",
      ],
      activities: [
        "Gamified chapters with interactive 3D simulations and timed challenges",
        "Real-device practice in session: specs and storage in Settings, an IP address and a speed test, and a small program in MakeCode Arcade or Scratch",
        "Missions at home, each finished with a ticked item or a one-line answer; one per chapter (2 to 6) done with a parent, guardian or family member",
        "A five-task hands-on check in the last session, watched by the instructor",
        "Group discussion and a safe, moderated member wall",
        "Free tools to keep building after the course",
      ],
      outputs: ["Number enrolled, by class and age band", "Hours attended", "Number who completed", "Challenges completed", "Hands-on check tasks passed"],
      outcomes: [
        "Skill gain on the course objectives, pre-test to post-test",
        "Passed the final exam; certificate issued",
        "My Future File: what they want to build next",
        "Joined a next step: a school CTE class or club, a Future Tech Session, Future Tech Lab (16+) or a community college class",
        "Took a technology class or built a project",
      ],
    },
  },
  handsOnCheck: {
    title: "Show me",
    intro:
      "In the last session, watch each teen do these five things, one at a time, on a lab or a real device. Mark each one passed or not yet. Not yet is fine: show them once and let them try again before the session ends. Never record what's on a teen's screen.",
    tasks: [
      { key: "try-check-1", text: "Trace a break: in the outage challenge or the network map, start at a dark device and point to the broken link, saying why." },
      { key: "try-check-2", text: "Sort the inbox in the fake-message lab with no misses, and name the tell on one fake (the sender, the link, or the ask)." },
      { key: "try-check-3", text: "On a spec label or a device's About screen, point to the memory (RAM) and the storage, and say what each one does." },
      { key: "try-check-4", text: "Run the MakeCode Arcade or Scratch program they built: show the loop and the if, and what happens when the if is true." },
      { key: "try-check-5", text: "On the session's Wi-Fi, find their device's IP address in its network settings and say whether it's a private address from the router." },
    ],
  },
  chapters: [
    /* ------------------------------------------------------------------ */
    {
      key: "future",
      title: "The future is being built right now",
      summary: "Somebody is going to build what comes next. Here's how this course gets you ready to be one of them.",
      coverImageUrl: "/images/programs/try-facility.jpg",
      finished: true,
      objectives: [
        {
          key: "future.1",
          text: "Match technologies being built right now (satellite internet, AI, robots, 3D printing) to problems each one could help solve.",
          standards: ["csta:HS-SOC-ET"],
        },
        {
          key: "future.2",
          text: "Choose a next step you can take at your age: a free tool, a school class or club, or a program you're old enough to join.",
          standards: ["cacte:3.0", "csta:HS-SOC-CE"],
        },
      ],
      // The 12-question baseline run (pre-test) takes about 10 of these minutes.
      contactMinutes: 20,
      ledMinutes: 60,
      guide: {
        materials: [
          "Projector or a big screen",
          "Devices for the check-in (one each, or printed copies of the pre-test)",
          "Sticky notes and markers for the wish wall",
          "Printed worksheet for rooms short on devices",
          "Optional for the 90-minute plan: browsers open to Scratch, MakeCode Arcade and Teachable Machine (no sign-in needed for the last two)",
        ],
        plan60: [
          {
            minutes: 5,
            label: "Open it up",
            stepKeys: ["future-teaser"],
            how: "Before anyone sits down to read, run the teaser on the big screen. A volunteer pops the laptop open and the room calls out which part powers it and which part thinks.",
          },
          {
            minutes: 10,
            label: "How the game works",
            stepKeys: ["future-how"],
            how: "Put the machine on screen and walk through XP, levels, parts and challenges. Say plainly that the leaderboard shows first name and last initial only, and tell the room whether your class has it on and why.",
          },
          {
            minutes: 15,
            label: "The baseline run",
            how: "Everyone takes the baseline run (the pre-test). Say it isn't graded, most people miss more than half, and nobody sees their score but them; it's the 'before' photo. Early finishers start the worksheet's draw prompt.",
          },
          {
            minutes: 10,
            label: "Wish wall",
            stepKeys: ["future-open"],
            how: "Play the opening on screen. Everyone writes one thing they wish existed on a sticky note, no names, and sticks it on the wall. Read five out loud and ask the room what it would take to build each one.",
          },
          {
            minutes: 10,
            label: "A path at every age",
            stepKeys: ["future-path"],
            how: "Read the path out loud. Split the room by age (under 16 and 16+) and have each group pick one step they could take this month. Each group reports one.",
          },
          {
            minutes: 10,
            label: "First journal entry",
            stepKeys: ["future-reflect"],
            how: "Quiet writing time with phones on the journal only. Close by pointing at the wish wall: 'By chapter 7 you'll know how to start one of these.'",
          },
        ],
        plan90: [
          {
            minutes: 5,
            label: "Open it up",
            stepKeys: ["future-teaser"],
            how: "Pairs run the teaser on a phone or laptop as soon as they sit down, before any reading. Ask who found the battery first.",
          },
          {
            minutes: 10,
            label: "How the game works",
            stepKeys: ["future-how"],
            how: "Walk through XP, levels, the machine and the challenges on screen. Be clear about the leaderboard: first name and last initial only, and the class leader can turn it off.",
          },
          {
            minutes: 15,
            label: "The baseline run",
            how: "Everyone takes the baseline run (the pre-test). Not graded, and most people miss more than half; it's the 'before' photo. Early finishers start the worksheet.",
          },
          {
            minutes: 10,
            label: "Wish wall",
            stepKeys: ["future-open"],
            how: "Play the opening on screen. Everyone writes one wish on a sticky note, no names. Read five out loud.",
          },
          {
            minutes: 15,
            label: "Who's building it",
            stepKeys: ["future-open"],
            how: "Four teams, four cards: satellite internet, AI, robots, 3D printing. Each team has five minutes to name a real problem their tech could solve near where they live, then pitches it in one minute.",
          },
          {
            minutes: 10,
            label: "A path at every age",
            stepKeys: ["future-path"],
            how: "Read the path out loud. Under-16s and 16+ each pick one step they could take this month.",
          },
          {
            minutes: 15,
            label: "Tool tryout",
            stepKeys: ["future-path"],
            how: "Pairs open one free tool from the path, no accounts: MakeCode Arcade (make a sprite move) or Teachable Machine (train it on two objects, not faces). Walk the room. Stop at 13 minutes for two pairs to show what they made.",
          },
          {
            minutes: 10,
            label: "First journal entry",
            stepKeys: ["future-reflect"],
            how: "Quiet writing time. Close by pointing at the wish wall and naming next week's chapter: the machine.",
          },
        ],
        talkingPoints: [
          "Everything you use was built by people making choices. This course is about becoming one of those people.",
          "Using tech and understanding it are different skills. You already have the first one.",
          "The points show your progress. They don't buy anything, and nobody can farm them by repeating a step.",
          "The leaderboard shows first name and last initial, nothing else. If it ever stops being fun, we can turn it off.",
          "There's a next step at every age. If you're under 16, you can start building this week with free tools.",
        ],
        discussion: [
          "What's one thing you use every day that you'd change if you could?",
          "Which do you trust more: something you understand or something that just works? Why?",
          "What's a problem near where you live that tech could help with?",
          "Do you want the leaderboard on or off for this class? What would make it fair?",
          "If you could get good at one thing from this list (games, robots, AI, networks, design), which would you pick?",
        ],
        debriefs: [
          {
            stepKey: "future-teaser",
            ask: ["What did you find inside, and which part surprised you?", "Which part do you think matters most for games?"],
            lookFor: "They can point to the processor, memory and storage, even without the right names yet. Chapter 2 teaches the names.",
          },
        ],
        labCoaching: [
          {
            stepKey: "future-teaser",
            commonMistakes: [
              {
                mistake: "Tapping parts at random until one ticks, without reading what the panel says about each one.",
                say: "Every wrong tap tells you what that part is. Read it, then ask: does this one power it, or think?",
              },
              {
                mistake: "Calling the fan or cooler the brain because it sits on top.",
                say: "The cooler sits on the processor because thinking makes heat. The brain is the chip underneath.",
              },
              {
                mistake: "Rushing it because it's only sixty seconds, then not being able to say what either part does.",
                say: "Finding it is half. Tell your partner in one sentence what the battery and the processor each do.",
              },
            ],
          },
        ],
        sensitive: [
          CARE.private,
          CARE.disclosure,
          CARE.noData,
          CARE.devices,
          CARE.family,
          "The tool tryout uses tools with no sign-in. If a teen wants an account (Scratch, Tinkercad), that's a conversation for home with a parent or guardian, not something to set up in session.",
          "Some teens are sensitive about being ranked. Offer to turn the leaderboard off if anyone in the room is uneasy, and never read out a low score.",
        ],
        followUp:
          "Open next session by reading three wishes from the wall and asking: 'What's inside the device you'd need to build this?' That leads straight into the machine.",
        worksheet: {
          title: "The future is being built right now",
          intro: "No screen needed. Work alone or with a partner.",
          prompts: [
            { kind: "write", text: "Name one thing you wish existed. An app, a machine, a fix for something that bugs you.", lines: 3, answer: "Personal, no wrong answer. Look for something specific and who it would help. Don't worry about how yet. Just what." },
            {
              kind: "match",
              text: "Match each technology to a problem it could help solve.",
              items: [
                "Satellite internet: a farm miles from any cable",
                "AI: sorting thousands of photos",
                "A robot: moving heavy shelves in a warehouse",
                "3D printing: a replacement knob for a broken dresser",
              ],
              answer: "Satellite internet → a farm miles from any cable; AI → sorting thousands of photos; a robot → moving heavy shelves in a warehouse; 3D printing → a replacement knob for a broken dresser.",
            },
            { kind: "draw", text: "Draw the machine you're building in this course. Label the power core you earn in this chapter.", answer: "Look for a machine of their own design with the power core drawn and labeled. Any style counts." },
            {
              kind: "check",
              text: "Check every step you could take this month at your age.",
              items: ["Make a game in a free browser tool", "Ask my school about computer science or CTE classes", "Join a robotics team or coding club", "Go to a free Future Tech Session with an adult", "Future Tech Lab (16 and up)"],
              answer: "Anyone can check the first four: a browser game, asking school about computer science or CTE classes, a robotics team or coding club, and a Future Tech Session with an adult. Future Tech Lab only fits at 16 or older.",
            },
            { kind: "write", text: "Which chapter are you most curious about: the machine, the signal, the vault, the mind or the maker? Why?", lines: 3, answer: "Personal, no wrong answer. Look for one chapter named and a real reason, like something they use every day or want to build." },
          ],
        },
      },
      items: [
        {
          key: "future-teaser",
          kind: "interactive",
          title: "Open it up",
          body: "Sixty seconds before anything else. Pop a laptop open and find two parts: the one that powers it and the one that thinks.",
          scene: "exploded-computer",
          config: { device: "laptop", teaser: true },
        },
        {
          key: "future-how",
          kind: "segment",
          role: "open",
          title: "How the game works",
          body: `This course keeps score. Here's how.

- **XP (points).** You earn XP once for each step you finish, so repeating a step adds nothing. A lab: 30 when you finish its checklist, plus 10 for each item on it. A lab you skip pays nothing until you come back and finish it. A lesson: 25, and you can test out of one by getting 4 of its 5 questions right first. A mission: 40. Finishing a chapter: 50. A journal entry: 5 for a one-tap answer, 20 for a written one of a sentence or two. A short talk like this one: 5.
- **Levels.** About one a chapter, seven in all: Starter, Tinkerer, Builder, Maker, Engineer, Architect and Future builder. XP doesn't buy anything. It shows how far you've come.
- **Your machine.** Each chapter adds a part: a power core here, then a chassis and processor, a signal dish, a vault, an AI mind, a maker arm and launch thrusters.
- **Challenges.** Five chapters end with a timed challenge. Clearing it: 100 XP. A first clear under 90 seconds: 50 more. A wrong move adds 10 seconds, a hint costs you the bonus, and each round ends at three minutes. Every round is a new puzzle, so you can always go again.
- **The leaderboard.** In a class, the board shows first names and last initials, nothing else. Your class leader can turn it off.

Finish this chapter and your power core switches on.

First, a baseline run: a few questions to mark where you start. It isn't graded, and most people miss more than half.`,
        },
        {
          key: "future-open",
          kind: "segment",
          role: "open",
          title: "Somebody is going to build it",
          // STORY: what TJ was into at 13 to 15, and the first time tech felt like something he could build, not just use.
          body: `Ten years from now, you'll use things that don't exist yet. An app nobody has written. A machine nobody has designed. Internet in places that can't get it today.

People are building that right now. Engineers launch satellites so a farm miles from town can make a video call. Teams train AI on millions of examples. Designers print a part in the morning and test it by lunch.

Most of them started where you are: using technology all day without knowing how it works. Understanding it is what lets you fix it, change it and, one day, build the next one.

That's this course. Seven chapters: this one, then the machine, the signal, the vault, the mind and the maker. The last one is your plan.

You've marked your starting line. At the end, you'll see how far you've moved.`,
        },
        {
          key: "future-path",
          kind: "segment",
          role: "open",
          title: "A path at every age",
          body: `Some programs have age limits. Here's the honest version, so nobody is left waiting.

**At 13, 14 or 15**, you can start building this week. These are free and run in a web browser:

- [Scratch](https://scratch.mit.edu) or [MakeCode Arcade](https://arcade.makecode.com) to make a game.
- [Tinkercad](https://www.tinkercad.com) to design 3D objects and wire circuits that can't break.
- [Teachable Machine](https://teachablemachine.withgoogle.com) to train a small AI on your own examples.

At school, ask about computer science or CTE (career technical education) classes, a robotics team or a coding club. The gear and the teacher are already there.

**At any age**, Forever Forward's free [Future Tech Sessions](/programs/future-tech-sessions) are 90-minute hands-on sessions at community sites around Los Angeles. Come with an adult.

**At 16 and up**, [Future Tech Lab](/programs/future-tech-lab) is eight weeks of robots, AI, 3D printing and satellites, after school and on Saturdays. It runs when a class is funded, so it isn't always open. The free tools, school clubs and Future Tech Sessions are always there.

> [!CAREFUL]
> Some tools ask you to make an account to save your work. Check with a parent or guardian first, and don't use your full name as a username.

Chapter 7 turns all of this into one plan. Yours.`,
        },
        {
          key: "future-reflect",
          kind: "reflection",
          title: "Start with what you want",
          prompt: "Name something you wish existed: an app, a machine, a fix for something that bugs you every day. Who would it help? Don't worry about how yet. Just what.",
        },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "machine",
      title: "The machine",
      summary: "What's inside the devices you use, how to tell what's wrong, and how to connect any gear.",
      coverImageUrl: "/images/programs/try-robotics.jpg",
      finished: true,
      objectives: [
        {
          key: "machine.1",
          text: "Identify the processor, memory and storage in a device or on a spec sheet, and decide which one explains a slow or full device.",
          standards: ["techplus:2.2", "techplus:2.3", "csta:HS-SYS-HW"],
        },
        {
          key: "machine.2",
          text: "Decide whether a problem is hardware or software and try the free fix first, and set up gear with the right connection for each piece.",
          standards: ["techplus:1.4", "techplus:2.5", "cacte:A6.0"],
        },
      ],
      // Includes about 15 minutes on a real device (machine-real).
      contactMinutes: 80,
      ledMinutes: 90,
      guide: {
        materials: [
          "For the real-device block: one computer per two teens (Windows, Mac or Chromebook), or one on the projector for a facilitator demo, plus teens' own phones if they have them and want to use them. Nobody signs in to anything.",
          "Projector with two real laptop listings, one cheap and one expensive, that look alike",
          "Devices for the labs (one per pair is enough)",
          "A bag of cables: USB-C, USB-A, HDMI, a network (ethernet) cable, a headphone cable",
          "Optional: a retired desktop, unplugged, to open with the group. Leave laptops and anything with a built-in battery closed.",
          "Printed worksheet",
        ],
        plan60: [
          {
            minutes: 5,
            label: "Guess the price gap",
            stepKeys: ["computer-open"],
            how: "Two listings on screen. Pairs guess what the extra money buys and you write the guesses on the board.",
          },
          {
            minutes: 10,
            label: "Teardown lab",
            stepKeys: ["computer-see"],
            how: "Pairs: one drives, one narrates which part does what. Swap halfway.",
          },
          {
            minutes: 5,
            label: "Read the box",
            stepKeys: ["computer-back"],
            how: "Go through the spec-sheet list in the return together, then check the board: whose guess was right? In this plan the lesson is done at home.",
          },
          {
            minutes: 10,
            label: "Your real machine",
            stepKeys: ["machine-real"],
            how: "Demo on the projector with a Windows laptop or Chromebook: Settings, then About, and read the processor and memory out loud. Then storage, and how much is free. Open the task manager, open ten tabs and let the room watch memory climb. Check for updates, but don't install. Teens with a phone follow along on its About and Storage screens.",
          },
          {
            minutes: 5,
            label: "Hardware or software?",
            stepKeys: ["hwsw-open", "hwsw-back"],
            how: "Collect three real problems from the room (frozen app, drifting controller, cracked screen) and sort them into two columns on the board. The lesson can be done at home.",
          },
          {
            minutes: 10,
            label: "Streaming setup",
            stepKeys: ["setup-open", "setup-see", "setup-back"],
            how: "Pass the cable bag around while pairs build the setup on screen. Ask each pair why the internet went on a cable.",
          },
          {
            minutes: 10,
            label: "Rebuild challenge",
            stepKeys: ["machine-challenge"],
            how: "Race in pairs. Post the fastest clear time on the board, first names only.",
          },
          {
            minutes: 5,
            label: "Close",
            stepKeys: ["machine-mission"],
            how: "Read the mission out loud. It's done with someone at home, on their device, and they do the tapping. No one at home? A friend or your own device works.",
          },
        ],
        plan90: [
          {
            minutes: 5,
            label: "Guess the price gap",
            stepKeys: ["computer-open"],
            how: "Two listings on screen. Pairs guess what the extra money buys; write every guess on the board.",
          },
          {
            minutes: 10,
            label: "Teardown lab",
            stepKeys: ["computer-see"],
            how: "Pairs, one driving and one narrating. If you brought a retired desktop, open it now and point out the processor, memory sticks and drive.",
          },
          {
            minutes: 15,
            label: "Read the box",
            stepKeys: ["computer-lesson", "computer-back"],
            how: "Everyone does the lesson, then you go back to the board guesses together. Ask: which part would you upgrade for gaming? For school?",
          },
          {
            minutes: 15,
            label: "Your real machine",
            stepKeys: ["machine-real"],
            how: "One computer per two teens. Each pair finds the processor, memory and storage in Settings, then how much storage is free. On a laptop or Chromebook they open the task manager, open ten tabs and watch memory climb. Then they check for updates without installing. Phones follow the About and Storage steps. Go round: each pair tells you one number and which part it belongs to.",
          },
          {
            minutes: 15,
            label: "Hardware or software?",
            stepKeys: ["hwsw-open", "hwsw-lesson", "hwsw-back"],
            how: "Lesson first, then a sorting race: call out problems, teams hold up H or S cards, and the team that's right explains the free fix.",
          },
          {
            minutes: 15,
            label: "Streaming setup",
            stepKeys: ["setup-open", "setup-see", "setup-lesson", "setup-back"],
            how: "Pass the cable bag around while pairs build the setup. Before the lesson, ask why a mic stays wired.",
          },
          {
            minutes: 10,
            label: "Rebuild challenge",
            stepKeys: ["machine-challenge"],
            how: "Race in pairs, then a second round for anyone who wants to beat 90 seconds. Post clear times, first names only.",
          },
          {
            minutes: 5,
            label: "Journal and mission",
            stepKeys: ["computer-reflect", "hwsw-reflect", "setup-reflect", "machine-mission"],
            how: "Everyone taps the two quick reflections; the 'rewrite the rules' entry is for home. Read the mission out loud: it's done with someone at home, on their device.",
          },
        ],
        talkingPoints: [
          "Every computer, including your phone and your console, runs on three main parts: one that thinks, one that holds what's open, one that keeps your stuff.",
          "'Storage full' and 'running slow' are different problems with different fixes.",
          "Before you pay for a repair, ask: hardware or software? Software fixes are usually free.",
          "Every port has a job. Once you know the jobs, you can set up gear you've never seen before.",
          "Software is the half of tech you can start building today, with no factory and no budget.",
        ],
        discussion: [
          "What's the most annoying thing your phone or laptop does? Hardware or software?",
          "If you had $100 to upgrade one device, which part would you spend it on, and why?",
          "Why do you think stores put the specs in small print?",
          "What's in your setup right now, and what would you change first?",
          "Who do people in your house ask when tech breaks? What would it take to be that person?",
        ],
        debriefs: [
          {
            stepKey: "computer-see",
            ask: ["Which part surprised you most?", "Which part would you upgrade first for gaming, and which for school?"],
            lookFor: "They name the processor, memory and storage by job, not just by name: 'memory is what's open right now, storage is what stays when it's off.'",
          },
          {
            stepKey: "setup-see",
            ask: ["What did you put on a cable, and why?", "What did you make wireless, and what did that cost you?"],
            lookFor: "They match each piece to what it needs: the mic and the internet need steady connections, the controller can handle a tiny wireless delay.",
          },
          {
            stepKey: "machine-challenge",
            ask: ["Which part slowed you down?", "What did the fastest pair do differently?"],
            lookFor: "They place parts by what each one does, not by trial and error, and can say where the memory and storage go.",
          },
          {
            stepKey: "machine-real",
            ask: ["What did your device say for memory and for storage?", "What was using the most memory, and what happened when you opened more tabs?"],
            lookFor: "They read the two numbers off a real screen and say which is which: the smaller GB number is memory (what's open), the bigger one is storage (what's saved). Memory use climbed as tabs opened, while storage didn't change.",
          },
        ],
        labCoaching: [
          {
            stepKey: "computer-see",
            commonMistakes: [
              {
                mistake: "Tapping the SSD for the 'too many tabs' find, because both say GB.",
                say: "Storage is where things stay when it's off. Tabs are open right now. Which part holds what's open?",
              },
              {
                mistake: "Tapping a number on the spec sheet and expecting it to count as a find.",
                say: "The spec sheet shows you where the part is. To tick the find, tap the part itself in the laptop.",
              },
              {
                mistake: "Picking 'Storage space' or 'Processor speed' in the prediction.",
                say: "A bigger SSD holds more files, but it doesn't make room for more tabs. Keep going and see which part struggles.",
              },
            ],
          },
          {
            stepKey: "setup-see",
            commonMistakes: [
              {
                mistake: "Trying to force the webcam or USB mic into a port that's the wrong shape.",
                say: "Match the shape of the plug to the shape of the port. The lab lights up the ports that piece fits.",
              },
              {
                mistake: "Getting stuck when both USB-A ports are full.",
                say: "Something has to give up its port. Which of these can connect without a cable?",
              },
              {
                mistake: "Leaving the internet on Wi-Fi with the network port empty, so stream-ready never ticks.",
                say: "It works, but a dip drops frames. The cable is steadier, and the port is sitting right there.",
              },
            ],
          },
          {
            stepKey: "machine-challenge",
            commonMistakes: [
              {
                mistake: "Dropping parts on the wrong outline, which costs 10 seconds each time.",
                say: "Read the note on the outline first. Build from the bottom up: the board, then what plugs into it, the cover pieces last.",
              },
              {
                mistake: "Putting the SSD in the short Wi-Fi card slot.",
                say: "The slots are keyed differently. Read the note on the outline before you drop the part.",
              },
              {
                mistake: "Tapping an outline before picking up a part.",
                say: "Pick the part on the bench first, then tap where it goes.",
              },
            ],
          },
          {
            stepKey: "machine-real",
            commonMistakes: [
              {
                mistake: "Reading the storage size as memory, because both are in GB.",
                say: "Memory is usually the smaller number, like 8 or 16 GB. Storage is the bigger one, like 256 GB.",
              },
              {
                mistake: "Starting an update or deleting files on a school or family device.",
                say: "Today we only look. On a device that isn't yours, the owner decides what changes.",
              },
              {
                mistake: "Giving up when a phone doesn't show RAM.",
                say: "Lots of phones don't show it. Model and storage count. A laptop or Chromebook shows memory use in its task manager.",
              },
            ],
          },
        ],
        sensitive: [
          CARE.private,
          CARE.disclosure,
          CARE.noData,
          CARE.devices,
          CARE.family,
          "Devices cost money and some families stretch to afford them. Talk about specs and choices, never about whose device is newer or better.",
          "Don't open laptops, phones or anything with a built-in rechargeable battery. Only open a desktop that's unplugged.",
        ],
        followUp:
          "Open next session by asking who tried the mission's hardware-or-software call on a real problem. Then: 'Your setup needs the internet. How does it get into your house?'",
        worksheet: {
          title: "The machine",
          intro: "No screen needed. Use what you remember from the teardown and the setup.",
          prompts: [
            {
              kind: "match",
              text: "Match each part to its job.",
              items: ["Processor: does the thinking", "Memory: holds what's open right now", "Storage: keeps your stuff when the power is off"],
              answer: "Already paired: Processor → does the thinking; Memory → holds what's open right now; Storage → keeps your stuff when the power is off. Have them say each one back in their own words.",
            },
            { kind: "write", text: "A laptop says 8 GB and 256 GB. Which number is memory and which is storage? How can you tell?", lines: 3, answer: "8 GB is memory and 256 GB is storage. Storage is usually many times bigger, because it holds all your games, videos and photos. Memory only holds what's open right now." },
            {
              kind: "check",
              text: "Check the problems that are usually software (free to fix).",
              items: ["An app freezes", "A cracked screen", "A phone acts strange after an update", "A controller drifts", "A game crashes in one level"],
              answer: "Check: an app freezes, a phone acts strange after an update, a game crashes in one level — software, fixed by restarting, updating or reinstalling. Not: a cracked screen or a drifting controller — those are hardware.",
            },
            { kind: "write", text: "Your phone says 'Storage full.' What actually fixes it, and what won't?", lines: 3, answer: "Fixes it: clearing out old videos and big files, or moving them to the cloud. Won't fix it: a faster processor or more memory. 'Storage full' has nothing to do with memory." },
            { kind: "draw", text: "Draw a streaming setup. Draw a solid line for each cable and a dashed line for each wireless link.", answer: "Look for: the mic and the internet on solid lines (cables) and the controller on a dashed line (Bluetooth). Other gear can go either way if they can explain the choice." },
            { kind: "write", text: "Why does a mic stay wired while a controller can go Bluetooth?", lines: 3, answer: "A mic that drops out ruins the stream, so it stays on a cable. A controller can handle a tiny delay, and going Bluetooth frees up a port." },
          ],
        },
      },
      items: [
        ...headset(loop("computer", {
          open: {
            title: "What you're really paying for",
            body: `One day you'll spend your own money on a device, or talk someone into buying one: a phone, a school laptop, a console, maybe a gaming PC.

That's when the numbers hit. 8 GB. 256 GB. Six cores. One laptop is $400, the one next to it is $900, and they look the same. The seller is counting on you not knowing the difference.

Most of that difference comes down to three parts every computer has, including your phone and your console. Know them and you can tell what you're paying for, spot a bad deal and work out why a device feels slow. It's also step one to building your own PC.

So open one up.`,
          },
          see: {
            title: "Take it apart",
            body: "Pull a laptop apart and find the part that thinks, the part that remembers what you're doing, and the part that keeps your stuff when it's off.",
            scene: "exploded-computer",
            config: { device: "laptop" },
          },
          lesson: "inside-a-computer",
          back: {
            title: "Now you can read the box",
            body: `Now the box makes sense. The processor thinks, memory holds what's open right now, and storage keeps your stuff when the power's off. So:

- **"8 GB" on a laptop** is usually memory: more means more tabs, apps and games open without stalling.
- **"256 GB"** is storage: how many games, videos and photos fit.
- **"Storage full" on your phone** has nothing to do with memory. Clearing out old videos fixes it. A faster processor won't.
- **A game that takes forever to load** often points to storage. An SSD loads much faster than an old spinning drive.

That's why this chapter adds a chassis and a processor to your machine: a body, and something to think with.

Next, read the real thing: the step after this one has you find these numbers on a device you can hold.

> **Where this goes:** Computer hardware and repair. Ask whether your school has a computer repair or IT class, or a computer club. Free Future Tech Sessions also put real gear on the table for you to try.`,
          },
          reflect: {
            title: "Your upgrade",
            prompt: "Think about the device you use most. If you could upgrade one part, which would change the most for you?",
            quick: [
              "The processor. It's slow when I'm doing a lot.",
              "Memory. It stalls with too much open.",
              "Storage. It's always full.",
              "None yet. It does what I need.",
            ],
          },
        }), ["lab_hw_swap"]),
        {
          key: "machine-real",
          kind: "action",
          title: "Read your own machine",
          body: `Now do it on a real device: a laptop, a Chromebook, a phone, whatever you can use. You're only looking, so nothing changes. On a school or family device, look but don't change anything.

Menu names shift a little between versions. If one isn't where it says, search Settings for the word in quotes.

- **Processor and memory ("About").** Windows: Settings, System, About. Mac: Apple menu, About This Mac. Chromebook: search for the Diagnostics app. iPhone: Settings, General, About. Android: Settings, About phone. Phones often show the model and storage, not memory.
- **Storage ("Storage").** Windows: Settings, System, Storage. Mac: System Settings, General, Storage. iPhone: Settings, General, iPhone Storage. Android: Settings, Storage. Chromebook: Settings, search "storage".
- **What's using memory.** Windows: press Ctrl + Shift + Esc for Task Manager. Mac: open Activity Monitor and pick Memory. Chromebook: press Search + Esc. Phones mostly hide this, so skip it there.
- **Updates ("update").** Windows: Settings, Windows Update. Mac: System Settings, General, Software Update. iPhone: Settings, General, Software Update. Android: Settings, then search "update". Chromebook: Settings, About ChromeOS.`,
          checklist: [
            "Find the processor and memory (RAM) on your device's About screen. On a phone that only shows the model and storage, that counts.",
            "Find how much storage your device has and how much is free, and what's taking up the most.",
            "On a laptop or Chromebook, open the task manager and find what's using the most memory. Open a few tabs and watch the number climb.",
            "Check whether an update is waiting. Don't install it on a school or family device without asking.",
          ],
          proofPrompt: "What did your device say its storage was, and how much was free? (For example: 128 GB, 40 GB free.)",
        },
        ...loop("hwsw", {
          open: {
            title: "The machine and what runs on it",
            body: `Think about a game you like. There's what you can hold: the console, the controller, the screen. And there's the game itself, which isn't a thing at all. It's instructions somebody wrote.

The same console runs a racing game, a horror game or a music app. The machine didn't change. The instructions did. When a patch drops overnight and a glitch disappears, nobody touched your console. Somebody changed the instructions.

That split tells you what kind of problem you have when something breaks, and whether it costs anything to fix. It's also where your opportunity is.

You can't build a phone factory in your bedroom, but you can make a game or an app with free tools, right in a browser.

Here's how the two halves fit together, and why your phone keeps asking to update.`,
          },
          lesson: "hardware-and-software",
          back: {
            title: "Hardware or software?",
            body: `One question solves a lot of problems before you ask anyone for help: hardware or software?

- **An app freezes, or your phone acts strange after a change?** Software. Restart, update or reinstall. It's free.
- **A controller drifts or a screen cracks?** Usually hardware. Something physical needs a repair.
- **Not sure?** Try the same hardware in a different app. If it works there, it's software.
- **Your school laptop wants to restart for an update?** Let it. Updates close the holes people use to break in.

Every app, game, beat maker and video editor you've used is software, and people wrote every one of them, one piece at a time, the way you're learning now.

> **Where this goes:** Software and game development. You can start at any age: [Scratch](https://scratch.mit.edu) and [MakeCode Arcade](https://arcade.makecode.com) are free, run in a browser, and let you make a game this week. Chapter 6 shows how software gets made.`,
          },
          reflect: {
            title: "Rewrite the rules",
            prompt: "Think of an app or game you use every day. If you could rewrite one thing about how it works, what would you change, and who else would it help?",
          },
        }),
        ...loop("setup", {
          open: {
            title: "Your setup",
            body: `Everybody ends up with a setup: the earbuds you won't leave home without, a controller, maybe a second screen, a mic or a keyboard you picked for how it sounds.

It's also where things break at the worst time. The earbuds won't connect right before practice. The printer does nothing the night a paper is due. The monitor says "no signal."

All of those come down to one idea: every device needs the right connection. Some plug into a port. Some connect over Bluetooth once they're paired.

Your internet can come over Wi-Fi or over a network cable straight to the router, and the cable is steadier when you're live. Chapter 3 shows why.

Build a setup you could actually go live from.`,
          },
          see: {
            title: "Build a streaming setup",
            body: "A laptop, a monitor, a camera, a mic, a controller, a headset and your internet. Not enough ports for everything. Get it stream-ready, then get everything connected.",
            scene: "plug-in-bench",
            config: { set: "creator" },
          },
          lesson: "screens-printers-peripherals",
          back: {
            title: "Set up like the pros",
            body: `That's the rule of thumb streamers live by. The mic stays wired, because a mic that drops out ruins a stream. The internet goes on a cable, because Wi-Fi hiccups show up as freezes. The controller goes Bluetooth, because it can handle a tiny delay and you need the port.

People who run esports events and studios think the same way. When gear stops working, they check the power, then the connection, then restart or pair again, before calling anything broken.

> **Where this goes:** IT support. Every school, office and studio needs people who can walk up to gear and get it working. Start by being the person at home who can set up the new controller or fix the printer.`,
          },
          reflect: {
            title: "Your dream setup",
            prompt: "You're going live tonight. What's the first thing you'd move onto a cable, and why?",
            quick: [
              "The internet. No more freezes mid-stream.",
              "The mic. Nobody wants to hear me cut out.",
              "Nothing. My setup works fine wireless.",
              "I don't have a setup yet, but now I know where I'd start.",
            ],
          },
        }),
        {
          key: "machine-challenge",
          kind: "interactive",
          title: "Chapter challenge: rebuild it",
          body: "The laptop's in pieces. Put every part back where it belongs, against the clock. Clear it for 100 XP, and finish in under 90 seconds for 50 more.",
          scene: "exploded-computer",
          config: { challenge: true, device: "laptop" },
        },
        {
          key: "machine-mission",
          kind: "action",
          title: "Know your machine, together",
          body: "Teach it to someone. Tonight, do the first two with a parent, guardian or other family member: about fifteen minutes. It's their device, so they do the tapping. No one home to do it with? A friend works, or your own device while you explain it out loud.",
          checklist: [
            "Sit with someone at home and find their phone's storage together: how much is used, how much is free and what's taking the most.",
            "Explain memory and storage to them in your own words, using their phone or laptop as the example.",
            "Check together whether an update is waiting on their device. If they want it, they install it.",
            "Find the three biggest things on your own device's storage. Decide whether each belongs on the device, in the cloud or in the trash.",
            "The next time something freezes or acts up, call it first: hardware or software? Try a restart before anything else.",
          ],
          proofPrompt: "Who did you check a device with (a parent, a cousin, a friend: no names needed), and what was taking up the most storage?",
          together: true,
        },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "signal",
      title: "The signal",
      summary: "Everything, everywhere, connected: from your router to satellites in orbit.",
      coverImageUrl: "/images/programs/try-satellite.jpg",
      sponsorSlot: 1,
      finished: true,
      objectives: [
        {
          key: "signal.1",
          text: "Trace the path from the internet to a device (modem, router, then Wi-Fi or a cable) and find the broken link when some devices go dark.",
          standards: ["techplus:2.8", "cacte:B3.0", "csta:HS-SYS-NT"],
        },
        {
          key: "signal.2",
          text: "Tell download, upload and lag apart, explain why a full line or a far-off satellite adds delay, and pick the fix that works.",
          standards: ["techplus:2.7", "techplus:1.3", "csta:HS-SYS-NT"],
        },
        {
          key: "signal.3",
          text: "Decide what is safe to do on shared or public Wi-Fi, based on what HTTPS and a VPN do and don't protect.",
          standards: ["techplus:6.4", "cacte:B8.0", "csta:HS-SYS-SE"],
        },
      ],
      // Four labs at about 10 minutes each, the challenge, four lessons, and
      // about 15 minutes on a real device (signal-real).
      contactMinutes: 105,
      ledMinutes: 90,
      guide: {
        materials: [
          "For the real-device block: one computer per two teens (Windows, Mac or Chromebook) on the session's Wi-Fi, or one on the projector for a facilitator demo, plus teens' own phones if they want to use them. Check beforehand that the venue network doesn't block speed test sites.",
          "Projector for the network map",
          "Devices for the labs (one per pair)",
          "A phone stopwatch for the half-second demo",
          "Optional: a spare router or a photo of one, to point out the ports and lights",
          "Printed worksheet",
        ],
        plan60: [
          {
            minutes: 10,
            label: "Network map",
            stepKeys: ["home-open", "home-see", "home-back"],
            how: "Every pair does this one on their own device. The room calls out what each box does before anyone taps it, then pairs cut links and predict what goes dark.",
          },
          {
            minutes: 10,
            label: "Outage challenge",
            stepKeys: ["signal-challenge"],
            how: "Pairs, on their own device, straight after the map while tracing is fresh. The winning pair explains how they traced it.",
          },
          {
            minutes: 10,
            label: "Speed lab",
            stepKeys: ["speed-see", "speed-back"],
            how: "Pairs, on their own device. Ask who's had a stream freeze or a match lag, then have them recreate it and fix the lag without changing plans.",
          },
          {
            minutes: 10,
            label: "The real network",
            stepKeys: ["signal-real"],
            how: "Demo on the projector, on the venue's Wi-Fi: find the laptop's IP address in its network settings, then run a speed test and read download, upload and ping out loud. Teens with a phone find their own IP address on the same network. Never ask about anyone's home plan.",
          },
          {
            minutes: 8,
            label: "Follow a request (demo)",
            stepKeys: ["finds-see", "finds-back"],
            how: "You run the café part on the projector; the room predicts before each send. Ask: what can the stranger see, and what can't they? Teens do this lab themselves at home.",
          },
          {
            minutes: 7,
            label: "Space (demo)",
            stepKeys: ["space-see", "space-back"],
            how: "Send both signals on the projector, then the stopwatch demo: someone says 'go', and you answer after half a second. That's high orbit on every reply. Teens do this lab themselves at home.",
          },
          {
            minutes: 5,
            label: "Close",
            stepKeys: ["signal-mission"],
            how: "Read the mission: it's done with the adult who runs the Wi-Fi. Stress the router rule: suggest a password change, don't make one. The lessons, the request lab and the space lab are for home.",
          },
        ],
        plan90: [
          {
            minutes: 15,
            label: "Network map",
            stepKeys: ["home-open", "home-see", "home-lesson", "home-back"],
            how: "Pairs cut links and predict what goes dark, then the lesson, then the technician rule on the board: start at what's broken, trace toward the internet.",
          },
          {
            minutes: 15,
            label: "Speed lab",
            stepKeys: ["speed-open", "speed-see", "speed-lesson", "speed-back"],
            how: "Who's had a stream freeze? Pairs recreate it, name which slow it is and fix it. Do the divide-by-eight math on the board with a real game size.",
          },
          {
            minutes: 15,
            label: "The real network",
            stepKeys: ["signal-real"],
            how: "One computer per two teens, on the venue's Wi-Fi. Each pair finds the IP address in network settings and says whether it's private, runs a speed test, and compares download with upload. Pairs who finish ping the router's address. Phones can do the first two. Then compare: is upload enough for a 1080p stream? Never ask about anyone's home plan.",
          },
          {
            minutes: 15,
            label: "Follow a request",
            stepKeys: ["finds-open", "finds-see", "finds-lesson", "finds-back"],
            how: "After the lab, role-play the café: one teen is the fake hotspot, one is the real one, the room decides how to tell them apart.",
          },
          {
            minutes: 10,
            label: "Space",
            stepKeys: ["space-open", "space-see", "space-back"],
            how: "Pairs send both signals, then the stopwatch half-second demo. Ask where low orbit would help most near where they live. The space lesson is for home.",
          },
          {
            minutes: 10,
            label: "Outage challenge",
            stepKeys: ["signal-challenge"],
            how: "Race in pairs, then a second round to beat 90 seconds.",
          },
          {
            minutes: 10,
            label: "Journal and mission",
            stepKeys: ["home-reflect", "speed-reflect", "finds-reflect", "space-reflect", "signal-mission"],
            how: "Everyone taps the three quick reflections; the satellite entry is for home. Read the mission and the router rule out loud: it's done with the adult who runs the Wi-Fi.",
          },
        ],
        talkingPoints: [
          "The internet isn't weather. It's boxes, cables and radio waves following rules you can learn.",
          "When something goes dark, start at what's broken and trace it back toward the internet, one link at a time.",
          "'Slow' is three different problems: download, upload and lag. Each has its own fix.",
          "The padlock means nobody on the Wi-Fi can read what you send. It doesn't mean the site is real.",
          "Satellites close to Earth feel fast. Satellites far away add a delay you can feel in a game.",
        ],
        discussion: [
          "Where's the worst Wi-Fi spot you deal with, and what do you think causes it?",
          "When your game lags, what do you usually blame? Were you right?",
          "What would you never do on free café Wi-Fi? What's fine?",
          "Who near you could use internet from space?",
          "Would you rather fix networks, design them or protect them? Why?",
        ],
        debriefs: [
          {
            stepKey: "home-see",
            ask: ["When you cut the link to the router, what went dark and why?", "Which boxes does a home router squeeze into one?"],
            lookFor: "Everything behind a broken link goes dark even though the devices are fine, and the home router shares the internet the modem brings in.",
          },
          {
            stepKey: "speed-see",
            ask: ["What made the match lag?", "Would a faster plan have fixed it?"],
            lookFor: "A big transfer filled the line so small messages waited. Pausing it fixes the lag; a faster plan often doesn't.",
          },
          {
            stepKey: "finds-see",
            ask: ["On the café Wi-Fi, what could the stranger see?", "What protected your password?"],
            lookFor: "The stranger could see which site, not what was typed, because HTTPS scrambles it. The real risks are a fake hotspot and a fake site.",
          },
          {
            stepKey: "space-see",
            ask: ["Which trip took longer, and by about how much?", "Why does low orbit need so many satellites?"],
            lookFor: "High orbit takes over half a second because the trip is so long. Low orbit satellites move fast, so the dish hands off from one to the next.",
          },
          {
            stepKey: "signal-challenge",
            ask: ["Where did you start looking?", "What told you which link was broken?"],
            lookFor: "They started at a dark device and traced toward the internet instead of guessing, using which devices still worked as clues.",
          },
          {
            stepKey: "signal-real",
            ask: ["Where did you find your IP address, and what did it start with?", "Which was bigger on the speed test, download or upload? What would that mean for a live stream?"],
            lookFor: "They found it in network settings and can say an address starting 192.168 or 10 is a private one the router handed out. Download was bigger, often much bigger, so upload is the number that limits a stream.",
          },
        ],
        labCoaching: [
          {
            stepKey: "home-see",
            commonMistakes: [
              {
                mistake: "Predicting that cutting the router leaves the Wi-Fi devices online.",
                say: "Wi-Fi is only the last hop. Where does the Wi-Fi get its internet from?",
              },
              {
                mistake: "Cutting links at random without saying what should go dark first.",
                say: "Say what you think will go dark, then cut it. Being wrong out loud is how this sticks.",
              },
              {
                mistake: "In 'Find a hidden broken cable', tapping cable after cable before tapping a dark device.",
                say: "Tap a dark device first. Its path lights up, and the break is on that path.",
              },
            ],
          },
          {
            stepKey: "speed-see",
            commonMistakes: [
              {
                mistake: "Switching to Fiber to fix the match lag and calling it done.",
                say: "Did the lag go away on Fiber? A big download fills whatever line you give it. Fix it without changing plans.",
              },
              {
                mistake: "Thinking 'go live and post' fails because download is too slow.",
                say: "Both of those send video out. Which number is that, download or upload?",
              },
              {
                mistake: "Expecting the 100 GB game to take 100 GB divided by the plan's number.",
                say: "Plans are in bits, files in bytes. Divide the plan by eight first.",
              },
            ],
          },
          {
            stepKey: "finds-see",
            commonMistakes: [
              {
                mistake: "Predicting that nobody can see where you went with the tunnel on.",
                say: "The tunnel moves your trust. Who runs the other end of it?",
              },
              {
                mistake: "Deciding the café Wi-Fi can read the password.",
                say: "Tap the café Wi-Fi stop and read what it knows. The padlock scrambles what's inside, not where it's going.",
              },
              {
                mistake: "Thinking the padlock means the site is real.",
                say: "The padlock protects the trip, not the destination. A fake site can have one too.",
              },
            ],
          },
          {
            stepKey: "space-see",
            commonMistakes: [
              {
                mistake: "Putting the farm's video call on high orbit because one satellite covers more.",
                say: "Read the delay. Every reply is half a second late. Would you want that on a call?",
              },
              {
                mistake: "Leaving the farm at 3 satellites and not seeing why the call drops.",
                say: "Look at the timeline. How long is the gap between satellites? Add more until there's no gap.",
              },
              {
                mistake: "Sending the ship straight down with no ground station nearby.",
                say: "The signal gets up, then has nowhere to go. How else could it travel across the ocean?",
              },
            ],
          },
          {
            stepKey: "signal-challenge",
            commonMistakes: [
              {
                mistake: "Tapping healthy cables near the internet first, losing 10 seconds each.",
                say: "Start at a dark device and walk toward the internet. The break is just past the last box that still works.",
              },
              {
                mistake: "Missing that only one device is dark.",
                say: "If one device is dark and its neighbors work, the break is that device's own cable.",
              },
            ],
          },
          {
            stepKey: "signal-real",
            commonMistakes: [
              {
                mistake: "Looking for the IP address while on mobile data.",
                say: "Join the Wi-Fi first. On mobile data the phone company sets the address, and it won't look like 192.168.",
              },
              {
                mistake: "Reading the download number as the whole story.",
                say: "Read all three. Upload is what you send, and ping is the delay. Which one does a match care about?",
              },
              {
                mistake: "Typing ping and the word 'router'.",
                say: "Ping needs an address. Use the router or gateway address shown next to your IP.",
              },
            ],
          },
        ],
        sensitive: [
          CARE.private,
          CARE.disclosure,
          CARE.noData,
          CARE.devices,
          CARE.family,
          "Home internet is a money topic. Some families have no home internet or share a phone's data. Never ask what plan anyone has or how fast it is.",
          "The mission is about looking, not changing. Teens should never change router settings without the adult who runs the Wi-Fi.",
        ],
        followUp:
          "Open next session by asking who found the modem and router at home and whether they were one box or two. Then: 'Your stuff goes through all of that. Where does it end up?'",
        worksheet: {
          title: "The signal",
          intro: "No screen needed. Think about the network where you live or at school.",
          prompts: [
            { kind: "draw", text: "Draw the path from the internet to your phone: street, modem, router, Wi-Fi or cable, device. Label each box.", answer: "Look for: street (the line) → modem → router → Wi-Fi or cable → device, with each box labeled. Modem and router in one box still counts." },
            { kind: "write", text: "Every device lost internet except the ones on mobile data. The router's lights are off. What do you check first?", lines: 3, answer: "Check the router's power first: is it plugged in and switched on? Then restart it. Phones on mobile data still work because they don't go through the router." },
            {
              kind: "match",
              text: "Match each problem to the kind of slow.",
              items: ["A 100 GB game takes all night: download", "Your stream freezes while someone else posts a video: upload", "Your match lags during a big download: lag (delay)"],
              answer: "Already paired: big game taking all night → download; stream freezing while someone posts → upload; match lagging during a download → lag (delay). The lag fix is pausing the download, not a faster plan.",
            },
            { kind: "write", text: "Why does a game on high orbit satellite internet feel delayed, even when movies stream fine?", lines: 3, answer: "High orbit is so far away that every reply comes back about half a second late. A movie barely notices that delay, but a game needs fast back-and-forth, so every move feels late." },
            {
              kind: "check",
              text: "You're on free café Wi-Fi. Check the safe moves.",
              items: ["Ask staff for the real network name", "Join the network with the strongest signal", "Type the site address yourself", "Trust any site with a padlock to be the real one"],
              answer: "Check: ask staff for the real network name, and type the site address yourself. Not: the strongest signal — it could be a fake hotspot. Not: the padlock — it means the connection is private, not that the site is real.",
            },
            { kind: "write", text: "What does a VPN hide, and from whom? Who can still see where you go?", lines: 3, answer: "It hides which sites you visit from the network you're on, like the café Wi-Fi. The VPN company can still see where you go, and a VPN won't stop a fake site." },
          ],
        },
      },
      items: [
        ...headset(loop("home", {
          open: {
            title: "Everything, everywhere, connected",
            body: `There are more devices online than people on Earth: phones, consoles, doorbells, traffic lights, the card reader at the corner store. Every one needs a path to the internet.

You use that path all day, and most people treat it like weather: it works or it doesn't, and nobody knows why.

It isn't weather. It's a few boxes, some cables and some radio waves, following rules you can learn in an afternoon. The people who know those rules build the networks for schools, hospitals, stadiums and whole cities.

Start with the one where you live.`,
          },
          see: {
            title: "Take your network apart",
            body: "Tap each box to see what it does. Cut a link and see what goes dark. Then switch to the business and spot the boxes your home router squeezes into one.",
            scene: "network-map",
            config: { layouts: ["home", "business"], start: "home" },
          },
          lesson: "home-gets-online",
          back: {
            title: "Every building runs on this",
            body: `The modem brings the internet in, the router shares it, and every device needs a path back to both. Break one link and everything behind it goes dark, even when the devices are fine.

It's also why your streaming setup put the internet on a cable: a cable doesn't fight walls and distance the way Wi-Fi does.

For the same reason, a router up high and near the middle of the home reaches more rooms than one stuck in a corner or on the floor.

Network technicians don't guess. They start at what's broken and trace it back toward the internet, one link at a time. Every school, store and hospital needs people who can do that.

> **Where this goes:** Network technician. Start with this chapter's mission at home, then ask whoever runs your school's network what a normal day looks like.`,
          },
          reflect: {
            title: "Your network",
            prompt: "Think of the worst Wi-Fi spot you deal with. What's your best guess for why?",
            quick: [
              "Too many walls between it and the router.",
              "It's just too far from the router.",
              "The router's stuck in a corner or down low.",
              "No idea yet. I'll test it on the mission.",
            ],
          },
        }), ["lab_cabling", "lab_patching"]),
        ...loop("speed", {
          open: {
            title: "Why it lags",
            body: `You've felt it. The game is at 4% with three hours to go. Your stream freezes right when it gets good. Your video sits on "posting" forever. Your match lags at the worst moment. Same Wi-Fi as always, so what changed?

"The internet's slow" is really three different problems with three different fixes: download, upload and lag. The same three numbers decide whether a game server holds up on launch night. Run some tests.`,
          },
          see: {
            title: "Run the speed lab",
            body: "Pick a plan. Start the 100 GB game download, go live, post a video, jump into a match. Watch the line fill up and find out what really causes lag.",
            scene: "speed-lab",
            config: { audience: "teen" },
          },
          lesson: "internet-speed",
          back: {
            title: "Now you know which slow it is",
            body: `Now you know which slow it is, and that changes what you do:

- **The game is taking forever?** Download. Start it before bed.
- **Your stream freezes when you post?** Upload, and you're splitting it. Post after you're done.
- **Your match lags while someone downloads?** Delay from a full line. A faster plan won't fix it. Pause the download.

> **Where this goes:** Network engineering. Engineers work out what a stream, a call and a download each need, and design networks so nothing gets squeezed. A LAN party or a school esports night is the same problem in one room.`,
          },
          reflect: {
            title: "Which slow was it?",
            prompt: "Think about the last time your internet felt slow. Which slow was it?",
            quick: [
              "Download. Something big took forever.",
              "Upload. My post or stream got stuck.",
              "Lag. Fine until the match started.",
              "Not sure. Next time I'll check what else was running.",
            ],
          },
        }),
        ...loop("finds", {
          open: {
            title: "How it finds you",
            body: `Send a message and it lands on one phone out of billions. Not someone with a similar name in another state. That one. Open a video and the clip comes from a server you'll never see, maybe hundreds of miles away, and finds your phone in a blink.

How? And while it travels, who else can see it? On school Wi-Fi, at a café or at the airport, more people than you'd think.

Follow one request from your phone to a website and back.`,
          },
          see: {
            title: "Follow a request",
            body: "Look up an address, send the request, and watch the packets take different roads. Then move to a café's Wi-Fi and see who's watching.",
            scene: "message-journey",
          },
          lesson: "addresses-and-tunnels",
          back: {
            title: "Your traffic, your call",
            body: `The padlock, or "https," already scrambles what you send, so people on the same Wi-Fi mostly can't read your password or messages. The network can still see which sites you visit.

The real dangers are a fake hotspot with a name that looks right and a fake site that looks like the real one. The padlock means the connection is private, not that the site is real. So your café rules are short:

- **Ask someone who works there** for the real Wi-Fi name.
- **Open the real app or type the address yourself.** Don't sign in through a link.
- **Treat a VPN as one more layer, not a shield.** Whoever runs it can still see where you go, and it won't stop a fake site.

The same rules hold for your school account on library Wi-Fi or your game account at a tournament.

> **Where this goes:** Cybersecurity. Security teams decide what gets through, what stays private and what gets blocked. Ask whether your school has a cyber club or a computer science class.`,
          },
          reflect: {
            title: "Café rules",
            prompt: "You're on free café Wi-Fi with an hour to kill. Honestly, what's your move?",
            quick: [
              "Ask staff for the real network name first.",
              "Watch videos, but save signing in for home.",
              "Skip it and use my phone's data.",
              "Before today, I'd have joined the strongest one.",
            ],
          },
        }),
        {
          key: "signal-real",
          kind: "action",
          title: "Find your address, test your speed",
          body: `Now look at a real network. Do this on Wi-Fi, at a session, at school or at home. Menu names shift a little between versions, so if one isn't there, search Settings for "IP address".

- **Your IP address.** Windows: Settings, Network & internet, then your Wi-Fi's properties. Mac: System Settings, Wi-Fi, Details next to your network. iPhone: Settings, Wi-Fi, then the (i) next to your network. Android: Settings, Network & internet, then your network. Chromebook: Settings, Network, then your network.
- **A speed test.** In a browser, search "internet speed test" and run one. It shows download, upload and ping. On a school network, it may be blocked; that's fine.
- **Optional: ping your router.** Your network details also show a router or gateway address. On Windows, open Command Prompt and type ping and that address. On a Mac, open Terminal and do the same, then press Control + C to stop. Each reply shows a time in milliseconds.

An address starting with 192.168 or 10 is a private one your router handed out. The rest of the internet sees the router's public address instead.`,
          checklist: [
            "Find your device's IP address in its Wi-Fi settings. Does it start with 192.168 or 10? That's the private address your router gave it.",
            "Run a speed test and read all three numbers: download, upload and ping.",
            "Compare download with upload. Which is bigger, and is the upload enough for a 1080p live stream (about 6 Mbps)?",
            "Optional, on a laptop: ping your router's address and read the time on each reply.",
          ],
          proofPrompt: "On your speed test, which was bigger, download or upload, and about how many times bigger? (No need to share your plan.)",
        },
        ...loop("space", {
          open: {
            title: "The internet goes to space",
            body: `Not everywhere has cables. Ships at sea, farms miles from town, a school at the end of a long rural road: running a cable to each one can cost more than anyone will pay, so for a long time those places were cut off.

Now the internet goes up instead. A dish on the roof sends your data by radio to a satellite, which passes it down to a ground station connected to the rest of the internet.

Companies are launching thousands of small satellites into low orbit, close enough for a video call to feel normal. Others sit far higher and cover huge areas at once, but for internet you can feel the distance.

This part of the network is still being built. Send a signal through it.`,
          },
          see: {
            title: "Send a signal through space",
            body: "Three customers need internet from space: a farm family who video-call, a ship in the middle of the ocean, and a TV channel. Pick an orbit for each, connect them, and see what works.",
            scene: "orbit",
          },
          lesson: "satellites-space-internet",
          back: {
            title: "The sky is part of the network now",
            body: `Up there, height decides everything. Through high orbit, every reply comes back about half a second late: fine for a movie, painful on a call.

Low orbit is fast, but each satellite circles Earth in about 95 minutes and is overhead for only a few of them, so it takes thousands, handing your connection from one to the next. Too few, and the call drops.

Internet from space still costs more than cable in most places. But it reaches places cables never will, and every satellite needs people to design it, launch it, track it and keep it talking to the ground.

> **Where this goes:** Space and satellite tech. Try this now: [NASA's Spot the Station](https://www.nasa.gov/spot-the-station/) tells you when the space station passes over your city. Free Future Tech Sessions include one where you track live satellites crossing your own sky.`,
          },
          reflect: {
            title: "Your satellite",
            prompt: "If you could put one satellite in orbit, what would you have it do, and who would it help? Low orbit or high, and why?",
          },
        }),
        {
          key: "signal-challenge",
          kind: "interactive",
          title: "Chapter challenge: the outage",
          body: "Something just went down at this business. Some devices are dark and some aren't. Trace it the way a technician would and fix the broken link. Clear it for 100 XP, and finish in under 90 seconds for 50 more.",
          scene: "network-map",
          config: { challenge: true, layouts: ["business"] },
        },
        {
          key: "signal-mission",
          kind: "action",
          title: "Map your home network, together",
          body: "Map it with the adult who runs the Wi-Fi where you live. Tonight, do the first two together: about fifteen minutes. You're only looking, not changing anything. No home internet? Map the network at school or a library with a teacher or librarian instead.",
          checklist: [
            "With the adult who runs the Wi-Fi, find the modem and router. Are they one box or two?",
            "Walk the path together: internet, modem, router, device. You explain each box; they check it against what they know.",
            "Figure out which devices are on Wi-Fi and which are plugged in with a cable.",
            "Find the spot with the worst signal and test your guess about why.",
            "Ask them whether the Wi-Fi password is still the one on the sticker. If it is, suggest changing it together. Don't change router settings yourself.",
          ],
          proofPrompt: "Were the modem and router one box or two, and where was the worst signal?",
          together: true,
        },
        { key: "signal-sponsor", kind: "sponsor", slot: 1 },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "vault",
      title: "The vault",
      summary: "Your work and your name are worth protecting.",
      coverImageUrl: "/images/programs/ff-datacenter.jpg",
      sponsorSlot: 2,
      finished: true,
      objectives: [
        {
          key: "vault.1",
          text: "Explain where cloud files live and how data centers keep them safe, and decide which of your files need a second copy you control.",
          standards: ["techplus:2.6", "techplus:5.4", "csta:HS-SYS-IM"],
        },
        {
          key: "vault.2",
          text: "Spot a phishing message and set up the habits that stop most account break-ins: a different password for each account, two-step sign-in, and never sharing a code.",
          standards: ["techplus:6.2", "techplus:6.3", "iste:1.2"],
        },
      ],
      contactMinutes: 65,
      ledMinutes: 90,
      guide: {
        materials: [
          "Projector and a whiteboard for the photo tally",
          "Devices for the labs (one per pair)",
          "Four role cards for the town hall: neighbor, company, power company, student",
          "Printed worksheet",
        ],
        plan60: [
          {
            minutes: 10,
            label: "Walk into a data center",
            stepKeys: ["datacenter-open", "datacenter-see", "datacenter-back"],
            how: "Open on the lab, before any reading. Run it on the projector. Pause on the power cut and ask what would happen to their favorite app if nobody had planned for it.",
          },
          {
            minutes: 5,
            label: "Where are your photos?",
            stepKeys: ["cloud-open"],
            how: "Quick show of hands: on my phone, in the cloud, both, no idea. Tally it on the board.",
          },
          {
            minutes: 10,
            label: "What the cloud is",
            stepKeys: ["cloud-lesson", "cloud-back"],
            how: "Lesson, then back to the tally. Who wants to change their answer?",
          },
          {
            minutes: 15,
            label: "Sort the inbox",
            stepKeys: ["accounts-see", "accounts-back"],
            how: "Pairs sort the inbox. Before it, ask who has seen a 'free skins' or 'free gift card' message. Never ask who fell for one.",
          },
          {
            minutes: 10,
            label: "Inbox challenge",
            stepKeys: ["vault-challenge"],
            how: "Pairs. Accuracy counts more than speed: post the cleanest run, not just the fastest.",
          },
          {
            minutes: 10,
            label: "Close",
            stepKeys: ["vault-mission"],
            how: "Read the mission. Point out the parent-or-guardian line, and say you'll never ask to see anyone's accounts.",
          },
        ],
        plan90: [
          {
            minutes: 15,
            label: "Walk into a data center",
            stepKeys: ["datacenter-open", "datacenter-see", "datacenter-lesson"],
            how: "Pairs run the lab. Pause the room on the power cut: what keeps the app up for the first minute?",
          },
          {
            minutes: 15,
            label: "Town hall",
            stepKeys: ["datacenter-back", "datacenter-reflect"],
            how: "A company wants to build a data center nearby. Four teams take the role cards, prepare for five minutes and make a one-minute case. The room votes on the questions it would ask first.",
          },
          {
            minutes: 10,
            label: "Where are your photos?",
            stepKeys: ["cloud-open"],
            how: "Show of hands and a tally on the board. Ask what they'd lose if their phone broke tonight.",
          },
          {
            minutes: 10,
            label: "What the cloud is",
            stepKeys: ["cloud-lesson", "cloud-back"],
            how: "Lesson, then back to the tally. Who changed their answer?",
          },
          {
            minutes: 15,
            label: "Sort the inbox",
            stepKeys: ["accounts-open", "accounts-see", "accounts-lesson", "accounts-back"],
            how: "Pairs sort the inbox, then the lesson. Write the four habits on the board.",
          },
          {
            minutes: 10,
            label: "Inbox challenge",
            stepKeys: ["vault-challenge"],
            how: "Pairs. Post the cleanest run, then the fastest clean run.",
          },
          {
            minutes: 15,
            label: "Journal and mission",
            stepKeys: ["cloud-reflect", "accounts-reflect", "vault-mission"],
            how: "Everyone taps the two quick reflections. Then walk through where the two-step sign-in setting usually lives, on screen, without anyone opening a real account in session, and point out the two mission items for tonight.",
          },
        ],
        talkingPoints: [
          "The cloud is somebody else's computers. Your stuff sits on them until you ask for it back.",
          "If something you made only lives inside one app, that company controls it. Keep your own copy.",
          "Data centers are real buildings with real costs: power, water, jobs. Your generation gets a say in how they're built.",
          "Scammers count on you being in a hurry. Five seconds of slowing down beats most of them.",
          "Never share a code. Not with a company, not with a friend.",
          "If anything online pressures or threatens you, tell a trusted adult. That's not getting in trouble. That's getting backup.",
        ],
        discussion: [
          "What's one thing you'd be crushed to lose? Where does it live right now?",
          "If a data center came to your town, what would you want to ask first?",
          "What's the most convincing fake message you've seen? What gave it away?",
          "Why do you think scams work on smart people?",
          "Which account would hurt most to lose, and why?",
        ],
        debriefs: [
          {
            stepKey: "datacenter-see",
            ask: ["What happened the second the power cut out?", "Where does all the heat go?"],
            lookFor: "Batteries carry the load instantly while generators start, and cooling never stops because servers turn power into heat.",
          },
          {
            stepKey: "accounts-see",
            ask: ["Which fake almost got you?", "What did you check to be sure?"],
            lookFor: "They checked who really sent it and where the link really went, and named the signs: pressure, a surprise link, a request for money or a code.",
          },
          {
            stepKey: "vault-challenge",
            ask: ["What made you slow down on a message?", "What would you do if a real message looked like that?"],
            lookFor: "They go to the real app or site themselves instead of tapping the link, and check with a friend another way before sending anything.",
          },
        ],
        labCoaching: [
          {
            stepKey: "datacenter-see",
            commonMistakes: [
              {
                mistake: "Predicting the generator keeps the servers up in the first seconds.",
                say: "The generator takes 10 to 15 seconds to get going. What's already connected and has no gap?",
              },
              {
                mistake: "Moving the load before the generator is confirmed ready.",
                say: "Check the generator first. Moving every server onto a machine that isn't running steady drops them all.",
              },
              {
                mistake: "Moving work onto the row that's heating up.",
                say: "Which row is hot? Move work away from it, or bring the spare cooling online.",
              },
              {
                mistake: "Opening racks at random to find the failed drive.",
                say: "Look for the amber light first. Technicians find the right drive before they touch anything.",
              },
            ],
          },
          {
            stepKey: "accounts-see",
            commonMistakes: [
              {
                mistake: "Predicting that any message that rushes you is fake.",
                say: "Real alerts can be urgent too. Rush is one clue of three: who sent it, where the link goes, what it asks for.",
              },
              {
                mistake: "Calling a message real because it came from a friend's real account.",
                say: "Accounts get taken over. Read the link's real site, the part just before the first single slash, and what it asks for.",
              },
              {
                mistake: "Keeping the calm, friendly message from a friend asking for a code.",
                say: "No rush and no threat, and it's still fake. What is it asking you for?",
              },
              {
                mistake: "Flagging the real school or sign-in alert as fake to be safe.",
                say: "Careful is good. When you're not sure, open the app or site yourself instead of the link.",
              },
            ],
          },
          {
            stepKey: "vault-challenge",
            commonMistakes: [
              {
                mistake: "Racing and sorting before reading, then losing 10 seconds a miss.",
                say: "The fakes win when you rush. Check the sender first: it's the fastest way through.",
              },
              {
                mistake: "Using the hint early and losing the speed bonus.",
                say: "Try the sender and the link yourself first. The hint does the same check you can do.",
              },
            ],
          },
        ],
        sensitive: [
          CARE.private,
          CARE.disclosure,
          CARE.noData,
          CARE.devices,
          CARE.family,
          "This chapter can bring up a scam, a hacked account, sextortion or a threat someone is dealing with right now. Say plainly that they can talk to you privately afterward, and know your organization's steps for reporting it before the session.",
          "Never ask anyone to open their real accounts, show a password or show a message in session. Demonstrate settings on your own screen or with the lab.",
          "Many teens' accounts are managed by a parent or guardian. The mission says to do account changes together where that applies.",
        ],
        notes:
          "Optional data center visit. This happens only when Forever Forward or your partner has arranged one; nothing in the course depends on it. Before: get written guardian permission for the trip and the ride, ask the site for its rules (including its minimum age, ID, photos and what to wear) and send them home, and staff the trip by your organization's ratio policy. On the floor, look for five things from the lab: (1) where utility power comes in, and the generator that takes over; (2) the UPS batteries that carry the load first; (3) the cooling, the aisles and the noise; (4) racks and cabling: the switch at the top, the servers, two power strips, labels; (5) the people, and what each one does. Questions teens can ask the host: How did you get this job, and what did you train in? What happens here when the power goes out? What's the hardest problem you've fixed here? What would you tell someone my age who wants to work here? Debrief, 10 minutes, on the way back or at the next session: which of the five did you see, what matched the lab, what surprised you, and which job would you want? When no visit is arranged: in a class with headsets, run the Proving Ground data center jobs (power up the rack, replace a failed drive) as the stand-in; otherwise run the data-center lab on the projector and pause at each incident to ask what a real technician would check.",
        followUp:
          "Open next session by asking who turned on two-step sign-in (no details needed, just hands). Then: 'Your feed already knows a lot about you. How did it learn?'",
        worksheet: {
          title: "The vault",
          intro: "No screen needed. Don't write any real passwords or account names on this page.",
          prompts: [
            { kind: "write", text: "In your own words, what is 'the cloud' really?", lines: 2, answer: "Look for: somebody else's computers, in data centers, holding your stuff until you ask for it back over the internet." },
            { kind: "write", text: "Name one thing you made that only lives in one app. Where could you keep a second copy?", lines: 3, answer: "Personal, no wrong answer. Look for a real thing they made and a second place they control, like another device, a drive or a different cloud folder, not just the same app." },
            {
              kind: "match",
              text: "Match each data center problem to what handles it.",
              items: ["Power cut: batteries, then generators", "Heat from servers: cooling, all day and night", "A fire in one building: a backup copy in another data center"],
              answer: "Already paired: power cut → batteries, then generators; heat → cooling all day and night; fire in one building → a backup copy in another data center. Ask why batteries alone aren't enough: they last only minutes.",
            },
            {
              kind: "check",
              text: "Check the signs a message might be phishing.",
              items: ["It says you must act in the next hour", "It has a link you didn't expect", "It asks for a code or money", "It comes from an app you opened yourself"],
              answer: "Check the first three: a one-hour deadline, a link you didn't expect, asking for a code or money. Not: a message in an app you opened yourself — you went there on your own.",
            },
            { kind: "write", text: "A friend's account asks for the code you just got. What do you do?", lines: 3, answer: "Don't send it. It might not be your friend typing. Check with them another way, like a call or in person. If anyone pressures or threatens you, tell a trusted adult." },
            { kind: "draw", text: "Draw your vault: one lock for each habit that protects your accounts. Label them.", answer: "Look for a lock for each habit: never share a code, open the app yourself instead of tapping links, two-step sign-in (email first), and a different password for every account, kept in a password manager." },
          ],
        },
      },
      items: [
        ...headset(loop("datacenter", {
          open: {
            title: "The building behind the app",
            body: `Every time you stream a show, post a video or load into a match, a building somewhere does the work. You'll probably never see it.

It's called a data center: rows of computers that never turn off, sometimes covering more ground than several football fields. They hum, they run hot and they pull huge amounts of electricity. Some use a lot of water to stay cool.

Lots of new ones are going up, partly because AI needs so much computing power. That makes them a big deal for the towns they land in: new jobs, new demand on the power grid, and real arguments about energy and water happening right now.

This chapter is about protecting what's yours, so start with where your stuff actually goes. Follow one of your photos in.`,
          },
          see: {
            title: "Walk into the cloud",
            body: "Follow one of your photos into a data center, then run the floor for a shift: a power cut, a cooling failure and a dead drive. Keep the servers up.",
            scene: "data-center",
          },
          lesson: "data-centers",
          back: {
            title: "Somebody keeps the lights on",
            body: `None of what you just handled happens by itself. Batteries last only minutes, so somebody has to plan the generators. Cooling can't stop, because servers turn power into heat. Your photo survived a dead drive because somebody set up a copy in a second building far away.

People swap failed drives, run cables, watch temperatures and plan for the day something breaks. When a big app goes down and everyone notices, a team somewhere is racing to bring it back.

It's also a field where your generation's questions matter: how to run all this on cleaner energy, with less water, in a way that's fair to the neighborhoods around it.

> **Where this goes:** Data center technician. Hands-on work with servers, cables and power, built on the last two chapters. At any age, Forever Forward's free Future Tech Sessions include one on where data lives.`,
          },
          reflect: {
            title: "Your town, your questions",
            prompt: "A company wants to build a data center near where you live. What would you ask them first, and what answer would win you over?",
          },
        }), ["lab_power", "lab_storage", "drive_swap"]),
        ...loop("cloud", {
          open: {
            title: "Where your stuff really is",
            body: `Quick question: where are your photos right now?

"On my phone" is half true. Odds are they're also somewhere else, with your messages, playlists, game saves and that essay for school. If your phone got run over tomorrow, a lot of it would come right back on a new one. Some of it wouldn't. Do you know which?

That matters more once you make things. Your art, videos, writing and music are yours, and where they're kept, and who controls them, decides whether they last. Here's what "the cloud" actually does with them, and what it doesn't.`,
          },
          lesson: "what-the-cloud-is",
          back: {
            title: "Know where your work lives",
            body: `The cloud is somebody else's computers, holding your stuff until you ask for it back. Two things follow, and most people learn them the hard way:

- **Check what's actually backed up.** Photos often are, if backup is on. Drafts inside an app, or a project saved on one laptop, might not be.
- **Keep your own copy of what you make.** If a video, a beat or a drawing only lives inside one app, that company controls it. Accounts get locked and apps shut down. Keep the original somewhere you control too.

And your password is the key to all of it. That's where this chapter ends up.

> **Where this goes:** Cloud computing. Nearly every app you use runs on servers somebody has to set up, watch and fix. Cloud engineers do that work.`,
          },
          reflect: {
            title: "Gone for good",
            prompt: "If you lost your phone tonight, how much of what you made would come back?",
            quick: [
              "All of it. I know my backup is on.",
              "Most of it, I think. I should check.",
              "Not much. A lot of it only lives on my phone.",
              "No idea. That's my first thing to check.",
            ],
          },
        }),
        ...loop("accounts", {
          open: {
            title: "Your accounts are worth something",
            body: `Your accounts are worth more than you'd think. The game account with years of progress and skins you earned. The ones with your photos and the people you talk to. The email every other account is tied to. Soon, a bank account with your first paychecks in it.

People try to steal them, and teens get targeted too: a "free skins" link, a text about a package that can't be delivered, a DM from a friend's account asking for the code you just got. It works on adults too, when they're busy or distracted.

A few habits stop almost all of it. Start by learning to spot the fakes. Here's an inbox. Some of these messages are real.`,
          },
          see: {
            title: "Sort the inbox",
            body: "Free skins, a delivery fee, a friend asking for a code. Check who really sent each message and where the links really go, then sort them: real or fake.",
            scene: "spot-the-fake",
          },
          lesson: "staying-safe-online",
          back: {
            title: "Your vault, locked",
            body: `Scammers count on you being in a hurry. Five seconds of checking who really sent it and where the link really goes beats most of them. Then the habits:

- **Never share a code.** Not with a company, not with a friend. If a friend asks for one, it might not be your friend typing. Check with them another way, like a call or in person.
- **Go to the app yourself.** Don't tap the link. Open the app or type the site in.
- **Turn on two-step sign-in for your email first,** then for the accounts you'd hate to lose.
- **Use a different password for every account,** and let a password manager remember them. If a game you quit years ago gets hacked, a reused password opens your school email too.

If something does go wrong, or anyone online ever pressures or threatens you, don't pay and don't handle it alone. Tell a trusted adult. That's not getting in trouble. That's getting backup.

> **Where this goes:** Cybersecurity. Companies hire people to train staff to spot exactly what you just spotted, and to respond when someone doesn't.`,
          },
          reflect: {
            title: "Lock it down",
            prompt: "Think of the account you'd hate most to lose. Which habit will you start with this week? No account names needed.",
            quick: [
              "Two-step sign-in, starting with my email.",
              "A new password where I reused one.",
              "Opening the app myself instead of tapping links.",
              "A no-codes deal with my friends.",
            ],
          },
        }),
        {
          key: "vault-challenge",
          kind: "interactive",
          title: "Chapter challenge: clear the inbox",
          body: "A full inbox and not much time. Sort every message without a single mistake, because one wrong click is all a scammer needs. Clear it for 100 XP, and finish in under 90 seconds for 50 more.",
          scene: "spot-the-fake",
          config: { challenge: true },
        },
        {
          key: "vault-mission",
          kind: "action",
          title: "Lock your vault, and a family member's",
          body: "Lock down what's yours, then help someone at home do the same. Tonight, do the first two: about fifteen minutes, and you only do them once. Save the rest for later in the week. If a parent or guardian manages your phone or accounts, do these together.",
          checklist: [
            "Turn on two-step sign-in for your main email. Later, do the same for the one account you'd hate to lose most.",
            "Show a parent, guardian or family member the three tells of a fake message: who really sent it, where the link really goes, and what it asks for. Then offer to help them turn on two-step sign-in for their email. They type their own password and codes.",
            "Find one account where you reused a password and give it a new, long one. The password manager built into your phone or browser can remember it, if your family is fine with that.",
            "Check what your phone backs up to the cloud and make sure the things you made are included. You don't need to buy more space to do this.",
            "Save a second copy of one thing you made, like a video, a beat or a drawing, somewhere other than the app you made it in.",
            "Make a deal with a friend: neither of you will ever ask the other for a code. If a message asks, you'll check by phone or in person first.",
          ],
          proofPrompt: "Which of the three tells did the person at home find most useful, or which account did you protect first? (No account names or passwords.)",
          together: true,
        },
        { key: "vault-sponsor", kind: "sponsor", slot: 2 },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "mind",
      title: "The mind",
      summary: "How AI learns, what it learns about you, and how to use it as a tool you're in charge of.",
      coverImageUrl: "/images/generated/blog-ai-workforce.png",
      sponsorSlot: 3,
      finished: true,
      objectives: [
        {
          key: "mind.1",
          text: "Explain how AI learns from examples, and predict how gaps in its training data change who it works well for.",
          standards: ["techplus:3.5", "csta:HS-ALG-ML", "cacte:C10.0"],
        },
        {
          key: "mind.2",
          text: "Read data in a table using sort and filter, identify what an app could learn from data about you, and decide who should be allowed to see it.",
          standards: ["techplus:5.1", "techplus:5.2", "csta:HS-DAT-IM"],
        },
        {
          key: "mind.3",
          text: "Decide when to trust a chatbot's answer, and use AI honestly on schoolwork: check it, credit it and follow the rules that apply to you.",
          standards: ["techplus:3.5", "iste:1.2", "iste:1.3"],
        },
      ],
      contactMinutes: 70,
      ledMinutes: 90,
      guide: {
        materials: [
          "Projector",
          "Devices for the labs (one per pair)",
          "Your school's or organization's rules on AI, printed or ready to say plainly",
          "Index cards with honest-or-not AI scenarios for the sorting game (examples in the plan)",
          "Printed worksheet",
        ],
        plan60: [
          {
            minutes: 5,
            label: "What does your feed think?",
            stepKeys: ["ai-learns-open"],
            how: "Ask what they think their feeds know about them. Keep it light; nobody shows a phone.",
          },
          {
            minutes: 10,
            label: "Teach the machine",
            stepKeys: ["ai-learns-see", "ai-learns-back"],
            how: "Pairs train it, then feed it lopsided examples. Compare: who got the strangest result, and why?",
          },
          {
            minutes: 10,
            label: "Sort the table",
            stepKeys: ["data-see", "data-back"],
            how: "Pairs race to answer three questions from the table using only sort and filter. Then ask: what would a table about you hold?",
          },
          {
            minutes: 10,
            label: "Build a sentence like a chatbot",
            stepKeys: ["chatbots-see", "chatbots-back"],
            how: "Run the lab on screen, then the room builds a sentence one 'most likely next word' at a time. Watch it go confidently wrong.",
          },
          {
            minutes: 10,
            label: "Honest or not?",
            stepKeys: ["aiwork-open", "aiwork-jobs"],
            how: "Read scenario cards aloud ('AI wrote my intro and I didn't say so', 'I asked AI to quiz me before a test'). Teams vote honest or not, and why.",
          },
          {
            minutes: 10,
            label: "Catch the chatbot",
            stepKeys: ["mind-challenge"],
            how: "Teams of two or three: one reads, the others decide.",
          },
          {
            minutes: 5,
            label: "Close",
            stepKeys: ["mind-mission"],
            how: "Read the mission and the age-rule line. Never require anyone to sign up for a chatbot.",
          },
        ],
        plan90: [
          {
            minutes: 10,
            label: "What does your feed think?",
            stepKeys: ["ai-learns-open"],
            how: "Ask what their feeds know about them and how it learned. Nobody shows a phone.",
          },
          {
            minutes: 15,
            label: "Teach the machine",
            stepKeys: ["ai-learns-see", "ai-learns-lesson", "ai-learns-back"],
            how: "Pairs train it, feed it lopsided examples, then try to fool it. Connect it to who gets left out of training data.",
          },
          {
            minutes: 15,
            label: "Sort the table",
            stepKeys: ["data-open", "data-see", "data-lesson", "data-back"],
            how: "Pairs answer three questions from the table with sort and filter, then the lesson. Finish with: who should see each column of a table about you?",
          },
          {
            minutes: 15,
            label: "Build a sentence like a chatbot",
            stepKeys: ["chatbots-open", "chatbots-see", "chatbots-lesson", "chatbots-back"],
            how: "Lab, then the human version: the room builds a sentence one likely word at a time. Say your school's AI rules plainly here.",
          },
          {
            minutes: 15,
            label: "Honest AI, and the jobs",
            stepKeys: ["aiwork-open", "aiwork-jobs"],
            how: "Honest-or-not card vote first. Then each team picks a job and splits it into what AI could help with and what still needs a person.",
          },
          {
            minutes: 10,
            label: "Catch the chatbot",
            stepKeys: ["mind-challenge"],
            how: "Teams of two or three: one reads, the others decide.",
          },
          {
            minutes: 10,
            label: "Journal and mission",
            stepKeys: ["ai-learns-reflect", "data-reflect", "chatbots-reflect", "aiwork-reflect", "mind-mission"],
            how: "Everyone taps the three quick reflections, then writes the 'your field, with AI' entry. Read the mission, including the no-chatbot option: the first two items are for tonight.",
          },
        ],
        talkingPoints: [
          "AI isn't magic and it isn't a monster. It learns from examples, a lot like you got good at something: practice and correction.",
          "What goes in decides what comes out. If the examples leave people out, the AI works worse for them.",
          "Apps keep tables about what you do. The questions that matter are what they keep and who can see it.",
          "A chatbot sounds the same when it's right and when it's wrong. Check anything you'll repeat as fact.",
          "Using AI honestly means you lead, you check, you credit, and you follow the rules where you are.",
          "AI is changing a lot of jobs. People who know how it works are the ones who can check it and build with it.",
        ],
        discussion: [
          "What do you think your feed has learned about you? Is it right?",
          "Who should be allowed to see the data an app keeps about you?",
          "When has a chatbot or autocorrect been confidently wrong with you?",
          "Where's the line between AI helping you and AI doing it for you?",
          "Pick a job you might want. What part could AI help with, and what part needs a person?",
        ],
        debriefs: [
          {
            stepKey: "ai-learns-see",
            ask: ["What happened when the examples were lopsided?", "How did you fool it?"],
            lookFor: "It learned what it was shown: lopsided examples made it worse for whatever was missing, and it fell for things it had never seen.",
          },
          {
            stepKey: "data-see",
            ask: ["How did you get the exact rows you wanted?", "Did sorting or filtering change the data itself?"],
            lookFor: "Filter hides rows that don't match, sort puts them in order, and neither changes the data. Combining them answers a precise question.",
          },
          {
            stepKey: "chatbots-see",
            ask: ["When did the chatbot sound sure and get it wrong?", "Why didn't it notice?"],
            lookFor: "It picks a likely next word, not a checked fact, so a wrong answer comes out in the same calm voice as a right one.",
          },
          {
            stepKey: "mind-challenge",
            ask: ["Which wrong answer was hardest to catch?", "How would you check it for real?"],
            lookFor: "Names, dates, numbers and quotes are where it slips, and the fix is opening a trusted source, not asking the chatbot if it's sure.",
          },
        ],
        labCoaching: [
          {
            stepKey: "ai-learns-see",
            commonMistakes: [
              {
                mistake: "Placing their own shoe with the wrong label inside the other group's zone.",
                say: "A wrong label teaches it the wrong thing. Undo it, and give it an example you'd stand behind.",
              },
              {
                mistake: "Adding more of the same kind of shoe and stalling below 90%.",
                say: "Look at the test shoes marked in red. What kind are most of them? Show it one of those.",
              },
              {
                mistake: "Predicting the lopsided model will miss running shoes or high-tops.",
                say: "It only saw high-tops for basketball. What rule did it learn about ankles? Which basketball shoes break that rule?",
              },
              {
                mistake: "Expecting it to say 'I don't know' to a hiking boot or a flip-flop.",
                say: "It still answers, and it can sound sure. It only knows the examples it was shown.",
              },
            ],
          },
          {
            stepKey: "data-see",
            commonMistakes: [
              {
                mistake: "Ticking every column under Show.",
                say: "Ask only for what you need. Which columns does the card actually ask about?",
              },
              {
                mistake: "Getting the right rows in the wrong order.",
                say: "Where picks the rows. Sort puts them in order. Which way does the card want them?",
              },
              {
                mistake: "Predicting a second condition brings back more rows.",
                say: "AND means both have to be true. Can a second rule ever bring a row back?",
              },
              {
                mistake: "Giving every player's family every row on the privacy card.",
                say: "Who needs what? A family needs its own kid's row, not the whole team's.",
              },
            ],
          },
          {
            stepKey: "chatbots-see",
            commonMistakes: [
              {
                mistake: "Leaving creativity high on the first task, so the answer keeps changing.",
                say: "Slide creativity all the way down first. Low makes it consistent, not correct.",
              },
              {
                mistake: "Marking 'Sydney' true because it sounds right.",
                say: "Likely isn't the same as true. Would you bet on it without checking a source?",
              },
              {
                mistake: "Predicting that sliding creativity all the way down makes it pick the top word less often.",
                say: "Low creativity sharpens the bars. What happens to the top word's share?",
              },
            ],
          },
          {
            stepKey: "mind-challenge",
            commonMistakes: [
              {
                mistake: "Marking a true answer wrong because it sounds backwards, like a faster plan not fixing lag.",
                say: "Sounding odd doesn't make it wrong. Did a lab in this course show you the answer?",
              },
              {
                mistake: "Trusting 'I looked it up' when the card says the chatbot has no search tool.",
                say: "Read the line under the question. With no search tool, saying it checked is just more likely words.",
              },
              {
                mistake: "Skipping the source card under a question.",
                say: "Some questions come with a source. Compare the answer with it word for word.",
              },
              {
                mistake: "Checking marks before deciding on all six, and losing time on each wrong check.",
                say: "Decide on every answer first. A check with any mark off counts as a wrong move.",
              },
            ],
          },
        ],
        sensitive: [
          CARE.private,
          CARE.disclosure,
          CARE.noData,
          CARE.devices,
          CARE.family,
          "Many chatbots require users to be 13 or older and need a parent's or guardian's permission under 18. Never require anyone to sign up for one; the mission has a no-chatbot option.",
          "Say your school's or organization's rules on AI plainly, and don't invite teens to find ways around them.",
          "Feed and data talk can touch on body image, identity or private interests. Keep it general; nobody shares what their feed actually shows.",
          "If anyone uses Teachable Machine in session, use objects, not faces.",
        ],
        followUp:
          "Open next session by asking how many of their three chatbot questions came back fully right, or what fooled Teachable Machine. Then: 'A robot does exactly what you tell it. Let's find out what that means.'",
        worksheet: {
          title: "The mind",
          intro: "No screen needed. Don't write anything private about yourself or anyone else.",
          prompts: [
            { kind: "write", text: "An AI that sorts recycling was trained only on clean plastic bottles. What happens when it sees a crushed can? Why?", lines: 3, answer: "It will probably get it wrong, and sound sure doing it, because it never saw a can. AI learns only from its examples, so gaps in the training data show up in what it does." },
            {
              kind: "write",
              text: "A table has columns for Name, Grade, Paid (yes or no) and Age. Which two steps find the oldest student who hasn't paid?",
              lines: 3,
              answer: "Filter Paid to 'no,' then sort by Age, largest first. The oldest student who hasn't paid is on top. Neither step changes the data.",
            },
            {
              kind: "check",
              text: "Who should see a table of your school grades? Check each person who needs it.",
              items: ["Your teacher", "You", "Every student in your class", "Your parent or guardian", "Anyone with the link"],
              answer: "Check: your teacher, you, and your parent or guardian. Not: every student in your class or anyone with the link. Permissions give each person only what they need.",
            },
            {
              kind: "check",
              text: "Check what you should do before repeating a chatbot's answer as fact.",
              items: ["Open the source and check it says that", "Ask the chatbot if it's sure", "Check names, dates, numbers and quotes", "Follow your school's AI rules"],
              answer: "Check: open the source, check names, dates, numbers and quotes, and follow your school's AI rules. Not: asking the chatbot if it's sure — it sounds just as sure when it's wrong.",
            },
            {
              kind: "match",
              text: "Honest or not? Match each to H (honest) or N (not honest).",
              items: ["AI quizzed me before a test: H", "AI wrote my essay and I turned it in as mine: N", "I used AI ideas and noted that it helped: H"],
              answer: "Already paired: AI quizzing me → honest; turning in an AI-written essay as mine → not honest; using AI ideas and noting it helped → honest. The line is being honest about what you made and what the tool made.",
            },
            { kind: "write", text: "Pick a job you might want. Name one part AI could help with and one part that still needs a person.", lines: 3, answer: "Personal, no wrong answer. Look for one task AI could speed up (first drafts, sorting data, simple code) and one that still needs a person (deciding what to build, checking it's right, fixing the machines)." },
          ],
        },
      },
      items: [
        ...loop("ai-learns", {
          open: {
            title: "Practice, not magic",
            body: `Think of something you're good at: a sport, an instrument, drawing, a game. Nobody handed you a rulebook and then you were good. You did it badly a lot, got feedback and adjusted until you could just do it.

AI gets talked about like it's magic or a monster. It's neither. It learns a lot like you got good at your thing: huge amounts of practice on examples, with corrections.

You've already trained one. Your For You page didn't come with your taste built in. It watched what you played, skipped and replayed, and it learned.

AI will be part of whatever work you end up doing. Using it is easy. Knowing how it learns is what lets you tell when it's wrong, fix it and build better ones. So teach one yourself.`,
          },
          see: {
            title: "Teach the machine",
            body: "Give it examples and watch it learn. Then feed it lopsided examples, and then try to fool it.",
            scene: "teach-the-machine",
          },
          lesson: "how-ai-learns",
          back: {
            title: "It learns what it's shown",
            body: `Real AI learns the way your model did, from far more examples. Two things follow:

- **Your feed is trainable, and you're the trainer.** What you watch, skip and replay teaches it. If it keeps serving you stuff you don't want, change what you're teaching it.
- **What goes in decides what comes out.** If the examples leave people out, the AI works worse for them. A face filter trained mostly on one kind of face can struggle with others. A voice assistant trained mostly on one accent can miss yours.

That's why it matters who builds AI. The people who pick the examples decide who it works for. If nobody on the team looks like you, sounds like you or lives where you live, things get missed.

> **Where this goes:** Machine learning. Try this now: [Teachable Machine](https://teachablemachine.withgoogle.com) is free, runs in your browser with no account, and trains a small model on your own examples. Use objects, not faces.`,
          },
          reflect: {
            title: "What your feed thinks",
            prompt: "How well has your feed learned you? You don't need to name the app.",
            quick: [
              "Scary well. It's mostly right.",
              "It's stuck on an old version of me.",
              "It's way off. It keeps showing stuff I skip.",
              "I want to retrain it on purpose now.",
            ],
          },
        }),
        ...loop("data", {
          open: {
            title: "What it learned from",
            body: `Every AI learns from data. So does your feed, and so does the app that guesses what you want to order.

Data is facts stored so a computer can use them, and plenty of it is about you. A school app keeps grades and attendance. A music app keeps every song you skipped. A game keeps when you play and for how long.

None of it sits in a pile. It's in tables, rows and columns, so a program can find any one fact in a blink. Once you see how a table works, you can see what an app could learn about you. Work one.`,
          },
          see: {
            title: "Sort it, filter it, ask it",
            body: "Here's a table. Build your own questions from parts: which columns, which rows, what order. Watch the query a database would run, and which rows come back.",
            scene: "data-table",
            config: {},
          },
          lesson: "data-and-databases",
          back: {
            title: "Who gets to see it",
            body: `Apps run questions like yours every second. Now turn that around. An app that keeps a table about you can ask questions about you: what time you're usually online, which videos you replay.

That's how a feed learns, and why data about you is worth something. Ask two questions about any app:

- **What does it keep?** Look in its settings and its privacy page. Many apps let you see or download what they hold.
- **Who can see it?** In a good database, permissions give each person only what they need. A coach sees the whole roster. A parent sees their own kid.

> **Where this goes:** Data analysis. Every school, team and business runs on tables, and people who can ask them good questions are needed everywhere. A free spreadsheet is a fine place to start.`,
          },
          reflect: {
            title: "Your data, your call",
            prompt: "Think of one app you use a lot and what it could learn from its table about you. How do you feel about that? No need to name the app.",
            quick: [
              "Fine. It makes the app better for me.",
              "I'd rather it kept less.",
              "I don't know what it keeps. I want to check.",
              "I never thought about it until now.",
            ],
          },
        }),
        ...loop("chatbots", {
          open: {
            title: "It sounds sure. Is it right?",
            body: `You know people who say everything with total confidence. Sometimes they know what they're talking about. Sometimes they're making it up, and you've gotten good at telling which.

Chatbots are harder to read. Right or completely wrong, they sound exactly the same.

You might already use one to explain something a teacher went over too fast, get ideas for a project or figure out why some code won't run.

Using them well is a real skill, and using a tool is different from being used by it. If you don't know how it comes up with answers, you can't tell when to trust it. So build a sentence the way it does.`,
          },
          see: {
            title: "Build a sentence like a chatbot",
            body: "Pick the next word yourself or let it choose, and catch it sounding sure while being wrong.",
            scene: "next-word",
          },
          lesson: "how-chatbots-answer",
          back: {
            title: "Sounding right isn't being right",
            body: `A chatbot picks a likely next word, then another, then another. Most of the time likely words are true words. When they aren't, it doesn't notice, and it says the wrong thing as calmly as the right thing.

Some can search the web and show sources, but they can still misread a page or answer without searching.

So use it like someone who knows how it works:

- **Check anything you'll repeat as fact.** Names, dates, numbers and quotes are where it slips. If it shows a source, open it and make sure it says what the chatbot claims.
- **Ask for exactly what you need.** "Help with history" gets mush. "Quiz me with five questions on the causes of World War I for Friday's test" gets something you can use.
- **Check the rules first.** Many chatbots require you to be 13 or older and need a parent's or guardian's OK under 18. Use one your school or family allows.
- **Keep private stuff out.** No passwords, no address, nothing about your friends.

> **Where this goes:** Building with AI. Developers are building chatbots into apps, games and tools. The ones who know where they fail build the ones people can trust.`,
          },
          reflect: {
            title: "Your call",
            prompt: "Where's your line this week between a chatbot helping you and doing something you want to learn yourself?",
            quick: [
              "It can quiz me, but the writing is mine.",
              "It can explain, but I do the problems.",
              "I'd rather not use one yet.",
              "I'm not sure where my line is yet.",
            ],
          },
        }),
        {
          key: "aiwork-open",
          kind: "segment",
          role: "open",
          title: "Make things with AI, honestly",
          body: `AI can help you write, draw, code and study. Using it isn't automatically cheating, and it isn't automatically fine. The line is honesty about what you made and what the tool made. People who use it well work like this:

- **You lead, it helps.** Start with your own idea. Use AI to brainstorm, explain or check, then you decide what stays.
- **Check it.** Anything you'll repeat as fact gets checked against a real source.
- **Credit it.** If AI wrote, drew or fixed part of your work, say so, the way you'd credit a friend who helped.
- **Follow the rules.** Your teacher decides what's allowed on each assignment. When you're not sure, ask before, not after.

> [!TRY]
> Next time you use AI on a project, add one line at the end: what you asked it, and what you changed.`,
        },
        {
          key: "aiwork-jobs",
          kind: "segment",
          role: "return",
          title: "AI and the jobs you'll want",
          body: `Will AI take the jobs? The honest answer: it's changing a lot of them, and nobody knows exactly how far it goes.

**Some things change.** First drafts, sorting data, simple code: AI makes tasks like those faster, and jobs made mostly of them will shift.

**Some things don't.** Somebody still decides what to build and who it's for. Somebody checks whether the answer is right, fixes it when it isn't and takes responsibility. Somebody builds and repairs the machines, networks and data centers AI runs on.

You now know that AI learns from data, predicts the next word and can be confidently wrong. That's exactly what lets you check it, fix it and build with it.

> **Where this goes:** Almost any field. People in health care, art, the trades and engineering already use AI tools. Next time you use one on a project, notice which part you still had to do yourself. That part is the job.`,
        },
        {
          key: "aiwork-reflect",
          kind: "reflection",
          title: "Your field, with AI",
          prompt: "Pick a job you might want someday. What's one part of it AI could help with, and one part that will still need a person? Why?",
        },
        {
          key: "mind-challenge",
          kind: "interactive",
          title: "Chapter challenge: catch the chatbot",
          body: "Some of these answers sound perfect and are wrong. Find every one before time runs out. Clear it for 100 XP, and finish in under 90 seconds for 50 more.",
          scene: "next-word",
          config: { challenge: true },
        },
        {
          key: "mind-mission",
          kind: "action",
          title: "Test the machine",
          body: "Put what you learned to work. Tonight, do the first two: about fifteen minutes. Save the rest for later in the week. The chatbot steps are optional: only use one your school or family allows, and only if you meet its age rules.",
          checklist: [
            "Spend ten minutes retraining one feed: skip or mark \"not interested\" on things you don't want, then notice what changes.",
            "Find the setting in one app that shows, explains or resets what it knows about you, if it has one.",
            "Using a chatbot you're allowed to use, ask three questions you already know the answers to, about a game, a sport or a subject you know well. Count how many it gets fully right.",
            "Ask it the same thing twice: once with a lazy prompt, once with a specific one that gives background. Compare the answers.",
            "No chatbot? Train Teachable Machine on two objects instead, then find what fools it.",
            "With a parent, guardian or family member, train Teachable Machine on two objects together, then take turns trying to fool it. Or show them one thing they use every day that runs on AI, like face unlock or autocorrect.",
          ],
          proofPrompt: "What fooled Teachable Machine, or how many of your three chatbot questions came back fully right?",
          together: true,
        },
        { key: "mind-sponsor", kind: "sponsor", slot: 3 },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "maker",
      title: "The maker",
      summary: "Code, robots, printers and tiny computers you could program yourself.",
      coverImageUrl: "/images/programs/try-3dprint.jpg",
      sponsorSlot: 4,
      finished: true,
      objectives: [
        {
          key: "maker.1",
          text: "Put exact steps in order, run them, and find and fix the bug, in a program or a robot's rules.",
          standards: ["techplus:4.4", "csta:HS-PRO-TR", "cacte:C5.0"],
        },
        {
          key: "maker.2",
          text: "Plan a physical build: say what a gadget must sense, decide and do, and choose 3D print settings (layer height, infill, supports) for a part that works.",
          standards: ["csta:HS-ALG-PS", "cacte:C9.0", "iste:1.4"],
        },
      ],
      // Includes about 25 minutes building a real program in MakeCode Arcade or Scratch (code-real).
      contactMinutes: 105,
      ledMinutes: 90,
      guide: {
        materials: [
          "Projector",
          "Devices for the labs (one per pair)",
          "For the coding block: one computer per one or two teens with a browser open to MakeCode Arcade (arcade.makecode.com) or Scratch (scratch.mit.edu). No sign-in. Check beforehand that the venue network doesn't block them, and have the steps on the projector.",
          "Bread, a closed jar and a plastic knife for the sandwich demo, or just the instructions on paper",
          "Something with a microcontroller inside, like an old remote or a toy. Don't open anything with a built-in rechargeable battery.",
          "If you have a 3D printer: start a small print at the beginning so it's done by the end. Small prints can take an hour or more.",
          "Printed worksheet",
        ],
        plan60: [
          {
            minutes: 5,
            label: "The sandwich test",
            stepKeys: ["code-open"],
            how: "A volunteer follows the room's sandwich steps word for word, and only word for word. Laugh at the bugs.",
          },
          {
            minutes: 10,
            label: "Program the delivery robot",
            stepKeys: ["code-see", "code-back"],
            how: "Pairs: one lays the cards, the other predicts where the robot ends up before each run. Swap after each bug.",
          },
          {
            minutes: 15,
            label: "Write real code",
            stepKeys: ["code-real"],
            how: "Guided build in MakeCode Arcade, on the projector, one step at a time; pairs follow on a computer. Stop at a sprite that moves with the arrow keys and a forever loop with one if. No computers? Build it on the projector with the room calling out each block, and the step goes home.",
          },
          {
            minutes: 10,
            label: "Wire a robot",
            stepKeys: ["robots-see", "robots-back"],
            how: "Same pairs: one writes rules, one predicts. Celebrate the bugs; finding them is the point.",
          },
          {
            minutes: 5,
            label: "Print it (demo)",
            stepKeys: ["printing-see", "printing-back"],
            how: "Run the arch on the projector and ask why it sagged before anyone reads the answer. Teens do this lab themselves at home.",
          },
          {
            minutes: 10,
            label: "Reach the light",
            stepKeys: ["maker-challenge"],
            how: "Race in pairs. Post clear times, first names only.",
          },
          {
            minutes: 5,
            label: "Close",
            stepKeys: ["maker-mission"],
            how: "Read the mission: it starts with showing your program to someone at home. Nothing needs buying, and accounts are a parent-or-guardian call. The lessons and the tiny-computers segment are for home.",
          },
        ],
        plan90: [
          {
            minutes: 5,
            label: "The sandwich test",
            stepKeys: ["code-open"],
            how: "The room calls out sandwich steps; a volunteer follows them exactly. Count the bugs.",
          },
          {
            minutes: 15,
            label: "Program the delivery robot",
            stepKeys: ["code-see", "code-lesson", "code-back"],
            how: "Pairs: one lays the cards, one predicts. After the lesson, find the four building blocks in the sandwich steps, and the 'over 10' bug.",
          },
          {
            minutes: 20,
            label: "Write real code",
            stepKeys: ["code-real"],
            how: "One computer per one or two teens. Everyone builds the arrow-key sprite with a forever loop and an if, in MakeCode Arcade or Scratch, following the steps on screen. Walk the room. At 15 minutes, everyone breaks one thing on purpose and fixes it. Two pairs show their program and say what the if checks.",
          },
          {
            minutes: 5,
            label: "Spot the tiny computers",
            stepKeys: ["newtech-open"],
            how: "Pass the remote or toy around: where's the sensor, what does it decide, what does it do? The lesson is for home.",
          },
          {
            minutes: 15,
            label: "Wire a robot",
            stepKeys: ["robots-open", "robots-see", "robots-lesson", "robots-back"],
            how: "Pairs, one writing rules and one predicting. Stop the room on the first robot that sits frozen at a wall: what step is missing?",
          },
          {
            minutes: 10,
            label: "Print it",
            stepKeys: ["printing-open", "printing-see", "printing-back"],
            how: "Pairs print the arch, predicting first, then pick settings for a phone stand that has to hold a phone. Check the real printer if you started one. The lesson is for home.",
          },
          {
            minutes: 10,
            label: "Reach the light",
            stepKeys: ["maker-challenge"],
            how: "Race in pairs, then a round to beat 90 seconds.",
          },
          {
            minutes: 10,
            label: "Journal and mission",
            stepKeys: ["newtech-reflect", "code-reflect", "robots-reflect", "printing-reflect", "maker-mission"],
            how: "Everyone taps the three quick reflections; the first-print entry is for home. Read the mission: it starts with showing your program to someone at home.",
          },
        ],
        talkingPoints: [
          "There's a tiny computer inside almost anything with a button, a light or a beep, and somebody decided what it does.",
          "A computer does exactly what the steps say, in order. When the result is wrong, the bug is almost always in the steps.",
          "Debugging isn't failing. It's the job: run it, compare, trace, fix.",
          "Every robot runs the same loop: sense, decide, act.",
          "Design, print, find what's wrong, fix it, print again. That loop is how real products get made.",
        ],
        discussion: [
          "What's one gadget you'd take apart to see how it decides things?",
          "When did a set of instructions (a recipe, a game tutorial, directions) fail you? What was missing?",
          "What chore would you hand to a robot, and what would it need to sense to do it safely?",
          "If you could print one thing this week, what would it be and who would use it?",
          "Would you rather write the code, build the robot or design the part? Why?",
        ],
        debriefs: [
          {
            stepKey: "code-see",
            ask: ["What did the program do that you didn't expect?", "How did you find the step that caused it?"],
            lookFor: "They compared what happened with what they expected and traced back to one step, rather than rewriting everything.",
          },
          {
            stepKey: "robots-see",
            ask: ["When did the robot do what you said instead of what you meant?", "What rule fixed it?"],
            lookFor: "They spot missing or out-of-order rules ('it stopped at the wall but I never said what to do next') and fix the rule, not the robot.",
          },
          {
            stepKey: "printing-see",
            ask: ["Why did the arch sag?", "What did you trade when you made it stronger or faster?"],
            lookFor: "A printer can't print on air, so overhangs need supports or a new angle. More infill is stronger but slower; thinner layers are smoother but slower.",
          },
          {
            stepKey: "maker-challenge",
            ask: ["Which rule got you to the light?", "What did you change after the first try?"],
            lookFor: "They describe the sense-decide-act rules they wrote and one bug they found and fixed.",
          },
          {
            stepKey: "code-real",
            ask: ["What does your if check, and what happens when it's true?", "What didn't work the first time, and how did you find it?"],
            lookFor: "They point to the loop (forever) and the if inside it, say the condition in plain words ('if it's at the edge, it talks'), and describe one bug they found by running it and comparing with what they meant.",
          },
        ],
        labCoaching: [
          {
            stepKey: "code-see",
            commonMistakes: [
              {
                mistake: "Counting the tiles wrong, so the robot drops the package where there's no door.",
                say: "Press Step to run one card at a time and count the tiles as it moves.",
              },
              {
                mistake: "Delivering to all three doors without the Repeat card, so the task doesn't tick.",
                say: "It works. Now put the steps you do at each door inside Repeat, so you write them once.",
              },
              {
                mistake: "Steering round the cones by hand instead of using the If card.",
                say: "That works because you already knew. Use the If card so the robot checks the road itself.",
              },
              {
                mistake: "Changing the card where it crashed in 'Find the bug'.",
                say: "The step where it crashes isn't always the wrong one. Look at the card just before.",
              },
            ],
          },
          {
            stepKey: "robots-see",
            commonMistakes: [
              {
                mistake: "Predicting the robot stops at the wall on its own.",
                say: "It only does what the rules say. Is there a rule that reads the distance sensor?",
              },
              {
                mistake: "Filling in a rule's When but not its Do, so the robot skips it.",
                say: "A half-filled rule is skipped. Pick both.",
              },
              {
                mistake: "Using the bump switch to stop before the wall.",
                say: "By the time it's pressed, the robot has already hit. Which sensor sees ahead?",
              },
              {
                mistake: "Losing the line with no rule that reads a line sensor.",
                say: "Turn toward whichever line sensor sees the line.",
              },
            ],
          },
          {
            stepKey: "printing-see",
            commonMistakes: [
              {
                mistake: "Guessing the arch prints clean or that the printer skips the gap.",
                say: "A printer can't lay plastic on air. Look at the red part in the slicer: what's under it?",
              },
              {
                mistake: "Raising infill to fix the sagging arch.",
                say: "Infill fills the inside. The arch needs something under the overhang. Which setting adds that?",
              },
              {
                mistake: "Expecting 'stronger' to be free.",
                say: "Read the proof: how much longer did it take, and how much more plastic did it use?",
              },
            ],
          },
          {
            stepKey: "maker-challenge",
            commonMistakes: [
              {
                mistake: "Setting the close-ahead rule to Stop or Back up, so the robot never gets round the block.",
                say: "Make it turn left or turn right instead, then let Otherwise drive forward.",
              },
              {
                mistake: "Reaching the light without any light rule firing.",
                say: "It got there without looking, so it doesn't count. Add rules that turn toward the brighter side.",
              },
              {
                mistake: "Leaving Otherwise on something other than Drive forward, so the robot spins in place.",
                say: "Spinning won't find it. What should it do when no rule fires?",
              },
            ],
          },
          {
            stepKey: "code-real",
            commonMistakes: [
              {
                mistake: "Putting the if outside the forever loop, so it checks only once at the start.",
                say: "The if has to keep checking. Put it inside forever, like the robot's sense-decide-act loop.",
              },
              {
                mistake: "In MakeCode, the sprite never speaks because the number in the if is too small.",
                say: "The x is measured at the middle of the sprite. Try a bigger number, run it, compare.",
              },
              {
                mistake: "In Scratch, the arrow keys do nothing because the green flag wasn't clicked.",
                say: "Nothing runs until its start block fires. Click the green flag first.",
              },
              {
                mistake: "Making an account to save without asking.",
                say: "You don't need one today. In Scratch, File, then Save to your computer. Accounts are a call for home.",
              },
            ],
          },
        ],
        sensitive: [
          CARE.private,
          CARE.disclosure,
          CARE.noData,
          CARE.devices,
          CARE.family,
          "Don't open anything with a built-in rechargeable battery. 3D printer nozzles and build plates get hot enough to burn: hands off while it runs.",
          "Free design tools like Tinkercad need an account. Don't set one up in session; it's a decision for home with a parent or guardian.",
          "Remind teens not to put their full name on anything they print or share publicly.",
        ],
        followUp:
          "Open the last session by asking who wrote steps for something at home and where they broke. Then: 'You've built a whole machine. What do you want to build next?'",
        worksheet: {
          title: "The maker",
          intro: "No screen needed. Steps, rules and sketches only.",
          prompts: [
            { kind: "write", text: "Write exact steps for brushing your teeth, so a robot could follow them word for word.", lines: 5, answer: "Look for small, exact steps in order that leave nothing to guess (pick up the brush, take the cap off, how much toothpaste, how long, rinse). 'Brush your teeth' on its own is a bug." },
            { kind: "write", text: "These steps never stop: 'Start at song 1. Play the song. Go to the next song. Repeat.' What's the bug, and how do you fix it?", lines: 3, answer: "The bug: no step says when to stop, so it repeats forever. The fix: add a stop rule, like 'If that was the last song, stop.'" },
            {
              kind: "match",
              text: "Match each building block to its everyday version.",
              items: ["Variable: the score on a scoreboard", "If/else: if it rains, take the bus; else walk", "Loop: check every seat on the bus", "Function: 'make a sandwich'"],
              answer: "Already paired: Variable → the score on a scoreboard; If/else → bus if it rains, else walk; Loop → check every seat; Function → 'make a sandwich.' Ask for one more everyday example of each.",
            },
            { kind: "write", text: "A night-light turns on when the room gets dark. What does it sense, what does it decide, and what does it do?", lines: 3, answer: "Sense: how dark the room is, with a light sensor. Decide: is it dark enough? Act: turn the light on. That's the sense, decide, act loop." },
            {
              kind: "check",
              text: "Your phone stand has a ledge sticking straight out and it keeps sagging. Check the fixes that work.",
              items: ["Add supports under the ledge", "Turn the model to a better angle", "Lower the infill", "Print it again with the same settings"],
              answer: "Check: add supports under the ledge, and turn the model to a better angle. Not: lower infill — that only changes the inside. Not: the same settings again — a printer can't print on air.",
            },
            { kind: "draw", text: "Sketch one thing you'd design and print. Label who it's for.", answer: "Personal, no wrong answer. Look for an object someone could actually print and a label saying who it's for." },
          ],
        },
      },
      items: [
        ...loop("code", {
          open: {
            title: "Exact steps",
            body: `This chapter is where tech leaves the screen: gadgets, robots, things you can hold. Every one runs on a program, a list of steps somebody wrote. The hard part isn't typing. It's being exact.

Tell a friend how to make a sandwich, and have them follow your words and nothing else. "Put the peanut butter on the bread." With what? Which side? The jar's still closed.

Computers are that friend, every time. They don't guess what you meant. They do exactly what the steps say, in order, so when the result is wrong, the mistake is almost always in the steps. Try it before you write a line of code.`,
          },
          see: {
            title: "Put the steps in order",
            body: "Program a delivery robot with cards: move, turn, pick up, drop off, repeat and if. Run it and watch where it goes. When it goes wrong, find the card that caused it and fix it.",
            scene: "code-steps",
            config: {},
          },
          lesson: "how-software-is-made",
          back: {
            title: "What you said, not what you meant",
            body: `You just debugged a program: you ran the steps, saw a result you didn't expect and traced it back to the step that caused it. That's the core of programming in any language, and it's what programmers spend their days on.

One small word can be the bug. A game that gives a bonus when the score is "over 10" leaves out the player with exactly 10. If you meant "10 or more," the step has to say so, because the computer won't guess.

AI can write code now, too. But somebody still has to say exactly what's wanted, read what comes back and test it. That takes everything you just practiced.

> **Where this goes:** Software developer. Next step: write a real program in a free tool. Ask your school about computer science classes and coding clubs.`,
          },
          reflect: {
            title: "Your first program",
            prompt: "Picture a computer following your morning routine word for word. Where would it break first?",
            quick: [
              "Waking up. \"Get up\" isn't one step.",
              "Getting dressed. Too many choices to spell out.",
              "Breakfast. Same problem as the sandwich.",
              "Leaving. \"Grab my stuff\": what stuff?",
            ],
          },
        }),
        {
          key: "code-real",
          kind: "action",
          title: "Write a real program",
          body: `Now write real code. This part happens on a free outside site, MakeCode Arcade or Scratch, not in this course, so nothing you build there is saved here. Neither needs an account to start. If a site asks you to sign up, check with a parent or guardian first.

Your goal: a character that moves with the arrow keys and says something when it reaches the edge. That takes a loop and an if, the same ideas as your robot cards.

**In [MakeCode Arcade](https://arcade.makecode.com):**

1. Click New Project and give it a name.
2. From Sprites, drag "set mySprite to sprite of kind Player" into "on start". Click the gray square and draw your character.
3. From Controller, drag "move mySprite with buttons" under it. Click the game screen and press the arrow keys to test.
4. From Game, drag out a "forever" loop. From Logic, put an "if then" inside it.
5. From Logic, put a "0 < 0" comparison into the if. Drop the "mySprite x" block from Sprites into the left side, and type 20 on the right.
6. From Sprites, put a "say" block inside the if and type what it should say.
7. Move to the left edge. If it never speaks, try a bigger number. That's debugging.

**Or in [Scratch](https://scratch.mit.edu) (choose Create):**

1. Keep the cat, or pick a new sprite.
2. From Events, drag out "when green flag clicked". From Control, add "forever" under it.
3. Inside forever, add "if then" with "key right arrow pressed?" from Sensing, and "change x by 10" from Motion inside it. Do the same for the left arrow with -10.
4. Add one more "if then" inside forever, with "touching edge?" from Sensing and "say I'm at the edge for 1 seconds" from Looks inside it.
5. Click the green flag and test. To keep it without an account, choose File, then Save to your computer.`,
          checklist: [
            "Open MakeCode Arcade or Scratch in a browser and start a new project.",
            "Make a character move with the arrow keys.",
            "Add a loop with an if inside it, so your character says something when it reaches the edge.",
            "Find one thing that doesn't do what you meant, change it, and run it again.",
            "Show it to someone, or save it to your device.",
          ],
          proofPrompt: "In one sentence: what does your if check, and what happens when it's true?",
        },
        ...loop("newtech", {
          open: {
            title: "Things you could build",
            body: `Somebody designed the headset that puts you inside a game. Somebody wrote the code that shows sneakers on your feet through your phone's camera. Somebody programmed the light-up controller, the drum pad and the smart speaker in the kitchen.

Look closer and there's a tiny computer inside almost anything with a button, a light or a beep. Some cost less than a candy bar, and a person decided exactly what each one does. People your age use the same parts to build plant waterers, light-up costumes and custom controllers.

They all run on steps like the ones you just debugged. Here's what's inside.`,
          },
          lesson: "new-tech-around-you",
          back: {
            title: "Tech that leaves the screen",
            body: `Now you can name what's around you. Sneakers on your feet through the camera is AR, and a headset that drops you into a game is VR.

The chip in the remote, the microwave and the drum pad is a microcontroller, running one loop over and over: read a sensor, decide, act.

That loop runs through the rest of this chapter. Next: give that tiny computer a body.

> **Where this goes:** Embedded systems and AR development. Try this now: [Tinkercad](https://www.tinkercad.com) has a free circuits simulator in your browser, where you wire a virtual microcontroller and nothing can break. It needs an account, so check with a parent or guardian first.`,
          },
          reflect: {
            title: "Make it smart",
            prompt: "If you could add a sensor and a tiny computer to one thing you own, where would you start?",
            quick: [
              "My room: lights or sound that react to me.",
              "Something I play: a controller or an instrument.",
              "Something that helps at home, like a plant waterer.",
              "My stuff, so it tells me where it is.",
            ],
          },
        }),
        ...loop("robots", {
          open: {
            title: "Give it a body",
            body: `Robots already vacuum living rooms, move shelves around giant warehouses, weld car frames and help surgeons make steadier movements. Rovers have been driving around Mars for years.

Strip away the movie version and a robot is a small computer with a body: sensors to notice what's around it, a program to decide and motors to move. Same loop as the remote, except this one rolls, grabs and turns.

The hard part isn't the metal. It's the rules. A robot does exactly what you tell it, not what you meant. Tell it to drive until it sees a wall, and it will. Forget to say what happens next, and it just sits there. Your turn.`,
          },
          see: {
            title: "Wire a robot",
            body: "Give a robot rules: when a sensor sees something, what should it do? Then make it stop before the wall, follow a line, and find the light.",
            scene: "robot",
          },
          lesson: "robots-sense-move",
          back: {
            title: "It does what you say, not what you mean",
            body: `Nobody gets a robot right on the first try. Robotics engineers spend most of their time doing what you just did: watching rules fail and fixing them.

Every robot, from a warehouse arm to a Mars rover, runs a bigger version of sense, decide, act. Your machine's maker arm works the same way.

Robots are changing a lot of jobs. The people who design, program, test and fix them help decide what robots are used for, and when a person stays in charge.

> **Where this goes:** Robotics. Ask whether your school has a robotics team or club. Free Future Tech Sessions put real robots on the table to try.`,
          },
          reflect: {
            title: "Hand it off",
            prompt: "What kind of job would you hand to a robot first? Think about what it would need to sense to do it safely.",
            quick: [
              "Something boring, like folding laundry.",
              "Something dangerous, like checking a smoky building.",
              "Something heavy, like moving boxes.",
              "Nothing yet. I'd want a person checking its work.",
            ],
          },
        }),
        ...loop("printing", {
          open: {
            title: "From idea to object",
            body: `A 3D printer builds a solid object one thin layer at a time, usually by melting plastic along a path, like a hot glue gun with a perfectly steady hand. Stack a few hundred layers and you're holding something that didn't exist this morning.

People print replacement knobs, phone stands, cosplay armor, controller grips and robot parts. Shoe designers print early versions of a sneaker to test before it hits shelves. Engineers test an idea before paying to make thousands of it.

The best part is the rhythm: design it, print it, find what's wrong, fix it, print again. Run one.`,
          },
          see: {
            title: "Print it layer by layer",
            body: "Pick something to print, slice it into layers, and choose how fast and how strong it should be. Then watch it build, and see why an arch needs help in the middle.",
            scene: "printer-3d",
          },
          lesson: "3d-printing",
          back: {
            title: "Design, print, fix, repeat",
            body: `Each trade you just made was a design decision: speed for smoothness, plastic for strength. How strong does it need to be? How fast do I need it? What shape will print without sagging?

Designers and engineers ask those questions all day, and every one of them learned that a printer can't lay plastic on thin air.

Printing is only half of it. The object has to be designed first. Free 3D design tools like Tinkercad run in a web browser, and a keychain is a fine first design.

> **Where this goes:** Product design and engineering. Some schools and public libraries have a 3D printer or a maker space you can ask about.`,
          },
          reflect: {
            title: "Your first print",
            prompt: "What's the first thing you'd design and print? Who would use it, and what would it have to do well?",
          },
        }),
        {
          key: "maker-challenge",
          kind: "interactive",
          title: "Chapter challenge: reach the light",
          body: "Write the robot's rules and get it to the light without touching a wall, before time runs out. Clear it for 100 XP, and finish in under 90 seconds for 50 more.",
          scene: "robot",
          config: { challenge: true },
        },
        {
          key: "maker-mission",
          kind: "action",
          title: "Show what you made",
          body: "Share what you built. Tonight, do the first two with a parent, guardian or family member: about fifteen minutes together. Save the rest for later in the week. You don't need to buy a single part. No one home to do it with? A friend works too.",
          checklist: [
            "Show someone at home the program you built. Let them play it, ask them for one change, and make it together.",
            "Pick one gadget at home, like a microwave, a remote or a game controller, and write down its loop: what does it sense, what does it decide, what does it do?",
            "Write exact steps for one thing you do every day. Have someone follow them word for word, then fix the step where it goes wrong.",
            "Write the rules for a robot that could do one chore you can't stand. Then find one thing your rules would get wrong.",
            "Find out whether your school or local library has a 3D printer, a maker space or a robotics team, and what it takes to join.",
          ],
          proofPrompt: "What change did the person at home ask for, and did you get it working?",
          together: true,
        },
        { key: "maker-sponsor", kind: "sponsor", slot: 4 },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "file",
      title: "Your Future File",
      summary: "What you want to build next, and the path to get there at your age.",
      coverImageUrl: "/images/programs/try-tournament.jpg",
      finished: true,
      objectives: [
        {
          key: "file.1",
          text: "Turn a goal into a specific plan: what you'll build, who it's for, which free tool you'll use and when you'll start.",
          standards: ["iste:1.1", "cacte:3.0"],
        },
        {
          key: "file.2",
          text: "Match what you enjoyed in this course to a tech career path and a first step you can take at your age.",
          standards: ["csta:HS-SOC-CE", "cacte:3.0"],
        },
      ],
      // Reading and two reflections (about 20 minutes) plus the 20-question last sitting (about 25).
      contactMinutes: 45,
      ledMinutes: 60,
      guide: {
        materials: [
          "Projector",
          "Devices for the post-test and final (or printed copies)",
          "Five signs for the path stations: machine, signal, vault, mind, maker",
          "Printed worksheet",
          "Optional: printed certificates to hand out",
        ],
        plan60: [
          {
            minutes: 5,
            label: "Look back",
            stepKeys: ["file-open"],
            how: "Put the finished machine on screen. Each teen names, out loud or on a sticky note, the lab they'd show a friend.",
          },
          {
            minutes: 10,
            label: "Path stations",
            stepKeys: ["file-paths", "file-routes"],
            how: "Five signs around the room. Everyone walks to the chapter where time went fastest, and each group reads its path and first step aloud. Then point the 16-and-up teens to the pay and routes page; read the 'what varies' line to the room.",
          },
          {
            minutes: 10,
            label: "Future File and plan",
            stepKeys: ["file-fit", "file-next", "file-mission"],
            how: "Read the 'Learn to code' versus 'a game my little brother can play' example, then quiet writing. Pairs swap one-sentence plans and check: what, for whom, which tool, when.",
          },
          {
            minutes: 5,
            label: "Hands-on check",
            how: "While others write, call teens up one at a time for the hands-on check. Finish anyone you miss during the final.",
          },
          {
            minutes: 25,
            label: "The last sitting",
            how: "Everyone takes the last sitting: 20 questions, the post-test and the final in one. Remind them the first part is the 'after' photo for the baseline run on day one, and that they can retake it.",
          },
          {
            minutes: 5,
            label: "Close",
            stepKeys: ["file-close"],
            how: "Read 'What you can do now' out loud and hand out certificates if you have them.",
          },
        ],
        plan90: [
          {
            minutes: 5,
            label: "Look back",
            stepKeys: ["file-open"],
            how: "Finished machine on screen. Each teen names the lab they'd show a friend and why.",
          },
          {
            minutes: 10,
            label: "Path stations",
            stepKeys: ["file-paths"],
            how: "Five signs around the room; everyone goes to the chapter where time flew. Each group reads its path and first step aloud.",
          },
          {
            minutes: 10,
            label: "Pay and routes, 16 and up",
            stepKeys: ["file-routes"],
            how: "Read it together. Ask: what's a median, and why is first-year pay often lower? Which route could you start at school this year? Under-16s pick the route they'd want later.",
          },
          {
            minutes: 15,
            label: "Hands-on check and tool tryout",
            stepKeys: ["file-paths"],
            how: "Stations open their free tools with no accounts (MakeCode Arcade for the maker, Teachable Machine for the mind). While they build, call teens up one at a time for the hands-on check.",
          },
          {
            minutes: 15,
            label: "Future File and plan",
            stepKeys: ["file-fit", "file-next", "file-mission"],
            how: "Quiet writing, after the 'Learn to code' example. Pairs swap one-sentence plans and check: what, for whom, which tool, when. Offer to read anyone's plan privately.",
          },
          {
            minutes: 30,
            label: "The last sitting",
            how: "Everyone takes the last sitting: 20 questions, the post-test and the final in one. Early finishers help set up the celebration.",
          },
          {
            minutes: 5,
            label: "Celebrate",
            stepKeys: ["file-close"],
            how: "Read 'What you can do now', hand out certificates, and let the room cheer every finished machine.",
          },
        ],
        talkingPoints: [
          "Notice where time flew in this course. That's the best clue you have about what to do next.",
          "A goal says where you want to go. A plan says what you'll do this week.",
          "There's a next step at every age. Under 16: free tools, school classes, clubs. 16 and up: Future Tech Lab too.",
          "You don't need money to start. You need a plan and ten minutes tonight.",
        ],
        discussion: [
          "Which lab or challenge made you lose track of time?",
          "What's one thing you can explain now that you couldn't at the start?",
          "What would get in the way of your plan, and how would you get around it?",
          "Who could you tell about your plan so it's harder to drop?",
        ],
        debriefs: [
          {
            stepKey: "file-mission",
            ask: ["Read me your plan in one sentence.", "What's the first ten minutes going to look like?"],
            lookFor: "The sentence names what they'll build, who it's for, which free tool and when, and the first ten minutes is a real action (open MakeCode Arcade and draw the character), not 'start learning'.",
          },
          {
            stepKey: "file-routes",
            ask: ["What does a median tell you, and what doesn't it?", "Which route could you start while you're still in school?"],
            lookFor: "Half earn more and half less, and first-year pay is often lower and varies by place. They name a route they can start now (a CTE class, a club, a community college class if their school allows it) rather than only a job title.",
          },
        ],
        sensitive: [
          CARE.private,
          CARE.disclosure,
          CARE.noData,
          CARE.devices,
          CARE.family,
          "Plans can bump into money, family responsibilities or school trouble. Keep every step free and doable, and follow up privately if a teen seems worried.",
          "Never ask teens to write contact details in their plan. If they want to sign up for Future Tech Lab, that goes through a parent or guardian.",
        ],
        followUp:
          "If the group meets again, open by asking who started their plan and what got in the way. Offer the Future Tech Lab page to anyone 16 or older, and to their parent or guardian.",
        worksheet: {
          title: "Your Future File",
          intro: "No screen needed. This is yours. Nobody grades it.",
          prompts: [
            { kind: "write", text: "Which lab or challenge made you lose track of time? What pulled you in?", lines: 3, answer: "Personal, no wrong answer. Look for a named lab or challenge and a real reason it pulled them in. That reason points to a path." },
            {
              kind: "match",
              text: "Match each chapter to the path it leads to.",
              items: ["The machine: hardware and IT support", "The signal: networking", "The vault: cybersecurity and cloud", "The mind: AI and data", "The maker: software, robotics and design"],
              answer: "Already paired: machine → hardware and IT support; signal → networking; vault → cybersecurity and cloud; mind → AI and data; maker → software, robotics and design. Ask which path matches the lab they named above.",
            },
            { kind: "write", text: "Your plan in one sentence: what you'll build, who it's for, which free tool, and when you'll start.", lines: 3, answer: "Personal, no wrong answer. Look for all four parts: what they'll build, who it's for, which free tool, and a real day they'll start." },
            {
              kind: "check",
              text: "Check the steps you'll take this month.",
              items: ["Open a free tool and build for 20 minutes", "Ask a teacher or counselor about tech classes and clubs", "Go to a free Future Tech Session with an adult", "Look at Future Tech Lab (16 and up) with a parent or guardian", "Tell one person my plan"],
              answer: "Personal, no wrong answer. Any box is a good step; look for at least one with a real day attached. Future Tech Lab is 16 and up, but anyone can look at it with a parent or guardian.",
            },
            { kind: "draw", text: "Draw your finished machine with all seven parts. Circle the one you're proudest of.", answer: "Look for the full machine: power core, chassis and processor, signal dish, vault, AI mind, maker arm and launch thrusters, with one part circled." },
          ],
        },
      },
      items: [
        {
          key: "file-open",
          kind: "segment",
          role: "open",
          title: "What you want to build next",
          body: `In the labs, you took a laptop apart, built a streaming setup, traced a broken network, sent a signal through space and ran a data center shift. You taught a machine, sorted a table, wired a robot and printed something layer by layer.

On real devices, you read your own specs, found your IP address and wrote a real program.

Some of it you'll forget. Some of it you didn't want to stop doing. Pay attention to that. It's the best clue you have about what to do next.

Look back at the wish you wrote in chapter 1, too. You know a lot more now about what it would take to build. Before the final, put down what you want next. It goes in your Future File, and nobody grades it.`,
        },
        {
          key: "file-paths",
          kind: "segment",
          role: "open",
          title: "Where each chapter leads",
          body: `Where did time go fastest? Here's where each chapter leads, with a first step that works at any age:

- **The machine:** hardware and IT support. Help someone at home fix a device, or ask about your school's IT or computer repair class.
- **The signal:** networking. Map your home network, then ask your computer teacher how the school's network runs.
- **The vault:** cybersecurity and cloud. Look for a cyber club or competition team at school.
- **The mind:** AI and data. Train a model in [Teachable Machine](https://teachablemachine.withgoogle.com), or sort a real list in a free spreadsheet.
- **The maker:** software, robotics and design. Build a game in [Scratch](https://scratch.mit.edu) or [MakeCode Arcade](https://arcade.makecode.com), or a design in [Tinkercad](https://www.tinkercad.com). Join a robotics team if your school has one.

**At any age**, Forever Forward's free [Future Tech Sessions](/programs/future-tech-sessions) are 90-minute hands-on sessions around Los Angeles. Bring an adult.

**At 16 and up**, [Future Tech Lab](/programs/future-tech-lab) puts this whole course in your hands: tear down a PC, build robots, direct AI, print your designs, track satellites, go inside a real tech company and run a gaming tournament on rigs you set up.

It's eight weeks, after school and on Saturdays, and free for the teens in it: we open enrollment when a class is funded, so it isn't always running. Everything else on this page is there any week.`,
        },
        {
          key: "file-routes",
          kind: "segment",
          role: "open",
          title: "16 to 18: what it pays and how people get in",
          body: `If you're 16 or older, it's fair to ask what tech work pays and how people get in. Here are real numbers, and what they don't tell you.

**Pay.** These are national medians: half the people in the job earn more, half earn less. First-year pay is often lower, and pay changes a lot by city and employer.

- **Help desk** (computer user support specialists): $61,860 a year (US Bureau of Labor Statistics, May 2025). Many employers ask for some college or a certification rather than a four-year degree.
- **Network technician** (computer network support specialists): $76,220 a year (US Bureau of Labor Statistics, May 2025). People usually get there after time in support work.
- **Systems and network administrator:** $99,130 a year (US Bureau of Labor Statistics, May 2025). The usual routes are a bachelor's degree, or moving up from support with experience and certifications.

The same source projects the number of computer support jobs to go down 3% from 2025 to 2035. Jobs still open up when people move on, but fewer new ones means the people who can handle hard problems, and keep learning, have the edge.

**Routes in:**

- **At school:** a CTE class in IT, networking or computer science, if your school has one. Ask your counselor whether any count for college credit.
- **Community college:** many offer short IT certificates, and some let high school students take classes early. What's offered, and what it costs, depends on the college.
- **Certifications:** CompTIA Tech+ covers the basics this course introduces, and it's a first step. Most help-desk job posts ask for CompTIA A+, and network roles often ask for Network+. Check CompTIA for the current price; students can often get a discount.
- **Apprenticeships:** some employers and programs train you on the job while paying you. Age and schooling rules differ, so check each one.
- **Future Tech Lab** at 16 and up, when a class is running.

**What varies:** pay by place and employer, which classes your school and local college offer, what they cost, and who each program takes. Treat this as a map, not a promise.`,
        },
        {
          key: "file-fit",
          kind: "reflection",
          title: "Where time flew",
          prompt: "Which chapter, lab or challenge made you lose track of time? What about it pulled you in?",
        },
        {
          key: "file-next",
          kind: "reflection",
          title: "Your next move",
          prompt: "What do you want to build, learn or try next? Be specific. \"Learn to code\" is a start. \"Make a game my little brother can play\" is a plan. Who is it for, which tool will you use, and when will you start?",
        },
        {
          key: "file-mission",
          kind: "action",
          title: "Make your first move",
          body: "One small step turns a plan into something real. Tonight, do the first two: about fifteen minutes. The rest are for later in the week, so do the ones that fit you. None of them cost anything.",
          checklist: [
            "Write your plan in one sentence: what you'll build, who it's for, which free tool you'll use and when you'll start.",
            "Open that tool and spend ten minutes on it. If it asks you to make an account, check with a parent or guardian first.",
            "Ask a teacher or counselor which computer science, CTE or tech classes and clubs your school offers next term.",
            "If you're 16 or older, or will be soon, look at one route with a parent or guardian: a CTE class, a community college class or Future Tech Lab.",
            "Find the next free Future Tech Session near you, or a club at school, and write down when it meets.",
            "Tell one person your plan. Saying it out loud makes it harder to drop.",
          ],
          proofPrompt: "Write your plan in one sentence: what you'll build, who it's for, which free tool, and when you'll start.",
        },
        {
          key: "file-close",
          kind: "segment",
          role: "return",
          title: "What you can do now",
          body: `Look at what you've practiced that you hadn't when you started:

- **Read your own device's specs** in Settings, and tell memory from storage.
- **Match gear to the right connection,** wired or wireless.
- **Trace a dark device** back to the broken link.
- **Tell download, upload and lag apart,** and fix lag without paying for a faster plan.
- **Find your IP address** and read a speed test.
- **Spot a fake message** by its sender, its link and what it asks for.
- **Get the rows you need** from a table with filter and sort.
- **Catch a chatbot** sounding sure and being wrong.
- **Build a small program** with a loop and an if, and fix a bug.
- **Write a robot's rules** and pick print settings, in a simulation.

Some of that was in a simulation and some on a real device. The real devices are where it sticks, so keep going. Nobody taught most adults this. Somebody taught you.

What you do with it is up to you. Start with the plan you just wrote.`,
        },
      ],
    },
  ],
};
