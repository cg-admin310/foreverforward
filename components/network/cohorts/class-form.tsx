"use client";

import { useState } from "react";
import { saveClass } from "@/lib/actions/network/cohorts";
import { attempt } from "@/lib/network/report-error";
import { DEFAULT_TIMEZONE, SCHEDULE_NOTE_MAX, TIMEZONES, type TeacherOption } from "@/lib/network/cohorts";
import type { CohortPacing, CohortStatus, NetCohort } from "@/lib/network/types";
import { Button, Field, Notice, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

/** Create a class (pass offeringId) or edit one (pass cohort). */
export function ClassForm({
  orgId,
  offeringId,
  cohort,
  teachers,
  canAssignInstructor,
  me,
  gameMode,
  onSaved,
  onCancel,
}: {
  orgId: string;
  offeringId: string;
  cohort?: NetCohort;
  teachers: TeacherOption[];
  canAssignInstructor: boolean;
  me: string;
  gameMode: boolean;
  onSaved: (id: string) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(cohort?.name ?? "");
  const [instructorId, setInstructorId] = useState(cohort ? cohort.instructor_id ?? "" : canAssignInstructor ? "" : me);
  const [startsOn, setStartsOn] = useState(cohort?.starts_on ?? "");
  const [endsOn, setEndsOn] = useState(cohort?.ends_on ?? "");
  const [timezone, setTimezone] = useState(cohort?.timezone ?? DEFAULT_TIMEZONE);
  const [note, setNote] = useState(cohort?.schedule_note ?? "");
  const [pacing, setPacing] = useState<CohortPacing>(cohort?.pacing ?? "open");
  const [leaderboard, setLeaderboard] = useState(cohort ? cohort.show_leaderboard !== false : true);
  const [status, setStatus] = useState<CohortStatus>(cohort?.status ?? "planned");
  const [listed, setListed] = useState(cohort?.listed === true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const zones = TIMEZONES.some((z) => z.id === timezone) ? TIMEZONES : [...TIMEZONES, { id: timezone, label: timezone }];
  const instructorKnown = !instructorId || teachers.some((t) => t.id === instructorId);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const res = await attempt(() =>
      saveClass(orgId, {
        id: cohort?.id,
        offeringId,
        name,
        instructorId: instructorId || null,
        startsOn: startsOn || null,
        endsOn: endsOn || null,
        timezone,
        scheduleNote: note,
        pacing,
        showLeaderboard: leaderboard,
        status,
        listed,
      })
    );
    setBusy(false);
    if (!res.success || !res.data) {
      setError(res.error ?? "Could not save the class. Check your connection and try again.");
      return;
    }
    onSaved(res.data.id);
  };

  const pacingChoice = (value: CohortPacing, label: string, blurb: string) => (
    <label
      className={cn(
        "flex-1 cursor-pointer rounded-xl border p-3.5 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--org-ink)]",
        pacing === value ? "border-[#0F1E45] bg-white ff-light" : "border-[#C2CADD] bg-white/60 hover:border-[#0F1E45]/40"
      )}
    >
      <input type="radio" name="pacing" className="sr-only" checked={pacing === value} onChange={() => setPacing(value)} />
      <span className="block font-semibold">{label}</span>
      <span className="mt-0.5 block text-sm text-[var(--ff-muted)]">{blurb}</span>
    </label>
  );

  return (
    <form method="post" onSubmit={submit} className="space-y-4">
      {error && <Notice>{error}</Notice>}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Class name" hint="Members see this, like “Spring evenings” or “Lincoln High, period 3”.">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} maxLength={80} required />
        </Field>
        <Field label="Instructor">
          {canAssignInstructor ? (
            <select className={inputClass} value={instructorId} onChange={(e) => setInstructorId(e.target.value)}>
              <option value="">No instructor yet</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                  {t.trained ? " (trained facilitator)" : ""}
                </option>
              ))}
              {!instructorKnown && <option value={instructorId}>Current instructor</option>}
            </select>
          ) : (
            <p className="py-2.5 text-[15px] text-[#26345F]">
              {cohort ? (cohort.instructor_id === me ? "You" : "Set by an admin") : "You"}
            </p>
          )}
        </Field>
        <Field label="Starts">
          <input className={inputClass} type="date" value={startsOn} onChange={(e) => setStartsOn(e.target.value)} />
        </Field>
        <Field label="Ends (optional)">
          <input className={inputClass} type="date" value={endsOn} onChange={(e) => setEndsOn(e.target.value)} />
        </Field>
        <Field label="Time zone" hint="Session times are planned and shown in this time zone.">
          <select className={inputClass} value={timezone} onChange={(e) => setTimezone(e.target.value)}>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as CohortStatus)}>
            <option value="planned">Planned</option>
            <option value="active">Running</option>
            <option value="closed">Closed</option>
          </select>
        </Field>
      </div>
      <Field label="Schedule note (optional)" hint="Like “Tuesdays 6 to 7:30pm, Room 4”.">
        <input className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} maxLength={SCHEDULE_NOTE_MAX} />
      </Field>
      <fieldset>
        <legend className="mb-2 text-sm font-medium">When do chapters open?</legend>
        <div className="flex flex-col gap-2 sm:flex-row">
          {pacingChoice("open", "All at once", "Learners can work ahead at their own pace.")}
          {pacingChoice("by_session", "As sessions happen", "A chapter opens once its session has started.")}
        </div>
      </fieldset>
      {gameMode && (
        <label className="flex cursor-pointer items-start gap-2.5 text-sm">
          <input
            type="checkbox"
            checked={leaderboard}
            onChange={(e) => setLeaderboard(e.target.checked)}
            className="mt-0.5 h-4 w-4 accent-[var(--org-ink)]"
          />
          <span>
            <span className="block font-medium">Show this class a leaderboard</span>
            <span className="block text-[var(--ff-muted)]">Classmates see points by first name and last initial only.</span>
          </span>
        </label>
      )}
      <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#C2CADD] bg-white/60 p-3.5 text-sm">
        <input
          type="checkbox"
          checked={listed}
          onChange={(e) => setListed(e.target.checked)}
          className="mt-0.5 h-4 w-4 accent-[var(--org-ink)]"
        />
        <span>
          <span className="block font-medium">List this class in &ldquo;Find a class&rdquo; on the Learning Network</span>
          <span className="block text-[var(--ff-muted)]">
            Anyone can see it and ask to join through your member site. The list shows the course, your organization&rsquo;s
            name, the dates and the schedule note, so leave room numbers or addresses out of the note if they shouldn&rsquo;t be
            public. It comes off the list when the class ends or closes.
          </span>
        </span>
      </label>
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" busy={busy}>
          {cohort ? "Save class" : "Create class"}
        </Button>
      </div>
    </form>
  );
}
