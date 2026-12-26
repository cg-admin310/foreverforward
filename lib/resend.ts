import { Resend } from "resend";
import { renderEmail, escapeHtml, htmlToText } from "@/lib/email/layout";
import { emailUrl } from "@/lib/site";

// =============================================================================
// RESEND CLIENT
// =============================================================================

const resendApiKey = process.env.RESEND_API_KEY;

if (!resendApiKey) {
  console.warn("RESEND_API_KEY not configured - emails will not be sent");
}

export const resend = resendApiKey ? new Resend(resendApiKey) : null;

// =============================================================================
// CONFIGURATION
// =============================================================================

const FROM_EMAIL = process.env.EMAIL_FROM_ADDRESS || "hello@4everforward.net";
const FROM_NAME = process.env.EMAIL_FROM_NAME || "Forever Forward";

// =============================================================================
// SEND EMAIL HELPER
// =============================================================================

export interface SendEmailOptions {
  to: string | string[];
  subject: string;
  html: string;
  /** Plain-text copy. Made from the HTML when left out. */
  text?: string;
  replyTo?: string;
  /** Extra headers, such as List-Unsubscribe. */
  headers?: Record<string, string>;
  /** Labels shown in Resend's logs ("contact", "donation"). Letters, digits, _ and - only. */
  tags?: { name: string; value: string }[];
}

export async function sendEmail(options: SendEmailOptions): Promise<{
  success: boolean;
  messageId?: string;
  error?: string;
}> {
  // Kids' sign-ins use addresses ending in .invalid. There's nobody there to write to.
  if ([options.to].flat().some((to) => to.trim().toLowerCase().endsWith(".invalid"))) {
    return { success: false, error: "This person has no email" };
  }
  if (!resend) {
    console.error("Resend not configured - email not sent");
    return { success: false, error: "Email service not configured" };
  }

  try {
    const { data, error } = await resend.emails.send({
      from: `${FROM_NAME} <${FROM_EMAIL}>`,
      to: options.to,
      subject: options.subject,
      html: options.html,
      text: options.text ?? htmlToText(options.html),
      replyTo: options.replyTo,
      headers: options.headers,
      tags: options.tags,
    });

    if (error) {
      console.error("Resend error:", error);
      return { success: false, error: error.message };
    }

    return { success: true, messageId: data?.id };
  } catch (error) {
    console.error("Failed to send email:", error);
    return { success: false, error: "Failed to send email" };
  }
}

// =============================================================================
// DONATION EMAILS
// =============================================================================

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
const longDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "America/Los_Angeles" });

const TAX_NOTE =
  "Forever Forward Foundation is a 501(c)(3) nonprofit (EIN 87-0944016). No goods or services were provided in exchange for this gift. Keep this email for your tax records.";

/** The thank-you sent when a gift comes in. It doubles as the receipt. */
export function donationThankYouEmail(data: {
  donorName: string;
  amount: number;
  donationDate: string;
  isRecurring: boolean;
  designation?: string;
  donationId?: string;
}): { subject: string; html: string; text: string } {
  const first = data.donorName.trim().split(/\s+/)[0] || "friend";
  const amount = usd(data.amount);
  return renderEmail({
    subject: `Thank you for your ${data.isRecurring ? "monthly " : ""}gift to Forever Forward`,
    preview: `Your ${amount} gift is in. Here's your receipt.`,
    eyebrow: data.isRecurring ? "Monthly gift" : "Your gift",
    heading: `Thank you, ${first}.`,
    blocks: [
      {
        kind: "p",
        text: `Your ${data.isRecurring ? "monthly " : ""}gift of **${amount}** just came in. It goes straight into the work: fathers and families in Los Angeles learning tech skills, finding steady work, and moving forward together.`,
      },
      ...(data.isRecurring
        ? [{ kind: "p" as const, text: "Because you give every month, we can plan classes ahead instead of hoping the money shows up. That steadiness matters more than you'd think." }]
        : []),
      {
        kind: "details",
        title: "Your receipt",
        rows: [
          ["Donor", data.donorName],
          ["Amount", amount],
          ["Date", longDate(data.donationDate)],
          ["Type", data.isRecurring ? "Monthly" : "One-time"],
          ...(data.designation ? ([["Designated to", data.designation]] as [string, string][]) : []),
          ...(data.donationId ? ([["Receipt ID", data.donationId.slice(0, 8).toUpperCase()]] as [string, string][]) : []),
        ],
      },
      { kind: "callout", text: TAX_NOTE },
    ],
    button: { label: "See what your gift supports", href: emailUrl("/programs") },
    after: [
      ...(data.isRecurring
        ? [{ kind: "p" as const, text: "Need to change or stop your monthly gift? Just reply to this email and we'll take care of it." }]
        : []),
    ],
    reason: "You're getting this because you gave to Forever Forward at 4everforward.net.",
  });
}

/** A standalone tax receipt (sent from the admin Donations page on request). */
export function donationReceiptEmail(data: {
  donorName: string;
  donorAddress?: string;
  amount: number;
  donationDate: string;
  donationId: string;
  isRecurring: boolean;
}): { subject: string; html: string; text: string } {
  const date = longDate(data.donationDate);
  return renderEmail({
    subject: `Your Forever Forward tax receipt, ${date}`,
    preview: `Receipt for your ${usd(data.amount)} gift on ${date}.`,
    eyebrow: `Tax year ${new Date(data.donationDate).getFullYear()}`,
    heading: "Official donation receipt",
    blocks: [
      {
        kind: "details",
        rows: [
          ["Donor", data.donorName],
          ...(data.donorAddress ? ([["Address", data.donorAddress]] as [string, string][]) : []),
          ["Date", date],
          ["Type", data.isRecurring ? "Monthly gift" : "One-time gift"],
          ["Receipt ID", data.donationId.slice(0, 8).toUpperCase()],
          ["Amount", `**${usd(data.amount)}**`],
        ],
      },
      { kind: "callout", text: TAX_NOTE },
      { kind: "p", text: "Thank you for standing with Forever Forward." },
    ],
    reason: "You're getting this because you asked for a receipt for your gift to Forever Forward.",
  });
}

// =============================================================================
// GENERIC EMAIL TEMPLATE (wraps ready-made HTML in the branded layout)
// =============================================================================

/**
 * Wraps a heading and HTML body in the Forever Forward layout. `body` is HTML:
 * escape anything a person typed before passing it in.
 */
export function generateEmailTemplate(data: {
  heading: string;
  body: string;
  ctaText?: string;
  ctaUrl?: string;
}): string {
  return renderEmail({
    subject: data.heading,
    preview: htmlToText(data.body).slice(0, 140),
    heading: data.heading,
    blocks: [{ kind: "html", html: data.body }],
    button: data.ctaText && data.ctaUrl ? { label: data.ctaText, href: data.ctaUrl } : undefined,
  }).html;
}

export { escapeHtml };
