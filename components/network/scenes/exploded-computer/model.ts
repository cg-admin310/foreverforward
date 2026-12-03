// What's inside a laptop and a phone, as data: every part's job in plain
// words, where it sits when the device is closed up, where it floats when it's
// pulled apart, and what has to be in place before it can go back in.
//
// Positions are in scene units (about 10 cm each for the laptop; the phone is
// drawn at twice life size so its tiny chips can be picked out). y is up, +z
// faces the member. `home` is the part's place inside the device; `out` is its
// place in the exploded view, which is also its slot in the rebuild challenge.
//
// The laptop's `out` positions are a staircase, not a straight lift: the stage
// looks down from the front, so a layer straight above another hides it. Each
// tier sits high enough that the one below shows in front of it, the keyboard
// deck also steps back, and the lid stands behind the deck's back edge the way
// it does on the closed laptop. The Wi-Fi card comes forward so the heat pipe
// doesn't cover it. From the default camera no part hides another (only the
// chips float over the board they plug into, and the battery over the open
// base). If you move one, check the layers above and below it from the front.
//
// Facts are kept general and true for most current devices. Where something
// varies (RAM is soldered on many thin laptops; ports sit on their own little
// board in some and on the motherboard in others), the copy says so or stays
// general.

export type Device = "laptop" | "phone";
export type V3 = [number, number, number];
export type Role = "cpu" | "ram" | "storage";

/** A clickable box for the part, in the part's own coordinates. */
export interface Hit {
  size: V3;
  at?: V3;
}

export interface Part {
  id: string;
  /** Title-case name for headings and buttons. */
  name: string;
  /** How to say it mid-sentence. */
  called: string;
  what: string;
  job: string;
  like: string;
  fails: string;
  role?: Role;
  home: V3;
  out: V3;
  hits: Hit[];
  /** Row in the flat diagram, 0 = top of the device. */
  layer: number;
  /** Parts that must already be back in before this one fits. */
  needs: string[];
  orderNote?: string;
  /** What its slot is, said when the wrong part is tried there. */
  fits: string;
  /** A short clue shown on the empty slot. */
  clue: string;
  /** Stays on the bench during the rebuild challenge. */
  base?: boolean;
}

export interface SpecItem {
  text: string;
  part: string;
  means: string;
}

export interface DeviceSet {
  device: Device;
  title: string;
  noun: string;
  intro: string;
  specLine: SpecItem[];
  layers: string[];
  parts: Part[];
}

/* ----------------------------------------------------------------------------
 * Laptop
 * ------------------------------------------------------------------------- */

