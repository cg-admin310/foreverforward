"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { after } from "next/server";
import { alertStaff, deliver } from "@/lib/email/notify";
import { programSignupReceived } from "@/lib/email/messages";
import { getProgramBySlug } from "@/lib/data/programs";
import { emailUrl } from "@/lib/site";
import { welcomeAdult } from "@/lib/travis/client";

/** Classes for adults. Signing up starts a case and sends their private page, where they can book a call. */
const ADULT_CLASSES = new Set(["father-forward-project-class", "father-forward", "it-foundations", "trade-courses"]);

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
      .select("id, status, member_id, full_name, details")
      .eq("email", email)
      .eq("program", input.program)
      .maybeSingle();

    if (existing) {
      // Don't downgrade an existing decision; refresh identity + application info.
      // A parent signing up a second child keeps the first one on the request.
      const kids = keepOtherChildren(existing.details as Record<string, unknown> | null, input);
      await db
        .from("program_memberships")
        .update({
          full_name: kids.fullName ?? undefined,
          phone: input.phone ?? undefined,
          details: kids.details ?? undefined,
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

const childName = (d: Record<string, unknown>) => [d.firstName, d.lastName].filter((x) => typeof x === "string" && x).join(" ").replace(/,/g, "").replace(/\s+/g, " ").trim();

/** One child's own answers on a line: "Maya Lee, born 2016-04-02, grade 3". What the family shares stays on the request. */
function childLine(d: Record<string, unknown>): string {
  const text = (k: string) => (typeof d[k] === "string" ? (d[k] as string).trim().slice(0, 300) : "");
  return [
    childName(d),
    text("dateOfBirth") && `born ${text("dateOfBirth")}`,
    text("gradeLevel") && `grade ${text("gradeLevel")}`,
    text("schoolName") && `school: ${text("schoolName")}`,
    text("goals") && `hopes for: ${text("goals")}`,
    text("barriers") && `could get in the way: ${text("barriers")}`,
  ]
    .filter(Boolean)
    .join(", ");
}

/**
 * Requests are one per email and program, so brothers and sisters share one.
 * The child just signed up is the main one; the others are listed under
 * `otherChildren`. Signing the same child up again just updates them.
 */
function keepOtherChildren(before: Record<string, unknown> | null, input: EnrollmentInput) {
  const now = input.details;
  if (!now || now.formKind !== "youth" || !before || before.formKind !== "youth") return { fullName: input.fullName, details: now };
  const name = childName(now);
  const isNow = (line: string) => line.split(", ")[0].toLowerCase() === name.toLowerCase();
  const listed = Array.isArray(before.otherChildren) ? before.otherChildren.filter((x): x is string => typeof x === "string") : [];
  const others = [...listed, childLine(before)].filter((line) => line && !isNow(line)).slice(-10);
  if (!others.length) return { fullName: input.fullName, details: now };
  return {
    fullName: [name, ...others.map((line) => line.split(", ")[0])].join(", "),
    details: { ...now, otherChildren: others },
  };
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
    const programUrl = emailUrl(program ? `/programs/${program.slug}` : "/programs");
    const greetName = (input.contactName || input.fullName || "").trim();

    // The inbox hears about every website sign-up (after the response).
    after(() =>
      alertStaff({
        tag: "program-signup",
        subject: `Program sign-up: ${programName}, ${input.fullName || email}`,
        heading: `New sign-up for ${programName}`,
        summary: `${input.fullName || email} signed up for ${programName}${
          input.contactName && input.contactName !== input.fullName ? ` (filled in by ${input.contactName})` : ""
        }.`,
        rows: [
          ["Program", programName],
          ["Name", input.fullName ?? ""],
          ["Filled in by", input.contactName && input.contactName !== input.fullName ? input.contactName : ""],
          ["Email", email],
          ["Phone", input.phone ?? ""],
          ...detailRows(input.details),
        ],
        message: input.message,
        adminPath: "/program-requests",
        adminLabel: "Open program requests",
        replyTo: email,
        todo: "The site told them a real person would reach out within a week.",
      }).then(() => undefined)
    );

    if (ADULT_CLASSES.has(input.program)) {
      // One email, not two: the page link carries the confirmation. If it can't
      // go out, the plain confirmation below still does.
      const sent = await welcomeAdult(createAdminClient(), { name: greetName || email.split("@")[0], email, phone: input.phone, note: `Signed up on the website for ${programName}.`, say: `You're on the list for ${programName}. We'll reach out within a week, or you can pick a time to talk now.` }).catch((err) => {
        console.error("Starting a case from a sign-up failed:", err);
        return false;
      });
      if (sent) return true;
    }

    return await deliver(email, programSignupReceived({ name: greetName, programName, programUrl }), {
      tag: "program-signup",
    });
  } catch (err) {
    console.error("Enrollment confirmation email failed:", err);
    return false;
  }
}

/** Simple answers from the application (strings, numbers, yes/no, short lists) as rows for the inbox. */
function detailRows(details?: Record<string, unknown>): [string, string][] {
  if (!details) return [];
  const label = (k: string) =>
    k.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[_-]+/g, " ").replace(/^./, (c) => c.toUpperCase());
  return Object.entries(details)
    .filter(([k]) => k !== "programName")
    .map(([k, v]): [string, string] => {
      if (typeof v === "boolean") return [label(k), v ? "Yes" : "No"];
      if (typeof v === "number") return [label(k), String(v)];
      if (typeof v === "string") return [label(k), v.slice(0, 500)];
      if (Array.isArray(v) && v.every((x) => typeof x === "string")) return [label(k), v.join(", ")];
      return [label(k), ""];
    })
    .filter(([, v]) => v !== "")
    .slice(0, 20);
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
