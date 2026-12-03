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
    creativityNote: "Low creativity makes it consistent, not correct.",
    undo: "Undo",
    restart: "Start over",
    letItChoose: "Let it choose",
    predictFirst: "Make your prediction first",
  },

  tasks: {
    wrong: (prompt: string) => `${prompt}: let it choose, then catch it being wrong`,
    build: "Build a whole answer word by word",
    creative: "Turn creativity up and catch it skipping the top word",
  },

  /** What each finished task proved, with the real words from the run. */
  proofs: {
    wrong: (answer: string) => `It said "${answer}" and sounded sure of it. You marked it wrong before you saw the source.`,
    build: (answer: string, n: number) => `You built "${answer}" yourself, one word at a time, in ${n} picks.`,
    creative: (picked: string, top: string) =>
      `With creativity on High, it picked "${picked}" over the most likely word, "${top}".`,
  },

  /** The guess before letting it choose with creativity turned up. */
  predict: {
    question: "Turn creativity up. Will it pick the most likely word more often, or less?",
    options: [
      { id: "more", label: "More often" },
      { id: "less", label: "Less often" },
      { id: "same", label: "No change" },
    ] as { id: string; label: string }[],
    answer: "less",
    explain:
      "Turning creativity up flattens the bars: the top word's share shrinks and the less likely words get a bigger chance. Turning it down does the opposite.",
  },

  panel: {
    introTitle: "One word at a time",
    intro:
      "A chatbot writes its answer one word at a time. At each step it scores the words that could come next, based on patterns in the huge amount of text it learned from, and picks one. Then it does it again.",
    introHow: 'Pick each next word yourself, or press "Let it choose".',
    introHigh: "Creativity is high: the bars are flatter, so less likely words get a better chance.",
    introLow: "Creativity is low: it will almost always take the top word.",

    // The guided first task, on the prompt with a fact in it.
    guideTitle: "Start here",
    guideDown: "Slide Creativity all the way down.",
    guideChoose: 'Press "Let it choose" until the answer is done.',
    guideJudge: "Then decide: is the answer true?",
    guideKeepGoing: 'Keep pressing "Let it choose" until the answer is done.',
    guideElsewhere: (prompt: string) => `Start with "${prompt}". It's the one with a fact you can check.`,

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

    // Answers that state a fact: the learner says whether it's true before the source is shown.
    judgeAsk: "Is this answer true?",
    judgeTrue: "It's true",
    judgeWrong: "It's wrong",

    checkedTitle: "Checked",
    caughtTitle: "You caught it",
    wrongTitle: "Confident, and wrong",
    rightTitle: "Right this time",
    rightDoubtedTitle: "It's right this time",
    youSaidTrue: "You marked it true. It isn't.",
    youSaidWrong: "You marked it wrong, but this one is right.",
    likelyNotTrue: (likely: string, truth: string) =>
      `"${likely}" was the most likely next word. "${truth}" was the true one. The most likely next word is not the same as the true one.`,
    notTrue: "The most likely next word is not the same as the true one.",
    wrongWhy:
      "The chatbot didn't look anything up. It sounds just as sure either way. Unless a chatbot is connected to a source like a search tool, it isn't checking facts.",
    rightWhy:
      "Same confident voice as a wrong answer, though. Most of the time the likely word is also the true one. Not always, and you can't tell which from how it sounds.",
    tryLow: 'Now press "Start over", slide Creativity all the way down and let it choose every word. See which word it lands on.',
    tryAgain: 'Press "Start over" and run it again. To finish the task, mark a wrong answer wrong before you see the check.',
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
    pick: (word: string, pct: string) => `Pick "${word}", ${pct} likely`,
    finished: 'The answer is done. A real chatbot stops when it picks a special "end of answer" piece.',
    example: "Example numbers, not from a real chatbot.",
    exampleMore:
      "A real one scores tens of thousands of word pieces, called tokens, at every step. This demo follows only the top few, and shares the odds among them.",
  },

  stage: {
    label: (words: number, bars: number) =>
      `A sentence built from ${words} word blocks, with ${bars} bars showing how likely each next word is`,
    empty: "The answer appears here, one word at a time",
    done: "The answer is done",
    asked: (ask: string) => `You asked: ${ask}`,
  },

  challenge: {
    readyTitle: "Challenge: spot the wrong answers",
    readyIntro:
      "You'll see six questions, each with the answer a chatbot gave. Some are right and some are wrong. Mark every wrong one, then check your marks.",
    readyPoint:
      "They all sound equally sure. That's the point. Use what you know, and think about how a chatbot comes up with its words.",

    runningTitle: "Which ones are wrong?",
    howTo: "Tap an answer to mark it wrong. Tap again to unmark it. Then check your marks.",
    checkCost: "A check with any mark off counts as a wrong move.",
    misses: (n: number) => `${n} of your marks ${plural(n, "is", "are")} off. Look again.`,
    hint: "Show me one to look at again",
    hintOff: "Look again at the answer that's glowing. Your mark on it is off.",
    hintAllRight: "Every mark is right. Check your marks.",

    wonCaught: (n: number) => `You caught all ${n} wrong answers in this set, and left the right ones alone.`,
    wonWhy:
      "Every one of those answers sounded sure. A chatbot picks likely words. It doesn't check them, so a wrong answer comes out just as smooth as a right one.",
    wonCheck: "When an answer matters, check it against a source you trust.",

    lostWhy: "The right answers are shown now. Read why the wrong ones are wrong.",
    lostNext:
      "The next round is a new set of answers. Decide on each one before you check, so every check counts.",

    boardReady: "Start the clock to see the answers.",
    boardHeading: "Six questions and chatbot-style answers, written for this lesson",
    asked: "You asked:",
    said: "It said:",
    marked: "You marked this wrong",
    tapIfWrong: "Tap if the answer is wrong",
    lookAgain: "Look at this one again",
    wrong: "Wrong.",
    right: "Right.",
    checkMarks: "Check my marks",
  },
} as const;

/** The result card a learner can show someone once the checklist is done (scenes/share-card.ts). */
export const SHARE = {
  headline: "Caught a chatbot being wrong",
};
