"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { requestSponsorshipPacket } from "@/lib/actions/sponsorship";
import { SPONSOR_GROUPS, SPONSOR_OPTIONS, SPONSOR_ROLES, SPONSOR_TIMEFRAMES } from "@/lib/data/sponsorship";

const label = "mb-1.5 block text-sm font-semibold text-[#0F1E45]";
const field =
  "w-full rounded-xl border border-[#CBD2E3] bg-white ff-light px-4 py-3 text-[#0F1E45] placeholder:text-[#8A94AE] focus:border-[#0F1E45] focus:outline-none focus:ring-2 focus:ring-[#F2A93B]/40";

export function SponsorRequestForm({ initial, initialRole = "" }: { initial: string[]; initialRole?: string }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    organization: "",
    role: initialRole,
    deadline: "",
    timeframe: "",
    message: "",
    website: "",
  });
  const [interests, setInterests] = useState<string[]>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));
  const toggle = (id: string) => setInterests((xs) => (xs.includes(id) ? xs.filter((x) => x !== id) : [...xs, id]));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await requestSponsorshipPacket({
        ...form,
        phone: form.phone || undefined,
        organization: form.organization || undefined,
        message: form.message || undefined,
        deadline: form.deadline || undefined,
        interests,
      });
      if (res.success) setSent(true);
      else setError(res.error);
    } catch {
      setError("That didn't go through, and nothing was sent. Please try again, or email us.");
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <div role="status" className="mt-10 rounded-3xl border border-[#F2A93B]/40 bg-[#FEF8EC] ff-light p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#0F1E45]" aria-hidden />
        <p className="mt-4 text-xl font-semibold text-[#0F1E45]">Thank you. Your request is in.</p>
        <p className="mx-auto mt-2 max-w-md leading-relaxed text-[var(--ff-muted)]">
          We&apos;ll email you the sponsorship packet, usually within two business days, and set up a short call if
          you&apos;d like one.
        </p>
      </div>
    );
  }

  return (
    <form method="post" onSubmit={submit} className="mt-10 space-y-7" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="sp-name" className={label}>
            Your name
          </label>
          <input id="sp-name" className={field} value={form.name} onChange={set("name")} autoComplete="name" required />
        </div>
        <div>
          <label htmlFor="sp-email" className={label}>
            Email
          </label>
          <input id="sp-email" type="email" className={field} value={form.email} onChange={set("email")} autoComplete="email" required />
        </div>
        <div>
          <label htmlFor="sp-phone" className={label}>
            Phone <span className="font-normal text-[var(--ff-muted)]">(optional)</span>
          </label>
          <input id="sp-phone" type="tel" className={field} value={form.phone} onChange={set("phone")} autoComplete="tel" />
        </div>
        <div>
          <label htmlFor="sp-org" className={label}>
            Organization <span className="font-normal text-[var(--ff-muted)]">(optional)</span>
          </label>
          <input id="sp-org" className={field} value={form.organization} onChange={set("organization")} autoComplete="organization" />
        </div>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="sp-role" className={label}>
            You are
          </label>
          <select id="sp-role" className={field} value={form.role} onChange={set("role")} required>
            <option value="">Choose one</option>
            {SPONSOR_ROLES.map((r) => (
              <option key={r.id} value={r.id}>
                {r.label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="sp-when" className={label}>
            When you&apos;d like to give
          </label>
          <select id="sp-when" className={field} value={form.timeframe} onChange={set("timeframe")} required>
            <option value="">Choose one</option>
            {SPONSOR_TIMEFRAMES.map((t) => (
              <option key={t.id} value={t.id}>
                {t.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <fieldset>
        <legend className={label}>
          What you&apos;d like to sponsor <span className="font-normal text-[var(--ff-muted)]">(pick any, or none if you&apos;re not sure)</span>
        </legend>
        <div className="mt-2 space-y-5">
          {SPONSOR_GROUPS.map((g) => (
            <div key={g.id}>
              <p className="text-xs font-semibold text-[var(--ff-muted)]">{g.title}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {SPONSOR_OPTIONS.filter((o) => o.group === g.id).map((o) => {
                  const on = interests.includes(o.id);
                  return (
                    <button
                      key={o.id}
                      type="button"
                      aria-pressed={on}
                      onClick={() => toggle(o.id)}
                      className={cn(
                        "rounded-full border px-3.5 py-2 text-sm font-medium transition-colors",
                        on
                          ? "border-[#0F1E45] bg-[#0F1E45] ff-dark text-white"
                          : "border-[#CBD2E3] text-[#0F1E45] hover:border-[#0F1E45]/60"
                      )}
                    >
                      {o.name}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </fieldset>

      {(form.role === "foundation" || form.role === "agency" || interests.includes("grant")) && (
        <div>
          <label htmlFor="sp-deadline" className={label}>
            Grant or giving deadline <span className="font-normal text-[var(--ff-muted)]">(optional)</span>
          </label>
          <input id="sp-deadline" className={field} value={form.deadline} onChange={set("deadline")} placeholder="For example, March 15" />
        </div>
      )}

      <div>
        <label htmlFor="sp-message" className={label}>
          Anything we should know <span className="font-normal text-[var(--ff-muted)]">(optional)</span>
        </label>
        <textarea
          id="sp-message"
          rows={4}
          className={field}
          value={form.message}
          onChange={set("message")}
          placeholder="A grant deadline, a neighborhood you care about, a learner you have in mind…"
        />
      </div>

      {/* Left empty by people; bots fill it. */}
      <div className="hidden" aria-hidden>
        <label htmlFor="sp-website">Website</label>
        <input id="sp-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-[#B42318]/30 bg-[#FEF3F2] ff-light px-4 py-3 text-sm font-medium text-[#B42318]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={busy || !form.name.trim() || !form.email.trim() || !form.role || !form.timeframe}
        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-7 py-4 font-semibold text-[#0F1E45] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
        {busy ? "Sending…" : "Request the packet"}
      </button>
    </form>
  );
}
