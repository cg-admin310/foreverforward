// Emails to a parent or guardian about their LULA account.

import { renderEmail, type RenderedEmail } from "@/lib/email/layout";
import { hi } from "@/lib/email/messages";
import { emailUrl } from "@/lib/site";
import type { How } from "@/lib/lula/rewards";

const FAMILY = emailUrl("/lula/family");
const REASON = "You're getting this because someone set up a LULA parent or guardian account with this email at 4everforward.net.";

export function confirmParentEmail(r: { name: string; token: string }): RenderedEmail {
  return renderEmail({
    subject: "Confirm your email for LULA",
    preview: "One tap, then you can set up your kid's account.",
    eyebrow: "LULA",
    heading: "Is this you?",
    blocks: [
      { kind: "p", text: hi(r.name) },
      { kind: "p", text: "Someone used this email to set up a parent or guardian account on LULA, the middle school side of Forever Forward. If it was you, confirm it below. The link works for 24 hours." },
      { kind: "callout", text: "If it wasn't you, do nothing. No kid's account can be added until this email is confirmed." },
    ],
    button: { label: "Confirm my email", href: `${FAMILY}?confirm=${r.token}` },
    reason: REASON,
  });
}

/** Sent every time they say yes to something, so a yes they didn't give gets noticed. */
export function permissionChanged(r: { name: string; kid: string; what: string[] }): RenderedEmail {
  return renderEmail({
    subject: `LULA: what you said yes to for ${r.kid}`,
    preview: "If this wasn't you, tell us right away.",
    eyebrow: "LULA",
    heading: `For ${r.kid}, you said yes to:`,
    blocks: [
      { kind: "p", text: hi(r.name) },
      { kind: "steps", items: r.what },
      { kind: "callout", text: "If this wasn't you, reply to this email right away and we'll turn everything off." },
    ],
    button: { label: "Change or undo it", href: FAMILY },
    after: [{ kind: "p", text: "You can switch things off or delete the account any time from your page." }],
    reason: REASON,
  });
}

export function parentChecked(r: { name: string; kids: { name: string; username: string }[] }): RenderedEmail {
  return renderEmail({
    subject: "You're all set on LULA",
    preview: "Classes are open, and friends and voice follow your switches.",
    eyebrow: "LULA",
    heading: "Thanks for talking with us.",
    blocks: [
      { kind: "p", text: hi(r.name) },
      ...r.kids.map((k) => ({ kind: "p" as const, text: `${k.name}'s account is approved. They sign in at 4everforward.net/lula/sign-in as ${k.username}, with the password you picked. First they make their player and their drone.` })),
      { kind: "p", text: "Your kid can now open classes with our educators. Meeting friends and voice work too, if you've switched them on." },
    ],
    button: { label: "Open my family page", href: FAMILY },
    reason: REASON,
  });
}

export function kidReported(r: { name: string; kid: string; what: string }): RenderedEmail {
  return renderEmail({
    subject: `${r.kid} told us about a problem on LULA`,
    preview: "We're looking into it. Here's what we know.",
    eyebrow: "LULA",
    heading: `${r.kid} spoke up.`,
    blocks: [
      { kind: "p", text: hi(r.name) },
      { kind: "p", text: `${r.kid} was in a room with other players and reported a problem: ${r.what.toLowerCase()}. Someone at Forever Forward is looking into it.` },
      { kind: "p", text: "It's a good time to ask them about it. You can switch friends or voice off from your page, and they'll leave the room within a minute." },
    ],
    button: { label: "Open my family page", href: FAMILY },
    after: [{ kind: "p", text: "Reply to this email to talk with us." }],
    reason: REASON,
  });
}

export function educatorNote(r: { name: string; kid: string; from: string; body: string }): RenderedEmail {
  return renderEmail({
    subject: `A note about ${r.kid} from ${r.from}`,
    preview: r.body.slice(0, 90),
    eyebrow: "LULA",
    heading: `${r.from} wrote home about ${r.kid}.`,
    blocks: [
      { kind: "p", text: hi(r.name) },
      { kind: "callout", text: r.body },
    ],
    button: { label: `See how ${r.kid} is doing`, href: FAMILY },
    after: [{ kind: "p", text: "Reply to this email and it comes to Forever Forward. We'll pass it on." }],
    reason: REASON,
  });
}

