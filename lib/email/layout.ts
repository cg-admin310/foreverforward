// The one look every Forever Forward email shares: the Lamplight colors, the
// logo on midnight, a marigold button, and a footer that says who we are and
// why the email came. Emails are built from plain blocks, so the same content
// renders as HTML and as the plain-text copy mail apps show when HTML is off.
//
// Text in blocks is escaped. Wrap words in **double asterisks** to bold them.

import { EMAIL_SITE_URL, SITE_HOST } from "@/lib/site";
import { CONTACT_INFO } from "@/lib/constants";

export const BRAND = {
  midnight: "#0F1E45",
  marigold: "#F2A93B",
  marigoldTint: "#FEF4E2",
  paper: "#F5F7FC",
  body: "#33406A",
  subtle: "#5A6688",
  line: "#E3E8F3",
} as const;

const FONT = "'Public Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif";

export type Block =
  /** A paragraph. */
  | { kind: "p"; text: string }
  /** Label and value rows, for what someone sent us or the details of a booking. */
  | { kind: "details"; title?: string; rows: [label: string, value: string][] }
  /** Numbered "what happens next" steps. */
  | { kind: "steps"; title?: string; items: string[] }
  /** A tinted box for the one thing to remember. */
  | { kind: "callout"; text: string }
  /** A quoted message someone wrote, kept as they wrote it. */
  | { kind: "quote"; label?: string; text: string }
  /** Ready-made HTML (older emails); `text` is its plain-text copy. Never put unescaped input here. */
  | { kind: "html"; html: string; text?: string };

export interface EmailContent {
  subject: string;
  /** The grey line mail apps show after the subject. */
  preview: string;
  /** Small marigold label above the heading ("Volunteer application"). */
  eyebrow?: string;
  heading: string;
  blocks: Block[];
  button?: { label: string; href: string };
  /** Blocks after the button. */
  after?: Block[];
  /** Why they got it ("You're getting this because you wrote to us at 4everforward.net."). */
  reason?: string;
  /** Adds an unsubscribe line to the footer. */
  unsubscribeUrl?: string;
}

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
}

/**
 * Words a visitor typed, on their way into an email that goes to an address the same visitor typed.
 * Anyone can type anyone's address, so these emails must not carry a stranger's pitch or link under
 * our name. Anything that looks like a link or an address comes back empty, and the rest is cut short.
 */
export function typed(v: string | null | undefined, max = 80): string {
  const s = String(v ?? "").replace(/\s+/g, " ").trim();
  if (!s || /https?:|www\.|\/\/|@|[\w-]+\.[a-z]{2,}(?:\/|\b)/i.test(s)) return "";
  return s.slice(0, max);
}

export function escapeHtml(s: string): string {
  return s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!
  );
}

/** Escapes, then turns **bold** into <strong> and line breaks into <br>. */
function inline(s: string): string {
  return escapeHtml(s)
    .replace(/\*\*(.+?)\*\*/g, `<strong style="color:${BRAND.midnight};">$1</strong>`)
    .replace(/\n/g, "<br>");
}

const plain = (s: string) => s.replace(/\*\*(.+?)\*\*/g, "$1");

