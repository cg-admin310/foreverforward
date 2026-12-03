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
// Outside tools named in the course were checked on 2026-11-30: free, run in
// a web browser, nothing to buy. Scratch (Scratch Foundation, a nonprofit),
// MakeCode Arcade (Microsoft, no sign-in needed), Tinkercad (Autodesk, needs
// an account), Teachable Machine (Google, no sign-in, trains on the device)
// and NASA's Spot the Station.
//
// Chapter and step keys are database ids: never rename or delete one.

import { TRY_FINAL, TRY_POSTTEST, TRY_PRETEST } from "./tests-tech-ready-youth";
import { loop, type SigCourse } from "./signature";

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
    "Take the technology you use every day apart, see where it's heading, and find out what you could build with it.",
  audience: "Teens 13-18",
  est_minutes: 430,
  stage_theme: "orbit",
  plan_title: "My Future File",
  cover_image_url: "/images/programs/try-satellite.jpg",
  game_mode: true,
  next_step_label: "Explore Future Tech Lab",
  next_step_url: "/programs/future-tech-lab",
  pretest: TRY_PRETEST,
  posttest: TRY_POSTTEST,
  final: TRY_FINAL,
  version: "2.0",
  changelog: [
    {
      version: "2.0",
      date: "2026-11-30",
      note:
        "Rewritten for ages 13 to 18. Points, levels and the machine are explained in chapter 1, and 13 to 15-year-olds get a real next step (free tools, school classes and clubs, Future Tech Lab at 16). New loops on data, honest AI use, AI and jobs, and how software gets made. Every chapter has objectives aligned to standards, a facilitator guide with 60 and 90-minute plans, and a printable worksheet. New pre-test, post-test and final.",
    },
  ],
  publicSyllabus: true,
  alignment: {
    credential: {
      name: "CompTIA Tech+",
      note: "Introduces all six Tech+ exam areas. It is not exam preparation on its own.",
    },
    frameworks: ["techplus", "cacte", "iste", "csta", "cluster"],
    logicModel: {
      inputs: [
        "The course: 7 chapters, about 7 hours self-paced, 7 sessions instructor-led",
        "A trained facilitator or mentor",
        "A partner: a school, youth organization or after-school program",
        "Guardian consent and youth safety settings",
      ],
      activities: [
        "Gamified chapters with 3D labs and timed challenges",
        "Missions at home: map your Wi-Fi, lock your accounts, test a chatbot",
        "Group discussion and a safe, moderated member wall",
        "Free tools to keep building after the course",
      ],
      outputs: ["Number enrolled, by class and age band", "Hours attended", "Number who completed", "Challenges completed"],
      outcomes: [
        "Skill gain on the course objectives, pre-test to post-test",
        "Passed the final exam; certificate issued",
        "My Future File: what they want to build next",
        "Joined a next step: Future Tech Lab (16+), a school CTE class or a coding club",
        "Took a technology class or built a project",
      ],
    },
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
      contactMinutes: 10,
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
        debriefs: [],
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
            { kind: "write", text: "Name one thing you wish existed. An app, a machine, a fix for something that bugs you.", lines: 3 },
            {
              kind: "match",
              text: "Match each technology to a problem it could help solve.",
              items: [
                "Satellite internet: a farm miles from any cable",
                "AI: sorting thousands of photos",
                "A robot: moving heavy shelves in a warehouse",
                "3D printing: a replacement knob for a broken dresser",
              ],
            },
            { kind: "draw", text: "Draw the machine you're building in this course. Label the power core you earn in this chapter." },
            {
              kind: "check",
              text: "Check every step you could take this month at your age.",
              items: ["Make a game in a free browser tool", "Ask my school about computer science or CTE classes", "Join a robotics team or coding club", "Go to a free Future Tech Session with an adult", "Future Tech Lab (16 and up)"],
            },
            { kind: "write", text: "Which chapter are you most curious about: the machine, the signal, the vault, the mind or the maker? Why?", lines: 3 },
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
          body: `This course keeps score. Here's exactly how.

- **XP (points).** Every step you finish earns XP: 10 for a short talk like this one, 20 for a journal entry, 25 for a lesson, 40 for a mission and 50 for finishing a chapter. A lab pays 20 when you finish its checklist, plus 5 for each item on it. Skip a lab and it pays nothing until you come back and finish it. You earn each one once, so repeating a step doesn't add more.
- **Levels.** XP moves you up seven levels: Starter, Tinkerer, Builder, Maker, Engineer, Architect and Future builder. XP doesn't buy anything. It shows how far you've come.
- **Your machine.** Each chapter adds a part to a machine you're building: a power core here, then a chassis and processor, a signal dish, a vault, an AI mind, a maker arm and launch thrusters.
- **Challenges.** Five chapters end with a timed challenge. Clear it for 100 XP. If your first clear is under 90 seconds, that's 50 more. A wrong move adds 10 seconds, a hint costs the bonus, and at three minutes the round is over. Every round is a new puzzle, so you can always go again.
- **The leaderboard.** In a class, you'll see a board with first names and last initials only. Nothing else about you shows, and your class leader can turn it off.

Finish this chapter and your power core switches on.

First, a baseline run: a few questions to mark where you're starting. It isn't graded, and most people miss more than half.`,
        },
        {
          key: "future-open",
          kind: "segment",
          role: "open",
          title: "Somebody is going to build it",
          body: `Ten years from now, you'll use things that don't exist yet. An app nobody has written. A machine nobody has designed. Internet reaching places that can't get it today.

People are building that future right now. Engineers are launching satellites so a farm miles from town can make a video call. Teams are training AI on millions of examples. Designers print a part in the morning and test it by lunch.

Most of them started where you are: using technology all day without knowing how it worked. Using something and understanding it are different. Understanding is what lets you fix it, change it and, one day, build the next one.

That's what this course is for. Seven chapters: this one, then the machine, the signal, the vault, the mind and the maker. The last one is your plan.

You've marked your starting line with the baseline run. At the end, you'll see how far you've come.`,
        },
        {
          key: "future-path",
          kind: "segment",
          role: "open",
          title: "A path at every age",
          body: `Some programs in this course have age limits. Here's the honest version, so nobody is left waiting.

**At 13, 14 or 15**, you can start building this week. These are free and run in a web browser:

- [Scratch](https://scratch.mit.edu) or [MakeCode Arcade](https://arcade.makecode.com) to make a game.
- [Tinkercad](https://www.tinkercad.com) to design 3D objects and wire circuits that can't break.
- [Teachable Machine](https://teachablemachine.withgoogle.com) to train a small AI on your own examples.

At school, ask about computer science classes, CTE (career technical education) classes, a robotics team or a coding club. The gear and the teacher are already there.

**At any age**, Forever Forward's free [Future Tech Sessions](/programs/future-tech-sessions) are 90-minute hands-on sessions at community sites around Los Angeles. Come with an adult.

**At 16 and up**, [Future Tech Lab](/programs/future-tech-lab) is eight weeks of robots, AI, 3D printing and satellites, after school and on Saturdays.

> [!CAREFUL]
> Some tools ask you to make an account to save your work. Check with a parent or guardian first, and don't use your full name as a username.

Chapter 7 turns all of this into one plan. Yours.`,
        },
        {
          key: "future-reflect",
          kind: "reflection",
          title: "Start with what you want",
          prompt: "Name something you wish existed. An app, a machine, a fix for something that bugs you every day. Don't worry about how. Just what.",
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
      contactMinutes: 70,
      ledMinutes: 90,
      guide: {
        materials: [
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
            minutes: 10,
            label: "Read the box",
            stepKeys: ["computer-lesson", "computer-back"],
            how: "Go through the spec-sheet list in the return together, then check the board: whose guess was right?",
          },
          {
            minutes: 10,
            label: "Hardware or software?",
            stepKeys: ["hwsw-open", "hwsw-back"],
            how: "Collect real problems from the room (frozen app, drifting controller, cracked screen) and sort them into two columns on the board. The lesson can be done at home.",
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
            how: "Read the mission out loud and point out the school-laptop rule: look, don't change settings.",
          },
        ],
        plan90: [
          {
            minutes: 10,
            label: "Guess the price gap",
            stepKeys: ["computer-open"],
            how: "Two listings on screen. Pairs guess what the extra money buys; write every guess on the board.",
          },
          {
            minutes: 15,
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
            minutes: 10,
            label: "Journal and mission",
            stepKeys: ["computer-reflect", "hwsw-reflect", "setup-reflect", "machine-mission"],
            how: "Quiet writing time for any one of the three journal prompts, then read the mission out loud.",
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
            },
            { kind: "write", text: "A laptop says 8 GB and 256 GB. Which number is memory and which is storage? How can you tell?", lines: 3 },
            {
              kind: "check",
              text: "Check the problems that are usually software (free to fix).",
              items: ["An app freezes", "A cracked screen", "A phone acts strange after an update", "A controller drifts", "A game crashes in one level"],
            },
            { kind: "write", text: "Your phone says 'Storage full.' What actually fixes it, and what won't?", lines: 3 },
            { kind: "draw", text: "Draw a streaming setup. Draw a solid line for each cable and a dashed line for each wireless link." },
            { kind: "write", text: "Why does a mic stay wired while a controller can go Bluetooth?", lines: 3 },
          ],
        },
      },
      items: [
        ...loop("computer", {
          open: {
            title: "What you're really paying for",
            body: `At some point you'll buy a device with your own money, or talk someone into buying one. A phone, a laptop for school, maybe a console or a gaming PC.

That's when the numbers start. 8 GB. 256 GB. Six cores. One laptop is $400 and the one next to it is $900, and they look the same. The people selling them are counting on you not knowing the difference.

Most of that difference comes down to three parts. Every computer has them, including the phone in your pocket and the console under your TV. Once you know which is which, you can tell what you're paying for, spot an overpriced deal and figure out why a device feels slow.

It's also step one if you ever want to build your own PC. So let's open one up.`,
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
            body: `You just found the three parts that matter most. The processor does the thinking. Memory holds whatever you have open right now. Storage keeps your stuff when the power's off.

Now a spec sheet makes sense:

- **"8 GB" on a laptop** is usually memory. More of it means more tabs, apps and games open at once without stalling.
- **"256 GB"** is storage. That's how many games, videos and photos fit.
- **"Storage full" on your phone** has nothing to do with memory. Clearing out old videos fixes it. A faster processor won't.
- **A game that takes forever to load** often points to storage. An SSD loads much faster than an old spinning drive.

That's why this chapter adds a chassis and processor to your machine: a body, and something to do the thinking.

> **Where this goes:** Computer hardware and repair. Ask whether your school has a computer repair or IT class. At 16 and up, Forever Forward's Future Tech Lab has you tear down a PC and rebuild it with your own hands.`,
          },
          reflect: {
            title: "Your upgrade",
            prompt: "Think about the device you use most. Which of the three parts would you upgrade first, and what would it change for you?",
          },
        }),
        ...loop("hwsw", {
          open: {
            title: "The machine and what runs on it",
            body: `Think about a game you like. There's the stuff you can hold: the console, the controller, the screen. And there's the game itself, which isn't a physical thing at all. It's instructions somebody wrote.

The same console can run a racing game, a horror game or a music app. Nothing about the machine changed. The instructions did. When a game drops a patch overnight and a glitch disappears, nobody came to your house and touched your console. Somebody changed the instructions.

That split matters for two reasons. First, it tells you what kind of problem you're looking at when something breaks, and whether it costs anything to fix.

Second, it's where your opportunity is. You can't build a phone factory in your bedroom. You can make a website, a simple game or an app with free tools, sometimes right in a browser.

Here's how the two halves fit together, and why your phone keeps asking to update.`,
          },
          lesson: "hardware-and-software",
          back: {
            title: "Hardware or software?",
            body: `One question solves a lot of tech problems before you ask anyone for help: is this hardware or software?

- **An app freezes, or your phone acts strange after a change?** Software. Restart it, update it or reinstall the app. It costs nothing.
- **Your controller drifts or your screen is cracked?** Usually hardware. Something physical needs a repair or a replacement.
- **Not sure?** Try the same hardware in a different app. If it works there, the problem is software.
- **Your school laptop wants to restart for an update?** Let it. Updates close the holes people use to break in.

Every app, game, beat maker and video editor you've used is software, and people wrote every one of them. They learned it one piece at a time, the same way you're learning now.

> **Where this goes:** Software and game development. You can start at any age: [Scratch](https://scratch.mit.edu) and [MakeCode Arcade](https://arcade.makecode.com) are free, run in a browser, and let you make a game this week. Chapter 6 shows how software gets made.`,
          },
          reflect: {
            title: "Rewrite the rules",
            prompt: "Think of an app or game you use every day. If you could rewrite one thing about how it works, what would you change?",
          },
        }),
        ...loop("setup", {
          open: {
            title: "Your setup",
            body: `Everybody ends up with a setup, even if they don't call it that. The earbuds you won't leave home without. A controller. Maybe a second screen, a mic, or a keyboard you picked because of how it sounds.

It's also where things go wrong at the worst times. The earbuds won't connect right before practice. The printer does nothing the night a paper is due. The monitor says "no signal."

All of those come down to one idea: every device needs the right kind of connection. Some plug into a port. Some connect without a wire, over Bluetooth, once they're paired.

Your internet can arrive two ways too: through the air over Wi-Fi, or over a network cable straight to the router. The cable is steadier, which matters when you're live. Chapter 3 shows why.

Let's build one. Not a generic desk: a setup you could actually go live from.`,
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
            body: `Look at what you just decided. The mic stayed wired, because a mic that drops out ruins a stream. The internet went on a cable, because Wi-Fi hiccups show up as freezes. The controller went Bluetooth, because it can handle a tiny delay and you needed the port.

That's the rule of thumb streamers live by: the mic stays wired, the controller goes Bluetooth, and the internet goes on a cable when you're live.

People who run esports events and studios think the same way. When gear stops working, they check the power, then the connection, then restart or pair again, before calling anything broken.

> **Where this goes:** IT support. Every school, office and studio needs people who can walk up to gear and get it working. At 16 and up, Future Tech Lab ends with a gaming tournament where you configure the rigs and run the network.`,
          },
          reflect: {
            title: "Your dream setup",
            prompt: "Describe the setup you'd build if money didn't matter. What would you plug into what, and what would you make wireless? Why?",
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
          title: "Know your machine",
          body: "Before the next chapter, get to know the devices you already have. About twenty minutes, and you don't have to change anything to do it. If the device belongs to someone else in your house, ask first.",
          checklist: [
            "Find how much storage your phone or laptop has and how much is left. If the settings also show memory (RAM), note that too.",
            "Look up which operating system it runs and whether an update is waiting. On a school laptop, look but don't change any settings.",
            "Find the three biggest things taking up your storage. Decide whether each one belongs on the device, in the cloud or in the trash.",
            "The next time something freezes or acts up, call it first: hardware or software? Try a restart before anything else.",
            "Explain the difference between memory and storage to someone at home, in your own words.",
          ],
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
      contactMinutes: 95,
      ledMinutes: 90,
      guide: {
        materials: [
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
            how: "Map on the projector. The room shouts out what each box does before anyone taps it. Then cut a link and ask what goes dark.",
          },
          {
            minutes: 10,
            label: "Speed lab",
            stepKeys: ["speed-see", "speed-back"],
            how: "Ask who's had a stream freeze or a match lag. Pairs recreate it in the lab and find the fix.",
          },
          {
            minutes: 10,
            label: "Follow a request",
            stepKeys: ["finds-see", "finds-back"],
            how: "Run the café part on the projector. Ask: what can the stranger see, and what can't they?",
          },
          {
            minutes: 10,
            label: "Space",
            stepKeys: ["space-see", "space-back"],
            how: "Send both signals. Then the stopwatch demo: someone says 'go', and you answer after half a second. That's high orbit on every reply.",
          },
          {
            minutes: 10,
            label: "Outage challenge",
            stepKeys: ["signal-challenge"],
            how: "Race in pairs. The winning pair explains how they traced it.",
          },
          {
            minutes: 10,
            label: "Close",
            stepKeys: ["signal-mission"],
            how: "Read the mission and stress the router rule: suggest a password change, don't make one. The lessons can be done at home.",
          },
        ],
        plan90: [
          {
            minutes: 10,
            label: "Network map",
            stepKeys: ["home-open", "home-see"],
            how: "Map on the projector. The room shouts out what each box does, then pairs cut links and predict what goes dark.",
          },
          {
            minutes: 10,
            label: "Trace it back",
            stepKeys: ["home-lesson", "home-back"],
            how: "Lesson, then the technician rule on the board: start at what's broken, trace toward the internet.",
          },
          {
            minutes: 15,
            label: "Speed lab",
            stepKeys: ["speed-open", "speed-see", "speed-lesson", "speed-back"],
            how: "Who's had a stream freeze? Pairs recreate it, name which slow it is and fix it. Do the divide-by-eight math on the board with a real game size.",
          },
          {
            minutes: 15,
            label: "Follow a request",
            stepKeys: ["finds-open", "finds-see", "finds-lesson", "finds-back"],
            how: "After the lab, role-play the café: one teen is the fake hotspot, one is the real one, the room decides how to tell them apart.",
          },
          {
            minutes: 15,
            label: "Space",
            stepKeys: ["space-open", "space-see", "space-lesson", "space-back"],
            how: "Send both signals, then the stopwatch half-second demo. Ask where low orbit would help most near where they live.",
          },
          {
            minutes: 10,
            label: "Outage challenge",
            stepKeys: ["signal-challenge"],
            how: "Race in pairs, then a second round to beat 90 seconds.",
          },
          {
            minutes: 15,
            label: "Journal and mission",
            stepKeys: ["home-reflect", "speed-reflect", "finds-reflect", "space-reflect", "signal-mission"],
            how: "Each teen picks one journal prompt. Read the mission and the router rule out loud.",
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
            { kind: "draw", text: "Draw the path from the internet to your phone: street, modem, router, Wi-Fi or cable, device. Label each box." },
            { kind: "write", text: "Every device lost internet except the ones on mobile data. The router's lights are off. What do you check first?", lines: 3 },
            {
              kind: "match",
              text: "Match each problem to the kind of slow.",
              items: ["A 100 GB game takes all night: download", "Your stream freezes while someone else posts a video: upload", "Your match lags during a big download: lag (delay)"],
            },
            { kind: "write", text: "Why does a game on high orbit satellite internet feel delayed, even when movies stream fine?", lines: 3 },
            {
              kind: "check",
              text: "You're on free café Wi-Fi. Check the safe moves.",
              items: ["Ask staff for the real network name", "Join the network with the strongest signal", "Type the site address yourself", "Trust any site with a padlock to be the real one"],
            },
            { kind: "write", text: "What does a VPN hide, and from whom? Who can still see where you go?", lines: 3 },
          ],
        },
      },
      items: [
        ...loop("home", {
          open: {
            title: "Everything, everywhere, connected",
            body: `There are more devices online than there are people on Earth. Phones, consoles, doorbells, traffic lights, the card reader at the corner store. Every one of them needs a path to the internet.

You use that path all day. Every video you scroll past, every match you queue for, every message, every song. Most people treat it like weather: it works or it doesn't, and nobody knows why.

It isn't weather. It's a handful of boxes, some cables and some radio waves, following rules you can learn in an afternoon. The people who know those rules build the networks for schools, hospitals, stadiums and whole cities.

Start with the one in your house.`,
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
            body: `Here's what you just worked out. The modem brings the internet in, the router shares it, and every device needs a path back to both. Break one link and everything behind it goes dark, even when the devices themselves are fine.

It also explains your setup from last chapter. A cable to the router doesn't fight walls and distance the way Wi-Fi does, so it stays steady.

That's how network technicians think. They don't guess. They start at what's broken and trace it back toward the internet, one link at a time. Every school, store and hospital needs people who can do that.

> **Where this goes:** Network technician. Start with this chapter's mission at home. At 16 and up, Future Tech Lab covers networking fundamentals hands-on, then has you run the network for a gaming tournament.`,
          },
          reflect: {
            title: "Your network",
            prompt: "Think of the worst Wi-Fi spot you deal with. Using what you just learned, what's your best guess for why?",
          },
        }),
        ...loop("speed", {
          open: {
            title: "Why it lags",
            body: `You've felt it. The game is at 4% and the download says three more hours. Your stream freezes right when it gets good. Your video sits on "posting" forever. Your match lags at the worst moment. Same Wi-Fi as always, so what changed?

Most people say "the internet's slow" and leave it there. But slow is three different problems, with three different fixes: download, upload and lag. Once you can tell them apart, you'll know exactly what's happening.

The same three numbers decide whether a game server holds up on launch night, or a video app survives millions of people posting at once. Let's run some tests.`,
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
            body: `Download, upload, lag. You can tell them apart now, and that changes what you do:

- **The game is taking forever?** That's download. Start it before bed.
- **Your stream freezes when you post?** That's upload, and you're splitting it. Post after you're done.
- **Your match lags while someone downloads?** That's delay from a full line. A faster plan won't fix it. Pause the download.

Streamers think about this before they ever go live. So do the engineers who build the networks behind games and video apps: they work out what everything needs and design it so nothing gets squeezed.

> **Where this goes:** Network engineering. Engineers plan networks so a stream, a call and a download can share one line. At 16 and up, Future Tech Lab's capstone tournament runs on a network you set up, so you see it under real load.`,
          },
          reflect: {
            title: "Which slow was it?",
            prompt: "Think about the last time your internet felt slow. Was it download, upload or lag? What would you do differently now?",
          },
        }),
        ...loop("finds", {
          open: {
            title: "How it finds you",
            body: `When you send a message, it lands on one phone out of billions. Not your friend's sister's. Not someone with a similar name in another state. That one.

When you open a video app, the clip comes from a server you'll never see, maybe hundreds of miles away, and finds its way back to your phone in a blink.

How? And while it's traveling, who else can see it? On school Wi-Fi, at a café, at the airport, the honest answer is: more people than you'd think.

More of your life is online than anyone's before you. That gives you more reason than anyone to know how it moves. Let's follow one request from your phone to a website and back.`,
          },
          see: {
            title: "Follow a request",
            body: "Look up an address, send the request, and watch the packets take different roads. Then move to a café's Wi-Fi and see who's watching.",
            scene: "message-journey",
          },
          lesson: "addresses-and-tunnels",
          back: {
            title: "Your traffic, your call",
            body: `You just saw what's usually invisible: an address lookup, numbered packets, and a stranger on shared Wi-Fi watching where you're headed.

Here's what protects you, in order. Most sites and apps already scramble what you send. That's the padlock or "https" in the address. So people on the same Wi-Fi mostly can't read your password or messages, though the network can still see which sites you visit.

The bigger dangers are a fake hotspot with a name that looks right and a fake site that looks like the real one. The padlock means the connection is private, not that the site is real.

So ask someone who works there for the real Wi-Fi name, and open the real app or type the address yourself.

A VPN is one more layer on top. It hides where you're headed from the network you're on, but whoever runs the VPN can still see it, and it won't stop you from using a fake site.

> **Where this goes:** Cybersecurity. Security teams decide what gets through, what stays private and what gets blocked. Ask whether your school has a cyber club or a computer science class.`,
          },
          reflect: {
            title: "Café rules",
            prompt: "You're on free café Wi-Fi with an hour to kill. What will you do on it, and what will you wait to do at home? Why?",
          },
        }),
        ...loop("space", {
          open: {
            title: "The internet goes to space",
            body: `Not everywhere has cables. Ships at sea, farms miles from town, a school at the end of a long rural road, neighborhoods rebuilding after a storm. Running a cable to each one can cost more than anyone will pay, so for a long time those places were cut off.

Now the internet is going up instead of down. A dish on the roof sends your data by radio to a satellite. The satellite passes it down to a ground station, a big dish that connects to the rest of the internet.

Companies are launching thousands of small satellites into low orbit, about 550 km up, close enough to make a video call feel normal.

Other satellites sit in a much higher orbit, about 35,786 km up. That's a different orbit with a different job: TV, weather and covering huge areas at once. For internet, you can feel the delay.

This part of the network is still being built. Let's send a signal through it.`,
          },
          see: {
            title: "Send a signal through space",
            body: "Three customers need internet from space: a farm family who video-call, a ship in the middle of the ocean, and a TV channel. Pick an orbit for each, connect them, and see what works.",
            scene: "orbit",
          },
          lesson: "satellites-space-internet",
          back: {
            title: "The sky is part of the network now",
            body: `You just matched three customers to the right orbit. The farm's call needed low orbit: through high orbit, every reply comes back about half a second late, and people end up talking over each other. The ship needed low orbit satellites passing the signal to each other by laser, because no ground station was in reach. The TV channel needed one high satellite that stays put over a third of the Earth.

You also saw why low orbit needs so many satellites. Each one circles Earth in about 95 minutes and is overhead for only a few of them, so a ring of satellites hands your connection from one to the next. Too few, and the call drops.

Internet from space still costs more than cable in most places. But it reaches places cables never will, and every satellite needs people to design it, launch it, track it and keep it talking to the ground.

> **Where this goes:** Space and satellite tech. Try this now: [NASA's Spot the Station](https://www.nasa.gov/spot-the-station/) tells you when the space station passes over your city. At 16 and up, Future Tech Lab has you track live satellites in low Earth orbit.`,
          },
          reflect: {
            title: "Your satellite",
            prompt: "If you could put one satellite in orbit, what would you have it do, and who would it help?",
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
          title: "Map your home network",
          body: "Before the next chapter, look at the real thing. About fifteen minutes. You're only looking, not changing anything.",
          checklist: [
            "Find the modem and router where you live. Are they one box or two?",
            "Figure out which devices are on Wi-Fi and which are plugged in with a cable.",
            "Find the spot with the worst signal and test your guess about why.",
            "Explain the path to someone at home: internet, modem, router, device.",
            "Ask whoever runs the Wi-Fi whether the password is still the one on the sticker. If it is, suggest changing it together. Don't change router settings yourself.",
          ],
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
      contactMinutes: 70,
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
            how: "Journal time, then walk through where the two-step sign-in setting usually lives, on screen, without anyone opening a real account in session.",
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
        followUp:
          "Open next session by asking who turned on two-step sign-in (no details needed, just hands). Then: 'Your feed already knows a lot about you. How did it learn?'",
        worksheet: {
          title: "The vault",
          intro: "No screen needed. Don't write any real passwords or account names on this page.",
          prompts: [
            { kind: "write", text: "In your own words, what is 'the cloud' really?", lines: 2 },
            { kind: "write", text: "Name one thing you made that only lives in one app. Where could you keep a second copy?", lines: 3 },
            {
              kind: "match",
              text: "Match each data center problem to what handles it.",
              items: ["Power cut: batteries, then generators", "Heat from servers: cooling, all day and night", "A fire in one building: a backup copy in another data center"],
            },
            {
              kind: "check",
              text: "Check the signs a message might be phishing.",
              items: ["It says you must act in the next hour", "It has a link you didn't expect", "It asks for a code or money", "It comes from an app you opened yourself"],
            },
            { kind: "write", text: "A friend's account asks for the code you just got. What do you do?", lines: 3 },
            { kind: "draw", text: "Draw your vault: one lock for each habit that protects your accounts. Label them." },
          ],
        },
      },
      items: [
        ...loop("datacenter", {
          open: {
            title: "The building behind the app",
            body: `Every time you stream a show, post a video or load into a match, a building somewhere does the work. You'll probably never see it.

These buildings are called data centers. Some cover more ground than several football fields, packed with rows of computers that never turn off. They hum. They get hot. They pull a huge amount of electricity, and some use a lot of water to stay cool.

Lots of new ones are being built, partly because AI needs so much computing power. That makes them a big deal for the towns they land in: new jobs, new demand on the power grid, and real questions about energy and water that people are arguing about right now.

You live on what these buildings do every day, and this chapter is about protecting what's yours. So start with where your stuff actually goes. Follow one of your photos in.`,
          },
          see: {
            title: "Walk into the cloud",
            body: "Follow one of your photos into a data center, then run the floor for a shift: a power cut, a cooling failure and a dead drive. Keep the servers up.",
            scene: "data-center",
          },
          lesson: "data-centers",
          back: {
            title: "Somebody keeps the lights on",
            body: `Now you've done what most people never see. Your photo landed on a server in a rack, in a row of racks, in a building designed never to go dark. Then you kept it that way.

The power cut out, and the batteries took over instantly, but only for minutes, so you got the generator carrying the load. Servers make heat, so when a cooling unit quit you had minutes to act. A drive failed, and your photo was fine anyway, because it's copied to a second building far away.

None of that happens by itself. People swap failed drives, run cables, watch temperatures and plan for the day something breaks. When a big app goes down and everyone notices, there's a team somewhere racing to bring it back.

It's also a field where your generation's questions matter: how to run all of this on cleaner energy, with less water, in a way that's fair to the neighborhoods around it.

> **Where this goes:** Data center technician. Hands-on work with servers, cables and power, built on the last two chapters. At any age, Forever Forward's free Future Tech Sessions include one on where data lives.`,
          },
          reflect: {
            title: "Your town, your questions",
            prompt: "If a company wanted to build a data center near where you live, what would you want to ask them first?",
          },
        }),
        ...loop("cloud", {
          open: {
            title: "Where your stuff really is",
            body: `Quick question: where are your photos right now?

"On my phone" is half true. Odds are they're also somewhere else, along with your messages, your playlists, your game saves and that essay for school.

If your phone got run over tomorrow, a lot of it would come right back on a new one. Some of it wouldn't. Do you know which?

This matters more once you start making things. Your art, your videos, your writing, your music: those are yours. Where they're kept, and who controls them, decides whether they last.

You've seen the building. Now the part that decides whether your stuff lasts: what "the cloud" actually does with it, and what it doesn't.`,
          },
          lesson: "what-the-cloud-is",
          back: {
            title: "Know where your work lives",
            body: `So the cloud isn't a cloud. It's somebody else's computers, and your stuff sits on them until you ask for it back. That's why a new phone can pull down your old photos, and why you can start an essay on a school laptop and finish it on your phone.

Two things follow from that, and most people learn them the hard way:

- **Check what's actually backed up.** Photos often are, if backup is turned on. Drafts inside an app, or a project saved on one laptop, might not be.
- **Keep your own copy of what you make.** If a video, a beat or a drawing only lives inside one app, that company controls it. Accounts get locked and apps shut down. Keep the original somewhere you control too.

And remember the catch: your password is the key to all of it. That's where this chapter ends up.

> **Where this goes:** Cloud computing. Nearly every app you use runs on servers somebody has to set up, watch and fix. Cloud engineers do that work.`,
          },
          reflect: {
            title: "Gone for good",
            prompt: "If you lost your phone tonight, what would be gone for good? You don't need to name any accounts.",
          },
        }),
        ...loop("accounts", {
          open: {
            title: "Your accounts are worth something",
            body: `Your accounts are worth more than you'd think. The game account with years of progress and skins you earned. The accounts with your photos and the people you talk to. The email every other account is tied to. Before long, a bank account with your first paychecks in it.

People try to steal those, and teens get targeted too. A "free skins" link. A text saying a package can't be delivered. A DM from a friend's account that isn't your friend anymore, asking for the code you just got.

It works on everyone, adults included, when they're busy or distracted.

The good news: almost all of it can be stopped with a few habits. Once they're automatic, you barely think about them.

Start by learning to spot the fakes. Here's an inbox. Some of these messages are real.`,
          },
          see: {
            title: "Sort the inbox",
            body: "Free skins, a delivery fee, a friend asking for a code. Check who really sent each message and where the links really go, then sort them: real or fake.",
            scene: "spot-the-fake",
          },
          lesson: "staying-safe-online",
          back: {
            title: "Your vault, locked",
            body: `You just sorted real from fake by checking who really sent each message and where each link really went. Scammers count on you being in a hurry. Slowing down for five seconds beats most of them.

The habits:

- **Never share a code.** Not with a company, not with a friend. If a friend asks for one, it might not be your friend typing. Check with them another way, like a call or in person.
- **Go to the app yourself.** Don't tap the link. Open the app or type the site in.
- **Turn on two-step sign-in for your email first,** then for the accounts you'd hate to lose.
- **Use a different password for every account.** Let a password manager remember them.

If something does go wrong, or anyone online ever pressures or threatens you, don't pay and don't handle it alone. Tell a trusted adult. That's not getting in trouble. That's getting backup.

> **Where this goes:** Cybersecurity. Companies hire people to train staff to spot exactly what you just spotted, and to respond when someone doesn't.`,
          },
          reflect: {
            title: "Lock it down",
            prompt: "Which kind of account would hurt most to lose, and what's one thing you'll do this week to protect it? No account names needed.",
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
          title: "Lock your vault",
          body: "Lock down what's yours before the next chapter. About half an hour, and most of it you only do once. If a parent or guardian manages your phone or accounts, do these together.",
          checklist: [
            "Turn on two-step sign-in for your main email, then for the one account you'd hate to lose most.",
            "Find any account where you reused a password and give it a new, long one. The password manager built into your phone or browser can remember it, if your family is fine with that.",
            "Check what your phone backs up to the cloud and make sure the things you made are included. You don't need to buy more space to do this.",
            "Save a second copy of one thing you made, like a video, a beat or a drawing, somewhere other than the app you made it in.",
            "Make a deal with a friend: neither of you will ever ask the other for a code. If a message asks, you'll check by phone or in person first.",
          ],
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
      contactMinutes: 80,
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
            how: "Each teen picks one journal prompt. Read the mission, including the no-chatbot option.",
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
            { kind: "write", text: "An AI that sorts recycling was trained only on clean plastic bottles. What happens when it sees a crushed can? Why?", lines: 3 },
            {
              kind: "write",
              text: "A table has columns for Name, Grade, Paid (yes or no) and Age. Which two steps find the oldest student who hasn't paid?",
              lines: 3,
            },
            {
              kind: "check",
              text: "Who should see a table of your school grades? Check each person who needs it.",
              items: ["Your teacher", "You", "Every student in your class", "Your parent or guardian", "Anyone with the link"],
            },
            {
              kind: "check",
              text: "Check what you should do before repeating a chatbot's answer as fact.",
              items: ["Open the source and check it says that", "Ask the chatbot if it's sure", "Check names, dates, numbers and quotes", "Follow your school's AI rules"],
            },
            {
              kind: "match",
              text: "Honest or not? Match each to H (honest) or N (not honest).",
              items: ["AI quizzed me before a test: H", "AI wrote my essay and I turned it in as mine: N", "I used AI ideas and noted that it helped: H"],
            },
            { kind: "write", text: "Pick a job you might want. Name one part AI could help with and one part that still needs a person.", lines: 3 },
          ],
        },
      },
      items: [
        ...loop("ai-learns", {
          open: {
            title: "Practice, not magic",
            body: `Think of something you're good at. A sport, an instrument, drawing, a game. Nobody handed you a rulebook and then you were good. You did it badly a lot of times, got feedback and adjusted until it became something you could just do.

Keep that in mind, because AI gets talked about like it's either magic or a monster. It's neither. It learns a lot like you got good at your thing: a huge amount of practice on examples, with corrections.

You've already been training one. Your For You page didn't come with your taste built in. It paid attention to what you watched, what you skipped and what you replayed, and it learned.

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
            body: `You just trained a model. It got better with good examples, got strange with lopsided ones, and fell for a trick it had never seen. Real AI works the same way, with far more examples.

- **Your feed is trainable, and you're the trainer.** What you watch, skip and replay teaches it. If it keeps serving you stuff you don't want, change what you're teaching it.
- **What goes in decides what comes out.** If the examples leave people out, the AI works worse for them. A face filter trained mostly on one kind of face can struggle with others. A voice assistant trained mostly on one accent can miss yours.

That's why it matters who builds AI. The people who pick the examples decide who it works for. If nobody on the team looks like you, sounds like you or lives where you live, things get missed.

> **Where this goes:** Machine learning. Try this now: [Teachable Machine](https://teachablemachine.withgoogle.com) is free, runs in your browser with no account, and trains a small model on your own examples. Use objects, not faces.`,
          },
          reflect: {
            title: "What your feed thinks",
            prompt: "What do you think your feed has learned about you, and is it right? Keep it general; you don't need to name the app.",
          },
        }),
        ...loop("data", {
          open: {
            title: "What it learned from",
            body: `Every AI learns from data. So does your feed, and so does the app that guesses what you want to order.

Data is facts stored so a computer can use them. Some of it is about you. Think about one ordinary day. A school app keeps grades and attendance. A music app keeps every song you skipped. A game keeps when you play and for how long.

None of that sits in a pile. It's organized in tables, rows and columns, so a program can find any one fact in a blink.

Once you see how a table works, you can see what an app could learn about you, and what questions it could ask. Let's work one.`,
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
            body: `You just did what apps do every second: build a precise question and run it against a table to get one exact answer. Your past orders, your saved songs, your class schedule: each one is a query to a database.

Now turn that around. If an app keeps a table about you, it can ask questions about you. What time you're usually online. Which videos you replay. That's how a feed learns, and it's why data about you is worth something.

Two questions to ask about any app:

- **What does it keep?** Look in its settings and its privacy page. Many apps let you see or download what they hold.
- **Who can see it?** In a good database, permissions give each person only what they need. A coach sees the whole roster. A parent sees their own kid.

> **Where this goes:** Data analysis. Every school, team and business runs on tables, and people who can ask them good questions are needed everywhere. A free spreadsheet is a fine place to start.`,
          },
          reflect: {
            title: "Your data, your call",
            prompt: "Think of one app you use a lot. What could it learn from the data it keeps about you, and is there anything you'd rather it didn't keep? You don't need to name the app.",
          },
        }),
        ...loop("chatbots", {
          open: {
            title: "It sounds sure. Is it right?",
            body: `You already know people who say everything with total confidence. Sometimes they know what they're talking about. Sometimes they're making it up. With people, you've gotten pretty good at telling which.

AI chatbots are harder to read. When they're right and when they're completely wrong, they sound exactly the same.

You might already use one to explain something a teacher went over too fast, get ideas for a project or figure out why some code won't run. These tools will be around for the rest of your life, and using them well is a real skill.

But using a tool is different from being used by it. If you don't know how it comes up with answers, you can't tell when to trust it. So try building a sentence the way it does.`,
          },
          see: {
            title: "Build a sentence like a chatbot",
            body: "Pick the next word yourself or let it choose, and catch it sounding sure while being wrong.",
            scene: "next-word",
          },
          lesson: "how-chatbots-answer",
          back: {
            title: "Sounding right isn't being right",
            body: `Now you know the trick. A chatbot picks a likely next word, then another, then another. Most of the time likely words are true words. When they aren't, it doesn't notice, and it says the wrong thing just as calmly as the right thing.

Some chatbots can also search the web and show their sources. That helps, but they can still misread a page or answer without searching.

So use it like someone who knows how it works:

- **Check anything you'll repeat as fact.** Names, dates, numbers and quotes are where it slips. If it shows a source, open it and make sure it says what the chatbot claims.
- **Check the rules first.** Many chatbots require you to be 13 or older and need a parent's or guardian's OK under 18. Use one your school or family allows.
- **Keep private stuff out.** No passwords, no address, nothing about your friends.

> **Where this goes:** Building with AI. Developers are building chatbots into apps, games and tools. The ones who know where they fail build the ones people can trust.`,
          },
          reflect: {
            title: "Your call",
            prompt: "Where would a chatbot actually help you this week, and where would using it mean skipping something you want to learn yourself?",
          },
        }),
        {
          key: "aiwork-open",
          kind: "segment",
          role: "open",
          title: "Make things with AI, honestly",
          body: `AI can help you write, draw, code and study. Using it isn't automatically cheating, and it isn't automatically fine. The line is honesty: about what you made and what the tool made.

Here's how people who use it well work:

- **You lead, it helps.** Start with your own idea. Use AI to brainstorm, explain or check, then you decide what stays.
- **Check it.** Anything you'll repeat as fact gets checked against a real source.
- **Credit it.** If AI wrote, drew or fixed part of your work, say so, the way you'd credit a friend who helped.
- **Follow the rules.** Your teacher decides what's allowed on each assignment. When you're not sure, ask before, not after.
- **Keep private things out.** No passwords, no addresses, nothing about your friends.

> [!TRY]
> Next time you use AI on a project, add one line at the end: what you asked it, and what you changed.`,
        },
        {
          key: "aiwork-jobs",
          kind: "segment",
          role: "return",
          title: "AI and the jobs you'll want",
          body: `People ask whether AI will take the jobs. The honest answer: it's changing a lot of them, and nobody knows exactly how far it goes.

**Some things change.** A first draft, sorting data, simple code: AI makes tasks like those faster. Jobs made mostly of those tasks will shift.

**Some things don't.** Somebody still decides what to build and who it's for. Somebody checks whether the answer is right, fixes it when it isn't, and takes responsibility. Somebody builds and repairs the machines, networks and data centers AI runs on.

That's where knowing how it works pays off. AI learns from data, predicts the next word and can be confidently wrong. You learned all three in this chapter, and that's what lets you check it, fix it and build with it.

> **Where this goes:** Almost any field. People in health care, art, the trades and engineering already use AI tools. At 16 and up, Future Tech Lab has you build a project with AI as your assistant and see where AI shows up in real jobs.`,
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
          body: "Put what you learned to work before the next chapter. Under an hour in all, and you can spread it over a few days. The chatbot steps are optional: only use one your school or family allows, and only if you meet its age rules.",
          checklist: [
            "Spend ten minutes retraining one feed: skip or mark \"not interested\" on things you don't want, then notice what changes.",
            "Find the setting in one app that shows, explains or resets what it knows about you, if it has one.",
            "Using a chatbot you're allowed to use, ask three questions you already know the answers to, about a game, a sport or a subject you know well. Count how many it gets fully right.",
            "Ask it the same thing twice: once with a lazy prompt, once with a specific one that gives background. Compare the answers.",
            "No chatbot? Train Teachable Machine on two objects instead, then find what fools it.",
            "Show someone at home one thing they use every day that runs on AI, like face unlock, autocorrect or recommendations.",
          ],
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
      contactMinutes: 90,
      ledMinutes: 90,
      guide: {
        materials: [
          "Projector",
          "Devices for the labs (one per pair)",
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
            label: "Put the steps in order",
            stepKeys: ["code-see", "code-back"],
            how: "Pairs: one orders the steps, the other predicts the result before it runs. Swap after each bug.",
          },
          {
            minutes: 5,
            label: "Spot the tiny computers",
            stepKeys: ["newtech-open"],
            how: "Hold up the remote or toy. Where's the sensor? What does it decide? The lesson can be done at home.",
          },
          {
            minutes: 10,
            label: "Wire a robot",
            stepKeys: ["robots-see", "robots-back"],
            how: "Same pairs: one writes rules, one predicts. Celebrate the bugs; finding them is the point.",
          },
          {
            minutes: 10,
            label: "Print it",
            stepKeys: ["printing-see", "printing-back"],
            how: "Run the arch on screen and ask why it sagged before anyone reads the answer.",
          },
          {
            minutes: 10,
            label: "Reach the light",
            stepKeys: ["maker-challenge"],
            how: "Race in pairs. Post clear times, first names only.",
          },
          {
            minutes: 10,
            label: "Close",
            stepKeys: ["maker-mission"],
            how: "Read the mission. Point out that nothing needs buying, and accounts are a parent-or-guardian call.",
          },
        ],
        plan90: [
          {
            minutes: 10,
            label: "The sandwich test",
            stepKeys: ["code-open"],
            how: "The room writes sandwich steps on the board; a volunteer follows them exactly. Count the bugs.",
          },
          {
            minutes: 15,
            label: "Put the steps in order",
            stepKeys: ["code-see", "code-lesson", "code-back"],
            how: "Pairs: one orders, one predicts. After the lesson, find the four building blocks in the sandwich steps.",
          },
          {
            minutes: 10,
            label: "Spot the tiny computers",
            stepKeys: ["newtech-open", "newtech-lesson", "newtech-back"],
            how: "Pass the remote or toy around: where's the sensor, what does it decide, what does it do? Then the lesson.",
          },
          {
            minutes: 15,
            label: "Wire a robot",
            stepKeys: ["robots-open", "robots-see", "robots-lesson", "robots-back"],
            how: "Pairs, one writing rules and one predicting. Stop the room on the first robot that sits frozen at a wall: what step is missing?",
          },
          {
            minutes: 15,
            label: "Print it",
            stepKeys: ["printing-open", "printing-see", "printing-lesson", "printing-back"],
            how: "Pairs pick settings for a phone stand that has to hold a phone, then defend their choices. Check the real printer if you started one.",
          },
          {
            minutes: 10,
            label: "Reach the light",
            stepKeys: ["maker-challenge"],
            how: "Race in pairs, then a round to beat 90 seconds.",
          },
          {
            minutes: 15,
            label: "Journal and mission",
            stepKeys: ["newtech-reflect", "code-reflect", "robots-reflect", "printing-reflect", "maker-mission"],
            how: "Each teen picks one journal prompt. Read the mission and name the free tools.",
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
            { kind: "write", text: "Write exact steps for brushing your teeth, so a robot could follow them word for word.", lines: 5 },
            { kind: "write", text: "These steps never stop: 'Start at song 1. Play the song. Go to the next song. Repeat.' What's the bug, and how do you fix it?", lines: 3 },
            {
              kind: "match",
              text: "Match each building block to its everyday version.",
              items: ["Variable: the score on a scoreboard", "If/else: if it rains, take the bus; else walk", "Loop: check every seat on the bus", "Function: 'make a sandwich'"],
            },
            { kind: "write", text: "A night-light turns on when the room gets dark. What does it sense, what does it decide, and what does it do?", lines: 3 },
            {
              kind: "check",
              text: "Your phone stand has a ledge sticking straight out and it keeps sagging. Check the fixes that work.",
              items: ["Add supports under the ledge", "Turn the model to a better angle", "Lower the infill", "Print it again with the same settings"],
            },
            { kind: "draw", text: "Sketch one thing you'd design and print. Label who it's for." },
          ],
        },
      },
      items: [
        ...loop("code", {
          open: {
            title: "Exact steps",
            body: `This chapter is where tech leaves the screen and gets into the real world: gadgets, robots, things you can hold. Every one of them runs on a program: a list of steps somebody wrote down. The hard part isn't typing. It's being exact.

Try telling a friend how to make a sandwich, and have them follow your words and nothing else. "Put the peanut butter on the bread." With what? On which side? The jar's still closed.

Computers are that friend, every time. They don't guess what you meant. They do exactly what the steps say, in order. When the result is wrong, the mistake is almost always in the steps.

That's what programmers spend their days on: writing steps, running them, finding where they went wrong and fixing them. Try it before you write a single line of code.`,
          },
          see: {
            title: "Put the steps in order",
            body: "Put plain-English steps in order, run them and watch what happens. When the result is wrong, find the step that caused it and fix it.",
            scene: "code-steps",
            config: {},
          },
          lesson: "how-software-is-made",
          back: {
            title: "What you said, not what you meant",
            body: `You just debugged a program. You ran the steps, saw a result you didn't expect, and traced back to the step that caused it. That's the core of programming, in any language.

Notice the building blocks too. A **variable** holds a value, like a score. An **if/else** makes a decision. A **loop** repeats steps. A **function** packages steps under one name. Nearly every app you use is built from those four.

AI can write code now, too. But somebody still has to say exactly what's wanted, read what comes back and test it. That takes everything you just practiced.

> **Where this goes:** Software developer. Try this now: build a game in [MakeCode Arcade](https://arcade.makecode.com) or [Scratch](https://scratch.mit.edu), both free in your browser, then try the Python sandbox in the lesson. Ask your school about computer science classes.`,
          },
          reflect: {
            title: "Your first program",
            prompt: "What's something you do the same way every day that you could write as exact steps? Where would a computer following your steps get it wrong?",
          },
        }),
        ...loop("newtech", {
          open: {
            title: "Things you could build",
            body: `Somebody had to design the headset that puts you inside a game. Somebody wrote the code that lets a shopping app show sneakers on your feet through your camera, or drops a creature onto your sidewalk in a game's AR mode.

Somebody programmed the light-up controller, the drum pad and the smart speaker in the kitchen.

Look closer and you'll find a tiny computer inside almost every object with a button, a light or a beep. Some of those computers cost less than a candy bar, and a person decided exactly what each one does.

People your age use the same parts to build plant waterers, light-up costumes, custom game controllers and music gear.

Every one of those tiny computers runs on steps like the ones you just debugged. Here's what's inside them.`,
          },
          lesson: "new-tech-around-you",
          back: {
            title: "Tech that leaves the screen",
            body: `Now you can name what's going on around you. Sneakers on your feet through the camera is AR: the real world, with something drawn on top. A headset that drops you into a game is VR: a whole world made by a computer.

And the thing inside the remote, the microwave and the drum pad is a microcontroller, running the same loop over and over: read a sensor, decide, act.

That loop runs through this whole chapter. Some musicians build their own controllers with it. Artists wire it into light-up clothes. Students build gadgets that water a plant or count how many people walk into a room.

Next: give that tiny computer a body.

> **Where this goes:** Embedded systems and AR development. Try this now: [Tinkercad](https://www.tinkercad.com) has a free circuits simulator in your browser, where you wire a virtual microcontroller and nothing can break. It needs an account, so check with a parent or guardian first.`,
          },
          reflect: {
            title: "Make it smart",
            prompt: "If you could add a sensor and a tiny computer to one thing you own, what would it be and what would it do?",
          },
        }),
        ...loop("robots", {
          open: {
            title: "Give it a body",
            body: `Robots already vacuum living rooms, move shelves around giant warehouses, weld car frames and help surgeons make steadier movements. Rovers have been driving around on Mars for years.

Strip away the movie version and a robot is simpler than you'd think. It's a small computer with a body: sensors to notice what's around it, a program to decide what to do, and motors to move. Same loop as the remote, except this one can roll, grab and turn.

The hard part isn't the metal. It's the rules. A robot does exactly what you tell it, not what you meant. Tell it to drive forward until it sees a wall, and it will. Forget to say what happens next, and it just sits there.

Same lesson as exact steps, now with wheels. Robotics teams spend most of their time writing rules, watching them fail and fixing them. Your turn.`,
          },
          see: {
            title: "Wire a robot",
            body: "Give a robot rules: when a sensor sees something, what should it do? Then make it stop before the wall, follow a line, and find the light.",
            scene: "robot",
          },
          lesson: "robots-sense-move",
          back: {
            title: "It does what you say, not what you mean",
            body: `You just did what robotics engineers do all day. You gave a robot sensors and rules, watched it do something you didn't expect, and fixed the rules. Nobody gets a robot right on the first try.

Notice the pattern too: sense, decide, act. Stop before the wall. Follow the line. Find the light. Every robot, from a warehouse arm to a Mars rover, runs some bigger version of those same rules. Your machine's maker arm works the same way.

Robots are changing a lot of jobs, and that's worth thinking about. Somebody designs them, programs them, tests them and fixes them, and those people help decide what robots are used for and when a person stays in charge.

> **Where this goes:** Robotics. Ask whether your school has a robotics team or club. At 16 and up, Future Tech Lab has you assemble and program a robot with your team, then watch its first run on its own.`,
          },
          reflect: {
            title: "Hand it off",
            prompt: "What's a boring or dangerous job you'd hand to a robot, and what would it need to sense to do it safely?",
          },
        }),
        ...loop("printing", {
          open: {
            title: "From idea to object",
            body: `Look at your sneakers. Before a new shoe hits shelves, designers build and test early versions of it, and 3D printers have become one of the fastest ways to do that.

A 3D printer builds a solid object one thin layer at a time, usually by melting plastic and laying it down along a path, like a hot glue gun with a perfectly steady hand. Stack a few hundred layers and you're holding something that didn't exist this morning.

People use them for all kinds of things: a replacement knob for a broken dresser, a phone stand, cosplay armor, a custom grip for a controller, a part for a robot. Engineers use them to test an idea before paying to make thousands of it.

The best part is the rhythm. Design it, print it, find what's wrong, fix it, print again. Let's run one.`,
          },
          see: {
            title: "Print it layer by layer",
            body: "Pick something to print, slice it into layers, and choose how fast and how strong it should be. Then watch it build, and see why an arch needs help in the middle.",
            scene: "printer-3d",
          },
          lesson: "3d-printing",
          back: {
            title: "Design, print, fix, repeat",
            body: `You just ran a real print job. You sliced an object into layers, then traded speed for quality and weight for strength.

You also found what trips up every beginner: a printer can't lay plastic down on thin air. An arch needs support in the middle while it prints, or it sags.

Every one of those is a design decision. How strong does this need to be? How fast do I need it? What shape will print without falling apart? Designers and engineers ask those questions all day.

And printing is only half of it. The object has to be designed first. Free 3D design tools like Tinkercad run in a web browser, and you can start with something simple, like a keychain. Some schools and public libraries have a printer you can ask about.

> **Where this goes:** Product design and engineering. At 16 and up, Future Tech Lab has you design in CAD and print on real machines: fail fast, print again.`,
          },
          reflect: {
            title: "Your first print",
            prompt: "What's the first thing you'd design and print, and who would use it?",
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
          title: "Go find the makers' tools",
          body: "Before the final chapter, go looking. Under an hour, and you don't need to buy a single part.",
          checklist: [
            "Pick one gadget at home, like a microwave, a remote or a game controller, and write down its loop: what does it sense, what does it decide, what does it do?",
            "Write exact steps for one thing you do every day. Have someone follow them word for word, then fix the step where it goes wrong.",
            "Write the rules for a robot that could do one chore you can't stand. Then find one thing your rules would get wrong.",
            "Find out whether your school or local library has a 3D printer, a maker space or a robotics team, and what it takes to join.",
            "Make something small in a free browser tool: a game in MakeCode Arcade (no account needed) or a keychain in Tinkercad. If a tool asks you to sign up, check with a parent or guardian first.",
          ],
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
      contactMinutes: 15,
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
            stepKeys: ["file-paths"],
            how: "Five signs around the room. Everyone walks to the chapter where time went fastest. Each group reads its path and first step aloud.",
          },
          {
            minutes: 10,
            label: "Future File",
            stepKeys: ["file-fit", "file-next"],
            how: "Quiet writing. Read the 'Learn to code' versus 'a game my little brother can play' example first.",
          },
          {
            minutes: 10,
            label: "Plan in one sentence",
            stepKeys: ["file-mission"],
            how: "Pairs swap one-sentence plans and check them: what, for whom, which tool, when. Fix anything missing.",
          },
          {
            minutes: 20,
            label: "Post-test and final",
            how: "Everyone takes the post-test, then the final. Remind them the post-test is the 'after' photo for the check-in from day one.",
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
            minutes: 10,
            label: "Look back",
            stepKeys: ["file-open"],
            how: "Finished machine on screen. Each teen names the lab they'd show a friend and why.",
          },
          {
            minutes: 15,
            label: "Path stations",
            stepKeys: ["file-paths"],
            how: "Five signs around the room; everyone goes to the chapter where time flew. Each group reads its path and first step aloud, then 16+ and under-16 name a step each.",
          },
          {
            minutes: 15,
            label: "Tool tryout",
            stepKeys: ["file-paths"],
            how: "Each station opens its free tool with no accounts: MakeCode Arcade for the maker, Teachable Machine for the mind, and so on. Ten minutes of building, five of showing.",
          },
          {
            minutes: 15,
            label: "Future File",
            stepKeys: ["file-fit", "file-next"],
            how: "Quiet writing, after the 'Learn to code' example. Offer to read anyone's plan privately.",
          },
          {
            minutes: 10,
            label: "Plan in one sentence",
            stepKeys: ["file-mission"],
            how: "Pairs swap one-sentence plans and check: what, for whom, which tool, when.",
          },
          {
            minutes: 20,
            label: "Post-test and final",
            how: "Post-test first, then the final. Early finishers help set up the celebration.",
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
          "You don't need money or permission to start. You need a plan and twenty minutes.",
        ],
        discussion: [
          "Which lab or challenge made you lose track of time?",
          "What's one thing you can explain now that you couldn't at the start?",
          "What would get in the way of your plan, and how would you get around it?",
          "Who could you tell about your plan so it's harder to drop?",
        ],
        debriefs: [],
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
            { kind: "write", text: "Which lab or challenge made you lose track of time? What pulled you in?", lines: 3 },
            {
              kind: "match",
              text: "Match each chapter to the path it leads to.",
              items: ["The machine: hardware and IT support", "The signal: networking", "The vault: cybersecurity and cloud", "The mind: AI and data", "The maker: software, robotics and design"],
            },
            { kind: "write", text: "Your plan in one sentence: what you'll build, who it's for, which free tool, and when you'll start.", lines: 3 },
            {
              kind: "check",
              text: "Check the steps you'll take this month.",
              items: ["Open a free tool and build for 20 minutes", "Ask a teacher or counselor about tech classes and clubs", "Go to a free Future Tech Session with an adult", "Look at Future Tech Lab (16 and up) with a parent or guardian", "Tell one person my plan"],
            },
            { kind: "draw", text: "Draw your finished machine with all seven parts. Circle the one you're proudest of." },
          ],
        },
      },
      items: [
        {
          key: "file-open",
          kind: "segment",
          role: "open",
          title: "What you want to build next",
          body: `You've taken a laptop apart, built a streaming setup, traced a broken network, sent a signal through space and walked into a data center. You've taught a machine, sorted a table, debugged a program, wired a robot and printed something layer by layer.

Some of that you'll forget. Some of it, you'll notice, you didn't want to stop doing. Pay attention to that. It's the best clue you have about what to do next.

Before the final, put down what you want next. This goes into your Future File. Nobody grades it.`,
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

**At 16 and up**, [Future Tech Lab](/programs/future-tech-lab) puts this whole course in your hands: tear down a PC, build robots, direct AI, print your designs and track satellites.

You'll also go inside a real tech company and run a gaming tournament on rigs you set up. It's eight weeks, after school and on Saturdays, free for qualifying participants.`,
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
          body: "One small step this week turns a plan into something real. Do the ones that fit you. None of them cost anything.",
          checklist: [
            "Write your plan in one sentence: what you'll build, who it's for, which free tool you'll use and when you'll start.",
            "Open that tool and spend twenty minutes on it. If it asks you to make an account, check with a parent or guardian first.",
            "Ask a teacher or counselor which computer science, CTE or tech classes and clubs your school offers next term.",
            "If you're 16 or older, or will be soon, look at Future Tech Lab with a parent or guardian.",
            "Tell one person your plan. Saying it out loud makes it harder to drop.",
          ],
        },
        {
          key: "file-close",
          kind: "segment",
          role: "return",
          title: "What you can do now",
          body: `Look at what you can do now that you couldn't when you started:

- **Read a spec sheet** and tell memory from storage.
- **Call a problem** hardware or software, and try the free fix first.
- **Set up gear** with the right connection for each piece.
- **Trace a network** from a dark device back to the internet.
- **Name the slow:** download, upload or lag, and fix it.
- **Stay safe on shared Wi-Fi,** and know what the padlock does and doesn't mean.
- **Keep what you make,** with a copy you control.
- **Spot a fake** and lock your accounts.
- **Explain how AI learns,** what it can learn about you, and when not to trust a chatbot.
- **Debug a program,** write a robot's rules and plan a print.

Nobody taught most adults this. Somebody taught you.

What you do with it is up to you. Start with the plan you just wrote.`,
        },
      ],
    },
  ],
};
