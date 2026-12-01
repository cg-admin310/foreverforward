// Every word a learner sees in the speed lab, in one place so it can be
// reviewed and translated without touching the scene code. Plain strings, or
// small functions where a number has to be dropped in.

import type { ActivityId, Audience, PlanId } from "./model";

export const COPY = {
  title: "The speed lab",

  units: {
    mbps: "Mbps",
    gbps: "Gbps",
  },

  time: {
    never: "never",
    seconds: (n: number) => `about ${n} seconds`,
    minutes: (n: number) => `about ${n} minutes`,
    hours: (h: number, m: number) => `about ${h} hour${h === 1 ? "" : "s"}${m ? ` ${m} min` : ""}`,
  },

  plans: {
    basic: { name: "Basic", note: "A common starter plan. Upload is a tenth of download." },
    cable: {
      name: "Fast cable",
      note: "Five times the download, but upload barely moves. Most cable plans look like this.",
    },
    fiber: {
      name: "Fiber",
      note: "Light through glass. Upload matches download, which is rare and is what creators want.",
    },
  } satisfies Record<PlanId, { name: string; note: string }>,

  activities: {
    game: {
      short: "Game download",
      label: { teen: "Download a 100 GB game to the PS5", adult: "Kids download a 100 GB game to the console" },
    },
    post: {
      short: "Posting a video",
      label: { teen: "Post a 1-minute TikTok", adult: "Someone posts a 1-minute video" },
    },
    live: {
      short: "Live stream",
      label: { teen: "Go live on stream in 1080p", adult: "Someone goes live in 1080p" },
    },
    show: {
      short: "4K show",
      label: { teen: "Stream a show in 4K", adult: "A show streaming in 4K" },
    },
    call: {
      short: "Video call",
      label: { teen: "Video call with friends", adult: "Your video call for work" },
    },
    match: {
      short: "Online match",
      label: { teen: "Play an online match", adult: "Someone playing an online match" },
    },
  } satisfies Record<ActivityId, { short: string; label: Record<Audience, string> }>,

  status: {
    done: (time: string) => `Done in ${time}`,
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

  panel: {
    title: (plan: string, down: string, up: string) => `${plan}: ${down} down, ${up} up`,
    happening: "Happening at home right now",
    disclaimer: "Speeds are typical, rounded figures. Real ones vary by app, device and time of day.",
    and: " and ",
    insight: {
      liveStarved: (planUp: string, others: string, got: string) =>
        `A 1080p stream needs about 6 Mbps of upload, every second. Right now it's sharing a ${planUp} upload with the ${others}. Each one gets an equal share, so the stream gets ${got} and drops frames. Viewers see it freeze. Pause the upload, or pick a plan with more upload.`,
      hogDownload: "game download",
      hogUpload: "video upload",
      laneDownload: "download",
      laneUpload: "upload",
      lag: (hog: string, lane: string, base: number, now: number) =>
        `Your speed didn't drop. Your delay did. The ${hog} is using your whole ${lane}, so every packet waits in line behind it, including the tiny ones your match sends. Delay jumped from about ${base} to ${now} thousandths of a second, and that's lag. A faster plan won't fix it: the ${hog} just fills that too. Pause it while you play.`,
      showStarved:
        "The 4K show needs about 15 Mbps steady. It isn't getting it, so the picture drops to a lower quality or stops to buffer.",
      callStarved:
        "The video call needs about 3 Mbps each way. It's being squeezed, so faces freeze and voices cut out.",
      post: (plan: string, time: string) =>
        `Posting is an upload: the video leaves your phone and goes up to the app's servers. On ${plan}, a one-minute video of about 50 MB goes up in ${time}. Upload speed is the number most plans keep small.`,
      game: (speed: string, mb: number, time: string) =>
        `Plans are sold in megabits per second (Mbps). Files are measured in bytes, and one byte is eight bits. So ${speed} moves about ${mb} megabytes a second, and the 100 GB game finishes in ${time}. Real downloads run a little slower than the plan says.`,
      match:
        "An online match barely uses any speed, under 1 Mbps. What it needs is low delay, so every move reaches the server fast.",
      live: "Going live is a steady upload. The stream has to leave your house as fast as it's being recorded, every second, or viewers see it stall.",
    },
  },

  tasks: {
    times: "Time the 100 GB game on all three plans",
    creator: "Go live and post a video at the same time, with no dropped frames",
    lag: "Make the online match lag, then fix it without changing plans",
  },

  meters: {
    download: "Download",
    upload: "Upload",
    inUse: (used: string, cap: string) => `${used} of ${cap} in use`,
    ping: (ms: number) => `Delay (ping): about ${ms} ms`,
  },

  scene3d: {
    aria: (down: string, up: string) =>
      `An internet line with ${down} download and ${up} upload feeding six devices at home. Tap a device to start or stop it, or tap a lane to change plan.`,
    internet: "The internet",
    router: "Your router",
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
    sharedBy: "Shared by everything at home",
    device: (name: string, state: string, needs: string, ping: string) => `${name}: ${state}. ${needs}. ${ping}.`,
    squeezedTitle: "Squeezed right now",
    squeezedNone: "Nothing is squeezed right now.",
  },
};
