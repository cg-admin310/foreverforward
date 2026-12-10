// Words for "Say It" that aren't part of a setting's conversation.

export const COPY = {
  label: "Say It",
  you: "You",
  prompts: {
    pick: "Pick what you'd say.",
    retry: "That didn't work. Try this turn again.",
    proof: "Prove it: pick the reply that works on every turn, first time.",
    finished: "Copy the words that worked.",
    again: "Copy the words, or start over: a turn right first time ticks its item.",
    done: "Done. Now use these words for real.",
  },
  actions: {
    retry: "Try this turn again",
    startOver: "Start over",
    copy: "Copy the words",
    thisOne: "This one works",
    sayLabel: (text: string) => `Say: ${text}`,
  },
  verdict: {
    worked: "Worked",
    workedRetry: "Worked on a retry",
    didnt: "Didn't work",
    showMe: "Here's the reply that works. Read why before you pick it.",
    proofMiss: (n: number) =>
      `${n} ${n === 1 ? "reply" : "replies"} didn't work this time. Start over for a clean run.`,
    copied: "Copied. Paste them into your notes or a text to yourself.",
    copyFailed: "Couldn't copy here. Select the words in the panel and copy them.",
  },
  stage: {
    talkingTo: "Talking to",
    note: { help: "Help now", health: "Health", legal: "The rules", practice: "Practice" },
    resultTitle: "How it went",
    resultStamp: "Done",
    wordsTitle: "The words that worked",
    keep: "Keep this. Say it for real.",
    conversation: "The conversation",
    callEnded: "Call ended",
    replies: "You could say",
  },
  panel: {
    theScene: "The scene",
    rules: "What the course says",
    yoursTitle: "Now yours",
    wordsTitle: "The words that worked",
  },
  toolbar: (turn: number, total: number, weak: number) =>
    `${turn > total ? `All ${total} turns done` : `Turn ${turn} of ${total}`}${weak ? ` · Replies that didn't work: ${weak}` : ""}`,
  provedPrefix: "You proved it straight away:",
};
