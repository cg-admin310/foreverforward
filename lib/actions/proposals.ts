"use server";

// What a private sponsor proposal page (/proposals/<key>) sends back:
//   - proposalOpened: a real reader stayed on the page. Counts the open, and
//     the first time emails the foundation inbox so TJ knows when to follow up.
//   - requestPartnerTalk: the company asked to talk, with the tier and extras
//     they picked. Saved as a lead and emailed, with reply-to set to them.

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import { routeFormSubmission } from "@/lib/actions/lead-routing";
import { sendEmail } from "@/lib/resend";
import { CONTACT_INFO } from "@/lib/constants";
import { getProposal } from "@/lib/proposals/data";
import { TIERS } from "@/lib/proposals/shared";

const KEY = z.string().regex(/^[a-z0-9-]{8,80}$/);

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function proposalOpened(key: string): Promise<void> {
  if (!KEY.safeParse(key).success) return;
  try {
    const db = createAdminClient();
    const { data: first, error } = await db.rpc("sponsor_proposal_opened", { p_key: key });
    if (error || first !== true) return;
    const proposal = await getProposal(key);
    if (!proposal) return;
    await sendEmail({
      to: CONTACT_INFO.email,
      subject: `Opened: the ${proposal.company} proposal`,
      html: `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#0F1E45;max-width:560px"><p style="font-size:16px">Someone at or near <strong>${escape(proposal.company)}</strong> just spent time on their proposal page.</p><p style="font-size:14px;color:#4A5677">A good moment for the next follow-up. This email comes once, on the first real open.</p></div>`,
      text: `Someone at or near ${proposal.company} just spent time on their proposal page. A good moment for the next follow-up. This email comes once, on the first real open.`,
    });
  } catch {
    // Counting opens must never break the page.
  }
}

const Talk = z.object({
  key: KEY,
  name: z.string().trim().min(2, "Your name, please.").max(120),
  email: z.string().trim().email("An email we can reply to, please.").max(200),
  role: z.string().trim().max(120).optional(),
  tier: z.enum(["pilot", "starter", "full", "mobile"]),
  addOns: z.array(z.string().max(40)).max(10),
  message: z.string().trim().max(2000).optional(),
  /** A field people can't see: anything in it means a bot filled the form. */
  website: z.string().max(0).optional(),
});

export type PartnerTalkRequest = z.input<typeof Talk>;

export async function requestPartnerTalk(input: PartnerTalkRequest): Promise<{ success: true } | { success: false; error: string }> {
  const parsed = Talk.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  const r = parsed.data;
  if (r.website) return { success: true };
  const proposal = await getProposal(r.key);
  if (!proposal) return { success: false, error: "This page is no longer active. Please email us instead." };

  const tier = TIERS[r.tier];
  const addOnLabels = r.addOns.map((id) => proposal.addOns.find((a) => a.id === id)?.label ?? id);
  const tierText = `${tier.name}: ${tier.printers(proposal.printer.modelName)}, ${tier.filament}`;
  const [firstName, ...rest] = r.name.split(/\s+/);

  const saved = await routeFormSubmission({
    formType: "sponsorship",
    formData: {
      firstName,
      lastName: rest.join(" "),
      email: r.email,
      organization: proposal.company,
      role: r.role || "Printer partner",
      interests: ["print-sponsor", r.tier, ...r.addOns],
      timeframe: "Proposal reply",
      message: [`Replied to the ${proposal.company} proposal.`, `Tier: ${tierText}`, addOnLabels.length ? `Extras: ${addOnLabels.join(", ")}` : "", r.message ?? ""]
        .filter(Boolean)
        .join("\n"),
    },
  });
  if (!saved.success) return { success: false, error: "That didn't go through. Please try again, or email TJ directly." };

  const rows: [string, string][] = [
    ["Name", r.name],
    ["Email", r.email],
    ["Role", r.role || "Not given"],
    ["Company", proposal.company],
    ["Tier", tierText],
    ["Extras", addOnLabels.join(", ") || "None"],
  ];
  await sendEmail({
    to: CONTACT_INFO.email,
    replyTo: r.email,
    subject: `${proposal.company} wants to talk: ${r.name}`,
    html: `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#0F1E45;max-width:560px">
      <p style="font-size:16px;margin:0 0 12px"><strong>${escape(r.name)}</strong> replied to the ${escape(proposal.company)} proposal.</p>
      <table style="border-collapse:collapse;font-size:14px;width:100%">${rows
        .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#4A5677;vertical-align:top;white-space:nowrap">${k}</td><td style="padding:6px 0">${escape(v)}</td></tr>`)
        .join("")}</table>
      ${r.message ? `<p style="font-size:14px;margin:16px 0 0;white-space:pre-wrap">${escape(r.message)}</p>` : ""}
      <p style="font-size:13px;color:#4A5677;margin:20px 0 0">Reply to this email to answer them directly. It's also saved in Leads.</p>
    </div>`,
    text: [`${r.name} replied to the ${proposal.company} proposal.`, "", ...rows.map(([k, v]) => `${k}: ${v}`), r.message ? `\n${r.message}` : ""].join("\n"),
  });
  return { success: true };
}
