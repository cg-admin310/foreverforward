// Space internet as data. Real distances and real orbital physics drive every
// number a member sees; the drawings squeeze them so both orbits fit on
// screen, and say so. Wording lives in copy.ts; this file is numbers and
// geometry only.

export const LEO_KM = 550;
export const GEO_KM = 35_786;
export const LIGHT_KM_PER_S = 299_792;
export const EARTH_KM = 6_371;
/** Earth's gravity (km³/s²), for how long an orbit takes. */
const EARTH_MU = 398_600.4418;
/**
 * A dish needs a satellite at least this far above the horizon (degrees) to
 * get a clean signal past hills, trees and roofs. Both orbits use the same rule.
 */
export const MIN_ELEVATION_DEG = 10;
/**
 * Above this delay each way, in thousandths of a second, a call starts to feel
 * broken: people pause, then talk over each other. (The phone industry's
 * guideline, ITU-T G.114.)
 */
export const CALL_LIMIT_MS = 150;

const RAD = Math.PI / 180;

/** Shortest possible trip each way, in milliseconds: straight up to the satellite and straight back down. */
export const upAndDownMs = (altitudeKm: number) => ((2 * altitudeKm) / LIGHT_KM_PER_S) * 1000;

/** How many minutes one trip around Earth takes at this height. */
export const periodMin = (altitudeKm: number) => (2 * Math.PI * Math.sqrt((EARTH_KM + altitudeKm) ** 3 / EARTH_MU)) / 60;

/**
 * How far from the point right under a satellite a dish can still use it, as
 * an angle at Earth's center (degrees). Past that, the satellite sits too low
 * in the sky (or under the horizon).
 */
export function reachDeg(altitudeKm: number): number {
  const e = MIN_ELEVATION_DEG * RAD;
  return Math.acos((EARTH_KM * Math.cos(e)) / (EARTH_KM + altitudeKm)) / RAD - MIN_ELEVATION_DEG;
}

/** The share of Earth's surface one satellite at this height can serve (0..1). */
export const coverShare = (altitudeKm: number) => (1 - Math.cos(reachDeg(altitudeKm) * RAD)) / 2;

export type Route = "low" | "high";
export const ROUTES: Route[] = ["low", "high"];

export interface OrbitFacts {
  altitudeKm: number;
  /** Each way, at least, in ms: as shown in the table and on the drawings. */
  shortMs: string;
  /** The same, rounded for a sentence. */
  roundMs: number;
  /** A question and its answer: there and back. */
  replyMs: number;
  /** Percent of Earth one satellite can serve. */
  coverPct: string;
  /** Degrees from the point below it that one satellite reaches. */
  reach: number;
}

const facts = (altitudeKm: number, shortMs: string, roundMs: number, coverPct: string): OrbitFacts => ({
  altitudeKm,
  shortMs,
  roundMs,
  replyMs: Math.round(2 * upAndDownMs(altitudeKm)),
  coverPct,
  reach: reachDeg(altitudeKm),
});

export const ORBITS: Record<Route, OrbitFacts> = {
  low: facts(LEO_KM, upAndDownMs(LEO_KM).toFixed(1), Math.round(upAndDownMs(LEO_KM)), (coverShare(LEO_KM) * 100).toFixed(1)),
  high: facts(GEO_KM, String(Math.round(upAndDownMs(GEO_KM))), Math.round(upAndDownMs(GEO_KM)), String(Math.round(coverShare(GEO_KM) * 100))),
};

/* ----------------------------------------------------------------------------
 * A ring of low-orbit satellites passing over one place
 * ------------------------------------------------------------------------- */

/** One trip around Earth in low orbit, in minutes (about 95). */
export const LEO_PERIOD_MIN = periodMin(LEO_KM);
/** How long one low satellite is usable when it passes straight overhead, in minutes (about 8). */
export const PASS_MIN = ((2 * ORBITS.low.reach) / 360) * LEO_PERIOD_MIN;
/** The fewest satellites in one ring that keep a place covered: the next must rise before the last one sets. */
export const RING_NEEDED = Math.ceil(360 / (2 * ORBITS.low.reach));
/** Widest patch of ground one low satellite serves, in km. */
export const LEO_ACROSS_KM = 2 * ORBITS.low.reach * RAD * EARTH_KM;

export const RING_MIN = 1;
export const RING_MAX = 24;
export const RING_START = 3;

