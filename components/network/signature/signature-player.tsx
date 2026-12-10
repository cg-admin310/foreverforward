"use client";

import { useEffect, useState } from "react";
import { scrollToTop, useStepFocus } from "@/lib/network/use-step-focus";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Award, BookOpenText, Check, Download, ListTree, Presentation, X, Headset } from "lucide-react";
import {
  completeItem,
  openChapterThread,
  type PlayerData,
  type PlayerStep,
  type TestScore,
} from "@/lib/actions/network/learning";
import { askForNextStep } from "@/lib/actions/network/interest";
import { orgPath } from "@/lib/network/constants";
import { SAVE_FAILED, attempt, reportError } from "@/lib/network/report-error";
import type { LearnerPrefs } from "@/lib/network/types";
import {
  ChapterNotOpen,
  LessonStep,
  StepFeedback,
  SurveyCard,
  TestStep,
  useStepHash,
  useStepTimer,
} from "@/components/network/course-player";
import { SceneBoundary, reportSceneFailure } from "@/components/network/scenes/shared";
import { FOREVER_FORWARD_BRAND, PALETTES } from "@/components/network/scenes/theme";
import { GameProvider, Ladder, LadderStrip, LevelChip, Moment, ProgressPanel, StagePortal, XpToast, useGame } from "./game";
import { LaunchFinale } from "./launch";
import { PresentMode, requestPresentScreen } from "./present-mode";
import { SponsorPage } from "./sponsor-page";
import {
  ChapterHead,
  FacilitatorNotes,
  InteractiveStep,
  MissionStep,
  ReflectionStep,
  SaveFailedNotice,
  StageButton,
  VoiceStep,
  type LabResult,
} from "./steps";
import { useLabResults } from "./lab-results";
import { cn } from "@/lib/utils";
import { signatureFontVars } from "@/lib/network/fonts";

const FOUNDER = { name: "Thomas “TJ” Wilform", role: "Founder, Forever Forward", photo: "/images/brand/founderpic.jpg" };

/** Chapters with at least this many steps show a halfway marker. */
const HALFWAY_MIN_STEPS = 14;

/**
 * Labs a class with headsets can also practice on a Quest: after the lesson
 * that follows one of these scenes, the member sees a "Try it on a headset" card.
 */
const HEADSET_SCENES = new Set(["data-center"]);

function stepTitle(s: PlayerStep): string {
  if (s.type === "reflection") return s.title || "Reflect";
  return s.title;
}

/** A chapter is done when every step in it but its sponsor pages is (as the server counts it). */
function chapterDone(steps: PlayerStep[], moduleId: string): boolean {
  const mine = steps.filter((s) => s.moduleId === moduleId && s.type !== "sponsor");
  return mine.length > 0 && mine.every((s) => s.done);
}

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

/** "a, b and c" */
function listOf(parts: string[]): string {
  return parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
}

/**
 * The player for Forever Forward's signature courses: chapters on a dark
 * stage, a hand-off into each lesson (on plain paper) and back out of it,
 * interactive scenes, a private journal, and weekly missions.
 */
