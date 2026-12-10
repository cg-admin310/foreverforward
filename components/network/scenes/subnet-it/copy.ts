// Every word a learner sees in Subnet It, in one place so it can be reviewed
// and translated without touching the scene code. Plain words for teens:
// short sentences, each term explained the first time it shows up.

import type { GuestMode, NodeId } from "./model";

export const COPY = {
  title: "Subnet It",
  why: "When a friend's rig can't join the match, you'll know what to check.",
  takeaway: "Find your computer's IP address and subnet mask in its network settings. Which part is the network?",

  names: {
    router: "Router",
    switch: "Switch",
    wifi: "Guest Wi-Fi",
    phone: "Guest's phone",
    r1: "Rig 1",
    r2: "Rig 2",
    r3: "Rig 3",
    r4: "Rig 4",
    r5: "Rig 5",
  } satisfies Record<NodeId, string>,

  tasks: {
    late: (rig: string) => `Get the late rig (${rig}) into the LAN and ping to prove it`,
    clash: "Find the two rigs fighting over one address, fix it, and ping the fixed rig",
    guest: "Put guests on their own network: a guest ping fails, a rig ping still works",
  },

  predict: {
    question: "Rig 5 is plugged into the same switch, set to 192.168.2.15. Will its ping to Rig 1 reply?",
    options: [
      { id: "yes", label: "Yes, same switch" },
      { id: "no", label: "No, it times out" },
      { id: "slow", label: "Yes, but slowly" },
    ],
    answer: "no",
    explain:
      "Same cable, different network. With a /24 mask the first three numbers must match, and 192.168.2 isn't 192.168.1, so Rig 5 doesn't treat Rig 1 as a neighbor.",
    next: "Pick Rig 5, press Ping, then tap Rig 1.",
  },

  status: {
    inLobby: "In the lobby",
    noGames: "No LAN games found",
    clash: "Address clash",
    guestOpen: "Can reach the rigs",
    guestApart: "Guest network only",
    router: "Hands out addresses",
  },

  /** Short status words for the 3D labels and the diagram (never more than three words). */
  short: {
    ok: "In lobby",
    otherNet: "Wrong network",
    clash: "Clash: dropped",
    guestOpen: "Sees the rigs",
    guestApart: "Kept apart",
  },

  parts: {
    network: "network",
    device: "device",
    mask: "Mask 255.255.255.0 (/24): the first three numbers are the network, the last one is the device.",
  },

  panel: {
    introTitle: "The LAN party",
    intro1: "Five rigs, one switch and a router. Every rig needs an address on the same network to see the others.",
    intro2: "Tap a rig to see its address. To test a connection, ping from one device to another.",
    routerBody: "The router is 192.168.1.1. Anything set to Automatic gets an address from it (that's DHCP), from .100 to .199.",
    switchBody:
      "The switch joins every cable. It has no address of its own here. It passes traffic along, but it can't fix a rig set to the wrong network.",
    wifiTitle: "Guest Wi-Fi settings",
    wifiBody: "Spectators join this Wi-Fi. Decide what network it puts them on.",
    phoneBody: "A spectator's phone. It takes whatever address the guest Wi-Fi hands it, and you can ping from it.",
    rigManual: "Set by hand",
    rigAuto: "Automatic (DHCP)",
    modeLabel: "How it gets its address",
    autoNote: "The router will hand it a free address from .100 to .199.",
    third: "Third number (network part)",
    fourth: "Fourth number (device part)",
    minus: (what: string) => `Lower the ${what}`,
    plus: (what: string) => `Raise the ${what}`,
    save: "Save address",
    saveLocked: "Change a number first",
    apply: "Use this setting",
    applyLocked: "Pick a different setting",
    pingFrom: (name: string) => `Ping from ${name}`,
    pingCancel: "Cancel ping",
    pingPick: (name: string) => `Ping from ${name}: tap the device to ping.`,
    pingTargets: "Or pick one here:",
    consoleTitle: "Last ping",
    clashNote: (other: string) => `Dropped off: ${other} already has this address.`,
    otherNetNote: "Not on 192.168.1.x, so it can't see the rigs.",
    locked: "Start the clock first",
  },

  guest: {
    same: "Same network as the rigs",
    high: "Same network, guests get .200 and up",
    password: "Same network, add a Wi-Fi password",
    apart: "Own guest network (192.168.50.x), kept apart",
  } satisfies Record<GuestMode, string>,

  console: {
    command: (address: string) => `ping ${address}`,
    reply: (address: string, ms: number) => `Reply from ${address}: time=${ms}ms`,
    timeout: "Request timed out.",
    noAddress: "No working address.",
    /** The plain-words line under the output. */
    ok: (from: string, to: string) => `${from} reached ${to}.`,
    otherHost: (replier: string, to: string) => `${replier} answered, not ${to}. They share one address.`,
    dropped: (from: string) => `${from} dropped off after an address clash, so it can't send anything.`,
    otherNet: "Different networks, and nothing here routes between them, so the ping never arrives.",
    guestWall: "The router keeps the guest network apart from the rigs, so it stopped here.",
    nobody: "No device has that address.",
  },

  notices: {
    pingReply: (from: string, to: string) => `${from} reached ${to}. The ping replied.`,
    pingOtherNet: (from: string, to: string, fromNet: string, toNet: string) =>
      `Timed out. ${from} is on ${fromNet}.x and ${to} is on ${toNet}.x: different networks.`,
    pingGuestWall: (from: string, to: string) => `Timed out. The router keeps ${from} and ${to} on separate networks.`,
    pingGuestOpen: (to: string) => `The guest reached ${to}. Anyone on the guest Wi-Fi could mess with a tournament rig.`,
    pingOtherHost: (replier: string, to: string, address: string) => `${replier} answered for ${address}, not ${to}. Two rigs claim that address.`,
    pingDropped: (from: string) => `${from} has no working address: it lost an address clash and dropped off.`,
    pingNobody: (address: string) => `Timed out. Nothing on the network has ${address}.`,
    lateFixed: (rig: string) => `${rig} is in the lobby. Proved it with a ping.`,
    clashFixed: "The clash is gone, and the ping proves it.",
    guestHalf: "One down. Now ping one rig from another to show the rigs still work.",
    guestHalfRigs: "Rigs still talk. Now ping a rig from the guest's phone: it should time out.",
    guestDone: "Guests get online, but they can't touch the rigs.",

    saveFine: (rig: string, address: string) => `Saved: ${rig} is now ${address}. Ping something to prove it.`,
    saveAuto: (rig: string, address: string) => `The router gave ${rig} ${address}. Ping something to prove it.`,
    saveOtherNet: (address: string, net: string) => `${address} is on ${net}.x. The rigs are on 192.168.1.x, so the first three numbers must match.`,
    saveRouter: "That's the router's address. The rig drops off instead, because the router had it first.",
    saveTaken: (holder: string) => `${holder} already has that address. Two devices with one address clash, and this one dropped off.`,
    saveRange: "Each number in an address goes from 0 to 255, so that can't be saved.",
    saveReserved: "On a /24 network, .0 names the network and .255 reaches everyone, so a device can't use either.",
    saveNotInClash: (rig: string) => `${rig} wasn't in the clash. Look for two rigs showing the same address.`,

    guestSame: "Guests are on the rigs' network again. Any guest can reach the rigs.",
    guestHigh: "192.168.1.200 is still 192.168.1.x. With a /24 mask, a different last number is the same network.",
    guestPassword: "A password decides who joins the Wi-Fi, not what they can reach once they're on it.",
    guestApart: "Guests now get 192.168.50.x, and the router keeps that network apart. Prove it with two pings.",

    switchTap: "The switch has no address, so it can't be pinged. Tap a rig, the router or the guest's phone.",
    pingSelf: "Pick a different device to ping.",

    proveStart: "A new LAN with three problems and no help. Fix it all, then press Test the LAN. One try.",
    proveHint: "Hint taken, so this run won't count as proof. Finish it the normal way: each fix ticks when you ping it.",
    proveFail: (why: string) => `${why} This run won't count as proof. Keep going: each fix ticks when you ping it.`,
    provePass: "Every rig is in the lobby and guests are kept apart. Proved in one go.",

    checkPass: "Every rig is in the lobby and guests are kept apart.",
  },

  /** Why a whole-LAN test failed, in one line. */
  problem: {
    clash: (rig: string, holder: string) => `${rig} has dropped off: ${holder} has the same address.`,
    otherNet: (rig: string, address: string) => `${rig} is set to ${address}, not on 192.168.1.x.`,
    guest: "Guests are still on the rigs' network.",
  },

  prompts: {
    guess: "Make your guess first, on the card.",
    pingLate: (rig: string, target: string) => `Pick ${rig}, press Ping, then tap ${target}.`,
    fixLate: (rig: string) => `Fix ${rig}'s address so it matches the LAN, then ping again.`,
    proveLate: (rig: string) => `Ping from ${rig} to a rig to prove it.`,
    clash: "One rig dropped off. Find the two rigs with the same address and change one.",
    proveClash: (rig: string) => `Ping ${rig} to prove the clash is gone.`,
    guest: "Tap the guest Wi-Fi box and choose a network for guests.",
    guestPings: "Ping a rig from the guest's phone, and one rig from another.",
    explore: "All three done. Try breaking it: set a rig to 192.168.3.x and ping.",
    picking: (name: string) => `Ping from ${name}: tap the device to ping.`,
    prove: "Fix all three problems, then press Test the LAN.",
    challengeReady: "Start the clock. A new broken LAN every round.",
    challengeRun: "Fix every rig and the guest Wi-Fi, then press Test the LAN.",
    challengeDone: "Start a new round for a different LAN.",
  },

  hints: {
    guess: "First, guess on the card: will Rig 5's ping reply?",
    pingLate: (rig: string, target: string) => `${rig} is picked. Press Ping from ${rig}, then tap ${target}.`,
    fixLate: (rig: string, net: string) => `${rig}'s third number is ${net}. The LAN uses 1. Change it and save.`,
    proveLate: (rig: string) => `${rig} is fixed. Press Ping from ${rig} and tap any rig.`,
    clash: (a: string, b: string, address: string) => `${a} and ${b} both say ${address}. Give ${b} a free device number, then save.`,
    proveClash: (rig: string) => `Now press Ping from ${rig} and tap another rig.`,
    guest: "Tap the guest Wi-Fi box, pick its own guest network, and use it.",
    guestPhone: "Pick the guest's phone and ping a rig. It should time out.",
    guestRigs: "Pick a rig and ping another rig. It should reply.",
    explore: "Everything works. Set a rig to another network and see the ping fail.",
    challenge: (what: string) => `Start here: ${what}`,
  },

  actions: {
    start: "Start the clock",
    test: "Test the LAN",
    newRound: "New round",
  },

  challenge: {
    title: "Fix the LAN before the match",
    rules1: "A new broken LAN every round: a rig on the wrong network, two rigs clashing, and guests who can reach the rigs.",
    rules2: "Fix all three, then press Test the LAN. A failed test is a wrong move.",
    runningTitle: "Doors open in a few minutes",
    running: (left: number) => (left === 1 ? "One thing still breaks the LAN." : `${left} things still break the LAN.`),
    won: "Every rig is in the lobby, and guests can't reach them.",
    wonHow: "You read addresses, matched the network part, cleared a clash and walled off the guests.",
    failed: (what: string) => `Still broken: ${what}`,
  },

  share: {
    headline: "LAN LIVE",
    detail: "5 rigs in the lobby, guests kept apart.",
  },

  proofs: {
    late: (rig: string, from: string, to: string, target: string, ms: number) =>
      `You moved ${rig} from ${from} to ${to}, and its ping to ${target} replied in ${ms} ms.`,
    clash: (a: string, b: string, shared: string, moved: string, address: string) =>
      `You found ${a} and ${b} both on ${shared}, moved ${moved} to ${address}, and its ping replied.`,
    guest: (target: string, a: string, b: string) =>
      `You put guests on 192.168.50.x: a guest's ping to ${target} timed out, and ${a} still reached ${b}.`,
    fastLate: (rig: string, from: string) => `You proved it straight away: you moved ${rig} off ${from} onto the LAN.`,
    fastClash: (shared: string) => `You proved it straight away: you cleared the clash on ${shared}.`,
    fastGuest: "You proved it straight away: guests got their own network, kept apart from the rigs.",
  },

  scene3d: {
    aria: "A LAN party room: five gaming rigs on folding tables, a switch and a router on a cart, and a guest Wi-Fi stand. The floor is tinted by network.",
    tapToPing: "Tap to ping",
    /** The tournament banner behind the rigs. */
    banner: "LAN party",
    noAddress: "No address",
    reply: (ms: number) => `Reply, ${ms} ms`,
    timedOut: "Timed out",
    answered: (name: string) => `${name} answered`,
  },

  diagram: {
    help: "Tab to a device and press Enter to pick it. While pinging, Enter on another device sends the ping.",
    touch: "Tap a device to pick it. While pinging, tap another device to send the ping.",
    lan: "Tournament network 192.168.1.x",
    guestApart: "Guest network 192.168.50.x, kept apart",
    guestSame: "Guests on the rigs' network",
    pingFrom: "Ping from",
    pingTo: "Ping to",
    answered: "Answered",
    stopped: "Stopped here",
    selected: "picked",
    noIp: "No address of its own",
    aria: "LAN party diagram",
  },
};

/** A device's name in a sentence. */
export const nameOf = (id: NodeId) => COPY.names[id];
