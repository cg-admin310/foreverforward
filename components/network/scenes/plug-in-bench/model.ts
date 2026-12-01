// The plug-in bench as data: a laptop's ports, the gear people plug into
// them, and which fits where. There are more USB-A devices than USB-A ports
// on purpose: going wireless (or using the other port a device accepts) is
// how you finish.
//
// Two sets of gear share the same laptop: an everyday desk (Father Forward)
// and a creator's streaming setup (Tech Ready Youth).

export type PortType = "usbc" | "usba" | "hdmi" | "ethernet" | "audio";
export type Wireless = "bluetooth" | "wifi";
export type BenchSet = "desk" | "creator";

export interface Port {
  id: string;
  type: PortType;
  label: string;
  side: "left" | "right";
  /** Distance from the laptop's center toward the front edge, in scene units. */
  offset: number;
}

export interface Device {
  id: string;
  label: string;
  role: "Input" | "Output" | "Input and output" | "Power" | "Network";
  fits: PortType[];
  wireless?: Wireless;
  /** A flash drive goes straight into the port; everything else uses a cable. */
  direct?: boolean;
  /** The plug on the device's end of the cable, when it differs from the laptop end. */
  deviceEnd?: string;
  why: string;
  /** What the laptop gains once it's connected, shown on its screen. */
  gives: string;
  /** Said when it connects without a cable. */
  wirelessNote?: string;
}

export const PORT_INFO: Record<PortType, { name: string; short: string; does: string; shape: string }> = {
  usbc: {
    name: "USB-C",
    short: "USB-C",
    shape: "small and oval, the same either way up",
    does: "The small oval port. It carries data, power and even video, so one can charge the laptop and another can run a monitor.",
  },
  usba: {
    name: "USB-A",
    short: "USB-A",
    shape: "a flat rectangle that only fits one way",
    does: "The classic flat USB port. Data and a little power for keyboards, drives, mics, cameras and printers.",
  },
  hdmi: {
    name: "HDMI",
    short: "HDMI",
    shape: "wide, with the bottom corners cut off",
    does: "Carries picture and sound to a monitor or TV. The same plug as on the back of a TV or a game console.",
  },
  ethernet: {
    name: "Ethernet",
    short: "Ethernet",
    shape: "a square with a clip on the bottom",
    does: "A network cable straight to the router. Steadier and usually faster than Wi-Fi, which is why gamers and streamers wire in.",
  },
  audio: {
    name: "Headphone jack",
    short: "Audio",
    shape: "a small round hole",
    does: "Sends sound out to wired headphones or speakers, and takes a headset mic in.",
  },
};

export const PORTS: Port[] = [
  { id: "usbc1", type: "usbc", label: "USB-C", side: "left", offset: -0.62 },
  { id: "usbc2", type: "usbc", label: "USB-C", side: "left", offset: -0.32 },
  { id: "hdmi", type: "hdmi", label: "HDMI", side: "left", offset: 0.05 },
  { id: "audio", type: "audio", label: "Headphone jack", side: "left", offset: 0.62 },
  { id: "usba1", type: "usba", label: "USB-A", side: "right", offset: -0.55 },
  { id: "usba2", type: "usba", label: "USB-A", side: "right", offset: -0.15 },
  { id: "ethernet", type: "ethernet", label: "Ethernet", side: "right", offset: 0.32 },
];

const MONITOR: Device = {
  id: "monitor",
  label: "Monitor",
  role: "Output",
  fits: ["hdmi", "usbc"],
  why: "It shows the computer's work on a bigger screen. HDMI carries the picture; many newer monitors take USB-C too.",
  gives: "Second screen",
};

const CHARGER: Device = {
  id: "charger",
  label: "Charger",
  role: "Power",
  fits: ["usbc"],
  why: "It's plugged into the power strip. USB-C carries power as well as data, so the laptop charges through the same kind of port.",
  gives: "Charging",
};

