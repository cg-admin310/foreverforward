"use client";

// One learner's steps, chapter by chapter, for the people who run their
// class: pass a step for them (counts as finished, marked "passed by
// instructor"), or start one over (they do it again; what they wrote is kept).
// Labs say whether they were finished, skipped or done on a headset, and
// missions show what was ticked and the answer to the mission's question.
// Reflections stay private to the learner and are never shown here.

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getLearnerSteps, setLearnerStep, type LearnerStepsChapter } from "@/lib/actions/network/learning";
import { attempt } from "@/lib/network/report-error";
import { Button, Drawer, Notice, Pill, useConfirm } from "@/components/network/ui";

export function LearnerSteps({
  orgId,
  classId,
  enrollmentId,
  onClose,
}: {
  orgId: string;
  classId: string;
  enrollmentId: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [data, setData] = useState<{ name: string; percent: number; chapters: LearnerStepsChapter[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);
  const [confirm, confirmDialog] = useConfirm();

  const load = useCallback(async () => {
    const res = await attempt(() => getLearnerSteps(orgId, classId, enrollmentId));
    return res;
  }, [orgId, classId, enrollmentId]);
  const show = (res: Awaited<ReturnType<typeof load>>) => {
    if (res.success && res.data) setData(res.data);
    else setError(res.error ?? "Couldn't load their steps. Check your connection and try again.");
  };

  useEffect(() => {
    let live = true;
    load().then((res) => {
      if (live) show(res);
    });
    return () => {
      live = false;
    };
  }, [load]);

  const close = useCallback(() => {
    if (changed) router.refresh();
    onClose();
  }, [changed, router, onClose]);

  const set = async (stepId: string, title: string, done: boolean) => {
    const first = data?.name.split(/\s+/)[0] ?? "them";
    const ok = await confirm(
      done
        ? {
            title: `Pass “${title}” for ${first}?`,
            body: "It counts as finished, marked as passed by an instructor.",
            confirmLabel: "Pass",
          }
        : {
            title: `Start “${title}” over for ${first}?`,
            body: "It won't count as finished until they do it again. Anything they wrote is kept.",
            confirmLabel: "Start over",
          }
    );
    if (!ok) return;
    setBusy(stepId);
    setError(null);
    const res = await attempt(() => setLearnerStep(orgId, classId, enrollmentId, stepId, done));
    setBusy(null);
    if (!res.success) {
      setError(res.error ?? "That didn't save. Check your connection and try again.");
      return;
    }
    setChanged(true);
    show(await load());
  };

  return (
    <Drawer
      title={data ? <>Steps for {data.name}</> : "Loading steps…"}
      description={data ? `${data.percent}% done` : undefined}
      onClose={close}
    >
      {confirmDialog}
      <p className="mt-2 text-sm text-[var(--ff-subtle)]">
        Pass a step they did in person, or start one over so they do it again. Tests and the final exam aren&apos;t changed here.
      </p>
      {error && (
        <div className="mt-3">
          <Notice>{error}</Notice>
        </div>
      )}
      <div className="mt-4 space-y-5">
        {data?.chapters.map((c, ci) => (
          <section key={c.id ?? "loose"}>
            <h3 className="text-sm font-semibold uppercase tracking-wide text-[var(--ff-subtle)]">
              {c.id ? `${ci + 1}. ` : ""}
              {c.title}
            </h3>
            <ul className="mt-2 divide-y divide-[var(--ff-line-soft)] rounded-lg border border-[var(--ff-line)]">
              {c.steps.map((s) => {
                const skipped = s.done && s.labResult === "skipped";
                return (
                <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                  <span className="min-w-0">
                    {s.title}{" "}
                    {skipped ? (
                      <Pill tone="warn">Skipped</Pill>
                    ) : s.done ? (
                      <Pill tone="good">
                        {s.passed || s.labResult === "passed"
                          ? "Passed by instructor"
                          : s.labResult === "headset"
                            ? "Done on a headset"
                            : "Done"}
                      </Pill>
                    ) : (
                      <Pill>Not done</Pill>
                    )}
                    {s.mission && (s.mission.of > 0 || s.mission.proofPrompt) && (
                      <span className="mt-1 block text-[var(--ff-muted)]">
                        {s.mission.of > 0 && `Ticked ${s.mission.ticked} of ${s.mission.of}.`}
                        {s.mission.proofPrompt && (
                          <>
                            {" "}
                            {s.mission.proofPrompt}{" "}
                            <span className="font-medium text-[var(--ff-ink)]">
                              {s.mission.answer.trim() ? `“${s.mission.answer.trim()}”` : "No answer yet."}
                            </span>
                          </>
                        )}
                      </span>
                    )}
                  </span>
                  {skipped ? (
                    <span className="flex gap-1">
                      <Button variant="outline" size="sm" busy={busy === s.id} onClick={() => set(s.id, s.title, true)}>
                        Pass
                      </Button>
                      <Button variant="ghost" size="sm" disabled={busy === s.id} onClick={() => set(s.id, s.title, false)}>
                        Start over
                      </Button>
                    </span>
                  ) : s.done ? (
                    <Button variant="ghost" size="sm" busy={busy === s.id} onClick={() => set(s.id, s.title, false)}>
                      Start over
                    </Button>
                  ) : (
                    <Button variant="outline" size="sm" busy={busy === s.id} onClick={() => set(s.id, s.title, true)}>
                      Pass
                    </Button>
                  )}
                </li>
                );
              })}
            </ul>
          </section>
        ))}
      </div>
    </Drawer>
  );
}
