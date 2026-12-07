"use client";

// One learner's steps, chapter by chapter, for the people who run their
// class: pass a step for them (counts as finished, marked "passed by
// instructor"), or start one over (they do it again; what they wrote is kept).

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { getLearnerSteps, setLearnerStep, type LearnerStepsChapter } from "@/lib/actions/network/learning";
import { attempt } from "@/lib/network/report-error";
import { Button, Notice, Pill } from "@/components/network/ui";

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

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  const set = async (stepId: string, title: string, done: boolean) => {
    const first = data?.name.split(/\s+/)[0] ?? "them";
    const ask = done
      ? `Pass “${title}” for ${first}? It counts as finished, marked as passed by an instructor.`
      : `Start “${title}” over for ${first}? It won't count as finished until they do it again. Anything they wrote is kept.`;
    if (!window.confirm(ask)) return;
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
    <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={data ? `Steps for ${data.name}` : "Steps"}
        className="h-full w-full max-w-xl overflow-y-auto bg-white ff-light p-5 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#0F1E45]">{data ? data.name : "Loading…"}</h2>
            {data && <p className="text-sm text-[var(--ff-muted)]">{data.percent}% done</p>}
          </div>
          <Button variant="ghost" size="sm" onClick={close} aria-label="Close">
            <X className="h-4 w-4" aria-hidden />
          </Button>
        </div>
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
              <ul className="mt-2 divide-y divide-[#E4E8F2] rounded-lg border border-[#D5DBEA]">
                {c.steps.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-sm">
                    <span className="min-w-0 text-[#0F1E45]">
                      {s.title}{" "}
                      {s.done ? (
                        <Pill tone="good">{s.passed ? "Passed by instructor" : "Done"}</Pill>
                      ) : (
                        <Pill>Not done</Pill>
                      )}
                    </span>
                    {s.done ? (
                      <Button variant="ghost" size="sm" busy={busy === s.id} onClick={() => set(s.id, s.title, false)}>
                        Start over
                      </Button>
                    ) : (
                      <Button variant="outline" size="sm" busy={busy === s.id} onClick={() => set(s.id, s.title, true)}>
                        Pass
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
