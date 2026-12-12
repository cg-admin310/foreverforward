"use server";

// A request for the sponsorship packet, from /get-involved/sponsor. Sponsorship
// (a learner's seat, a cohort, a session, a night) isn't priced on the site:
// donors, grant writers and families ask for the packet, the request lands in
// Leads, and the foundation inbox gets an email to reply from. Each request
// also gets its own private packet page (/packet/<key>); the email carries its
// link and a draft reply, and TJ sends it himself.

import { z } from "zod";
import { routeFormSubmission } from "@/lib/actions/lead-routing";
import { sendEmail } from "@/lib/resend";
import { after } from "next/server";
import { staffHtml } from "@/lib/email/layout";
import { deliver } from "@/lib/email/notify";
import { sponsorPacketRequested } from "@/lib/email/messages";
import { CONTACT_INFO } from "@/lib/constants";
import { SPONSOR_OPTIONS, SPONSOR_ROLES, SPONSOR_TIMEFRAMES } from "@/lib/data/sponsorship";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailUrl } from "@/lib/site";
import type { PacketRequest } from "@/lib/proposals/types";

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

  // Their own packet page. If it can't be made, the email still goes, without it.
  const packet = await makePacketPage({
    name: r.name,
    firstName,
    organization: r.organization || undefined,
    role: r.role,
    interests: r.interests,
    timeframe: r.timeframe,
    deadline: r.deadline || undefined,
    message: r.message || undefined,
  });
  const packetUrl = packet ? emailUrl(`/packet/${packet}`) : null;
  const draft = packetUrl ? draftReply(firstName, packetUrl) : null;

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
      ${
        packetUrl && draft
          ? `<div style="margin:20px 0 0;padding:14px 16px;border-radius:10px;background:#F5F7FC">
        <p style="font-size:14px;margin:0 0 6px"><strong>Their packet page:</strong> <a href="${packetUrl}?preview=1">${packetUrl}</a></p>
        <p style="font-size:12px;color:#4A5677;margin:0 0 12px">The link above adds ?preview=1, so your look doesn't count as their open. Send them the plain link.</p>
        <p style="font-size:14px;margin:0 0 6px"><strong>A draft reply</strong> (check it, then send it yourself):</p>
        <pre style="font-family:inherit;font-size:14px;white-space:pre-wrap;margin:0">${escape(draft)}</pre>
      </div>`
          : `<p style="font-size:13px;color:#B42318;margin:20px 0 0">Their packet page couldn't be made this time. Send the packet doc instead.</p>`
      }
      <p style="font-size:13px;color:#4A5677;margin:20px 0 0">Reply to this email to answer them directly. It's also saved in Leads.</p>
    </div>`;
  const text = [
    `${r.name} asked for the sponsorship packet.`,
    "",
    ...rows.map(([k, v]) => `${k}: ${v}`),
    r.message ? `\n${r.message}` : "",
    "",
    packetUrl && draft ? `Their packet page: ${packetUrl}\n\nA draft reply (check it, then send it yourself):\n\n${draft}` : "Their packet page couldn't be made this time. Send the packet doc instead.",
    "",
    "Reply to this email to answer them directly. It's also saved in Leads.",
  ].join("\n");
  // A note back to them, so they know it arrived and when the packet comes.
  after(() =>
    deliver(r.email, sponsorPacketRequested({ name: r.name, organization: r.organization, grant: r.interests.includes("grant") }), {
      tag: "sponsor-packet",
    }).then(() => undefined)
  );
  await sendEmail({
    to: CONTACT_INFO.email,
    subject: `${r.interests.includes("grant") ? "Grant and sponsorship packet" : "Sponsorship packet"} request: ${r.name}${r.organization ? `, ${r.organization}` : ""}`,
    html: staffHtml("Sponsorship packet request", html),
    text,
    replyTo: r.email,
  });

  return { success: true };
}

/** A private key: their first name, then random letters and digits ("jordan-k3x9q2w7ma"). */
function packetKey(firstName: string): string {
  const base = firstName.toLowerCase().replace(/[^a-z]/g, "").slice(0, 20) || "packet";
  const chars = "abcdefghijklmnopqrstuvwxyz0123456789";
  const bytes = crypto.getRandomValues(new Uint8Array(10));
  return `${base}-${Array.from(bytes, (b) => chars[b % chars.length]).join("")}`;
}

/** Makes the person's packet page and returns its key, or null if it couldn't be saved. */
async function makePacketPage(req: Omit<PacketRequest, "key" | "kind" | "createdAt">): Promise<string | null> {
  const key = packetKey(req.firstName);
  const data: PacketRequest = { ...req, key, kind: "packet", createdAt: new Date().toISOString() };
  try {
    const db = createAdminClient();
    const { error } = await db.from("sponsor_proposals").insert({ key, kind: "packet", company: req.organization || req.name, data, active: true });
    if (!error) return key;
  } catch {
    // Fall through.
  }
  // Development without a database: keep it as a git-ignored file the page can read.
  if (process.env.NODE_ENV !== "production") {
    try {
      const { mkdir, writeFile } = await import("node:fs/promises");
      const path = await import("node:path");
      const dir = path.join(process.cwd(), "docs", "private", "packets");
      await mkdir(dir, { recursive: true });
      await writeFile(path.join(dir, `${key}.json`), JSON.stringify(data, null, 2));
      return key;
    } catch {
      return null;
    }
  }
  return null;
}

/** A short reply in TJ's voice, ending with their link. */
function draftReply(firstName: string, url: string): string {
  return [
    `Hi ${firstName},`,
    "",
    "Thank you for asking about sponsoring with Forever Forward. I made a page just for you: the options, the suggested gifts, and a preview of how your name would look in our labs.",
    "",
    url,
    "",
    "Build what fits, and reply with any questions. Happy to talk whenever suits you.",
    "",
    "TJ Wilform",
    "Founder, Forever Forward",
    "(323) 970-7083",
  ].join("\n");
}
