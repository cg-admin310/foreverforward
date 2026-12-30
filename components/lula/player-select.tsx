"use client";

// Player select. The player here is the same one that walks the Outpost and
// the Center, so whatever you pick comes with you.

import dynamic from "next/dynamic";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { HAIR, NAME_A, NAME_B, owns, SKIN, WARDROBE, type Look, type Slot } from "@/lib/lula/catalog";
import { DRONE_BODIES, DRONE_COLORS, DRONE_GLOWS, DRONE_NAMES, DRONE_PROPS, DRONE_TOPPERS, type DroneLook } from "@/lib/lula/drone";
import { restyle, useLula } from "@/lib/lula/progress";
import { jobsDone } from "@/lib/lula/save";
import { StageBox } from "./stage-box";

const PlayerStage = dynamic(() => import("./player-stage"), { ssr: false });

const ROWS: { k: keyof Look; label: string }[] = [
  { k: "skin", label: "Skin" },
  { k: "hair", label: "Hair" },
  { k: "top", label: "Top" },
  { k: "bottom", label: "Bottoms" },
  { k: "shoes", label: "Shoes" },
  { k: "extra", label: "Extra" },
];

/** The spotlit stage. Drag to turn your player around. */
export function PlayerView({ show = "player" }: { show?: "player" | "drone" }) {
  const { look, drone, made } = useLula();
  return (
    <StageBox label={show === "drone" ? "Your SOLO, hovering over a lit stage" : "Your player, standing on a lit stage"} scene={PlayerStage} with={{ look, drone: show === "drone" || made ? drone : undefined, show }} />
  );
}

/** One thing to change: an arrow back, what it is now, an arrow on. */
function Pick({ label, now, onStep }: { label: string; now: string; onStep: (by: number) => void }) {
  const arrow = "flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--panel)] hover:bg-[var(--gold)] hover:text-[var(--ink)]";
  return (
    <li role="group" aria-label={label} className="flex items-center overflow-hidden rounded-lg bg-[var(--deep)]">
      <button type="button" className={arrow} aria-label={`${label}: back one`} onClick={() => onStep(-1)}>
        <ChevronLeft className="h-5 w-5" aria-hidden />
      </button>
      <span className="flex min-w-0 flex-1 items-baseline justify-between gap-3 px-3">
        <span className="text-sm text-[var(--soft)]">{label}</span>
        <span className="truncate font-bold" aria-live="polite">
          {now}
        </span>
      </span>
      <button type="button" className={arrow} aria-label={`${label}: next`} onClick={() => onStep(1)}>
        <ChevronRight className="h-5 w-5" aria-hidden />
      </button>
    </li>
  );
}
const around = (at: number, by: number, of: number) => (at + by + of) % of;

/** The two halves of their player name. */
export function NamePicks() {
  const { name } = useLula();
  return (
    <ul className="space-y-1.5">
      <Pick label="First word" now={NAME_A[name[0]]} onStep={(by) => restyle((s) => ({ name: [around(s.name[0], by, NAME_A.length), s.name[1]] }))} />
      <Pick label="Second word" now={NAME_B[name[1]]} onStep={(by) => restyle((s) => ({ name: [s.name[0], around(s.name[1], by, NAME_B.length)] }))} />
    </ul>
  );
}

/** Arrows for the player's name and look, for the younger kids who build theirs. */
export function PlayerPicks() {
  const save = useLula();
  const choices = (k: keyof Look): { i: number; name: string }[] => {
    if (k === "skin") return SKIN.map((_, i) => ({ i, name: `Tone ${i + 1}` }));
    if (k === "hair") return HAIR.map((name, i) => ({ i, name }));
    // Only what's theirs. The rest is at the mall.
    return WARDROBE[k as Slot].map((w, i) => ({ i, name: w.name })).filter((w) => owns(save, k as Slot, w.i));
  };
  const step = (k: keyof Look, by: number) => {
    const all = choices(k);
    const at = all.findIndex((c) => c.i === save.look[k]);
    restyle((s) => ({ look: { ...s.look, [k]: all[around(at, by, all.length)].i } }));
  };
  return (
    <div className="space-y-1.5">
      <NamePicks />
      <ul className="space-y-1.5">
      {ROWS.map(({ k, label }) => (
        <Pick key={k} label={label} now={choices(k).find((c) => c.i === save.look[k])?.name ?? ""} onStep={(by) => step(k, by)} />
      ))}
      </ul>
    </div>
  );
}

const DRONE_ROWS: { k: keyof DroneLook; label: string; items: { name: string; needs?: number }[] }[] = [
  { k: "name", label: "Name", items: DRONE_NAMES.map((name) => ({ name })) },
  { k: "body", label: "Body", items: DRONE_BODIES },
  { k: "color", label: "Color", items: DRONE_COLORS },
  { k: "glow", label: "Lights", items: DRONE_GLOWS },
  { k: "prop", label: "Flies with", items: DRONE_PROPS },
  { k: "topper", label: "On top", items: DRONE_TOPPERS },
];
/** Arrows for the drone. Parts that open with Outpost jobs show up once they're open. */
export function DronePicks() {
  const save = useLula();
  const jobs = jobsDone(save);
  return (
    <ul className="space-y-1.5">
      {DRONE_ROWS.map(({ k, label, items }) => {
        const open = items.map((it, i) => ({ name: it.name, i, needs: it.needs ?? 0 })).filter((it) => it.needs <= jobs || it.i === save.drone[k]);
        // One choice isn't a choice.
        if (open.length < 2) return null;
        const at = open.findIndex((o) => o.i === save.drone[k]);
        return <Pick key={k} label={label} now={open[at]?.name ?? ""} onStep={(by) => restyle((s) => ({ drone: { ...s.drone, [k]: open[around(at, by, open.length)].i } }))} />;
      })}
    </ul>
  );
}
