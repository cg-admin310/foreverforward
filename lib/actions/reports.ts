"use server";

import { getStaffFor } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { ProgramType } from "@/types/database";
import { netCash } from "@/lib/gifts";
import { reportsFor, type ReportId } from "@/lib/staff/reports";

/** Each report is for the roles that own that part of the work. The database would hand anyone else zeros, which read as real. */
async function mayRead(report: ReportId): Promise<boolean> {
  const staff = await getStaffFor("/reports");
  return reportsFor(staff.role).includes(report);
}
const NOT_YOURS = { success: false, error: "That report isn't one your role can open." };

/** "2027-01" for a moment, by the Los Angeles calendar. */
const laMonth = (when: string | Date) => new Date(when).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit" });
/** The last six months, oldest first, as a key to sort rows into and a short name to show. Whole months, last day included. */
function lastSixMonths(): { key: string; name: string }[] {
  const [y, m] = laMonth(new Date()).split("-").map(Number);
  return [5, 4, 3, 2, 1, 0].map((back) => {
    const d = new Date(Date.UTC(y, m - 1 - back, 15));
    return { key: d.toISOString().slice(0, 7), name: d.toLocaleDateString("en-US", { month: "short", timeZone: "UTC" }) };
  });
}

// =============================================================================
// TYPES
// =============================================================================

interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface ProgramEnrollment {
  program: ProgramType;
  programName: string;
  enrolled: number;
  completed: number;
  active: number;
  rate: number;
}

export interface ProgramOutcomesReport {
  enrollmentByProgram: ProgramEnrollment[];
  totalEnrolled: number;
  totalCompleted: number;
  totalActive: number;
}

export interface FinancialSummaryReport {
  revenue: {
    msp: number;
    donations: number;
    events: number;
    total: number;
  };
  monthlyTrend: { month: string; amount: number }[];
  outstanding: number;
  donationCount: number;
  recurringDonors: number;
}

export interface MspServiceReport {
  activeClients: number;
  mrr: number;
  avgRevenuePerClient: number;
  clientsByRevenue: { name: string; revenue: number }[];
  pipelineValue: number;
  leadsInPipeline: number;
}

export interface DonationSummaryReport {
  totalDonations: number;
  totalAmount: number;
  recurringDonors: number;
  oneTimeDonors: number;
  avgDonation: number;
  donationsByMonth: { month: string; amount: number; count: number }[];
  topDonors: { name: string; total: number; count: number }[];
}

export interface EventAttendanceReport {
  totalEvents: number;
  /** Paid sign-ups (tickets). */
  totalAttendees: number;
  /** People marked as checked in at the door. */
  totalCheckedIn: number;
  totalRevenue: number;
  avgAttendance: number;
  eventStats: { name: string; attendees: number; checkedIn: number; revenue: number; date: string }[];
}

// =============================================================================
// PROGRAM OUTCOMES REPORT
// =============================================================================

const PROGRAM_NAMES: Record<ProgramType, string> = {
  father_forward: "Father Forward",
  tech_ready_youth: "Tech-Ready Youth",
  making_moments: "Making Moments",
  from_script_to_screen: "From Script to Screen",
  stories_from_my_future: "Stories from My Future",
  lula: "LULA",
};

