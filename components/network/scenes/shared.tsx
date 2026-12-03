"use client";

// Pieces every scene shares that don't need three.js: deciding between the
// 3D view and the flat diagram, and the frame around both.

import { Component, createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Box, Check, Download, Network, Share2, Volume2, VolumeX, X } from "lucide-react";
import { captureStage } from "./capture";
import { cue, setSoundEnabled, useSoundEnabled } from "./feedback";
import { errorText, reportError } from "@/lib/network/report-error";
import { cn } from "@/lib/utils";
import type { SceneBrand, ScenePalette } from "./theme";

const noop = () => () => {};

let webglCache: boolean | null = null;
function hasWebGL(): boolean {
  if (webglCache !== null) return webglCache;
  try {
    const canvas = document.createElement("canvas");
    webglCache = !!(canvas.getContext("webgl2") || canvas.getContext("webgl"));
  } catch {
    webglCache = false;
  }
  return webglCache;
}

function subscribeMotion(callback: () => void) {
  const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
  mq.addEventListener("change", callback);
  return () => mq.removeEventListener("change", callback);
}

/**
 * What this device can do. `ready` is false on the server and during
 * hydration, so nothing 3D is attempted before we know.
 */
export function useSceneSupport() {
  const ready = useSyncExternalStore(noop, () => true, () => false);
  const webgl = useSyncExternalStore(noop, hasWebGL, () => false);
  const reducedMotion = useSyncExternalStore(
    subscribeMotion,
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
    () => false
  );
  const forcedFlat = useSyncExternalStore(
    noop,
    () => new URLSearchParams(window.location.search).get("view") === "diagram",
    () => false
  );
  return { ready, webgl, reducedMotion, forcedFlat };
}

export type SceneView = "3d" | "diagram";

/**
 * Lets a page that embeds a scene (a syllabus sample, a "try it" on the main
 * site) ask it to open in its Diagram view. null = the scene decides.
 */
export const SceneViewDefault = createContext<SceneView | null>(null);

/**
 * Starts in 3D when the device supports it and the member hasn't asked for
 * less motion; the diagram is always one click away.
 */
export function useSceneView() {
  const support = useSceneSupport();
  const requested = useContext(SceneViewDefault);
  const [choice, setChoice] = useState<SceneView | null>(null);
  // An embedding page's explicit request wins (someone pressed "Show in 3D");
  // otherwise 3D only when the device can and motion is welcome.
  const preferred: SceneView =
    requested === "diagram"
      ? "diagram"
      : requested === "3d" && support.webgl
        ? "3d"
        : support.webgl && !support.reducedMotion && !support.forcedFlat
          ? "3d"
          : "diagram";
  const view: SceneView = !support.webgl ? "diagram" : choice ?? preferred;
  return { view, setView: setChoice, support };
}

/**
 * One item on a lab's checklist. Each lab keeps three, and each ticks on a
 * result (the call stopped freezing), never on a tap alone.
 */
export interface SceneTask {
  id: string;
  label: string;
  done: boolean;
  /**
   * What the learner actually did, once it's done: second person, past tense,
   * with the real values ("You fixed the outage by finding the cable into the
   * Wi-Fi access point."). Shown on the "What you just proved" card, and
   * quoted on the screen after the lesson.
   */
  proof?: string;
}

/** What a lab has shown so far, for the step around it: Continue, and the screen that quotes it. */
export interface LabOutcome {
  total: number;
  done: number;
  proofs: string[];
}

/** Set by the course step around a scene; SceneFrame reports its checklist to it. */
export const LabOutcomeContext = createContext<((outcome: LabOutcome) => void) | null>(null);

/**
 * Where a lab's checklist is kept on this device (a localStorage key, set by
 * the course step for each member and step), so a refresh doesn't undo it.
 * Without one (the staff gallery), nothing is kept.
 */
export const LabMemoryContext = createContext<string | null>(null);

type SavedTasks = Record<string, string>;
const NO_SAVED: SavedTasks = {};
const savedCache = new Map<string, SavedTasks>();
const savedListeners = new Set<() => void>();

