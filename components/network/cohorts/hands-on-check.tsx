"use client";

// The hands-on check, for the people who run a class: each learner against
// each of the course's tasks, marked Passed or Not yet as they watch it done.
// Hidden when the course has no hands-on check.

import { useState } from "react";
import { setHandsOnTask, type HandsOnData, type HandsOnMark } from "@/lib/actions/network/hands-on";
import { attempt } from "@/lib/network/report-error";
import { Button, Notice, Panel, Pill } from "@/components/network/ui";

function markLabel(m: HandsOnMark | undefined): string {
  if (!m) return "Not checked yet";
  const when = new Date(m.at).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  return `${m.passed ? "Passed" : "Not yet"}${m.by ? `, ${m.by}` : ""}, ${when}`;
}

export function HandsOnCheckPanel({ orgId, classId, data }: { orgId: string; classId: string; data: HandsOnData }) {
  const [learners, setLearners] = useState(data.learners);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const passedCount = learners.filter((l) => l.passed).length;

  const mark = async (enrollmentId: string, taskKey: string, passed: boolean) => {
    const id = `${enrollmentId}:${taskKey}`;
    setBusy(id);
    setError(null);
    const res = await attempt(() => setHandsOnTask(orgId, classId, enrollmentId, taskKey, passed));
    setBusy(null);
    if (!res.success || !res.data) {
      setError(res.error ?? "That didn't save. Check your connection and try again.");
      return;
    }
    const saved = res.data;
    setLearners((prev) =>
      prev.map((l) => {
        if (l.enrollmentId !== enrollmentId) return l;
        const marks = { ...l.marks, [taskKey]: saved };
        return { ...l, marks, passed: data.check.tasks.every((t) => marks[t.key]?.passed) };
      })
    );
  };

  return (
    <Panel className="p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-semibold">{data.check.title}</h2>
        <p className="text-sm text-[var(--ff-muted)]">
          {passedCount} of {learners.length} passed
        </p>
      </div>
      {data.check.intro && <p className="mt-1 text-sm text-[var(--ff-muted)]">{data.check.intro}</p>}
      <p className="mt-1 text-sm text-[var(--ff-subtle)]">
        Watch each learner do the task, then mark it. A learner passes when every task is passed, and their certificate
        says so with your first name.
      </p>
      {!data.ready && (
        <div className="mt-3">
          <Notice tone="warn">Marks can&apos;t be saved until migration 030 is applied.</Notice>
        </div>
      )}
      {error && (
        <div className="mt-3">
          <Notice>{error}</Notice>
        </div>
      )}
      {learners.length === 0 ? (
        <p className="mt-4 text-sm text-[var(--ff-muted)]">No learners in this class yet.</p>
      ) : (
        <ul className="mt-4 space-y-4">
          {learners.map((l) => (
            <li key={l.enrollmentId} className="rounded-lg border border-[var(--ff-line)]">
              <p className="flex flex-wrap items-center gap-2 border-b border-[var(--ff-line-soft)] px-3 py-2 font-medium">
                {l.name}
                {l.passed ? <Pill tone="good">Passed</Pill> : <Pill>Not passed yet</Pill>}
              </p>
              <ul className="divide-y divide-[var(--ff-line-soft)]">
                {data.check.tasks.map((t) => {
                  const m = l.marks[t.key];
                  const id = `${l.enrollmentId}:${t.key}`;
                  return (
                    <li key={t.key} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                      <span className="min-w-0 flex-1">
                        {t.text}
                        <span className="block text-xs text-[var(--ff-subtle)]">{markLabel(m)}</span>
                      </span>
                      <span className="flex gap-2">
                        <Button
                          size="sm"
                          variant={m?.passed ? "primary" : "outline"}
                          busy={busy === id}
                          disabled={!data.ready || busy !== null}
                          aria-pressed={m?.passed === true}
                          onClick={() => mark(l.enrollmentId, t.key, true)}
                        >
                          Passed
                        </Button>
                        <Button
                          size="sm"
                          variant={m && !m.passed ? "primary" : "ghost"}
                          disabled={!data.ready || busy !== null}
                          aria-pressed={m ? !m.passed : false}
                          onClick={() => mark(l.enrollmentId, t.key, false)}
                        >
                          Not yet
                        </Button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
