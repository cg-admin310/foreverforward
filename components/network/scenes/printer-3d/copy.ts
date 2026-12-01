// Every word a learner reads in "Layer by layer", in one place and grouped by
// where it shows up, so the scene can be translated without touching its
// logic. Plain strings where nothing changes; small functions where a number
// or a name is dropped into the sentence. Wording is for ages 13 and up.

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
  },

  settings: {
    layerHeight: "Layer height",
    infill: "Infill",
    supports: "Supports",
    on: "On",
    off: "Off",
    locked: "The settings are locked while the winning print runs. Press Try again to pick new ones.",
  },

  stats: {
    time: "Print time",
    plastic: "Plastic",
    strength: "Strength",
    finish: "Finish",
    about: (value: string) => `about ${value}`,
    filament: (length: string) => `(${length} of filament)`,
    note: "Estimates are rounded, for PLA plastic on a typical home printer.",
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
    readyTitle: "Rush job: a robot gear",
    readyBody: (limit: string) =>
      `A robot team broke a gear and needs a new one printed in ${limit} or less. It turns under load, so it has to be sturdy.`,
    readyClock: (seconds: number) => `You have ${seconds} seconds to pick the settings. The clock starts when you press start.`,
    start: "Start the clock",
    runningTitle: "Pick settings that work",
    secondsLeft: (seconds: number) => `${seconds}s left`,
    goalStrong: (now: string) => `Sturdy or stronger (now ${now})`,
    goalFast: (limit: string, now: string) => `Done in ${limit} or less (now about ${now})`,
    met: " (met)",
    notMet: " (not met yet)",
    printIt: "Print it",
    tooWeak: (infill: number, strength: string) => `At ${infill}% infill it comes out ${strength}, and the team needs sturdy.`,
    tooSlow: (time: string, limit: string) => `That takes about ${time}, and the team needs it in ${limit}.`,
    lostTitle: "Time's up",
    lostBody:
      "Here's the trick: infill makes it strong but slow, so win the time back somewhere else. Thicker layers mean fewer layers to print.",
    tryAgain: "Try again",
    wonTitle: (seconds: number) => `Sent to the printer in ${seconds} seconds`,
    wonDoneTitle: (seconds: number) => `Done, and sent in ${seconds} seconds`,
    wonBody: (mm: number, infill: number) =>
      `Thick ${mm} mm layers cut the number of layers, which bought the time for ${infill}% infill. The teeth come out a little rougher, which a robot won't mind.`,
  },

  tasks: {
    slice: "Slice it and look at a single layer",
    faster: "Make it print faster",
    stronger: "Make it stronger",
    arch: "Print the arch without it sagging",
    nozzle: "On the printer, find the part that melts the plastic",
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

  /** The small screen on the printer's control box. */
  screen: {
    ready: "READY",
    printing: "PRINTING",
    done: "DONE",
    layer: (n: number, total: number) => `Layer ${n} / ${total}`,
    nozzle: (degrees: number) => `Nozzle ${degrees}°C`,
    bed: (degrees: number) => `Bed ${degrees}°C`,
  },

  view: {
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
      stageModel: (short: string) => `The ${short}`,
      stageSliced: (short: string, layers: number) => `The ${short}, sliced into ${layers} layers`,
    },
  },
};
