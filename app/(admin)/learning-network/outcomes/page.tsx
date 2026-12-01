import Link from "next/link";
import { ArrowLeft, BarChart3, MessageSquare } from "lucide-react";
import { getNetworkOutcomes, type OutcomeStats } from "@/lib/actions/network/outcomes";
import { filtersFromParams, filtersToQuery } from "@/lib/network/outcomes-core";
import { OutcomesDownloads, OutcomesFilterBar, OutcomesReportView } from "@/components/network/outcomes-report";
import { EmptyState, Notice, Panel, Pill } from "@/components/network/ui";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const count = (n: number) => n.toLocaleString("en-US");
const percent = (n: number | null) => (n === null ? "–" : `${Math.round(n)}%`);
function points(n: number | null) {
  if (n === null) return "–";
  const r = Math.round(n);
  return `${r > 0 ? "+" : ""}${r} pts`;
}

const COLUMNS = [
  "In report",
  "Enrolled",
  "Active, 30 days",
  "Completed",
  "Completion rate",
  "Certificates",
  "Took both tests",
  "Avg. pre-test",
  "Avg. post-test",
  "Avg. gain",
];

type RowTone = "course" | "org" | "total";

const ROW_TONE: Record<RowTone, string> = {
  course: "bg-white ff-light text-[#26345F]",
  org: "bg-[#FAF9F5] font-semibold text-[#0F1E45]",
  total: "bg-[#EBEFF8] ff-light font-bold text-[#0F1E45]",
};

function StatRow({ label, stats, tone }: { label: React.ReactNode; stats: OutcomeStats; tone: RowTone }) {
  const cells = [
    count(stats.inReport),
    count(stats.enrolled),
    count(stats.active30),
    count(stats.completed),
    percent(stats.completionRate),
    count(stats.certificates),
    count(stats.paired),
    percent(stats.avgPre),
    percent(stats.avgPost),
    points(stats.avgGain),
  ];
  return (
    <tr className={cn("border-b border-[#E9EDF6] last:border-0", tone === "total" && "border-t-2 border-t-[#C2CADD]")}>
      <th
        scope="row"
        className={cn(
          "sticky left-0 z-10 min-w-[200px] max-w-[280px] px-4 py-3 text-left",
          ROW_TONE[tone],
          tone === "course" && "pl-9 font-normal"
        )}
      >
        {label}
      </th>
      {cells.map((value, i) => (
        <td key={COLUMNS[i]} className={cn("whitespace-nowrap px-4 py-3 text-right tabular-nums", ROW_TONE[tone])}>
          {value}
        </td>
      ))}
    </tr>
  );
}

function OutcomesTable({ caption, firstColumn, children }: { caption: string; firstColumn: string; children: React.ReactNode }) {
  return (
    <Panel className="overflow-x-auto">
      <table className="w-full min-w-[1140px] text-[15px]">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="border-b border-[#D5DBEA] text-sm text-[var(--ff-subtle)]">
            <th scope="col" className="sticky left-0 z-10 bg-white ff-light px-4 py-3 text-left font-medium">
              {firstColumn}
            </th>
            {COLUMNS.map((c) => (
              <th key={c} scope="col" className="whitespace-nowrap px-4 py-3 text-right font-medium">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </Panel>
  );
}

export default async function NetworkOutcomesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const filters = filtersFromParams(await searchParams);
  const res = await getNetworkOutcomes(filters);
  const data = res.success ? res.data : undefined;
  const download = (format: "csv" | "pdf") => `/api/network/outcomes?${filtersToQuery(filters, { view: "network", format })}`;

  return (
    <div className="space-y-8">
      <div>
        <Link
          href="/learning-network"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Learning Network
        </Link>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#0F1E45]">Network outcomes</h1>
            <p className="mt-1 max-w-2xl text-[var(--ff-muted)]">
              How learners are doing across every organization on the network. Counts and averages only; no one is
              named here and survey comments stay with each organization. Org admins get their own report under
              Manage, Outcomes.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <OutcomesDownloads csvHref={download("csv")} pdfHref={download("pdf")} />
            <Link
              href="/learning-network/feedback"
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#C2CADD] bg-white ff-light px-3.5 py-2 text-sm font-semibold text-[#0F1E45] hover:border-[#0F1E45]/50"
            >
              <MessageSquare className="h-4 w-4" aria-hidden />
              Step feedback
            </Link>
          </div>
        </div>
      </div>

      {data && <OutcomesFilterBar action="/learning-network/outcomes" filters={data.filters} options={data.options} showOrg />}

      {!data && <Notice>{res.error ?? "Could not load outcomes."}</Notice>}

      {data && data.total.inReport === 0 && (
        <EmptyState
          icon={BarChart3}
          title="No learners in this report"
          body="Numbers show up here once members sign up for a course. Try clearing the filters."
        />
      )}

      {data && data.total.inReport > 0 && (
        <>
          <OutcomesReportView report={data.report} />

          <section aria-labelledby="by-org" className="space-y-3">
            <div>
              <h2 id="by-org" className="text-lg font-bold text-[#0F1E45]">
                By organization
              </h2>
              <p className="text-sm text-[var(--ff-muted)]">Each organization&apos;s total, with the courses in its catalog beneath it.</p>
            </div>
            <OutcomesTable caption="Outcomes by organization and course" firstColumn="Organization and course">
              {data.orgs.flatMap((org) => [
                <StatRow
                  key={org.id}
                  tone="org"
                  stats={org.stats}
                  label={
                    <span className="flex flex-wrap items-center gap-2">
                      {org.name}
                      {org.isHost && <Pill tone="warn">Host</Pill>}
                      {org.paused && <Pill tone="bad">Paused</Pill>}
                    </span>
                  }
                />,
                ...org.courses.map((c) => <StatRow key={c.offeringId} tone="course" stats={c.stats} label={c.title} />),
              ])}
              <StatRow tone="total" stats={data.total} label="Whole report" />
            </OutcomesTable>
          </section>

          <section aria-labelledby="by-course" className="space-y-3">
            <div>
              <h2 id="by-course" className="text-lg font-bold text-[#0F1E45]">
                By course
              </h2>
              <p className="text-sm text-[var(--ff-muted)]">Each course counted across every organization that offers it.</p>
            </div>
            <OutcomesTable caption="Outcomes by course across the network" firstColumn="Course">
              {data.courses.map((c) => (
                <StatRow
                  key={c.courseId}
                  tone="org"
                  stats={c.stats}
                  label={
                    <span className="block">
                      {c.title}
                      <span className="mt-0.5 block text-sm font-normal text-[var(--ff-subtle)]">
                        {[c.ownerName ? `by ${c.ownerName}` : null, `offered by ${c.orgCount} org${c.orgCount === 1 ? "" : "s"}`]
                          .filter(Boolean)
                          .join(", ")}
                      </span>
                    </span>
                  }
                />
              ))}
              <StatRow tone="total" stats={data.total} label="Whole report" />
            </OutcomesTable>
          </section>
        </>
      )}
    </div>
  );
}
