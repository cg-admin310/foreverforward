"use client";

// The follow-up list on an org's outcomes page: learners who finished, with a
// 30-day and a 90-day form each. Admins only (the page checks). For anyone
// under 18, or with no birth date on file, the form says to fill it from
// program records and never to contact the young person directly.

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { saveFollowup, type FollowupLearner, type FollowupPage } from "@/lib/actions/network/outcomes";
import type { FollowupAnswers } from "@/lib/network/outcomes-core";
import { attempt, SAVE_FAILED } from "@/lib/network/report-error";
import { Button, EmptyState, Field, Notice, Panel, Pill, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

type Tri = "" | "yes" | "no";
const toTri = (b: boolean | null | undefined): Tri => (b === true ? "yes" : b === false ? "no" : "");
const fromTri = (t: Tri): boolean | null => (t === "yes" ? true : t === "no" ? false : null);

function day(iso: string | null) {
  return iso
    ? new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
    : "No date";
}

function TriSelect({ label, value, onChange }: { label: string; value: Tri; onChange: (v: Tri) => void }) {
  return (
    <Field label={label}>
      <select className={inputClass} value={value} onChange={(e) => onChange(e.target.value as Tri)}>
        <option value="">Don&apos;t know</option>
        <option value="yes">Yes</option>
        <option value="no">No</option>
      </select>
    </Field>
  );
}

function FollowupForm({
  orgId,
  learner,
  checkpoint,
  answers,
  note: initialNote,
  onDone,
}: {
  orgId: string;
  learner: FollowupLearner;
  checkpoint: 30 | 90;
  answers: FollowupAnswers | null;
  note: string | null;
  onDone: () => void;
}) {
  const router = useRouter();
  const [inTraining, setInTraining] = useState<Tri>(toTri(answers?.in_training));
  const [credential, setCredential] = useState(answers?.credential ?? "");
  const [employedIt, setEmployedIt] = useState<Tri>(toTri(answers?.employed_it));
  const [inSchool, setInSchool] = useState<Tri>(toTri(answers?.in_school));
  const [note, setNote] = useState(initialNote ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await attempt(() =>
      saveFollowup(orgId, {
        enrollmentId: learner.enrollmentId,
        checkpoint,
        inTraining: fromTri(inTraining),
        credential,
        employedIt: fromTri(employedIt),
        inSchool: fromTri(inSchool),
        note,
      })
    );
    setBusy(false);
    if (!res.success) {
      setError(res.error ?? SAVE_FAILED);
      return;
    }
    onDone();
    router.refresh();
  };

  return (
    <form method="post" onSubmit={save} className="mt-3 space-y-3 rounded-lg border border-[#D5DBEA] bg-[#FAF9F5] p-4">
      <p className="text-sm font-semibold">{checkpoint}-day follow-up</p>
      {learner.adult ? (
        <p className="text-sm text-[var(--ff-muted)]">Ask the learner, or use what you already know from your program.</p>
      ) : (
        <Notice tone="warn">
          This learner is under 18, or their age isn&apos;t on file. Fill this in from your program&apos;s own records.
          Never contact the young person directly for it.
        </Notice>
      )}
      <div className="grid gap-3 sm:grid-cols-3">
        <TriSelect label="In more training?" value={inTraining} onChange={setInTraining} />
        <TriSelect label="Working in IT?" value={employedIt} onChange={setEmployedIt} />
        <TriSelect label="In school?" value={inSchool} onChange={setInSchool} />
      </div>
      <Field label="Credential earned" hint="Which one, if any. For example: CompTIA A+. Leave blank if none.">
        <input className={inputClass} value={credential} onChange={(e) => setCredential(e.target.value)} maxLength={200} />
      </Field>
      <Field label="Note" hint="Optional. Only your admins see it. It isn't in the CSV or PDF.">
        <textarea
          className={cn(inputClass, "min-h-[64px] resize-y")}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={1000}
        />
      </Field>
      {error && <Notice>{error}</Notice>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" busy={busy}>
          Save
        </Button>
        <Button variant="ghost" size="sm" onClick={onDone}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function Checkpoint({
  checkpoint,
  due,
  answers,
  open,
  onOpen,
}: {
  checkpoint: 30 | 90;
  due: boolean;
  answers: FollowupAnswers | null;
  open: boolean;
  onOpen: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-sm text-[var(--ff-muted)]">{checkpoint} days</span>
      {answers ? (
        <Pill tone="good">Recorded {day(answers.recorded_at)}</Pill>
      ) : due ? (
        <Pill tone="warn">Due</Pill>
      ) : (
        <Pill>Not yet</Pill>
      )}
      <Button variant="outline" size="sm" onClick={onOpen} aria-expanded={open}>
        {answers ? "Edit" : "Record"}
      </Button>
    </div>
  );
}

export function FollowupList({ orgId, data, pageBase }: { orgId: string; data: FollowupPage; pageBase: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const pages = Math.max(1, Math.ceil(data.total / data.pageSize));

  if (data.total === 0) {
    return (
      <EmptyState
        title="Nobody has finished yet"
        body="Learners show up here when they finish a course. Record a follow-up 30 and 90 days after they finish."
      />
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-[var(--ff-muted)]">
        {data.total.toLocaleString("en-US")} learners finished. Newest first. Record what happened next at 30 and 90
        days: these feed the Follow-ups section of the report.
      </p>
      {data.rows.map((l) => {
        const key30 = `${l.enrollmentId}:30`;
        const key90 = `${l.enrollmentId}:90`;
        return (
          <Panel key={l.enrollmentId} className="p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold">
                  {l.name} {!l.adult && <Pill tone="neutral">Under 18 or age unknown</Pill>}
                </p>
                <p className="text-sm text-[var(--ff-muted)]">
                  {[l.courseTitle, l.className, `finished ${day(l.completedAt)}`].filter(Boolean).join(" · ")}
                </p>
              </div>
              <div className="flex flex-col gap-2 sm:items-end">
                <Checkpoint
                  checkpoint={30}
                  due={l.due30}
                  answers={l.fu30}
                  open={open === key30}
                  onOpen={() => setOpen(open === key30 ? null : key30)}
                />
                <Checkpoint
                  checkpoint={90}
                  due={l.due90}
                  answers={l.fu90}
                  open={open === key90}
                  onOpen={() => setOpen(open === key90 ? null : key90)}
                />
              </div>
            </div>
            {open === key30 && (
              <FollowupForm
                orgId={orgId}
                learner={l}
                checkpoint={30}
                answers={l.fu30}
                note={l.note30}
                onDone={() => setOpen(null)}
              />
            )}
            {open === key90 && (
              <FollowupForm
                orgId={orgId}
                learner={l}
                checkpoint={90}
                answers={l.fu90}
                note={l.note90}
                onDone={() => setOpen(null)}
              />
            )}
          </Panel>
        );
      })}
      {pages > 1 && (
        <nav aria-label="Pages" className="flex items-center justify-between pt-2 text-sm">
          {data.page > 0 ? (
            <Link href={`${pageBase}&page=${data.page - 1}`} className="font-semibold hover:underline">
              Newer
            </Link>
          ) : (
            <span />
          )}
          <span className="text-[var(--ff-subtle)]">
            Page {data.page + 1} of {pages}
          </span>
          {data.page + 1 < pages ? (
            <Link href={`${pageBase}&page=${data.page + 1}`} className="font-semibold hover:underline">
              Older
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </div>
  );
}
