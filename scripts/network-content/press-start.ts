// "Press Start": the tech behind esports. A Forever Forward signature course
// for teens 13-18, instructor-led only. Design and TJ's decisions:
// docs/ESPORTS_COURSE.md (Dec 10, 2026).
//
// Every chapter starts with something they want to do (build a rig, set up a
// LAN, go live), teaches the tech behind it, then takes a short look at where
// the same tech runs something bigger. It ends with Game Day: the students run
// a Forever Forward esports tournament for the community, on rigs they built,
// a network they cabled and a stream they set up.
//
// Rules for this course:
// - Games named in the course are rated E or T only (TJ, Dec 10, 2026).
//   No M-rated games, Call of Duty included.
// - Program facts come only from lib/data/programs.ts; pay figures only from
//   career-facts.ts. It is not certification prep, and never says so.
// - Brand names: none for parts. NVIDIA Blackwell is named once, in chapter 2,
//   as an example of a data center GPU system, at TJ's request.
// - Hands-on hardware work is always supervised, unplugged, with a static
//   strap. Nobody opens a power supply.
//
// STATUS (2026-12-10): all eight chapters, the tests, the guide and the three
// new labs (the exploded-computer "desktop" set, "subnet-it", "go-live") are
// built. TJ approved chapter 1 as the checkpoint. Seeds as a draft.
//
// Chapter and step keys are database ids: never rename or delete one.

import { PS_FINAL, PS_POSTTEST, PS_PRETEST } from "./tests-press-start";
import { loop, type SigCourse } from "./signature";

/** Safeguarding and safety lines every chapter's guide starts from. */
const CARE = {
  private:
    "Journal entries are private. Ask who wants to share; never call on anyone, and never ask to see a teen's screen or journal.",
  disclosure:
    "If a teen tells you about harm, a threat, bullying or a scam happening to them, including in a game or a voice chat, listen, don't promise to keep it secret, and follow your organization's safeguarding and reporting policy that day.",
  noData:
    "Never collect personal details: no gamer tags, account names, passwords, phone numbers or photos of anyone's screen. Nothing in this course needs them.",
  money:
    "Gaming gear costs money and some families stretch to afford it. Talk about parts and choices, never about whose setup is better or more expensive.",
  hardware:
    "Hardware work is supervised. The machine is off and unplugged before a case opens, everyone touching parts wears a static strap clipped to the case, and nobody opens a power supply, ever: it can hold a charge after it's unplugged. First boot happens with the case open: hands out while it's on, long hair tied back, lanyards off. Two people carry a built rig.",
  staffing:
    "At least two vetted adults at every session (Live Scan cleared, per Forever Forward policy). During hardware work, one adult for every two crews. No unvetted volunteer is ever alone with teens.",
};

