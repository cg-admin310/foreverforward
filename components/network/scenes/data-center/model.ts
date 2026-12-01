// A data hall as data: what each part of the building does, the job that
// looks after it, and the three stories the scene tells (a photo going to the
// cloud, a power cut, and a cooling failure).
//
// Figures are general and rounded, and said with "about":
// - Servers are built to take in air up to about 90°F (32°C). Most halls keep
//   it somewhere around 65 to 80°F.
// - UPS batteries take over with no gap and usually carry the load for
//   minutes, not hours.
// - A standby generator starts and takes the load in about ten seconds.

export type CareerId = "tech" | "network" | "facilities" | "electrical" | "security";

export const CAREERS: Record<CareerId, { title: string; does: string }> = {
  tech: {
    title: "Data center technician",
    does: "Installs servers, swaps failed drives and parts, and keeps the racks running.",
  },
  network: {
    title: "Network engineer",
    does: "Designs and connects the links between providers, buildings and servers.",
  },
  facilities: {
    title: "Facilities technician",
    does: "Keeps the cooling, air handlers and building systems running around the clock.",
  },
  electrical: {
    title: "Electrician",
    does: "Installs and maintains high-power gear: switchgear, UPS systems, generators and the lines to every rack.",
  },
  security: {
    title: "Security officer",
    does: "Checks who comes in, watches the cameras and walks the floor.",
  },
};

export type ElementId =
  | "racks"
  | "cold"
  | "hot"
  | "cooling"
  | "utility"
  | "switchgear"
  | "ups"
  | "generator"
  | "power"
  | "mmr"
  | "security"
  | "phone"
  | "backup";

export interface ElementInfo {
  name: string;
  job: string;
  more?: string;
  career: CareerId | null;
}

export const ELEMENTS: Record<ElementId, ElementInfo> = {
  racks: {
    name: "Server racks",
    job: "Each cabinet holds a stack of servers: computers with no screen or keyboard that store files and run apps for people everywhere.",
    more: "A building like this can hold thousands of them.",
    career: "tech",
  },
  cold: {
    name: "Cold aisle",
    job: "Cool air rises through holes in the floor tiles here, and the servers pull it in through their fronts.",
    more: "Most halls keep this air somewhere around 65 to 80°F.",
    career: "facilities",
  },
  hot: {
    name: "Hot aisle",
    job: "This is where the heat goes. Servers blow hot air out their backs into this aisle; it rises and flows back to the cooling units.",
    more: "Keeping hot and cold air apart is what lets cooling work without wasting energy.",
    career: "facilities",
  },
  cooling: {
    name: "Cooling unit",
    job: "Pulls in hot air from above, passes it over coils filled with chilled water, and pushes cold air back out under the floor.",
    more: "Each one here looks after one row.",
    career: "facilities",
  },
  utility: {
    name: "Utility power",
    job: "Power from the electric company arrives on high-voltage lines, and a transformer steps it down for the building.",
    career: "electrical",
  },
  switchgear: {
    name: "Switchgear",
    job: "Heavy-duty switches and breakers that send power where it needs to go, and switch the building over to the generator when the utility fails.",
    career: "electrical",
  },
  ups: {
    name: "UPS battery room",
    job: "UPS means uninterruptible power supply. Rows of batteries take over the instant utility power drops, with no gap at all.",
    more: "They only need to last a few minutes: long enough for the generator to start.",
    career: "electrical",
  },
  generator: {
    name: "Backup generator",
    job: "A big diesel engine with its own fuel tank. It starts on its own when the power fails and runs the building for as long as it has fuel.",
    career: "facilities",
  },
  power: {
    name: "Power to the racks",
    job: "Overhead lines carry power from the UPS to strips inside every rack.",
    more: "Many racks get two separate feeds, so one can fail without the servers noticing.",
    career: "electrical",
  },
  mmr: {
    name: "Meet-me room",
    job: "Internet providers run fiber into this room and connect to the building's network here. It's where the internet comes in.",
    more: "Having several providers means one cut cable doesn't take the building offline.",
    career: "network",
  },
  security: {
    name: "Security entrance",
    job: "Badge readers, cameras, and a small room with two doors that only open one at a time, so only people on the list reach the floor.",
    career: "security",
  },
  phone: {
    name: "Your phone",
    job: "When your phone backs up a photo, the photo leaves the phone and crosses the internet to a building like this one.",
    career: null,
  },
  backup: {
    name: "Second data center",
    job: "A copy of your data lives in another building far away, so one fire, flood or outage can't wipe it out.",
    career: "network",
  },
};

