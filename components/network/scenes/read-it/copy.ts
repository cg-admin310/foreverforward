// Words for "Read It" that aren't part of a setting's document.

export const COPY = {
  label: "Read It",
  prompts: {
    open: "Tap a line on the document.",
    call: "What do you think? Pick one below.",
    pick: "Now choose the draft you'd sign.",
    proof: "Prove it: call every line right the first time.",
    done: "Done. Now do the same with yours.",
  },
  actions: {
    startOver: "Start over",
    sign: (heading: string) => `I'd sign ${heading}`,
    signThis: "I'd sign this one",
    next: "Next line",
  },
  verdict: {
    fixed: "Fixed:",
    rightAgain: "This time, yes. It still counts as a miss.",
    wrongLine: (picked: string) => `It isn't "${picked}".`,
    proofMiss: (n: number) => `${n} wrong ${n === 1 ? "call" : "calls"} this time. Start over to try a clean read.`,
  },
  panel: {
    whatThisIs: "What this is",
    yourCall: "Your call",
    answer: "The answer",
    shouldSay: "It should say",
    doneTitle: "What you found",
    yoursTitle: "Now yours",
  },
  status: {
    found: "Found",
    right: "Checked",
    missed: "Missed first",
    fixed: "Fixed",
  },
  /** Under a draft: the signature line, and what it says once chosen. */
  signature: "Signature",
  signed: "You'd sign this one",
  signedStamp: "Signed",
  /** Beside a section's label as it sticks: where you are in the document. */
  part: (n: number, total: number) => `${n} of ${total}`,
  toolbar: (found: number, total: number, wrong: number) =>
    `Found: ${found} of ${total}${wrong ? ` · Wrong calls: ${wrong}` : ""}`,
  provedPrefix: "You proved it straight away:",
};
