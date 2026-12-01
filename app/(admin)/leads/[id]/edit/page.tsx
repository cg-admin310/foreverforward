export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getLead } from "@/lib/actions/leads";
import { LeadForm } from "../../lead-form";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EditLeadPage({ params }: PageProps) {
  const { id } = await params;

  const result = await getLead(id);

  if (!result.success || !result.data) {
    notFound();
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <Link
          href={`/leads/${id}`}
          className="flex items-center gap-2 text-sm text-[var(--ff-subtle)] hover:text-[var(--ff-accent)] transition-colors w-fit"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Lead
        </Link>

        <div>
          <h1 className="text-2xl font-bold text-[#0F1E45]">
            Edit Lead: {result.data.first_name} {result.data.last_name}
          </h1>
          <p className="text-[var(--ff-muted)]">
            Update lead information
          </p>
        </div>
      </div>

      {/* Form */}
      <LeadForm lead={result.data} mode="edit" />
    </div>
  );
}
