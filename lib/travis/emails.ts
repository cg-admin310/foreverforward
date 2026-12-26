// The emails that go out once a case manager approves them.

import { renderEmail, type RenderedEmail } from "@/lib/email/layout";
import { whenLA } from "@/lib/travis/labels";
import type { AppointmentPayload } from "@/lib/travis/types";

const REASON = "You're getting this because you're in a Forever Forward program and your case manager wrote to you.";

export function caseEmail(r: { subject: string; body: string }): RenderedEmail {
  const paragraphs = r.body.split(/\n{2,}/).map((t) => t.trim()).filter(Boolean);
  return renderEmail({
    subject: r.subject,
    preview: paragraphs.find((p) => p.length > 30)?.slice(0, 120) ?? r.subject,
    heading: r.subject,
    blocks: paragraphs.map((text) => ({ kind: "p" as const, text })),
    reason: REASON,
  });
}

const KIND: Record<AppointmentPayload["kind"], string> = { call: "Phone call", video: "Video call", in_person: "In person" };

function calendarUrl(a: { title: string; startsAt: string; minutes: number; location: string }): string {
  const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
  const start = new Date(a.startsAt);
  const q = new URLSearchParams({
    action: "TEMPLATE",
    text: `Forever Forward: ${a.title}`,
    dates: `${stamp(start)}/${stamp(new Date(start.getTime() + a.minutes * 60_000))}`,
    location: a.location,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function appointmentEmail(r: {
  firstName: string;
  staffName: string;
  title: string;
  kind: AppointmentPayload["kind"];
  startsAt: string;
  minutes: number;
  location: string;
  message: string;
}): RenderedEmail {
  const when = `${whenLA(r.startsAt)} (Los Angeles time)`;
  const where = r.location || (r.kind === "call" ? `${r.staffName} will call you` : "");
  return renderEmail({
    subject: `You're booked: ${r.title}, ${whenLA(r.startsAt)}`,
    preview: `${KIND[r.kind]} with ${r.staffName}, ${when}.`,
    eyebrow: "Appointment",
    heading: r.title,
    blocks: [
      { kind: "p", text: `Hi ${r.firstName},` },
      { kind: "p", text: r.message },
      {
        kind: "details",
        rows: [
          ["When", when],
          ["How long", `${r.minutes} minutes`],
          ["How", KIND[r.kind]],
          ...(where ? ([["Where", where]] as [string, string][]) : []),
          ["With", r.staffName],
        ],
      },
      { kind: "p", text: "Can't make it? Just reply to this email and we'll find another time." },
    ],
    button: { label: "Add to Google Calendar", href: calendarUrl(r) },
    reason: REASON,
  });
}

export function appointmentCancelledEmail(r: { firstName: string; staffName: string; title: string; startsAt: string }): RenderedEmail {
  return renderEmail({
    subject: `Cancelled: ${r.title}, ${whenLA(r.startsAt)}`,
    preview: `Your appointment on ${whenLA(r.startsAt)} is cancelled.`,
    eyebrow: "Appointment",
    heading: "This one's cancelled.",
    blocks: [
      { kind: "p", text: `Hi ${r.firstName},` },
      { kind: "p", text: `Your appointment "${r.title}" on **${whenLA(r.startsAt)}** is cancelled. Reply to this email to set a new time with ${r.staffName}.` },
    ],
    reason: REASON,
  });
}
