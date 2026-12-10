"use client";

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, Check, ChevronDown, Lock, Target } from "lucide-react";
import { saveResponse, type PlayerModule, type PlayerStep } from "@/lib/actions/network/learning";
import { SAVE_FAILED, attempt, reportError } from "@/lib/network/report-error";
import type { SponsorView } from "@/lib/network/types";
import { Markdown } from "@/components/network/markdown";
import { SceneHost } from "@/components/network/scenes";
import { LabMemoryContext, LabOutcomeContext, wallClock, type LabOutcome } from "@/components/network/scenes/shared";
import { brandFor, type ScenePalette } from "@/components/network/scenes/theme";
import { cn } from "@/lib/utils";
import type { Elapsed } from "@/components/network/course-player";
import { useSceneEvents, useXpReport } from "./game";

/** A wait that `hold.current()` can cut short. */
function pause(ms: number, hold: { current: (() => void) | null }): Promise<void> {
  return new Promise((resolve) => {
    const id = setTimeout(() => {
      hold.current = null;
      resolve();
    }, ms);
    hold.current = () => {
      clearTimeout(id);
      hold.current = null;
      resolve();
    };
  });
}

/* --------------------------------------------------------------------------
 * Buttons on the stage
 * ------------------------------------------------------------------------ */

export function StageButton({
  children,
  busy = false,
  variant = "primary",
  className,
  disabled,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { busy?: boolean; variant?: "primary" | "quiet" }) {
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-lg px-5 py-3 text-[15px] font-semibold transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--stage-signal)] disabled:cursor-not-allowed disabled:opacity-45",
        variant === "primary"
          ? "bg-[var(--stage-signal)] text-[var(--stage-bg)]"
          : "border border-[var(--stage-line)] text-[var(--stage-text)]",
        className
      )}
      // `disabled` is taken out of `rest` so spreading it can't undo `busy`.
      disabled={disabled || busy}
      {...rest}
    >
      {children}
    </button>
  );
}

/** Something went wrong, said plainly on the stage, with what to do about it. */
export function StageNotice({ children, action }: { children: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div
      role="alert"
      className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FF8A7A]/50 bg-[#FF8A7A]/10 px-4 py-3 text-[15px] text-[var(--stage-text)]"
    >
      <p className="min-w-0 flex-1">{children}</p>
      {action}
    </div>
  );
}

/** Shown under a step whose "Continue" didn't save: the member stays put and can try again. */
export function SaveFailedNotice({ message, onRetry }: { message: string; onRetry: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto max-w-[700px]">
      <StageNotice
        action={
          <StageButton
            variant="quiet"
            busy={busy}
            onClick={async () => {
              setBusy(true);
              try {
                await onRetry();
              } finally {
                setBusy(false);
              }
            }}
          >
            Try again
          </StageButton>
        }
      >
        {message}
      </StageNotice>
    </div>
  );
}

