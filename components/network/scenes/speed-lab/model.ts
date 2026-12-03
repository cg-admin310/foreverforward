// Internet speed as data: a plan's download and upload, the things a
// household does at once, and how they share the line.
//
// How a home line with no traffic priority behaves, kept simple:
// - Everything shares the line. Each connection gets an equal share, and
//   anything that needs less than its share gives the rest back.
// - A big transfer doesn't politely wait. It fills whatever is left, and a big
//   game download opens several connections at once, so it takes several
//   shares. That's how it can leave a 4K show short on a slower plan.
// - When a big transfer fills a lane, packets queue behind it and the delay
//   (ping) climbs. A video call and an online match still get their small
//   share of speed, but it arrives late: the call freezes, the match lags.
//   A faster plan doesn't change that, because the transfer fills that too.
// - With traffic priority on (QoS, Smart Queue), the router sends calls,
//   matches and streams first and gives a big transfer most of what's left,
//   holding a little back so nothing has to queue.
// - A transfer that's over in a few seconds isn't felt by anything else.
//
// The figures are typical, rounded, and labeled that way in the scene:
// - 1080p live streaming at 60 frames a second: about 6 Mbps up.
// - A 4K show: about 15 Mbps down.
// - An HD video call: about 3 Mbps each way.
// - An online match: well under 1 Mbps; what it needs is low delay.
// - A big console game: about 100 GB. A one-minute 1080p phone video: about 50 MB.
//
// Words a learner sees come from copy.ts.

import { COPY } from "./copy";

export type PlanId = "basic" | "cable" | "fiber";
export type ActivityId = "game" | "post" | "live" | "show" | "call" | "match";
export type Audience = "teen" | "adult";
export type Lane = "down" | "up";

export interface Plan {
  id: PlanId;
  name: string;
  down: number;
  up: number;
  note: string;
}

export const PLANS: Plan[] = [
  { id: "basic", ...COPY.plans.basic, down: 100, up: 10 },
  { id: "cable", ...COPY.plans.cable, down: 500, up: 20 },
  { id: "fiber", ...COPY.plans.fiber, down: 1000, up: 1000 },
];

/** The plan after this one, wrapping around: what tapping a lane switches to. */
export function nextPlan(id: PlanId): Plan {
  const i = PLANS.findIndex((p) => p.id === id);
  return PLANS[(i + 1) % PLANS.length];
}

export interface Activity {
  id: ActivityId;
  /** Steady activities need a set speed; bulk ones take whatever they can get until they finish. */
  kind: "steady" | "bulk";
  down: number;
  up: number;
  /** For bulk jobs: how much has to move, in megabytes, and which way. */
  sizeMB?: number;
  direction?: Lane;
  /**
   * How many equal shares of a busy line it takes. Most things use one
   * connection. A big game download opens several at once.
   */
  shares: number;
  label: Record<Audience, string>;
  short: string;
  /** Its name inside a sentence, after "the". */
  noun: string;
  /** Whether delay (ping) changes how it feels, not just speed. */
  pingMatters: boolean;
  device: "console" | "phone" | "camera" | "tv" | "laptop" | "headset";
  color: string;
}

export const ACTIVITIES: Activity[] = [
  {
    id: "game",
    ...COPY.activities.game,
    pingMatters: false,
    kind: "bulk",
    down: Infinity,
    up: 0,
    sizeMB: 100_000,
    direction: "down",
    shares: 8,
    device: "console",
    color: "#41E0FF",
  },
  {
    id: "post",
    ...COPY.activities.post,
    pingMatters: false,
    kind: "bulk",
    down: 0,
    up: Infinity,
    sizeMB: 50,
    direction: "up",
    shares: 1,
    device: "phone",
    color: "#FF4FA3",
  },
  {
    id: "live",
    ...COPY.activities.live,
    pingMatters: false,
    kind: "steady",
    down: 0,
    up: 6,
    shares: 1,
    device: "camera",
    color: "#FF5C5C",
  },
  {
    id: "show",
    ...COPY.activities.show,
    pingMatters: false,
    kind: "steady",
    down: 15,
    up: 0,
    shares: 1,
    device: "tv",
    color: "#B48CFF",
  },
  {
    id: "call",
    ...COPY.activities.call,
    pingMatters: true,
    kind: "steady",
    down: 3,
    up: 3,
    shares: 1,
    device: "laptop",
    color: "#6CF2B0",
  },
  {
    id: "match",
    ...COPY.activities.match,
    pingMatters: true,
    kind: "steady",
    down: 1,
    up: 1,
    shares: 1,
    device: "headset",
    color: "#F5C451",
  },
];

