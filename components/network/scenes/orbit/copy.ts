// Every word a member reads in "Internet from orbit", in one place, grouped
// by where it shows. Numbers are passed in already formatted, so a
// translation only has to move words around.

import type { Customer, Relay, Route } from "./model";

/** "8 minutes", "36 seconds", "95 minutes" (an hour or more rounds to 5 minutes). Sentences add "about". */
const span = (min: number) => {
  if (min >= 1) {
    const m = min >= 60 ? Math.round(min / 5) * 5 : Math.round(min);
    return `${m} minute${m === 1 ? "" : "s"}`;
  }
  const s = Math.max(1, Math.round(min * 60));
  return `${s} second${s === 1 ? "" : "s"}`;
};

export const orbitCopy = {
  title: "Internet from orbit",
  stage: "Earth with low and high orbit satellites, three customers and a ground station",
  span,

  toolbar: {
    label: "Customers",
    scale: "Not to scale: high orbit is about 65 times farther up",
  },

  orbits: {
    low: {
      name: "Low orbit",
      short: "Low",
      satellite: "Low orbit satellite",
      height: (km: string) => `${km} km up`,
      about: (period: string, pass: string) =>
        `Goes around Earth in about ${period}, so from the ground each one crosses the sky in about ${pass}. Your dish hands over from one to the next.`,
    },
    high: {
      name: "High orbit",
      short: "High",
      satellite: "High orbit satellite",
      height: (km: string) => `${km} km up`,
      about:
        "Goes around once a day, the same time Earth takes to spin, so it hangs over one spot. A dish points at it once and never moves.",
    },
  } satisfies Record<Route, unknown>,

  customers: {
    farm: {
      name: "Farm family",
      title: "A farm far from town",
      need: "The cable stops 60 km down the road. Every Sunday the family video-calls Grandma, and they need it to feel like talking face to face.",
      site: "Farm",
    },
    ship: {
      name: "Ship",
      title: "A ship mid-ocean",
      need: "No towers, no cables, nothing but water for days. The crew want to video-call their families from the deck.",
      site: "Ship",
    },
    tv: {
      name: "TV channel",
      title: "A TV channel",
      need: "One show has to reach millions of homes across a whole continent, all day, every day. Each home has a small dish bolted to the wall.",
      site: "TV channel",
    },
  } satisfies Record<Customer, unknown>,

  plan: {
    orbit: "Which orbit will you use?",
    choose: (name: string, km: string) => `${name}, ${km} km`,
    ring: {
      title: "How many satellites in the ring?",
      body: (pass: string) =>
        `Each one is over the farm for about ${pass}, then it sets. Every satellite costs a lot to build and launch, so use as few as keep the call up.`,
      value: (n: number) => `${n} satellite${n === 1 ? "" : "s"}`,
      fewer: "One fewer",
      more: "One more",
      slider: "Satellites in the ring",
    },
    relay: {
      title: "How does the signal reach land?",
      options: {
        down: "Straight down to a ground station",
        laser: "Satellite to satellite by laser",
      } satisfies Record<Relay, string>,
    },
    go: "Connect them",
    testing: "Connecting…",
    predictFirst: "Make your prediction above first.",
    again: "Change the plan and connect again.",
  },

  /** What happened, by verdict. Numbers come in formatted. */
  results: {
    served: "Served well",
    notYet: "Not a good fit",
    callOk: (n: number, every: string, overlap: string) =>
      `With ${n} satellites, a new one rises about every ${every}, about ${overlap} before the last one sets. The dish hands the call over and nobody notices.`,
    callGaps: (n: number, every: string, gap: string, pct: string) =>
      `With ${n} in the ring, a new one rises only about every ${every}. The call drops for about ${gap} each time, so it's up ${pct}% of the time.`,
    callDelay: (km: string, ms: string) => `Each way the signal goes up ${km} km and back down: at least ${ms} thousandths of a second.`,
    ringNote:
      "Earth also turns under the ring, so the farm drifts out from under it within about an hour. Real networks fly dozens of rings. That's how they get to thousands of satellites.",
    lag: (km: string, ms: string, reply: string, limit: string) =>
      `It reaches them, but each way the signal climbs ${km} km and falls back: at least ${ms} thousandths of a second, past the ${limit} where a call starts to feel broken. Every reply arrives at least ${reply} thousandths of a second late, so people keep talking over each other.`,
    stranded: (shore: string, across: string) =>
      `The signal gets up, then has nowhere to go. The nearest ground station is ${shore} km away, and one low satellite only serves a patch about ${across} km across, so no single satellite can see both.`,
    laser: (shore: string, ms: string) =>
      `The satellite over the ship passes the signal to the next one by laser, and on until one is over the ground station ${shore} km away. Lasers in space move at the speed of light, so the trip still takes only about ${ms} thousandths of a second.`,
    tvOk: (pct: string, ms: string) =>
      `One satellite sees ${pct}% of Earth and stays over the same spot, so every home dish points at it once and never moves. The picture arrives at least ${ms} thousandths of a second late, and nobody watching can tell.`,
    tvLow: (pct: string, pass: string) =>
      `One low satellite serves only ${pct}% of Earth and crosses the sky in about ${pass}. Covering a continent all day would take many rings of them, and every home's dish would have to follow satellites across the sky.`,
  },

  /** The farm's ring test, played out over time. */
  timeline: {
    label: (min: number) => `The next ${min} minutes at the farm`,
    up: "Call up",
    down: "Dropped",
    now: (min: number) => `${min} min`,
  },

  panel: {
    intro: {
      title: "Three customers, one sky",
      body: "Where cables don't reach, a dish talks to satellites instead. Pick a customer, choose how to serve them, and connect them. Serve all three well.",
    },
    station: {
      title: "Ground station",
      body: [
        "A big dish that's plugged into the rest of the internet by cable.",
        "A signal goes up from a customer's dish, comes back down here, and travels the rest of the way on the ground. A satellite has to see one to get your signal onto the internet.",
      ],
      close: "Back to the customer",
    },
  },

  table: {
    caption: (limit: string) => `Calls feel natural under about ${limit} thousandths of a second each way.`,
    orbit: "Orbit",
    each: "Each way",
    sees: "One sees",
    ms: (ms: string) => `${ms} ms`,
    pct: (pct: string) => `${pct}%`,
    unknown: "?",
  },

  tasks: {
    farm: "Keep the farm's video call from dropping",
    ship: "Get the ship's crew online mid-ocean",
    tv: "Send one TV show to a whole continent",
  } satisfies Record<Customer, string>,

  /** What the learner did, for the "What you just proved" card. Numbers come in formatted. */
  proofs: {
    farm: (n: number, ms: string, highMs: string, pass: string, needed: number) =>
      `You served the farm through low orbit, ${ms} thousandths of a second each way instead of ${highMs}, with a ring of ${n} satellites. Each is overhead for only about ${pass}, and ${needed} is the fewest that keeps a new one rising before the last one sets.`,
    ship: (shore: string, across: string, ms: string) =>
      `You got the ship online ${shore} km from the nearest ground station by passing its signal satellite to satellite by laser. One low satellite only serves a patch ${across} km across, and the whole trip still took about ${ms} thousandths of a second.`,
    tv: (km: string, pct: string) =>
      `You put the TV channel on one high-orbit satellite, ${km} km up. It sees ${pct}% of Earth and stays over the same spot, so every home dish points once and never moves.`,
  },

  /** Asked before the first connection; answered once a call has gone through either orbit. */
  predict: {
    question: "The farm family video-calls Grandma. Which orbit makes it feel like talking face to face?",
    options: (lowKm: string, highKm: string) => [
      { id: "low", label: `Low orbit, ${lowKm} km up` },
      { id: "high", label: `High orbit, ${highKm} km up` },
      { id: "same", label: "No difference: radio moves at light speed" },
    ],
    answer: "low",
    explain: (lowMs: string, highMs: string, limit: string) =>
      `Light is fast, but not instant. Up to high orbit and back down takes at least ${highMs} thousandths of a second, past the ${limit} where a call starts to talk over itself. Low orbit takes ${lowMs}.`,
  },

  /** Labels drawn on the 3D scene. */
  labels: {
    station: "Ground station",
    high: "High orbit",
    squeezed: "Distances squeezed to fit",
    tapToChoose: "Tap to use this orbit",
    chosen: "Chosen",
    tapToPick: "Tap to serve them",
    served: "Served",
    whatItDoes: "Tap to see what it does",
    laser: "Laser links between satellites",
    each: (ms: string) => `${ms} ms each way`,
    dropped: "Call dropped",
    up: "Call up",
    noStation: "No ground station in reach",
    sees: (pct: string) => `Sees ${pct}% of Earth`,
  },

  /** The flat cross-section. */
  diagram: {
    label: (customer: string) => `Cross-section of Earth with both orbits. Serving: ${customer}.`,
    low: (km: string) => `Low orbit, ${km} km up`,
    high: (km: string) => `High orbit, ${km} km up`,
    radio: "Radio, up and down",
    laser: "Laser link",
    reach: "One satellite's reach",
    buttons: {
      low: "Low orbit satellites. Use low orbit for this customer.",
      high: "High orbit satellite. Use high orbit for this customer.",
      customer: (name: string, picked: boolean) => (picked ? `${name}. Being served now.` : `${name}. Serve this customer.`),
      station: "Ground station. See what it does.",
    },
  },
};

/** The result card a learner can show someone once the checklist is done (scenes/share-card.ts). */
export const SHARE = {
  headline: "Connected 3 places from space",
};