export async function getProgramOutcomesReport(
  dateRange?: { start: string; end: string }
): Promise<ActionResult<ProgramOutcomesReport>> {
  if (!(await mayRead("program_outcomes"))) return NOT_YOURS;
  try {
    const supabase = await createServerSupabaseClient();

    // Get participant counts by program and status
    let query = supabase
      .from("participants")
      .select("program, status");

    if (dateRange?.start && dateRange?.end) {
      query = query
        .gte("created_at", dateRange.start)
        .lte("created_at", dateRange.end);
    }

    const { data: participants, error } = await query;

    if (error) {
      console.error("Error fetching program outcomes:", error);
      return { success: false, error: error.message };
    }

    // Group by program
    const programStats: Record<ProgramType, { enrolled: number; completed: number; active: number }> = {
      father_forward: { enrolled: 0, completed: 0, active: 0 },
      tech_ready_youth: { enrolled: 0, completed: 0, active: 0 },
      making_moments: { enrolled: 0, completed: 0, active: 0 },
      from_script_to_screen: { enrolled: 0, completed: 0, active: 0 },
      stories_from_my_future: { enrolled: 0, completed: 0, active: 0 },
      lula: { enrolled: 0, completed: 0, active: 0 },
    };

    let totalEnrolled = 0;
    let totalCompleted = 0;
    let totalActive = 0;

    for (const p of participants || []) {
      const program = p.program as ProgramType;
      if (programStats[program]) {
        programStats[program].enrolled++;
        totalEnrolled++;

        if (p.status === "completed" || p.status === "graduated") {
          programStats[program].completed++;
          totalCompleted++;
        }

        if (p.status === "active" || p.status === "enrolled") {
          programStats[program].active++;
          totalActive++;
        }
      }
    }

    const enrollmentByProgram: ProgramEnrollment[] = Object.entries(programStats)
      .filter(([, stats]) => stats.enrolled > 0)
      .map(([program, stats]) => ({
        program: program as ProgramType,
        programName: PROGRAM_NAMES[program as ProgramType],
        enrolled: stats.enrolled,
        completed: stats.completed,
        active: stats.active,
        rate: stats.enrolled > 0 ? Math.round((stats.completed / stats.enrolled) * 100) : 0,
      }))
      .sort((a, b) => b.enrolled - a.enrolled);

    // Certification results are not in this report: nothing records them yet, and the
    // numbers that used to show here were guesses worked out from the completion counts.

    return {
      success: true,
      data: {
        enrollmentByProgram,
        totalEnrolled,
        totalCompleted,
        totalActive,
      },
    };
  } catch (error) {
    console.error("Error in getProgramOutcomesReport:", error);
    return { success: false, error: "Failed to fetch program outcomes report" };
  }
}

// =============================================================================
// FINANCIAL SUMMARY REPORT
// =============================================================================

export async function getFinancialSummaryReport(
  dateRange?: { start: string; end: string }
): Promise<ActionResult<FinancialSummaryReport>> {
  if (!(await mayRead("financial_summary"))) return NOT_YOURS;
  try {
    const supabase = await createServerSupabaseClient();

    // Get donations
    let donationsQuery = supabase
      .from("donations")
      .select("amount, frequency, donor_email, created_at, refunded_amount, in_kind_description")
      .eq("payment_status", "succeeded")
      .eq("test_mode", false);

    if (dateRange?.start && dateRange?.end) {
      donationsQuery = donationsQuery
        .gte("created_at", dateRange.start)
        .lte("created_at", dateRange.end);
    }

    const { data: paidGifts, error: donationsError } = await donationsQuery;
    const donations = (paidGifts || []).map((d) => ({ ...d, amount: netCash(d) }));

    if (donationsError) {
      console.error("Error fetching donations:", donationsError);
      return { success: false, error: "The gift records didn't load." };
    }

    // Get invoices for MSP revenue
    let invoicesQuery = supabase
      .from("invoices")
      .select("amount, status, created_at, paid_at");

    if (dateRange?.start && dateRange?.end) {
      invoicesQuery = invoicesQuery
        .gte("created_at", dateRange.start)
        .lte("created_at", dateRange.end);
    }

    const { data: invoices, error: invoicesError } = await invoicesQuery;

    if (invoicesError) {
      console.error("Error fetching invoices:", invoicesError);
      return { success: false, error: "The invoice records didn't load." };
    }

    // Get event ticket sales
    let ticketsQuery = supabase
      .from("event_attendees")
      .select("total_paid, created_at")
      .eq("payment_status", "paid");

    if (dateRange?.start && dateRange?.end) {
      ticketsQuery = ticketsQuery
        .gte("created_at", dateRange.start)
        .lte("created_at", dateRange.end);
    }

    const { data: tickets, error: ticketsError } = await ticketsQuery;

    if (ticketsError) {
      console.error("Error fetching tickets:", ticketsError);
      return { success: false, error: "The event ticket records didn't load." };
    }

    // Calculate totals
    const donationTotal = (donations || []).reduce((sum, d) => sum + d.amount, 0);
    const mspTotal = (invoices || [])
      .filter((i) => i.status === "paid")
      .reduce((sum, i) => sum + (i.amount || 0), 0);
    const eventTotal = (tickets || []).reduce((sum, t) => sum + (t.total_paid || 0), 0);
    const outstanding = (invoices || [])
      .filter((i) => i.status === "open") // sent and not paid; a draft has not been asked for yet
      .reduce((sum, i) => sum + (i.amount || 0), 0);

    // Donation metrics
    const recurringDonors = new Set(
      (donations || [])
        .filter((d) => d.frequency === "monthly")
        .map((d) => d.donor_email)
    ).size;

    // Monthly trend (last 6 months): gifts by the day they came in, invoices by the day they were paid
    const monthlyTrend = lastSixMonths().map(({ key, name }) => ({
      month: name,
      amount:
        (donations || []).filter((d) => laMonth(d.created_at) === key).reduce((sum, d) => sum + (d.amount || 0), 0) +
        (invoices || []).filter((i) => i.paid_at && laMonth(i.paid_at) === key).reduce((sum, i) => sum + (i.amount || 0), 0),
    }));

    return {
      success: true,
      data: {
        revenue: {
          msp: mspTotal,
          donations: donationTotal,
          events: eventTotal,
          total: mspTotal + donationTotal + eventTotal,
        },
        monthlyTrend,
        outstanding,
        donationCount: (donations || []).length,
        recurringDonors,
      },
    };
  } catch (error) {
    console.error("Error in getFinancialSummaryReport:", error);
    return { success: false, error: "Failed to fetch financial summary" };
  }
}

