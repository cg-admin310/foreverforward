"use client";

// "Get on the list": someone says they're interested in a course's next
// class. The org's admins and instructors see it in Manage > Classes.

import { useState } from "react";
import { CalendarClock, Check } from "lucide-react";
import { submitInterest } from "@/lib/actions/network/interest";
import { attempt } from "@/lib/network/report-error";
import { startsLabel, type InterestCourse } from "@/lib/network/interest";
import { Button, Field, Notice, Panel, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

export function InterestForm({
  orgSlug,
  orgName,
  courses,
  initialCourse,
}: {
  orgSlug: string;
  orgName: string;
  courses: InterestCourse[];
  initialCourse?: string;
}) {
  const [offeringId, setOfferingId] = useState(
    courses.find((c) => c.offeringId === initialCourse || c.courseSlug === initialCourse)?.offeringId ?? courses[0]?.offeringId ?? ""
  );
  const [classId, setClassId] = useState("");
  const [forTeen, setForTeen] = useState(false);
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", learnerFirstName: "", note: "", website: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const course = courses.find((c) => c.offeringId === offeringId) ?? null;
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await attempt(() =>
      submitInterest({ orgSlug, offeringId, classId: classId || undefined, forTeen, ...form })
    );
    setBusy(false);
    if (!res.success) {
      setError(res.error ?? "That didn't send. Check your connection and try again.");
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <Panel className="p-6">
        <Check className="h-8 w-8 text-[#27562A]" aria-hidden />
        <h2 className="mt-3 text-xl font-bold tracking-tight text-[#0F1E45]">You&apos;re on the list.</h2>
        <p className="mt-2 text-[15px] leading-relaxed text-[var(--ff-muted)]">
          When the next {course?.title ?? ""} class is set, {orgName} will email {form.email} an invitation with everything you
          need to start.
        </p>
      </Panel>
    );
  }

  if (courses.length === 0) {
    return <Notice>{orgName} doesn&apos;t have a course open right now. Check back later.</Notice>;
  }

  return (
    <form method="post" onSubmit={submit} className="space-y-5">
      {error && <Notice>{error}</Notice>}

      <fieldset>
        <legend className="text-sm font-semibold text-[#0F1E45]">Course</legend>
        <div className="mt-2 grid gap-2">
          {courses.map((c) => (
            <label
              key={c.offeringId}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-lg border bg-white p-3 transition-colors",
                c.offeringId === offeringId ? "border-[#0F1E45] ring-1 ring-[#0F1E45]" : "border-[#D5DBEA] hover:border-[#9AA6C4]"
              )}
            >
              <input
                type="radio"
                name="course"
                className="mt-1 h-4 w-4 shrink-0"
                checked={c.offeringId === offeringId}
                onChange={() => {
                  setOfferingId(c.offeringId);
                  setClassId("");
                }}
              />
              <span className="min-w-0">
                <span className="block font-semibold text-[#0F1E45]">{c.title}</span>
                <span className="mt-0.5 flex items-center gap-1.5 text-sm text-[var(--ff-muted)]">
                  <CalendarClock className="h-4 w-4 shrink-0" aria-hidden />
                  Next class: {c.upcoming[0] ? startsLabel(c.upcoming[0].startsOn).replace(/^Starts /, "") : "date to be announced"}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {course && course.upcoming.length > 1 && (
        <Field label="Which class?">
          <select className={inputClass} value={classId} onChange={(e) => setClassId(e.target.value)}>
            <option value="">Whichever starts next</option>
            {course.upcoming.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}: {startsLabel(u.startsOn)}
                {u.scheduleNote ? ` (${u.scheduleNote})` : ""}
              </option>
            ))}
          </select>
        </Field>
      )}

      <fieldset>
        <legend className="text-sm font-semibold text-[#0F1E45]">Who is it for?</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {[
            { teen: false, label: "Me (18 or older)" },
            { teen: true, label: "My teen (13 to 17)" },
          ].map((o) => (
            <label
              key={o.label}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border bg-white px-3 text-[15px]",
                forTeen === o.teen ? "border-[#0F1E45] ring-1 ring-[#0F1E45]" : "border-[#D5DBEA]"
              )}
            >
              <input type="radio" name="who" className="h-4 w-4" checked={forTeen === o.teen} onChange={() => setForTeen(o.teen)} />
              {o.label}
            </label>
          ))}
        </div>
      </fieldset>

      {forTeen && (
        <Field label="Your teen's first name">
          <input className={inputClass} value={form.learnerFirstName} onChange={set("learnerFirstName")} required maxLength={60} />
        </Field>
      )}
      <Field label={forTeen ? "Your name (parent or guardian)" : "Your name"}>
        <input className={inputClass} value={form.fullName} onChange={set("fullName")} required autoComplete="name" maxLength={120} />
      </Field>
      <Field label="Email" hint="We'll send the class invitation here.">
        <input className={inputClass} type="email" value={form.email} onChange={set("email")} required autoComplete="email" />
      </Field>
      <Field label="Phone" hint="Optional. Only used to reach you about the class.">
        <input className={inputClass} type="tel" value={form.phone} onChange={set("phone")} autoComplete="tel" maxLength={40} />
      </Field>
      <Field label="Anything we should know?" hint="Optional. For example, the days or times that work for you.">
        <textarea className={`${inputClass} min-h-20`} value={form.note} onChange={set("note")} maxLength={1000} />
      </Field>
      {/* People never see this field; bots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>
          Website
          <input tabIndex={-1} autoComplete="off" value={form.website} onChange={set("website")} />
        </label>
      </div>
      <Button type="submit" variant="primary" size="lg" busy={busy} className="w-full">
        Get on the list
      </Button>
      <p className="text-xs leading-relaxed text-[var(--ff-subtle)]">
        We only use this to contact you about classes. {forTeen ? "Your teen gets their own invitation once a class is set, and you'll be asked for your OK." : ""}{" "}
        <a href="/privacy" className="underline underline-offset-4">Privacy policy</a>
      </p>
    </form>
  );
}
