export const dynamic = "force-dynamic";

import {
  getDonationStats,
  getDonorSummaries,
  getRecentDonations,
  getDonorTierStats,
  getImpactMetrics,
  getCurrentAllocation,
  getPendingDonorActions,
} from "@/lib/actions/donations";
import { getDonorStaff, testMode } from "@/lib/donors";
import { DonationsClient } from "./donations-client";

export default async function DonationsPage() {
  await getDonorStaff();
  // Fetch all data in parallel
  const [
    statsResult,
    donorsResult,
    recentResult,
    tierStatsResult,
    impactResult,
    allocationResult,
    actionsResult,
  ] = await Promise.all([
    getDonationStats(),
    getDonorSummaries(50),
    getRecentDonations(10),
    getDonorTierStats(),
    getImpactMetrics(),
    getCurrentAllocation(),
    getPendingDonorActions(),
  ]);

  const stats = statsResult.data || {
    totalThisMonth: 0,
    totalThisYear: 0,
    recurringDonors: 0,
    pendingAcknowledgments: 0,
    totalDonors: 0,
    averageDonation: 0,
  };

  const donors = donorsResult.data?.donors || [];
  const recentDonations = recentResult.data || [];
  const tierStats = tierStatsResult.data || {
    founding: 0,
    champion: 0,
    supporter: 0,
    friend: 0,
    total: 0,
  };
  const impactMetrics = impactResult.data || [];
  const allocation = allocationResult.data || null;
  const pendingActions = actionsResult.data || [];

  const failed = [
    !statsResult.success && "the numbers at the top",
    !donorsResult.success && "the donors",
    !recentResult.success && "the recent gifts",
    !tierStatsResult.success && "the giving levels",
    !impactResult.success && "the impact numbers",
    !allocationResult.success && "how gifts are split",
    !actionsResult.success && "the things to do for donors",
  ].filter((x): x is string => !!x);

  return (
    <>
      {failed.length > 0 && (
        <p role="alert" className="mb-6 rounded-xl border border-[#B42318]/30 bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318]">
          Some of this page didn&apos;t load: {failed.join(", ")}. Refresh to try again. Don&apos;t read those parts as empty or as $0.
        </p>
      )}
    <DonationsClient
      stats={stats}
      donors={donors}
      recentDonations={recentDonations}
      tierStats={tierStats}
      impactMetrics={impactMetrics}
      allocation={allocation}
      pendingActions={pendingActions}
      testing={testMode()}
    />
    </>
  );
}
