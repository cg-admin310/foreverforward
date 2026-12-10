// Every word a learner reads in "Sense, decide, act", in one place and grouped
// by where it shows up, so the scene can be translated without touching its
// logic. Plain strings where nothing changes; small functions where a number
// or a name is dropped into the sentence. Wording is for ages 13 and up.

/**
 * The numbers the words quote. The simulation reads its thresholds from here
 * (see ROBOT in model.ts), so what a sensor card says and when a rule fires
 * can't drift apart.
 */
export const QUOTED = {
  /** Nearer than this, in centimeters, counts as "close ahead". */
  closeCm: 20,
  /** The light sensor reading, out of 100, that counts as seeing the light. */
  lightSees: 90,
  /** The lowest reading at which the light sensor can tell which side is brighter. */
  lightSide: 10,
};

export const COPY = {
  scene: {
    title: "Sense, decide, act",
  },

  /**
   * What a rule can check. `mid` is for the middle of a sentence; `read` is
   * what the sensor read when the rule fired, for after a run.
   */
  conditions: {
    close: {
      label: "Something is close ahead",
      mid: "something is close ahead",
      read: `the distance sensor read under ${QUOTED.closeCm} cm`,
      help: `The distance sensor, on the nose, sees something nearer than ${QUOTED.closeCm} cm.`,
    },
    lineLeft: {
      label: "Left eye sees the line",
      mid: "the left eye sees the line",
      read: "the left line sensor was over the line",
      help: "The left eye is a line sensor under the front, looking down at the mat.",
    },
    lineRight: {
      label: "Right eye sees the line",
      mid: "the right eye sees the line",
      read: "the right line sensor was over the line",
      help: "The right eye is a line sensor under the front, looking down at the mat.",
    },
    light: {
      label: "Light is straight ahead",
      mid: "the light is straight ahead",
      read: `the light sensor read ${QUOTED.lightSees} or more`,
      help: `The light sensor, on the mast, reads ${QUOTED.lightSees} or more out of 100.`,
    },
    lightLeft: {
      label: "Light is brighter on the left",
      mid: "the light is brighter on the left",
      read: "the light sensor read brighter on the left",
      help: "The light sensor can tell the lamp is off to the left.",
    },
    lightRight: {
      label: "Light is brighter on the right",
      mid: "the light is brighter on the right",
      read: "the light sensor read brighter on the right",
      help: "The light sensor can tell the lamp is off to the right.",
    },
    bump: {
      label: "Bumper is pressed",
      mid: "the bumper is pressed",
      read: "the bump switch was pressed",
      help: "The bump switch behind the bumper: it has already touched something.",
    },
  },

  /** What a rule can do. `mid` is for the middle of a sentence. */
  actions: {
    forward: { label: "Drive forward", mid: "drive forward" },
    left: { label: "Turn left", mid: "turn left" },
    right: { label: "Turn right", mid: "turn right" },
    stop: { label: "Stop", mid: "stop" },
    back: { label: "Back up", mid: "back up" },
  },

  /** The kinds of sensor, as listed under "sensors your rules have used". */
  kinds: {
    distance: "distance",
    line: "line",
    light: "light",
    bump: "bump",
  },

  missions: {
    wall: {
      title: "Stop before the wall",
      goal: "Drive toward the wall and stop before you touch it.",
      hint: `Use the distance sensor: when something is close ahead (under ${QUOTED.closeCm} cm), stop. Otherwise, drive forward.`,
    },
    line: {
      title: "Follow the line",
      goal: "Follow the dark line all the way to its end.",
      hint: "The two eyes sit either side of the line. When the left eye sees it, the line is drifting left, so turn left. Same on the right.",
    },
    light: {
      title: "Find the light",
      goal: "Drive to the glowing lamp.",
      hint: "When the light is straight ahead, drive forward. When it's brighter on the left, turn left; on the right, turn right.",
    },
    challenge: {
      title: "Reach the light, touch nothing",
      goal: "Get to the light without touching a wall or the block. A rule that reads the light sensor has to fire on the way.",
      hint: "The block hides the light at first. Drive forward, turn away when something is close, and turn toward whichever side the light is brighter on.",
    },
  },

  /**
   * How a run ended. Nothing here is a fixed verdict: model.ts puts each
   * sentence together from what happened in that run (which rules fired, what
   * the sensors read, what the robot touched).
   */
  outcomes: {
    /** What the robot can run into. */
    things: { wall: "wall", block: "block" },

    /** Why it did the last thing it did. */
    whyRule: (n: number, read: string, action: string) => `Rule ${n} fired when ${read}, and told it to ${action}.`,
    whyDefault: (action: string) => `No rule was true, so the default told it to ${action}.`,

    /** Which rules fired over the whole run. The first item is a "first", the rest are "next". */
    firedFirst: (n: number, count: number) => `rule ${n} fired on ${count}`,
    firedNext: (n: number, count: number) => `rule ${n} on ${count}`,
    fired: (list: string, total: number) => `Out of ${total} trips around the loop, ${list}.`,
    firedNone: (total: number, action: string) =>
      `No rule fired on any of its ${total} trips around the loop, so it did the default the whole way: ${action}.`,
    /** "a", "a and b", "a, b and c". */
    list: (items: string[]) =>
      items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`,

    /* -- Touching something, where that ends the run -- */
    hitTitle: (thing: string) => `It hit the ${thing}`,
    touchedTitle: (thing: string) => `It touched the ${thing}`,
    touchedAfter: (thing: string, seconds: string) => `It touched the ${thing} after ${seconds} seconds.`,
    noDistanceRule: (thing: string) => `No rule checks the distance sensor, so nothing warned it the ${thing} was close.`,
    distanceNeverFired: (n: number) => `Rule ${n} checks the distance sensor, but it never fired before the touch.`,
    backedIn: "The distance sensor only looks forward, and it was backing up.",
    distanceFiredAnyway: (n: number, action: string) =>
      `Rule ${n} did fire when something was close and told it to ${action}, but that didn't keep it clear.`,
    notClear: (thing: string) => `That wasn't enough to keep it clear of the ${thing}.`,

    /* -- Stop before the wall -- */
    stoppedTitle: (thing: string) => `Stopped before the ${thing}`,
    stopped: (gap: string, thing: string) => `It stopped ${gap} from the ${thing} without touching it.`,
    stoppedOpenTitle: "It stopped out in the open",
    stoppedOpen: (range: string) => `It stopped with ${range} ahead, so it never got near the wall.`,
    wentNowhereTitle: "It never really went anywhere",
    neverMoved: "It never moved.",
    stoppedAfter: (gap: string) => `It stopped after only ${gap}.`,
    driveFirst: "Let it drive up to the wall first.",
    neverStoppedTitle: "It never stopped",
    neverStopped: (seconds: number) => `It ran for ${seconds} seconds without stopping or touching anything.`,
    noStopRule: "No rule tells it to stop.",
    stopNeverFired: (n: number) => `Rule ${n} would stop it, but it never fired.`,

    /* -- Follow the line -- */
    followedLineTitle: "It followed the line to the end",
    followedLine: (seconds: string) => `It reached the end of the line in ${seconds} seconds.`,
    lostLineTitle: "It lost the line",
    lostLine: (seconds: string, cm: number) => `After ${seconds} seconds it was more than ${cm} cm from the tape.`,
    noLineRule: "No rule reads a line sensor, so it couldn't tell where the tape was.",
    lineTip: "Try turning toward whichever line sensor sees the line.",

    /* -- Find the light, and the challenge -- */
    foundLightTitle: "It found the light",
    reachedLightTitle: "It reached the light",
    reachedLight: (seconds: string) => `It reached the light in ${seconds} seconds.`,
    reachedBlind: (seconds: string) =>
      `It reached the light in ${seconds} seconds, but no rule that reads the light sensor fired, so it wasn't steering by the light. Move the lamp and see if it still gets there.`,
    challengeDoneTitle: "Reached the light without touching anything",
    challengeDone: (seconds: string) => `The winning run took ${seconds} seconds, with no touches.`,
    challengeBlindTitle: "It got there without looking",
    challengeBlind:
      "It reached the light, but no rule that reads the light sensor fired, so it wasn't steering by the light. In the challenge that doesn't count. Add a rule that uses the light sensor.",
    noLightRule: "No rule reads the light sensor.",
    lightPeak: (peak: number) => `The highest the light sensor read was ${peak} of 100.`,

    /* -- Not getting anywhere -- */
    stayedPutTitle: "It stopped and stayed put",
    stayedPut: "Nothing after that got it moving again.",
    stuckTitle: (thing: string) => `It's stuck against the ${thing}`,
    stuck: (thing: string) => `It's stuck against the ${thing}.`,
    /** `who` starts the sentence: "Rule 2" or "The default". */
    keepsTelling: (who: string, action: string) => `${who} keeps telling it to ${action}.`,
    ruleName: (n: number) => `Rule ${n}`,
    defaultName: "The default",
    keepsSwitching: (actions: string) => `It keeps switching between ${actions}, and that isn't getting it free.`,
    turnAway: "Add a rule that turns it away.",
    turnOneWay: "Try turning one way only until it's clear.",
    backAndForthTitle: "It isn't getting anywhere",
    backAndForth: (actions: string) => `It keeps switching between ${actions}, so it stays on the same spot.`,

    /* -- Running out of battery -- */
    batteryTitle: "Out of battery",
    batteryLine: (seconds: number) => `It ran for ${seconds} seconds without reaching the end of the line.`,
    batteryLight: (seconds: number) => `It ran for ${seconds} seconds without reaching the light.`,
  },

  units: {
    cm: (n: number) => `${n} cm`,
    nothingWithin: (meters: number) => `nothing within ${meters} m`,
  },

  toolbar: {
    reset: "Reset",
    run: "Run",
    running: "Running",
    runAgain: "Run again",
    predictFirst: "Make your guess first",
    startFirst: "Start the clock first",
    startClock: "Start the clock",
    newRound: "New round",
    next: (title: string) => `Next mission: ${title}`,
    prove: "Prove it: reach the light",
  },

  /** The next thing to do, in one short line over the stage. */
  prompt: {
    guess: "Make your guess, then press Run.",
    addRule: "Add a rule: pick what it senses and what it does.",
    run: "Press Run and watch it sense, decide and act.",
    tryAgain: "Change a rule, then run it again.",
    next: "Done. Try the next mission.",
    allDone: "All three missions done.",
    proving: "Write rules that reach the light without touching anything, then press Run.",
    challengeReady: "Press Start the clock.",
    challengeRun: "Add rules, then press Run.",
  },

  /** The verdict on the stage after a run. */
  notice: {
    blind: "It got there, but no light rule fired, so it wasn't steering by the light. Add a rule that uses the light sensor.",
    proved: "That's the hardest one: it found a hidden light on its own.",
    wrongMove: "That counts as a wrong move: +10 s.",
  },

  panel: {
    running: "Running",
    showHint: "Show a hint",
    rulesFirst: "Your rules",
    used: (kinds: string) => `Sensors your rules have used so far: ${kinds}.`,
    loopTitle: "The loop",
    loopBody: (timesASecond: number) =>
      `About ${timesASecond} times a second, the robot reads every sensor (sense), checks your rules from the top until one is true (decide), and drives its motors (act). Then again.`,
    loopWhere:
      "Robot vacuums, warehouse robots and cars that park themselves run the same loop, with more sensors and much more complicated thinking in the middle.",
  },

  challenge: {
    blockHides: "The block hides the light from where the robot starts.",
    howItWorks:
      "Run as many times as you like; the clock keeps going. A run that touches something, gets stuck or runs out of battery is a wrong move.",
    fresh: "Every round starts with an empty program and a new layout.",
    wrongRun: "That run counts as a wrong move.",
    hint: "Which rule is missing?",
    /** What the program still needs, named as the rule to add. */
    missing: {
      close:
        "Add a rule that reads the distance sensor: when something is close ahead, turn left or turn right. That steers it around the block instead of into it.",
      closeTurn: (action: string) =>
        `Your distance rule tells it to ${action}. Make it turn left or turn right instead, so it steers around what's ahead.`,
      lightLeft: "Add a rule that reads the light sensor: when the light is brighter on the left, turn left.",
      lightRight: "Add a rule that reads the light sensor: when the light is brighter on the right, turn right.",
      otherwise: "Set Otherwise to Drive forward, so it explores until a sensor has something to say.",
      none: "Every rule it needs is there. If a run is slow or touches a wall, try turning the other way when something is close.",
    },
    wonBody: (timesASecond: number) =>
      `Nobody steered. Your rules, checked ${timesASecond} times a second, found the light and drove to it.`,
    failedBody:
      "The clock ran out before a run reached the light. Explore first: drive forward, and turn away when something is close. When the light is brighter on one side, turn that way.",
    failedNext: "The next round is a new layout, so write the rules to work wherever the lamp is.",
  },

  tasks: {
    stop: "Make it stop before the wall",
    line: "Follow the line to the end",
    light: "Find the light by steering with the light sensor",
  },

  /** "I know this. Prove it": the hardest check, straight away. */
  prove: {
    stop: (seconds: string) =>
      `You proved it straight away: your rules drove the robot ${seconds} seconds across the mat without touching a wall or the block.`,
    line: "You proved it straight away: your rules read the sensors and turned the robot on their own, the same loop that follows a line.",
    light: (seconds: string) =>
      `You proved it straight away: a rule reading the light sensor steered the robot to a light the block hid, in ${seconds} seconds.`,
  },

  /**
   * What the learner did, for the "What you just proved" card, put together
   * from the run that ticked each task.
   */
  proofs: {
    /** `rule` is the rule that stopped it when that rule reads the distance sensor, else null. */
    stop: (gap: string, thing: string, rule: number | null) =>
      rule === null
        ? `You stopped the robot ${gap} from the ${thing} without touching it.`
        : `You stopped the robot ${gap} from the ${thing}: rule ${rule} read the distance sensor and told it to stop.`,
    line: (seconds: string, rules: number) =>
      `Your ${rules === 1 ? "rule" : `${rules} rules`} reading the line sensors kept the robot on the tape all the way to the end, in ${seconds} seconds.`,
    light: (seconds: string, lampMoved: boolean) =>
      `You got the robot to the light in ${seconds} seconds by steering with the light sensor${lampMoved ? ", with the lamp where you put it" : ""}.`,
  },

  /** The guess before the first run, on "Stop before the wall". */
  predict: {
    question: 'Right now the program only says "drive forward". What will the robot do at the wall?',
    options: [
      { id: "stops", label: "Stop just before it" },
      { id: "slows", label: "Slow down, then stop" },
      { id: "hits", label: "Drive straight into it" },
    ],
    answer: "hits",
    explain:
      "Nothing in the program reads the distance sensor, so the robot has no way to know the wall is there. It keeps doing the one thing it was told.",
  },

  /** The rule editor. */
  editor: {
    heading: "Your program, checked top to bottom",
    rule: (n: number) => `Rule ${n}`,
    runningNow: ", running now",
    moveUp: (n: number) => `Move rule ${n} up`,
    remove: (n: number) => `Remove rule ${n}`,
    when: "When",
    then: "Do",
    /** The empty choice a new rule starts on. */
    choose: "Choose…",
    unfinished: "Pick both, or the robot skips this rule.",
    otherwise: "Otherwise",
    add: "Add a rule",
    full: (max: number) => `Up to ${max} rules`,
  },

  /** The live list of what the robot senses and which rule it's following. */
  readout: {
    sense: "Sense",
    onLine: "on the line",
    onMat: "on the mat",
    brightness: (level: number, seesIt: boolean, side: "left" | "right" | null) =>
      `${level} of 100${seesIt ? ", sees it" : side === "left" ? ", brighter left" : side === "right" ? ", brighter right" : ""}`,
    pressed: "pressed",
    notPressed: "not pressed",
    think: "Decide, then act",
    waiting: "Waiting for you to press Run.",
    ruleFired: (n: number, condition: string, action: string) => `Rule ${n} is true (${condition}), so: ${action}.`,
    noRule: (action: string) => `No rule is true, so it does the default: ${action}.`,
    loop: (count: string, seconds: string) => `Loop ${count}, ${seconds} s`,
  },

  /** The five sensors on the robot, and the card each one opens. */
  sensors: {
    measures: "What it measures",
    now: "Right now",
    idea: "Rule idea",
    close: "Close",
    previous: "Previous sensor",
    next: "Next sensor",
    hint3d: "Tap a sensor on the robot, or in the list under the stage, to see what it reads.",
    more: "How it works",
    less: "Less",
    hintDiagram: "Pick a sensor in the list to see what it reads.",
    list: "Tap a sensor to see what it reads",
    distance: {
      name: "Distance sensor",
      measures: `It chirps too high to hear and times the echo. A longer echo means the thing ahead is farther away. It sees up to 1 meter. Under ${QUOTED.closeCm} cm counts as close.`,
      idea: "When something is close ahead, stop.",
    },
    lineLeft: {
      name: "Left eye (line sensor)",
      measures: "It shines a tiny light at the floor and measures how much bounces back. The pale mat bounces back a lot. The black tape hardly any.",
      idea: "When the left eye sees the line, turn left.",
    },
    lineRight: {
      name: "Right eye (line sensor)",
      measures: "It shines a tiny light at the floor and measures how much bounces back. The pale mat bounces back a lot. The black tape hardly any.",
      idea: "When the right eye sees the line, turn right.",
    },
    light: {
      name: "Light sensor",
      measures: `How bright it is ahead, from 0 to 100. A hood shades the sides, so it drops as the robot turns away. ${QUOTED.lightSees} or more means the light is straight ahead. From ${QUOTED.lightSide}, it can tell which side is brighter. The block hides the lamp.`,
      idea: "When the light is straight ahead, drive forward. When it's brighter on the left, turn left.",
    },
    bump: {
      name: "Bump switch",
      measures: "A switch with a small lever behind the front bumper. It clicks on when the robot is touching something. By then it has already hit it.",
      idea: "When the bump switch is pressed, turn away.",
    },
  },

  /** Moving the lamp and the block around the mat. */
  layout: {
    lamp: "The lamp",
    block: "The block",
    hint3d: "Drag the lamp or the block to try a new layout.",
    hintDiagram: "Drag the lamp or the block, or select one and use the arrow keys.",
    movable: "movable",
    moveWithKeys: (name: string) => `${name}. Use the arrow keys to move it.`,
    position: (name: string, left: number, bottom: number) =>
      `${name}: ${left} cm from the left wall, ${bottom} cm from the bottom wall.`,
    blocked: (name: string) => `${name} can't go any further that way.`,
    lockedRunning: "Wait for the run to end, then you can move things.",
    lockedChallenge: "In the challenge, the lamp and the block stay where they are. Each new round moves them.",
    lockedProve: "Here the lamp and the block stay put: this is the hardest layout. Pick a mission to move things again.",
  },

  view: {
    light: "The light",
    lineEnd: "End of the line",
    /** Descriptions for screen readers. */
    aria: {
      stage: (outcome: string | null) =>
        `A small wheeled robot in a walled arena with a dark line, a block and a lamp.${outcome ? ` ${outcome}.` : ""}`,
      arena: (left: number, bottom: number, outcome: string | null) =>
        `The arena from above. The robot is ${left} cm from the left wall and ${bottom} cm from the bottom wall.${outcome ? ` ${outcome}.` : ""}`,
    },
  },
};

/** The result card a learner can show someone once the checklist is done (scenes/share-card.ts). */
export const WHY = "Sense, decide, act: how every smart device works.";
export const TAKEAWAY = "Spot one device at home that senses, decides and acts.";

export const SHARE = {
  headline: "My robot found the light",
};
