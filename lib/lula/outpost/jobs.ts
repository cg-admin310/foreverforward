// The internship: ten repair jobs. Each one is a short briefing, three
// questions that clear you for the job, and the repair itself, step by step in
// the order a real tech would do it. A few minutes each, not a few hours.

import type { BucketId } from "@/lib/lula/buckets";

export type JobId = "solar" | "cable" | "printer" | "aqua" | "server" | "ev" | "dish" | "arm" | "panel" | "drone";
type V3 = [number, number, number];

export interface Prop {
  id: string;
  shape: "box" | "cyl" | "sphere" | "torus" | "cone" | "bowl";
  at: V3;
  /** box: w, h, d. cyl and cone: radius, height, (cone tip). sphere: radius. bowl: radius, depth. torus: radius, tube. */
  size: number[];
  color: string;
  rot?: V3;
  glow?: boolean;
  /** What it is, when you tap it. No name: it's scenery and can't be tapped. */
  name?: string;
  hidden?: boolean;
  /** Moves with this other prop. */
  parent?: string;
  text?: string;
  ink?: string;
}
export interface Fx {
  id: string;
  move?: V3;
  turn?: V3;
  color?: string;
  glow?: boolean;
  show?: boolean;
  spin?: number;
}
export interface Option {
  name: string;
  note: string;
  ok?: boolean;
  why: string;
}
export type Step = { say: string; tip: string; fx?: Fx[] } & (
  | { do: "tap"; on: string }
  | { do: "hold"; on: string; secs: number }
  | { do: "pick"; options: Option[] }
  | { do: "read"; ask: string; meter?: string; options: Option[] }
  | { do: "cable"; links: { from: string; to: string; name: string; color: string }[] }
  | { do: "order"; items: { id: string; name: string; color: string; stripe?: boolean }[] }
  | { do: "dial"; on: string; unit: string; min: number; max: number; from: number; goal: [number, number]; step: number; axis?: 0 | 1 | 2; per?: number; good: string }
  | { do: "start"; lines: string[]; stuck?: { on: string; say: string; tip: string } }
);
export interface Bench {
  title: string;
  props: Prop[];
  steps: Step[];
  cam?: { at: V3; look: V3 };
}
export interface Job {
  id: JobId;
  name: string;
  call: string;
  /** Jobs you've finished before this one opens. */
  needs: number;
  bucket: BucketId;
  points: number;
  rogue: "scrapper" | "buzzer" | "glitch";
  waves: number;
  learn: { t: string; d: string }[];
  quiz: { q: string; options: string[]; right: number; why: string }[];
  /** What it takes to do this for real. */
  real: string;
  who: string;
  thanks: string;
  make: (r: () => number) => Bench;
}

const box = (id: string, at: V3, size: V3, color: string, more: Partial<Prop> = {}): Prop => ({ id, shape: "box", at, size, color, ...more });
const cyl = (id: string, at: V3, r: number, h: number, color: string, more: Partial<Prop> = {}): Prop => ({ id, shape: "cyl", at, size: [r, h], color, ...more });
const TABLE = [box("table", [0, -0.15, 0], [9, 0.3, 4.6], "#33446F"), box("table-edge", [0, -0.02, 2.32], [9, 0.1, 0.08], "#FFC93C", { glow: true })];

/* ---------------------------------------------------------------- server */
function server(r: () => number): Bench {
  const kind = Math.floor(r() * 3);
  const stuck = r() < 0.5;
  const bad = Math.floor(r() * 4);
  const slots = ["A1", "A2", "B1", "B2"];
  const props: Prop[] = [
    ...TABLE,
    box("chassis", [0, 0.35, 0], [5.6, 0.7, 3.2], "#1C2643", { name: "The server" }),
    box("board", [0, 0.72, 0], [5.2, 0.06, 2.9], "#17614A"),
    ...[-1.5, 1.5].map((x, i) => box(`cpu${i}`, [x, 0.95, -0.7], [0.9, 0.42, 0.9], "#B9C4DD", { name: "Processor and its heat sink" })),
    ...slots.map((s, i) => box(`ram${i}`, [-0.66 + i * 0.44, 1.03, -0.4], [0.1, 0.55, 1.7], kind === 0 && i === bad ? "#8A3A2E" : "#2FA36F", { name: `Memory stick ${s}` })),
    ...[0, 1, 2, 3].map((i) => box(`fan${i}`, [-1.95 + i * 1.3, 0.98, 0.72], [0.9, 0.5, 0.3], "#30406B", { name: "Cooling fan" })),
    ...[0, 1, 2, 3].map((i) => box(`drive${i}`, [-2 + i * 1.1, 0.36, 1.66], [0.98, 0.5, 0.2], "#3B4C7C", { name: `Drive ${i + 1}` })),
    ...[0, 1, 2, 3].map((i) => ({ id: `led${i}`, shape: "sphere" as const, at: [0.36, 0.1, 0.12] as V3, size: [0.05], color: kind === 1 && i === bad ? "#FF9A2E" : "#45F0A0", glow: true, parent: `drive${i}` })),
    box("lid", [0, 1.34, 0], [5.6, 0.08, 3.2], "#46588C", { name: "Lid" }),
    { id: "status", shape: "sphere", at: [2.35, 0.5, 1.64], size: [0.09], color: "#FF9A2E", glow: true, name: "Status light" },
    cyl("power", [2.35, 0.22, 1.64], 0.12, 0.08, "#E8EEFB", { rot: [Math.PI / 2, 0, 0], name: "Power button" }),
    box("port-power", [2.95, 0.4, -1], [0.12, 0.34, 0.5], "#0A1533", { name: "Power inlet" }),
    box("port-net", [2.95, 0.4, 0.1], [0.12, 0.3, 0.36], "#0A1533", { name: "Network port" }),
    box("plug-power", [3.35, 0.4, -1], [0.6, 0.26, 0.4], "#11141F", { name: "Power cord" }),
    box("plug-net", [3.3, 0.4, 0.1], [0.5, 0.2, 0.26], "#6F9BFF", { name: "Network cable" }),
  ];
  const off: Fx[] = [{ id: "status", color: "#33446F", glow: false }];
  const boot = (extra: string[]): Step => ({
    do: "start",
    say: "Watch it start.",
    tip: "Most servers are set to turn on by themselves when power comes back. Not all of them do.",
    lines: ["Power is on", ...extra, "Starting the operating system", "Lights up across the Data Hall"],
    stuck: stuck ? { on: "power", say: "It's getting power, but it isn't starting. Turn it on yourself.", tip: "The power button is on the front, at the right." } : undefined,
    fx: [{ id: "status", color: "#45F0A0", glow: true }, ...[0, 1, 2, 3].flatMap((i): Fx[] => [{ id: `fan${i}`, color: "#6F9BFF" }, { id: `led${i}`, color: "#45F0A0", glow: true }])],
  });
  const plugIn: Step = {
    do: "cable",
    say: "Connect the network, then power last.",
    tip: "Power goes in last, so nothing turns on while your hands are still in there.",
    links: [{ from: "plug-net", to: "port-net", name: "Network cable", color: "#6F9BFF" }, { from: "plug-power", to: "port-power", name: "Power cord", color: "#11141F" }],
  };
  const unplug: Step[] = [
    { do: "tap", on: "plug-power", say: "Unplug the power cord.", tip: "Never open a computer that still has power.", fx: [{ id: "plug-power", move: [0.9, 0, 0] }, ...off] },
    { do: "tap", on: "plug-net", say: "Unplug the network cable.", tip: "It's the blue one.", fx: [{ id: "plug-net", move: [0.9, 0, 0] }] },
  ];
  if (kind === 0)
    return {
      title: "Bad memory",
      props,
      steps: [
        { do: "read", say: "Read the error first.", tip: "The screen names the exact slot. Believe it before you start guessing.", ask: "What's broken?", meter: `Memory error in slot ${slots[bad]}`, options: [{ name: `The memory stick in ${slots[bad]}`, note: "", ok: true, why: "The server told you which slot. That saves you testing all four." }, { name: "The whole server", note: "", why: "One bad part doesn't mean everything is bad. Read it again." }, { name: "The network cable", note: "", why: "A cable problem shows up as a lost connection, not a memory error." }] },
        ...unplug,
        { do: "tap", on: "lid", say: "Open the lid.", tip: "It's the big flat panel on top.", fx: [{ id: "lid", move: [0, 1.1, -2.9], turn: [-1.2, 0, 0] }] },
        { do: "tap", on: `ram${bad}`, say: `Pull the memory stick in ${slots[bad]}.`, tip: "Slots go A1, A2, B1, B2, left to right.", fx: [{ id: `ram${bad}`, move: [0, 2.6, 1.6], show: false }] },
        { do: "pick", say: "Pick the replacement.", tip: "Memory has to match the type the server uses, or it won't even fit the slot.", options: [{ name: "DDR5 server memory, 32 GB", note: "Same type, size and speed as the others", ok: true, why: "It matches. That's what you want." }, { name: "DDR4 server memory, 32 GB", note: "One generation older", why: "The notch is in a different place. DDR4 won't fit a DDR5 slot." }, { name: "Laptop memory, 32 GB", note: "Short stick", why: "Laptop sticks are about half as long. It won't reach both ends." }], fx: [{ id: `ram${bad}`, move: [0, 0, 0], show: true, color: "#49E39A" }] },
        { do: "hold", on: `ram${bad}`, secs: 1.4, say: "Press it down until both clips snap.", tip: "Push evenly on both ends. A half-seated stick is the most common mistake." },
        { do: "tap", on: "lid", say: "Close the lid.", tip: "The lid steers air over the hot parts, so it matters.", fx: [{ id: "lid", move: [0, 0, 0], turn: [0, 0, 0] }] },
        plugIn,
        boot(["Counting memory: all 4 sticks found"]),
      ],
    };
  if (kind === 1)
    return {
      title: "Failed drive",
      props: props.map((p) => (p.id === "plug-net" ? { ...p, at: [4.2, 0.4, 0.1] } : p)),
      steps: [
        { do: "read", say: "Check the drive lights.", tip: "Three are green. One isn't.", ask: "What does the amber light mean?", meter: `Drive ${bad + 1}: failed`, options: [{ name: `Drive ${bad + 1} died`, note: "", ok: true, why: "Right. The other three keep a spare copy of its data, so nothing is lost yet." }, { name: "The drive is just busy", note: "", why: "Busy drives blink green. Amber that stays on means trouble." }, { name: "The server is off", note: "", why: "Then every light would be dark." }] },
        { do: "tap", on: `drive${bad}`, say: `Pull drive ${bad + 1}. Leave the power on.`, tip: "These drives are made to be swapped while the server runs. It's called hot-swap.", fx: [{ id: `drive${bad}`, move: [0, 0, 1.6], show: false }] },
        { do: "pick", say: "Pick the replacement.", tip: "It has to be the same type, and at least as big.", options: [{ name: "2.5 inch SSD, 960 GB", note: "Same type and size as the others", ok: true, why: "Matches the set." }, { name: "2.5 inch SSD, 480 GB", note: "Half the space", why: "Too small. It can't hold a full copy of its share." }, { name: "3.5 inch hard drive, 4 TB", note: "Bigger and heavier", why: "Plenty of space, but it doesn't fit the bay, and it's a different kind of drive." }], fx: [{ id: `drive${bad}`, move: [0, 0, 0.5], show: true, color: "#6F9BFF" }] },
        { do: "hold", on: `drive${bad}`, secs: 1.2, say: "Slide it in until it latches.", tip: "Firm and straight. You'll feel it click.", fx: [{ id: `drive${bad}`, move: [0, 0, 0] }] },
        { do: "cable", say: "The dust storm knocked the network cable loose. Plug it back in.", tip: "Blue cable, right side.", links: [{ from: "plug-net", to: "port-net", name: "Network cable", color: "#6F9BFF" }] },
        { do: "tap", on: "power", say: "Restart it to finish.", tip: "The power button is on the front, at the right." },
        { ...boot(["Copying data onto the new drive"]), stuck: undefined } as Step,
      ],
    };
  return {
    title: "Dead server",
    props,
    steps: [
      { do: "read", say: "Find out how bad it is.", tip: "The power is good and the cables are good, but the main board won't answer.", ask: "What do you do?", meter: "Main board: no answer. Power: good. Cables: good.", options: [{ name: "Swap the whole server", note: "", ok: true, why: "When the main board dies, a spare server gets everybody working again fastest. You fix the old one on the bench later." }, { name: "Turn it off and on all day", note: "", why: "Trying once makes sense. Trying all day keeps the school offline." }, { name: "Buy more memory", note: "", why: "The error doesn't mention memory." }] },
      ...unplug,
      { do: "tap", on: "chassis", say: "Slide the dead server out.", tip: "In real life this takes two people. Your drone has the other end.", fx: [{ id: "chassis", move: [0, 0, 6], show: false }, ...["board", "cpu0", "cpu1", "lid", "status", "power", ...[0, 1, 2, 3].flatMap((i) => [`ram${i}`, `fan${i}`, `drive${i}`])].map((id): Fx => ({ id, move: [0, 0, 6], show: false }))] },
      { do: "pick", say: "Pick the spare.", tip: "It has to fit the same rack space and do the same job.", options: [{ name: "Same model, tested last week", note: "2 rack units, label says TESTED", ok: true, why: "Same size, and somebody already proved it works." }, { name: "A gaming PC", note: "Tower case", why: "Fast, but it won't fit a rack, and it has no backup power supply." }, { name: "Same model, no label", note: "From the pile by the door", why: "Nobody knows if it works. Don't swap one mystery for another." }], fx: [{ id: "chassis", move: [0, 0, 0], show: true, color: "#26345F" }, ...["board", "cpu0", "cpu1", "lid", "status", "power", ...[0, 1, 2, 3].flatMap((i) => [`ram${i}`, `fan${i}`, `drive${i}`])].map((id): Fx => ({ id, move: [0, 0, 0], show: true }))] },
      { do: "hold", on: "chassis", secs: 1.5, say: "Push it in until the rails lock.", tip: "Rails hold the weight so the cables don't have to." },
      plugIn,
      boot(["Checking hardware: all good", "Loading the backup from last night"]),
    ],
  };
}

