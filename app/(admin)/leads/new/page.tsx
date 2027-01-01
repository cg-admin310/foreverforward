export const dynamic = "force-dynamic";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { LeadForm } from "../lead-form";

export default async function NewLeadPage({ searchParams }: { searchParams: Promise<{ type?: string }> }) {
  const { type } = await searchParams;
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <Link
          href="/leads"
          className="flex items-center gap-2 text-sm text-[var(--ff-subtle)] hover:text-[var(--ff-accent)] transition-colors w-fit"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Leads
        </Link>

        <div>
          <h1 className="text-2xl font-bold text-[#0F1E45]">Add New Lead</h1>
          <p className="text-[var(--ff-muted)]">
            Create a new lead for program enrollment or IT services
          </p>
        </div>
      </div>

      {/* Form */}
      <LeadForm startType={typeof type === "string" ? type : undefined} />
    </div>
  );
}
