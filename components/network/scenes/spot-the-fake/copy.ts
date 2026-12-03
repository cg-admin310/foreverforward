// The checklist and the prediction in "Spot the fake": the words a learner
// sees for them, in one place. The messages themselves are content and live
// in model.ts.

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const COPY = {
  tasks: {
    checkedFake: "Catch a fake by checking its sender or link",
    urgentReal: "Keep a real message that sounds urgent",
    fakes: "Catch every fake and keep every real one",
  },

  /** What each finished task proved, with the real messages from the run. */
  proofs: {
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

  predictFirst: "Make your prediction first, then sort.",
  again: "To finish the checklist, press Start over and sort the inbox again with no misses.",
};
