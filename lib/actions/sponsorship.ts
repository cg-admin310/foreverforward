"use server";

// A request for the sponsorship packet, from /get-involved/sponsor. Sponsorship
// (a learner's seat, a cohort, a session, a night) isn't priced on the site:
// donors, grant writers and families ask for the packet, the request lands in
// Leads, and the foundation inbox gets an email to reply from.

import { z } from "zod";
import { routeFormSubmission } from "@/lib/actions/lead-routing";
import { sendEmail } from "@/lib/resend";
import { CONTACT_INFO } from "@/lib/constants";
import { SPONSOR_OPTIONS, SPONSOR_ROLES, SPONSOR_TIMEFRAMES } from "@/lib/data/sponsorship";

const optionIds = SPONSOR_OPTIONS.map((o) => o.id) as [string, ...string[]];
const roleIds = SPONSOR_ROLES.map((r) => r.id) as [string, ...string[]];
const timeframeIds = SPONSOR_TIMEFRAMES.map((t) => t.id) as [string, ...string[]];

const Request = z.object({
  name: z.string().trim().min(2, "Your name, please.").max(120),
  email: z.string().trim().email("An email we can send the packet to, please.").max(200),
  phone: z.string().trim().max(40).optional(),
  organization: z.string().trim().max(160).optional(),
  role: z.enum(roleIds),
  interests: z.array(z.enum(optionIds)).max(optionIds.length),
  timeframe: z.enum(timeframeIds),
  message: z.string().trim().max(2000).optional(),
  /** A grant or giving deadline, as typed ("March 15", "end of quarter"). */
  deadline: z.string().trim().max(80).optional(),
  /** A field people can't see: anything in it means a bot filled the form. */
  website: z.string().max(0).optional(),
});

export type SponsorshipRequest = z.input<typeof Request>;

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function requestSponsorshipPacket(
  input: SponsorshipRequest
): Promise<{ success: true } | { success: false; error: string }> {
  const parsed = Request.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  }
  const r = parsed.data;
  // Quietly accept a bot's submission without saving or sending anything.
  if (r.website) return { success: true };

  const [firstName, ...rest] = r.name.split(/\s+/);
  const roleLabel = SPONSOR_ROLES.find((x) => x.id === r.role)?.label ?? r.role;
  const interestLabels = r.interests.map((id) => SPONSOR_OPTIONS.find((o) => o.id === id)?.name ?? id);
  const timeframeLabel = SPONSOR_TIMEFRAMES.find((t) => t.id === r.timeframe)?.label ?? r.timeframe;

  const saved = await routeFormSubmission({
    formType: "sponsorship",
    formData: {
      firstName,
      lastName: rest.join(" "),
      email: r.email,
      phone: r.phone || undefined,
      organization: r.organization || undefined,
      role: roleLabel,
      interests: interestLabels,
      timeframe: timeframeLabel,
      message: [r.deadline ? `Deadline: ${r.deadline}` : "", r.message ?? ""].filter(Boolean).join("\n\n") || undefined,
    },
  });
  if (!saved.success) {
    return { success: false, error: "That didn't go through, and nothing was sent. Please try again, or email us." };
  }

  // The lead is saved either way; the email is how someone hears about it right away.
  const rows: [string, string][] = [
    ["Name", r.name],
    ["Email", r.email],
    ["Phone", r.phone || "Not given"],
    ["Organization", r.organization || "Not given"],
    ["They are", roleLabel],
    ["Interested in", interestLabels.join(", ") || "Not sure yet"],
    ["Timeframe", timeframeLabel],
    ...(r.deadline ? ([["Deadline", r.deadline]] as [string, string][]) : []),
    ...(r.interests.includes("grant") ? ([["Send", "The grant packet too (logic models, evaluation plan, templates)"]] as [string, string][]) : []),
  ];
  const html = `
    <div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#0F1E45;max-width:560px">
      <p style="font-size:16px;margin:0 0 12px"><strong>${escape(r.name)}</strong> asked for the sponsorship packet.</p>
      <table style="border-collapse:collapse;font-size:14px;width:100%">
        ${rows
          .map(
            ([k, v]) =>
              `<tr><td style="padding:6px 12px 6px 0;color:#4A5677;vertical-align:top;white-space:nowrap">${k}</td><td style="padding:6px 0">${escape(v)}</td></tr>`
          )
          .join("")}
      </table>
      ${r.message ? `<p style="font-size:14px;margin:16px 0 0;white-space:pre-wrap">${escape(r.message)}</p>` : ""}
      <p style="font-size:13px;color:#4A5677;margin:20px 0 0">Reply to this email to answer them directly. It's also saved in Leads.</p>
    </div>`;
  const text = [
    `${r.name} asked for the sponsorship packet.`,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    r.message ? `\n${r.message}` : "",
    "",
    "Reply to this email to answer them directly. It's also saved in Leads.",
  ].join("\n");
  await sendEmail({
    to: CONTACT_INFO.email,
    subject: `${r.interests.includes("grant") ? "Grant and sponsorship packet" : "Sponsorship packet"} request: ${r.name}${r.organization ? `, ${r.organization}` : ""}`,
    html,
    text,
    replyTo: r.email,
  });

  return { success: true };
}
