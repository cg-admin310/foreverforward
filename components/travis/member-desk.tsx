"use client";

// Travis and the Path Forward intake, side by side. Answers given to Travis
// show up in the form as he saves them.

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, Field, Notice, Panel, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";
import { confirmBirthDate, deleteMyChat, saveIntakeDraft, submitIntake } from "@/lib/actions/travis-member";
import { INTAKE, missingRequired, type IntakeAnswers } from "@/lib/travis/intake";
import type { ChatMessage } from "@/lib/travis/types";
import { TravisChat } from "./chat";

export function MemberDesk({ firstName, messages, answers, sent }: { firstName: string; messages: ChatMessage[]; answers: IntakeAnswers; sent: boolean }) {
  const [tab, setTab] = useState<"travis" | "form">("travis");
  const [form, setForm] = useState(answers);
  const [submitted, setSubmitted] = useState(sent);
  const [chat, setChat] = useState({ key: 0, messages });
  const [state, setState] = useState<"idle" | "saving" | "saved" | "sending">("idle");
  const [error, setError] = useState<string | null>(null);
  const dirty = useRef<IntakeAnswers>({});
  const left = missingRequired(form).length;

  const set = (id: string, v: string) => {
    dirty.current[id] = v;
    setForm((f) => ({ ...f, [id]: v }));
    setState("idle");
  };
  async function save() {
    const changed = dirty.current;
    if (!Object.keys(changed).length) return;
    dirty.current = {};
    setState("saving");
    const r = await saveIntakeDraft(changed);
    if (r.success) setState("saved");
    else {
      dirty.current = { ...changed, ...dirty.current };
      setState("idle");
      setError(r.error);
    }
  }

  const sections = [...new Set(INTAKE.map((q) => q.section))];
  return (
    <div>
      <div className="mb-3 flex gap-1 rounded-lg bg-[#E3E8F3] p-1 lg:hidden" role="tablist" aria-label="Travis and your intake">
        {(["travis", "form"] as const).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={cn("min-h-11 flex-1 rounded-md text-sm font-semibold", tab === t && "bg-white shadow-sm")}>
            {t === "travis" ? "Travis" : "Your intake"}
          </button>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className={cn(tab === "travis" ? "block" : "hidden", "lg:block")}>
          <Panel className="flex h-[min(44rem,calc(100dvh-13rem))] min-h-[28rem] flex-col overflow-hidden lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-[var(--ff-line)] px-4 py-3">
              <p className="font-semibold">Travis</p>
              <button
                type="button"
                className="min-h-9 text-sm text-[var(--ff-muted)] underline-offset-4 hover:underline"
                onClick={async () => {
                  const r = await deleteMyChat();
                  if (r.success) setChat((c) => ({ key: c.key + 1, messages: [] }));
                  else setError(r.error);
                }}
              >
                Delete chat
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <TravisChat
                key={chat.key}
                endpoint="/api/travis/member"
                initial={chat.messages}
                placeholder="Ask Travis anything"
                intro={`Hey ${firstName}. I'm an AI assistant, not a person. I can answer questions about your program, your courses and what's coming up, or fill in your intake with you.`}
                suggestions={[left && !submitted ? "Help me fill out my intake." : "What should I work on next?", "Explain the chapter I'm on a different way.", "What's coming up on the calendar?"]}
                onEvent={(e) => {
                  if (e.t === "intake") setForm((f) => ({ ...f, ...e.answers, ...dirty.current }));
                }}
              />
            </div>
            <p className="border-t border-[var(--ff-line)] px-4 py-2 text-xs leading-relaxed text-[var(--ff-muted)]">
              Staff don&apos;t read this chat. If it sounds like someone may be in danger, Travis tells our team. In an emergency call 911. In a crisis, call or text 988.
            </p>
          </Panel>
        </div>

        <div className={cn(tab === "form" ? "block" : "hidden", "lg:block")}>
          <Panel className="p-5 sm:p-6">
            <h2 className="text-xl font-bold">Path Forward intake</h2>
            <p className="mt-1.5 text-[15px] text-[var(--ff-muted)]">
              {submitted
                ? "Sent. Your case manager has it. Change anything below and they'll see the update."
                : "About 10 minutes. It saves as you go, and only you see it until you press Send."}
            </p>
            <form
              className="mt-6 space-y-8"
              onSubmit={async (e) => {
                e.preventDefault();
                setError(null);
                setState("sending");
                dirty.current = {};
                const r = await submitIntake(form);
                setState("idle");
                if (r.success) setSubmitted(true);
                else setError(r.error);
              }}
            >
              {sections.map((s) => (
                <fieldset key={s} className="space-y-5">
                  <legend className="mb-3 text-lg font-semibold">{s}</legend>
                  {INTAKE.filter((q) => q.section === s).map((q) => {
                    const common = { value: form[q.id] ?? "", required: q.required, onBlur: save, className: inputClass };
                    return (
                      <Field key={q.id} label={q.required ? q.label : `${q.label} (optional)`} hint={q.why}>
                        {q.type === "long" ? (
                          <textarea {...common} rows={3} maxLength={q.max} onChange={(e) => set(q.id, e.target.value)} />
                        ) : q.type === "choice" ? (
                          <select {...common} onChange={(e) => set(q.id, e.target.value)}>
                            <option value="">Pick one</option>
                            {q.options!.map((o) => (
                              <option key={o}>{o}</option>
                            ))}
                          </select>
                        ) : (
                          <input {...common} type={q.type === "phone" ? "tel" : "text"} autoComplete={q.type === "phone" ? "tel" : undefined} maxLength={q.max} onChange={(e) => set(q.id, e.target.value)} />
                        )}
                      </Field>
                    );
                  })}
                </fieldset>
              ))}
              {error && <Notice>{error}</Notice>}
              <div className="flex flex-wrap items-center gap-4">
                <Button type="submit" size="lg" busy={state === "sending"}>
                  {submitted ? "Send update" : "Send to my case manager"}
                </Button>
                <p aria-live="polite" className="text-sm text-[var(--ff-muted)]">
                  {state === "saving" ? "Saving…" : state === "saved" ? "Saved." : left ? `${left} required ${left === 1 ? "answer" : "answers"} left` : ""}
                </p>
              </div>
            </form>
          </Panel>
        </div>
      </div>
    </div>
  );
}

export function BirthDateGate() {
  const router = useRouter();
  const [date, setDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <Panel className="max-w-md p-6">
      <h2 className="text-lg font-semibold">First, your birth date.</h2>
      <p className="mt-1.5 text-[15px] text-[var(--ff-muted)]">Travis is for adults in our programs, so we need it on file once.</p>
      <form
        className="mt-4 space-y-4"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          const r = await confirmBirthDate(date);
          setBusy(false);
          if (r.success) router.refresh();
          else setError(r.error);
        }}
      >
        <Field label="Birth date">
          <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className={inputClass} autoComplete="bday" />
        </Field>
        {error && <Notice>{error}</Notice>}
        <Button type="submit" busy={busy}>
          Continue
        </Button>
      </form>
    </Panel>
  );
}
