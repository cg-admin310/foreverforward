// Every word a member reads in "Where a request goes", in one place, grouped
// by where it shows. Addresses and the site's name are passed in, so a
// translation only has to move words around.
//
// The facts to keep straight: most sites already scramble what you send (the
// padlock, https), so people on the same Wi-Fi mostly can't read it, but they
// can see which sites you visit. Fake hotspots and fake sites are the bigger
// risks. A private tunnel (VPN) hides which sites you visit from the Wi-Fi
// and is one more layer; it is not what makes a site safe.

import type { FactId, JourneyNodeId, NoteId, Place, TagKind } from "./model";

/** The addresses and names the sentences below are filled in with. */
export interface JourneyFacts {
  site: string;
  siteIp: string;
  vpnIp: string;
  privateIp: string;
  publicIp: string;
}

/** What a stop can or can't see, one line each. Used by both views' "What this stop knows" card. */
const facts: Record<FactId, (f: JourneyFacts) => string> = {
  everything: () => "The site you asked for, and everything you type and read",
  yourDevice: (f) => `Your phone is on its network, at ${f.privateIp}`,
  whichSite: (f) => `Which site you're visiting: ${f.site}`,
  whenHowMuch: () => "When you're online and how much you send",
  whatYouType: () => "What you type or read on a padlocked site",
  talkingToVpn: (f) => `That you're talking to a VPN company (${f.vpnIp})`,
  whichSites: () => "Which sites you visit",
  publicAddress: (f) => `The public address the request came from: ${f.publicIp}`,
  nameAsked: (f) => `The name you asked about: ${f.site}`,
  askedFromVpn: () => "That the question came from a VPN company",
  afterLookup: () => "What you do on the site afterwards",
  packetAddresses: (f) => `The addresses on each packet: from ${f.publicIp}, to ${f.siteIp}`,
  packetsToVpn: (f) => `Packets from ${f.publicIp} going to a VPN company`,
  realDestination: () => "The site they're really headed for",
  whatYouSend: () => "What you send it: what you type there and the pages you open",
  privateAddress: (f) => `Your phone's private address (${f.privateIp})`,
  vpnAddress: (f) => `The VPN company's address (${f.vpnIp}) in place of yours`,
  realPublicAddress: (f) => `Your own public address (${f.publicIp})`,
  onTheWifi: () => "That your phone is on this Wi-Fi",
  scrambledToVpn: () => "Scrambled traffic going to a VPN company",
};

