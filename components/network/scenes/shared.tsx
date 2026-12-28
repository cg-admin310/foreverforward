"use client";

// Pieces every scene shares that don't need three.js: deciding between the
// 3D view and the flat diagram, and the frame around both.

import { Component, createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Box, Check, Download, Lightbulb, Maximize2, Minimize2, Network, Share2, Sparkles, Volume2, VolumeX, X, Zap } from "lucide-react";
import { captureStage } from "./capture";
import { cue, setSoundEnabled, useSoundEnabled } from "./feedback";
import { errorText, reportError } from "@/lib/network/report-error";
import { contrast } from "@/lib/network/constants";
import { cn } from "@/lib/utils";
import type { SceneBrand, ScenePalette } from "./theme";

const noop = () => () => {};

let webglCache: boolean | null = null;
function hasWebGL(): boolean {
  if (webglCache !== null) return webglCache;
  try {
    const canvas = document.createElement("canvas");
    const gl = (canvas.getContext("webgl2") || canvas.getContext("webgl")) as WebGLRenderingContext | null;
    webglCache = !!gl;
    // Give the test context back at once: browsers allow only a few at a time.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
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

/**
 * True when a lab is shown on a projector (the course's present mode): the
 * frame, panel text, buttons and 3D labels all get bigger.
 */
export const ScenePresentContext = createContext(false);

/** A border that reads as a button edge on the dark stage (at least 3:1), not the faint panel line. */
export function edgeColor(palette: ScenePalette): string {
  return `color-mix(in srgb, ${palette.muted} 62%, ${palette.panel})`;
}

/** Something the lab wants the learner to see on the stage right now: a verdict, a heads-up. */
export interface SceneNotice {
  /** Change it to show the same text again. */
  id: string | number;
  tone: "ok" | "wrong" | "info";
  text: string;
}

const IDLE_MS = 20_000;

export function SceneFrame({
  brand,
  palette,
  title,
  view,
  onViewChange,
  canUse3D,
  flatOnly = false,
  toolbar,
  panel,
  tasks,
  share,
  why,
  prompt,
  predict,
  notice,
  actions,
  hint,
  takeaway,
  proveIt,
  children,
  // On a phone held upright, a near-square stage that still leaves room for
  // the task above it: a tall narrow one leaves the scene a thin strip.
  height = "clamp(360px, min(64svh, 110vw), 640px)",
}: {
  brand: SceneBrand;
  palette: ScenePalette;
  title: string;
  view: SceneView;
  onViewChange: (v: SceneView) => void;
  canUse3D: boolean;
  /** A lab with no 3D view at all (a document to read): no view switch, and no "3D isn't available" line. */
  flatOnly?: boolean;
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
  /**
   * Why this lab is worth the member's time, in one line about their own life
   * ("When the Wi-Fi's down, know what to check first."). Shown until the
   * first checklist item is done.
   */
  why?: string;
  /** What to do next, right now, in one short line. Shown under the current task, above the stage. */
  prompt?: React.ReactNode;
  /**
   * The lab's PredictCard. On a phone it sits above the stage (so the guess is
   * made before the tap); on a wide screen, at the top of the side panel.
   */
  predict?: React.ReactNode;
  /** A verdict or heads-up shown on the stage, where the learner is looking. */
  notice?: SceneNotice | null;
  /** The buttons the lab's current step needs, in a bar along the bottom of the stage. */
  actions?: React.ReactNode;
  /** "Show me": points at the next thing to do. Also offered after 20 seconds without a tap. */
  hint?: { label?: string; onShow: () => void } | null;
  /** One thing to try at home or work tonight, shown on the finished card. */
  takeaway?: string;
  /** "Already know this? Prove it": jumps straight to the lab's hardest check. Offered until the first item is done. */
  proveIt?: { label?: string; onStart: () => void } | null;
  children: React.ReactNode;
  height?: string;
}) {
  const present = useContext(ScenePresentContext);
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

  // Nobody gets stuck: after a while without a tap, offer "Show me" (or repeat what to do).
  const section = useRef<HTMLElement>(null);
  const [idle, setIdle] = useState(false);
  useEffect(() => {
    const el = section.current;
    if (!el || allDone) return;
    let last = Date.now();
    const poke = () => {
      last = Date.now();
      setIdle(false);
    };
    el.addEventListener("pointerdown", poke, true);
    el.addEventListener("keydown", poke, true);
    const tick = window.setInterval(() => {
      if (document.visibilityState !== "visible") return;
      const r = el.getBoundingClientRect();
      const onScreen = r.bottom > 0 && r.top < window.innerHeight;
      if (!onScreen) {
        last = Date.now();
        return;
      }
      if (Date.now() - last > IDLE_MS) setIdle(true);
    }, 2000);
    return () => {
      el.removeEventListener("pointerdown", poke, true);
      el.removeEventListener("keydown", poke, true);
      window.clearInterval(tick);
    };
  }, [allDone]);

  // Full screen: the lab fills the window, and the whole display where the
  // browser allows it (iPhones don't).
  const [big, setBig] = useState(false);
  useEffect(() => {
    if (!big) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const left = () => !document.fullscreenElement && setBig(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && !document.querySelector("dialog[open], [role=dialog]") && setBig(false);
    document.addEventListener("fullscreenchange", left);
    document.addEventListener("keydown", key);
    return () => {
      document.body.style.overflow = before;
      document.removeEventListener("fullscreenchange", left);
      document.removeEventListener("keydown", key);
    };
  }, [big]);
  const toggleBig = () => {
    if (big) {
      setBig(false);
      if (document.fullscreenElement === section.current) void document.exitFullscreen().catch(() => {});
      return;
    }
    setBig(true);
    section.current?.requestFullscreen?.().catch(() => {});
  };

  // The latest verdict stays on the stage for a few seconds, then gets out of the way.
  const [shownNotice, setShownNotice] = useState<SceneNotice | null>(null);
  const noticeKey = notice ? `${notice.id}|${notice.text}` : "";
  useEffect(() => {
    if (!notice) {
      setShownNotice(null);
      return;
    }
    setShownNotice(notice);
    const t = window.setTimeout(() => setShownNotice(null), notice.tone === "wrong" ? 9000 : 6500);
    return () => window.clearTimeout(t);
    // Keyed on its text and id, so a new object with the same words doesn't restart it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noticeKey]);

  // What a screen reader hears: verdicts and ticks, not every change in the panel.
  const [spoken, setSpoken] = useState("");
  const lastSpokenDone = useRef(doneCount);
  useEffect(() => {
    if (doneCount > lastSpokenDone.current) {
      const ticked = list.filter((t) => t.done).at(-1);
      setSpoken(allDone ? "Checklist done." : ticked ? `Done: ${ticked.label}.` : "");
    }
    lastSpokenDone.current = doneCount;
    // Only when the count moves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doneCount]);
  useEffect(() => {
    if (notice) setSpoken(notice.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noticeKey]);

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

  const titleColor =
    brand.isSponsor && contrast(brand.primary, palette.panel) >= 4.5 ? brand.primary : palette.text;
  const next = list.find((t) => !t.done);
  const showWhy = !!why && doneCount === 0 && !big;
  const showProve = !!proveIt && doneCount === 0;
  const edge = edgeColor(palette);
  const coarse = "[@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11";

  return (
    <section
      ref={section}
      className={cn(big ? "fixed inset-0 z-[80] flex h-dvh flex-col overflow-y-auto overscroll-contain" : "overflow-clip rounded-2xl border", present && "text-[1.15rem]")}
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
          className={cn(
            "min-w-[min(100%,13rem)] flex-1 font-extrabold leading-tight tracking-tight",
            present ? "text-[34px]" : "text-[22px] sm:text-[26px]"
          )}
          style={{ fontFamily: brand.font, color: titleColor }}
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
          className={cn("inline-flex items-center justify-center rounded-lg p-2 focus-visible:outline-2 focus-visible:outline-offset-2", coarse)}
          style={{ background: palette.raised, color: soundOn ? palette.text : palette.muted, outlineColor: palette.signal }}
        >
          {soundOn ? <Volume2 className="h-4 w-4" aria-hidden /> : <VolumeX className="h-4 w-4" aria-hidden />}
        </button>
        <button
          type="button"
          onClick={toggleBig}
          aria-label={big ? "Leave full screen" : "Full screen"}
          title={big ? "Leave full screen" : "Full screen"}
          className={cn("inline-flex items-center justify-center rounded-lg p-2 focus-visible:outline-2 focus-visible:outline-offset-2", coarse)}
          style={{ background: big ? palette.text : palette.raised, color: big ? palette.bg : palette.text, outlineColor: palette.signal }}
        >
          {big ? <Minimize2 className="h-4 w-4" aria-hidden /> : <Maximize2 className="h-4 w-4" aria-hidden />}
        </button>
        {canUse3D ? (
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
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    if (value === "3d") setFellBack(false);
                    onViewChange(value);
                  }}
                  aria-pressed={on}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2",
                    coarse
                  )}
                  style={on ? { background: palette.text, color: palette.bg, outlineColor: palette.signal } : { color: palette.muted, outlineColor: palette.signal }}
                >
                  <Icon className="h-4 w-4" aria-hidden />
                  {label}
                </button>
              );
            })}
          </div>
        ) : flatOnly ? null : (
          <p className="text-sm" style={{ color: palette.muted }}>
            Diagram view. 3D isn&apos;t available on this device.
          </p>
        )}
      </header>

      {toolbar && (
        <div className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5 sm:px-5" style={{ borderColor: palette.line }}>
          {toolbar}
        </div>
      )}

      {fellBack && view === "diagram" && (
        <div
          role="status"
          className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2.5 text-sm sm:px-5"
          style={{ borderColor: palette.line, color: palette.muted }}
        >
          <span>The 3D view stopped on this device, so here&apos;s the diagram. Everything works the same.</span>
          <SceneButton
            palette={palette}
            onClick={() => {
              setFellBack(false);
              onViewChange("3d");
            }}
          >
            <Box className="h-4 w-4" aria-hidden />
            Try 3D again
          </SceneButton>
        </div>
      )}

      {/* "Now": why it matters, the task in front of the learner and what to
          do next, above the stage at every width so it's never scrolled away. */}
      {(list.length > 0 || prompt || showWhy) && (
        <div className="space-y-2 border-b px-4 py-3 sm:px-5" style={{ borderColor: palette.line }}>
          {showWhy && (
            <p className={cn("leading-snug", present ? "text-lg" : "text-[14px]")} style={{ color: palette.muted }}>
              <span className="font-bold" style={{ color: palette.signal }}>
                Why it matters:{" "}
              </span>
              {why}
            </p>
          )}
          <div className="flex flex-wrap items-start gap-x-3 gap-y-2.5">
            {list.length > 0 && (
              <span
                className="mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-xs font-bold tabular-nums"
                style={{ background: palette.raised, color: allDone ? palette.ok : palette.text }}
              >
                {doneCount} of {list.length}
              </span>
            )}
            <div className="min-w-0 flex-1 basis-[min(100%,15rem)]">
              {list.length > 0 && (
                <>
                  <p className="sr-only">
                    Checklist, {doneCount} of {list.length} done.
                  </p>
                  {/* Phones and tablets: the next item in full. */}
                  <p
                    className={cn("font-semibold leading-snug lg:hidden", present ? "text-xl" : "text-[15px]")}
                    style={{ color: allDone ? palette.ok : palette.text }}
                    aria-hidden
                  >
                    {allDone ? "Checklist done" : next?.label}
                  </p>
                  {/* Wide screens: all three. */}
                  <ul className={cn("hidden flex-wrap gap-x-5 gap-y-1.5 lg:flex", present ? "text-lg" : "text-sm")}>
                    {list.map((t) => (
                      <li key={t.id} className="flex items-start gap-2">
                        <span
                          className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                          style={
                            t.done
                              ? { background: palette.ok, borderColor: palette.ok, color: palette.bg }
                              : { borderColor: edge }
                          }
                          aria-hidden
                        >
                          {t.done && <Check className="h-3 w-3" strokeWidth={3} />}
                        </span>
                        <span
                          style={{
                            color: t.done ? palette.muted : t === next ? palette.text : palette.muted,
                            fontWeight: t === next ? 600 : 400,
                          }}
                        >
                          {t.label}
                          <span className="sr-only">{t.done ? " (done)" : ""}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {prompt && !allDone && (
                <p className={cn("mt-1 leading-snug", present ? "text-lg" : "text-[14px]")} style={{ color: palette.muted }}>
                  {prompt}
                </p>
              )}
            </div>
            {(hint || showProve) && !allDone && (
              <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto sm:shrink-0">
                {hint && (
                  <SceneButton
                    palette={palette}
                    onClick={() => {
                      setIdle(false);
                      hint.onShow();
                    }}
                    className={cn(idle && "ring-2 ring-offset-2 motion-safe:animate-pulse")}
                    style={idle ? ({ "--tw-ring-color": palette.signal, "--tw-ring-offset-color": palette.panel } as React.CSSProperties) : undefined}
                  >
                    <Lightbulb className="h-4 w-4" aria-hidden />
                    {hint.label ?? "Show me"}
                  </SceneButton>
                )}
                {showProve && (
                  <SceneButton palette={palette} onClick={proveIt!.onStart}>
                    <Zap className="h-4 w-4" aria-hidden />
                    {proveIt!.label ?? "I know this. Prove it"}
                  </SceneButton>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      <p className="sr-only" aria-live="polite" aria-atomic>
        {spoken}
      </p>

      <div className={cn("grid lg:grid-cols-[minmax(0,1fr)_340px] lg:grid-rows-[auto_1fr]", big && "shrink-0 grow")}>
        {/* The guess comes before the tap: above the stage on a phone, top of the panel on a wide screen. */}
        {predict && (
          <div
            className="border-b px-4 py-3 sm:px-5 lg:col-start-2 lg:row-start-1 lg:border-b-0 lg:border-l lg:px-5 lg:pb-0 lg:pt-5"
            style={{ borderColor: palette.line }}
          >
            {predict}
          </div>
        )}
        <div
          ref={stage}
          data-stage
          className="relative min-w-0 lg:col-start-1 lg:row-span-2 lg:row-start-1 [--pill-min:13px] sm:[--pill-min:12px]"
          style={{
            height: big && height !== "auto" ? "max(22rem, calc(100dvh - 12rem))" : height,
            background: palette.bg,
            ...(present ? ({ "--pill-min": "16px" } as React.CSSProperties) : null),
          }}
        >
          <SceneBoundary resetKey={view} recover={view === "3d"} onError={onViewError} fallback={<SceneLoading />}>
            {children}
          </SceneBoundary>
          {(shownNotice || (idle && !allDone && (hint || prompt)) || actions) && (
            <div
              className={cn(
                "pointer-events-none z-20 flex flex-col items-center gap-2",
                // A stage that grows with its content (a board, a diagram) keeps the bar in view as it scrolls.
                height === "auto" ? "sticky bottom-2 px-2 pb-2" : "absolute inset-x-2 bottom-2 sm:inset-x-3 sm:bottom-3"
              )}
              data-stage-hud
            >
              {shownNotice ? (
                <StageNotice palette={palette} notice={shownNotice} onClose={() => setShownNotice(null)} />
              ) : idle && !allDone && (hint || prompt) ? (
                <div
                  className="pointer-events-auto flex max-w-[min(100%,34rem)] items-center gap-2 rounded-xl border px-3 py-2 text-[14px] leading-snug shadow-lg backdrop-blur-md"
                  style={{ borderColor: palette.signal, background: "rgba(0,0,0,0.72)", color: palette.text }}
                >
                  <Sparkles className="h-4 w-4 shrink-0" style={{ color: palette.signal }} aria-hidden />
                  <span>{hint ? "Not sure what to do next? Tap Show me." : prompt}</span>
                  {hint && (
                    <SceneButton
                      palette={palette}
                      tone="primary"
                      onClick={() => {
                        setIdle(false);
                        hint.onShow();
                      }}
                    >
                      {hint.label ?? "Show me"}
                    </SceneButton>
                  )}
                </div>
              ) : null}
              {actions && (
                <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-xl px-2 py-1.5 backdrop-blur-md" style={{ background: "rgba(0,0,0,0.45)" }}>
                  {actions}
                </div>
              )}
            </div>
          )}
        </div>
        <aside
          className="flex flex-col gap-4 border-t p-4 sm:p-5 lg:col-start-2 lg:row-start-2 lg:border-l lg:border-t-0"
          style={{ borderColor: palette.line }}
        >
          {allDone && proofs.length > 0 && (
            <ProofCard
              palette={palette}
              proofs={proofs}
              takeaway={takeaway}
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

/** A verdict on the stage: right, wrong (with why), or a heads-up. */
function StageNotice({ palette, notice, onClose }: { palette: ScenePalette; notice: SceneNotice; onClose: () => void }) {
  const color = notice.tone === "ok" ? palette.ok : notice.tone === "wrong" ? palette.danger : palette.signal;
  const word = notice.tone === "ok" ? "Right" : notice.tone === "wrong" ? "Not quite" : null;
  return (
    <div
      className="pointer-events-auto flex max-w-[min(100%,34rem)] items-start gap-2 rounded-xl border-2 px-3 py-2 text-[14px] leading-snug shadow-lg backdrop-blur-md motion-safe:animate-[stage-notice_220ms_ease-out]"
      style={{ borderColor: color, background: "rgba(0,0,0,0.78)", color: palette.text }}
    >
      <span className="mt-0.5 shrink-0" aria-hidden>
        {notice.tone === "ok" ? (
          <Check className="h-4 w-4" style={{ color }} strokeWidth={3} />
        ) : notice.tone === "wrong" ? (
          <X className="h-4 w-4" style={{ color }} strokeWidth={3} />
        ) : (
          <Sparkles className="h-4 w-4" style={{ color }} />
        )}
      </span>
      <span>
        {word && (
          <span className="font-bold" style={{ color }}>
            {word}.{" "}
          </span>
        )}
        {notice.text}
      </span>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="-my-1 -mr-1 ml-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md [@media(pointer:coarse)]:h-11 [@media(pointer:coarse)]:w-11"
        style={{ color: palette.muted }}
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}

/** A button styled for the dark scene toolbar. */
export function SceneButton({
  palette,
  active = false,
  tone = "default",
  lockedReason,
  className,
  style: extra,
  children,
  disabled,
  ...rest
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  palette: ScenePalette;
  active?: boolean;
  tone?: "default" | "primary";
  /** Why it can't be pressed yet ("Make your guess first"). Shown on the button while it's disabled. */
  lockedReason?: string | null;
}) {
  const present = useContext(ScenePresentContext);
  const style: React.CSSProperties =
    tone === "primary"
      ? { background: palette.signal, color: palette.bg, borderColor: palette.signal }
      : active
        ? { background: palette.text, color: palette.bg, borderColor: palette.text }
        : { borderColor: edgeColor(palette), color: palette.text };
  const locked = !!disabled && !!lockedReason;
  return (
    <button
      type="button"
      disabled={disabled}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 font-semibold transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed",
        "[@media(pointer:coarse)]:min-h-11",
        present ? "text-lg" : "text-sm",
        locked ? "flex-col items-start gap-0 text-left disabled:opacity-70" : "disabled:opacity-40",
        className
      )}
      style={{ ...style, outlineColor: palette.signal, ...extra }}
      {...rest}
    >
      {locked ? (
        <>
          <span className="inline-flex items-center gap-1.5 opacity-60">{children}</span>
          <span className="text-xs font-semibold" style={{ color: tone === "primary" ? palette.bg : palette.signal }}>
            {lockedReason}
          </span>
        </>
      ) : (
        children
      )}
    </button>
  );
}

export function SceneLoading() {
  return (
    <div className="flex h-full min-h-[200px] items-center justify-center opacity-70">
      <span className="text-sm motion-safe:animate-pulse">Building the scene…</span>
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
  const present = useContext(ScenePresentContext);
  return (
    <div>
      <p className={cn("font-bold leading-snug", present ? "text-2xl" : "text-lg")} style={{ color: palette.text }}>
        {title}
      </p>
      <div className={cn("mt-1.5 space-y-2 leading-relaxed", present ? "text-xl" : "text-[15px]")} style={{ color: palette.muted }}>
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
  takeaway,
  onShare,
}: {
  palette: ScenePalette;
  proofs: string[];
  /** One thing to try at home or work, tonight. */
  takeaway?: string;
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
      {takeaway && (
        <div className="mt-3 rounded-lg px-3 py-2.5" style={{ background: palette.panel }}>
          <p className="text-xs font-bold uppercase tracking-wide" style={{ color: palette.signal }}>
            Try it tonight
          </p>
          <p className="mt-0.5 text-[15px] leading-snug" style={{ color: palette.text }}>
            {takeaway}
          </p>
        </div>
      )}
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
          className="inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold [@media(pointer:coarse)]:min-h-11"
          style={canShare ? { borderColor: edgeColor(palette), color: palette.text } : { background: palette.signal, borderColor: palette.signal, color: palette.bg }}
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
  missed = false,
  next,
}: {
  palette: ScenePalette;
  /** What to do to find out, after the guess ("Cut the cable into the router."). */
  next?: string;
  question: string;
  options: PredictOption[];
  picked: string | null;
  onPick: (id: string) => void;
  /** The right option's id, once the learner has seen the result. */
  answer?: string | null;
  /** One or two sentences on why, shown with the result. */
  explain?: string;
  /**
   * The learner saw the result before guessing. The card says so and gives the
   * answer, instead of quietly disappearing.
   */
  missed?: boolean;
}) {
  const present = useContext(ScenePresentContext);
  const label = (id: string | null) => options.find((o) => o.id === id)?.label ?? "";
  const [changing, setChanging] = useState(false);
  // The result lands with a sound: right or not.
  const shown = useRef(answer !== null);
  useEffect(() => {
    if (answer === null || shown.current || !picked) return;
    shown.current = true;
    cue(picked === answer ? "right" : "wrong");
  }, [answer, picked]);
  const choosing = (!picked || changing) && answer === null && !missed;
  const big = present ? "text-xl" : "text-[15px]";
  return (
    <div className="rounded-xl border-2 p-3.5" style={{ borderColor: palette.signal }}>
      <p className="text-xs font-bold uppercase tracking-wide" style={{ color: palette.signal }}>
        {missed && !picked ? "You found out first" : picked && !changing ? "Your guess" : "Guess first"}
      </p>
      <p id={`predict-${question.length}`} className={cn("mt-1 font-semibold leading-snug", big)} style={{ color: palette.text }}>
        {question}
      </p>
      {choosing ? (
        <div role="radiogroup" aria-labelledby={`predict-${question.length}`} className="mt-2.5 flex flex-wrap gap-1.5">
          {options.map((o) => (
            <SceneButton
              key={o.id}
              palette={palette}
              role="radio"
              aria-checked={picked === o.id}
              active={picked === o.id}
              onClick={() => {
                setChanging(false);
                onPick(o.id);
              }}
            >
              {o.label}
            </SceneButton>
          ))}
        </div>
      ) : missed && !picked ? (
        <div className="mt-1.5 space-y-1 text-sm leading-relaxed" style={{ color: palette.muted }}>
          <p className="font-semibold" style={{ color: palette.text }}>
            You tried it before guessing. The answer: {label(answer)}.
          </p>
          {explain && <p>{explain}</p>}
        </div>
      ) : answer === null ? (
        <p className="mt-1.5 text-sm" style={{ color: palette.muted }}>
          You said: <span className="font-semibold" style={{ color: palette.text }}>{label(picked)}</span>. {next ?? "Now try it and see."}{" "}
          <button
            type="button"
            onClick={() => setChanging(true)}
            className="font-semibold underline underline-offset-2 [@media(pointer:coarse)]:py-2"
            style={{ color: palette.signal }}
          >
            Change my guess
          </button>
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
