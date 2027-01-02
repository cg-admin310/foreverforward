"use server";

import { revalidatePath } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  Donation,
  ImpactMetric,
  AllocationType,
  DonorTier,
} from "@/types/database";
import { donorTier } from "@/lib/donor-tier";
import { getDonorStaff, loadDonors, loadGifts, loadStatementsSent, statementFor, type Donor } from "@/lib/donors";
import { donorKey, giftDate, giftYear, netCash, usd } from "@/lib/gifts";

// =============================================================================
// TYPES
// =============================================================================

interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: string;
}

interface DonationStats {
  totalThisMonth: number;
  totalThisYear: number;
  recurringDonors: number;
  pendingAcknowledgments: number;
  totalDonors: number;
  averageDonation: number;
}

interface DonorTierStats {
  founding: number;
  champion: number;
  supporter: number;
  friend: number;
  total: number;
}

interface DonorSummary {
  id: string;
  name: string;
  email: string;
  totalGiven: number;
  donationCount: number;
  lastDonation: string;
  type: "one_time" | "recurring";
  recurringAmount: number | null;
  acknowledged: boolean;
  tier?: DonorTier;
}

/** Where spent gifts went, added up by kind. */
export interface AllocationSummary {
  items: { type: AllocationType; amount: number; percent: number }[];
  period_start: string;
  period_end: string;
}

interface PendingDonorAction {
  type: "thank_you" | "impact_update" | "milestone" | "tier_upgrade" | "statement";
  /** Where the row opens, when that isn't the donor's own page. */
  href?: string;
  donorId?: string;
  donationId?: string;
  email: string;
  name: string;
  description: string;
  dueDate?: string;
}

/** Still giving: their plan is running, even if the last card was declined. */
const givesMonthly = (d: Donor) => Boolean(d.plan && ["active", "past_due", "trialing"].includes(d.plan.status));

// =============================================================================
// GET DONATION STATS
// =============================================================================

export async function getDonationStats(): Promise<ActionResult<DonationStats>> {
  await getDonorStaff();
  try {
    const donors = await loadDonors();
    const gifts = donors.flatMap((d) => d.gifts).filter((g) => netCash(g) > 0);
    const month = (iso: string) => new Date(iso).toLocaleDateString("en-CA", { timeZone: "America/Los_Angeles" }).slice(0, 7);
    const now = new Date().toISOString();
    const sum = (list: Donation[]) => Math.round(list.reduce((t, g) => t + netCash(g), 0) * 100) / 100;
    return {
      success: true,
      data: {
        totalThisMonth: sum(gifts.filter((g) => month(giftDate(g)) === month(now))),
        totalThisYear: sum(gifts.filter((g) => giftYear(giftDate(g)) === giftYear(now))),
        recurringDonors: donors.filter(givesMonthly).length,
        pendingAcknowledgments: donors.reduce((t, d) => t + d.receiptsOwed, 0),
        totalDonors: donors.filter((d) => d.giftCount > 0).length,
        averageDonation: gifts.length ? Math.round(sum(gifts) / gifts.length) : 0,
      },
    };
  } catch (error) {
    console.error("Error in getDonationStats:", error);
    return { success: false, error: "Failed to fetch donation stats" };
  }
}

// =============================================================================
// GET DONOR SUMMARY (Aggregated by email)
// =============================================================================

export async function getDonorSummaries(limit = 50): Promise<ActionResult<{ donors: DonorSummary[]; total: number }>> {
  await getDonorStaff();
  try {
    const donors = await loadDonors();
    return {
      success: true,
      data: {
        total: donors.length,
        donors: donors.slice(0, limit).map((d) => ({
          id: d.id,
          name: d.company || d.name,
          email: d.hasEmail ? d.email : "No email",
          totalGiven: d.lifetime,
          donationCount: d.giftCount,
          lastDonation: d.lastGift,
          type: givesMonthly(d) ? "recurring" : "one_time",
          recurringAmount: givesMonthly(d) ? d.plan!.amount : null,
          acknowledged: d.receiptsOwed === 0,
        })),
      },
    };
  } catch (error) {
    console.error("Error in getDonorSummaries:", error);
    return { success: false, error: "Failed to fetch donor summaries" };
  }
}

