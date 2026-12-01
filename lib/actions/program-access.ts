"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { generateEmailTemplate, sendEmail } from "@/lib/resend";
import { getProgramBySlug } from "@/lib/data/programs";
import { siteUrl } from "@/lib/site";

type ActionResult<T = void> = { success: boolean; data?: T; error?: string };

type EnrollmentInput = {
  email: string;
  fullName?: string;
  /**
   * Who to greet in the confirmation email when it isn't the participant, e.g.
   * the parent or guardian who filled in a youth application.
   */
  contactName?: string;
  program: string;
  source: "portal" | "website";
  message?: string;
  phone?: string;
  details?: Record<string, unknown>;
};

/**
 * Creates (or updates) a program membership request keyed by email. This is the
 * single funnel: a website enrollment and a portal request land in the same
 * table. If a member account already exists for the email, it's linked so they
 * get access the moment the request is approved.
 *
 * Website requests also get a short confirmation email. `data.emailSent` says
 * whether it actually went out (false when Resend isn't configured or the send
 * failed), so the page only promises an email when there is one.
 */
export async function createEnrollmentRequest(
  input: EnrollmentInput
): Promise<ActionResult<{ emailSent: boolean }>> {
  try {
    const email = input.email.trim().toLowerCase();
    if (!email || !input.program) return { success: false, error: "Missing email or program" };
    const db = createAdminClient();

    const { data: member } = await db
      .from("members")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    const { data: existing } = await db
      .from("program_memberships")
      .select("id, status, member_id")
      .eq("email", email)
      .eq("program", input.program)
      .maybeSingle();

    if (existing) {
      // Don't downgrade an existing decision; refresh identity + application info.
      await db
        .from("program_memberships")
        .update({
          full_name: input.fullName ?? undefined,
          phone: input.phone ?? undefined,
          details: input.details ?? undefined,
          member_id: existing.member_id ?? member?.id ?? null,
        })
        .eq("id", existing.id);
      revalidatePath("/program-requests");
      const emailSent = await sendEnrollmentConfirmation(email, input);
      return { success: true, data: { emailSent } };
    }

    const { error } = await db.from("program_memberships").insert({
      email,
      full_name: input.fullName ?? null,
      phone: input.phone ?? null,
      details: input.details ?? null,
      program: input.program,
      status: "pending",
      source: input.source,
      member_id: member?.id ?? null,
      message: input.message ?? null,
    });
    if (error) return { success: false, error: error.message };
    revalidatePath("/program-requests");
    const emailSent = await sendEnrollmentConfirmation(email, input);
    return { success: true, data: { emailSent } };
  } catch {
    return { success: false, error: "Failed to create request" };
  }
}

/**
 * Sends the "you're on the list" email for a website enrollment. Never throws:
 * the request is already saved, so a missing Resend key or a failed send only
 * means no email (returns false).
 */
async function sendEnrollmentConfirmation(
  email: string,
  input: EnrollmentInput
): Promise<boolean> {
  if (input.source !== "website") return false;
  try {
    const found = getProgramBySlug(input.program);
    // The lookup is a plain object; ignore inherited keys like "constructor".
    const program = found && typeof found.slug === "string" ? found : undefined;
    const detailName =
      typeof input.details?.programName === "string" ? input.details.programName : undefined;
    const programName = program?.name ?? detailName ?? "a Forever Forward program";
    const programUrl = siteUrl(program ? `/programs/${program.slug}` : "/programs");
    const greetName = (input.contactName || input.fullName || "").trim().split(/\s+/)[0];
    const hello = greetName ? `Hi ${greetName},` : "Hi,";

    const html = generateEmailTemplate({
      heading: "Thanks for signing up",
      body: `<p>${escapeHtml(hello)}</p>
<p>Thanks for signing up. You're on the list for <strong>${escapeHtml(programName)}</strong>.</p>
<p>What happens next: a real person from Forever Forward will contact you within a week to answer questions and set up the details.</p>
<p style="color:#4A5677;font-size:13px">If you didn't sign up, you can ignore this email.</p>`,
      ctaText: "See the program page",
      ctaUrl: programUrl,
    });

    const sent = await sendEmail({
      to: email,
      subject: `You're on the list for ${programName}`,
      html,
      text: `${hello}

Thanks for signing up. You're on the list for ${programName}.

What happens next: a real person from Forever Forward will contact you within a week to answer questions and set up the details.

Program page: ${programUrl}

If you didn't sign up, you can ignore this email.`,
    });
    return sent.success;
  } catch (err) {
    console.error("Enrollment confirmation email failed:", err);
    return false;
  }
}

function escapeHtml(s: string): string {
  return s.replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!
  );
}

/** Links any email-keyed membership rows to a member id (called at signup). */
export async function claimMembershipsForMember(
  memberId: string,
  email: string
): Promise<void> {
  const db = createAdminClient();
  await db
    .from("program_memberships")
    .update({ member_id: memberId })
    .eq("email", email.trim().toLowerCase())
    .is("member_id", null);
}
