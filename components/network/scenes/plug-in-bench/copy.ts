// Every learner-facing word in the plug-in bench scenes ("Set up the desk" and
// "Build a streaming setup"), grouped by where it shows up. Plain and short,
// so it can be translated later. What each device and port is (names, roles,
// why it matters) is content and lives in model.ts.

export const COPY = {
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
    hint: "Hint",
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
    wireless: "Connect something without a cable",
    all: (n: number) => `Connect all ${n}`,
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