/* ----------------------------------------------------------------- solar */
function solar(r: () => number): Bench {
  const bad = Math.floor(r() * 4);
  return {
    title: "Battery bank",
    props: [
      ...TABLE,
      box("cabinet", [0, 1.9, -0.9], [5.2, 3.8, 1], "#E8EEFB"),
      box("inside", [0, 1.9, -0.36], [4.7, 3.4, 0.1], "#24345F"),
      ...[0, 1, 2, 3].map((i) => box(`mod${i}`, [-0.65, 3.1 - i * 0.78, 0], [3, 0.62, 0.9], "#3E7BFA", { name: `Battery module ${i + 1}` })),
      ...[0, 1, 2, 3].map((i): Prop => ({ id: `lamp${i}`, shape: "sphere", at: [1.25, 0, 0.47], size: [0.08], color: i === bad ? "#FF4B3A" : "#45F0A0", glow: true, parent: `mod${i}` })),
      box("switch", [1.75, 2.9, 0.05], [0.8, 0.9, 0.3], "#FF6B4A", { name: "Main disconnect" }),
      box("handle", [0, 0.2, 0.25], [0.2, 0.5, 0.2], "#FFFFFF", { parent: "switch" }),
      box("bus-neg", [1.45, 1.5, 0.05], [0.32, 1.1, 0.2], "#1B2238", { name: "Negative bar", text: "−" }),
      box("bus-pos", [2.05, 1.5, 0.05], [0.32, 1.1, 0.2], "#C93A2B", { name: "Positive bar", text: "+" }),
      box("lead-neg", [1.4, 0.24, 1.4], [0.7, 0.16, 0.2], "#1B2238", { name: "Black lead", hidden: true }),
      box("lead-pos", [2.4, 0.24, 1.4], [0.7, 0.16, 0.2], "#C93A2B", { name: "Red lead", hidden: true }),
    ],
    steps: [
      { do: "tap", on: "switch", say: "Turn the main disconnect off.", tip: "It's the coral box at the top right. Batteries can't be turned off, only disconnected.", fx: [{ id: "handle", move: [0, -0.4, 0] }] },
      { do: "read", say: "Meter each module.", tip: "A healthy one here reads about 51 volts.", ask: "Which one is bad?", meter: [0, 1, 2, 3].map((i) => `Module ${i + 1}: ${i === bad ? "38.2" : (51.1 + ((i * 7) % 3) / 10).toFixed(1)} V`).join("   "), options: [0, 1, 2, 3].map((i) => ({ name: `Module ${i + 1}`, note: "", ok: i === bad, why: i === bad ? "13 volts low. That's the one dragging the whole bank down." : "That one reads around 51 volts, which is healthy." })) },
      { do: "tap", on: `mod${bad}`, say: `Slide module ${bad + 1} out.`, tip: "Count from the top.", fx: [{ id: `mod${bad}`, move: [0, 0, 4], show: false }] },
      { do: "pick", say: "Pick the new module.", tip: "Same chemistry and same voltage, always.", options: [{ name: "51.2 V lithium iron phosphate", note: "Same as the other three", ok: true, why: "Same chemistry, same voltage. They'll charge together." }, { name: "12 V lead-acid", note: "Car battery", why: "Wrong voltage and wrong chemistry. Mixing them is dangerous." }, { name: "51.2 V, unknown maker", note: "No label on the chemistry", why: "If you don't know what's inside, it doesn't go in the rack." }], fx: [{ id: `mod${bad}`, move: [0, 0, 0], show: true }, { id: `lamp${bad}`, color: "#33446F", glow: false }, { id: "lead-neg", show: true }, { id: "lead-pos", show: true }] },
      { do: "cable", say: "Connect red to positive and black to negative.", tip: "Swap them and you get sparks and a dead bank. Check twice.", links: [{ from: "lead-pos", to: "bus-pos", name: "Red lead", color: "#C93A2B" }, { from: "lead-neg", to: "bus-neg", name: "Black lead", color: "#1B2238" }] },
      { do: "hold", on: "bus-pos", secs: 1.5, say: "Tighten the connections.", tip: "Loose connections get hot. Techs use a torque wrench that clicks at the right tightness." },
      { do: "tap", on: "switch", say: "Turn the main disconnect back on.", tip: "Hands clear first.", fx: [{ id: "handle", move: [0, 0, 0] }] },
      { do: "start", say: "Let the bank check itself.", tip: "The battery's own computer balances the modules.", lines: ["All 4 modules answering", "Balancing: 51.2 V each", "Sunfield is storing power again"], fx: [{ id: `lamp${bad}`, color: "#45F0A0", glow: true }] },
    ],
  };
}

