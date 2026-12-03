// Every word a member reads in "Internet from orbit", in one place, grouped
// by where it shows. Numbers are passed in already formatted, so a
// translation only has to move words around.

export const orbitCopy = {
  title: "Internet from orbit",
  stage: "Earth with low and high orbit satellites",

  toolbar: {
    send: {
      low: "Send through low orbit",
      high: "Send through high orbit",
    },
    scale: "Not to scale: high orbit is about 65 times farther up",
  },

  orbits: {
    low: {
      name: "Low orbit",
      satellite: "Low orbit satellite",
      through: "Through low orbit",
      period: "about 95 minutes",
      delay: (ms: number) => `about ${ms} thousandths of a second`,
      typical: "In real use the full round trip is usually 25 to 50 thousandths of a second.",
      about:
        "Because each one moves so fast, a dish hands your connection from one satellite to the next every few minutes. That's why low-orbit internet needs thousands of them.",
      feel: "Fast enough for video calls and games. The signal also hops between satellites by laser to cover distance.",
    },
    high: {
      name: "High orbit",
      satellite: "High orbit satellite",
      through: "Through high orbit",
      period: "one day, the same time Earth takes to spin",
      delay: (ms: number) => `about ${ms} thousandths of a second, roughly a quarter second`,
      typical: "In real use the full round trip is usually over half a second.",
      about: "It keeps pace with Earth's spin, so it hangs over the same spot and a dish can point at it and never move.",
      feel: "Fine for streaming a show. Rough for a video call or a game, where every delay is felt.",
    },
  },

  panel: {
    intro: {
      title: "Internet from space",
      body: [
        "Where cables don't reach, a dish on the roof talks to satellites instead. How high they fly changes how fast your connection feels.",
        "Tap a satellite to choose its orbit, then tap the home dish to send a signal. Try both orbits.",
      ],
    },
    card: {
      height: (km: string, period: string) => `About ${km} km up. One trip around Earth takes ${period}.`,
      next: "This orbit is chosen. Tap the home dish to send a signal through it.",
    },
    sent: {
      callNext: "Now a video call. Send it through the orbit that won't lag.",
      trip: (km: string, delay: string, typical: string) =>
        `Up ${km} km and back down again. Even at the speed of light, that takes ${delay}, before any other delays. ${typical}`,
    },
    station: {
      title: "Ground station",
      body: [
        "A big dish that's plugged into the rest of the internet by cable.",
        "Your signal goes up from your dish, comes back down here, and travels the rest of the way on the ground.",
      ],
    },
  },

  table: {
    orbit: "Orbit",
    height: "Height",
    shortest: "Shortest trip",
    km: (km: string) => `${km} km`,
    ms: (ms: string) => `${ms} ms`,
    unknown: "?",
  },

  tasks: {
    low: "Get a signal down through low orbit",
    high: "Get one down through high orbit",
    call: "Send a video call the way that won't lag",
  },

  /** What the learner did, for the "What you just proved" card. Numbers come in formatted. */
  proofs: {
    low: (km: string, ms: string) =>
      `You sent a signal through low orbit, ${km} km up, and its shortest trip up and back down took ${ms} thousandths of a second.`,
    high: (km: string, ms: string) =>
      `You sent a signal through high orbit, ${km} km up, and its shortest trip up and back down took ${ms} thousandths of a second.`,
    call: (lowMs: string, highMs: string) =>
      `Knowing both, you sent the video call through low orbit: ${lowMs} thousandths of a second instead of ${highMs}, so the call doesn't lag.`,
  },

  /** Asked before the second orbit is timed; it's answered once both have been. */
  predict: {
    question: "Which orbit gets a signal to the ground station faster?",
    options: (hops: number) => [
      { id: "low", label: `Low orbit, with ${hops} satellites to hop` },
      { id: "high", label: "High orbit, with just 1" },
      { id: "same", label: "Same: it's all light speed" },
    ],
    answer: "low",
    explain:
      "Light is fast, but not instant. High orbit is about 65 times farther up, so the trip takes about 65 times longer. Hopping between low satellites costs far less than that climb.",
    first: "Make your prediction above, then send through the other orbit.",
  },

  /** Labels drawn on the 3D scene. */
  labels: {
    home: "Home dish",
    station: "Ground station",
    high: "High orbit",
    squeezed: "Distances squeezed to fit",
    tapToSend: "Tap to send",
    sending: "Sending",
    tapToChoose: "Tap to choose",
    chosen: "Chosen",
    whatItDoes: "Tap to see what it does",
    laser: "Laser links between satellites",
    shortest: (ms: string) => `Shortest trip ${ms} ms`,
  },

  /** The flat cross-section. */
  diagram: {
    label: "Cross-section of Earth with both orbits",
    low: (km: string) => `Low orbit, ${km} km up`,
    high: (km: string) => `High orbit, ${km} km up`,
    shortest: (ms: string) => `Shortest trip: ${ms} ms`,
    shortestUnknown: "Shortest trip: ?",
    sendHint: "Send from here",
    radio: "Radio, up and down",
    laser: "Laser, satellite to satellite",
    buttons: {
      low: "Low orbit satellites. Choose low orbit.",
      high: "High orbit satellite. Choose high orbit.",
      home: {
        low: "Home dish. Send a signal through low orbit.",
        high: "Home dish. Send a signal through high orbit.",
      },
      station: "Ground station. See what it does.",
    },
  },
};
