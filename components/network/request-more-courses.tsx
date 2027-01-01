"use client";

// For a partner already in the network: ask Forever Forward for another
// course, or for one of our instructors to lead a class. Admins only. It
// reaches Forever Forward by email.

import { useState } from "react";
import { requestMoreCourses } from "@/lib/actions/network/org-requests";
import { attempt } from "@/lib/network/report-error";
import { Button, Field, Notice, Panel, inputClass } from "@/components/network/ui";
import { RequestCoursePicker } from "@/components/network/request-course-picker";
import { LEAD_OPTIONS, type LeadPreference } from "@/lib/network/org-requests";
import { cn } from "@/lib/utils";

export function RequestMoreCourses({ orgId }: { orgId: string }) {
  const [courses, setCourses] = useState<string[]>([]);
  const [lead, setLead] = useState<LeadPreference | "">("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await attempt(() => requestMoreCourses({ orgId, courses, lead: lead || undefined, note }));
      if (!res.success) {
        setError(res.error ?? "That didn't send. Check your connection and try again.");
        return;
      }
      setSent(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="more-courses">
      <h2 id="more-courses" className="text-lg font-bold tracking-tight">
        Ask for more courses
      </h2>
      <p className="mb-3 text-sm text-[var(--ff-muted)]">
        Want another course for your members, or a Forever Forward instructor to lead a class? Tell us here. We reply by
        email, usually within a week, with the training and a quote.
      </p>
      <Panel className="p-5">
        {sent ? (
          <div>
            <p className="font-semibold">Sent. We have your request.</p>
            <p className="mt-1 text-sm text-[var(--ff-muted)]">We&apos;ll reply to your email, usually within a week.</p>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setSent(false);
                setCourses([]);
                setLead("");
                setNote("");
              }}
            >
              Ask for something else
            </Button>
          </div>
        ) : (
          <form method="post" onSubmit={submit} className="space-y-5">
            {error && <Notice>{error}</Notice>}
            <fieldset>
              <legend className="text-sm font-semibold">Which courses?</legend>
              <div className="mt-2">
                <RequestCoursePicker value={courses} onChange={setCourses} />
              </div>
            </fieldset>
            <fieldset>
              <legend className="text-sm font-semibold">Who should lead them?</legend>
              <p className="text-xs text-[var(--ff-muted)]">For courses taught as a class. Self-paced courses need no instructor.</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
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
                      name="more-lead"
                      className="mt-1 h-4 w-4 shrink-0"
                      checked={lead === o.value}
                      onChange={() => setLead(o.value)}
                    />
                    <span>
                      <span className="block font-semibold">{o.title}</span>
                      <span className="block text-sm text-[var(--ff-muted)]">{o.body}</span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <Field label="Anything else?" hint="Optional. Dates, how many learners, where the class would meet.">
              <textarea className={`${inputClass} min-h-20`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1500} />
            </Field>
            <Button type="submit" busy={busy}>
              Send request
            </Button>
          </form>
        )}
      </Panel>
    </section>
  );
}
