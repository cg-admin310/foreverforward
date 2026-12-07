// Every learner-facing word in "Put the steps in order", grouped by where it
// shows up. Plain and short, so it can be translated later. The maps and the
// programs themselves are data and live in model.ts.

import type { Blocker, CardKind, Failure, MissionId, StepEvent, TileKind } from "./model";

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const COPY = {
  /** One line about the member's own life, and one thing to try tonight. */
  why: "This is all code is: exact steps, in order.",
  takeaway: "Write the exact steps for one thing you do every morning.",

  title: {
    explore: "Put the steps in order",
    challenge: "Fix the bugs",
  },

  cards: {
    forward: "Move forward",
    left: "Turn left",
    right: "Turn right",
    pickup: "Pick up",
    dropoff: "Drop off",
    repeat: "Repeat 3 times",
    ifBlocked: "If the road is blocked: turn right",
  } satisfies Record<CardKind, string>,

  /** Short card names for the 3D pill over the robot (four words at most). */
  short: {
    forward: "Move forward",
    left: "Turn left",
    right: "Turn right",
    pickup: "Pick up",
    dropoff: "Drop off",
    repeat: "Repeat",
    ifBlocked: "Road blocked?",
  } satisfies Record<CardKind, string>,

  missions: {
    sequence: {
      tab: "1. Deliver",
      title: "Mission 1: one package",
      goal: "Drive to the package, pick it up, and drop it off at the lit door. Every card is one exact step.",
      prompt: "Get the package to the lit door. Count the tiles: each Move forward is one.",
      hint: "Count the tiles. Each Move forward is one tile, and the numbers on the route count your moves.",
    },
    loop: {
      tab: "2. Three doors",
      title: "Mission 2: three doors in a row",
      goal: "Pick up all three packages, then leave one at each door. Use a Repeat card so you don't write the same steps three times.",
      prompt: "Deliver to all three doors, with a Repeat card.",
      hint: "What do you do at each door? Put those cards inside Repeat 3 times.",
    },
    decision: {
      tab: "3. Road closed",
      title: "Mission 3: road closed",
      goal: "The road north is closed. Get the package to the door, and use the If card so the robot checks the road for itself.",
      prompt: "Get round the closed road to the door, with the If card.",
      hint: "Put the If card where the robot reaches the cones. Or put it inside a Repeat with Move forward.",
    },
    bug: {
      tab: "Find the bug",
      title: "Find the bug",
      goal: "This program was meant to deliver the package. One card says something other than what was meant. Run it, watch where it goes wrong, and fix that card.",
      prompt: "Run it, see where it goes wrong, and fix that one card.",
      hint: "The step where it crashes isn't always the step that's wrong. Look at the step just before.",
    },
  } satisfies Record<MissionId, { tab: string; title: string; goal: string; prompt: string; hint: string }>,

  /** What to do next, one line, above the stage. */
  prompt: {
    empty: "Add your first card in Your program.",
    guess: "Make your guess, then press Run.",
    prove: "Fix the program by reading it, then press Run. One run counts.",
    next: "Done. Press Next mission.",
    allDone: "Every mission done. Try one again with fewer cards.",
    challenge: "Run it, find the wrong card, and fix it.",
    challengeFixed: "Fixed. Press the button for the next bug.",
    challengeReady: "Press Start the clock in the panel.",
  },

  /** "I know this. Prove it": one honest line per task. */
  proved: {
    sequence: "You proved it straight away: you read a program card by card and saw where it would go.",
    loopOrIf: "You proved it straight away: you got the package round the closed road.",
    debug: (line: string) => `You proved it straight away, without a test run. ${line}`,
    bugFail: "You proved it straight away: you saw where it would go wrong by reading it, before running it.",
    bugIfNot: "You proved it straight away: you fixed it by reading the cards, without a test run.",
    failed: "That run didn't deliver. Carry on step by step: watch where it goes wrong.",
  },

  /** Verdicts on the stage. */
  notice: {
    failed: (what: string, why: string) => `${what} ${why}`,
    challengeWrong: "That run didn't deliver, so it counts as a wrong move.",
  },

  /** The checklist. The "Find the bug" setup (`mission: "bug"`) has its own three, all on that one program. */
  tasks: {
    sequence: "Deliver one package, step by step",
    loopOrIf: "Deliver with a Repeat or an If card",
    debug: "Find and fix the bug",
    bugFail: "Run the program and see where it goes wrong",
    bugIf: "Fix it again with the If card, so it checks the road",
  },

  /** What the learner did, for the "What you just proved" card, from the run that ticked each task. */
  proofs: {
    sequence: (cards: number, door: string) =>
      `You delivered the package to the door at ${door} with ${cards} cards, each one exact step, in order.`,
    loop: (cards: number, steps: number) =>
      `You delivered to all three doors with a Repeat card: ${cards} cards ran ${steps} steps.`,
    decision: (at: string | null, door: string) =>
      at
        ? `You got the package round the closed road to ${door}: at ${at} your If card checked the road, found it blocked and turned right.`
        : `You got the package round the closed road to ${door} with an If card in your program.`,
    fixedCard: (n: number, from: string, to: string, door: string) =>
      `You found the wrong card, changed card ${n} from "${from}" to "${to}", and the package reached the door at ${door}.`,
    fixed: (steps: number, door: string) => `You fixed the program, and the package reached the door at ${door} in ${steps} steps.`,
    wentWrong: (step: number, what: string) => `You ran the program and saw it go wrong at step ${step}: ${what}.`,
    bugIf: (at: string | null) =>
      at
        ? `You fixed it with the If card too: at ${at} the robot checked the road, found it closed and turned right on its own.`
        : "You fixed it with the If card in the program too.",
    /** How a run went wrong, for the middle of the "go wrong" sentence. */
    wrong: {
      crash: (what: string) => `it drove into ${what}`,
      noPackage: "it tried to pick up where there was no package",
      notADoor: "it dropped the package where there's no door",
      alreadyDelivered: "it tried to deliver to the same door twice",
      emptyHands: "it tried to drop off with nothing to carry",
      unfinished: "the cards ran out before the package was delivered",
      tooLong: "it kept repeating until it was stopped",
    } satisfies Record<Failure, unknown>,
  },

  /** The guess before running the "Find the bug" program as written. */
  predict: {
    question: "Run these steps as written: will the package reach the door?",
    options: [
      { id: "yes", label: "Yes, it gets there" },
      { id: "crash", label: "No, it crashes on the way" },
      { id: "short", label: "No, it stops short of the door" },
    ],
    answer: "crash",
    explain:
      "Card 5 turns the robot left, toward the park, so the next Move forward drives straight into it. The computer did exactly what the card said.",
  },

  toolbar: {
    missions: "Missions",
    reset: "Start over",
    cards: (n: number) => `${n} ${plural(n, "card", "cards")}`,
  },

  tray: {
    heading: "Your program",
    empty: "No cards yet. Add one below.",
    add: "Add a card",
    inside: "Inside the repeat",
    addInside: "Add a step inside",
    full: "That's as many cards as fit.",
    moveUp: (n: number) => `Move card ${n} up`,
    moveDown: (n: number) => `Move card ${n} down`,
    remove: (n: number) => `Remove card ${n}`,
    cardLabel: (n: number) => `Card ${n}`,
    innerLabel: (n: number, k: number) => `Card ${n}, step ${k} inside the repeat`,
    innerUp: (n: number, k: number) => `Move step ${k} of card ${n} up`,
    innerDown: (n: number, k: number) => `Move step ${k} of card ${n} down`,
    innerRemove: (n: number, k: number) => `Remove step ${k} of card ${n}`,
    drag: "Drag to reorder",
    now: "Running",
    wrong: "Went wrong here",
    run: "Run",
    step: "Step",
    stop: "Stop",
    locked: "Start the clock to edit.",
    lockedFixed: "Fixed. Move on to the next bug.",
    predictFirst: "Make your guess first",
    addFirst: "Add a card first",
    clockFirst: "Start the clock first",
    fixedFirst: "Go to the next bug",
  },

  panel: {
    words: "In the lesson's words",
    code: "Here is your program as code",
    codeEmpty: "# Add cards and the code appears here",
    stepTitle: (n: number, card: string) => `Step ${n}: ${card}`,
    pass: (pass: number) => `Time ${pass} of 3 around the repeat.`,
    delivered: "Delivered",
    deliveredBut: "Delivered, but not with the right card",
    needsRepeat: "It works, and that counts for a lot. Now do it with a Repeat card: put the steps you do at each door inside it, so you write them once.",
    needsIf: "It works because you already knew the road was closed. Use the If card instead, so the robot checks the road and decides for itself.",
    next: "Next mission",
    again: "Run it again",
    stoppedAt: (n: number) => `Stopped at step ${n}`,
    debugTip: "Debugging means running it, comparing what happened with what you meant, and tracing back to the card that's wrong. Fix it, then run again.",
    unfinishedTitle: "The program ran out of cards",
    tapRobot: "Press Step to run one card at a time. Tap any tile to see what's there.",
    allDone: "All four done. You built programs from exact steps, saved work with a loop, let the robot decide with an if, and fixed a bug by watching it run.",
  },

  /** What each concept is, in the words the lesson uses. */
  concepts: {
    sequence: { word: "Sequence", meaning: "A program is exact steps, done in order. Change the order and you change what happens." },
    loop: { word: "Loop", meaning: "Repeats steps, so you write them once." },
    decision: { word: "Decision", meaning: "An if checks something and only acts when it's true." },
    bug: { word: "Bug", meaning: "A step that says something other than what you meant." },
    debugging: { word: "Debugging", meaning: "Run it, watch, find the step that's wrong, fix it." },
  },

  /** Lit by these card kinds or outcomes while a program runs. */
  wins: {
    sequence: "Every card ran in order, exactly as written. That's all a program is: a list of exact steps.",
    loop: "The Repeat card ran its steps three times. One loop did the work of six cards.",
    decision: "The If card checked the road. It was blocked, so the robot turned. If the cones are gone tomorrow, the same program drives straight on.",
    bug: "Fixed. You ran it, watched where it went wrong, traced it to one card and changed it. That's debugging.",
  } satisfies Record<MissionId, string>,

  events: {
    move: (at: string) => `Move forward: now at ${at}.`,
    turnLeft: (dir: string) => `Turn left: now facing ${dir}.`,
    turnRight: (dir: string) => `Turn right: now facing ${dir}.`,
    pickup: (n: number) => `Pick up: carrying ${n} ${plural(n, "package", "packages")}.`,
    dropoff: (left: number) => `Drop off: delivered. ${left ? `${left} still to go.` : "All delivered."}`,
    checkTurn: "Road blocked? Yes, so turn right.",
    checkClear: "Road blocked? No, so do nothing.",
  } satisfies Record<StepEvent, unknown>,

  start: (at: string, dir: string) => `Ready at ${at}, facing ${dir}.`,

  facing: ["north", "east", "south", "west"],

  failures: {
    crash: (what: string) => `Crash: it drove into ${what}.`,
    noPackage: "Pick up: there's no package here.",
    notADoor: "Drop off: this isn't a delivery door.",
    alreadyDelivered: "Drop off: this door already has its package.",
    emptyHands: "Drop off: it isn't carrying anything.",
    unfinished: "The cards ran out before every package was delivered.",
    tooLong: "The program ran too long, so it was stopped.",
  } satisfies Record<Failure, unknown>,

  /** The short version for the 3D pill. */
  failShort: {
    crash: "Crashed",
    noPackage: "No package here",
    notADoor: "Not a door",
    alreadyDelivered: "Already delivered",
    emptyHands: "Nothing to drop",
    unfinished: "Ran out of cards",
    tooLong: "Stopped",
  } satisfies Record<Failure, string>,

  blockers: {
    building: "a building",
    park: "the park",
    cones: "the road closure",
    edge: "the edge of the city",
  } satisfies Record<Blocker, string>,

  failWhy: {
    crash: "The robot did exactly what the card said and drove forward. The road wasn't there.",
    noPackage: "Packages wait at the pickup spot. The robot was somewhere else when it tried to pick up.",
    notADoor: "The robot dropped the package where there's no door. Check how many steps it took first.",
    alreadyDelivered: "That door already got its package.",
    emptyHands: "It had nothing to drop. Did it pick up first?",
    unfinished: "Nothing crashed, but the program ended early. Add the steps that are missing.",
    tooLong: "Something keeps repeating. Check what's inside your Repeat card.",
  } satisfies Record<Failure, string>,

  tiles: {
    road: "Road",
    building: "Building",
    park: "Park",
    cones: "Road closed",
    depot: "Package pickup",
    door: "Delivery door",
    start: "Robot start",
  } satisfies Record<TileKind, string>,

  stage: {
    label: (mission: string) => `${mission}. A delivery robot on a small city grid of roads, buildings and a park.`,
    done: "Delivered",
  },

  diagram: {
    gridLabel: "The city grid. Use the arrow keys to look at each tile.",
    gridHelp: "Arrow keys move the tile cursor. The faint line is the route your program will take; the numbers count its moves.",
    gridHelpTouch: "Tap a tile to see what's there. The faint line is the route your program will take; the numbers count its moves.",
    tile: (name: string, what: string) => `${name}: ${what}.`,
    door: (n: number | null) => (n === null ? "Door" : `Door ${n}`),
  },

  challenge: {
    readyTitle: "Challenge: fix three bugs",
    readyIntro:
      "Three programs, one on each map, and each has one card that's wrong. Run each one, find the bug, fix it, and get the package delivered.",
    readyRules: "A run that doesn't deliver counts as a wrong move, so watch closely before you run again.",
    bugOf: (n: number, total: number) => `Bug ${n} of ${total}`,
    nextBug: (n: number, total: number) => `On to bug ${n} of ${total}`,
    fixed: "Fixed. On to the next one.",
    wrongRun: "That run didn't deliver, so it counts as a wrong move.",
    hint: "Show me the wrong card",
    /** The hint: the card that's wrong, glowing in the tray. */
    hintCard: (n: number, step: number | null) =>
      `${step === null ? `Card ${n}` : `Step ${step} inside card ${n}`} is the one that's wrong. It's glowing in your program. Change it, move it or take it out, then run again.`,
    wonFixes: "What you fixed:",
    fixCard: (bug: number, card: number, from: string, to: string) => `Bug ${bug}: card ${card}, from "${from}" to "${to}".`,
    fixInside: (bug: number, card: number) => `Bug ${bug}: the steps inside card ${card}.`,
    fixRemoved: (bug: number, steps: number) => `Bug ${bug}: took out the card that didn't belong, and it delivered in ${steps} steps.`,
    fixOther: (bug: number, steps: number) => `Bug ${bug}: rewrote it, and it delivered in ${steps} steps.`,
    wonWhy: "Each program did exactly what it said. The bug was always one card saying something other than what was meant.",
    lostWhy: "Slow down next time: run it once, watch where the robot goes wrong, and look at the card just before.",
    lostNext: "The next round has three new bugs.",
  },
} as const;

/** The result card a learner can show someone once the checklist is done (scenes/share-card.ts). */
export const SHARE = {
  headline: "Found and fixed the bug",
};