const LAPTOP_PARTS: Part[] = [
  {
    id: "screen",
    name: "Screen",
    called: "screen",
    what: "The lid holds a flat panel of millions of tiny dots called pixels, plus the webcam and, in most laptops, the Wi-Fi antennas.",
    job: "Shows you what the computer is doing by lighting every pixel a set color, many times a second.",
    like: "A window into the computer's work.",
    fails: "A cracked or dead screen doesn't touch your files. Plug in an outside monitor and everything is still there.",
    home: [0, 0.23, -1.1],
    out: [0, 3.0, -2.15],
    hits: [{ size: [3.2, 2.1, 0.08], at: [0, 1.05, 0] }],
    layer: 0,
    needs: ["keyboard"],
    orderNote: "The screen hinges onto the finished base, so close up the base with the keyboard deck first.",
    fits: "This spot is the hinge along the back, where the lid attaches.",
    clue: "Hinges along the back edge",
  },
  {
    id: "keyboard",
    name: "Keyboard deck",
    called: "keyboard deck",
    what: "The top of the base, with the keys and the trackpad built in.",
    job: "Turns your presses, taps and swipes into signals the processor can read.",
    like: "The steering wheel and pedals of a car.",
    fails: "A spill can short out keys. A plug-in keyboard and mouse keep you working while it gets fixed.",
    home: [0, 0.2, 0],
    out: [0, 2.8, -0.7],
    hits: [{ size: [3.2, 0.07, 2.2] }],
    layer: 1,
    needs: ["board", "battery", "ports", "fan", "cpu", "cooler", "ram", "ssd", "wifi"],
    orderNote: "The keyboard deck closes over everything else, so every part inside has to be back in first.",
    fits: "This is the lid of the base. It closes over everything else.",
    clue: "Covers the whole base",
  },
  {
    id: "cooler",
    name: "Heat pipe and heatsink",
    called: "heat pipe and heatsink",
    what: "A copper plate that presses on the processor, a sealed copper pipe, and a stack of thin metal fins by the vent.",
    job: "Carries heat away from the processor to the fins, where the fan blows it out of the case.",
    like: "The radiator in a car.",
    fails: "Clogged with dust, it can't shed heat. The processor gets too hot and slows itself down to stay safe.",
    home: [-0.3, 0.115, -0.55],
    out: [-0.3, 1.5, -0.55],
    hits: [{ size: [2.05, 0.1, 0.62], at: [0.67, 0, -0.18] }],
    layer: 2,
    needs: ["cpu"],
    orderNote: "The cooler's copper plate presses on top of the processor, so the processor goes in first.",
    fits: "This spot is for the cooler: a plate over the processor and a pipe running to the vent.",
    clue: "Long and thin, from the chip to the vent",
  },
  {
    id: "fan",
    name: "Fan",
    called: "fan",
    what: "A small blower that pulls cool air in and pushes hot air out through the vent.",
    job: "Moves air across the heatsink fins so heat leaves the case.",
    like: "A box fan in a hot room.",
    fails: "With a dead fan, heat builds up fast. The computer slows down or shuts itself off to protect the chip.",
    home: [1.05, 0.085, -0.56],
    out: [1.95, 1.5, -0.5],
    hits: [{ size: [0.66, 0.1, 0.66] }],
    layer: 2,
    needs: [],
    fits: "This round spot is for the fan, right next to the vent.",
    clue: "Round, next to the vent",
  },
  {
    id: "cpu",
    name: "Processor (CPU)",
    called: "processor",
    what: "A chip about the size of a postage stamp, holding billions of tiny switches called transistors.",
    job: "Follows the instructions in every app, step by step, billions of times a second.",
    like: "The brain. Or a chef working through recipes.",
    fails: "A slower processor makes everything wait: apps open slower and big jobs like video editing take longer.",
    role: "cpu",
    home: [-0.3, 0.0875, -0.55],
    out: [-0.3, 1.0, -0.55],
    hits: [{ size: [0.36, 0.06, 0.36] }],
    layer: 3,
    needs: ["board"],
    orderNote: "The processor is attached to the motherboard, so the motherboard goes in first.",
    fits: "This is the processor's spot: a square pad of tiny contacts on the motherboard.",
    clue: "Small square of contacts",
  },
  {
    id: "ram",
    name: "Memory (RAM)",
    called: "RAM",
    what: "Sticks of fast memory chips that hold whatever you're working on right now. Many thin laptops solder these chips straight onto the board.",
    job: "Keeps your open apps and files close at hand so the processor can grab them instantly. It forgets everything when the power goes off.",
    like: "The top of your desk: the bigger it is, the more you can have open at once.",
    fails: "With too little, apps reload when you switch back to them, browser tabs refresh, and the computer slows down while it shuffles things out to storage.",
    role: "ram",
    home: [-1.05, 0.085, -0.58],
    out: [-1.3, 1.0, -0.6],
    hits: [{ size: [0.72, 0.05, 0.7] }],
    layer: 3,
    needs: ["board"],
    orderNote: "The RAM clicks into slots on the motherboard, so the motherboard goes in first.",
    fits: "These are memory slots. A notch in each one lines up only with a RAM stick.",
    clue: "Two slots side by side, with a notch",
  },
  {
    id: "ssd",
    name: "Storage (SSD)",
    called: "SSD",
    what: "A solid-state drive: flash memory chips on a small card, with no moving parts.",
    job: "Keeps your files, photos and apps, even when the power is off.",
    like: "A filing cabinet: slower to reach than your desk, but nothing is lost when you leave.",
    fails: "When it's full you can't save new photos or install updates. If it fails, files can be lost, which is why backups matter.",
    role: "storage",
    home: [0.12, 0.08, -0.25],
    out: [0.4, 1.0, 0.1],
    hits: [{ size: [0.84, 0.05, 0.26] }],
    layer: 3,
    needs: ["board"],
    orderNote: "The SSD screws into a slot on the motherboard, so the motherboard goes in first.",
    fits: "This is a long M.2 slot for a storage drive. It's keyed differently from the short Wi-Fi slot.",
    clue: "Long, narrow slot",
  },
  {
    id: "wifi",
    name: "Wi-Fi card",
    called: "Wi-Fi card",
    what: "A small radio card, wired to antennas up in the lid.",
    job: "Sends and receives data over radio waves to your router.",
    like: "A walkie-talkie for the internet.",
    fails: "If it fails you can't join Wi-Fi, but a network cable or a small plug-in adapter gets you back online.",
    home: [0.25, 0.08, -0.82],
    out: [0.6, 1.0, -0.45],
    hits: [{ size: [0.34, 0.05, 0.26] }],
    layer: 3,
    needs: ["board"],
    orderNote: "The Wi-Fi card plugs into the motherboard, so the motherboard goes in first.",
    fits: "This short M.2 slot is keyed for a wireless card.",
    clue: "Short slot",
  },
  {
    id: "board",
    name: "Motherboard",
    called: "motherboard",
    what: "The main circuit board. Thin copper lines inside its layers connect every part.",
    job: "Connects the processor, memory, storage and ports so they can talk, and delivers power to each one.",
    like: "The roads and power lines of a city.",
    fails: "If it fails, nothing works. It's often the most expensive repair, so sometimes replacing the laptop costs less.",
    home: [-0.45, 0.06, -0.55],
    out: [-0.45, 0.55, -0.65],
    hits: [{ size: [2.0, 0.04, 0.92] }],
    layer: 4,
    needs: [],
    fits: "This is the motherboard's spot. Its screw posts line up with the board's holes.",
    clue: "Big flat area at the back",
  },
  {
    id: "ports",
    name: "Ports",
    called: "ports",
    what: "The sockets along the side, like USB-C, HDMI and a headphone jack.",
    job: "Let power, data and video in and out through a cable.",
    like: "The doors of a building.",
    fails: "A loose or broken port can stop charging or connecting. Sometimes that one part can be swapped; in other laptops it's soldered to the motherboard.",
    home: [-1.52, 0.1, -0.55],
    out: [-2.4, 0.55, -0.65],
    hits: [{ size: [0.14, 0.12, 0.78] }],
    layer: 4,
    needs: [],
    fits: "The openings on the side of the case line up only with the ports.",
    clue: "Along the left edge",
  },
  {
    id: "battery",
    name: "Battery",
    called: "battery",
    what: "Flat lithium-ion cells packed together under the palm rest.",
    job: "Stores energy so the laptop runs without being plugged in.",
    like: "A fuel tank.",
    fails: "Every battery holds less charge as it ages. One that swells up is a safety risk: stop using it and get it replaced.",
    home: [-0.05, 0.085, 0.55],
    out: [-0.05, 0.55, 1.05],
    hits: [{ size: [2.4, 0.08, 0.8] }],
    layer: 4,
    needs: [],
    fits: "This bay at the front is for the battery, the biggest flat block inside.",
    clue: "Wide bay at the front",
  },
  {
    id: "bottom",
    name: "Bottom cover",
    called: "bottom cover",
    what: "The metal or plastic shell everything sits in, with vents for air.",
    job: "Holds the parts in place and protects them.",
    like: "The frame of a house.",
    fails: "A cracked case usually still runs, but blocked vents make the laptop run hot.",
    home: [0, 0.04, 0],
    out: [0, 0.04, 0],
    // The side walls rise to meet the keyboard deck; the tap target stops just short of it.
    hits: [{ size: [3.2, 0.14, 2.2], at: [0, 0.03, 0] }],
    layer: 5,
    needs: [],
    fits: "This is the base everything else is built on.",
    clue: "The base",
    base: true,
  },
];

