"use client";

// "Join the network" on /network: a short form to hear first when enrollment
// opens. Saves a lead through joinNetworkList; it does not make an account.

import { useState } from "react";
import { Check } from "lucide-react";
import { joinNetworkList } from "@/lib/actions/network/first-notice";
import { FIRST_NOTICE_OPTIONS } from "@/lib/data/learning-network";
import { Button, Field, Notice, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

type ForWhom = "me" | "teen" | "both";
const FOR: { id: ForWhom; label: string }[] = [
  { id: "me", label: "Me" },
  { id: "teen", label: "My teen" },
  { id: "both", label: "Both" },
];

export function FirstNoticeForm({ initialInterest }: { initialInterest?: string }) {
  const [interests, setInterests] = useState<string[]>(
    initialInterest && FIRST_NOTICE_OPTIONS.some((o) => o.id === initialInterest) ? [initialInterest] : []
  );
  const [forWhom, setForWhom] = useState<ForWhom>("me");
  const [form, setForm] = useState({ name: "", email: "", phone: "", zip: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await joinNetworkList({ ...form, forWhom, interests });
      if (!res.success) {
        setError(res.error);
        return;
      }
      setSent(true);
    } catch {
      setError("That didn't send. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div className="rounded-2xl bg-white ff-light p-7 text-[#0F1E45] shadow-xl" role="status">
        <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[#F2A93B]">
          <Check className="h-6 w-6 text-[#0F1E45]" aria-hidden />
        </span>
        <h3 className="mt-4 text-2xl font-bold tracking-tight">You&apos;re in.</h3>
        <p className="mt-2 text-[15px] leading-relaxed text-[#33405F]">
          We&apos;ll email {form.email} when enrollment opens, before we post it anywhere else.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="rounded-2xl bg-white ff-light p-6 text-[#0F1E45] shadow-xl sm:p-7">
      <div className="space-y-4">
        {error && <Notice>{error}</Notice>}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Your name">
            <input className={inputClass} value={form.name} onChange={set("name")} required autoComplete="name" maxLength={120} />
          </Field>
          <Field label="Email">
            <input className={inputClass} type="email" value={form.email} onChange={set("email")} required autoComplete="email" />
          </Field>
          <Field label="Phone" hint="Optional. For a text when a class opens.">
            <input className={inputClass} type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" maxLength={40} />
          </Field>
          <Field label="ZIP code" hint="Optional. So we know what's near you.">
            <input className={inputClass} inputMode="numeric" value={form.zip} onChange={set("zip")} autoComplete="postal-code" maxLength={10} />
          </Field>
        </div>

        <fieldset>
          <legend className="text-sm font-semibold">Tell me first about</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {FIRST_NOTICE_OPTIONS.map((o) => {
              const on = interests.includes(o.id);
              return (
                <label
                  key={o.id}
                  className={cn(
                    "inline-flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#0F1E45]",
                    on ? "border-[#0F1E45] bg-[#0F1E45] text-white ff-dark" : "border-[#C2CADD] text-[#33405F] hover:border-[#0F1E45]/60"
                  )}
                >
                  <input
                    type="checkbox"
                    className="sr-only"
                    checked={on}
                    onChange={(e) => setInterests((l) => (e.target.checked ? [...l, o.id] : l.filter((x) => x !== o.id)))}
                  />
                  {on && <Check className="h-3.5 w-3.5" aria-hidden />}
                  {o.label}
                </label>
              );
            })}
          </div>
        </fieldset>

        <fieldset>
          <legend className="text-sm font-semibold">Who&apos;s it for?</legend>
          <div className="mt-2 inline-flex rounded-xl border border-[#C2CADD] p-1">
            {FOR.map((f) => (
              <label
                key={f.id}
                className={cn(
                  "cursor-pointer rounded-lg px-4 py-2 text-sm font-semibold has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-[#0F1E45]",
                  forWhom === f.id ? "bg-[#F2A93B] text-[#0F1E45]" : "text-[#33405F]"
                )}
              >
                <input type="radio" name="for" className="sr-only" checked={forWhom === f.id} onChange={() => setForWhom(f.id)} />
                {f.label}
              </label>
            ))}
          </div>
          {forWhom !== "me" && (
            <p className="mt-2 text-sm text-[#4A5677]">Sign up as the parent or guardian. Teens join a class with your OK.</p>
          )}
        </fieldset>

        {/* People never see this field; bots fill it in. */}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Website
            <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
          </label>
        </div>

        <Button type="submit" size="lg" busy={busy} className="w-full">
          Join the network
        </Button>
        <p className="text-center text-xs text-[#4A5677]">Free. No account needed. We only email about classes.</p>
      </div>
    </form>
  );
}