export function ContinueRow({
  label = "Continue",
  busy,
  disabled,
  hint,
  onClick,
}: {
  label?: string;
  busy?: boolean;
  disabled?: boolean;
  hint?: string;
  onClick: () => void;
}) {
  return (
    <div className="mt-10 flex flex-wrap items-center justify-end gap-3">
      {hint && <p className="text-sm text-[var(--stage-muted)]">{hint}</p>}
      <StageButton busy={busy} disabled={disabled} onClick={onClick}>
        {label}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </StageButton>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * Chapter opener
 * ------------------------------------------------------------------------ */

export function ChapterHead({
  module,
  number,
  total,
  sponsor,
  showNotes,
}: {
  module: PlayerModule;
  number: number;
  total: number;
  sponsor: SponsorView | null;
  showNotes: boolean;
}) {
  return (
    <header className="relative mb-12 overflow-hidden rounded-3xl border border-[var(--stage-line)]">
      {module.coverImageUrl && (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={module.coverImageUrl} alt="" className="absolute inset-0 h-full w-full object-cover" />
          <div
            className="absolute inset-0"
            style={{ background: "linear-gradient(100deg, var(--stage-bg) 30%, color-mix(in srgb, var(--stage-bg) 55%, transparent) 70%, color-mix(in srgb, var(--stage-bg) 20%, transparent))" }}
            aria-hidden
          />
        </>
      )}
      <div className="relative px-6 py-12 sm:px-12 sm:py-16">
        <p
          className="font-[family-name:var(--font-ff-display)] text-[72px] font-extrabold leading-[0.8] text-transparent sm:text-[104px]"
          style={{ WebkitTextStroke: "1.5px var(--stage-signal)" }}
          aria-hidden
        >
          {String(number).padStart(2, "0")}
        </p>
        <p className="mt-6 text-[15px] text-[var(--stage-muted)]">
          Chapter {number} of {total}
        </p>
        <h2 className="mt-1 max-w-3xl font-[family-name:var(--font-ff-display)] text-5xl font-extrabold leading-[1] tracking-tight text-[var(--stage-text)] sm:text-6xl">
          {module.title}
        </h2>
        {module.summary && (
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-[var(--stage-text)]/85">{module.summary}</p>
        )}
        {sponsor && (
          <p className="mt-8 flex items-center gap-3 text-sm text-[var(--stage-muted)]">
            Presented by
            {(sponsor.logo_on_dark_url || sponsor.logo_url) && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={sponsor.logo_on_dark_url || sponsor.logo_url || ""} alt="" className="h-6 w-auto" />
            )}
            <span className="font-semibold text-[var(--stage-text)]">{sponsor.name}</span>
          </p>
        )}
        {showNotes && module.facilitatorNotes && (
          <FacilitatorNotes notes={module.facilitatorNotes} className="mt-8" />
        )}
      </div>
    </header>
  );
}

/**
 * The chapter's notes for whoever leads it, folded away until opened. Only
 * admins and instructors get the notes from the server at all.
 */
export function FacilitatorNotes({ notes, label, className }: { notes: string; label?: string; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className={cn("max-w-2xl rounded-xl border border-[var(--stage-line)] bg-[var(--stage-panel)]/90", className)}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left text-sm font-semibold text-[var(--stage-text)]"
      >
        {label ?? "Notes for whoever leads this chapter"}
        <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} aria-hidden />
      </button>
      {open && (
        <div className="border-t border-[var(--stage-line)] px-4 py-3">
          <Markdown text={notes} className="text-[15px]" />
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------------
 * The course's own voice: before a lesson ("open") and after it ("return")
 * ------------------------------------------------------------------------ */

export function VoiceStep({
  step,
  byline,
  onDone,
  continueLabel,
  lab,
}: {
  step: Extract<PlayerStep, { type: "segment" }>;
  byline: { name: string; role: string; photo: string | null } | null;
  onDone: () => Promise<void>;
  continueLabel: string;
  /** The lab this screen follows up on, and what the learner did in it (null when this device hasn't seen it). */
  lab?: { title: string; result: LabResult | null; onBack: () => void } | null;
}) {
  const [busy, setBusy] = useState(false);
  const isReturn = step.role === "return";
  return (
    <article className="mx-auto max-w-[700px]">
      {isReturn && (
        <div className="mb-8 flex items-center gap-4" aria-hidden>
          <span className="h-px flex-1 bg-[var(--stage-line)]" />
          <span className="text-sm font-semibold text-[var(--stage-signal)]">Back from the lesson</span>
          <span className="h-px flex-1 bg-[var(--stage-line)]" />
        </div>
      )}
      {byline && !isReturn && (
        <div className="mb-6 flex items-center gap-3">
          {byline.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={byline.photo} alt="" className="h-11 w-11 rounded-full object-cover ring-2 ring-[var(--stage-signal)]" />
          ) : null}
          <p className="text-sm leading-tight">
            <span className="block font-semibold text-[var(--stage-text)]">{byline.name}</span>
            <span className="text-[var(--stage-muted)]">{byline.role}</span>
          </p>
        </div>
      )}
      <h2 className="font-[family-name:var(--font-ff-display)] text-4xl font-extrabold leading-[1] tracking-tight text-[var(--stage-text)] sm:text-5xl">
        {step.title}
      </h2>
      {step.imageUrl && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={step.imageUrl} alt="" className="mt-8 aspect-[16/9] w-full rounded-2xl object-cover" />
      )}
      {lab?.result && <LabQuote title={lab.title} result={lab.result} onBack={lab.onBack} />}
      <div className="mt-7">
        <Markdown
          text={step.body}
          className="text-[19px] leading-[1.75] [&>p:first-child]:text-[22px] [&>p:first-child]:leading-[1.6] [&>p:first-child]:text-[var(--stage-text)]"
        />
      </div>
      <ContinueRow
        label={continueLabel}
        busy={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await onDone();
          } finally {
            setBusy(false);
          }
        }}
      />
    </article>
  );
}

/** What a learner did in a lab, kept on this device so the screen after the lesson can quote it. */
export interface LabResult {
  finished: boolean;
  proofs: string[];
}

