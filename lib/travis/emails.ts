// The emails that go out once a case manager approves them.

import { escapeHtml, renderEmail, typed, type Block, type RenderedEmail } from "@/lib/email/layout";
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

/** A sentence that ends in a link. */
const pageLink = (lead: string, label: string, url: string): Block => ({
  kind: "html",
  html: `<p style="margin:0 0 16px 0;">${escapeHtml(lead)} <a href="${escapeHtml(url)}" style="color:#0F1E45;font-weight:600;">${escapeHtml(label)}</a>, or just reply to this email.</p>`,
  text: `${lead} ${label}: ${url} Or just reply to this email.`,
});

const PRIVATE = "This link is just for you. Please don't forward it.";

/** Their private page: the intake, or picking a time to talk. */
export function clientLinkEmail(r: { firstName: string; staffName: string | null; ask: "intake" | "book"; note: string; url: string; nudge?: boolean }): RenderedEmail {
  const intake = r.ask === "intake";
  const from = r.staffName ?? "Forever Forward";
  const paragraphs = r.note.split(/\n{2,}/).map((t) => t.trim()).filter(Boolean);
  return renderEmail({
    subject: r.nudge ? "Your intake is ready when you are" : intake ? `${from} sent you a short intake form` : `Pick a time to talk with ${from}`,
    preview: intake ? "About 10 minutes, on your phone. It saves as you go." : "Choose a time that works for you. It takes a minute.",
    eyebrow: intake ? "Path Forward intake" : "Let's talk",
    heading: intake ? (r.nudge ? "Ready when you are." : "Tell us where you're headed.") : "When's a good time?",
    blocks: [
      // The first name can come straight from a public form, so it is never allowed to be a link.
      { kind: "p", text: typed(r.firstName, 40) ? `Hi ${typed(r.firstName, 40)},` : "Hi," },
      ...paragraphs.map((text) => ({ kind: "p" as const, text })),
      {
        kind: "p",
        text: intake
          ? "A few questions help us build a plan around you: what you want, what you're good at, and what could get in the way. It takes about 10 minutes, it saves as you go, and Travis, our AI assistant, can help you fill it in."
          : "Pick a day and time that works for you. While you're there you can also start your intake, so we already know the basics when we talk.",
      },
    ],
    button: { label: intake ? "Open my intake" : "Pick a time", href: r.url },
    after: [{ kind: "p", text: `${PRIVATE} Stuck, or rather talk it through? Reply to this email.` }],
    reason: "You're getting this because you signed up with Forever Forward, or your case manager wrote to you.",
  });
}

/** Sent by the schedule: the day before, and about an hour before. */
export function appointmentReminderEmail(r: { firstName: string; staffName: string; title: string; kind: AppointmentPayload["kind"]; startsAt: string; minutes: number; location: string; soon: boolean; url?: string }): RenderedEmail {
  const where = r.location || (r.kind === "call" ? `${r.staffName} will call you` : "");
  return renderEmail({
    subject: r.soon ? `Coming up soon: ${r.title}` : `Reminder: ${r.title}, ${whenLA(r.startsAt)}`,
    preview: `${KIND[r.kind]} with ${r.staffName}, ${whenLA(r.startsAt)}.`,
    eyebrow: "Reminder",
    heading: r.soon ? "See you soon." : "Just a reminder.",
    blocks: [
      { kind: "p", text: `Hi ${r.firstName},` },
      {
        kind: "details",
        rows: [
          ["What", r.title],
          ["When", `${whenLA(r.startsAt)} (Los Angeles time)`],
          ["How", `${KIND[r.kind]}, ${r.minutes} minutes`],
          ...(where ? ([["Where", where]] as [string, string][]) : []),
          ["With", r.staffName],
        ],
      },
    ],
    after: [r.url ? pageLink("Can't make it?", "Move or cancel it here", r.url) : { kind: "p", text: "Can't make it? Just reply to this email." }],
    reason: REASON,
  });
}

/** A step on their list is due. */
export function stepsDueEmail(r: { firstName: string; steps: { text: string; when: string }[]; url: string }): RenderedEmail {
  return renderEmail({
    subject: r.steps.length === 1 ? `Due ${r.steps[0].when}: ${r.steps[0].text}` : "A few of your next steps are due",
    preview: r.steps.map((s) => s.text).join(". "),
    eyebrow: "Your next steps",
    heading: "One step at a time.",
    blocks: [
      { kind: "p", text: `Hi ${r.firstName},` },
      { kind: "details", rows: r.steps.map((s) => [`Due ${s.when}`, s.text]) },
      { kind: "p", text: "Already done? Check it off so your case manager knows. If something's in the way, reply and tell us." },
    ],
    button: { label: "See my steps", href: r.url },
    reason: `${REASON} You can turn reminders off on your page.`,
  });
}

/** A case manager's day, first thing on a weekday morning. */
export function morningEmail(r: { firstName: string; today: { when: string; name: string; title: string }[]; urgent: { name: string; why: string }[]; soon: { name: string; why: string }[]; intakes: string[]; url: string }): RenderedEmail {
  const count = r.urgent.length + r.soon.length;
  return renderEmail({
    subject: `Your day: ${r.today.length} booked, ${count} to look at`,
    preview: r.today[0] ? `First up: ${r.today[0].name}, ${r.today[0].when}.` : "Nothing booked today.",
    eyebrow: "From Travis",
    heading: `Good morning, ${r.firstName}.`,
    blocks: [
      ...(r.today.length ? [{ kind: "details" as const, title: "Booked today", rows: r.today.map((t): [string, string] => [t.when, `${t.name}: ${t.title}`]) }] : [{ kind: "p" as const, text: "Nothing is booked today." }]),
      ...(r.intakes.length ? [{ kind: "p" as const, text: `**New intakes to read:** ${r.intakes.join(", ")}.` }] : []),
      ...(count ? [{ kind: "details" as const, title: "Need a look", rows: [...r.urgent, ...r.soon].slice(0, 10).map((x): [string, string] => [x.name, x.why]) }] : []),
    ],
    button: { label: "Open my cases", href: r.url },
    reason: "You're getting this because the morning note is on in your booking settings.",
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
  /** Their private page, where they can move or cancel it. */
  url?: string;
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
      ...(r.message ? [{ kind: "p" as const, text: r.message }] : []),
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
      { kind: "p", text: "Add it to your calendar so it doesn't slip by. We'll email you a reminder too." },
    ],
    button: { label: "Add to Google Calendar", href: calendarUrl(r) },
    after: [r.url ? pageLink("Can't make it?", "Move or cancel it here", r.url) : { kind: "p", text: "Can't make it? Just reply to this email and we'll find another time." }],
    reason: REASON,
  });
}

export function appointmentCancelledEmail(r: { firstName: string; staffName: string; title: string; startsAt: string; url?: string }): RenderedEmail {
  return renderEmail({
    subject: `Cancelled: ${r.title}, ${whenLA(r.startsAt)}`,
    preview: `Your appointment on ${whenLA(r.startsAt)} is cancelled.`,
    eyebrow: "Appointment",
    heading: "This one's cancelled.",
    blocks: [
      { kind: "p", text: `Hi ${r.firstName},` },
      { kind: "p", text: `Your appointment "${r.title}" on **${whenLA(r.startsAt)}** is cancelled. Want a new time with ${r.staffName}? ${r.url ? "Pick one below, or reply to this email." : "Reply to this email."}` },
    ],
    button: r.url ? { label: "Pick a new time", href: r.url } : undefined,
    reason: REASON,
  });
}