/* ----------------------------------------------------------------------------
 * Phone (drawn lying face up, at twice life size)
 * ------------------------------------------------------------------------- */

const PHONE_PARTS: Part[] = [
  {
    id: "screen",
    name: "Screen",
    called: "screen",
    what: "Tough glass over a thin display, with a touch layer that senses your finger.",
    job: "Shows the picture and feels exactly where you touch.",
    like: "A window you can also press like buttons.",
    fails: "A cracked screen can stop responding to touch, but your photos are safe on the storage chip underneath.",
    home: [0, 0.17, 0],
    out: [0, 2.15, 0],
    hits: [{ size: [3.0, 0.06, 1.46] }],
    layer: 0,
    needs: ["board", "battery", "antennas", "soc", "memory", "storage", "cameras"],
    orderNote: "The screen seals the phone shut, so everything inside has to be back in first.",
    fits: "This is the front of the phone. The screen goes on last and seals it.",
    clue: "Covers the whole front",
  },
  {
    id: "soc",
    name: "Processor (system on a chip)",
    called: "processor",
    what: "One chip holding the main processor (CPU), the graphics processor (GPU) and more, all together.",
    job: "Runs every app and draws everything on the screen, while sipping as little battery as it can.",
    like: "The brain, including the part that handles what you see.",
    fails: "An older, slower chip makes apps lag and games stutter. Pushed hard, it gets warm and slows itself down.",
    role: "cpu",
    home: [-0.65, 0.085, 0.2],
    out: [-0.55, 1.4, 0.3],
    hits: [{ size: [0.34, 0.05, 0.34] }],
    layer: 1,
    needs: ["board"],
    orderNote: "The processor is attached to the logic board, so the logic board goes in first.",
    fits: "This square pad on the logic board is for the processor.",
    clue: "Square pad, center of the board",
  },
  {
    id: "memory",
    name: "Memory (RAM)",
    called: "RAM",
    what: "Fast memory chips right beside the processor. In many phones they're stacked right on top of it.",
    job: "Holds the apps you have open right now. It clears when the phone turns off.",
    like: "The top of your desk.",
    fails: "With too little, apps restart when you switch back to them, and the game you paused may have to reload.",
    role: "ram",
    home: [-0.65, 0.083, -0.25],
    out: [-0.6, 1.4, -0.4],
    hits: [{ size: [0.3, 0.05, 0.26] }],
    layer: 1,
    needs: ["board"],
    orderNote: "The memory sits on the logic board, so the logic board goes in first.",
    fits: "This pad next to the processor is for the memory.",
    clue: "Small pad beside the processor",
  },
  {
    id: "storage",
    name: "Storage",
    called: "storage chip",
    what: "A flash memory chip that keeps your data with no power at all.",
    job: "Holds your photos, videos, messages and apps.",
    like: "A filing cabinet.",
    fails: "When it's full, the camera can't save new photos and updates won't install.",
    role: "storage",
    home: [-1.05, 0.083, -0.3],
    out: [-1.2, 1.4, -0.45],
    hits: [{ size: [0.28, 0.05, 0.34] }],
    layer: 1,
    needs: ["board"],
    orderNote: "The storage chip sits on the logic board, so the logic board goes in first.",
    fits: "This pad at the edge of the board is for the storage chip.",
    clue: "Pad at the edge of the board",
  },
  {
    id: "cameras",
    name: "Cameras",
    called: "cameras",
    what: "Small modules, each with a lens, a light sensor and, on many, a tiny motor to focus.",
    job: "Turn light into a picture the processor can save.",
    like: "Your eyes.",
    fails: "A scratched lens cover blurs photos. A failed camera module can usually be replaced on its own.",
    home: [-1.03, 0.1, 0.3],
    out: [-1.25, 1.4, 0.45],
    hits: [{ size: [0.3, 0.14, 0.6] }],
    layer: 1,
    needs: ["board"],
    orderNote: "The cameras plug into the logic board, so the logic board goes in first.",
    fits: "This corner spot lines up with the camera window in the back.",
    clue: "Corner, over the camera window",
  },
  {
    id: "board",
    name: "Logic board",
    called: "logic board",
    what: "The phone's main circuit board: small, and packed tight on both sides.",
    job: "Connects every part and carries power and data between them.",
    like: "The roads of a tiny city.",
    fails: "If it fails, the phone won't turn on. It's the hardest repair in a phone.",
    home: [-0.8, 0.055, 0],
    out: [-0.8, 0.7, 0],
    hits: [{ size: [0.9, 0.04, 1.2] }],
    layer: 2,
    needs: [],
    fits: "This is the logic board's spot, at the camera end.",
    clue: "Narrow spot at the camera end",
  },
  {
    id: "battery",
    name: "Battery",
    called: "battery",
    what: "A flat lithium-ion battery that fills most of the inside.",
    job: "Powers everything while you're away from a charger.",
    like: "A fuel tank.",
    fails: "Batteries hold less charge as they age, so an older phone dies sooner. A swollen battery is a safety risk.",
    home: [0.5, 0.08, 0],
    out: [0.55, 0.7, 0],
    hits: [{ size: [1.5, 0.08, 1.2] }],
    layer: 2,
    needs: [],
    fits: "This is the battery bay, the biggest space inside.",
    clue: "The biggest space inside",
  },
  {
    id: "antennas",
    name: "Antennas",
    called: "antennas",
    what: "Thin metal strips at each end of the phone, shaped to pick up radio signals.",
    job: "Connect to cell towers, Wi-Fi, Bluetooth and GPS.",
    like: "Ears listening for many radio stations at once.",
    fails: "Weak or blocked antennas mean dropped calls and slow data, especially far from a tower.",
    home: [0, 0.075, 0],
    out: [0, 0.7, 0],
    hits: [
      { size: [0.14, 0.1, 1.28], at: [-1.4, 0, 0] },
      { size: [0.14, 0.1, 1.28], at: [1.4, 0, 0] },
    ],
    layer: 2,
    needs: [],
    fits: "These thin strips at each end are for the antennas.",
    clue: "Thin strips at both ends",
  },
  {
    id: "back",
    name: "Back and frame",
    called: "back",
    what: "Glass or metal on the back, held in a frame, with a window for the cameras.",
    job: "Protects the inside and, on many phones, lets wireless charging pass through.",
    like: "The case of a watch.",
    fails: "A cracked back can let in dust and water, so get it sealed or replaced.",
    home: [0, 0.025, 0],
    out: [0, 0.025, 0],
    hits: [{ size: [3.0, 0.05, 1.46] }],
    layer: 3,
    needs: [],
    fits: "This is the base the phone is built on.",
    clue: "The base",
    base: true,
  },
];

