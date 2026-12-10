"use client";

// Present mode, for whoever leads a signature course in a room: the current
// step on the whole screen, in larger type, with nothing personal on it (no
// journal answers, no names, no points). Arrow keys move between steps;
// Escape leaves. It only moves around: nothing is marked done, saved or
// scored for the presenter's own enrollment.

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Expand, Loader2, Target, X } from "lucide-react";
import type { PlayerModule, PlayerStep } from "@/lib/actions/network/learning";
import { lensLabel } from "@/lib/network/constants";
import type { LearnerPrefs, SponsorView } from "@/lib/network/types";
import { Markdown } from "@/components/network/markdown";
import { requestLesson } from "@/components/network/lesson-engine-client";
import { SceneHost } from "@/components/network/scenes";
import { ScenePresentContext } from "@/components/network/scenes/shared";
import { PALETTES, brandFor, type ScenePalette } from "@/components/network/scenes/theme";
import type { PresentationData } from "@/lib/network/learning-rules";
import { cn } from "@/lib/utils";
import { StagePortal } from "./game";
import { SponsorPage } from "./sponsor-page";

/** The lesson as written, the same for everyone in the room. */
const PLAIN: LearnerPrefs = { style: "standard", lens: "general", lensLabel: lensLabel("general") };

/**
 * Asks the browser to put the page on the whole screen. Call it from the
 * click that starts present mode (browsers only allow it from a click). If
 * the browser says no, present mode still fills the window.
 */
export function requestPresentScreen(): void {
  try {
    const el = document.documentElement;
    if (!document.fullscreenElement && el.requestFullscreen) void el.requestFullscreen().catch(() => {});
  } catch {
    // Some browsers (older iPhones) have no fullscreen at all: the overlay is enough.
  }
}

function leaveFullscreen() {
  try {
    if (document.fullscreenElement && document.exitFullscreen) void document.exitFullscreen().catch(() => {});
  } catch {
    // Nothing to leave.
  }
}

/** Typing in a field (a scene's own inputs) keeps its arrow keys. */
function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  return target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName);
}

