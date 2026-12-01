// Every learner-facing word in the "Inside a data center" scene that isn't
// content about the building itself, grouped by where it shows up. Plain and
// short, so it can be translated later. What each part of the building does,
// the jobs that look after it, and the photo and power stories are content and
// live in model.ts.

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export const COPY = {
  title: "Inside a data center",

  toolbar: {
    sendPhoto: "Send a photo",
    sendAnother: "Send another photo",
    cutPower: "Cut the power",
    restorePower: "Bring utility power back",
    hint: "Tap anything to see its job",
  },

  tasks: {
    photo: "Follow a photo to the cloud",
    heat: "Find where the heat goes",
    power: "Keep the servers up through a power cut",
    internet: "Find where the internet comes in",
  },

  status: {
    utility: "Power: utility",
    ups: "Power: UPS batteries",
    generator: "Power: generator",
  },

  panel: {
    introTitle: "Where the cloud lives",
    intro:
      'When an app saves something "to the cloud," it lands on someone else\'s computers in a building like this: rows of servers, kept cool, powered every second, and wired to the internet.',
    introHow: "Tap anything to see its job and who looks after it. Tap a rack to open it.",
    careerHeading: "The job that looks after it",
  },

  /** The card when a rack is opened. */
  rack: {
    title: "What's in a rack",
    which: (row: string, n: number) => `${row}, rack ${n}`,
    items: [
      { name: "Network switch", text: "At the top. Every server in the rack plugs into it, and it links up to the rest of the building." },
      { name: "Servers", text: "Flat computers stacked like pizza boxes, with processors, memory and drives but no screen or keyboard." },
      { name: "Status lights", text: "Blinking lights mean a server is busy reading or writing. A steady amber or red light tells a technician which one needs a look." },
      { name: "Power strips", text: "Two at the back, one from each power feed, so a single failure doesn't switch anything off." },
      { name: "Perforated door", text: "Holes let cold air in at the front. The hot air leaves at the back." },
    ],
    close: "Tap the rack again to close it.",
  },

  challenge: {
    readyTitle: "A cooling unit is about to fail",
    readyHow: "When the clock starts, one of the two cooling units stops. The row it cools starts heating up.",
    readyGoal: (limit: number) =>
      `Find the failed unit, then move the work to the row that's still cool, before the air going into the servers reaches ${limit}°F.`,
    start: "Start the clock",
    findTitle: "Find the failed cooling unit",
    moveTitle: "Move the work",
    seconds: (s: number) => `${s}s`,
    stuck: "Look for the unit whose fan has stopped and whose cold air arrows are gone.",
    moveTo: (row: string) => `Move work to ${lower(row)}`,
    findFirst: "First find the cooling unit that failed, so you know which row is safe.",
    wrongRow: (row: string) => `${row} is the one heating up. Move the work away from it.`,
    found: (unit: number, safeRow: string) =>
      `Found it. Cooling unit ${unit} has stopped: its fan isn't turning and no cold air is coming out. Now move the work to ${lower(safeRow)}, which is still cool.`,
    fine: (unit: number) => `Cooling unit ${unit} is fine: its fan is turning and the air coming out is cold.`,
    notCooling: (name: string) => `That's the ${lower(name)}. The trouble is with cooling: check the units at the end of each row.`,
    wonTitle: (s: number) => `Saved in ${s} seconds`,
    won: (safeRow: string, temp: number | undefined, hotRow: string) =>
      `You moved the work to ${lower(safeRow)} with the air at ${temp}°F. Idle servers make far less heat, so ${lower(hotRow)} can cool off while a facilities technician fixes the unit.`,
    wonSpare: "Real data centers also keep spare cooling units running, so one failure rarely gets this far.",
    again: "Run it again",
    lostTitle: (row: string) => `${row} got too hot`,
    lost: (limit: number) =>
      `The air reached ${limit}°F. Servers protect themselves by slowing down and then shutting off, so the apps on that row went down.`,
    lostWhich: (unit: number) => `The failed unit was cooling unit ${unit}. Look for the fan that isn't turning.`,
    tryAgain: "Try again",
    temp: (row: string, f: number) => `${row}: ${f}°F`,
    workMoved: ", work moved off",
  },

  /** Short names for hover labels and the Diagram, at most four words. */
  names: {
    rack: (row: string, n: number) => `${row}, rack ${n}`,
    coldAisle: "Cold aisle",
    hotAisle: "Hot aisle",
    cooling: (u: number) => `Cooling unit ${u}`,
    coolingShort: (u: number) => `Cooling ${u}`,
    power: "Power to racks",
    utility: "Utility power",
    switchgear: "Switchgear",
    ups: "UPS batteries",
    generator: "Generator",
    mmr: "Meet-me room",
    security: "Security entrance",
    phone: "Your phone",
    backup: "Second data center",
    backupFar: "Second data center, far away",
    hall: "Data hall",
  },

  diagramStatus: {
    on: "On",
    out: "Out",
    onUtility: "On utility",
    switching: "Switching over",
    onGenerator: "On generator",
    carrying: "Carrying the load",
    recharging: "Recharging",
    charged: "Charged",
    running: "Running",
    starting: "Starting",
    standby: "Standby",
    stopped: "Stopped",
    internetIn: "Internet comes in",
    farAway: "Far away",
    photoHere: "Your photo is here",
  },

  diagram: {
    label: "Floor plan of a data center",
    legend: "Blue arrows are cold air, red arrows are hot air.",
    selected: (name: string) => `Selected: ${name}.`,
    everyBox: "Every box is a button, and every rack opens.",
    rackAria: (row: string, n: number, temp: number | null, open: boolean) =>
      `${row}, rack ${n}${temp === null ? "" : `, ${temp} degrees`}${open ? ", open" : ""}`,
    rackHeading: (which: string) => `Inside ${lower(which)}`,
    switchUnit: "Switch",
    serverUnit: (n: number) => `Server ${n}`,
    pdu: "Power strip",
  },

  stage: {
    label:
      "A cutaway data center: rows of server racks with cold and hot aisles, cooling units, a power yard with batteries and a generator, and the room where the internet comes in",
  },
} as const;
