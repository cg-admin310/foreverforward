// A live stream as numbers: what the encoder makes, what the connection can
// carry, and what happens when one doesn't fit the other.
//
// How it works, kept simple and honest:
// - Sources (game capture, camera, mic) go into a scene. The encoder turns the
//   scene into video at a resolution, a frame rate and a bitrate. The bitrate
//   is set by the encoder, not by how many sources there are.
// - The stream PC sends that video up the venue's connection to the
//   platform's ingest server, which sends it out to viewers.
// - Upload isn't steady. It dips now and then, Wi-Fi more than a cable. If the
//   bitrate is more than the upload can carry at a dip, frames are dropped and
//   the stream stutters for every viewer, while the game on the streamer's own
//   screen looks fine. Leaving about a quarter of the upload free rides out
//   the dips (HEADROOM).
// - Wi-Fi is shared air: when a crowd's phones join it, each device gets less
//   time to talk. The crowd's uploads also use some of the venue line. A cable
//   skips the crowded air, but not the shared line.
// - A clear picture needs enough bitrate for its size and frame rate, and fast
//   action needs the most. NEED holds common guidance for fast games.
// - RTMP rides on TCP: every lost packet is sent again and the sender slows
//   right down, so on a line that loses packets it can only push a little
//   (rtmpCap, the well-known Mathis estimate of TCP's rate under loss).
// - SRT also sends lost packets again, but holds back a short buffer of video
//   (often called its latency) so the resends arrive in time, and it doesn't
//   slow down. The buffer has to be a few round trips long, longer when more
//   is lost (SRT's own deployment guidance, srtMultiplier). A longer buffer is
//   steadier but adds delay.
//
// Words a learner sees come from copy.ts.

export type Res = "480p" | "720p" | "1080p";
export type Fps = 30 | 60;
export type Link = "wifi" | "cable";
export type Protocol = "rtmp" | "srt";
export type SourceId = "game" | "camera" | "mic";

export interface Settings {
  res: Res;
  fps: Fps;
  /** Video bitrate, Mbps. */
  bitrate: number;
  link: Link;
  protocol: Protocol;
  /** SRT's buffer, in milliseconds. RTMP has no such setting. */
  buffer: number;
}

export const RESOLUTIONS: Res[] = ["480p", "720p", "1080p"];
export const FRAME_RATES: Fps[] = [30, 60];
export const BITRATES = [1.5, 2, 3, 4.5, 6, 8, 10, 12];
export const BUFFERS = [120, 250, 500, 1000, 2000];
export const SOURCES: SourceId[] = ["game", "camera", "mic"];

/** Bitrate (Mbps) a picture needs to stay clear in a fast game. Common streaming guidance, rounded. */
export const NEED: Record<Res, Record<Fps, number>> = {
  "480p": { 30: 1.5, 60: 2 },
  "720p": { 30: 3, 60: 4.5 },
  "1080p": { 30: 4.5, 60: 6 },
};

/** Keep the bitrate under this share of the upload: about a quarter stays free for dips. */
export const HEADROOM = 0.75;
/** How far upload dips below its usual level, at worst. */
export const WOBBLE: Record<Link, number> = { wifi: 0.25, cable: 0.05 };

/** The connection the stream PC has. */
export interface Net {
  /** What the stream PC gets over the venue Wi-Fi, Mbps. */
  wifi: number;
  /** What it gets over a cable to the router, Mbps; null where there's no cable run. */
  cable: number | null;
  /** The venue line's upload, and how much of it the crowd's uploads use. */
  line: number;
  crowd: number;
  /** Share of packets lost on the way to the server, 0 to 1. */
  loss: number;
  /** Round trip to the ingest server, ms. */
  rtt: number;
}

/** The three parts of the lab, and "Prove it" (the crowd and the shaky line at once). */
export type PhaseId = "calm" | "busy" | "shaky" | "final";

const CROWDED: Omit<Net, "loss" | "rtt"> = { wifi: 4, cable: 8, line: 10, crowd: 2 };

export const NETS: Record<PhaseId, Net> = {
  // Before the doors open: the line's 10 Mbps of upload, and nobody else on it.
  calm: { wifi: 10, cable: 10, line: 10, crowd: 0, loss: 0, rtt: 40 },
  // The crowd's in: their phones crowd the Wi-Fi and use 2 Mbps of the line.
  busy: { ...CROWDED, loss: 0, rtt: 40 },
  // Later: the line starts losing 3 packets in every 100.
  shaky: { ...CROWDED, loss: 0.03, rtt: 80 },
  final: { ...CROWDED, loss: 0.03, rtt: 80 },
};

