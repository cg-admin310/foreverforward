"use client";

// One form for each thing a case manager can send or save. Travis fills
// them in as drafts; case managers can also open them empty.

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { AppointmentPayload, CheckinPayload, EmailPayload, LinkPayload, ReminderPayload, StepsPayload, TravisAction } from "@/lib/travis/types";

const field = "mt-1 w-full rounded-lg border border-[#CBD2E3] bg-white px-3 py-2 text-sm text-[#0F1E45] focus:border-[#0F1E45] focus:outline-none focus:ring-2 focus:ring-[#0F1E45]/20";
const label = "block text-sm font-medium text-[#0F1E45]";

export const EMPTY = {
  email: { subject: "", body: "" } as EmailPayload,
  appointment: { title: "", kind: "call", date: "", time: "", minutes: 30, location: "", message: "" } as AppointmentPayload,
  checkin: { checkin_type: "weekly", notes: "", action_items: [], follow_up_date: null } as CheckinPayload,
  link: { ask: "intake", note: "" } as LinkPayload,
  reminder: { date: "", time: "09:00", subject: "", body: "" } as ReminderPayload,
  steps: { steps: [{ text: "", due_on: null }] } as StepsPayload,
};

const TITLE = { email: "Email", appointment: "Appointment", checkin: "Check-in note", link: "Private page", reminder: "Reminder", steps: "Next steps" } as const;
const GO = { email: "Send email", appointment: "Book and confirm", checkin: "Save note", link: "Send it", reminder: "Set reminder", steps: "Add steps" } as const;
const BUSY = { email: "Sending", appointment: "Booking", checkin: "Saving", link: "Sending", reminder: "Saving", steps: "Adding" } as const;