/** The follow-up screen quotes the lab: what was proved, or a way back to a lab that was skipped. */
function LabQuote({ title, result, onBack }: { title: string; result: LabResult; onBack: () => void }) {
  if (result.finished && result.proofs.length > 0) {
    return (
      <div className="mt-7 rounded-2xl border border-[var(--stage-line)] bg-[var(--stage-panel)] p-5">
        <p className="text-sm font-semibold text-[var(--stage-signal)]">From your lab: {title}</p>
        <ul className="mt-2 space-y-1.5 text-[16px] leading-relaxed text-[var(--stage-text)]">
          {result.proofs.map((p) => (
            <li key={p} className="flex gap-2.5">
              <Check className="mt-1 h-4 w-4 shrink-0 text-[var(--stage-signal)]" strokeWidth={3} aria-hidden />
              <span>{p}</span>
            </li>
          ))}
        </ul>
      </div>
    );
  }
  if (result.finished) return null;
  return (
    <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--stage-line)] p-5">
      <p className="text-[16px] leading-relaxed text-[var(--stage-muted)]">
        You skipped <span className="font-semibold text-[var(--stage-text)]">{title}</span>, so this part talks about
        things you haven&apos;t tried yet.
      </p>
      <button
        type="button"
        onClick={onBack}
        className="rounded-lg border border-[var(--stage-line)] px-3 py-1.5 text-sm font-semibold text-[var(--stage-text)] hover:bg-[var(--stage-panel)]"
      >
        Go back to the lab
      </button>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * See it: an interactive scene
 * ------------------------------------------------------------------------ */

export function InteractiveStep({
  step,
  orgId,
  enrollmentId,
  sponsor,
  palette,
  previewSponsors,
  continueLabel,
  onDone,
}: {
  step: Extract<PlayerStep, { type: "interactive" }>;
  /** Only used to log a scene that fails against this step. */
  orgId?: string;
  enrollmentId?: string;
  sponsor: SponsorView | null;
  palette: ScenePalette;
  previewSponsors: SponsorView[] | null;
  continueLabel: string;
  /** Called with what happened in the lab: whether its checklist (or challenge) was finished, and the proof lines. */
  onDone: (result: LabResult) => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [outcome, setOutcome] = useState<LabOutcome | null>(null);
  const [cleared, setCleared] = useState(false);
  // Staff can see the scene as any sample sponsor would get it.
  const [preview, setPreview] = useState<string>("assigned");
  const shown =
    preview === "assigned" ? sponsor : preview === "none" ? null : previewSponsors?.find((s) => s.id === preview) ?? sponsor;
  const brand = brandFor(shown);
  const sceneEvent = useSceneEvents();
  // A lab is finished when its checklist is; a timed challenge when it's cleared.
  const challenge = step.sceneConfig?.challenge === true;
  const finished = challenge ? cleared : !!outcome && outcome.total > 0 && outcome.done === outcome.total;
  const proofs = challenge ? (cleared ? ["You cleared the chapter challenge."] : []) : (outcome?.proofs ?? []);

  return (
    <article className="mx-auto max-w-6xl">
      <div className="mx-auto mb-8 max-w-[700px]">
        <p className="text-sm font-semibold text-[var(--stage-signal)]">See it</p>
        <h2 className="mt-1 font-[family-name:var(--font-ff-display)] text-4xl font-extrabold leading-[1] tracking-tight text-[var(--stage-text)] sm:text-5xl">
          {step.title}
        </h2>
        {step.body && (
          <div className="mt-4">
            <Markdown text={step.body} className="text-[18px] leading-[1.7]" />
          </div>
        )}
      </div>

      {previewSponsors && previewSponsors.length > 0 && (
        <label className="mb-3 flex flex-wrap items-center justify-end gap-2 text-sm text-[var(--stage-muted)]">
          Preview with
          <select
            value={preview}
            onChange={(e) => setPreview(e.target.value)}
            className="rounded-md border border-[var(--stage-line)] bg-[var(--stage-panel)] px-2 py-1.5 text-[var(--stage-text)]"
          >
            <option value="assigned">{sponsor ? `${sponsor.name} (this chapter's sponsor)` : "This chapter as members see it"}</option>
            <option value="none">Forever Forward (no sponsor)</option>
            {previewSponsors
              .filter((s) => s.id !== sponsor?.id)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                  {s.is_sample ? " (sample)" : ""}
                </option>
              ))}
          </select>
        </label>
      )}

      <LabMemoryContext.Provider value={enrollmentId ? `ff-lab-tasks:${enrollmentId}:${step.itemId}` : null}>
      <LabOutcomeContext.Provider value={setOutcome}>
      <SceneHost
        key={`${step.scene}-${brand.name}`}
        scene={step.scene}
        config={step.sceneConfig}
        brand={brand}
        palette={palette}
        stepKey={step.key}
        orgId={orgId}
        enrollmentId={enrollmentId}
        onEvent={(event) => {
          if (event.type === "challenge-complete") setCleared(true);
          sceneEvent?.(step.itemId, event);
        }}
      />
      </LabOutcomeContext.Provider>
      </LabMemoryContext.Provider>

      {/* Continue never waits on the lab, or on the scene loading at all. Until
          the checklist is done it reads "Skip for now". A skipped lab is
          recorded as skipped (not finished): it earns no points and isn't
          counted as finished on the certificate, until it's finished later. */}
      <div className="mx-auto max-w-[700px]">
        <ContinueRow
          label={finished ? continueLabel : "Skip for now"}
          hint={
            finished
              ? undefined
              : !sceneEvent
                ? "You can skip it and come back. Your certificate counts the labs you finish."
                : challenge
                  ? "Clear the challenge to earn its points."
                  : "Finish the checklist to earn this lab's points."
          }
          busy={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onDone({ finished, proofs });
            } finally {
              setBusy(false);
            }
          }}
        />
      </div>
    </article>
  );
}

