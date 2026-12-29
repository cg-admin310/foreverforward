"use client";

// Player select. The player here is the same one that walks the Outpost and
// the Center, so whatever you pick comes with you.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { levelOf, totalPoints } from "@/lib/lula/buckets";
import { HAIR, owns, playerName, SKIN, WARDROBE, type Look, type Slot } from "@/lib/lula/catalog";
import { updateLula, useLula } from "@/lib/lula/progress";

const PlayerStage = dynamic(() => import("./player-stage"), { ssr: false });

const ROWS: { k: keyof Look; label: string }[] = [
  { k: "skin", label: "Skin" },
  { k: "hair", label: "Hair" },
  { k: "top", label: "Top" },
  { k: "bottom", label: "Bottoms" },
  { k: "shoes", label: "Shoes" },
  { k: "extra", label: "Extra" },
];

const CALM = "(prefers-reduced-motion: reduce)";
const watchCalm = (f: () => void) => {
  const m = matchMedia(CALM);
  m.addEventListener("change", f);
  return () => m.removeEventListener("change", f);
};
let drawable: boolean | null = null;
/** Some school computers can't draw 3D. They still get the page and the controls. */
const canDraw = () => (drawable ??= !!document.createElement("canvas").getContext("webgl2"));
const never = () => () => {};

/** The spotlit stage. Drag to turn your player around. */
export function PlayerView() {
  const { look } = useLula();
  const box = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const from = useRef<number | null>(null);
  const [awake, setAwake] = useState(true);
  const still = useSyncExternalStore(watchCalm, () => matchMedia(CALM).matches, () => false);
  const ok = useSyncExternalStore(never, canDraw, () => false);
  useEffect(() => {
    const eye = new IntersectionObserver(([e]) => setAwake(e.isIntersecting));
    eye.observe(box.current!);
    return () => eye.disconnect();
  }, []);
  return (
    <div
      ref={box}
      role="img"
      aria-label="Your player, standing on a lit stage"
      className="h-full w-full cursor-grab touch-pan-y active:cursor-grabbing"
      onPointerDown={(e) => {
        from.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (from.current === null) return;
        turn.current += (e.clientX - from.current) * 0.012;
        from.current = e.clientX;
      }}
      onPointerUp={() => (from.current = null)}
      onPointerCancel={() => (from.current = null)}
    >
      {ok && <PlayerStage look={look} turn={turn} still={still} awake={awake} />}
    </div>
  );
}

/** Name, level, and arrows to change what you're wearing. */
export function PlayerCard() {
  const save = useLula();
  const { level } = levelOf(totalPoints(save.points));
  const choices = (k: keyof Look): { i: number; name: string }[] => {
    if (k === "skin") return SKIN.map((_, i) => ({ i, name: `Tone ${i + 1}` }));
    if (k === "hair") return HAIR.map((name, i) => ({ i, name }));
    // Only what's theirs. The rest is at the mall.
    return WARDROBE[k as Slot].map((w, i) => ({ i, name: w.name })).filter((w) => owns(save, k as Slot, w.i));
  };
  const step = (k: keyof Look, by: number) => {
    const all = choices(k);
    const at = all.findIndex((c) => c.i === save.look[k]);
    updateLula((s) => ({ ...s, look: { ...s.look, [k]: all[(at + by + all.length) % all.length].i } }));
  };
  const arrow = "flex h-11 w-11 shrink-0 items-center justify-center bg-[var(--panel)] hover:bg-[var(--gold)] hover:text-[var(--ink)]";
  return (
    <section aria-labelledby="your-player">
      <h2 id="your-player" className="lula-shout text-3xl sm:text-4xl">
        {playerName(save.name)}
      </h2>
      <p className="mt-1 font-bold text-[var(--gold)]">Level {level}</p>
      <ul className="mt-4 space-y-1.5">
        {ROWS.map(({ k, label }) => (
          <li key={k} role="group" aria-label={label} className="flex items-center bg-[var(--deep)]">
            <button type="button" className={arrow} aria-label={`${label}: back one`} onClick={() => step(k, -1)}>
              <ChevronLeft className="h-5 w-5" aria-hidden />
            </button>
            <span className="flex min-w-0 flex-1 items-baseline justify-between gap-3 px-3">
              <span className="text-sm text-[var(--soft)]">{label}</span>
              <span className="truncate font-bold" aria-live="polite">
                {choices(k).find((c) => c.i === save.look[k])?.name}
              </span>
            </span>
            <button type="button" className={arrow} aria-label={`${label}: next`} onClick={() => step(k, 1)}>
              <ChevronRight className="h-5 w-5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-[var(--soft)]">
        Points get you more at{" "}
        <Link href="/lula/center?go=mall" className="font-bold text-white underline underline-offset-4">
          the mall
        </Link>
        .
      </p>
    </section>
  );
}
