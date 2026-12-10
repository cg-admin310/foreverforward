// Subnet It as data: a LAN party of five rigs on one switch, a router that
// hands out addresses, and a guest Wi-Fi with one guest's phone on it. Both
// views and the controller read this, so a ping in 3D and a ping in the
// diagram always give the same answer.
//
// The networking is kept honest and small:
// - Every address is 192.168.<network>.<device> with a /24 mask
//   (255.255.255.0): the first three numbers name the network, the last one
//   names the device. Two devices talk directly only when the first three
//   match.
// - A ping to an address on another network goes to the router. This router
//   has no route to a stray 192.168.2.x network, and it keeps its guest
//   network apart from the main one, so those pings time out.
// - Two devices set to the same address clash: the one that had it first
//   keeps it, the newcomer drops off, and a ping to that address is answered
//   by whoever kept it.
// - "Automatic" asks the router (DHCP) for an address. It never hands out one
//   that's already in use.

export const PREFIX = "192.168";
/** The tournament network: 192.168.1.x. */
export const LAN_NET = 1;
/** The guest network, when it has its own: 192.168.50.x. */
export const GUEST_NET = 50;
/** Where the router's automatic addresses start and end on the main network. */
export const POOL_START = 100;
export const POOL_END = 199;
/** Where the "guests get .200 and up" setting starts. */
export const HIGH_START = 200;

export const RIGS = ["r1", "r2", "r3", "r4", "r5"] as const;
export type RigId = (typeof RIGS)[number];
/** Everything with an address. */
export type DeviceId = RigId | "router" | "phone";
/** Everything you can tap: the devices, the switch and the guest Wi-Fi box. */
export type NodeId = DeviceId | "switch" | "wifi";

export const DEVICES: DeviceId[] = ["router", ...RIGS, "phone"];
export const isRig = (id: NodeId | null | undefined): id is RigId => !!id && (RIGS as readonly string[]).includes(id);
export const isDevice = (id: NodeId | null | undefined): id is DeviceId => !!id && id !== "switch" && id !== "wifi";

export type Mode = "manual" | "auto";
export interface RigSetting {
  mode: Mode;
  /** The third number: which network. */
  net: number;
  /** The fourth number: which device. */
  host: number;
}

/**
 * The guest Wi-Fi's setting.
 * - same: guests join the rigs' network (how it starts).
 * - high: same network, but guests get .200 and up. Still 192.168.1.x.
 * - password: same network, with a Wi-Fi password. Still 192.168.1.x.
 * - apart: its own network, 192.168.50.x, that the router keeps apart.
 */
export type GuestMode = "same" | "high" | "password" | "apart";
export const GUEST_MODES: GuestMode[] = ["same", "high", "password", "apart"];

export interface Lan {
  rigs: Record<RigId, RigSetting>;
  /** When each rig took its current address: the lowest keeps an address two rigs share. */
  order: Record<RigId, number>;
  guest: GuestMode;
  /** The next order number to hand out. */
  seq: number;
}

/** Which side of the router a device is on. Rigs and the router are wired; the phone is on the guest Wi-Fi. */
export type Segment = "lan" | "guest";

export interface Resolved {
  id: DeviceId;
  net: number;
  host: number;
  segment: Segment;
  /** Set to Automatic: its address came from the router. */
  auto: boolean;
  /** Lost an address clash and dropped off the network. */
  dropped: boolean;
  /** Who kept the address it wanted. */
  clashWith: DeviceId | null;
}

export type Network = Record<DeviceId, Resolved>;

export const ip = (net: number, host: number) => `${PREFIX}.${net}.${host}`;
export const ipOf = (r: Resolved) => ip(r.net, r.host);

const ROUTER: Resolved = { id: "router", net: LAN_NET, host: 1, segment: "lan", auto: false, dropped: false, clashWith: null };

