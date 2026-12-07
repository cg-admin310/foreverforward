"use client";

import { useState } from "react";
import { submitOrgRequest } from "@/lib/actions/network/org-requests";
import { attempt } from "@/lib/network/report-error";
import { Button, Field, Notice, Panel, inputClass } from "@/components/network/ui";
import { LEAD_OPTIONS, REQUEST_COURSES, type LeadPreference } from "@/lib/network/org-requests";
import { cn } from "@/lib/utils";

export function JoinNetworkForm({ initialLead }: { initialLead?: LeadPreference }) {
  const [lead, setLead] = useState<LeadPreference | "">(initialLead ?? "");
  const [courses, setCourses] = useState<string[]>([]);
  const [wantsHeadsets, setWantsHeadsets] = useState(false);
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
          lead: lead || undefined,
          courses,
          wantsHeadsets,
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
        <fieldset>
          <legend className="text-sm font-semibold">Who should lead your classes?</legend>
          <div className="mt-2 grid gap-2">
            {LEAD_OPTIONS.map((o) => (
              <label
                key={o.value}
                className={cn(
                  "flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors",
                  lead === o.value ? "border-[#0F1E45] bg-[#F5F7FC]" : "border-[#D5DBEA] hover:border-[#9AA6C4]"
                )}
              >
                <input
                  type="radio"
                  name="lead"
                  className="mt-1 h-4 w-4 shrink-0"
                  checked={lead === o.value}
                  onChange={() => setLead(o.value)}
                  required
                />
                <span>
                  <span className="block font-semibold">{o.title}</span>
                  <span className="block text-sm text-[var(--ff-muted)]">{o.body}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="text-sm font-semibold">Which courses?</legend>
          <div className="mt-2 grid gap-2">
            {REQUEST_COURSES.map((c) => (
              <label key={c.slug} className="flex cursor-pointer items-start gap-3 text-[15px]">
                <input
                  type="checkbox"
                  className="mt-1 h-4 w-4 shrink-0"
                  checked={courses.includes(c.slug)}
                  onChange={(e) =>
                    setCourses((list) => (e.target.checked ? [...list, c.slug] : list.filter((x) => x !== c.slug)))
                  }
                />
                <span>
                  <span className="font-semibold">{c.title}</span>{" "}
                  <span className="text-[var(--ff-muted)]">{c.who}</span>
                </span>
              </label>
            ))}
            <label className="flex cursor-pointer items-start gap-3 text-[15px]">
              <input
                type="checkbox"
                className="mt-1 h-4 w-4 shrink-0"
                checked={wantsHeadsets}
                onChange={(e) => setWantsHeadsets(e.target.checked)}
              />
              <span>
                <span className="font-semibold">Headset practice</span>{" "}
                <span className="text-[var(--ff-muted)]">A virtual data center on Quest headsets, run by the instructor</span>
              </span>
            </label>
          </div>
        </fieldset>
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
