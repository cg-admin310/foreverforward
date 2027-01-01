"use client";

// Two optional cards on a member's profile, both for members 18 and over
// only (the page decides who sees them; the server actions check again):
// weekly reminders, and "Help us report who we serve".

import { useState } from "react";
import { useRouter } from "next/navigation";
import { removeDemographics, saveDemographics, setLearningReminders } from "@/lib/actions/network/people";
import {
  COVERED_OPTIONS,
  EDUCATION_OPTIONS,
  EMPLOYMENT_OPTIONS,
  EMPTY_ANSWERS,
  GENDER_OPTIONS,
  PREFER_NOT,
  RACE_OPTIONS,
  VETERAN_OPTIONS,
  type DemoOption,
  type DemographicAnswers,
} from "@/lib/network/demographics";
import { attempt, SAVE_FAILED } from "@/lib/network/report-error";
import { Button, Field, Notice, Panel, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

/* --------------------------------------------------------------------------
 * Weekly reminders
 * ------------------------------------------------------------------------ */

export function RemindersCard({ initial }: { initial: boolean }) {
  const [on, setOn] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const flip = async (next: boolean) => {
    setBusy(true);
    setError(null);
    setOn(next);
    const res = await attempt(() => setLearningReminders(next));
    setBusy(false);
    if (!res.success) {
      setOn(!next);
      setError(res.error ?? SAVE_FAILED);
    }
  };

  return (
    <Panel className="p-5 sm:p-7">
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          checked={on}
          disabled={busy}
          onChange={(e) => flip(e.target.checked)}
          className="mt-1 h-4 w-4 accent-[#0F1E45]"
        />
        <span>
          <span className="block font-semibold">Weekly reminders</span>
          <span className="block text-sm text-[var(--ff-muted)]">
            Email me once a week if I haven&apos;t been back to a course I started.
          </span>
        </span>
      </label>
      {error && (
        <div className="mt-3">
          <Notice>{error}</Notice>
        </div>
      )}
    </Panel>
  );
}

/* --------------------------------------------------------------------------
 * Help us report who we serve
 * ------------------------------------------------------------------------ */

function OneChoice({
  legend,
  options,
  value,
  onChange,
  name,
}: {
  legend: string;
  options: DemoOption[];
  value: string;
  onChange: (v: string) => void;
  name: string;
}) {
  return (
    <Field label={legend}>
      <select className={inputClass} name={name} value={value} onChange={(e) => onChange(e.target.value)}>
        <option value="">Skip this question</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
    </Field>
  );
}

function ManyChoice({
  legend,
  hint,
  options,
  value,
  onChange,
}: {
  legend: string;
  hint: string;
  options: DemoOption[];
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const toggle = (id: string, checked: boolean) => {
    if (!checked) return onChange(value.filter((v) => v !== id));
    if (id === PREFER_NOT) return onChange([PREFER_NOT]);
    if (id === "none") return onChange(["none"]);
    onChange([...value.filter((v) => v !== PREFER_NOT && v !== "none"), id]);
  };
  return (
    <fieldset>
      <legend className="text-sm font-medium text-[#0F1E45]">{legend}</legend>
      <p className="mb-2 text-xs text-[var(--ff-subtle)]">{hint}</p>
      <div className="grid gap-1.5 sm:grid-cols-2">
        {options.map((o) => (
          <label
            key={o.id}
            className={cn(
              "flex cursor-pointer items-start gap-2 rounded-lg border px-3 py-2 text-sm",
              value.includes(o.id) ? "border-[#0F1E45] bg-[#F0F3FA] ff-light" : "border-[#D5DBEA]"
            )}
          >
            <input
              type="checkbox"
              checked={value.includes(o.id)}
              onChange={(e) => toggle(o.id, e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#0F1E45]"
            />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function DemographicsCard({
  orgId,
  orgName,
  initial,
}: {
  orgId: string;
  orgName: string;
  initial: DemographicAnswers | null;
}) {
  const router = useRouter();
  const [a, setA] = useState<DemographicAnswers>(initial ?? EMPTY_ANSWERS);
  const [saved, setSaved] = useState(!!initial);
  const [busy, setBusy] = useState<"save" | "remove" | null>(null);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);
  const set = <K extends keyof DemographicAnswers>(key: K, value: DemographicAnswers[K]) => setA((prev) => ({ ...prev, [key]: value }));

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("save");
    setMessage(null);
    const res = await attempt(() => saveDemographics(orgId, a));
    setBusy(null);
    if (res.success) {
      setSaved(true);
      setMessage({ tone: "good", text: "Saved. Thank you." });
      router.refresh();
    } else {
      setMessage({ tone: "bad", text: res.error ?? SAVE_FAILED });
    }
  };

  const remove = async () => {
    setBusy("remove");
    setMessage(null);
    const res = await attempt(() => removeDemographics());
    setBusy(null);
    if (res.success) {
      setA(EMPTY_ANSWERS);
      setSaved(false);
      setMessage({ tone: "good", text: "Your answers are removed." });
      router.refresh();
    } else {
      setMessage({ tone: "bad", text: res.error ?? SAVE_FAILED });
    }
  };

  return (
    <Panel className="p-5 sm:p-7">
      <h2 className="text-lg font-bold tracking-tight">Help us report who we serve</h2>
      <p className="mt-1.5 text-sm text-[var(--ff-muted)]">
        {orgName} and Forever Forward report to funders how many people they reach. Every question is optional.
      </p>
      <ul className="mt-2 list-disc space-y-0.5 pl-5 text-sm text-[var(--ff-muted)]">
        <li>Only totals are ever shown, never your name.</li>
        <li>Any group smaller than 5 people is hidden.</li>
        <li>Your answers aren&apos;t shared with anyone with your name on them.</li>
        <li>You can change or remove them any time.</li>
      </ul>

      <form method="post" onSubmit={save} className="mt-5 space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Zip code" hint="Where you live. 5 digits.">
            <input
              className={inputClass}
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={5}
              value={a.zip}
              onChange={(e) => set("zip", e.target.value.replace(/\D/g, "").slice(0, 5))}
            />
          </Field>
          <OneChoice legend="Gender" name="gender" options={GENDER_OPTIONS} value={a.gender} onChange={(v) => set("gender", v)} />
          <OneChoice
            legend="Have you served in the military?"
            name="veteran"
            options={VETERAN_OPTIONS}
            value={a.veteran}
            onChange={(v) => set("veteran", v)}
          />
          <OneChoice
            legend="Work right now"
            name="employment"
            options={EMPLOYMENT_OPTIONS}
            value={a.employment_status}
            onChange={(v) => set("employment_status", v)}
          />
          <OneChoice
            legend="Highest school finished"
            name="education"
            options={EDUCATION_OPTIONS}
            value={a.education_level}
            onChange={(v) => set("education_level", v)}
          />
        </div>
        <ManyChoice
          legend="Race and ethnicity"
          hint="Pick any that fit."
          options={RACE_OPTIONS}
          value={a.race_ethnicity}
          onChange={(v) => set("race_ethnicity", v)}
        />
        <ManyChoice
          legend="Do any of these describe you?"
          hint="Pick any that fit. Funders for digital skills ask about these groups."
          options={COVERED_OPTIONS}
          value={a.covered_populations}
          onChange={(v) => set("covered_populations", v)}
        />
        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        <div className="flex flex-wrap gap-2">
          <Button type="submit" busy={busy === "save"} disabled={busy !== null}>
            Save my answers
          </Button>
          {saved && (
            <Button variant="danger" busy={busy === "remove"} disabled={busy !== null} onClick={remove}>
              Remove my answers
            </Button>
          )}
        </div>
      </form>
    </Panel>
  );
}

/** Shown when someone answered before but the org no longer asks: they can still delete. */
export function RemoveDemographicsCard() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const remove = async () => {
    setBusy(true);
    setError(null);
    const res = await attempt(() => removeDemographics());
    setBusy(false);
    if (res.success) {
      setDone(true);
      router.refresh();
    } else setError(res.error ?? SAVE_FAILED);
  };
  return (
    <Panel className="p-5 sm:p-7">
      <h2 className="text-lg font-bold tracking-tight">Your optional answers</h2>
      <p className="mt-1.5 text-sm text-[var(--ff-muted)]">
        {done
          ? "Your answers are removed."
          : "You answered our optional \"who we serve\" questions before. Only totals are ever shown. You can remove your answers."}
      </p>
      {error && (
        <div className="mt-3">
          <Notice>{error}</Notice>
        </div>
      )}
      {!done && (
        <Button variant="danger" size="sm" className="mt-3" busy={busy} onClick={remove}>
          Remove my answers
        </Button>
      )}
    </Panel>
  );
}
