// Every word a learner reads in "Sense, think, act", in one place and grouped
// by where it shows up, so the scene can be translated without touching its
// logic. Plain strings where nothing changes; small functions where a number
// or a name is dropped into the sentence. Wording is for ages 13 and up.

export const COPY = {
  scene: {
    title: "Sense, think, act",
  },

  /** What a rule can check. `mid` is for the middle of a sentence. */
  conditions: {
    close: { label: "Something is close ahead", mid: "something is close ahead" },
    lineLeft: { label: "Left line sensor sees the line", mid: "left line sensor sees the line" },
    lineRight: { label: "Right line sensor sees the line", mid: "right line sensor sees the line" },
    light: { label: "Light sensor sees the light", mid: "light sensor sees the light" },
    bump: { label: "Bump switch is pressed", mid: "bump switch is pressed" },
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
      hint: "Use the distance sensor: when something is close, stop. Otherwise, drive forward.",
    },
    line: {
      title: "Follow the line",
      goal: "Follow the dark line all the way to its end.",
      hint: "The two line sensors sit either side of the line. When the left one sees it, the line is drifting left, so turn left. Same on the right.",
    },
    light: {
      title: "Find the light",
      goal: "Drive to the glowing light in the corner.",
      hint: "The light sensor only sees what's in front of it. If it sees the light, drive at it. If not, turn until it does.",
    },
    challenge: {
      title: "Reach the light, touch nothing",
      goal: "Get to the light without touching a wall or the block.",
      hint: "The block hides the light from the start, so spinning in place won't find it. Explore: drive forward, turn away when something is close, and head for the light when you see it.",
    },
  },

  /** How a run ended. */
  outcomes: {
    hitWall: {
      title: "It hit the wall",
      detail: "The robot touched the wall before it stopped. Add a rule so it stops when the distance sensor sees something close.",
    },
    touched: {
      title: "It touched something",
      detail: "The bump switch went off. In this run the robot has to steer clear before it touches. Check what it does when something is close.",
    },
    wentNowhere: {
      title: "It never really went anywhere",
      detail: "It stopped before driving up to the wall. Let it drive forward first, and only stop when something is close.",
    },
    stoppedInTime: {
      title: "Stopped before the wall",
      detail: (gap: string, timesASecond: number) =>
        `It stopped ${gap} from the wall without touching it. The distance sensor checked about ${timesASecond} times a second, so it caught the wall in time.`,
      short: "short",
    },
    followedLine: {
      title: "It followed the line to the end",
      detail: (seconds: string, loops: number) =>
        `${seconds} seconds and ${loops} trips around the loop. Each one, it checked both line sensors and nudged its steering.`,
    },
    lostLine: {
      title: "It lost the line",
      detail: "The robot wandered off the tape. Try rules that turn toward whichever line sensor sees the line.",
    },
    foundLight: {
      title: "It found the light",
      detail: (seconds: string) => `${seconds} seconds. It turned until the light sensor saw the light, then drove straight at it.`,
    },
    challengeDone: {
      title: "Reached the light without touching anything",
      detail: (seconds: string, loops: number) => `${seconds} seconds, ${loops} trips around the loop, and not one bump.`,
    },
    stuck: {
      title: "It stopped and stayed put",
      detail: "Nothing in its rules got it moving again. A robot only does what its rules say.",
    },
    neverStopped: {
      title: "It never stopped",
      detail: "The battery ran out before it came to a stop. Add a rule that stops it when something is close.",
    },
    battery: {
      title: "Out of battery",
      detail: (seconds: number) => `It ran for ${seconds} seconds without finishing. Watch what each sensor reads and which rule is firing.`,
    },
  },

  units: {
    cm: (n: number) => `${n} cm`,
    nothingWithin: (meters: number) => `nothing within ${meters} m`,
    minutes: (n: number) => `${n} minutes`,
    seconds: (n: number) => `${n} seconds`,
  },

  toolbar: {
    reset: "Reset",
    run: "Run",
    running: "Running",
    runAgain: "Run again",
    secondsShort: (seconds: number) => `${seconds}s`,
  },

  panel: {
    running: "Running",
    showHint: "Show a hint",
    used: (kinds: string) => `Sensors your rules have used so far: ${kinds}.`,
    loopTitle: "The loop",
    loopBody: (timesASecond: number) =>
      `About ${timesASecond} times a second, the robot reads every sensor (sense), checks your rules from the top until one is true (think), and drives its motors (act). Then it does it all again.`,
    loopWhere: "Robot vacuums, warehouse robots and cars that park themselves run the same loop, with more sensors and far bigger rulebooks.",
  },

  challenge: {
    blockHides: "The block hides the light from where the robot starts.",
    clock: (time: string) =>
      `You have ${time} to write a program that works. Run it as many times as you like. The clock starts when you do.`,
    start: "Start the clock",
    secondsLeft: (seconds: number) => `${seconds}s left`,
    lostTitle: "Out of time",
    tryAgain: "Try again",
    wonTitle: (seconds: number) => `Solved in ${seconds} seconds`,
    wonBody: (timesASecond: number) =>
      `Nobody steered. Your rules, checked ${timesASecond} times a second, were enough to get around the block and find the light.`,
    runAgain: "Run it again",
  },

  tasks: {
    stop: "Make it stop before the wall",
    line: "Follow the line to the end",
    light: "Find the light",
    sensors: "Use all three kinds of sensor",
    move: "Move the lamp or the block",
    inspect: "Tap a sensor to read it",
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
    otherwise: "Otherwise",
    add: "Add a rule",
    full: (max: number) => `Up to ${max} rules`,
  },

  /** The live list of what the robot senses and which rule it's following. */
  readout: {
    sense: "Sense",
    onLine: "on the line",
    onMat: "on the mat",
    brightness: (level: number, seesIt: boolean) => `${level} of 100${seesIt ? ", sees it" : ""}`,
    pressed: "pressed",
    notPressed: "not pressed",
    think: "Think, then act",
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
    hint3d: "Tap a sensor on the robot to see what it reads.",
    hintDiagram: "Pick a sensor in the list to see what it reads.",
    distance: {
      name: "Distance sensor",
      measures:
        "It sends out a chirp too high to hear from one round opening and listens for the echo with the other. The longer the echo takes, the farther away the thing ahead is. It sees up to 1 meter.",
      idea: "When something is close ahead, stop.",
    },
    lineLeft: {
      name: "Left line sensor",
      measures: "It shines a tiny light at the floor and measures how much bounces back. The pale mat bounces back a lot. The black tape hardly any.",
      idea: "When the left line sensor sees the line, turn left.",
    },
    lineRight: {
      name: "Right line sensor",
      measures: "It shines a tiny light at the floor and measures how much bounces back. The pale mat bounces back a lot. The black tape hardly any.",
      idea: "When the right line sensor sees the line, turn right.",
    },
    light: {
      name: "Light sensor",
      measures: "It measures how bright it is straight ahead, from 0 to 100. The hood blocks light from the sides, so it only sees the lamp when the robot faces it.",
      idea: "When the light sensor sees the light, drive forward. Otherwise, turn.",
    },
    bump: {
      name: "Bump switch",
      measures: "A switch with a small lever behind the front bumper. It clicks on when the robot is touching something. By then it has already hit it.",
      idea: "When the bump switch is pressed, back up.",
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
    lockedChallenge: "In the challenge, the lamp and the block stay where they are.",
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