export interface RingResult {
  count: number;
  /** A new satellite comes over the horizon this often, in minutes. */
  everyMin: number;
  /** Minutes with no satellite in view, each time (0 when covered). */
  gapMin: number;
  /** Minutes the next one is already up before the last one sets (0 when there are gaps). */
  overlapMin: number;
  /** Share of the time the call stays up (0..1). */
  upShare: number;
  covered: boolean;
}

export function ringResult(count: number): RingResult {
  const everyMin = LEO_PERIOD_MIN / count;
  return {
    count,
    everyMin,
    gapMin: Math.max(0, everyMin - PASS_MIN),
    overlapMin: Math.max(0, PASS_MIN - everyMin),
    upShare: Math.min(1, PASS_MIN / everyMin),
    covered: count >= RING_NEEDED,
  };
}

/** How many minutes of a ring's passes the farm's test shows. */
export const SIM_MIN = 40;

/**
 * Where satellite `k` of a ring of `count` sits after `minute` minutes, as
 * degrees along its orbit from right over the farm (negative: still coming,
 * positive: going away). The first one has just risen at the start.
 */
export function ringAngle(k: number, count: number, minute: number): number {
  const reach = ORBITS.low.reach;
  const a = -reach - k * (360 / count) + (360 / LEO_PERIOD_MIN) * minute;
  return ((((a + 180) % 360) + 360) % 360) - 180;
}

/** The satellite serving the farm at this minute, if any is in reach. */
export function servingSat(count: number, minute: number): number | null {
  // A hair of slack, so the first satellite counts at the very moment it rises.
  for (let k = 0; k < count; k++) if (Math.abs(ringAngle(k, count, minute)) <= ORBITS.low.reach + 1e-6) return k;
  return null;
}

/** The stretches of the test (as fractions 0..1 of SIM_MIN) when the call is up. */
export function upSpans(count: number): [number, number][] {
  const out: [number, number][] = [];
  const omega = 360 / LEO_PERIOD_MIN;
  const span = (2 * ORBITS.low.reach) / omega;
  for (let k = 0; k < count; k++) {
    for (let lap = 0; lap < 2; lap++) {
      const start = (k * (360 / count) + lap * 360) / omega;
      if (start >= SIM_MIN) continue;
      out.push([start / SIM_MIN, Math.min(SIM_MIN, start + span) / SIM_MIN]);
    }
  }
  out.sort((a, b) => a[0] - b[0]);
  // Join stretches that touch or overlap.
  const merged: [number, number][] = [];
  for (const s of out) {
    const last = merged[merged.length - 1];
    if (last && s[0] <= last[1]) last[1] = Math.max(last[1], s[1]);
    else merged.push([...s]);
  }
  return merged;
}

/* ----------------------------------------------------------------------------
 * Places on the globe
 * ------------------------------------------------------------------------- */

export type Customer = "farm" | "ship" | "tv";
export const CUSTOMERS: Customer[] = ["farm", "ship", "tv"];

/** Anything a member can point at in either view. */
export type Target = Route | Customer | "station";

// Southern latitudes, because the 3D view tips the globe so the equator
// faces up; these end up on the side facing the camera. The high-orbit
// satellite parks over the equator at longitude 0.
export const SITES: Record<Customer | "station", { lat: number; lon: number }> = {
  farm: { lat: -22, lon: -26 },
  station: { lat: -30, lon: -12 },
  ship: { lat: -62, lon: 12 },
  tv: { lat: -4, lon: 38 },
};
export const GEO_LON = 0;

/** Degrees between two places, at Earth's center. */
export function degBetween(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const la1 = a.lat * RAD;
  const la2 = b.lat * RAD;
  const c = Math.sin(la1) * Math.sin(la2) + Math.cos(la1) * Math.cos(la2) * Math.cos((b.lon - a.lon) * RAD);
  return Math.acos(Math.min(1, Math.max(-1, c))) / RAD;
}

/** How far the ship is from the nearest ground station, in km. */
export const SHIP_SHORE_DEG = degBetween(SITES.ship, SITES.station);
export const SHIP_SHORE_KM = SHIP_SHORE_DEG * RAD * EARTH_KM;
/** The ship's signal passed satellite to satellite by laser: up, along at low-orbit height, and down. At least, in ms. */
export const SHIP_LASER_MS = ((2 * LEO_KM + SHIP_SHORE_DEG * RAD * (EARTH_KM + LEO_KM)) / LIGHT_KM_PER_S) * 1000;

/* ----------------------------------------------------------------------------
 * Each customer's plan, and how it works out
 * ------------------------------------------------------------------------- */

export type Relay = "down" | "laser";

