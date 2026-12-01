"use client";

import { useState } from "react";
import { submitOrgRequest } from "@/lib/actions/network/org-requests";
import { attempt } from "@/lib/network/report-error";
import { Button, Field, Notice, Panel, inputClass } from "@/components/network/ui";

export function JoinNetworkForm() {
  const [form, setForm] = useState({
    orgName: "",
    contactName: "",
    contactEmail: "",
    audience: "",
    expected: "",
    about: "",
    website: "",
    agreed: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const expected = Number.parseInt(form.expected, 10);
      const res = await attempt(() =>
        submitOrgRequest({
          orgName: form.orgName,
          contactName: form.contactName,
          contactEmail: form.contactEmail,
          audience: form.audience,
          about: form.about,
          expectedLearners: Number.isFinite(expected) ? expected : undefined,
          agreed: form.agreed,
          website: form.website,
        })
      );
      if (!res.success) {
        setError(res.error ?? "That didn't send. Check your connection and try again.");
        return;
      }
      setSent(true);
    } finally {
      setBusy(false);
    }
  };

  if (sent) {
    return (
      <Panel className="p-6">
        <h2 className="text-xl font-bold tracking-tight">Thanks. We have your request.</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[var(--ff-muted)]">
          We&apos;ll email {form.contactEmail} after we&apos;ve read it, usually within a week.
        </p>
      </Panel>
    );
  }

  return (
    <Panel className="p-6">
      <h2 className="text-xl font-bold tracking-tight">Ask to join</h2>
      <form onSubmit={submit} className="mt-4 space-y-4">
        {error && <Notice>{error}</Notice>}
        <Field label="Organization name">
          <input className={inputClass} value={form.orgName} onChange={set("orgName")} required maxLength={120} />
        </Field>
        <Field label="Your name">
          <input className={inputClass} value={form.contactName} onChange={set("contactName")} required autoComplete="name" />
        </Field>
        <Field label="Your email">
          <input
            className={inputClass}
            type="email"
            value={form.contactEmail}
            onChange={set("contactEmail")}
            required
            autoComplete="email"
          />
        </Field>
        <Field label="Who you serve" hint="For example: fathers in South LA, or middle and high schoolers after school.">
          <input className={inputClass} value={form.audience} onChange={set("audience")} maxLength={200} />
        </Field>
        <Field label="About how many learners in your first year?">
          <input className={inputClass} type="number" min={0} inputMode="numeric" value={form.expected} onChange={set("expected")} />
        </Field>
        <Field label="Anything else we should know?" hint="Optional.">
          <textarea className={`${inputClass} min-h-24`} value={form.about} onChange={set("about")} maxLength={1500} />
        </Field>
        {/* People never see this field; bots fill it in. */}
        <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Website
            <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
          </label>
        </div>
        <label className="flex items-start gap-3 text-[15px] leading-snug">
          <input type="checkbox" className="mt-1 h-4 w-4" checked={form.agreed} onChange={set("agreed")} required />
          <span>I&apos;ve read the partner terms on this page, and I can speak for this organization.</span>
        </label>
        <Button type="submit" size="lg" busy={busy} className="w-full">
          Send request
        </Button>
      </form>
    </Panel>
  );
}
