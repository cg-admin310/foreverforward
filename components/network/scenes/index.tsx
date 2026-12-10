"use client";

// Interactive scenes for signature courses, keyed by the `scene` stored on a
// course step. Each one loads on demand, so courses without a scene (and
// every partner course) never download three.js.

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { RotateCcw } from "lucide-react";
import {
  SceneBoundary,
  SceneButton,
  SceneLoading,
  SceneReportContext,
  reportSceneFailure,
  type SceneReportInfo,
} from "./shared";
import type { SceneProps, ScenePalette } from "./theme";

type SceneComponent = React.ComponentType<SceneProps>;
type Loader = () => Promise<{ default: SceneComponent }>;

const load = (loader: Loader) => dynamic(loader, { ssr: false, loading: () => <SceneLoading /> });
// The loader is kept so a scene whose code didn't download can be asked for again.
const entry = (label: string, loader: Loader) => ({ label, loader, Component: load(loader) });

export const SCENES: Record<string, { label: string; loader: Loader; Component: SceneComponent }> = {
  "network-map": entry("Network map", () => import("./network-map")),
  "message-journey": entry("Where a request goes", () => import("./message-journey")),
  orbit: entry("Internet from orbit", () => import("./orbit")),
  "plug-in-bench": entry("The plug-in bench", () => import("./plug-in-bench")),
  "speed-lab": entry("The speed lab", () => import("./speed-lab")),
  "teach-the-machine": entry("Teach the machine", () => import("./teach-the-machine")),
  "next-word": entry("What comes next", () => import("./next-word")),
  "spot-the-fake": entry("Spot the fake", () => import("./spot-the-fake")),
  robot: entry("Sense, think, act", () => import("./robot")),
  "printer-3d": entry("Layer by layer", () => import("./printer-3d")),
  "exploded-computer": entry("Inside a computer", () => import("./exploded-computer")),
  "data-center": entry("Inside a data center", () => import("./data-center")),
  "code-steps": entry("Put the steps in order", () => import("./code-steps")),
  "data-table": entry("Ask the table", () => import("./data-table")),
  "fast-forward": entry("Fast Forward", () => import("./fast-forward")),
  "read-it": entry("Read It", () => import("./read-it")),
  "real-or-not": entry("Real or Not", () => import("./real-or-not")),
  "say-it": entry("Say It", () => import("./say-it")),
  "side-by-side": entry("Side by Side", () => import("./side-by-side")),
  "the-month": entry("The Month", () => import("./the-month")),
  "subnet-it": entry("Subnet It", () => import("./subnet-it")),
  "go-live": entry("Go Live", () => import("./go-live")),
};

/**
 * Shows one scene. Anything that goes wrong inside it (its code doesn't
 * download, or it throws) stays inside this box: the member sees a small
 * panel with "Try again", and the step around it carries on as normal.
 * Pass the step it belongs to so a failure can be logged against it.
 */
export function SceneHost({
  scene,
  stepKey,
  enrollmentId,
  orgId,
  ...props
}: SceneProps & { scene: string; stepKey?: string | null; enrollmentId?: string | null; orgId?: string | null }) {
  const found = SCENES[scene];
  // A lazy component remembers a failed download for good, so "Try again"
  // swaps in a fresh one and remounts.
  const [retry, setRetry] = useState<{ count: number; scene: string; Component: SceneComponent | null }>({
    count: 0,
    scene,
    Component: null,
  });
  const report = useMemo<SceneReportInfo>(
    () => ({ scene, stepKey, enrollmentId, orgId }),
    [scene, stepKey, enrollmentId, orgId]
  );

  if (!found) {
    return (
      <div className="rounded-xl border p-6 text-sm" style={{ borderColor: props.palette.line, color: props.palette.muted }}>
        This interactive isn&apos;t available yet.
      </div>
    );
  }
  const Component = (retry.scene === scene ? retry.Component : null) ?? found.Component;
  const tryAgain = () => {
    const Fresh = load(found.loader);
    setRetry((prev) => ({ count: prev.count + 1, scene, Component: Fresh }));
  };
  return (
    <SceneReportContext.Provider value={report}>
      <SceneBoundary
        key={retry.count}
        onError={(error) => reportSceneFailure(report, "didn't load", error)}
        fallback={<SceneFailed palette={props.palette} onRetry={tryAgain} />}
      >
        <Component {...props} />
      </SceneBoundary>
    </SceneReportContext.Provider>
  );
}

function SceneFailed({ palette, onRetry }: { palette: ScenePalette; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="rounded-2xl border p-6"
      style={{ borderColor: palette.line, background: palette.panel, color: palette.text }}
    >
      <p className="text-lg font-bold leading-snug">This interactive didn&apos;t load.</p>
      <p className="mt-1.5 text-[15px] leading-relaxed" style={{ color: palette.muted }}>
        Try again, or keep going and come back to it later.
      </p>
      <div className="mt-4">
        <SceneButton palette={palette} tone="primary" onClick={onRetry}>
          <RotateCcw className="h-4 w-4" aria-hidden />
          Try again
        </SceneButton>
      </div>
    </div>
  );
}