/* ----------------------------------------------------------------- cable */
const WIRES = [["White-orange", "#FF9A3C", 1], ["Orange", "#FF7A00", 0], ["White-green", "#45C26B", 1], ["Blue", "#2F6BFF", 0], ["White-blue", "#7DA5FF", 1], ["Green", "#12924A", 0], ["White-brown", "#B98A5E", 1], ["Brown", "#7A4B22", 0]] as const;
function cable(): Bench {
  return {
    title: "New cable run",
    props: [
      ...TABLE,
      box("wall", [0, 2.1, -1.6], [8.6, 4.2, 0.2], "#C4CEE8"),
      box("rack", [-3.5, 1.2, -1.1], [1, 2.4, 0.8], "#1C2643", { name: "Network rack", text: "RACK" }),
      box("tray", [-1.7, 3.6, -1.2], [2.2, 0.14, 0.5], "#8B97B8", { name: "Cable tray" }),
      box("hook", [0.9, 3.6, -1.25], [0.3, 0.4, 0.4], "#FFC93C", { name: "Ceiling hook" }),
      box("drop", [2.6, 2.6, -1.42], [0.36, 1.5, 0.16], "#EEF2FC", { name: "Opening in the wall" }),
      box("jack", [2.6, 1, -1.4], [0.7, 0.7, 0.16], "#FFFFFF", { name: "Room 12 wall jack" }),
      box("jack-hole", [0, 0, 0.09], [0.26, 0.22, 0.04], "#0A1533", { parent: "jack" }),
      cyl("spool", [-1.4, 0.6, 0.7], 0.6, 0.9, "#6F9BFF", { rot: [0, 0, Math.PI / 2], name: "Cable spool", hidden: true }),
      box("end", [1.1, 0.3, 1.1], [1.1, 0.4, 0.8], "#DDE8FF", { name: "Cable end", hidden: true }),
      box("tester", [3.4, 0.3, 1], [0.8, 0.5, 1.2], "#FFC93C", { name: "Cable tester" }),
      { id: "tester-led", shape: "sphere", at: [0, 0.3, 0.2], size: [0.1], color: "#5A4300", glow: false, parent: "tester" },
    ],
    steps: [
      { do: "pick", say: "Room 12 needs a wire. Pick the cable.", tip: "It has to carry fast internet, and be safe to run through a ceiling.", options: [{ name: "Cat6, rated for ceilings", note: "8 wires, 4 twisted pairs", ok: true, why: "Fast enough, and its jacket won't feed a fire where air moves." }, { name: "Phone wire", note: "4 thin wires", why: "Only half the wires, and not twisted for speed." }, { name: "HDMI", note: "For screens", why: "HDMI carries picture and sound to a screen, over short runs." }], fx: [{ id: "spool", show: true }] },
      { do: "order", say: "Plan the path, starting at the rack.", tip: "Up from the rack, along the tray, over the hook, down the wall, out the jack.", items: [{ id: "rack", name: "Rack", color: "#6F9BFF" }, { id: "tray", name: "Tray", color: "#6F9BFF" }, { id: "hook", name: "Hook", color: "#6F9BFF" }, { id: "drop", name: "Wall opening", color: "#6F9BFF" }, { id: "jack", name: "Wall jack", color: "#6F9BFF" }] },
      { do: "dial", on: "spool", say: "Pull it through without stretching it.", tip: "Pull harder than 25 pounds and you can ruin the twists inside.", unit: "pounds", min: 0, max: 50, from: 0, goal: [12, 24], step: 1, axis: 0, per: 0.2, good: "Steady. The cable's through.", fx: [{ id: "end", show: true }] },
      { do: "order", say: "Put the wires in order for the plug.", tip: "This order is called T568B. White-orange, orange, white-green, blue, white-blue, green, white-brown, brown.", items: WIRES.map(([name, color, stripe], i) => ({ id: `w${i}`, name, color, stripe: !!stripe })) },
      { do: "hold", on: "end", secs: 1.3, say: "Crimp the plug.", tip: "One hard squeeze pushes eight gold pins into eight wires." },
      { do: "cable", say: "Plug it in at the wall, then test it.", tip: "Never trust a cable you haven't tested.", links: [{ from: "end", to: "jack", name: "New cable", color: "#6F9BFF" }] },
      { do: "start", say: "Run the tester.", tip: "It checks each wire, one at a time.", lines: ["Wires 1 to 4: good", "Wires 5 to 8: good", "Room 12 is online"], fx: [{ id: "tester-led", color: "#45F0A0", glow: true }] },
    ],
  };
}

/* ------------------------------------------------------------------ dish */
function dish(r: () => number): Bench {
  const az = 118 + Math.floor(r() * 80);
  const el = 32 + Math.floor(r() * 28);
  return {
    title: "Satellite dish",
    props: [
      ...TABLE,
      cyl("mast", [0, 0.8, 0], 0.22, 1.6, "#8B97B8", { name: "Mast" }),
      cyl("head", [0, 1.75, 0], 0.36, 0.4, "#33446F", { name: "Mount" }),
      { id: "dish", shape: "bowl", at: [0, 0.75, 0], size: [1.5, 0.55], color: "#F3F6FF", rot: [Math.PI / 2, 0, 0], parent: "head", name: "Dish" },
      cyl("arm", [0, 0.45, 0], 0.05, 1.9, "#8B97B8", { parent: "dish" }),
      cyl("lnb", [0, 1.45, 0], 0.18, 0.4, "#FFC93C", { parent: "dish", name: "Receiver" }),
      box("motor", [1.7, 0.4, 0.9], [0.9, 0.8, 0.8], "#24345F", { name: "Motor switch" }),
      { id: "motor-led", shape: "sphere", at: [0, 0.46, 0], size: [0.09], color: "#FF9A2E", glow: true, parent: "motor" },
      box("modem", [-2.6, 0.35, 1], [1.5, 0.7, 1], "#1C2643", { name: "Modem", text: "MODEM" }),
      box("coax", [-1.2, 0.18, 1.7], [0.7, 0.18, 0.2], "#11141F", { name: "Cable from the dish" }),
      { id: "link", shape: "sphere", at: [0.5, 0.42, 0.2], size: [0.09], color: "#FF4B3A", glow: true, parent: "modem" },
    ],
    steps: [
      { do: "tap", on: "motor", say: "Turn the motor off before you touch the dish.", tip: "A dish can swing while you're standing next to it.", fx: [{ id: "motor-led", color: "#33446F", glow: false }] },
      { do: "hold", on: "lnb", secs: 1.6, say: "Brush the dust off the receiver.", tip: "It's the gold part out front. The dish bounces the whole signal onto it." },
      { do: "dial", on: "head", say: "Turn the dish to face the satellite.", tip: "The angle around, like a compass, is called azimuth. Watch the signal climb.", unit: "° around", min: 60, max: 260, from: 90, goal: [az - 3, az + 3], step: 1, axis: 1, per: -0.0174, good: `Locked at ${az} degrees.` },
      { do: "dial", on: "dish", say: "Now tilt it up.", tip: "The angle up from the ground is called elevation.", unit: "° up", min: 5, max: 85, from: 10, goal: [el - 2, el + 2], step: 1, axis: 0, per: -0.01745, good: "There it is. Strong signal." },
      { do: "hold", on: "head", secs: 1.5, say: "Tighten the mount so the wind can't move it.", tip: "Off by one degree here means missing the satellite by hundreds of miles up there." },
      { do: "cable", say: "Connect the cable to the modem.", tip: "Hand-tight, then a quarter turn.", links: [{ from: "coax", to: "modem", name: "Cable", color: "#11141F" }] },
      { do: "start", say: "Listen for the link.", tip: "The signal goes up, comes back, and both ends have to agree.", lines: ["Signal found", "Both ends agree", "Messages from Earth are coming through"], fx: [{ id: "link", color: "#45F0A0", glow: true }, { id: "motor-led", color: "#45F0A0", glow: true }] },
    ],
  };
}

