export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import { getLead, getLeadActivities, listLeadOwners } from "@/lib/actions/leads";
import { getStaffUser } from "@/lib/auth";
import { canOpen } from "@/lib/staff/areas";
import { LeadDetailView } from "./lead-detail-view";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function LeadDetailPage({ params }: PageProps) {
  const { id } = await params;

  const [leadResult, activitiesResult, staff, owners] = await Promise.all([
    getLead(id),
    getLeadActivities(id),
    getStaffUser(),
    listLeadOwners(),
  ]);

  if (!leadResult.success || !leadResult.data) {
    notFound();
  }

  return (
    <LeadDetailView
      lead={leadResult.data}
      meId={staff.id}
      owners={owners}
      can={{
        remove: staff.role === "super_admin",
        toParticipant: canOpen(staff.role, "/program-management/participants"),
        toClient: canOpen(staff.role, "/clients"),
      }}
      activities={(activitiesResult.data?.activities || []) as Array<{
        id: string;
        activity_type: string;
        description: string;
        created_at: string;
        performed_by: string | null;
        metadata: Record<string, unknown> | null;
      }>}
    />
  );
}