export function SignaturePlayer({
  data,
  orgSlug,
  autoPresent = false,
  practiceHref,
}: {
  data: PlayerData;
  orgSlug: string;
  /** Opened with ?present=1: start in present mode (admins and instructors only; ignored for anyone else). */
  autoPresent?: boolean;
  /** XR practice (classes with headsets): the learner's Data center practice page. */
  practiceHref?: string;
}) {
  const stage = data.course.stageTheme ?? "ember";
  const palette = PALETTES[stage];
  const [steps, setSteps] = useState(data.steps);
  const [percent, setPercent] = useState(data.percent);
  const [prefs, setPrefs] = useState(data.prefs);
  const [pretest, setPretest] = useState<TestScore | null>(data.pretestScore);
  const [posttest, setPosttest] = useState<TestScore | null>(data.posttestScore);
  const firstOpen = steps.findIndex((s) => !s.done);
  const [index, setIndex] = useState(firstOpen === -1 ? steps.length : firstOpen);
  const stepRef = useStepFocus(index);
  const [outlineOpen, setOutlineOpen] = useState(false);
  /** Present mode (admins and instructors): the step it started on, or null when not presenting. */
  const [presentFrom, setPresentFrom] = useState<number | null>(
    autoPresent && data.canTeach && data.steps.length > 0
      ? Math.min(firstOpen === -1 ? 0 : firstOpen, data.steps.length - 1)
      : null
  );
  /** The step whose "Continue" didn't save, and what to tell the member. */
  const [saveError, setSaveError] = useState<{ key: string; message: string } | null>(null);
  const { game, toast, moment, closeMoment, api } = useGame(data.game, data.orgId, data.enrollmentId);
  const accent = FOREVER_FORWARD_BRAND.accent;
  const [labResults, saveLab] = useLabResults(data.enrollmentId);

  useEffect(() => {
    if (!outlineOpen) return;
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOutlineOpen(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [outlineOpen]);

  const coursesHref = orgPath(orgSlug, "courses");
  const journalHref = orgPath(orgSlug, `learn/${data.enrollmentId}/journal`);
  const planTitle = data.course.planTitle || "your journal";

  // A step opens once every step before it is done (sponsor pages never hold
  // anyone up), and its chapter has opened for the member's class.
  const reachable = (i: number) =>
    (i === 0 || steps.slice(0, i).every((s) => s.done || s.type === "sponsor")) && !steps[i]?.opensLabel;

  // The address keeps the current step (#step-key), so a refresh stays put and
  // a facilitator can send the group straight to one scene.
  useStepHash(steps, index, reachable, setIndex);
  const elapsed = useStepTimer(presentFrom === null ? steps[index]?.key ?? null : null);

  const go = (i: number) => {
    setIndex(i);
    setOutlineOpen(false);
    setSaveError(null);
    scrollToTop();
  };
  const next = () => go(index + 1);
  const goToChapter = (moduleId: string) => {
    const i = steps.findIndex((s) => s.moduleId === moduleId);
    if (i >= 0) go(i);
  };
  const patch = (key: string, change: Partial<PlayerStep>) =>
    setSteps((prev) => prev.map((s) => (s.key === key ? ({ ...s, ...change } as PlayerStep) : s)));
  // A step is only done, and the member only moves on, once the server has
  // it. If the save fails (or the call itself throws) they stay on the step
  // with a "Try again" under it.
  // A lab passes what happened in it: whether it was finished, and what was proved.
  const finishItem = async (s: PlayerStep & { itemId: string }, lab?: LabResult) => {
    if (lab) saveLab(s.itemId, lab);
    if (s.done) {
      // A lab skipped earlier and finished now earns its points now. The
      // server pays each step once, so this is safe to send on every finish.
      if (lab?.finished) {
        void attempt(() => completeItem(data.orgId, data.enrollmentId, s.itemId, undefined, { finished: true })).then(
          (res) => res.success && res.data && api?.report(res.data.gain)
        );
      }
      next();
      return;
    }
    const seconds = elapsed();
    const res = await attempt(() =>
      completeItem(data.orgId, data.enrollmentId, s.itemId, seconds, lab ? { finished: lab.finished } : undefined)
    );
    if (!res.success || !res.data) {
      setSaveError({ key: s.key, message: res.error ?? SAVE_FAILED });
      reportError("save_failed", {
        stepKey: s.key,
        enrollmentId: data.enrollmentId,
        orgId: data.orgId,
        message: `Step didn't complete: ${res.error ?? "no response (offline, or the page is out of date)"}`,
      });
      return;
    }
    setPercent(res.data.percent);
    api?.report(res.data.gain);
    patch(s.key, { done: true });
    next();
  };

  /**
   * The lab a follow-up screen talks about: the nearest lab before it in the
   * same chapter, with nothing but the lesson in between (open, lab, lesson,
   * back). Null when there's none, or this device hasn't seen it.
   */
  const labIndexFor = (i: number) => {
    const here = steps[i];
    for (let j = i - 1; j >= 0; j--) {
      const s = steps[j];
      if (s.moduleId !== here?.moduleId || (s.type === "segment" && s.role === "return")) return -1;
      if (s.type === "interactive") return j;
    }
    return -1;
  };
  const labFor = (i: number) => {
    const j = labIndexFor(i);
    const s = steps[j];
    if (!s || s.type !== "interactive") return null;
    return { title: s.title, result: labResults[s.itemId] ?? null, onBack: () => go(j) };
  };

  // The career ladder (Father Forward). The server lights rungs as of page
  // load; with one rung per chapter, a chapter finished since then lights its
  // rung here too.
  const ladder =
    data.ladder && data.ladder.length === data.modules.length
      ? data.ladder.map((r, i) => ({ ...r, lit: r.lit || chapterDone(steps, data.modules[i].id) }))
      : data.ladder;

  const startPresenting = () => {
    requestPresentScreen();
    setOutlineOpen(false);
    setPresentFrom(Math.min(index, Math.max(steps.length - 1, 0)));
  };
  const stopPresenting = (at: number) => {
    setPresentFrom(null);
    // Opened from a ?present=1 link: a refresh after this shouldn't start presenting again.
    const url = new URL(window.location.href);
    if (url.searchParams.has("present")) {
      url.searchParams.delete("present");
      window.history.replaceState(window.history.state, "", url);
    }
    // Back in the player, stay where the presentation ended if this member can be there.
    if (at !== index && reachable(at)) go(at);
  };

  const step = steps[index];
  const finished = index >= steps.length;
  const chapter = step?.moduleId ? data.modules.find((m) => m.id === step.moduleId) ?? null : null;
  const moduleNumber = chapter ? data.modules.indexOf(chapter) + 1 : 0;
  const firstOfModule = !!step && !!step.moduleId && steps.findIndex((s) => s.moduleId === step.moduleId) === index;
  // The middle step of a chapter of HALFWAY_MIN_STEPS or more.
  const chapterSteps = step?.moduleId ? steps.flatMap((s, i) => (s.moduleId === step.moduleId ? [i] : [])) : [];
  const halfway =
    !finished && chapterSteps.length >= HALFWAY_MIN_STEPS && index === chapterSteps[Math.floor(chapterSteps.length / 2)];
  const sponsorOf = (slot: number | null | undefined) => (slot ? data.sponsors[slot] ?? null : null);

  // A chapter's recap shows at its end: on the sponsor page that closes it,
  // or, with no sponsor page, on the first step after it.
  const recapModuleId = (() => {
    if (finished || !step || step.opensLabel || index === 0) return null;
    const prev = steps[index - 1];
    if (step.type === "sponsor" && step.moduleId) {
      const tail = steps.slice(index + 1).filter((s) => s.moduleId === step.moduleId);
      const firstSponsor = prev.moduleId !== step.moduleId || prev.type !== "sponsor";
      return firstSponsor && tail.every((s) => s.type === "sponsor") ? step.moduleId : null;
    }
    if (prev.moduleId && prev.moduleId !== step.moduleId && prev.type !== "sponsor") return prev.moduleId;
    return null;
  })();
  const recap = (() => {
    if (!recapModuleId || !chapterDone(steps, recapModuleId)) return null;
    const at = data.modules.findIndex((m) => m.id === recapModuleId);
    if (at < 0) return null;
    const mine = steps.filter((s) => s.moduleId === recapModuleId && s.done);
    const count = (type: PlayerStep["type"]) => mine.filter((s) => s.type === type).length;
    const parts = [
      [count("interactive"), "lab", "labs"],
      [count("lesson"), "lesson", "lessons"],
      [count("reflection"), "reflection", "reflections"],
      [count("action"), "mission", "missions"],
    ] as const;
    const missions = steps.filter((s) => s.type === "action");
    const nextModule = data.modules[at + 1] ?? null;
    return {
      number: at + 1,
      did: listOf(parts.filter(([n]) => n > 0).map(([n, one, many]) => plural(n, one, many))),
      rung: ladder && ladder.length === data.modules.length ? ladder[at].title : null,
      missions: missions.length ? { done: missions.filter((s) => s.done).length, total: missions.length } : null,
      next: nextModule ? { number: at + 2, title: nextModule.title } : null,
    };
  })();

  // After the lesson that follows a lab a headset can practice (the data
  // center), a class with headsets sees where to try it. Optional: it doesn't
  // hold anyone up. A finished job an instructor confirms counts the matching
  // labs as finished (creditHeadsetJob in learning.ts).
  const headsetCard = (() => {
    if (!practiceHref || finished || !step || step.type !== "segment" || step.role !== "return") return false;
    const j = labIndexFor(index);
    const lab = steps[j];
    return !!lab && lab.type === "interactive" && HEADSET_SCENES.has(lab.scene) && steps.slice(j, index).every((s) => s.done);
  })();

  const following = steps[index + 1];
  const continueLabel = !following
    ? "Finish"
    : following.type === "lesson"
      ? "Start the lesson"
      : following.type === "interactive"
        ? "Open the lab"
        : following.type === "action"
          ? "Your mission"
          : "Continue";

  const cssVars = {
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

  let body: React.ReactNode = null;
  if (finished) {
    const postStep = steps.find((s) => s.type === "posttest");
    const after = (postStep && "last" in postStep ? postStep.last : null) ?? posttest;
    // A course with the game layer ends with the machine's launch; the rest of
    // the screen settles in under it. Courses without one (Father Forward,
    // with its career ladder) keep the plain check.
    const launch = !!game && !ladder;
    const gained = pretest && after && after.total === pretest.total ? after.score - pretest.score : 0;
    const rest = (
      <>
        <h2 className="mt-8 font-[family-name:var(--font-ff-display)] text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl">
          You finished {data.course.title}.
        </h2>
        {pretest && after ? (
          <div className="mx-auto mt-6 max-w-md">
            <div className="flex items-center justify-center gap-4 rounded-2xl border border-[var(--stage-line)] px-5 py-4 sm:gap-6">
              <div>
                <p className="text-xs font-semibold text-[var(--stage-muted)]">Check-in at the start</p>
                <p className="mt-1 font-[family-name:var(--font-ff-display)] text-3xl font-extrabold tabular-nums">
                  {pretest.score} of {pretest.total}
                </p>
              </div>
              <ArrowRight className="h-6 w-6 shrink-0 text-[var(--stage-signal)]" aria-hidden />
              <div>
                <p className="text-xs font-semibold text-[var(--stage-muted)]">At the end</p>
                <p className="mt-1 font-[family-name:var(--font-ff-display)] text-3xl font-extrabold tabular-nums text-[var(--stage-signal)]">
                  {after.score} of {after.total}
                </p>
              </div>
            </div>
            {gained > 0 && (
              <p className="mt-3 text-[var(--stage-muted)]">
                {plural(gained, "more question", "more questions")} right than when you started.
              </p>
            )}
          </div>
        ) : pretest ? (
          <p className="mx-auto mt-5 max-w-lg text-lg text-[var(--stage-muted)]">
            You started at {pretest.score} of {pretest.total} on the first check-in.
          </p>
        ) : null}
        {data.course.facilitatorCourse && (
          <p className="mx-auto mt-5 max-w-lg text-xl font-semibold text-[var(--stage-signal)]">
            You&apos;re marked as a trained facilitator.
          </p>
        )}
        {(game || ladder) && (
          <div className="mx-auto mt-10 max-w-md text-left">
            {ladder ? (
              <Ladder rungs={ladder} title="The ladder you climbed" />
            ) : (
              <SceneBoundary onError={(error) => reportSceneFailure({ scene: "machine" }, "progress panel failed", error)}>
                <ProgressPanel game={game} ladder={null} palette={palette} accent={accent} machine={!launch} />
              </SceneBoundary>
            )}
          </div>
        )}
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          {(data.certificateCode || (percent === 100 && data.course.awardsCertificate)) && (
            <a
              href={`/api/network/certificate/${data.enrollmentId}`}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--stage-signal)] px-5 py-3 font-semibold text-[var(--stage-bg)]"
            >
              <Award className="h-4 w-4" aria-hidden />
              Download your certificate
            </a>
          )}
          <a
            href={`/api/network/plan/${data.enrollmentId}`}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--stage-line)] px-5 py-3 font-semibold"
          >
            <Download className="h-4 w-4" aria-hidden />
            {planTitle} (PDF)
          </a>
          <Link href={journalHref} className="inline-flex items-center gap-2 rounded-lg border border-[var(--stage-line)] px-5 py-3 font-semibold">
            <BookOpenText className="h-4 w-4" aria-hidden />
            Open {planTitle}
          </Link>
          <StageButton variant="quiet" onClick={() => go(0)}>
            Review the course
          </StageButton>
        </div>
        {data.course.nextStep && !data.course.facilitatorCourse && (
          <NextStepCard
            orgId={data.orgId}
            enrollmentId={data.enrollmentId}
            orgName={data.orgName}
            nextStep={data.course.nextStep}
            asked={data.nextStepAsked}
            canAsk={data.status === "completed" || percent === 100}
          />
        )}
        <div className="mx-auto mt-12 max-w-xl">
          <SurveyCard data={data} tone="stage" />
        </div>
      </>
    );
    body = (
      <section className="mx-auto max-w-3xl py-10 text-center">
        {launch && game ? (
          <LaunchFinale
            game={game}
            palette={palette}
            accent={accent}
            courseTitle={data.course.title}
            chapterCount={data.modules.length}
          >
            {rest}
          </LaunchFinale>
        ) : (
          <>
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--stage-signal)] text-[var(--stage-bg)]">
              <Check className="h-8 w-8" strokeWidth={3} aria-hidden />
            </span>
            {rest}
          </>
        )}
      </section>
    );
  } else if (step?.opensLabel) {
    body = <ChapterNotOpen opensLabel={step.opensLabel} chapterTitle={chapter?.title ?? null} tone="stage" />;
  } else if (step) {
    switch (step.type) {
      case "segment":
        body = (
          <VoiceStep
            key={step.key}
            step={step}
            byline={stage === "ember" && firstOfModule ? FOUNDER : null}
            continueLabel={continueLabel}
            lab={step.role === "return" ? labFor(index) : null}
            onDone={() => finishItem(step)}
          />
        );
        break;
      case "interactive":
        body = (
          <InteractiveStep
            key={step.key}
            step={step}
            orgId={data.orgId}
            enrollmentId={data.enrollmentId}
            sponsor={sponsorOf(step.sponsorSlot)}
            palette={palette}
            previewSponsors={data.previewSponsors}
            continueLabel={continueLabel}
            onDone={(lab) => finishItem(step, lab)}
          />
        );
        break;
      case "lesson":
        body = (
          <Paper label="The lesson" note="The same lesson everyone takes, explained the way you choose.">
            <LessonStep
              key={step.key}
              step={step}
              data={data}
              prefs={prefs}
              elapsed={elapsed}
              onPrefs={(p: LearnerPrefs, makeDefault: boolean) => {
                if (makeDefault) setPrefs({ ...p, isSet: true });
                patch(step.key, { choice: p } as Partial<PlayerStep>);
              }}
              onQuiz={(graded) => {
                setPercent(graded.percent);
                patch(step.key, { last: { score: graded.score, total: graded.total, passed: true } } as Partial<PlayerStep>);
              }}
              onDone={() => finishItem(step)}
            />
          </Paper>
        );
        break;
      case "reflection":
        body = (
          <ReflectionStep
            key={step.key}
            step={step}
            orgId={data.orgId}
            enrollmentId={data.enrollmentId}
            planTitle={planTitle}
            elapsed={elapsed}
            onSaved={({ answer, savedAt, percent: p, done }) => {
              if (p !== undefined) setPercent(p);
              patch(step.key, {
                answer,
                ...(savedAt ? { savedAt } : {}),
                ...(done ? { done: true } : {}),
              } as Partial<PlayerStep>);
            }}
            onNext={next}
          />
        );
        break;
      case "action":
        body = (
          <MissionStep
            key={step.key}
            step={step}
            orgId={data.orgId}
            enrollmentId={data.enrollmentId}
            elapsed={elapsed}
            onDiscuss={
              step.moduleId
                ? async () => {
                    const res = await attempt(() => openChapterThread(data.orgId, data.enrollmentId, step.moduleId!));
                    if (!res.success || !res.data) return false;
                    // A full page load: the player keeps the step in the address, and a
                    // client-side push can be overwritten by that while the page refreshes.
                    window.location.assign(orgPath(orgSlug, `discussions/${res.data.postId}`));
                    return true;
                  }
                : undefined
            }
            onSaved={({ checked, accepted, answer, percent: p, done }) => {
              if (p !== undefined) setPercent(p);
              patch(step.key, {
                ...(checked ? { checked } : {}),
                ...(accepted ? { accepted } : {}),
                ...(answer !== undefined ? { answer } : {}),
                ...(done ? { done: true } : {}),
              } as Partial<PlayerStep>);
            }}
            onNext={next}
          />
        );
        break;
      case "sponsor":
        body = (
          <SponsorPage
            key={step.key}
            sponsor={step.sponsor}
            tone="dark"
            chapterTitle={chapter?.title}
            onContinue={() => finishItem(step)}
          />
        );
        break;
      case "pretest":
      case "posttest":
      case "final":
        body = (
          <Paper label={step.type === "final" ? "Final exam" : "Check-in"} note={step.type === "pretest" ? "No pressure. This is your starting line." : undefined}>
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
                if (graded.post) setPosttest(graded.post);
                patch(step.key, {
                  last,
                  retryAt: graded.retryAt,
                  missed: graded.passed ? null : graded.missedObjectives,
                  ...(graded.passed ? { done: true } : {}),
                } as Partial<PlayerStep>);
              }}
              onNext={next}
              onGoToChapter={goToChapter}
            />
          </Paper>
        );
        break;
    }
  }

  // "Was this clear?" under lessons, sections and labs, when the course asks it.
  const askClear =
    !finished &&
    !!step &&
    !step.opensLabel &&
    data.course.collectStepFeedback &&
    (step.type === "lesson" || step.type === "segment" || step.type === "interactive");

  return (
    <div
      style={cssVars}
      className="relative left-1/2 -mb-8 -mt-8 w-screen -translate-x-1/2 bg-[var(--stage-bg)] pb-16 text-[var(--stage-text)]"
    >
      <div className="border-b border-[var(--stage-line)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
          <Link href={coursesHref} className="inline-flex items-center gap-1.5 text-sm text-[var(--stage-muted)] hover:text-[var(--stage-text)]">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Courses
          </Link>
          <div className="order-last min-w-0 basis-full xl:order-none xl:basis-0 xl:flex-1">
            <p className="truncate text-xs text-[var(--stage-muted)]">
              {data.course.madeBy ? `A ${data.course.madeBy} course, offered by ${data.orgName}` : `A ${data.orgName} course`}
              {data.cohort ? ` · ${data.cohort.name}` : ""}
            </p>
            <p className="truncate font-[family-name:var(--font-ff-display)] text-2xl font-extrabold leading-tight tracking-tight">
              {data.course.title}
            </p>
          </div>
          {ladder ? (
            <LadderStrip
              rungs={ladder}
              chapter={moduleNumber > 0 ? { number: moduleNumber, total: data.modules.length } : null}
              onOpen={() => setOutlineOpen(true)}
            />
          ) : (
            <ChapterBar data={data} steps={steps} index={index} />
          )}
          <div className="ml-auto flex items-center gap-2 sm:ml-0">
            {game && <LevelChip game={game} onOpen={() => setOutlineOpen(true)} />}
            {data.canTeach && steps.length > 0 && (
              <button
                type="button"
                onClick={startPresenting}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--stage-line)] px-3 py-2 text-sm font-semibold"
              >
                <Presentation className="h-4 w-4" aria-hidden />
                Present
              </button>
            )}
            <Link
              href={journalHref}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--stage-line)] px-3 py-2 text-sm font-semibold"
            >
              <BookOpenText className="h-4 w-4" aria-hidden />
              Journal
            </Link>
            {practiceHref && (
              <Link
                href={practiceHref}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--stage-line)] px-3 py-2 text-sm font-semibold"
              >
                <Headset className="h-4 w-4" aria-hidden />
                <span className="sm:hidden">Headset</span>
                <span className="hidden sm:inline">Proving Ground</span>
              </Link>
            )}
            <button
              type="button"
              onClick={() => setOutlineOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--stage-line)] px-3 py-2 text-sm font-semibold"
              aria-haspopup="dialog"
            >
              <ListTree className="h-4 w-4" aria-hidden />
              Progress
            </button>
          </div>
        </div>
        <div className="h-1 bg-[var(--stage-panel)]" role="progressbar" aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} aria-label="Course progress">
          <div className="h-full bg-[var(--stage-signal)] transition-[width] duration-700" style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pt-8 sm:px-6 sm:pt-12">
        {index > 0 && !finished && (
          <button
            type="button"
            onClick={() => go(index - 1)}
            className="mb-6 inline-flex items-center gap-1.5 text-sm text-[var(--stage-muted)] hover:text-[var(--stage-text)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back
          </button>
        )}
        {recap && (
          <section
            aria-label={`Chapter ${recap.number} recap`}
            className="mx-auto mb-10 max-w-[700px] rounded-2xl border border-[var(--stage-line)] bg-[var(--stage-panel)] px-5 py-5 sm:px-6"
          >
            <p className="flex items-center gap-2.5 font-[family-name:var(--font-ff-display)] text-2xl font-extrabold tracking-tight">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--stage-signal)] text-[var(--stage-bg)]" aria-hidden>
                <Check className="h-4 w-4" strokeWidth={3} />
              </span>
              Chapter {recap.number} done
            </p>
            <ul className="mt-3 space-y-1 text-[15px] text-[var(--stage-muted)]">
              {recap.did && <li>You finished {recap.did}.</li>}
              {recap.rung && (
                <li>
                  Rung lit on your ladder: <span className="font-semibold text-[var(--stage-text)]">{recap.rung}</span>
                </li>
              )}
              {recap.missions && (
                <li>
                  Missions done:{" "}
                  <span className="font-semibold tabular-nums text-[var(--stage-text)]">
                    {recap.missions.done} of {recap.missions.total}
                  </span>
                </li>
              )}
            </ul>
            {recap.next && (
              <p className="mt-4 border-t border-[var(--stage-line)] pt-3 text-[15px]">
                <span className="text-[var(--stage-muted)]">Next, chapter {recap.next.number}: </span>
                <span className="font-semibold">{recap.next.title}</span>
              </p>
            )}
          </section>
        )}
        {firstOfModule && chapter && (
          <ChapterHead
            module={chapter}
            number={moduleNumber}
            total={data.modules.length}
            sponsor={sponsorOf(chapter.sponsorSlot)}
            showNotes={data.canTeach}
          />
        )}
        {/* A long chapter says where its middle is: a good place to stop for the night. */}
        {halfway && (
          <p className="mx-auto mb-8 max-w-[700px] rounded-xl border border-[var(--stage-line)] px-4 py-3 text-center text-[15px] text-[var(--stage-muted)]">
            Halfway through this chapter. A good place to stop if you need to. Your place is saved.
          </p>
        )}
        {/* Leaders see the chapter's notes on every step of it, not only its opener. */}
        {!firstOfModule && chapter?.facilitatorNotes && data.canTeach && (
          <FacilitatorNotes
            notes={chapter.facilitatorNotes}
            label={`Notes for whoever leads chapter ${moduleNumber}`}
            className="mx-auto mb-8 max-w-3xl"
          />
        )}
        <div
          ref={stepRef}
          tabIndex={-1}
          role="region"
          aria-label={step ? `Step ${index + 1} of ${steps.length}` : "Course finished"}
          className="outline-none"
        >
          <GameProvider api={api}>{body}</GameProvider>
        </div>
        {headsetCard && practiceHref && (
          <aside
            aria-label="Proving Ground"
            className="mx-auto mt-8 flex max-w-[700px] flex-col gap-4 rounded-2xl border border-[var(--stage-line)] bg-[var(--stage-panel)] px-5 py-5 sm:flex-row sm:items-center sm:px-6"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--stage-raised)] text-[var(--stage-signal)]" aria-hidden>
              <Headset className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-semibold">Try it on a headset</p>
              <p className="mt-1 text-sm leading-relaxed text-[var(--stage-muted)]">
                Your class can practice this in a virtual data center on a Quest 3. It&apos;s optional and separate from your course progress.
              </p>
            </div>
            <Link
              href={practiceHref}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg border border-[var(--stage-line)] px-4 py-2.5 text-sm font-semibold hover:bg-white/5"
            >
              Proving Ground
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          </aside>
        )}
        {askClear && step && "itemId" in step && (
          <div className={cn("mx-auto mt-8", step.type === "lesson" ? "max-w-3xl" : "max-w-[700px]")}>
            <StepFeedback key={step.key} data={data} itemId={step.itemId} tone="stage" />
          </div>
        )}
        {saveError && step && saveError.key === step.key && "itemId" in step && (
          <SaveFailedNotice message={saveError.message} onRetry={() => finishItem(step)} />
        )}
      </div>

      <StagePortal style={cssVars} className={signatureFontVars}>
        <XpToast toast={toast} />
        {moment && (
          // The celebration has a 3D machine in it. If that can't draw, skip the celebration, not the course.
          <SceneBoundary
            onError={(error) => {
              reportSceneFailure({ scene: "machine" }, "celebration failed", error);
              closeMoment();
            }}
          >
            <Moment gain={moment} palette={palette} accent={accent} onClose={closeMoment} />
          </SceneBoundary>
        )}
      </StagePortal>

      {presentFrom !== null && (
        <StagePortal style={cssVars} className={signatureFontVars}>
          <PresentMode
            steps={steps}
            start={presentFrom}
            modules={data.modules}
            sponsors={data.sponsors}
            palette={palette}
            orgId={data.orgId}
            style={cssVars}
            onExit={stopPresenting}
          />
        </StagePortal>
      )}

      {outlineOpen && (
        <StagePortal style={cssVars} className={signatureFontVars}>
        <div className="fixed inset-0 z-50 flex justify-end bg-black/50" onClick={() => setOutlineOpen(false)}>
          <nav
            role="dialog"
            aria-modal="true"
            aria-label="Progress"
            onClick={(e) => e.stopPropagation()}
            className="h-full w-full max-w-sm overflow-y-auto border-l border-[var(--stage-line)] bg-[var(--stage-panel)] p-5"
          >
            <div className="mb-4 flex items-center justify-between">
              <p className="font-[family-name:var(--font-ff-display)] text-2xl font-extrabold">Progress</p>
              <button type="button" onClick={() => setOutlineOpen(false)} className="rounded-md p-2 hover:bg-white/5" aria-label="Close progress">
                <X className="h-5 w-5" />
              </button>
            </div>
            <SceneBoundary onError={(error) => reportSceneFailure({ scene: "machine" }, "progress panel failed", error)}>
              <ProgressPanel game={game} ladder={ladder} palette={palette} accent={accent} />
            </SceneBoundary>
            {(data.modules.length ? data.modules : [{ id: "", title: data.course.title, opensLabel: null }]).map((m, mi) => {
              const inModule = steps.map((s, i) => ({ s, i })).filter(({ s }) => (m.id ? s.moduleId === m.id : true));
              if (!inModule.length) return null;
              return (
                <div key={m.id || "all"} className="mb-5">
                  <p className="mb-1.5 text-sm font-semibold text-[var(--stage-muted)]">
                    {data.modules.length ? `${mi + 1}. ` : ""}
                    {m.title}
                    {m.opensLabel && <span className="block text-xs font-normal">Opens {m.opensLabel}</span>}
                  </p>
                  <ol className="space-y-0.5">
                    {inModule.map(({ s, i }) => (
                      <li key={s.key}>
                        <button
                          type="button"
                          disabled={!reachable(i)}
                          onClick={() => go(i)}
                          aria-current={i === index ? "step" : undefined}
                          className={cn(
                            "flex w-full items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-sm",
                            i === index ? "bg-[var(--stage-raised)] font-semibold" : "hover:bg-white/5",
                            !reachable(i) && "cursor-not-allowed opacity-40"
                          )}
                        >
                          <span
                            className={cn(
                              "mt-1 h-2.5 w-2.5 shrink-0 rounded-full border-2",
                              s.done ? "border-[var(--stage-signal)] bg-[var(--stage-signal)]" : "border-[var(--stage-line)]",
                              s.type === "lesson" && "rounded-[3px]"
                            )}
                            aria-hidden
                          />
                          <span>{stepTitle(s)}</span>
                        </button>
                      </li>
                    ))}
                  </ol>
                </div>
              );
            })}
          </nav>
        </div>
        </StagePortal>
      )}
    </div>
  );
}

