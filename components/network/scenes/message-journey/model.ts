// "Where does a request go?" as data: DNS lookup, packets taking different
// roads, a café's shared Wi-Fi, a VPN tunnel, and what each stop along the
// way gets to see. Addresses come from the ranges set aside for examples
// (RFC 5737 and 192.168.x.x), never real ones. Wording lives in copy.ts.

export type Place = "home" | "cafe";
export type JourneyNodeId = "phone" | "wifi" | "spy" | "isp" | "dns" | "r1" | "r2" | "vpn" | "site";

export const SITE = "example.com";
export const SITE_IP = "198.51.100.7";
export const VPN_IP = "192.0.2.44";

/** The phone's address on the local network, and the one the rest of the internet sees. */
export const ADDRESSES: Record<Place, { private: string; public: string }> = {
  home: { private: "192.168.1.23", public: "203.0.113.10" },
  cafe: { private: "192.168.0.57", public: "203.0.113.88" },
};

export type TagKind = "private" | "public" | "address";

export interface JourneyNode {
  id: JourneyNodeId;
  /** An address shown beside the stop, and which kind it is. */
  tag?: { kind: TagKind; value: string };
  pos: [number, number, number];
  /** Where the stop sits on the diagram, in FLAT_SIZE units. */
  flat: [number, number];
}

/** The diagram's own coordinate space. */
export const FLAT_SIZE = { w: 360, h: 510 };

export function nodesFor(place: Place, tunnel: boolean): JourneyNode[] {
  const address = ADDRESSES[place];
  const nodes: JourneyNode[] = [
    { id: "phone", tag: { kind: "private", value: address.private }, pos: [-7.6, 0.5, 0], flat: [100, 44] },
    { id: "wifi", tag: { kind: "public", value: address.public }, pos: [-4.6, 0.45, 0], flat: [100, 142] },
    { id: "isp", pos: [-1.5, 0.5, 0], flat: [100, 240] },
    { id: "dns", pos: [-1.3, 0.5, -3.6], flat: [270, 240] },
    { id: "r1", pos: [1.7, 0.5, -1.6], flat: [62, 350] },
    { id: "r2", pos: [1.7, 0.5, 1.8], flat: [186, 330] },
    { id: "site", tag: { kind: "address", value: SITE_IP }, pos: [6.9, 0.7, 0], flat: [124, 466] },
  ];
  if (place === "cafe") nodes.push({ id: "spy", pos: [-4.6, 0.4, 3.0], flat: [270, 142] });
  if (tunnel) nodes.push({ id: "vpn", tag: { kind: "address", value: VPN_IP }, pos: [4.3, 0.5, -3.0], flat: [300, 404] });
  return nodes;
}

/** Whether a stop exists in this setup (the eavesdropper is only at the café, the VPN only with the tunnel on). */
export function hasNode(id: JourneyNodeId, place: Place, tunnel: boolean): boolean {
  if (id === "spy") return place === "cafe";
  if (id === "vpn") return tunnel;
  return true;
}

export const LINKS: [JourneyNodeId, JourneyNodeId][] = [
  ["phone", "wifi"],
  ["wifi", "isp"],
  ["isp", "dns"],
  ["isp", "r1"],
  ["isp", "r2"],
  ["r1", "site"],
  ["r2", "site"],
  ["wifi", "spy"],
  ["r1", "vpn"],
  ["r2", "vpn"],
  ["vpn", "site"],
  ["vpn", "dns"],
];

/**
 * The road the address lookup takes, there and back. With the tunnel on, even
 * the question goes to the VPN first, which is why the Wi-Fi can no longer see
 * which site was asked for.
 */
export function lookupPath(tunnel: boolean): JourneyNodeId[] {
  return tunnel
    ? ["phone", "wifi", "isp", "r1", "vpn", "dns", "vpn", "r1", "isp", "wifi", "phone"]
    : ["phone", "wifi", "isp", "dns", "isp", "wifi", "phone"];
}

/** Each packet's road. The second takes the long way and arrives last. */
export function packetPaths(tunnel: boolean): JourneyNodeId[][] {
  return tunnel
    ? [
        ["phone", "wifi", "isp", "r1", "vpn", "site"],
        ["phone", "wifi", "isp", "r2", "vpn", "site"],
        ["phone", "wifi", "isp", "r1", "vpn", "site"],
      ]
    : [
        ["phone", "wifi", "isp", "r1", "site"],
        ["phone", "wifi", "isp", "r2", "site"],
        ["phone", "wifi", "isp", "r1", "site"],
      ];
}

/**
 * When each packet leaves and how long its trip takes, as parts of the
 * timeline. Spaced so no packet catches another on the stretch of road they
 * share, and so they arrive 1, 3, then 2.
 */
export const PACKET_TIMING = [
  { start: 0, duration: 0.6 },
  { start: 0.1, duration: 0.9 },
  { start: 0.3, duration: 0.6 },
];

/** Where each packet waits once it has arrived: side by side, in the order they got there. */
export const DOCK_SLOT = [0, 2, 1];

/** How high packets fly in the 3D view. */
export const PACKET_Y = 1.0;

type NodeMap = Map<JourneyNodeId, JourneyNode>;

/**
 * A packet's road in the 3D view. It ends lined up in front of the site's
 * servers, not inside them: each packet comes in over its own place in the
 * row and drops into it, so a late one never passes through the others.
 */