/** Works out every device's address, who's in a clash, and who dropped off. */
export function resolve(lan: Lan): Network {
  const out = { router: { ...ROUTER } } as Network;
  // Manual addresses first: the router never leases one that's in use.
  const manual = RIGS.filter((id) => lan.rigs[id].mode === "manual");
  for (const id of manual) {
    const s = lan.rigs[id];
    out[id] = { id, net: s.net, host: s.host, segment: "lan", auto: false, dropped: false, clashWith: null };
  }
  const taken = new Set<string>([ip(LAN_NET, 1), ...manual.map((id) => ip(lan.rigs[id].net, lan.rigs[id].host))]);
  const lease = (net: number, from: number, to: number) => {
    for (let h = from; h <= to; h++) {
      const a = ip(net, h);
      if (!taken.has(a)) {
        taken.add(a);
        return h;
      }
    }
    return to;
  };
  // The guest's phone was there when the doors opened, so it asked first.
  if (lan.guest === "apart") {
    out.phone = { id: "phone", net: GUEST_NET, host: POOL_START, segment: "guest", auto: true, dropped: false, clashWith: null };
  } else {
    const host = lan.guest === "high" ? lease(LAN_NET, HIGH_START, 254) : lease(LAN_NET, POOL_START, POOL_END);
    // On the same network, the guest Wi-Fi is just another door into the rigs' network.
    out.phone = { id: "phone", net: LAN_NET, host, segment: "lan", auto: true, dropped: false, clashWith: null };
  }
  const autos = RIGS.filter((id) => lan.rigs[id].mode === "auto").sort((a, b) => lan.order[a] - lan.order[b]);
  for (const id of autos) {
    out[id] = { id, net: LAN_NET, host: lease(LAN_NET, POOL_START, POOL_END), segment: "lan", auto: true, dropped: false, clashWith: null };
  }
  // A clash: the router always keeps its own address; between rigs, whoever had it first.
  const rank = (id: DeviceId) => (id === "router" ? -2 : id === "phone" ? -1 : lan.order[id]);
  const groups = new Map<string, DeviceId[]>();
  for (const id of DEVICES) {
    const r = out[id];
    const key = `${r.segment}|${ipOf(r)}`;
    groups.set(key, [...(groups.get(key) ?? []), id]);
  }
  for (const ids of groups.values()) {
    if (ids.length < 2) continue;
    const sorted = [...ids].sort((a, b) => rank(a) - rank(b));
    for (const id of sorted.slice(1)) {
      out[id].dropped = true;
      out[id].clashWith = sorted[0];
    }
  }
  return out;
}

/** True when a rig is a working part of the tournament network. */
export const onLan = (r: Resolved) => r.net === LAN_NET && !r.dropped && r.segment === "lan";

/* ----------------------------------------------------------------------------
 * Ping
 * ------------------------------------------------------------------------- */

/** The cabling, as a tree: each thing and what it plugs into. */
export const PARENT: Record<NodeId, NodeId | null> = {
  r1: "switch",
  r2: "switch",
  r3: "switch",
  r4: "switch",
  r5: "switch",
  switch: "router",
  router: null,
  wifi: "router",
  phone: "wifi",
};

function upTo(id: NodeId): NodeId[] {
  const chain: NodeId[] = [id];
  let at = PARENT[id];
  while (at) {
    chain.push(at);
    at = PARENT[at];
  }
  return chain;
}

/** The boxes a packet passes from `a` to `b`, both ends included. */
export function route(a: NodeId, b: NodeId): NodeId[] {
  if (a === b) return [a];
  const up = upTo(a);
  const down = upTo(b);
  const meet = up.find((n) => down.includes(n)) ?? "router";
  return [...up.slice(0, up.indexOf(meet) + 1), ...down.slice(0, down.indexOf(meet)).reverse()];
}

/**
 * Why a ping went the way it did.
 * - ok: the right device answered.
 * - dropped: the sender lost an address clash, so it has no working address.
 * - other-net: the target is on another network the router can't reach.
 * - guest-wall: the router keeps the guest network apart from the rigs.
 * - other-host: two devices claim that address; the one that kept it answered.
 * - nobody: no one has that address.
 */
export type PingWhy = "ok" | "dropped" | "other-net" | "guest-wall" | "other-host" | "nobody";

