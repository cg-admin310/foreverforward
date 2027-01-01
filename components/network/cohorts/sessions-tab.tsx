"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarPlus, ClipboardCheck, Pencil, Trash2, Wand2 } from "lucide-react";
import { deleteSession, getAttendance, markAttendance, saveSession, saveSessions } from "@/lib/actions/network/cohorts";
import { attempt } from "@/lib/network/report-error";
import {
  ATTENDANCE_LABEL,
  ATTENDANCE_STATUSES,
  formatSessionTime,
  proposeSessions,
  zonedParts,
  zonedToUtcIso,
  type AttendanceSheet,
  type ClassDashboard,
  type SessionDraft,
  type SessionInput,
  type SessionRow,
} from "@/lib/network/cohorts";
import type { AttendanceStatus } from "@/lib/network/types";
import { Button, EmptyState, Field, Notice, Panel, inputClass, useConfirm } from "@/components/network/ui";
import { cn } from "@/lib/utils";
import { PassSteps } from "@/components/network/cohorts/pass-steps";

const WEEKDAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

type Mode = { kind: "plan" } | { kind: "new" } | { kind: "edit"; id: string } | null;

function endIso(startIso: string, minutes: number): string {
  return new Date(new Date(startIso).getTime() + minutes * 60000).toISOString();
}

function todayIn(tz: string): string {
  return zonedParts(new Date().toISOString(), tz).date;
}

