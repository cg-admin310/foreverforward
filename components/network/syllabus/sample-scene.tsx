"use client";

// One interactive from the course, on the public syllabus. It opens in its
// Diagram view (light, and works on every device); "Show in 3D" swaps to the
// 3D stage. Forever Forward's brand, the course's palette, no events.
//
// Scenes pick their own starting view and honor "?view=diagram" in the page
// address (useSceneSupport in scenes/shared.tsx), so the sample sets that
// before the scene first renders and clears it to show 3D.

import { useEffect, useState, useSyncExternalStore } from "react";
import { Box, Network } from "lucide-react";
import { SceneHost } from "@/components/network/scenes";
import { FOREVER_FORWARD_BRAND, PALETTES } from "@/components/network/scenes/theme";
import type { StageTheme } from "@/lib/network/types";

const listeners = new Set<() => void>();
function subscribe(callback: () => void) {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}
function diagramForced(): boolean {
  return new URLSearchParams(window.location.search).get("view") === "diagram";
}
function setDiagramParam(on: boolean) {
  const url = new URL(window.location.href);
  if (on) url.searchParams.set("view", "diagram");
  else url.searchParams.delete("view");
  window.history.replaceState(null, "", url.toString());
  listeners.forEach((l) => l());
}

export function SampleScene({
  scene,
  label,
  theme,
  config,
}: {
  scene: string;
  label: string;
  theme: StageTheme;
  config: Record<string, unknown>;
}) {
  const palette = PALETTES[theme];
  const [mode, setMode] = useState<"diagram" | "3d">("diagram");
  // Remounts the scene so it picks its view again.
  const [run, setRun] = useState(0);
  const forced = useSyncExternalStore(subscribe, diagramForced, () => false);

  // Ask for the diagram before the scene mounts (not a state update: the
  // address changes and the store tells this component).
  useEffect(() => {
    if (mode === "diagram" && !diagramForced()) setDiagramParam(true);
  }, [mode]);

  const show = (next: "diagram" | "3d") => {
    setDiagramParam(next === "diagram");
    setMode(next);
    setRun((n) => n + 1);
  };

  const ready = mode === "3d" || forced;

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--ff-muted)]">
          Try it: <span className="font-semibold text-[#0F1E45]">{label}</span>
        </p>
        {mode === "diagram" ? (
          <button
            type="button"
            onClick={() => show("3d")}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E45]"
            style={{ background: palette.bg, color: palette.text }}
          >
            <Box className="h-4 w-4" aria-hidden />
            Show in 3D
          </button>
        ) : (
          <button
            type="button"
            onClick={() => show("diagram")}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#C2CADD] bg-white ff-light px-4 text-sm font-semibold hover:border-[#0F1E45]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E45]"
          >
            <Network className="h-4 w-4" aria-hidden />
            Show the diagram
          </button>
        )}
      </div>
      {ready ? (
        <SceneHost key={run} scene={scene} stepKey={null} config={config} brand={FOREVER_FORWARD_BRAND} palette={palette} />
      ) : (
        <div
          className="flex min-h-[380px] items-center justify-center rounded-2xl border text-sm"
          style={{ background: palette.bg, borderColor: palette.line, color: palette.muted }}
        >
          Getting the interactive ready…
        </div>
      )}
    </div>
  );
}
