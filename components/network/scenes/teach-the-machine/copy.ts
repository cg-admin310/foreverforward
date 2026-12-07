// Every word a learner sees in "Teach the machine", in one place so it can be
// reviewed and translated without touching the scene code.

import type { Kind, Label, Sureness } from "./model";

export const COPY = {
  title: "Teach the machine",

  labels: {
    run: { name: "Running shoe", plural: "Running shoes" },
    hoop: { name: "Basketball shoe", plural: "Basketball shoes" },
  } satisfies Record<Label, { name: string; plural: string }>,

  kinds: {
    run: "Running shoe",
    "hoop-high": "High-top basketball shoe",
    "hoop-low": "Low-top basketball shoe",
    custom: "Your example",
  } satisfies Record<Kind, string>,

  groups: {
    run: "Running shoes",
    "hoop-high": "High-top basketball shoes",
    "hoop-low": "Low-top basketball shoes",
  } satisfies Record<Exclude<Kind, "custom">, string>,

  strangers: {
    boot: {
      name: "Hiking boot",
      why: "A hiking boot comes high up the ankle and it's heavy. To this machine, that's all a shoe is: two numbers. Both numbers land deep on the basketball side, so it's very sure. It can't say \"I don't know\" or \"that's a boot\", because it only knows the two answers it was taught.",
    },
    flipflop: {
      name: "Flip-flop",
      why: "A flip-flop has no ankle at all and weighs almost nothing. Those two numbers land far on the running side, so it's very sure it's a running shoe. Nobody should run a race in flip-flops. The machine has no way to know that, because nothing like a flip-flop was in its examples.",
    },
  },

  sureness: {
    very: "very sure",
    fairly: "fairly sure",
    not: "not sure, it's close to the line",
  } satisfies Record<Sureness, string>,

  /** Words for where a shoe sits on each axis. */
  ankle: { low: "low", mid: "middle", high: "high" },
  weight: { light: "light", mid: "medium", heavy: "heavy" },

  /** One line about the member's own life, and one thing to try tonight. */
  why: "See how an AI ends up unfair without anyone meaning it to.",
  takeaway: "Ask of any AI tool: whose examples were left out?",

  tasks: {
    firstLine: "Get it to draw its first line, with every tag right",
    ninety: (goal: number) => `Get it above ${goal}% with every tag right`,
    lopsided: "Find which shoes lopsided examples get wrong",
  },

  /** What each finished task proved, with the real numbers from the run. */
  proofs: {
    firstLine: (runs: number, hoops: number, correct: number, total: number) =>
      `You showed it ${runs} running shoe${runs === 1 ? "" : "s"} and ${hoops} basketball shoe${
        hoops === 1 ? "" : "s"
      }, every tag right, and its first line got ${correct} of ${total} test shoes right.`,
    ninety: (percent: number, n: number) =>
      `You got it to ${percent}% on shoes it had never seen, teaching it with ${n} rightly tagged example${n === 1 ? "" : "s"}.`,
    lopsided: (wrong: number, total: number, percent: number) =>
      `With only high-tops as its basketball examples, it got ${wrong} of ${total} low-top basketball shoes wrong, while its overall score still read ${percent}%. You found them by their red rings.`,
    /** "I know this. Prove it": one honest line per task. */
    proved: {
      firstLine: "You proved it straight away: you read where its line would fall from its examples alone.",
      ninety: "You proved it straight away: you knew which missing examples would pull its score down.",
      lopsided: (wrong: number, total: number) =>
        `You proved it straight away: before the results showed, you said it would get low-top basketball shoes wrong. It got ${wrong} of ${total} wrong.`,
    },
  },

  /** The guess before the lopsided examples go in. */
  predict: {
    question: "Next, a set of examples where every basketball shoe is a high-top. Which test shoes will it get wrong?",
    options: [
      { id: "low", label: "Low-top basketball shoes" },
      { id: "high", label: "High-top basketball shoes" },
      { id: "run", label: "Running shoes" },
    ],
    answer: "low",
    explain:
      "It learned a shortcut, high ankle means basketball, so low-tops land on the running side. The overall score still looks fine, which is how a gap like this hides.",
  },

  /** Reading the result, once the lopsided examples are in. */
  read: {
    question: "Which shoes did it get wrong?",
    proveQuestion: "Before the results show: which shoes will it get wrong?",
    right: "The red rings sit at low ankle and heavy weight: low-top basketball shoes. None were in its examples.",
    wrong: {
      high: "High-tops land on its basketball side, so it gets them right. Look for the red rings: low ankle, heavy.",
      run: "Running shoes land on its running side, so it gets them right. Look for the red rings: low ankle, heavy.",
      low: "",
    } as Record<string, string>,
    proveWrong: (wrong: number, total: number) =>
      `It got ${wrong} of ${total} low-top basketball shoes wrong: they look like running shoes to a machine that only saw high-tops.`,
  },

  /** Verdicts shown on the stage. */
  notice: {
    mistagged: (tag: string, ankle: string, weight: string) =>
      `That tag is wrong: a shoe with a ${ankle} ankle that's ${weight} isn't a ${tag.toLowerCase()}. Undo it.`,
    misplaced: (label: string) =>
      `That spot is where the other kind of shoe lives, so a ${label.toLowerCase()} there teaches it the wrong thing. Undo it.`,
    firstLine: (percent: number) => `It drew its first line from your examples. ${percent}% of the test shoes are on the right side.`,
    ninety: (percent: number) => `${percent}% on shoes it has never seen.`,
    tagsFirst: "It has a line, but one of your examples has the wrong tag. Undo it to count this.",
    taken: "Taken back.",
  },

  /** What to do next, one line, above the stage. */
  prompt: {
    challenge: (goal: number) => `Get it to ${goal}% with as few shoes as you can. Skip wrong tags.`,
    challengeReady: "Press Start the clock in the panel.",
    first: "Pick a running shoe and a basketball shoe from the tray. Check each tag.",
    badTag: "One of your examples has the wrong tag. Undo it.",
    more: "Find the red-ringed test shoes, and teach it with shoes like them.",
    guess: "Make your guess, then press Lopsided examples.",
    showLopsided: "Press Lopsided examples.",
    read: "Which shoes did it get wrong? Find the red rings.",
    prove: "Which shoes will it get wrong? Decide before the results show.",
    fool: "Press Fool it to show it a shoe it has never seen.",
  },

  /** "Show me". */
  hint: {
    tray: "Add the glowing shoe from the tray. Its tag fits its two numbers.",
    badTag: "Undo takes back your last shoe. Tap a shoe on the table to take back any one.",
    guess: "Pick your guess in the card above the stage first.",
    lopsided: "Press the glowing Lopsided examples button.",
    read: "Look where the red rings are: low on the ankle scale, high on the weight scale.",
    prove: "Its basketball examples are all high-tops. Where does a heavy shoe with a low ankle land: which side of its line?",
    fool: "Press Fool it at the top.",
  },

  toolbar: {
    place: "Your shoe:",
    placeGroup: "Kind of shoe a tap on the table places",
    undo: "Undo",
    startOver: "Start over",
    lopsided: "Lopsided examples",
    back: "Back to my examples",
    fool: "Fool it",
    another: "Try another",
    foolFirst: "Teach it one of each kind first",
    predictFirst: "Make your guess first",
    lineFirst: "Get it to draw a line first",
  },

  panel: {
    challengeTitle: "Challenge: train it fast",
    challengeBody1: (goal: number) =>
      `Get the machine to ${goal}% on the test shoes using as few examples as you can. Every round deals a different tray of shoes.`,
    challengeBody2:
      "Pick your examples carefully. The right few beat a pile of random ones. Some tray shoes carry the wrong tag: teaching with one is a wrong move. Undo is free.",
    runningTitle: (goal: number) => `Get it to ${goal}%`,
    soFar: (n: number) => `${n} example${n === 1 ? "" : "s"} so far.`,
    needBoth: "It needs at least one of each kind before it can guess.",
    lookWrong: "Look at which kind of test shoe it still gets wrong. Show it one of those.",
    hintWeak: (kind: string, group: string) =>
      `Hint: it gets the ${group.toLowerCase()} wrong most. Add the glowing ${kind.toLowerCase()} from the tray.`,
    hintFirst: (kind: string) => `Hint: it needs one of each kind first. Add the glowing ${kind.toLowerCase()} from the tray.`,
    wonWith: (percent: number, n: number) => `You got it to ${percent}% with ${n} example${n === 1 ? "" : "s"}.`,
    wonFew: "That's about as few as it gets. One good example of each kind of shoe tells it more than ten of the same kind.",
    wonMore: "Can you do it with fewer? Try one example of each kind of shoe: running, high-top and low-top.",
    timeoutBody: (score: string) =>
      `It reached ${score}. Next round, check which kind of test shoe it gets wrong and show it one of those first. That's the kind of example it was missing.`,
    noScore: "no score yet",
    strangerTitle: (stranger: string, guess: string) => `It says a ${stranger.toLowerCase()} is a ${guess.toLowerCase()}`,
    strangerSure: (sure: string) => `And it's ${sure}.`,
    strangerReal:
      "Real AI gets fooled the same way when it meets something unlike its examples. It still answers, and it can sound sure.",
    lopsidedTitle: "Lopsided examples",
    proveTitle: "Prove it: lopsided examples",
    proveBody:
      "These are its examples: every basketball shoe is a high-top. The test results stay hidden until you answer. Which test shoes will it get wrong?",
    lopsidedAsk: "In this set, every basketball shoe is a high-top. Find the red rings on the table: which kind of test shoe sits there?",
    lopsided1: "In this set, every basketball shoe is a high-top. So the machine learned a shortcut: high ankle means basketball.",
    lopsided2: (wrong: number, total: number) =>
      `Low-top basketball shoes look like running shoes to it. It gets ${wrong} of ${total} of them wrong, while the other groups do fine.`,
    lopsided3:
      "Nobody told it to be unfair to low-tops. The gap was in the examples. That's how bias gets into AI: whoever is missing from the examples gets worse results.",
    introTitle: "Teach it the difference",
    intro1:
      "This machine knows two things about a shoe: how high it comes up the ankle, and how heavy it is. Your job is to teach it which shoes are for running and which are for basketball.",
    intro2:
      "Pick shoes from the tray, or tap an empty spot to place your own. Some tray tags are wrong: check each one against its two numbers.",
    learnedTitle: (n: number) => `It learned from ${n} example${n === 1 ? "" : "s"}`,
    learned1:
      "It found the middle of each group and drew its line halfway between them. Anything on the blue side, it calls a running shoe. The orange side, a basketball shoe. Nobody wrote a rule. It came from your examples.",
    learnedGood: (goal: number) =>
      `Over ${goal}% on shoes it has never seen. More examples, from every kind of shoe, put the middles in the right spots.`,
    learnedLow: "The test shoes it gets wrong are marked in red. What kind are most of them? Show it more of that kind.",
    learnedMore: "The test shoes it gets wrong are marked in red. Keep adding examples and watch the line move.",
  },

  score: {
    title: "Test score",
    right: (c: number, t: number) => `${c} of ${t} right`,
    note: "The test shoes are ones it never trained on.",
    group: (c: number, t: number) => `${c} of ${t}`,
    groupAria: (name: string, c: number, t: number) => `${name}: ${c} of ${t} right`,
  },

  tray: {
    title: "Example tray: check each tag",
    empty: "You've used every shoe in the tray.",
    switchBack: "Adding a shoe switches back to your own examples.",
    tagged: (tag: string) => `Tag: ${tag}`,
    ankle: "Ankle",
    weight: "Weight",
    hide: "Hide tray",
    show: (n: number) => `Show tray (${n})`,
    aria: (tag: string, ankle: number, weight: number) =>
      `Teach it with this shoe, tagged ${tag.toLowerCase()}. Ankle height ${ankle} out of 10, weight ${weight} out of 10.`,
  },

  scene3d: {
    aria: (n: number, percent: number | null) =>
      `A tabletop chart of shoes by ankle height and weight, with ${n} example shoes${
        percent === null ? "" : ` and a dividing line that gets ${percent}% of the test shoes right`
      }. Tap the table to place a shoe; tap a shoe you placed to take it back.`,
    lowCut: "Low-cut",
    ankleAxis: "Ankle height",
    highTop: "High-top",
    light: "Light",
    weightAxis: "Weight",
    heavy: "Heavy",
    middle: (plural: string) => `Middle of the ${plural.toLowerCase()}`,
    divider: "Its dividing line",
    stranger: (name: string, guess: string) => `${name}: it says ${guess.toLowerCase()}`,
    remove: "Click to take back",
    removeTouch: "Tap again to take back",
    placeTouch: (label: string) => `Tap again here to place a ${label.toLowerCase()}`,
  },

  diagram: {
    /** What a screen reader calls the keyboard-driven chart. */
    roleDescription: "chart",
    xAxis: "How high it comes up the ankle",
    lowCut: "Low-cut",
    highTop: "High-top",
    yAxis: "How heavy it is",
    light: "Light",
    heavy: "Heavy",
    aria: (n: number, score: string) => `A chart of shoes by ankle height and weight. ${n} training examples. ${score}`,
    scoreKnown: (c: number, t: number) => `The machine gets ${c} of ${t} test shoes right.`,
    scoreNone: "It hasn't learned anything yet.",
    instructions: (label: string) =>
      `Arrow keys move the cursor; hold Shift for bigger steps. Enter places a ${label.toLowerCase()} at the cursor. Delete takes back the example shoe nearest the cursor. You can also click the chart.`,
    instructionsTouch: (label: string) =>
      `Tap the chart to place a ${label.toLowerCase()}. Tap one of your shoes to take it back.`,
    cursorAt: (ankle: string, weight: string) => `Cursor: ankle ${ankle}, weight ${weight}.`,
    placed: (label: string, ankle: string, weight: string) => `${label} placed: ankle ${ankle}, weight ${weight}.`,
    removed: (label: string, ankle: string, weight: string) => `${label} taken back: ankle ${ankle}, weight ${weight}.`,
    nothingToRemove: "There's no shoe of yours to take back.",
    locked: "Start the clock to place shoes.",
    lopsidedLocked: "These are the lopsided examples. Press Back to my examples to switch back to yours.",
    hidden: "Results hidden until you answer.",
    stranger: (name: string, guess: string) => `${name}: it says ${guess.toLowerCase()}`,
    legend: {
      run: "Running shoe example",
      hoop: "Basketball shoe example",
      test: "Test shoe",
      wrong: "It gets this one wrong",
      line: "Its dividing line",
      middle: "Middle of each group",
      cursor: "Keyboard cursor",
    },
  },
};

/** The result card a learner can show someone once the checklist is done (scenes/share-card.ts). */
export const SHARE = {
  headline: "Trained an AI past 90%",
};