export interface Plan {
  orbit: Route | null;
  /** Farm, low orbit: satellites in the ring. */
  count: number;
  /** Ship, low orbit: how the signal gets to land. */
  relay: Relay | null;
}

export const START_PLAN: Plan = { orbit: null, count: RING_START, relay: null };

/** Why a plan did or didn't serve its customer. */
export type Verdict =
  | "call-ok" // farm, low orbit, enough satellites
  | "call-gaps" // farm, low orbit, too few
  | "call-lag" // farm or ship, high orbit: the delay
  | "ship-laser" // ship, low orbit, laser to shore
  | "ship-stranded" // ship, low orbit, nothing in reach to come down to
  | "tv-ok" // tv, high orbit
  | "tv-low"; // tv, low orbit

export interface Outcome {
  customer: Customer;
  plan: Plan;
  verdict: Verdict;
  served: boolean;
  /** Each way, in ms, for the customers who talk. */
  ms: number | null;
  ring: RingResult | null;
}

/** The plan is complete enough to test. */
export function ready(customer: Customer, plan: Plan): boolean {
  if (!plan.orbit) return false;
  return !(customer === "ship" && plan.orbit === "low" && !plan.relay);
}

export function outcomeOf(customer: Customer, plan: Plan): Outcome {
  const base = { customer, plan: { ...plan }, ms: null as number | null, ring: null as RingResult | null };
  if (customer === "tv") {
    return plan.orbit === "high"
      ? { ...base, verdict: "tv-ok", served: true, ms: upAndDownMs(GEO_KM) }
      : { ...base, verdict: "tv-low", served: false };
  }
  if (plan.orbit === "high") return { ...base, verdict: "call-lag", served: false, ms: upAndDownMs(GEO_KM) };
  if (customer === "farm") {
    const ring = ringResult(plan.count);
    return { ...base, verdict: ring.covered ? "call-ok" : "call-gaps", served: ring.covered, ms: upAndDownMs(LEO_KM), ring };
  }
  return plan.relay === "laser"
    ? { ...base, verdict: "ship-laser", served: true, ms: SHIP_LASER_MS }
    : { ...base, verdict: "ship-stranded", served: false };
}

/** A test playing out: when it started (frame clock, ms) and how long it runs. */
export interface OrbitRun {
  start: number;
  duration: number;
}

/** How far a test has played, 0 to 1, read fresh each frame. No run (or a finished one) is 1. */
export function runProgress(run: OrbitRun | null): number {
  if (!run || run.duration <= 0) return 1;
  return Math.min(1, Math.max(0, (performance.now() - run.start) / run.duration));
}

/** How long the test plays, in ms. The farm's ring plays out SIM_MIN minutes; a high-orbit signal visibly takes longer. */
export function testDuration(o: Outcome): number {
  if (o.ring) return 6500;
  return o.plan.orbit === "high" ? 3600 : 1800;
}

/* ----------------------------------------------------------------------------
 * The 3D view
 * ------------------------------------------------------------------------- */

// Scene radii, not to scale.
export const R_EARTH = 2;
export const R_LEO = 2.6;
export const R_GEO = 4.7;

/** How far above the ground a dish's feed sits in the 3D view, so beams meet the dish and not the lawn. */
export const DISH_LIFT = 0.27;

export type V3 = [number, number, number];

export function latLon(lat: number, lon: number, r: number): V3 {
  const la = (lat * Math.PI) / 180;
  const lo = (lon * Math.PI) / 180;
  return [r * Math.cos(la) * Math.sin(lo), r * Math.sin(la), r * Math.cos(la) * Math.cos(lo)];
}

export const siteAt = (s: Customer | "station", r: number): V3 => latLon(SITES[s].lat, SITES[s].lon, r);