export function PresentMode({
  steps,
  start,
  modules,
  sponsors,
  palette,
  orgId,
  style,
  className,
  onExit,
}: {
  steps: PlayerStep[];
  start: number;
  modules: PlayerModule[];
  sponsors: Record<number, SponsorView>;
  palette: ScenePalette;
  orgId: string;
  /** The stage's color variables (the overlay sits outside the stage). */
  style: React.CSSProperties;
  className?: string;
  /** Leaves present mode, at the step it was on. */
  onExit: (index: number) => void;
}) {
  const last = steps.length - 1;
  // Opened from a class page with ?chapter=<id> (that session's chapter): start there.
  // Present mode only renders in the browser (inside StagePortal), so reading the address here is safe.
  const [index, setIndex] = useState(() => {
    const wanted = typeof window === "undefined" ? null : new URLSearchParams(window.location.search).get("chapter");
    const at = wanted ? steps.findIndex((s) => s.moduleId === wanted) : -1;
    return at >= 0 ? at : Math.min(Math.max(start, 0), Math.max(last, 0));
  });
  const step = steps[index];

  /** Leaving fullscreen fires its own event: leave once, not twice. */
  const leaving = useRef(false);
  const exit = () => {
    if (leaving.current) return;
    leaving.current = true;
    leaveFullscreen();
    onExit(index);
  };
  const move = (by: number) => setIndex((i) => Math.min(Math.max(i + by, 0), Math.max(last, 0)));

  const onKeyEvent = useEffectEvent((e: KeyboardEvent) => {
    if (e.key === "Escape") {
      e.preventDefault();
      exit();
      return;
    }
    if (isTyping(e.target)) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") {
      e.preventDefault();
      move(1);
    } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
      e.preventDefault();
      move(-1);
    }
  });
  /** Whether the page is on the whole screen (present mode can also start without it, from a link). */
  const [full, setFull] = useState(false);
  // Leaving fullscreen with the browser's own Escape ends present mode too.
  const onFullscreenEvent = useEffectEvent(() => {
    if (document.fullscreenElement) setFull(true);
    else exit();
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => onKeyEvent(e);
    const onFullscreen = () => onFullscreenEvent();
    document.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onFullscreen);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onFullscreen);
    };
  }, []);

  // Each step starts at the top.
  useEffect(() => {
    document.getElementById("ff-present-body")?.scrollTo({ top: 0 });
  }, [index]);

  const chapter = step?.moduleId ? modules.find((m) => m.id === step.moduleId) ?? null : null;
  const chapterNumber = chapter ? modules.indexOf(chapter) + 1 : 0;
  const firstOfChapter = !!step?.moduleId && steps.findIndex((s) => s.moduleId === step.moduleId) === index;
  // Chapters that have steps, for jumping straight to one (week 5, say).
  const jumpTo = modules
    .map((m, i) => ({ id: m.id, label: `${i + 1}: ${m.title}`, at: steps.findIndex((s) => s.moduleId === m.id) }))
    .filter((m) => m.at >= 0);
  const sponsorOf = (slot: number | null | undefined) => (slot ? sponsors[slot] ?? null : null);

  return (
    <div
      style={style}
      className={cn("fixed inset-0 z-[60] flex flex-col bg-[var(--stage-bg)] text-[var(--stage-text)]", className)}
      role="dialog"
      aria-modal="true"
      aria-label="Present mode"
    >
      <div className="flex items-center gap-3 border-b border-[var(--stage-line)] px-5 py-3 text-sm text-[var(--stage-muted)]">
        {jumpTo.length > 1 ? (
          <span className="min-w-0 flex-1">
            <label htmlFor="ff-present-chapter" className="sr-only">
              Go to chapter
            </label>
            <select
              id="ff-present-chapter"
              value={chapter?.id ?? ""}
              onChange={(e) => {
                const target = jumpTo.find((m) => m.id === e.target.value);
                if (target) setIndex(target.at);
              }}
              className="max-w-full truncate rounded-md border border-[var(--stage-line)] bg-[var(--stage-bg)] px-2 py-1.5 text-[var(--stage-text)]"
            >
              {!chapter && <option value="">Present mode</option>}
              {jumpTo.map((m) => (
                <option key={m.id} value={m.id}>
                  Chapter {m.label}
                </option>
              ))}
            </select>
          </span>
        ) : (
          <span className="min-w-0 flex-1 truncate">
            {chapter ? `Chapter ${chapterNumber}: ${chapter.title}` : "Present mode"}
          </span>
        )}
        <span className="tabular-nums">
          {steps.length ? index + 1 : 0} of {steps.length}
        </span>
        <button
          type="button"
          onClick={() => move(-1)}
          disabled={index === 0}
          className="rounded-md p-2 hover:bg-white/5 disabled:opacity-30"
          aria-label="Previous step"
        >
          <ChevronLeft className="h-5 w-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => move(1)}
          disabled={index >= last}
          className="rounded-md p-2 hover:bg-white/5 disabled:opacity-30"
          aria-label="Next step"
        >
          <ChevronRight className="h-5 w-5" aria-hidden />
        </button>
        {!full && (
          <button
            type="button"
            onClick={requestPresentScreen}
            className="hidden items-center gap-1.5 rounded-md p-2 hover:bg-white/5 sm:inline-flex"
          >
            <Expand className="h-4 w-4" aria-hidden />
            Full screen
          </button>
        )}
        <button
          type="button"
          onClick={() => exit()}
          className="inline-flex items-center gap-1.5 rounded-md border border-[var(--stage-line)] px-3 py-1.5 font-semibold text-[var(--stage-text)]"
        >
          <X className="h-4 w-4" aria-hidden />
          Stop presenting
        </button>
      </div>

      <div id="ff-present-body" className="flex-1 overflow-y-auto px-6 py-10 sm:px-12 sm:py-14">
        {step && (
          <div className="mx-auto max-w-5xl">
            {firstOfChapter && chapter && (
              <header className="mb-10">
                <p
                  className="font-[family-name:var(--font-ff-display)] text-[96px] font-extrabold leading-[0.8] text-transparent"
                  style={{ WebkitTextStroke: "2px var(--stage-signal)" }}
                  aria-hidden
                >
                  {String(chapterNumber).padStart(2, "0")}
                </p>
                <h1 className="mt-6 font-[family-name:var(--font-ff-display)] text-6xl font-extrabold leading-[1] tracking-tight sm:text-7xl">
                  {chapter.title}
                </h1>
                {chapter.summary && <p className="mt-6 max-w-3xl text-2xl leading-relaxed text-[var(--stage-text)]/85">{chapter.summary}</p>}
              </header>
            )}
            <PresentStep
              key={step.key}
              step={step}
              orgId={orgId}
              palette={palette}
              sponsor={step.type === "interactive" ? sponsorOf(step.sponsorSlot) : null}
              chapterTitle={chapter?.title ?? null}
              onNext={() => move(1)}
            />
          </div>
        )}
      </div>
      <p className="border-t border-[var(--stage-line)] px-5 py-2 text-center text-xs text-[var(--stage-muted)]">
        Arrow keys move between steps. Escape stops presenting. Nothing here is saved to your own progress.
      </p>
    </div>
  );
}

