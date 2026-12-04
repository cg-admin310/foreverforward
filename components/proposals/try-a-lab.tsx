"use client";

// "Try a lab" on a sponsorship packet page: the visitor types their name,
// picks a color, and sees two real course labs wear it, the way a sponsor who
// presents a chapter appears for a year. The network lab becomes their own
// business (a store, a restaurant or an office); the printer lab shows their
// name on the printer. The lab mounts only once it's near the screen.

import { useEffect, useRef, useState } from "react";
import { SceneHost } from "@/components/network/scenes";
import { PALETTES, type SceneBrand } from "@/components/network/scenes/theme";
import type { BusinessType } from "@/lib/network/types";
import { cn } from "@/lib/utils";

const SWATCHES = [
  { hex: "#2E8B57", name: "Green" },
  { hex: "#3E8EDE", name: "Blue" },
  { hex: "#E0603F", name: "Coral" },
  { hex: "#8E6CE0", name: "Violet" },
  { hex: "#F2A93B", name: "Marigold" },
  { hex: "#14B8A6", name: "Teal" },
];

const BUSINESSES: { id: BusinessType; label: string }[] = [
  { id: "store", label: "A store" },
  { id: "restaurant", label: "A restaurant" },
  { id: "office", label: "An office" },
];

const TABS = [
  { id: "business", label: "Your business, as a lab" },
  { id: "printer", label: "Your name on our printer" },
] as const;

const FIELD = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC85C]";

export function TryALab({ initialName }: { initialName: string }) {
  const [name, setName] = useState(initialName.slice(0, 28));
  const [color, setColor] = useState(SWATCHES[0].hex);
  const [business, setBusiness] = useState<BusinessType>("store");
  const [tab, setTab] = useState<(typeof TABS)[number]["id"]>("business");
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && setNear(true), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const shown = name.trim() || "Your name";
  const brand: SceneBrand = {
    name: shown,
    primary: color,
    accent: "#F2A93B",
    logoUrl: null,
    font: "inherit",
    businessType: business,
    // Not marked as a sponsor, so their color never has to carry the lab's title text.
    isSponsor: false,
    isSample: false,
  };
  const config =
    tab === "business"
      ? { layouts: ["business"] }
      : { printer: { style: "enclosed", shape: "cube", wordmark: shown, unitLabel: "Color unit", slots: 4, colors: [color, "#F1F1EC", "#F2A93B", "#3E8EDE"] } };

  return (
    <div>
      <div className="grid gap-6 lg:grid-cols-[1fr_auto_auto] lg:items-end">
        <div>
          <label htmlFor="tl-name" className="mb-1.5 block text-sm font-semibold text-white">
            Your name, or your company&apos;s
          </label>
          <input
            id="tl-name"
            value={name}
            maxLength={28}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-white/20 bg-white/[0.04] px-4 py-3 text-white placeholder:text-white/40 focus:border-[#FFC85C] focus:outline-none focus:ring-2 focus:ring-[#FFC85C]/40"
          />
        </div>
        <fieldset>
          <legend className="mb-1.5 text-sm font-semibold text-white">Your color</legend>
          <div className="flex flex-wrap items-center gap-2">
            {SWATCHES.map((s) => (
              <button
                key={s.hex}
                type="button"
                aria-label={s.name}
                aria-pressed={color === s.hex}
                onClick={() => setColor(s.hex)}
                className={cn("h-11 w-11 rounded-full border-2", FIELD, color === s.hex ? "border-white" : "border-white/20")}
                style={{ background: s.hex }}
              />
            ))}
            <label className={cn("relative inline-flex h-11 cursor-pointer items-center rounded-full border-2 border-white/20 px-3 text-sm text-white/80", "focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#FFC85C]")}>
              Other
              <input type="color" value={color} onChange={(e) => setColor(e.target.value.toUpperCase())} className="absolute inset-0 cursor-pointer opacity-0" aria-label="Pick any color" />
            </label>
          </div>
        </fieldset>
        {tab === "business" && (
          <div>
            <label htmlFor="tl-business" className="mb-1.5 block text-sm font-semibold text-white">
              Your business is
            </label>
            <select
              id="tl-business"
              value={business}
              onChange={(e) => setBusiness(e.target.value as BusinessType)}
              className="min-h-11 rounded-xl border border-white/20 bg-[#0F1E45] ff-dark px-4 py-3 text-white focus:border-[#FFC85C] focus:outline-none focus:ring-2 focus:ring-[#FFC85C]/40"
            >
              {BUSINESSES.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.label}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      <div role="group" aria-label="Which lab to show" className="mt-6 inline-flex flex-wrap rounded-xl border border-white/15 p-1">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn("min-h-11 rounded-lg px-4 text-sm font-semibold transition-colors", FIELD, tab === t.id ? "bg-white ff-light text-[#0F1E45]" : "text-white/80 hover:text-white")}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div ref={box} className="mt-4 min-h-[420px]">
        {near ? (
          // Remounts when the tab or the business changes, so the lab rebuilds around them.
          <SceneHost key={`${tab}-${business}`} scene={tab === "business" ? "network-map" : "printer-3d"} stepKey={null} config={config} brand={brand} palette={PALETTES.ember} />
        ) : (
          <div className="h-[420px] animate-pulse rounded-2xl bg-white/[0.03]" aria-hidden />
        )}
      </div>
      <p className="mt-3 text-sm text-white/60">
        A preview with your name and color. Present a chapter, and its labs look like this for a year, with your real logo and colors.
      </p>
    </div>
  );
}