/**
 * Fair shares of one direction's capacity. Each demand counts for `shares`
 * equal parts; anything that needs less than its part gives the rest back.
 */
function share(capacity: number, demands: { id: ActivityId; need: number; shares: number }[]): Record<string, number> {
  const out: Record<string, number> = {};
  let left = capacity;
  let rest = [...demands].sort((a, b) => a.need / a.shares - b.need / b.shares);
  while (rest.length) {
    const part = left / rest.reduce((s, d) => s + d.shares, 0);
    const [first] = rest;
    if (first.need <= part * first.shares) {
      out[first.id] = first.need;
      left -= first.need;
      rest = rest.slice(1);
    } else {
      for (const d of rest) out[d.id] = part * d.shares;
      rest = [];
    }
  }
  return out;
}

const total = (shares: Record<string, number>) => Object.values(shares).reduce((s, v) => s + v, 0);

export const BASE_PING = 22;
export const CONGESTED_PING = 130;
/** With traffic priority on, a big transfer gets this much of what calls, matches and streams leave. */
export const PRIORITY_KEEP = 0.9;
/** A transfer shorter than this many seconds is over before anything else feels it. */
export const BRIEF_SECONDS = 5;

interface LaneResult {
  got: Record<string, number>;
  used: number;
  /** The big transfer filling this lane, if one is. That's where packets queue. */
  hog: ActivityId | null;
}

/** One direction of the line, shared among whatever is using it. */
function shareLane(capacity: number, acts: Activity[], lane: Lane, priority: boolean): LaneResult {
  const users = acts.filter((a) => a[lane] > 0);
  const bulk = users.filter((a) => a.kind === "bulk");
  let got: Record<string, number>;
  if (priority && bulk.length) {
    // Calls, matches and streams first. Big transfers split most of the rest;
    // the little the router holds back is what keeps a queue from forming.
    const steady = users.filter((a) => a.kind === "steady");
    got = share(
      capacity,
      steady.map((a) => ({ id: a.id, need: a[lane], shares: 1 }))
    );
    const left = Math.max(0, capacity - total(got));
    for (const a of bulk) got[a.id] = (left * PRIORITY_KEEP) / bulk.length;
  } else {
    got = share(
      capacity,
      users.map((a) => ({ id: a.id, need: a[lane], shares: a.shares }))
    );
  }
  const used = total(got);
  // A transfer long enough to notice, with the lane full: packets queue behind it.
  const filling = bulk.find((a) => (a.sizeMB! * 8) / got[a.id] >= BRIEF_SECONDS);
  const hog = !priority && filling && used >= capacity - 0.01 ? filling.id : null;
  return { got, used, hog };
}

export interface Outcome {
  id: ActivityId;
  down: number;
  up: number;
  ok: boolean;
  status: string;
  /**
   * Why it isn't ok: its packets arrive late ("delay"), it gets less speed
   * than it needs ("share"), or it's a transfer with no room left ("waiting").
   */
  why?: "delay" | "share" | "waiting";
  /** For bulk jobs: seconds to finish. */
  seconds?: number;
  /** For bulk jobs: so short that nothing else feels it. */
  brief?: boolean;
}

export interface Result {
  usedDown: number;
  usedUp: number;
  outcomes: Record<string, Outcome>;
  pingMs: number;
  /** A big transfer is filling a lane, so packets are queuing and the delay is up. */
  congested: boolean;
  /** Which lanes are full because a big transfer is filling them. */
  full: Record<Lane, boolean>;
  /** The transfer filling each lane, if one is. */
  hog: Record<Lane, ActivityId | null>;
  /** Whether the router's traffic priority is on. */
  priority: boolean;
}

