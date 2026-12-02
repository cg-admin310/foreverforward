"use client";

import { useEffect, useState } from "react";
import { BookOpen, Check, Footprints, LayoutPanelTop, ListOrdered, Loader2 } from "lucide-react";
import {
  DEFAULT_LENS,
  DEFAULT_STYLE,
  LEARNING_LENSES,
  LEARNING_STYLES,
  customLensId,
  isStandard,
  lensLabel,
} from "@/lib/network/constants";
import type { LearnerPrefs } from "@/lib/network/types";
import { DAILY_LIMIT_MESSAGE, prefsKey, requestLesson } from "@/components/network/lesson-engine-client";
import { Markdown } from "@/components/network/markdown";
import { Button, inputClass } from "@/components/network/ui";
import { cn } from "@/lib/utils";

const STYLE_ICON: Record<string, React.ElementType> = {
  standard: BookOpen,
  visual: LayoutPanelTop,
  story: Footprints,
  steps: ListOrdered,
};

type Sample = {
  text: string;
  state: "writing" | "ready" | "engine_off" | "daily_limit" | "unavailable" | "failed";
};

const UNAVAILABLE_NOTE: Record<string, string> = {
  engine_off:
    "This version hasn't been written yet, and lesson rewriting isn't switched on for this site. Plain and simple with everyday examples is always available.",
  daily_limit: DAILY_LIMIT_MESSAGE,
  unavailable: "This version isn't available. Try another style or topic, or go with plain and simple.",
  failed: "We couldn't write that sample just now. Try again in a moment, or go with plain and simple.",
};

/**
 * "How do you want to learn this one?" The member picks a style and a lens,
 * and sees the opening of the lesson written that way before committing.
 */
