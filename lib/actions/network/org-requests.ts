"use server";

// Organizations asking to join the network: a public request form, and staff
// review that turns an approved request into a new organization with its
// admin invited, through the same createOrg staff already use.

import { EMAIL_SITE_URL } from "@/lib/site";
import { SLOW_DOWN, underLimit } from "@/lib/rate-limit";
import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { authorizeStaff, NOT_ALLOWED } from "@/lib/network/access";
import { createOrg } from "@/lib/actions/network/orgs";
import { generateEmailTemplate, sendEmail } from "@/lib/resend";
import { CONTACT_INFO } from "@/lib/constants";
import { slugify } from "@/lib/network/constants";
import type { ActionResult, NetOrgRequest } from "@/lib/network/types";
import {
  LEAD_LABEL,
  REQUEST_COURSES,
  requestCourseTitle,
  type LeadPreference,
  type MoreCoursesInput,
  type OrgRequestInput,
} from "@/lib/network/org-requests";
import { authorizeOrg } from "@/lib/network/access";
import { isMissing } from "@/lib/network/missing";

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const clean = (s: string | undefined, max: number) => (s ?? "").trim().replace(/\s+/g, " ").slice(0, max);

/** Anyone can send one. Light limits keep it from being used for spam. */
export async function submitOrgRequest(input: OrgRequestInput): Promise<ActionResult> {
  const orgName = clean(input.orgName, 120);
  const contactName = clean(input.contactName, 120);
  const contactEmail = clean(input.contactEmail, 200).toLowerCase();
  const laptopsNote = input.wantsLaptops ? "Would like to borrow laptops for class." : "";
  const about = [(input.about ?? "").trim().slice(0, 1500), laptopsNote].filter(Boolean).join("\n\n");
  const audience = clean(input.audience, 200);
  const expected = Number.isFinite(input.expectedLearners) ? Math.max(0, Math.min(100000, Math.round(input.expectedLearners!))) : null;

  if (input.website) return { success: true }; // the hidden field only bots fill in
  // The daily limit below counts the typed email, so a script could change it each time. This one counts the visitor.
  if (!(await underLimit("net-org-request", 5))) return { success: false, error: SLOW_DOWN };
  if (orgName.length < 2) return { success: false, error: "Enter your organization's name." };
  if (contactName.length < 2) return { success: false, error: "Enter your name." };
  if (!EMAIL.test(contactEmail)) return { success: false, error: "Enter an email address we can reach you at." };
  if (!input.agreed) return { success: false, error: "Check the box to say you've read the partner terms." };

  const db = createAdminClient();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await db
    .from("net_org_requests")
    .select("id", { count: "exact", head: true })
    .eq("contact_email", contactEmail)
    .gte("created_at", since);
  if ((count ?? 0) >= 3) {
    return { success: false, error: "We already have your request. We'll be in touch soon." };
  }

  const lead: LeadPreference | null =
    input.lead && (Object.keys(LEAD_LABEL) as LeadPreference[]).includes(input.lead) ? input.lead : null;
  const known = new Set(REQUEST_COURSES.map((c) => c.slug));
  const courses = [...new Set((input.courses ?? []).filter((c) => known.has(c)))];
  const wantsHeadsets = !!input.wantsHeadsets;

  const row = {
    org_name: orgName,
    contact_name: contactName,
    contact_email: contactEmail,
    about: about || null,
    audience: audience || null,
    expected_learners: expected,
    agreed_at: new Date().toISOString(),
    status: "new",
  };
  let { error } = await db.from("net_org_requests").insert({ ...row, lead_preference: lead, courses, wants_headsets: wantsHeadsets });
  if (isMissing(error)) {
    // Migration 028 isn't applied yet: keep the choices in the note instead.
    const extra = [
      lead ? `Who leads: ${LEAD_LABEL[lead]}.` : "",
      courses.length ? `Courses: ${courses.map(requestCourseTitle).join(", ")}.` : "",
      wantsHeadsets ? "Interested in Proving Ground." : "",
    ]
      .filter(Boolean)
      .join(" ");
    ({ error } = await db.from("net_org_requests").insert({ ...row, about: [about, extra].filter(Boolean).join("\n\n") || null }));
  }
  if (error) return { success: false, error: "That didn't send. Try again in a minute." };

  // Tell Forever Forward. Best effort: the request is saved either way.
  try {
    const { data: host } = await db.from("net_orgs").select("contact_email").eq("is_host", true).maybeSingle();
    const to = host?.contact_email as string | null | undefined;
    if (to) {
      const origin = EMAIL_SITE_URL;
      await sendEmail({
        to,
        subject: `New partner request: ${orgName}`,
        html: generateEmailTemplate({
          heading: `${orgName} wants to join the network`,
          body: `<p>${escapeHtml(contactName)} (${escapeHtml(contactEmail)}) asked to bring Forever Forward's courses to ${escapeHtml(orgName)}.</p>${
            audience ? `<p>Who they serve: ${escapeHtml(audience)}</p>` : ""
          }${lead ? `<p>Who leads: ${escapeHtml(LEAD_LABEL[lead])}</p>` : ""}${
            courses.length
              ? `<p>Courses: ${escapeHtml(courses.map(requestCourseTitle).join(", "))}</p>`
              : ""
          }${wantsHeadsets ? "<p>Interested in Proving Ground headsets.</p>" : ""}${about ? `<p>${escapeHtml(about)}</p>` : ""}`,
          ctaText: "Review requests",
          ctaUrl: `${origin}/learning-network/requests`,
        }),
        text: `${contactName} (${contactEmail}) asked to bring Forever Forward's courses to ${orgName}. Review: ${origin}/learning-network/requests`,
        replyTo: contactEmail,
      });
    }
  } catch {
    // Email is optional here.
  }

  // Tell the requester it arrived. Best effort. Nothing they typed goes in it,
  // so the form can't be used to send someone else a message.
  try {
    await sendEmail({
      to: contactEmail,
      subject: "We got your request to join the Forever Forward Learning Network",
      html: generateEmailTemplate({
        heading: "We got your request",
        body: `<p>Thank you for asking to bring Forever Forward's courses to your organization. We usually reply within a week, and we may email you a question or two first.</p>${reachUsHtml()}`,
      }),
      text: `Thank you for asking to bring Forever Forward's courses to your organization. We usually reply within a week, and we may email you a question or two first.\n\n${reachUsText()}`,
      replyTo: CONTACT_INFO.email,
    });
  } catch {
    // The request is saved either way.
  }
  revalidatePath("/learning-network/requests");
  return { success: true };
}

