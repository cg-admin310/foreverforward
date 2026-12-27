"use client";

import { useState } from "react";
import Link from "next/link";
import { BellPlus, CalendarPlus, ClipboardList, ListChecks, Mail, NotebookPen, Phone, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cancelReminder, changeStep, closePrivatePage, doCaseAction, resolveFlags, setAppointmentStatus, takeCase } from "@/lib/actions/travis";
import { dayLA, whenLA } from "@/lib/travis/labels";
import type { CaseFile, TravisAction } from "@/lib/travis/types";
import { ActionForm, EMPTY } from "./action-forms";

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="border-t border-[#CBD2E3] px-5 py-5">
    <h3 className="text-base font-semibold text-[#0F1E45]">{title}</h3>
    <div className="mt-3 text-sm leading-relaxed text-[#0F1E45]">{children}</div>
  </section>
);
const None = ({ children }: { children: React.ReactNode }) => <p className="text-[var(--ff-muted)]">{children}</p>;

export function CaseView({ file, onChanged }: { file: CaseFile; onChanged: () => void }) {
  const [form, setForm] = useState<TravisAction["kind"] | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const first = file.name.split(" ")[0];
  const open = (kind: TravisAction["kind"]) => {
    setForm(kind);
    document.getElementById("case-form")?.scrollIntoView({ block: "center" });
  };
  const intakeLine = {
    none: `${first} hasn't been asked for an intake yet.`,
    asked: `Asked ${file.intakeAskedAt ? dayLA(file.intakeAskedAt) : ""}. Not started yet.`,
    started: `${first} started it. You'll see the answers once it's sent.`,
    sent: "",
  }[file.intakeState];

  async function act(run: () => Promise<{ success: true; data?: string } | { success: false; error: string }>, done: string) {
    setBusy(true);
    const r = await run();
    setBusy(false);
    if (r.success) {
      toast.success(r.data || done);
      onChanged();
    } else toast.error(r.error);
  }

  return (
    <div>
      <div className="px-5 pb-5 pt-5">
        <h2 className="text-2xl font-bold text-[#0F1E45]">{file.name}</h2>
        <p className="mt-1 text-sm text-[var(--ff-muted)]">
          {[file.programLabel, file.cohort, file.status.replace("_", " "), file.enrolledAt ? `enrolled ${dayLA(file.enrolledAt)}` : null].filter(Boolean).join(" · ")}
        </p>
        <p className="mt-1 text-sm text-[var(--ff-muted)]">Case manager: {file.caseManager ?? "nobody yet"}</p>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
          <a href={`mailto:${file.email}`} className="inline-flex min-h-8 items-center gap-1.5 text-[var(--ff-secondary)] hover:underline">
            <Mail className="h-4 w-4" /> {file.email}
          </a>
          {file.phone && (
            <a href={`tel:${file.phone.replace(/[^\d+]/g, "")}`} className="inline-flex min-h-8 items-center gap-1.5 text-[var(--ff-secondary)] hover:underline">
              <Phone className="h-4 w-4" /> {file.phone}
            </a>
          )}
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {file.unassigned && (
            <Button disabled={busy} onClick={() => act(() => takeCase(file.id) as ReturnType<typeof setAppointmentStatus>, "It's your case now.")}>
              Take this case
            </Button>
          )}
          {file.adult && file.intakeState !== "sent" && (
            <Button variant={file.intakeState === "none" && !file.unassigned ? "default" : "outline"} onClick={() => setForm("link")}>
              <ClipboardList /> {file.intakeState === "none" ? "Send intake" : "Send intake again"}
            </Button>
          )}
          <Button variant="outline" onClick={() => setForm("email")}>
            <Mail /> Email
          </Button>
          <Button variant="outline" onClick={() => setForm("appointment")}>
            <CalendarPlus /> Book a call
          </Button>
          <Button variant="outline" onClick={() => setForm("checkin")}>
            <NotebookPen /> Add a note
          </Button>
          <Button variant="outline" onClick={() => setForm("steps")}>
            <ListChecks /> Next steps
          </Button>
          <Button variant="outline" onClick={() => setForm("reminder")}>
            <BellPlus /> Reminder
          </Button>
          <Button variant="link" className="px-2" render={<Link href={`/program-management/participants/${file.id}`} />} nativeButton={false}>
            Full record
          </Button>
        </div>
        <div id="case-form" />
        {form && (
          <div className="mt-4">
            <ActionForm
              key={form}
              kind={form}
              personName={first}
              initial={EMPTY[form]}
              drafted={false}
              onCancel={() => setForm(null)}
              onGo={async (payload) => {
                const r = await doCaseAction(file.id, form, payload);
                if (!r.success) return r.error;
                toast.success(r.data);
                setForm(null);
                onChanged();
                return null;
              }}
            />
          </div>
        )}
      </div>

      {file.flags.length > 0 && (
        <section className="border-t border-[#E9A8A2] bg-[#FDECEA] px-5 py-4 text-sm text-[#5F1512]">
          <h3 className="font-semibold">{first} told Travis something a person should follow up on</h3>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            {file.flags.map((f, i) => (
              <li key={i}>{f}</li>
            ))}
          </ul>
          <p className="mt-2">If someone is in danger now, call 911. For a suicidal crisis, 988. If a child or an elder may be being hurt, make the report today.</p>
          <label className="mt-3 block font-medium">
            How did you follow up?
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} className="mt-1 w-full rounded-lg border border-[#E9A8A2] bg-white px-3 py-2 text-[#0F1E45]" />
          </label>
          <Button className="mt-2" variant="black" disabled={busy || note.trim().length < 5} onClick={() => act(() => resolveFlags(file.id, note) as ReturnType<typeof setAppointmentStatus>, "Marked as followed up.")}>
            Mark as followed up
          </Button>
        </section>
      )}
      {file.attention.length > 0 && (
        <section className="border-t border-[#CBD2E3] bg-[#FEF4E2] px-5 py-3 text-sm text-[#0F1E45]">
          {file.attention.map((a) => a.text).join(" · ")}
        </section>
      )}

      <Section title="Next steps">
        {file.steps.length === 0 ? (
          <None>
            No steps yet. {first} sees these on their own page and can check them off.{" "}
            <button type="button" onClick={() => open("steps")} className="min-h-8 text-[var(--ff-secondary)] hover:underline">Add the first one</button>
          </None>
        ) : (
          <ul>
            {file.steps.map((x) => (
              <li key={x.id} className="flex items-start gap-3 py-1.5">
                <label className="flex flex-1 cursor-pointer items-start gap-3">
                  <input type="checkbox" disabled={busy} checked={!!x.doneAt} onChange={(e) => act(() => changeStep(file.id, x.id, e.target.checked ? "done" : "open") as ReturnType<typeof setAppointmentStatus>, "Saved.")} className="mt-0.5 h-4 w-4 accent-[#0F1E45]" />
                  <span>
                    <span className={x.doneAt ? "text-[var(--ff-muted)] line-through" : undefined}>{x.text}</span>
                    <span className="block text-[var(--ff-muted)]">{x.doneAt ? `Done ${dayLA(x.doneAt)}${x.doneBy === "client" ? `, checked off by ${first}` : ""}` : x.dueOn ? `By ${dayLA(`${x.dueOn}T20:00:00Z`)}` : ""}</span>
                  </span>
                </label>
                <button type="button" disabled={busy} aria-label={`Remove step: ${x.text}`} onClick={() => act(() => changeStep(file.id, x.id, "remove") as ReturnType<typeof setAppointmentStatus>, "Removed.")} className="flex h-8 w-8 items-center justify-center rounded text-[var(--ff-muted)] hover:bg-[#F5F7FC]">
                  <X className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Section>

      {file.reminders.length > 0 && (
        <Section title="Reminders you set">
          <ul className="space-y-2">
            {file.reminders.map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span>
                  <span className="font-medium">{whenLA(r.sendAt)}</span>. {r.subject}
                  {r.status !== "scheduled" && <span className="text-[var(--ff-muted)]"> ({r.status === "failed" ? "didn't send" : r.status})</span>}
                </span>
                {r.status === "scheduled" && (
                  <button type="button" disabled={busy} onClick={() => act(() => cancelReminder(file.id, r.id), "Cancelled.")} className="min-h-8 text-[var(--ff-secondary)] hover:underline">Cancel it</button>
                )}
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Section title="Courses">
        {file.courses.length === 0 ? (
          <None>No Learning Network course is tied to this person&apos;s email yet.</None>
        ) : (
          <ul className="space-y-5">
            {file.courses.map((c) => (
              <li key={c.enrollmentId}>
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-medium">{c.title}</p>
                  <p className="tabular-nums">{c.status === "completed" ? "Finished" : `${c.percent}%`}</p>
                </div>
                <p className="text-[var(--ff-muted)]">
                  {[c.orgName, c.lastActivityAt ? `last active ${dayLA(c.lastActivityAt)}` : "not started", c.attendance].filter(Boolean).join(" · ")}
                </p>
                {c.chapters.length > 0 && (
                  <ol className="mt-2 grid gap-x-6 gap-y-1.5 sm:grid-cols-2">
                    {c.chapters.map((ch, i) => (
                      <li key={i} className="flex items-center gap-2">
                        <span className="w-4 shrink-0 tabular-nums text-[var(--ff-muted)]">{i + 1}</span>
                        <span className="min-w-0 flex-1 truncate" title={ch.title}>
                          {ch.title}
                        </span>
                        <span className="h-1.5 w-16 shrink-0 overflow-hidden rounded-full bg-[#E3E8F3]">
                          <span className="block h-full bg-[#2B4C9B]" style={{ width: `${ch.total ? (100 * ch.done) / ch.total : 0}%` }} />
                        </span>
                        <span className="w-10 shrink-0 text-right tabular-nums text-[var(--ff-muted)]">
                          {ch.done}/{ch.total}
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Appointments">
        {file.appointments.length === 0 ? (
          <None>Nothing booked yet.</None>
        ) : (
          <ul className="space-y-3">
            {file.appointments.map((a) => (
              <li key={a.id}>
                <p>
                  <span className="font-medium">{whenLA(a.startsAt)}</span>, {a.minutes} min. {a.title}
                  {a.status !== "scheduled" && <span className="text-[var(--ff-muted)]"> ({a.status})</span>}
                </p>
                {a.location && <p className="break-all text-[var(--ff-muted)]">{a.location}</p>}
                {a.status === "scheduled" && (
                  <div className="mt-1 flex flex-wrap gap-x-4">
                    {(["done", "missed", "cancelled"] as const).map((s) => (
                      <button key={s} type="button" disabled={busy} onClick={() => act(() => setAppointmentStatus(a.id, s), "Updated.")} className="min-h-8 whitespace-nowrap text-[var(--ff-secondary)] hover:underline disabled:opacity-50">
                        {s === "done" ? "It happened" : s === "missed" ? "They missed it" : "Cancel it"}
                      </button>
                    ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Goals and what's in the way">
        {file.goals || file.barriers || file.plan.length ? (
          <dl className="space-y-2">
            {file.goals && (
              <div>
                <dt className="font-medium">Goals</dt>
                <dd className="whitespace-pre-wrap">{file.goals}</dd>
              </div>
            )}
            {file.barriers && (
              <div>
                <dt className="font-medium">In the way</dt>
                <dd className="whitespace-pre-wrap">{file.barriers}</dd>
              </div>
            )}
            {file.plan.length > 0 && (
              <div>
                <dt className="font-medium">Path Forward plan</dt>
                {file.plan.map((l, i) => (
                  <dd key={i}>{l}</dd>
                ))}
              </div>
            )}
          </dl>
        ) : (
          <None>Nothing recorded yet.</None>
        )}
      </Section>

      <Section title="Intake">
        {file.intake.length === 0 ? (
          <None>{file.adult ? intakeLine : "The intake is for adults. For someone under 18, talk with their parent or guardian."}</None>
        ) : (
          <dl className="space-y-2">
            {file.intake.map((i) => (
              <div key={i.label}>
                <dt className="text-[var(--ff-muted)]">{i.label}</dt>
                <dd className="whitespace-pre-wrap">{i.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </Section>

      {file.adult && (
        <Section title="Private page">
          <p className="text-[var(--ff-muted)]">
            {first}&apos;s emails link to a page where they can do the intake, book you and see their steps. {file.remindersOn ? "Reminders are on." : `${first} turned reminders off.`}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              if (window.confirm(`Close every link ${first} has been emailed? Do this if one went to the wrong address.`)) void act(() => closePrivatePage(file.id), "Closed.");
            }}
            className="mt-1 min-h-8 text-[var(--ff-secondary)] hover:underline disabled:opacity-50"
          >
            Close their old links
          </button>
        </Section>
      )}

      <Section title="Check-ins">
        {file.checkins.length === 0 ? (
          <None>No check-ins yet.</None>
        ) : (
          <ol className="space-y-4">
            {file.checkins.map((c) => (
              <li key={c.id}>
                <p className="text-[var(--ff-muted)]">
                  {dayLA(c.at)} · {c.type}
                  {c.followUp ? ` · follow up by ${dayLA(`${c.followUp}T20:00:00Z`)}` : ""}
                </p>
                <p className="whitespace-pre-wrap">{c.notes}</p>
                {c.actionItems.length > 0 && (
                  <ul className="mt-1 list-disc pl-5">
                    {c.actionItems.map((x, i) => (
                      <li key={i}>{x}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        )}
      </Section>
    </div>
  );
}
