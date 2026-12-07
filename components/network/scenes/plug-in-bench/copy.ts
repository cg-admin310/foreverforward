// Every learner-facing word in the plug-in bench scenes ("Set up the desk" and
// "Build a streaming setup"), grouped by where it shows up. Plain and short,
// so it can be translated later. What each device and port is (names, roles,
// why it matters) is content and lives in model.ts.

export const COPY = {
  why: "Stop buying the wrong cable.",
  takeaway: "Name every port on your own laptop or TV.",

  prompt: {
    start: "Tap a device, then a port.",
    port: (device: string) => `Now tap the port the ${device} plugs into.`,
    portOrAir: (device: string) => `Now tap the port the ${device} plugs into, or connect it without a cable.`,
    connected: "Disconnect it, or tap another device.",
    done: "Everything is connected.",
    prove: (n: number) => `Connect all ${n}. No ports light up.`,
  },

  /** Verdicts on the stage. */
  notices: {
    /** A plug that doesn't fit: say how the shapes differ, not which port is right. */
    shape: (device: string, plug: string, port: string, portShape: string) =>
      `The ${device}'s plug is ${plug}, and ${port} is ${portShape}.`,
    lit: " The ports it fits are lit now.",
    pick: (device: string) => `Start with the ${device}: it's picked. Look at its plug, then find that shape.`,
    prove: (n: number) => `Connect all ${n} with no ports lit. Wrong tries count.`,
  },

  panel: {
    deviceIntro: (role: string, why: string, end: string | null) =>
      `${role}. ${why}${end ? ` (The other end is ${end}.)` : ""} Now pick the port it goes in.`,
    portInfo: (name: string, shape: string, does: string, holder: string | null) =>
      `${name}, ${shape}. ${does}${holder ? ` The ${holder} is plugged in here.` : ""}`,
    pluggedDirect: (device: string, does: string) => `The ${device} is in. ${does}`,
    cabled: (device: string, port: string, does: string) => `${device} cabled to ${port}. ${does}`,
    pair: "Pair over Bluetooth",
    joinWifi: "Join the Wi-Fi",
    disconnect: "Disconnect",
    hintLit: "The ports it fits are lit. Match the shape of the plug to the shape of the port.",
    hintNone: (wireless: boolean) =>
      wireless
        ? "Every port it fits is taken. Connect it without a cable, or unplug something."
        : "Every port it fits is taken. Something has to give up its port: unplug a device that could connect without a cable.",
    count: (n: number, total: number) => `${n} of ${total} connected`,
  },

  tasks: {
    monitor: "Get the monitor showing a picture",
    live: "Stream-ready: camera, mic and wired internet",
    /** "Get the keyboard, printer and flash drive all connected". */
    usbShort: (names: string) => `Get the ${names} all connected`,
    all: (n: number) => `Connect all ${n}`,
  },

  /** What the learner did, for the "What you just proved" card. */
  proofs: {
    monitor: (port: string) => `You plugged the monitor into ${port} and got a picture on the second screen.`,
    live: "You got stream-ready with the webcam and USB mic wired in and the laptop on a network cable to the router.",
    /** wireless: "the keyboard on Bluetooth"; wired: "printer and flash drive". */
    usbShort: (wireless: string, wired: string, ports: number) =>
      `You put ${wireless} so the ${wired} could have ${ports === 1 ? "a USB-A port" : "both USB-A ports"}.`,
    /** wireless: "the keyboard over Bluetooth and the printer over Wi-Fi". */
    all: (n: number, cabled: number, wireless: string) =>
      `You connected all ${n} devices: ${cabled} by cable, and ${wireless}.`,
    on: (device: string, how: string) => `the ${device} on ${how}`,
    /** The prove-it round: the same proof, said as proved straight away. */
    proved: (proof: string) => `You proved it straight away: ${proof.charAt(0).toLowerCase()}${proof.slice(1)}`,
    tries: (n: number) => (n === 0 ? "" : ` (${n} wrong ${n === 1 ? "try" : "tries"} on the way.)`),
    over: (device: string, how: string) => `the ${device} over ${how}`,
  },

  /** The guess before the USB-A ports run out. */
  predict: {
    question: (names: string) =>
      `The ${names} all need USB-A, and the laptop has two USB-A ports. How do all three get connected?`,
    options: [
      { id: "other-port", label: "One goes in a different port" },
      { id: "wireless", label: "One connects without a cable" },
      { id: "stuck", label: "They can't all connect" },
    ],
    answer: "wireless",
    explain: {
      desk: "A USB-A plug only fits USB-A. The flash drive has no other way in, so the keyboard pairs over Bluetooth or the printer joins the Wi-Fi. Each one costs something: a battery to charge, or a printer that needs the Wi-Fi.",
      creator:
        "A USB-A plug only fits USB-A. The webcam and mic have to stay wired, so the controller pairs over Bluetooth and gives up its port. A tiny delay is a fair trade for a mic that never drops out.",
    },
  },

  gear: {
    /** The short hover label: "Webcam: USB-A or Bluetooth". */
    fits: (label: string, ways: string[]) => `${label}: ${ways.join(" or ")}`,
    bluetooth: "Bluetooth",
    wifi: "Wi-Fi",
    via: (how: string) => `In: ${how}`,
    notYet: "Not connected",
    pickPort: "Now pick a port",
  },

  ports: {
    left: "Left side",
    right: "Right side",
    empty: "Empty",
    /** Under a lit port, so the hint isn't color alone. */
    fitsHere: "Fits",
    aria: (name: string, side: string, holder: string | null) =>
      `${name} port on the ${side} side${holder ? `, the ${holder} is plugged in` : ", empty"}`,
    /** Added to a port's spoken name once a hint is showing. */
    fits: "fits",
  },

  screens: {
    noSignal: "No signal",
    count: (n: number, total: number) => `${n} of ${total}`,
    connected: "connected",
    allConnected: "Everything is connected",
    streamPreview: "Stream preview",
    noCamera: "No camera",
    live: "LIVE",
    offline: "OFFLINE",
    camera: "Camera",
    mic: "Mic",
    wired: "Wired internet",
    /** Shown in place of "Wired internet" when the laptop is on Wi-Fi. */
    wifiRisk: "Wi-Fi: may drop frames",
    sound: "Sound",
    controller: "Controller",
    weeklyPlan: "Weekly plan",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
    laptop: "Laptop screen",
    monitor: "Monitor",
  },

  stage: {
    creator: "A streaming setup on a desk: laptop, monitor, webcam, mic, controller and headset",
    desk: "A desk with a laptop, monitor and gear to connect",
  },

  diagram: {
    caption: "The laptop from above, with its ports on each side. Pick a piece of gear, then a port.",
    gearLeft: "Gear for the left side",
    gearRight: "Gear for the right side",
    laptop: "Laptop",
    portMap: "Port map",
  },
} as const;

/** The card a learner can show someone once the checklist is done, from what they actually connected. */
export const SHARE = {
  /** "All 7 connected" */
  all: (n: number) => `All ${n} connected`,
  /** The streaming setup, finished with the laptop on the network cable. */
  live: "LIVE",
  /** "5 by cable, 2 wireless" */
  detail: (cabled: number, wireless: number) => `${cabled} by cable, ${wireless} wireless`,
  /** "Stream-ready on wired internet: 5 by cable, 2 wireless" */
  liveDetail: (cabled: number, wireless: number) => `Stream-ready on wired internet: ${cabled} by cable, ${wireless} wireless`,
};
