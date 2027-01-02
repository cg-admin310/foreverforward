// Emails to a staff member about their staff sign-in.

import { renderEmail, type RenderedEmail } from "@/lib/email/layout";
import { hi } from "@/lib/email/messages";
import { emailUrl } from "@/lib/site";

const REASON = "You're getting this because an admin at Forever Forward added this email to the staff list.";

/** A new staff member, or one who needs a new password: a one-time link to set it. */
export function staffSetPassword(r: { name: string; role: string; link: string; isNew: boolean; by: string; /** They asked for it themselves, on the sign-in page. */ self?: boolean }): RenderedEmail {
  return renderEmail({
    subject: r.isNew ? "Your Forever Forward staff sign-in" : "Set a new password for the staff area",
    preview: "One link to set your password. It works once.",
    eyebrow: "Staff",
    heading: r.isNew ? "You're on the team" : "Set a new password",
    blocks: [
      { kind: "p", text: hi(r.name) },
      {
        kind: "p",
        text: r.isNew
          ? `${r.by} added you to the Forever Forward staff area as **${r.role}**. Set your password with the button below, and you're in.`
          : r.self
            ? "Someone asked for a link to set a new password for your Forever Forward staff sign-in. If that was you, use the button below."
            : `${r.by} sent you a link to set a new password for the Forever Forward staff area.`,
      },
      { kind: "callout", text: "The link works once, and only for about a day. If it has run out, get a new one from \"Forgot your password?\" on the staff sign-in page." },
    ],
    button: { label: "Set my password", href: r.link },
    after: [
      {
        kind: "p",
        text: r.self
          ? "If you didn't ask for this, do nothing. Your password stays as it is. Tell an admin if it keeps happening."
          : "If you weren't expecting this, do nothing and tell us. Nobody can sign in without this link.",
      },
    ],
    reason: r.self ? "You're getting this because this email is on the Forever Forward staff list and a new password link was asked for on the staff sign-in page." : REASON,
  });
}

/** Someone who already had a login on the site (a class site, a family page) and is now staff too. */
export function staffAdded(r: { name: string; role: string; by: string }): RenderedEmail {
  return renderEmail({
    subject: "You've been added to the Forever Forward staff area",
    preview: "Sign in with the password you already use.",
    eyebrow: "Staff",
    heading: "You're on the team",
    blocks: [
      { kind: "p", text: hi(r.name) },
      { kind: "p", text: `${r.by} added you to the Forever Forward staff area as **${r.role}**. You already have a login on our site with this email, so sign in with the same password.` },
      { kind: "callout", text: "Forgot it? Use \"Forgot your password?\" on the staff sign-in page." },
    ],
    button: { label: "Sign in", href: emailUrl("/login") },
    reason: REASON,
  });
}
