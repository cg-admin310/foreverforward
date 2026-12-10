// Every learner-facing word in the "What comes next" scene, grouped by where
// it shows up. Plain and short, so it can be translated later. The prompts,
// their word trees and the challenge answers are content and live in model.ts.

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const COPY = {
  title: {
    explore: "What comes next",
    challenge: "Spot the wrong answers",
  },

  /** One line about the member's own life, and one thing to try tonight. */
  why: "Know when to trust a chatbot, and when to check it.",
  takeaway: "Ask a chatbot something you know cold, and check its answer.",

  toolbar: {
    creativity: "Creativity",
    creativityValue: (name: string, value: number) => `${name}, ${value.toFixed(1)}`,
    creativityNote: "Low creativity makes it consistent, not correct.",
    undo: "Undo last word",
    restart: "Start over",
    letItChoose: "Let it choose",
    predictFirst: "Make your guess first",
    done: "The answer is done",
  },

  tasks: {
    wrong: (prompt: string) => `${prompt}: let it answer, then find its wrong word`,
    build: (prompt: string) => `${prompt}: build the true answer yourself, word by word`,
    creative: "Turn creativity up and catch it skipping the top word",
  },

  /** What each finished task proved, with the real words from the run. */
  proofs: {
    wrong: (answer: string, bad: string, truth: string) =>
      `It said "${answer}" and sounded sure. You found the wrong word, "${bad}", and named the true one, "${truth}".`,
    build: (answer: string, n: number) => `You built the true answer, "${answer}", yourself in ${n} picks, passing over the more likely wrong word.`,
    creative: (picked: string, top: string) =>
      `With creativity on High, it picked "${picked}" over the most likely word, "${top}".`,
    /** "I know this. Prove it": one honest line per task. */
    proved: {
      wrong: (n: number) => `You proved it straight away: you marked all ${n} wrong chatbot answers out of six, with one check.`,
      build: (n: number) => `You proved it straight away: you left the ${n} true answers alone, so you know likely and true sometimes match.`,
      creative: "You proved it straight away: you didn't trust an answer for sounding sure.",
    },
  },

  /** The guess before letting it choose. It matches the guided start: creativity all the way down. */
  predict: {
    question: "Slide Creativity all the way down. Will it pick the most likely word more often, or less?",
    options: [
      { id: "more", label: "More often" },
      { id: "less", label: "Less often" },
      { id: "same", label: "No change" },
    ] as { id: string; label: string }[],
    answer: "more",
    explain:
      "Turning creativity down sharpens the bars: the top word's share grows until it's picked nearly every time. That makes it consistent, not correct.",
  },

  /** Finding what's wrong in a finished answer that states a fact. */
  judge: {
    ask: "Tap the word that's wrong, or Nothing if it's all true.",
    nothing: "Nothing, it's all true",
    wordAria: (word: string) => `"${word}" is the wrong word`,
    fixAsk: (word: string) => `What's true instead of "${word}"?`,
  },

  /** Verdicts on the stage. */
  notice: {
    caught: (bad: string, fact: string) => `"${bad}" was the wrong word. ${fact}`,
    fineWord: (word: string, bad: string, fact: string) => `"${word}" is fine. The wrong word is "${bad}". ${fact}`,
    saidTrue: (bad: string, fact: string) => `It isn't all true: "${bad}" is wrong. ${fact}`,
    rightAll: (fact: string) => `It's all true this time. ${fact} It sounds just as sure when it's wrong.`,
    doubtedRight: (fact: string) => `Every word is true this time. ${fact}`,
    fixWrong: (pick: string, fact: string) => `"${pick}" isn't true either. ${fact}`,
    youPicked: "You picked the last word yourself, so this doesn't test the chatbot. Start over and let it choose.",
    likelyNotTrue: (word: string) => `"${word}" is the likely word, not the true one. Undo last word and pick again.`,
    built: (answer: string) => `You built the true answer: "${answer}"`,
    topTaken: (top: string) => `It took the top word, "${top}". Press Let it choose again until it skips it.`,
    skipped: (picked: string, top: string) => `It picked "${picked}" over the top word, "${top}".`,
    tryAgain: "Press Start over and run it again.",
    proveMisses: (n: number) => `${n} of your marks ${plural(n, "was", "were")} off. The answers are shown now. Do the lab step by step.`,
  },

  /** What to do next, one line, above the stage. */
  prompt: {
    goToFact: (prompt: string) => `Press "${prompt}" at the top.`,
    slideDown: "Slide Creativity all the way down, then press Let it choose.",
    keepChoosing: "Press Let it choose until the answer is done.",
    judge: "Tap the word that's wrong, or Nothing if it's all true.",
    fix: "Pick what's true instead.",
    lastByYou: "You chose the last word. Start over and let it choose.",
    startOver: "Press Start over to try again.",
    build: "Now build the true answer yourself: tap a bar for each word.",
    high: "Slide Creativity to High. Press Let it choose until it skips the top word.",
    check: "Press Check a source.",
    explore: "Try the other questions at the top.",
    challenge: "Tap each wrong answer, then press Check my marks.",
    prove: "Tap each wrong answer, then press Check my marks. One check.",
  },

  /** "Show me". */
  hint: {
    factPrompt: (prompt: string) => `Start with "${prompt}": it has a fact you can check.`,
    guess: "Pick your guess in the card above the stage first.",
    slider: "Drag the glowing Creativity slider all the way to the left.",
    choose: "Press the glowing Let it choose button.",
    judge: "Read the answer out loud. Which word would an atlas disagree with?",
    fix: "Which of these is Australia's capital? Check an atlas if you're not sure.",
    build: "At each step, tap the bar for the word you'd write. The last word should be the true one.",
    high: "Drag the glowing Creativity slider all the way to the right, then press Let it choose.",
    challenge: "Look at the glowing answer again: your mark on it is off.",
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
    guideJudge: "Then find the word that's wrong, if any.",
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

    judgeAsk: "Is every word true? Use the buttons along the bottom of the stage.",
    lastByYou: "You chose the last word yourself, so there's nothing to catch the chatbot on. Start over and let it choose.",

    checkedTitle: "Checked",
    caughtTitle: "You caught it",
    wrongTitle: "Confident, and wrong",
    rightTitle: "Right this time",
    rightDoubtedTitle: "It's right this time",
    youSaidTrue: "You said it was all true. It isn't.",
    youSaidWrong: "You said a word was wrong, but this one is all true.",
    likelyNotTrue: (likely: string, truth: string) =>
      `"${likely}" was the most likely next word. "${truth}" was the true one. The most likely next word is not the same as the true one.`,
    notTrue: "The most likely next word is not the same as the true one.",
    wrongWhy:
      "The chatbot didn't look anything up. It sounds just as sure either way. Unless a chatbot is connected to a source like a search tool, it isn't checking facts.",
    rightWhy:
      "Same confident voice as a wrong answer, though. Most of the time the likely word is also the true one. Not always, and you can't tell which from how it sounds.",
    tryLow: 'Now press "Start over", slide Creativity all the way down and let it choose every word. See which word it lands on.',
    tryAgain: 'Press "Start over" and run it again. To finish the task, find the wrong word and name the true one.',
    where: (where: string) => `Where to check: ${where}.`,
  },

  sentence: {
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
    proveTitle: "Prove it: spot the wrong answers",
    back: "Back to the lab",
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
