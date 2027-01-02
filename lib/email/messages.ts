// The emails people get back after they reach out on the site. Each one says
// it arrived, what we heard, what happens next and by when, and where to go
// meanwhile. The timing matches what each form promises on the page.

import { renderEmail, typed, type Block, type RenderedEmail } from "@/lib/email/layout";
import { CONTACT_INFO } from "@/lib/constants";
import { emailUrl } from "@/lib/site";
import { EXPERIENCES } from "@/lib/data/experiences";

const hi = (name?: string | null) => {
  const first = typed(name, 40).split(" ")[0];
  return first ? `Hi ${first},` : "Hi,";
};

const CALL = `Need us sooner? Call or text **${CONTACT_INFO.phone}**, or just reply to this email.`;

// ---------------------------------------------------------------------------
// Contact form
// ---------------------------------------------------------------------------

// What they wrote is not sent back. Anyone can type anyone's address into the form, and the message
// would reach that person under our name. Staff still get the whole message.
export function contactReceived(r: { firstName?: string; topic?: string; subject?: string; message?: string }): RenderedEmail {
  const topic = typed(r.topic, 60);
  return renderEmail({
    subject: "We got your message",
    preview: "A real person on our team will get back to you, usually within a few business days.",
    eyebrow: "Message received",
    heading: "Thanks for reaching out.",
    blocks: [
      { kind: "p", text: hi(r.firstName) },
      {
        kind: "p",
        text: "Your message landed in our inbox. A real person on our team reads every one and will get back to you, usually within a few business days.",
      },
      ...(topic ? [{ kind: "details" as const, title: "What you sent", rows: [["Topic", topic]] as [string, string][] }] : []),
      { kind: "p", text: CALL },
    ],
    button: { label: "See our programs", href: emailUrl("/programs") },
    reason: "You're getting this because you sent a message through the contact form at 4everforward.net.",
  });
}

// ---------------------------------------------------------------------------
// Volunteer application
// ---------------------------------------------------------------------------

export function volunteerReceived(r: { firstName?: string; roles?: string[]; availability?: string }): RenderedEmail {
  const roles = (r.roles ?? []).map((x) => typed(x, 60)).filter(Boolean).slice(0, 8);
  r = { ...r, availability: typed(r.availability, 60) };
  return renderEmail({
    subject: "Thanks for offering to volunteer",
    preview: "We'll read your application and reach out within a week.",
    eyebrow: "Volunteer application",
    heading: "Thank you for raising your hand.",
    blocks: [
      { kind: "p", text: hi(r.firstName) },
      {
        kind: "p",
        text: "Your application to volunteer with Forever Forward came through. People who give their time are a big part of how fathers and families here move forward, and we're glad you want in.",
      },
      {
        kind: "details",
        title: "What you told us",
        rows: [
          ...(roles.length ? ([["Interested in", roles.join(", ")]] as [string, string][]) : []),
          ...(r.availability ? ([["Availability", r.availability]] as [string, string][]) : []),
        ],
      },
      {
        kind: "steps",
        title: "What happens next",
        items: [
          "We read your application and reach out **within a week** to find a good fit.",
          "We set up a short call to talk about where you'd help and when.",
          "Working with youth? That role needs a **Live Scan background check** first. We'll walk you through it.",
        ],
      },
      { kind: "p", text: CALL },
    ],
    button: { label: "See upcoming events", href: emailUrl("/events") },
    reason: "You're getting this because you applied to volunteer at 4everforward.net.",
  });
}

// ---------------------------------------------------------------------------
// Work with us (/work-with-us)
// ---------------------------------------------------------------------------

export function teamReceived(r: { firstName?: string; role: string; youth: boolean }): RenderedEmail {
  return renderEmail({
    subject: "Thanks for wanting to work with us",
    preview: "We'll read what you sent and reach out within a week.",
    eyebrow: "Work with us",
    heading: "Thank you for reaching out.",
    blocks: [
      { kind: "p", text: hi(r.firstName) },
      { kind: "p", text: `We got your note about working with Forever Forward${typed(r.role, 60) ? ` as a **${typed(r.role, 60)}**` : ""}. A person on our team reads every one.` },
      {
        kind: "steps",
        title: "What happens next",
        items: [
          "We read what you sent and reach out **within a week**.",
          "If it looks like a fit, we set up a short call to talk about the work, the hours and the pay.",
          ...(r.youth ? ["Working with anyone under 18 takes a **Live Scan background check** and mandated-reporter training first. We'll walk you through both."] : []),
        ],
      },
      { kind: "p", text: CALL },
    ],
    button: { label: "Read our story", href: emailUrl("/about") },
    reason: "You're getting this because you asked about working with us at 4everforward.net.",
  });
}

