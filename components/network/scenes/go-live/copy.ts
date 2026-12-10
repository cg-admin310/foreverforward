// Every word a learner sees in the Go Live lab, in one place so it can be
// reviewed and translated without touching the scene code. Plain strings, or
// small functions where a number has to be dropped in. No platform or brand
// names: "the platform", "the streaming software".

import type { Fps, Link, PhaseId, Protocol, Res, SourceId } from "./model";

/** 4.5 → "4.5 Mbps", 10 → "10 Mbps", 1.03 → "1 Mbps". */
export function mbps(n: number): string {
  const v = n >= 10 ? Math.round(n) : Math.round(n * 10) / 10;
  return `${v} Mbps`;
}

/** A buffer setting: 120 → "120 ms", 1000 → "1 s". */
export function ms(n: number): string {
  return n >= 1000 ? `${n / 1000} s` : `${n} ms`;
}

/** A delay in seconds with one decimal: 700 → "0.7 s". */
export function secs(n: number): string {
  return `${(n / 1000).toFixed(1)} s`;
}

/** "1080p at 60". */
export function picture(res: Res, fps: Fps): string {
  return `${res} at ${fps}`;
}

/** "a", "a or b", "a, b or c". */
export function orList(items: string[]): string {
  return items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} or ${items[items.length - 1]}`;
}

const LINK_IN: Record<Link, string> = { wifi: "Wi-Fi", cable: "the cable" };

export const COPY = {
  title: "Go Live",
  why: "A stream that stutters loses viewers. Make yours hold all tournament.",
  takeaway: "Put the stream PC on a cable before going live, then set bitrate under three quarters of upload.",

  link: { wifi: "Wi-Fi", cable: "Cable" } satisfies Record<Link, string>,
  protocol: { rtmp: "RTMP", srt: "SRT" } satisfies Record<Protocol, string>,

  phases: {
    label: "Part of the day",
    names: { calm: "Before doors", busy: "Crowd's in", shaky: "Shaky line", final: "Prove it" } satisfies Record<PhaseId, string>,
    aria: {
      calm: "Part 1: before the doors open, 10 Mbps of upload",
      busy: "Part 2: the crowd's in and the venue Wi-Fi is crowded",
      shaky: "Part 3: the venue line is losing packets",
      final: "Prove it: the crowd and a shaky line at once",
    } satisfies Record<PhaseId, string>,
  },

  tasks: {
    fit: "Go live on a 10 Mbps upload with a clear picture and zero dropped frames.",
    busy: "The crowd's in and your upload fell. Get the stream steady again, live if you can.",
    shaky: "The line is losing packets. Keep the stream steady with the least delay.",
  },

  proofs: {
    fit: (pic: string, b: string, spare: string) =>
      `You went live in ${pic} at ${b} on a 10 Mbps upload, kept ${spare} free, and dropped no frames.`,
    busyCable: (pic: string, b: string, cable: string) =>
      `When the crowd squeezed the Wi-Fi to 4 Mbps, you ran a cable to the stream PC (${cable}). The switch cost a few seconds while the stream reconnected, then ${pic} at ${b} held.`,
    busyWifi: (pic: string, b: string) =>
      `When the crowd squeezed the Wi-Fi to 4 Mbps, you lowered the bitrate live to ${b} and ${pic} held without ending the stream.`,
    busyRestart: (pic: string, b: string) =>
      `When the crowd squeezed the Wi-Fi to 4 Mbps, you ended the stream, switched to ${pic} at ${b} and went live again. It held, but the restart cost viewers a few seconds of the stream.`,
    shaky: (buffer: string, delay: string) =>
      `With 3 of every 100 packets lost, RTMP couldn't keep up. You ended the stream, switched to SRT with a ${buffer} buffer (the shortest that held, adding about ${delay} of delay) and went live again. The restart cost viewers a few seconds.`,
    fast: {
      fit: (pic: string, b: string) => `You proved it straight away: ${pic} at ${b}, with about a quarter of the upload free.`,
      busy: (link: Link) => `You proved it straight away: with the crowd on the Wi-Fi, you streamed over ${LINK_IN[link]} and it held.`,
      shaky: (buffer: string) =>
        `You proved it straight away: SRT with a ${buffer} buffer, the shortest that held, and zero dropped frames.`,
    },
  },

  predict: {
    question: "Your upload is 10 Mbps and the stream is set to 10 Mbps. What will viewers see?",
    options: [
      { id: "smooth", label: "Smooth. It fits exactly" },
      { id: "stutter", label: "It stutters for viewers" },
      { id: "lag", label: "My game starts lagging" },
    ],
    answer: "stutter",
    explain: "Upload dips now and then. With nothing to spare, every dip drops frames for viewers. Your own game runs fine.",
    next: "Now go live and watch.",
  },

  notices: {
    phase: {
      calm: "Before the doors open: 10 Mbps of upload, all yours.",
      busy: "Doors are open. The crowd's phones joined the venue Wi-Fi, and your share fell to 4 Mbps. Fix it, live if you can.",
      shaky: "You're on the cable now. Then the venue line starts losing 3 of every 100 packets.",
      final: "One try. The crowd's in and the line is losing packets. Set everything up, then go live once.",
    } satisfies Record<PhaseId, string>,
    firstLive: "You're live. Viewers see stutters, but the game on the rig runs fine. The upload can't carry 10 Mbps through every dip.",
    live: "You're live. Watch the dropped-frames meter.",
    shouldHold: "That should hold. Keep it steady for 8 seconds.",
    over: (b: string, up: string, link: Link) =>
      `${b} won't fit in the ${up} you get over ${LINK_IN[link]}. Frames drop for every viewer, even though your game looks fine.`,
    tight: (b: string, up: string) => `${b} only just fits ${up}. Upload dips, and every dip drops frames. Leave about a quarter free.`,
    rtmpLoss: (cap: string) => `RTMP resends every lost packet and slows right down. On this line it can only push about ${cap}. Try SRT.`,
    rtmpLossLive: (cap: string) =>
      `RTMP resends every lost packet and slows right down. On this line it can only push about ${cap}. End the stream to switch to SRT.`,
    bufferShort: (buffer: string, rtt: string) =>
      `A ${buffer} buffer is too short, so resent packets arrive late. The round trip is ${rtt}, and this line needs a few of them.`,
    bufferShortLive: (buffer: string, rtt: string) =>
      `A ${buffer} buffer is too short, so resent packets arrive late. The round trip is ${rtt}. End the stream to set a longer one.`,
    serverLocked: "The server and buffer can't change while you're live. End the stream, change them, then go live again.",
    endedShaky: "Stream ended. Viewers see nothing until you're back. Set the protocol and buffer, then go live.",
    blocky: (b: string, pic: string, need: string) =>
      `${b} is too little for ${pic}. Fast action turns blocky. It needs about ${need}, or pick a smaller picture.`,
    blockyLive: (b: string, pic: string, need: string) =>
      `${b} is too little for ${pic}. Fast action turns blocky. It needs about ${need}. The picture can't change while live: end the stream to pick a smaller one.`,
    reconnect: (link: string) => `Reconnecting over ${link}. The connection dropped, so viewers see a spinner for a few seconds.`,
    pictureLocked: "The picture can't change while you're live. End the stream, change it, then go live again.",
    endedBusy: "Stream ended. Viewers see nothing until you're back. Pick a picture the bitrate keeps clear, then go live.",
    noRoom: (spare: string) => `It holds on the cable, but only ${spare} is free. Leave about a quarter of the upload for dips.`,
    bufferLong: (buffer: string, delay: string) =>
      `Steady, but a ${buffer} buffer adds ${delay} of delay. End the stream and try a shorter buffer that still holds.`,
    sources: {
      game: "Game capture puts the match into your scene. It doesn't set the bitrate. The encoder does.",
      camera: "The camera adds you to the scene. More sources don't raise the bitrate. The encoder sets it.",
      mic: "The mic is a source too. Audio uses a sliver of upload next to the video.",
    } satisfies Record<SourceId, string>,
    viewers: "Viewers get what the platform sends out. If frames drop on the way up, every one of them sees it.",
    srtOnly: "Only SRT has a buffer setting. RTMP relies on resending, with no buffer to set.",
    done: {
      fit: "Held with a clear picture and room to spare.",
      busy: "Fixed live. Viewers never lost the stream.",
      busyCable: "Steady on the cable. Viewers lost a few seconds while it reconnected.",
      busyRestart: "Steady again. Viewers lost a few seconds while you restarted.",
      shaky: "Steady on a shaky line, with the least delay.",
      final: "Held with zero dropped frames, first try.",
    },
    fastFail: (why: string) => `${why} That was your one try. Work through the three parts to finish.`,
  },

  prompts: {
    guess: "Make your guess, then go live.",
    goLive: "Go live with the crew's settings.",
    goLiveAgain: "Go live to try your settings.",
    lower: "Frames are dropping. Lower the bitrate so about a quarter of the upload stays free.",
    picture: "Now match the picture to the bitrate so it stays clear.",
    pictureLive: "Raise the bitrate, or end the stream and pick a smaller picture.",
    room: "Leave about a quarter of the upload free.",
    hold: "Hold it: zero dropped frames for 8 seconds.",
    next: (name: string) => `Next part: tap ${name} above.`,
    busy: "Lower the bitrate live, or run a cable (the stream drops a few seconds while it reconnects).",
    busyBlocky: "The bitrate fits now, but the picture's blocky. Run the cable, or end the stream and pick a smaller picture.",
    busyRestart: "Pick a picture the bitrate keeps clear, then go live again.",
    shakyRtmp: "RTMP can't keep up with lost packets. End the stream to switch to SRT.",
    shakyShort: "The buffer's too short. End the stream and set a longer one.",
    shakyLong: "Steady. End the stream and try a shorter buffer that still holds.",
    shakySet: "Switch to SRT with the shortest buffer that will hold, then go live again.",
    fast: "Set it up for a crowd and a shaky line, then go live once.",
    done: "All three done. Try other settings and watch the meters.",
  },

  hints: {
    guess: "Pick an answer on the guess card first.",
    live: { "3d": "Tap the stream PC, or press Go live at the bottom of the stage.", diagram: "Press Go live at the bottom of the stage." },
    bitrate: (up: string, room: string) => `Three quarters of ${up} is ${room}. Set the bitrate at or under that.`,
    picture: (b: string, pics: string) => `At ${b}, ${pics} stays clear in fast action.`,
    pictureLive: (b: string, pics: string) => `At ${b}, ${pics} stays clear. End the stream, pick it, then go live again.`,
    cable: {
      "3d": (cable: string) =>
        `A cable skips the crowded Wi-Fi: ${cable} instead of 4 Mbps. Switching while live drops the stream a few seconds. Tap the blue cable coil.`,
      diagram: (cable: string) =>
        `A cable skips the crowded Wi-Fi: ${cable} instead of 4 Mbps. Switching while live drops the stream a few seconds. Pick Cable under Connection.`,
    },
    protocol: { "3d": "Tap the ingest server to switch to SRT.", diagram: "Pick SRT under Protocol." },
    endFirst: { "3d": "End the stream first: tap the stream PC. Then change the server or buffer.", diagram: "Press End stream at the bottom of the stage first. Then change the server or buffer." },
    buffer: (needed: string, rtt: string) => `This line needs about ${needed} of buffer: four round trips of ${rtt}. Pick the first setting above that.`,
    shorter: "Step the buffer down one setting at a time. Stop at the last one that holds.",
    explore: "Change a setting and watch the meters.",
  },

  meters: {
    upload: "Upload",
    bitrate: "Bitrate",
    dropped: "Dropped frames",
    delay: "Delay you add",
    picture: "Picture",
    of: (b: string, up: string) => `${b} of ${up}`,
    free: (spare: string) => `${spare} free`,
    over: (by: string) => `${by} over`,
    quarter: "¾",
    held: (n: number, of: number) => `Held ${n} of ${of} s`,
    holding: "Holding",
    notLive: "Not live",
    reconnecting: "Reconnecting…",
    clear: "Clear",
    blocky: "Blocky",
    approx: (d: string) => `≈ ${d}`,
    backedUp: "backing up",
    lost: (n: number) => `${n} in 100 packets lost`,
    noLoss: "No packets lost",
  },

  panel: {
    titles: {
      calm: "Before the doors open",
      busy: "The crowd's in",
      shaky: "A shaky line",
      final: "Prove it",
    } satisfies Record<PhaseId, string>,
    intro: {
      calm: "Game, camera and mic go into a scene. The encoder turns it into video at the size, frame rate and bitrate you pick. The upload carries it to the platform.",
      busy: "The crowd's phones crowd the venue Wi-Fi: you get 4 Mbps there, 8 on a cable. Bitrate can drop live when the app is set up for it. The picture can't. Switching to a cable means a short reconnect.",
      shaky: "3 of every 100 packets are lost on the way. RTMP resends each one and slows down. SRT resends too, with a short buffer, and keeps its speed. Server and buffer only change when you're not live.",
      final: "The crowd's on the Wi-Fi and the line is losing packets. Set everything, then go live once.",
    } satisfies Record<PhaseId, string>,
    settings: "Encoder and connection",
    picture: "Picture",
    frameRate: "Frame rate",
    bitrate: "Bitrate",
    connection: "Connection",
    protocol: "Protocol",
    buffer: "Buffer",
    fps: (n: number) => `${n} fps`,
    lower: "Lower",
    raise: "Raise",
    needTitle: "What a clear picture needs (fast games)",
    protocolNote: "RTMP is how most platforms have taken streams for years. SRT is newer and does better on a shaky line. Not every platform takes it.",
    bufferNote: "A longer buffer is steadier but adds delay. The platform adds its own delay on top.",
    disclaimer: "Figures are typical and rounded.",
  },

  locked: {
    guessFirst: "Guess first",
    liveFirst: "Go live first",
    fixLive: "Fix it live",
    endToChange: "End the stream to change the picture",
    endToChangeServer: "End the stream to change the server or buffer",
    noCable: "No cable here",
    srtOnly: "SRT only",
  },

  actions: {
    goLive: "Go live",
    end: "End stream",
    next: (name: string) => `Next: ${name}`,
  },

  diagram: {
    hint: "Every setting is a button. Tab through them and press Enter or Space.",
    sources: "Sources",
    scene: "Scene",
    sceneBody: "Game, camera and mic, laid out",
    encoder: "Encoder",
    connection: "Connection",
    server: "Ingest server",
    viewers: "Viewers",
    sourceNames: { game: "Game capture", camera: "Camera", mic: "Mic" } satisfies Record<SourceId, string>,
    sourceAria: (name: string) => `${name}: what it does`,
    venue: (line: string, crowd: string) => `Venue line: ${line} up, the crowd using ${crowd}`,
    venueQuiet: (line: string) => `Venue line: ${line} up, nobody else on it`,
    viewersState: { off: "Not live", smooth: "Smooth", stutter: "Stuttering", blocky: "Smooth but blocky" },
    viewersAria: "Viewers: what they see",
  },

  scene3d: {
    aria: (b: string, up: string) =>
      `A stream desk at a tournament. The stream goes from the stream PC up to the ingest server and out to viewers, at ${b} on ${up} of upload.`,
    rig: "Game rig",
    camera: "Camera",
    mic: "Mic",
    streamPc: "Stream PC",
    drag: "Drag up or down",
    goLive: "Go live",
    end: "End stream",
    router: "Router",
    wifi: "Venue Wi-Fi",
    crowd: "Crowd's phones",
    coil: "Run the cable",
    cableIn: "Cable in",
    unplug: "Tap to unplug",
    server: (p: string) => `Ingest server · ${p}`,
    tapSwitch: "Tap to switch",
    viewers: "Viewers",
    lost: (n: number) => `Lost packets · ${n} in 100`,
    // Drawn on things in the 3D room: the sign over the desk, the stream on screen, the backdrop.
    onAir: "On air",
    screenLive: "Live",
    banner: { title: "Game Day", sub: "Teen esports tournament" },
  },

  challenge: {
    title: "Stream three venues",
    rules: "Each venue has its own connection. Go live with the best clear picture it can carry, room to spare, and no dropped frames.",
    rulesLoss: "Where packets get lost, use SRT with the shortest buffer that holds.",
    venues: {
      gym: "Rec center gym",
      library: "Library meeting room",
      hall: "Church hall",
      park: "Park, on a phone hotspot",
      cafeteria: "School cafeteria",
      center: "Community center",
      shop: "Barbershop pop-up",
    } as Record<string, string>,
    progress: (n: number, of: number) => `Venue ${n} of ${of}`,
    wifi: (n: string) => `Wi-Fi: ${n}`,
    cable: (n: string) => `Cable: ${n}`,
    noCable: "Cable: none here",
    loss: (n: number) => (n > 0 ? `Lost packets: ${n} in 100` : "Lost packets: none"),
    rtt: (n: number) => `Round trip: ${n} ms`,
    goLive: "Go live here",
    notBest: (pics: string) => `It holds, but this place can carry more. Aim for ${pics}.`,
    slowBuffer: "It holds, but the buffer is longer than it needs to be.",
    passed: (venue: string) => `${venue}: live and steady.`,
    won: "Three venues, three steady streams. You matched picture, bitrate, connection and protocol each time.",
    failed: "Time ran out. Start with the upload: take three quarters of it, then pick the biggest picture that fits.",
    hint: "Hint",
    hintText: (room: string, pics: string, srt: string | null) =>
      `Best connection, times three quarters: ${room}. That carries ${pics}.${srt ? ` ${srt}` : ""}`,
    hintSrt: (buffer: string) => `Use SRT with a ${buffer} buffer.`,
    start: "Start the clock",
    again: "New round",
  },
};

export const SHARE = {
  headline: "LIVE",
  detail: "Kept a tournament stream steady through a crowd and a shaky line.",
};