function Paper({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center gap-3 text-sm">
        <span className="rounded-full border border-[var(--stage-line)] px-3 py-1 font-semibold text-[var(--stage-text)]">{label}</span>
        {note && <span className="text-[var(--stage-muted)]">{note}</span>}
      </div>
      <div className="rounded-3xl bg-[#F5F7FC] ff-light px-4 py-8 text-[#0F1E45] [--md-box:#FFFFFF] [--md-line:#D5DBEA] [--md-muted:#5B6785] [--md-soft:#F0F3FA] [--md-strong:#0F1E45] [--md-text:#1B2D5C] sm:px-10 sm:py-10">
        {children}
      </div>
    </section>
  );
}

function ChapterBar({ data, steps, index }: { data: PlayerData; steps: PlayerStep[]; index: number }) {
  if (!data.modules.length) return null;
  const current = steps[index]?.moduleId;
  const currentNumber = data.modules.findIndex((m) => m.id === current) + 1;
  return (
    <div className="hidden min-w-[220px] md:block">
      <div className="flex gap-1" aria-hidden>
        {data.modules.map((m) => {
          const mine = steps.filter((s) => s.moduleId === m.id && s.type !== "sponsor");
          const done = mine.filter((s) => s.done).length;
          const fill = mine.length ? (done / mine.length) * 100 : 0;
          return (
            <span
              key={m.id}
              className={cn("h-1.5 flex-1 overflow-hidden rounded-full bg-[var(--stage-raised)]", m.id === current && "ring-1 ring-[var(--stage-signal)]")}
            >
              <span className="block h-full bg-[var(--stage-signal)]" style={{ width: `${fill}%` }} />
            </span>
          );
        })}
      </div>
      <p className="mt-1.5 truncate text-xs text-[var(--stage-muted)]">
        {currentNumber > 0
          ? `Chapter ${currentNumber} of ${data.modules.length}: ${data.modules[currentNumber - 1].title}`
          : `${data.modules.length} chapters`}
      </p>
    </div>
  );
}