// ---------------------------------------------------------------------------
// Partner request
// ---------------------------------------------------------------------------

const PARTNER_TYPES: Record<string, string> = {
  offer_courses: "Offer our courses to your members",
  host_session: "Host a Future Tech Session at your site",
  instructor_class: "A Forever Forward instructor teaching your members",
  refer_people: "Refer people you serve to our programs",
  ...Object.fromEntries(EXPERIENCES.map((e) => [e.id, e.name])),
  community_org: "Community organization",
  employer: "Employer or trade program",
  sponsor: "Sponsor",
  school: "School",
  other: "Other / not sure",
};

export const partnerTypeLabel = (v?: string) => (v ? PARTNER_TYPES[v] ?? v : "");

export function partnerReceived(r: {
  firstName?: string;
  organization?: string;
  partnershipType?: string;
  preferredDates?: string;
  groupSize?: string;
  ages?: string;
}): RenderedEmail {
  r = { ...r, organization: typed(r.organization), preferredDates: typed(r.preferredDates), groupSize: typed(r.groupSize, 40), ages: typed(r.ages, 40) };
  const scheduled = r.partnershipType === "host_session" || r.partnershipType === "instructor_class" || EXPERIENCES.some((e) => e.id === r.partnershipType);
  const courses = r.partnershipType === "offer_courses";
  const rows: [string, string][] = [
    ...(r.organization ? ([["Organization", r.organization]] as [string, string][]) : []),
    ...(r.partnershipType ? ([["Looking to", partnerTypeLabel(r.partnershipType)]] as [string, string][]) : []),
    ...(r.preferredDates ? ([["Dates or season", r.preferredDates]] as [string, string][]) : []),
    ...(r.groupSize ? ([["Group size", r.groupSize]] as [string, string][]) : []),
    ...(r.ages ? ([["Ages", r.ages]] as [string, string][]) : []),
  ];
  return renderEmail({
    subject: `Thanks for reaching out${r.organization ? `, ${r.organization}` : ""}`,
    preview: "We'll read it and reach out within a few business days.",
    eyebrow: "Partnership request",
    heading: "Let's build something together.",
    blocks: [
      { kind: "p", text: hi(r.firstName) },
      {
        kind: "p",
        text: `Thanks for wanting to work with Forever Forward${r.organization ? ` on behalf of **${r.organization}**` : ""}. We read every request ourselves and will reach out **within a few business days**.`,
      },
      { kind: "details", title: "What you sent", rows },
      {
        kind: "steps",
        title: "What happens next",
        items: scheduled
          ? [
              "We check your dates against our instructors' calendars.",
              "We set up a short call to talk through your space, your group and what they want to learn.",
              "We send a plan with the date, what we bring and what you'll need on site.",
            ]
          : courses
            ? [
                "We set up a short call to learn about your members and what they need.",
                "We show you the Learning Network: the courses, how classes run and how your team gets access.",
                "If it fits, your organization joins and your first class gets a date.",
              ]
            : [
                "We set up a short call to learn more about you.",
                "Together we figure out the best way to work together.",
              ],
      },
    ],
    button: courses
      ? { label: "Browse the course catalog", href: emailUrl("/network/courses") }
      : { label: "See our programs", href: emailUrl("/programs") },
    after: [{ kind: "p", text: CALL }],
    reason: "You're getting this because you sent a partnership request at 4everforward.net.",
  });
}

// ---------------------------------------------------------------------------
// Program sign-up (/get-involved/enroll and program pages)
// ---------------------------------------------------------------------------

