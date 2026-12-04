"use client";

// One interactive from a course, shown outside the course: on the public
// syllabus and as a "try it" on the main site's program pages. It opens in its
// Diagram view (light, and works on every device); "Show in 3D" swaps to the
// 3D stage. Forever Forward's brand, the course's palette, no events.
//
// The starting view is passed down with SceneViewDefault (scenes/shared.tsx);
// switching remounts the scene so it picks its view again.

import { useState } from "react";
import { Box, Network } from "lucide-react";
import { SceneHost } from "@/components/network/scenes";
import { SceneViewDefault } from "@/components/network/scenes/shared";
import { FOREVER_FORWARD_BRAND, PALETTES, type SceneBrand } from "@/components/network/scenes/theme";
import type { StageTheme } from "@/lib/network/types";

export function SampleScene({
  scene,
  label,
  theme,
  config,
  brand = FOREVER_FORWARD_BRAND,
}: {
  scene: string;
  label: string;
  theme: StageTheme;
  config: Record<string, unknown>;
  /** Whose brand the lab wears; Forever Forward's unless a page shows a sponsor's. */
  brand?: SceneBrand;
}) {
  const palette = PALETTES[theme];
  const [mode, setMode] = useState<"diagram" | "3d">("diagram");

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-[var(--ff-muted)]">
          Try it: <span className="font-semibold text-[#0F1E45]">{label}</span>
        </p>
        {mode === "diagram" ? (
          <button
            type="button"
            onClick={() => setMode("3d")}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E45]"
            style={{ background: palette.bg, color: palette.text }}
          >
            <Box className="h-4 w-4" aria-hidden />
            Show in 3D
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMode("diagram")}
            className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#C2CADD] bg-white ff-light px-4 text-sm font-semibold hover:border-[#0F1E45]/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E45]"
          >
            <Network className="h-4 w-4" aria-hidden />
            Show the diagram
          </button>
        )}
      </div>
      <SceneViewDefault.Provider value={mode}>
        <SceneHost key={mode} scene={scene} stepKey={null} config={config} brand={brand} palette={palette} />
      </SceneViewDefault.Provider>
    </div>
  );
}