export function weekAtLula(r: { name: string; kids: { name: string; lines: string[]; more: number }[] }): RenderedEmail {
  const names = r.kids.map((k) => k.name);
  const who = names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names.at(-1)}` : names[0];
  return renderEmail({
    subject: `${who}: this week on LULA`,
    preview: r.kids[0].lines[0],
    eyebrow: "LULA",
    heading: "Here's their week.",
    blocks: [
      { kind: "p", text: hi(r.name) },
      ...r.kids.flatMap((k) => [
        { kind: "p" as const, text: `${k.name}:` },
        { kind: "steps" as const, items: [...k.lines, ...(k.more > 0 ? [`And ${k.more} more things`] : [])] },
      ]),
    ],
    button: { label: "See everything", href: FAMILY },
    after: [{ kind: "p", text: "Don't want this each week? Switch it off on your family page." }],
    reason: REASON,
  });
}

export function rewardAsked(r: { name: string; kid: string; title: string; points: number }): RenderedEmail {
  return renderEmail({
    subject: `${r.kid} asked for a reward: ${r.title}`,
    preview: "Say yes, and tell us how to get it to you.",
    eyebrow: "LULA rewards",
    heading: `${r.kid} earned something real.`,
    blocks: [
      { kind: "p", text: hi(r.name) },
      { kind: "p", text: `${r.kid} saved up ${r.points.toLocaleString("en-US")} points on LULA and asked for: ${r.title}. It was donated for kids who put in the work, so it costs you nothing.` },
      { kind: "p", text: "It needs your yes first. You pick whether we ship it or you pick it up at an event." },
    ],
    button: { label: "Answer on my family page", href: FAMILY },
    after: [{ kind: "p", text: "Say no and their points go right back." }],
    reason: REASON,
  });
}
export function rewardSent(r: { name: string; kid: string; title: string; how: How | null; note: string }): RenderedEmail {
  const ship = r.how === "ship";
  const digital = r.how === "digital";
  return renderEmail({
    subject: digital ? `${r.kid}'s reward is inside` : ship ? `${r.kid}'s reward is on its way` : `${r.kid}'s reward is ready to pick up`,
    preview: r.title,
    eyebrow: "LULA rewards",
    heading: digital ? "Here it is." : ship ? "It's in the mail." : "It's ready for you.",
    blocks: [{ kind: "p", text: hi(r.name) }, { kind: "p", text: `${r.title}, for ${r.kid}.` }, ...(r.note ? [{ kind: "callout" as const, text: r.note }] : [])],
    button: { label: "Open my family page", href: FAMILY },
    after: [{ kind: "p", text: "Reply to this email if something's wrong with it, or if it doesn't show up." }],
    reason: REASON,
  });
}

/* A company that offered products */

const GIVER = "You're getting this because you offered products for kids at 4everforward.net.";
export function offerReceived(r: { contact: string; org: string; items: { title: string; qty: number }[] }): RenderedEmail {
  return renderEmail({
    subject: "We got your offer. Thank you",
    preview: "A person will write back before you send anything.",
    eyebrow: "The LULA Reward Center",
    heading: "Kids are going to earn this.",
    blocks: [
      { kind: "p", text: hi(r.contact) },
      { kind: "p", text: `Thank you for offering products from ${r.org}. Here's what we have down:` },
      { kind: "details", rows: r.items.map((i): [string, string] => [i.title, String(i.qty)]) },
      { kind: "callout", text: "Please hold off on sending anything yet. Someone from Forever Forward will write back to say yes and work out how it gets here." },
    ],
    reason: GIVER,
  });
}
export function offerAccepted(r: { contact: string; org: string; how: string }): RenderedEmail {
  return renderEmail({
    subject: "Yes, please. Let's get it to the kids",
    preview: "Here's what happens next.",
    eyebrow: "The LULA Reward Center",
    heading: "We'd love to have it.",
    blocks: [
      { kind: "p", text: hi(r.contact) },
      { kind: "p", text: `We said yes to what ${r.org} offered. You told us: ${r.how}. Reply to this email and we'll settle the where and when.` },
      { kind: "p", text: "When it gets here we count it, put it in the Reward Center, and kids trade points they earned by learning for it. We'll send you a written thank-you that lists what you gave." },
    ],
    reason: GIVER,
  });
}