/**
 * A partner already in the network asks for more courses, or for a Forever
 * Forward instructor to lead one. Admins of the organization only. It goes to
 * Forever Forward by email (there's no table for it yet), so if the email
 * can't be sent the partner is told to write to us directly.
 */
export async function requestMoreCourses(input: MoreCoursesInput): Promise<ActionResult> {
  const access = await authorizeOrg(input.orgId, "admin");
  if (!access) return NOT_ALLOWED;
  const known = new Set(REQUEST_COURSES.map((c) => c.slug));
  const courses = [...new Set((input.courses ?? []).filter((c) => known.has(c)))];
  const lead: LeadPreference | null =
    input.lead && (Object.keys(LEAD_LABEL) as LeadPreference[]).includes(input.lead) ? input.lead : null;
  const note = (input.note ?? "").trim().slice(0, 1500);
  if (courses.length === 0 && lead !== "forever_forward") {
    return { success: false, error: "Pick at least one course, or ask for a Forever Forward instructor." };
  }

  const db = createAdminClient();
  const { data: host } = await db.from("net_orgs").select("contact_email").eq("is_host", true).maybeSingle();
  const to = (host?.contact_email as string | null | undefined) ?? CONTACT_INFO.email;
  const who = access.viewer.member.full_name || access.viewer.member.email;
  const replyTo = access.viewer.member.email;
  const orgName = access.org.name;
  const lines = [
    courses.length ? `Courses: ${courses.map(requestCourseTitle).join(", ")}` : "",
    lead ? `Who leads: ${LEAD_LABEL[lead]}` : "",
    note,
  ].filter(Boolean);

  const sent = await sendEmail({
    to,
    subject: `${orgName} asks for more courses`,
    html: generateEmailTemplate({
      heading: `${orgName} asks for more courses`,
      body: `<p>${escapeHtml(who)} (${escapeHtml(replyTo)}), an admin at ${escapeHtml(orgName)}, sent this from their Manage area.</p>${lines
        .map((l) => `<p>${escapeHtml(l)}</p>`)
        .join("")}`,
    }),
    text: `${who} (${replyTo}), an admin at ${orgName}, asks for more courses.\n\n${lines.join("\n\n")}`,
    replyTo,
  }).catch(() => ({ success: false }));
  if (!sent.success) {
    return { success: false, error: `That didn't send. Email us at ${CONTACT_INFO.email} and we'll take it from there.` };
  }
  return { success: true };
}

function reachUsHtml(): string {
  return `<p>Questions? Call ${CONTACT_INFO.phone} or email <a href="mailto:${CONTACT_INFO.email}">${CONTACT_INFO.email}</a>.</p>`;
}

