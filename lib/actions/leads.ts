"use server";

import { searchText } from "@/lib/search-text";
import { getStaffFor } from "@/lib/auth";
import { canOpen } from "@/lib/staff/areas";
import { todayInLA } from "@/lib/day";
import { revalidatePath } from "next/cache";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Lead, LeadInsert, LeadUpdate, LeadType, LeadStatus, ProgramType } from "@/types/database";

// ============================================================================
// TYPES
// ============================================================================

const NOT_ALLOWED = "That lead isn't one your role can open, so nothing was saved.";

/**
 * Can this person open the lead? The database's own rules decide: sales and admins see
 * every lead, case managers see program leads. Anyone who can open a lead may change it
 * (status, notes, details); the change itself is then made with the service client,
 * because the database's update rule alone would turn case managers away.
 * Deleting stays with admins.
 */
async function canSeeLead(id: string): Promise<boolean> {
  const supabase = await createServerSupabaseClient();
  const { data } = await supabase.from("leads").select("id").eq("id", id).maybeSingle();
  return !!data;
}

export interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface LeadFormInput {
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  organization?: string;
  title?: string;
  leadType: LeadType;
  programInterest?: ProgramType;
  serviceInterests?: string[];
  source?: string;
  notes?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

// ============================================================================
// CREATE LEAD
// ============================================================================

export async function createLead(input: LeadFormInput): Promise<ActionResult<Lead>> {
  await getStaffFor("/leads");
  try {
    const adminClient = createAdminClient();

    const leadData: LeadInsert = {
      first_name: input.firstName,
      last_name: input.lastName,
      email: input.email,
      phone: input.phone || null,
      organization: input.organization || null,
      title: input.title || null,
      lead_type: input.leadType,
      status: "new",
      program_interest: input.programInterest || null,
      service_interests: input.serviceInterests || null,
      source: input.source || "website",
      notes: input.notes || null,
      utm_source: input.utmSource || null,
      utm_medium: input.utmMedium || null,
      utm_campaign: input.utmCampaign || null,
      priority_score: null,
      estimated_value: null,
      referral_source: null,
      ai_classification: null,
      assigned_to: null,
      tags: null,
      contacted_at: null,
      converted_at: null,
      // Assessment fields
      assessment_data: null,
      assessment_completed_at: null,
      fit_score: null,
      recommended_programs: null,
      barriers: null,
      support_needs: null,
      readiness_level: null,
      compliance_requirements: null,
      disaster_recovery_status: null,
      growth_projection_users: null,
      office_count: null,
      remote_worker_percent: null,
    };

    const { data, error } = await adminClient
      .from("leads")
      .insert(leadData)
      .select()
      .single();

    if (error) {
      console.error("Error creating lead:", error);
      return { success: false, error: error.message };
    }

    // Log activity
    await adminClient.from("activities").insert({
      activity_type: "lead_created",
      description: `New ${input.leadType} lead created: ${input.firstName} ${input.lastName}`,
      lead_id: data.id,
      metadata: { source: input.source },
      performed_by: null, // System action
    });

    revalidatePath("/leads");
    return { success: true, data };
  } catch (error) {
    console.error("Error in createLead:", error);
    return { success: false, error: "Failed to create lead" };
  }
}

// ============================================================================
// GET LEADS
// ============================================================================

export interface LeadFilters {
  type?: LeadType;
  status?: LeadStatus;
  search?: string;
  /** "completed": has an assessment. "none": has none. */
  assessment?: string;
  /** high, medium or low */
  readiness?: string;
  /** "me": leads this person holds. "none": leads nobody holds. */
  owner?: string;
  /** "1": only leads whose follow-up date is today or past, and that are still open. */
  due?: string;
}

export async function getLeads(options?: LeadFilters & {
  limit?: number;
  offset?: number;
}): Promise<ActionResult<{ leads: Lead[]; total: number }>> {
  const staff = await getStaffFor("/leads");
  try {
    const supabase = await createServerSupabaseClient();

    let query = supabase
      .from("leads")
      .select("*", { count: "exact" })
      .order("created_at", { ascending: false });

    if (options?.type) {
      query = query.eq("lead_type", options.type);
    }

    if (options?.status) {
      query = query.eq("status", options.status);
    }

    if (options?.search) {
      query = query.or(
        `first_name.ilike.%${searchText(options.search)}%,last_name.ilike.%${searchText(options.search)}%,email.ilike.%${searchText(options.search)}%,organization.ilike.%${searchText(options.search)}%`
      );
    }

    // These two used to be applied in the browser, to the 20 rows on screen only.
    if (options?.assessment === "completed") {
      query = query.or("assessment_data.not.is.null,assessment_completed_at.not.is.null");
    } else if (options?.assessment === "none") {
      query = query.is("assessment_data", null).is("assessment_completed_at", null);
    }
    if (options?.readiness === "high" || options?.readiness === "medium" || options?.readiness === "low") {
      query = query.eq("readiness_level", options.readiness);
    }

    if (options?.due === "1") {
      query = query.lte("follow_up_date", todayInLA()).in("status", ["new", "contacted", "qualified"]);
    }

    if (options?.owner === "me") {
      query = query.eq("assigned_to", staff.id);
    } else if (options?.owner === "none") {
      query = query.is("assigned_to", null);
    }

    if (options?.limit) {
      query = query.limit(options.limit);
    }

    if (options?.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
    }

    const { data, error, count } = await query;

    if (error) {
      // The follow-up date column comes with database file 056. Until it is run, that one filter can't work.
      if (options?.due === "1" && error.code === "42703") return { success: false, error: FOLLOW_UP_OFF };
      console.error("Error fetching leads:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data: { leads: data || [], total: count || 0 } };
  } catch (error) {
    console.error("Error in getLeads:", error);
    return { success: false, error: "Failed to fetch leads" };
  }
}

// ============================================================================
// GET SINGLE LEAD
// ============================================================================

export async function getLead(id: string): Promise<ActionResult<Lead>> {
  await getStaffFor("/leads");
  try {
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase
      .from("leads")
      .select("*")
      .eq("id", id)
      .single();

    if (error) {
      console.error("Error fetching lead:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data };
  } catch (error) {
    console.error("Error in getLead:", error);
    return { success: false, error: "Failed to fetch lead" };
  }
}

// ============================================================================
// UPDATE LEAD
// ============================================================================

export async function updateLead(
  id: string,
  updates: LeadUpdate
): Promise<ActionResult<Lead>> {
  const staff = await getStaffFor("/leads");
  try {
    if (!(await canSeeLead(id))) return { success: false, error: NOT_ALLOWED };
    const adminClient = createAdminClient();

    const { data, error } = await adminClient
      .from("leads")
      .update(updates)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) {
      console.error("Error updating lead:", error);
      return { success: false, error: "That didn't save. Try again." };
    }
    if (!data) return { success: false, error: "That lead isn't there any more. Load the page again." };

    // Log activity
    await adminClient.from("activities").insert({
      activity_type: "lead_updated",
      description: `Lead updated: ${data.first_name} ${data.last_name}`,
      lead_id: id,
      metadata: { updates: Object.keys(updates) },
      performed_by: staff.id,
    });

    revalidatePath("/leads");
    revalidatePath(`/leads/${id}`);
    return { success: true, data };
  } catch (error) {
    console.error("Error in updateLead:", error);
    return { success: false, error: "Failed to update lead" };
  }
}

// ============================================================================
// UPDATE LEAD STATUS
// ============================================================================

export async function updateLeadStatus(
  id: string,
  status: LeadStatus
): Promise<ActionResult<Lead>> {
  const staff = await getStaffFor("/leads");
  try {
    if (!(await canSeeLead(id))) return { success: false, error: NOT_ALLOWED };
    const adminClient = createAdminClient();

    const updateData: LeadUpdate = { status };

    if (status === "contacted") {
      updateData.contacted_at = new Date().toISOString();
    } else if (status === "converted") {
      updateData.converted_at = new Date().toISOString();
    }

    const { data, error } = await adminClient
      .from("leads")
      .update(updateData)
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) {
      console.error("Error updating lead status:", error);
      return { success: false, error: "That didn't save. Try again." };
    }
    if (!data) return { success: false, error: "That lead isn't there any more. Load the page again." };

    // Log activity
    await adminClient.from("activities").insert({
      activity_type: "status_change",
      description: `Lead status changed to ${status}`,
      lead_id: id,
      metadata: { new_status: status },
      performed_by: staff.id,
    });

    revalidatePath("/leads");
    revalidatePath(`/leads/${id}`);
    return { success: true, data };
  } catch (error) {
    console.error("Error in updateLeadStatus:", error);
    return { success: false, error: "Failed to update lead status" };
  }
}

// ============================================================================
// WHO HOLDS A LEAD, AND NOTES
// ============================================================================

export interface LeadOwner {
  id: string;
  name: string;
  /** Can be given a lead now: the login is on. */
  active: boolean;
}

/** Staff whose role can open leads. Null when the read failed. */
export async function listLeadOwners(): Promise<LeadOwner[] | null> {
  await getStaffFor("/leads");
  const { data, error } = await createAdminClient().from("users").select("id, full_name, email, role, is_active").order("full_name");
  if (error) {
    console.error("Error listing lead owners:", error);
    return null;
  }
  return (data ?? [])
    .filter((u) => canOpen(u.role, "/leads"))
    .map((u) => ({ id: u.id as string, name: (u.full_name as string) || (u.email as string) || "No name", active: u.is_active !== false }));
}

/** Give a lead to a person, or to nobody (null). Anyone who can open the lead may do it. */
export async function assignLead(id: string, toStaffId: string | null): Promise<ActionResult<{ name: string | null }>> {
  const staff = await getStaffFor("/leads");
  try {
    if (!(await canSeeLead(id))) return { success: false, error: NOT_ALLOWED };
    const db = createAdminClient();
    let name: string | null = null;
    if (toStaffId) {
      const { data: to } = await db.from("users").select("full_name, email, role, is_active").eq("id", toStaffId).maybeSingle();
      if (!to || to.is_active === false || !canOpen(to.role, "/leads")) {
        return { success: false, error: "That person can't hold a lead. Nothing was changed." };
      }
      name = to.full_name || to.email;
    }
    const { data, error } = await db.from("leads").update({ assigned_to: toStaffId }).eq("id", id).select("id");
    if (error || !data?.length) {
      if (error) console.error("Error giving a lead to someone:", error);
      return { success: false, error: "That didn't save. Try again." };
    }
    await db.from("activities").insert({
      activity_type: "lead_assigned",
      description: name ? `Lead given to ${name}` : "Lead left with nobody",
      lead_id: id,
      metadata: { to: toStaffId },
      performed_by: staff.id,
    });
    revalidatePath("/leads");
    revalidatePath(`/leads/${id}`);
    return { success: true, data: { name } };
  } catch (error) {
    console.error("Error in assignLead:", error);
    return { success: false, error: "That didn't save. Try again." };
  }
}

const FOLLOW_UP_OFF = "Follow-up dates aren't switched on yet. They need database file 056 to be run first.";

/** Set the day to get back to a lead by, or clear it (null). Anyone who can open the lead may do it. */
export async function setLeadFollowUp(id: string, day: string | null): Promise<ActionResult> {
  const staff = await getStaffFor("/leads");
  if (day !== null && (!/^\d{4}-\d{2}-\d{2}$/.test(day) || Number.isNaN(Date.parse(day)))) {
    return { success: false, error: "Pick a real date." };
  }
  try {
    if (!(await canSeeLead(id))) return { success: false, error: NOT_ALLOWED };
    const db = createAdminClient();
    const { data, error } = await db.from("leads").update({ follow_up_date: day }).eq("id", id).select("id");
    if (error) {
      // The column comes with database file 056. Until that is run, say so plainly.
      if (["42703", "PGRST204"].includes(error.code)) {
        return { success: false, error: `${FOLLOW_UP_OFF} Nothing was saved.` };
      }
      console.error("Error saving a lead's follow-up date:", error);
      return { success: false, error: "That didn't save. Try again." };
    }
    if (!data?.length) return { success: false, error: "That lead isn't there any more. Load the page again." };
    await db.from("activities").insert({
      activity_type: "lead_updated",
      description: day ? `Follow-up set for ${day}` : "Follow-up date cleared",
      lead_id: id,
      metadata: { updates: ["follow_up_date"], follow_up_date: day },
      performed_by: staff.id,
    });
    revalidatePath("/leads");
    revalidatePath(`/leads/${id}`);
    return { success: true };
  } catch (error) {
    console.error("Error in setLeadFollowUp:", error);
    return { success: false, error: "That didn't save. Try again." };
  }
}

/**
 * Add one note to a lead. The note is joined to the notes as they are in the database
 * right now, not as they were when the page was opened, so two people writing on the
 * same lead no longer wipe out each other's note.
 */
export async function addLeadNote(id: string, note: string): Promise<ActionResult> {
  const staff = await getStaffFor("/leads");
  const text = note.trim();
  if (!text) return { success: false, error: "The note is empty." };
  if (text.length > 4000) return { success: false, error: "That note is too long. Keep it under 4,000 letters." };
  try {
    if (!(await canSeeLead(id))) return { success: false, error: NOT_ALLOWED };
    const db = createAdminClient();
    const { data: now, error: readError } = await db.from("leads").select("notes").eq("id", id).maybeSingle();
    if (readError) {
      console.error("Error reading a lead's notes:", readError);
      return { success: false, error: "The note didn't save. It is still in the box. Try again." };
    }
    if (!now) return { success: false, error: "That lead isn't there any more. Load the page again." };
    const when = new Date().toLocaleString("en-US", { timeZone: "America/Los_Angeles", dateStyle: "medium", timeStyle: "short" });
    const who = staff.full_name || staff.email;
    const entry = `[${when} · ${who}]\n${text}`;
    const notes = now.notes ? `${now.notes}\n\n${entry}` : entry;
    const { data, error } = await db.from("leads").update({ notes }).eq("id", id).select("id");
    if (error || !data?.length) {
      if (error) console.error("Error saving a lead note:", error);
      return { success: false, error: "The note didn't save. It is still in the box. Try again." };
    }
    await db.from("activities").insert({
      activity_type: "lead_updated",
      description: "Note added",
      lead_id: id,
      metadata: { updates: ["notes"] },
      performed_by: staff.id,
    });
    revalidatePath(`/leads/${id}`);
    return { success: true };
  } catch (error) {
    console.error("Error in addLeadNote:", error);
    return { success: false, error: "The note didn't save. It is still in the box. Try again." };
  }
}

// ============================================================================
// EXPORT, AND CHANGING SEVERAL LEADS AT ONCE
// ============================================================================

/** Every lead that matches the filters (not only the page on screen), for the spreadsheet file. */
export async function exportLeads(filters: LeadFilters): Promise<ActionResult<{ leads: Lead[]; cutOff: boolean }>> {
  await getStaffFor("/leads");
  const MOST = 20000;
  const leads: Lead[] = [];
  for (let offset = 0; offset < MOST; offset += 1000) {
    const page = await getLeads({ ...filters, limit: 1000, offset });
    if (!page.success || !page.data) return { success: false, error: "The export didn't work. No file was made. Try again." };
    leads.push(...page.data.leads);
    if (page.data.leads.length < 1000) return { success: true, data: { leads, cutOff: false } };
  }
  return { success: true, data: { leads, cutOff: true } };
}

/** Set one status on the leads that were ticked. Each one is checked the same way as a single change. */
export async function setLeadsStatus(
  ids: string[],
  status: LeadStatus
): Promise<ActionResult<{ changed: number; missed: number }>> {
  await getStaffFor("/leads");
  if (!["new", "contacted", "qualified", "lost"].includes(status)) {
    return { success: false, error: "Pick New, Contacted, Qualified or Lost. A lead becomes Converted on its own page." };
  }
  const list = [...new Set(ids)].slice(0, 200);
  if (!list.length) return { success: false, error: "No leads were ticked." };
  let changed = 0;
  for (const id of list) {
    const result = await updateLeadStatus(id, status);
    if (result.success) changed++;
  }
  return { success: true, data: { changed, missed: list.length - changed } };
}

// ============================================================================
// DELETE LEAD
// ============================================================================

export async function deleteLead(id: string): Promise<ActionResult> {
  await getStaffFor("/leads");
  try {
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase
      .from("leads")
      .delete()
      .eq("id", id)
      .select("id");

    if (error) {
      console.error("Error deleting lead:", error);
      return { success: false, error: "That didn't delete. Try again." };
    }
    // The database lets only an admin delete a lead. A blocked delete removes nothing and gives no error.
    if (!data?.length) return { success: false, error: "Only an admin can delete a lead. It is still here." };

    revalidatePath("/leads");
    return { success: true };
  } catch (error) {
    console.error("Error in deleteLead:", error);
    return { success: false, error: "Failed to delete lead" };
  }
}

// ============================================================================
// CONVERT LEAD TO PARTICIPANT
// ============================================================================

export async function convertLeadToParticipant(
  leadId: string,
  additionalData?: {
    cohort_id?: string;
    goals?: string;
    barriers?: string;
  }
): Promise<ActionResult<{ participantId: string }>> {
  const staff = await getStaffFor("/leads");
  try {
    // The new participant opens on a page for case managers and admins, so they are the ones who convert.
    if (!canOpen(staff.role, "/program-management/participants")) return { success: false, error: "Making a lead a participant is for case managers and admins. Ask one of them." };
    if (!(await canSeeLead(leadId))) return { success: false, error: NOT_ALLOWED };
    const adminClient = createAdminClient();

    // Get the lead
    const { data: lead, error: leadError } = await adminClient
      .from("leads")
      .select("*")
      .eq("id", leadId)
      .single();

    if (leadError || !lead) {
      return { success: false, error: "Lead not found" };
    }

    if (lead.lead_type !== "program") {
      return { success: false, error: "Only program leads can be converted to participants" };
    }

    if (!lead.email) {
      return { success: false, error: "Add an email for them first, then convert." };
    }

    // Create participant
    const { data: participant, error: participantError } = await adminClient
      .from("participants")
      .insert({
        lead_id: leadId,
        first_name: lead.first_name,
        last_name: lead.last_name,
        email: lead.email,
        phone: lead.phone,
        program: lead.program_interest || "father_forward",
        status: "enrolled",
        cohort_id: additionalData?.cohort_id || null,
        goals: additionalData?.goals || null,
        barriers: additionalData?.barriers || null,
        how_did_you_hear: lead.source,
        enrolled_at: new Date().toISOString(),
        current_week: 1,
        progress_percentage: 0,
        state: "CA",
      })
      .select()
      .single();

    if (participantError) {
      console.error("Error creating participant:", participantError);
      return { success: false, error: participantError.message };
    }

    // Update lead status
    await adminClient
      .from("leads")
      .update({ status: "converted", converted_at: new Date().toISOString() })
      .eq("id", leadId);

    // Log activity
    await adminClient.from("activities").insert({
      activity_type: "lead_converted",
      description: `Lead converted to participant: ${lead.first_name} ${lead.last_name}`,
      lead_id: leadId,
      participant_id: participant.id,
      metadata: { program: lead.program_interest },
      performed_by: null,
    });

    revalidatePath("/leads");
    revalidatePath("/program-management/participants");
    return { success: true, data: { participantId: participant.id } };
  } catch (error) {
    console.error("Error in convertLeadToParticipant:", error);
    return { success: false, error: "Failed to convert lead to participant" };
  }
}

// ============================================================================
// CONVERT LEAD TO MSP CLIENT
// ============================================================================

export async function convertLeadToClient(
  leadId: string,
  additionalData?: {
    organization_type?: string;
    website?: string;
    service_package?: string;
    services?: string[];
    user_count?: number;
    monthly_value?: number;
  }
): Promise<ActionResult<{ clientId: string }>> {
  const staff = await getStaffFor("/leads");
  try {
    // The new client opens on a page for the sales team and admins, so they are the ones who convert.
    if (!canOpen(staff.role, "/clients")) return { success: false, error: "Making a lead an IT service client is for the sales team and admins. Ask one of them." };
    if (!(await canSeeLead(leadId))) return { success: false, error: NOT_ALLOWED };
    const adminClient = createAdminClient();

    // Get the lead
    const { data: lead, error: leadError } = await adminClient
      .from("leads")
      .select("*")
      .eq("id", leadId)
      .single();

    if (leadError || !lead) {
      return { success: false, error: "Lead not found" };
    }

    if (lead.lead_type !== "msp") {
      return { success: false, error: "Only MSP leads can be converted to clients" };
    }

    // Create MSP client
    const { data: client, error: clientError } = await adminClient
      .from("msp_clients")
      .insert({
        lead_id: leadId,
        organization_name: lead.organization || `${lead.first_name} ${lead.last_name}`,
        organization_type: additionalData?.organization_type || "nonprofit",
        website: additionalData?.website || null,
        primary_contact_name: `${lead.first_name} ${lead.last_name}`,
        primary_contact_email: lead.email,
        primary_contact_phone: lead.phone,
        primary_contact_title: lead.title,
        pipeline_stage: "discovery",
        service_package: additionalData?.service_package || null,
        services: additionalData?.services || lead.service_interests,
        user_count: additionalData?.user_count || null,
        monthly_value: additionalData?.monthly_value || lead.estimated_value,
        state: "CA",
        days_in_stage: 0,
        stage_entered_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (clientError) {
      console.error("Error creating client:", clientError);
      return { success: false, error: clientError.message };
    }

    // Update lead status
    await adminClient
      .from("leads")
      .update({ status: "converted", converted_at: new Date().toISOString() })
      .eq("id", leadId);

    // Log activity
    await adminClient.from("activities").insert({
      activity_type: "lead_converted",
      description: `Lead converted to MSP client: ${lead.organization || `${lead.first_name} ${lead.last_name}`}`,
      lead_id: leadId,
      client_id: client.id,
      metadata: { services: lead.service_interests },
      performed_by: null,
    });

    revalidatePath("/leads");
    revalidatePath("/clients");
    return { success: true, data: { clientId: client.id } };
  } catch (error) {
    console.error("Error in convertLeadToClient:", error);
    return { success: false, error: "Failed to convert lead to client" };
  }
}

// ============================================================================
// GET LEAD ACTIVITIES
// ============================================================================

export async function getLeadActivities(leadId: string): Promise<ActionResult<{ activities: unknown[] }>> {
  await getStaffFor("/leads");
  try {
    // Anyone who can open the lead can read its history. (The database's rule for the
    // activity log alone would show case managers an empty history.)
    if (!(await canSeeLead(leadId))) return { success: true, data: { activities: [] } };
    const { data, error } = await createAdminClient()
      .from("activities")
      .select("*")
      .eq("lead_id", leadId)
      .order("created_at", { ascending: false });

    if (error) {
      console.error("Error fetching lead activities:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data: { activities: data || [] } };
  } catch (error) {
    console.error("Error in getLeadActivities:", error);
    return { success: false, error: "Failed to fetch lead activities" };
  }
}

// ============================================================================
// GET LEAD STATS
// ============================================================================

export async function getLeadStats(): Promise<ActionResult<{
  total: number;
  new: number;
  contacted: number;
  qualified: number;
  converted: number;
  byType: Record<string, number>;
}>> {
  await getStaffFor("/leads");
  try {
    const supabase = await createServerSupabaseClient();

    const { data, error } = await supabase
      .from("leads")
      .select("status, lead_type");

    if (error) {
      console.error("Error fetching lead stats:", error);
      return { success: false, error: error.message };
    }

    const stats = {
      total: data?.length || 0,
      new: data?.filter((l) => l.status === "new").length || 0,
      contacted: data?.filter((l) => l.status === "contacted").length || 0,
      qualified: data?.filter((l) => l.status === "qualified").length || 0,
      converted: data?.filter((l) => l.status === "converted").length || 0,
      byType: {} as Record<string, number>,
    };

    data?.forEach((lead) => {
      stats.byType[lead.lead_type] = (stats.byType[lead.lead_type] || 0) + 1;
    });

    return { success: true, data: stats };
  } catch (error) {
    console.error("Error in getLeadStats:", error);
    return { success: false, error: "Failed to fetch lead stats" };
  }
}
