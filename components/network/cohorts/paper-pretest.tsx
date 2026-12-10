"use client";

// Enter a pre-test a learner took on paper: pick the learner, then the letter
// they circled for each question. The server grades it; the key never comes
// to the browser.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getPaperPretest, recordPaperPretest, type PaperPretestForm } from "@/lib/actions/network/cohorts";
import { attempt } from "@/lib/network/report-error";
import { Button, Drawer, Notice } from "@/components/network/ui";
import { cn } from "@/lib/utils";

const letter = (i: number) => String.fromCharCode(65 + i);

export function PaperPretest({
  orgId,
  classId,
  courseId,
  onClose,
}: {
  orgId: string;
  classId: string;
  courseId: string;
  onClose: () => void;
}) {
  const router = useRouter();
  const [form, setForm] = useState<PaperPretestForm | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [learner, setLearner] = useState("");
  const [answers, setAnswers] = useState<Record<string, number | null>>({});
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState<string | null>(null);
  const [changed, setChanged] = useState(false);

  useEffect(() => {
    let live = true;
    attempt(() => getPaperPretest(orgId, classId)).then((res) => {
      if (!live) return;
      if (res.success && res.data) setForm(res.data);
      else setError(res.error ?? "Couldn't load the pre-test. Check your connection and try again.");
    });
    return () => {
      live = false;
    };
  }, [orgId, classId]);

  const close = () => {
    if (changed) router.refresh();
    onClose();
  };

  const missing = form ? form.questions.filter((q) => !(q.id in answers)).length : 0;
  const name = form?.learners.find((l) => l.enrollmentId === learner)?.name ?? "";

  const save = async () => {
    if (!form || !learner || missing) return;
    setBusy(true);
    setError(null);
    const res = await attempt(() => recordPaperPretest(orgId, classId, learner, answers));
    setBusy(false);
    if (!res.success || !res.data) {
      setError(res.error ?? "That didn't save. Check your connection and try again.");
      return;
    }
    setSaved(`Saved ${name}'s pre-test: ${res.data.score} of ${res.data.total}.`);
    setChanged(true);
    setForm({ ...form, learners: form.learners.filter((l) => l.enrollmentId !== learner) });
    setLearner("");
    setAnswers({});
  };

  return (
    <Drawer title="Enter a paper pre-test" description="For learners who took the pre-test on paper." onClose={close}>
      <p className="mt-2 text-sm text-[var(--ff-subtle)]">
        Pick the learner, then the letter they circled for each question. We score it, and it counts in the class&apos;s results
        like an online pre-test.{" "}
        <a href={`/api/network/pretest/${courseId}`} className="font-semibold text-[#0F1E45] underline underline-offset-4">
          Print the pre-test
        </a>
      </p>
      {saved && (
        <p role="status" className="mt-3 rounded-lg bg-[#E7F1E4] px-3 py-2 text-sm text-[#27562A]">
          {saved}
        </p>
      )}
      {error && (
        <div className="mt-3">
          <Notice>{error}</Notice>
        </div>
      )}
      {!form && !error && <p className="mt-4 text-sm text-[var(--ff-muted)]">Loading…</p>}
      {form && form.learners.length === 0 && (
        <p className="mt-4 text-sm text-[var(--ff-muted)]">Everyone in this class already has a pre-test score.</p>
      )}
      {form && form.learners.length > 0 && (
        <div className="mt-4 space-y-5">
          <label className="block text-sm font-semibold">
            Learner
            <select
              value={learner}
              onChange={(e) => {
                setLearner(e.target.value);
                setSaved(null);
              }}
              className="mt-1 block min-h-11 w-full rounded-lg border border-[var(--ff-line)] bg-white px-3 text-[15px] font-normal"
            >
              <option value="">Pick a learner</option>
              {form.learners.map((l) => (
                <option key={l.enrollmentId} value={l.enrollmentId}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>

          {learner && (
            <ol className="space-y-4">
              {form.questions.map((q, qi) => (
                <li key={q.id} className="rounded-lg border border-[var(--ff-line)] p-3">
                  <fieldset>
                    <legend className="text-sm font-semibold">
                      {qi + 1}. {q.prompt}
                    </legend>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {[...q.options.map((_, i) => i), null].map((v) => {
                        const on = q.id in answers && answers[q.id] === v;
                        return (
                          <button
                            key={v === null ? "blank" : v}
                            type="button"
                            aria-pressed={on}
                            title={v === null ? "Left blank" : q.options[v]}
                            onClick={() => setAnswers((a) => ({ ...a, [q.id]: v }))}
                            className={cn(
                              "min-h-11 min-w-11 rounded-lg border px-3 text-sm font-semibold",
                              on ? "border-[#0F1E45] bg-[#0F1E45] text-white" : "border-[#8C97B5] bg-white text-[#0F1E45] hover:bg-[#F0F3FA]"
                            )}
                          >
                            {v === null ? "Blank" : letter(v)}
                            {v !== null && <span className="sr-only">: {q.options[v]}</span>}
                          </button>
                        );
                      })}
                    </div>
                  </fieldset>
                </li>
              ))}
            </ol>
          )}

          {learner && (
            <div className="sticky bottom-0 -mx-1 flex flex-wrap items-center justify-between gap-3 bg-white px-1 py-3">
              <p className="text-sm text-[var(--ff-muted)]" aria-live="polite">
                {missing ? `${missing} question${missing === 1 ? "" : "s"} to go` : "Every question entered."}
              </p>
              <Button onClick={save} busy={busy} disabled={!!missing}>
                Save pre-test
              </Button>
            </div>
          )}
        </div>
      )}
    </Drawer>
  );
}