// =============================================================================
// GET RECENT DONATIONS
// =============================================================================

export async function getRecentDonations(limit = 10): Promise<ActionResult<Donation[]>> {
  await getDonorStaff();
  try {
    return { success: true, data: (await loadGifts()).slice(0, limit) };
  } catch (error) {
    console.error("Error in getRecentDonations:", error);
    return { success: false, error: "Failed to fetch recent donations" };
  }
}

// =============================================================================
// DONOR TIER STATISTICS
// =============================================================================

/** Counted from the donations, so it always agrees with the donor list. */
export async function getDonorTierStats(): Promise<ActionResult<DonorTierStats>> {
  try {
    // The public impact page reads this, so test gifts never count.
    const totals = new Map<string, number>();
    for (const g of await loadGifts({ test: false })) {
      if (g.payment_status !== "succeeded") continue;
      const key = donorKey(g.donor_email);
      totals.set(key, (totals.get(key) || 0) + netCash(g));
    }

    const stats: DonorTierStats = { founding: 0, champion: 0, supporter: 0, friend: 0, total: totals.size };
    for (const total of totals.values()) stats[donorTier(total)]++;

    return { success: true, data: stats };
  } catch (error) {
    console.error("Error in getDonorTierStats:", error);
    return { success: false, error: "Failed to fetch tier stats" };
  }
}

// =============================================================================
// IMPACT METRICS
// =============================================================================

/** Figures cleared for the public. A zero means nobody has counted it yet. */
export async function getImpactMetrics(): Promise<ActionResult<ImpactMetric[]>> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("impact_metrics")
      .select("*")
      .eq("is_public", true)
      .gt("current_value", 0)
      .order("display_order");

    if (error) {
      console.error("Error fetching impact metrics:", error);
      return { success: false, error: error.message };
    }

    return { success: true, data: data || [] };
  } catch (error) {
    console.error("Error in getImpactMetrics:", error);
    return { success: false, error: "Failed to fetch impact metrics" };
  }
}

// =============================================================================
// DONATION ALLOCATIONS
// =============================================================================

/** Adds up the shares of gifts already spent. Null until there are some. */
export async function getCurrentAllocation(): Promise<ActionResult<AllocationSummary | null>> {
  try {
    const supabase = createAdminClient();

    const { data, error } = await supabase
      .from("donation_allocations")
      .select("allocation_type, amount, allocated_at, created_at")
      .in("status", ["spent", "reported"])
      .gt("amount", 0);

    if (error) {
      console.error("Error fetching current allocation:", error);
      return { success: false, error: error.message };
    }
    if (!data?.length) return { success: true, data: null };

    const byType = new Map<AllocationType, number>();
    for (const row of data) {
      byType.set(row.allocation_type, (byType.get(row.allocation_type) || 0) + row.amount);
    }
    const total = [...byType.values()].reduce((sum, n) => sum + n, 0);
    const dates = data.map((row) => row.allocated_at || row.created_at).sort();

    return {
      success: true,
      data: {
        items: [...byType]
          .map(([type, amount]) => ({ type, amount, percent: Math.round((amount / total) * 100) }))
          .sort((a, b) => b.amount - a.amount),
        period_start: dates[0],
        period_end: dates[dates.length - 1],
      },
    };
  } catch (error) {
    console.error("Error in getCurrentAllocation:", error);
    return { success: false, error: "Failed to fetch current allocation" };
  }
}

// =============================================================================
// PENDING DONOR ACTIONS
// =============================================================================