/* ------------------------------------------------------------------- arm */
function arm(r: () => number): Bench {
  const g = [30 + Math.floor(r() * 40), 25 + Math.floor(r() * 25), 50 + Math.floor(r() * 30)];
  return {
    title: "Six-axis robot arm",
    cam: { at: [0, 3, 8.6], look: [0, 2, 0] },
    props: [
      ...TABLE,
      cyl("base", [0, 0.25, 0], 0.8, 0.5, "#33446F", { name: "Base" }),
      cyl("j1", [0, 0.8, 0], 0.55, 0.6, "#FF8FC0", { name: "Joint 1, turns the base" }),
      cyl("j2", [0, 0.45, 0], 0.36, 0.95, "#F3F6FF", { rot: [Math.PI / 2, 0, 0], parent: "j1", name: "Joint 2, the shoulder" }),
      box("upper", [0, 0, -0.85], [0.42, 0.5, 1.7], "#FF8FC0", { parent: "j2", name: "Upper arm" }),
      cyl("j3", [0, 0, -1.75], 0.32, 0.8, "#F3F6FF", { parent: "j2", name: "Joint 3, the elbow" }),
      box("fore", [0, 0, -0.75], [0.36, 0.42, 1.4], "#FF8FC0", { parent: "j3", name: "Forearm" }),
      cyl("j4", [0, 0, -1.5], 0.26, 0.5, "#FF4B3A", { parent: "j3", rot: [Math.PI / 2, 0, 0], name: "Joint 4, rolls the wrist" }),
      cyl("j5", [0, 0, -1.9], 0.22, 0.5, "#F3F6FF", { parent: "j3", name: "Joint 5, bends the wrist" }),
      box("grip", [0, 0, -2.25], [0.6, 0.2, 0.3], "#FFC93C", { parent: "j3", name: "Joint 6, spins the gripper" }),
      box("cover", [2.6, 0.4, 0.8], [1.5, 0.8, 1.2], "#24345F", { name: "Control box" }),
      cyl("estop", [2.6, 0.95, 0.8], 0.3, 0.3, "#FF3B2E", { name: "Emergency stop" }),
      box("p-motor", [2.2, 0.35, 1.44], [0.4, 0.3, 0.1], "#0A1533", { name: "Motor power port" }),
      box("p-enc", [2.95, 0.35, 1.44], [0.4, 0.3, 0.1], "#0A1533", { name: "Position sensor port" }),
      box("c-motor", [-2.2, 0.15, 1.6], [0.7, 0.18, 0.24], "#FF9A2E", { name: "Orange motor cable", hidden: true }),
      box("c-enc", [-3.2, 0.15, 1.6], [0.7, 0.18, 0.24], "#19C3A6", { name: "Teal sensor cable", hidden: true }),
    ],
    steps: [
      { do: "tap", on: "estop", say: "Hit the emergency stop.", tip: "Big red button. Nobody gets within reach of a robot that could move.", fx: [{ id: "estop", move: [0, -0.12, 0] }] },
      { do: "read", say: "Ask the arm where it hurts.", tip: "Each joint has a motor to move it and a sensor to know where it is.", ask: "Which part do you replace?", meter: "Joint 4: motor moves, position unknown", options: [{ name: "The motor and sensor unit in joint 4", note: "", ok: true, why: "The motor runs but can't tell where it is. In this arm they come as one unit." }, { name: "All six joints", note: "", why: "Five of them are fine." }, { name: "The gripper", note: "", why: "The gripper is past joint 6. The error is at joint 4." }] },
      { do: "tap", on: "j4", say: "Pull the unit from joint 4.", tip: "It's the red one, just before the wrist.", fx: [{ id: "j4", move: [0, 1.6, 0], show: false }] },
      { do: "pick", say: "Pick the new unit.", tip: "Match the size and make sure it has a position sensor.", options: [{ name: "Servo with a position sensor", note: "Same frame size", ok: true, why: "A servo knows its own angle. That's how the arm repeats the same move all day." }, { name: "Plain motor", note: "Spins fast, no sensor", why: "It would spin, but the arm would never know where its wrist was." }, { name: "Bigger servo", note: "Two sizes up", why: "Too heavy. Everything behind it would have to lift that weight." }], fx: [{ id: "j4", move: [0, 0, 0], show: true, color: "#C9F23C" }, { id: "c-motor", show: true }, { id: "c-enc", show: true }] },
      { do: "cable", say: "Connect power and the sensor.", tip: "Orange carries power. Teal carries position.", links: [{ from: "c-motor", to: "p-motor", name: "Orange motor cable", color: "#FF9A2E" }, { from: "c-enc", to: "p-enc", name: "Teal sensor cable", color: "#19C3A6" }] },
      { do: "tap", on: "estop", say: "Release the stop.", tip: "Twist to release. Check that everyone is clear first.", fx: [{ id: "estop", move: [0, 0, 0] }] },
      { do: "dial", on: "j1", say: `Teach it the spot. Turn the base to ${g[0]}°.`, tip: "You're giving the arm new points to remember.", unit: "°", min: -90, max: 90, from: 0, goal: [g[0] - 2, g[0] + 2], step: 1, axis: 1, per: 0.0174, good: "Base is set." },
      { do: "dial", on: "j2", say: `Lower the shoulder to ${g[1]}°.`, tip: "Small moves at the shoulder are big moves at the hand.", unit: "°", min: 0, max: 80, from: 0, goal: [g[1] - 2, g[1] + 2], step: 1, axis: 0, per: 0.0174, good: "Shoulder is set." },
      { do: "dial", on: "j3", say: `Bend the elbow to ${g[2]}°.`, tip: "Base, shoulder and elbow pick the place. The three wrist joints pick the angle.", unit: "°", min: 0, max: 110, from: 0, goal: [g[2] - 2, g[2] + 2], step: 1, axis: 0, per: 0.0174, good: "That's the spot." },
      { do: "start", say: "Run it slow the first time.", tip: "Real techs test at low speed with a hand near the stop button.", lines: ["Moving at 10% speed", "Six joints, six good positions", "The line is building again"] },
    ],
  };
}

/* ------------------------------------------------------------------ aqua */
function aqua(): Bench {
  return {
    title: "Fish and greens loop",
    props: [
      ...TABLE,
      box("tank", [-2.6, 0.9, -0.2], [2.4, 1.8, 2], "#3E9BD6", { name: "Fish tank" }),
      ...[[-3.1, 0.9, 0.86], [-2.2, 1.3, 0.86], [-2.7, 0.5, 0.86]].map(([x, y, z], i): Prop => ({ id: `fish${i}`, shape: "cone", at: [x, y, z], size: [0.13, 0.42], color: ["#FFC93C", "#FF8A5C", "#FFFFFF"][i], rot: [0, 0, i % 2 ? 1.57 : -1.57] })),
      cyl("filter", [0, 0.8, 0], 0.55, 1.6, "#24345F", { name: "Filter" }),
      cyl("cap", [0, 1.7, 0], 0.6, 0.2, "#FFC93C", { name: "Filter cap" }),
      cyl("pad", [0, 0.8, 0], 0.4, 1.2, "#6B5A3A", { name: "Filter pad", hidden: true }),
      box("bed", [2.7, 1.5, -0.2], [2.6, 0.5, 2], "#8A5F43", { name: "Grow bed" }),
      box("legs", [2.7, 0.6, -0.2], [2.2, 1.2, 1.6], "#33446F"),
      ...Array.from({ length: 8 }, (_, i): Prop => ({ id: `leaf${i}`, shape: "sphere", at: [1.8 + (i % 4) * 0.6, 1.95, -0.7 + Math.floor(i / 4) * 0.9], size: [0.26], color: "#9BAF5A" })),
      box("pump", [-0.9, 0.3, 1.5], [0.8, 0.6, 0.6], "#FF6B4A", { name: "Pump switch" }),
      cyl("hose", [0.7, 0.2, 1.8], 0.12, 0.9, "#BFE8FF", { rot: [0, 0, 1.57], name: "Loose hose" }),
      box("inlet", [1.4, 1.4, 0.85], [0.3, 0.3, 0.2], "#0A1533", { name: "Grow bed inlet" }),
    ],
    steps: [
      { do: "read", say: "The greens are turning yellow. Test the water.", tip: "Fish and plants both do well when pH is between about 6.8 and 7.", ask: "What's going on?", meter: "pH 6.1   Flow: very low", options: [{ name: "The filter is clogged and the water is too acidic", note: "", ok: true, why: "Two clues, two problems. Low flow means a clog, and 6.1 is on the acid side." }, { name: "The fish are hungry", note: "", why: "Food doesn't explain the slow flow." }, { name: "Too much sun", note: "", why: "Sun doesn't change pH that way, and it can't slow a pump." }] },
      { do: "tap", on: "pump", say: "Turn the pump off.", tip: "Open a filter with the pump running and you'll wear the water.", fx: [{ id: "pump", color: "#7A3A2E" }] },
      { do: "tap", on: "cap", say: "Open the filter.", tip: "Gold cap, in the middle.", fx: [{ id: "cap", move: [0, 1.4, 0] }, { id: "pad", show: true, move: [0, 1.1, 0] }] },
      { do: "pick", say: "Rinse the filter pad. With what?", tip: "Friendly bacteria live in that pad. They turn fish waste into plant food.", options: [{ name: "Water from the fish tank", note: "", ok: true, why: "It clears the gunk and keeps the good bacteria alive." }, { name: "Tap water", note: "", why: "Most tap water has chlorine in it to kill germs. It kills the good bacteria too." }, { name: "Soap and hot water", note: "", why: "Soap would kill the bacteria and hurt the fish." }], fx: [{ id: "pad", color: "#E9DFC4" }] },
      { do: "tap", on: "cap", say: "Close it back up.", tip: "Pad in, cap on.", fx: [{ id: "cap", move: [0, 0, 0] }, { id: "pad", move: [0, 0, 0], show: false }] },
      { do: "cable", say: "Reconnect the hose to the grow bed.", tip: "Water goes from the fish, through the filter, to the plants, and back.", links: [{ from: "hose", to: "inlet", name: "Hose", color: "#BFE8FF" }] },
      { do: "dial", on: "tank", say: "Raise the pH, a little at a time.", tip: "Stop between 6.8 and 7. Fast changes stress the fish.", unit: "pH", min: 5.8, max: 8, from: 6.1, goal: [6.8, 7], step: 0.1, good: "Everybody's comfortable." },
      { do: "tap", on: "pump", say: "Turn the pump on.", tip: "Coral box in front.", fx: [{ id: "pump", color: "#19C3A6" }] },
      { do: "start", say: "Watch the water move.", tip: "Fish feed the plants. Plants clean the water for the fish.", lines: ["Flow is back to full", "pH steady", "Dinner for 60 people is growing again"], fx: Array.from({ length: 8 }, (_, i) => ({ id: `leaf${i}`, color: "#3FBF63" })) },
    ],
  };
}