/* --------------------------------------------------------------------------
 * Reflection: a private answer that goes into the member's plan
 * ------------------------------------------------------------------------ */

const AUTOSAVE_MS = 1200;
/** How long to wait before each retry of a save that failed. */
const RETRY_MS = [2000, 5000, 12000];

/** What's typed is also kept on this device, so a failed save or a closed tab loses nothing. */
const draftKey = (enrollmentId: string, itemId: string) => `ff-draft:${enrollmentId}:${itemId}`;

// Storage can throw (private mode, a full disk, a locked-down browser) or hold
// anything, so every touch is guarded and every read is checked.
function readDraft(key: string): { body: string; at: number } | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as { body?: unknown; at?: unknown } | null;
    if (!parsed || typeof parsed.body !== "string" || typeof parsed.at !== "number") return null;
    return { body: parsed.body, at: parsed.at };
  } catch {
    return null;
  }
}

function writeDraft(key: string, body: string) {
  try {
    window.localStorage.setItem(key, JSON.stringify({ body, at: wallClock() }));
  } catch {
    // Without storage the draft just isn't kept.
  }
}

function clearDraft(key: string) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Nothing to clear.
  }
}

/**
 * Looks once for a draft worth bringing back: one that differs from what the
 * server has and was typed after the server's last save. Read through
 * useSyncExternalStore so the server render and hydration see "no draft".
 */
function restoredDraftReader(key: string, serverText: string, serverSavedAt: string | null) {
  let found: string | null | undefined;
  return () => {
    if (found === undefined) {
      const draft = readDraft(key);
      const savedMs = serverSavedAt ? Date.parse(serverSavedAt) : 0;
      const newer = !!draft && draft.at > (Number.isFinite(savedMs) ? savedMs : 0);
      found = draft && newer && draft.body.trim() !== "" && draft.body !== serverText ? draft.body : null;
    }
    return found;
  };
}

const subscribeNever = () => () => {};
const noDraft = () => null;

function cantFinish(error: string | undefined): string {
  const lead = "Your answer isn't saved yet, so this step can't finish.";
  // The server's own "didn't save" line would only say it twice.
  if (!error || error === SAVE_FAILED) return `${lead} Check your connection and try again.`;
  return `${lead} ${error}`;
}