function blockHtml(b: Block): string {
  switch (b.kind) {
    case "p":
      return `<p style="margin:0 0 16px 0;font-size:16px;line-height:1.65;color:${BRAND.body};">${inline(b.text)}</p>`;
    case "details":
      return `${b.title ? `<p style="margin:8px 0 8px 0;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${BRAND.subtle};">${escapeHtml(b.title)}</p>` : ""}
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px 0;border:1px solid ${BRAND.line};border-radius:12px;border-collapse:separate;">
${b.rows
  .map(
    ([k, v], i) =>
      `<tr><td style="padding:12px 16px;${i ? `border-top:1px solid ${BRAND.line};` : ""}font-size:14px;color:${BRAND.subtle};vertical-align:top;width:38%;">${escapeHtml(k)}</td><td style="padding:12px 16px;${i ? `border-top:1px solid ${BRAND.line};` : ""}font-size:15px;color:${BRAND.midnight};vertical-align:top;">${inline(v)}</td></tr>`
  )
  .join("\n")}
</table>`;
    case "steps":
      return `${b.title ? `<p style="margin:8px 0 12px 0;font-size:17px;font-weight:700;color:${BRAND.midnight};">${escapeHtml(b.title)}</p>` : ""}
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px 0;">
${b.items
  .map(
    (item, i) =>
      `<tr><td style="width:36px;vertical-align:top;padding:0 0 12px 0;"><div style="width:26px;height:26px;border-radius:13px;background:${BRAND.marigold};color:${BRAND.midnight};font-size:13px;font-weight:700;line-height:26px;text-align:center;">${i + 1}</div></td><td style="vertical-align:top;padding:3px 0 12px 0;font-size:15px;line-height:1.6;color:${BRAND.body};">${inline(item)}</td></tr>`
  )
  .join("\n")}
</table>`;
    case "callout":
      return `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px 0;"><tr><td style="background:${BRAND.marigoldTint};border-left:4px solid ${BRAND.marigold};border-radius:10px;padding:14px 18px;font-size:15px;line-height:1.6;color:${BRAND.midnight};">${inline(b.text)}</td></tr></table>`;
    case "html":
      return `<div style="font-size:16px;line-height:1.65;color:${BRAND.body};">${b.html}</div>`;
    case "quote":
      return `${b.label ? `<p style="margin:8px 0 8px 0;font-size:13px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${BRAND.subtle};">${escapeHtml(b.label)}</p>` : ""}
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:0 0 20px 0;"><tr><td style="background:${BRAND.paper};border-radius:10px;padding:14px 18px;font-size:15px;line-height:1.6;color:${BRAND.body};white-space:pre-wrap;">${escapeHtml(b.text)}</td></tr></table>`;
  }
}

function blockText(b: Block): string {
  switch (b.kind) {
    case "p":
    case "callout":
      return plain(b.text);
    case "details":
      return [b.title ? b.title.toUpperCase() : "", ...b.rows.map(([k, v]) => `${k}: ${plain(v)}`)]
        .filter(Boolean)
        .join("\n");
    case "steps":
      return [b.title ?? "", ...b.items.map((item, i) => `${i + 1}. ${plain(item)}`)].filter(Boolean).join("\n");
    case "html":
      return b.text ?? htmlToText(b.html);
    case "quote":
      return `${b.label ? `${b.label}:\n` : ""}${b.text
        .split("\n")
        .map((l) => `> ${l}`)
        .join("\n")}`;
  }
}