/* --------------------------------------------------------------- printer */
function printer(): Bench {
  return {
    title: "3D printer",
    props: [
      ...TABLE,
      box("frame-l", [-2, 1.7, -0.3], [0.2, 3.4, 0.2], "#33446F"),
      box("frame-r", [2, 1.7, -0.3], [0.2, 3.4, 0.2], "#33446F"),
      box("frame-t", [0, 3.4, -0.3], [4.2, 0.2, 0.2], "#33446F"),
      box("rail", [0, 2.2, -0.3], [4, 0.14, 0.14], "#8B97B8"),
      box("bed", [0, 0.5, 0.2], [3, 0.12, 2.4], "#24345F", { name: "Print bed" }),
      box("sheet", [0, 0.07, 0], [2.7, 0.04, 2.1], "#FF8A5C", { parent: "bed" }),
      box("hot", [0, 2.15, 0.1], [0.7, 0.8, 0.6], "#E8EEFB", { name: "Hot end" }),
      { id: "nozzle", shape: "cone", at: [0, -0.55, 0], size: [0.16, 0.34], color: "#C98A2B", rot: [Math.PI, 0, 0], parent: "hot", name: "Nozzle" },
      { id: "spool", shape: "torus", at: [2.9, 2.6, 0], size: [0.6, 0.24], color: "#19C3A6", rot: [0, 1.57, 0], name: "Spool of plastic", hidden: true },
      { id: "old", shape: "torus", at: [2.9, 2.6, 0], size: [0.6, 0.2], color: "#7C869F", rot: [0, 1.57, 0], name: "Old plastic, soaked with damp" },
      box("screen", [-3.2, 0.5, 1.2], [1.3, 0.8, 0.3], "#0A1533", { rot: [-0.4, 0, 0], name: "Screen" }),
      ...[0, 1, 2].map((i) => cyl(`layer${i}`, [0, 0.62 + i * 0.16, 0.2], 0.7 - i * 0.16, 0.16, "#19C3A6", { hidden: true })),
    ],
    steps: [
      { do: "read", say: "Plastic is coming out thin, then not at all.", tip: "The motor clicks because it's pushing against something stuck.", ask: "What's wrong?", meter: "Motor clicking. Nothing coming out.", options: [{ name: "The nozzle is clogged", note: "", ok: true, why: "Clicking and no plastic is the classic sign." }, { name: "The bed is too hot", note: "", why: "A hot bed makes prints saggy at the bottom. It doesn't stop the plastic." }, { name: "The file is too big", note: "", why: "A big file takes longer, but plastic would still come out." }] },
      { do: "dial", on: "hot", say: "Heat the nozzle so the plastic softens.", tip: "This plastic is PLA. It prints at about 200 to 215 °C.", unit: "°C", min: 20, max: 280, from: 20, goal: [200, 215], step: 5, good: "Soft enough to pull." },
      { do: "tap", on: "old", say: "Pull the old plastic out.", tip: "It sat in the damp. Wet plastic pops and jams.", fx: [{ id: "old", move: [1.5, 0, 0], show: false }] },
      { do: "tap", on: "nozzle", say: "Take the clogged nozzle off.", tip: "It's the brass tip. It's hot, so real techs use a wrench and gloves.", fx: [{ id: "nozzle", move: [0, -1, 0.6], show: false }] },
      { do: "pick", say: "Pick a new nozzle.", tip: "0.4 mm is the everyday size.", options: [{ name: "0.4 mm brass", note: "Same as before", ok: true, why: "Good detail, good speed." }, { name: "1.2 mm brass", note: "Big opening", why: "Fast, but the gears you're printing would lose their teeth." }, { name: "0.1 mm brass", note: "Tiny opening", why: "It would take days, and clog again by lunch." }], fx: [{ id: "nozzle", move: [0, 0, 0], show: true, color: "#FFC93C" }] },
      { do: "dial", on: "bed", say: "Level the bed. Leave a gap as thick as one sheet of paper.", tip: "A sheet of paper is about 0.1 mm.", unit: "mm gap", min: 0, max: 0.6, from: 0.6, goal: [0.08, 0.12], step: 0.02, good: "The paper just drags. Perfect." },
      { do: "tap", on: "screen", say: "Load the new spool from the screen.", tip: "Bottom left.", fx: [{ id: "spool", show: true }] },
      { do: "start", say: "Watch the first layer.", tip: "If the first layer sticks, the rest usually works.", lines: ["Layer 1 is sticking", "Layer 2, layer 3", "Spare gears for the whole outpost"], fx: [0, 1, 2].map((i) => ({ id: `layer${i}`, show: true })) },
    ],
  };
}