export const PRESS_START: SigCourse = {
  slug: "press-start",
  title: "Press Start",
  tagline: "Build it. Network it. Stream it. Run the show.",
  summary:
    "Build a gaming rig, cable a LAN, set up a live stream and run a real esports tournament for your community, and see how the same tech powers movies, AI and the internet itself.",
  audience: "Teens 13-18",
  est_minutes: 390,
  stage_theme: "orbit",
  plan_title: "My Crew File",
  cover_image_url: "/images/programs/try-robotics.jpg",
  game_mode: true,
  next_step_label: "See Future Tech Lab",
  next_step_url: "/programs/future-tech-lab",
  version: "1.0",
  changelog: [{ version: "1.0", date: "2026-12-10", note: "First version: eight chapters, ending with Game Day." }],
  publicSyllabus: false,
  // Seeded as a draft: not listed until the first class has dates.
  draft: true,
  alignment: {
    frameworks: ["cacte", "csta"],
  },
  pretest: PS_PRETEST,
  posttest: PS_POSTTEST,
  final: PS_FINAL,
  handsOnCheck: {
    title: "Game Day check",
    intro:
      "During the last practice or on Game Day, watch each teen do these five things, one at a time, on the real setup. Mark each one passed or not yet. Not yet is fine: show them once and let them try again. Never record what's on a teen's screen.",
    tasks: [
      { key: "ps-check-1", text: "Point to the CPU, GPU, RAM, SSD and power supply in a rig and say what each does in a game." },
      { key: "ps-check-2", text: "Get a rig that won't show a picture back on screen, using the two-minute fix." },
      { key: "ps-check-3", text: "Read a rig's IP address and mask with ipconfig and ping another rig on the LAN." },
      { key: "ps-check-4", text: "Set the stream's bitrate from the venue's upload, with room to spare, and say why." },
      { key: "ps-check-5", text: "Run their crew's part of the run-of-show and fix one problem with the checklist." },
    ],
  },
  chapters: [
    /* ------------------------------------------------------------------ */
    {
      key: "rig",
      title: "Inside the rig",
      summary: "Every part of a gaming PC, what it does while you play, and the bigger jobs the same machine can do.",
      coverImageUrl: "/images/programs/try-robotics.jpg",
      finished: true,
      objectives: [
        {
          key: "rig.1",
          text: "Name the parts of a gaming PC (CPU, GPU, RAM, SSD, motherboard, power supply, cooling) and say what each one does while a game runs.",
          standards: ["cacte:A6.0", "cacte:10.0", "csta:HS-SYS-HW"],
        },
        {
          key: "rig.2",
          text: "Decide which part explains a gaming problem (choppy picture, long loads, slowdown over time) and pick the fix that works, including airflow for heat.",
          standards: ["cacte:A6.0", "cacte:5.0", "csta:HS-SYS-HW"],
        },
        {
          key: "rig.3",
          text: "Explain how the same parts, mostly the GPU, also render movies and run AI on a single machine.",
          standards: ["cacte:A1.0", "csta:HS-SYS-HW"],
        },
      ],
      // Lab about 12 minutes, lesson about 9, the bigger-jobs loop about 8,
      // and the real-rig step about 15 (most of it done in class).
      contactMinutes: 45,
      ledMinutes: 90,
      guide: {
        materials: [
          "One gaming PC with a side panel that comes off, unplugged, on a table everyone can stand around. A retired or donated one is fine. Labels for each part (masking tape and a marker).",
          "Static straps, one per teen who will touch parts",
          "A small flashlight, a soft brush and a few cable ties. Compressed air, if you use it, stays in staff hands and storage: use it in a ventilated spot, never upside down, and hold each fan still while you blow it",
          "Projector for the lab and the open",
          "Devices for the lab (one per pair is enough)",
          "Optional: a spare stick of RAM, an old graphics card and a fan to pass around",
          "Printed worksheet",
        ],
        plan60: [
          {
            minutes: 5,
            label: "Stutter or smooth?",
            stepKeys: ["rig-open"],
            how: "Show two clips of the same game on the projector, one smooth and one stuttering. The room guesses what's different. Write the guesses on the board.",
          },
          {
            minutes: 15,
            label: "Teardown lab",
            stepKeys: ["rig-see"],
            how: "Pairs: one drives, one says out loud what each part does in a game. Swap halfway.",
          },
          {
            minutes: 15,
            label: "Open the real rig",
            stepKeys: ["rig-real"],
            how: "Everyone gathers round the unplugged PC. Side panel off, straps on. Teens find each part, stick a label on it and say its job. Shine the flashlight on the fans: find the dust and say why it matters.",
          },
          {
            minutes: 10,
            label: "Read the board",
            stepKeys: ["rig-back"],
            how: "Back to the guesses. Which part explains the stutter? Read the return together. The lesson is done at home in this plan.",
          },
          {
            minutes: 10,
            label: "One machine, three jobs",
            stepKeys: ["more-open", "more-back"],
            how: "Read the open, then ask: which part matters most for each job, game, movie or AI? Take answers before you read the return.",
          },
          {
            minutes: 5,
            label: "Close",
            stepKeys: ["rig-mission"],
            how: "Read the mission out loud. Tell them next session they build one.",
          },
        ],
        plan90: [
          {
            minutes: 5,
            label: "Stutter or smooth?",
            stepKeys: ["rig-open"],
            how: "Two clips of the same game, one smooth and one stuttering. Guesses on the board.",
          },
          {
            minutes: 15,
            label: "Teardown lab",
            stepKeys: ["rig-see"],
            how: "Pairs: one drives, one narrates. Swap halfway.",
          },
          {
            minutes: 15,
            label: "The lesson",
            stepKeys: ["rig-lesson"],
            how: "Everyone does the lesson on their own. Fast finishers find VRAM on a real Windows PC with the Try it steps.",
          },
          {
            minutes: 25,
            label: "Open the real rig",
            stepKeys: ["rig-real"],
            how: "Gather round the unplugged PC, side panel off, straps on. In turns, teens find and label every part and say its job. Pull the RAM and reseat it so they hear the click. Find the dust, clean one fan with air or a brush, and trace the airflow: in at the front, out at the back.",
          },
          {
            minutes: 10,
            label: "Read the board",
            stepKeys: ["rig-back"],
            how: "Back to the guesses. Which part explains the stutter, and what's the fix? Read the return together.",
          },
          {
            minutes: 15,
            label: "One machine, three jobs",
            stepKeys: ["more-open", "more-back", "more-reflect"],
            how: "Read the open. Split the room into three teams, games, movies and AI. Each team names the part that matters most for its job and why. Then read the return. Everyone taps the quick reflection.",
          },
          {
            minutes: 5,
            label: "Close",
            stepKeys: ["rig-reflect", "rig-mission"],
            how: "Quick reflection, then read the mission. Next session they build one.",
          },
        ],
        talkingPoints: [
          "A gaming PC is a team: the CPU runs the game, the GPU draws it, RAM holds what's loaded, the SSD keeps it, and cooling keeps them all from slowing down.",
          "The GPU matters most for games because it draws every frame, and frame rate is the number you feel.",
          "Heat is the hidden enemy. A rig that slows down over time usually needs airflow, not a new part.",
          "The same machine that runs your game can render a movie or run an AI model at home. The GPU is why.",
          "Knowing what each part does is how you spend money well, fix your own rig and help everyone else fix theirs.",
        ],
        discussion: [
          "What's the worst lag or stutter you've had in a game? Which part do you think it was?",
          "If you had to cut one part's budget on a build, which one would you cut and why?",
          "Why do you think the GPU, a part made for games, ended up running AI?",
          "Who do people you know ask when their PC or console acts up? What would it take to be that person?",
        ],
        debriefs: [
          {
            stepKey: "rig-see",
            ask: ["Which part surprised you most?", "Which part would you upgrade first for a smoother game, and why?"],
            lookFor: "They name parts by their job in a game: 'the GPU draws the frames', 'RAM is what's loaded now', not just the names. Most say the GPU for smoother play.",
          },
          {
            stepKey: "rig-real",
            ask: ["Which part was hardest to find in the real case?", "Where does the air come in, and where does it go out?"],
            lookFor: "They can point to each labeled part and trace the airflow front to back. They connect the dust on the fans to heat and throttling.",
          },
        ],
        labCoaching: [
          {
            stepKey: "rig-see",
            commonMistakes: [
              {
                mistake: "Picking the CPU for 'the picture is choppy'.",
                say: "Usually it's the GPU, the part that draws. In fast esports games at very high frame rates, the CPU can hold it back too, but start with the part that draws what you see.",
              },
              {
                mistake: "Mixing up RAM and VRAM.",
                say: "RAM is the whole computer's workspace. VRAM lives on the graphics card and holds the textures. Where is the card?",
              },
              {
                mistake: "Thinking the power supply makes the game faster.",
                say: "The power supply feeds every part. A bigger one doesn't add speed; too small a one makes the rig shut off under load.",
              },
            ],
          },
          {
            stepKey: "rig-real",
            commonMistakes: [
              {
                mistake: "Reaching into the case before clipping on the static strap.",
                say: "Strap first, clipped to the bare metal of the case. A spark you can't even feel can kill a part.",
              },
              {
                mistake: "Pulling the RAM straight up without opening the clips.",
                say: "Push the clips at the ends down first. The stick pops up on its own.",
              },
              {
                mistake: "Reaching for the power supply's screws.",
                say: "That box stays closed. It can hold a charge even unplugged. We only ever look at it.",
              },
            ],
          },
        ],
        sensitive: [CARE.private, CARE.disclosure, CARE.noData, CARE.money, CARE.hardware, CARE.staffing],
        followUp:
          "Open next session by asking who found the GPU on a real device, and what the mission's three builds put money into. Then: 'Today you build one.'",
        worksheet: {
          title: "Inside the rig",
          intro: "No screen needed. Use what you saw in the real rig.",
          prompts: [
            {
              kind: "match",
              text: "Match each part to its job in a game.",
              items: [
                "CPU: runs the game's rules",
                "GPU: draws every frame",
                "RAM: holds what's loaded right now",
                "SSD: keeps the game installed",
                "Power supply: feeds every part steady power",
              ],
              answer: "Already paired. Have them say each job back in their own words, with an example from a game they play.",
            },
            {
              kind: "write",
              text: "A game runs great for ten minutes, then gets choppier the longer you play. What's going on, and what would you check first?",
              lines: 3,
              answer: "A slowdown that builds over time points to heat: a chip is throttling. Check the fans and airflow, clean the dust, and make sure air comes in the front and goes out the back.",
            },
            {
              kind: "check",
              text: "Check the jobs where the GPU matters most.",
              items: ["Drawing a game at high FPS", "Rendering a frame of an animated movie", "Running an AI model at home", "Storing your saved games", "Typing an essay"],
              answer: "Check: drawing a game, rendering a movie frame, running an AI model. Storing saves is the SSD's job, and typing barely uses the GPU at all.",
            },
            {
              kind: "draw",
              text: "Draw a PC case from the side. Add arrows for where cool air comes in and hot air goes out.",
              answer: "Look for: cool air in at the front (or bottom), hot air out at the back (or top). Bonus if they draw the GPU and CPU cooler in the airflow's path.",
            },
          ],
        },
      },
      items: [
        ...loop("rig", {
          open: {
            title: "Same game, different box",
            body: `You're in a close match and your screen stutters right as you line up the shot. Your friend's rig never does that. Same game, same internet, same skill, maybe.

The difference is inside the box. A gaming PC is a team of parts, and every one of them has a job while the game runs. When one can't keep up, you feel it: choppy picture, long loads, a rig that slows down the longer you play.

By the end of this course you'll build one of these, network it to a room full of others, stream the whole thing live and run a tournament for your community on it. It starts here: knowing what's inside and what each part does.

So take one apart.`,
          },
          see: {
            title: "Take the rig apart",
            body: "Pull a gaming PC apart and find the part that runs the game, the part that draws it, the parts that hold and keep it, and what keeps all of it cool.",
            scene: "exploded-computer",
            config: { device: "desktop" },
          },
          lesson: "inside-a-gaming-rig",
          back: {
            title: "Now you know where the lag lives",
            body: `Now when a game acts up, you can call which part it is:

- **Choppy picture, smooth sound and controls?** The GPU can't draw frames fast enough. Lower the graphics settings, or the resolution (how many rows of dots make the picture, like 1080p).
- **Stutter when big, detailed areas load?** The GPU's VRAM is full. Turn texture quality down a step.
- **Long loading screens?** Storage. A game on an SSD loads far faster than one on an old spinning drive.
- **Fine at first, worse the longer you play?** Heat. Clean the fans and fix the airflow before you buy anything.

Next session you put one together with your own hands.

> **Where this goes:** Computer hardware and repair. People who build, fix and upgrade machines work in shops, schools, offices and data centers, and it starts with exactly this.`,
          },
          reflect: {
            title: "Your build",
            prompt: "If you were building your first rig, which part would you spend the most on, and why?",
            quick: [
              "The GPU. Smooth frames first.",
              "The CPU. It runs everything.",
              "Cooling. No throttling for me.",
              "I'd balance it. No weak spot.",
            ],
          },
        }),
        {
          key: "rig-real",
          kind: "action",
          title: "Open a real rig",
          body: `In class, your instructor opens a real PC. It's off and unplugged.

Everyone who touches a part wears a **static strap**: a wrist band clipped to bare metal on the case, so a spark from your body can't jump into a part. Nobody opens the power supply, ever. It can hold a charge after it's unplugged.

At home, you only look. On a family or school computer, don't change anything.`,
          checklist: [
            "In class: find the CPU cooler, the GPU, the RAM, the SSD, the motherboard and the power supply, label each one and say its job out loud.",
            "In class: find where the air comes in and where it goes out, and find the dust.",
            "At home on a Windows PC: press Ctrl + Shift + Esc, open Performance and click GPU. Find the GPU's name and its dedicated memory (VRAM).",
            "No Windows PC? Find the GPU and VRAM on a gaming PC or laptop listing online.",
          ],
          proofPrompt: "How much dedicated GPU memory (VRAM) did you find, and on what? (For example: 8 GB, on a gaming laptop listing.)",
        },
        ...loop("more", {
          open: {
            title: "One machine, three jobs",
            body: `The rig you just took apart isn't only a gaming machine.

The same GPU that draws your game can draw the frames of an animated movie. It can also run an AI model right on the desk, with nothing sent to the internet.

It's the same parts, doing a different job. Which one matters most for each?`,
          },
          back: {
            title: "Bigger than the game",
            body: `The GPU is the hero of all three jobs, and here's why.

- **Games:** the GPU draws a frame in a fraction of a second, over and over, so you can play.
- **Movies:** an animated movie frame can be far more detailed, with every light bounce worked out, so a single frame can take minutes or even hours. Studios split the work across rooms full of machines called a **render farm**. Each one is a rig like this, without the colored lights.
- **AI at home:** an AI model is a huge list of numbers. Answering one question means doing math on all of them at once, which is what a GPU's thousands of cores are built for. The model has to fit in the GPU's VRAM to run fast, so AI builders care about VRAM most.

Next chapter you build the rig. You'll also see where this goes at the very top: GPUs packed by the thousands into AI data centers.

> **Where this goes:** 3D animation and visual effects, AI engineering, and the data centers that run both. All of them start with knowing what a GPU does.`,
          },
          reflect: {
            title: "Your third job",
            prompt: "Besides gaming, what would you use a powerful rig for?",
            quick: [
              "Making videos or animation.",
              "Running my own AI.",
              "Streaming.",
              "Just gaming, and that's fine.",
            ],
          },
        }),
        {
          key: "rig-mission",
          kind: "action",
          title: "Spec three builds",
          body: `Pick one budget, any number you like, and plan three different rigs with it: one for competitive gaming, one for making videos or animation, and one for running AI at home.

Every build needs a CPU, a motherboard, RAM, an SSD, a GPU, a power supply, a case, and a cooler if the CPU doesn't come with one. Check two things fit: the CPU matches the board's socket, and the power supply has the watts the GPU's listing asks for.

You don't buy anything. A parts store's site or a PC build-planner site works, with no account needed. Bring your three lists next session.`,
          checklist: [
            "Choose one budget for all three builds.",
            "For the gaming build, decide which part gets the most money, and why.",
            "For the video or animation build, decide what changes: more RAM? A bigger SSD?",
            "For the AI build, find a GPU with the most VRAM your budget allows.",
            "Explain one of your builds to someone at home: what each part does and why you chose it.",
          ],
          proofPrompt: "Which part got the biggest share of the money in your AI build, and why?",
          together: true,
        },
      ],
    },
    /* ------------------------------------------------------------------ */
    {
      key: "build",
      title: "Build it",
      summary: "Put a gaming PC together in the right order, get it through first boot, and see where GPUs go at the very top.",
      coverImageUrl: "/images/programs/try-robotics.jpg",
      finished: true,
      objectives: [
        {
          key: "build.1",
          text: "Assemble a PC in the right order with safe habits, get it through first boot, and find the cause when the screen stays black.",
          standards: ["cacte:A6.0", "cacte:6.0", "csta:HS-SYS-HW"],
        },
        {
          key: "build.2",
          text: "Explain how the GPUs in a gaming rig scale up into AI data centers, and what those buildings need to run.",
          standards: ["cacte:A1.0", "csta:HS-SYS-HW"],
        },
      ],
      // Rebuild lab 10, lesson 9, data center lab and lesson about 20, plus the real build.
      contactMinutes: 55,
      ledMinutes: 90,
      guide: {
        materials: [
          "One full set of parts per crew of three or four: case, motherboard, CPU, cooler, RAM, M.2 SSD, power supply, GPU, with the boxes and manuals",
          "Time: a first-time crew needs about two to three hours for a full build. Plan a build lab: an extra 90-minute hands-on session after this one, with no new content, to finish wiring and first boot. Between sessions, a staff builder checks every rig: cooler seated with its film off, GPU power fully in, no loose standoffs. Then run the tournament game for 30 minutes and watch the temperatures",
          "A static strap per teen touching parts, and a Phillips screwdriver per crew",
          "One monitor, keyboard and power strip per crew for first boot",
          "Projector and devices for the labs (one per pair)",
          "Printed worksheet",
        ],
        plan60: [
          { minutes: 5, label: "The black screen", stepKeys: ["build-open"], how: "Read the open. Ask: what would you check first? Write the guesses on the board." },
          { minutes: 10, label: "Rebuild challenge", stepKeys: ["build-see"], how: "Pairs race the rebuild on screen, so the order is in their heads before their hands touch a part." },
          { minutes: 35, label: "The real build", stepKeys: ["build-real"], how: "Crews build on the box: CPU, RAM, SSD and cooler onto the board, then the board into the case. Rotate jobs every step: one builds, one reads the manual out loud, one checks. Wiring and first boot happen in the build lab." },
          { minutes: 10, label: "Close", stepKeys: ["build-back", "build-mission"], how: "Whose guess about the black screen was right? Read the return and the mission. The data center loop is for home." },
        ],
        plan90: [
          { minutes: 5, label: "The black screen", stepKeys: ["build-open"], how: "Read the open. Guesses on the board." },
          { minutes: 10, label: "Rebuild challenge", stepKeys: ["build-see"], how: "Pairs race the rebuild on screen. Post clear times, first names only." },
          { minutes: 45, label: "The real build", stepKeys: ["build-lesson", "build-real"], how: "Skim the build-order table together, then crews build on the box and mount the board. Rotate jobs every step. Most crews finish wiring and reach first boot in the build lab; any crew that gets there today reads its memory, SSD and CPU temperature off the BIOS screen." },
          { minutes: 5, label: "Read the board", stepKeys: ["build-back", "build-reflect"], how: "Back to the black-screen guesses. Read the return. Quick reflection." },
          { minutes: 20, label: "Bigger than a rig", stepKeys: ["scale-open", "scale-see", "scale-back"], how: "Pairs run the data center lab. Then ask: what does a building full of GPUs need that your rig also needs? (Power and cooling.)" },
          { minutes: 5, label: "Close", stepKeys: ["build-mission"], how: "Read the mission out loud." },
        ],
        talkingPoints: [
          "Build on the box first: CPU, RAM, SSD and cooler go on the board before it goes in the case.",
          "Static straps on, power cord out, power supply closed. Every time.",
          "POST and the BIOS tell you if the build is healthy before any operating system loads.",
          "A black screen with spinning fans is almost always a cable, a port or a stick of RAM, not a dead part.",
          "AI data centers are rooms of GPUs that need the same two things your rig does: power and cooling, on a giant scale.",
        ],
        discussion: [
          "What was the hardest step of the build, and how did your crew figure it out?",
          "Why do you think builders test on the box before putting everything in the case?",
          "An AI data center can use as much power as a small town. Where should that power come from?",
          "Who in your crew was best at reading the manual? Why does that job matter?",
        ],
        debriefs: [
          {
            stepKey: "build-see",
            ask: ["Which part did you place first, and why?", "Which outline tripped you up?"],
            lookFor: "They build from the board out: CPU, RAM, SSD, cooler, then into the case, then the GPU and power. They place parts by job, not by trial and error.",
          },
          {
            stepKey: "scale-see",
            ask: ["What keeps the data center running when the power cuts out?", "What does a data center need that your rig also needs?"],
            lookFor: "They name backup power (batteries, then a generator) and cooling, and connect both to the rig: the same problems, much bigger.",
          },
        ],
        labCoaching: [
          {
            stepKey: "build-see",
            commonMistakes: [
              { mistake: "Putting the GPU in before the board is in the case.", say: "The card hangs off the board's slot. Where does the board go first?" },
              { mistake: "Dropping the cooler on before the CPU.", say: "The cooler sits on top of something. What has to be under it?" },
            ],
          },
          {
            stepKey: "build-real",
            commonMistakes: [
              { mistake: "Pushing the CPU into the socket.", say: "Never push. Match the arrows and let it drop in. Then close the lever." },
              { mistake: "Plugging the monitor into the board instead of the graphics card.", say: "With a card in, the picture comes out of the card. Follow the cable." },
              { mistake: "Forgetting the small CPU power cable near the top of the board, or the graphics card's own power plug.", say: "Count three kinds of power cable: the big one to the board, the CPU one near the top, and the graphics card's plug, pushed in with no gap and not bent hard near the plug." },
              { mistake: "No power at all when they press the button.", say: "Check the switch on the back of the power supply, then the two tiny power-button pins on the board's front-panel header." },
              { mistake: "Leaving the plastic film on the cooler's base, or adding paste on top of paste that came pre-applied.", say: "Peel the film. If the cooler already has paste, it needs nothing more." },
              { mistake: "Starting to pull parts when a new board shows a black screen for the first minute or two.", say: "A brand-new board tests its memory on first boot, and it can take a few minutes. Wait five minutes before touching anything." },
            ],
          },
          {
            stepKey: "scale-see",
            commonMistakes: [
              { mistake: "Guessing the generator keeps servers up in the first seconds of a power cut.", say: "A generator takes time to start. What holds the power while it spins up?" },
            ],
          },
        ],
        sensitive: [CARE.private, CARE.disclosure, CARE.noData, CARE.money, CARE.hardware, CARE.staffing],
        followUp: "Open next session by asking which crew's build passed POST first, and what the fix was for anyone who got a black screen. Then: 'It boots. Now it needs software.'",
        worksheet: {
          title: "Build it",
          intro: "No screen needed. Use what you remember from the build.",
          prompts: [
            {
              kind: "write",
              text: "Number the build steps in order: GPU, CPU, board into the case, RAM, power cables, cooler.",
              lines: 2,
              answer: "CPU, RAM, cooler (the SSD goes on with these too), board into the case, GPU, power cables. Accept any order that puts the CPU before the cooler and the board in the case before the GPU.",
            },
            {
              kind: "check",
              text: "Fans spin but the screen is black. Check the things worth trying first.",
              items: ["Move the monitor cable to the graphics card", "Check both power cables to the board", "Reseat the RAM", "Buy a new GPU", "Throw out the power supply"],
              answer: "Check the first three. A black screen with spinning fans is almost never a dead part.",
            },
            {
              kind: "write",
              text: "What three things do you check in the BIOS at first boot?",
              lines: 3,
              answer: "All the memory shows up, the SSD is listed, and the CPU temperature is low while nothing runs.",
            },
            {
              kind: "write",
              text: "Name two things an AI data center needs that your rig also needs.",
              lines: 2,
              answer: "Power and cooling. Strong answers add backup power and fast networking between machines, and that one rack of 72 GPUs draws about as much as 100 homes.",
            },
          ],
        },
      },
      items: [
        ...loop("build", {
          open: {
            title: "Fans spin, screen stays black",
            body: `Every builder has had this moment. You press power, the fans spin, the lights glow, and the screen says nothing. Your stomach drops.

It's almost never a dead part. It's usually a cable, a port or a stick of memory that isn't all the way in. Builders who know the order and the checks fix it in two minutes.

Today you build a real one. First, get the order into your head.`,
          },
          see: {
            title: "Rebuild it against the clock",
            body: "The gaming PC is in pieces. Put every part back where it belongs, in an order that works. Clear it for 100 XP, and finish in under 90 seconds for 50 more.",
            scene: "exploded-computer",
            config: { device: "desktop", challenge: true },
          },
          lesson: "build-a-pc",
          back: {
            title: "The two-minute fix",
            body: `When a build won't show a picture, run the same checks every time, in this order:

- **First boot on a brand-new board? Wait.** It can sit on a black screen for a few minutes while it tests its memory.
- **Monitor on the graphics card,** not the board's ports.
- **Every power cable in:** the big one to the board, the small one near the CPU, and the graphics card's own plug.
- **RAM reseated** until both clips snap.
- **The board's debug lights:** the one that stays lit names the part to check.

That's how pros troubleshoot: the cheap, quick checks first, before anything gets replaced.

> **Where this goes:** PC building and repair. Shops, schools and offices all need people who can build a machine and bring a dead one back.`,
          },
          reflect: {
            title: "Your crew job",
            prompt: "Which job did you like most in the build, and why?",
            quick: ["Building with my hands.", "Reading the manual and calling the steps.", "Checking and troubleshooting.", "All of it."],
          },
        }),
        {
          key: "build-real",
          kind: "action",
          title: "Build your crew's rig",
          body: `In class, your crew builds a real gaming PC. This is one of the rigs Game Day runs on.

The power cord stays out until the instructor says go. Everyone touching a part wears a static strap clipped to the case. Nobody opens the power supply. Rotate jobs every step: one builds, one reads the manual out loud, one checks.`,
          checklist: [
            "Build on the box: CPU, RAM, SSD and cooler onto the board.",
            "Mount the board in the case, then add the power supply and the GPU.",
            "Plug in every power cable and count three kinds out loud: board, CPU, graphics card.",
            "First boot: get to the BIOS, and read the memory, the SSD and the CPU temperature.",
            "If it doesn't show a picture, run the two-minute fix before asking for help.",
          ],
          proofPrompt: "What did your crew's BIOS say for total memory and CPU temperature?",
        },
        ...loop("scale", {
          open: {
            title: "From one GPU to a hundred thousand",
            body: `Your rig has one GPU. Now picture a building with rows and rows of tall metal cabinets, each packed with GPUs wired together, working as one giant machine.

That's an AI data center. It's where big AI models learn from huge amounts of data, and where many of them answer people's questions.

The parts aren't magic. They're cousins of the one you just built.`,
          },
          see: {
            title: "Run a data center for a shift",
            body: "Keep every server up through a power cut, and swap a failed drive without going down.",
            scene: "data-center",
          },
          lesson: "data-centers",
          back: {
            title: "The same problems, bigger",
            body: `An AI data center fights the same two battles your rig does: **power** and **heat**.

- In NVIDIA's Blackwell systems, one **rack** (a tall metal cabinet of computers) holds 72 GPUs, linked so they work as one. Big sites hold thousands of racks.
- One of those racks draws about 120 kilowatts of power, roughly what 100 homes use. Your rig draws about half a kilowatt.
- That much heat is carried away with liquid, like the cooler on your CPU, at the size of a building. The biggest AI sites plan for as much power as a whole city, which is why where it comes from is a big question.

You built the small version today.

> **Where this goes:** data center technician. People install, cable, cool and repair these machines every day, and many start with exactly the build you just did.`,
          },
          reflect: {
            title: "Bigger than a rig",
            prompt: "What surprised you most about what's inside an AI data center?",
            quick: ["How much power it uses.", "That it's cooled with liquid.", "That it's the same parts as my rig.", "How many GPUs fit in one place."],
          },
        }),
        {
          key: "build-mission",
          kind: "action",
          title: "Teach the build",
          body: "Explain how a PC goes together to someone at home, using a drawing or your phone's photos of today's build (no faces). Then find out what's inside a device in your house.",
          checklist: [
            "Draw the board and show where the CPU, RAM, SSD and GPU go.",
            "Explain the two-minute fix for a black screen to someone at home.",
            "Find the model of a computer or console in your house and look up what GPU it has.",
          ],
          proofPrompt: "What GPU did you find in a device at home, or what did you explain and to whom (no names needed)?",
          together: true,
        },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "install",
      title: "Install it",
      summary: "Set up the system, the drivers and the games on a rig, safely, and see how one person sets up a thousand machines.",
      coverImageUrl: "/images/programs/try-robotics.jpg",
      finished: true,
      objectives: [
        {
          key: "install.1",
          text: "Set up a rig for an event in the right order: system, updates, graphics driver, launcher and game, and check storage space first.",
          standards: ["cacte:A2.0", "cacte:A4.0", "csta:HS-SYS-HW"],
        },
        {
          key: "install.2",
          text: "Install and remove software safely: spot fake download buttons, decide when to accept an admin request, and uninstall cleanly.",
          standards: ["cacte:A5.0", "cacte:8.0", "csta:HS-SYS-SE"],
        },
      ],
      contactMinutes: 40,
      ledMinutes: 90,
      guide: {
        materials: [
          "The crews' rigs from session 2, with monitors, keyboards and mice",
          "A USB drive per crew with the operating system installer, made beforehand by the instructor, with the motherboard's network driver copied onto it (a new board's network may not work until it's installed)",
          "A Windows license per rig, and a decision made beforehand about which staff account owns each rig",
          "The tournament game already downloaded to a staff drive or one prepared rig, so crews copy it across instead of downloading 50 to 100 GB on venue internet. Plan B if the internet is slow: crews install on one rig, and staff copy that set-up to the others after class",
          "Wired internet for every rig (downloads are big; Wi-Fi is too slow for this)",
          "One staff-owned event account per rig for each launcher, created and secured by staff. Teens never see the passwords and never use their own accounts on event rigs",
          "Printed worksheet",
        ],
        plan60: [
          { minutes: 5, label: "The stutter", stepKeys: ["install-open"], how: "Read the open. Ask: what's missing?" },
          { minutes: 40, label: "Set up the rigs", stepKeys: ["install-real"], how: "Crews install the system from USB and start the updates. While they run, read the lesson's install table together. Then the graphics driver, from the GPU maker's site. Updates and the game copy can finish after class with staff." },
          { minutes: 10, label: "Real or fake?", stepKeys: ["install-back"], how: "Show a download page with fake buttons on the projector. Teens point to the real one." },
          { minutes: 5, label: "Close", stepKeys: ["install-mission"], how: "Read the mission. The fleet loop is for home." },
        ],
        plan90: [
          { minutes: 5, label: "The stutter", stepKeys: ["install-open"], how: "Read the open. Ask what's missing." },
          { minutes: 15, label: "The lesson", stepKeys: ["install-lesson"], how: "Everyone does the lesson. Start the system installs first so they run while teens read." },
          { minutes: 45, label: "Set up the rigs", stepKeys: ["install-real"], how: "System, updates, graphics driver, launcher on the event account, then the tournament game. Each crew checks free storage before the game download starts." },
          { minutes: 10, label: "Real or fake?", stepKeys: ["install-back", "install-reflect"], how: "Fake download page on the projector. Teens point to the real button. Quick reflection." },
          { minutes: 10, label: "A thousand machines", stepKeys: ["fleet-open", "fleet-back"], how: "Read the open, then ask how they'd set up 30 rigs by Saturday. Read the return." },
          { minutes: 5, label: "Close", stepKeys: ["install-mission"], how: "Read the mission out loud." },
        ],
        talkingPoints: [
          "Order matters: system, updates, graphics driver, then launcher and games.",
          "The graphics driver from the GPU maker is the difference between a stutter and a smooth game.",
          "Update before the event, never during it.",
          "Download only from the maker or a trusted store. Fake buttons are ads, and some carry malware.",
          "Uninstall from Settings, not by deleting a folder.",
        ],
        discussion: [
          "Have you ever downloaded something that turned out to be junk? How did you know?",
          "Why would a game company want you to install its launcher?",
          "When should you say no to 'Do you want to allow this app to make changes?'",
          "How would you set up 30 identical rigs in one afternoon?",
        ],
        debriefs: [],
        labCoaching: [
          {
            stepKey: "install-real",
            commonMistakes: [
              { mistake: "Starting the game download before checking free space.", say: "How big is the game, and how much room is left? Check first, so it doesn't fail at 90 percent." },
              { mistake: "Deleting a game's folder to remove it.", say: "Games come off through their launcher; other apps through Settings, then Apps." },
              { mistake: "Getting the graphics driver from a search ad.", say: "Go to the GPU maker's own site. The first result is sometimes an ad." },
              { mistake: "Signing in with their own game account.", say: "Event rigs use the event account. Your account stays yours." },
            ],
          },
        ],
        sensitive: [
          CARE.private,
          CARE.disclosure,
          CARE.noData,
          "Teens never type their own passwords or game accounts into event rigs. The instructor signs in to the event account.",
          "Some teens aren't allowed to install things at home. The mission says 'if you can' for that reason.",
        ],
        followUp: "Open next session by asking who found the biggest app on a device at home. Then: 'Every rig works on its own. Now make them talk to each other.'",
        worksheet: {
          title: "Install it",
          intro: "No screen needed.",
          prompts: [
            {
              kind: "write",
              text: "Put these in order for a new event rig: game, graphics driver, system, updates, launcher.",
              lines: 2,
              answer: "System, updates, graphics driver, launcher, game.",
            },
            {
              kind: "check",
              text: "Check the safe places to download software.",
              items: ["The maker's own website", "A trusted app store", "A pop-up ad that says 'Download now'", "A site offering a paid game for free"],
              answer: "Check the first two. Pop-up ads and 'free' paid games are where malware hides.",
            },
            {
              kind: "write",
              text: "Why do you remove a game from its launcher instead of deleting the game's folder?",
              lines: 3,
              answer: "The installer put files, settings, shortcuts and helpers in several places. Removing it the right way (a game from its launcher, an app from Settings) removes them all; deleting a folder leaves the rest behind.",
            },
            {
              kind: "write",
              text: "An update pops up 20 minutes before the tournament. What do you do?",
              lines: 2,
              answer: "Pause it until after the event. Update everything before the next one.",
            },
          ],
        },
      },
      items: [
        ...loop("install", {
          open: {
            title: "Built, but not ready",
            body: `The rig boots. Windows is on. You install the tournament game and the first match stutters, on a GPU that should crush it.

Nothing's broken. Something's missing. A rig is only as good as what's installed on it, and in what order.

Today your crew sets up its rig, start to finish, the way it'll run on Game Day.`,
          },
          lesson: "installing-software",
          back: {
            title: "Real button, fake button",
            body: `Download pages are full of traps. Here's how to stay clean:

- **Start at the maker's own site** or a store you trust. Type the address yourself.
- **Big green "Download" buttons** in the middle of a page are often ads.
- **"Allow this app to make changes?"** Yes only for the thing you meant to install. If you didn't start an install, say no, then find out what asked.
- **"Free" copies of paid games** are the most common way malware gets onto gaming PCs.

> **Where this goes:** IT support. Setting machines up right, and fixing them when someone installs the wrong thing, is a big part of the job.`,
          },
          reflect: {
            title: "Close call",
            prompt: "Have you ever almost clicked something that wasn't what it looked like?",
            quick: ["Yes, a fake download button.", "Yes, a 'free' game or skin.", "Not that I know of.", "I'd rather not say."],
          },
        }),
        {
          key: "install-real",
          kind: "action",
          title: "Set up your crew's rig",
          body: `In class, your crew takes its rig from blank to tournament-ready. The instructor signs in to the event account; your own accounts stay off event rigs.

At home, only do the checks you're allowed to do on your own device.`,
          checklist: [
            "Install the operating system from the USB drive, then run every update.",
            "Install the graphics driver from the GPU maker's own site.",
            "Check free storage, then install the launcher and the tournament game.",
            "Pause updates for the event weekend.",
            "At home, if you can: open Settings, then Apps, and find your biggest app.",
          ],
          proofPrompt: "How big was the tournament game, and how much storage was free after it installed?",
        },
        ...loop("fleet", {
          open: {
            title: "Thirty rigs by Saturday",
            body: `Your crew set up one rig in an afternoon. Now imagine you had thirty, all needing to be identical by Saturday. Or a school with 3,000 laptops.

Nobody installs those one at a time. How do you think they do it?`,
          },
          back: {
            title: "Set up one, copy it everywhere",
            body: `IT teams build one perfect machine, then copy it.

- **Images:** not a picture here. An image is a full copy of one set-up machine, copied onto all the others.
- **Management tools:** one screen that pushes software and updates to thousands of devices at once.
- **Update windows:** updates scheduled for nights and weekends, so nothing restarts while people work, or play.

Esports arenas, schools and offices all run this way.

> **Where this goes:** systems administration. The people who keep a thousand machines identical and up to date keep schools and offices running.`,
          },
          reflect: {
            title: "Your fleet",
            prompt: "If you ran the tech for a whole school, what would you set up first?",
            quick: ["Automatic updates at night.", "The same apps on every machine.", "Blocking fake downloads.", "A way to fix machines remotely."],
          },
        }),
        {
          key: "install-mission",
          kind: "action",
          title: "Clean up a device",
          body: "With someone at home, check a device for apps nobody uses. If you can, and it's yours or they say yes, uninstall them the right way.",
          checklist: [
            "Find the three biggest apps on a device at home.",
            "Ask the owner which ones they still use.",
            "If they agree, uninstall one they don't use, the right way: from Settings, or from its launcher if it's a game.",
            "Show them where updates are, and whether one is waiting.",
          ],
          proofPrompt: "What was the biggest app you found, and how much space did it take?",
          together: true,
        },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "lan",
      title: "The LAN",
      summary: "Cable a LAN party, give every rig an address, and find out why one rig can't see the others.",
      coverImageUrl: "/images/programs/try-satellite.jpg",
      finished: true,
      objectives: [
        {
          key: "lan.1",
          text: "Read a device's IP address and subnet mask, and decide whether two devices are on the same subnet.",
          standards: ["cacte:B1.0", "cacte:A3.0", "csta:HS-SYS-NT"],
        },
        {
          key: "lan.2",
          text: "Find why a rig can't reach the others (wrong subnet, an address conflict or a bad cable), fix it, and prove it with a ping.",
          standards: ["cacte:A6.0", "cacte:B3.0", "csta:HS-SYS-NT"],
        },
        {
          key: "lan.3",
          text: "Put guests on their own network or subnet so they can't reach the tournament rigs, and explain why that keeps the event safer.",
          standards: ["cacte:A5.0", "cacte:B4.0", "csta:HS-SYS-SE"],
        },
      ],
      contactMinutes: 55,
      ledMinutes: 90,
      guide: {
        materials: [
          "The crews' rigs, a network switch with enough ports, a router, and a network cable per rig (plus two spares)",
          "One rig set to a wrong static address (192.168.2.15) before class, as the 'late player' for the demo",
          "Before class, on every rig: set the network to Private and allow ping through the firewall (as admin: netsh advfirewall firewall add rule name=\"Allow ping\" protocol=icmpv4:8,any dir=in action=allow). Windows blocks incoming pings by default. Check that one rig gets replies from another before any guest test",
          "Check the router's own address and automatic range. If it isn't 192.168.1.x, change it to match the course, or adjust the late player's address to fit",
          "Projector and devices for the lab (one per pair)",
          "Printed worksheet",
        ],
        plan60: [
          { minutes: 5, label: "The tenth rig", stepKeys: ["lan-open"], how: "Read the open. Ask: the cable's in and blinking. What else could it be?" },
          { minutes: 15, label: "Subnet lab", stepKeys: ["lan-see"], how: "Pairs: one drives, one reads the addresses out loud. Swap halfway." },
          { minutes: 30, label: "Cable the LAN", stepKeys: ["lan-real"], how: "Crews cable their rigs to the switch, read each rig's address with ipconfig, and ping each other. Then fix the 'late player' rig you set up wrong." },
          { minutes: 10, label: "Close", stepKeys: ["lan-back", "lan-mission"], how: "Read the return and the mission." },
        ],
        plan90: [
          { minutes: 5, label: "The tenth rig", stepKeys: ["lan-open"], how: "Read the open. Guesses on the board." },
          { minutes: 15, label: "Subnet lab", stepKeys: ["lan-see"], how: "Pairs, one driving, one reading addresses out loud." },
          { minutes: 15, label: "The lesson", stepKeys: ["lan-lesson"], how: "Everyone does the lesson. Fast finishers run ipconfig on a real rig." },
          { minutes: 35, label: "Cable the LAN", stepKeys: ["lan-real"], how: "Crews cable to the switch, read addresses, ping every other crew. Fix the late player's rig. Then set up the guest Wi-Fi on its own network and prove a guest phone can't ping a rig." },
          { minutes: 15, label: "Bigger than a LAN", stepKeys: ["lan-back", "lan-reflect", "lan-mission"], how: "Read the return. Ask where else they've seen a guest network. Quick reflection, then the mission." },
          { minutes: 5, label: "Fix-the-LAN challenge", stepKeys: ["lan-challenge"], how: "Pairs race a new broken LAN. Post the fastest clear time, first names only. Unfinished pairs can do it at home." },
        ],
        talkingPoints: [
          "Every device on a network has an address. The router usually hands them out.",
          "With a /24 mask, the first three numbers have to match for two devices to talk directly.",
          "Ping is your proof: a reply means they can reach each other.",
          "Two devices can't share one address.",
          "Keeping guests on their own network is the simplest security move there is.",
        ],
        discussion: [
          "What's the most annoying network problem you've had at home or school?",
          "Why do you think the router hands out addresses instead of people typing them in?",
          "What could a stranger do if they got onto the same network as the tournament rigs?",
          "Where else have you seen a guest Wi-Fi network?",
        ],
        debriefs: [
          {
            stepKey: "lan-challenge",
            ask: ["Which problem did you find first, and how?", "What did the fastest pair check first?"],
            lookFor: "They read every rig's network part before changing anything, and test with a ping instead of guessing.",
          },
          {
            stepKey: "lan-see",
            ask: ["How did you know the late rig was on the wrong subnet?", "What did the ping show before and after you fixed it?"],
            lookFor: "They compare the first three numbers of the addresses, fix the address or switch it to automatic, and use the ping reply as proof, not just 'it looks right'.",
          },
        ],
        labCoaching: [
          {
            stepKey: "lan-see",
            commonMistakes: [
              { mistake: "Changing the subnet mask instead of the address.", say: "The mask says which numbers must match. Do the first three numbers match?" },
              { mistake: "Fixing an address and not pinging to prove it.", say: "How do you know it worked? Ping it." },
              { mistake: "Giving the late rig an address another rig already has.", say: "Two rigs, one address. Which one drops off?" },
            ],
          },
          {
            stepKey: "lan-real",
            commonMistakes: [
              { mistake: "Plugging a rig into the router's internet port instead of the switch.", say: "That port faces the internet. Follow the cable back to the switch." },
              { mistake: "Reading the wrong adapter in ipconfig.", say: "Find the one called Ethernet. That's your cable." },
            ],
          },
        ],
        sensitive: [CARE.private, CARE.disclosure, CARE.noData],
        followUp: "Open next session by asking who found their device's address at home, and whether it started with 192.168. Then: 'Your LAN works. Now it needs the internet. How does the internet get in?'",
        worksheet: {
          title: "The LAN",
          intro: "No screen needed. The mask for every question is 255.255.255.0.",
          prompts: [
            {
              kind: "check",
              text: "Check the addresses on the same subnet as 192.168.1.1.",
              items: ["192.168.1.20", "192.168.2.20", "192.168.1.254", "10.0.0.5", "192.168.1.100"],
              answer: "Check 192.168.1.20, 192.168.1.254 and 192.168.1.100. The others have a different network part.",
            },
            {
              kind: "write",
              text: "A rig is 192.168.2.15 and the LAN is 192.168.1.x. Give two ways to fix it.",
              lines: 3,
              answer: "Switch it to automatic (DHCP) so the router gives it a 192.168.1 address, or set it by hand to an unused 192.168.1 address like 192.168.1.20.",
            },
            {
              kind: "write",
              text: "You ping a rig and get 'Request timed out.' List three things to check.",
              lines: 3,
              answer: "The cable and the switch lights, the address and subnet, and whether another device has the same address.",
            },
            {
              kind: "draw",
              text: "Draw the LAN: the router, the switch, four rigs and the guest Wi-Fi. Mark which ones can reach each other.",
              answer: "Look for: the rigs on the switch on one subnet, the guest Wi-Fi on its own, and the router marked as blocking guests from the rigs.",
            },
          ],
        },
      },
      items: [
        ...loop("lan", {
          open: {
            title: "The tenth rig",
            body: `Ten rigs, one tournament. Every rig runs a cable to a **switch**, a box with a row of ports that joins them into one **LAN**, a local area network. Nine rigs see each other in the lobby. The tenth sees nobody.

The cable's in. The lights blink. The rig works fine on its own. So what's wrong?

Every device on a network needs an address, and it has to be the right kind of address for that network. Find out what "right" means.`,
          },
          see: {
            title: "Subnet It",
            body: "Get the late player's rig into the LAN party, fix two rigs fighting over one address, and keep the guests away from the tournament, proving each one with a ping.",
            scene: "subnet-it",
          },
          lesson: "ip-addresses-and-subnets",
          back: {
            title: "Bigger than a LAN party",
            body: `Everything you did today runs much bigger networks too.

- **Offices and schools** split their networks into separate ones for staff, students, guests and cameras, and the router decides which can reach which.
- **Esports arenas** keep the players' machines on a network the crowd can't touch.
- **Your home router** already gave your phone an address this morning, the same way.

> **Where this goes:** network technician. Every school, office and arena needs someone who can make every device in the building find every other one.`,
          },
          reflect: {
            title: "Your network",
            prompt: "If you ran the network at your school, what would you put on its own subnet, and why?",
            quick: ["The guests.", "The cameras and smart devices.", "The teachers' computers.", "The gaming club, obviously."],
          },
        }),
        {
          key: "lan-real",
          kind: "action",
          title: "Cable the LAN party",
          body: "In class, your crew connects its rig to the tournament switch, finds its address and pings the other crews. At home, if you can, find your device's address on your own Wi-Fi.",
          checklist: [
            "Cable your rig to the switch and check the port light comes on.",
            "Open Command Prompt, type ipconfig, and read your rig's IPv4 address (ipconfig's name for the IP address) and subnet mask.",
            "Ping another crew's rig and count the replies.",
            "Help fix the late player's rig so it joins the LAN, and prove it with a ping.",
            "At home, if you can: find your phone's or computer's IP address in its Wi-Fi details.",
          ],
          proofPrompt: "What was your rig's IP address, and how many milliseconds did a ping to another rig take?",
        },
        {
          key: "lan-challenge",
          kind: "interactive",
          title: "Chapter challenge: fix the LAN",
          body: "A new LAN, three things broken, no hints for free. Fix it against the clock. Clear it for 100 XP, and finish in under 90 seconds for 50 more.",
          scene: "subnet-it",
          config: { challenge: true },
        },
        {
          key: "lan-mission",
          kind: "action",
          title: "Map your home network",
          body: "With someone at home, find out how many devices are on your Wi-Fi. Many router apps show a list. No app? Count every device you know is connected.",
          checklist: [
            "List every device on your home network that you can think of.",
            "Find the IP address of one of them in its Wi-Fi settings.",
            "Ask whether your router has a guest network, and whether it's turned on.",
          ],
          proofPrompt: "How many devices did you count on your home network, and does it start with 192.168?",
          together: true,
        },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "beyond",
      title: "Beyond the room",
      summary: "How the internet reaches the LAN, why upload matters, and how satellites and cell towers carry it everywhere else.",
      coverImageUrl: "/images/programs/try-satellite.jpg",
      finished: true,
      objectives: [
        {
          key: "beyond.1",
          text: "Read a speed test's download, upload and ping, and decide which one explains a lagging match, a slow download or a stuttering stream.",
          standards: ["techplus:2.7", "cacte:B1.0", "csta:HS-SYS-NT"],
        },
        {
          key: "beyond.2",
          text: "Explain how satellites in low orbit and cell towers carry the internet, and how an emergency alert reaches every phone in an area.",
          standards: ["techplus:2.7", "cacte:A1.0", "csta:HS-SYS-NT"],
        },
      ],
      contactMinutes: 55,
      ledMinutes: 90,
      guide: {
        materials: [
          "The tournament LAN from session 4, connected to the venue's internet",
          "Projector and devices for the labs (one per pair)",
          "Check beforehand that the venue network allows speed test sites, and run tests one at a time: tests running together skew every result",
          "Two weeks before Game Day, test at the Game Day venue on the same weekday and hour as the event. Ask the venue whether streaming and game traffic are blocked, and do one real test stream there. Guest Wi-Fi shares the stream's upload, so cap guest bandwidth in the router or don't offer guest Wi-Fi",
          "Printed worksheet",
        ],
        plan60: [
          { minutes: 5, label: "Fast plan, laggy match", stepKeys: ["speed-open"], how: "Read the open. Ask who's had lag on a 'fast' connection." },
          { minutes: 15, label: "Speed lab", stepKeys: ["speed-see", "speed-back"], how: "Pairs recreate the lag and fix it without changing plans. Read the return." },
          { minutes: 10, label: "Test the venue", stepKeys: ["beyond-real"], how: "One speed test on the projector, wired and then on Wi-Fi. The room reads download, upload and ping out loud and decides what the stream can use." },
          { minutes: 15, label: "Internet from space", stepKeys: ["sky-open", "sky-see", "sky-back"], how: "Pairs run the orbit lab. Ask: why would the low orbit feel better for a match?" },
          { minutes: 10, label: "Every phone at once", stepKeys: ["cell-open", "cell-back"], how: "Read the open and take guesses on how the alert found every phone. Let anyone pass on sharing. Then read the return." },
          { minutes: 5, label: "Close", stepKeys: ["beyond-mission"], how: "Read the mission out loud." },
        ],
        plan90: [
          { minutes: 5, label: "Fast plan, laggy match", stepKeys: ["speed-open"], how: "Read the open. Take stories." },
          { minutes: 15, label: "Speed lab", stepKeys: ["speed-see"], how: "Pairs, one driving, one narrating." },
          { minutes: 10, label: "The lesson", stepKeys: ["speed-lesson", "speed-back"], how: "Everyone does the lesson, then read the return together." },
          { minutes: 15, label: "Test the venue", stepKeys: ["beyond-real"], how: "Crews take turns running speed tests from their rigs, wired, and from a phone on Wi-Fi, one test at a time. Put every result on the board. What's the upload, and what does that mean for Game Day's stream?" },
          { minutes: 20, label: "Internet from space", stepKeys: ["sky-open", "sky-see", "sky-lesson", "sky-back"], how: "Pairs run the orbit lab, then the lesson. Ask why a satellite in low orbit feels faster than one far out." },
          { minutes: 15, label: "Every phone at once", stepKeys: ["cell-open", "cell-back", "speed-reflect"], how: "Read the open, take guesses on how an alert reaches every phone, then read the return. Quick reflection." },
          { minutes: 10, label: "Close", stepKeys: ["sky-reflect", "beyond-mission"], how: "Quick reflection and the mission." },
        ],
        talkingPoints: [
          "Download, upload and ping measure three different things. Lag is usually ping, not download.",
          "Streaming uses your upload, and upload is usually much smaller than download.",
          "Satellites in low orbit are close enough for games and video calls. Ones far out add a delay you can feel.",
          "Cell towers cover areas, and that's how an emergency alert can reach every phone in one place at once.",
        ],
        discussion: [
          "What do you think uses the most upload in your house?",
          "Why would a ship, a farm or a town after a storm use satellite internet?",
          "Have you ever had an emergency alert go off? What did it say?",
          "If the venue's internet went down during Game Day, what would still work?",
        ],
        debriefs: [
          {
            stepKey: "speed-see",
            ask: ["What caused the lag, and what fixed it?", "Did you need a faster plan?"],
            lookFor: "They separate a full line from a slow plan, and fix lag by moving traffic or using a cable, not by paying for more download.",
          },
          {
            stepKey: "sky-see",
            ask: ["Which orbit did you pick for the video call, and why?", "Which one covers a whole continent?"],
            lookFor: "They pick low orbit for anything live because it's close, and high orbit for broadcasting to a huge area.",
          },
        ],
        labCoaching: [
          {
            stepKey: "speed-see",
            commonMistakes: [
              { mistake: "Upgrading the plan to fix lag.", say: "Was the line slow, or full? What else is using it right now?" },
            ],
          },
          {
            stepKey: "sky-see",
            commonMistakes: [
              { mistake: "Picking high orbit for the video call because it covers more.", say: "Covering more isn't the problem. How far does the signal travel, up and back?" },
            ],
          },
        ],
        sensitive: [
          CARE.private,
          CARE.disclosure,
          CARE.noData,
          "Never ask about anyone's home internet plan or what it costs. Speed tests in class are on the venue's network only.",
          "Many LA teens lived through the January 2025 fire alerts, and some through evacuations. Ask about alerts lightly, let anyone pass, and don't play alert tones in class.",
        ],
        followUp: "Open next session by asking what upload they found at home. Then: 'The network works and it's online. Now lock it down.'",
        worksheet: {
          title: "Beyond the room",
          intro: "No screen needed.",
          prompts: [
            {
              kind: "match",
              text: "Match each speed test number to what it measures.",
              items: ["Download: how fast data comes in", "Upload: how fast data goes out", "Ping: how long a round trip takes"],
              answer: "Already paired. Ask which one a stream depends on (upload) and which one a match feels (ping).",
            },
            {
              kind: "write",
              text: "A speed test says 300 Mbps down, 10 up, 45 ms ping. Can the venue stream? What's the most the stream should send?",
              lines: 3,
              answer: "Yes. The stream uses upload, 10 Mbps, so keep the stream under about 7.5 Mbps, three quarters of it.",
            },
            {
              kind: "write",
              text: "Why does a satellite in low orbit feel faster in a game than one far out?",
              lines: 3,
              answer: "The signal travels much less distance up and back, so the delay (ping) is far lower.",
            },
            {
              kind: "write",
              text: "How can one emergency alert reach every phone in an area, even phones that never signed up?",
              lines: 3,
              answer: "The alert is broadcast through the cell towers that cover that area, to the phones in range. Newer phones also check their location.",
            },
          ],
        },
      },
      items: [
        ...loop("speed", {
          open: {
            title: "Fast plan, laggy match",
            body: `The plan says 500 Mbps. The speed test agrees. And your match still lags the second someone starts a download.

Speed isn't one number. There are three, and they measure different things. Game Day depends on knowing which is which, because the stream lives or dies on the one most people ignore.`,
          },
          see: {
            title: "Fix the lag",
            body: "Recreate the lag in a busy house, then fix it without buying a faster plan.",
            scene: "speed-lab",
            config: { audience: "teen" },
          },
          lesson: "internet-speed",
          back: {
            title: "Upload is the stream",
            body: `Here's what that means for Game Day:

- **Ping** is what the players feel. Keep the rigs on cables.
- **Download** barely matters during the event. The games are already installed.
- **Upload** is the stream. Most connections upload far less than they download, so measure it at the venue. A stream should use no more than three quarters of the upload, so one bump doesn't freeze it.

> **Where this goes:** network engineering. People who plan how much connection a school, an arena or a whole city needs work with exactly these three numbers.`,
          },
          reflect: {
            title: "Your lag",
            prompt: "Now that you know the three numbers, what do you think caused the worst lag you've had?",
            quick: ["Someone downloading at the same time.", "Being on Wi-Fi far from the router.", "A server far away.", "Still not sure."],
          },
        }),
        {
          key: "beyond-real",
          kind: "action",
          title: "Test the venue",
          body: "In class, test the venue's internet from a rig on a cable and from a phone on Wi-Fi. At home, if you can, run one test too. Don't share anyone's plan or what it costs.",
          checklist: [
            "Run a speed test from a rig on a cable and write down download, upload and ping.",
            "Run one from a phone on the Wi-Fi and compare.",
            "Work out three quarters of the wired upload. That's the most the stream should send each second, with room to spare for bumps. You'll set it in chapter 7.",
          ],
          proofPrompt: "What was the venue's wired upload, and what's three quarters of it?",
        },
        ...loop("sky", {
          open: {
            title: "No cable? Look up.",
            body: `A ship in the middle of the ocean. A farm hours from town. A neighborhood after a storm took the lines down. None of them has a cable, and people there are still online.

They're connected to satellites. Some are close, some are very far away, and which one you're on changes everything about how it feels.`,
          },
          see: {
            title: "Connect customers from space",
            body: "Link a farm, a ship and a TV station through the right satellite orbit.",
            scene: "orbit",
          },
          lesson: "satellites-space-internet",
          back: {
            title: "A constellation overhead",
            body: `SpaceX's Starlink flies thousands of satellites in low orbit, roughly 500 kilometers up, about 70 times closer than the TV satellites far out. That's close enough that a video call or a match works.

Over oceans and remote places, the satellites pass the signal between each other with lasers until one is over a ground station connected to the rest of the internet. It's a whole network, in the sky.

> **Where this goes:** satellite and aerospace communications. Somebody designs, launches and runs every one of those satellites, and the ground stations they talk to.`,
          },
          reflect: {
            title: "Out there",
            prompt: "Where's somewhere you'd want internet from space?",
            quick: ["Camping or off the grid.", "On a ship.", "Somewhere after a disaster.", "Space itself."],
          },
        }),
        ...loop("cell", {
          open: {
            title: "Every phone at once",
            body: `You're in class and every phone in the room goes off at the same time with a loud tone. An emergency alert.

Nobody signed up. Nobody shares a group chat. So how did one message find every phone in the building, and none in the next county?`,
          },
          back: {
            title: "Towers cover areas",
            body: `Cell networks are built from towers, and each one covers an area around it. Your phone always knows which towers it's talking to.

**Wireless Emergency Alerts** use that. An alert is broadcast through the towers covering one area, so phones in range get it, with no app and no sign-up. A phone across town on different towers doesn't.

Newer phones also check their own location, so the alert shows only inside the danger zone.

Your LAN connects a room. Cell towers connect a city, using the same idea: devices joined to the right network get the message.

> **Where this goes:** telecommunications. Tower technicians, radio engineers and the people who run emergency systems all start with how networks reach devices.`,
          },
        }),
        {
          key: "beyond-mission",
          kind: "action",
          title: "Find the upload",
          body: "With someone at home, run a speed test if you can, and find out how much upload your home has. Then explain to them why streaming depends on it.",
          checklist: [
            "Run a speed test at home, or ask someone who can.",
            "Write down the upload, and work out three quarters of it.",
            "Explain to someone at home what upload is and why a stream needs it.",
          ],
          proofPrompt: "What upload did you find, and what's three quarters of it?",
          together: true,
        },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "lockdown",
      title: "Lock it down",
      summary: "Secure the event network and everyone's accounts against the scams that target gamers.",
      coverImageUrl: "/images/programs/try-satellite.jpg",
      finished: true,
      objectives: [
        {
          key: "lockdown.1",
          text: "Secure an event network: change the router's admin password, use a strong Wi-Fi passphrase, keep guests separate and update the router.",
          standards: ["techplus:6.5", "cacte:A5.0", "csta:HS-SYS-SE"],
        },
        {
          key: "lockdown.2",
          text: "Spot a gaming scam (free skins, fake giveaways, account 'verification'), and protect a game account with a strong password and two-step sign-in.",
          standards: ["techplus:6.2", "techplus:6.3", "csta:HS-SYS-SE"],
        },
      ],
      contactMinutes: 45,
      ledMinutes: 90,
      guide: {
        materials: [
          "The tournament router, with its admin login, reset to defaults beforehand",
          "Projector and devices for the lab (one per pair)",
          "Printed worksheet",
        ],
        plan60: [
          { minutes: 5, label: "Free skins", stepKeys: ["scam-open"], how: "Read the open. Ask who's seen a 'free skins' message." },
          { minutes: 15, label: "Spot the fake", stepKeys: ["scam-see", "scam-back"], how: "Pairs sort the inbox. Then read the return." },
          { minutes: 30, label: "Lock the router", stepKeys: ["router-open", "lock-real"], how: "Read the open. Crews take turns at the router on the projector, which you blank while passwords are typed: new admin password, Wi-Fi passphrase and WPA3, guest network blocked from the main one, firmware check." },
          { minutes: 10, label: "Close", stepKeys: ["router-back", "lock-mission"], how: "Read the return and the mission." },
        ],
        plan90: [
          { minutes: 5, label: "Free skins", stepKeys: ["scam-open"], how: "Read the open. Take stories." },
          { minutes: 15, label: "Spot the fake", stepKeys: ["scam-see"], how: "Pairs sort the inbox." },
          { minutes: 15, label: "The lesson", stepKeys: ["scam-lesson", "scam-back", "scam-reflect"], how: "Everyone does the lesson. Read the return. Quick reflection." },
          { minutes: 40, label: "Lock the router", stepKeys: ["router-open", "lock-real", "router-back"], how: "Crews take turns, with the projector blanked while passwords are typed: admin password, passphrase and WPA3, guest network blocked from the main one, firmware. Then one rig pings another and gets replies, and a guest phone pings a rig and times out. Read the return." },
          { minutes: 15, label: "Two-step sign-in", stepKeys: ["lock-mission"], how: "Walk through where two-step sign-in lives in a game account's security settings, on the projector with a demo account. Then read the mission." },
        ],
        talkingPoints: [
          "Older routers shipped with the same admin password on every unit, and the lists are online. Newer ones print a unique one on a sticker anyone nearby can read. Change it either way.",
          "A guest network keeps the crowd's phones away from the rigs.",
          "Free skins, free currency and 'verify your account' messages are how gamers lose accounts.",
          "Two-step sign-in stops most account takeovers, even when a password leaks.",
        ],
        discussion: [
          "What's the most convincing scam message you've seen in a game or a chat?",
          "Why would someone want to steal a game account?",
          "What could go wrong at Game Day if a stranger got into the router?",
          "Why do hospitals and power companies guard their networks so closely?",
        ],
        debriefs: [
          {
            stepKey: "scam-see",
            ask: ["What gave the fakes away?", "Which one almost got you?"],
            lookFor: "They name the tell: the sender, the link that doesn't match, or the ask for a password or code.",
          },
        ],
        labCoaching: [
          {
            stepKey: "scam-see",
            commonMistakes: [
              { mistake: "Trusting a message because it has the game's logo.", say: "Anyone can copy a logo. Where does the link actually go?" },
            ],
          },
          {
            stepKey: "lock-real",
            commonMistakes: [
              { mistake: "Writing the new admin password on the whiteboard, or leaving the router page on the projector while a password shows.", say: "Who can see it? Blank the projector while passwords are typed. They go in the instructor's password manager, nowhere else." },
              { mistake: "Turning on the guest network but leaving 'allow guests to reach the local network' on.", say: "Then guests can reach the rigs. The router has to block them. Where's that setting?" },
              { mistake: "Running the guest ping test before checking that rig-to-rig pings work.", say: "If rigs don't answer each other, a failed guest ping proves nothing. Test rig to rig first." },
            ],
          },
        ],
        sensitive: [
          CARE.private,
          CARE.disclosure,
          CARE.noData,
          "Never ask a teen for a password, a code or their account name, even to help. Demos use a staff demo account.",
          "If a teen says their account was stolen or they paid a scammer, don't shame them. Help them tell a parent or guardian and report it to the game's support.",
        ],
        followUp: "Open next session by asking who turned on two-step sign-in. Then: 'The network's safe. Time to go live.'",
        worksheet: {
          title: "Lock it down",
          intro: "No screen needed.",
          prompts: [
            {
              kind: "check",
              text: "Check the steps that secure an event router.",
              items: ["Change the admin password", "Use a long Wi-Fi passphrase", "Turn on a guest network", "Leave the default password, it's easier", "Update the router's firmware"],
              answer: "Check everything except leaving the default password.",
            },
            {
              kind: "write",
              text: "A message says 'Claim 5,000 free coins, just verify your account.' List two tells that it's a scam.",
              lines: 3,
              answer: "Free currency for nothing, a link that isn't the game's real site, and an ask to 'verify' with your password or a code.",
            },
            {
              kind: "write",
              text: "Your password leaked. What still stops someone from getting into your account?",
              lines: 2,
              answer: "Two-step sign-in: they'd also need the code from your phone or app.",
            },
            {
              kind: "write",
              text: "Why does the guest Wi-Fi go on its own network?",
              lines: 2,
              answer: "So guests' phones get the internet but can't reach the tournament rigs or the router's settings, because the router blocks them.",
            },
          ],
        },
      },
      items: [
        ...loop("scam", {
          open: {
            title: "Free skins",
            body: `"Congrats! You've been picked for 5,000 free coins. Verify your account to claim."

It looks real. It has the logo. A friend's account might even have sent it. It's one of the most common ways gamers lose their accounts.

Before you run an event with the whole community on your network, learn to spot the fakes.`,
          },
          see: {
            title: "Spot the fake",
            body: "Sort the messages: real or fake. Find the tell on every fake.",
            scene: "spot-the-fake",
          },
          lesson: "staying-safe-online",
          back: {
            title: "Protect the account",
            body: `Four moves stop most account takeovers:

- **Nothing is free for your password.** No real game asks you to "verify" with your password or a code in a message.
- **A weird link from a friend?** Their account may be stolen. Don't click, and tell them another way: a text or in person.
- **A long, unique password** for every account that matters.
- **Two-step sign-in** on. Even if your password leaks, they'd still need your phone.

> **Where this goes:** cybersecurity. Security teams catch scams like these before anyone clicks, every day.`,
          },
          reflect: {
            title: "Your accounts",
            prompt: "Which of your accounts would hurt most to lose, and is two-step sign-in on?",
            quick: ["My main game account, and yes.", "My main game account, and no.", "My social account.", "I'd rather not say."],
          },
        }),
        ...loop("router", {
          open: {
            title: "Who else is on the network?",
            body: `On Game Day, a hundred people will walk in with phones. Every one of them will want the Wi-Fi.

A router has two passwords. The Wi-Fi password lets devices join. The **admin password** opens the router's settings. If that one is still the factory password, anyone who looks it up could change the settings, kick the rigs offline or crash the stream. Let's make sure that can't happen.`,
          },
        }),
        {
          key: "lock-real",
          kind: "action",
          title: "Lock the event router",
          body: "In class, your crew takes a turn at the tournament router while the instructor logs in. The new passwords go into the instructor's password manager, nowhere else.",
          checklist: [
            "Change the router's admin password from the factory one.",
            "Set a long Wi-Fi passphrase (several random words) and WPA3, the newest Wi-Fi lock, or WPA2/WPA3 if older devices can't join. Turn off WPS, a push-button way to join that's easy to break into.",
            "Turn on the guest network for the crowd, with guests blocked from the main network.",
            "Check for a firmware update (the router's own software) and install it before Game Day.",
            "Prove it: one rig pings another and gets replies, then a guest phone pings a rig and times out.",
          ],
          proofPrompt: "What happened when the guest phone tried to ping a tournament rig?",
        },
        {
          key: "router-back",
          kind: "segment",
          role: "return",
          title: "Bigger stakes",
          body: `Four moves lock down the event router: a new admin password, a long Wi-Fi passphrase, a guest network the router keeps apart, and the router's latest software. The same moves guard much bigger networks:

- **Hospitals** keep medical machines on networks visitors can't reach.
- **Power and water companies** separate the systems that run the city from the ones people use for email.
- **Esports arenas** keep the players' network apart from the crowd's.

> **Where this goes:** network security. Keeping the right people in and the wrong people out is a whole career.`,
        },
        {
          key: "lock-mission",
          kind: "action",
          title: "Turn on two-step",
          body: "With a parent or guardian, turn on two-step sign-in for one account that matters: a game account, an email or a family account. They decide which.",
          checklist: [
            "Pick one account with someone at home.",
            "Find two-step sign-in in its security settings.",
            "Turn it on together and save the backup codes (one-time codes that get you in if you lose your phone) somewhere safe.",
          ],
          proofPrompt: "What kind of account did you turn two-step sign-in on for? (No names or passwords.)",
          together: true,
        },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "live",
      title: "Go live",
      summary: "Set up a stream in OBS, fit it to the upload you have, and keep it steady when the network gets busy.",
      coverImageUrl: "/images/programs/try-robotics.jpg",
      finished: true,
      objectives: [
        {
          key: "live.1",
          text: "Build a stream in OBS: a scene with game capture, a camera and a mic, with audio levels set so voices are clear.",
          standards: ["cacte:A2.0", "cacte:11.0", "csta:HS-SYS-HW"],
        },
        {
          key: "live.2",
          text: "Pick a resolution, frame rate and bitrate that fit the upload, fix dropped frames live, and choose between RTMP and SRT on a shaky connection.",
          standards: ["cacte:B1.0", "cacte:A6.0", "csta:HS-SYS-NT"],
        },
      ],
      contactMinutes: 55,
      ledMinutes: 90,
      guide: {
        materials: [
          "One stream PC with OBS installed, on a cable, with a camera and a USB mic",
          "A capture setup to bring one tournament rig's game into OBS",
          "Forever Forward's streaming account, signed in by the instructor. The stream key is never shown on the projector",
          "OBS set to Advanced output mode, with Settings, Advanced, Network, 'Dynamically change bitrate to manage congestion' turned on, so OBS lowers the bitrate on its own when the upload dips. Changing the bitrate by hand means a quick stop, change and restart. Practice both on a test stream first",
          "OBS installed on every rig in session 3, so each crew can build its scene and record a test on its own rig. The stream PC is for the real test",
          "For the private test stream: YouTube needs live streaming turned on at least 24 hours ahead and uses a Private or Unlisted stream; Twitch has no private streams, so use its bandwidth-test mode. Use RTMPS, the encrypted connection, if the platform offers it. SRT only helps if the platform accepts it",
          "Projector and devices for the lab (one per pair)",
          "Printed worksheet",
        ],
        plan60: [
          { minutes: 5, label: "Chat says LAG", stepKeys: ["live-open"], how: "Read the open. Ask: the game's fine, so what's lagging?" },
          { minutes: 15, label: "Go Live lab", stepKeys: ["live-see"], how: "Pairs go live on 10 Mbps, then handle the busy network. Swap drivers halfway." },
          { minutes: 30, label: "Build the stream", stepKeys: ["live-real"], how: "Each crew builds its scene on its own rig: sources, mic levels, bitrate from session 5's upload. Test by recording locally and watching it back." },
          { minutes: 10, label: "Close", stepKeys: ["live-back", "live-mission"], how: "Read the return and the mission." },
        ],
        plan90: [
          { minutes: 5, label: "Chat says LAG", stepKeys: ["live-open"], how: "Read the open." },
          { minutes: 15, label: "Go Live lab", stepKeys: ["live-see"], how: "Pairs, one driving, one watching the meters." },
          { minutes: 15, label: "The lesson", stepKeys: ["live-lesson", "live-back"], how: "Everyone does the lesson, then read the return." },
          { minutes: 40, label: "Build the stream", stepKeys: ["live-real"], how: "Each crew builds the Game Day scene on its own rig, sets the bitrate from the venue's upload, records a test match and watches it back. Then one short private test stream from the stream PC on Forever Forward's account, started by the instructor. Point out OBS's stats as the bitrate adjusts, so they see it work." },
          { minutes: 10, label: "Bigger than a stream", stepKeys: ["live-reflect", "live-mission"], how: "Ask how a TV network streams a game to millions. Quick reflection and the mission." },
          { minutes: 5, label: "Spare", how: "For a crew still fixing audio." },
        ],
        talkingPoints: [
          "A stream is a pipeline: sources, scene, encoder, upload, server, viewers.",
          "Your game can be perfect while your stream stutters. They're different things.",
          "Bitrate has to fit the upload with room to spare.",
          "Clear audio matters more than a sharp picture. People leave streams they can't hear.",
          "The stream key is a password. Never show it on screen.",
        ],
        discussion: [
          "What makes you leave a stream after ten seconds?",
          "Why does the stream key have to stay secret?",
          "What would you put on screen during Game Day besides the game?",
          "How do you think a TV network streams the same game to millions at once?",
        ],
        debriefs: [
          {
            stepKey: "live-see",
            ask: ["What made frames drop?", "When the network got busy, what did you change first, and why?"],
            lookFor: "They tie dropped frames to bitrate above the upload, let OBS's dynamic bitrate drop it live (or stop and restart lower), know a cable belongs on the stream PC before going live (switching mid-stream drops it for a few seconds), and say what SRT and a bigger buffer trade off.",
          },
        ],
        labCoaching: [
          {
            stepKey: "live-see",
            commonMistakes: [
              { mistake: "Raising the bitrate to make a dropping stream look better.", say: "Is the problem the picture, or that it can't fit through the upload?" },
              { mistake: "Looking at download speed to pick the bitrate.", say: "Which way is the stream going: in, or out?" },
            ],
          },
          {
            stepKey: "live-real",
            commonMistakes: [
              { mistake: "Mic levels in the red.", say: "Red means it's at the edge of clipping, so voices will crackle. Talk normally and turn the mic down until it stays in the yellow." },
              { mistake: "Showing the settings page with the stream key on the projector.", say: "That key is a password. Close it, and the instructor will reset it." },
            ],
          },
        ],
        sensitive: [
          CARE.private,
          CARE.disclosure,
          CARE.noData,
          "Teens never stream on their own accounts in class. The media release from a parent or guardian covers face, voice and first name on stream and in recordings. Without one, a teen stays off camera and off mic, with jobs behind the scenes. Overlays show first names or a chosen handle only, never schools or last names.",
          "Before any public stream: the platform's chat filter at its strictest, a blocked-words list, followers-only and slow mode on, links blocked. A staff member moderates chat. Teens never moderate it, and chat never shows on the projector or the stream.",
          "Clips are off. Decide beforehand whether the recording is kept, and take it down within 24 hours if a family asks.",
        ],
        followUp: "Open next session by asking who watched a stream at home and noticed its bitrate or delay. Then: 'You can build it, network it, lock it and stream it. Now run the whole show.'",
        worksheet: {
          title: "Go live",
          intro: "No screen needed.",
          prompts: [
            {
              kind: "write",
              text: "Put the stream's path in order: viewers, encoder, sources, upload, scene, server.",
              lines: 2,
              answer: "Sources, scene, encoder, upload, server, viewers.",
            },
            {
              kind: "write",
              text: "Upload is 12 Mbps. What's your bitrate ceiling?",
              lines: 2,
              answer: "About 9 Mbps, three quarters of 12.",
            },
            {
              kind: "write",
              text: "The game is smooth but viewers see stutter. What's wrong, and what do you change?",
              lines: 3,
              answer: "The bitrate is too high for the upload. Lower it: OBS's dynamic bitrate does it live, or stop and restart at a lower bitrate. Next time, put the stream PC on a cable before going live.",
            },
            {
              kind: "write",
              text: "Why does the stream key stay off the projector?",
              lines: 2,
              answer: "It works like a password: anyone with it can stream to your channel.",
            },
          ],
        },
      },
      items: [
        ...loop("live", {
          open: {
            title: "Chat says LAG",
            body: `The match on your screen is perfect. Smooth, sharp, every frame. And chat is spamming "LAG" and "frozen."

The game and the stream are two different things. Your rig can be fine while your stream falls apart on the way out.

On Game Day, your crew's stream is how the whole community watches. Learn the path it takes.`,
          },
          see: {
            title: "Go Live",
            body: "Go live on a 10 Mbps upload without dropping frames, keep it up when the venue gets busy, and keep it steady on a shaky connection.",
            scene: "go-live",
          },
          lesson: "how-live-streaming-works",
          back: {
            title: "From one stream to millions",
            body: `Your stream goes up once. The platform does the rest: it makes copies at different sizes and sends them out to everyone watching, from servers around the world.

TV networks and big events work the same way, with more cameras, backup connections and a crew watching every meter, like you will on Game Day.

> **Where this goes:** broadcast and streaming engineering. Every big game, concert and news show has a team keeping the stream alive.`,
          },
          reflect: {
            title: "Your stream",
            prompt: "On Game Day, what's the one thing you'd make sure viewers never miss?",
            quick: ["The clutch moments, in sharp video.", "The commentary, loud and clear.", "The crowd's reactions.", "The bracket and the scores."],
          },
        }),
        {
          key: "live-real",
          kind: "action",
          title: "Build the Game Day stream",
          body: "In class, your crew builds the stream on the stream PC. The instructor signs in to Forever Forward's account; the stream key never goes on the projector. Test by recording first.",
          checklist: [
            "Make a scene with the game, a camera and a mic.",
            "Set mic levels so voices sit in the yellow, never the red (red means the sound is about to distort).",
            "Set the bitrate from the venue's upload, with room to spare.",
            "Record a short test match and watch it back. Fix anything you can't hear or see.",
          ],
          proofPrompt: "What resolution, frame rate and bitrate did your crew pick, and why?",
        },
        {
          key: "live-mission",
          kind: "action",
          title: "Watch like a stream engineer",
          body: "Watch a live stream at home with someone, and look at it like the person running it would.",
          checklist: [
            "Find the stream's quality setting and see what resolutions it offers.",
            "Notice the delay: when chat asks the streamer something, count the seconds until you see them answer.",
            "Explain to someone at home why a stream can stutter when the streamer's game looks fine.",
          ],
          proofPrompt: "What resolutions did the stream offer, and about how many seconds behind was the video?",
          together: true,
        },
      ],
    },

    /* ------------------------------------------------------------------ */
    {
      key: "show",
      title: "Run the show",
      summary: "Plan Game Day, drill the failures before they happen, and host a tournament for your community.",
      coverImageUrl: "/images/programs/try-robotics.jpg",
      finished: true,
      objectives: [
        {
          key: "show.1",
          text: "Plan an event with crews, roles and a run-of-show that says who does what, when.",
          standards: ["cacte:9.0", "cacte:A8.0", "cacte:2.0"],
        },
        {
          key: "show.2",
          text: "Troubleshoot a live problem with a checklist (power, cable, address, driver, bitrate) and get the event back on track.",
          standards: ["cacte:A6.0", "cacte:5.0", "csta:HS-SYS-HW"],
        },
      ],
      contactMinutes: 40,
      ledMinutes: 90,
      guide: {
        materials: [
          "The full Game Day setup: rigs, switch, router, stream PC, cables",
          "Chart paper and markers for the run-of-show",
          "Printed troubleshooting cards (one per crew) and the bracket",
          "The Game Day games: PC games rated E or T, such as Rocket League, EA FC, Madden or Fortnite in private matches. Each needs an online account and the internet, so plan one staff-owned event account per rig per launcher",
          "The night before Game Day, staff launch every game on every rig to pull updates and confirm sign-in",
          "Venue power plan, from a walk-through at least two weeks out: a gaming rig under load draws 400 to 600 watts, so 2 or 3 rigs per standard 15-amp circuit at most. Map outlets to breakers, find the breaker panel, never plug a power strip into another, tape down or ramp every cable crossing a walkway, and give the stream PC and the network gear their own circuit",
          "Printed worksheet",
        ],
        plan60: [
          { minutes: 5, label: "Two weeks out", stepKeys: ["show-open"], how: "Read the open. Ask: what could go wrong?" },
          { minutes: 15, label: "Pick crews", stepKeys: ["show-crews"], how: "Teens pick a first and second choice. Balance the crews." },
          { minutes: 20, label: "Run-of-show", stepKeys: ["show-tourney", "show-runofshow"], how: "Read how a tournament runs and pick single or double elimination together. Each crew writes its part of the day on chart paper. Put them together on the wall." },
          { minutes: 15, label: "Failure drill", stepKeys: ["show-drills"], how: "Break one thing (pull a cable, change an address). The right crew finds and fixes it against the clock." },
          { minutes: 5, label: "Close", stepKeys: ["show-gameday"], how: "Read the Game Day checklist out loud." },
        ],
        plan90: [
          { minutes: 5, label: "Two weeks out", stepKeys: ["show-open"], how: "Read the open. List everything that could go wrong on the board." },
          { minutes: 15, label: "Pick crews", stepKeys: ["show-crews"], how: "First and second choices; balance the crews." },
          { minutes: 25, label: "Run-of-show", stepKeys: ["show-tourney", "show-runofshow"], how: "Read how a tournament runs and agree the rules and bracket type. Each crew writes its part. Put the whole day together on the wall and walk through it minute by minute." },
          { minutes: 35, label: "Failure drills", stepKeys: ["show-drills"], how: "Three rounds: a rig won't boot, a rig can't see the lobby, the stream drops frames. Time each fix and post it." },
          { minutes: 10, label: "Close", stepKeys: ["show-reflect", "show-gameday"], how: "Final reflection, then the Game Day checklist." },
        ],
        talkingPoints: [
          "Every event that looks easy was planned minute by minute.",
          "Each crew owns its part of the day, and knows who to call when something breaks.",
          "Things will break. Crews that drilled the fix stay calm and fix it.",
          "You built every piece of this. Game Day is you showing your community what you can do.",
        ],
        discussion: [
          "What's the one thing most likely to go wrong on Game Day?",
          "What makes a good host on a mic?",
          "How do you keep a game fun for people who lose in the first round?",
          "Who would you invite to see what you built?",
        ],
        debriefs: [],
        labCoaching: [
          {
            stepKey: "show-drills",
            commonMistakes: [
              { mistake: "Swapping parts before checking cables.", say: "Cheap and quick first. Power, cable, address, then the rest." },
              { mistake: "Everyone crowding the broken rig.", say: "Whose crew owns this? Everyone else, keep your station running." },
            ],
          },
        ],
        sensitive: [
          CARE.private,
          CARE.disclosure,
          CARE.noData,
          CARE.hardware,
          CARE.staffing,
          "Game Day uses games rated E or T only. Every player under 18 registers with a parent or guardian's OK, and players under 13 take part with a guardian there.",
          "Event accounts: no payment method saved, purchases locked in the parental controls, voice and text chat off, private or custom matches only (never public matchmaking), and no pack or card-opening modes.",
          "Entry is free. Prizes are announced beforehand and are items or gift cards, never game currency for anyone's personal account. No betting and no paid re-entries.",
          "No teen collects money, prizes or players' personal details. Staff handle sign-ups, check-in, vendors, prizes and the stream chat.",
          "Some teens don't want a mic or a public role. Every crew has jobs off camera.",
        ],
        followUp: "After Game Day, hold a short debrief: what broke, who fixed it, and what you'd do differently. Then point teens to Future Tech Lab, school esports and CTE pathways.",
        worksheet: {
          title: "Run the show",
          intro: "No screen needed.",
          prompts: [
            {
              kind: "match",
              text: "Match each crew to its job.",
              items: ["Rig crew: keeps every machine running", "Network crew: keeps every rig in the lobby", "Stream crew: keeps the stream live and clear", "Hosts: run the bracket and the mic"],
              answer: "Already paired. Ask each teen which crew they're on and one thing their crew checks first.",
            },
            {
              kind: "write",
              text: "A rig drops out of the lobby mid-match. Write the first three checks, in order.",
              lines: 3,
              answer: "The cable and the switch light, the rig's address with ipconfig, then a ping to another rig.",
            },
            {
              kind: "write",
              text: "The stream starts dropping frames. What does the stream crew do?",
              lines: 2,
              answer: "Check OBS's stats, let dynamic bitrate drop it or restart at a lower bitrate, and tell the hosts if a quick restart is needed. (The stream PC was on a cable before going live.)",
            },
            {
              kind: "write",
              text: "Write one line of the run-of-show for your crew: the time, what happens and who does it.",
              lines: 2,
              answer: "Any clear line with a time, an action and a person or crew, like '12:00, rigs on and in the lobby, rig crew'.",
            },
          ],
        },
      },
      items: [
        {
          key: "show-open",
          kind: "segment",
          role: "open",
          title: "Two weeks out",
          body: `Game Day is two weeks away. The community's coming. Vendors are bringing food and prizes. Players are signing up.

You've built the rigs, cabled the LAN, locked the network and set up the stream. Now it all has to work at once, in front of people, for hours.

That doesn't happen by luck. It happens with crews, a plan and practice.`,
        },
        {
          key: "show-crews",
          kind: "action",
          title: "Pick your crew",
          body: "Every person is on a crew, and every crew owns part of the day. There are jobs on and off camera.",
          checklist: [
            "Rig crew: every machine on, updated and in the lobby.",
            "Network crew: the switch, the router, every address, and the guest Wi-Fi.",
            "Stream crew: OBS, cameras, mic levels and the bitrate.",
            "Hosts: the bracket (the chart of who plays who), the mic and keeping players moving.",
            "Hospitality: welcome players and work with staff and vendors.",
          ],
          proofPrompt: "Which crew are you on, and what's the first thing your crew checks on Game Day?",
        },
        {
          key: "show-tourney",
          kind: "segment",
          role: "return",
          title: "How a tournament runs",
          body: `Every tournament runs on a few simple pieces:

- **Check-in.** Players sign in when they arrive. No-shows come off the bracket before the first match.
- **The bracket.** A chart of who plays who, round by round. In **single elimination**, lose once and you're out. In **double elimination**, you get a second chance in a losers' bracket.
- **Seeding.** Who plays who in round one. Random is fine for a community event.
- **Rules.** Match length, the game settings, what happens if a rig crashes mid-match (usually a restart from the start), and who makes the call when there's a dispute: the head host.

Write them down and read them out before the first match.`,
        },
        {
          key: "show-runofshow",
          kind: "action",
          title: "Write the run-of-show",
          body: "A run-of-show is the minute-by-minute plan for the day: what happens, when, and who does it. Each crew writes its part. Then you put them together.",
          checklist: [
            "Set-up time: when each crew arrives and what it sets up.",
            "Doors open, check-in and the first matches.",
            "Breaks, food and the finals.",
            "Teardown: who packs what.",
          ],
          proofPrompt: "Write one line of your crew's run-of-show: the time, what happens and who does it.",
        },
        {
          key: "show-drills",
          kind: "action",
          title: "Failure drills",
          body: `Your instructor breaks something. Your crew finds it and fixes it against the clock, with the checklist, cheapest checks first.

**The checklists, cheapest first:**
- **No picture:** the two-minute fix from chapter 2.
- **Out of the lobby:** the cable and switch light, the address, then a ping.
- **Stream dropping frames:** OBS's stats, the bitrate, the cable.

Then ask for help.`,
          checklist: [
            "Drill 1: a rig won't show a picture.",
            "Drill 2: a rig can't see the lobby.",
            "Drill 3: the stream starts dropping frames. Open OBS's stats (View, then Stats). Dropped frames mean the upload can't keep up, so lower the bitrate. Skipped frames mean the stream PC can't keep up, so lower the resolution or frame rate.",
          ],
          proofPrompt: "Which drill took your crew longest, and what was the fix?",
        },
        {
          key: "show-gameday",
          kind: "action",
          title: "Game Day",
          body: "Host the Forever Forward Esports Tournament for your community. Your crew owns its part. Staff back you up, and you do the fixing.",
          checklist: [
            "Arrive at your crew's set-up time and run your checklist.",
            "Every rig in the lobby, the stream live and clear, guests on the guest Wi-Fi.",
            "Fix whatever breaks, cheapest checks first.",
            "Tear down, and debrief: what broke, who fixed it, what you'd change.",
          ],
          proofPrompt: "What broke on Game Day, and how did your crew fix it?",
        },
        {
          key: "show-reflect",
          kind: "reflection",
          title: "What's next",
          prompt: "You built it, networked it, streamed it and ran the show. Which part do you want to keep doing?",
          quick: ["Building and fixing rigs.", "Networks.", "Streaming and broadcast.", "Running events."],
        },
      ],
    },

  ],
};