/** How each part starts: the stream crew's settings at that moment. */
export const START: Record<PhaseId, Settings> = {
  // Everything maxed out: 10 Mbps on a 10 Mbps upload.
  calm: { res: "1080p", fps: 60, bitrate: 10, link: "wifi", protocol: "rtmp", buffer: 120 },
  // Fine before the doors opened (6 of 10), not on 4 Mbps of crowded Wi-Fi.
  busy: { res: "1080p", fps: 60, bitrate: 6, link: "wifi", protocol: "rtmp", buffer: 120 },
  // On the cable now, comfortably inside it, but on RTMP.
  shaky: { res: "720p", fps: 60, bitrate: 4.5, link: "cable", protocol: "rtmp", buffer: 120 },
  final: { res: "1080p", fps: 60, bitrate: 10, link: "wifi", protocol: "rtmp", buffer: 120 },
};

/** Seconds of zero dropped frames that count as holding. */
export const RUN_SECONDS = 8;
/** The simulation steps this many seconds at a time. */
export const TICK = 0.5;

/** Time to encode and send, before any buffer. */
const SEND_MS = 200;
/** RTMP's usual added delay when it keeps up. */
const RTMP_MS = 500;
/** RTMP when it can't keep up: video queues before frames start dropping. */
const BACKED_UP_MS = 2500;

/**
 * Roughly what TCP (and so RTMP) can push through a line that loses packets,
 * in Mbps: segment size over round trip, times 1.22 over the square root of
 * the loss rate (Mathis et al., 1997). Unlimited on a clean line.
 */
export function rtmpCap(net: Net): number {
  if (net.loss <= 0) return Infinity;
  const segmentBits = 1460 * 8;
  return ((segmentBits / (net.rtt / 1000)) * (1.22 / Math.sqrt(net.loss))) / 1e6;
}

/** Round trips of buffer SRT needs to resend in time, by how much is lost. */
export function srtMultiplier(loss: number): number {
  if (loss <= 0) return 0;
  if (loss <= 0.01) return 3;
  if (loss <= 0.03) return 4;
  if (loss <= 0.07) return 6;
  if (loss <= 0.1) return 8;
  return 10;
}

/** The smallest SRT buffer (ms) that lets lost packets be sent again in time. */
export function neededBuffer(net: Net): number {
  return srtMultiplier(net.loss) * net.rtt;
}

/** The shortest buffer setting that holds on this line. */
export function shortestBuffer(net: Net): number {
  const need = neededBuffer(net);
  return BUFFERS.find((b) => b >= need) ?? BUFFERS[BUFFERS.length - 1];
}

export function uploadOf(link: Link, net: Net): number {
  return link === "cable" ? (net.cable ?? 0) : net.wifi;
}

export interface Check {
  /** What the stream PC's connection gives it, Mbps. */
  upload: number;
  /** What the protocol can actually push through it. Less than upload for RTMP on a lossy line. */
  carry: number;
  /** `carry` at its worst dip. */
  worst: number;
  /** Upload left over above the bitrate (can be negative). */
  spare: number;
  /** The bitrate fits even at the worst dip. */
  fits: boolean;
  /** About a quarter of the upload is left free. */
  roomy: boolean;
  /** Enough bitrate for the picture's size and frame rate. */
  clear: boolean;
  need: number;
  /** Lost packets are sent again in time (a clean line, RTMP, or SRT with a long enough buffer). */
  recovers: boolean;
  /** RTMP on a lossy line, slowed below the bitrate. */
  rtmpStuck: boolean;
  /** No frames drop. */
  holds: boolean;
  /** SRT with the shortest buffer that holds (or a clean line, where it doesn't matter). */
  shortest: boolean;
  /** The delay the stream adds before the platform's own, ms. */
  delayMs: number;
}

export function check(s: Settings, net: Net): Check {
  const upload = uploadOf(s.link, net);
  const cap = rtmpCap(net);
  const carry = s.protocol === "rtmp" ? Math.min(upload, cap) : upload;
  const worst = carry * (1 - WOBBLE[s.link]);
  const fits = s.bitrate <= worst + 1e-6;
  const need = NEED[s.res][s.fps];
  const recovers = net.loss <= 0 || s.protocol === "rtmp" || s.buffer >= neededBuffer(net);
  const delayMs = s.protocol === "srt" ? SEND_MS + s.buffer : fits ? RTMP_MS : BACKED_UP_MS;
  return {
    upload,
    carry,
    worst,
    spare: upload - s.bitrate,
    fits,
    roomy: s.bitrate <= upload * HEADROOM + 1e-6,
    clear: s.bitrate >= need - 1e-6,
    need,
    recovers,
    rtmpStuck: s.protocol === "rtmp" && net.loss > 0 && cap < s.bitrate,
    holds: fits && recovers,
    shortest: net.loss <= 0 || (s.protocol === "srt" && s.buffer === shortestBuffer(net)),
    delayMs,
  };
}