export function simulate(plan: Plan, active: ActivityId[], options: { priority?: boolean } = {}): Result {
  const priority = !!options.priority;
  const acts = ACTIVITIES.filter((a) => active.includes(a.id));
  const down = shareLane(plan.down, acts, "down", priority);
  const up = shareLane(plan.up, acts, "up", priority);
  // A big transfer fills the line. Packets queue up behind it, and everything
  // else (including a call's and a game's small packets) waits in that line.
  const congested = !!down.hog || !!up.hog;
  const pingMs = congested ? CONGESTED_PING : BASE_PING;
  const outcomes: Record<string, Outcome> = {};
  for (const a of acts) {
    const d = down.got[a.id] ?? 0;
    const u = up.got[a.id] ?? 0;
    const base = { id: a.id, down: d, up: u };
    if (a.kind === "bulk") {
      const rate = a.direction === "down" ? d : u;
      if (rate < 0.05) {
        // Traffic priority is on and the things that go first use the whole lane.
        outcomes[a.id] = { ...base, ok: false, why: "waiting", seconds: Infinity, status: COPY.status.waiting };
      } else {
        const seconds = (a.sizeMB! * 8) / rate;
        outcomes[a.id] = { ...base, ok: true, seconds, brief: seconds < BRIEF_SECONDS, status: COPY.status.done(duration(seconds)) };
      }
      continue;
    }
    const short = (a.down > 0 && d < a.down - 0.01) || (a.up > 0 && u < a.up - 0.01);
    const late = a.pingMatters && congested;
    const ok = !short && !late;
    let status = ok ? COPY.status.fine[a.id] : COPY.status.starved[a.id];
    // The match shows its delay either way: delay is the whole story for it.
    if (a.id === "match" && !short) status = late ? COPY.status.matchLag(pingMs) : COPY.status.matchSmooth(pingMs);
    const outcome: Outcome = { ...base, ok, status };
    if (!ok) outcome.why = short ? "share" : "delay";
    outcomes[a.id] = outcome;
  }
  return {
    usedDown: down.used,
    usedUp: up.used,
    outcomes,
    pingMs,
    congested,
    full: { down: !!down.hog, up: !!up.hog },
    hog: { down: down.hog, up: up.hog },
    priority,
  };
}

export function duration(seconds: number): string {
  if (!isFinite(seconds)) return COPY.time.never;
  if (seconds < 90) return COPY.time.seconds(Math.max(1, Math.round(seconds)));
  const min = Math.round(seconds / 60);
  if (min < 90) return COPY.time.minutes(min);
  return COPY.time.hours(Math.floor(min / 60), min % 60);
}

export function mbps(n: number): string {
  if (n >= 1000) return `${(n / 1000).toFixed(n % 1000 ? 1 : 0)} ${COPY.units.gbps}`;
  return `${n >= 10 ? Math.round(n) : n.toFixed(1).replace(/\.0$/, "")} ${COPY.units.mbps}`;
}

/** What an activity needs, in words: for the hover card and the Diagram. */
export function needsText(a: Activity): string {
  if (a.kind === "bulk") return a.direction === "down" ? COPY.needs.allDown : COPY.needs.allUp;
  return COPY.needs.steady(a.down > 0 ? mbps(a.down) : null, a.up > 0 ? mbps(a.up) : null);
}

export function pingText(a: Activity): string {
  return a.pingMatters ? COPY.needs.pingYes : COPY.needs.pingNo;
}

/** How long a transfer takes on a plan with the line to itself. */
export function soloSeconds(id: ActivityId, plan: Plan): number {
  const a = ACTIVITIES.find((x) => x.id === id);
  if (!a || a.kind !== "bulk") return Infinity;
  return (a.sizeMB! * 8) / (a.direction === "down" ? plan.down : plan.up);
}

/** How long a 100 GB game takes on each plan with nothing else running. */
export function gameTimes(): { plan: Plan; time: string }[] {
  return PLANS.map((plan) => ({ plan, time: duration((100_000 * 8) / plan.down) }));
}
