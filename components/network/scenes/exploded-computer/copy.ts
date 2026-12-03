// Every learner-facing word in the "Take it apart" scene, grouped by where it
// shows up. Plain and short, so it can be translated later. What each part is
// and does (names, jobs, clues, spec lines) is content and lives in model.ts.

export const COPY = {
  toolbar: {
    explode: "Pull it apart",
    close: "Put it back",
    hint: "Tap any part to see its job",
  },

  /**
   * The three finds are questions, asked one at a time once the device is
   * pulled apart. A find is ticked only by tapping the part that answers it.
   */
  tasks: {
    ram: "Too many tabs open and it crawls: tap the part that's struggling",
    storage: "Find where your photos live when it's off",
    cpu: "Find the brain",
    power: "Find what powers it",
  },

  /** What the learner did, for the "What you just proved" card. */
  proofs: {
    /** ", on your first try" or ", after checking 2 other parts" */
    tries: (misses: number) =>
      misses === 0 ? ", on your first try" : `, after checking ${misses} other part${misses === 1 ? "" : "s"}`,
    explode: (noun: string, parts: number) => `You popped the ${noun} open and saw all ${parts} of its parts.`,
    cpu: (called: string, noun: string, tries: string) => `You found the ${called}, the ${noun}'s brain${tries}.`,
    storage: (called: string, noun: string, tries: string) =>
      `You found the ${called}, where your photos stay while the ${noun} is off${tries}.`,
    ram: (called: string, tries: string) =>
      `You found the ${called}, the part that runs out when too much is open${tries}.`,
    power: (called: string, noun: string, tries: string) => `You found the ${called}, the ${noun}'s power core${tries}.`,
  },

  /** The guess before the last find: what runs out when too much is open. */
  predict: {
    question: {
      laptop: "Too many tabs open and the laptop crawls. What's running out?",
      phone: "Too many apps open and the phone keeps reloading them. What's running out?",
    },
    options: [
      { id: "storage", label: "Storage space" },
      { id: "ram", label: "Memory (RAM)" },
      { id: "cpu", label: "Processor speed" },
    ],
    answer: "ram",
    explain: {
      laptop:
        "Every open tab sits in memory. When it fills up, the laptop shuffles things out to storage, which is much slower, so everything crawls. A bigger SSD holds more files; it doesn't make room for more tabs.",
      phone:
        "Every open app sits in memory. When it fills up, the phone closes apps in the background, so they restart when you switch back. More storage holds more photos; it doesn't keep more apps open.",
    },
  },

  /** The 60-second teaser that opens Tech Ready Youth. */
  teaser: {
    explode: "Pop it open",
    closed: "Two things to find inside. Pop it open to start looking.",
    allFound:
      "That's the inside of every laptop, and you just named two of its most important parts. Finish this chapter and your machine's power core switches on. Next chapter, you take one apart for real.",
  },

  /** What the panel says while a find is being answered. */
  quest: {
    label: "Up next: ",
    closed: "There are three things to find inside. Pull it apart to start looking.",
    /** A wrong tap: name the part kindly. Its description follows in the panel. */
    miss: (called: string) => `Not this one. This is the ${called}. Here's what it does.`,
    right: {
      ram: (noun: string) => `That's the one. Every open tab sits in memory. When it fills up, the ${noun} slows to a crawl.`,
      storage: (noun: string) => `That's it. Storage keeps your photos and files while the ${noun} is off.`,
      cpu: (noun: string) => `That's the brain. The processor carries out every step of every app the ${noun} runs.`,
      power: (noun: string) => `That's the battery: the ${noun}'s power core. Every other part runs on what it stores.`,
    },
    allFound: "You found all three. Every part is named now, so tap any of them to see its job.",
  },

  panel: {
    tapHint: "Tap a part, or pull it apart to reach the ones inside.",
    job: "Its job: ",
    like: "Think of it as: ",
    fails: "Too small, or failing: ",
  },

  spec: {
    title: "What's the spec sheet saying?",
    hint: "Tap a number to pull out the part it describes.",
  },

  hint: {
    explore: "Tap a part. Drag to turn it.",
    ready: "Start the clock to scatter the parts.",
    won: "Rebuilt. Start a new round from the panel.",
    failed: "Time's up. Start a new round from the panel.",
    bench: "Tap a part on the bench.",
    holding: (called: string) => `Holding the ${called}. Tap its outline.`,
    spec: (text: string, name: string) => `${text}: ${name}`,
  },

  challenge: {
    readyTitle: (noun: string) => `Put the ${noun} back together`,
    readyHow:
      "When the clock starts, the parts scatter across the bench. Tap a part, then tap the outline where it goes. Every round lays the bench out differently and leaves a different part already in.",
    readyOrder: (noun: string) =>
      `Order matters: a part can't go in until the thing it sits on is there. Real ${noun}s differ in the details, but that rule always holds. The right outline too early costs nothing; the wrong outline costs time.`,
    runningTitle: "Rebuild it",
    count: (n: number, total: number) => `${n} of ${total} parts back in.`,
    leftIn: (called: string) => `This round, the ${called} was left in.`,
    holding: (called: string) => `Holding the ${called}. Now tap the spot where it goes, or tap the part again to put it down.`,
    pickFirst: "Tap a part on the bench to pick it up.",
    hintSlot: (called: string) => `Hint: the glowing outline is where the ${called} goes.`,
    hintPick: (called: string) => `Hint: the ${called} can go in now. It's glowing on the bench.`,
    won: (noun: string, parts: number) =>
      `You put ${parts} parts back where they belong. You found the rule on the way: a part can't go in until the thing it sits on is there. Real ${noun}s differ in the details, but that rule always holds.`,
    failed: (n: number, total: number) =>
      `The clock ran out with ${n} of ${total} parts back in. Next round, build from the bottom up: what sits straight on the base first, then the chips that plug into the board, and the screen last.`,
    alreadyIn: (called: string) => `The ${called} is already back in.`,
    slotFirst: (clue: string) => `Pick a part on the bench first. This slot: ${clue}.`,
    placed: (called: string, job: string) => `The ${called} is in. ${job}`,
  },

  stage: {
    rebuild: (noun: string) => `A ${noun} to rebuild, with its parts on a tray at the front of the bench`,
    explore: (noun: string, open: boolean) =>
      `A ${noun} ${open ? "pulled apart into its parts" : "closed up"}. Tap a part to see its job`,
  },

  /** Words drawn on the laptop's screen and on the parts' labels. */
  screen: {
    menu: "Finder    File    Edit    View    Window    Help",
    clock: "Tue 9:41 AM",
    about: "About this laptop",
    rows: [
      ["Processor", "8-core CPU"],
      ["Memory", "8 GB RAM"],
      ["Storage", "256 GB SSD"],
      ["Display", "14-inch"],
      ["Battery", "60 Wh"],
    ],
  },

  stickers: {
    // Two 4 GB sticks make the 8 GB on the spec sheet.
    ram: ["4GB DDR4", "SO-DIMM"],
    ssd: ["NVMe SSD", "256 GB  M.2 2280"],
    battery: ["Li-ion battery", "11.4 V  60 Wh"],
  },

  diagram: {
    closed: (noun: string) => `A side view of the closed ${noun}, top layer first. Every part is a button.`,
    open: (noun: string) => `The ${noun} pulled apart, from the top layer down. Every part is a button.`,
    ready: (noun: string) => `The ${noun}, closed up. Start the clock to take it apart and rebuild it.`,
    won: (noun: string) => `The ${noun}, rebuilt.`,
    group: (noun: string) => `Parts of the ${noun}, layer by layer`,
    rebuild: (noun: string) => `Where the parts of the ${noun} go, top layer first. Empty slots are buttons.`,
    bench: "On the bench",
    benchEmpty: "Nothing left.",
    emptySlot: (clue: string) => `Empty slot: ${clue}`,
    placedPart: (name: string) => `${name}, back in`,
    holding: (name: string) => `Holding: ${name}`,
  },
} as const;

/** The result card a learner can show someone once the checklist is done (scenes/share-card.ts). */
export const SHARE = {
  headline: "Found what's inside a computer",
  /** The 60-second teaser's card. */
  teaser: "Found the power core",
};
