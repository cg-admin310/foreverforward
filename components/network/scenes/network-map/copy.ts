// Every word a learner sees in the network map, in one place so it can be
// reviewed and translated without touching the scene code. Device names and
// what each device stops doing come from business-templates.ts.

import type { NodeKind } from "./model";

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
      does: "The hub that ties every wired part of the building together.",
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
  },

  tasks: {
    doorHome: "Tap where the internet comes into the house",
    doorBusiness: "Tap where the internet comes into the building",
    router: "Find the box that hands out addresses",
    firewall: "Find the firewall",
    cut: "Cut a link and see what goes dark",
    trace: "Trace a device back to the internet",
  },

  toolbar: {
    reconnectAll: "Reconnect everything",
    tapToCut: "Tap a line to cut it",
  },

  panel: {
    introTitleHome: "How your home gets online",
    introTitleBusiness: (place: string) => `How ${place} gets online`,
    introHome:
      "The internet comes in from the street, through the modem, and the router shares it with every device in the house.",
    introBusiness:
      "The internet comes in from the street, through the modem, and the firewall checks it before the router and switches send it to every device in the building.",
    introHow: "Tap any box to see its job, or a device to trace its path. Tap a line to cut it.",
    servesZone: (zone: string) => `This one serves the ${zone.toLowerCase()}.`,
    deviceImpact: (impact: string) => `If it loses the network, it ${impact}.`,
    offline: "It's offline right now.",
    cutTitle: (to: string) => `You cut the link to the ${to.toLowerCase()}`,
    cutLost: (n: number) => `${n} device${n === 1 ? "" : "s"} lost the internet:`,
    cutImpact: (label: string, impact: string) => `The ${label.toLowerCase()} ${impact}.`,
    cutNothing: "Nothing else depended on it.",
    cutAgain: "Tap the cut link again to reconnect it.",
    traceTitle: "Its path to the internet",
    traceIntro: (n: number) => `Your data passes through ${n} box${n === 1 ? "" : "es"} on the way:`,
    traceBlocked: (from: string, to: string) => `The link from ${from} to ${to} is cut, so nothing gets past it.`,
    traceWireless: "The last hop is through the air, over Wi-Fi.",
  },

  challenge: {
    readyTitle: (place: string) => `Something's down at ${place}`,
    readyBody1: "A cable somewhere between the internet and the devices just failed. Some of the building can't get online.",
    readyBody2: "The broken cable looks like all the others, so work it out from which devices went dark. Then tap it to fix it.",
    readyBody3: (seconds: number) => `A wrong guess adds ${seconds} seconds. The clock starts when you do.`,
    start: "Start the clock",
    runningTitle: "Find the broken link",
    seconds: (n: number) => `${n}s`,
    penalty: (n: number) => `+${n}s from wrong guesses`,
    offline: (n: number, names: string) => `${n} device${n === 1 ? " is" : "s are"} offline: ${names}.`,
    hint1: "Follow the dark devices back toward the internet until you reach a box that still works. The break is just before it.",
    hint2: (box: string) =>
      `Look at the glowing box: ${box}. It's the dark box closest to the internet, so the break is in the cable that feeds it.`,
    revealed: "The broken link is marked in red now. Tap it to fix it.",
    showMe: "Show me",
    wrongGuess: (link: string | null, seconds: number) =>
      `That link${link ? ` (${link})` : ""} is fine. Look at which devices went dark. That guess added ${seconds} seconds.`,
    wonTitle: (seconds: number) => `Fixed in ${seconds} seconds`,
    wonBody1: (box: string) =>
      `The link into the ${box} was down, so everything behind it lost the internet even though the devices themselves were fine.`,
    wonBox: "box",
    wonPenalty: (n: number) => `That time includes ${n} seconds for wrong guesses.`,
    wonBody2: "That's how network techs think: start from what's dark and work back toward the internet.",
    again: "Run it again",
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
    cablesHint: "Tab through the cables, then the boxes. Enter on a cable cuts it or reconnects it. Enter on a box shows its job and traces its path.",
    challengeHint: "Tab through the cables, then the boxes. Enter on a cable checks it.",
  },
};