function readSaved(key: string | null): SavedTasks {
  if (!key) return NO_SAVED;
  const hit = savedCache.get(key);
  if (hit) return hit;
  let value: SavedTasks = {};
  try {
    const raw = window.localStorage.getItem(key);
    const parsed = raw ? (JSON.parse(raw) as unknown) : null;
    if (parsed && typeof parsed === "object") {
      for (const [id, proof] of Object.entries(parsed as Record<string, unknown>)) {
        if (typeof proof === "string") value[id] = proof;
      }
    }
  } catch {
    value = {};
  }
  savedCache.set(key, value);
  return value;
}

function writeSaved(key: string, value: SavedTasks) {
  savedCache.set(key, value);
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Kept for this visit only.
  }
  savedListeners.forEach((l) => l());
}

/** The checklist items this device has already seen done for this lab, with their proof lines. */
function useSavedTasks(key: string | null): SavedTasks {
  return useSyncExternalStore(
    (cb) => {
      savedListeners.add(cb);
      return () => savedListeners.delete(cb);
    },
    () => readSaved(key),
    () => NO_SAVED
  );
}

/* --------------------------------------------------------------------------
 * When a scene fails. A scene is never worth losing the course over: the 3D
 * view falls back to the diagram (SceneFrame, below), and a scene that can't
 * load at all gets a small panel with "Try again" (SceneHost, in index.tsx).
 * ------------------------------------------------------------------------ */

/** Where a scene is being shown, so a failure can be logged against the step. */
export interface SceneReportInfo {
  scene: string;
  stepKey?: string | null;
  enrollmentId?: string | null;
  orgId?: string | null;
}

/** Set by SceneHost; read by SceneFrame when the 3D view fails. */
export const SceneReportContext = createContext<SceneReportInfo | null>(null);

/** Logs a scene failure for staff (kind "scene_crash"). Best effort. */
export function reportSceneFailure(info: SceneReportInfo | null, what: string, error?: unknown) {
  reportError("scene_crash", {
    stepKey: info?.stepKey ?? (info ? `scene:${info.scene}` : null),
    enrollmentId: info?.enrollmentId ?? null,
    orgId: info?.orgId ?? null,
    message: `${info?.scene ?? "scene"}: ${what}${error === undefined ? "" : `: ${errorText(error)}`}`,
  });
}

/**
 * Catches anything thrown while its children render or load (a chunk that
 * didn't download, a WebGL context that couldn't be made, a bug in a scene)
 * and shows `fallback` instead of letting it reach the page's error screen.
 *
 * It clears itself when `resetKey` changes, so the children get another try.
 * With `recover={false}` it tells `onError` and then passes the error up to
 * the next boundary instead of showing the fallback.
 */
export class SceneBoundary extends Component<
  {
    onError?: (error: unknown) => void;
    fallback?: React.ReactNode;
    resetKey?: unknown;
    recover?: boolean;
    children: React.ReactNode;
  },
  { failed: boolean; error: unknown; resetKey: unknown }
> {
  state = { failed: false, error: null as unknown, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: unknown) {
    return { failed: true, error };
  }

  static getDerivedStateFromProps(
    props: { resetKey?: unknown },
    state: { failed: boolean; error: unknown; resetKey: unknown }
  ) {
    return props.resetKey === state.resetKey ? null : { failed: false, error: null, resetKey: props.resetKey };
  }

  componentDidCatch(error: unknown) {
    this.props.onError?.(error);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    if (this.props.recover === false) throw this.state.error;
    return this.props.fallback ?? null;
  }
}

