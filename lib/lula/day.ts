// One calendar for LULA: Los Angeles days. An evening finish stays on that evening.

const LA = "America/Los_Angeles";
const key = new Intl.DateTimeFormat("en-CA", { timeZone: LA, year: "numeric", month: "2-digit", day: "2-digit" });
const text = new Intl.DateTimeFormat("en-US", { timeZone: LA, month: "short", day: "numeric", year: "numeric" });

/** "2026-12-31", to tell whether two finishes were on the same day. */
export const laDay = (at: number) => key.format(at);
/** "Dec 31, 2026", to read. */
export const laDate = (at: number) => text.format(at);