export const journeyCopy = {
  title: "Where a request goes",
  stage: "Where a request goes",
  why: "See what public Wi-Fi can see about you.",
  takeaway: "Look for the lock icon before you sign in on public Wi-Fi.",

  toolbar: {
    place: { home: "Home", cafe: "Café" },
    placeAria: { home: "At home", cafe: "At a café" },
    tunnel: { on: "Tunnel on", off: "Tunnel off" },
    tunnelAria: "Private tunnel (VPN)",
    lookUp: "Look it up",
    send: "Send the request",
    reset: "Start over",
    guessFirst: "Make your guess first",
  },

  /** What to do next, in one line above the stage. */
  prompts: {
    lookUp: "Tap Look it up to find the site's address.",
    send: "Tap Send the request.",
    guessThenSend: "Make your guess, then send the request.",
    busy: "Watch where it goes.",
    order: "Which order did the packets arrive in? Pick below.",
    again: "Start over and send it again. Watch the row by the site.",
    goCafe: "Switch to Café, above the stage.",
    tunnelOff: "Turn the tunnel off, above the stage.",
    tunnelOn: "Turn the tunnel on, above the stage.",
    open: "Tap the café Wi-Fi or the person on it to see what it knows.",
    reopen: "Close the card, then open it again and reread it.",
    quiz: "Read its card. What can it see? Pick below.",
    guessFirst: "Make your guess first.",
    explore: "Tap any stop to see what it knows about you.",
    fast: "Pick every stop that can still see the site, then tap Check.",
  },

  /** Quick questions that tick the checklist: each one is answered from what's on screen. */
  quiz: {
    order: {
      label: (order: string) => `Arrived ${order}`,
      right: (order: string) => `Right: ${order}. The site put them back in order.`,
      wrong: (order: string) => `They arrived ${order}: packet 2 took the long road. Start over and send it again to answer.`,
    },
    see: {
      site: "Which site you're on",
      type: "What you type",
      nothing: "Nothing at all",
      vpn: "Only scrambled traffic to a VPN",
      rightOff: (site: string) => `Right. It sees you're on ${site}, but not what you type.`,
      rightOn: "Right. Now it sees only scrambled traffic going to a VPN company.",
      wrongType: "The padlock scrambles what you type, tunnel or not. Reopen the card and read it again.",
      wrongNothing: "The site's name isn't scrambled, so it can see where you go. Reopen the card and read it again.",
      wrongSite: "With the tunnel on, the site's name travels inside it. Reopen the card and read it again.",
    },
    fast: {
      question: (site: string) => `With the tunnel on at the café, which stops can still see ${site}?`,
      check: "Check",
      pickOne: "Pick at least one",
      right: "Right: only DNS and the VPN company still see the site's name.",
      extra: "The tunnel hides the site from the café Wi-Fi, the person on it, and your provider.",
      noVpn: "The VPN company unwraps every packet to pass it on, so it sees the site.",
      noDns: "DNS still hears the site's name when the VPN asks it for the address.",
      noProof: "This round no longer counts as proof, but keep going.",
    },
  },

  /** What "Show me" says while it points at the next thing. */
  hints: {
    lookUp: "Tap Look it up at the bottom of the stage.",
    send: "Tap Send the request at the bottom of the stage.",
    order: "Look at the numbered packets lined up by the site, left to right.",
    goCafe: "Tap Café above the stage.",
    tunnelOff: "Tap Tunnel on above the stage to switch it off.",
    tunnelOn: "Tap Tunnel off above the stage to switch it on.",
    open: "Tap the glowing stop to open its card.",
    guessFirst: "Pick an answer in the Guess first card.",
    explore: "Tap any stop to see what it knows.",
  },

  panel: {
    idle: {
      title: "Where does a request go?",
      body: (site: string) => [
        `You want to open ${site}. Your phone can't go anywhere with just a name. It needs an address, a number like a house number.`,
        "Start by looking it up. Tap any stop along the way to see what it knows about you.",
      ],
    },
    lookup: {
      title: "Looking it up",
      ask: (site: string) => `Your phone asks DNS, the internet's phone book: where is ${site}?`,
      tunnel: "With the tunnel on, even the question travels inside it.",
      answerBefore: "DNS answers: ",
      answerAfter: ". Now the phone knows where to send it.",
    },
    sending: {
      title: "On the way",
      body: "The request leaves in small pieces called packets. Each one is labeled with where it's going, and they don't all take the same road.",
      padlock: "This site has the padlock, so what's inside each packet is already scrambled. Only the address on the outside can be read.",
      tunnel: (vpnIp: string) => `Each packet is wrapped inside another one addressed to the VPN server, ${vpnIp}. That's the tunnel.`,
    },
    arrived: {
      title: "Delivered",
      body: "The packets arrived out of order (1, 3, then 2) and the server put them back together. The page comes back to your phone the same way.",
      tunnel: "The VPN server unwrapped them and passed them on. Whoever runs the VPN can see where you went.",
    },
  },

  /** The note under the panel at the café. */
  wifiNote: {
    off: {
      title: "Shared Wi-Fi",
      body: (site: string) =>
        `Most sites scramble what you send (the padlock), so other people here mostly can't read it. They can see which sites you visit: ${site}. The bigger risks are a fake hotspot and a fake site.`,
    },
    on: {
      title: "The tunnel is one more layer",
      body: "People on this Wi-Fi now see only scrambled traffic going to a VPN company. The VPN company sees which sites you visit instead. The padlock is still what protects what you type.",
    },
  },

  addresses: {
    private: (ip: string) => `${ip} (private)`,
    public: (ip: string) => `${ip} (public)`,
  },

  tasks: {
    send: "Send a request and read how it arrived",
    cafe: "At the café, find out what the Wi-Fi sees",
    tunnel: "Turn on the tunnel and check what's hidden",
  },

  /** What the learner did, for the "What you just proved" card. */
  proofs: {
    send: (place: Place, site: string, siteIp: string, packets: number, order: string) =>
      `From ${place === "home" ? "home" : "the café"}, you looked up ${site} (${siteIp}). Your request arrived in ${packets} packets, in the order ${order}, and you read the order right.`,
    cafe: (site: string) =>
      `At the café with no tunnel, you checked: the Wi-Fi could see you went to ${site}, but not what you typed there.`,
    tunnel: (site: string, vpnIp: string) =>
      `With the tunnel on at the café, you checked: the Wi-Fi saw only scrambled traffic going to a VPN company (${vpnIp}), and the VPN company saw ${site} instead.`,
    fast: {
      send: "You proved it straight away: you knew which stops a request passes on its way, and what each one reads.",
      cafe: "You proved it straight away: you knew the café Wi-Fi sees which sites you visit unless a tunnel hides them.",
      tunnel: (site: string) => `You proved it straight away: with the tunnel on, you picked out who still sees ${site}: DNS and the VPN company.`,
    },
  },

  /** Asked before the first request through the tunnel at the café. */
  predict: {
    question: (site: string) => `At the café with the private tunnel on, who can still see that you went to ${site}?`,
    options: [
      { id: "nobody", label: "Nobody" },
      { id: "wifi", label: "The café Wi-Fi" },
      { id: "vpn", label: "The VPN company" },
    ],
    answer: "vpn",
    explain:
      "The tunnel hides it from the café Wi-Fi and your provider, but the VPN company unwraps every packet to pass it on. A tunnel moves your trust. It doesn't remove it.",
    first: "Make your prediction above, then send it.",
  },

  /** Names of the stops, on labels and buttons. */
  stops: {
    phone: "Your phone",
    wifi: { home: "Your router", cafe: "Café Wi-Fi" },
    spy: "Someone on the same Wi-Fi",
    isp: "Internet provider",
    dns: "DNS",
    router: "Internet router",
    vpn: "VPN server",
  },

  tags: {
    private: "Private address",
    public: "Public address",
    address: "Address",
  } satisfies Record<TagKind, string>,

  labels: {
    zone: { home: "Your living room", cafe: "The café", internet: "The internet" },
    tapToSee: "Tap to see what it knows",
    packet: (n: number, total: number) => `${n}/${total}`,
    /** Printed on the DNS server. */
    dnsPlate: "DNS",
  },

  /** What the person on the café Wi-Fi says while your request is on its way. */
  watcher: {
    off: (site: string) => `I can see you're going to ${site}. I can't read what you type there.`,
    on: "I only see scrambled traffic going to a VPN company.",
  },

  card: {
    heading: "What this stop knows",
    title: {
      phone: "What your phone knows",
      wifi: { home: "What your router knows", cafe: "What the café Wi-Fi knows" },
      spy: "What someone on the same Wi-Fi can see",
      isp: "What your internet provider (ISP) knows",
      dns: "What the DNS server knows",
      router: "What an internet router knows",
      vpn: "What the VPN company knows",
      site: (site: string) => `What ${site} knows`,
    },
    sees: "Can see",
    hidden: "Can't see",
    nothingHidden: "Nothing here is hidden from it.",
    tunnel: { on: "Private tunnel on", off: "Private tunnel off" },
    close: "Close",
  },

  facts,

  notes: {
    yours: "It's your phone, so it knows all of it. What it sends out next is what the other stops get to see.",
    wraps: "With the tunnel on, your phone wraps every packet inside another one addressed to the VPN company before it leaves.",
    padlock: "The padlock (https) scrambles what you send between your phone and the site. Stops in between see where it's going, not what's inside.",
    biggerRisks:
      "The padlock already hides what you type. The bigger risks here are a fake hotspot with a name that looks right, and a fake site that looks real.",
    stillFake: "The tunnel hides where you're going from people on this Wi-Fi. It can't tell you whether a hotspot or a site is fake.",
    hiddenByTunnel: "The tunnel hides which sites you visit from this stop. The VPN company sees them instead.",
    trustMoved: "It now sees what the Wi-Fi and your provider used to see. A tunnel moves your trust to the VPN company. It doesn't make it disappear.",
    phoneBook: "DNS turns a name into an address. It hears the question, answers, and is out of the conversation.",
    justAddresses: "Routers read the address on the outside of each packet and pass it along, like a mail sorting center.",
    siteReads: "The padlock protects the trip, not the destination. The site reads what you send it, so make sure it's the real one.",
    sharedAddress: "At the café every customer shares one public address, so the site can't tell you from the next table by address alone.",
  } satisfies Record<NoteId, string>,

  diagram: {
    label: "Diagram of the request's path. Each stop is a button.",
    arrived: (order: string) => `Packets arrived in the order ${order}.`,
    caption: "Packets are numbered so the other end can put them back in order. Choose any stop to see what it knows about you.",
    show: "Show what this stop knows.",
    watcher: {
      off: (site: string) => `Sees you're on ${site}. Not what you type.`,
      on: "Sees only scrambled traffic to a VPN.",
    },
  },
};

export function stopName(id: JourneyNodeId, place: Place, site: string): string {
  const s = journeyCopy.stops;
  switch (id) {
    case "phone":
      return s.phone;
    case "wifi":
      return s.wifi[place];
    case "spy":
      return s.spy;
    case "isp":
      return s.isp;
    case "dns":
      return s.dns;
    case "r1":
    case "r2":
      return s.router;
    case "vpn":
      return s.vpn;
    case "site":
      return site;
  }
}

export function cardTitle(id: JourneyNodeId, place: Place, site: string): string {
  const t = journeyCopy.card.title;
  switch (id) {
    case "phone":
      return t.phone;
    case "wifi":
      return t.wifi[place];
    case "spy":
      return t.spy;
    case "isp":
      return t.isp;
    case "dns":
      return t.dns;
    case "r1":
    case "r2":
      return t.router;
    case "vpn":
      return t.vpn;
    case "site":
      return t.site(site);
  }
}

/** The result card a learner can show someone once the checklist is done (scenes/share-card.ts). */
export const SHARE = {
  headline: "Hid my trip from the café Wi-Fi",
};
