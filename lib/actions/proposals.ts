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
import { after } from "next/server";
import { staffHtml } from "@/lib/email/layout";
import { deliver } from "@/lib/email/notify";
import { packetReplyReceived, talkRequested } from "@/lib/email/messages";
import { CONTACT_INFO } from "@/lib/constants";
import { getPacket, getPacketAmounts, getProposal } from "@/lib/proposals/data";
import { SPONSOR_OPTIONS } from "@/lib/data/sponsorship";
import { addsUpTo, giftFor } from "@/lib/proposals/packet-copy";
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
    const packet = proposal ? null : await getPacket(key);
    const who = proposal ? `Someone at or near ${proposal.company}` : packet ? `${packet.name}${packet.organization ? ` (${packet.organization})` : ""}` : null;
    if (!who) return;
    const what = proposal ? "their proposal page" : "their sponsorship packet page";
    await sendEmail({
      to: CONTACT_INFO.email,
      subject: `Opened: ${proposal ? `the ${proposal.company} proposal` : `${packet!.name}'s sponsorship packet`}`,
      html: staffHtml("Someone opened their page", `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#0F1E45;max-width:560px"><p style="font-size:16px"><strong>${escape(who)}</strong> just spent time on ${what}.</p><p style="font-size:14px;color:#4A5677">A good moment for the next follow-up. This email comes once, on the first real open.</p></div>`),
      text: `${who} just spent time on ${what}. A good moment for the next follow-up. This email comes once, on the first real open.`,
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
    html: staffHtml("Someone wants to talk", `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#0F1E45;max-width:560px">
      <p style="font-size:16px;margin:0 0 12px"><strong>${escape(r.name)}</strong> replied to the ${escape(proposal.company)} proposal.</p>
      <table style="border-collapse:collapse;font-size:14px;width:100%">${rows
        .map(([k, v]) => `<tr><td style="padding:6px 12px 6px 0;color:#4A5677;vertical-align:top;white-space:nowrap">${k}</td><td style="padding:6px 0">${escape(v)}</td></tr>`)
        .join("")}</table>
      ${r.message ? `<p style="font-size:14px;margin:16px 0 0;white-space:pre-wrap">${escape(r.message)}</p>` : ""}
      <p style="font-size:13px;color:#4A5677;margin:20px 0 0">Reply to this email to answer them directly. It's also saved in Leads.</p>
    </div>`),
    text: [`${r.name} replied to the ${proposal.company} proposal.`, "", ...rows.map(([k, v]) => `${k}: ${v}`), r.message ? `\n${r.message}` : ""].join("\n"),
  });
  after(() => deliver(r.email, talkRequested({ name: r.name, organization: proposal.company }), { tag: "proposal-talk" }).then(() => undefined));
  return { success: true };
}

const optionIds = SPONSOR_OPTIONS.map((o) => o.id) as [string, ...string[]];

const PacketReply = z.object({
  key: KEY,
  intent: z.enum(["yes", "question"]),
  picks: z.array(z.object({ id: z.enum(optionIds), qty: z.number().int().min(1).max(30) })).max(optionIds.length),
  email: z.string().trim().email("An email we can reply to, please.").max(200),
  message: z.string().trim().max(2000).optional(),
  website: z.string().max(0).optional(),
});

export type PacketReplyRequest = z.input<typeof PacketReply>;

/** A reply from a sponsorship packet page: what they picked, the total, and a message. */
export async function requestPacketReply(input: PacketReplyRequest): Promise<{ success: true } | { success: false; error: string }> {
  const parsed = PacketReply.safeParse(input);
  if (!parsed.success) return { success: false, error: parsed.error.issues[0]?.message ?? "Please check the form and try again." };
  const r = parsed.data;
  if (r.website) return { success: true };
  const packet = await getPacket(r.key);
  if (!packet) return { success: false, error: "This page is no longer active. Please email us instead." };
  const amounts = await getPacketAmounts();

  let total = 0;
  let open = false;
  const lines = r.picks.map(({ id, qty }) => {
    const gift = giftFor(amounts[id], qty);
    if (gift == null) open = true;
    else total += gift;
    const name = SPONSOR_OPTIONS.find((o) => o.id === id)?.name ?? id;
    return `${name}${qty > 1 ? ` x ${qty}` : ""}${gift != null ? `: $${gift.toLocaleString("en-US")}` : ": to talk about"} (${addsUpTo(id, qty) ?? ""})`;
  });
  const totalText = total ? `$${total.toLocaleString("en-US")}${open ? " plus items to talk about" : ""}` : open ? "To talk about" : "Nothing picked";
  const headline = r.intent === "yes" ? "wants to go ahead" : "has a question";
  const [firstName, ...rest] = packet.name.split(/\s+/);

  const saved = await routeFormSubmission({
    formType: "sponsorship",
    formData: {
      firstName,
      lastName: rest.join(" "),
      email: r.email,
      organization: packet.organization,
      role: packet.role,
      interests: r.picks.map((x) => x.id),
      timeframe: "Packet reply",
      message: [`Replied from their packet page (${headline}).`, `Total: ${totalText}`, ...lines, r.message ?? ""].filter(Boolean).join("\n"),
    },
  });
  if (!saved.success) return { success: false, error: "That didn't go through. Please try again, or email TJ directly." };

  await sendEmail({
    to: CONTACT_INFO.email,
    replyTo: r.email,
    subject: `${packet.name} ${headline}: ${totalText}`,
    html: staffHtml("A sponsor replied", `<div style="font-family:system-ui,-apple-system,Segoe UI,sans-serif;color:#0F1E45;max-width:560px">
      <p style="font-size:16px;margin:0 0 12px"><strong>${escape(packet.name)}</strong>${packet.organization ? ` (${escape(packet.organization)})` : ""} ${headline}, from their sponsorship packet page.</p>
      <p style="font-size:14px;margin:0 0 8px"><strong>Total:</strong> ${escape(totalText)}</p>
      <ul style="font-size:14px;margin:0 0 12px;padding-left:18px">${lines.map((l) => `<li>${escape(l)}</li>`).join("")}</ul>
      ${r.message ? `<p style="font-size:14px;margin:16px 0 0;white-space:pre-wrap">${escape(r.message)}</p>` : ""}
      <p style="font-size:13px;color:#4A5677;margin:20px 0 0">Reply to this email to answer them directly. It's also saved in Leads.</p>
    </div>`),
    text: [`${packet.name} ${headline}, from their sponsorship packet page.`, `Total: ${totalText}`, ...lines, r.message ? `\n${r.message}` : ""].join("\n"),
  });
  after(() => deliver(r.email, packetReplyReceived({ name: packet.name, intent: r.intent }), { tag: "packet-reply" }).then(() => undefined));
  return { success: true };
}