const norm = (v: V3): V3 => {
  const l = Math.hypot(v[0], v[1], v[2]);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * A great circle starting over `from` and heading toward `toward`: `at(deg, r)`
 * is the point `deg` degrees along it, `r` from the center. `axis` is what it
 * turns around.
 */
export function greatCircle(from: V3, toward: V3) {
  const f = norm(from);
  const t = norm(toward);
  const d = dot(f, t);
  const side = norm([t[0] - f[0] * d, t[1] - f[1] * d, t[2] - f[2] * d]);
  return {
    f,
    side,
    axis: norm(cross(f, side)),
    at: (deg: number, r: number): V3 => {
      const a = deg * RAD;
      return [r * (f[0] * Math.cos(a) + side[0] * Math.sin(a)), r * (f[1] * Math.cos(a) + side[1] * Math.sin(a)), r * (f[2] * Math.cos(a) + side[2] * Math.sin(a))];
    },
  };
}

/** The farm's ring runs over the farm, heading for the ground station. */
export const FARM_RING = greatCircle(siteAt("farm", 1), siteAt("station", 1));
/** The ship's laser path runs over the ship toward the ground station. */
export const SHIP_PATH = greatCircle(siteAt("ship", 1), siteAt("station", 1));

/** Satellites a laser-relayed signal passes through on the way from the ship to shore (drawing only). */
export const SHIP_HOPS = 4;

/** Points a signal passes through in 3D: radio up, laser along (if any), radio down. */
export function route3D(customer: Customer, plan: Plan): V3[] {
  const lift = R_EARTH + DISH_LIFT;
  const from = siteAt(customer, lift);
  const station = siteAt("station", lift);
  if (plan.orbit === "high") {
    const geo = latLon(0, GEO_LON, R_GEO);
    // TV goes up once and comes down everywhere; the drawing shows the climb.
    return customer === "tv" ? [from, geo] : [from, geo, station];
  }
  if (customer === "ship") {
    if (plan.relay !== "laser") return [from, SHIP_PATH.at(0, R_LEO)];
    const hops = Array.from({ length: SHIP_HOPS }, (_, i) => SHIP_PATH.at((SHIP_SHORE_DEG * i) / (SHIP_HOPS - 1), R_LEO));
    return [from, ...hops, station];
  }
  if (customer === "tv") return [from, latLon(SITES.tv.lat, SITES.tv.lon, R_LEO)];
  // The farm: up to the satellite serving it, and down to the ground station nearby.
  return [from, FARM_RING.at(0, R_LEO), station];
}

/* ----------------------------------------------------------------------------
 * The flat cross-section
 * ------------------------------------------------------------------------- */

export const FLAT = {
  cx: 180,
  cy: 470,
  earth: 250,
  leo: 300,
  geo: 420,
};

/** Where each place sits on the cross-section, in degrees from straight up. */
export const FLAT_AT: Record<Customer | "station", number> = {
  farm: -28,
  station: -14,
  tv: 4,
  ship: 24,
};
/** The drawn stretch of orbit, either side of straight up. */
export const FLAT_SPAN = 44;

export function flatPoint(angleDeg: number, r: number): [number, number] {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return [FLAT.cx + r * Math.cos(a), FLAT.cy + r * Math.sin(a)];
}

/** Points a signal passes through on the cross-section. */
export function routeFlat(customer: Customer, plan: Plan, farmSat: number | null = 0): number[][] {
  const from = flatPoint(FLAT_AT[customer], FLAT.earth);
  const station = flatPoint(FLAT_AT.station, FLAT.earth);
  if (plan.orbit === "high") {
    const geo = flatPoint(0, FLAT.geo);
    return customer === "tv" ? [from, geo] : [from, geo, station];
  }
  if (customer === "ship") {
    if (plan.relay !== "laser") return [from, flatPoint(FLAT_AT.ship, FLAT.leo)];
    const a = FLAT_AT.ship;
    const b = FLAT_AT.station;
    const hops = Array.from({ length: SHIP_HOPS }, (_, i) => flatPoint(a + ((b - a) * i) / (SHIP_HOPS - 1), FLAT.leo));
    return [from, ...hops, station];
  }
  if (customer === "tv") return [from, flatPoint(FLAT_AT.tv, FLAT.leo)];
  if (farmSat === null) return [from];
  return [from, flatPoint(FLAT_AT.farm + farmSat, FLAT.leo), station];
}

/** The part of a polyline from its start to `t` (0..1) of its length. */
export function beamUpTo(points: number[][], t: number): number[][] {
  if (t >= 1 || points.length < 2) return points;
  const out: number[][] = [points[0]];
  const segs = points.slice(1).map((p, i) => Math.hypot(...p.map((v, k) => v - points[i][k])));
  const total = segs.reduce((a, b) => a + b, 0);
  let left = t * total;
  for (let i = 0; i < segs.length; i++) {
    if (left >= segs[i]) {
      out.push(points[i + 1]);
      left -= segs[i];
    } else {
      const f = segs[i] ? left / segs[i] : 0;
      out.push(points[i].map((v, k) => v + (points[i + 1][k] - v) * f));
      break;
    }
  }
  return out;
}

/** A point `u` (0..1) of the way along a path of points. */
export function along(points: number[][], u: number): number[] {
  const drawn = beamUpTo(points, Math.min(1, Math.max(0, u)));
  return drawn[drawn.length - 1];
}