/* ----------------------------------------------------------------- panel */
function panel(): Bench {
  return {
    title: "Electrical subpanel",
    props: [
      ...TABLE,
      box("can", [0, 2.1, -0.8], [4.6, 4, 0.8], "#B9C4DD"),
      box("back", [0, 2.1, -0.36], [4.2, 3.6, 0.1], "#33446F"),
      box("main", [0, 3.45, -0.1], [1.1, 0.6, 0.4], "#11141F", { name: "Main breaker", text: "MAIN" }),
      box("main-h", [0, 0.1, 0.26], [0.3, 0.26, 0.18], "#FFFFFF", { parent: "main" }),
      box("tag", [0, -0.05, 0.4], [0.5, 0.36, 0.06], "#FF3B2E", { parent: "main", hidden: true, name: "Lock and tag", text: "LOCKED" , ink: "#FFFFFF" }),
      ...[0, 1, 2, 3, 4, 5].map((i) => box(`br${i}`, [i % 2 ? 0.48 : -0.48, 2.7 - Math.floor(i / 2) * 0.5, -0.1], [0.86, 0.4, 0.36], i === 3 ? "#8A3A2E" : "#1C2643", { name: i === 3 ? "Burnt breaker" : "Breaker" })),
      box("neutral", [-1.7, 1.7, -0.15], [0.26, 1.7, 0.26], "#EEF2FC", { name: "Neutral bar" }),
      box("groundbar", [1.7, 1.7, -0.15], [0.26, 1.7, 0.26], "#3FBF63", { name: "Ground bar" }),
      box("w-hot", [0.9, 0.2, 1.5], [0.8, 0.14, 0.18], "#11141F", { name: "Black wire (hot)", hidden: true }),
      box("w-neu", [-1.8, 0.2, 1.5], [0.8, 0.14, 0.18], "#FFFFFF", { name: "White wire (neutral)", hidden: true }),
      box("w-gnd", [2.4, 0.2, 1.5], [0.8, 0.14, 0.18], "#3FBF63", { name: "Green wire (ground)", hidden: true }),
      box("lock", [-3.4, 0.25, 1], [0.6, 0.5, 0.3], "#FF3B2E", { name: "Lock and tag" }),
    ],
    steps: [
      { do: "tap", on: "main", say: "Turn the main breaker off.", tip: "It's the big one at the top.", fx: [{ id: "main-h", move: [0, -0.2, 0] }] },
      { do: "tap", on: "lock", say: "Lock it off and hang your tag.", tip: "Now nobody can turn it on while your hands are inside. Only the person who locks it unlocks it.", fx: [{ id: "lock", show: false }, { id: "tag", show: true }] },
      { do: "read", say: "Prove it's dead before you touch it.", tip: "Test something you know is live first. Then you know the meter works.", ask: "Is it safe to work?", meter: "Live outlet: 120 V   This panel: 0 V", options: [{ name: "Yes. The meter works, and the panel reads zero", note: "", ok: true, why: "That's how electricians do it: test the meter, test the panel, test the meter again." }, { name: "Yes. The switch says off", note: "", why: "Switches can fail. Test, every time." }, { name: "No. It reads 120", note: "", why: "That's the live outlet you used to check the meter. The panel reads 0." }] },
      { do: "tap", on: "br3", say: "Take out the burnt breaker.", tip: "It's the dark red one, second row on the right.", fx: [{ id: "br3", move: [0, 0, 2.4], show: false }] },
      { do: "pick", say: "The wire is 12 gauge. Pick the breaker.", tip: "A breaker protects the wire. 12 gauge copper is good for 20 amps.", options: [{ name: "20 amp", note: "", ok: true, why: "Matches the wire. If something draws too much, it shuts off before the wire gets hot." }, { name: "30 amp", note: "Trips less often", why: "It would let the wire overheat inside the wall. That's how fires start." }, { name: "50 amp", note: "For a stove", why: "Way past what this wire can carry." }], fx: [{ id: "br3", move: [0, 0, 0], show: true, color: "#19A78E" }, { id: "w-hot", show: true }, { id: "w-neu", show: true }, { id: "w-gnd", show: true }] },
      { do: "cable", say: "Connect the wires.", tip: "Black to the breaker, white to the neutral bar, green to the ground bar.", links: [{ from: "w-gnd", to: "groundbar", name: "Green wire", color: "#3FBF63" }, { from: "w-neu", to: "neutral", name: "White wire", color: "#FFFFFF" }, { from: "w-hot", to: "br3", name: "Black wire", color: "#11141F" }] },
      { do: "hold", on: "br3", secs: 1.5, say: "Tighten it to spec.", tip: "The right tightness is printed on the breaker." },
      { do: "tap", on: "tag", say: "Take off your lock and tag.", tip: "Tools out, hands out, cover on. Then unlock.", fx: [{ id: "tag", show: false }] },
      { do: "tap", on: "main", say: "Turn the main back on.", tip: "Stand to the side, not in front.", fx: [{ id: "main-h", move: [0, 0, 0] }] },
      { do: "start", say: "Bring the lights up.", tip: "One circuit at a time.", lines: ["120 V on the new circuit", "No heat, no buzz", "The Power House is lit"] },
    ],
  };
}

/* -------------------------------------------------------------------- ev */
function ev(): Bench {
  return {
    title: "Rover charger",
    props: [
      ...TABLE,
      box("post", [-1.6, 1.8, -0.5], [2.2, 3.6, 0.9], "#E8EEFB"),
      box("screen", [-1.6, 3, 0], [1.4, 0.7, 0.1], "#0A1533", { name: "Screen" }),
      box("inside", [-1.6, 1.5, -0.02], [1.8, 1.7, 0.08], "#24345F"),
      box("relay", [-1.6, 1.75, 0.15], [0.7, 0.6, 0.4], "#8A3A2E", { name: "Power relay" }),
      box("cover", [-1.6, 1.5, 0.45], [2, 1.9, 0.1], "#C9F23C", { name: "Cover" }),
      box("cut", [-3.6, 1.6, -0.3], [0.8, 1.2, 0.5], "#FF6B4A", { name: "Shutoff switch" }),
      box("cut-h", [0, 0.2, 0.32], [0.2, 0.5, 0.2], "#FFFFFF", { parent: "cut" }),
      box("rover", [2.6, 1, -0.4], [2.6, 1, 1.8], "#19C3A6", { name: "Rover" }),
      box("cab", [2.9, 1.8, -0.4], [1.4, 0.7, 1.5], "#BFE8FF"),
      ...[1.8, 3.4].map((x, i) => cyl(`wheel${i}`, [x, 0.45, 0.55], 0.45, 0.3, "#11141F", { rot: [Math.PI / 2, 0, 0] })),
      box("inlet", [1.28, 1.1, 0.2], [0.1, 0.44, 0.44], "#0A1533", { name: "Charge port" }),
      box("gun", [-0.1, 0.25, 1.4], [0.8, 0.34, 0.34], "#11141F", { name: "Charging plug" }),
      { id: "lamp", shape: "sphere", at: [-1.6, 3.75, -0.4], size: [0.16], color: "#FF4B3A", glow: true },
    ],
    steps: [
      { do: "read", say: "Read the screen.", tip: "It checked the ground wire and the cable, and both passed.", ask: "What failed?", meter: "Relay won't close. Ground: good. Cable: good.", options: [{ name: "The relay, the big switch inside", note: "", ok: true, why: "It's what lets power through once the car says it's ready." }, { name: "The rover's battery", note: "", why: "The error is on the charger's side." }, { name: "The cable", note: "", why: "The screen says the cable passed." }] },
      { do: "tap", on: "cut", say: "Turn off the shutoff switch.", tip: "Chargers run on 240 volts. Off first, always.", fx: [{ id: "cut-h", move: [0, -0.4, 0] }, { id: "lamp", color: "#33446F", glow: false }] },
      { do: "tap", on: "cover", say: "Take the cover off.", tip: "The bright panel on the front.", fx: [{ id: "cover", move: [0, 0, 3], show: false }] },
      { do: "tap", on: "relay", say: "Pull the burnt relay.", tip: "It's the dark red block.", fx: [{ id: "relay", move: [0, 0, 2], show: false }] },
      { do: "pick", say: "This charger sends 40 amps. Pick the relay.", tip: "Parts that run for hours need room to spare.", options: [{ name: "50 amp, 240 volt", note: "", ok: true, why: "Room to spare, so it stays cool on a long charge." }, { name: "20 amp, 240 volt", note: "", why: "Half of what it needs. It would burn out tonight." }, { name: "50 amp, 12 volt", note: "For a car horn", why: "Enough amps, but it's built for 12 volts, not 240." }], fx: [{ id: "relay", move: [0, 0, 0], show: true, color: "#6F9BFF" }] },
      { do: "tap", on: "cut", say: "Cover's back on. Turn the power on.", tip: "Coral box on the left.", fx: [{ id: "cover", move: [0, 0, 0], show: true }, { id: "cut-h", move: [0, 0, 0] }, { id: "lamp", color: "#FFC93C", glow: true }] },
      { do: "cable", say: "Plug in the rover.", tip: "No power flows yet. The plug and the rover talk first.", links: [{ from: "gun", to: "inlet", name: "Charging plug", color: "#11141F" }] },
      { do: "start", say: "Let them shake hands.", tip: "The charger says how much it can give. The rover says how much it wants.", lines: ["Charger: I can give 40 amps", "Rover: I'll take 32", "Relay closed. Charging"], fx: [{ id: "lamp", color: "#45F0A0", glow: true }] },
    ],
  };
}

