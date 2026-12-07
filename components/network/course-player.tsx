"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { scrollToTop, useStepFocus } from "@/lib/network/use-step-focus";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  Loader2,
  Lock,
  RotateCcw,
  SlidersHorizontal,
  XCircle,
} from "lucide-react";
import {
  completeItem,
  saveLessonChoice,
  submitTest,
  type GradedTest,
  type PlayerData,
  type PlayerStep,
  type TestScore,
} from "@/lib/actions/network/learning";
import { saveStepFeedback, saveSurvey } from "@/lib/actions/network/feedback";
import { formatPrice, isStandard, lensLabel, orgPath, styleLabel } from "@/lib/network/constants";
import {
  FEEDBACK_COMMENT_MAX,
  FINAL_COOLDOWN_MS,
  FINAL_FREE_FAILS,
  STEP_SECONDS_CAP,
  SURVEY_COMMENT_MAX,
  SURVEY_QUESTIONS,
  TEST_SECONDS_CAP,
  type MissedObjective,
} from "@/lib/network/learning-rules";
import { SAVE_FAILED, attempt, reportError } from "@/lib/network/report-error";
import type { LearnerPrefs, LearnerQuestion } from "@/lib/network/types";
import {
  DAILY_LIMIT_MESSAGE,
  prefsKey,
  requestLesson,
  type EngineResult,
} from "@/components/network/lesson-engine-client";
import { LessonChooser } from "@/components/network/lesson-chooser";
import { Markdown } from "@/components/network/markdown";
import { SponsorPage } from "@/components/network/signature/sponsor-page";
import { useXpReport } from "@/components/network/signature/game";
import { Button, LinkButton, Notice, Panel, ProgressBar, formatDay } from "@/components/network/ui";
import { cn } from "@/lib/utils";

type LessonStepData = Extract<PlayerStep, { type: "lesson" }>;
type TestStepData = Extract<PlayerStep, { type: "pretest" | "posttest" | "final" }>;

const PLAIN: LearnerPrefs = { style: "standard", lens: "general", lensLabel: lensLabel("general") };

/** For the error log, when an action threw instead of answering. */
const NO_RESPONSE = "no response (offline, or the page is out of date)";
const ANSWERS_NOT_SAVED = "Your answers didn't save. Check your connection and try again.";

/* --------------------------------------------------------------------------
 * Time on task
 * ------------------------------------------------------------------------ */

/** Reads the seconds spent so far, capped (30 minutes unless a cap is given). Call from event handlers only. */
export type Elapsed = (cap?: number) => number;

/**
 * Times the step `stepKey` with the tab in view: the clock pauses while the
 * tab is hidden and starts over when the step changes.
 */