export const SETS: Record<BenchSet, { title: string; intro: string; devices: Device[] }> = {
  desk: {
    title: "Set up the desk",
    intro: "Tap a device, then tap the port it belongs in. Some devices can skip the cable altogether.",
    devices: [
      MONITOR,
      {
        id: "keyboard",
        label: "Keyboard",
        role: "Input",
        fits: ["usba"],
        wireless: "bluetooth",
        why: "It sends your typing into the computer.",
        gives: "Keyboard",
        wirelessNote:
          "The keyboard is paired over Bluetooth. Pairing happens once; after that it connects on its own. Bluetooth links nearby devices to each other. It isn't Wi-Fi and doesn't bring internet.",
      },
      {
        id: "headphones",
        label: "Headphones",
        role: "Output",
        fits: ["audio"],
        wireless: "bluetooth",
        why: "They play the computer's sound.",
        gives: "Sound",
        wirelessNote:
          "The headphones are paired over Bluetooth. Pairing happens once; after that they connect on their own whenever they're close.",
      },
      {
        id: "printer",
        label: "Printer",
        role: "Output",
        fits: ["usba"],
        wireless: "wifi",
        deviceEnd: "USB-B, the square plug printers use",
        why: "It puts the computer's work on paper. Its cable has USB-A on the laptop end and a square USB-B plug on the printer end.",
        gives: "Printer",
        wirelessNote:
          "The printer joins the Wi-Fi network instead. Now the laptop prints to it through the router, and so can every phone and laptop in the house.",
      },
      {
        id: "drive",
        label: "Flash drive",
        role: "Input and output",
        fits: ["usba"],
        direct: true,
        why: "Files go onto it and come back off it. No cable: it plugs straight into the port.",
        gives: "Flash drive",
      },
      CHARGER,
      {
        id: "router",
        label: "Router",
        role: "Network",
        fits: ["ethernet"],
        why: "It's how the laptop reaches the internet. A network cable to the router is steadier than Wi-Fi, and data flows both ways through it.",
        gives: "Ethernet",
      },
    ],
  },
  creator: {
    title: "Build a streaming setup",
    intro: "Get this setup ready to go live. Tap a piece of gear, then tap the port it belongs in. Some gear can skip the cable.",
    devices: [
      MONITOR,
      {
        id: "webcam",
        label: "Webcam",
        role: "Input",
        fits: ["usba"],
        why: "It sends video of you into the computer. It clips onto the top of the monitor and its cable runs down the back.",
        gives: "Camera",
      },
      {
        id: "mic",
        label: "USB mic",
        role: "Input",
        fits: ["usba", "usbc"],
        why: "It sends your voice in. Streamers keep the mic wired: no lag, no dropouts, and the same cable powers it. This one accepts USB-A or USB-C.",
        gives: "Mic",
      },
      {
        id: "controller",
        label: "Controller",
        role: "Input",
        fits: ["usba"],
        wireless: "bluetooth",
        deviceEnd: "USB-C, on the controller",
        why: "It sends your button presses in. Its cable has USB-C on the controller end and USB-A on the laptop end, and it charges while it's plugged in.",
        gives: "Controller",
        wirelessNote:
          "The controller is paired over Bluetooth. That frees a USB port, and you'll only plug it in to charge.",
      },
      {
        id: "headset",
        label: "Headset",
        role: "Input and output",
        fits: ["audio"],
        wireless: "bluetooth",
        why: "Sound out to your ears and, through the boom mic, your voice back in. One round jack carries both.",
        gives: "Headset",
        wirelessNote:
          "The headset is paired over Bluetooth. Good for playing; for streaming, a wired mic is still the safer bet.",
      },
      CHARGER,
      {
        id: "router",
        label: "Router",
        role: "Network",
        fits: ["ethernet"],
        why: "It's your internet. For streaming and online games, wire in: Wi-Fi drops show up on stream as freezes and in games as lag.",
        gives: "Ethernet",
      },
    ],
  },
};

export function devicesFor(set: BenchSet): Device[] {
  return SETS[set].devices;
}

export type Connection = string; // a port id, "bluetooth", or "wifi"

export function tryPlug(
  device: Device,
  port: Port,
  connections: Record<string, Connection>,
  devices: Device[]
): { ok: true } | { ok: false; reason: string } {
  const taken = Object.entries(connections).find(([, c]) => c === port.id);
  if (taken && taken[0] !== device.id) {
    const other = devices.find((d) => d.id === taken[0])!;
    const sameTypeFree = PORTS.some((p) => p.type === port.type && !Object.values(connections).includes(p.id));
    if (!sameTypeFree && device.fits.includes(port.type)) {
      const plural = PORTS.filter((p) => p.type === port.type).length > 1;
      const others = device.fits.filter((t) => t !== port.type).map((t) => PORT_INFO[t].name);
      const ways = [
        others.length ? `try ${others.join(" or ")}` : null,
        device.wireless ? "connect it without a cable" : null,
        "unplug something",
      ]
        .filter(Boolean)
        .join(", or ");
      return {
        ok: false,
        reason: `${plural ? `Every ${PORT_INFO[port.type].name} port is taken` : `The ${PORT_INFO[port.type].name} port is taken`} (the ${other.label.toLowerCase()} is in this one). ${ways[0].toUpperCase()}${ways.slice(1)}.`,
      };
    }
    return { ok: false, reason: `The ${other.label.toLowerCase()} is already in that port.` };
  }
  if (!device.fits.includes(port.type)) {
    const right = device.fits.map((t) => PORT_INFO[t].name).join(" or ");
    return {
      ok: false,
      reason: `That's ${PORT_INFO[port.type].name}: ${PORT_INFO[port.type].shape}. The ${device.label.toLowerCase()}'s plug won't fit. It needs ${right}.`,
    };
  }
  return { ok: true };
}