export function SceneFrame({
  brand,
  palette,
  title,
  view,
  onViewChange,
  canUse3D,
  toolbar,
  panel,
  tasks,
  share,
  children,
  // On a phone held upright, a near-square stage: a tall narrow one leaves the
  // scene a thin strip in the middle.
  height = "clamp(300px, min(62vh, 84vw), 640px)",
}: {
  brand: SceneBrand;
  palette: ScenePalette;
  title: string;
  view: SceneView;
  onViewChange: (v: SceneView) => void;
  canUse3D: boolean;
  toolbar?: React.ReactNode;
  panel: React.ReactNode;
  tasks?: SceneTask[];
  /**
   * The lab's result in a few big words, for the card a learner can show
   * someone once the checklist is done ("LIVE", "Caught 10 of 10"), with one
   * line under it. Without it, the card says the checklist is done and uses
   * the first proof line.
   */
  share?: { headline: string; detail?: string } | null;
  children: React.ReactNode;
  height?: string;
}) {
  const report = useContext(SceneReportContext);
  const reportOutcome = useContext(LabOutcomeContext);
  const memoryKey = useContext(LabMemoryContext);
  const saved = useSavedTasks(memoryKey);
  const soundOn = useSoundEnabled();
  const stage = useRef<HTMLDivElement>(null);
  // A task this device already saw done stays done after a refresh, with its proof.
  const list = (tasks ?? []).map((t) =>
    !t.done && saved[t.id] !== undefined ? { ...t, done: true, proof: saved[t.id] || t.proof } : t
  );
  const doneCount = list.filter((t) => t.done).length;
  const allDone = list.length > 0 && doneCount === list.length;
  const proofs = list.filter((t) => t.done && t.proof).map((t) => t.proof!);
  const outcomeKey = JSON.stringify([list.length, doneCount, proofs]);
  useEffect(() => {
    if (!reportOutcome) return;
    const [total, done, lines] = JSON.parse(outcomeKey) as [number, number, string[]];
    reportOutcome({ total, done, proofs: lines });
  }, [reportOutcome, outcomeKey]);

  // Keep what's done, so a refresh doesn't undo it.
  const liveDone = (tasks ?? []).filter((t) => t.done).map((t) => [t.id, t.proof ?? ""] as const);
  const liveKey = JSON.stringify(liveDone);
  useEffect(() => {
    if (!memoryKey) return;
    const current = readSaved(memoryKey);
    const pairs = JSON.parse(liveKey) as [string, string][];
    const changed = pairs.filter(([id, proof]) => current[id] !== proof && !(current[id] && !proof));
    if (changed.length) writeSaved(memoryKey, { ...current, ...Object.fromEntries(changed) });
  }, [memoryKey, liveKey]);

  // A tone (and a buzz on phones) when an item ticks, and a chord when the list is done.
  const lastDone = useRef<number | null>(null);
  useEffect(() => {
    const before = lastDone.current;
    lastDone.current = doneCount;
    if (before === null || doneCount <= before) return;
    cue(allDone ? "done" : "right");
  }, [doneCount, allDone]);
  // True once the 3D view has failed here; cleared when the member asks for 3D again.
  const [fellBack, setFellBack] = useState(false);

  // The 3D view threw, or its code didn't load: show the diagram instead. If
  // the diagram itself fails there is nothing left to fall back to here, so
  // the boundary passes that on to SceneHost's "didn't load" panel.
  const onViewError = (error: unknown) => {
    if (view !== "3d") return;
    setFellBack(true);
    onViewChange("diagram");
    reportSceneFailure(report, "3D view failed", error);
  };

  // The browser took the WebGL context away (memory pressure, too many
  // canvases, a GPU reset). The event doesn't bubble, so it's caught on the
  // way down. A canvas being torn down after a view change is already out of
  // the page by then, so it never reaches this listener.
  useEffect(() => {
    if (view !== "3d") return;
    const el = stage.current;
    if (!el) return;
    const lost = (event: Event) => {
      if (!(event.target instanceof HTMLCanvasElement)) return;
      setFellBack(true);
      onViewChange("diagram");
      reportSceneFailure(report, "WebGL context lost");
    };
    el.addEventListener("webglcontextlost", lost, true);
    return () => el.removeEventListener("webglcontextlost", lost, true);
  }, [view, onViewChange, report]);

  return (
    <section
      className="overflow-hidden rounded-2xl border"
      style={{ borderColor: palette.line, background: palette.panel, color: palette.text }}
      aria-label={title}
    >
      <header
        className="flex flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-3 sm:px-5"
        style={{ borderColor: palette.line }}
      >
        {brand.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={brand.logoUrl} alt="" className="h-8 w-auto max-w-[96px] object-contain" />
        )}
        <h3
          className="min-w-[min(100%,13rem)] flex-1 text-[22px] font-extrabold leading-tight tracking-tight sm:text-[26px]"
          style={{ fontFamily: brand.font, color: brand.isSponsor ? brand.primary : palette.text }}
        >
          {title}
        </h3>
        {brand.isSample && (
          <span
            className="rounded-full px-2.5 py-0.5 text-xs font-medium"
            style={{ background: palette.raised, color: palette.muted }}
          >
            Sample sponsor
          </span>
        )}
        <button
          type="button"
          onClick={() => setSoundEnabled(!soundOn)}
          aria-pressed={soundOn}
          aria-label={soundOn ? "Sound on. Turn lab sounds off" : "Sound off. Turn lab sounds on"}
          title={soundOn ? "Sound on" : "Sound off"}
          className="rounded-lg p-2"
          style={{ background: palette.raised, color: soundOn ? palette.text : palette.muted }}
        >
          {soundOn ? <Volume2 className="h-4 w-4" aria-hidden /> : <VolumeX className="h-4 w-4" aria-hidden />}
        </button>
        <div
          role="group"
          aria-label="How to show this"
          className="flex rounded-lg p-0.5"
          style={{ background: palette.raised }}
        >
          {(
            [
              ["3d", "3D", Box],
              ["diagram", "Diagram", Network],
            ] as const
          ).map(([value, label, Icon]) => {
            const on = view === value;
            const disabled = value === "3d" && !canUse3D;
            return (
              <button
                key={value}
                type="button"
                disabled={disabled}
                onClick={() => {
                  if (value === "3d") setFellBack(false);
                  onViewChange(value);
                }}
                aria-pressed={on}
                title={disabled ? "3D isn't available on this device" : undefined}
                className="inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40"
                style={on ? { background: palette.text, color: palette.bg } : { color: palette.muted }}
              >
                <Icon className="h-4 w-4" aria-hidden />
                {label}
              </button>
            );
          })}
        </div>
      </header>

      {toolbar && (
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5 sm:px-5" style={{ borderColor: palette.line }}>
          {toolbar}
        </div>
      )}

      {fellBack && view === "diagram" && (
        <p
          role="status"
          className="border-b px-4 py-2.5 text-sm sm:px-5"
          style={{ borderColor: palette.line, color: palette.muted }}
        >
          The 3D view didn&apos;t load on this device, so here&apos;s the diagram.
        </p>
      )}

      {/* The checklist, pinned to the top of the stage at every width: on a
          phone the next item, on a wide screen all three. */}
      {list.length > 0 && (
        <div className="border-b px-4 py-2 text-sm sm:px-5" style={{ borderColor: palette.line }}>
          <p className="sr-only">
            Checklist, {doneCount} of {list.length} done.
          </p>
          <div className="flex items-center gap-2 lg:hidden" aria-hidden>
            <span
              className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums"
              style={{ background: palette.raised, color: allDone ? palette.ok : palette.muted }}
            >
              {doneCount} of {list.length}
            </span>
            <span className="min-w-0 truncate" style={{ color: allDone ? palette.ok : palette.text }}>
              {allDone ? "Checklist done" : list.find((t) => !t.done)?.label}
            </span>
          </div>
          <ul className="hidden flex-wrap gap-x-5 gap-y-1.5 lg:flex">
            {list.map((t) => (
              <li key={t.id} className="flex items-start gap-2">
                <span
                  className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                  style={
                    t.done ? { background: palette.ok, borderColor: palette.ok, color: palette.bg } : { borderColor: palette.line }
                  }
                  aria-hidden
                >
                  {t.done && <Check className="h-3 w-3" strokeWidth={3} />}
                </span>
                <span style={{ color: t.done ? palette.muted : palette.text }}>
                  {t.label}
                  <span className="sr-only">{t.done ? " (done)" : ""}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid lg:grid-cols-[minmax(0,1fr)_320px]">
        <div ref={stage} data-stage className="relative min-w-0" style={{ height, background: palette.bg }}>
          <SceneBoundary resetKey={view} recover={view === "3d"} onError={onViewError} fallback={<SceneLoading />}>
            {children}
          </SceneBoundary>
        </div>
        <aside
          className="flex flex-col gap-4 border-t p-4 sm:p-5 lg:border-l lg:border-t-0"
          style={{ borderColor: palette.line }}
          aria-live="polite"
        >
          {allDone && proofs.length > 0 && (
            <ProofCard
              palette={palette}
              proofs={proofs}
              onShare={() => ({
                title,
                headline: share?.headline ?? "Checklist done",
                detail: share?.detail ?? proofs[0],
                snapshot: view === "3d" ? captureStage(stage.current) : null,
              })}
            />
          )}
          {panel}
        </aside>
      </div>
    </section>
  );
}

/** A button styled for the dark scene toolbar. */
export function SceneButton({
  palette,
  active = false,
  tone = "default",
  className,
  children,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  palette: ScenePalette;
  active?: boolean;
  tone?: "default" | "primary";
}) {
  const style: React.CSSProperties =
    tone === "primary"
      ? { background: palette.signal, color: palette.bg, borderColor: palette.signal }
      : active
        ? { background: palette.text, color: palette.bg, borderColor: palette.text }
        : { borderColor: palette.line, color: palette.text };
  return (
    <button
      type="button"
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40",
        className
      )}
      style={style}
      {...rest}
    >
      {children}
    </button>
  );
}

export function SceneLoading() {
  return (
    <div className="flex h-full min-h-[200px] items-center justify-center opacity-70">
      <span className="animate-pulse text-sm">Building the scene…</span>
    </div>
  );
}

/** Panel heading + body, used by every scene's side panel. */
export function PanelText({
  palette,
  title,
  children,
}: {
  palette: ScenePalette;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="text-lg font-bold leading-snug" style={{ color: palette.text }}>
        {title}
      </p>
      <div className="mt-1.5 space-y-2 text-[15px] leading-relaxed" style={{ color: palette.muted }}>
        {children}
      </div>
    </div>
  );
}

/** Wall-clock milliseconds, for timing challenges from event handlers. */
export function wallClock(): number {
  return Date.now();
}

/** Frame-timer milliseconds, in the same timebase as requestAnimationFrame. */
export function frameClock(): number {
  return performance.now();
}

/** The card a finished lab shows: what the learner just did, in their own results. */
export function ProofCard({
  palette,
  proofs,
  onShare,
}: {
  palette: ScenePalette;
  proofs: string[];
  /** What goes on the card to show someone, read at the moment they ask (so the still is current). */
  onShare?: () => { title: string; headline: string; detail?: string; snapshot: string | null };
}) {
  const [card, setCard] = useState<{ url: string; blob: Blob } | null>(null);
  const [making, setMaking] = useState(false);
  const make = async () => {
    if (!onShare) return;
    setMaking(true);
    try {
      const { makeShareCard } = await import("./share-card");
      const blob = await makeShareCard({ palette, ...onShare() });
      setCard({ url: URL.createObjectURL(blob), blob });
    } catch {
      setCard(null);
    } finally {
      setMaking(false);
    }
  };
  useEffect(() => {
    if (!card) return;
    return () => URL.revokeObjectURL(card.url);
  }, [card]);

  return (
    <div className="rounded-xl border p-3.5" style={{ borderColor: palette.ok, background: palette.raised }}>
      <p className="flex items-center gap-1.5 text-sm font-bold" style={{ color: palette.ok }}>
        <Check className="h-4 w-4" strokeWidth={3} aria-hidden />
        What you just proved
      </p>
      <ul className="mt-1.5 space-y-1 text-sm leading-relaxed" style={{ color: palette.text }}>
        {proofs.map((p) => (
          <li key={p}>{p}</li>
        ))}
      </ul>
      {onShare && !card && (
        <div className="mt-3">
          <SceneButton palette={palette} onClick={make} disabled={making}>
            <Share2 className="h-4 w-4" aria-hidden />
            {making ? "Making your card…" : "Show someone"}
          </SceneButton>
        </div>
      )}
      {card && <ShareCardPreview palette={palette} card={card} onClose={() => setCard(null)} />}
    </div>
  );
}

/** The finished card: share it (phones) or save it, and close. */
function ShareCardPreview({
  palette,
  card,
  onClose,
}: {
  palette: ScenePalette;
  card: { url: string; blob: Blob };
  onClose: () => void;
}) {
  const file = typeof File === "undefined" ? null : new File([card.blob], "forever-forward-lab.png", { type: "image/png" });
  const canShare =
    !!file && typeof navigator !== "undefined" && typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });
  return (
    <div className="mt-3 space-y-2.5">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={card.url} alt="Your result card" className="w-full rounded-lg border" style={{ borderColor: palette.line }} />
      <p className="text-xs" style={{ color: palette.muted }}>
        Your card has no name on it, just what you did.
      </p>
      <div className="flex flex-wrap gap-1.5">
        {canShare && (
          <SceneButton
            palette={palette}
            tone="primary"
            onClick={() => {
              void navigator.share({ files: [file!], title: "What I did at Forever Forward" }).catch(() => {});
            }}
          >
            <Share2 className="h-4 w-4" aria-hidden />
            Share
          </SceneButton>
        )}
        <a
          href={card.url}
          download="forever-forward-lab.png"
          className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold"
          style={canShare ? { borderColor: palette.line, color: palette.text } : { background: palette.signal, borderColor: palette.signal, color: palette.bg }}
        >
          <Download className="h-4 w-4" aria-hidden />
          Save the image
        </a>
        <SceneButton palette={palette} onClick={onClose}>
          <X className="h-4 w-4" aria-hidden />
          Close
        </SceneButton>
      </div>
    </div>
  );
}