export function ReflectionStep({
  step,
  orgId,
  enrollmentId,
  planTitle,
  elapsed,
  onSaved,
  onNext,
}: {
  step: Extract<PlayerStep, { type: "reflection" }>;
  orgId: string;
  enrollmentId: string;
  planTitle: string;
  /** Time on this step so far, sent when it finishes. */
  elapsed?: Elapsed;
  onSaved: (patch: { answer: string; savedAt?: string; percent?: number; done?: boolean }) => void;
  onNext: () => void;
}) {
  const storageKey = draftKey(enrollmentId, step.itemId);
  const [readRestored] = useState(() => restoredDraftReader(storageKey, step.answer, step.savedAt));
  /** Text typed on this device that never reached the server, if there is any. */
  const restored = useSyncExternalStore(subscribeNever, readRestored, noDraft);

  /** Null until the member types in this visit. */
  const [typed, setTyped] = useState<string | null>(null);
  /** The last text the server confirmed. */
  const [savedText, setSavedText] = useState(step.answer);
  /** True from the first failed save until one works. */
  const [failing, setFailing] = useState(false);
  const [savedHere, setSavedHere] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const report = useXpReport();

  const text = typed ?? restored ?? step.answer;
  const dirty = text !== savedText;

  // What the save loop reads: it runs across renders, so it can't use state.
  const latest = useRef(step.answer);
  const saved = useRef(step.answer);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const wake = useRef<(() => void) | null>(null);
  const saving = useRef(false);
  const alive = useRef(true);
  const touched = useRef(false);

  const logFailure = (what: string, detail: string | undefined) =>
    reportError("save_failed", {
      stepKey: step.key,
      enrollmentId,
      orgId,
      message: `${what}: ${detail ?? "no response (offline, or the page is out of date)"}`,
    });

  /**
   * Saves the newest text, and keeps at it: after a failure it tries again
   * three times (2s, 5s, 12s). Typing, "Save now" or coming back online
   * starts it again after that. One loop runs at a time.
   */
  const autosave = async () => {
    if (saving.current) return;
    saving.current = true;
    try {
      let tries = 0;
      while (alive.current) {
        const body = latest.current;
        if (body === saved.current) {
          // Nothing left to save (it went through another way, or was typed back).
          clearDraft(storageKey);
          setFailing(false);
          break;
        }
        const res = await attempt(() => saveResponse(orgId, enrollmentId, step.itemId, { body }));
        if (res.success) {
          saved.current = body;
          if (latest.current === body) clearDraft(storageKey);
          onSaved({ answer: body, savedAt: res.data?.savedAt });
          if (!alive.current) break;
          setSavedText(body);
          setFailing(false);
          setSavedHere(true);
          setError(null);
          tries = 0;
          // Newer text with a save already queued is left to that timer.
          if (latest.current === body || timer.current !== null) break;
          continue;
        }
        if (!alive.current) break;
        setFailing(true);
        if (tries === 0) logFailure("Reflection autosave failed", res.error);
        if (tries >= RETRY_MS.length) break;
        await pause(RETRY_MS[tries], wake);
        tries += 1;
      }
    } finally {
      saving.current = false;
    }
  };

  const queueSave = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      timer.current = null;
      void autosave();
    }, AUTOSAVE_MS);
  };

  /** Saves right away: cuts a retry wait short, or starts a new round. */
  const saveNow = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (wake.current) wake.current();
    else void autosave();
  };

  const change = (value: string) => {
    setTyped(value);
    setError(null);
    touched.current = true;
    latest.current = value;
    writeDraft(storageKey, value);
    queueSave();
  };

  const onOnline = useEffectEvent(() => {
    if (latest.current !== saved.current) saveNow();
  });
  // Leaving the step with unsaved text: send it once more on the way out. The
  // draft stays on this device until the server has it.
  const onLeave = useEffectEvent(() => {
    alive.current = false;
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    if (wake.current) wake.current();
    const body = latest.current;
    if (body === saved.current) return;
    void attempt(() => saveResponse(orgId, enrollmentId, step.itemId, { body })).then((res) => {
      if (!res.success) return;
      const draft = readDraft(storageKey);
      if (!draft || draft.body === body) clearDraft(storageKey);
      onSaved({ answer: body, savedAt: res.data?.savedAt });
    });
  });
  useEffect(() => {
    alive.current = true;
    const online = () => onOnline();
    window.addEventListener("online", online);
    return () => {
      window.removeEventListener("online", online);
      onLeave();
    };
  }, []);

  // A restored draft is unsaved text like any other: queue it.
  const onRestored = useEffectEvent((body: string) => {
    if (touched.current) return; // they're already typing
    latest.current = body;
    queueSave();
  });
  useEffect(() => {
    if (restored !== null) onRestored(restored);
  }, [restored]);

  const finish = async () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    setBusy(true);
    setError(null);
    try {
      const body = text;
      latest.current = body;
      const seconds = elapsed?.();
      const res = await attempt(() => saveResponse(orgId, enrollmentId, step.itemId, { body, complete: true, seconds }));
      if (!res.success || !res.data) {
        // Not saved means not finished. Stay here, say so, and keep trying.
        setFailing(true);
        setError(cantFinish(res.error));
        logFailure("Reflection didn't finish", res.error);
        saveNow();
        return;
      }
      saved.current = body;
      clearDraft(storageKey);
      setSavedText(body);
      setFailing(false);
      setSavedHere(true);
      report(res.data.gain);
      onSaved({ answer: body, savedAt: res.data.savedAt, percent: res.data.percent, done: true });
      onNext();
    } finally {
      setBusy(false);
    }
  };

  // A one-tap reflection keeps the pick on the first line and any note after it.
  const quick = step.quick;
  const picked = quick ? quick.find((o) => text === o || text.startsWith(`${o}\n`)) ?? null : null;
  const note = quick ? (picked ? text.slice(picked.length).replace(/^\n+/, "") : text) : "";
  const setQuick = (option: string | null, nextNote: string) =>
    change([option, nextNote.trim() ? nextNote : ""].filter(Boolean).join("\n\n"));
  const gameOn = useSceneEvents() !== null;
  const words = text.trim().split(/\s+/).filter(Boolean).length;

  const tooShort = quick ? !picked : text.trim().length < 2;
  const saveLine = !dirty
    ? savedText
      ? "Saved"
      : ""
    : failing
      ? "Not saved yet. It's kept on this device and we'll keep trying."
      : "Saving…";

  return (
    <article className="mx-auto max-w-[760px]">
      <p className="text-sm font-semibold text-[var(--stage-signal)]">{step.title || "Reflect"}</p>
      <h2 className="mt-3 font-[family-name:var(--font-ff-serif)] text-[34px] leading-[1.2] text-[var(--stage-text)] sm:text-[42px]">
        {step.prompt}
      </h2>
      {quick ? (
        <>
          <div className="mt-8 grid gap-2.5" role="radiogroup" aria-label="Your answer">
            {quick.map((o) => {
              const on = picked === o;
              return (
                <button
                  key={o}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setQuick(on ? null : o, note)}
                  className={cn(
                    "flex items-start gap-3 rounded-2xl border px-5 py-4 text-left text-[18px] leading-snug transition-colors",
                    on
                      ? "border-[var(--stage-signal)] bg-[var(--stage-panel)] text-[var(--stage-text)]"
                      : "border-[var(--stage-line)] text-[var(--stage-text)] hover:bg-[var(--stage-panel)]"
                  )}
                >
                  <span
                    className={cn(
                      "mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
                      on ? "border-[var(--stage-signal)] bg-[var(--stage-signal)] text-[var(--stage-bg)]" : "border-[var(--stage-line)]"
                    )}
                    aria-hidden
                  >
                    {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                  </span>
                  {o}
                </button>
              );
            })}
          </div>
          <label className="mt-4 block">
            <span className="text-sm text-[var(--stage-muted)]">Want to say more? Add a line (optional).</span>
            <textarea
              value={note}
              onChange={(e) => setQuick(picked, e.target.value)}
              rows={2}
              className="mt-1.5 w-full resize-y rounded-2xl border border-[var(--stage-line)] bg-[var(--stage-panel)] px-5 py-3 text-[17px] leading-relaxed text-[var(--stage-text)] focus:border-[var(--stage-signal)] focus:outline-none"
            />
          </label>
        </>
      ) : (
        <label className="mt-8 block">
          <span className="sr-only">Your answer</span>
          <textarea
            value={text}
            onChange={(e) => change(e.target.value)}
            rows={7}
            placeholder="Write it the way you'd say it."
            className="w-full resize-y rounded-2xl border border-[var(--stage-line)] bg-[var(--stage-panel)] px-5 py-4 text-[18px] leading-relaxed text-[var(--stage-text)] placeholder:text-[var(--stage-muted)] focus:border-[var(--stage-signal)] focus:outline-none"
          />
        </label>
      )}
      {restored !== null && !savedHere && (
        <p className="mt-2 text-sm text-[var(--stage-muted)]" role="status">
          We restored what you&apos;d typed on this device.
        </p>
      )}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
        <p className="flex items-center gap-1.5 text-[var(--stage-muted)]">
          <Lock className="h-3.5 w-3.5" aria-hidden />
          Only you can see this. It goes into {planTitle}.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <p className={dirty && failing ? "text-[#FF8A7A]" : "text-[var(--stage-muted)]"} role="status">
            {saveLine}
          </p>
          {dirty && failing && (
            <button
              type="button"
              onClick={saveNow}
              className="font-semibold text-[var(--stage-signal)] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--stage-signal)]"
            >
              Save now
            </button>
          )}
        </div>
      </div>
      {error && <StageNotice>{error}</StageNotice>}
      <ContinueRow
        label={step.done ? "Continue" : `Save to ${planTitle}`}
        busy={busy}
        disabled={tooShort}
        hint={
          tooShort
            ? quick
              ? "Pick the one that fits to keep going."
              : "Write a few words to keep going."
            : !quick && gameOn && words < 12
              ? "A sentence or two (12 words or more) earns the full 20 points."
              : undefined
        }
        onClick={step.done && !dirty && text === step.answer ? onNext : finish}
      />
    </article>
  );
}

