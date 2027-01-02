"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStaffFor } from "@/lib/auth";
import type { MembershipStatus } from "@/types/database";
import { deliver } from "@/lib/email/notify";
import { programDecision } from "@/lib/email/messages";
import { getProgramBySlug } from "@/lib/data/programs";
import { emailUrl } from "@/lib/site";

type ActionResult<T = void> = { success: boolean; data?: T; error?: string };

export interface ProgramRequestRow {
  id: string;
  member_id: string | null;
  program: string;
  status: MembershipStatus;
  source: string;
  hasLogin: boolean;
  message: string | null;
  admin_notes: string | null;
  created_at: string;
  decided_at: string | null;
  member_name: string | null;
  member_email: string;
  member_phone: string | null;
  member_kind: string;
  details: Record<string, unknown> | null;
}

export async function listProgramRequests(): Promise<ActionResult<ProgramRequestRow[]>> {
  try {
    await getStaffFor("/program-requests");
    const db = createAdminClient();
    const { data, error } = await db
      .from("program_memberships")
      .select(
        "id, member_id, program, status, message, admin_notes, created_at, decided_at, email, full_name, phone, details, source, members ( full_name, email, kind )"
      )
      .order("created_at", { ascending: false });
    if (error) return { success: false, error: error.message };

    const rows: ProgramRequestRow[] = (data ?? []).map((r) => {
      const rel = r.members as unknown;
      const m = (Array.isArray(rel) ? rel[0] : rel) as
        | { full_name: string | null; email: string; kind: string }
        | undefined;
      return {
        id: r.id as string,
        member_id: (r.member_id ?? null) as string | null,
        program: r.program as string,
        status: r.status as MembershipStatus,
        source: (r.source ?? "portal") as string,
        hasLogin: Boolean(r.member_id),
        message: (r.message ?? null) as string | null,
        admin_notes: (r.admin_notes ?? null) as string | null,
        created_at: r.created_at as string,
        decided_at: (r.decided_at ?? null) as string | null,
        member_name: (r.full_name as string | null) ?? m?.full_name ?? null,
        member_email: (r.email as string | null) ?? m?.email ?? "",
        member_phone: (r.phone ?? null) as string | null,
        member_kind: m?.kind ?? (r.source === "website" ? "website" : "other"),
        details: (r.details ?? null) as Record<string, unknown> | null,
      };
    });
    return { success: true, data: rows };
  } catch {
    return { success: false, error: "Failed to load requests" };
  }
}

/** `emailed`: "sent", "failed" (the decision is saved, the email is not), or "no" (staff left the box unticked, or there is no address). */
export async function decideProgramRequest(
  id: string,
  decision: Extract<MembershipStatus, "approved" | "waitlisted" | "denied">,
  adminNotes?: string,
  emailThem = false
): Promise<ActionResult<{ emailed: "sent" | "failed" | "no" }>> {
  try {
    const staff = await getStaffFor("/program-requests");
    if (!["approved", "waitlisted", "denied"].includes(decision)) return { success: false, error: "Pick approve, waitlist or deny." };
    const db = createAdminClient();
    const { data, error } = await db
      .from("program_memberships")
      .update({
        status: decision,
        decided_by: staff.id,
        decided_at: new Date().toISOString(),
        // Only written when a note is passed. It used to wipe the note on every decision.
        ...(adminNotes === undefined ? {} : { admin_notes: adminNotes }),
      })
      .eq("id", id)
      .select("id, email, full_name, program, details, members ( full_name, email )");
    if (error) return { success: false, error: "That didn't save. Try again." };
    if (!data?.length) return { success: false, error: "That request isn't there any more. Load the page again." };

    // The answer by email, only when staff left the box ticked. The decision is already saved either way.
    let emailed: "sent" | "failed" | "no" = "no";
    if (emailThem) {
      const row = data[0];
      const rel = row.members as unknown;
      const m = (Array.isArray(rel) ? rel[0] : rel) as { full_name: string | null; email: string } | undefined;
      const to = ((row.email as string | null) ?? m?.email ?? "").trim();
      const details = (row.details ?? {}) as Record<string, unknown>;
      const guardian = typeof details.parentGuardianName === "string" ? details.parentGuardianName.trim() : "";
      const found = getProgramBySlug(row.program as string);
      // The lookup is a plain object; ignore inherited keys like "constructor".
      const program = found && typeof found.slug === "string" ? found : undefined;
      const programName = program?.name ?? (typeof details.programName === "string" && details.programName.trim() ? details.programName.trim() : "a Forever Forward program");
      if (to) {
        const ok = await deliver(
          to,
          programDecision({
            name: guardian || (row.full_name as string | null) || m?.full_name || "",
            programName,
            programUrl: emailUrl(program ? `/programs/${program.slug}` : "/programs"),
            decision,
            family: Boolean(guardian),
          }),
          { tag: "program-decision" }
        );
        emailed = ok ? "sent" : "failed";
        if (ok) {
          // Kept on the request, so the list can say the person was told and when.
          await db.from("program_memberships").update({ details: { ...details, decision_emailed: decision, decision_emailed_at: new Date().toISOString() } }).eq("id", id);
        }
      }
    }

    await db.from("activities").insert({
      activity_type: "program_membership_decision",
      description: `Program request ${decision}${emailed === "sent" ? ", and they were emailed" : ""}`,
      metadata: { membership_id: id, decision, emailed },
      performed_by: staff.id,
    });

    revalidatePath("/program-requests");
    return { success: true, data: { emailed } };
  } catch {
    return { success: false, error: "Failed to update request" };
  }
}