export const SETS: Record<Device, DeviceSet> = {
  laptop: {
    device: "laptop",
    title: "Inside a laptop",
    noun: "laptop",
    intro: "Every laptop has the same few parts inside: something to think, something to remember, something to keep your files, and power to run it all. Pull it apart and tap any part.",
    layers: ["Lid", "Top", "Cooling", "On the board", "Inside the base", "Base"],
    specLine: [
      { text: "8-core CPU", part: "cpu", means: "The processor has eight cores, so it can work on about eight jobs at the same time." },
      { text: "8 GB RAM", part: "ram", means: "8 gigabytes of memory for whatever you have open, here as two 4 GB sticks. That's enough for schoolwork, office apps and a fair few browser tabs. Open a lot more and it slows down." },
      { text: "256 GB SSD", part: "ssd", means: "256 gigabytes of storage. That's room for tens of thousands of photos, though apps and the system take a share." },
      { text: "14-inch screen", part: "screen", means: "Screens are measured corner to corner, across the glass." },
      { text: "Wi-Fi 6", part: "wifi", means: "The version of Wi-Fi the card speaks. Newer versions handle busy networks better, if your router speaks it too." },
      { text: "60 Wh battery", part: "battery", means: "Watt-hours: how much energy the battery holds. Bigger lasts longer, but how long depends on what you're doing." },
    ],
    parts: LAPTOP_PARTS,
  },
  phone: {
    device: "phone",
    title: "Inside a phone",
    noun: "phone",
    intro: "A phone packs the same jobs as a laptop into a few millimeters: a processor to think, memory to juggle open apps, storage for your photos, and a battery to run it all. Pull it apart and tap any part.",
    layers: ["Front", "On the board", "Inside", "Back"],
    specLine: [
      { text: "6.1-inch screen", part: "screen", means: "Screens are measured corner to corner, across the glass." },
      { text: "6-core chip", part: "soc", means: "Six processor cores, with the graphics processor on the same chip." },
      { text: "8 GB RAM", part: "memory", means: "8 gigabytes of memory, so more apps can stay open without restarting when you switch back." },
      { text: "256 GB storage", part: "storage", means: "256 gigabytes for photos, videos and apps. Video fills it fastest." },
      { text: "48 MP camera", part: "cameras", means: "Megapixels: millions of dots in each photo. More helps when you zoom or crop, but the lens and sensor matter just as much." },
      { text: "5G", part: "antennas", means: "The newest kind of cell network the phone can use. It needs antennas and a modem built for it." },
    ],
    parts: PHONE_PARTS,
  },
};

