// Learn to earn. Learning is always open. The games that are only for fun run
// on charge, and charge comes from learning: jobs, courses, projects and
// learning games. Everyone also gets some free each day.

/** Seconds of play for each point earned. 60 points is 6 minutes. */
export const PER_POINT = 6;
export const START_CHARGE = 15 * 60;
export const DAILY_FREE = 10 * 60;
export const MAX_CHARGE = 3 * 60 * 60;

export const chargeText = (s: number) => {
  const m = Math.floor(s / 60);
  if (m >= 60) return `${Math.floor(m / 60)} h ${m % 60} min`;
  return s > 0 && m === 0 ? "under a minute" : `${m} min`;
};
/** The day, in the player's own time zone. */
export const today = () => {
  const d = new Date();
  return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
};