export function useStepTimer(stepKey: string | null): Elapsed {
  const clock = useRef<{ ms: number; since: number | null }>({ ms: 0, since: null });
  useEffect(() => {
    const c = clock.current;
    c.ms = 0;
    c.since = stepKey && document.visibilityState === "visible" ? performance.now() : null;
    if (!stepKey) return;
    const onVisibility = () => {
      if (document.visibilityState === "hidden") {
        if (c.since !== null) {
          c.ms += performance.now() - c.since;
          c.since = null;
        }
      } else if (c.since === null) {
        c.since = performance.now();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [stepKey]);
  return useCallback((cap: number = STEP_SECONDS_CAP) => {
    const c = clock.current;
    const running = c.since !== null ? performance.now() - c.since : 0;
    return Math.min(cap, Math.max(0, Math.round((c.ms + running) / 1000)));
  }, []);
}

/**
 * The step to open from the address (#step-key) on first load, if it's one
 * the member can reach. The players keep the current step there.
 */
export function useStepHash(
  steps: PlayerStep[],
  index: number,
  reachable: (i: number) => boolean,
  open: (i: number) => void
) {
  useEffect(() => {
    const key = decodeURIComponent(window.location.hash.slice(1));
    if (!key) return;
    const i = steps.findIndex((s) => s.key === key);
    if (i >= 0 && reachable(i)) open(i);
    // Only on first load.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const key = steps[index]?.key;
    const url = new URL(window.location.href);
    url.hash = key ? encodeURIComponent(key) : "";
    window.history.replaceState(window.history.state, "", url);
  }, [index, steps]);
}

/** Whole seconds until `iso`, ticking once a second; null before the first tick or with no time. */
function useSecondsUntil(iso: string | null): number | null {
  const [left, setLeft] = useState<{ iso: string; seconds: number } | null>(null);
  useEffect(() => {
    if (!iso) return;
    const target = Date.parse(iso);
    const tick = () => setLeft({ iso, seconds: Math.max(0, Math.ceil((target - Date.now()) / 1000)) });
    const first = window.setTimeout(tick, 0);
    const id = window.setInterval(tick, 1000);
    return () => {
      window.clearTimeout(first);
      window.clearInterval(id);
    };
  }, [iso]);
  return iso && left?.iso === iso ? left.seconds : null;
}

export function CoursePlayer({ data, orgSlug }: { data: PlayerData; orgSlug: string }) {
  const [steps, setSteps] = useState(data.steps);
  const [percent, setPercent] = useState(data.percent);
  const [prefs, setPrefs] = useState(data.prefs);
  const [pretest, setPretest] = useState<TestScore | null>(data.pretestScore);
  const firstOpen = steps.findIndex((s) => !s.done);
  const [index, setIndex] = useState(firstOpen === -1 ? steps.length : firstOpen);
  const stepRef = useStepFocus(index);
  const [outlineOpen, setOutlineOpen] = useState(false);
  /** The step whose "Continue" didn't save, and what to tell the member. */
  const [saveError, setSaveError] = useState<{ key: string; message: string } | null>(null);

  const coursesHref = orgPath(orgSlug, "courses");
  // A step opens once every step before it is done, and its chapter is open.
  const reachable = (i: number) => (i === 0 || steps.slice(0, i).every((s) => s.done)) && !steps[i]?.opensLabel;
  const elapsed = useStepTimer(steps[index]?.key ?? null);
  useStepHash(steps, index, reachable, setIndex);

  if (data.locked) {
    return (
      <div className="mx-auto max-w-xl">
        <BackLink href={coursesHref} />
        <Panel className="p-7 text-center">
          <Lock className="mx-auto h-7 w-7 text-[var(--ff-subtle)]" aria-hidden />
          <h1 className="mt-3 text-xl font-bold tracking-tight">{data.course.title}</h1>
          {data.locked.reason === "payment" ? (
            <p className="mx-auto mt-2 max-w-md text-[15px] text-[var(--ff-muted)]">
              You&apos;re signed up. This course is {formatPrice(data.locked.priceCents)}, and it opens as soon as
              your organization confirms your payment. Ask an admin if you&apos;ve already paid.
            </p>
          ) : (
            <p className="mx-auto mt-2 max-w-md text-[15px] text-[var(--ff-muted)]">
              You&apos;re in. This class starts {formatDay(data.locked.startsOn)}.
              {data.scheduleNote ? ` ${data.scheduleNote}` : ""}
            </p>
          )}
          <LinkButton href={coursesHref} variant="outline" className="mt-6">
            Back to courses
          </LinkButton>
        </Panel>
      </div>
    );
  }

  const go = (i: number) => {
    setIndex(i);
    setOutlineOpen(false);
    setSaveError(null);
    scrollToTop();
  };
  const patch = (key: string, change: Partial<PlayerStep>) =>
    setSteps((prev) => prev.map((s) => (s.key === key ? ({ ...s, ...change } as PlayerStep) : s)));
  const markDone = (key: string, change?: Partial<PlayerStep>) => patch(key, { ...change, done: true });
  const next = () => go(index + 1);
  const goToChapter = (moduleId: string) => {
    const i = steps.findIndex((s) => s.moduleId === moduleId);
    if (i >= 0) go(i);
  };
  // A step is only done, and the member only moves on, once the server has
  // it. If the save fails (or the call itself throws) they stay on the step
  // with a "Try again" under it.
  const finishItem = async (s: PlayerStep & { itemId: string }) => {
    if (s.done) {
      next();
      return;
    }
    const seconds = elapsed();
    const res = await attempt(() => completeItem(data.orgId, data.enrollmentId, s.itemId, seconds));
    if (!res.success || !res.data) {
      setSaveError({ key: s.key, message: res.error ?? SAVE_FAILED });
      reportError("save_failed", {
        stepKey: s.key,
        enrollmentId: data.enrollmentId,
        orgId: data.orgId,
        message: `Step didn't complete: ${res.error ?? NO_RESPONSE}`,
      });
      return;
    }
    setPercent(res.data.percent);
    markDone(s.key);
    next();
  };

  const step = steps[index];
  const finished = index >= steps.length;

  const outline = (
    <ol className="space-y-0.5">
      {steps.map((s, i) => {
        const current = i === index;
        const open = reachable(i);
        return (
          <li key={s.key}>
            <button
              type="button"
              disabled={!open}
              onClick={() => go(i)}
              aria-current={current ? "step" : undefined}
              className={cn(
                "flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm leading-snug transition-colors",
                current ? "bg-[#EBEFF8] ff-light font-semibold text-[#0F1E45]" : "text-[#26345F]",
                open ? "hover:bg-[#EBEFF8]" : "cursor-not-allowed opacity-50"
              )}
            >
              <span className="mt-0.5 shrink-0">
                {s.done ? (
                  <CheckCircle2 className="h-4 w-4 text-[#2F7A36]" aria-label="Done" />
                ) : s.type === "lesson" ? (
                  <span className="block h-4 w-4 rounded-[5px] border-2 border-[var(--org-ink)]" aria-hidden />
                ) : s.type === "segment" ? (
                  <span className="mx-[3px] mt-[3px] block h-2.5 w-2.5 rounded-full border-2 border-[#A9A598]" aria-hidden />
                ) : (
                  <CircleDot className="h-4 w-4 text-[var(--ff-subtle)]" aria-hidden />
                )}
              </span>
              <span>
                <span className={cn(s.type === "segment" && !current && "text-[var(--ff-subtle)]")}>{s.title}</span>
                {s.opensLabel && <span className="mt-0.5 block text-xs text-[var(--ff-subtle)]">Opens {s.opensLabel}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );

  return (
    <div>
      <BackLink href={coursesHref} />
      <div className="grid gap-8 lg:grid-cols-[280px_minmax(0,1fr)]">
        <aside className="lg:sticky lg:top-24 lg:max-h-[calc(100vh-7rem)] lg:self-start lg:overflow-y-auto">
          <h1 className="text-lg font-bold leading-snug tracking-tight">{data.course.title}</h1>
          <div className="mt-3 flex items-center gap-3">
            <ProgressBar percent={percent} />
            <span className="text-xs tabular-nums text-[var(--ff-subtle)]">{percent}%</span>
          </div>
          <button
            type="button"
            onClick={() => setOutlineOpen((v) => !v)}
            aria-expanded={outlineOpen}
            className="mt-4 flex w-full items-center justify-between rounded-lg border border-[#D5DBEA] bg-white ff-light px-3.5 py-2.5 text-sm font-medium lg:hidden"
          >
            {finished ? "Course outline" : `Step ${index + 1} of ${steps.length}`}
            <ChevronDown className={cn("h-4 w-4 transition-transform", outlineOpen && "rotate-180")} aria-hidden />
          </button>
          <nav aria-label="Course outline" className={cn("mt-4", !outlineOpen && "hidden lg:block")}>
            {outline}
            <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 border-t border-[#D5DBEA] px-2.5 pt-3 text-xs text-[var(--ff-subtle)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="block h-3 w-3 rounded-[4px] border-2 border-[var(--org-ink)]" aria-hidden />
                A lesson you can have explained your way
              </span>
            </p>
          </nav>
        </aside>

        <div
          ref={stepRef}
          tabIndex={-1}
          role="region"
          aria-label={finished ? "Course finished" : `Step ${index + 1} of ${steps.length}`}
          className="min-w-0 outline-none"
        >
          {finished ? (
            <>
              <Finished data={data} pretest={pretest} steps={steps} coursesHref={coursesHref} onReview={() => go(0)} />
              <div className="mx-auto mt-6 max-w-2xl">
                <SurveyCard data={data} tone="light" />
              </div>
            </>
          ) : step.opensLabel ? (
            <ChapterNotOpen
              opensLabel={step.opensLabel}
              chapterTitle={data.modules.find((m) => m.id === step.moduleId)?.title ?? null}
              tone="light"
            />
          ) : step.type === "segment" ? (
            <SegmentStep
              key={step.key}
              step={step}
              isLast={index === steps.length - 1}
              onDone={() => finishItem(step)}
            />
          ) : step.type === "lesson" ? (
            <LessonStep
              key={step.key}
              step={step}
              data={data}
              prefs={prefs}
              elapsed={elapsed}
              onPrefs={(p, makeDefault) => {
                if (makeDefault) setPrefs({ ...p, isSet: true });
                setSteps((prev) => prev.map((s) => (s.key === step.key ? ({ ...s, choice: p } as PlayerStep) : s)));
              }}
              onQuiz={(graded) => {
                setPercent(graded.percent);
                setSteps((prev) =>
                  prev.map((s) =>
                    s.key === step.key
                      ? ({ ...s, last: { score: graded.score, total: graded.total, passed: true } } as PlayerStep)
                      : s
                  )
                );
              }}
              onDone={() => finishItem(step)}
            />
          ) : step.type === "sponsor" ? (
            <SponsorPage
              key={step.key}
              sponsor={step.sponsor}
              tone="light"
              onContinue={() => finishItem(step)}
            />
          ) : step.type === "pretest" || step.type === "posttest" || step.type === "final" ? (
            <TestStep
              key={step.key}
              step={step}
              data={data}
              pretest={pretest}
              elapsed={elapsed}
              onGraded={(graded) => {
                setPercent(graded.percent);
                const last = { score: graded.score, total: graded.total, passed: graded.passed };
                if (step.type === "pretest") setPretest(last);
                const change = {
                  last,
                  retryAt: graded.retryAt,
                  missed: graded.passed ? null : graded.missedObjectives,
                } as Partial<PlayerStep>;
                if (graded.passed) markDone(step.key, change);
                else patch(step.key, change);
              }}
              onNext={next}
              onGoToChapter={goToChapter}
            />
          ) : (
            <div className="mx-auto max-w-2xl rounded-xl border border-[#D5DBEA] bg-white ff-light p-6 text-[15px] text-[var(--ff-muted)]">
              This step isn&apos;t available in this view. Continue to the next one.
              <div className="mt-4">
                <Button onClick={next}>Continue</Button>
              </div>
            </div>
          )}
          {step && !step.opensLabel && data.course.collectStepFeedback && (step.type === "lesson" || step.type === "segment") && (
            <div className="mx-auto mt-6 max-w-2xl">
              <StepFeedback key={step.key} data={data} itemId={step.itemId} tone="light" />
            </div>
          )}
          {saveError && step && saveError.key === step.key && "itemId" in step && (
            <SaveFailed message={saveError.message} onRetry={() => finishItem(step)} />
          )}
        </div>
      </div>
    </div>
  );
}

/** Shown under a step whose "Continue" didn't save: the member stays put and can try again. */
function SaveFailed({ message, onRetry }: { message: string; onRetry: () => Promise<void> }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="mx-auto mt-5 max-w-2xl">
      <Notice>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>{message}</span>
          <Button
            size="sm"
            variant="outline"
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
          </Button>
        </div>
      </Notice>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * Shared by both players. `tone` is "light" on paper and white panels,
 * "stage" on the signature player's dark stage.
 * ------------------------------------------------------------------------ */

type Tone = "light" | "stage";

const TONE = {
  light: {
    muted: "text-[var(--ff-muted)]",
    line: "border-[#C2CADD]",
    chosen: "border-[#0F1E45] bg-[#0F1E45] ff-dark text-white",
    field: "border-[#C2CADD] bg-white ff-light text-[#0F1E45] placeholder:text-[var(--ff-subtle)] focus:border-[#0F1E45]",
    panel: "rounded-xl border border-[#D5DBEA] bg-white ff-light text-[#0F1E45]",
    bad: "text-[#96291A]",
  },
  stage: {
    muted: "text-[var(--stage-muted)]",
    line: "border-[var(--stage-line)]",
    chosen: "border-[var(--stage-signal)] bg-[var(--stage-signal)] text-[var(--stage-bg)]",
    field:
      "border-[var(--stage-line)] bg-[var(--stage-panel)] text-[var(--stage-text)] placeholder:text-[var(--stage-muted)] focus:border-[var(--stage-signal)]",
    panel: "rounded-2xl border border-[var(--stage-line)] bg-[var(--stage-panel)] text-[var(--stage-text)]",
    bad: "text-[#FF8A7A]",
  },
} as const;

/** Shown in place of a step whose chapter hasn't opened yet for the member's class. */
export function ChapterNotOpen({
  opensLabel,
  chapterTitle,
  tone,
}: {
  opensLabel: string;
  chapterTitle: string | null;
  tone: Tone;
}) {
  const t = TONE[tone];
  return (
    <div className={cn("mx-auto max-w-2xl p-7 text-center", t.panel)}>
      <Lock className={cn("mx-auto h-7 w-7", t.muted)} aria-hidden />
      <h2 className="mt-3 text-xl font-bold tracking-tight">
        {chapterTitle ? `${chapterTitle} opens ${opensLabel}` : `This part opens ${opensLabel}`}
      </h2>
      <p className={cn("mx-auto mt-2 max-w-md text-[15px]", t.muted)}>
        Your class opens it at that session. Everything before it is ready now, and you can look back over it any time.
      </p>
    </div>
  );
}

/** "Was this clear?" under a lesson or section. A comment box only after "Not really", and only for adults. */
export function StepFeedback({ data, itemId, tone }: { data: PlayerData; itemId: string; tone: Tone }) {
  const t = TONE[tone];
  const [answer, setAnswer] = useState<boolean | null>(data.stepFeedback[itemId] ?? null);
  const [comment, setComment] = useState("");
  /** The comment box: opens after "Not really" is saved, closes once the comment is sent. */
  const [boxOpen, setBoxOpen] = useState(false);
  const [commentSent, setCommentSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async (clear: boolean, text?: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await attempt(() => saveStepFeedback(data.enrollmentId, itemId, { clear, comment: text ?? null }));
      if (!res.success) {
        setError("That didn't send. Check your connection and try again.");
        reportError("save_failed", {
          stepKey: itemId,
          enrollmentId: data.enrollmentId,
          orgId: data.orgId,
          message: `Step feedback didn't save: ${res.error ?? NO_RESPONSE}`,
        });
        return false;
      }
      setAnswer(clear);
      return true;
    } finally {
      setBusy(false);
    }
  };

  const choice = (value: boolean, label: string) => (
    <button
      type="button"
      disabled={busy}
      aria-pressed={answer === value}
      onClick={async () => {
        if (!(await send(value))) return;
        setBoxOpen(!value);
        setCommentSent(false);
      }}
      className={cn(
        "rounded-full border px-3 py-1 text-sm font-semibold transition-colors disabled:opacity-60",
        answer === value ? t.chosen : t.line
      )}
    >
      {label}
    </button>
  );

  return (
    <div className={cn("text-sm", t.muted)}>
      <div className="flex flex-wrap items-center gap-2">
        <span>Was this clear?</span>
        {choice(true, "Yes")}
        {choice(false, "Not really")}
        {answer !== null && !error && <span role="status">Thanks for telling us.</span>}
      </div>
      {answer === false && data.isAdult && boxOpen && (
        <div className="mt-3 max-w-lg">
          <label className="block">
            <span className="mb-1.5 block">What was unclear? (optional)</span>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={FEEDBACK_COMMENT_MAX}
              rows={3}
              className={cn("w-full resize-y rounded-lg border px-3 py-2 text-[15px] focus:outline-none", t.field)}
            />
          </label>
          <button
            type="button"
            disabled={busy || comment.trim().length === 0}
            onClick={async () => {
              if (!(await send(false, comment))) return;
              setBoxOpen(false);
              setCommentSent(true);
            }}
            className={cn("mt-2 rounded-lg border px-3 py-1.5 font-semibold disabled:opacity-50", t.line)}
          >
            {busy ? "Sending…" : "Send"}
          </button>
        </div>
      )}
      {commentSent && <p className="mt-2" role="status">Got it. That helps us fix it.</p>}
      {error && (
        <p className={cn("mt-2", t.bad)} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** The optional end-of-course survey. Skipping is fine; it never affects the certificate. */
export function SurveyCard({ data, tone }: { data: PlayerData; tone: Tone }) {
  const t = TONE[tone];
  const [ratings, setRatings] = useState<Record<string, number>>(data.survey?.ratings ?? {});
  const [comment, setComment] = useState(data.survey?.comment ?? "");
  const [phase, setPhase] = useState<"ask" | "sent" | "skipped">(data.survey ? "sent" : "ask");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (phase === "skipped") return null;
  if (phase === "sent") {
    return (
      <div className={cn("p-5 text-[15px]", t.panel)} role="status">
        Thanks for telling us how it went.{" "}
        <button type="button" onClick={() => setPhase("ask")} className="font-semibold underline underline-offset-4">
          Change my answers
        </button>
      </div>
    );
  }

  const ready = Object.keys(ratings).length > 0 || (data.isAdult && comment.trim().length > 0);
  const send = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await attempt(() =>
        saveSurvey(data.enrollmentId, { ratings, comment: data.isAdult ? comment : null })
      );
      if (!res.success) {
        setError(res.error ?? "That didn't send. Check your connection and try again.");
        reportError("save_failed", {
          stepKey: "survey",
          enrollmentId: data.enrollmentId,
          orgId: data.orgId,
          message: `Survey didn't save: ${res.error ?? NO_RESPONSE}`,
        });
        return;
      }
      setPhase("sent");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section aria-labelledby="survey-title" className={cn("p-5 text-left sm:p-6", t.panel)}>
      <h3 id="survey-title" className="text-lg font-bold">
        Tell us how it went
      </h3>
      <p className={cn("mt-1 text-sm", t.muted)}>Optional. 1 means not at all, 5 means very much.</p>
      <div className="mt-4 space-y-4">
        {SURVEY_QUESTIONS.map((q) => (
          <fieldset key={q.id}>
            <legend className="text-[15px] font-medium">{q.text}</legend>
            <div className="mt-2 flex gap-2">
              {[1, 2, 3, 4, 5].map((n) => {
                const on = ratings[q.id] === n;
                return (
                  <label
                    key={n}
                    className={cn(
                      "flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border text-sm font-semibold has-[:focus-visible]:outline-2",
                      on ? t.chosen : t.line
                    )}
                  >
                    <input
                      type="radio"
                      name={`survey-${q.id}`}
                      checked={on}
                      onChange={() => setRatings((prev) => ({ ...prev, [q.id]: n }))}
                      className="sr-only"
                    />
                    {n}
                  </label>
                );
              })}
            </div>
          </fieldset>
        ))}
        {data.isAdult && (
          <label className="block">
            <span className="text-[15px] font-medium">Anything else? (optional)</span>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              maxLength={SURVEY_COMMENT_MAX}
              rows={3}
              className={cn("mt-2 w-full resize-y rounded-lg border px-3 py-2 text-[15px] focus:outline-none", t.field)}
            />
          </label>
        )}
      </div>
      {error && (
        <p className={cn("mt-3 text-sm", t.bad)} role="alert">
          {error}
        </p>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={busy || !ready}
          onClick={send}
          className={cn("rounded-lg border px-4 py-2 text-sm font-semibold disabled:opacity-50", t.chosen)}
        >
          {busy ? "Sending…" : "Send"}
        </button>
        <button type="button" onClick={() => setPhase("skipped")} className={cn("text-sm font-semibold", t.muted)}>
          Skip
        </button>
      </div>
    </section>
  );
}

function BackLink({ href }: { href: string }) {
  return (
    <Link
      href={href}
      className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden />
      Courses
    </Link>
  );
}

/* --------------------------------------------------------------------------
 * Section written for the course's audience
 * ------------------------------------------------------------------------ */

function SegmentStep({
  step,
  isLast,
  onDone,
}: {
  step: Extract<PlayerStep, { type: "segment" }>;
  isLast: boolean;
  onDone: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  return (
    <article className="mx-auto max-w-2xl">
      <h2 className="text-[28px] font-bold leading-tight tracking-tight sm:text-[32px]">{step.title}</h2>
      <div className="mt-6 border-l-2 border-[var(--org-accent)] pl-5 sm:pl-6">
        <Markdown text={step.body} className="text-[18px] leading-[1.75]" />
      </div>
      <div className="mt-9 flex justify-end">
        <Button
          size="lg"
          busy={busy}
          onClick={async () => {
            setBusy(true);
            try {
              await onDone();
            } finally {
              setBusy(false);
            }
          }}
        >
          {isLast ? "Finish" : "Continue"}
          {!busy && <ArrowRight className="h-4 w-4" aria-hidden />}
        </Button>
      </div>
    </article>
  );
}

/* --------------------------------------------------------------------------
 * Lesson: choose how it reads, read it, check yourself
 * ------------------------------------------------------------------------ */

type Loaded = {
  key: string;
  text: string;
  state: "writing" | "ready";
  note: null | "fallback" | "engine_off" | "daily_limit" | "unavailable";
};

/** A lesson request is given up on when no new text has arrived for this long. */
const LESSON_WAIT_MS = 25_000;
/** The plain version is the lesson as written, with nothing to wait for. */
const PLAIN_WAIT_MS = 10_000;

/**
 * One request for a lesson that can't hang: if no text arrives for `waitMs`
 * (before the first word, or part-way through), it's stopped and `stalled`
 * is true. `outer` stops it when the step goes away.
 */
async function loadLesson(
  input: Parameters<typeof requestLesson>[0],
  waitMs: number,
  onText: (textSoFar: string) => void,
  outer: AbortSignal
): Promise<{ result: EngineResult; stalled: boolean }> {
  const local = new AbortController();
  const stop = () => local.abort();
  outer.addEventListener("abort", stop);
  let stalled = false;
  const stall = () => {
    stalled = true;
    local.abort();
  };
  let timer = setTimeout(stall, waitMs);
  try {
    const result = await requestLesson(
      input,
      (text) => {
        clearTimeout(timer);
        timer = setTimeout(stall, waitMs);
        onText(text);
      },
      local.signal
    );
    return { result, stalled };
  } finally {
    clearTimeout(timer);
    outer.removeEventListener("abort", stop);
  }
}

/** Why a lesson request failed, for the error log. */
function whyFailed(load: { result: EngineResult; stalled: boolean }): string {
  if (load.stalled) return "no text for too long";
  return load.result.ok ? "ok" : load.result.reason;
}

export function LessonStep({
  step,
  data,
  prefs,
  elapsed,
  onPrefs,
  onQuiz,
  onDone,
}: {
  step: LessonStepData;
  data: PlayerData;
  prefs: PlayerData["prefs"];
  /** Time on this step so far, sent with the quiz. */
  elapsed?: Elapsed;
  onPrefs: (prefs: LearnerPrefs, makeDefault: boolean) => void;
  onQuiz: (graded: GradedTest) => void;
  onDone: () => Promise<void>;
}) {
  // A lesson opens with the member's saved choice for it, else their usual
  // way of learning. With neither, they choose first.
  const active: LearnerPrefs | null =
    step.choice ?? (prefs.isSet ? { style: prefs.style, lens: prefs.lens, lensLabel: prefs.lensLabel } : null);
  const [choosing, setChoosing] = useState(active === null);
  const [content, setContent] = useState<Loaded | null>(null);
  const [quizDone, setQuizDone] = useState(step.questions.length === 0 || !!step.last || step.done);
  const [busy, setBusy] = useState(false);
  // Test out: someone who already knows this can take the lesson's check
  // first. TEST_OUT_SHARE right skips the reading, with full credit; fewer, and
  // they read it (the check at the end is another try).
  const canTestOut = step.questions.length >= 3 && !step.done && !step.last;
  const [testOut, setTestOut] = useState<"offer" | "taking" | "passed" | "missed" | null>(canTestOut ? "offer" : null);
  const [testOutScore, setTestOutScore] = useState<{ score: number; total: number } | null>(null);
  const [readAnyway, setReadAnyway] = useState(false);
  const testOutNeed = Math.ceil(step.questions.length * TEST_OUT_SHARE);
  /** Bumped by "Try again" to load the lesson afresh. */
  const [loadTry, setLoadTry] = useState(0);
  /** The load (style + lens + try) that ended with nothing to read. */
  const [failedLoad, setFailedLoad] = useState<string | null>(null);
  /** The member's choice is in use but couldn't be remembered. */
  const [choiceUnsaved, setChoiceUnsaved] = useState(false);
  const report = useXpReport();

  const key = active ? prefsKey(active) : "";
  const loadId = `${key}#${loadTry}`;

  useEffect(() => {
    if (!active || choosing) return;
    const controller = new AbortController();
    const { signal } = controller;
    const log = (message: string) =>
      reportError("lesson_load", { stepKey: step.key, enrollmentId: data.enrollmentId, orgId: data.orgId, message });
    (async () => {
      const first = await loadLesson(
        { orgId: data.orgId, lessonId: step.lessonId, prefs: active, mode: "full" },
        LESSON_WAIT_MS,
        (text) => setContent({ key, text, state: "writing", note: null }),
        signal
      );
      if (signal.aborted) return;
      if (first.result.ok) {
        setContent({ key, text: first.result.text, state: "ready", note: null });
        return;
      }
      // The tailored version couldn't be written (or stopped arriving): the
      // lesson as authored always can.
      const plain = await loadLesson(
        { orgId: data.orgId, lessonId: step.lessonId, prefs: PLAIN, mode: "full" },
        PLAIN_WAIT_MS,
        () => {},
        signal
      );
      if (signal.aborted) return;
      if (plain.result.ok) {
        // Switched off, over today's limit, or blocked by staff: each has its
        // own note. Anything else (a stall included) is a plain "couldn't".
        const reason = first.stalled ? "failed" : first.result.reason;
        const note: Loaded["note"] =
          reason === "engine_off" || reason === "daily_limit" || reason === "unavailable" ? reason : "fallback";
        setContent({ key, text: plain.result.text, state: "ready", note });
        if (note === "fallback") log(`Tailored lesson failed (${whyFailed(first)}); the plain version was shown.`);
        return;
      }
      // Neither version arrived. Say so and offer another try, never an endless spinner.
      setContent(null);
      setFailedLoad(loadId);
      log(`Lesson didn't load. First try: ${whyFailed(first)}. Plain version: ${whyFailed(plain)}.`);
    })();
    return () => controller.abort();
    // `key` stands in for `active` (same style + lens means the same lesson
    // text), and `loadTry` for `loadId`. The ids are only used for the error log.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, loadTry, choosing, data.orgId, step.lessonId]);

  if (choosing) {
    return (
      <LessonChooser
        orgId={data.orgId}
        lessonId={step.lessonId}
        lessonTitle={step.title}
        initial={active}
        firstTime={!prefs.isSet}
        engineOn={data.engineOn}
        onCancel={active ? () => setChoosing(false) : undefined}
        onUse={async (chosen, makeDefault) => {
          // If this doesn't save, carry on: the lesson still reads the way
          // they chose. It just isn't remembered for next time.
          const res = await attempt(() => saveLessonChoice(step.lessonId, chosen, makeDefault));
          setChoiceUnsaved(!res.success);
          if (!res.success) {
            reportError("save_failed", {
              stepKey: step.key,
              enrollmentId: data.enrollmentId,
              orgId: data.orgId,
              message: `Lesson choice wasn't remembered: ${res.error ?? NO_RESPONSE}`,
            });
          }
          onPrefs(chosen, makeDefault);
          setChoosing(false);
        }}
      />
    );
  }

  const current = content?.key === key ? content : null;
  const loadFailed = !current && failedLoad === loadId;
  const tailored = active && !isStandard(active.style, active.lens);

  return (
    <article className="mx-auto max-w-2xl">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#EBEFF8] ff-light px-4 py-2.5">
        <p className="text-sm text-[#26345F]">
          {tailored ? (
            <>
              Written for you: <span className="font-semibold">{styleLabel(active!.style)}</span>, through{" "}
              <span className="font-semibold">{active!.lensLabel ?? lensLabel(active!.lens)}</span>
            </>
          ) : (
            <>
              Reading the <span className="font-semibold">plain and simple</span> version
            </>
          )}
        </p>
        <button
          type="button"
          onClick={() => setChoosing(true)}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0F1E45] underline-offset-4 hover:underline"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          Explain it another way
        </button>
      </div>

      <h2 className="mt-6 text-[28px] font-bold leading-tight tracking-tight sm:text-[32px]">{step.title}</h2>
      {step.estMinutes && <p className="mt-1.5 text-sm text-[var(--ff-subtle)]">About {step.estMinutes} minutes</p>}

      {testOut === "offer" && (
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#D5DBEA] px-4 py-3">
          <p className="text-[15px] text-[#26345F]">
            Know this already? Answer the {step.questions.length} questions first. Get {testOutNeed} right and skip the
            reading, with full credit.
          </p>
          <Button size="sm" variant="outline" onClick={() => setTestOut("taking")}>
            Test out
          </Button>
        </div>
      )}
      {testOut === "taking" && (
        <section className="mt-6 rounded-2xl border border-[#D5DBEA] p-5">
          <h3 className="text-xl font-bold tracking-tight">Test out of this lesson</h3>
          <p className="mt-1 text-[15px] text-[var(--ff-muted)]">
            Get {testOutNeed} of {step.questions.length} right and you can move on. If not, the lesson is right below.
          </p>
          <div className="mt-5">
            <Quiz
              questions={step.questions}
              submitLabel="Check my answers"
              allowRetry={false}
              onSubmit={async (answers) => {
                const seconds = elapsed?.(TEST_SECONDS_CAP);
                const res = await attempt(() =>
                  submitTest(data.orgId, data.enrollmentId, { kind: "lesson", lessonId: step.lessonId }, answers, seconds)
                );
                if (res.success && res.data) {
                  report(res.data.gain);
                  onQuiz(res.data);
                  setTestOutScore({ score: res.data.score, total: res.data.total });
                  if (res.data.score >= testOutNeed) {
                    setQuizDone(true);
                    setTestOut("passed");
                  } else {
                    setTestOut("missed");
                  }
                } else {
                  reportError("save_failed", {
                    stepKey: step.key,
                    enrollmentId: data.enrollmentId,
                    orgId: data.orgId,
                    message: `Test-out quiz didn't save: ${res.error ?? NO_RESPONSE}`,
                  });
                }
                return res;
              }}
            />
          </div>
        </section>
      )}
      {testOut === "missed" && testOutScore && (
        <div className="mt-5">
          <Notice>
            You got {testOutScore.score} of {testOutScore.total}. Read the lesson below: the check at the end is another try.
          </Notice>
        </div>
      )}
      {testOut === "passed" && testOutScore && (
        <div className="mt-6 space-y-4">
          <Notice tone="good">
            You got {testOutScore.score} of {testOutScore.total}. You know this one, so you can skip the reading with full
            credit.
          </Notice>
          <div className="flex flex-wrap items-center justify-end gap-3">
            {!readAnyway && (
              <Button variant="outline" onClick={() => setReadAnyway(true)}>
                Read it anyway
              </Button>
            )}
            <Button
              size="lg"
              busy={busy}
              onClick={async () => {
                setBusy(true);
                try {
                  await onDone();
                } finally {
                  setBusy(false);
                }
              }}
            >
              Continue
              {!busy && <ArrowRight className="h-4 w-4" aria-hidden />}
            </Button>
          </div>
        </div>
      )}
      {(testOut === "taking" || (testOut === "passed" && !readAnyway)) ? null : (
      <>

      {current?.note && (
        <div className="mt-5">
          <Notice tone="warn">
            {current.note === "engine_off"
              ? "That version isn't available yet. Here is the plain and simple version."
              : current.note === "daily_limit"
                ? DAILY_LIMIT_MESSAGE
                : current.note === "unavailable"
                  ? "That version isn't available, so here is the plain and simple version. You can pick another with \"Explain it another way\"."
                  : "We couldn't write your version just now, so here is the plain and simple version. You can try again with \"Explain it another way\"."}
          </Notice>
        </div>
      )}

      {choiceUnsaved && (
        <div className="mt-5">
          <Notice tone="warn">
            Your choice wasn&apos;t saved, so you may be asked again next time. This lesson uses it now.
          </Notice>
        </div>
      )}

      <div className="mt-6" aria-busy={!loadFailed && current?.state !== "ready"}>
        {loadFailed ? (
          <Notice>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span>This lesson didn&apos;t load. Check your connection and try again.</span>
              <Button size="sm" variant="outline" onClick={() => setLoadTry((n) => n + 1)}>
                Try again
              </Button>
            </div>
          </Notice>
        ) : current?.text ? (
          <Markdown text={current.text} />
        ) : (
          <div className="space-y-6" role="status">
            <p className="flex items-center gap-2 text-[15px] text-[var(--ff-muted)]">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden />
              {tailored ? "Writing this lesson your way…" : "Opening your lesson…"}
            </p>
            <div className="space-y-3" aria-hidden>
              {[96, 100, 88, 94, 72, 100, 90, 64].map((w, i) => (
                <div key={i} className="h-4 animate-pulse rounded bg-[#E3E8F3] ff-light" style={{ width: `${w}%` }} />
              ))}
            </div>
          </div>
        )}
        {current?.state === "writing" && current.text && (
          <p className="mt-4 flex items-center gap-2 text-sm text-[var(--ff-subtle)]" role="status">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />
            Still writing…
          </p>
        )}
      </div>

      {current?.state === "ready" && (
        <>
          {step.questions.length > 0 && (
            <section className="mt-10 border-t border-[#D5DBEA] pt-8">
              <h3 className="text-xl font-bold tracking-tight">Check yourself</h3>
              <p className="mt-1 text-[15px] text-[var(--ff-muted)]">
                {step.questions.length} quick question{step.questions.length === 1 ? "" : "s"}. This isn&apos;t graded.
              </p>
              <div className="mt-5">
                <Quiz
                  questions={step.questions}
                  submitLabel="Check my answers"
                  previous={step.last}
                  onSubmit={async (answers) => {
                    const seconds = elapsed?.(TEST_SECONDS_CAP);
                    const res = await attempt(() =>
                      submitTest(data.orgId, data.enrollmentId, { kind: "lesson", lessonId: step.lessonId }, answers, seconds)
                    );
                    if (res.success && res.data) {
                      setQuizDone(true);
                      report(res.data.gain);
                      onQuiz(res.data);
                    } else {
                      // The quiz keeps the answers and shows the message; "Check my answers" is the retry.
                      reportError("save_failed", {
                        stepKey: step.key,
                        enrollmentId: data.enrollmentId,
                        orgId: data.orgId,
                        message: `Lesson quiz didn't save: ${res.error ?? NO_RESPONSE}`,
                      });
                    }
                    return res;
                  }}
                />
              </div>
            </section>
          )}
          <div className="mt-9 flex items-center justify-end gap-3">
            {!quizDone && <p className="text-sm text-[var(--ff-subtle)]">Answer the questions to continue.</p>}
            <Button
              size="lg"
              busy={busy}
              disabled={!quizDone}
              onClick={async () => {
                setBusy(true);
                try {
                  await onDone();
                } finally {
                  setBusy(false);
                }
              }}
            >
              Continue
              {!busy && <ArrowRight className="h-4 w-4" aria-hidden />}
            </Button>
          </div>
        </>
      )}
      </>
      )}
    </article>
  );
}

/* --------------------------------------------------------------------------
 * Questions
 * ------------------------------------------------------------------------ */

export function Quiz({
  questions,
  submitLabel,
  previous,
  hideReview = false,
  allowRetry = true,
  onSubmit,
}: {
  questions: LearnerQuestion[];
  submitLabel: string;
  previous?: TestScore | null;
  hideReview?: boolean;
  /** Offer "Try again" once graded. Off for one-time tests and for a final exam not yet passed. */
  allowRetry?: boolean;
  onSubmit: (answers: Record<string, number>) => Promise<{ success: boolean; data?: GradedTest; error?: string }>;
}) {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [graded, setGraded] = useState<GradedTest | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const complete = questions.every((q) => typeof answers[q.id] === "number");
  const reviewOf = (id: string) => graded?.review.find((r) => r.id === id);

  // If the answers don't save, nothing is graded: the choices stay as they
  // are and the same button sends them again.
  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await onSubmit(answers);
      if (!res.success || !res.data) {
        setError(res.error ?? ANSWERS_NOT_SAVED);
        return;
      }
      setGraded(res.data);
    } catch {
      setError(ANSWERS_NOT_SAVED);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-7">
      {previous && !graded && (
        <p className="text-sm text-[var(--ff-muted)]">
          Last time you got {previous.score} of {previous.total}. Answer again any time.
        </p>
      )}
      {questions.map((q, n) => {
        const review = reviewOf(q.id);
        return (
          <fieldset key={q.id} disabled={!!graded}>
            <legend className="text-[17px] font-semibold leading-snug">
              <span className="mr-1.5 tabular-nums text-[var(--ff-subtle)]">{n + 1}.</span>
              {q.prompt}
            </legend>
            <div className="mt-3 space-y-2">
              {q.options.map((option, i) => {
                const chosen = answers[q.id] === i;
                const showRight = review && review.correctIndex === i;
                const showWrong = review && chosen && !review.correct;
                return (
                  <label
                    key={i}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-3 text-[16px] leading-snug transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-[var(--org-ink)]",
                      showRight
                        ? "border-[#8BC08F] bg-[#EEF7EC]"
                        : showWrong
                          ? "border-[#E3A79C] bg-[#FDF0ED]"
                          : chosen
                            ? "border-[#0F1E45] bg-[#F0F3FA] ff-light"
                            : "border-[#D5DBEA] bg-white ff-light hover:border-[#0F1E45]/40",
                      graded && "cursor-default"
                    )}
                  >
                    <input
                      type="radio"
                      name={q.id}
                      checked={chosen}
                      onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: i }))}
                      className="mt-1 h-4 w-4 accent-[#0F1E45]"
                    />
                    <span className="flex-1">{option}</span>
                    {showRight && <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#2F7A36]" aria-label="Correct answer" />}
                    {showWrong && <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B5402E]" aria-label="Your answer" />}
                  </label>
                );
              })}
            </div>
            {review?.explanation && !hideReview && (
              <p className="mt-2.5 text-[15px] text-[#26345F]">
                <span className="font-semibold">{review.correct ? "Right. " : "Not quite. "}</span>
                {review.explanation}
              </p>
            )}
          </fieldset>
        );
      })}
      {error && <Notice>{error}</Notice>}
      {graded ? (
        <div className="flex flex-wrap items-center gap-3">
          <p className="font-semibold" role="status">
            You got {graded.score} of {graded.total}.
          </p>
          {allowRetry && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setGraded(null);
                setAnswers({});
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              Try again
            </Button>
          )}
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <Button variant="primary" busy={busy} disabled={!complete} onClick={submit}>
            {submitLabel}
          </Button>
          {!complete && (
            <span className="text-sm text-[var(--ff-subtle)]">
              {questions.filter((q) => typeof answers[q.id] === "number").length} of {questions.length} answered
            </span>
          )}
        </div>
      )}
    </div>
  );
}

const TEST_COPY: Record<TestStepData["type"], { title: string; lead: string; submit: string }> = {
  pretest: {
    title: "Before you start",
    lead: "A few questions to see where you're starting. Most people miss more than half of these the first time, and that's fine: it's your starting line. Guess when you're not sure. It doesn't count for or against you, and at the end you'll see how far you've come.",
    submit: "Save my answers",
  },
  final: {
    title: "Final exam",
    lead: "Covers every chapter. If you don't pass, you'll see what to review and can try again.",
    submit: "Submit exam",
  },
  posttest: {
    title: "After the course",
    lead: "The same kind of questions you saw at the start, so you can see what changed. You answer these once.",
    submit: "Save my answers",
  },
};

/** In a course with the game layer the pre-test is the "Baseline run", worded for it. */
const BASELINE_COPY = {
  title: "Baseline run",
  lead: "A few questions to mark where you're starting. Most people miss more than half the first time. That's the point: at the end you'll take a check like this one and see how far you've climbed. Guess when you're not sure. It doesn't count against you.",
  submit: "Save my baseline",
};

/** The share of a lesson's check a learner needs right to test out of the reading (4 of 5). */
const TEST_OUT_SHARE = 0.8;

/** "9:41" from seconds. */
function clockText(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** What to go back over after a final exam that didn't pass, with a way to each chapter. */
function ReviewList({
  missed,
  onGoToChapter,
}: {
  missed: MissedObjective[];
  onGoToChapter?: (chapterId: string) => void;
}) {
  if (missed.length === 0) return <p className="mt-2">Look back over the chapters, then try again.</p>;
  return (
    <ul className="mt-3 space-y-2.5">
      {missed.map((o) => (
        <li key={o.key} className="flex gap-2.5">
          <span className="mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-60" aria-hidden />
          <span>
            {o.text}
            {onGoToChapter ? (
              <>
                {" "}
                <button
                  type="button"
                  onClick={() => onGoToChapter(o.chapterId)}
                  className="font-semibold underline underline-offset-4"
                >
                  Go to {o.chapterTitle}
                </button>
              </>
            ) : (
              <span className="opacity-75"> ({o.chapterTitle})</span>
            )}
          </span>
        </li>
      ))}
    </ul>
  );
}

export function TestStep({
  step,
  data,
  pretest,
  elapsed,
  onGraded,
  onNext,
  onGoToChapter,
}: {
  step: TestStepData;
  data: PlayerData;
  pretest: TestScore | null;
  /** Time on this step so far, sent with the answers. */
  elapsed?: Elapsed;
  onGraded: (graded: GradedTest) => void;
  onNext: () => void;
  /** Opens a chapter (its first step), for the objectives a failed final exam points to. */
  onGoToChapter?: (chapterId: string) => void;
}) {
  const [graded, setGraded] = useState<GradedTest | null>(null);
  /** Bumped for another try at the final exam, so the form starts fresh. */
  const [round, setRound] = useState(0);
  const report = useXpReport();
  const copy = step.type === "pretest" && data.course.gameMode ? BASELINE_COPY : TEST_COPY[step.type];
  const isFinal = step.type === "final";
  // Passing once is enough: a later retake that doesn't pass takes nothing away.
  const passed = step.done || !!graded?.passed;

  // The pre-test and post-test are answered once. Once saved, the result shows instead of the form.
  const takenBefore = !isFinal && !!step.last && !graded;

  // The final exam: after a miss, what to review and (after two misses) a short wait.
  const failedNow = isFinal && !!graded && !graded.passed && !step.done;
  const failedBefore = isFinal && !graded && !step.done && !!step.last;
  const retryAt = isFinal ? (graded ? graded.retryAt : step.retryAt) : null;
  const waitLeft = useSecondsUntil(retryAt);
  const waiting = retryAt !== null && (waitLeft === null || waitLeft > 0);
  const missed = failedNow ? graded!.missedObjectives : failedBefore ? step.missed ?? [] : null;

  const cooldownMinutes = Math.round(FINAL_COOLDOWN_MS / 60000);
  const lead = isFinal
    ? `${step.questions.length} questions on everything in the course${data.course.tier === "signature" ? ", including the same skills you checked at the start, so you'll see how far you've come" : ""}. You need ${data.course.passThreshold}% to pass. If you don't pass, you'll see what to review and can try again. After ${FINAL_FREE_FAILS} tries, there's a ${cooldownMinutes} minute break between tries.`
    : copy.lead;

  const submit = async (answers: Record<string, number>) => {
    const seconds = elapsed?.(TEST_SECONDS_CAP);
    const res = await attempt(() => submitTest(data.orgId, data.enrollmentId, { kind: step.type }, answers, seconds));
    if (res.success && res.data) {
      setGraded(res.data);
      report(res.data.gain);
      onGraded(res.data);
    } else {
      // Not graded and not passed, so Continue stays shut; the quiz shows the message.
      reportError("save_failed", {
        stepKey: step.key,
        enrollmentId: data.enrollmentId,
        orgId: data.orgId,
        message: `Test didn't save (${step.type}): ${res.error ?? NO_RESPONSE}`,
      });
    }
    return res;
  };

  const waitLine = waiting ? (
    <p className="mt-3 font-semibold" role="timer" aria-live="off">
      {waitLeft === null ? "You can try again in a few minutes." : `You can try again in ${clockText(waitLeft)}.`}
    </p>
  ) : null;

  const showForm = !takenBefore && !failedNow && !(failedBefore && waiting);

  return (
    <article className="mx-auto max-w-2xl">
      <h2 className="text-[28px] font-bold leading-tight tracking-tight sm:text-[32px]">{copy.title}</h2>
      <p className="mt-2 text-[17px] leading-relaxed text-[#26345F]">{lead}</p>

      {step.done && !graded && step.last && (
        <div className="mt-5">
          <Notice tone="good">
            {step.type === "final"
              ? `You passed the final exam: ${step.last.score} of ${step.last.total}.`
              : step.type === "posttest" && pretest
                ? `Your answers are saved. You started at ${pretest.score} of ${pretest.total} and finished at ${step.last.score} of ${step.last.total}.`
                : `Your answers are saved. You got ${step.last.score} of ${step.last.total}.`}
          </Notice>
        </div>
      )}

      {missed && (failedNow || failedBefore) && (
        <div className="mt-5">
          <Notice tone="warn">
            <p className="font-semibold">
              {failedNow ? "You got" : "Last time you got"} {(failedNow ? graded! : step.last!).score} of{" "}
              {(failedNow ? graded! : step.last!).total}. Review these before you try again:
            </p>
            <ReviewList missed={missed} onGoToChapter={onGoToChapter} />
            {waitLine}
          </Notice>
        </div>
      )}

      {failedNow && (
        <div className="mt-5">
          <Button
            variant="outline"
            disabled={waiting}
            onClick={() => {
              setGraded(null);
              setRound((n) => n + 1);
            }}
          >
            <RotateCcw className="h-4 w-4" aria-hidden />
            Try the exam again
          </Button>
        </div>
      )}

      {showForm && (
        <div className="mt-7">
          <Quiz
            key={round}
            questions={step.questions}
            submitLabel={copy.submit}
            hideReview={step.type === "pretest"}
            allowRetry={isFinal && passed}
            onSubmit={submit}
          />
        </div>
      )}

      {graded && !failedNow && (
        <div className="mt-6">
          {isFinal ? (
            <Notice tone="good">
              {graded.passed
                ? `You passed with ${Math.round((graded.score / graded.total) * 100)}%.`
                : `You got ${graded.score} of ${graded.total} this time. You already passed, so you're all set.`}
            </Notice>
          ) : step.type === "posttest" && pretest ? (
            <Notice tone="good">
              You started at {pretest.score} of {pretest.total}. Now you&apos;re at {graded.score} of {graded.total}.
            </Notice>
          ) : (
            <Notice tone="good">
              {step.type === "pretest"
                ? "Saved. That's your starting line, and you'll see how far you've come at the end. On to the course."
                : "Saved. On to the course."}
            </Notice>
          )}
        </div>
      )}

      <div className="mt-8 flex justify-end">
        <Button size="lg" disabled={!passed} onClick={onNext}>
          Continue
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Button>
      </div>
    </article>
  );
}

function Finished({
  data,
  steps,
  pretest,
  coursesHref,
  onReview,
}: {
  data: PlayerData;
  steps: PlayerStep[];
  pretest: TestScore | null;
  coursesHref: string;
  onReview: () => void;
}) {
  const post = steps.find((s) => s.type === "posttest");
  const postScore = post && post.type === "posttest" ? post.last : null;
  const lessons = steps.filter((s) => s.type === "lesson").length;
  return (
    <div className="mx-auto max-w-2xl rounded-2xl bg-[var(--org-primary)] px-6 py-12 text-center text-[var(--org-on-primary)] sm:px-10">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--org-accent)] text-[var(--org-on-accent)]">
        <Check className="h-7 w-7" aria-hidden />
      </span>
      <h2 className="mt-5 text-3xl font-bold tracking-tight">You finished {data.course.title}</h2>
      <p className="mx-auto mt-3 max-w-md text-[17px] text-[var(--org-on-primary)]/80">
        {lessons} lesson{lessons === 1 ? "" : "s"}, start to finish.
        {pretest && postScore
          ? ` You went from ${pretest.score} of ${pretest.total} before the course to ${postScore.score} of ${postScore.total} after it.`
          : ""}
      </p>
      {data.course.facilitatorCourse && (
        <p className="mx-auto mt-3 max-w-md text-[17px] font-semibold">You&apos;re marked as a trained facilitator.</p>
      )}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <LinkButton href={coursesHref} size="lg">
          {data.course.facilitatorCourse ? "Back to courses" : "Find your next course"}
        </LinkButton>
        <button
          type="button"
          onClick={onReview}
          className="rounded-lg border border-[var(--org-on-primary)]/30 px-5 py-3 font-semibold hover:bg-[var(--org-on-primary)]/10"
        >
          Review the course
        </button>
      </div>
    </div>
  );
}
