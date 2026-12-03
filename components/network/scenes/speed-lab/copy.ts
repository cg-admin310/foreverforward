// Every word a learner sees in the speed lab, in one place so it can be
// reviewed and translated without touching the scene code. Plain strings, or
// small functions where a number has to be dropped in.
//
// The lab runs in a course for teens and a course for adults. Where the two
// need different words (who "you" are, whose match it is), the string is keyed
// by audience.

import type { ActivityId, Audience, PlanId } from "./model";

/** The line every delay explanation ends on. */
const FASTER_PLAN =
  "A faster plan often won't fix it: a big transfer fills whatever line you give it. Pause it, or turn on your router's traffic priority.";

export const COPY = {
  title: "The speed lab",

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
        `A 1080p stream needs about 6 Mbps of upload, every second. Right now it's sharing a ${planUp} upload with the ${others}. Each one gets an equal share, so the stream gets ${got} and drops frames. Viewers see it freeze. Pause the video upload, turn on your router's traffic priority, or pick a plan with more upload.`,
      lag: {
        teen: (hog: string, lane: string, base: number, now: number) =>
          `Your speed didn't drop. Your delay did. The ${hog} is filling your whole ${lane} lane, so every packet waits in line behind it, including the tiny ones your match sends. Delay jumped from about ${base} to ${now} thousandths of a second, and that's lag. ${FASTER_PLAN}`,
        adult: (hog: string, lane: string, base: number, now: number) =>
          `The speed didn't drop. The delay did. The ${hog} is filling the whole ${lane} lane, so every packet waits in line behind it, including the tiny ones the match sends. Delay jumped from about ${base} to ${now} thousandths of a second, and that's lag. ${FASTER_PLAN}`,
      } satisfies Record<Audience, (hog: string, lane: string, base: number, now: number) => string>,
      callLate: (hog: string, lane: string, base: number, now: number) =>
        `Your call still gets the speed it needs. What it lost is timing. The ${hog} is filling the whole ${lane} lane, so the call's packets wait in line behind it and some arrive too late to use. Faces freeze and voices cut out. Delay went from about ${base} to ${now} thousandths of a second. ${FASTER_PLAN}`,
      /** The same freeze, when the queue is in the upload lane: the small number on most plans. */
      callLateUpload: (hog: string, cap: string) =>
        `Your call still gets the speed it needs. What it lost is timing. The ${hog} is filling the whole upload lane, and upload is the small number on this plan: ${cap}. The call's packets wait in line behind it, so faces freeze and voices cut out. Pause the upload, turn on your router's traffic priority, or pick a plan with much more upload.`,
      callStarved:
        "The video call needs about 3 Mbps each way. It's being squeezed, so faces freeze and voices cut out.",
      showCrowded: (hog: string, got: string) =>
        `The 4K show needs about 15 Mbps, steady. A ${hog} opens several connections at once and each one takes a share of the line, so the show is left with about ${got}. The picture drops to a lower quality or stops to buffer. Pause the download, or turn on your router's traffic priority. More download speed also fixes this one, because speed is what the show is short of.`,
      showStarved:
        "The 4K show needs about 15 Mbps, steady. It isn't getting it, so the picture drops to a lower quality or stops to buffer.",
      waiting: (things: string, cap: string, lane: string, hog: string) =>
        `The ${things} use the whole ${cap} ${lane}, and traffic priority sends them first. The ${hog} waits until one of them stops. On this plan, ${lane} is the number that's too small.`,
      post: {
        teen: (plan: string, time: string) =>
          `Posting is an upload: the video leaves your phone and goes up to the app's servers. On ${plan}, a one-minute video of about 50 MB goes up in ${time}. Upload speed is the number most plans keep small.`,
        adult: (plan: string, time: string) =>
          `Posting is an upload: the video leaves the phone and goes up to the app's servers. On ${plan}, a one-minute video of about 50 MB goes up in ${time}. Upload speed is the number most plans keep small.`,
      } satisfies Record<Audience, (plan: string, time: string) => string>,
      sent: (plan: string, time: string) =>
        `Sent. On ${plan}, the one-minute video went up in ${time}. That's too quick to slow anything else down.`,
      game: (speed: string, mb: number, time: string) =>
        `Plans are sold in megabits per second (Mbps). Files are measured in bytes, and one byte is eight bits. So ${speed} moves about ${mb} megabytes a second, and the 100 GB game finishes in ${time}. Real downloads run a little slower than the plan says.`,
      /** Added for adults, who decide when the download runs. */
      gameWhen: "While it runs, it takes all the download it can get. Start it when nobody needs the line, like overnight.",
      match:
        "An online match barely uses any speed, under 1 Mbps. What it needs is low delay, so every move reaches the server fast.",
      live: "Going live is a steady upload. The stream has to leave your house as fast as it's being recorded, every second, or viewers see it stall.",
      call: "A video call needs about 3 Mbps each way, and low delay so faces and voices arrive on time. Right now it has both.",
      show: "A 4K show needs about 15 Mbps of download, steady. It loads a few seconds ahead, so a little delay doesn't hurt it.",
      priorityOn:
        "Traffic priority is on. Many routers call it QoS or Smart Queue. The router sends calls, matches and streams first. Big transfers take what's left and finish a little later.",
      priorityOff:
        "Traffic priority is off. Everything shares the line as it comes, and a big transfer fills whatever it's given.",
    },
  },

  // Each task ticks only when the lab has seen the result, not when a button is pressed.
  tasks: {
    teen: {
      times: "Time the 100 GB game on all three plans",
      creator: "Go live and post a video at the same time, with no dropped frames",
      lag: "Make the online match lag, try it on Fiber, then fix it without changing plans",
    },
    adult: {
      times: "Time the game download on all three plans",
      faster: "Freeze your call with the game download, then try it on Fiber",
      call: "Make your work call freeze, then fix it without changing plans",
    },
  },

  /** What the learner did, for the "What you just proved" card. */
  proofs: {
    /** "about 2 hours 13 min on Basic" */
    timePart: (time: string, plan: string) => `${time} on ${plan}`,
    times: {
      teen: (parts: string) => `You timed the 100 GB game on all three plans: ${parts}.`,
      adult: (parts: string) =>
        `You timed the 100 GB game download on all three plans: ${parts}. Overnight, any of them is done by morning.`,
    } satisfies Record<Audience, (parts: string) => string>,
    creator: (plan: string, up: string) =>
      `You went live and posted a video at the same time on ${plan}, with ${up} of upload, and the stream didn't drop a frame.`,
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
      teen: "The download fills whatever line it gets, even 1 Gbps, so your match's packets still wait behind it. Pausing the download or turning on traffic priority is what fixes lag.",
      adult:
        "The download fills whatever line it gets, even 1 Gbps, so the call's packets still wait behind it. Pausing the download or turning on traffic priority is what unfreezes the call, and neither costs a thing.",
    } satisfies Record<Audience, string>,
  },

  meters: {
    download: "Download",
    upload: "Upload",
    inUse: (used: string, cap: string) => `${used} of ${cap} in use`,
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
