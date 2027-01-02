"use server";

import { getStaffUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { canOpen } from "@/lib/staff/areas";
import type { ActionResult } from "./leads";

// ============================================================================
// DASHBOARD METRICS
// ============================================================================

/** A number that could not be read is null, so the page can say so. It is never shown as 0. */
export interface DashboardMetrics {
  newLeads: number | null;
  activeParticipants: number | null;
  mspClients: number | null;
  /** What active IT service clients are signed up to pay each month. Not money received. */
  monthlyContracts: number | null;
}

/** Midnight on the 1st of this month in Los Angeles, where the work happens. */
function monthStartLA(): string {
  const [y, m] = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles" }).format(new Date()).split("-");
  for (const offset of ["-08:00", "-07:00"]) {
    const at = new Date(`${y}-${m}-01T00:00:00${offset}`);
    if (new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "numeric", hourCycle: "h23" }).format(at) === "0") return at.toISOString();
  }
  return new Date(`${y}-${m}-01T00:00:00-08:00`).toISOString();
}

export async function getDashboardMetrics(): Promise<ActionResult<DashboardMetrics>> {
  const staff = await getStaffUser();
  const db = createAdminClient();
  // Each number belongs to an area. A role that can't open the area doesn't get the figure.
  const can = (area: string) => canOpen(staff.role, area);
  const count = async (area: string, table: string, where: (q: ReturnType<typeof head>) => PromiseLike<{ count: number | null; error: { message: string } | null }>): Promise<number | null> => {
    if (!can(area)) return null;
    try {
      const { count: n, error } = await where(head(table));
      if (error) console.error(`getDashboardMetrics: ${table}:`, error.message);
      return error ? null : n ?? 0;
    } catch (e) {
      console.error(`getDashboardMetrics: ${table}:`, e);
      return null;
    }
  };
  const head = (table: string) => db.from(table).select("*", { count: "exact", head: true });
  const contracts = async (): Promise<number | null> => {
    if (!can("/billing")) return null;
    try {
      const { data, error } = await db.from("msp_clients").select("monthly_value").eq("pipeline_stage", "active");
      if (error) console.error("getDashboardMetrics: contracts:", error.message);
      return error ? null : (data ?? []).reduce((sum, c) => sum + (Number(c.monthly_value) || 0), 0);
    } catch (e) {
      console.error("getDashboardMetrics: contracts:", e);
      return null;
    }
  };
  const [newLeads, activeParticipants, mspClients, monthlyContracts] = await Promise.all([
    count("/leads", "leads", (q) => q.gte("created_at", monthStartLA())),
    count("/program-management", "participants", (q) => q.in("status", ["enrolled", "active"])),
    count("/clients", "msp_clients", (q) => q.neq("pipeline_stage", "churned")),
    contracts(),
  ]);
  return { success: true, data: { newLeads, activeParticipants, mspClients, monthlyContracts } };
}

// ============================================================================
// RECENT ACTIVITY
// ============================================================================

export interface Activity {
  id: string;
  activity_type: string;
  description: string;
  created_at: string;
  lead_id?: string;
  participant_id?: string;
  client_id?: string;
  metadata?: Record<string, unknown>;
}

export async function getRecentActivity(limit = 10): Promise<ActionResult<Activity[]>> {
  const staff = await getStaffUser();
  // The log covers every area (payments, leads, cases), so it is for admins.
  if (staff.role !== "super_admin") return { success: true, data: [] };
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("activities")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(limit);

    if (error) {
      console.error("getRecentActivity: query error:", error.message);
      return { success: false, error: "The activity log didn't load." };
    }

    return { success: true, data: data || [] };
  } catch (error) {
    console.error("getRecentActivity: exception:", error);
    return { success: false, error: "The activity log didn't load." };
  }
}

// ============================================================================
// UPCOMING EVENTS
// ============================================================================

export interface UpcomingEvent {
  id: string;
  title: string;
  start_datetime: string;
  tickets_sold: number;
  capacity: number;
  event_type: string;
}

export async function getUpcomingEvents(limit = 5): Promise<ActionResult<UpcomingEvent[]>> {
  const staff = await getStaffUser();
  if (!canOpen(staff.role, "/events-admin")) return { success: true, data: [] };
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("events")
      .select("id, title, start_datetime, tickets_sold, capacity, event_type")
      .gte("start_datetime", new Date().toISOString())
      .eq("is_cancelled", false)
      .order("start_datetime", { ascending: true })
      .limit(limit);

    if (error) {
      console.error("getUpcomingEvents: query error:", error.message);
      return { success: false, error: "The events didn't load." };
    }

    return { success: true, data: data || [] };
  } catch (error) {
    console.error("getUpcomingEvents: exception:", error);
    return { success: false, error: "The events didn't load." };
  }
}

// ============================================================================
// TRAVIS ALERTS (Participants needing attention)
// ============================================================================

export interface TravisAlert {
  id: string;
  participant_name: string;
  issue: string;
  severity: "low" | "medium" | "high";
  created_at: string;
  participant_id: string;
}

export async function getTravisAlerts(): Promise<ActionResult<TravisAlert[]>> {
  const staff = await getStaffUser();
  if (!canOpen(staff.role, "/travis")) return { success: true, data: [] };
  try {
    const supabase = createAdminClient();
    const alerts: TravisAlert[] = [];

    // Query 1: Participants with Travis escalation flags (high severity)
    try {
      const { data, error } = await supabase
        .from("participants")
        .select("id, first_name, last_name, travis_escalation_flags, updated_at")
        .in("status", ["enrolled", "active"])
        .not("travis_escalation_flags", "is", null);

      if (!error && data) {
        data.forEach((p) => {
          const flags = p.travis_escalation_flags as string[] | null;
          if (flags && flags.length > 0) {
            alerts.push({
              id: `escalation-${p.id}`,
              participant_name: `${p.first_name} ${p.last_name}`,
              issue: flags[0] || "Escalation flagged",
              severity: "high",
              created_at: p.updated_at,
              participant_id: p.id,
            });
          }
        });
      } else if (error) {
        console.error("getTravisAlerts: escalation query error:", error.message);
      }
    } catch (e) {
      console.error("getTravisAlerts: escalation query exception:", e);
    }

    // Query 2: Stuck participants (enrolled 14+ days with 0% progress)
    try {
      const twoWeeksAgo = new Date();
      twoWeeksAgo.setDate(twoWeeksAgo.getDate() - 14);

      const { data, error } = await supabase
        .from("participants")
        .select("id, first_name, last_name, created_at")
        .in("status", ["enrolled", "active"])
        .eq("progress_percentage", 0)
        .lt("created_at", twoWeeksAgo.toISOString());

      if (!error && data) {
        data.forEach((p) => {
          alerts.push({
            id: `stuck-${p.id}`,
            participant_name: `${p.first_name} ${p.last_name}`,
            issue: "No progress in 14+ days",
            severity: "medium",
            created_at: p.created_at,
            participant_id: p.id,
          });
        });
      } else if (error) {
        console.error("getTravisAlerts: stuck query error:", error.message);
      }
    } catch (e) {
      console.error("getTravisAlerts: stuck query exception:", e);
    }

    // Return up to 5 alerts, high severity first
    const sortedAlerts = alerts
      .sort((a, b) => (a.severity === "high" ? -1 : 1))
      .slice(0, 5);

    return { success: true, data: sortedAlerts };
  } catch (error) {
    console.error("getTravisAlerts: top-level exception:", error);
    return { success: true, data: [] };
  }
}