export function programSignupReceived(r: {
  name?: string;
  programName: string;
  programUrl: string;
}): RenderedEmail {
  return renderEmail({
    subject: `You're on the list for ${r.programName}`,
    preview: "A real person from Forever Forward will reach out within a week.",
    eyebrow: "You're signed up",
    heading: `You're on the list for ${r.programName}.`,
    blocks: [
      { kind: "p", text: hi(r.name) },
      {
        kind: "p",
        text: `Thanks for signing up. Taking this step matters, and we don't take it lightly. You're on the list for **${r.programName}**.`,
      },
      {
        kind: "steps",
        title: "What happens next",
        items: [
          "A real person from Forever Forward reaches out **within a week**.",
          "We answer your questions and talk through dates, times and what you'll need.",
          "When a class is set, you get an invitation with everything you need to start.",
        ],
      },
      { kind: "callout", text: "Programs are free when a class is funded. If there's ever a cost, we'll tell you up front, before you commit to anything." },
    ],
    button: { label: "Read about the program", href: r.programUrl },
    after: [
      { kind: "p", text: CALL },
      { kind: "p", text: "Didn't sign up? You can ignore this email and nothing else will be sent." },
    ],
    reason: "You're getting this because you signed up for a program at 4everforward.net.",
  });
}

/**
 * The answer to a program request, sent when staff decide it and leave "Email them the answer" ticked.
 * No prices, no dates and no reasons: staff follow up with those themselves.
 */
export function programDecision(r: {
  name?: string;
  programName: string;
  programUrl: string;
  decision: "approved" | "waitlisted" | "denied";
  /** A parent or guardian filled in the form for a child. */
  family?: boolean;
}): RenderedEmail {
  const whose = r.family ? "Your family's request" : "Your request";
  const reason = "You're getting this because you signed up for a program at 4everforward.net.";
  if (r.decision === "approved") {
    return renderEmail({
      subject: `You're approved for ${r.programName}`,
      preview: "Good news from Forever Forward. Here is what happens next.",
      eyebrow: "Good news",
      heading: `You're approved for ${r.programName}.`,
      blocks: [
        { kind: "p", text: hi(r.name) },
        { kind: "p", text: `${whose} to join **${r.programName}** is approved. We're glad to have you.` },
        {
          kind: "steps",
          title: "What happens next",
          items: [
            "A real person from Forever Forward reaches out with dates, times and what to bring.",
            "If anything has changed since you signed up, tell us then, or reply to this email now.",
          ],
        },
      ],
      button: { label: "Read about the program", href: r.programUrl },
      after: [{ kind: "p", text: CALL }],
      reason,
    });
  }
  if (r.decision === "waitlisted") {
    return renderEmail({
      subject: `You're on the waiting list for ${r.programName}`,
      preview: "We don't have a spot to offer yet. You don't need to sign up again.",
      eyebrow: "Waiting list",
      heading: `You're on the waiting list for ${r.programName}.`,
      blocks: [
        { kind: "p", text: hi(r.name) },
        { kind: "p", text: `Thank you for signing up for **${r.programName}**. We don't have a spot to offer yet, so ${r.family ? "your family is" : "you are"} on our waiting list.` },
        { kind: "callout", text: "You don't need to sign up again. We'll write to you as soon as a spot opens." },
      ],
      button: { label: "Read about the program", href: r.programUrl },
      after: [{ kind: "p", text: CALL }],
      reason,
    });
  }
  return renderEmail({
    subject: `About your request to join ${r.programName}`,
    preview: "An answer from Forever Forward, and how to reach us.",
    eyebrow: "Your request",
    heading: `About your request to join ${r.programName}`,
    blocks: [
      { kind: "p", text: hi(r.name) },
      { kind: "p", text: `Thank you for asking to join **${r.programName}**. We aren't able to offer ${r.family ? "your family" : "you"} a place in it right now.` },
      { kind: "p", text: `If you'd like to talk it over, or hear about other programs that may fit, call or text **${CONTACT_INFO.phone}**, or just reply to this email. A real person will answer.` },
    ],
    button: { label: "See all our programs", href: emailUrl("/programs") },
    reason,
  });
}

// ---------------------------------------------------------------------------
// Learning Network "hear first" list (/network)
// ---------------------------------------------------------------------------