/** A rough plain-text copy of simple HTML (paragraphs, breaks, links). */
export function htmlToText(html: string): string {
  return html
    .replace(/<a [^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gi, (_, href: string, label: string) =>
      label.replace(/<[^>]+>/g, "") === href ? href : `${label.replace(/<[^>]+>/g, "")} (${href})`
    )
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h\d|li|tr)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "- ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Drops blocks with nothing in them (a details table with no rows, an empty paragraph). */
const hasContent = (b: Block) =>
  b.kind === "details" ? b.rows.length > 0 : b.kind === "steps" ? b.items.length > 0 : b.kind === "html" ? !!b.html.trim() : !!b.text.trim();

export function renderEmail(input: EmailContent): RenderedEmail {
  const c = { ...input, blocks: input.blocks.filter(hasContent), after: (input.after ?? []).filter(hasContent) };
  // Links and the logo always point at the live site (see EMAIL_SITE_URL).
  const site = EMAIL_SITE_URL;
  const siteHost = site.replace(/^https?:\/\//, "").replace(/^www\./, "");
  const after = c.after ?? [];

  const button = c.button
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:4px 0 24px 0;"><tr><td style="border-radius:10px;background:${BRAND.marigold};">
<a href="${escapeHtml(c.button.href)}" style="display:inline-block;padding:14px 26px;font-size:16px;font-weight:700;color:${BRAND.midnight};text-decoration:none;border-radius:10px;">${escapeHtml(c.button.label)}</a>
</td></tr></table>`
    : "";

  const footerLines = [
    `<strong style="color:${BRAND.midnight};">Forever Forward Foundation</strong> · ${escapeHtml(CONTACT_INFO.address)}`,
    `Questions? Reply to this email or write <a href="mailto:${CONTACT_INFO.email}" style="color:${BRAND.midnight};">${CONTACT_INFO.email}</a>.`,
    c.reason ? escapeHtml(c.reason) : "",
    c.unsubscribeUrl
      ? `Don't want these? <a href="${escapeHtml(c.unsubscribeUrl)}" style="color:${BRAND.midnight};">Unsubscribe</a>.`
      : "",
  ].filter(Boolean);

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(c.subject)}</title>
</head>
<body style="margin:0;padding:0;background:${BRAND.paper};font-family:${FONT};">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">${escapeHtml(c.preview)}${"&#847;&zwnj;&nbsp;".repeat(40)}</div>
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${BRAND.paper};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:580px;">
<tr><td style="background:${BRAND.midnight};padding:24px 28px;border-radius:16px 16px 0 0;">
<a href="${site}" style="text-decoration:none;"><img src="https://${SITE_HOST}/images/brand/ff-logo-horizontal-dark-bg.png" alt="Forever Forward" width="171" height="40" style="display:block;height:40px;width:auto;border:0;"></a>
</td></tr>
<tr><td style="height:4px;background:${BRAND.marigold};line-height:4px;font-size:0;">&nbsp;</td></tr>
<tr><td style="background:#FFFFFF;padding:32px 28px 8px 28px;border-left:1px solid ${BRAND.line};border-right:1px solid ${BRAND.line};">
${c.eyebrow ? `<p style="margin:0 0 8px 0;font-size:13px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#B7791F;">${escapeHtml(c.eyebrow)}</p>` : ""}
<h1 style="margin:0 0 20px 0;font-size:26px;line-height:1.25;font-weight:800;color:${BRAND.midnight};">${escapeHtml(c.heading)}</h1>
${c.blocks.map(blockHtml).join("\n")}
${button}
${after.map(blockHtml).join("\n")}
</td></tr>
<tr><td style="background:#FFFFFF;padding:0 28px 28px 28px;border-left:1px solid ${BRAND.line};border-right:1px solid ${BRAND.line};border-bottom:1px solid ${BRAND.line};border-radius:0 0 16px 16px;">
<p style="margin:0;padding-top:20px;border-top:1px solid ${BRAND.line};font-size:15px;line-height:1.6;color:${BRAND.body};">With you,<br><strong style="color:${BRAND.midnight};">The Forever Forward team</strong></p>
</td></tr>
<tr><td style="padding:20px 28px 0 28px;font-size:13px;line-height:1.6;color:${BRAND.subtle};text-align:center;">
${footerLines.map((l) => `<p style="margin:0 0 6px 0;">${l}</p>`).join("\n")}
<p style="margin:10px 0 0 0;"><a href="${site}" style="color:${BRAND.subtle};text-decoration:none;font-weight:700;">${escapeHtml(siteHost)}</a></p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;

  const text = [
    c.heading,
    "",
    ...c.blocks.map((b) => `${blockText(b)}\n`),
    c.button ? `${c.button.label}: ${c.button.href}\n` : "",
    ...after.map((b) => `${blockText(b)}\n`),
    "With you,",
    "The Forever Forward team",
    "",
    "--",
    `Forever Forward Foundation, ${CONTACT_INFO.address}`,
    `Questions? Reply to this email or write ${CONTACT_INFO.email}.`,
    c.reason ?? "",
    c.unsubscribeUrl ? `Unsubscribe: ${c.unsubscribeUrl}` : "",
  ]
    .filter((l, i, all) => !(l === "" && all[i - 1] === ""))
    .join("\n")
    .trim();

  return { subject: c.subject, html, text };
}

/** Puts a ready-made inbox alert (HTML built from escaped values) in the branded layout. */
export function staffHtml(heading: string, html: string): string {
  return renderEmail({
    subject: heading,
    preview: htmlToText(html).slice(0, 140),
    eyebrow: "New on the site",
    heading,
    blocks: [{ kind: "html", html }],
    reason: "Sent to the Forever Forward inbox when someone fills in a form at 4everforward.net.",
  }).html;
}