export function packetPoints3D(nodes: NodeMap, path: JourneyNodeId[], i: number): number[][] {
  const points = path.map((id) => {
    const [x, , z] = nodes.get(id)!.pos;
    return [x, PACKET_Y, z];
  });
  const site = nodes.get("site")!.pos;
  const x = site[0] - 0.3 + (DOCK_SLOT[i] - 1) * 0.56;
  const z = site[2] + 1.15;
  points[points.length - 1] = [x, PACKET_Y + 0.7, z];
  points.push([x, PACKET_Y, z]);
  return points;
}

/** The same road on the diagram, ending in a row beside the site, each packet arriving from above its place. */
export function packetPointsFlat(nodes: NodeMap, path: JourneyNodeId[], i: number): number[][] {
  const points = path.map((id) => nodes.get(id)!.flat as number[]);
  const site = nodes.get("site")!.flat;
  const x = site[0] + 82 + DOCK_SLOT[i] * 26;
  const y = site[1] + 8;
  points[points.length - 1] = [x, y - 30];
  points.push([x, y]);
  return points;
}

/** A point `u` (0..1) of the way along a path of points. */
export function along(points: number[][], u: number): number[] {
  if (points.length === 1 || u <= 0) return points[0];
  if (u >= 1) return points[points.length - 1];
  const lengths: number[] = [];
  let total = 0;
  for (let i = 1; i < points.length; i++) {
    const d = Math.hypot(...points[i].map((v, k) => v - points[i - 1][k]));
    lengths.push(d);
    total += d;
  }
  let target = u * total;
  for (let i = 0; i < lengths.length; i++) {
    if (target <= lengths[i]) {
      const f = lengths[i] ? target / lengths[i] : 0;
      return points[i].map((v, k) => v + (points[i + 1][k] - v) * f);
    }
    target -= lengths[i];
  }
  return points[points.length - 1];
}

export function packetProgress(t: number, i: number): number {
  const { start, duration } = PACKET_TIMING[i];
  return Math.min(1, Math.max(0, (t - start) / duration));
}

/* ----------------------------------------------------------------------------
 * What each stop knows
 *
 * The site in this scene has the padlock (HTTPS), like most sites do. That
 * scrambles what you type and read between your phone and the site, so the
 * stops in between see where a request is going but not what's inside it.
 * The tunnel (VPN) changes who sees where you're going: the Wi-Fi and the
 * provider no longer do, and the VPN company now does.
 * ------------------------------------------------------------------------- */

export type FactId =
  | "everything"
  | "yourDevice"
  | "whichSite"
  | "whenHowMuch"
  | "whatYouType"
  | "talkingToVpn"
  | "whichSites"
  | "publicAddress"
  | "nameAsked"
  | "askedFromVpn"
  | "afterLookup"
  | "packetAddresses"
  | "packetsToVpn"
  | "realDestination"
  | "whatYouSend"
  | "privateAddress"
  | "vpnAddress"
  | "realPublicAddress"
  | "onTheWifi"
  | "scrambledToVpn";

export type NoteId =
  | "yours"
  | "wraps"
  | "padlock"
  | "biggerRisks"
  | "stillFake"
  | "hiddenByTunnel"
  | "trustMoved"
  | "phoneBook"
  | "justAddresses"
  | "siteReads"
  | "sharedAddress";

export interface StopKnowledge {
  /** What this stop can see right now. */
  sees: FactId[];
  /** What it can't. */
  hidden: FactId[];
  /** One sentence of why. */
  note: NoteId;
}

export function stopKnows(id: JourneyNodeId, place: Place, tunnel: boolean): StopKnowledge {
  switch (id) {
    case "phone":
      return { sees: ["everything"], hidden: [], note: tunnel ? "wraps" : "yours" };
    case "wifi":
      return tunnel
        ? { sees: ["yourDevice", "talkingToVpn", "whenHowMuch"], hidden: ["whichSites", "whatYouType"], note: "hiddenByTunnel" }
        : { sees: ["yourDevice", "whichSite", "whenHowMuch"], hidden: ["whatYouType"], note: place === "cafe" ? "biggerRisks" : "padlock" };
    case "spy":
      return tunnel
        ? { sees: ["onTheWifi", "scrambledToVpn"], hidden: ["whichSites", "whatYouType"], note: "stillFake" }
        : { sees: ["onTheWifi", "whichSite"], hidden: ["whatYouType"], note: "biggerRisks" };
    case "isp":
      return tunnel
        ? { sees: ["publicAddress", "talkingToVpn", "whenHowMuch"], hidden: ["whichSites", "whatYouType"], note: "hiddenByTunnel" }
        : { sees: ["publicAddress", "whichSite", "whenHowMuch"], hidden: ["whatYouType"], note: "padlock" };
    case "dns":
      return tunnel
        ? { sees: ["nameAsked", "askedFromVpn"], hidden: ["realPublicAddress", "afterLookup"], note: "phoneBook" }
        : { sees: ["nameAsked", "publicAddress"], hidden: ["afterLookup"], note: "phoneBook" };
    case "r1":
    case "r2":
      return tunnel
        ? { sees: ["packetsToVpn"], hidden: ["realDestination", "whatYouType"], note: "justAddresses" }
        : { sees: ["packetAddresses"], hidden: ["whatYouType"], note: "justAddresses" };
    case "vpn":
      return { sees: ["publicAddress", "whichSite", "whenHowMuch"], hidden: ["whatYouType"], note: "trustMoved" };
    case "site":
      return tunnel
        ? { sees: ["vpnAddress", "whatYouSend"], hidden: ["realPublicAddress"], note: "siteReads" }
        : { sees: ["publicAddress", "whatYouSend"], hidden: ["privateAddress"], note: place === "cafe" ? "sharedAddress" : "siteReads" };
  }
}
