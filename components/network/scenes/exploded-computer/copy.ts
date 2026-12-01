// Every learner-facing word in the "Take it apart" scene, grouped by where it
// shows up. Plain and short, so it can be translated later. What each part is
// and does (names, jobs, clues, spec lines) is content and lives in model.ts.

export const COPY = {
  toolbar: {
    explode: "Pull it apart",
    close: "Put it back",
    hint: "Tap any part to see its job",
  },

  tasks: {
    explode: "Pull it apart",
    ram: "Find the part that remembers what you're doing right now",
    storage: "Find where your photos live when it's off",
    cpu: "Find the brain",
  },

  panel: {
    tapHint: "Tap a part, or pull it apart to reach the ones inside.",
    job: "Its job: ",
    like: "Think of it as: ",
    fails: "Too small, or failing: ",
  },

  spec: {
    title: "What's the spec sheet saying?",
    hint: "Tap a number to light up the part it describes.",
  },

  hint: {
    explore: "Tap a part. Drag to turn it.",
    ready: "Start the clock to scatter the parts.",
    won: "Rebuilt. Run it again from the panel.",
    bench: "Tap a part on the bench.",
    holding: (called: string) => `Holding the ${called}. Tap its outline.`,
    spec: (text: string, name: string) => `${text}: ${name}`,
  },

  challenge: {
    readyTitle: (noun: string) => `Put the ${noun} back together`,
    readyHow: "When the clock starts, the parts scatter across the bench. Tap a part, then tap the outline where it goes.",
    readyOrder: "Order matters: some parts sit on top of others, the way a technician rebuilds one.",
    start: "Start the clock",
    runningTitle: "Rebuild it",
    seconds: (s: number) => `${s}s`,
    count: (n: number, total: number) => `${n} of ${total} parts back in.`,
    holding: (called: string) => `Holding the ${called}. Now tap the spot where it goes.`,
    pickFirst: "Tap a part on the bench to pick it up.",
    canGo: (names: string) => `Parts that can go in right now: ${names}.`,
    wonTitle: (s: number) => `Rebuilt in ${s} seconds`,
    won: "Every part is back where it belongs. Technicians work in the same order: the big pieces first, then the chips that sit on them, then the cover.",
    again: "Run it again",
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
      ["Memory", "16 GB RAM"],
      ["Storage", "512 GB SSD"],
      ["Display", "14-inch"],
      ["Battery", "60 Wh"],
    ],
  },

  stickers: {
    ram: ["16GB DDR5", "SO-DIMM"],
    ssd: ["NVMe SSD", "512 GB  M.2 2280"],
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
