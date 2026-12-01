import type { Metadata } from "next";
import Link from "next/link";
import { requireOrgAdmin } from "@/lib/network/access";
import { getOrgOutcomes, listFollowups } from "@/lib/actions/network/outcomes";
import { filtersFromParams, filtersToQuery } from "@/lib/network/outcomes-core";
import { orgPath } from "@/lib/network/constants";
import { OutcomesDownloads, OutcomesFilterBar, OutcomesReportView } from "@/components/network/outcomes-report";
import { Notice, PageHeader } from "@/components/network/ui";
import { cn } from "@/lib/utils";
import { FollowupList } from "./followups";

export const metadata: Metadata = { title: "Outcomes" };

// Admins of this org (and Forever Forward staff) only. Instructors don't see
// it: it has survey comments and the follow-up list has names.
export default async function OrgOutcomesPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { org: slug } = await params;
  const access = await requireOrgAdmin(slug);
  const sp = await searchParams;
  const tab = sp.tab === "followups" ? "followups" : "report";
  const filters = { ...filtersFromParams(sp), orgId: access.org.id };
  const pageNo = Math.max(0, Number.parseInt(typeof sp.page === "string" ? sp.page : "0", 10) || 0);

  const base = orgPath(slug, "manage/outcomes");
  // The org filter is implied by the page, so it stays out of the page's own URLs.
  const own = { ...filters, orgId: undefined };
  const download = (format: "csv" | "pdf") => `/api/network/outcomes?${filtersToQuery(filters, { view: "org", format })}`;
  const tabHref = (t: string) => `${base}?${filtersToQuery(own, t === "report" ? {} : { tab: t })}`;

  const [res, fu] = await Promise.all([
    getOrgOutcomes(access.org.id, filters),
    tab === "followups" ? listFollowups(access.org.id, filters, pageNo) : Promise.resolve(null),
  ]);

  return (
    <>
      <PageHeader
        title="Outcomes"
        description="Numbers for grant reports: who you served, what they learned, and what happened next. Pick a course, class or dates, then download."
        actions={<OutcomesDownloads csvHref={download("csv")} pdfHref={download("pdf")} />}
      />

      <div className="space-y-6">
        {res.data && (
          <OutcomesFilterBar
            action={base}
            filters={filters}
            options={res.data.options}
            showOrg={false}
            hidden={tab === "report" ? {} : { tab }}
          />
        )}

        <nav aria-label="Outcomes views" className="flex gap-1 border-b border-[#D5DBEA]">
          {(
            [
              ["report", "Report"],
              ["followups", "Follow-ups"],
            ] as const
          ).map(([t, label]) => (
            <Link
              key={t}
              href={tabHref(t)}
              aria-current={tab === t ? "page" : undefined}
              className={cn(
                "-mb-px border-b-2 px-3.5 py-2 text-sm font-semibold",
                tab === t ? "border-[#0F1E45] text-[#0F1E45]" : "border-transparent text-[var(--ff-subtle)] hover:text-[#0F1E45]"
              )}
            >
              {label}
            </Link>
          ))}
        </nav>

        {!res.success && <Notice>{res.error ?? "Could not load outcomes."}</Notice>}

        {tab === "report" && res.data && (
          <OutcomesReportView
            report={res.data.report}
            comments={res.data.comments}
            demographicsOff={!res.data.collectsDemographics}
          />
        )}

        {tab === "followups" &&
          (fu?.data ? (
            <FollowupList
              orgId={access.org.id}
              data={fu.data}
              pageBase={`${base}?${filtersToQuery(own, { tab: "followups" })}`}
            />
          ) : (
            <Notice>{fu?.error ?? "Could not load follow-ups."}</Notice>
          ))}
      </div>
    </>
  );
}
