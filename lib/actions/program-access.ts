"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { after } from "next/server";
import { alertStaff, deliver } from "@/lib/email/notify";
import { programSignupReceived } from "@/lib/email/messages";
import { getProgramBySlug } from "@/lib/data/programs";
import { emailUrl } from "@/lib/site";
import { birthDateProblem, getEnrollableProgram } from "@/app/(marketing)/get-involved/enroll/enrollable-programs";
import { SLOW_DOWN, underLimit } from "@/lib/rate-limit";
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
  /** A hidden field on the form. Only bots fill it in. */
  trap?: string;
};

const cut = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : undefined);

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
  raw: EnrollmentInput
): Promise<ActionResult<{ emailSent: boolean }>> {
  try {
    // Anyone on the internet can call this, with anything. So: only the website's own form, only the
    // programs on its list, one speed limit for everyone, and every typed value cut to a sensible size.
    const email = String(raw?.email ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return { success: false, error: "Enter a full email address, like name@example.com." };
    // The hidden field only bots fill in. They are told yes and nothing is saved or sent.
    if (typeof raw.trap === "string" && raw.trap.trim()) return { success: true, data: { emailSent: false } };
    if (!(await underLimit("signups"))) return { success: false, error: SLOW_DOWN };
    const signup = getEnrollableProgram(String(raw.program ?? ""));
    if (!signup) return { success: false, error: "Pick a program from the list." };
    if (JSON.stringify(raw.details ?? null).length > 20_000) return { success: false, error: "That form didn't come through. Please try again." };
    const input: EnrollmentInput = {
      email,
      program: signup.slug,
      source: "website",
      fullName: cut(raw.fullName, 120),
      contactName: cut(raw.contactName, 120),
      phone: cut(raw.phone, 40),
      message: cut(raw.message, 2000),
      details: raw.details && typeof raw.details === "object" && !Array.isArray(raw.details) ? raw.details : undefined,
    };
    // The form checks this first. This is for anything that gets around it.
    if (signup.formKind !== "short") {
      const problem = birthDateProblem(signup, String(input.details?.dateOfBirth ?? ""));
      if (problem) return { success: false, error: problem };
    }
    const db = createAdminClient();

    const { data: member } = await db
      .from("members")
      .select("id")
      .eq("email", email)
      .maybeSingle();

    const { data: existing } = await db
      .from("program_memberships")
      .select("id, status, member_id, full_name, details, message, created_at, decided_at")
      .eq("email", email)
      .eq("program", input.program)
      .maybeSingle();

    if (existing) {
      // Don't downgrade an existing decision; refresh identity + application info.
      // A parent signing up a second child keeps the first one on the request.
      const kept = mergeRequest(existing.details as Record<string, unknown> | null, existing.message, input);
      // Someone who was told no and asks again is told "we got your request", so staff must see it
      // again. It goes back to "to answer" as a request that came in today; the first date and the
      // date of the no are kept on it. An approved or waitlisted request is left as it is.
      const askedAgain =
        existing.status === "denied"
          ? {
              status: "pending" as const,
              created_at: new Date().toISOString(),
              decided_at: null,
              decided_by: null,
              details: {
                ...(kept.details ?? (existing.details as Record<string, unknown> | null) ?? {}),
                first_asked_at: (existing.details as Record<string, unknown> | null)?.first_asked_at ?? existing.created_at,
                asked_again_after_no: existing.decided_at ?? existing.created_at,
              },
            }
          : {};
      const { error } = await db
        .from("program_memberships")
        .update({
          full_name: kept.fullName ?? undefined,
          phone: input.phone ?? undefined,
          details: kept.details ?? undefined,
          message: kept.message ?? null,
          member_id: existing.member_id ?? member?.id ?? null,
          ...askedAgain,
        })
        .eq("id", existing.id);
      if (error) return { success: false, error: error.message };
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

type Details = Record<string, unknown>;
const text = (d: Details, k: string) => (typeof d[k] === "string" ? (d[k] as string).trim() : "");
const childName = (d: Details) => [text(d, "firstName"), text(d, "lastName")].join(" ").replace(/,/g, "").replace(/\s+/g, " ").trim();

/** One child's own answers on a line: "Maya Lee, born 2016-04-02, grade 3". What the family shares stays on the request. */
function childLine(d: Details, note?: string | null): string {
  const part = (label: string, v: string) => v && `${label} ${v.slice(0, 300)}`;
  return [
    childName(d),
    part("born", text(d, "dateOfBirth")),
    part("grade", text(d, "gradeLevel")),
    part("school:", text(d, "schoolName")),
    part("hopes for:", text(d, "goals")),
    part("could get in the way:", text(d, "barriers")),
    note?.trim() && `note: ${note.trim().slice(0, 1000)}`,
  ]
    .filter(Boolean)
    .join(", ");
}

const lineName = (line: string) => line.split(", ")[0];
const lineBorn = (line: string) => line.match(/^[^,]*, born (\d{4}-\d{2}-\d{2})/)?.[1] ?? "";

/**
 * Is this the same child? The full names match, or one form left off the last
 * name ("Maya" and "Maya Lee") and the birth dates don't disagree.
 */
function sameChild(a: { name: string; born: string }, b: { name: string; born: string }) {
  const [x, y] = [a.name.toLowerCase(), b.name.toLowerCase()];
  if (!x || !y) return false;
  if (x === y) return true;
  const startsWith = x.startsWith(`${y} `) || y.startsWith(`${x} `);
  return startsWith && (!a.born || !b.born || a.born === b.born);
}

/** Both notes when they differ, oldest first. */
function joinNotes(before?: string | null, now?: string) {
  const [a, b] = [before?.trim() ?? "", now?.trim() ?? ""];
  if (!a || !b) return a || b || undefined;
  if (a.includes(b)) return a;
  return b.includes(a) ? b : `${a}\n${b}`;
}

// Answers the whole family shares. The short youth form doesn't ask for these,
// so an older, longer application is the only place they live.
const HOME = ["address", "city", "state"];
const FAMILY = ["emergencyContactName", "emergencyContactPhone", "howDidYouHear", "referralAgency", "referralName", "referralEmail"];
const strings = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);

/**
 * Requests are one per email and program, so brothers and sisters share one.
 * The child just signed up is the main one, and `message` is that child's note;
 * the others are listed with theirs under `otherChildren`. Signing up again
 * never throws an answer away: what the new form didn't ask is kept, and what
 * it replaced goes in `earlierAnswers`.
 */
function mergeRequest(before: Details | null, noteBefore: string | null, input: EnrollmentInput) {
  const now = input.details;
  const note = joinNotes(noteBefore, input.message);
  const wasYouth = !!before && (!before.formKind || before.formKind === "youth");
  if (!now || now.formKind !== "youth" || !before || !wasYouth) return { fullName: input.fullName, details: now, message: note };

  const me = { name: childName(now), born: text(now, "dateOfBirth") };
  const main = { name: childName(before), born: text(before, "dateOfBirth") };
  const again = sameChild(me, main);
  const earlier = strings(before.earlierAnswers);
  const answered = Object.fromEntries(Object.entries(now).filter(([, v]) => v !== "" && v !== undefined));

  let details: Details;
  if (again) {
    details = { ...before, ...answered };
    if (main.born && me.born && main.born !== me.born) earlier.push(`${me.name}, born ${main.born}`);
  } else {
    details = { ...answered };
    for (const k of FAMILY) if (!text(details, k) && text(before, k)) details[k] = before[k];
  }

  // A home address goes with its ZIP code. If the ZIP changed, they moved.
  const moved = !!text(now, "zip") && !!text(before, "zip") && text(now, "zip") !== text(before, "zip");
  if (!text(now, "address") && text(before, "address")) {
    for (const k of HOME) {
      if (moved) delete details[k];
      else if (text(before, k)) details[k] = before[k];
    }
    if (moved) earlier.push(`Address before: ${[...HOME, "zip"].map((k) => text(before, k)).filter(Boolean).join(", ")}`);
  }

  const others: string[] = [];
  for (const line of [...strings(before.otherChildren), again ? "" : childLine(before, noteBefore)]) {
    if (!lineName(line)) continue;
    if (!sameChild(me, { name: lineName(line), born: lineBorn(line) })) {
      others.push(line);
      continue;
    }
    // This child was listed before and is the main one again.
    earlier.push(line);
    const last = lineName(line).slice(text(now, "firstName").length).trim();
    if (!text(details, "lastName") && last && lineName(line).toLowerCase().startsWith(`${me.name.toLowerCase()} `)) details.lastName = last;
  }

  delete details.otherChildren;
  delete details.earlierAnswers;
  if (others.length) details.otherChildren = others;
  if (earlier.length) details.earlierAnswers = [...new Set(earlier)];
  return {
    fullName: [childName(details) || input.fullName, ...others.map(lineName)].filter(Boolean).join(", "),
    details,
    message: again ? note : input.message,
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
    // The name comes from the site's own lists, never from what was typed: it goes in an email to a typed address.
    const programName = program?.name ?? getEnrollableProgram(input.program)?.name ?? "a Forever Forward program";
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

