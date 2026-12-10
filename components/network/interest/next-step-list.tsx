"use client";

// Learners who finished a course and pressed "I want the next step". Shown to
// org admins in Manage > Classes (the whole org) and to the people who run a
// class on its page (that class only). Mark each one followed up once someone
// has been in touch.

import { useState } from "react";
import { Mail } from "lucide-react";
import { setNextStepFollowedUp } from "@/lib/actions/network/interest";
import { attempt } from "@/lib/network/report-error";
import type { NextStepRow } from "@/lib/network/interest";
import { Button, Notice, Pill, formatDay } from "@/components/network/ui";

export function NextStepList({
  orgId,
  rows: initial,
  classId,
  showClass = false,
}: {
  orgId: string;
  rows: NextStepRow[];
  /** Set on a class page: only that class's requests, managed by whoever runs the class. */
  classId?: string;
  showClass?: boolean;
}) {
  const [rows, setRows] = useState(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const toggle = async (r: NextStepRow) => {
    setBusy(r.id);
    setError(null);
    const res = await attempt(() => setNextStepFollowedUp(orgId, r.id, !r.followedUp, classId));
    setBusy(null);
    if (!res.success) {
      setError(res.error ?? "That didn't save. Try again.");
      return;
    }
    setRows((prev) => prev.map((x) => (x.id === r.id ? { ...x, followedUp: !x.followedUp } : x)));
  };

  if (rows.length === 0) {
    return <p className="text-sm text-[var(--ff-muted)]">Nobody has asked yet. Learners see the button when they finish the course.</p>;
  }
  return (
    <div className="space-y-3">
      {error && <Notice>{error}</Notice>}
      <ul className="divide-y divide-[#E4E8F2] overflow-hidden rounded-xl border border-[#D5DBEA] bg-white ff-light">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3 text-sm">
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-2 font-semibold text-[#0F1E45]">
                {r.fullName}
                {r.followedUp ? <Pill tone="good">Followed up</Pill> : <Pill tone="warn">New</Pill>}
              </p>
              <p className="mt-0.5 text-[var(--ff-muted)]">
                {r.courseTitle}
                {showClass && r.className ? ` · ${r.className}` : ""}
                {r.nextStep ? ` · ${r.nextStep}` : ""} · {formatDay(r.createdAt)}
              </p>
              {r.email && (
                <a
                  href={`mailto:${r.email}`}
                  className="mt-0.5 inline-flex items-center gap-1 text-[var(--ff-muted)] underline-offset-2 hover:underline"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden />
                  {r.email}
                </a>
              )}
            </div>
            <Button size="sm" variant={r.followedUp ? "ghost" : "outline"} busy={busy === r.id} onClick={() => toggle(r)}>
              {r.followedUp ? "Mark as new" : "Mark followed up"}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