export function LessonChooser({
  orgId,
  lessonId,
  lessonTitle,
  initial,
  firstTime,
  engineOn,
  onUse,
  onCancel,
}: {
  orgId: string;
  lessonId: string;
  lessonTitle: string;
  initial: LearnerPrefs | null;
  firstTime: boolean;
  engineOn: boolean;
  onUse: (prefs: LearnerPrefs, makeDefault: boolean) => Promise<void> | void;
  onCancel?: () => void;
}) {
  const known = (id: string) => LEARNING_LENSES.some((l) => l.id === id);
  const [style, setStyle] = useState(initial?.style ?? DEFAULT_STYLE);
  const [lens, setLens] = useState(initial && known(initial.lens) ? initial.lens : initial ? "custom" : DEFAULT_LENS);
  const [custom, setCustom] = useState(initial && !known(initial.lens) ? initial.lensLabel ?? "" : "");
  const [makeDefault, setMakeDefault] = useState(firstTime);
  const [saving, setSaving] = useState(false);
  // One sample per style + lens, kept so flipping back to a choice is instant.
  const [samples, setSamples] = useState<Record<string, Sample>>({});

  const customReady = custom.trim().length >= 2;
  const prefs: LearnerPrefs | null =
    lens === "custom"
      ? customReady
        ? { style, lens: customLensId(custom), lensLabel: custom.trim() }
        : null
      : { style, lens, lensLabel: lensLabel(lens) };
  const key = prefs ? prefsKey(prefs) : "";

  // Fetch the sample a beat after the member stops choosing.
  useEffect(() => {
    if (!prefs) return;
    if (samples[key]) return;
    const controller = new AbortController();
    const put = (sample: Sample) => setSamples((prev) => ({ ...prev, [key]: sample }));
    const timer = setTimeout(async () => {
      put({ text: "", state: "writing" });
      const result = await requestLesson(
        { orgId, lessonId, prefs, mode: "sample" },
        (text) => put({ text, state: "writing" }),
        controller.signal
      );
      if (!result.ok && result.reason === "aborted") {
        // Dropped mid-write: forget it so it is fetched fresh next time.
        setSamples((prev) => {
          const next = { ...prev };
          delete next[key];
          return next;
        });
        return;
      }
      put(
        result.ok
          ? { text: result.text, state: "ready" }
          : { text: "", state: result.reason === "aborted" ? "failed" : result.reason }
      );
    }, 450);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
    // `key` stands in for prefs (same style + lens means the same sample).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, orgId, lessonId]);

  const shown = key ? samples[key] ?? null : null;
  const unavailable = !!shown && Object.hasOwn(UNAVAILABLE_NOTE, shown.state);
  const plain = prefs ? isStandard(prefs.style, prefs.lens) : false;

  const use = async (chosen: LearnerPrefs) => {
    setSaving(true);
    await onUse(chosen, makeDefault);
    setSaving(false);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-[#D5DBEA] bg-white ff-light">
      <div
        className="border-b border-[#D5DBEA] bg-[var(--org-primary)] px-5 py-5 text-[var(--org-on-primary)] sm:px-7"
        style={{ "--ff-ring": "var(--org-on-primary)" } as React.CSSProperties}
      >
        <p className="text-sm text-[var(--org-on-primary)]">Up next: {lessonTitle}</p>
        <h2 className="mt-1 text-2xl font-bold tracking-tight">How do you want to learn this one?</h2>
        <p className="mt-1.5 max-w-2xl text-[15px] text-[var(--org-on-primary)]">
          Everyone learns the same ideas. You choose how they&apos;re explained. Versions other than the original are
          reworded by AI from our lesson, and AI can make mistakes; tell your facilitator if something looks off.
        </p>
      </div>

      <div className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
        <div className="space-y-7 p-5 sm:p-7">
          <fieldset>
            <legend className="mb-3 font-semibold">How should it read?</legend>
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              {LEARNING_STYLES.map((s) => {
                const Icon = STYLE_ICON[s.id] ?? BookOpen;
                const on = style === s.id;
                return (
                  <label
                    key={s.id}
                    className={cn(
                      "flex cursor-pointer gap-3 rounded-xl border p-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--org-ink)]",
                      on ? "border-[#0F1E45] bg-[#F0F3FA] ff-light" : "border-[#D5DBEA] hover:border-[#0F1E45]/40"
                    )}
                  >
                    <input
                      type="radio"
                      name="style"
                      value={s.id}
                      checked={on}
                      onChange={() => setStyle(s.id)}
                      className="sr-only"
                    />
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#26345F]" aria-hidden />
                    <span>
                      <span className="block font-semibold leading-tight">{s.label}</span>
                      <span className="mt-1 block text-sm leading-snug text-[var(--ff-muted)]">{s.blurb}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          <fieldset>
            <legend className="mb-1 font-semibold">Explain it using what you know</legend>
            <p className="mb-3 text-sm text-[var(--ff-muted)]">The examples and comparisons will come from this world.</p>
            <div className="flex flex-wrap gap-2">
              {[...LEARNING_LENSES, { id: "custom", label: "Something else" }].map((l) => {
                const on = lens === l.id;
                return (
                  <label
                    key={l.id}
                    className={cn(
                      "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--org-ink)]",
                      on
                        ? "border-[#0F1E45] bg-[#0F1E45] ff-dark text-white"
                        : "border-[#C2CADD] text-[#26345F] hover:border-[#0F1E45]/50"
                    )}
                  >
                    <input
                      type="radio"
                      name="lens"
                      value={l.id}
                      checked={on}
                      onChange={() => setLens(l.id)}
                      className="sr-only"
                    />
                    {l.label}
                  </label>
                );
              })}
            </div>
            {lens === "custom" && (
              <input
                className={cn(inputClass, "mt-3")}
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
                placeholder="Your job or a hobby, like HVAC repair or fishing"
                aria-label="What do you know well?"
                maxLength={60}
                autoFocus
              />
            )}
          </fieldset>
        </div>

        <div className="flex flex-col border-t border-[#D5DBEA] bg-[#F5F7FC] ff-light lg:border-l lg:border-t-0">
          <div className="flex items-center justify-between gap-3 px-5 pt-5 sm:px-7">
            <h3 className="font-semibold">Here&apos;s how it would read</h3>
            {shown?.state === "writing" && (
              <span className="flex items-center gap-1.5 text-sm text-[var(--ff-muted)]">
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
                Writing your sample
              </span>
            )}
          </div>
          <div className="min-h-[260px] flex-1 px-5 py-4 sm:px-7" aria-live="polite">
            {!prefs ? (
              <p className="text-[15px] text-[var(--ff-muted)]">Tell us what you know well and we&apos;ll show you a sample.</p>
            ) : unavailable ? (
              <p className="rounded-lg border border-[#EBD9A6] bg-[#FDF6E3] px-4 py-3 text-[15px] text-[#6B4F0A]">
                {shown ? UNAVAILABLE_NOTE[shown.state] : null}
              </p>
            ) : shown?.text ? (
              <div className="relative">
                <Markdown text={shown.text} className="text-[16px]" />
                {shown.state === "ready" && (
                  <p className="mt-4 text-sm text-[var(--ff-subtle)]">That&apos;s just the opening. The full lesson continues from here.</p>
                )}
              </div>
            ) : (
              <div className="space-y-3 pt-1" aria-hidden>
                {[92, 100, 84, 96, 60].map((w, i) => (
                  <div key={i} className="h-3.5 animate-pulse rounded bg-[#E9E6DC]" style={{ width: `${w}%` }} />
                ))}
              </div>
            )}
          </div>

          <div className="space-y-3 border-t border-[#D5DBEA] bg-white ff-light px-5 py-4 sm:px-7">
            <label className="flex cursor-pointer items-start gap-2.5 text-sm text-[#26345F]">
              <input
                type="checkbox"
                checked={makeDefault}
                onChange={(e) => setMakeDefault(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--org-ink)]"
              />
              Use this for my other lessons too. I can change it on any lesson.
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                size="lg"
                busy={saving}
                disabled={!prefs || (unavailable && !plain) || (!engineOn && !plain && shown?.state !== "ready")}
                onClick={() => prefs && use(prefs)}
              >
                {!saving && <Check className="h-4 w-4" aria-hidden />}
                Use this version
              </Button>
              {!plain && (
                <Button
                  variant="ghost"
                  disabled={saving}
                  onClick={() => use({ style: DEFAULT_STYLE, lens: DEFAULT_LENS, lensLabel: lensLabel(DEFAULT_LENS) })}
                >
                  Keep it plain and simple
                </Button>
              )}
              {onCancel && (
                <Button variant="ghost" disabled={saving} onClick={onCancel} className="ml-auto">
                  Cancel
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
