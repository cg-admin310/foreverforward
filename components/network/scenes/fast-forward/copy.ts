// Words for "Fast Forward" that aren't part of a setting.

/** Where IBR is compared: StudentAid.gov, home of the Repayment Calculator. */
export const STUDENTAID_URL = "https://studentaid.gov/";

export const COPY = {
  label: "Fast Forward",
  prompts: {
    choose: "Set the choices, then make your guess.",
    guess: "Make your guess first.",
    move: (where: string) => `Move time to ${where}.`,
    answer: "Answer the next question below the chart.",
    set: "Set the choices, then lock them in.",
    proof: "Prove it: answer all three right the first time.",
    done: "Done. Now try it with your own numbers.",
    clean: "Start over for a clean try at the ones you missed.",
  },
  kidPrompts: {
    move: (where: string) => `Move to ${where}.`,
    answer: "Answer the next question.",
  },
  stage: {
    choices: "Your choices",
    time: "Move through time",
    now: (where: string) => `At ${where}`,
    table: "See the numbers as a table",
    tableCaption: (measure: string) => `${measure}, at each stop`,
    when: "When",
    calls: "Your calls",
    lockIn: "Lock it in",
    locked: {
      step: (where: string) => `Move to ${where} first`,
    },
    answered: "Answered",
    missed: "Missed first",
    goal: "Goal",
    marker: "On the timeline",
    chart: (measure: string, title: string) => `Chart: ${measure}, ${title}. The same numbers are in the list below it.`,
    stillGoing: "not yet",
    example: "Example numbers, not a promise. Real rates go up and down.",
    pretend: "Pretend prices.",
    jars: "The jar",
    jar: (label: string, amount: string, goal: string) => `Jar, ${label}: ${amount} in it. Goal: ${goal}.`,
    jump: "Jump to",
    ibr: {
      title: "IBR",
      tag: "Not charted here",
      body: "IBR is open too, but its payment rule isn't in this course. Compare it in StudentAid.gov's Repayment Calculator.",
      link: "Open StudentAid.gov",
      newTab: "(opens in a new tab)",
    },
  },
  guess: {
    first: "Guess first",
    yours: "My guess",
    found: "You found out first",
    change: "Change my guess",
    right: "Called it",
    wrong: "Not this time",
    sawFirst: (answer: string) => `You tried it before guessing. The answer: ${answer}.`,
    rightLine: (answer: string) => `You called it: ${answer}.`,
    wrongLine: (picked: string, answer: string) => `You said ${picked}. It was ${answer}.`,
    then: "Now try it and see.",
  },
  actions: {
    startOver: "Start over",
    toStart: "Back to start",
    answer: "Go to the question",
  },
  verdict: {
    rightAgain: "This time, yes. It still counts as a miss; Start over for a clean try.",
    proofMiss: (n: number) => `${n} wrong ${n === 1 ? "answer" : "answers"} this time. Start over to try a clean run.`,
  },
  panel: {
    yoursTitle: "Now yours",
    notes: "What's made up",
  },
  toolbar: (done: number, wrong: number) => `Answered: ${done} of 3${wrong ? ` · Wrong answers: ${wrong}` : ""}`,
  provedPrefix: "You proved it straight away:",
};
