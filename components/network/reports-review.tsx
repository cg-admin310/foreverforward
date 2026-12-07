"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { resolveReport, type ReportRow } from "@/lib/actions/network/community";
import { orgPath } from "@/lib/network/constants";
import { Button, EmptyState, Notice, Panel, timeAgo, useConfirm } from "@/components/network/ui";

export function ReportsReview({ orgId, slug, rows }: { orgId: string; slug: string; rows: ReportRow[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, confirmDialog] = useConfirm();

  const act = async (row: ReportRow, remove: boolean) => {
    if (
      remove &&
      !(await confirm({
        title: `Remove this ${row.kind} for everyone?`,
        body: "This can't be undone.",
        confirmLabel: `Remove the ${row.kind}`,
        tone: "danger",
      }))
    )
      return;
    setBusy(row.id);
    setError(null);
    const res = await resolveReport(orgId, row.id, remove);
    setBusy(null);
    if (!res.success) setError(res.error ?? "Could not update that report.");
    router.refresh();
  };

  if (rows.length === 0) {
    return <EmptyState title="Nothing reported" body="When a member reports a post or reply, it shows up here for you to review." />;
  }
  return (
    <div className="space-y-3">
      {confirmDialog}
      {error && <Notice>{error}</Notice>}
      {rows.map((r) => (
        <Panel key={r.id} className="p-4 sm:p-5">
          <p className="text-sm text-[var(--ff-muted)]">
            <span className="font-semibold text-[var(--ff-ink)]">{r.reporterName}</span> reported a {r.kind} by{" "}
            <span className="font-semibold text-[var(--ff-ink)]">{r.contentAuthor}</span>{" "}
            <span suppressHydrationWarning>{timeAgo(r.createdAt)}</span>
          </p>
          <p className="mt-2 text-[15px]">
            <span className="font-medium">Reason:</span> {r.reason}
          </p>
          <blockquote className="mt-3 whitespace-pre-line break-words rounded-lg border-l-4 border-[var(--ff-line-strong)] bg-[#F0F3FA] ff-light px-4 py-3 text-[15px] text-[#1B2D5C]">
            {r.content || "(no text)"}
          </blockquote>
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <Button variant="danger" size="sm" busy={busy === r.id} onClick={() => act(r, true)}>
              Remove the {r.kind}
            </Button>
            <Button variant="outline" size="sm" disabled={busy === r.id} onClick={() => act(r, false)}>
              Keep it and close the report
            </Button>
            {r.discussionId && (
              <Link href={orgPath(slug, `discussions/${r.discussionId}`)} className="ml-auto text-sm font-semibold text-[var(--org-ink)] underline-offset-2 hover:underline">
                See it in the discussion
              </Link>
            )}
          </div>
        </Panel>
      ))}
    </div>
  );
}