/* ----------------------------------------------------------------- drone */
function drone(r: () => number): Bench {
  const bad = Math.floor(r() * 4);
  const cw = bad === 0 || bad === 3;
  const spots: V3[] = [[-1.7, 0.95, -1.2], [1.7, 0.95, -1.2], [-1.7, 0.95, 1.2], [1.7, 0.95, 1.2]];
  const where = ["back left", "back right", "front left", "front right"][bad];
  return {
    title: "Delivery drone",
    props: [
      ...TABLE,
      box("rig", [0, 0.02, 0], [0.02, 0.02, 0.02], "#33446F"),
      ...[
      box("body", [0, 0.8, 0], [1.4, 0.5, 1.8], "#F3F6FF", { name: "Frame" }),
      ...spots.map((s, i): Prop => box(`boom${i}`, [s[0] / 2, 0.8, s[2] / 2], [2, 0.14, 0.2], "#33446F", { rot: [0, Math.atan2(-s[2], s[0]), 0] })),
      ...spots.map((s, i) => cyl(`motor${i}`, s, 0.26, 0.4, i === bad ? "#8A3A2E" : "#6F9BFF", { name: `Motor, ${["back left", "back right", "front left", "front right"][i]}` })),
      ...spots.map((s, i) => box(`prop${i}`, [s[0], 1.22, s[2]], [1.5, 0.05, 0.18], i % 3 === 0 ? "#FFC93C" : "#FF8FC0", { rot: [0, i * 0.7, 0], name: `Propeller, ${["back left", "back right", "front left", "front right"][i]}` })),
      box("battery", [0, 1.18, 0], [0.8, 0.3, 1.1], "#19C3A6", { name: "Battery" }),
      box("esc", [0, 0.62, 0.96], [0.7, 0.2, 0.14], "#0A1533", { name: "Speed controller" }),
      ].map((p): Prop => ({ ...p, parent: "rig" })),
      box("wires", [spots[bad][0] * 0.6, 0.18, 2], [0.8, 0.16, 0.24], "#FFC93C", { name: "Three motor wires", hidden: true }),
    ],
    steps: [
      { do: "tap", on: "battery", say: "Take the battery out first.", tip: "Propellers can cut you. No battery means no surprise spin.", fx: [{ id: "battery", move: [0, 1.4, 0], show: false }] },
      { do: "read", say: "Spin each motor by hand.", tip: "Three feel smooth.", ask: "What does the bad one tell you?", meter: `${where[0].toUpperCase() + where.slice(1)}: gritty, gets stuck. Others: smooth.`, options: [{ name: "Its bearings are full of sand", note: "", ok: true, why: "Gritty and stuck means worn bearings. A sandstorm will do that." }, { name: "The battery is low", note: "", why: "The battery isn't even in." }, { name: "It's the strongest one", note: "", why: "Sticking wastes power. It's the weakest." }] },
      { do: "tap", on: `prop${bad}`, say: `Take off the ${where} propeller.`, tip: "Front is the side closest to you.", fx: [{ id: `prop${bad}`, move: [0, 1, 0], show: false }] },
      { do: "tap", on: `motor${bad}`, say: "Now take out the motor.", tip: "It's the dark red one.", fx: [{ id: `motor${bad}`, move: [0, 1, 0], show: false }] },
      { do: "pick", say: `This corner spins ${cw ? "clockwise" : "counterclockwise"}. Pick the motor.`, tip: "Two spin each way, so the drone doesn't twirl in circles.", options: [{ name: `Same size, ${cw ? "clockwise" : "counterclockwise"}`, note: "", ok: true, why: "Now the spins cancel out, and it flies straight." }, { name: `Same size, ${cw ? "counterclockwise" : "clockwise"}`, note: "", why: "Three motors one way and one the other. It would spin like a top." }, { name: "One size bigger", note: "More power", why: "One strong corner would flip it over." }], fx: [{ id: `motor${bad}`, move: [0, 0, 0], show: true, color: "#C9F23C" }, { id: "wires", show: true }] },
      { do: "cable", say: "Connect the three motor wires.", tip: "They go to the speed controller, on the front of the frame.", links: [{ from: "wires", to: "esc", name: "Motor wires", color: "#FFC93C" }] },
      { do: "tap", on: `motor${bad}`, say: "Put the propeller back on.", tip: "Gold ones go on one diagonal, pink on the other.", fx: [{ id: `prop${bad}`, move: [0, 0, 0], show: true }] },
      { do: "dial", on: "rig", say: "Level it, so it knows which way is up.", tip: "It remembers this as flat.", unit: "° tilt", min: -20, max: 20, from: 14, goal: [-1, 1], step: 1, axis: 2, per: 0.0174, good: "Flat." },
      { do: "tap", on: "esc", say: "Battery back in. Stand back.", tip: "Tap the speed controller to arm it.", fx: [{ id: "battery", move: [0, 0, 0], show: true }] },
      { do: "start", say: "Hover test.", tip: "Low and slow, away from people.", lines: ["Four motors, even speed", "Holding steady", "Back to deliveries"], fx: [0, 1, 2, 3].map((i) => ({ id: `prop${i}`, spin: i % 3 === 0 ? 24 : -24 })) },
    ],
  };
}

