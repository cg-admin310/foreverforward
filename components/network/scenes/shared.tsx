"use client";

// Pieces every scene shares that don't need three.js: deciding between the
// 3D view and the flat diagram, and the frame around both.

import { Component, createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Box, Check, Network } from "lucide-react";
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

export interface SceneTask {
  id: string;
  label: string;
  done: boolean;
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
  children: React.ReactNode;
  height?: string;
}) {
  const report = useContext(SceneReportContext);
  const stage = useRef<HTMLDivElement>(null);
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

      {/* On narrow screens the task list sits below the scene, out of sight
          while playing: show the next one right above the stage. */}
      {tasks && tasks.length > 0 && (() => {
        const next = tasks.find((t) => !t.done);
        const done = tasks.filter((t) => t.done).length;
        return (
          <div
            className="flex items-center gap-2 border-b px-4 py-2 text-sm lg:hidden sm:px-5"
            style={{ borderColor: palette.line }}
            aria-hidden
          >
            <span
              className="shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums"
              style={{ background: palette.raised, color: next ? palette.muted : palette.ok }}
            >
              {done} of {tasks.length}
            </span>
            <span className="min-w-0 truncate" style={{ color: next ? palette.text : palette.muted }}>
              {next ? next.label : "All done"}
            </span>
          </div>
        );
      })()}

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
          {panel}
          {tasks && tasks.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-semibold" style={{ color: palette.muted }}>
                Try this
              </p>
              <ul className="space-y-1.5">
                {tasks.map((t) => (
                  <li key={t.id} className="flex items-start gap-2 text-sm">
                    <span
                      className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full border"
                      style={
                        t.done
                          ? { background: palette.ok, borderColor: palette.ok, color: palette.bg }
                          : { borderColor: palette.line }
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