export function networkListJoined(r: { name?: string; interests: string[]; unsubscribeUrl: string }): RenderedEmail {
  return renderEmail({
    subject: "You'll hear first from the Learning Network",
    preview: "When enrollment opens for a course you picked, you'll be the first to know.",
    eyebrow: "Forever Forward Learning Network",
    heading: "You're on the list.",
    blocks: [
      { kind: "p", text: hi(r.name) },
      {
        kind: "p",
        text: "Thanks for joining. When enrollment opens for a course you picked, you'll hear from us before anyone else, with the dates, the place and how to save a seat.",
      },
      ...(r.interests.length
        ? [{ kind: "details" as const, title: "You'll hear about", rows: r.interests.map((i): [string, string] => ["Course", i]) }]
        : [{ kind: "p" as const, text: "You didn't pick a course, so we'll tell you about anything new." }]),
      {
        kind: "p",
        text: "Every course in the network is taught by a real instructor, in a real class. This list isn't an account: when a class with dates is set, we'll send you an invitation.",
      },
    ],
    button: { label: "See every course", href: emailUrl("/network/courses") },
    after: [{ kind: "p", text: CALL }],
    reason: "You're getting this because you joined the Learning Network list at 4everforward.net.",
    unsubscribeUrl: r.unsubscribeUrl,
  });
}

// ---------------------------------------------------------------------------
// Newsletter / "Notify me"
// ---------------------------------------------------------------------------

const SOURCE_TOPIC: Record<string, string> = {
  travis: "when Travis is ready",
  events: "about upcoming events",
  "the-dad-reset": "when The Dad Reset has dates",
  "crown-work": "when Crown Work has dates",
  "movies-on-the-menu": "when the next Movies on the Menu is set",
  "teen-classes": "when the next teen class opens",
  footer: "about program dates and events",
};

export function newsletterWelcome(r: { source?: string; unsubscribeUrl: string }): RenderedEmail {
  const topic = (r.source && SOURCE_TOPIC[r.source]) || "about program dates and events";
  return renderEmail({
    subject: "You're on the Forever Forward list",
    preview: `We'll email you ${topic}. No spam, ever.`,
    eyebrow: "You're subscribed",
    heading: "Glad you're here.",
    blocks: [
      { kind: "p", text: `Thanks for signing up. We'll email you ${topic}.` },
      {
        kind: "p",
        text: "We only write when there's something worth knowing: a class opening up, an event with a date, a way to help. We never sell or share your email.",
      },
      {
        kind: "steps",
        title: "While you wait",
        items: [
          "**Find a program** that fits you or your family.",
          "**Join the Learning Network list** to hear first when a course opens.",
          "**Come to an event**: family nights, workshops and more around Los Angeles.",
        ],
      },
    ],
    button: { label: "Explore Forever Forward", href: emailUrl("/programs") },
    reason: "You're getting this because you signed up for updates at 4everforward.net.",
    unsubscribeUrl: r.unsubscribeUrl,
  });
}

// ---------------------------------------------------------------------------
// Sponsorship packet request
// ---------------------------------------------------------------------------

export function sponsorPacketRequested(r: { name?: string; organization?: string; grant: boolean }): RenderedEmail {
  r = { ...r, organization: typed(r.organization) };
  return renderEmail({
    subject: "Your sponsorship packet is on its way",
    preview: "We email the packet within two business days.",
    eyebrow: "Sponsorship",
    heading: "Thank you for thinking of us.",
    blocks: [
      { kind: "p", text: hi(r.name) },
      {
        kind: "p",
        text: `Thanks for asking about sponsoring Forever Forward${r.organization ? ` with **${r.organization}**` : ""}. We put each packet together by hand, so it fits what you told us.`,
      },
      {
        kind: "steps",
        title: "What happens next",
        items: [
          `We email your packet **within two business days**${r.grant ? ", with the grant materials you asked for" : ""}.`,
          "If it helps, we set up a short call to answer questions.",
          "You decide what fits. There's no pressure and no deadline from us.",
        ],
      },
    ],
    button: { label: "See the work you'd support", href: emailUrl("/programs") },
    after: [{ kind: "p", text: CALL }],
    reason: "You're getting this because you asked for a sponsorship packet at 4everforward.net.",
  });
}

// ---------------------------------------------------------------------------
// Proposal pages: "let's talk" and packet replies
// ---------------------------------------------------------------------------