export const JOBS: Job[] = [
  {
    id: "cable", name: "Get Room 12 online", call: "New classroom, no internet. Run a cable from the rack to the wall.", needs: 0, bucket: "science", points: 90, rogue: "scrapper", waves: 3, who: "Learning Dome",
    learn: [
      { t: "Wires still win", d: "Wi-Fi is handy, but a wire is faster and steadier. Schools, hospitals and stores run on cable you never see." },
      { t: "Eight wires, four pairs", d: "Inside one network cable are eight thin wires twisted into four pairs. The twists keep signals from leaking into each other." },
      { t: "Order matters", d: "Both ends of a cable need the wires in the same order. Techs all use the same color code, so anyone can fix anyone's work." },
    ],
    quiz: [
      { q: "Why are the wires twisted in pairs?", options: ["So signals don't leak into each other", "So the cable looks nice", "So it bends less"], right: 0, why: "Twisting cancels out interference." },
      { q: "You pull a cable as hard as you can. What could go wrong?", options: ["Nothing, it's strong", "The twists inside stretch and it slows down", "It gets faster"], right: 1, why: "Pull too hard and the pairs lose their shape." },
      { q: "What do you do before you call it finished?", options: ["Paint the cable", "Test it", "Leave quietly"], right: 1, why: "An untested cable is a guess." },
    ],
    real: "Network cable techs do this every day. You can practice on a short cable at home with a grown-up. It carries very little power.",
    thanks: "24 students just got online.", make: cable,
  },
  {
    id: "printer", name: "Unjam the maker lab", call: "The 3D printer that makes spare parts stopped in the middle of a gear.", needs: 0, bucket: "science", points: 90, rogue: "scrapper", waves: 3, who: "The Foundry",
    learn: [
      { t: "Stacks of thin lines", d: "A 3D printer melts plastic and draws with it, one thin layer on top of the last, until the layers add up to an object." },
      { t: "Heat is the trick", d: "Too cool and the plastic won't flow. Too hot and it drips. Each kind of plastic has its own range." },
      { t: "The first layer", d: "If the first layer doesn't stick, nothing above it will stay put. So techs level the bed before anything else." },
    ],
    quiz: [
      { q: "How does this kind of printer build something?", options: ["It carves a block", "It stacks melted layers", "It pours a mold"], right: 1, why: "Layer on layer, from the bottom up." },
      { q: "The motor clicks and no plastic comes out. First guess?", options: ["A clog", "The wrong color", "A slow computer"], right: 0, why: "The motor is pushing against something stuck." },
      { q: "Why level the bed?", options: ["So it looks straight", "So the first layer sticks evenly", "So it's quieter"], right: 1, why: "An uneven gap means part of the layer doesn't grip." },
    ],
    real: "The hot end on a real printer is over 200 °C. Work on one with a grown-up who knows it, and let it cool first.",
    thanks: "The gear finished printing. So did nine more.", make: printer,
  },
  {
    id: "aqua", name: "Save the salad", call: "Greens are going yellow at the farm, and the water is barely moving.", needs: 0, bucket: "science", points: 90, rogue: "buzzer", waves: 3, who: "Blue Basin Farm",
    learn: [
      { t: "Fish feed plants", d: "Fish make waste. Friendly bacteria turn it into plant food. The plants use it up, and clean water goes back to the fish. That loop is called aquaponics." },
      { t: "pH", d: "pH tells you if water is acidic (below 7), neutral (7) or basic (above 7). Fish, plants and bacteria share this water, so it needs to suit all three." },
      { t: "Flow is life", d: "If the water stops, the plants run out of food and the fish run out of air." },
    ],
    quiz: [
      { q: "What do the plants get from the fish?", options: ["Company", "Food, once bacteria change the waste", "Shade"], right: 1, why: "The bacteria do the middle step." },
      { q: "Water with a pH of 6.1 is...", options: ["A little acidic", "Exactly neutral", "Basic"], right: 0, why: "Below 7 is acidic." },
      { q: "Why not wash the filter with tap water?", options: ["It's too cold", "The chlorine kills the good bacteria", "It costs too much"], right: 1, why: "Chlorine can't tell good germs from bad ones." },
    ],
    real: "You can build a small version at home with a fish tank and some lettuce. Ask a grown-up to help with the water tests.",
    thanks: "Dinner's back on for 60 people.", make: aqua,
  },
  {
    id: "solar", name: "Wake up Sunfield", call: "The battery bank is dropping before midnight. Find the bad module and swap it.", needs: 1, bucket: "science", points: 110, rogue: "buzzer", waves: 4, who: "Sunfield",
    learn: [
      { t: "Sun now, power later", d: "Panels only work when there's light. Batteries hold the extra so the outpost has power at night." },
      { t: "Volts", d: "Voltage is like water pressure: how hard the electricity is being pushed. A healthy module here pushes about 51 volts." },
      { t: "The weakest one wins", d: "Battery modules work as a team. One bad module makes the whole bank quit early." },
    ],
    quiz: [
      { q: "Three modules read 51 V. One reads 38 V. Which do you swap?", options: ["The 38 V one", "All of them", "A 51 V one"], right: 0, why: "It's the one that doesn't match." },
      { q: "What do you do first?", options: ["Pull the bad module", "Turn off the disconnect", "Order a new one"], right: 1, why: "Never pull a battery that's still connected." },
      { q: "Can you mix a car battery into the bank?", options: ["Yes, power is power", "No, the voltage and chemistry don't match", "Only at night"], right: 1, why: "Mismatched batteries can overheat." },
    ],
    real: "Real battery banks can badly burn you, even when they look off. This is a job for trained solar installers, and it's a growing one.",
    thanks: "The lights stayed on all night.", make: solar,
  },
  {
    id: "server", name: "Bring back the Data Hall", call: "School, clinic and farm all lost their files at once. One server went down.", needs: 1, bucket: "science", points: 130, rogue: "glitch", waves: 4, who: "Data Hall",
    learn: [
      { t: "A computer that serves", d: "A server is a computer whose job is to answer other computers. When you open a site or save a game, a server somewhere answers." },
      { t: "Memory and storage", d: "Memory (RAM) is the desk: what it's using right now, gone when the power goes. Storage is the filing cabinet: it keeps things for later." },
      { t: "Read, then fix", d: "Good techs don't guess. They read the lights and the error, change one thing, and test." },
    ],
    quiz: [
      { q: "What happens to RAM when the power goes out?", options: ["It keeps everything", "It forgets", "It gets faster"], right: 1, why: "RAM needs power to remember." },
      { q: "You need to swap a memory stick. First?", options: ["Unplug the power", "Pull the stick", "Turn up the fans"], right: 0, why: "Power off and unplugged before the lid opens." },
      { q: "Power's back, but the server isn't starting. What do you try?", options: ["Go home", "Press the power button", "Replace the building"], right: 1, why: "Some start by themselves when power returns. Some wait for you." },
    ],
    real: "You can do this on an old desktop computer, unplugged, with a grown-up. The steps are nearly the same.",
    thanks: "Every file is back. The clinic says thank you.", make: server,
  },
  {
    id: "ev", name: "Charge the rovers", call: "Nobody can leave the Rover Port. The charger clicks but never charges.", needs: 2, bucket: "science", points: 120, rogue: "scrapper", waves: 4, who: "Rover Port",
    learn: [
      { t: "They talk first", d: "Before any power flows, the charger and the rover trade signals: are you plugged in, are you ready, how much do you want?" },
      { t: "Amps", d: "If volts are pressure, amps are how much is flowing. More amps means a faster charge, and hotter parts." },
      { t: "A relay is a switch", d: "It's a switch that another circuit flips for you. It keeps big power away from fingers." },
    ],
    quiz: [
      { q: "Why don't you get shocked by a charging plug in your hand?", options: ["It's cold", "Power doesn't flow until both sides agree", "It's made of wood"], right: 1, why: "The relay stays open until the handshake is done." },
      { q: "A charger sends 40 amps for hours. Which relay?", options: ["20 amp", "Exactly 40 amp, no extra", "50 amp"], right: 2, why: "Leave room to spare so it stays cool." },
      { q: "What does a relay do?", options: ["Stores power", "Switches power on and off", "Makes power"], right: 1, why: "It's a switch." },
    ],
    real: "Real chargers use 240 volts or more. Licensed electricians install and repair them, and there aren't enough of them.",
    thanks: "Six rovers rolled out before lunch.", make: ev,
  },
  {
    id: "dish", name: "Phone home", call: "No messages from Earth for two days. The storm moved the dish on the ridge.", needs: 3, bucket: "math", points: 130, rogue: "buzzer", waves: 5, who: "Relay Ridge",
    learn: [
      { t: "Two angles find anything", d: "Azimuth is how far around, like a compass. Elevation is how far up. With those two numbers you can point at anything in the sky." },
      { t: "Why it's curved", d: "The dish catches a faint signal over a big area and bounces all of it to one spot: the receiver." },
      { t: "Small miss, big miss", d: "One degree looks like nothing. Over thousands of miles it adds up to hundreds of miles off target." },
    ],
    quiz: [
      { q: "Which angle tells you how far up to tilt?", options: ["Azimuth", "Elevation", "Right angle"], right: 1, why: "Elevation is up. Azimuth is around." },
      { q: "Why is the dish curved?", options: ["To shed rain", "To focus the signal on one spot", "To look cool"], right: 1, why: "It gathers a wide signal and aims it at the receiver." },
      { q: "Azimuth 0° is north. What's 90°?", options: ["South", "West", "East"], right: 2, why: "Clockwise like a compass: north, east, south, west." },
    ],
    real: "Dish installers do this with a compass, a level and a signal meter. It means ladders and roofs, so it takes training.",
    thanks: "Two days of messages came in at once.", make: dish,
  },
  {
    id: "drone", name: "Ground crew", call: "The medicine drone came back wobbling. It has another run tonight.", needs: 3, bucket: "science", points: 120, rogue: "buzzer", waves: 5, who: "Drone Nest",
    learn: [
      { t: "Four spins", d: "Two propellers spin clockwise and two spin counterclockwise. The twists cancel, so the drone doesn't twirl." },
      { t: "How it turns", d: "There's no steering wheel. To move forward, the back motors speed up and the front ones ease off, so it tips and goes." },
      { t: "Battery out first", d: "A propeller can cut skin. Nobody touches one until the battery is out." },
    ],
    quiz: [
      { q: "Why do two motors spin the other way?", options: ["To cancel the twist", "To save paint", "By mistake"], right: 0, why: "If all four spun the same way, the body would spin the other way." },
      { q: "What do you do before touching a propeller?", options: ["Take a photo", "Take the battery out", "Turn up the speed"], right: 1, why: "No battery, no surprise." },
      { q: "A motor feels gritty when you turn it. Likely cause?", options: ["Sand in the bearings", "Too much battery", "Good weather"], right: 0, why: "Bearings should feel smooth." },
    ],
    real: "Small drones are a great first repair project. Battery out, grown-up nearby.",
    thanks: "The medicine landed on time.", make: drone,
  },
  {
    id: "arm", name: "Fix the big arm", call: "The robot arm at Assembly Bay lost track of its own wrist.", needs: 5, bucket: "math", points: 160, rogue: "glitch", waves: 6, who: "Assembly Bay",
    learn: [
      { t: "Six joints", d: "Three joints put the hand in the right place. Three more turn it to the right angle. Six is the fewest that can reach any spot at any angle." },
      { t: "It has to know", d: "Every joint has a motor to move and a sensor to feel where it is. Without the sensor, the arm is guessing." },
      { t: "Stop comes first", d: "Industrial arms are strong and don't see you. Techs press the emergency stop before they step in." },
    ],
    quiz: [
      { q: "What are the first three joints for?", options: ["Placing the hand", "Gripping", "Decoration"], right: 0, why: "Base, shoulder and elbow choose the place." },
      { q: "A motor turns but the arm doesn't know where it is. What's broken?", options: ["The position sensor", "The gripper", "The floor"], right: 0, why: "The sensor reports the angle." },
      { q: "The base turns from 0° to 45°. What part of a full circle is that?", options: ["1/4", "1/8", "1/2"], right: 1, why: "45 out of 360 is 1/8." },
    ],
    real: "Robot technicians train for this, and it's one of the jobs growing because of robots, not in spite of them.",
    thanks: "The line is moving. You taught a robot something.", make: arm,
  },
  {
    id: "panel", name: "Light the Power House", call: "Half the outpost is dark. A breaker burned out in the subpanel.", needs: 5, bucket: "science", points: 160, rogue: "glitch", waves: 6, who: "Power House",
    learn: [
      { t: "Main and branches", d: "Power comes in through one main breaker and splits into circuits. A subpanel is a smaller box that feeds one part of a building." },
      { t: "Breakers protect wires", d: "A breaker shuts off when too much flows, before the wire gets hot. So the breaker has to match the wire." },
      { t: "Lock it, tag it, test it", d: "Electricians turn it off, lock it off, then prove it's off with a meter. All three, every time." },
    ],
    quiz: [
      { q: "What does a breaker protect?", options: ["The wire", "The paint", "The electric company"], right: 0, why: "It trips before the wire overheats." },
      { q: "The switch says OFF. Is it safe?", options: ["Yes", "Not until you test it", "Only on weekends"], right: 1, why: "Switches fail. Meters tell you." },
      { q: "Your breaker keeps tripping. Put in a bigger one?", options: ["Yes, problem solved", "No, find out why it trips", "Yes, the biggest"], right: 1, why: "A bigger breaker lets the wire overheat. Find the cause." },
    ],
    real: "Never open an electrical panel at home. Even with the main off, some parts stay live and can kill you. Licensed electricians train for years, and they're paid to learn while they do it.",
    thanks: "The whole valley lit up at once.", make: panel,
  },
];
export const job = (id: string) => JOBS.find((j) => j.id === id);
export const JOB_IDS = JOBS.map((j) => j.id);

export const RANKS = [
  { at: 0, name: "Intern" },
  { at: 2, name: "Junior tech" },
  { at: 5, name: "Field tech" },
  { at: 8, name: "Lead tech" },
  { at: 10, name: "Engineer" },
];
export const rankOf = (done: number) => [...RANKS].reverse().find((r) => done >= r.at)!;