export interface PingResult {
  from: DeviceId;
  to: DeviceId;
  /** The address pinged: the target's own setting. */
  address: string;
  reply: boolean;
  why: PingWhy;
  /** Who answered (the target, or whoever kept a shared address). */
  replier: DeviceId | null;
  /** Where the packet went: to the replier and back, or as far as it got. */
  path: NodeId[];
  /** Where it stopped, on a timeout. */
  stop: NodeId | null;
  /** Round-trip time in ms, when it replied. Wi-Fi adds a few. */
  ms: number;
}

export function ping(net: Network, from: DeviceId, to: DeviceId): PingResult {
  const a = net[from];
  const t = net[to];
  const address = ipOf(t);
  const base = { from, to, address };
  if (a.dropped) {
    return { ...base, reply: false, why: "dropped", replier: null, path: [from], stop: from, ms: 0 };
  }
  // Another network: off to the router, which has no way there (or won't let it through).
  const wall = a.segment === "guest" || t.segment === "guest";
  if (a.net !== t.net || a.segment !== t.segment) {
    // A device on the tournament network hands it to its router, which has no route there. A stray
    // device's own router (192.168.2.1, say) isn't in this room, so its ping goes no further than the switch.
    const stop: NodeId = wall || a.net === LAN_NET ? "router" : "switch";
    return { ...base, reply: false, why: wall ? "guest-wall" : "other-net", replier: null, path: route(from, stop), stop, ms: 0 };
  }
  // Same network: whoever holds that address on this side answers.
  const holder = DEVICES.find((id) => {
    const r = net[id];
    return !r.dropped && r.segment === a.segment && r.net === t.net && r.host === t.host;
  });
  if (!holder) {
    return { ...base, reply: false, why: "nobody", replier: null, path: route(from, "switch"), stop: "switch", ms: 0 };
  }
  const path = route(from, holder);
  const ms = path.includes("phone") ? 4 : 1;
  return { ...base, reply: true, why: holder === to ? "ok" : "other-host", replier: holder, path, stop: null, ms };
}

/* ----------------------------------------------------------------------------
 * Saving an address
 * ------------------------------------------------------------------------- */

/**
 * What saving a new setting on a rig would mean, before it's applied.
 * - bad-range: a number over 255 (no address can have one).
 * - reserved: .0 or .255, which a /24 network keeps for itself (its name and its "everyone" address).
 * Everything else is accepted, as a real computer would, and judged by what it does:
 * - other-net: it's not on 192.168.1.x, so it can't see the rigs.
 * - router: it took the router's address and dropped off.
 * - taken: another device already has it, so this one dropped off.
 * - fine: on the LAN with an address of its own.
 */
export type SaveVerdict = "bad-range" | "reserved" | "other-net" | "router" | "taken" | "fine";

export function applySetting(lan: Lan, rig: RigId, next: RigSetting): Lan {
  return {
    ...lan,
    rigs: { ...lan.rigs, [rig]: { ...next } },
    order: { ...lan.order, [rig]: lan.seq },
    seq: lan.seq + 1,
  };
}

export function judgeSave(lan: Lan, rig: RigId, next: RigSetting): { verdict: SaveVerdict; after: Lan | null; holder: DeviceId | null } {
  if (next.mode === "manual") {
    if (next.net > 255 || next.host > 255 || next.net < 0 || next.host < 0) return { verdict: "bad-range", after: null, holder: null };
    if (next.host === 0 || next.host === 255) return { verdict: "reserved", after: null, holder: null };
  }
  const after = applySetting(lan, rig, next);
  const r = resolve(after)[rig];
  if (r.dropped) return { verdict: r.clashWith === "router" ? "router" : "taken", after, holder: r.clashWith };
  if (r.net !== LAN_NET) return { verdict: "other-net", after, holder: null };
  return { verdict: "fine", after, holder: null };
}

/* ----------------------------------------------------------------------------
 * Puzzles
 * ------------------------------------------------------------------------- */

/** A broken LAN to fix: the rig on the wrong network, the two rigs that clash, and the guest Wi-Fi left open to the rigs. */
export interface Puzzle {
  lan: Lan;
  /** The rig set up for someone else's network. */
  late: RigId;
  /** Where it started, for the proof line. */
  lateFrom: string;
  /** The two rigs set to one address; the second one dropped off. */
  pair: [RigId, RigId];
  shared: string;
}