/** Specific things on the floor, and which kind of element each one is. */
export type SpotId =
  | ElementId
  | "row-a"
  | "row-b"
  | "cooling-1"
  | "cooling-2"
  | "cold-a"
  | "cold-b";

export function elementOf(id: string): ElementId {
  if (id === "row-a" || id === "row-b" || id.startsWith("rack-")) return "racks";
  if (id === "cooling-1" || id === "cooling-2") return "cooling";
  if (id === "cold-a" || id === "cold-b") return "cold";
  return id as ElementId;
}

export type Row = "a" | "b";
export type Unit = 1 | 2;

/** Racks per row. */
export const RACKS_PER_ROW = 5;

/** One rack, as a spot id: "rack-b-3" is the fourth rack in row B. */
export function rackId(row: Row, index: number): string {
  return `rack-${row}-${index}`;
}

export function parseRack(id: string | null): { row: Row; index: number } | null {
  const m = id ? /^rack-([ab])-(\d)$/.exec(id) : null;
  return m ? { row: m[1] as Row, index: Number(m[2]) } : null;
}

/** The server the photo is saved on (row B, fourth rack). */
export const PHOTO_RACK = rackId("b", 3);

/** Each cooling unit feeds one cold aisle and the row that faces it. */
export const ROW_OF_UNIT: Record<Unit, Row> = { 1: "a", 2: "b" };

/* ----------------------------------------------------------------------------
 * Follow a photo
 * ------------------------------------------------------------------------- */

export type PhotoStage = "idle" | "up" | "store" | "copy" | "done";

export const PHOTO_STEP_MS = 2400;

export const PHOTO_STEPS: { stage: Exclude<PhotoStage, "idle" | "done">; title: string; text: string }[] = [
  {
    stage: "up",
    title: "Leaving your phone",
    text: "The photo leaves over Wi-Fi or a cell signal and crosses the internet in thousands of small packets. It comes into the building through the meet-me room.",
  },
  {
    stage: "store",
    title: "Saved on a server",
    text: "A server in row B writes it to its drives. That's \"the cloud\": someone else's computers, in a building like this one.",
  },
  {
    stage: "copy",
    title: "Copied far away",
    text: "Soon after, a copy goes out over fiber to a second data center far away. If this building has a bad day, your photo is still safe.",
  },
];

export const PHOTO_DONE = {
  title: "Your photo is in the cloud",
  text: "It's on a server here and on another in a second building. The cloud isn't up in the sky: it's buildings full of computers, run by people with jobs like the ones in this scene.",
};

export function nextPhoto(stage: PhotoStage): PhotoStage {
  return stage === "up" ? "store" : stage === "store" ? "copy" : stage === "copy" ? "done" : stage;
}

/* ----------------------------------------------------------------------------
 * Cut the power
 * ------------------------------------------------------------------------- */

export type PowerState = "normal" | "ups" | "generator";

/** The scene shortens the generator's start so you don't have to wait. */
export const GENERATOR_DELAY_MS = 3500;

export const POWER_TEXT: Record<PowerState, { title: string; text: string[] }> = {
  normal: {
    title: "Running on utility power",
    text: ["Power comes from the electric company, through the switchgear and the UPS, to every rack."],
  },
  ups: {
    title: "The batteries took over",
    text: [
      "The utility feed just failed. The UPS batteries took over in the same instant, so not one server blinked.",
      "Now the generator is starting. It takes about ten seconds to come up to speed.",
    ],
  },
  generator: {
    title: "The generator has it",
    text: [
      "The generator is running and the switchgear moved the building onto it. The batteries can recharge.",
      "Why both? Batteries are instant but only last minutes. A generator runs for as long as it has fuel, but takes seconds to start. Servers can't go without power for even a fraction of a second.",
    ],
  },
};

/* ----------------------------------------------------------------------------
 * Challenge: a cooling unit fails
 * ------------------------------------------------------------------------- */

export const TEMP_BASE = 72;
export const TEMP_LIMIT = 90;
/** Degrees per second on the row that lost its cooling. */
export const TEMP_RISE = 0.45;

export function rowTemp(row: Row, failingRow: Row | null, seconds: number): number {
  if (!failingRow || row !== failingRow) return TEMP_BASE;
  return Math.min(TEMP_LIMIT, TEMP_BASE + TEMP_RISE * seconds);
}

export function otherRow(row: Row): Row {
  return row === "a" ? "b" : "a";
}

export function rowName(row: Row) {
  return row === "a" ? "Row A" : "Row B";
}
