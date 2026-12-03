// Every learner-facing word in the "Inside a data center" scene that isn't
// content about the building itself, grouped by where it shows up. Plain and
// short, so it can be translated later. What each part of the building does,
// the jobs that look after it, and the photo's trip are content and live in
// model.ts.

const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export const COPY = {
  title: "Inside a data center",

  toolbar: {
    sendPhoto: "Send a photo",
    sendAnother: "Send another photo",
    /** The button that starts each incident of the practice shift. */
    start: {
      power: "Start the shift: the grid fails",
      cooling: "Next: a cooling unit fails",
      drive: "Next: a drive fails",
    },
    retry: "Try that incident again",
    again: "Run the shift again",
    predictFirst: "Make your prediction first",
    hint: "Tap anything to see its job",
  },

  tasks: {
    power: "Keep the servers up through a power cut",
    cooling: "Stop a row from overheating",
    drive: "Find and swap a failed drive",
  },

  /** What the learner did, for the "What you just proved" card. */
  proofs: {
    power: (left: string) =>
      `You moved the load onto the generator with ${left} left on the batteries, then switched back to utility power when it returned. Not one server went dark.`,
    coolingSpare: (unit: number, row: string, peak: number) =>
      `When cooling unit ${unit} failed, you brought the spare cooling unit online. ${row}'s inlet air peaked at ${peak}°F, under the 90°F servers are built for.`,
    coolingMove: (unit: number, hot: string, cool: string, peak: number) =>
      `When cooling unit ${unit} failed, you moved the work from ${lower(hot)} onto ${lower(cool)}. ${hot}'s inlet air peaked at ${peak}°F, under the 90°F servers are built for.`,
    drive: (rack: string, server: number) =>
      `You found the amber fault light on ${lower(rack)}, swapped the failed drive in server ${server}, and it rebuilt from the copies. The data on it was never at risk: a copy was already in a second building.`,
  },

  /** Asked before the first power cut. */
  predict: {
    question: "If the power fails, what keeps the servers running for the first few seconds?",
    options: [
      { id: "generator", label: "The generator" },
      { id: "ups", label: "The UPS batteries" },
      { id: "nothing", label: "Nothing: they blink off" },
    ],
    answer: "ups",
    explain:
      "The batteries take over in the same instant, with no gap. But they only last minutes, so the generator has to start and take the load before they run down.",
  },

  panel: {
    introTitle: "You're running the floor tonight",
    intro:
      'When an app saves something "to the cloud," it lands on computers in a building like this: rows of servers, kept cool, powered every second, and wired to the internet. Tonight you keep them running.',
    introHow:
      "Start by sending a photo and following it in, so you know where things are. Then start the shift: three incidents, one at a time. Tap anything to see its job.",
    speed: "The shift runs fast here: every second on screen is six seconds in the building.",
    shiftDoneTitle: "Shift over",
    shiftDone:
      "Three incidents, and nothing went dark. That's the job: plan for the bad day, then handle it calmly when it comes.",
    careerHeading: "The job that looks after it",
    stepsHeading: "What to do",
  },

  /** The power cut. */
  power: {
    title: "The grid just failed",
    happened:
      "The utility feed dropped. The UPS batteries took over in the same instant, so not one server blinked. That part happens on its own.",
    manual:
      "In most buildings the transfer to the generator happens on its own, and the operator checks it did. Tonight the switchgear is set to manual for maintenance, so it waits for you.",
    steps: [
      "Check the generator is running steady (tap the generator)",
      "Move the load to the generator (tap the switchgear)",
      "Switch back to utility power once it returns",
    ],
    watch: "Watch the battery countdown on the floor: if it reaches zero first, every server goes dark.",
    movedTitle: "The generator has the load",
    moved: (left: string) =>
      `You moved the load with ${left} left on the batteries. They're recharging from the generator now, ready for next time. Wait for the utility to come back.`,
    backTitle: "The utility is back",
    back: "Later in the shift the utility comes back and holds steady. Switch the building back at the switchgear.",
    doneTitle: "Back on utility power",
    done: (left: string) =>
      `The load moved to the generator with ${left} of battery to spare, and back to the utility once it held steady. The generator runs a few minutes with no load to cool down, then stops.`,
    lostTitle: "The batteries ran out",
    lost: "The batteries ran down before the load moved to the generator, and every server lost power at once. Every app on them went down.",
    lostTry: "Next time: confirm the generator as soon as it's running, then go straight to the switchgear.",
  },

  /** The failed cooling unit. */
  cooling: {
    title: (row: string) => `${row} is heating up`,
    happened: (row: string) =>
      `An alarm: the air going into the servers in ${lower(row)} is getting warmer. Servers are happiest under about 80°F and are built to take up to about 90°F. Past that, they slow down and shut themselves off.`,
    ask: "Find out why, then fix it: bring the spare cooling unit online, or move the work onto the row that's still cool. Idle servers make far less heat.",
    doneTitle: "Cool again",
    doneSpare: (unit: number, row: string, peak: number) =>
      `The spare took over from cooling unit ${unit}. ${row} peaked at ${peak}°F and is cooling back down, so a facilities technician can fix the failed unit without a rush.`,
    doneMove: (hot: string, cool: string, peak: number) =>
      `The work moved onto ${lower(cool)}. ${hot} peaked at ${peak}°F, and its idle servers are cooling off while a facilities technician fixes the unit.`,
    lostTitle: (row: string) => `${row} got too hot`,
    lost: (row: string) =>
      `The air into ${lower(row)} reached 90°F. The servers protected themselves by slowing down and then shutting off, so the apps on that row went down.`,
    lostTry: "Next time: find the cooling unit whose fan has stopped, then act before the air passes 80°F.",
  },

  /** The failed drive. */
  drive: {
    title: "A drive has failed",
    happened:
      "One of the drives in a server stopped working. This building puts a status light on top of every rack, so trouble shows from across the floor: look for the amber one.",
    ask: "Find the rack, open it, and swap the failed drive. Drives slide out of the front of a server while it keeps running.",
    rebuildingTitle: "Rebuilding",
    rebuilding:
      "The new drive is being filled in from the copies on the server's other drives. In a real building that takes hours; here it's sped up.",
    doneTitle: "Drive swapped",
    done: (rack: string, server: number, photo: boolean) =>
      `You swapped the drive in server ${server} of ${lower(rack)}. ${
        photo ? "Your photo was on that drive, and it" : "The data on it"
      } was never at risk: the server keeps copies across its other drives, and a full copy lives in a second building far away.`,
  },

  /** The panel for a piece of equipment during an incident. */
  gear: {
    genStandby: "On standby, with a full fuel tank.",
    genStarting: "Starting. It needs about fifteen seconds to reach full speed.",
    genRunning: "Running at 60 Hz and 480 volts, steady. Ready to take the load.",
    genConfirm: "Confirm it's ready",
    genConfirmed: "Confirmed: running steady and ready for the load.",
    genLoaded: "Carrying the whole building.",
    swgOnUps: "The building is on the batteries. The generator breaker is open, waiting for you.",
    swgMove: "Move the load to the generator",
    swgWaiting: "On the generator. The utility is still out.",
    swgReady: "On the generator. The utility is back and holding steady.",
    swgBack: "Switch back to utility power",
    upsCarrying: "Carrying the whole building right now. The countdown on the floor shows how long it can last.",
    upsRecharging: "Recharging from the generator, ready for next time.",
    utilityOut: "Out. The electric company is working on it.",
    utilityBack: "Back, and holding steady.",
    unitFailed: (unit: number) =>
      `Stopped: fan motor fault. Cooling unit ${unit} needs a facilities technician, and that takes longer than the servers can wait.`,
    unitOk: "Running. Supply air at 64°F.",
    spareStandby:
      "On standby, ready to take over from either unit. It pushes cold air under the floor, which reaches both cold aisles.",
    spareOn: "Running: cold air is reaching both cold aisles.",
    spareAction: "Bring the spare online",
    rowHot: (row: string) => `${row} is heating up.`,
    rowCool: (row: string) => `${row}'s air is still cool.`,
    moveHere: (row: string) => `Move the work onto ${lower(row)}`,
    rackLook: "Look for the amber light on the server fronts.",
    swap: "Swap the failed drive",
  },

  /** A wrong move, said plainly. */
  wrong: {
    notReady: "Not yet: the generator is still starting. Moving the load onto it now would drop every server.",
    confirmFirst: "Check the generator first: confirm it's running steady before you move the load onto it.",
    utilityOut: "The utility is still out. Switching back now would put the building on a dead feed.",
    hotRow: (row: string) => `${row} is the row that's heating up. Moving more work onto it makes it hotter.`,
    healthy: (rack: string) => `Every drive in ${lower(rack)} is healthy. Look for the amber light.`,
  },

  /** Where to look: shown after a while in practice, or when asked for in a challenge. */
  hints: {
    powerGen: "Start at the generator (it glows): confirm it's running, then move the load at the switchgear.",
    powerSwitch: "Now the switchgear (it glows): move the load to the generator.",
    powerBack: "At the switchgear (it glows): switch back once the utility is back.",
    cooling: (unit: number, hot: string, cool: string) =>
      `Cooling unit ${unit} has stopped, so ${lower(hot)} is heating up. Bring the spare between the rows online, or move the work onto ${lower(cool)}.`,
    drive: (rack: string) => `The amber light is on ${lower(rack)} (it glows).`,
  },

  challenge: {
    title: "Run the night shift",
    rules:
      "Three incidents, in a new order every round: a power cut, a failed cooling unit and a failed drive, each somewhere new. Handle each one before the batteries run down or the air reaches 90°F.",
    rulesWrong:
      "A fix on the wrong rack, the wrong row or at the wrong moment is a wrong move. So is letting servers go dark: that incident starts over.",
    progress: (n: number, of: number) => `Incident ${n} of ${of}`,
    won: (left: string, peak: number, rack: string) =>
      `You moved the power with ${left} of battery left, kept the hot row to ${peak}°F, and swapped the drive on ${lower(rack)}.`,
    failed:
      "The shift ran past the limit. Next round: when the power fails, go generator, then switchgear. When a row heats up, look at the cooling units first. For a drive, scan the tops of the racks for amber.",
    dark: "The batteries ran out and the servers went dark. The grid has dropped again: start that incident over.",
    hot: (row: string) => `${row} reached 90°F and shut down. Its cooling has failed again: start that incident over.`,
    hint: "Show me where",
  },

  /** The live numbers on the stage. */
  readout: {
    utility: "Power: utility",
    ups: (left: string) => `Power: batteries, ${left} left`,
    generator: "Power: generator",
    dark: "Power: out",
    temp: (row: string, f: number) => `${row}: ${f}°F`,
    workMoved: ", work moved off",
    down: ", shut down",
    fault: "Drive fault: look for amber",
    rebuilding: "Drive rebuilding",
  },

  /** The card when a rack is opened. */
  rack: {
    title: "What's in a rack",
    which: (row: string, n: number) => `${row}, rack ${n}`,
    items: [
      { name: "Network switch", text: "At the top. Every server in the rack plugs into it, and it links up to the rest of the building." },
      { name: "Servers", text: "Flat computers stacked like pizza boxes, with processors, memory and drives but no screen or keyboard." },
      { name: "Status lights", text: "Blinking lights mean a server is busy reading or writing. A steady amber light tells a technician which one needs a look." },
      { name: "Power strips", text: "Two at the back, one from each power feed, so a single failure doesn't switch anything off." },
      { name: "Perforated door", text: "Holes let cold air in at the front. The hot air leaves at the back." },
    ],
    close: "Tap the rack again to close it.",
  },

  /** Short names for hover labels and the Diagram, at most four words. */
  names: {
    rack: (row: string, n: number) => `${row}, rack ${n}`,
    coldAisle: "Cold aisle",
    hotAisle: "Hot aisle",
    cooling: (u: number) => `Cooling unit ${u}`,
    coolingShort: (u: number) => `Cooling ${u}`,
    spare: "Spare cooling unit",
    spareShort: "Spare cooling",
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
    battery: (left: string) => `Batteries: ${left} left`,
  },

  diagramStatus: {
    on: "On",
    out: "Out",
    onUtility: "On utility",
    onBatteries: "On batteries",
    onGenerator: "On generator",
    dark: "No power",
    carrying: (left: string) => `${left} left`,
    empty: "Empty",
    recharging: "Recharging",
    charged: "Charged",
    running: "Running",
    ready: "Ready",
    loaded: "Carrying load",
    starting: "Starting",
    standby: "Standby",
    stopped: "Stopped",
    internetIn: "Internet comes in",
    farAway: "Far away",
    photoHere: "Your photo is here",
  },

  diagram: {
    label: "Floor plan of a data center",
    legend: "Blue arrows are cold air, red arrows are hot air. An amber dot is a fault light.",
    selected: (name: string) => `Selected: ${name}.`,
    everyBox: "Every box is a button, and every rack opens.",
    rackAria: (row: string, n: number, temp: number | null, open: boolean, fault: boolean) =>
      `${row}, rack ${n}${temp === null ? "" : `, ${temp} degrees`}${fault ? ", amber fault light on" : ""}${open ? ", open" : ""}`,
    rackHeading: (which: string) => `Inside ${lower(which)}`,
    switchUnit: "Switch",
    serverUnit: (n: number) => `Server ${n}`,
    serverFault: (n: number) => `Server ${n}: drive fault`,
    serverRebuild: (n: number) => `Server ${n}: rebuilding`,
    pdu: "Power strip",
  },

  stage: {
    label:
      "A cutaway data center: rows of server racks with cold and hot aisles, cooling units, a power yard with batteries and a generator, and the room where the internet comes in",
  },
} as const;

/** The result card a learner can show someone once the checklist is done (scenes/share-card.ts). */
export const SHARE = {
  headline: "Kept every server running",
};