const manual = (net: number, host: number): RigSetting => ({ mode: "manual", net, host });
const ORDER: Record<RigId, number> = { r1: 1, r2: 2, r3: 3, r4: 4, r5: 5 };

/** The lab's own LAN party: Rig 5 arrives set for 192.168.2.x, and Rigs 3 and 4 both say .20. */
export function guidedPuzzle(): Puzzle {
  return {
    lan: {
      rigs: { r1: manual(1, 11), r2: manual(1, 12), r3: manual(1, 20), r4: manual(1, 20), r5: manual(2, 15) },
      order: { ...ORDER },
      guest: "same",
      seq: 6,
    },
    late: "r5",
    lateFrom: ip(2, 15),
    pair: ["r3", "r4"],
    shared: ip(1, 20),
  };
}

/** Everything working, for the challenge's start screen. */
export function cleanLan(): Lan {
  return {
    rigs: { r1: manual(1, 11), r2: manual(1, 12), r3: manual(1, 13), r4: manual(1, 14), r5: manual(1, 15) },
    order: { ...ORDER },
    guest: "apart",
    seq: 6,
  };
}

/** A small repeatable shuffle, so round 3 is always the same puzzle and differs from round 2. */
function rng(seed: number) {
  let s = (seed * 7919 + 104729) % 2147483647 || 1;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Networks a rig might arrive set for: common home defaults and leftovers. */
const STRAY_NETS = [0, 2, 10, 11, 100];

/** A fresh broken LAN, drawn from a number (a challenge round, or the "Prove it" run). */
export function puzzleFor(seed: number): Puzzle {
  const rand = rng(seed);
  const pick = <T>(items: readonly T[]) => items[Math.floor(rand() * items.length)];
  const order: RigId[] = [...RIGS];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const late = order[0];
  // The first keeps the address; the second took it later and dropped off.
  const [a, b] = order.slice(1, 3);
  const [first, second] = ORDER[a] < ORDER[b] ? [a, b] : [b, a];
  // Five different device numbers between 10 and 60.
  const hosts: number[] = [];
  while (hosts.length < 5) {
    const h = 10 + Math.floor(rand() * 51);
    if (!hosts.includes(h)) hosts.push(h);
  }
  const rigs = {} as Record<RigId, RigSetting>;
  RIGS.forEach((id, i) => (rigs[id] = manual(LAN_NET, hosts[i])));
  const lateNet = pick(STRAY_NETS);
  rigs[late] = manual(lateNet, rigs[late].host);
  rigs[second] = manual(LAN_NET, rigs[first].host);
  return {
    lan: { rigs, order: { ...ORDER }, guest: "same", seq: 6 },
    late,
    lateFrom: ip(lateNet, rigs[late].host),
    pair: [first, second],
    shared: ip(LAN_NET, rigs[first].host),
  };
}

/* ----------------------------------------------------------------------------
 * The whole LAN at once (challenge and "Prove it")
 * ------------------------------------------------------------------------- */

export type Problem =
  | { kind: "clash"; rig: RigId; holder: DeviceId }
  | { kind: "other-net"; rig: RigId }
  | { kind: "guest"; mode: GuestMode };

/** What's still wrong, most urgent first: a rig that dropped off, a rig on another network, then the guests. */
export function problems(lan: Lan): Problem[] {
  const net = resolve(lan);
  const out: Problem[] = [];
  for (const id of RIGS) {
    const r = net[id];
    if (r.dropped) out.push({ kind: "clash", rig: id, holder: r.clashWith ?? "router" });
  }
  for (const id of RIGS) {
    const r = net[id];
    if (!r.dropped && r.net !== LAN_NET) out.push({ kind: "other-net", rig: id });
  }
  if (lan.guest !== "apart") out.push({ kind: "guest", mode: lan.guest });
  return out;
}

/** The node "Show me" should point at for a problem. */
export function problemNode(p: Problem): NodeId {
  return p.kind === "guest" ? "wifi" : p.rig;
}
