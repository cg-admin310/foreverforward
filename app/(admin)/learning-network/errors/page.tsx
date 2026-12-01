import Link from "next/link";
import { ArrowLeft, CircleAlert } from "lucide-react";
import { listClientErrors } from "@/lib/actions/network/errors";
import { CLIENT_ERROR_KIND_LABEL, type ClientErrorKind } from "@/lib/network/client-errors";
import { TimeAgo } from "@/components/network/time-ago";
import { EmptyState, Notice, PageHeader, Panel, Pill } from "@/components/network/ui";

export const dynamic = "force-dynamic";

const KIND_TONE: Record<ClientErrorKind, "bad" | "warn" | "neutral"> = {
  save_failed: "bad",
  lesson_load: "warn",
  scene_crash: "warn",
  other: "neutral",
};

const count = (n: number) => n.toLocaleString("en-US");

export default async function ClientErrorsPage() {
  const res = await listClientErrors();
  const data = res.success ? res.data : undefined;
  const total = data ? data.byKind.reduce((sum, k) => sum + k.count, 0) : 0;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/learning-network"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Learning Network
        </Link>
        <div className="mt-3">
          <PageHeader
            title="Error log"
            description="What went wrong for members while learning: saves that failed, lessons that didn't load and interactives that didn't work. Newest first. Members saw a message and a way to try again each time."
          />
        </div>
      </div>

      {!data && <Notice>{res.error ?? "Could not load the error log."}</Notice>}

      {data && data.rows.length === 0 && <EmptyState icon={CircleAlert} title="Nothing has gone wrong lately." />}

      {data && data.rows.length > 0 && (
        <>
          <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
            <Panel className="p-5">
              <p className="text-sm text-[var(--ff-subtle)]">By kind, last {data.days} days</p>
              <p className="mt-1 text-3xl font-bold tabular-nums">{count(total)}</p>
              <ul className="mt-2 space-y-1.5">
                {data.byKind.map((k) => (
                  <li key={k.kind} className="flex items-baseline justify-between gap-4 text-[15px]">
                    <span>{CLIENT_ERROR_KIND_LABEL[k.kind]}</span>
                    <span className="shrink-0 tabular-nums text-[var(--ff-muted)]">{count(k.count)}</span>
                  </li>
                ))}
              </ul>
            </Panel>
            <Panel className="p-5">
              <p className="text-sm text-[var(--ff-subtle)]">By step, last {data.days} days</p>
              {data.byStep.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--ff-muted)]">No step had a failure this week.</p>
              ) : (
                <ol className="mt-2 space-y-1.5">
                  {data.byStep.map((s) => (
                    <li key={s.stepKey} className="flex items-baseline justify-between gap-4 text-[15px]">
                      <span className="min-w-0 truncate" title={s.stepKey}>
                        {s.stepLabel ?? <span className="font-mono text-sm">{s.stepKey}</span>}
                      </span>
                      <span className="shrink-0 tabular-nums text-[var(--ff-muted)]">{count(s.count)}</span>
                    </li>
                  ))}
                </ol>
              )}
            </Panel>
          </div>

          <Panel className="overflow-x-auto">
            <table className="w-full min-w-[980px] text-left text-[15px]">
              <caption className="sr-only">The latest {data.rows.length} failures, newest first</caption>
              <thead>
                <tr className="border-b border-[#D5DBEA] text-sm text-[var(--ff-subtle)]">
                  <th scope="col" className="px-5 py-3 font-medium">
                    When
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Kind
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Step
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Message
                  </th>
                  <th scope="col" className="px-4 py-3 font-medium">
                    Device
                  </th>
                  <th scope="col" className="px-5 py-3 font-medium">
                    Org
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={row.id} className="border-b border-[#E9EDF6] align-top last:border-0">
                    <td className="whitespace-nowrap px-5 py-3.5 text-[var(--ff-muted)]">
                      <time dateTime={row.createdAt} title={row.createdAt}>
                        <TimeAgo iso={row.createdAt} />
                      </time>
                    </td>
                    <td className="px-4 py-3.5">
                      <Pill tone={KIND_TONE[row.kind]}>{CLIENT_ERROR_KIND_LABEL[row.kind]}</Pill>
                    </td>
                    <td className="max-w-[240px] px-4 py-3.5">
                      {row.stepLabel ? (
                        <span title={row.stepKey ?? undefined}>{row.stepLabel}</span>
                      ) : row.stepKey ? (
                        <span className="break-all font-mono text-sm text-[var(--ff-muted)]">{row.stepKey}</span>
                      ) : (
                        <span className="text-[var(--ff-subtle)]">–</span>
                      )}
                    </td>
                    <td className="max-w-[360px] px-4 py-3.5">
                      <p className="break-words">{row.message}</p>
                      {row.path && <p className="mt-0.5 break-all font-mono text-xs text-[var(--ff-subtle)]">{row.path}</p>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-[var(--ff-muted)]">{row.device ?? "–"}</td>
                    <td className="px-5 py-3.5">
                      <p>{row.orgName ?? "–"}</p>
                      {row.memberName && <p className="mt-0.5 text-sm text-[var(--ff-subtle)]">{row.memberName}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </>
      )}
    </div>
  );
}
