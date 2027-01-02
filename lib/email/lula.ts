// Emails to a parent or guardian about their LULA account.

import { renderEmail, typed, type RenderedEmail } from "@/lib/email/layout";
import { hi } from "@/lib/email/messages";
import { emailUrl } from "@/lib/site";
import type { How } from "@/lib/lula/rewards";

const FAMILY = emailUrl("/lula/family");
const REASON = "You're getting this because someone set up a LULA parent or guardian account with this email at 4everforward.net.";

export function confirmParentEmail(r: { name: string; token: string; invited?: boolean }): RenderedEmail {
  return renderEmail({
    subject: "Confirm your email for LULA",
    preview: "One tap, and your family page opens.",
    eyebrow: "LULA",
    heading: "Is this you?",
    blocks: [
      { kind: "p", text: hi(r.name) },
      { kind: "p", text: "Someone used this email to set up a grown-up's account on LULA, where kids learn and build at Forever Forward. If it was you, confirm it below. The link works for 24 hours." },
      { kind: "callout", text: "If it wasn't you, do nothing. The account can't add or see any kid until this email is confirmed." },
    ],
    button: { label: "Confirm my email", href: `${FAMILY}?confirm=${r.token}${r.invited ? "&invited=1" : ""}` },
    reason: REASON,
  });
}

/** Sent every time they say yes to something, so a yes they didn't give gets noticed. */
export function permissionChanged(r: { name: string; kid: string; what: string[]; /** Another parent or guardian who said yes. */ by?: string; /** A new account, so they hear what we keep. */ account?: boolean }): RenderedEmail {
  return renderEmail({
    subject: `LULA: what ${r.by ?? "you"} said yes to for ${r.kid}`,
    preview: r.by ? "You can change it any time." : "If this wasn't you, tell us right away.",
    eyebrow: "LULA",
    heading: `For ${r.kid}, ${r.by ?? "you"} said yes to:`,
    blocks: [
      { kind: "p", text: hi(r.name) },
      { kind: "steps", items: r.what },
      ...(r.account ? [{ kind: "p" as const, text: `We keep ${r.kid}'s first name, date of birth, grade and sign-in name, and what they do and earn on LULA. You, any adult you invite and our team can see it. We don't sell it or use it for ads.` }] : []),
      { kind: "callout", text: r.by ? `${r.by} is a parent or guardian on ${r.kid}'s account because you invited them. You can switch this off, or remove them, from your page.` : "If this wasn't you, reply to this email right away and we'll turn everything off." },
    ],
    button: { label: "Change or undo it", href: FAMILY },
    after: [{ kind: "p", text: "You can switch things off or delete the account any time from your page." }],
    reason: REASON,
  });
}

