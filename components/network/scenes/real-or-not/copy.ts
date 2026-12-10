// Words for "Real or Not" that aren't part of a setting's cards. The cards,
// tells and report questions live in model.ts.

const plural = (n: number, one: string, many: string) => (n === 1 ? one : many);

export const COPY = {
  label: "Real or Not",

  prompts: {
    open: "Open the next card.",
    check: "Check who's behind it, or where it sends you.",
    sort: "Real or not? Sort it.",
    tell: "What gave it away? Pick the tell.",
    next: "Open the next card.",
    again: "Start over for a clean pass: the order changes.",
    proof: "Prove it: sort every card right the first time.",
    done: "Done. Now check the next real offer you get.",
  },

  checks: {
    who: "Who's behind it?",
    whoKid: "Who sent it?",
    pressure: "Spot the pressure",
    linkHint: "On a real phone, press and hold a link to preview it. Here, it's safe to tap.",
    realIs: "Really",
    goesTo: "Really goes to",
  },

  actions: {
    real: "Real",
    notReal: "Not real",
    back: "Back",
    next: "Next card",
    startOver: "Start over",
    checkFirst: "Check who's behind it first",
    checkFirstKid: "Tap \"Who sent it?\" first",
    backToCards: "Back to the cards",
  },

  verdict: {
    real: "It's real.",
    notReal: (tell: string) => `Not real. The tell: ${tell}.`,
    wrongReal: (why: string) => `It's real. ${why}`,
    wrongFake: (why: string) => `It's not real. ${why}`,
    wrongTell: (picked: string, why: string) => `It isn't "${picked}". ${why}`,
    later: "Right on a second look. It still counts as a miss.",
    proofMiss: (n: number) =>
      `${n} ${plural(n, "card", "cards")} sorted wrong the first time. Start over deals a new order for a clean pass.`,
    reportMiss: "That answer was a miss. Start over for a clean pass.",
  },

  /** What the "Spot the pressure" check says. One clue of three, never a verdict. */
  pressure: {
    some: "The marked words push you to act fast. Scams lean on that, but real ones can be urgent too. Check who's behind it and what it asks for.",
    none: "Nothing here rushes you. That doesn't clear it: some fakes are calm and polished. Check who's behind it and what it asks for.",
  },

  hints: {
    open: "Start with the next card: open it.",
    who: "Tap \"Who's behind it?\" to see who really sent it.",
    link: "Now see where it really sends you: tap the link.",
    report: "Every card is sorted. Pick your answer below.",
  },

  panel: {
    tellsTitle: "The tells in this set",
    sender: "Who's behind it",
    link: "Where it really goes",
    pressure: "Pressure",
    safeMove: "Safe move",
    theTell: "The tell",
    whyReal: "Why it's real",
    whyNot: "Why it's not real",
    reportHint: "Pick an answer in the bar below the cards.",
  },

  list: {
    heading: "Cards",
    real: "Sorted: real",
    notReal: "Sorted: not real",
    second: ", second look",
    secondLook: "second look",
    pick: "Pick a card to open it.",
  },

  /** The desk: the stack still to sort, and the two trays sorted cards slide into. */
  desk: {
    toSort: "To sort",
    real: "Real",
    notReal: "Not real",
    empty: "Nothing here yet.",
    allSorted: "Every card is sorted.",
    theTell: "The tell",
    pickPhone: "Pick a card from the stack to see it here.",
    transcript: { call: "Call, written out", voicemail: "Voicemail, written out" },
    sponsored: "Sponsored",
    inbox: "Inbox",
    toMe: "to me",
    notifications: "Notifications",
  },

  toolbar: (sorted: number, total: number, wrong: number) =>
    `Sorted: ${sorted} of ${total}${wrong ? ` · Wrong calls: ${wrong}` : ""}`,

  proofs: {
    proved: (line: string) => `You proved it straight away: ${line.charAt(0).toLowerCase()}${line.slice(1)}`,
    who: (from: string, shows: string, tell: string) =>
      `You checked who's behind "${from}", saw ${shows}, and named the tell: ${tell}.`,
    link: (from: string, goesTo: string, tell: string) =>
      `You checked where "${from}" sends you, saw ${goesTo}, and named the tell: ${tell}.`,
    clean: (total: number, fakes: number, real: number) =>
      `You sorted all ${total} cards right the first time: ${fakes} not real, each with its tell, and ${real} real.`,
  },
};