function reachUsText(): string {
  return `Questions? Call ${CONTACT_INFO.phone} or email ${CONTACT_INFO.email}.`;
}

export async function listOrgRequests(): Promise<ActionResult<NetOrgRequest[]>> {
  if (!(await authorizeStaff())) return NOT_ALLOWED;
  const db = createAdminClient();
  // Every request still waiting, oldest first, then the newest 200 that were answered.
  // (One list cut at 200 would drop the waiting ones once enough had been answered.)
  const [waiting, decided] = await Promise.all([
    db.from("net_org_requests").select("*").eq("status", "new").order("created_at", { ascending: true }).limit(1000),
    db.from("net_org_requests").select("*").neq("status", "new").order("created_at", { ascending: false }).limit(200),
  ]);
  const error = waiting.error ?? decided.error;
  if (error) return { success: false, error: "The requests didn't load. Load the page again." };
  return { success: true, data: [...(waiting.data ?? []), ...(decided.data ?? [])] as NetOrgRequest[] };
}

/**
 * Approve (creates the organization and invites the contact as its admin) or
 * decline a request.
 */
export async function decideOrgRequest(
  id: string,
  decision: "approved" | "declined",
  options: { slug?: string } = {}
): Promise<ActionResult<{ slug?: string; inviteLink?: string; emailed?: boolean; /** The site was made, but the request still shows as new. */ stillNew?: boolean }>> {
  const staff = await authorizeStaff();
  if (!staff) return NOT_ALLOWED;
  const db = createAdminClient();
  const { data: req } = await db.from("net_org_requests").select("*").eq("id", id).maybeSingle();
  if (!req) return { success: false, error: "That request no longer exists." };
  if (req.status !== "new") return { success: false, error: "That request has already been decided." };

  const { data: staffRow } = await db.from("users").select("id").eq("id", staff.member.id).maybeSingle();
  const stamp = { reviewed_by: staffRow?.id ?? null, reviewed_at: new Date().toISOString() };

  if (decision === "declined") {
    const { error } = await db.from("net_org_requests").update({ status: "declined", ...stamp }).eq("id", id);
    if (error) return { success: false, error: error.message };
    const emailed = await sendDeclinedEmail(req.contact_email as string, req.contact_name as string, req.org_name as string);
    revalidatePath("/learning-network/requests");
    return { success: true, data: { emailed } };
  }

  const created = await createOrg({
    name: req.org_name as string,
    slug: slugify(options.slug?.trim() || (req.org_name as string)),
    adminName: req.contact_name as string,
    adminEmail: req.contact_email as string,
  });
  if (!created.success || !created.data) return { success: false, error: created.error };

  const { data: org } = await db.from("net_orgs").select("id").eq("slug", created.data.slug).maybeSingle();
  const mark = () => db.from("net_org_requests").update({ status: "approved", org_id: org?.id ?? null, ...stamp }).eq("id", id);
  // The site exists now. If the request itself doesn't get marked (tried twice), say so:
  // approving it again would fail on the taken address.
  let { error: markError } = await mark();
  if (markError) ({ error: markError } = await mark());
  if (markError) console.error("decideOrgRequest: site made, request not marked approved:", markError.message);
  revalidatePath("/learning-network/requests");
  revalidatePath("/learning-network");
  return { success: true, data: { slug: created.data.slug, inviteLink: created.data.inviteLink, stillNew: !!markError } };
}

/** A short, kind note to the requester. Best effort: false when it didn't go out. */
async function sendDeclinedEmail(to: string, name: string, orgName: string): Promise<boolean> {
  if (!EMAIL.test(to ?? "")) return false;
  const first = (name ?? "").trim().split(/\s+/)[0] || "there";
  const lines = [
    `Thank you for asking to bring Forever Forward's courses to ${orgName}. We've read your request, and we can't approve it right now.`,
    "We're grateful you thought of us. If you'd like to talk it over, we'd be glad to hear from you.",
  ];
  try {
    const res = await sendEmail({
      to,
      subject: "Your request to join the Forever Forward Learning Network",
      html: generateEmailTemplate({
        heading: `Hi ${escapeHtml(first)},`,
        body: `${lines.map((l) => `<p>${escapeHtml(l)}</p>`).join("")}${reachUsHtml()}`,
      }),
      text: `Hi ${first},\n\n${lines.join("\n\n")}\n\n${reachUsText()}`,
      replyTo: CONTACT_INFO.email,
    });
    return res.success;
  } catch {
    return false;
  }
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