export function parentChecked(r: { name: string; kids: { name: string; username: string }[]; /** Kids another parent shared with them. */ second?: string; open: { messages: boolean; voice: boolean } }): RenderedEmail {
  // Only what's open on LULA today.
  const talk = ["friends", ...(r.open.messages ? ["messages"] : []), ...(r.open.voice ? ["voice"] : [])];
  const list = talk.length > 1 ? `${talk.slice(0, -1).join(", ")} and ${talk.at(-1)}` : talk[0];
  return renderEmail({
    subject: "You're all set on LULA",
    preview: r.kids.length ? `Classes are open, and ${list} follow your switches.` : "You can change things from your family page now.",
    eyebrow: "LULA",
    heading: "Thanks for talking with us.",
    blocks: [
      { kind: "p", text: hi(r.name) },
      ...r.kids.map((k) => ({ kind: "p" as const, text: `${k.name} signs in at 4everforward.net/lula/sign-in as ${k.username}, with the password you picked.` })),
      ...(r.second ? [{ kind: "p" as const, text: `You can now change what's switched on, answer rewards and set up tutoring for ${r.second}.` }] : []),
      ...(r.second && !r.kids.length ? [] : [{ kind: "p" as const, text: `Your kid can now open classes with our educators. ${talk.length > 1 ? `Meeting ${list} work too, if you've switched them on.` : "Meeting friends in rooms works too, if you've switched it on."}` }]),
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
      { kind: "p", text: `${r.kid} was with other players and reported a problem: ${r.what.toLowerCase()}. Someone at Forever Forward is looking into it.` },
      { kind: "p", text: "It's a good time to ask them about it. You can switch friends, messages or voice off from your page." },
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

export function weekAtLula(r: { name: string; unsubscribeUrl: string; kids: { name: string; lines: string[]; more: number }[] }): RenderedEmail {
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
        { kind: "steps" as const, items: [...k.lines, ...(k.more > 0 ? [`And ${k.more} more ${k.more === 1 ? "thing" : "things"}`] : [])] },
      ]),
    ],
    button: { label: "See everything", href: FAMILY },
    reason: REASON,
    unsubscribeUrl: r.unsubscribeUrl,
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

/* Other grown-ups */

/** To someone who may never have heard of us, at an address a parent typed. So it leaves out the kid's name. */
export function adultInvited(r: { name: string; from: string; kids: number; can: "see" | "manage"; days: number }): RenderedEmail {
  const kids = r.kids > 1 ? "their kids" : "their kid";
  return renderEmail({
    subject: `${r.from} invited you to stay involved on LULA`,
    preview: "See what they're learning, and watch their planet grow.",
    eyebrow: "LULA",
    heading: `${r.from} wants you in on this.`,
    blocks: [
      { kind: "p", text: `Hi ${r.name},` },
      { kind: "p", text: `LULA is where kids learn, build and play at Forever Forward. ${r.from} invited you to ${r.can === "manage" ? `be another parent or guardian for ${kids}` : `follow along with ${kids}`}.` },
      { kind: "steps", items: ["Set up your own free account with this email, or sign in if you have one", "Confirm your email", "Say yes on your family page"] },
      { kind: "callout", text: "Don't know them? Ignore this and nothing happens. Forwarding it won't work for anyone else." },
    ],
    button: { label: "See the invite", href: `${FAMILY}?invited=1` },
    after: [{ kind: "p", text: `The invite works for ${r.days} days.` }],
    reason: `You're getting this because ${r.from} typed in this email at 4everforward.net.`,
  });
}
/** To the parent who sent the invite. */
export function adultJoined(r: { name: string; adult: string; kid: string; can: "see" | "manage" }): RenderedEmail {
  return renderEmail({
    subject: `${r.adult} said yes for ${r.kid}`,
    preview: "They can follow along now.",
    eyebrow: "LULA",
    heading: `${r.adult} is following ${r.kid}'s planet.`,
    blocks: [
      { kind: "p", text: hi(r.name) },
      { kind: "p", text: r.can === "manage" ? "They can follow along now. Once we've talked with them, they can change what's switched on too." : "They can see how things are going. They can't change anything, and they can't see friends." },
      { kind: "callout", text: "Didn't mean to? Remove them from your page and it stops right away." },
    ],
    button: { label: "Open my family page", href: FAMILY },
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
      // Anyone can type anyone's address into the offer form, so typed words that look like a link are left out.
      { kind: "p", text: `Thank you for offering products${typed(r.org) ? ` from ${typed(r.org)}` : ""}. Here's what we have down:` },
      { kind: "details", rows: r.items.map((i): [string, string] => [typed(i.title, 60) || "A product", String(i.qty)]) },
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

/** After their name or phone is changed. Short, so a change they didn't make stands out. */
export function detailsChanged(r: { name: string; what: string[] }): RenderedEmail {
  return renderEmail({
    subject: "LULA: your account details changed",
    preview: r.what.join(", "),
    eyebrow: "LULA",
    heading: "Your details changed.",
    blocks: [{ kind: "p", text: hi(r.name) }, { kind: "steps", items: r.what }, { kind: "callout", text: "If this wasn't you, reply to this email right away, and change your password." }],
    button: { label: "Open my account", href: emailUrl("/lula/family/account") },
    reason: REASON,
  });
}
