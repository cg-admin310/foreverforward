"use client";

// One form each for an email, an appointment and a check-in note. Travis fills
// them in as drafts; case managers can also open them empty.

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { AppointmentPayload, CheckinPayload, EmailPayload, TravisAction } from "@/lib/travis/types";

const field = "mt-1 w-full rounded-lg border border-[#CBD2E3] bg-white px-3 py-2 text-sm text-[#0F1E45] focus:border-[#0F1E45] focus:outline-none focus:ring-2 focus:ring-[#0F1E45]/20";
const label = "block text-sm font-medium text-[#0F1E45]";

export const EMPTY = {
  email: { subject: "", body: "" } as EmailPayload,
  appointment: { title: "", kind: "call", date: "", time: "", minutes: 30, location: "", message: "" } as AppointmentPayload,
  checkin: { checkin_type: "weekly", notes: "", action_items: [], follow_up_date: null } as CheckinPayload,
};

const TITLE = { email: "Email", appointment: "Appointment", checkin: "Check-in note" } as const;
const GO = { email: "Send email", appointment: "Book and confirm", checkin: "Save note" } as const;
const BUSY = { email: "Sending", appointment: "Booking", checkin: "Saving" } as const;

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
  initial: EmailPayload | AppointmentPayload | CheckinPayload;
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
  const text = (k: string) => ({
    value: (value[k] as string | null) ?? "",
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => set(k, e.target.value),
    className: field,
  });

  return (
    <form
      className="rounded-xl border border-[#F2A93B] bg-[#FFFBF3] p-4"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        const payload =
          kind === "checkin"
            ? { ...value, follow_up_date: value.follow_up_date || null, action_items: (value.action_items as string[]).map((s) => s.trim()).filter(Boolean) }
            : value;
        setError(await onGo(payload));
        setBusy(false);
      }}
    >
      <p className="text-sm font-semibold text-[#0F1E45]">
        {TITLE[kind]} {kind === "checkin" ? "for" : "to"} {personName}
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
