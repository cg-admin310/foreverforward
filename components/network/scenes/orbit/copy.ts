// Every word a member reads in "Internet from orbit", in one place, grouped
// by where it shows. Numbers are passed in already formatted, so a
// translation only has to move words around.

import type { Customer, Relay, Route } from "./model";

export type Reason = "delay" | "reach" | "cost";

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
  why: "Why some internet lags, and who each kind is right for.",
  takeaway: "Look up which kind of internet your home has.",
  span,

  toolbar: {
    label: "Customers",
    scale: "Not to scale: high orbit is 65 times farther up",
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
      who: "farm family",
    },
    ship: {
      name: "Ship",
      title: "A ship mid-ocean",
      need: "No towers, no cables, nothing but water for days. The crew want to video-call their families from the deck.",
      site: "Ship",
      who: "ship",
    },
    tv: {
      name: "TV channel",
      title: "A TV channel",
      need: "One show has to reach millions of homes across a whole continent, all day, every day. Each home has a small dish bolted to the wall.",
      site: "TV channel",
      who: "TV channel",
    },
  } satisfies Record<Customer, unknown>,

  plan: {
    orbit: "Which orbit?",
    choose: (name: string, km: string) => `${name}, ${km} km`,
    ring: {
      title: "How many satellites in the ring?",
      body: (pass: string, lap: string) =>
        `A lap takes about ${lap}. Each satellite is over the farm for about ${pass} of it. Each one costs millions, so use the fewest that keep the call up.`,
      value: (n: number) => `${n} satellite${n === 1 ? "" : "s"}`,
      fewer: "One fewer satellite",
      more: "One more satellite",
      slider: "Satellites in the ring",
    },
    relay: {
      title: "How does the signal reach land?",
      short: "Reach land how?",
      options: {
        down: "Straight down to a ground station",
        laser: "Satellite to satellite by laser",
      } satisfies Record<Relay, string>,
      shortOptions: {
        down: "Straight down",
        laser: "Laser to the next satellite",
      } satisfies Record<Relay, string>,
    },
    reason: {
      title: "Why does this orbit fit them?",
      short: "Why this orbit?",
    },
    pickOrbit: "Pick an orbit:",
    go: "Connect them",
    testing: "Connecting…",
    locked: {
      orbit: "Pick an orbit first",
      relay: "Choose how it reaches land",
      reason: "Pick a reason first",
      guess: "Make your guess first",
      ringGuess: "Guess the ring size first",
    },
  },

  /** Why an orbit fits a customer. The learner commits to one before connecting. */
  reasons: {
    delay: "Short delay",
    reach: "Covers a lot from one spot",
    cost: "Costs the least",
  } satisfies Record<Reason, string>,

  /** What happened, by verdict, in plain words. */
  results: {
    served: "Served well",
    worksWrongWhy: "It works. Your reason doesn't.",
    extraTitle: "It works, with satellites to spare",
    notYet: "Not a good fit",
    callDelay: (km: string) => `Up ${km} km and back down takes a few thousandths of a second. Nobody notices.`,
    callOk: (n: number) => `With ${n} satellites, the next one rises before the last one sets. The dish hands the call over and nobody notices.`,
    callGaps: (n: number, gap: string, pct: string) =>
      `With ${n} satellites there's a gap. The call drops for about ${gap} each time, so it's up ${pct}% of the time.`,
    extra: (needed: number) => `${needed} would do. Every extra satellite costs millions to build and launch.`,
    lag: (km: string) =>
      `Up ${km} km and back takes about a quarter of a second each way. Every reply arrives about half a second late, so people talk over each other.`,
    stranded: "The signal gets up, then has nowhere to go. No ground station is close enough for that one satellite to see.",
    laser: (ms: string) => `Each satellite passes the signal to the next by laser until one is over a ground station. The trip still takes only ${ms}.`,
    tvOk: "One satellite sees about a third of Earth and never moves, so every home dish points at it once. The picture is a quarter second late, and nobody watching can tell.",
    tvLow: (pass: string) => `One low satellite covers a small patch and crosses the sky in about ${pass}. Every home's dish would have to chase satellites all day.`,
  },

  /** One plain sentence on the stage after each test. */
  notices: {
    ok: {
      farm: (n: number) => `Low orbit keeps the delay tiny, and ${n} satellites leave no gaps.`,
      ship: "Low orbit keeps the delay short, and lasers carry the signal to a ground station.",
      tv: "One high satellite covers a third of Earth and never moves.",
    } as Record<Customer, string | ((n: number) => string)>,
    lag: "High orbit is so far up that every reply arrives about half a second late.",
    gaps: (n: number, gap: string) => `With ${n} satellites, the farm waits about ${gap} for the next one to rise.`,
    extra: (needed: number) => `The call works, but ${needed} satellites would do, and each one costs millions.`,
    stranded: "That satellite can't see a ground station, so the signal has nowhere to go.",
    tvLow: "A low satellite covers a small patch and is gone in minutes.",
    /** Right orbit, wrong reason. */
    why: {
      lowReach: "It works, but one low satellite covers only a small patch: low orbit wins on short delay.",
      lowCost: "It works, but low orbit needs many satellites, so it costs more: it wins on short delay.",
      highDelay: "It works, but high orbit adds a quarter second: it wins because one satellite covers a third of Earth.",
      highCost: "It works, but a high satellite is big and costly to launch: it wins because one covers a third of Earth.",
    },
  },

  /** "Show me": a nudge toward the next decision. */
  hints: {
    guess: "Make your guess first: it unlocks Connect.",
    call: "A call needs quick replies. The closer the satellite, the shorter the trip. The low satellites are glowing.",
    tv: "A TV show has to reach a whole continent at once. The high satellite is glowing: one sees a third of Earth.",
    relay: "No ground station is near the ship. Can the satellites pass the signal along to one?",
    reason: "Ask what this customer needs most: quick replies, wide reach, or the lowest price.",
    ring: (pass: string, lap: string) => `Each satellite covers about ${pass} of a ${lap} lap. How many fill the whole lap?`,
    go: "Your plan is set. Press Connect.",
    next: (name: string) => `Next up: the ${name}.`,
    prove: "For each one ask: does it need quick replies, or to reach many homes at once?",
  },

  prompts: {
    orbit: (site: string) => `Pick an orbit for the ${site}: tap a satellite.`,
    relay: "Choose how the ship's signal reaches land.",
    guess: "Make your guess, then connect.",
    ringGuess: "Guess how many satellites the ring needs.",
    reason: "Why does this orbit fit? Pick a reason.",
    go: "Press Connect.",
    busy: "Watch the signal.",
    next: "Done. Pick the next customer.",
    prove: "Pick an orbit and a reason for each, then check.",
  },

  /** The "I know this. Prove it" round: all three at once, no guidance. */
  prove: {
    title: "All three, no hints",
    body: "Pick an orbit and a reason for each customer.",
    check: "Check all three",
    locked: "Pick both for all three",
    leave: "Back to the lab",
    right: "Right",
    wrong: "Not quite",
    orbitWrong: {
      farm: "High orbit makes every reply about half a second late.",
      ship: "High orbit makes every reply about half a second late.",
      tv: "One low satellite covers a small patch and is gone in minutes.",
    } satisfies Record<Customer, string>,
    proofs: {
      farm: "You proved it straight away: the farm's call needs low orbit, for its short delay.",
      ship: "You proved it straight away: the ship needs low orbit for a short delay, with lasers to reach land.",
      tv: "You proved it straight away: the TV channel needs one high satellite, because it covers a third of Earth.",
    } satisfies Record<Customer, string>,
    allRight: "All three right: calls need low orbit's short delay, and TV needs high orbit's reach.",
    retried: (n: number) => ` (Took ${n} checks.)`,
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
    toggle: "Compare the two orbits",
    caption: (limit: string) => `Calls feel natural under ${limit} ms (thousandths of a second) each way.`,
    orbit: "Orbit",
    each: "Each way",
    sees: "One sees",
    ms: (ms: string) => `${ms} ms`,
    pct: (pct: string) => `${pct}%`,
    unknown: "Not tested",
  },

  tasks: {
    farm: "Keep the farm's video call from dropping",
    ship: "Get the ship's crew online mid-ocean",
    tv: "Send one TV show to a whole continent",
  } satisfies Record<Customer, string>,

  /** What the learner did, for the "What you just proved" card. */
  proofs: {
    farm: (n: number, tries: string) =>
      `You served the farm through low orbit, a few thousandths of a second each way instead of a quarter second, with ${n} satellites: the fewest with no gaps. ${tries}`,
    ship: (shore: string, tries: string) =>
      `You got the ship online by passing its signal satellite to satellite by laser to a ground station ${shore} km away, keeping low orbit's short delay. ${tries}`,
    tv: (tries: string) =>
      `You put the TV channel on one high-orbit satellite: it sees about a third of Earth and never moves, so every dish points once. ${tries}`,
    tries: (n: number) => (n <= 1 ? "First test." : `It took ${n} tests.`),
  },

  /** Asked before the farm's first connection; answered once a call has gone through either orbit. */
  predict: {
    question: "The farm family video-calls Grandma. Which orbit makes it feel like talking face to face?",
    options: (lowKm: string, highKm: string) => [
      { id: "low", label: `Low orbit, ${lowKm} km up` },
      { id: "high", label: `High orbit, ${highKm} km up` },
      { id: "same", label: "No difference: radio moves at light speed" },
    ],
    answer: "low",
    explain:
      "Light is fast, but not instant. High orbit and back takes about a quarter of a second, enough to make people talk over each other. Low orbit takes a few thousandths.",
  },

  /** Asked once the farm's plan is low orbit, before its ring is tested. */
  ring: {
    question: "How many satellites does the farm's ring need so the call never drops?",
    option: (n: number) => `${n} satellites`,
    explain: (pass: string, lap: string, needed: number) =>
      `Each satellite covers about ${pass} of a ${lap} lap. It takes ${needed} to fill the lap with no gaps.`,
  },

  /** Labels drawn on the 3D scene. */
  labels: {
    station: "Ground station",
    high: "High orbit",
    squeezed: "Distances squeezed to fit",
    tapToChoose: "Tap to use this orbit",
    low: "Low orbit",
    tapLow: "Tap a small satellite to use it",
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

  /** Plain words for a delay ("a few thousandths of a second"). */
  plainMs: (ms: number): string => {
    const words = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
    if (ms < 10) return "a few thousandths of a second";
    if (ms < 15) return "about a hundredth of a second";
    if (ms < 95) return `about ${words[Math.round(ms / 10)]} hundredths of a second`;
    if (ms >= 200 && ms < 300) return "about a quarter of a second";
    if (ms >= 400 && ms < 600) return "about half a second";
    return `about ${(ms / 1000).toFixed(1)} seconds`;
  },

  /** The flat cross-section. */
  diagram: {
    label: (customer: string) => `Cross-section of Earth with both orbits. Serving: ${customer}.`,
    low: (km: string) => `Low orbit, ${km} km up`,
    high: (km: string) => `High orbit, ${km} km up`,
    radio: "Radio, up and down",
    served: "Served",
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
