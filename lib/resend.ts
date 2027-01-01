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
  /** The same key within a day sends once, however many times we ask. */
  idempotencyKey?: string;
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
  // Test mode never sends real email. It hands it to the stand-in on this computer.
  if (process.env.LULA_SAMPLE === "1" && (await import("@/lib/lula/sample/mode")).SAMPLE) {
    const r = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/_resend/emails`, { method: "POST", body: JSON.stringify({ to: options.to, subject: options.subject, html: options.html, text: options.text ?? htmlToText(options.html) }) }).catch(() => null);
    return r?.ok ? { success: true } : { success: false, error: "No test mailbox running" };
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
    }, options.idempotencyKey ? { idempotencyKey: options.idempotencyKey } : undefined);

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
  unsubscribeUrl?: string;
}): string {
  return renderEmail({
    subject: data.heading,
    preview: htmlToText(data.body).slice(0, 140),
    heading: data.heading,
    blocks: [{ kind: "html", html: data.body }],
    button: data.ctaText && data.ctaUrl ? { label: data.ctaText, href: data.ctaUrl } : undefined,
    unsubscribeUrl: data.unsubscribeUrl,
  }).html;
}

export { escapeHtml };
