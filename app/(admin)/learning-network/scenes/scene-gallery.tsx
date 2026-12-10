"use client";

import Link from "next/link";
import { SCENES, SceneHost } from "@/components/network/scenes";
import { StageQualityOverride } from "@/components/network/scenes/quality";
import { FOREVER_FORWARD_BRAND, PALETTES, SPONSOR_FONTS, type SceneBrand } from "@/components/network/scenes/theme";
import { cn } from "@/lib/utils";

/** The settings each scene is used with in the two Forever Forward courses. */
const PRESETS: Record<string, { label: string; config: Record<string, unknown> }[]> = {
  "exploded-computer": [
    { label: "Laptop", config: { device: "laptop" } },
    { label: "Rebuild challenge", config: { device: "laptop", challenge: true } },
    { label: "60-second teaser (Tech Ready Youth)", config: { device: "laptop", teaser: true } },
  ],
  "plug-in-bench": [
    { label: "Desk (Father Forward)", config: {} },
    { label: "Streaming setup (Tech Ready Youth)", config: { set: "creator" } },
  ],
  "network-map": [
    { label: "Home and business", config: { start: "home", layouts: ["home", "business"] } },
    { label: "Outage challenge", config: { layouts: ["business"], challenge: true } },
    { label: "First ticket, untimed (Father Forward)", config: { layouts: ["business"], ticket: true } },
  ],
  "speed-lab": [
    { label: "Adults", config: { audience: "adult" } },
    { label: "Teens", config: { audience: "teen" } },
  ],
  "message-journey": [{ label: "Default", config: {} }],
  orbit: [{ label: "Default", config: {} }],
  "data-center": [
    { label: "Run the floor", config: {} },
    { label: "Shift challenge", config: { challenge: true } },
  ],
  "read-it": [
    { label: "Credit report (Pull Your Report)", config: { setting: "credit-report" } },
    { label: "Three problems (Credit Comeback)", config: { setting: "credit-report-full" } },
    { label: "Three AI drafts (Pull Your Report)", config: { setting: "ai-letters" } },
  ],
  "spot-the-fake": [
    { label: "Sort the inbox (teens)", config: {} },
    { label: "Sort the inbox (adults)", config: { audience: "adult" } },
    { label: "Clear-the-inbox challenge", config: { challenge: true } },
  ],
  "teach-the-machine": [
    { label: "Teach it", config: {} },
    { label: "Challenge", config: { challenge: true } },
  ],
  "next-word": [
    { label: "Build a sentence", config: {} },
    { label: "Catch-the-chatbot challenge", config: { challenge: true } },
  ],
  robot: [
    { label: "Wire a robot", config: {} },
    { label: "Reach-the-light challenge", config: { challenge: true } },
  ],
  "printer-3d": [
    { label: "Print it", config: {} },
    { label: "Rush-job challenge", config: { challenge: true } },
    // A sponsor's classroom printer: enclosed, four spools, the name on the front.
    {
      label: "Enclosed printer",
      config: { printer: { style: "enclosed", shape: "cube", unitLabel: "Color unit", slots: 4, colors: ["#2E8B57", "#F1F1EC", "#F2A93B", "#3E8EDE"] } },
    },
    {
      label: "Enclosed, lid lifts",
      config: { printer: { style: "enclosed", shape: "compact", unitLabel: "Color unit", slots: 2, lid: true } },
    },
  ],
  "code-steps": [
    { label: "Missions", config: {} },
    { label: "Find the bug", config: { mission: "bug" } },
    { label: "Fix-the-bugs challenge", config: { challenge: true } },
  ],
  "data-table": [
    { label: "Ask the table", config: {} },
    { label: "Answer-the-table challenge", config: { challenge: true } },
  ],
};