export function ActionForm({
  kind,
  personName,
  initial,
  drafted,
  onGo,
  onCancel,
}: {
  kind: TravisAction["kind"];
  personName: string;
  initial: TravisAction["payload"];
  /** Travis wrote it (rather than the person starting it empty). */
  drafted: boolean;
  /** Returns an error to show, or null when it worked. */
  onGo: (payload: object) => Promise<string | null>;
  onCancel: () => Promise<void> | void;
}) {
  const [value, setValue] = useState<Record<string, unknown>>(initial as unknown as Record<string, unknown>);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string, v: unknown) => setValue((x) => ({ ...x, [k]: v }));
  const steps = (value.steps as StepsPayload["steps"] | undefined) ?? [];
  const setStep = (i: number, change: Partial<StepsPayload["steps"][number]>) => set("steps", steps.map((x, j) => (j === i ? { ...x, ...change } : x)));
  const text = (k: string) => ({
    value: (value[k] as string | null) ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(k, e.target.value),
    className: field,
  });

  return (
    <form method="post"
      className="rounded-xl border border-[#F2A93B] bg-[#FFFBF3] p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const payload =
          kind === "checkin"
            ? { ...value, follow_up_date: value.follow_up_date || null, action_items: (value.action_items as string[]).map((s) => s.trim()).filter(Boolean) }
            : kind === "steps"
              ? { steps: steps.filter((x) => x.text.trim()).map((x) => ({ text: x.text.trim(), due_on: x.due_on || null })) }
              : value;
        setError(await onGo(payload));
        setBusy(false);
      }}
    >
      <p className="text-sm font-semibold text-[#0F1E45]">
        {TITLE[kind]} {kind === "checkin" || kind === "steps" ? "for" : "to"} {personName}
      </p>
      {drafted && <p className="mt-0.5 text-xs text-[var(--ff-muted)]">Drafted by Travis. Change anything you like; nothing happens until you approve it.</p>}

      <div className="mt-3 space-y-3">
        {kind === "email" && (
          <>
            <label className={label}>
              Subject
              <input {...text("subject")} required maxLength={150} />
            </label>
            <label className={label}>
              Message
              <textarea {...text("body")} required rows={9} maxLength={6000} />
            </label>
          </>
        )}
        {kind === "appointment" && (
          <>
            <label className={label}>
              What it&apos;s about
              <input {...text("title")} required maxLength={120} />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className={label}>
                Date
                <input type="date" {...text("date")} required />
              </label>
              <label className={label}>
                Time (Los Angeles)
                <input type="time" {...text("time")} required />
              </label>
              <label className={label}>
                How
                <select {...text("kind")}>
                  <option value="call">Phone call</option>
                  <option value="video">Video call</option>
                  <option value="in_person">In person</option>
                </select>
              </label>
              <label className={label}>
                Minutes
                <input type="number" min={5} max={480} step={5} value={value.minutes as number} onChange={(e) => set("minutes", Number(e.target.value))} className={field} required />
              </label>
            </div>
            {value.kind !== "call" && (
              <label className={label}>
                {value.kind === "video" ? "Video link" : "Address"}
                <input {...text("location")} required maxLength={300} />
              </label>
            )}
            <label className={label}>
              Note in the confirmation email (optional)
              <textarea {...text("message")} rows={2} maxLength={1000} />
            </label>
          </>
        )}
        {kind === "link" && (
          <>
            <label className={label}>
              What they should do first
              <select {...text("ask")}>
                <option value="intake">Fill in the intake</option>
                <option value="book">Pick a time to talk</option>
              </select>
            </label>
            <label className={label}>
              A line from you (optional)
              <textarea {...text("note")} rows={3} maxLength={1000} />
            </label>
            <p className="text-sm text-[var(--ff-muted)]">They get an email with a link to their own page. It works on a phone, with no account, for 30 days.</p>
          </>
        )}
        {kind === "reminder" && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <label className={label}>
                Date
                <input type="date" {...text("date")} required />
              </label>
              <label className={label}>
                Time (Los Angeles)
                <input type="time" {...text("time")} required />
              </label>
            </div>
            <label className={label}>
              Subject
              <input {...text("subject")} required maxLength={150} />
            </label>
            <label className={label}>
              Reminder
              <textarea {...text("body")} required rows={4} maxLength={3000} />
            </label>
            <p className="text-sm text-[var(--ff-muted)]">Goes out within half an hour of that time. Appointments and steps already remind on their own.</p>
          </>
        )}
        {kind === "steps" && (
          <>
            {steps.map((x, i) => (
              <div key={i} className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_10rem]">
                <label className={label}>
                  Step {i + 1}
                  <input value={x.text} onChange={(e) => setStep(i, { text: e.target.value })} maxLength={200} required={i === 0} className={field} />
                </label>
                <label className={label}>
                  By (optional)
                  <input type="date" value={x.due_on ?? ""} onChange={(e) => setStep(i, { due_on: e.target.value || null })} className={field} />
                </label>
              </div>
            ))}
            {steps.length < 8 && (
              <button type="button" onClick={() => set("steps", [...steps, { text: "", due_on: null }])} className="min-h-9 text-sm text-[var(--ff-secondary)] hover:underline">
                Add another step
              </button>
            )}
          </>
        )}
        {kind === "checkin" && (
          <>
            <label className={label}>
              Type
              <select {...text("checkin_type")}>
                <option value="weekly">Weekly check-in</option>
                <option value="milestone">Milestone</option>
                <option value="celebration">Celebration</option>
                <option value="concern">Concern</option>
              </select>
            </label>
            <label className={label}>
              What happened
              <textarea {...text("notes")} required rows={5} maxLength={5000} />
            </label>
            <label className={label}>
              To do, one per line (optional)
              <textarea value={(value.action_items as string[]).join("\n")} onChange={(e) => set("action_items", e.target.value.split("\n"))} rows={2} className={field} />
            </label>
            <label className={label}>
              Follow up by (optional)
              <input type="date" {...text("follow_up_date")} />
            </label>
          </>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-lg bg-[#FDECEA] px-3 py-2 text-sm text-[#8C1D18]">
          {error}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? `${BUSY[kind]}…` : GO[kind]}
        </Button>
        <Button type="button" variant="outline" disabled={busy} onClick={() => onCancel()}>
          {drafted ? "Throw away" : "Cancel"}
        </Button>
      </div>
    </form>
  );
}
