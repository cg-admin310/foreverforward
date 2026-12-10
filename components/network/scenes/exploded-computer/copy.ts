// Every learner-facing word in the "Take it apart" scene, grouped by where it
// shows up. Plain and short, so it can be translated later. What each part is
// and does (names, jobs, clues, spec lines) is content and lives in model.ts.

export const COPY = {
  why: "Know why a device is slow before you pay to replace it.",
  takeaway: "Check your phone's storage and close what you don't use.",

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
    ram: "What fills up with every open tab? Tap it.",
    storage: "Find where your photos live when it's off",
    cpu: "Find the brain",
    power: "Find what powers it",
  },
  /** The phone's wording where it differs. */
  phoneTasks: {
    ram: "What fills up with every open app? Tap it.",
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
    /** Added when "Show me" or the automatic hint lit the answer. */
    hinted: " The hint lit it up.",
    prove: {
      cpu: (called: string, tries: string) => `You proved it straight away: you found the ${called} with no names showing${tries}.`,
      storage: (called: string, tries: string) => `You proved it straight away: you found the ${called}, where files live, with no names showing${tries}.`,
      ram: (called: string, tries: string) => `You proved it straight away: you found the ${called}, what fills up with every open app${tries}.`,
      power: (called: string, tries: string) => `You proved it straight away: you found the ${called} with no names showing${tries}.`,
    },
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
    /** A wrong tap, on the stage: what the part is, in one sentence. */
    miss: (what: string) => `That's ${what}.`,
    /** After three wrong tries the answer glows. */
    autoHint: "Three tries. The part you want is glowing now.",
    showMe: "The part you want is glowing. Tap it.",
    openFirst: "Press Pull it apart first, then tap a part.",
    guessFirst: "Make your guess above first, then tap the part.",
    right: {
      ram: (noun: string) => `Every open tab sits in memory. When it fills up, the ${noun} slows to a crawl.`,
      storage: (noun: string) => `Storage keeps your photos and files while the ${noun} is off.`,
      cpu: (noun: string) => `The processor carries out every step of every app the ${noun} runs.`,
      power: (noun: string) => `The battery is the ${noun}'s power core: every other part runs on what it stores.`,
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

  /** The prove-it round. */
  prove: {
    start: "No names, no hints. Tap each part as it's asked.",
  },

  /** What to do next, above the stage. */
  prompt: {
    open: "Pull it apart to start looking.",
    guess: "Guess first, then tap the part.",
    done: "All found. Tap any part to see its job.",
  },

  /** "Part 3, not yet identified": what a screen reader hears before a part is named. */
  unknown: (n: number) => `Part ${n}, not yet identified`,
  unknownShort: (n: number) => `Part ${n}`,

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
    start: "Start the clock",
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
    phoneRam: ["LPDDR5", "8 GB"],
    phoneNand: ["NAND", "256 GB"],
    phoneBattery: ["Li-ion polymer", "3.88 V  13 Wh"],
    // The gaming PC's labels match its spec sheet: two 16 GB sticks make 32 GB.
    desktopRam: ["16GB DDR5", "DIMM"],
    desktopSsd: ["NVMe SSD", "1 TB  M.2 2280"],
    desktopGpu: ["Graphics card", "12 GB VRAM"],
    desktopPsu: ["750 W power supply", "Do not open"],
  },

  /**
   * The gaming PC (Press Start, chapter "rig"): its own finds, each a gaming
   * problem to pin on a part, and its own guess (RAM or VRAM, the mix-up the
   * course warns about). Words not listed here are shared with the laptop.
   */
  desktop: {
    why: "Know which part causes the lag before you spend money fixing it.",
    takeaway: "Press Ctrl + Shift + Esc, open Performance, click GPU and find its dedicated memory.",
    tasks: {
      storage: "Long loading screens? Tap the part to blame.",
      heat: "Worse the longer you play? Tap what fixes it.",
      gpu: "Choppy or stuttering picture? Tap the part to blame.",
    },
    proofs: {
      storage: (called: string, tries: string) => `You found the ${called}, where the game loads from${tries}.`,
      heat: (called: string, tries: string) => `You picked the ${called}: a slowdown that builds up is heat, and airflow fixes it${tries}.`,
      gpu: (called: string, tries: string) => `You found the ${called}, which draws every frame and keeps its textures in VRAM${tries}.`,
      prove: {
        storage: (called: string, tries: string) => `You proved it straight away: you found the ${called}, where games load from, with no names showing${tries}.`,
        heat: (called: string, tries: string) => `You proved it straight away: you picked the ${called} to fix a slowdown from heat, with no names showing${tries}.`,
        gpu: (called: string, tries: string) => `You proved it straight away: you found the ${called}, which draws every frame, with no names showing${tries}.`,
      },
    },
    right: {
      storage: "Loading screens wait on storage. A game on an SSD loads far faster than one on an old spinning drive.",
      heat: "It started fast, so the parts are strong enough. Heat built up. Clean the dust and keep air moving: in at the front, out the back.",
      gpu: "The graphics card draws every frame, and its VRAM holds the textures. Turn the graphics or texture settings down a step and it keeps up.",
    },
    /** A wrong tap on a find that the course warns about: the coaching line instead of the plain one. */
    miss: {
      "storage:ram": "That's the RAM. It holds what's loaded now and forgets it at power off, so the game has to load from somewhere else.",
      "heat:gpu": "That's the graphics card. It was smooth at first, so it's fast enough. A slowdown that builds up is heat.",
      "heat:cpu": "That's the processor. It was fast at first, so it's strong enough. A slowdown that builds up is heat.",
      "heat:psu": "That's the power supply. A bigger one won't cool anything or add speed.",
      "gpu:cpu": "That's the processor. It runs the game's rules. The part that draws the picture is usually the one to blame for a choppy picture.",
      "gpu:ram": "That's the RAM, the whole computer's workspace. VRAM lives on another part.",
      "gpu:psu": "That's the power supply. A bigger one feeds the parts but doesn't add speed.",
    } as Partial<Record<string, string>>,
    predict: {
      question: "A big, detailed area loads and the game stutters. The rig has plenty of RAM. What's running out?",
      options: [
        { id: "ram", label: "RAM" },
        { id: "vram", label: "VRAM on the graphics card" },
        { id: "storage", label: "Space on the SSD" },
      ],
      answer: "vram",
      explain:
        "Textures live in VRAM, the graphics card's own memory. More regular RAM doesn't help once VRAM is full. Turn texture quality down a step.",
    },
    failed: (n: number, total: number) =>
      `The clock ran out with ${n} of ${total} parts back in. Next round, start with the motherboard, then what plugs into it: the processor before its cooler, and the SSD before the graphics card.`,
    diagram: {
      closed: "The gaming PC seen through its glass side, the layer nearest you first. Every part is a button.",
      open: "The gaming PC pulled apart, the layer nearest the glass first. Every part is a button.",
      rebuild: "Where the parts of the gaming PC go, the layer nearest the glass first. Empty slots are buttons.",
    },
    /** Words on the stage when the case fans or the cooler are picked. */
    air: {
      in: "Cool air in",
      out: "Hot air out",
    },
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

/**
 * What a part is, in a phrase, for a wrong tap's verdict ("That's the fan,
 * which blows heat out of the case.").
 */
export const WHAT: Record<string, string> = {
  "laptop:screen": "the screen, which shows the picture",
  "laptop:keyboard": "the keyboard deck, which reads your key presses",
  "laptop:cooler": "the heat pipe, which carries heat away from the processor",
  "laptop:fan": "the fan, which blows heat out of the case",
  "laptop:cpu": "the processor, which runs every app step by step",
  "laptop:ram": "the memory, which holds what you have open right now",
  "laptop:ssd": "the storage, which keeps your files while it's off",
  "laptop:wifi": "the Wi-Fi card, which talks to your router",
  "laptop:board": "the motherboard, which connects every part",
  "laptop:ports": "the ports, where cables plug in",
  "laptop:battery": "the battery, which powers it away from the charger",
  "laptop:bottom": "the bottom cover, which holds and protects the rest",
  "phone:screen": "the screen, which shows the picture and feels your touch",
  "phone:soc": "the processor, which runs every app",
  "phone:memory": "the memory, which holds the apps you have open",
  "phone:storage": "the storage chip, which keeps your photos while it's off",
  "phone:cameras": "the cameras, which turn light into pictures",
  "phone:board": "the logic board, which connects every part",
  "phone:battery": "the battery, which powers the phone",
  "phone:antennas": "the antennas, which pick up cell and Wi-Fi signals",
  "phone:back": "the back and frame, which hold and protect the rest",
  "desktop:intake": "the intake fans, which pull cool air in",
  "desktop:exhaust": "the exhaust fan, which pushes hot air out",
  "desktop:cooler": "the liquid cooler, which carries heat from the processor to the radiator",
  "desktop:gpu": "the graphics card, which draws every frame",
  "desktop:ram": "the RAM, which holds what's loaded right now",
  "desktop:ssd": "the SSD, which keeps the game installed",
  "desktop:cpu": "the processor, which runs the game's rules",
  "desktop:board": "the motherboard, which connects every part",
  "desktop:psu": "the power supply, which feeds every part steady power",
  "desktop:case": "the case, which holds every part and guides the air",
};

/** The result card a learner can show someone once the checklist is done (scenes/share-card.ts). */
export const SHARE = {
  headline: "Found what's inside a computer",
  /** The 60-second teaser's card. */
  teaser: "Found the power core",
  /** The gaming PC's card (Press Start). */
  desktop: "Found where the lag lives",
};
