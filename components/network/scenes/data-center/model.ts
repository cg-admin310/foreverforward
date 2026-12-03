// A data hall as data: what each part of the building does, the job that
// looks after it, the photo the scene follows in, and the shift the learner
// runs: a power cut, a failed cooling unit and a failed drive.
//
// Figures are general and rounded, and said with "about":
// - Servers are happiest taking in air under about 80°F (27°C) and are built
//   to take up to about 90°F (32°C). Most halls keep it around 65 to 80°F.
// - UPS batteries take over with no gap and carry the load for minutes, not
//   hours: about four to six minutes here.
// - A standby generator starts and comes up to speed in about ten to fifteen
//   seconds.
// - With a cooling unit down, the air into a busy row can climb a few degrees
//   a minute.
// - A drive rebuild takes hours in a real building; the scene speeds it up.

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
    more: "Each one here mostly looks after the row nearest it. A third unit stands by as a spare, so one failure doesn't have to become an outage.",
    career: "facilities",
  },
  utility: {
    name: "Utility power",
    job: "Power from the electric company arrives on high-voltage lines, and a transformer steps it down for the building.",
    career: "electrical",
  },
  switchgear: {
    name: "Switchgear",
    job: "Heavy-duty switches and breakers that send power where it needs to go. This is where the building moves from the utility to the generator and back.",
    career: "electrical",
  },
  ups: {
    name: "UPS battery room",
    job: "UPS means uninterruptible power supply. Rows of batteries take over the instant utility power drops, with no gap at all.",
    more: "They only last a few minutes, so the generator has to start and take the load before they run down.",
    career: "electrical",
  },
  generator: {
    name: "Backup generator",
    job: "A big diesel engine with its own fuel tank. It starts when the power fails, comes up to speed in about ten to fifteen seconds, and runs the building for as long as it has fuel.",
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
  | "cooling-3"
  | "cold-a"
  | "cold-b";

export function elementOf(id: string): ElementId {
  if (id === "row-a" || id === "row-b" || id.startsWith("rack-")) return "racks";
  if (id === "cooling-1" || id === "cooling-2" || id === "cooling-3") return "cooling";
  if (id === "cold-a" || id === "cold-b") return "cold";
  return id as ElementId;
}

export type Row = "a" | "b";
/** The two cooling units that each look after one row. */
export type Unit = 1 | 2;
/** The spare cooling unit, between the rows, on standby. */
export const SPARE = 3;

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

/** The rack the photo is saved on (row B, fourth rack). */
export const PHOTO_RACK = rackId("b", 3);
/** The server in that rack that holds it, counted from the top (0 = server 1): server 2. */
export const PHOTO_SERVER = 1;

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


/** The row a rack is in, or null when the id isn't a rack. */
export function rowOf(id: string | null): Row | null {
  return parseRack(id)?.row ?? null;
}

export function otherRow(row: Row): Row {
  return row === "a" ? "b" : "a";
}

export function rowName(row: Row) {
  return row === "a" ? "Row A" : "Row B";
}

/* ----------------------------------------------------------------------------
 * The shift: three incidents, handled one at a time
 * ------------------------------------------------------------------------- */

export type IncidentKind = "power" | "cooling" | "drive";

/**
 * The shift runs fast: every real second is this many seconds in the
 * building, so a five-minute battery takes under a minute to run down. Said
 * on screen.
 */
export const SHIFT_SPEED = 6;
/** How often the scene clock ticks, in real milliseconds. */
export const TICK_MS = 200;

/* Power ------------------------------------------------------------------- */

/** What feeds the racks right now. "dark" is the batteries running out first. */
export type PowerState = "normal" | "ups" | "generator" | "dark";
export type GenState = "standby" | "starting" | "running" | "loaded";

/** Scene seconds from the grid failing to the generator running steady at full speed. */
export const GEN_READY_SECONDS = 15;
/** Real milliseconds from the load moving to the utility coming back and holding steady ("later in the shift"). */
export const UTILITY_BACK_MS = 5000;
/** The generator's frequency while it starts, for its readout. */
export function genHz(sceneSeconds: number): number {
  return Math.round(60 * Math.min(1, Math.max(0, sceneSeconds / GEN_READY_SECONDS)));
}

/** Scene seconds as "4:05". */
export function minutes(sceneSeconds: number): string {
  const t = Math.max(0, Math.round(sceneSeconds));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`;
}

/* Cooling ----------------------------------------------------------------- */

export const TEMP_BASE = 72;
/** Servers are happiest under this. */
export const TEMP_WARN = 80;
/** Servers are built to take air up to about this; past it they slow down and shut off. */
export const TEMP_LIMIT = 90;
/** Degrees per scene second on the row that lost its cooling (4.5°F a minute). */
export const TEMP_RISE = 0.075;
/** Degrees per scene second as a row cools back down once it's fixed. */
export const TEMP_FALL = 0.15;

/** Inlet air on the hot row, `sceneSeconds` after its cooling failed, before any fix. */
export function heatUp(sceneSeconds: number): number {
  return Math.min(TEMP_LIMIT, TEMP_BASE + TEMP_RISE * sceneSeconds);
}

/** Inlet air on a fixed row, `sceneSeconds` after the fix, from the peak it reached. */
export function coolDown(peak: number, sceneSeconds: number): number {
  return Math.max(TEMP_BASE, peak - TEMP_FALL * sceneSeconds);
}

/* Drives ------------------------------------------------------------------ */

/** Servers in a rack, counted from the top (server 1 is the highest). */
export const SERVERS_PER_RACK = 4;
/** Real milliseconds for the new drive to fill back in from the copies (hours in a real building). */
export const REBUILD_MS = 3500;

/* The plan for a shift ------------------------------------------------------ */

export interface ShiftPlan {
  order: IncidentKind[];
  /** The cooling unit that fails. */
  unit: Unit;
  /** The rack with the failed drive, and which server in it (0 = top). */
  rack: string;
  server: number;
  /** Scene seconds the batteries can carry this load. */
  battery: number;
}

/**
 * The practice shift: always in this order, so the power cut comes first
 * (the prediction's reveal), and the failed drive is in the rack the photo
 * was saved to, on the very server that holds it (server 2).
 */
export const PRACTICE_SHIFT: ShiftPlan = {
  order: ["power", "cooling", "drive"],
  unit: 1,
  rack: PHOTO_RACK,
  server: PHOTO_SERVER,
  battery: 300,
};

/** A small seeded random, so a round's shift is the same every time it's drawn. */
function seeded(seed: number) {
  let a = (seed * 2654435761) >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A challenge round's shift: a new order, a new cooling unit, a new rack and a new battery each round. */
export function drawShift(round: number): ShiftPlan {
  const rand = seeded(round + 101);
  const order: IncidentKind[] = ["power", "cooling", "drive"];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const unit: Unit = rand() < 0.5 ? 1 : 2;
  const row: Row = rand() < 0.5 ? "a" : "b";
  const index = Math.floor(rand() * RACKS_PER_ROW);
  const server = Math.floor(rand() * SERVERS_PER_RACK);
  const battery = [240, 270, 300, 330][Math.floor(rand() * 4)];
  return { order, unit, rack: rackId(row, index), server, battery };
}