// =============================================================================
// MSP SERVICE REPORT
// =============================================================================

export async function getMspServiceReport(): Promise<ActionResult<MspServiceReport>> {
  if (!(await mayRead("msp_service"))) return NOT_YOURS;
  try {
    const supabase = await createServerSupabaseClient();

    // Get active MSP clients
    const { data: clients, error: clientsError } = await supabase
      .from("msp_clients")
      .select("id, organization_name, monthly_value, pipeline_stage")
      .in("pipeline_stage", ["active", "onboarding"]);

    if (clientsError) {
      console.error("Error fetching MSP clients:", clientsError);
      return { success: false, error: clientsError.message };
    }

    // Get pipeline leads
    const { data: leads, error: leadsError } = await supabase
      .from("leads")
      .select("id, estimated_value")
      .eq("lead_type", "msp")
      .in("status", ["new", "contacted", "qualified"]);

    if (leadsError) {
      console.error("Error fetching leads:", leadsError);
      return { success: false, error: "The leads didn't load." };
    }

    const activeClients = (clients || []).filter((c) => c.pipeline_stage === "active").length;
    const mrr = (clients || []).reduce((sum, c) => sum + (c.monthly_value || 0), 0);
    const avgRevenuePerClient = activeClients > 0 ? Math.round(mrr / activeClients) : 0;

    // Top clients by revenue
    const clientsByRevenue = (clients || [])
      .filter((c) => c.monthly_value && c.monthly_value > 0)
      .sort((a, b) => (b.monthly_value || 0) - (a.monthly_value || 0))
      .slice(0, 5)
      .map((c) => ({
        name: c.organization_name,
        revenue: c.monthly_value || 0,
      }));

    // Pipeline value
    const pipelineValue = (leads || []).reduce((sum, l) => sum + (l.estimated_value || 0), 0);

    return {
      success: true,
      data: {
        activeClients,
        mrr,
        avgRevenuePerClient,
        clientsByRevenue,
        pipelineValue,
        leadsInPipeline: (leads || []).length,
      },
    };
  } catch (error) {
    console.error("Error in getMspServiceReport:", error);
    return { success: false, error: "Failed to fetch MSP service report" };
  }
}

// =============================================================================
// DONATION SUMMARY REPORT
// =============================================================================

