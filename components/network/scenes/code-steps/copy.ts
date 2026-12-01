// Every learner-facing word in "Put the steps in order", grouped by where it
// shows up. Plain and short, so it can be translated later. The maps and the
// programs themselves are data and live in model.ts.

import type { Blocker, CardKind, Failure, MissionId, StepEvent, TileKind } from "./model";

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const COPY = {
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
      hint: "Count the tiles. The robot does exactly what the cards say, in order, and nothing else.",
    },
    loop: {
      tab: "2. Three doors",
      title: "Mission 2: three doors in a row",
      goal: "Pick up all three packages, then leave one at each door. Use a Repeat card so you don't write the same steps three times.",
      hint: "What do you do at each door? Put those cards inside Repeat 3 times.",
    },
    decision: {
      tab: "3. Road closed",
      title: "Mission 3: road closed",
      goal: "The road north is closed. Get the package to the door, and use the If card so the robot checks the road for itself.",
      hint: "Put the If card where the robot reaches the cones. Or put it inside a Repeat with Move forward.",
    },
    bug: {
      tab: "Find the bug",
      title: "Find the bug",
      goal: "This program was meant to deliver the package. One card says something other than what was meant. Run it, watch where it goes wrong, and fix that card.",
      hint: "The step where it crashes isn't always the step that's wrong. Look at the step just before.",
    },
  } satisfies Record<MissionId, { tab: string; title: string; goal: string; hint: string }>,

  tasks: {
    sequence: "Deliver one package, step by step",
    loop: "Deliver to three doors with a loop",
    decision: "Get round the closed road with an if",
    debug: "Find and fix the bug",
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
    tapRobot: "Tap the robot to run one card at a time. Tap any tile to see what's there.",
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
    tapToStep: "Tap to step",
    done: "Delivered",
  },

  diagram: {
    gridLabel: "The city grid. Use the arrow keys to look at each tile.",
    gridHelp: "Arrow keys move the tile cursor. The faint line is the route your program will take.",
    tile: (name: string, what: string) => `${name}: ${what}.`,
    door: (n: number | null) => (n === null ? "Door" : `Door ${n}`),
  },

  challenge: {
    readyTitle: "Challenge: fix three bugs",
    readyIntro: (seconds: number) => `Three programs, each with one card that's wrong. Run each one, find the bug, fix it, and get the package delivered. You have ${seconds} seconds.`,
    readyRules: (penalty: number) => `Every run that fails costs ${penalty} seconds, so watch closely before you run again.`,
    start: "Start the clock",
    left: (s: number) => `${s}s left`,
    bugOf: (n: number, total: number) => `Bug ${n} of ${total}`,
    penalty: (s: number, runs: number) => `+${s}s for ${runs} failed ${plural(runs, "run", "runs")}`,
    fixed: "Fixed. On to the next one.",
    wonTitle: (s: number) => `Three bugs fixed in ${s} seconds`,
    wonPenalty: (s: number, runs: number) => `That includes ${s} seconds for ${runs} failed ${plural(runs, "run", "runs")}.`,
    wonWhy: "Each program did exactly what it said. The bug was always one card saying something other than what was meant.",
    again: "Run it again",
    lostTitle: "Out of time",
    lostWhy: "Slow down on the next try: run it once, watch where the robot goes wrong, and look at the card just before.",
    tryAgain: "Try again",
  },
} as const;