export function partById(set: DeviceSet, id: string): Part | undefined {
  return set.parts.find((p) => p.id === id);
}

export function partByRole(set: DeviceSet, role: Role): Part | undefined {
  return set.parts.find((p) => p.role === role);
}

/** The parts a member puts back during the challenge (the base stays on the bench). */
export function loose(set: DeviceSet): Part[] {
  return set.parts.filter((p) => !p.base);
}

export type PlaceResult = { ok: true } | { ok: false; reason: string; kind: "slot" | "order" };

/** Can this part go into this slot right now? Slots are named after the part they hold. */
export function tryPlace(set: DeviceSet, partId: string, slotId: string, placed: string[]): PlaceResult {
  const part = partById(set, partId);
  const slot = partById(set, slotId);
  if (!part || !slot) return { ok: false, kind: "slot", reason: "" };
  if (partId !== slotId) {
    return { ok: false, kind: "slot", reason: `The ${part.called} doesn't go there. ${slot.fits}` };
  }
  const missing = part.needs.filter((n) => !placed.includes(n));
  if (missing.length) {
    return { ok: false, kind: "order", reason: `Right spot, but not yet. ${part.orderNote ?? ""}`.trim() };
  }
  return { ok: true };
}

/** Rebuild order hint: the parts that could go in now. */
export function readyToPlace(set: DeviceSet, placed: string[]): Part[] {
  return loose(set).filter((p) => !placed.includes(p.id) && p.needs.every((n) => placed.includes(n)));
}

