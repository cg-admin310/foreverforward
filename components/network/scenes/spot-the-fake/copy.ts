// The checklist and the prediction in "Spot the fake": the words a learner
// sees for them, in one place. The messages themselves are content and live
// in model.ts.

import type { Verdict } from "./model";

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const COPY = {
  title: "Spot the fake",
  why: "Catch the scam before it catches you.",
  takeaway: "Turn on two-step sign-in for one account you use.",

  /** The next thing to do, in one short line above the stage. */
  prompts: {
    open: "Open the next message.",
    check: "Check who really sent it, or where its link goes.",
    sort: "Real or fake? Sort it.",
    guess: "Make your guess, then sort.",
    next: "Open the next message.",
    allDone: "All sorted. See how you did below.",
    again: "Start over for a clean pass: the order changes.",
    challenge: "Start the clock when you're ready.",
    proof: "Sort every message right the first time. No help.",
  },

  intro: {
    title: "Your inbox",
    adult: "Texts, app messages and emails.",
    teen: "Texts, DMs and emails.",
    body: "Some are real and some are scams. Open each one, check who really sent it and where any link goes, then sort it.",
    how: "Tap a message to open it. Tap the sender to see the real address, and tap the link to see where it goes.",
  },

  /** The buttons on the stage. */
  actions: {
    openNext: "Open the next message",
    sender: "Check the sender",
    link: "Preview the link",
    pressure: "Spot the pressure",
    real: "Real",
    fake: "Fake",
    next: "Next message",
    results: "See how you did",
    startOver: "Start over",
    checkFirst: "Check the sender or link first",
    guessFirst: "Make your guess first",
  },

  /** What a sort says on the stage. */
  verdict: {
    right: (fake: boolean) => (fake ? "It's fake." : "It's real."),
    wrong: (fake: boolean, tell: string) => `It's ${fake ? "fake" : "real"}. The tell: ${tell} Sort it again.`,
    later: (fake: boolean) => `Sorted right on a second look: it's ${fake ? "fake" : "real"}.`,
    why: (fake: boolean) => (fake ? "Why it's fake" : "Why it's real"),
    firstTry: (n: number, total: number) => `You got ${n} of ${total} right the first time`,
  },

  hints: {
    open: "Start with the next message: open it.",
    sender: "Check who really sent it: tap the sender's name.",
    link: "Now see where the link really goes: tap it.",
    decide: "Does the real address match who it claims to be? Does it ask for money, a code or a login?",
  },

  proofDone: {
    miss: (n: number) => `${n} sorted wrong the first time. A clean pass is needed: Start over deals a new order.`,
  },

  tasks: {
    checkedFake: "Catch a fake by checking its sender or link",
    urgentReal: "Keep a real message that sounds urgent",
    fakes: "Catch every fake and keep every real one",
  },

  /** What each finished task proved, with the real messages from the run. */
  proofs: {
    proved: (line: string) => `You proved it straight away: ${line.charAt(0).toLowerCase()}${line.slice(1)}`,
    sender: (from: string, address: string) =>
      `You checked who really sent the message from ${from}, saw ${address}, and caught it as a fake.`,
    link: (from: string, goesTo: string) =>
      `You previewed the link in the message from ${from}, saw it really goes to ${goesTo}, and caught it as a fake.`,
    urgentReal: (from: string, pressure: string) =>
      `You kept the message from ${from} as real, even though it said "${pressure}".`,
    fakes: (total: number, fakes: number, real: number) =>
      `You sorted all ${total} messages right: ${fakes} ${plural(fakes, "fake", "fakes")} caught and ${real} real ${plural(
        real,
        "one",
        "ones"
      )} kept.`,
  },

  /** The guess before the first message is sorted. */
  predict: {
    question: "Some of these messages push you to act fast. Is a message that rushes you always fake?",
    options: [
      { id: "yes", label: "Yes, real ones don't rush you" },
      { id: "no", label: "No, real ones can rush you too" },
    ],
    answer: "no",
    explain:
      "Real messages can be urgent when something really did change or really needs a quick answer. Rushing is one clue of three: check who sent it, where any link goes, and what it asks you for.",
  },

  predictFirst: "Make your guess first, then sort.",

  /** The timed "Clear the inbox" run. */
  challenge: {
    title: "Clear the inbox",
    rules: (n: number) =>
      `Sort all ${n} messages into real or fake. A wrong call doesn't end the run: it costs time, and the message stays until you sort it right.`,
    rulesHow: "Check senders and links as you go. Every round draws a different mix of messages, in a different order.",
    left: (left: number, total: number) => `${left} of ${total} left to sort.`,
    wrong: (from: string, verdict: Verdict) =>
      `The message from ${from} isn't ${verdict}. Look again at who sent it and what it asks for.`,
    hint: "Show me the tell",
    tell: (clue: string) => `The tell: ${clue}`,
    won: (total: number, fakes: number, real: number) =>
      `You sorted all ${total} messages: ${fakes} ${plural(fakes, "fake", "fakes")} caught and ${real} real ${plural(real, "one", "ones")} kept.`,
    wonSlow:
      "Real life is slower than this, and that's the point: the fakes win when you rush. Take a breath, check the sender, and go to the app yourself.",
    failed: (sorted: number, total: number) =>
      `You sorted ${sorted} of ${total} before the clock ran out. Next round, check the sender first: it's the fastest way through, and it settles most messages.`,
  },
  again: "To finish the checklist, press Start over and sort the inbox again, all right the first time. The order changes.",
};

/** The result card a learner can show someone once the checklist is done (scenes/share-card.ts). */
export const SHARE = {
  headline: "Caught every fake",
};
