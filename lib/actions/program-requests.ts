"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { getStaffFor } from "@/lib/auth";
import type { MembershipStatus } from "@/types/database";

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

export async function decideProgramRequest(
  id: string,
  decision: Extract<MembershipStatus, "approved" | "waitlisted" | "denied">,
  adminNotes?: string
): Promise<ActionResult> {
  try {
    const staff = await getStaffFor("/program-requests");
    const db = createAdminClient();
    const { error } = await db
      .from("program_memberships")
      .update({
        status: decision,
        decided_by: staff.id,
        decided_at: new Date().toISOString(),
        admin_notes: adminNotes ?? null,
      })
      .eq("id", id);
    if (error) return { success: false, error: error.message };

    await db.from("activities").insert({
      activity_type: "program_membership_decision",
      description: `Program request ${decision}`,
      metadata: { membership_id: id, decision },
    });

    revalidatePath("/program-requests");
    return { success: true };
  } catch {
    return { success: false, error: "Failed to update request" };
  }
}
