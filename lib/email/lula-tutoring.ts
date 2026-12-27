// Emails about tutoring, for parents and for tutors.

import { renderEmail, type Block, type RenderedEmail } from "@/lib/email/layout";
import { hi } from "@/lib/email/messages";
import { hoursText, money, monthText } from "@/lib/lula/tutoring-shared";
import { emailUrl } from "@/lib/site";

const FAMILY = emailUrl("/lula/family");
const STUDIO = emailUrl("/lula/studio");
const HOURS = emailUrl("/lula/studio/hours");
const TO_PARENT = "You're getting this because your kid has a Lula account at 4everforward.net.";
const TO_TUTOR = "You're getting this because you're a Lula educator with Forever Forward.";
const p = (text: string): Block => ({ kind: "p", text });

interface Simple {
  subject: string;
  preview: string;
  heading: string;
  blocks: Block[];
  button: [label: string, href: string];
}
const mail = (reason: string) => (m: Simple): RenderedEmail => renderEmail({ subject: m.subject, preview: m.preview, eyebrow: "Lula tutoring", heading: m.heading, blocks: m.blocks, button: { label: m.button[0], href: m.button[1] }, reason });
const parent = mail(TO_PARENT);
const tutor = mail(TO_TUTOR);

export const tutorInvite = (r: { name: string; kid: string; from: string }) =>
  parent({
    subject: `${r.from} would like to tutor ${r.kid}`,
    preview: "It's free, and it's your call.",
    heading: `${r.from} would like to work with ${r.kid}.`,
    blocks: [p(hi(r.name)), p("Tutoring on Lula is free. If you say yes, they can plan sessions and see how your kid is doing on Lula. You'll get an email before and after each session.")],
    button: ["Say yes or no", FAMILY],
  });

/** To an address the tutor typed. It says the same thing whether or not they have an account. */
export const familyInvite = (r: { from: string }) =>
  renderEmail({
    subject: `${r.from} invited you to free tutoring on Lula`,
    preview: "Set up a parent account, then pick which kid it's for.",
    eyebrow: "Lula tutoring",
    heading: `${r.from} would like to tutor your kid.`,
    blocks: [p("Lula is the kids' side of Forever Forward, a nonprofit in Los Angeles. Tutoring is free."), { kind: "steps", items: ["Sign in, or set up a parent or guardian account.", "Add your kid. We talk with you once, to know it's really you.", `Pick ${r.from} as their tutor.`] }],
    button: { label: "Get started", href: FAMILY },
    after: [p("Don't know them, or don't want this? Do nothing, and nothing happens.")],
    reason: `You're getting this because ${r.from}, a Lula educator, typed in this email address.`,
  });

export const parentAsked = (r: { name: string; kid: string; note: string }) =>
  tutor({
    subject: `A parent asked you to tutor ${r.kid}`,
    preview: "Say yes and you can plan your first session.",
    heading: `Can you work with ${r.kid}?`,
    blocks: [p(hi(r.name)), ...(r.note ? [{ kind: "quote", label: "What their parent wrote", text: r.note } as Block] : [])],
    button: ["Answer them", `${STUDIO}/students`],
  });

export const pairAnswer = (r: { name: string; kid: string; from: string; yes: boolean }) =>
  parent({
    subject: r.yes ? `${r.from} said yes to tutoring ${r.kid}` : `${r.from} can't take on ${r.kid} right now`,
    preview: r.yes ? "They'll plan the first session, and you'll get an email." : "We can help you find somebody else.",
    heading: r.yes ? `${r.kid} has a tutor.` : "They're full right now.",
    blocks: [p(hi(r.name)), p(r.yes ? `${r.from} will plan the first session, and we'll email you the day and time.` : "You can ask another tutor from your family page, or reply here and we'll help you find one.")],
    button: ["Open my family page", FAMILY],
  });

export const parentAnswered = (r: { name: string; kid: string; yes: boolean }) =>
  tutor({
    subject: r.yes ? `${r.kid} is your student` : `${r.kid}'s parent said not right now`,
    preview: r.yes ? "Plan your first session." : "Thanks for offering.",
    heading: r.yes ? `You're tutoring ${r.kid}.` : "Not this time.",
    blocks: [p(hi(r.name)), p(r.yes ? "Their parent said yes. Plan your first session, and we'll tell the family." : "Their parent said not right now. Thanks for offering.")],
    button: ["Open my students", `${STUDIO}/students`],
  });

export const sessionBooked = (r: { name: string; kid: string; from: string; times: string[]; where: string }) =>
  parent({
    subject: `Tutoring for ${r.kid}: ${r.times[0]}`,
    preview: `With ${r.from}. ${r.where}`,
    heading: `${r.kid} has tutoring with ${r.from}.`,
    blocks: [p(hi(r.name)), { kind: "steps", title: "When (Los Angeles time)", items: r.times }, p(r.where), p("You're welcome to sit in, any time.")],
    button: ["See it or change it", FAMILY],
  });