function StepTitle({ kicker, children }: { kicker?: string; children: React.ReactNode }) {
  return (
    <>
      {kicker && <p className="text-lg font-semibold text-[var(--stage-signal)]">{kicker}</p>}
      <h2 className="mt-2 font-[family-name:var(--font-ff-display)] text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl">
        {children}
      </h2>
    </>
  );
}

function PresentStep({
  step,
  orgId,
  palette,
  sponsor,
  chapterTitle,
  onNext,
}: {
  step: PlayerStep;
  orgId: string;
  palette: ScenePalette;
  sponsor: SponsorView | null;
  chapterTitle: string | null;
  onNext: () => void;
}) {
  switch (step.type) {
    case "segment":
      return (
        <article>
          <StepTitle>{step.title}</StepTitle>
          <div className="mt-10">
            <Markdown text={step.body} className="text-[26px] leading-[1.6]" />
          </div>
        </article>
      );
    case "lesson":
      return <PresentLesson orgId={orgId} lessonId={step.lessonId} itemId={step.itemId} title={step.title} summary={step.summary} />;
    case "interactive":
      return (
        <article>
          <StepTitle kicker="See it">{step.title}</StepTitle>
          {step.body && (
            <div className="mt-6">
              <Markdown text={step.body} className="text-[22px] leading-[1.6]" />
            </div>
          )}
          <div className="mt-8">
            {/* No onEvent: scene tasks earn the presenter nothing. */}
            {/* Bigger text, buttons and 3D labels, for the back of the room. */}
            <ScenePresentContext.Provider value>
              <SceneHost
                scene={step.scene}
                config={step.sceneConfig}
                brand={brandFor(sponsor)}
                palette={palette}
                stepKey={step.key}
                orgId={orgId}
              />
            </ScenePresentContext.Provider>
          </div>
        </article>
      );
    case "reflection":
      // The prompt only. Everyone's answer is private, the presenter's included.
      return (
        <article>
          <p className="text-lg font-semibold text-[var(--stage-signal)]">{step.title || "Reflect"}</p>
          <h2 className="mt-4 font-[family-name:var(--font-ff-serif)] text-5xl leading-[1.2] sm:text-6xl">{step.prompt}</h2>
          <p className="mt-10 text-xl text-[var(--stage-muted)]">Everyone writes their own answer. Answers stay private.</p>
        </article>
      );
    case "action":
      return (
        <article>
          <p className="flex items-center gap-2 text-lg font-semibold text-[var(--stage-signal)]">
            <Target className="h-5 w-5" aria-hidden />
            Your mission
          </p>
          <h2 className="mt-2 font-[family-name:var(--font-ff-display)] text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl">
            {step.title}
          </h2>
          <div className="mt-8">
            <Markdown text={step.body} className="text-[24px] leading-[1.6]" />
          </div>
          {step.checklist.length > 0 && (
            <ul className="mt-8 space-y-3 text-[22px]">
              {step.checklist.map((item, i) => (
                <li key={i} className="flex items-start gap-4">
                  <span className="mt-2 h-5 w-5 shrink-0 rounded-md border-2 border-[var(--stage-line)]" aria-hidden />
                  {item}
                </li>
              ))}
            </ul>
          )}
        </article>
      );
    case "sponsor":
      return <SponsorPage sponsor={step.sponsor} tone="dark" chapterTitle={chapterTitle} onContinue={onNext} />;
    case "pretest":
    case "posttest":
    case "final":
      return (
        <article>
          <StepTitle kicker={step.type === "final" ? "Final exam" : "Check-in"}>{step.title}</StepTitle>
          <p className="mt-8 text-2xl text-[var(--stage-muted)]">
            {step.questions.length} question{step.questions.length === 1 ? "" : "s"}. Everyone answers on their own device.
          </p>
        </article>
      );
  }
}

