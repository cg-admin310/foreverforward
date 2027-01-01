// Ages from a birth date, counted in Los Angeles so the page and the server
// always agree on what day it is.

const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date());

/** Whole years old today, or null when it isn't a real date in the past. */
export function ageFrom(born: string, on = today()): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(born)) return null;
  const date = new Date(`${born}T00:00:00Z`);
  if (Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== born || born > on) return null;
  const years = Number(on.slice(0, 4)) - Number(born.slice(0, 4)) - (on.slice(5) < born.slice(5) ? 1 : 0);
  return years > 110 ? null : years;
}
