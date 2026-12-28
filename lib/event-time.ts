// Event times are always shown and typed in the event's own timezone. The
// server runs on UTC, so formatting without one shows the wrong hour.

export const EVENT_TIMEZONE = "America/Los_Angeles";

export const eventZone = (timezone?: string | null) => timezone || EVENT_TIMEZONE;

/** "2027-02-06T19:00", the way a date-and-time box wants it. */
export function toLocalInput(iso: string, timezone?: string | null): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: eventZone(timezone),
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const p = Object.fromEntries(parts.map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}

/** What was typed in the box, read as the event's own clock, as an ISO time. */
export function fromLocalInput(value: string, timezone?: string | null): string {
  const target = Date.parse(`${value.slice(0, 16)}:00Z`);
  let guess = target;
  // Twice, so a guess that lands across a clock change settles.
  for (let i = 0; i < 2; i++) {
    guess += target - Date.parse(`${toLocalInput(new Date(guess).toISOString(), timezone)}:00Z`);
  }
  return new Date(guess).toISOString();
}
