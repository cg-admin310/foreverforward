// Space internet as data. Real distances drive the numbers members see; the
// drawing squeezes them so both orbits fit on screen, and says so. Wording
// lives in copy.ts; this file is numbers and geometry only.

export const LEO_KM = 550;
export const GEO_KM = 35_786;
export const LIGHT_KM_PER_S = 299_792;

/** Shortest possible up-and-down trip, in milliseconds (straight overhead). */
export const upAndDownMs = (altitudeKm: number) => ((2 * altitudeKm) / LIGHT_KM_PER_S) * 1000;

export type Route = "low" | "high";
export const ROUTES: Route[] = ["low", "high"];

/** Anything a member can point at in either view. */
export type Target = Route | "home" | "station";

export const ORBITS: Record<Route, { altitudeKm: number; shortMs: string; roundMs: number }> = {
  low: {
    altitudeKm: LEO_KM,
    /** The figure shown in the table and on the drawing. */
    shortMs: upAndDownMs(LEO_KM).toFixed(1),
    /** The same figure rounded for a sentence. */
    roundMs: Math.round(upAndDownMs(LEO_KM)),
  },
  high: {
    altitudeKm: GEO_KM,
    shortMs: String(Math.round(upAndDownMs(GEO_KM))),
    roundMs: Math.round(upAndDownMs(GEO_KM) / 10) * 10,
  },
};

// Scene radii, not to scale.
export const R_EARTH = 2;
export const R_LEO = 2.6;
export const R_GEO = 4.7;

/** How far above the ground a dish's feed sits in the 3D view, so beams meet the dish and not the lawn. */
export const DISH_LIFT = 0.27;

export function latLon(lat: number, lon: number, r: number): [number, number, number] {
  const la = (lat * Math.PI) / 180;
  const lo = (lon * Math.PI) / 180;
  return [r * Math.cos(la) * Math.sin(lo), r * Math.sin(la), r * Math.cos(la) * Math.cos(lo)];
}

// Southern latitudes, because the 3D view tips the globe so the equator
// faces up; these end up on the side facing the camera.
export const HOME = { lat: -22, lon: -26 };
export const STATION = { lat: -28, lon: 24 };

/** How many low-orbit satellites pass a signal along between the dish and the ground station. */
export const LOW_HOPS = 4;

/** Where those satellites sit in the 3D view. */
export function hops3D(): [number, number, number][] {
  const out: [number, number, number][] = [];
  for (let i = 0; i < LOW_HOPS; i++) {
    const f = i / (LOW_HOPS - 1);
    out.push(latLon(HOME.lat + (STATION.lat - HOME.lat) * f, HOME.lon + (STATION.lon - HOME.lon) * f, R_LEO));
  }
  return out;
}

/**
 * Points a signal passes through, in 3D scene units. The first and last legs
 * are radio (dish to satellite); any legs between satellites are laser links.
 */
export function route3D(route: Route): [number, number, number][] {
  const home = latLon(HOME.lat, HOME.lon, R_EARTH + DISH_LIFT);
  const station = latLon(STATION.lat, STATION.lon, R_EARTH + DISH_LIFT);
  if (route === "high") return [home, latLon(0, 1, R_GEO), station];
  return [home, ...hops3D(), station];
}

/** The same trip in the flat cross-section's coordinates. */
export const FLAT = {
  cx: 180,
  cy: 470,
  earth: 250,
  leo: 300,
  geo: 420,
};

/** Where the home dish and the ground station sit on the cross-section, in degrees from straight up. */
export const FLAT_HOME = -22;
export const FLAT_STATION = 22;
/** Degrees between neighboring low-orbit satellites on the cross-section. */
export const FLAT_SPACING = (FLAT_STATION - FLAT_HOME) / (LOW_HOPS - 1);

export function flatPoint(angleDeg: number, r: number): [number, number] {
  const a = ((angleDeg - 90) * Math.PI) / 180;
  return [FLAT.cx + r * Math.cos(a), FLAT.cy + r * Math.sin(a)];
}

/**
 * Low-orbit satellites keep moving. `phase` is how far they've travelled, in
 * degrees; this turns it into how far the nearest one is from being right
 * over the dish (between minus half a gap and plus half a gap). When it
 * wraps, the dish has handed over to the next satellite.
 */
export function wrapDrift(phase: number): number {
  const half = FLAT_SPACING / 2;
  return ((((phase + half) % FLAT_SPACING) + FLAT_SPACING) % FLAT_SPACING) - half;
}

/** Every low-orbit satellite drawn on the cross-section, as angles. */
export function flatSatAngles(drift = 0): number[] {
  return Array.from({ length: LOW_HOPS + 2 }, (_, i) => FLAT_HOME + drift + (i - 1) * FLAT_SPACING);
}

/** The ones a low-orbit signal hops through right now. */
export function flatHopAngles(drift = 0): number[] {
  return Array.from({ length: LOW_HOPS }, (_, i) => FLAT_HOME + drift + i * FLAT_SPACING);
}

export function routeFlat(route: Route, drift = 0): number[][] {
  const home = flatPoint(FLAT_HOME, FLAT.earth);
  const station = flatPoint(FLAT_STATION, FLAT.earth);
  if (route === "high") return [home, flatPoint(0, FLAT.geo), station];
  return [home, ...flatHopAngles(drift).map((a) => flatPoint(a, FLAT.leo)), station];
}

/** The part of a polyline from its start to `t` (0..1) of its length. */
export function beamUpTo(points: number[][], t: number): number[][] {
  if (t >= 1) return points;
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
