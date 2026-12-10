// Every word a learner sees in the network map, in one place so it can be
// reviewed and translated without touching the scene code. Device names and
// what each device stops doing come from business-templates.ts.

import type { NodeKind } from "./model";

/**
 * A name for the middle of a sentence: plain capitalised words are
 * lower-cased ("Game console" -> "game console"), and anything written in its
 * own way is left alone ("ISP line", "TV", "Back office PC", "Wi-Fi access point").
 */
export function inSentence(name: string): string {
  return name
    .split(" ")
    .map((word) => (/^[A-Z][a-z]+(-[a-z]+)*$/.test(word) ? word.toLowerCase() : word))
    .join(" ");
}

/** A name with "the" in front, in a sentence: "the modem", "the internet" (never "the the"). */
export function the(name: string): string {
  const n = inSentence(name);
  return n.startsWith("the ") ? n : `the ${n}`;
}

/** "the TV" at the start of a sentence: "The TV". */
const The = (name: string) => {
  const n = the(name);
  return n[0].toUpperCase() + n.slice(1);
};

export const COPY = {
  nodes: {
    internet: {
      name: "The internet",
      does: "Millions of networks joined together. Everything outside these walls.",
    },
    isp: {
      name: "ISP line",
      does: "The line the internet service provider runs to the building: a coax cable from a cable company, or fiber, which carries data as pulses of light through glass.",
    },
    modem: {
      name: "Modem",
      does: "Brings the internet in from the ISP's line and turns its signal into a network connection. Think of it as the front door. On a fiber line this box is often called an ONT.",
    },
    firewall: {
      name: "Firewall",
      does: "Checks everything coming in and going out, and blocks what doesn't belong. At home this job is built into the router.",
    },
    router: {
      name: "Router",
      does: "Gives every device a private address and sends each piece of data to the right one.",
    },
    homerouter: {
      name: "Home router",
      does: "One box doing four jobs: router, firewall, a few wired ports, and Wi-Fi. A business splits those jobs into separate boxes so each can handle more.",
    },
    core: {
      name: "Core switch",
      does: "The main switch. Every other switch in the building connects back to it.",
    },
    switch: {
      name: "Switch",
      does: "A box full of ports that connects the wired devices in one area.",
    },
    ap: {
      name: "Wi-Fi access point",
      does: "Turns the wired network into Wi-Fi, so phones, tablets and laptops can join through the air. Walls and distance weaken it.",
    },
    device: {
      name: "Device",
      does: "Gets its own private address from the router, so data meant for it lands here and nowhere else.",
    },
  } satisfies Record<NodeKind, { name: string; does: string }>,

  graph: {
    homePlace: "Your home",
    homeTitle: "Your Home Network",
    businessTitle: (place: string) => `${place} Network Map`,
    wiredZone: "Wired",
    wifiZone: "Wi-Fi",
    switchName: (zone: string) => `${zone} switch`,
    /** The small room the business's network gear lives in. */
    closet: "Network closet",
  },

  /** Why the lab is worth the time, and one thing to do tonight. */
  why: "When the Wi-Fi's down, know what to check first.",
  takeaway: "Find your modem and router at home and say which is which.",

  tasks: {
    oneDevice: (device: string) => `Take only ${the(device)} offline`,
    routerCut: "Cut the router's cable and see what goes dark",
    traceBreak: "Find a hidden broken cable",
  },

  /** What the learner did, for the "What you just proved" card. */
  proofs: {
    oneDevice: (device: string) =>
      `You cut one cable and only ${the(device)} went dark, while every other device stayed online.`,
    routerCut: (router: string, n: number) =>
      `You cut the cable into ${the(router)} and all ${n} devices went dark, the Wi-Fi ones too.`,
    traceBreak: (device: string, from: string, to: string) =>
      `You traced ${the(device)} back to the break: the cable from ${the(from)} to ${the(to)}.`,
    ticket: (box: string, n: number) =>
      `You found the broken cable into ${the(box)} and brought ${n} device${n === 1 ? "" : "s"} back online.`,
    /** "I know this. Prove it": one try at a hidden break, which ticks all three. */
    fastOneDevice: (n: number) =>
      `You proved it straight away: ${n} device${n === 1 ? " was" : "s were"} dark, and you knew one cable explained ${n === 1 ? "it" : "them all"}.`,
    fastRouterCut: "You proved it straight away: you knew everything behind a broken cable goes dark, wired and Wi-Fi alike.",
    fastTrace: (from: string, to: string) =>
      `You proved it straight away: first try, you found the broken cable from ${the(from)} to ${the(to)}.`,
  },

  /** What to do next, in one line above the stage. */
  prompts: {
    oneDevice: (device: string) => `Tap a line to cut it. Make only ${the(device)} go dark.`,
    guess: "Make your guess, then cut the cable into the router.",
    router: "Cut the cable into the router.",
    huntReady: "Tap Break a hidden cable.",
    huntDark: "Tap a device that went dark.",
    huntCable: "Follow its path back and tap the broken cable.",
    fast: "One try: tap the broken cable.",
    explore: "Tap any box to see its job. Tap a line to cut it.",
    ticketReady: "Tap Take the call.",
    ticketRunning: "Find a dark device, then tap the cable you think broke.",
    ticketWon: "Take another call, or move on.",
    timedReady: "Read the rules, then start the clock.",
    timedRunning: "Tap the broken cable.",
    timedDone: "Start the next round when you're ready.",
  },

  /** Verdicts on the stage: one plain sentence on why. */
  notices: {
    oneDeviceRight: (d: string) => `Only ${the(d)} went dark. Its own cable was the one thing nothing else needed.`,
    oneDeviceTooMany: (d: string, n: number) =>
      `${n} devices are offline now, not just ${the(d)}. That cable feeds more than one. Reconnect, then cut closer to ${the(d)}.`,
    oneDeviceMissed: (d: string) => `${The(d)} is still online, so that cable doesn't feed it. Follow its line back to the box it plugs into.`,
    routerRight: "Everything went dark, Wi-Fi too. Every device reaches the internet through the router.",
    routerOther: (from: string) => `That isn't the router's cable. The router's cable comes from ${the(from)}.`,
    huntStart: "A cable just broke somewhere. Find a device that went dark.",
    huntFoundDark: "Its path is lit. The break is just past the last box that still works.",
    huntNeedDark: "First tap a device that went dark, to see its path to the internet.",
    huntWrongLive: (to: string) =>
      `That cable is fine: ${the(to)} past it still works. Start from what's dark and work back toward the internet.`,
    huntWrongPast: (from: string) =>
      `That cable is past the break: ${the(from)} before it is dark too. Keep working back toward the internet.`,
    huntReroll: "Two wrong cables, so a different one just broke. Start from what's dark and work back toward the internet.",
    huntRight: (n: number) => `Found it. Fixing that one cable brought ${n} device${n === 1 ? "" : "s"} back online.`,
    fastNoProof: "This round no longer counts as proof, but keep going.",
    ticketWrong: (link: string | null) =>
      `That cable${link ? ` (${link})` : ""} is fine. Start from what's dark and work back toward the internet.`,
    timedWon: (n: number) => `Fixed. ${n} device${n === 1 ? "" : "s"} back online.`,
  },

  /** What "Show me" says while it points at the next thing. */
  hints: {
    oneDevice: (d: string) => `${The(d)} is glowing. Cut the cable that runs only to it.`,
    guess: "Pick a guess first, then cut.",
    router: "The router is glowing. Cut the cable that runs into it.",
    huntStart: "Tap Break a hidden cable to start the hunt.",
    huntDark: (d: string) => `${The(d)} is dark, so it's picked for you. Its path is lit.`,
    huntBox: (box: string) => `The glowing ${inSentence(box)} is the dark box closest to the internet. Tap the cable that feeds it.`,
    explore: "Tap any box to see its job, or tap a line to cut it.",
    ticketBox: (box: string) => `The glowing ${inSentence(box)} is the dark box closest to the internet. The break is the cable into it.`,
    ticketReveal: "The broken cable is marked now. Tap it to fix it.",
    ticketReady: "Tap Take the call to start.",
  },

  actions: {
    cutInto: (name: string) => `Cut the cable into ${the(name)}`,
    reconnectInto: (name: string) => `Reconnect ${the(name)}`,
    checkInto: (name: string) => `Is it the cable into ${the(name)}?`,
    breakHidden: "Break a hidden cable",
    stopHunt: "Stop looking",
    lockedRound: "Finish this round first",
  },

  /** The card a learner can show someone once the checklist is done: a few big words, one line under. */
  share: {
    practiceHeadline: "Traced it to the break",
    practice: (place: string, n: number) =>
      `${place}: one cut cable took all ${n} devices offline, and I traced a dark one back to the break.`,
    ticketHeadline: "Ticket closed",
    ticket: (place: string, n: number) =>
      `${place} called with an outage. I found the broken cable and brought ${n} device${n === 1 ? "" : "s"} back online.`,
  },

  /** Asked before the first cut; it's answered by cutting the cable into the router. */
  predict: {
    question: "If you cut the cable into the router, what goes dark?",
    options: [
      { id: "wired", label: "Only the wired devices" },
      { id: "all", label: "Every device, Wi-Fi too" },
      { id: "router", label: "Only the router" },
    ],
    answer: "all",
    explain:
      "Wi-Fi is only the last hop. Every device reaches the internet through the router, so everything behind it goes dark.",
  },

  toolbar: {
    reconnectAll: "Reconnect everything",
  },

  panel: {
    introTitleHome: "How your home gets online",
    introTitleBusiness: (place: string) => `How ${place} gets online`,
    introHome:
      "The internet comes in from the street, through the modem, and the router shares it with every device in the house.",
    introBusiness:
      "The internet comes in from the street, through the modem, and the firewall checks it before the router and switches send it to every device in the building.",
    introHow: "Tap any box to see its job, or a device to trace its path. Tap a line to cut it.",
    servesZone: (zone: string) => `This one serves the ${inSentence(zone)}.`,
    deviceImpact: (impact: string) => `If it loses the network, it ${impact}.`,
    offline: "It's offline right now.",
    cutTitle: (to: string) => `You cut the link to the ${inSentence(to)}`,
    cutLost: (n: number) => `${n} device${n === 1 ? "" : "s"} lost the internet:`,
    cutImpact: (label: string, impact: string) => `The ${inSentence(label)} ${impact}.`,
    cutMore: (n: number) => `+${n} more`,
    huntTitle: "Find the broken cable",
    huntHow: "The broken cable looks like all the others. Tap a dark device to see its path, then work back toward the internet.",
    offlineWord: "offline",
    cutNothing: "Nothing else depended on it.",
    cutTrace: "Tap a dark device to trace it back to the break.",
    cutAgain: "Tap the cut link again to reconnect it.",
    traceTitle: "Its path to the internet",
    traceIntro: (n: number) => `Your data passes through ${n} box${n === 1 ? "" : "es"} on the way:`,
    traceBlocked: (from: string, to: string) => `The link from ${from} to ${to} is cut, so nothing gets past it.`,
    traceWireless: "The last hop is through the air, over Wi-Fi.",
  },

  challenge: {
    readyTitle: (place: string) => `Something's down at ${place}`,
    readyBody1: "A cable somewhere between the internet and the devices just failed. Some of the building can't get online.",
    readyBody2:
      "The broken cable looks like all the others, so work it out from which devices went dark. Then tap it to fix it. Every round breaks a different cable.",
    runningTitle: "Find the broken link",
    offline: (n: number, names: string) => `${n} device${n === 1 ? " is" : "s are"} offline: ${names}.`,
    hint1:
      "Follow the dark devices back toward the internet until you reach a box that still works. The break is the cable between that working box and the first dark one.",
    hint2: (box: string) =>
      `Look at the glowing box: ${box}. It's the dark box closest to the internet, so the break is in the cable that feeds it.`,
    revealed: "The broken link is marked with a cross now. Tap it to fix it.",
    showMe: "Show me",
    wrongGuess: (link: string | null) =>
      `That link${link ? ` (${link})` : ""} is fine. Look at which devices went dark, and which still work.`,
    wonBody1: (box: string) =>
      `The link into the ${inSentence(box)} was down, so everything behind it lost the internet even though the devices themselves were fine.`,
    wonDevice: (device: string) =>
      `The cable into ${the(device)} was down, so it lost the internet even though the device itself was fine.`,
    wonBox: "box",
    wonBack: (n: number) => `Fixing that one cable brought ${n} device${n === 1 ? "" : "s"} back online.`,
    wonBody2: "That's how network techs think: start from what's dark and work back toward the internet.",
    failed: (from: string, to: string) =>
      `The break was the cable from ${the(from)} to ${the(to)}, marked with a cross now. Next round, follow a dark device's path toward the internet: the break is just past the last box that works.`,
  },

  /** The untimed outage hunt that opens Father Forward ("try the work"). */
  ticket: {
    task: "Get them back online",
    readyTitle: "Your first ticket",
    readyBody1: (place: string) =>
      `${place} just called. Part of the building can't get online, and people there are waiting on it. A cable failed somewhere between the internet and the devices.`,
    readyBody2: "The broken cable looks like all the others. Work out which one it is from which devices went dark, then tap it to fix it.",
    readyBody3: "There's no clock and no score. If you get stuck, a wrong guess brings a hint.",
    start: "Take the call",
    runningTitle: "Find the broken cable",
    runningHow: "Tap a cable to check it.",
    wrongGuess: (link: string | null) =>
      `That cable${link ? ` (${link})` : ""} is fine. Look at which devices went dark, and which still work.`,
    wonTitle: "Fixed. Ticket closed.",
    wonBody2:
      "That's network technician work, the second rung of the ladder. You started from what was dark and worked back toward the internet, one link at a time. Techs do exactly that, every day.",
    again: "Take another call",
  },

  links: {
    between: (a: string, b: string) => `${a} to ${b}`,
    /** The hover label on a cable in 3D: short, so it stays a pill. */
    cable3d: (a: string, b: string) => `Cable from ${a} to ${b}`,
    wifi3d: (a: string, b: string) => `Wi-Fi from ${a} to ${b}`,
    wifi: " (Wi-Fi)",
    fiber: " (fiber)",
    coax: " (coax cable)",
    cut: "cut",
    broken: "broken",
    fixed: "fixed",
    actionCut: "Cut",
    actionReconnect: "Reconnect",
    actionCheck: "Check",
    actionFix: "Fix",
    actionAria: (action: string, a: string, b: string) => `${action} the link from ${a} to ${b}`,
  },

  diagram: {
    aria: (title: string) => `${title}, as a diagram`,
    offline: ", offline",
    selected: ", selected",
    onPath: ", on the traced path",
    touchHint: "Tap a box to see its job and its path. To cut a cable, tap the line, or tap the box it runs into and use the button below.",
    cablesHint: "Tab through the cables, then the boxes. Enter on a cable cuts it or reconnects it. Enter on a box shows its job and traces its path.",
    challengeHint: "Tab through the cables, then the boxes. Enter on a cable checks it.",
  },
};