/** Invented sample sponsors, the same ones the seed uses. */
const SAMPLE_BRANDS: Record<string, SceneBrand> = {
  store: {
    name: "Northstar Market",
    primary: "#2E8B57",
    accent: "#F2C14E",
    logoUrl: "/images/network/sponsors/northstar-market.svg",
    font: SPONSOR_FONTS.condensed.css,
    businessType: "store",
    isSponsor: true,
    isSample: true,
  },
  restaurant: {
    name: "Ember & Oak Grill",
    primary: "#E0603F",
    accent: "#F5A524",
    logoUrl: "/images/network/sponsors/ember-oak-grill.svg",
    font: SPONSOR_FONTS.serif.css,
    businessType: "restaurant",
    isSponsor: true,
    isSample: true,
  },
};

export function SceneGallery({
  scene,
  preset,
  theme,
  brand,
  bare,
  fx,
}: {
  fx: "high" | "medium" | "low" | null;
  scene: string;
  preset: number;
  theme: "ember" | "orbit";
  brand: string;
  bare: boolean;
}) {
  const presets = PRESETS[scene] ?? [{ label: "Default", config: {} }];
  const chosen = presets[Math.min(preset, presets.length - 1)];
  const sceneBrand = SAMPLE_BRANDS[brand] ?? FOREVER_FORWARD_BRAND;
  const palette = PALETTES[theme];
  const href = (change: Partial<{ scene: string; preset: number; theme: string; brand: string }>) => {
    const q = new URLSearchParams({
      scene: change.scene ?? scene,
      preset: String(change.preset ?? (change.scene ? 0 : preset)),
      theme: change.theme ?? theme,
      brand: change.brand ?? brand,
    });
    if (bare) q.set("bare", "1");
    if (fx) q.set("fx", fx);
    return `/learning-network/scenes?${q}`;
  };

  return (
    <div className={cn("space-y-5", bare && "fixed inset-0 z-[60] overflow-y-auto bg-background p-4")}>
      {!bare && (
        <div>
          <h1 className="text-2xl font-bold">Scene gallery</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Every interactive scene in the Forever Forward courses, as members see it. Try each course&apos;s colors and a
            sample sponsor.
          </p>
        </div>
      )}
      <nav aria-label="Scenes" className="flex flex-wrap gap-1.5">
        {Object.entries(SCENES).map(([key, s]) => (
          <Link
            key={key}
            href={href({ scene: key })}
            aria-current={key === scene ? "page" : undefined}
            className={cn(
              "rounded-full border px-3 py-1 text-sm",
              key === scene ? "border-foreground bg-foreground text-background" : "border-border hover:bg-muted"
            )}
          >
            {s.label}
          </Link>
        ))}
      </nav>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm">
        <span className="flex flex-wrap gap-1.5">
          {presets.map((p, i) => (
            <Link key={p.label} href={href({ preset: i })} className={cn("rounded border px-2 py-0.5", i === preset && "bg-muted font-semibold")}>
              {p.label}
            </Link>
          ))}
        </span>
        <span className="flex gap-1.5">
          <Link href={href({ theme: "ember" })} className={cn("rounded border px-2 py-0.5", theme === "ember" && "bg-muted font-semibold")}>
            Father Forward colors
          </Link>
          <Link href={href({ theme: "orbit" })} className={cn("rounded border px-2 py-0.5", theme === "orbit" && "bg-muted font-semibold")}>
            Tech Ready Youth colors
          </Link>
        </span>
        <span className="flex gap-1.5">
          {[
            ["ff", "Forever Forward"],
            ["store", "Sample store sponsor"],
            ["restaurant", "Sample restaurant sponsor"],
          ].map(([id, label]) => (
            <Link key={id} href={href({ brand: id })} className={cn("rounded border px-2 py-0.5", brand === id && "bg-muted font-semibold")}>
              {label}
            </Link>
          ))}
        </span>
      </div>
      <div className="rounded-2xl p-4 sm:p-6" style={{ background: palette.bg, color: palette.text }}>
        <StageQualityOverride.Provider value={fx}>
          <SceneHost key={`${scene}-${preset}-${theme}-${brand}-${fx}`} scene={scene} config={chosen.config} brand={sceneBrand} palette={palette} />
        </StageQualityOverride.Provider>
      </div>
    </div>
  );
}
