"use client";

// Player select. The player here is the same one that walks the Outpost and
// the Center, so whatever you pick comes with you.

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { levelOf, totalPoints } from "@/lib/lula/buckets";
import { HAIR, NAME_A, NAME_B, owns, playerName, SKIN, WARDROBE, type Look, type Slot } from "@/lib/lula/catalog";
import { DRONE_BODIES, DRONE_COLORS, DRONE_GLOWS, DRONE_NAMES, DRONE_PROPS, DRONE_TOPPERS, droneName, type DroneLook } from "@/lib/lula/drone";
import { restyle, useLula } from "@/lib/lula/progress";
import { jobsDone } from "@/lib/lula/save";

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
export function PlayerView({ show = "player" }: { show?: "player" | "drone" }) {
  const { look, drone, made } = useLula();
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
      aria-label={show === "drone" ? "Your drone, hovering over a lit stage" : "Your player, standing on a lit stage"}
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
      {ok && <PlayerStage look={look} drone={show === "drone" || made ? drone : undefined} show={show} turn={turn} still={still} awake={awake} />}
    </div>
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

/** Arrows for the player. `names` adds the two halves of their player name. */
export function PlayerPicks({ names }: { names?: boolean }) {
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
    <ul className="space-y-1.5">
      {names && (
        <>
          <Pick label="First word" now={NAME_A[save.name[0]]} onStep={(by) => restyle((s) => ({ name: [around(s.name[0], by, NAME_A.length), s.name[1]] }))} />
          <Pick label="Second word" now={NAME_B[save.name[1]]} onStep={(by) => restyle((s) => ({ name: [s.name[0], around(s.name[1], by, NAME_B.length)] }))} />
        </>
      )}
      {ROWS.map(({ k, label }) => (
        <Pick key={k} label={label} now={choices(k).find((c) => c.i === save.look[k])?.name ?? ""} onStep={(by) => step(k, by)} />
      ))}
    </ul>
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

/** Name, level, and arrows to change what you're wearing. */
export function PlayerCard() {
  const save = useLula();
  const { level } = levelOf(totalPoints(save.points));
  return (
    <section aria-labelledby="your-player">
      <h2 id="your-player" className="lula-shout text-3xl sm:text-4xl">
        {playerName(save.name)}
      </h2>
      <p className="mt-1 font-bold text-[var(--gold)]">Level {level}</p>
      <div className="mt-4">
        <PlayerPicks />
      </div>
      <p className="mt-3 text-sm text-[var(--soft)]">
        Points get you more at{" "}
        <Link href="/lula/center?go=mall" className="font-bold text-white underline underline-offset-4">
          the mall
        </Link>
        .
        {save.made && (
          <>
            {" "}
            <Link href="/lula/me" className="font-bold text-white underline underline-offset-4">
              See your page and {droneName(save.drone)}
            </Link>
            .
          </>
        )}
      </p>
    </section>
  );
}
