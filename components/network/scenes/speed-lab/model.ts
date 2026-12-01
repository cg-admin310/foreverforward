// Internet speed as data: a plan's download and upload, the things a
// household does at once, and how they share the line.
//
// Sharing follows "max-min fairness", which is close to how a busy connection
// behaves: each activity gets an equal share, and anything that needs less
// than its share gives the rest back. A big download doesn't politely wait,
// which is why posting a video can make a live stream drop frames.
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
  direction?: "down" | "up";
  label: Record<Audience, string>;
  short: string;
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
    device: "headset",
    color: "#F5C451",
  },
];

/** Max-min fair shares of one direction's capacity. */
function share(capacity: number, demands: { id: ActivityId; need: number }[]): Record<string, number> {
  const out: Record<string, number> = {};
  let left = capacity;
  let rest = [...demands].sort((a, b) => a.need - b.need);
  while (rest.length) {
    const fair = left / rest.length;
    const [first] = rest;
    if (first.need <= fair) {
      out[first.id] = first.need;
      left -= first.need;
      rest = rest.slice(1);
    } else {
      for (const d of rest) out[d.id] = fair;
      rest = [];
    }
  }
  return out;
}

export interface Outcome {
  id: ActivityId;
  down: number;
  up: number;
  ok: boolean;
  status: string;
  /** For bulk jobs: seconds to finish. */
  seconds?: number;
}

export interface Result {
  usedDown: number;
  usedUp: number;
  outcomes: Record<string, Outcome>;
  pingMs: number;
  congested: boolean;
}

export const BASE_PING = 22;
export const CONGESTED_PING = 130;

export function simulate(plan: Plan, active: ActivityId[]): Result {
  const acts = ACTIVITIES.filter((a) => active.includes(a.id));
  const downShare = share(
    plan.down,
    acts.filter((a) => a.down > 0).map((a) => ({ id: a.id, need: a.down }))
  );
  const upShare = share(
    plan.up,
    acts.filter((a) => a.up > 0).map((a) => ({ id: a.id, need: a.up }))
  );
  const outcomes: Record<string, Outcome> = {};
  for (const a of acts) {
    const d = downShare[a.id] ?? 0;
    const u = upShare[a.id] ?? 0;
    if (a.kind === "bulk") {
      const rate = a.direction === "down" ? d : u;
      const seconds = (a.sizeMB! * 8) / rate;
      outcomes[a.id] = { id: a.id, down: d, up: u, ok: true, seconds, status: COPY.status.done(duration(seconds)) };
    } else {
      const short = (a.down > 0 && d < a.down - 0.01) || (a.up > 0 && u < a.up - 0.01);
      outcomes[a.id] = { id: a.id, down: d, up: u, ok: !short, status: short ? COPY.status.starved[a.id] : COPY.status.fine[a.id] };
    }
  }
  const usedDown = Object.values(downShare).reduce((s, v) => s + v, 0);
  const usedUp = Object.values(upShare).reduce((s, v) => s + v, 0);
  // A bulk transfer fills the line. Packets queue up behind it, and everything
  // else (including a game's tiny packets) waits in that line.
  const congested = acts.some(
    (a) => a.kind === "bulk" && (a.direction === "down" ? usedDown >= plan.down - 0.01 : usedUp >= plan.up - 0.01)
  );
  const pingMs = congested ? CONGESTED_PING : BASE_PING;
  if (outcomes.match) {
    outcomes.match = congested
      ? { ...outcomes.match, ok: false, status: COPY.status.matchLag(pingMs) }
      : { ...outcomes.match, ok: true, status: COPY.status.matchSmooth(pingMs) };
  }
  return { usedDown, usedUp, outcomes, pingMs, congested };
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

/**
 * Which lanes are full because a bulk transfer is filling them. That's where
 * packets wait in line, and why the delay goes up.
 */
export function fullLanes(plan: Plan, active: ActivityId[], result: Result): { down: boolean; up: boolean } {
  return {
    down: active.includes("game") && result.usedDown >= plan.down - 0.01,
    up: active.includes("post") && result.usedUp >= plan.up - 0.01,
  };
}

/** How long a 100 GB game takes on each plan with nothing else running. */
export function gameTimes(): { plan: Plan; time: string }[] {
  return PLANS.map((plan) => ({ plan, time: duration((100_000 * 8) / plan.down) }));
}
