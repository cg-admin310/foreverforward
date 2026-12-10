// Every word a learner reads in "Layer by layer", in one place and grouped by
// where it shows up, so the scene can be translated without touching its
// logic. Plain strings where nothing changes; small functions where a number
// or a name is dropped into the sentence. Wording is for ages 13 and up.

export const WHY = "Every print is a trade-off between strength, finish and time.";
export const TAKEAWAY = "Pick one thing you'd print and say which setting matters most for it.";

export const COPY = {
  scene: {
    title: "Layer by layer",
    challengeTitle: "Rush job",
  },

  /** The things you can print. `short` is for the middle of a sentence. */
  objects: {
    stand: {
      name: "Phone stand",
      short: "phone stand",
      blurb: "A stand that holds your phone at an angle. Its back leans, but only a little, so every layer sits mostly on the one below.",
    },
    keychain: {
      name: "Name keychain",
      short: "keychain",
      blurb: (initials: string) => `A flat tag with your initials, ${initials}, raised on top. Short and flat, so it prints quickly.`,
    },
    gear: {
      name: "Small gear",
      short: "gear",
      blurb: "A 12-tooth gear, 30 mm across, like the ones in robot kits. It turns under load, so strength matters.",
    },
    arch: {
      name: "Little arch",
      short: "arch",
      blurb: "A small arch with a round opening. Near the top of the opening, each layer reaches out past the one below it.",
    },
  },

  /** How strong each infill setting comes out. `mid` is for the middle of a sentence. */
  strength: {
    10: { label: "Light", mid: "light", note: "Fine for things that just sit there. It snaps if you lean on it." },
    20: { label: "Everyday", mid: "everyday", note: "The usual choice. Strong enough for most things you handle." },
    50: { label: "Sturdy", mid: "sturdy", note: "Good for parts that take a load, like gears and brackets." },
    100: { label: "Solid", mid: "solid", note: "Solid plastic all the way through. Strongest, but slow and heavy." },
  },

  /** How smooth each layer height comes out. */
  quality: {
    0.1: { label: "Fine", finish: "smoothest", note: "Very smooth. The layer lines are hard to see, but it takes the longest." },
    0.2: { label: "Standard", finish: "smooth", note: "Smooth enough for most things, at a normal speed." },
    0.3: { label: "Draft", finish: "rough", note: "Fastest. You can see and feel the layers on curved surfaces." },
  },

  units: {
    minutes: (n: number) => `${n} min`,
    hours: (h: number) => `${h} h`,
    hoursMinutes: (h: number, m: number) => `${h} h ${m} min`,
    grams: (g: number) => `${g} g`,
    meters: (m: number) => `${m} m`,
    mm: (v: number) => `${v} mm`,
    percent: (v: number) => `${v}%`,
  },

  toolbar: {
    model: "Model",
    slice: "Slice it",
    print: "Print",
    startPrinting: "Start printing",
    skip: "Skip ahead",
    again: "Print again",
    sliceFirst: "Slice it first",
    startClock: "Start the clock",
    newRound: "New round",
    /** The three steps, numbered, so they read as a sequence. */
    step: (n: number) => `${n}.`,
    steps: "Model, slice, print",
    pick: "What to print",
  },

  /** The next thing to do, in one short line over the stage. */
  prompt: {
    guess: "Make your guess about the arch first.",
    slice: "Press Slice it to cut it into layers.",
    settings: "Pick your settings, then press Print.",
    printing: "Watch it build, or skip ahead.",
    stronger: "Now raise the strength and print it again, to compare.",
    pickArch: "Now pick the Little arch.",
    archFix: "Turn supports on and print the arch again.",
    archPrint: "Print the arch and see if your guess holds.",
    faster: "Now make it print faster than the everyday settings.",
    allDone: "All done. Pick another object to try.",
    challengeReady: "Press Start the clock.",
    challengeRun: "Pick settings that meet every need, then press Print it.",
    proving: "Pick settings that meet every need, then press Print it.",
  },

  /** Verdicts on the stage. */
  notice: {
    printed: (short: string, time: string, plastic: string) => `Your ${short} is done: about ${time} on a real printer, ${plastic} of plastic.`,
    fairTest: "To compare strength, change only the infill: the layer height or supports changed too.",
    notStronger: "That's not stronger than your last print of it. Raise the infill to compare.",
    sagged: "The arch sagged: the top of the opening had nothing under it while it printed.",
    clean: "Clean: the supports held up the opening while it cooled.",
    proved: "That's the hardest check: strength, finish and time, all at once.",
    hintStronger: (infill: number) => `Pick ${infill}% infill (it's glowing), keep the rest the same, and print again.`,
    hintSupports: "Turn supports on (it's glowing), then print the arch again.",
    hintFaster: "Pick 0.3 mm layers (it's glowing): fewer layers, so a faster print.",
  },

  settings: {
    layerHeight: "Layer height: finish and time",
    infill: "Infill: strength and time",
    supports: "Supports: hold up overhangs",
    on: "On",
    off: "Off",
    /** Each choice says what it means, not just its number. */
    layerChoice: (label: string, mm: number) => `${label}, ${mm} mm layers`,
    infillChoice: (label: string, percent: number) => `${label}, ${percent}% filled`,
    supportsChoice: (on: boolean) => (on ? "On, with supports" : "Off, no supports"),
    locked: "The settings stay as they were for the print that won. A new round starts fresh.",
  },

  stats: {
    time: "Print time",
    plastic: "Plastic",
    strength: "Strength",
    finish: "Finish",
    about: (value: string) => `about ${value}`,
    filament: (length: string) => `(${length} of filament)`,
    note: "Estimates are rounded, for PLA plastic on a typical home printer.",
    lastPrint: (infill: number, time: string) => `Your last print: ${infill}% infill, about ${time}.`,
  },

  panel: {
    modelHint: "Slice it to see the layers the printer will build.",
    slicedTitle: (layers: number, mm: number) => `${layers} layers, ${mm} mm each`,
    slicedBody: (short: string, layers: number) =>
      `The slicer cut the ${short} into ${layers} thin layers and planned a path for each one: the outline walls first, then the infill pattern inside.`,
    slicedGrouped: (n: number) =>
      `Real layers are too thin to see from here, so each slice in the picture is ${n} layers. Drag the slider, or the handle beside the part in 3D, to look at any one of them.`,
    slicedSingle: "Each slice in the picture is one real layer. Drag the slider, or the handle beside the part in 3D, to look at any one of them.",
    slicedSag: "The red part of the arch leans out more than about 45 degrees with nothing under it. Printed like this, it will sag.",
    noSupportsNeeded: (short: string) => `Nothing on the ${short} leans out far enough to need supports, so the slicer adds none.`,
    readyTitle: "Ready to print",
    readyBody: "The settings changed, so the slicer made a new plan. Start the print to watch it build layer by layer.",
    printingTitle: (short: string) => `Printing the ${short}`,
    printingBody:
      "The hotend melts the plastic at about 200 °C, and the nozzle lays it down in a thin line: this layer's outline walls first, then the infill inside.",
    printingMotion: (mm: number) => `The bed slides front to back and the head slides side to side. After each layer, the head rises ${mm} mm.`,
    printingSag: "Watch the inside of the arch. These layers reach out over nothing, so the soft plastic droops.",
    doneTitle: (short: string) => `Your ${short} is done`,
    doneBody: (time: string, plastic: string) =>
      `On a real printer this takes about ${time}. You watched it sped up. It used about ${plastic} of plastic.`,
    sagTitle: "The arch sagged",
    sagBody: (mm: number) =>
      `About ${mm} mm up, the inside of the opening starts leaning out more than about 45 degrees. Each new line of soft plastic had mostly air under it, so it drooped before it cooled.`,
    sagFix: "The underside came out saggy and stringy. Turn supports on and print it again.",
    cleanTitle: "The arch came out clean",
    cleanBody:
      "The support columns held up the underside while it cooled. Once the print is cold, you snap them off. They leave small marks you can sand smooth.",
    cleanCost: (time: string, plastic: string) => `Supports cost about ${time} and ${plastic} of plastic you throw away.`,
    supportsNote: "Supports are thin columns that hold up overhangs while they print. You break them off afterward.",
  },

  challenge: {
    /** Each round is one of these jobs. `lesson` follows a clear; `trick` follows a round that ran out of time. */
    jobs: {
      gearRush: {
        title: "Rush job: a robot gear",
        ask: (limit: string) =>
          `A robot team broke a gear and needs a new one in ${limit} or less. It turns under load, so it has to be sturdy.`,
        lesson:
          "Thick layers cut the number of layers, which bought the time for sturdy infill. The teeth come out a little rougher, which a robot won't mind.",
        trick: "Infill makes it strong but slow, so win the time back somewhere else. Thicker layers mean fewer layers to print.",
      },
      gearSmooth: {
        title: "A gear for a display",
        ask: (limit: string) =>
          `A gear for a model people will look at closely: smooth teeth, and sturdy enough to turn, in ${limit} or less.`,
        lesson: "Smooth means thinner layers, and those take longer, so the infill stayed at sturdy and went no higher.",
        trick: "Smooth rules out the thickest layers. Then keep the infill as low as sturdy allows: solid takes too long.",
      },
      archSmooth: {
        title: "An arch for a model railway",
        ask: (limit: string) =>
          `A small arch for a model railway: smooth, with a clean opening, in ${limit} or less. It just sits there, so it doesn't need to be strong.`,
        lesson: "Supports kept the opening clean and thinner layers kept it smooth. Light infill won the time back, because it only has to sit there.",
        trick: "The opening sags without supports. Supports add time, so take it back from the infill: this arch only has to sit there.",
      },
      archSturdy: {
        title: "An arch for a robot course",
        ask: (limit: string) =>
          `An arch that robots will bump into on a practice course: sturdy, with a clean opening, in ${limit} or less.`,
        lesson: "Supports for the opening, sturdy infill for the bumps, and thick layers to pay for both.",
        trick: "It needs supports for the opening and sturdy infill for the bumps. Both take time, so pay for them with thicker layers.",
      },
      stand: {
        title: "A phone stand before practice",
        ask: (limit: string) => `A friend wants a phone stand they'll use every day, done in ${limit} or less.`,
        lesson: "Everyday strength was enough. The stand is tall, so most of the time goes into layers, and thicker layers meant far fewer of them.",
        trick: "Everyday strength is enough here. The stand is tall, so thicker layers save the most time.",
      },
      keychain: {
        title: "A keychain with sharp letters",
        ask: (limit: string) =>
          `A keychain for a gift: letters crisp enough to read up close, strong enough to carry every day, in ${limit} or less.`,
        lesson: "The finest layers made the letters crisp. The keychain is small, so they still fit the deadline, with the infill kept at everyday.",
        trick: "Crisp letters need the finest layers. Those take longer, so keep the infill at everyday and no higher.",
      },
    },
    howTo: "Pick the settings, then press Print it. Sending settings that miss a need counts as a wrong move.",
    goalStrong: (need: string, now: string) => `${need} or stronger (now ${now})`,
    goalFinish: (max: number, now: number) => `Layers ${max} mm or thinner, for the finish (now ${now} mm)`,
    goalHeld: (on: boolean) => `The opening doesn't sag (supports ${on ? "on" : "off"})`,
    goalFast: (limit: string, now: string) => `Done in ${limit} or less (now about ${now})`,
    met: " (met)",
    notMet: " (not met yet)",
    printIt: "Print it",
    tooWeak: (infill: number, strength: string, need: string) =>
      `At ${infill}% infill it comes out ${strength}, and this job needs ${need}.`,
    tooRough: (mm: number, max: number) => `${mm} mm layers are too rough for this job. It needs ${max} mm or thinner.`,
    sags: "With supports off, the opening will sag.",
    tooSlow: (time: string, limit: string) => `That takes about ${time}, and the job needs it in ${limit}.`,
    hint: "Which setting should I change?",
    hintLayer: (mm: number) => `Try ${mm} mm layers. That button is glowing.`,
    hintInfill: (infill: number) => `Try ${infill}% infill. That button is glowing.`,
    hintSupports: "Turn supports on. That button is glowing.",
    hintReady: "These settings work. Press Print it.",
    wonSent: (mm: number, infill: number, supports: boolean, time: string, limit: string) =>
      `You sent it at ${mm} mm layers and ${infill}% infill${supports ? " with supports" : ""}: about ${time}, inside the ${limit} deadline.`,
    lostNext: "The next round is a different print job.",
    locked: "Start the clock to pick settings.",
  },

  // Each task ticks on a finished print, never on a setting alone.
  tasks: {
    print: "Slice something into layers and print it",
    stronger: "Print it, raise the strength, print again: compare",
    arch: "Print the arch without it sagging",
    /** Only when the arch isn't on offer. */
    faster: "Print something faster than the everyday settings",
  },

  /** What the learner did, for the "What you just proved" card. */
  proofs: {
    print: (short: string, layers: number, time: string, plastic: string) =>
      `You sliced the ${short} into ${layers} layers and printed it: about ${time} on a real printer, with ${plastic} of plastic.`,
    stronger: (short: string, infill: number, strength: string, cost: string) =>
      `You printed the ${short} at ${infill}% infill, ${strength} instead of everyday. ${cost}`,
    costBoth: (time: string, was: string, plastic: string, wasPlastic: string) =>
      `It took about ${time} instead of ${was} and used ${plastic} of plastic instead of ${wasPlastic}.`,
    costPlastic: (plastic: string, wasPlastic: string) => `It used ${plastic} of plastic instead of ${wasPlastic}.`,
    costTime: (time: string, was: string) => `It took about ${time} instead of ${was}.`,
    costNone: "On something this small, the extra strength cost almost nothing.",
    /** A real comparison: the same object, printed twice, only the infill raised. */
    strongerVs: (short: string, was: number, wasMid: string, now: number, nowMid: string, wasTime: string, time: string, wasPlastic: string, plastic: string) =>
      time !== wasTime
        ? `You printed the ${short} at ${was}% (${wasMid}), then ${now}% (${nowMid}): about ${time} instead of ${wasTime}, and ${plastic} of plastic instead of ${wasPlastic}.`
        : `You printed the ${short} at ${was}% (${wasMid}), then ${now}% (${nowMid}): still about ${time}, but ${plastic} of plastic instead of ${wasPlastic}.`,
    provePrint: (short: string, time: string, limit: string) =>
      `You proved it straight away: you set up the ${short} for a rush job and printed it in about ${time}, inside the ${limit} deadline.`,
    proveStronger: (infill: number, mid: string, mm: number) =>
      `You proved it straight away: you gave it ${infill}% infill (${mid}) and paid for the time with ${mm} mm layers.`,
    proveArch: "You proved it straight away: you turned supports on so the arch's opening couldn't sag, and still made the deadline.",
    proveFaster: (time: string, limit: string) =>
      `You proved it straight away: you traded finish for time and printed it in about ${time}, inside ${limit}.`,
    faster: (short: string, time: string, was: string, mm: number, infill: number) =>
      `You printed the ${short} in about ${time} instead of ${was}, with ${mm} mm layers and ${infill}% infill.`,
    archSagged: (mm: number, time: string, plastic: string) =>
      `You watched the arch sag about ${mm} mm up, then turned supports on and printed it clean. The supports cost about ${time} and ${plastic} of plastic.`,
    archClean: (time: string, plastic: string) =>
      `You turned supports on and printed the arch clean. The supports cost about ${time} and ${plastic} of plastic you snap off afterward.`,
  },

  /** The big words on the card a learner can show someone when the checklist is done. */
  share: {
    sawSag: "Saw the arch sag, then fixed it",
    sawSagDetail: (mm: number, time: string) =>
      `With supports off it sagged about ${mm} mm up. Supports printed it clean for about ${time} more.`,
    archClean: "Printed the arch clean",
    archCleanDetail: (time: string, plastic: string) =>
      `Supports held up the opening while it cooled: about ${time} and ${plastic} of plastic.`,
    faster: (time: string) => `Printed in ${time}`,
    fasterDetail: (short: string, was: string) => `The ${short}, down from about ${was} on everyday settings.`,
  },

  /** The guess before the arch is sliced or printed. */
  predict: {
    question: "The top of the arch's opening has nothing under it. Printed with supports off, what happens?",
    options: [
      { id: "clean", label: "It prints clean" },
      { id: "sag", label: "The underside sags" },
      { id: "skip", label: "The printer skips that part" },
    ],
    answer: "sag",
    explain:
      "Soft plastic needs something under it. Past about 45 degrees, each new line hangs mostly over air and droops before it cools. Supports hold it up while it prints, and you snap them off after.",
    /** Shown on Slice and Print while the arch waits for a guess. */
    first: "Make your guess first",
  },

  /** The four parts of the printer you can tap, and what each one does. */
  parts: {
    heading: "What this part does",
    hint: "Tap a part of the printer to see what it does.",
    close: "Close",
    open: (name: string) => `${name}: what it does`,
    nozzle: {
      name: "Hot end and nozzle",
      label: "Nozzle",
      text: "This is the part that melts the plastic. The hot end heats to about 200 °C, and the brass nozzle at its tip lays the melted plastic down in a line 0.4 mm wide.",
    },
    bed: {
      name: "Heated bed",
      label: "Heated bed",
      text: "The print is built on this plate. It is kept at about 60 °C so the first layer sticks and the part doesn't curl up as it cools. On this printer the bed slides front to back.",
    },
    spool: {
      name: "Filament spool",
      label: "Filament spool",
      text: "The plastic comes as filament: a string 1.75 mm thick, wound on a reel. A motor on the print head pulls it off the spool, through the clear tube, and pushes it into the hot end.",
    },
    screen: {
      name: "Control screen",
      label: "Control screen",
      text: "The printer's small computer. It reads the plan the slicer made and moves the motors to follow it. The screen shows the layer it's on, how far along it is and how hot the nozzle is.",
    },
  },

  /** The enclosed printer: the parts that work differently from the open one. */
  enclosed: {
    bed: {
      name: "Heated bed",
      label: "Heated bed",
      text: "The print is built on this plate, kept at about 60 °C so the first layer sticks. On this printer the head moves side to side and front to back, and the bed lowers one layer at a time.",
    },
    spool: (unit: string) => ({
      name: `${unit}: the filament unit`,
      label: unit,
      text: `The plastic comes as filament, wound on spools. The ${unit} holds several spools and feeds the one the print needs, so one print can change color layer by layer.`,
    }),
    door: "The glass door and sides keep the warm air in and little hands out while it prints.",
    concept: (model: string) => `Concept: your ${model} here`,
  },

  /** The small screen on the printer's control box. */
  screen: {
    ready: "READY",
    /** Before slicing: a model is loaded, with nothing to print yet. */
    model: "MODEL",
    sliceFirst: "Slice it to print",
    sliced: "SLICED",
    printing: "PRINTING",
    done: "DONE",
    layer: (n: number, total: number) => `Layer ${n} / ${total}`,
    nozzle: (degrees: number) => `Nozzle ${degrees}°C`,
    bed: (degrees: number) => `Bed ${degrees}°C`,
  },

  view: {
    showTop: "See this layer from above",
    hideTop: "Hide the view from above",
    partMore: "What it does",
    partLess: "Less",
    layer: (n: number, total: number) => `Layer ${n} of ${total}`,
    layerFromAbove: (n: number) => `Layer ${n}, from above`,
    layerBeingDrawn: (n: number) => `Layer ${n}, from above, as the nozzle draws it`,
    fromAbove: "From above",
    fromSide: "From the side",
    fromSideSliced: "From the side, sliced",
    printerFront: "The printer from the front, building up",
    heightUp: (mm: string) => `${mm} mm up`,
    sliderValue: (n: number, total: number, mm: string) => `Layer ${n} of ${total}, ${mm} mm up`,
    printFinished: "Print finished",
    readyToPrint: "Ready to print",
    speedUp: (times: number) => `Shown about ${times} times faster than real`,
    progress: "Print progress",
    sagging: "Sagging",
    /** Over the glowing model above the bed, before it's sliced. */
    preview: "Model preview",
    modelNote: (short: string) => `This is the ${short} as a 3D model. Press Slice it to cut it into layers.`,
    legend: {
      walls: "Outline walls",
      infill: "Infill",
      supports: "Supports",
      overhang: "Overhang with nothing under it",
    },
    /** Descriptions for screen readers. */
    aria: {
      topLayer: (loops: number, lines: number, columns: number) =>
        `Top view of the layer: ${loops} outline ${loops === 1 ? "loop" : "loops"} and ${lines} infill lines${
          columns ? `, plus ${columns} support columns` : ""
        }.`,
      topModel: (short: string) => `Top view of the ${short}.`,
      sidePrinting: (shown: number, total: number) => `Side view: ${shown} of ${total} slices printed.`,
      sideSlices: (short: string, total: number, apart: boolean) =>
        `Side view: the ${short} cut into ${total} slices${apart ? ", pulled apart so you can see them" : ""}.`,
      printer: (shown: number, total: number) =>
        `The printer from the front: frame, bed, print head and spool. ${shown} of ${total} slices printed. Four parts are buttons: the nozzle, the bed, the spool and the control screen.`,
      stagePrinting: (short: string) => `A 3D printer building the ${short} layer by layer`,
      stageModel: (short: string) => `A 3D printer on a workbench, with the ${short} glowing above its bed as a preview`,
      stageSliced: (short: string, layers: number) =>
        `A 3D printer on a workbench, with the ${short} above its bed sliced into ${layers} layers`,
    },
  },
};
