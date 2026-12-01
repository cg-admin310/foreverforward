// Every learner-facing word in the "What comes next" scene, grouped by where
// it shows up. Plain and short, so it can be translated later. The prompts,
// their word trees and the challenge answers are content and live in model.ts.

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const COPY = {
  title: {
    explore: "What comes next",
    challenge: "Spot the wrong answers",
  },

  toolbar: {
    creativity: "Creativity",
    creativityValue: (name: string, value: number) => `${name}, ${value.toFixed(1)}`,
    undo: "Undo",
    restart: "Start over",
    letItChoose: "Let it choose",
  },

  tasks: {
    build: "Build a sentence word by word",
    auto: "Let it choose three times",
    wrong: "Catch it being confidently wrong",
    creative: "Turn creativity up and see what changes",
  },

  panel: {
    introTitle: "One word at a time",
    intro:
      "A chatbot writes its answer one word at a time. At each step it scores the words that could come next, based on patterns in the huge amount of text it learned from, and picks one. Then it does it again.",
    introHow: 'Pick each next word yourself, or press "Let it choose".',
    introHigh: "Creativity is high: the bars are flatter, so less likely words get a better chance.",
    introLow: "Creativity is low: it will almost always take the top word.",

    pickedByIt: (word: string) => `It picked "${word}"`,
    pickedByYou: (word: string) => `You picked "${word}"`,
    dice:
      "Letting it choose is like rolling weighted dice: taller bars come up more often, but not every time. That's why the same question can get a different answer.",
    youPicked: (word: string) => `Every word you add changes what's likely to come next. Now it's scoring the word after "${word}".`,
    stepHigh: "Creativity is high, so the bars are flatter and unlikely words get picked more often.",
    stepLow: (top: string) => `Creativity is low, so it almost always takes the top word. Here that's "${top}".`,

    doneTitle: "The answer is done",
    done:
      "Read it out loud. It sounds smooth and sure of itself. That's because each word was picked to fit the words before it, not because anything was checked.",
    checkSource: "Check a source",

    checkedTitle: "Checked",
    wrongTitle: "Confident, and wrong",
    rightTitle: "Right this time",
    wrongWhy:
      "The chatbot didn't look anything up. It picked likely words, and the likely word was wrong. It sounds just as sure either way. Unless a chatbot is connected to a source like a search tool, it isn't checking facts.",
    rightWhy:
      "Same confident voice as a wrong answer, though. Most of the time the likely word is also the true one. Not always, and you can't tell which from how it sounds.",
    where: (where: string) => `Where to check: ${where}.`,
  },

  sentence: {
    trim: (word: string) => `Take the answer back to before "${word}" and choose again`,
    youAsked: "You asked",
    soFar: "The chatbot's answer so far",
    legendBefore: "Words it chose are in ",
    legendColor: "color",
    legendAfter: ". Words you chose are in white.",
  },

  bars: {
    heading: "How likely each next word is",
    other: "All other words",
    pick: (word: string, pct: string) => `Pick "${word}", ${pct} likely`,
    finished: 'The answer is done. A real chatbot stops when it picks a special "end of answer" piece.',
    example: "Example numbers, not from a real chatbot.",
    exampleMore: "A real one scores thousands of possible words at every step. This demo follows only the top few.",
  },

  stage: {
    label: (words: number, bars: number) =>
      `A sentence built from ${words} word blocks, with ${bars} bars showing how likely each next word is`,
    empty: "The answer appears here, one word at a time",
    done: "The answer is done",
  },

  challenge: {
    readyTitle: "Challenge: spot the wrong answers",
    readyIntro: (seconds: number) =>
      `You'll see six answers written the way a chatbot writes: smooth and sure of itself. Some are true. Some are wrong. Mark every wrong one in ${seconds} seconds.`,
    readyPoint: "They all sound equally confident. That's the point.",
    readyRules: (penalty: number, max: number) =>
      `Each wrong check costs ${penalty} seconds. ${max} wrong checks and the run is over.`,
    start: "Start the clock",

    runningTitle: "Which ones are wrong?",
    left: (s: number) => `${s}s left`,
    howTo: "Tap an answer to mark it wrong. Tap again to unmark it. Then check your marks.",
    misses: (n: number) => `${n} of your marks ${plural(n, "is", "are")} off. Look again.`,
    penaltyAmount: (s: number) => `+${s}s`,
    penaltyFor: (n: number) => `for ${n} wrong ${plural(n, "check", "checks")}.`,
    oneMore: "One more ends the run.",
    endsRun: (max: number) => `${max} wrong checks end the run.`,

    wonTitle: (s: number) => `All six right in ${s} seconds`,
    wonPenalty: (s: number, n: number) => `That includes ${s} seconds for ${n} wrong ${plural(n, "check", "checks")}.`,
    wonWhy:
      "Every one of those answers sounded sure. The wrong ones repeat things people say a lot, which is exactly the kind of pattern a chatbot picks up from text.",
    wonCheck: "When an answer matters, check it against a source you trust.",
    again: "Run it again",

    struckTitle: (max: number) => `${max} wrong checks`,
    timeTitle: "Out of time",
    struckWhy: "Guessing at the marks ends the run. Read each answer and decide before you check.",
    lostWhy: "The right answers are shown now. Read why the wrong ones are wrong, then try a new set.",
    tryAgain: "Try again",

    boardReady: "Start the clock to see the answers.",
    boardHeading: "Six chatbot-style answers, written for this lesson",
    marked: "You marked this wrong",
    tapIfWrong: "Tap if it's wrong",
    wrong: "Wrong.",
    true: "True.",
    checkMarks: "Check my marks",
    wrongChecks: (n: number, max: number, s: number) => `Wrong checks: ${n} of ${max} (+${s}s)`,
  },
} as const;
