"use client";

// Under a session's attendance: pass the steps done together in the room
// (a group activity, a hands-on task) for everyone marked present or late,
// instead of opening each learner's Steps panel one by one.

import { useState } from "react";
import { ListChecks } from "lucide-react";
import { getSessionSteps, passStepsForAttendees } from "@/lib/actions/network/cohorts";
import { attempt } from "@/lib/network/report-error";
import type { SessionStepsChapter } from "@/lib/network/cohorts";
import { Button, Field, Notice, inputClass, useConfirm } from "@/components/network/ui";

export function PassSteps({
  orgId,
  sessionId,
  came,
  onDone,
}: {
  orgId: string;
  sessionId: string;
  /** Learners marked present or late. */
  came: number;
  onDone: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [chapters, setChapters] = useState<SessionStepsChapter[] | null>(null);
  const [chapterId, setChapterId] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);
  const [confirm, confirmDialog] = useConfirm();

  const start = async () => {
    setOpen(true);
    if (chapters) return;
    setLoading(true);
    setError(null);
    const res = await attempt(() => getSessionSteps(orgId, sessionId));
    setLoading(false);
    if (!res.success || !res.data) {
      setError(res.error ?? "Couldn't load the steps. Check your connection and try again.");
      return;
    }
    setChapters(res.data.chapters);
    const first = res.data.sessionChapterIds.find((id) => res.data!.chapters.some((c) => c.id === id));
    setChapterId(first ?? res.data.chapters[0]?.id ?? "");
  };

  const chapter = chapters?.find((c) => c.id === chapterId) ?? null;
  const toggle = (id: string, on: boolean) => setPicked((list) => (on ? [...list, id] : list.filter((x) => x !== id)));

  const pass = async () => {
    if (picked.length === 0) return;
    const ok = await confirm({
      title: `Pass ${picked.length} step${picked.length === 1 ? "" : "s"} for ${came} learner${came === 1 ? "" : "s"}?`,
      body: "For everyone marked present or late at this session. Each counts as finished, marked as passed by an instructor. You can start one over for a learner from their Steps.",
      confirmLabel: "Pass steps",
    });
    if (!ok) return;
    setBusy(true);
    setError(null);
    setResult(null);
    const res = await attempt(() => passStepsForAttendees(orgId, sessionId, picked));
    setBusy(false);
    if (!res.success || !res.data) {
      setError(res.error ?? "That didn't save. Check your connection and try again.");
      return;
    }
    const { learners, failed } = res.data;
    setResult(
      failed
        ? `Done for ${learners} learner${learners === 1 ? "" : "s"}, but ${failed} didn't save. Try again to fill them in.`
        : `Passed for ${learners} learner${learners === 1 ? "" : "s"}.`
    );
    setPicked([]);
    onDone();
  };

  if (!open) {
    return (
      <Button variant="ghost" size="sm" onClick={start} disabled={came === 0} className="-ml-3">
        <ListChecks className="h-4 w-4" aria-hidden />
        Pass in-class steps for everyone who came
      </Button>
    );
  }

  return (
    <div className="space-y-3 rounded-lg border border-[var(--ff-line)] bg-white ff-light p-4">
      {confirmDialog}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="font-semibold">Pass in-class steps</h4>
        <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
          Close
        </Button>
      </div>
      <p className="text-sm text-[var(--ff-muted)]">
        Pick the steps the group did together. They&apos;re passed for the {came} learner{came === 1 ? "" : "s"} marked present
        or late. Tests and the final exam aren&apos;t in this list.
      </p>
      {error && <Notice>{error}</Notice>}
      {result && <Notice tone="good">{result}</Notice>}
      {loading && <p className="text-sm text-[var(--ff-muted)]">Loading…</p>}
      {chapters && chapters.length === 0 && <p className="text-sm text-[var(--ff-muted)]">This course has no steps to pass.</p>}
      {chapters && chapters.length > 0 && (
        <>
          <Field label="Chapter">
            <select
              className={inputClass}
              value={chapterId}
              onChange={(e) => {
                setChapterId(e.target.value);
                setPicked([]);
              }}
            >
              {chapters.map((c, i) => (
                <option key={c.id} value={c.id}>
                  {i + 1}. {c.title}
                </option>
              ))}
            </select>
          </Field>
          {chapter && (
            <fieldset>
              <legend className="mb-1.5 text-sm font-medium">Steps</legend>
              <div className="grid gap-1.5">
                {chapter.steps.map((s) => (
                  <label key={s.id} className="flex cursor-pointer items-start gap-2 text-sm">
                    <input
                      type="checkbox"
                      className="mt-0.5 h-4 w-4 accent-[var(--org-ink)]"
                      checked={picked.includes(s.id)}
                      onChange={(e) => toggle(s.id, e.target.checked)}
                    />
                    <span>{s.title}</span>
                  </label>
                ))}
              </div>
            </fieldset>
          )}
          <div className="flex justify-end">
            <Button size="sm" busy={busy} disabled={picked.length === 0 || came === 0} onClick={pass}>
              Pass {picked.length || ""} step{picked.length === 1 ? "" : "s"} for {came}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
