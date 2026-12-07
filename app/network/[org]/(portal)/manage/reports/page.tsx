import type { Metadata } from "next";
import { requireOrgAdmin } from "@/lib/network/access";
import { listReports } from "@/lib/actions/network/community";
import { ReportsReview } from "@/components/network/reports-review";
import { Notice, PageHeader } from "@/components/network/ui";

export const metadata: Metadata = { title: "Flagged posts" };

export default async function ReportsPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await requireOrgAdmin(slug);
  const res = await listReports(access.org.id);
  return (
    <>
      <PageHeader
        title="Flagged posts"
        description="Posts and replies members flagged. Remove what breaks your group's rules, or keep it and close the report."
      />
      {res.success && res.data ? (
        <ReportsReview orgId={access.org.id} slug={slug} rows={res.data} />
      ) : (
        <Notice tone="bad">{res.error ?? "Could not load reports."}</Notice>
      )}
    </>
  );
}