/** What's wrong, most important first, or null when it holds, looks clear and leaves room. */
export type Problem = "rtmpLoss" | "over" | "tight" | "bufferShort" | "blocky" | "noRoom";

export function problemOf(s: Settings, net: Net, c: Check = check(s, net)): Problem | null {
  if (c.rtmpStuck) return "rtmpLoss";
  if (!c.fits) return s.bitrate > c.carry ? "over" : "tight";
  if (!c.recovers) return "bufferShort";
  if (!c.clear) return "blocky";
  if (!c.roomy) return "noRoom";
  return null;
}

/** How deep the upload's dip is at time t (seconds), 0 to 1. Steady and repeatable: a dip every 3 s. */
export function wave(t: number): number {
  return (1 + Math.sin((2 * Math.PI * t) / 3 + 0.4)) / 2;
}

/** What the connection carries at time t. */
export function carryAt(s: Settings, net: Net, t: number): number {
  return check(s, net).carry * (1 - WOBBLE[s.link] * wave(t));
}

/** Frames dropped in the TICK ending at time t. */
export function dropsAt(s: Settings, net: Net, t: number): number {
  const c = check(s, net);
  const cap = c.carry * (1 - WOBBLE[s.link] * wave(t));
  let lost = 0;
  if (s.bitrate > cap + 1e-6) lost += ((s.bitrate - cap) / s.bitrate) * s.fps * TICK;
  // SRT with too short a buffer: resends arrive late and those frames are dropped.
  if (!c.recovers) lost += s.fps * TICK * (0.1 + 0.1 * wave(t + 1.1));
  return lost > 0 ? Math.max(1, Math.round(lost)) : 0;
}

/* ----------------------------------------------------------------------------
 * The challenge: three venues a round, each with the best clear picture it can carry
 * ------------------------------------------------------------------------- */

export interface Venue extends Net {
  id: string;
}

export const VENUES: Venue[] = [
  { id: "gym", wifi: 6, cable: 12, line: 12, crowd: 0, loss: 0, rtt: 30 },
  { id: "library", wifi: 6, cable: null, line: 6, crowd: 0, loss: 0, rtt: 35 },
  { id: "hall", wifi: 3, cable: 6, line: 6, crowd: 0, loss: 0, rtt: 40 },
  { id: "park", wifi: 5, cable: null, line: 5, crowd: 0, loss: 0.02, rtt: 60 },
  { id: "cafeteria", wifi: 4, cable: 10, line: 10, crowd: 0, loss: 0.01, rtt: 50 },
  { id: "center", wifi: 8, cable: 16, line: 16, crowd: 0, loss: 0.05, rtt: 100 },
  { id: "shop", wifi: 10, cable: null, line: 10, crowd: 0, loss: 0, rtt: 30 },
];

export const VENUES_PER_ROUND = 3;

/** This round's venues: a new mix each round, the same mix for the same round. */
export function drawVenues(round: number): Venue[] {
  let seed = (round * 7919 + 17) % 2147483647 || 1;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pool = [...VENUES];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, VENUES_PER_ROUND);
}

/** The biggest need a venue can carry clearly with room to spare, on its best connection. */
export function bestNeed(net: Net): number {
  const room = Math.max(net.wifi, net.cable ?? 0) * HEADROOM;
  const needs = RESOLUTIONS.flatMap((r) => FRAME_RATES.map((f) => NEED[r][f])).filter((n) => n <= room + 1e-6);
  return needs.length ? Math.max(...needs) : 0;
}

/** Every picture that needs exactly this much. */
export function picturesFor(need: number): { res: Res; fps: Fps }[] {
  return RESOLUTIONS.flatMap((res) => FRAME_RATES.filter((fps) => NEED[res][fps] === need).map((fps) => ({ res, fps })));
}

export type ChallengeMiss = Problem | "notBest" | "slowBuffer";

/** Whether settings pass a challenge venue, and the first reason if not. */
export function judgeVenue(s: Settings, venue: Net): ChallengeMiss | null {
  const c = check(s, venue);
  const p = problemOf(s, venue, c);
  if (p) return p;
  if (c.need < bestNeed(venue)) return "notBest";
  if (!c.shortest) return "slowBuffer";
  return null;
}
