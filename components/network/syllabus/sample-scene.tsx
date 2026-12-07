"use client";

// One interactive from a course, shown outside the course: on the public
// syllabus and as a "try it" on the main site's program pages. It opens in its
// Diagram view (light, and works on every device); the lab's own 3D switch
// moves to the 3D stage and keeps what the visitor has done. Forever
// Forward's brand, the course's palette, no events.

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
  return (
    <div>
      <p className="mb-3 text-sm text-[var(--ff-muted)]">
        Try it: <span className="font-semibold text-[#0F1E45]">{label}</span>. It opens as a diagram; the 3D switch is at
        the top of the lab.
      </p>
      {/* Opens in the Diagram view (light, and works everywhere); the lab's own switch moves to 3D without starting over. */}
      <SceneViewDefault.Provider value="diagram">
        <SceneHost scene={scene} stepKey={null} config={config} brand={brand} palette={palette} />
      </SceneViewDefault.Provider>
    </div>
  );
}
