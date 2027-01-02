export const dynamic = "force-dynamic";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getParticipants, getParticipantStats, getCohortDates, getCaseHolders } from "@/lib/actions/participants";
import { LoadFailed } from "@/components/admin/record-page";
import { ParticipantsTable } from "./participants-table";
import type { ParticipantStatus, ProgramType } from "@/types/database";

export default async function ParticipantsPage({
  searchParams,
}: {
  searchParams: Promise<{
    program?: string;
    status?: string;
    search?: string;
    page?: string;
  }>;
}) {
  const params = await searchParams;
  const page = parseInt(params.page || "1");
  const limit = 20;
  const offset = (page - 1) * limit;

  // Fetch participants and stats in parallel
  const [participantsResult, statsResult] = await Promise.all([
    getParticipants({
      program: params.program as ProgramType | undefined,
      status: params.status as ParticipantStatus | undefined,
      search: params.search,
      limit,
      offset,
    }),
    getParticipantStats(),
  ]);

  const participants = participantsResult.data?.participants || [];
  const [cohortDates, caseHolders] = await Promise.all([getCohortDates(participants.map((p) => p.cohort_id)), getCaseHolders(participants)]);
  const total = participantsResult.data?.total || 0;
  const stats = statsResult.data;

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Link
              href="/program-management"
              className="text-sm text-[var(--ff-subtle)] hover:text-[var(--ff-accent)]"
            >
              Programs
            </Link>
            <span className="text-[var(--ff-subtle)]">/</span>
            <span className="text-sm text-[#0F1E45]">Participants</span>
          </div>
          <h1 className="text-2xl font-bold text-[#0F1E45]">Participants</h1>
          <p className="text-[var(--ff-muted)]">Manage program participants and track progress</p>
        </div>
        <Button asChild>
          <Link href="/leads/new?type=program">Add Participant</Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Total", value: stats ? stats.total : "Didn't load", color: "text-[#0F1E45]" },
          {
            label: "Active",
            value: stats ? stats.byStatus?.active || 0 : "Didn't load",
            color: "text-green-600",
          },
          {
            label: "Enrolled",
            value: stats ? stats.byStatus?.enrolled || 0 : "Didn't load",
            color: "text-blue-600",
          },
          {
            label: "Completed",
            value: stats ? stats.completed : "Didn't load",
            color: "text-[var(--ff-secondary)]",
          },
          {
            label: "Applicants",
            value: stats ? stats.byStatus?.applicant || 0 : "Didn't load",
            color: "text-[var(--ff-accent)]",
          },
        ].map((stat) => (
          <div key={stat.label} className="bg-white ff-light rounded-xl p-4 border border-[#CBD2E3]">
            <p className="text-sm text-[var(--ff-subtle)]">{stat.label}</p>
            <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {!participantsResult.success && <LoadFailed what="The participants" />}

      {/* Participants Table (Client Component for interactivity) */}
      {participantsResult.success && <ParticipantsTable
        cohortDates={cohortDates}
        caseHolders={caseHolders}
        initialParticipants={participants}
        total={total}
        currentPage={page}
        totalPages={totalPages}
        currentProgram={params.program}
        currentStatus={params.status}
        currentSearch={params.search}
      />}
    </div>
  );
}
