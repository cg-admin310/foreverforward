// Builds the sign-in emails Supabase sends (reset password, invite, and the
// rest) in the Lamplight brand. Supabase keeps these in its dashboard
// (Authentication -> Emails), so this writes them to supabase/templates/ to
// paste in, and keeps the wording under version control.
//
//   npx tsx scripts/email/auth-templates.ts
//
// Supabase fills in the {{ .Placeholders }} when it sends each email.

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const SITE = "https://www.4everforward.net";
const OUT = join(process.cwd(), "supabase", "templates");

const MIDNIGHT = "#0F1E45";
const MARIGOLD = "#F2A93B";
const PAPER = "#F5F7FC";
const BODY = "#33406A";
const SUBTLE = "#5A6688";

interface Template {
  file: string;
  /** Where it goes in Supabase: Authentication -> Emails -> this tab. */
  tab: string;
  subject: string;
  heading: string;
  /** Paragraphs before the button. May contain Supabase placeholders. */
  intro: string[];
  button?: { label: string; href: string };
  /** A one-time code shown instead of (or as well as) a button. */
  code?: string;
  /** Paragraphs after the button. */
  after: string[];
}

const p = (html: string) =>
  `<p style="margin:0 0 16px 0;font-size:16px;line-height:1.6;color:${BODY};">${html}</p>`;

const greeting = `{{ if .Data.full_name }}Hi {{ .Data.full_name }},{{ else }}Hi,{{ end }}`;

const notYou = (what: string) =>
  `If you didn't ask for this, you can ignore this email. ${what}`;

const templates: Template[] = [
  {
    file: "recovery.html",
    tab: "Reset password",
    subject: "Set a new password for Forever Forward",
    heading: "Set a new password",
    intro: [
      greeting,
      "Someone asked to reset the password for the Forever Forward account that uses <strong>{{ .Email }}</strong>. If that was you, choose a new one here:",
    ],
    button: { label: "Choose a new password", href: "{{ .ConfirmationURL }}" },
    after: [
      "The link works once and expires soon. If it stops working, go to the sign-in page and choose \"Forgot your password?\" to get a fresh one.",
      notYou("Your password stays the same, and nobody can change it without this link."),
    ],
  },
  {
    file: "invite.html",
    tab: "Invite user",
    subject: "You've been added to the Forever Forward Learning Network",
    heading: "You're in. Set your password to start.",
    intro: [
      greeting,
      "An organization in the Forever Forward Learning Network added you as a member. Your account is ready; it just needs a password.",
    ],
    button: { label: "Set my password", href: "{{ .ConfirmationURL }}" },
    after: [
      "After that you can sign in any time with <strong>{{ .Email }}</strong> to see your courses, the calendar and discussions.",
      "The link works once and expires soon. If it stops working, go to the sign-in page and choose \"Forgot your password?\" to get a new one.",
      "Weren't expecting this? You can ignore this email, and nothing else will be sent.",
    ],
  },
  {
    file: "confirmation.html",
    tab: "Confirm sign up",
    subject: "Confirm your email for Forever Forward",
    heading: "Confirm your email",
    intro: [
      greeting,
      "Thanks for signing up with Forever Forward. Confirm that <strong>{{ .Email }}</strong> is your email address and you're all set:",
    ],
    button: { label: "Confirm my email", href: "{{ .ConfirmationURL }}" },
    after: [notYou("No account is opened until the email is confirmed.")],
  },
  {
    file: "magic_link.html",
    tab: "Magic link",
    subject: "Your Forever Forward sign-in link",
    heading: "Sign in to Forever Forward",
    intro: [greeting, "Here's the sign-in link you asked for. It signs you in as <strong>{{ .Email }}</strong>:"],
    button: { label: "Sign me in", href: "{{ .ConfirmationURL }}" },
    after: [
      "The link works once and expires soon.",
      notYou("Nobody can sign in without this link."),
    ],
  },
  {
    file: "email_change.html",
    tab: "Change email address",
    subject: "Confirm your new email for Forever Forward",
    heading: "Confirm your new email",
    intro: [
      greeting,
      "Someone asked to change the email on your Forever Forward account from <strong>{{ .Email }}</strong> to <strong>{{ .NewEmail }}</strong>. If that was you, confirm it here:",
    ],
    button: { label: "Confirm the change", href: "{{ .ConfirmationURL }}" },
    after: [notYou("Your email stays the same until the change is confirmed.")],
  },
  {
    file: "reauthentication.html",
    tab: "Reauthentication",
    subject: "Your Forever Forward confirmation code",
    heading: "Your confirmation code",
    intro: [greeting, "Enter this code to confirm it's you:"],
    code: "{{ .Token }}",
    after: [
      "The code works once and expires soon.",
      notYou("Nothing on your account changes without this code."),
    ],
  },
];

function render(t: Template): string {
  const button = t.button
    ? `<table role="presentation" cellspacing="0" cellpadding="0" style="margin:8px 0 24px 0;"><tr><td style="border-radius:10px;background:${MARIGOLD};">
<a href="${t.button.href}" style="display:inline-block;padding:14px 26px;font-size:16px;font-weight:700;color:${MIDNIGHT};text-decoration:none;border-radius:10px;">${t.button.label}</a>
</td></tr></table>
${p(`Button not working? Copy this link into your browser:<br><a href="${t.button.href}" style="color:${MIDNIGHT};word-break:break-all;">${t.button.href}</a>`)}`
    : "";
  const code = t.code
    ? `<p style="margin:8px 0 24px 0;font-size:32px;font-weight:700;letter-spacing:6px;color:${MIDNIGHT};">${t.code}</p>`
    : "";

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${t.subject}</title>
</head>
<body style="margin:0;padding:0;background:${PAPER};font-family:'Public Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Arial,sans-serif;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:${PAPER};">
<tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;">
<tr><td style="background:${MIDNIGHT};padding:24px 28px;border-radius:14px 14px 0 0;">
<img src="${SITE}/images/brand/ff-logo-horizontal-dark-bg.png" alt="Forever Forward" width="171" height="40" style="display:block;height:40px;width:auto;border:0;">
</td></tr>
<tr><td style="background:#FFFFFF;padding:32px 28px 12px 28px;border-left:1px solid #E3E8F3;border-right:1px solid #E3E8F3;">
<h1 style="margin:0 0 20px 0;font-size:24px;line-height:1.3;font-weight:700;color:${MIDNIGHT};">${t.heading}</h1>
${t.intro.map(p).join("\n")}
${button}${code}
${t.after.map(p).join("\n")}
</td></tr>
<tr><td style="background:#FFFFFF;padding:0 28px 28px 28px;border-left:1px solid #E3E8F3;border-right:1px solid #E3E8F3;border-bottom:1px solid #E3E8F3;border-radius:0 0 14px 14px;">
<p style="margin:0;padding-top:20px;border-top:1px solid #E3E8F3;font-size:14px;line-height:1.6;color:${SUBTLE};">Forever Forward, Los Angeles. Questions? Visit <a href="${SITE}/contact" style="color:${MIDNIGHT};">4everforward.net/contact</a>.</p>
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>
`;
}

mkdirSync(OUT, { recursive: true });
for (const t of templates) {
  writeFileSync(join(OUT, t.file), render(t));
  console.log(`${t.tab.padEnd(22)} ${t.file.padEnd(22)} ${t.subject}`);
}