export const sessionOff = (r: { name: string; kid: string; when: string; by: string; toTutor: boolean }) =>
  (r.toTutor ? tutor : parent)({
    subject: `Canceled: tutoring for ${r.kid}, ${r.when}`,
    preview: `${r.by} canceled it.`,
    heading: "This session is off.",
    blocks: [p(hi(r.name)), p(`${r.by} canceled the session with ${r.kid} on ${r.when}.`)],
    button: r.toTutor ? ["Open my studio", STUDIO] : ["Open my family page", FAMILY],
  });

export const sessionSoon = (r: { name: string; who: string; when: string; where: string; toTutor: boolean }) =>
  (r.toTutor ? tutor : parent)({
    subject: `Coming up: tutoring with ${r.who}`,
    preview: `${r.when}. ${r.where}`,
    heading: `${r.when}.`,
    blocks: [p(hi(r.name)), p(`Tutoring with ${r.who}. ${r.where}`), p(r.toTutor ? "Press Start when you begin, so your time counts." : "Can't make it? Cancel from your family page and we'll tell them.")],
    button: r.toTutor ? ["Open my studio", STUDIO] : ["Open my family page", FAMILY],
  });

export const sessionReport = (r: { name: string; kid: string; from: string; length: string; did: string; went: string }) =>
  parent({
    subject: `What ${r.kid} worked on with ${r.from}`,
    preview: r.did.slice(0, 90),
    heading: `${r.kid} just finished tutoring.`,
    blocks: [p(hi(r.name)), { kind: "quote", label: `From ${r.from}`, text: r.did }, { kind: "details", rows: [["Time together", r.length], ["How it went", r.went]] }],
    button: [`See how ${r.kid} is doing`, FAMILY],
  });

export const sessionStuck = (r: { name: string; kids: string; when: string; live: boolean }) =>
  tutor({
    subject: r.live ? "Is your tutoring clock still running?" : `Did your session with ${r.kids} happen?`,
    preview: r.live ? "Finish the session and put in when you stopped." : "Tell us either way, so your hours are right.",
    heading: r.live ? "Your clock is still running." : "This one is still open.",
    blocks: [p(hi(r.name)), p(r.live ? `Your session with ${r.kids} started ${r.when}. Finish it, and put in the time you really stopped.` : `You planned a session with ${r.kids} for ${r.when}. If it happened, add your time. If it didn't, cancel it.`)],
    button: ["Open my studio", STUDIO],
  });

export const monthReady = (r: { name: string; month: string; minutes: number; cents: number }) =>
  tutor({
    subject: `Your ${monthText(r.month)} hours: ${hoursText(r.minutes)}`,
    preview: `You earned ${money(r.cents)}. Take it or give it back.`,
    heading: `You tutored ${hoursText(r.minutes)}.`,
    blocks: [p(hi(r.name)), p(`That's **${money(r.cents)}** from the educator fund. You choose: get paid, or give it back so more kids get free tutoring. There's no wrong answer, and we don't share what you pick with other tutors.`), p("If you give it back, you'll get a receipt for your taxes.")],
    button: ["Choose", HOURS],
  });

export const paidOut = (r: { name: string; month: string; cents: number; how: string }) =>
  tutor({
    subject: `Your ${monthText(r.month)} pay is on its way`,
    preview: `${money(r.cents)}, ${r.how}`,
    heading: `${money(r.cents)} is on its way.`,
    blocks: [p(hi(r.name)), { kind: "details", rows: [["For", `Tutoring in ${monthText(r.month)}`], ["Amount", money(r.cents)], ["How", r.how]] }, p("Doesn't look right? Reply to this email.")],
    button: ["See my hours", HOURS],
  });

export const TAX_LINES = [
  "Forever Forward Foundation is a 501(c)(3) nonprofit (EIN 87-0944016). No goods or services were provided in exchange for this gift.",
  "This was money you earned and then gave, so it still counts as income. The IRS doesn't allow a deduction for time itself. A tax preparer can tell you what this gift does for your taxes.",
];
export const gaveBack = (r: { name: string; month: string; cents: number; date: string; number: number; id: string }) =>
  tutor({
    subject: `Thank you: your ${money(r.cents)} gift receipt`,
    preview: "Keep this for your taxes.",
    heading: `Thank you, ${r.name.split(/\s+/)[0] || "friend"}.`,
    blocks: [p("You gave your pay back to the educator fund, so more kids get free tutoring."), { kind: "details", title: `Receipt L-${r.number}`, rows: [["From", r.name], ["Gift", money(r.cents)], ["Date", r.date], ["Pay earned for", `Tutoring in ${monthText(r.month)}`]] }, ...TAX_LINES.map(p)],
    button: ["Print the receipt", `${HOURS}/receipt/${r.id}`],
  });

export const courseAnswer = (r: { name: string; title: string; open: boolean; note: string }) =>
  tutor({
    subject: r.open ? `${r.title} is open` : `One more pass on ${r.title}`,
    preview: r.open ? "You can give it to your students now." : r.note.slice(0, 90),
    heading: r.open ? "Kids can take your course." : "Almost there.",
    blocks: [p(hi(r.name)), r.open ? p("Give it to a student from their page.") : { kind: "quote", label: "What to change", text: r.note }],
    button: ["Open my lessons", `${STUDIO}/lessons`],
  });
