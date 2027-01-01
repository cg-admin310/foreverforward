// Sending helpers shared by every form: deliver() for the person, alertStaff()
// for the Forever Forward inbox. Both are best effort and never throw: a form's
// record is already saved, so a failed send must not fail the form.

import { createHmac, timingSafeEqual } from "node:crypto";
import { sendEmail } from "@/lib/resend";
import { createAdminClient } from "@/lib/supabase/admin";
import { CONTACT_INFO } from "@/lib/constants";
import { emailUrl } from "@/lib/site";
import { renderEmail, type Block, type RenderedEmail } from "@/lib/email/layout";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function deliver(
  to: string,
  email: RenderedEmail,
  opts: { tag: string; replyTo?: string; headers?: Record<string, string> }
): Promise<boolean> {
  if (!EMAIL.test(to.trim())) return false;
  try {
    const res = await sendEmail({
      to: to.trim(),
      subject: email.subject,
      html: email.html,
      text: email.text,
      replyTo: opts.replyTo ?? CONTACT_INFO.email,
      headers: opts.headers,
      tags: [{ name: "kind", value: opts.tag }],
    });
    return res.success;
  } catch (err) {
    console.error(`Email (${opts.tag}) failed:`, err);
    return false;
  }
}

export interface StaffAlert {
  /** Short and scannable in an inbox: "Volunteer: Jordan Lee". */
  subject: string;
  heading: string;
  /** One sentence on what happened. */
  summary: string;
  rows: [string, string][];
  /** What they wrote, if anything. */
  message?: string;
  /** Where to act on it, as a site path ("/leads"). */
  adminPath?: string;
  adminLabel?: string;
  /** The person's email, so replying from the inbox answers them. */
  replyTo?: string;
  /** What to do next, for whoever reads the inbox. */
  todo?: string;
  tag: string;
  /** One staff member's address, instead of the shared inbox. */
  to?: string;
}

/** The inbox alert as an email (separate so previews can render it). */
export function staffAlertEmail(a: StaffAlert): RenderedEmail {
  const blocks: Block[] = [
    { kind: "p", text: a.summary },
    { kind: "details", rows: a.rows.filter(([, v]) => v && v.trim()) },
  ];
  if (a.message?.trim()) blocks.push({ kind: "quote", label: "What they wrote", text: a.message.trim() });
  if (a.todo) blocks.push({ kind: "callout", text: a.todo });
  return renderEmail({
    subject: a.subject,
    preview: a.summary,
    eyebrow: "New on the site",
    heading: a.heading,
    blocks,
    button: a.adminPath ? { label: a.adminLabel ?? "Open it", href: emailUrl(a.adminPath) } : undefined,
    after: a.replyTo ? [{ kind: "p", text: "Reply to this email to answer them directly." }] : [],
    reason: "Sent to the Forever Forward inbox when someone fills in a form at 4everforward.net.",
  });
}

/** Tells the Forever Forward inbox (hello@, forwarded to Gmail) that something came in. */
export async function alertStaff(a: StaffAlert): Promise<boolean> {
  const email = staffAlertEmail(a);
  return deliver(a.to ?? CONTACT_INFO.email, email, {
    tag: `staff-${a.tag}`,
    replyTo: a.replyTo && EMAIL.test(a.replyTo) ? a.replyTo : CONTACT_INFO.email,
  });
}

// ---------------------------------------------------------------------------
// Unsubscribe links: a signed token, so a link only works for its own address.
// ---------------------------------------------------------------------------

function secret(): string {
  return process.env.EMAIL_LINK_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "dev-only-secret";
}

export function unsubscribeToken(email: string, list: string): string {
  return createHmac("sha256", secret()).update(`${list}:${email.trim().toLowerCase()}`).digest("base64url").slice(0, 32);
}

export function checkUnsubscribeToken(email: string, list: string, token: string): boolean {
  const want = Buffer.from(unsubscribeToken(email, list));
  const got = Buffer.from(token);
  return want.length === got.length && timingSafeEqual(want, got);
}

/** newsletter: everything that isn't about something they signed up for. reminders: weekly course reminders. lula: the weekly LULA email. */
export type UnsubscribeList = "newsletter" | "reminders" | "lula";

export function unsubscribeUrl(email: string, list: UnsubscribeList): string {
  const e = encodeURIComponent(email.trim().toLowerCase());
  return emailUrl(`/unsubscribe?list=${list}&e=${e}&t=${unsubscribeToken(email, list)}`);
}

/** Headers that give Gmail and Apple Mail their own one-click unsubscribe button. */
export function unsubscribeHeaders(email: string, list: UnsubscribeList): Record<string, string> {
  const url = unsubscribeUrl(email, list);
  return {
    "List-Unsubscribe": `<${url.replace("/unsubscribe?", "/api/unsubscribe?")}>, <mailto:${CONTACT_INFO.email}?subject=unsubscribe>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  };
}

/** Did they unsubscribe from our updates? If we can't tell, we treat it as a yes and don't write. */
export async function optedOut(email: string): Promise<boolean> {
  const { data, error } = await createAdminClient()
    .from("newsletter_subscribers")
    .select("unsubscribed_at")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();
  return !!error || !!data?.unsubscribed_at;
}
