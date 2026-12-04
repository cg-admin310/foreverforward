"use client";

// The course's real printer lab, on a proposal page, with a switch between
// today's printer (Forever Forward's open bed-slinger) and the sponsor's
// enclosed classroom model with their name on it. Switching remounts the lab.

import { useState } from "react";
import { SceneHost } from "@/components/network/scenes";
import { FOREVER_FORWARD_BRAND, PALETTES, type SceneBrand } from "@/components/network/scenes/theme";
import type { Proposal } from "@/lib/proposals/types";
import { cn } from "@/lib/utils";

const SPARE = ["#F1F1EC", "#F2A93B", "#3E8EDE"];

export function ProposalLab({ proposal: p }: { proposal: Proposal }) {
  const [mode, setMode] = useState<"today" | "yours">("yours");
  const brand: SceneBrand =
    mode === "yours"
      ? {
          name: p.company,
          primary: p.color,
          accent: p.color,
          logoUrl: null,
          font: "inherit",
          businessType: "store",
          // Not marked as a sponsor: their color stays off the lab's title, where it may not read on the dark stage.
          isSponsor: false,
          isSample: false,
        }
      : FOREVER_FORWARD_BRAND;
  const config =
    mode === "yours"
      ? {
          printer: {
            style: "enclosed",
            shape: p.printer.shape,
            wordmark: p.company,
            unitLabel: p.printer.unitLabel,
            slots: p.printer.slots,
            colors: [p.color, ...SPARE].slice(0, p.printer.slots),
            lid: p.twist === "lid",
          },
        }
      : {};

  return (
    <div>
      <div role="group" aria-label="Which printer the lab shows" className="mb-4 inline-flex rounded-xl border border-white/15 p-1">
        {(
          [
            ["today", "Today's printer"],
            ["yours", `With ${p.company}`],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
            className={cn(
              "min-h-11 rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC85C]",
              mode === id ? "bg-white ff-light text-[#0F1E45]" : "text-white/80 hover:text-white"
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {mode === "yours" && <p className="mb-3 text-sm text-white/60">Concept: your {p.printer.modelName} here</p>}
      <SceneHost key={mode} scene="printer-3d" stepKey={null} config={config} brand={brand} palette={PALETTES.ember} />
    </div>
  );
}