/**
 * Guess first, then see. A lab shows this before its reveal (will fiber fix
 * the lag?), keeps the pick in its own state, and passes `answer` once the
 * learner has seen the result. Picking is quick and never graded.
 */
export interface PredictOption {
  id: string;
  label: string;
}

export function PredictCard({
  palette,
  question,
  options,
  picked,
  onPick,
  answer = null,
  explain,
}: {
  palette: ScenePalette;
  question: string;
  options: PredictOption[];
  picked: string | null;
  onPick: (id: string) => void;
  /** The right option's id, once the learner has seen the result. */
  answer?: string | null;
  /** One or two sentences on why, shown with the result. */
  explain?: string;
}) {
  const label = (id: string | null) => options.find((o) => o.id === id)?.label ?? "";
  // The result lands with a sound: right or not.
  const shown = useRef(answer !== null);
  useEffect(() => {
    if (answer === null || shown.current || !picked) return;
    shown.current = true;
    cue(picked === answer ? "right" : "wrong");
  }, [answer, picked]);
  return (
    <div className="rounded-xl border p-3.5" style={{ borderColor: palette.signal }}>
      <p className="text-xs font-bold" style={{ color: palette.signal }}>
        {picked ? "Your prediction" : "Predict first"}
      </p>
      <p className="mt-1 text-[15px] font-semibold leading-snug" style={{ color: palette.text }}>
        {question}
      </p>
      {!picked ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {options.map((o) => (
            <SceneButton key={o.id} palette={palette} onClick={() => onPick(o.id)}>
              {o.label}
            </SceneButton>
          ))}
        </div>
      ) : answer === null ? (
        <p className="mt-1.5 text-sm" style={{ color: palette.muted }}>
          You said: <span style={{ color: palette.text }}>{label(picked)}</span>. Now try it and see.
        </p>
      ) : (
        <div className="mt-1.5 space-y-1 text-sm leading-relaxed" style={{ color: palette.muted }}>
          <p className="font-semibold" style={{ color: picked === answer ? palette.ok : palette.text }}>
            {picked === answer ? `You called it: ${label(answer)}.` : `You said ${label(picked)}. It was ${label(answer)}.`}
          </p>
          {explain && <p>{explain}</p>}
        </div>
      )}
    </div>
  );
}

/** The proof line for a prediction, for a lab's checklist: "You predicted X, and you were right." */
export function predictionProof(options: PredictOption[], picked: string | null, answer: string | null): string | null {
  if (!picked || !answer) return null;
  const label = (id: string) => options.find((o) => o.id === id)?.label.replace(/[.?!]$/, "") ?? id;
  return picked === answer
    ? `You predicted "${label(picked)}" before you saw it, and you were right.`
    : `You predicted "${label(picked)}". It turned out to be "${label(answer)}", and now you know why.`;
}
