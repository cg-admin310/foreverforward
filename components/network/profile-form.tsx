"use client";

import { useState } from "react";
import { saveLearnerProfile, type LearnerProfile } from "@/lib/actions/network/learning";
import { LEARNING_LENSES, LEARNING_STYLES } from "@/lib/network/constants";
import { Button, Field, Notice, Panel, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

export function ProfileForm({ initial }: { initial: LearnerProfile }) {
  const known = LEARNING_LENSES.some((l) => l.id === initial.lens);
  const [occupation, setOccupation] = useState(initial.occupation ?? "");
  const [style, setStyle] = useState(initial.style);
  const [lens, setLens] = useState(known ? initial.lens : "custom");
  const [custom, setCustom] = useState(known ? "" : initial.lensLabel ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "good" | "bad"; text: string } | null>(null);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setMessage(null);
    const res = await saveLearnerProfile({
      occupation,
      style,
      lens: lens === "custom" ? "custom" : lens,
      lensLabel: lens === "custom" ? custom : null,
    });
    setBusy(false);
    setMessage(
      res.success
        ? { tone: "good", text: "Saved. Your next lesson will open this way." }
        : { tone: "bad", text: res.error ?? "Could not save." }
    );
  };

  return (
    <Panel className="p-5 sm:p-7">
      <form method="post" onSubmit={submit} className="space-y-7">
        <fieldset>
          <legend className="mb-3 font-semibold">How should lessons read?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {LEARNING_STYLES.map((s) => (
              <label
                key={s.id}
                className={cn(
                  "cursor-pointer rounded-xl border p-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--org-ink)]",
                  style === s.id ? "border-[#0F1E45] bg-[#F0F3FA] ff-light" : "border-[#D5DBEA] hover:border-[#0F1E45]/40"
                )}
              >
                <input
                  type="radio"
                  name="style"
                  checked={style === s.id}
                  onChange={() => setStyle(s.id)}
                  className="sr-only"
                />
                <span className="block font-semibold leading-tight">{s.label}</span>
                <span className="mt-1 block text-sm text-[var(--ff-muted)]">{s.blurb}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="mb-1 font-semibold">Explain things using what I know</legend>
          <p className="mb-3 text-sm text-[var(--ff-muted)]">Examples and comparisons will come from this world.</p>
          <div className="flex flex-wrap gap-2">
            {[...LEARNING_LENSES, { id: "custom", label: "Something else" }].map((l) => (
              <label
                key={l.id}
                className={cn(
                  "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--org-ink)]",
                  lens === l.id
                    ? "border-[#0F1E45] bg-[#0F1E45] ff-dark text-white"
                    : "border-[#C2CADD] text-[#26345F] hover:border-[#0F1E45]/50"
                )}
              >
                <input type="radio" name="lens" checked={lens === l.id} onChange={() => setLens(l.id)} className="sr-only" />
                {l.label}
              </label>
            ))}
          </div>
          {lens === "custom" && (
            <input
              className={cn(inputClass, "mt-3")}
              value={custom}
              onChange={(e) => setCustom(e.target.value)}
              placeholder="Your job or a hobby, like HVAC repair or fishing"
              aria-label="What do you know well?"
              maxLength={60}
              required
            />
          )}
        </fieldset>

        <Field label="What do you do? (optional)" hint="Your job, or how you spend your days.">
          <input className={inputClass} value={occupation} onChange={(e) => setOccupation(e.target.value)} maxLength={80} />
        </Field>

        {message && <Notice tone={message.tone}>{message.text}</Notice>}
        <Button type="submit" busy={busy}>
          Save how I learn
        </Button>
      </form>
    </Panel>
  );
}
