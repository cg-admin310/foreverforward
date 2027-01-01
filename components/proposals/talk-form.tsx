"use client";

// The reply form on a proposal page. The tier and extras picked in "Build the
// partnership" carry in; the company can change them here.

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { requestPartnerTalk } from "@/lib/actions/proposals";
import { TIERS } from "@/lib/proposals/shared";
import type { Proposal, ProposalAddOn, TierId } from "@/lib/proposals/types";

const label = "mb-1.5 block text-sm font-semibold text-white";
const field =
  "w-full rounded-xl border border-white/20 bg-white/[0.04] px-4 py-3 text-white placeholder:text-white/70 focus:border-[#FFC85C] focus:outline-none focus:ring-2 focus:ring-[#FFC85C]/40";

export function TalkForm({
  proposal: p,
  tier,
  tiers,
  picked,
  addOns,
  onTier,
}: {
  proposal: Proposal;
  tier: TierId;
  tiers: TierId[];
  picked: string[];
  addOns: ProposalAddOn[];
  onTier: (t: TierId) => void;
}) {
  const [form, setForm] = useState({ name: "", email: "", role: "", message: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  if (sent) {
    return (
      <div role="status" className="rounded-2xl border border-[#FFC85C]/40 bg-[#FFC85C]/[0.06] p-8 text-center">
        <CheckCircle2 className="mx-auto h-10 w-10 text-[#FFC85C]" aria-hidden />
        <p className="mt-4 text-xl font-semibold text-white">Thank you. TJ will reply within two business days.</p>
        <p className="mx-auto mt-2 max-w-md leading-relaxed text-white/75">He&apos;ll suggest a time for a short call, at an hour that works in your time zone.</p>
      </div>
    );
  }

  return (
    <form method="post"
      noValidate
      className="space-y-5 rounded-2xl border border-white/15 bg-white/[0.03] p-6 sm:p-8"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          const res = await requestPartnerTalk({
            key: p.key,
            name: form.name,
            email: form.email,
            role: form.role || undefined,
            message: form.message || undefined,
            website: form.website,
            tier,
            addOns: picked,
          });
          if (res.success) setSent(true);
          else setError(res.error);
        } catch {
          setError("That didn't go through. Please try again, or email TJ directly.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="text-lg font-semibold text-white">Start the conversation</p>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="pt-name" className={label}>
            Your name
          </label>
          <input id="pt-name" className={field} value={form.name} onChange={set("name")} autoComplete="name" required />
        </div>
        <div>
          <label htmlFor="pt-email" className={label}>
            Work email
          </label>
          <input id="pt-email" type="email" className={field} value={form.email} onChange={set("email")} autoComplete="email" required />
        </div>
      </div>
      <div>
        <label htmlFor="pt-role" className={label}>
          Your role at {p.company} <span className="font-normal text-white/60">(optional)</span>
        </label>
        <input id="pt-role" className={field} value={form.role} onChange={set("role")} autoComplete="organization-title" />
      </div>
      <div>
        <label htmlFor="pt-tier" className={label}>
          Starting point
        </label>
        <select id="pt-tier" className={field} value={tier} onChange={(e) => onTier(e.target.value as TierId)}>
          {tiers.map((id) => (
            <option key={id} value={id} className="bg-[#0F1E45] ff-dark text-white">
              {TIERS[id].name}: {TIERS[id].printers(p.printer.modelName)}
            </option>
          ))}
        </select>
        {picked.length > 0 && (
          <p className="mt-2 text-sm text-white/70">
            With: {picked.map((id) => addOns.find((a) => a.id === id)?.label ?? id).join(", ")}
          </p>
        )}
      </div>
      <div>
        <label htmlFor="pt-message" className={label}>
          Anything we should know <span className="font-normal text-white/60">(optional)</span>
        </label>
        <textarea id="pt-message" rows={4} className={field} value={form.message} onChange={set("message")} placeholder="Questions, timing, who else should be on the call…" />
      </div>
      {/* Left empty by people; bots fill it. */}
      <div className="hidden" aria-hidden>
        <label htmlFor="pt-website">Website</label>
        <input id="pt-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
      </div>
      {error && (
        <p role="alert" className="rounded-xl border border-[#F97066]/40 bg-[#F97066]/10 px-4 py-3 text-sm font-medium text-[#FDA29B]">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={busy || !form.name.trim() || !form.email.trim()}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-6 font-semibold text-[#0F1E45] disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
      >
        {busy && <Loader2 className="h-5 w-5 animate-spin" aria-hidden />}
        {busy ? "Sending…" : p.cta}
      </button>
    </form>
  );
}