export async function getDonationSummaryReport(
  dateRange?: { start: string; end: string }
): Promise<ActionResult<DonationSummaryReport>> {
  if (!(await mayRead("donation_summary"))) return NOT_YOURS;
  try {
    const supabase = await createServerSupabaseClient();

    let query = supabase
      .from("donations")
      .select("*")
      .eq("payment_status", "succeeded")
      .eq("test_mode", false)
      .order("created_at", { ascending: false });

    if (dateRange?.start && dateRange?.end) {
      query = query
        .gte("created_at", dateRange.start)
        .lte("created_at", dateRange.end);
    }

    const { data: paidGifts, error } = await query;
    const donations = (paidGifts || []).map((d) => ({ ...d, amount: netCash(d) }));

    if (error) {
      console.error("Error fetching donations:", error);
      return { success: false, error: error.message };
    }

    const totalAmount = (donations || []).reduce((sum, d) => sum + (d.amount || 0), 0);
    const recurringDonations = (donations || []).filter((d) => d.frequency === "monthly");
    const oneTimeDonations = (donations || []).filter((d) => d.frequency === "one_time");

    // Get unique donors
    const donorEmails = new Set((donations || []).map((d) => d.donor_email));
    const recurringEmails = new Set(recurringDonations.map((d) => d.donor_email));

    // Monthly breakdown (last 6 months)
    const donationsByMonth = lastSixMonths().map(({ key, name }) => {
      const inMonth = (donations || []).filter((d) => laMonth(d.created_at) === key);
      return { month: name, amount: inMonth.reduce((sum, d) => sum + (d.amount || 0), 0), count: inMonth.length };
    });

    // Top donors
    const donorTotals = new Map<string, { name: string; total: number; count: number }>();
    for (const d of donations || []) {
      const name = `${d.donor_first_name} ${d.donor_last_name}`;
      const existing = donorTotals.get(d.donor_email) || { name, total: 0, count: 0 };
      existing.total += d.amount || 0;
      existing.count++;
      donorTotals.set(d.donor_email, existing);
    }

    const topDonors = Array.from(donorTotals.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, 5);

    return {
      success: true,
      data: {
        totalDonations: (donations || []).length,
        totalAmount,
        recurringDonors: recurringEmails.size,
        oneTimeDonors: donorEmails.size - recurringEmails.size,
        avgDonation: (donations || []).length > 0 ? Math.round(totalAmount / (donations || []).length) : 0,
        donationsByMonth,
        topDonors,
      },
    };
  } catch (error) {
    console.error("Error in getDonationSummaryReport:", error);
    return { success: false, error: "Failed to fetch donation summary" };
  }
}

// =============================================================================
// EVENT ATTENDANCE REPORT
// =============================================================================

export async function getEventAttendanceReport(
  dateRange?: { start: string; end: string }
): Promise<ActionResult<EventAttendanceReport>> {
  if (!(await mayRead("event_attendance"))) return NOT_YOURS;
  try {
    const supabase = await createServerSupabaseClient();

    // Get events with attendee counts
    let query = supabase
      .from("events")
      .select(`
        id,
        title,
        start_datetime,
        ticket_price,
        event_attendees (
          id,
          total_paid,
          payment_status,
          ticket_quantity,
          checked_in
        )
      `)
      .order("start_datetime", { ascending: false });

    if (dateRange?.start && dateRange?.end) {
      query = query
        .gte("start_datetime", dateRange.start)
        .lte("start_datetime", dateRange.end);
    }

    const { data: events, error } = await query;

    if (error) {
      console.error("Error fetching events:", error);
      return { success: false, error: error.message };
    }

    const eventStats = (events || []).map((event) => {
      const everyone = (event.event_attendees as { id: string; total_paid: number | null; payment_status: string | null; ticket_quantity: number | null; checked_in: boolean | null }[]) || [];
      const attendees = everyone.filter((a) => a.payment_status === "paid");
      const revenue = attendees.reduce((sum, a) => sum + (a.total_paid || 0), 0);

      return {
        name: event.title,
        attendees: attendees.reduce((sum, a) => sum + (a.ticket_quantity || 1), 0),
        checkedIn: everyone.filter((a) => a.checked_in && a.payment_status !== "refunded").length,
        revenue,
        date: event.start_datetime,
      };
    });

    const totalAttendees = eventStats.reduce((sum, e) => sum + e.attendees, 0);
    const totalRevenue = eventStats.reduce((sum, e) => sum + e.revenue, 0);
    const totalCheckedIn = eventStats.reduce((sum, e) => sum + e.checkedIn, 0);

    return {
      success: true,
      data: {
        totalEvents: eventStats.length,
        totalAttendees,
        totalCheckedIn,
        totalRevenue,
        avgAttendance: eventStats.length > 0 ? Math.round(totalAttendees / eventStats.length) : 0,
        eventStats: eventStats.slice(0, 10),
      },
    };
  } catch (error) {
    console.error("Error in getEventAttendanceReport:", error);
    return { success: false, error: "Failed to fetch event attendance report" };
  }
}