/* --------------------------------------------------------------------------
 * Mission: something to do this week, with a checklist
 * ------------------------------------------------------------------------ */

export function MissionStep({
  step,
  orgId,
  enrollmentId,
  elapsed,
  onSaved,
  onNext,
  onDiscuss,
}: {
  step: Extract<PlayerStep, { type: "action" }>;
  orgId: string;
  enrollmentId: string;
  /** Time on this step so far, sent when the mission is accepted. */
  elapsed?: Elapsed;
  onSaved: (patch: { checked?: number[]; accepted?: boolean; answer?: string; percent?: number; done?: boolean }) => void;
  onNext: () => void;
  /** Opens this chapter's discussion thread in the org's community. Resolves false if it couldn't. */
  onDiscuss?: () => Promise<boolean>;
}) {
  const [discussing, setDiscussing] = useState(false);
  const [checked, setChecked] = useState<number[]>(step.checked);
  /** The answer to the mission's question, when it has one. */
  const [answer, setAnswer] = useState(step.answer);
  const [savedAnswer, setSavedAnswer] = useState(step.answer);
  const [answerSaving, setAnswerSaving] = useState(false);
  /** The box being saved. One at a time, so a failed save can be put back exactly. */
  const [savingBox, setSavingBox] = useState<number | null>(null);
  const [accepted, setAccepted] = useState(step.accepted);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const boxBusy = useRef(false);
  const report = useXpReport();

  const logFailure = (what: string, detail: string | undefined) =>
    reportError("save_failed", {
      stepKey: step.key,
      enrollmentId,
      orgId,
      message: `${what}: ${detail ?? "no response (offline, or the page is out of date)"}`,
    });

  const toggle = async (i: number) => {
    if (boxBusy.current) return;
    boxBusy.current = true;
    const before = checked;
    const next = before.includes(i) ? before.filter((x) => x !== i) : [...before, i].sort((a, b) => a - b);
    setChecked(next);
    setSavingBox(i);
    setError(null);
    try {
      const res = await attempt(() => saveResponse(orgId, enrollmentId, step.itemId, { checked: next }));
      if (res.success) {
        onSaved({ checked: next });
        return;
      }
      // Put the box back, so the list never shows something that isn't saved.
      setChecked(before);
      setError("That checkmark didn't save. Check your connection and try again.");
      logFailure("Mission checklist didn't save", res.error);
    } finally {
      boxBusy.current = false;
      setSavingBox(null);
    }
  };

  // Proof that it happened: one thing ticked, or the question answered. The
  // server checks the same rule.
  const answered = !!step.proofPrompt && answer.trim().length >= 2;
  const nothingToProve = step.checklist.length === 0 && !step.proofPrompt;
  const canAccept = checked.length > 0 || answered || nothingToProve;

  const saveAnswer = async () => {
    if (!step.proofPrompt || answer === savedAnswer) return;
    setAnswerSaving(true);
    setError(null);
    try {
      const res = await attempt(() => saveResponse(orgId, enrollmentId, step.itemId, { body: answer }));
      if (res.success) {
        setSavedAnswer(answer);
        onSaved({ answer });
        return;
      }
      setError("Your answer didn't save. Check your connection and try again.");
      logFailure("Mission answer didn't save", res.error);
    } finally {
      setAnswerSaving(false);
    }
  };

  const accept = async () => {
    if (!canAccept) return;
    setBusy(true);
    setError(null);
    try {
      const seconds = elapsed?.();
      const res = await attempt(() =>
        saveResponse(orgId, enrollmentId, step.itemId, {
          checked,
          accept: true,
          seconds,
          ...(step.proofPrompt ? { body: answer } : {}),
        })
      );
      if (!res.success || !res.data) {
        setError(res.error ?? SAVE_FAILED);
        logFailure("Mission wasn't accepted", res.error);
        return;
      }
      setAccepted(true);
      if (step.proofPrompt) setSavedAnswer(answer);
      report(res.data.gain);
      onSaved({ accepted: true, percent: res.data.percent, done: true, ...(step.proofPrompt ? { answer } : {}) });
    } finally {
      setBusy(false);
    }
  };

  const discuss = async () => {
    if (!onDiscuss) return;
    setDiscussing(true);
    setError(null);
    try {
      let opened = false;
      try {
        opened = await onDiscuss();
      } catch {
        opened = false;
      }
      if (!opened) setError("The discussion didn't open. Check your connection and try again.");
    } finally {
      setDiscussing(false);
    }
  };

  return (
    <article className="mx-auto max-w-[760px]">
      <div className="rounded-3xl border-2 border-[var(--stage-signal)] bg-[var(--stage-panel)] p-6 sm:p-10">
        <p className="flex items-center gap-2 text-sm font-semibold text-[var(--stage-signal)]">
          <Target className="h-4 w-4" aria-hidden />
          Your mission
          {step.together && (
            <span className="ml-1 rounded-full border border-[var(--stage-signal)] px-2 py-0.5 text-xs font-semibold">
              Do it together
            </span>
          )}
        </p>
        <h2 className="mt-2 font-[family-name:var(--font-ff-display)] text-4xl font-extrabold leading-[1] tracking-tight text-[var(--stage-text)] sm:text-5xl">
          {step.title}
        </h2>
        <div className="mt-5">
          <Markdown text={step.body} className="text-[18px] leading-[1.7]" />
        </div>
        {step.checklist.length > 0 &&
          // The first two are for tonight (about 15 minutes); the rest, for later in the week.
          [
            { label: "Tonight", from: 0, to: Math.min(2, step.checklist.length) },
            { label: "Later this week", from: 2, to: step.checklist.length },
          ]
            .filter((g) => g.to > g.from)
            .map((g) => (
              <div key={g.label} className="mt-6">
                {step.checklist.length > 2 && (
                  <p className="mb-2 text-sm font-semibold text-[var(--stage-signal)]">{g.label}</p>
                )}
                <ul className="space-y-2">
                  {step.checklist.slice(g.from, g.to).map((item, k) => {
                    const i = g.from + k;
                    const on = checked.includes(i);
                    return (
                      <li key={i}>
                        <label
                          className={cn(
                            "flex cursor-pointer items-start gap-3 rounded-xl border border-[var(--stage-line)] px-4 py-3 text-[16px] has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--stage-signal)]",
                            savingBox === i && "opacity-70"
                          )}
                        >
                          <input type="checkbox" checked={on} onChange={() => toggle(i)} className="sr-only" />
                          <span
                            className={cn(
                              "mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border-2",
                              on ? "border-[var(--stage-signal)] bg-[var(--stage-signal)] text-[var(--stage-bg)]" : "border-[var(--stage-line)]"
                            )}
                            aria-hidden
                          >
                            {on && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                          </span>
                          <span className={on ? "text-[var(--stage-muted)] line-through" : "text-[var(--stage-text)]"}>{item}</span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
        {step.proofPrompt && (
          <div className="mt-6">
            <label htmlFor={`proof-${step.itemId}`} className="block text-[16px] font-semibold text-[var(--stage-text)]">
              {step.proofPrompt}
            </label>
            <input
              id={`proof-${step.itemId}`}
              type="text"
              value={answer}
              maxLength={500}
              onChange={(e) => setAnswer(e.target.value)}
              onBlur={() => void saveAnswer()}
              className="mt-2 w-full rounded-xl border border-[var(--stage-line)] bg-[var(--stage-bg)] px-4 py-3 text-[16px] text-[var(--stage-text)] focus-visible:outline-2 focus-visible:outline-[var(--stage-signal)]"
            />
            <p className="mt-1.5 text-sm text-[var(--stage-muted)]">
              {answerSaving ? "Saving..." : "A few words is enough. Your instructor can see this answer."}
            </p>
          </div>
        )}
        {accepted && (
          <p className="mt-6 text-[15px] text-[var(--stage-muted)]" role="status">
            Mission accepted. Check things off here or in your journal whenever you get to them.
          </p>
        )}
        {accepted && onDiscuss && (
          <div className="mt-6 rounded-xl border border-[var(--stage-line)] p-4 sm:flex sm:items-center sm:justify-between sm:gap-4">
            <p className="text-[15px] text-[var(--stage-muted)]">
              Talk this chapter through with everyone else taking it here. Your journal stays private.
            </p>
            <StageButton variant="quiet" busy={discussing} className="mt-3 shrink-0 sm:mt-0" onClick={discuss}>
              Talk about it
            </StageButton>
          </div>
        )}
        {error && <StageNotice>{error}</StageNotice>}
      </div>
      {accepted ? (
        <ContinueRow onClick={onNext} />
      ) : (
        <div className="mt-10 flex flex-col items-end gap-2">
          <StageButton busy={busy} disabled={!canAccept} onClick={accept}>
            Accept the mission
            <ArrowRight className="h-4 w-4" aria-hidden />
          </StageButton>
          {!canAccept && (
            <p className="text-right text-sm text-[var(--stage-muted)]">
              {step.proofPrompt
                ? "Tick one thing you did, or answer the question, to accept it."
                : "Tick one thing you did to accept it."}
            </p>
          )}
        </div>
      )}
    </article>
  );
}
