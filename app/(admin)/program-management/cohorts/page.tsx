import { getCohorts, getCohortStats } from "@/lib/actions/cohorts";
import { LoadFailed } from "@/components/admin/record-page";
import { CohortsClient } from "./cohorts-client";

export const metadata = {
  title: "Cohorts | Forever Forward",
  description: "Manage program cohorts and track participant progress",
};

export default async function CohortsPage({
  searchParams,
}: {
  searchParams: Promise<{ new?: string }>;
}) {
  const startNew = (await searchParams).new === "1";
  // Fetch cohorts and stats in parallel
  const [cohortsResult, statsResult] = await Promise.all([
    getCohorts({ status: "all" }),
    getCohortStats(),
  ]);

  const cohorts = cohortsResult.success ? cohortsResult.data || [] : [];
  const stats = statsResult.success
    ? statsResult.data!
    : {
        activeCohorts: 0,
        upcomingCohorts: 0,
        completedCohorts: 0,
        totalEnrolled: 0,
      };

  return (
    <div className="space-y-6">
      {!cohortsResult.success && <LoadFailed what="The cohorts" />}
      {cohortsResult.success && !statsResult.success && <LoadFailed what="The numbers at the top" />}
      <CohortsClient cohorts={cohorts} stats={stats} startNew={startNew} />
    </div>
  );
}