export async function getPendingDonorActions(): Promise<ActionResult<PendingDonorAction[]>> {
  await getDonorStaff();
  try {
    const supabase = createAdminClient();
    const actions: PendingDonorAction[] = [];
    const donors = await loadDonors();

    // 1. Receipts that never went out
    for (const donor of donors) {
      for (const g of donor.gifts) {
        if (g.acknowledgment_sent || g.payment_status !== "succeeded") continue;
        actions.push({
          type: "thank_you",
          donationId: g.id,
          email: donor.email,
          name: donor.company || donor.name,
          description: donor.hasEmail ? `Receipt for ${usd(Number(g.amount))} not sent${g.receipt_error ? `: ${g.receipt_error}` : ""}` : "Print the receipt and mail it",
        });
      }
    }

    // 2. Impact updates due: from 30 days after the gift until someone marks it done.
    //    (It used to drop off the list by itself at day 40, done or not.) Six months back at most.
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const fortyDaysAgo = new Date();
    fortyDaysAgo.setDate(fortyDaysAgo.getDate() - 180);

    const { data: needsImpactUpdate, error: impactError } = await supabase
      .from("donations")
      .select("id, donor_first_name, donor_last_name, donor_email, amount, created_at")
      .eq("payment_status", "succeeded")
      .eq("acknowledgment_sent", true)
      .eq("impact_report_sent", false)
      .eq("test_mode", false)
      .gte("created_at", fortyDaysAgo.toISOString())
      .lte("created_at", thirtyDaysAgo.toISOString())
      .order("created_at", { ascending: true })
      .limit(50);

    if (impactError) console.error("Error fetching impact updates due:", impactError);

    for (const donation of needsImpactUpdate || []) {
      actions.push({
        type: "impact_update",
        donationId: donation.id,
        email: donation.donor_email,
        name: `${donation.donor_first_name} ${donation.donor_last_name}`,
        description: `Tell them what their ${usd(Number(donation.amount))} gift did. Then press Done.`,
        dueDate: new Date(new Date(donation.created_at).getTime() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }

    // 2a. Monthly donors whose card was declined. Stripe retries, but a call or a note saves the gift.
    for (const donor of donors) {
      if (donor.plan?.status !== "past_due") continue;
      actions.push({
        type: "tier_upgrade",
        donationId: donor.id,
        email: donor.email,
        name: donor.company || donor.name,
        description: `Monthly gift of ${usd(Number(donor.plan.amount))}: their card was declined. Reach out.`,
      });
    }

    // 2b. Last year's giving statements still to send. One row, opening the donor list for that year.
    const lastYear = giftYear(new Date().toISOString()) - 1;
    try {
      const sent = await loadStatementsSent(lastYear);
      const owed = donors.filter((d) => statementFor(d, lastYear) && !sent.has(d.email)).length;
      if (owed > 0) {
        actions.push({
          type: "statement",
          href: `/donations/donors?year=${lastYear}`,
          email: "",
          name: `${lastYear} giving statements`,
          description: `${owed} ${owed === 1 ? "donor still needs" : "donors still need"} a ${lastYear} statement for their taxes`,
        });
      }
    } catch (e) {
      console.error("Error checking year-end statements:", e);
    }

    // 3. Monthly donor milestones (6 months, 1 year, 2 years...)
    const MONTH = 30 * 24 * 60 * 60 * 1000;
    for (const donor of donors) {
      if (!givesMonthly(donor)) continue;
      const months = Math.floor((Date.now() - new Date(donor.plan!.since).getTime()) / MONTH);
      if (![6, 12, 24, 36, 48, 60].includes(months)) continue;
      actions.push({
        type: "milestone",
        donationId: donor.id,
        email: donor.email,
        name: donor.name,
        description: `Celebrate ${months === 12 ? "1 year" : months >= 24 ? `${months / 12} years` : `${months} months`} of monthly gifts`,
      });
    }

    return { success: true, data: actions };
  } catch (error) {
    console.error("Error in getPendingDonorActions:", error);
    return { success: false, error: "Failed to fetch pending actions" };
  }
}

/** Staff told the donor what their gift did. Takes the 30-day task off the list. */
export async function markImpactUpdateSent(donationId: string): Promise<ActionResult> {
  await getDonorStaff();
  if (!/^[0-9a-f-]{36}$/i.test(donationId)) return { success: false, error: "That gift wasn't found." };
  const { data, error } = await createAdminClient()
    .from("donations")
    .update({ impact_report_sent: true, impact_report_sent_at: new Date().toISOString() })
    .eq("id", donationId)
    .select("id");
  if (error) {
    console.error("Marking an impact update sent:", error);
    return { success: false, error: "That didn't save. Try again." };
  }
  if (!data?.length) return { success: false, error: "That gift wasn't found." };
  revalidatePath("/donations", "layout");
  return { success: true };
}