export function talkRequested(r: { name?: string; organization?: string }): RenderedEmail {
  r = { ...r, organization: typed(r.organization) };
  return renderEmail({
    subject: "Thanks, we'll be in touch to set up a time",
    preview: "We'll reach out within a few business days to set up a time to talk.",
    eyebrow: "Let's talk",
    heading: "Looking forward to it.",
    blocks: [
      { kind: "p", text: hi(r.name) },
      {
        kind: "p",
        text: `Thanks for letting us know you'd like to talk${r.organization ? ` about working with **${r.organization}**` : ""}. We'll reach out **within a few business days** to find a time that works.`,
      },
      { kind: "p", text: CALL },
    ],
    reason: "You're getting this because you asked to talk with Forever Forward.",
  });
}

// ---------------------------------------------------------------------------
// Events
// ---------------------------------------------------------------------------

export interface EventForEmail {
  title: string;
  slug: string;
  start_datetime: string;
  end_datetime: string | null;
  timezone: string | null;
  venue_name: string | null;
  address_line1: string | null;
  address_line2: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  is_virtual: boolean | null;
  virtual_link: string | null;
}

function when(e: EventForEmail): string {
  const tz = e.timezone || "America/Los_Angeles";
  const start = new Date(e.start_datetime);
  const day = start.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: tz });
  const t = (d: Date) => d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: tz });
  return `${day}, ${t(start)}${e.end_datetime ? ` to ${t(new Date(e.end_datetime))}` : ""}`;
}

function where(e: EventForEmail): string {
  if (e.is_virtual) return "Online (the link is below)";
  const street = [e.address_line1, e.address_line2].filter(Boolean).join(", ");
  const cityLine = [e.city, [e.state, e.zip_code].filter(Boolean).join(" ")].filter(Boolean).join(", ");
  return [e.venue_name, street, cityLine].filter(Boolean).join("\n") || "We'll email you the address before the event";
}

export function eventRegistered(r: {
  firstName?: string;
  event: EventForEmail;
  quantity: number;
  totalPaid: number;
  free: boolean;
  confirmation: string;
}): RenderedEmail {
  const e = r.event;
  const mapQuery = [e.venue_name, e.address_line1, e.city, e.state].filter(Boolean).join(", ");
  const blocks: Block[] = [
    { kind: "p", text: hi(r.firstName) },
    {
      kind: "p",
      text: `You're all set for **${e.title}**. We can't wait to see you${r.quantity > 1 ? " and your crew" : ""}.`,
    },
    {
      kind: "details",
      title: "Your details",
      rows: [
        ["When", when(e)],
        ["Where", where(e)],
        [r.quantity > 1 ? "Tickets" : "Ticket", String(r.quantity)],
        ...(r.free ? [] : ([["Paid", new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(r.totalPaid)]] as [string, string][])),
        ["Confirmation", r.confirmation],
      ],
    },
    {
      kind: "callout",
      text: "At check-in, give your name or show this email. It's your confirmation, so keep it handy.",
    },
  ];
  return renderEmail({
    subject: `You're registered: ${e.title}`,
    preview: `${when(e)}. Your confirmation is inside.`,
    eyebrow: r.free ? "You're registered" : "Your tickets",
    heading: "See you there!",
    blocks,
    button: e.is_virtual && e.virtual_link
      ? { label: "Join online", href: e.virtual_link }
      : mapQuery
        ? { label: "Get directions", href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mapQuery)}` }
        : { label: "See event details", href: emailUrl(`/events/${e.slug}`) },
    after: [
      { kind: "p", text: "Plans changed? Reply to this email and let us know, so we can offer your seat to someone else." },
      { kind: "p", text: CALL },
    ],
    reason: "You're getting this because you registered for a Forever Forward event.",
  });
}

export { hi };

export function packetReplyReceived(r: { name?: string; intent: "yes" | "question" }): RenderedEmail {
  const yes = r.intent === "yes";
  return renderEmail({
    subject: yes ? "Thank you! We'll be in touch about next steps" : "Got your question, we'll answer soon",
    preview: "We'll reply within a few business days.",
    eyebrow: "Sponsorship",
    heading: yes ? "Thank you for saying yes." : "Good question. We're on it.",
    blocks: [
      { kind: "p", text: hi(r.name) },
      {
        kind: "p",
        text: yes
          ? "Your reply came through. We'll reach out **within a few business days** to confirm the details, the paperwork and how we'll recognize your support."
          : "Your question came through. We'll answer **within a few business days**, and we're glad to get on a call if that's easier.",
      },
      { kind: "p", text: CALL },
    ],
    reason: "You're getting this because you replied from your Forever Forward sponsorship page.",
  });
}
