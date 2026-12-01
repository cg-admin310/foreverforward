// Where the sun is over South Los Angeles at a given moment, and which look
// the home page's neighborhood should show. Pure functions: the same code runs
// on the server (a first guess) and in the browser (the real answer).
//
// Sun position: NOAA's general solar position equations (accurate to a few
// tenths of a degree, plenty for picking a time of day).

export type Phase = "night" | "dawn" | "day" | "golden" | "dusk";
export const PHASES: Phase[] = ["dawn", "day", "golden", "dusk", "night"];

export const PHASE_LABEL: Record<Phase, string> = {
  dawn: "Sunrise",
  day: "Day",
  golden: "Golden hour",
  dusk: "Dusk",
  night: "Night",
};

// South Los Angeles.
const LAT = 33.99;
const LON = -118.3;

const rad = (d: number) => (d * Math.PI) / 180;
const deg = (r: number) => (r * 180) / Math.PI;

/** Solar elevation in degrees, and whether the sun is rising (before solar noon). */
export function sunPosition(date: Date): { elevation: number; rising: boolean } {
  const ms = date.getTime();
  const start = Date.UTC(date.getUTCFullYear(), 0, 1);
  const dayOfYear = Math.floor((ms - start) / 86400000);
  const hoursUtc = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const g = ((2 * Math.PI) / 365) * (dayOfYear + (hoursUtc - 12) / 24);

  const eqTime =
    229.18 *
    (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl =
    0.006918 -
    0.399912 * Math.cos(g) +
    0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) +
    0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) +
    0.00148 * Math.sin(3 * g);

  // True solar time in minutes (longitude in degrees east; LA is negative).
  const solarMinutes = hoursUtc * 60 + eqTime + 4 * LON;
  // Degrees from solar noon, wrapped into -180..180 (UTC days roll over mid-afternoon in LA).
  const hourAngle = ((((solarMinutes / 4 - 180) % 360) + 540) % 360) - 180;
  const cosZenith =
    Math.sin(rad(LAT)) * Math.sin(decl) + Math.cos(rad(LAT)) * Math.cos(decl) * Math.cos(rad(hourAngle));
  const elevation = 90 - deg(Math.acos(Math.max(-1, Math.min(1, cosZenith))));
  return { elevation, rising: hourAngle < 0 };
}

/** Which look to show. */
export function phaseAt(date: Date): Phase {
  const { elevation, rising } = sunPosition(date);
  if (elevation < -8) return "night";
  if (rising) return elevation < 5 ? "dawn" : "day";
  if (elevation > 12) return "day";
  if (elevation > 1) return "golden";
  return "dusk";
}

/** "7:42 PM", in Los Angeles. */
export function laTime(date: Date): string {
  return new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles" }).format(date);
}
