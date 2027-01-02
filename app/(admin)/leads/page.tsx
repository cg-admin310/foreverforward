export const dynamic = "force-dynamic";

import Link from "next/link";
import {
  Plus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getLeads, getLeadStats, listLeadOwners } from "@/lib/actions/leads";
import { LoadFailed } from "@/components/admin/record-page";
import { LeadsTable } from "./leads-table";
import type { LeadType, LeadStatus } from "@/types/database";

export default async function LeadsPage({
  searchParams,
}: {
  searchParams: Promise<{
    type?: string;
    status?: string;
    search?: string;
    page?: string;
    assessment?: string;
    readiness?: string;
    barriers?: string;
    owner?: string;
    due?: string;
  }>;
}) {
  const params = await searchParams;
  const page = parseInt(params.page || "1");
  const limit = 20;
  const offset = (page - 1) * limit;

  // Fetch leads and stats in parallel
  const [leadsResult, statsResult, owners] = await Promise.all([
    getLeads({
      type: params.type as LeadType | undefined,
      status: params.status as LeadStatus | undefined,
      search: params.search,
      assessment: params.assessment,
      readiness: params.readiness,
      owner: params.owner,
      due: params.due,
      limit,
      offset,
    }),
    getLeadStats(),
    listLeadOwners(),
  ]);

  const leads = leadsResult.data?.leads || [];
  const total = leadsResult.data?.total || 0;
  const stats = statsResult.data;

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E45]">Leads</h1>
          <p className="text-[var(--ff-muted)]">
            Manage incoming leads from all sources
          </p>
        </div>
        <Button asChild>
          <Link href="/leads/new">
            <Plus className="h-4 w-4 mr-2" />
            Add Lead
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: "Total Leads", value: stats ? stats.total : "Didn't load", color: "text-[#0F1E45]" },
          { label: "New", value: stats ? stats.new : "Didn't load", color: "text-blue-600" },
          { label: "Contacted", value: stats ? stats.contacted : "Didn't load", color: "text-yellow-600" },
          { label: "Qualified", value: stats ? stats.qualified : "Didn't load", color: "text-green-600" },
          { label: "Converted", value: stats ? stats.converted : "Didn't load", color: "text-[var(--ff-secondary)]" },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white ff-light rounded-xl p-4 border border-[#CBD2E3]"
          >
            <p className="text-sm text-[var(--ff-subtle)]">{stat.label}</p>
            <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      {!leadsResult.success &&
        (params.due === "1" && leadsResult.error?.startsWith("Follow-up dates aren't switched on") ? (
          <p role="status" className="rounded-xl border border-[#F2A93B]/50 bg-[#FEF4E2] ff-light p-4 text-sm text-[#0F1E45]">
            {leadsResult.error}{" "}
            <Link href="/leads" className="font-semibold underline">
              Show all leads
            </Link>
          </p>
        ) : (
          <LoadFailed what="The leads" />
        ))}

      {/* Leads Table (Client Component for interactivity) */}
      {leadsResult.success && <LeadsTable
        initialLeads={leads}
        total={total}
        currentPage={page}
        totalPages={totalPages}
        currentType={params.type}
        currentStatus={params.status}
        currentSearch={params.search}
        currentAssessment={params.assessment}
        currentReadiness={params.readiness}
        currentOwner={params.owner}
        currentDue={params.due}
        ownerNames={Object.fromEntries((owners ?? []).map((o) => [o.id, o.name]))}
        currentBarriers={params.barriers}
      />}
    </div>
  );
}
