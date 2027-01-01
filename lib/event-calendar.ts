// "Add to calendar" for one event: a calendar file for phones, Apple and
// Outlook, and a link that fills in a new Google Calendar event.

import { SITE_URL } from "@/lib/site";

export interface CalendarEvent {
  id: string;
  slug: string;
  title: string;
  short_description: string | null;
  start_datetime: string;
  end_datetime: string | null;
  venue_name: string | null;
  address_line1: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  is_virtual: boolean | null;
}

/** No end time on the event? Hold two hours. */
const DEFAULT_LENGTH = 2 * 60 * 60 * 1000;

/** "20270120T030000Z" */
const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");

function parts(e: CalendarEvent) {
  const start = new Date(e.start_datetime);
  const end = e.end_datetime ? new Date(e.end_datetime) : new Date(start.getTime() + DEFAULT_LENGTH);
  const url = `${SITE_URL}/events/${e.slug}`;
  const cityLine = [e.city, [e.state, e.zip_code].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  const where = e.is_virtual ? "Online" : [e.venue_name, e.address_line1, cityLine].filter(Boolean).join(", ");
  const about = [e.short_description?.trim(), `Details: ${url}`].filter(Boolean).join("\n\n");
  return { start, end, url, where, about };
}

export function googleCalendarUrl(e: CalendarEvent): string {
  const { start, end, where, about } = parts(e);
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: e.title,
    dates: `${stamp(start)}/${stamp(end)}`,
    details: about,
    location: where,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

const escape = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r\n|\r|\n/g, "\\n");

/** Calendar files allow 75 bytes a line; longer ones carry on after a space. */
function fold(line: string): string {
  const size = (s: string) => new TextEncoder().encode(s).length;
  const out: string[] = [];
  let now = "";
  for (const ch of line) {
    if (size(now + ch) > 74) {
      out.push(now);
      now = "";
    }
    now += ch;
  }
  return [...out, now].join("\r\n ");
}

export function calendarFile(e: CalendarEvent): string {
  const { start, end, url, where, about } = parts(e);
  return (
    [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Forever Forward//Events//EN",
      "BEGIN:VEVENT",
      `UID:${e.id}@4everforward.net`,
      `DTSTAMP:${stamp(new Date())}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${escape(e.title)}`,
      ...(where ? [`LOCATION:${escape(where)}`] : []),
      `DESCRIPTION:${escape(about)}`,
      `URL:${url}`,
      "END:VEVENT",
      "END:VCALENDAR",
    ]
      .map(fold)
      .join("\r\n") + "\r\n"
  );
}
