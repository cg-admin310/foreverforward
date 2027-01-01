"use client";

// The intake, one question at a time. Answers save as they go; the last
// screen shows everything back before it's sent.

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Check, MessageCircle } from "lucide-react";
import { Button, Notice, ProgressBar, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";
import { saveAnswers, sendIntake } from "@/lib/actions/travis-client";
import { INTAKE, missingRequired, type IntakeAnswers } from "@/lib/travis/intake";
import type { Via } from "@/lib/travis/client";

export function IntakeFlow({ via, answers, setAnswers, sent, onSent, onClose, onAsk }: {
  via: Via;
  answers: IntakeAnswers;
  setAnswers: (change: IntakeAnswers) => void;
  sent: boolean;
  onSent: () => void;
  onClose: () => void;
  onAsk: (text: string) => void;
}) {
  // Picks up at the first question they haven't reached; straight to the review if it's all there.
  const [at, setAt] = useState(() => {
    const i = INTAKE.findIndex((q) => (q.required ? !answers[q.id] : answers[q.id] === undefined));
    return i === -1 || !missingRequired(answers).length ? INTAKE.length : i;
  });
  const [reviewing, setReviewing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const unsaved = useRef<IntakeAnswers>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const q = INTAKE[at];
  const value = q ? (answers[q.id] ?? "") : "";

  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = true;
  }, [at]);

  async function save(change: IntakeAnswers) {
    unsaved.current = { ...unsaved.current, ...change };
    const batch = unsaved.current;
    unsaved.current = {};
    const r = await saveAnswers(via, batch);
    if (r.success) setError(null);
    else {
      unsaved.current = { ...batch, ...unsaved.current };
      setError(r.error);
    }
  }

  function next(v = value) {
    const said = v.trim();
    if (q.required && !said) return setError("We need this one to get started.");
    setError(null);
    setAnswers({ [q.id]: said });
    void save({ [q.id]: said });
    // Someone fixing one answer from the review goes straight back to it.
    setAt(reviewing ? INTAKE.length : at + 1);
  }

  async function send() {
    const left = missingRequired(answers);
    if (left.length) {
      setError(null);
      setReviewing(true);
      return setAt(INTAKE.indexOf(left[0]));
    }
    setBusy(true);
    const r = await sendIntake(via, answers);
    setBusy(false);
    if (r.success) onSent();
    else setError(r.error);
  }

  if (!q) {
    return (
      <div>
        <h2 ref={heading} tabIndex={-1} className="text-2xl font-bold tracking-tight outline-none">
          {sent ? "Your intake" : "Does this look right?"}
        </h2>
        <p className="mt-1.5 text-[var(--ff-muted)]">{sent ? "Change anything and send it again. Your case manager sees the update." : "Tap an answer to change it. Then send it to your case manager."}</p>
        <ul className="mt-5 divide-y divide-[var(--ff-line)] border-y border-[var(--ff-line)]">
          {INTAKE.map((x, i) => (
            <li key={x.id}>
              <button type="button" onClick={() => { setReviewing(true); setAt(i); }} className="block w-full py-3.5 text-left hover:bg-[#0F1E45]/[0.03]">
                <span className="block text-sm text-[var(--ff-muted)]">{x.label}</span>
                <span className={cn("mt-0.5 block whitespace-pre-wrap [overflow-wrap:anywhere]", answers[x.id] ? "font-medium" : x.required ? "font-medium text-[#A3301F]" : "text-[var(--ff-muted)]")}>
                  {answers[x.id] || (x.required ? "Still needed" : "Skipped")}
                </span>
              </button>
            </li>
          ))}
        </ul>
        {error && <div className="mt-4"><Notice>{error}</Notice></div>}
        <div className="mt-6 flex flex-wrap gap-3">
          <Button size="lg" busy={busy} onClick={send}>{sent ? "Send update" : "Send to my case manager"}</Button>
          <Button size="lg" variant="ghost" onClick={onClose}>Finish later</Button>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4 text-sm text-[var(--ff-muted)]">
        <button type="button" onClick={() => (reviewing ? setAt(INTAKE.length) : at === 0 ? onClose() : setAt(at - 1))} className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 hover:text-[var(--ff-ink)]">
          <ArrowLeft className="h-4 w-4" aria-hidden /> Back
        </button>
        <span>{at + 1} of {INTAKE.length}</span>
      </div>
      <div className="mt-1 flex"><ProgressBar percent={Math.round((100 * at) / INTAKE.length)} /></div>

      <form method="post" className="mt-8" onSubmit={(e) => { e.preventDefault(); next(); }}>
        <h2 ref={heading} tabIndex={-1} id="intake-q" className="text-2xl font-bold leading-snug tracking-tight outline-none sm:text-[28px]">{q.label}</h2>
        <p id="intake-why" className="mt-2 text-[var(--ff-muted)]">{q.why}</p>
        <div className="mt-5">
          {q.type === "choice" ? (
            <ul className="space-y-2.5" aria-labelledby="intake-q">
              {q.options!.map((o) => (
                <li key={o}>
                  <button
                    type="button"
                    aria-pressed={value === o}
                    onClick={() => next(o)}
                    className={cn("flex min-h-[3.25rem] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left font-medium", value === o ? "border-[#0F1E45] bg-[#FEF4E2]" : "border-[#6B7695] bg-white hover:border-[#0F1E45] hover:bg-[#F5F7FC]")}
                  >
                    {o}
                    {value === o && <Check className="h-5 w-5 shrink-0" aria-hidden />}
                  </button>
                </li>
              ))}
            </ul>
          ) : q.type === "long" ? (
            <textarea key={q.id} aria-labelledby="intake-q" aria-describedby="intake-why" value={value} onChange={(e) => setAnswers({ [q.id]: e.target.value })} rows={5} maxLength={q.max} className={cn(inputClass, "text-base")} />
          ) : (
            <input
              key={q.id}
              aria-labelledby="intake-q"
              aria-describedby="intake-why"
              value={value}
              onChange={(e) => setAnswers({ [q.id]: e.target.value })}
              type={q.type === "phone" ? "tel" : "text"}
              autoComplete={q.type === "phone" ? "tel" : q.id === "preferred_name" ? "given-name" : "off"}
              maxLength={q.max}
              className={cn(inputClass, "min-h-12 text-base")}
            />
          )}
        </div>
        {error && <div className="mt-4" role="alert"><Notice>{error}</Notice></div>}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {q.type !== "choice" && <Button type="submit" size="lg">{reviewing ? "Save" : "Next"}</Button>}
          {!q.required && !value && <Button size="lg" variant="ghost" onClick={() => next("")}>Skip</Button>}
          <button type="button" onClick={() => onAsk(`Help me answer this one: "${q.label}"`)} className="inline-flex min-h-11 items-center gap-2 font-medium text-[var(--ff-secondary)] underline-offset-4 hover:underline">
            <MessageCircle className="h-4 w-4" aria-hidden /> Get Travis to help
          </button>
        </div>
      </form>
    </div>
  );
}
