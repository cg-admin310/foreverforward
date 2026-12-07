// Every word a learner sees in the speed lab, in one place so it can be
// reviewed and translated without touching the scene code. Plain strings, or
// small functions where a number has to be dropped in.
//
// The lab runs in a course for teens and a course for adults. Where the two
// need different words (who "you" are, whose match it is), the string is keyed
// by audience.

import type { ActivityId, Audience, PlanId } from "./model";

/** The line every delay explanation ends on. */
const FASTER_PLAN = "More speed won't fix it. Pause the transfer or turn on traffic priority.";

export const COPY = {
  title: "The speed lab",
  why: "Before you pay for a faster plan, find out if it would fix anything.",
  takeaway: "Run a speed test, then pause one download and run it again.",

  units: {
    mbps: "Mbps",
    gbps: "Gbps",
  },

  time: {
    never: "never",
    seconds: (n: number) => `about ${n} second${n === 1 ? "" : "s"}`,
    minutes: (n: number) => `about ${n} minute${n === 1 ? "" : "s"}`,
    hours: (h: number, m: number) => `about ${h} hour${h === 1 ? "" : "s"}${m ? ` ${m} min` : ""}`,
  },

  /** "a", "a and b", "a, b and c". */
  list: (items: string[]) =>
    items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`,

  plans: {
    basic: { name: "Basic", note: "A common starter plan. Upload is a tenth of download." },
    cable: {
      name: "Fast cable",
      note: "Five times the download, but upload barely moves. Most cable plans look like this.",
    },
    fiber: {
      name: "Fiber",
      note: "Light through glass. Upload matches download. Cable rarely offers that.",
    },
  } satisfies Record<PlanId, { name: string; note: string }>,

  // `short` is the name on a label. `noun` is the same thing inside a
  // sentence, after "the".
  activities: {
    game: {
      short: "Game download",
      noun: "game download",
      label: { teen: "Download a 100 GB game to the PS5", adult: "Kids download a 100 GB game to the console" },
    },
    post: {
      short: "Posting a video",
      noun: "video upload",
      label: { teen: "Post a 1-minute TikTok", adult: "Someone posts a 1-minute video" },
    },
    live: {
      short: "Live stream",
      noun: "live stream",
      label: { teen: "Go live on stream in 1080p", adult: "Someone goes live in 1080p" },
    },
    show: {
      short: "4K show",
      noun: "4K show",
      label: { teen: "Stream a show in 4K", adult: "A show streaming in 4K" },
    },
    call: {
      short: "Video call",
      noun: "video call",
      label: { teen: "Video call with friends", adult: "Your video call for work" },
    },
    match: {
      short: "Online match",
      noun: "online match",
      label: { teen: "Play an online match", adult: "Someone playing an online match" },
    },
  } satisfies Record<ActivityId, { short: string; noun: string; label: Record<Audience, string> }>,

  status: {
    done: (time: string) => `Done in ${time}`,
    waiting: "Waiting for room on the line",
    matchLag: (ms: number) => `Lagging: about ${ms} ms delay`,
    matchSmooth: (ms: number) => `Smooth: about ${ms} ms delay`,
    fine: {
      live: "Streaming smoothly",
      show: "Playing in 4K",
      call: "Clear",
      match: "Smooth",
    } as Record<string, string>,
    starved: {
      live: "Dropping frames",
      show: "Buffering, dropping to lower quality",
      call: "Freezing and choppy",
      match: "Lagging",
    } as Record<string, string>,
    off: "Off",
  },

  /** What one activity needs, for the hover card in 3D and the Diagram. */
  needs: {
    allDown: "Takes all the download it can get",
    allUp: "Takes all the upload it can get",
    steady: (down: string | null, up: string | null) =>
      down && up ? `Needs about ${down} down, ${up} up` : down ? `Needs about ${down} down` : `Needs about ${up} up`,
    pingYes: "Ping matters: yes",
    pingNo: "Ping matters: no",
    tapStart: "Tap to start it",
    tapStop: "Tap to stop it",
  },

  toolbar: {
    plan: "Internet plan",
    speeds: (down: string, up: string) => `${down} down, ${up} up`,
  },

  /** The router's one setting, as a button on the stage. */
  actions: {
    priority: (on: boolean) => `Traffic priority: ${on ? "on" : "off"}`,
  },

  /** What to do next, in one line above the stage. */
  prompts: {
    startGame: "Start the game download.",
    quiet: "Stop everything else, so the game has the line to itself.",
    changePlan: { "3d": "Tap a lane to change the plan.", diagram: "Pick another plan to time it again." },
    callAndGame: "Start your call and the game download together.",
    matchAndGame: "Play a match while the game downloads.",
    priorityOff: "Turn traffic priority off to see the problem.",
    guessFiber: "Make your guess, then switch to Fiber.",
    fiber: "Switch to Fiber.",
    fixCall: "Unfreeze the call without changing plans.",
    fixMatch: "Fix the lag without changing plans.",
    freezeAgain: "Freeze the call again: call plus game download.",
    lagAgain: "Make the match lag again: match plus game download.",
    liveAndPost: "Go live and post a video at the same time.",
    fixFrames: "Stop the dropped frames while still live and posting.",
    explore: "Try things at once and watch the delay.",
    fast: { adult: "Unfreeze the call without changing plans. One try.", teen: "Fix the lag without changing plans. One try." },
  },

  /** Verdicts and heads-ups on the stage, one plain sentence each. */
  notices: {
    noisy: "Other things share the line, so that's not a fair time. Stop them to time the game.",
    timed: (plan: string, time: string) => `On a quiet line, ${plan} downloads the game in ${time}.`,
    stillFrozen: "Still frozen on Fiber. The download fills even 1 Gbps, so the call still waits behind it.",
    stillLagging: "Still lagging on Fiber. The download fills even 1 Gbps, so your match still waits behind it.",
    planNoFix: "A new plan didn't fix it: the download fills any line. Pause it, or turn on traffic priority.",
    hangUp: { adult: "Hanging up isn't a fix. Keep the call on and free up the line.", teen: "Quitting the match isn't a fix. Keep playing and free up the line." },
    notFixed: "That didn't fix it. The game download is still filling the line.",
    framesDropped: "Frames dropped: the stream and the upload are splitting too little upload.",
    fixed: (why: string) => `Fixed on the same plan. ${why}`,
    fastStart: {
      adult: "Your call is frozen on Fiber, at 1 Gbps. Fix it without changing plans: one try.",
      teen: "Your match lags on Fiber, at 1 Gbps. Fix it without changing plans: one try.",
    },
    fastNoProof: "This round no longer counts as proof, but keep going.",
  },

  /** What "Show me" says while it points at the next thing. */
  hints: {
    device: (thing: string) => `Tap the glowing ${thing} to start or stop it.`,
    lane: "Tap a lane, or pick a plan above, to change the plan.",
    fix: "Pause the game download, or turn on traffic priority at the bottom of the stage.",
    fixFrames: "Turn on traffic priority, or pick a plan with more upload.",
    explore: "Start a few things at once and watch the delay meter.",
  },

  /** The one setting on the router: traffic priority. */
  router: {
    heading: "On your router",
    toggle: "Turn on traffic priority",
    off: "Many routers call it QoS or Smart Queue.",
    on: "On. Calls, matches and streams go first.",
  },

  panel: {
    title: (plan: string, down: string, up: string) => `${plan}: ${down} down, ${up} up`,
    happening: "Happening at home right now",
    disclaimer: "Speeds are typical, rounded figures. Real ones vary by app, device and time of day.",

    /** Shown when something that was squeezed is running well again and the plan didn't change. */
    fixed: {
      title: "Fixed. Same plan, same price.",
      priority: (things: string, hog: string) =>
        `Your router now sends the ${things} first and holds the ${hog} back a little.`,
      slower: (hog: string, before: string, after: string) =>
        `The ${hog} now finishes in ${after} instead of ${before}.`,
      pause: (hog: string) =>
        `With the ${hog} paused, the line has room again and nothing waits behind it. Run it later, when nobody needs the line.`,
      other: "With less running at once, there's enough line to go around.",
      transfers: "big transfers",
    },

    insight: {
      laneDownload: "download",
      laneUpload: "upload",
      liveStarved: (planUp: string, others: string, got: string) =>
        `Going live in 1080p needs about 6 Mbps of upload, every second. It's sharing ${planUp} with the ${others}, so it gets ${got} and drops frames. Pause the upload, turn on traffic priority, or get more upload.`,
      lag: {
        teen: (hog: string, lane: string, base: number, now: number) =>
          `Your delay jumped, not your speed. The ${hog} fills the whole ${lane} lane, so your match's packets wait behind it: ${base} ms became ${now} ms. ${FASTER_PLAN}`,
        adult: (hog: string, lane: string, base: number, now: number) =>
          `The delay jumped, not the speed. The ${hog} fills the whole ${lane} lane, so the match's packets wait behind it: ${base} ms became ${now} ms. ${FASTER_PLAN}`,
      } satisfies Record<Audience, (hog: string, lane: string, base: number, now: number) => string>,
      callLate: (hog: string, lane: string, base: number, now: number) =>
        `The call has its speed but lost its timing. The ${hog} fills the ${lane} lane, so the call's packets wait and arrive late: ${base} ms became ${now} ms. ${FASTER_PLAN}`,
      /** The same freeze, when the queue is in the upload lane: the small number on most plans. */
      callLateUpload: (hog: string, cap: string) =>
        `The call has its speed but lost its timing. The ${hog} fills the upload lane, only ${cap} on this plan, so the call's packets wait. Pause the upload, turn on traffic priority, or get much more upload.`,
      callStarved:
        "The video call needs about 3 Mbps each way. It's being squeezed, so faces freeze and voices cut out.",
      showCrowded: (hog: string, got: string) =>
        `A 4K show needs about 15 Mbps, steady. The ${hog} opens many connections and each takes a share, so the show gets about ${got} and buffers. Pause the download or turn on traffic priority. A faster plan helps too.`,
      showStarved:
        "The 4K show needs about 15 Mbps, steady. It isn't getting it, so the picture drops to a lower quality or stops to buffer.",
      waiting: (things: string, cap: string, lane: string, hog: string) =>
        `The ${things} use the whole ${cap} ${lane}, and traffic priority sends them first. The ${hog} waits until one of them stops. On this plan, ${lane} is the number that's too small.`,
      post: {
        teen: (plan: string, time: string) =>
          `Posting is an upload: the video goes from your phone to the app's servers. On ${plan}, a one-minute video (about 50 MB) goes up in ${time}. Most plans keep upload small.`,
        adult: (plan: string, time: string) =>
          `Posting is an upload: the video goes from the phone to the app's servers. On ${plan}, a one-minute video (about 50 MB) goes up in ${time}. Most plans keep upload small.`,
      } satisfies Record<Audience, (plan: string, time: string) => string>,
      sent: (plan: string, time: string) =>
        `Sent. On ${plan}, the one-minute video went up in ${time}. That's too quick to slow anything else down.`,
      game: (speed: string, mb: number, time: string) =>
        `Plans are sold in megabits (Mbps); files in bytes, and a byte is 8 bits. So ${speed} moves about ${mb} megabytes a second, and the 100 GB game takes ${time} on a quiet line.`,
      /** Added for adults, who decide when the download runs. */
      gameWhen: "Run it overnight, when nobody needs the line.",
      match:
        "An online match barely uses any speed, under 1 Mbps. What it needs is low delay, so every move reaches the server fast.",
      live: "Going live is a steady upload. The stream has to leave your house as fast as it's being recorded, every second, or viewers see it stall.",
      call: "A video call needs about 3 Mbps each way, and low delay so faces and voices arrive on time. Right now it has both.",
      show: "A 4K show needs about 15 Mbps of download, steady. It loads a few seconds ahead, so a little delay doesn't hurt it.",
      priorityOn:
        "Traffic priority is on (often called QoS or Smart Queue). The router sends calls, matches and streams first. Big transfers take what's left and finish a little later.",
      priorityOff:
        "Traffic priority is off. Everything shares the line as it comes, and a big transfer fills whatever it's given.",
    },
  },

  // Each task ticks only when the lab has seen the result, not when a button is pressed.
  tasks: {
    teen: {
      times: "Time the game on a quiet line, every plan",
      creator: "Drop frames going live, then stop the drops",
      lag: "Lag on Fiber? Fix it without changing plans",
    },
    adult: {
      times: "Time the game on a quiet line, every plan",
      faster: "Freeze your call, then try it on Fiber",
      call: "Unfreeze your call without changing plans",
    },
  },

  /** What the learner did, for the "What you just proved" card. */
  proofs: {
    /** "about 2 hours 13 min on Basic" */
    timePart: (time: string, plan: string) => `${time} on ${plan}`,
    times: {
      teen: (parts: string) => `You timed the 100 GB game on a quiet line on all three plans: ${parts}.`,
      adult: (parts: string) =>
        `You timed the 100 GB game download on a quiet line on all three plans: ${parts}. Overnight, any of them is done by morning.`,
    } satisfies Record<Audience, (parts: string) => string>,
    creator: (plan: string, up: string) =>
      `Your stream dropped frames while you posted. Then you went live and posted at once on ${plan} (${up} of upload) without a dropped frame.`,
    /** "I know this. Prove it": one try at the fix, which ticks all three. */
    fast: {
      times: "You proved it straight away: you knew a big download takes whatever line it gets, on any plan.",
      faster: "You proved it straight away: you saw your call frozen on Fiber at 1 Gbps, so speed wasn't the problem.",
      creator: "You proved it straight away: you knew everything at home shares one line, so one big transfer squeezes the rest.",
      fix: (what: string, how: string) => `You proved it straight away: first try, you fixed the ${what} on Fiber by ${how}.`,
    },
    faster: (speed: string, ms: number) =>
      `You froze your work call with the game download, and it stayed frozen on Fiber at ${speed}, with the delay at ${ms} ms.`,
    call: (plan: string, how: string) => `You unfroze your work call on ${plan} by ${how}, without paying for a faster plan.`,
    lag: (ms: number, plan: string, how: string) =>
      `You saw the match lag at ${ms} ms even on Fiber, then fixed it on ${plan} by ${how}.`,
    /** Added when the fix brought the delay down. */
    delay: (before: number, after: number) => `The delay dropped from ${before} to ${after} ms.`,
    how: {
      priority: "turning on traffic priority",
      pause: (thing: string) => `pausing the ${thing}`,
      off: (thing: string) => `turning off the ${thing}`,
    },
  },

  /** The guess before the learner sees the line on Fiber. */
  predict: {
    question: {
      teen: "The game download makes your match lag. Will a faster plan fix it?",
      adult: "The game download freezes your call. Will a faster plan fix it?",
    } satisfies Record<Audience, string>,
    options: [
      { id: "any", label: "Yes, any faster plan" },
      { id: "fiber", label: "Only Fiber" },
      { id: "none", label: "No plan fixes it" },
    ],
    answer: "none",
    explain: {
      teen: "The download fills whatever line it gets, even 1 Gbps, so your match's packets still wait. Pausing it or turning on traffic priority fixes lag.",
      adult:
        "The download fills whatever line it gets, even 1 Gbps, so the call's packets still wait. Pausing it or turning on traffic priority fixes the call, for free.",
    } satisfies Record<Audience, string>,
  },

  meters: {
    download: "Download",
    upload: "Upload",
    inUse: (used: string, cap: string) => `${used} of ${cap} in use`,
    /** On a phone: "98 / 100 Mbps". */
    inUseShort: (used: string, cap: string) => `${used} / ${cap}`,
    downShort: "Down",
    upShort: "Up",
    ping: (ms: number) => `Delay (ping): about ${ms} ms`,
    // Short, so the delay line stays on one line on a phone.
    waiting: "Packets are waiting",
    priority: "Traffic priority on",
  },

  scene3d: {
    aria: (down: string, up: string) =>
      `A cutaway of a home. The internet line comes in from the street with ${down} download and ${up} upload, through the wall to the router, which feeds six devices across the living room, the office and the gaming room. Tap a device to start or stop it, or tap a lane to change plan.`,
    internet: "The internet",
    router: "Your router",
    priority: "Traffic priority on",
    download: (speed: string) => `Download ${speed}`,
    upload: (speed: string) => `Upload ${speed}`,
    nextPlan: (plan: string) => `Tap for ${plan}`,
    tapLane: "Tap a lane to change the plan",
    off: "off",
    delay: (ms: number) => `Delay ${ms} ms`,
    waiting: "Packets waiting",
  },

  diagram: {
    hint: "Press a device to start or stop it. Press a lane to switch plans.",
    internet: "The internet",
    router: "Your router",
    lane: (name: string, cap: string, used: string, next: string) =>
      `${name} lane: ${cap}, ${used} in use. Press to switch to ${next}.`,
    delay: (ms: number) => `Delay ${ms} ms`,
    delayHigh: "Packets are waiting in line",
    delayLow: "No waiting",
    delayPriority: "Calls and matches go first",
    sharedBy: "Shared by everything at home",
    device: (name: string, state: string, needs: string, ping: string) => `${name}: ${state}. ${needs}. ${ping}.`,
    squeezedTitle: "Squeezed right now",
    squeezedNone: "Nothing is squeezed right now.",
  },
};

/** The card a learner can show someone when the checklist is done. The line under it is their own proof. */
export const SHARE = {
  headline: {
    teen: "Fixed my lag without a faster plan",
    adult: "Unfroze the call without a faster plan",
  } satisfies Record<Audience, string>,
};