export function SessionsTab({ orgId, data }: { orgId: string; data: ClassDashboard }) {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>(null);
  const [taking, setTaking] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, confirmDialog] = useConfirm();
  const tz = data.cohort.timezone;
  const chapterTitle = new Map(data.chapters.map((c, i) => [c.id, `${i + 1}. ${c.title}`]));

  const done = () => {
    setMode(null);
    router.refresh();
  };

  const remove = async (s: SessionRow) => {
    const ok = await confirm({
      title: `Delete “${s.title}”?`,
      body: "Its attendance marks are deleted too.",
      confirmLabel: "Delete",
      tone: "danger",
    });
    if (!ok) return;
    setBusyId(s.id);
    setError(null);
    const res = await attempt(() => deleteSession(orgId, s.id));
    setBusyId(null);
    if (!res.success) {
      setError(res.error ?? "Could not delete the session. Check your connection and try again.");
      return;
    }
    router.refresh();
  };

  return (
    <div className="space-y-5">
      {confirmDialog}
      {error && <Notice>{error}</Notice>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-xl text-sm text-[var(--ff-muted)]">
          Sessions go on the calendar for this class only. Times are in the class&apos;s time zone.
          {data.cohort.pacing === "by_session" && " A chapter opens to learners once its session has started."}
        </p>
        {!mode && (
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setMode({ kind: "plan" })} disabled={data.chapters.length === 0}>
              <Wand2 className="h-4 w-4" aria-hidden />
              Plan sessions
            </Button>
            <Button size="sm" onClick={() => setMode({ kind: "new" })}>
              <CalendarPlus className="h-4 w-4" aria-hidden />
              Add a session
            </Button>
          </div>
        )}
      </div>

      {mode?.kind === "plan" && <PlanForm orgId={orgId} data={data} onDone={done} onCancel={() => setMode(null)} />}
      {mode?.kind === "new" && (
        <Panel className="p-5">
          <h3 className="mb-3 font-semibold">New session</h3>
          <SessionForm orgId={orgId} data={data} onDone={done} onCancel={() => setMode(null)} />
        </Panel>
      )}

      {data.sessions.length === 0 && !mode ? (
        <EmptyState
          title="No sessions yet"
          body="Plan sessions proposes one a week, one chapter each, starting on the class's start date. You can change any of them before saving."
        />
      ) : (
        <ul className="space-y-3">
          {data.sessions.map((s) => (
            <li key={s.id}>
              <Panel>
                {mode?.kind === "edit" && mode.id === s.id ? (
                  <div className="p-5">
                    <h3 className="mb-3 font-semibold">Edit session</h3>
                    <SessionForm orgId={orgId} data={data} session={s} onDone={done} onCancel={() => setMode(null)} />
                  </div>
                ) : (
                  <div className="flex flex-wrap items-start gap-x-6 gap-y-3 p-4 sm:p-5">
                    <div className="min-w-0 flex-1 basis-64">
                      <p className="font-semibold leading-snug">{s.title}</p>
                      <p className="text-sm text-[var(--ff-muted)]">
                        {formatSessionTime(s.startsAt, tz, s.endsAt)}
                        {s.location ? `, ${s.location}` : ""}
                      </p>
                      {s.moduleIds.length > 0 && (
                        <p className="text-sm text-[var(--ff-subtle)]">
                          {s.moduleIds.map((id) => chapterTitle.get(id) ?? "Removed chapter").join(", ")}
                        </p>
                      )}
                      <p className="mt-1 text-sm text-[var(--ff-subtle)]">
                        {s.contactMinutes ? `${s.contactMinutes} min credited` : "No time credited"}, {s.marked} of{" "}
                        {data.learners.length} marked, {s.present} came
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Button
                        variant={taking === s.id ? "primary" : "outline"}
                        size="sm"
                        onClick={() => setTaking(taking === s.id ? null : s.id)}
                      >
                        <ClipboardCheck className="h-4 w-4" aria-hidden />
                        Attendance
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => setMode({ kind: "edit", id: s.id })} aria-label={`Edit ${s.title}`}>
                        <Pencil className="h-4 w-4" aria-hidden />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        busy={busyId === s.id}
                        onClick={() => remove(s)}
                        aria-label={`Delete ${s.title}`}
                      >
                        {busyId !== s.id && <Trash2 className="h-4 w-4" aria-hidden />}
                      </Button>
                    </div>
                  </div>
                )}
                {taking === s.id && <AttendancePanel orgId={orgId} sessionId={s.id} onChanged={() => router.refresh()} />}
              </Panel>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * One session
 * ------------------------------------------------------------------------ */

function ChapterChecks({
  chapters,
  value,
  onChange,
}: {
  chapters: ClassDashboard["chapters"];
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  if (chapters.length === 0) return null;
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium">Chapters this session covers</legend>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {chapters.map((c, i) => (
          <label key={c.id} className="flex cursor-pointer items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-[var(--org-ink)]"
              checked={value.includes(c.id)}
              onChange={(e) => onChange(e.target.checked ? [...value, c.id] : value.filter((id) => id !== c.id))}
            />
            <span>
              {i + 1}. {c.title}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function SessionForm({
  orgId,
  data,
  session,
  onDone,
  onCancel,
}: {
  orgId: string;
  data: ClassDashboard;
  session?: SessionRow;
  onDone: () => void;
  onCancel: () => void;
}) {
  const tz = data.cohort.timezone;
  const [title, setTitle] = useState(session?.title ?? `Session ${data.sessions.length + 1}`);
  const [date, setDate] = useState(() =>
    session ? zonedParts(session.startsAt, tz).date : data.cohort.starts_on ?? todayIn(tz)
  );
  const [start, setStart] = useState(() => (session ? zonedParts(session.startsAt, tz).time : "18:00"));
  const [end, setEnd] = useState(() => (session?.endsAt ? zonedParts(session.endsAt, tz).time : ""));
  const [location, setLocation] = useState(session?.location ?? "");
  const [moduleIds, setModuleIds] = useState<string[]>(session?.moduleIds ?? []);
  const [credit, setCredit] = useState(session?.contactMinutes != null ? String(session.contactMinutes) : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const startsAt = zonedToUtcIso(date, start, tz);
    if (!startsAt) {
      setError("Pick a date and start time.");
      return;
    }
    let endsAt: string | null = null;
    if (end) {
      endsAt = zonedToUtcIso(date, end, tz);
      if (!endsAt || endsAt < startsAt) {
        setError("The end time has to be after the start.");
        return;
      }
    }
    const minutes = credit.trim() ? Number(credit) : null;
    if (minutes !== null && (!Number.isFinite(minutes) || minutes < 0)) {
      setError("Enter the minutes as a number, or leave it blank.");
      return;
    }
    const chapterLength = moduleIds.reduce((t, id) => t + (data.chapters.find((c) => c.id === id)?.ledMinutes ?? 0), 0);
    if (!endsAt && minutes === null && chapterLength <= 0) {
      setError("Add an end time or the minutes to credit, so attending counts toward their hours.");
      return;
    }
    setBusy(true);
    const res = await attempt(() =>
      saveSession(orgId, data.cohort.id, {
        id: session?.id,
        title,
        startsAt,
        endsAt,
        location,
        description: session?.description ?? "",
        moduleIds,
        contactMinutes: minutes,
      })
    );
    setBusy(false);
    if (!res.success) {
      setError(res.error ?? "Could not save the session. Check your connection and try again.");
      return;
    }
    onDone();
  };

  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      {error && <Notice>{error}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name">
          <input className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={160} required />
        </Field>
        <Field label="Where (optional)">
          <input
            className={inputClass}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder="Room, address, or video link"
            maxLength={200}
          />
        </Field>
        <Field label="Date">
          <input className={inputClass} type="date" value={date} onChange={(e) => setDate(e.target.value)} required />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Starts">
            <input className={inputClass} type="time" value={start} onChange={(e) => setStart(e.target.value)} required />
          </Field>
          <Field label="Ends (optional)">
            <input className={inputClass} type="time" value={end} onChange={(e) => setEnd(e.target.value)} />
          </Field>
        </div>
        <Field label="Minutes to credit (optional)" hint="What attending counts for. Blank uses the end time, or the chapters' suggested length. Changing it updates marks already taken.">
          <input className={inputClass} inputMode="numeric" value={credit} onChange={(e) => setCredit(e.target.value)} />
        </Field>
      </div>
      <ChapterChecks chapters={data.chapters} value={moduleIds} onChange={setModuleIds} />
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          {session ? "Save session" : "Add session"}
        </Button>
      </div>
    </form>
  );
}

/* --------------------------------------------------------------------------
 * Plan sessions: one a week, one chapter each, then edit before saving.
 * ------------------------------------------------------------------------ */

function PlanForm({
  orgId,
  data,
  onDone,
  onCancel,
}: {
  orgId: string;
  data: ClassDashboard;
  onDone: () => void;
  onCancel: () => void;
}) {
  const tz = data.cohort.timezone;
  const [startsOn, setStartsOn] = useState(() => data.cohort.starts_on ?? todayIn(tz));
  const [weekday, setWeekday] = useState(() => {
    const [y, m, d] = (data.cohort.starts_on ?? todayIn(tz)).split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  });
  const [time, setTime] = useState("18:00");
  const [location, setLocation] = useState("");
  const [drafts, setDrafts] = useState<SessionDraft[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const propose = () => {
    setError(null);
    const next = proposeSessions({ chapters: data.chapters, startsOn, weekday, time, location });
    if (next.length === 0) {
      setError("Pick a start date.");
      return;
    }
    setDrafts(next);
  };

  const edit = (key: string, patch: Partial<SessionDraft>) =>
    setDrafts((list) => (list ?? []).map((d) => (d.key === key ? { ...d, ...patch } : d)));

  const save = async () => {
    if (!drafts?.length) return;
    setError(null);
    const inputs: SessionInput[] = [];
    for (const [i, d] of drafts.entries()) {
      const startsAt = zonedToUtcIso(d.date, d.start, tz);
      if (!startsAt) {
        setError(`Session ${i + 1}: pick a date and start time.`);
        return;
      }
      const minutes = Math.max(0, Math.round(d.minutes || 0));
      inputs.push({
        title: d.title,
        startsAt,
        endsAt: minutes ? endIso(startsAt, minutes) : null,
        location: d.location,
        moduleIds: d.moduleIds,
        contactMinutes: Math.max(0, Math.round(d.contactMinutes || 0)),
      });
    }
    setBusy(true);
    const res = await attempt(() => saveSessions(orgId, data.cohort.id, inputs));
    setBusy(false);
    if (!res.success) {
      setError(res.error ?? "Could not add the sessions. Check your connection and try again.");
      return;
    }
    onDone();
  };

  return (
    <Panel className="space-y-4 p-5">
      <div>
        <h3 className="font-semibold">Plan sessions</h3>
        <p className="mt-1 text-sm text-[var(--ff-muted)]">
          One session a week, one chapter each, as long as each chapter&apos;s guide suggests. Change anything before you
          add them.
          {data.sessions.length > 0 && ` This class already has ${data.sessions.length}; these are added alongside.`}
        </p>
      </div>
      {error && <Notice>{error}</Notice>}
      <div className="grid gap-4 sm:grid-cols-4">
        <Field label="First week of">
          <input className={inputClass} type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
        </Field>
        <Field label="Day">
          <select className={inputClass} value={weekday} onChange={(e) => setWeekday(Number(e.target.value))}>
            {WEEKDAYS.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Time">
          <input className={inputClass} type="time" value={time} onChange={(e) => setTime(e.target.value)} />
        </Field>
        <Field label="Where (optional)">
          <input className={inputClass} value={location} onChange={(e) => setLocation(e.target.value)} maxLength={200} />
        </Field>
      </div>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button variant={drafts ? "outline" : "accent"} onClick={propose}>
          {drafts ? "Start over" : "Suggest sessions"}
        </Button>
      </div>

      {drafts && (
        <>
          <ol className="space-y-3">
            {drafts.map((d, i) => (
              <li key={d.key} className="rounded-lg border border-[var(--ff-line)] bg-[var(--ff-surface)] ff-light p-3">
                <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_1fr_110px_100px_auto] sm:items-end">
                  <Field label={`Session ${i + 1}`}>
                    <input className={inputClass} value={d.title} onChange={(e) => edit(d.key, { title: e.target.value })} maxLength={160} />
                  </Field>
                  <Field label="Date">
                    <input className={inputClass} type="date" value={d.date} onChange={(e) => edit(d.key, { date: e.target.value })} />
                  </Field>
                  <Field label="Starts">
                    <input className={inputClass} type="time" value={d.start} onChange={(e) => edit(d.key, { start: e.target.value })} />
                  </Field>
                  <Field label="Minutes">
                    <input
                      className={inputClass}
                      inputMode="numeric"
                      value={d.minutes}
                      onChange={(e) => {
                        const n = Number(e.target.value.replace(/\D/g, "")) || 0;
                        edit(d.key, { minutes: n, contactMinutes: n });
                      }}
                    />
                  </Field>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDrafts((list) => (list ?? []).filter((x) => x.key !== d.key))}
                    aria-label={`Leave out session ${i + 1}`}
                  >
                    <Trash2 className="h-4 w-4" aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ol>
          <div className="flex justify-end">
            <Button busy={busy} onClick={save} disabled={drafts.length === 0}>
              Add {drafts.length} session{drafts.length === 1 ? "" : "s"}
            </Button>
          </div>
        </>
      )}
    </Panel>
  );
}

/* --------------------------------------------------------------------------
 * Attendance: one tap per learner.
 * ------------------------------------------------------------------------ */

const STATUS_TONE: Record<AttendanceStatus, string> = {
  present: "border-[#2F7A36] bg-[#2F7A36] text-white",
  late: "border-[#F2A93B] bg-[#E8C766] text-[var(--ff-ink)]",
  excused: "border-[#5B6785] bg-[#E3E8F3] ff-light text-[var(--ff-ink)]",
  absent: "border-[#A3301F] bg-[#A3301F] text-white",
};

function AttendancePanel({ orgId, sessionId, onChanged }: { orgId: string; sessionId: string; onChanged: () => void }) {
  const [sheet, setSheet] = useState<AttendanceSheet | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  useEffect(() => {
    let current = true;
    attempt(() => getAttendance(orgId, sessionId)).then((res) => {
      if (!current) return;
      if (res.success && res.data) setSheet(res.data);
      else setError(res.error ?? "Could not load attendance. Check your connection and try again.");
    });
    return () => {
      current = false;
    };
  }, [orgId, sessionId]);

  const full = sheet?.session.contactMinutes ?? null;
  // "Everyone present" fills in only learners with no mark yet, so late and absent marks stay.
  const unmarked = sheet?.learners.filter((l) => l.status === null) ?? [];

  const save = async (marks: { enrollmentId: string; status: AttendanceStatus; minutes?: number | null }[], key: string) => {
    if (!sheet) return;
    const before = sheet;
    const byId = new Map(marks.map((m) => [m.enrollmentId, m]));
    setSheet({
      ...sheet,
      learners: sheet.learners.map((l) => {
        const m = byId.get(l.enrollmentId);
        if (!m) return l;
        const minutes =
          m.status === "absent" || m.status === "excused" ? 0 : typeof m.minutes === "number" ? m.minutes : full;
        return { ...l, status: m.status, minutes };
      }),
    });
    setSaving(key);
    setError(null);
    const res = await attempt(() => markAttendance(orgId, sessionId, marks));
    setSaving(null);
    if (!res.success) {
      setSheet(before);
      setError(res.error ?? "That didn't save. Check your connection and try again.");
      return;
    }
    onChanged();
  };

  if (error && !sheet) {
    return (
      <div className="border-t border-[var(--ff-line)] bg-[#F0F3FA] ff-light p-4 sm:p-5">
        <Notice>{error}</Notice>
      </div>
    );
  }
  if (!sheet) {
    return <p className="border-t border-[var(--ff-line)] bg-[#F0F3FA] ff-light p-4 text-sm text-[var(--ff-muted)] sm:p-5">Loading…</p>;
  }

  return (
    <div className="space-y-3 border-t border-[var(--ff-line)] bg-[#F0F3FA] ff-light p-4 sm:p-5">
      {error && <Notice>{error}</Notice>}
      {sheet.learners.length === 0 ? (
        <p className="text-sm text-[var(--ff-muted)]">Add learners to the class to take attendance.</p>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-[var(--ff-muted)]">
              Tap once per learner. Present counts {full ? `${full} minutes` : "the session"}; for late, set the minutes they
              were there.
            </p>
            {unmarked.length > 0 && (
              <Button
                size="sm"
                variant="outline"
                busy={saving === "all"}
                onClick={() => save(unmarked.map((l) => ({ enrollmentId: l.enrollmentId, status: "present" })), "all")}
              >
                {unmarked.length === sheet.learners.length ? "Everyone present" : `Mark the other ${unmarked.length} present`}
              </Button>
            )}
          </div>
          <ul className="divide-y divide-[var(--ff-line-soft)] overflow-hidden rounded-lg border border-[var(--ff-line)] bg-white ff-light">
            {sheet.learners.map((l) => (
              <li key={l.enrollmentId} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
                <span className="min-w-0 flex-1 basis-40 font-medium">{l.name}</span>
                <div role="radiogroup" aria-label={`Attendance for ${l.name}`} className="flex flex-wrap gap-1">
                  {ATTENDANCE_STATUSES.map((status) => (
                    <button
                      key={status}
                      type="button"
                      role="radio"
                      aria-checked={l.status === status}
                      disabled={saving === l.enrollmentId || saving === "all"}
                      onClick={() =>
                        save(
                          [{ enrollmentId: l.enrollmentId, status, minutes: status === "late" ? l.minutes ?? full : undefined }],
                          l.enrollmentId
                        )
                      }
                      className={cn(
                        "rounded-md border px-2.5 py-1 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[var(--org-ink)] disabled:opacity-60",
                        l.status === status ? STATUS_TONE[status] : "border-[var(--ff-line-strong)] bg-white ff-light text-[#26345F] hover:border-[#0F1E45]/50"
                      )}
                    >
                      {ATTENDANCE_LABEL[status]}
                    </button>
                  ))}
                </div>
                {l.status === "late" && (
                  <LateMinutes
                    key={`${l.enrollmentId}-${l.minutes ?? ""}`}
                    name={l.name}
                    minutes={l.minutes}
                    onSave={(m) => save([{ enrollmentId: l.enrollmentId, status: "late", minutes: m }], l.enrollmentId)}
                  />
                )}
              </li>
            ))}
          </ul>
          <PassSteps
            orgId={orgId}
            sessionId={sessionId}
            came={sheet.learners.filter((l) => l.status === "present" || l.status === "late").length}
            onDone={onChanged}
          />
        </>
      )}
    </div>
  );
}

function LateMinutes({ name, minutes, onSave }: { name: string; minutes: number | null; onSave: (m: number) => void }) {
  const [value, setValue] = useState(minutes === null ? "" : String(minutes));
  const commit = () => {
    const n = Number(value);
    if (value.trim() && Number.isFinite(n) && n >= 0 && n !== minutes) onSave(Math.round(n));
  };
  return (
    <label className="flex items-center gap-1.5 text-sm text-[var(--ff-muted)]">
      <input
        className={cn(inputClass, "w-20 px-2 py-1 text-sm")}
        inputMode="numeric"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          }
        }}
        aria-label={`Minutes ${name} was there`}
      />
      min
    </label>
  );
}