/** A small seeded random sequence (mulberry32), so a round's puzzle is the same on every render. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface RebuildRound {
  /** Parts already in when the clock starts: the base, plus one part left in this round. */
  start: string[];
  /** The part left in this round (its slot is already filled). */
  leftIn: string;
  /** The loose parts, in the order they lie on the bench this round. */
  bench: string[];
}

/**
 * Round `round` of the rebuild: which part is left in, and the order the rest
 * lie on the bench. The part left in is one that sits straight on the base
 * (nothing has to go in before it), never the motherboard, so the rebuild
 * still starts from the bottom.
 */
export function rebuildRound(set: DeviceSet, round: number): RebuildRound {
  const rand = seeded(1013 + round * 7919 + (set.device === "phone" ? 31 : 0));
  const bases = set.parts.filter((p) => p.base).map((p) => p.id);
  const pool = loose(set).filter((p) => p.needs.length === 0 && p.id !== "board");
  const leftIn = pool[Math.floor(rand() * pool.length)]?.id ?? "";
  const bench = loose(set)
    .filter((p) => p.id !== leftIn)
    .map((p) => p.id);
  // Fisher-Yates, from the round's own sequence.
  for (let i = bench.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [bench[i], bench[j]] = [bench[j], bench[i]];
  }
  return { start: leftIn ? [...bases, leftIn] : bases, leftIn, bench };
}
