"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { FieldError, TextField } from "@/components/forms/fields";
import { cn } from "@/lib/utils";
import { getStarted, type GetStartedInput } from "@/lib/actions/get-started";

const REASONS = ["Better work or a new career", "Learning tech", "Support as a parent", "Something else"];

export function GetStartedForm() {
  const [f, setF] = useState<GetStartedInput>({ name: "", email: "", phone: "", reason: "", adult: false, website: "" });
  const [error, setError] = useState<{ text: string; field?: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const done = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (sent) done.current?.focus();
  }, [sent]);
  const set = (change: Partial<GetStartedInput>) => setF((x) => ({ ...x, ...change }));
  const at = (field: string) => (error?.field === field ? error.text : undefined);

  if (sent) {
    const byPhone = !f.email.trim();
    return (
      <div>
        <h2 ref={done} tabIndex={-1} className="text-2xl font-bold tracking-tight text-[#0F1E45] outline-none">{byPhone ? "We'll call you." : "Check your email."}</h2>
        {byPhone ? (
          <p className="mt-3 text-[#4A5677]">
            Someone from our team will call <strong className="text-[#0F1E45]">{f.phone.trim()}</strong> within a few business days. Rather not wait? Call <a href="tel:+13239707083" className="font-semibold text-[#0F1E45] underline underline-offset-4">(323) 970-7083</a>.
          </p>
        ) : (
          <>
            <p className="mt-3 text-[#4A5677]">
              We&apos;re sending a link to <strong className="text-[#0F1E45] [overflow-wrap:anywhere]">{f.email.trim()}</strong>. Open it to pick a time to talk and start your plan.
            </p>
            <p className="mt-3 text-[#4A5677]">
              Not there in a few minutes? Check your spam folder, or call <a href="tel:+13239707083" className="font-semibold text-[#0F1E45] underline underline-offset-4">(323) 970-7083</a>.
            </p>
          </>
        )}
        <button type="button" onClick={() => setSent(false)} className="mt-5 min-h-11 font-semibold text-[#0F1E45] underline underline-offset-4">{byPhone ? "Use a different number" : "Use a different email"}</button>
      </div>
    );
  }

  return (
    <form method="post"
      noValidate
      className="space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          const r = await getStarted(f);
          if (r.success) setSent(true);
          else {
            setError({ text: r.error, field: r.field });
            document.getElementById(`gs-${r.field}`)?.focus();
          }
        } catch {
          setError({ text: "That didn't send. Try again, or call (323) 970-7083." });
        }
        setBusy(false);
      }}
    >
      <TextField id="gs-name" label="Your name" required value={f.name} onChange={(e) => set({ name: e.target.value })} autoComplete="name" maxLength={120} error={at("name")} />
      <fieldset className="space-y-5">
        <legend className="text-sm font-medium text-[#0F1E45]">Email or phone. One is enough.</legend>
        <TextField id="gs-email" label="Email" showOptional={false} type="email" value={f.email} onChange={(e) => set({ email: e.target.value })} autoComplete="email" maxLength={200} error={at("email")} />
        <TextField id="gs-phone" label="Phone" showOptional={false} type="tel" value={f.phone} onChange={(e) => set({ phone: e.target.value })} autoComplete="tel" maxLength={40} hint="No email? We'll call you." error={at("phone")} />
      </fieldset>
      <fieldset aria-describedby={at("reason") ? "gs-reason-error" : undefined}>
        <legend className="mb-2 text-sm font-medium text-[#0F1E45]">What brings you here? <span className="ml-1 text-xs font-normal text-[var(--ff-muted)]">(required)</span></legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {REASONS.map((r, i) => (
            <label key={r} className={cn("flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-2.5 text-[15px] font-medium text-[#0F1E45]", f.reason === r ? "border-[#0F1E45] bg-[#FEF4E2]" : "border-[#CBD2E3] hover:border-[#0F1E45]")}>
              <input id={i === 0 ? "gs-reason" : undefined} type="radio" name="reason" value={r} checked={f.reason === r} onChange={() => set({ reason: r })} className="h-4 w-4 accent-[#0F1E45]" />
              {r}
            </label>
          ))}
        </div>
        {at("reason") && <FieldError id="gs-reason-error">{at("reason")}</FieldError>}
      </fieldset>
      <div>
        <label className="flex min-h-11 cursor-pointer items-center gap-3 text-[15px] text-[#0F1E45]">
          <input id="gs-adult" type="checkbox" checked={f.adult} onChange={(e) => set({ adult: e.target.checked })} aria-describedby={at("adult") ? "gs-adult-error" : undefined} className="h-5 w-5 accent-[#0F1E45]" />
          I&apos;m 18 or older.
        </label>
        {at("adult") && <FieldError id="gs-adult-error">{at("adult")}</FieldError>}
      </div>
      <input type="text" name="website" value={f.website} onChange={(e) => set({ website: e.target.value })} tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-px w-px" />
      {error && !["name", "email", "phone", "reason", "adult"].includes(error.field ?? "") && <p role="alert" className="text-sm font-medium text-destructive">{error.text}</p>}
      <button type="submit" disabled={busy} className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C] disabled:opacity-60 sm:w-auto">
        {busy ? "Sending" : "Get started"}
      </button>
      <p className="text-sm text-[#4A5677]">
        We only use this to help you. See our <Link href="/privacy" className="underline underline-offset-4">privacy page</Link>.
      </p>
    </form>
  );
}