/**
 * The course's next step, at the end: "I want the next step" tells the
 * organization (it shows for its admins and the class's instructor, and their
 * contact email hears about it), and the next step's own page is one click on.
 */
function NextStepCard({
  orgId,
  enrollmentId,
  orgName,
  nextStep,
  asked: askedBefore,
  canAsk,
}: {
  orgId: string;
  enrollmentId: string;
  orgName: string;
  nextStep: { label: string; url: string };
  asked: boolean;
  /** Only a finished course can ask (the server checks too). */
  canAsk: boolean;
}) {
  const [asked, setAsked] = useState(askedBefore);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ask = async () => {
    setBusy(true);
    setError(null);
    const res = await attempt(() => askForNextStep(orgId, enrollmentId));
    setBusy(false);
    if (!res.success) {
      setError(res.error ?? SAVE_FAILED);
      return;
    }
    setAsked(true);
  };
  return (
    <div className="mx-auto mt-10 max-w-xl rounded-2xl border border-[var(--stage-line)] p-6 text-left">
      <p className="text-sm font-semibold text-[var(--stage-signal)]">Your next step</p>
      <p className="mt-1 text-xl font-bold">{nextStep.label}</p>
      {asked ? (
        <p className="mt-3 text-[16px] leading-relaxed text-[var(--stage-muted)]" role="status">
          Got it. {orgName || "Your organization"} knows you want the next step and will be in touch.
        </p>
      ) : (
        <p className="mt-3 text-[16px] leading-relaxed text-[var(--stage-muted)]">
          Press the button and {orgName || "your organization"} will reach out to help you take it.
        </p>
      )}
      <div className="mt-5 flex flex-wrap gap-3">
        {!asked && canAsk && (
          <StageButton busy={busy} onClick={ask}>
            I want the next step
            <ArrowRight className="h-4 w-4" aria-hidden />
          </StageButton>
        )}
        <a
          href={nextStep.url}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--stage-line)] px-5 py-3 font-semibold"
        >
          {asked || !canAsk ? nextStep.label : "Read about it first"}
        </a>
      </div>
      {error && <p className="mt-3 text-sm text-[var(--stage-text)]" role="alert">{error}</p>}
    </div>
  );
}