/**
 * The lesson as written, in large type. Everyone's own copy can still be read their way on their device.
 * The server is told which course step this is, so a course for teens shows the room the teen version.
 */
function PresentLesson({
  orgId,
  lessonId,
  itemId,
  title,
  summary,
}: {
  orgId: string;
  lessonId: string;
  itemId: string;
  title: string;
  summary: string | null;
}) {
  const [text, setText] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "failed">("loading");

  useEffect(() => {
    const controller = new AbortController();
    void requestLesson(
      { orgId, lessonId, prefs: PLAIN, mode: "full", courseItemId: itemId },
      (soFar) => setText(soFar),
      controller.signal
    ).then((result) => {
      if (controller.signal.aborted) return;
      if (result.ok) {
        setText(result.text);
        setState("ready");
      } else {
        setState("failed");
      }
    });
    return () => controller.abort();
  }, [orgId, lessonId, itemId]);

  return (
    <article className="rounded-3xl bg-[#F5F7FC] ff-light px-8 py-10 text-[#0F1E45] [--md-box:#FFFFFF] [--md-line:#D5DBEA] [--md-muted:#5B6785] [--md-soft:#F0F3FA] [--md-strong:#0F1E45] [--md-text:#1B2D5C] sm:px-14 sm:py-14">
      <p className="text-lg font-semibold text-[var(--ff-subtle)]">The lesson</p>
      <h2 className="mt-2 text-5xl font-bold leading-tight tracking-tight sm:text-6xl">{title}</h2>
      {summary && <p className="mt-4 text-2xl text-[#26345F]">{summary}</p>}
      <div className="mt-8">
        {text ? (
          <Markdown text={text} className="text-[24px] leading-[1.65]" />
        ) : state === "failed" ? (
          <p className="text-xl text-[var(--ff-muted)]">
            This lesson didn&apos;t load here. Everyone can read it on their own device.
          </p>
        ) : (
          <p className="flex items-center gap-3 text-xl text-[var(--ff-muted)]" role="status">
            <Loader2 className="h-5 w-5 animate-spin" aria-hidden />
            Opening the lesson…
          </p>
        )}
      </div>
    </article>
  );
}

/** The stage colors, as CSS variables, for a course's theme. */
export function stageVars(palette: ScenePalette): React.CSSProperties {
  return {
    "--stage-bg": palette.bg,
    "--stage-panel": palette.panel,
    "--stage-raised": palette.raised,
    "--stage-line": palette.line,
    "--stage-text": palette.text,
    "--stage-muted": palette.muted,
    "--stage-signal": palette.signal,
    "--md-text": palette.text,
    "--md-strong": "#FFFFFF",
    "--md-soft": palette.raised,
    "--md-line": palette.line,
    "--md-box": palette.panel,
    "--md-muted": palette.muted,
  } as React.CSSProperties;
}

/**
 * Present mode for a course the presenter isn't enrolled in (opened from the
 * course page with ?present=1). Nothing is enrolled or saved; leaving goes
 * back to the course page.
 */
export function PresentPreview({
  data,
  backHref,
  className,
}: {
  data: PresentationData;
  backHref: string;
  className?: string;
}) {
  const router = useRouter();
  const palette = PALETTES[data.stageTheme ?? "ember"];
  const vars = stageVars(palette);
  if (data.steps.length === 0) {
    return <p className="mx-auto max-w-xl py-10 text-center text-[15px] text-[var(--ff-muted)]">This course has no steps to present yet.</p>;
  }
  return (
    <StagePortal style={vars} className={className}>
      <PresentMode
        steps={data.steps}
        start={0}
        modules={data.modules}
        sponsors={data.sponsors}
        palette={palette}
        orgId={data.orgId}
        style={vars}
        onExit={() => router.push(backHref)}
      />
    </StagePortal>
  );
}
