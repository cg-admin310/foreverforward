"use client";

// Your look, and your drone's.

import Link from "next/link";
import { useState } from "react";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { HAIR, NAME_A, NAME_B, owns, SKIN, WARDROBE, type Look, type Slot } from "@/lib/lula/catalog";
import { DRONE_BODIES, DRONE_COLORS, DRONE_GLOWS, DRONE_NAMES, DRONE_PROPS, DRONE_TOPPERS, type DroneLook } from "@/lib/lula/drone";
import { updateLula, useLula } from "@/lib/lula/progress";
import { jobsDone } from "@/lib/lula/save";

function Me({ onMall }: { onMall?: () => void }) {
  const save = useLula();
  const set = (k: keyof Look, v: number) => updateLula((s) => ({ ...s, look: { ...s.look, [k]: v } }));
  const rename = (i: 0 | 1, v: number) => updateLula((s) => ({ ...s, name: i ? [s.name[0], v] : [v, s.name[1]] }));
  const row = (label: string, k: keyof Look, items: { name: string; color?: string; i: number }[]) => (
    <fieldset>
      <legend className="mb-2 font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map(({ name, color, i }) =>
          color ? (
            <button key={name} type="button" aria-pressed={save.look[k] === i} aria-label={name} title={name} onClick={() => set(k, i)} className={cn("h-12 w-12 rounded-xl border-4 border-transparent", save.look[k] === i && "border-[var(--gold)]")} style={{ background: color }} />
          ) : (
            <button key={name} type="button" aria-pressed={save.look[k] === i} onClick={() => set(k, i)} className={cn("min-h-11 rounded-xl bg-[var(--panel)] px-3.5 font-semibold", save.look[k] === i && "bg-[var(--gold)] text-[var(--ink)]")}>
              {name}
            </button>
          )
        )}
      </div>
    </fieldset>
  );
  /** Only what's theirs. The rest is at the mall. */
  const mine = (slot: Slot) => (WARDROBE[slot] as { name: string; color?: string }[]).map((w, i) => ({ ...w, i })).filter((w) => owns(save, slot, w.i));
  const mall = "font-bold text-white underline underline-offset-4";
  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-2 font-bold">Player name</legend>
        <div className="flex gap-2">
          {([[0, NAME_A], [1, NAME_B]] as const).map(([i, list]) => (
            <select key={i} aria-label={i ? "Second word" : "First word"} value={save.name[i]} onChange={(e) => rename(i, Number(e.target.value))} className="min-h-12 flex-1 rounded-xl bg-white px-3 font-semibold text-[var(--ink)]">
              {list.map((n, v) => (
                <option key={n} value={v}>
                  {n}
                </option>
              ))}
            </select>
          ))}
        </div>
      </fieldset>
      {row("Skin", "skin", SKIN.map((color, i) => ({ name: `Skin tone ${i + 1}`, color, i })))}
      {row("Hair", "hair", HAIR.map((name, i) => ({ name, i })))}
      {row("Top", "top", mine("top"))}
      {row("Bottoms", "bottom", mine("bottom"))}
      {row("Shoes", "shoes", mine("shoes"))}
      {row("Extra", "extra", mine("extra"))}
      {row("Jet pack", "jet", mine("jet"))}
      <p className="text-[var(--soft)]">
        There&apos;s more to wear at{" "}
        {onMall ? (
          <button type="button" className={mall} onClick={onMall}>
            the mall
          </button>
        ) : (
          <Link href="/lula/center?go=mall" className={mall}>
            the mall
          </Link>
        )}
        . It takes points, never money.
      </p>
    </div>
  );
}

function Drone() {
  const save = useLula();
  const done = jobsDone(save);
  const set = (k: keyof DroneLook, v: number) => updateLula((s) => ({ ...s, drone: { ...s.drone, [k]: v } }));
  const row = (label: string, k: keyof DroneLook, items: { name: string; needs: number; color?: string }[]) => (
    <fieldset>
      <legend className="mb-2 font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map((it, i) => {
          const shut = it.needs > done;
          const on = save.drone[k] === i;
          const say = shut ? `${it.name}, opens after ${it.needs} job${it.needs === 1 ? "" : "s"}` : it.name;
          return it.color ? (
            <button key={it.name} type="button" disabled={shut} aria-pressed={on} aria-label={say} title={say} onClick={() => set(k, i)} className={cn("relative h-12 w-12 rounded-xl border-4 border-transparent", on && "border-[var(--gold)]")} style={{ background: it.color }}>
              {shut && (
                <span className="absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-[#0A1533]/75 text-[11px] font-bold">
                  <Lock className="h-4 w-4" aria-hidden />
                  {it.needs}
                </span>
              )}
            </button>
          ) : (
            <button key={it.name} type="button" disabled={shut} aria-pressed={on} onClick={() => set(k, i)} className={cn("min-h-11 rounded-xl bg-[var(--panel)] px-3.5 font-semibold disabled:opacity-60", on && "bg-[var(--gold)] text-[var(--ink)]")}>
              {it.name}
              {shut && ` (${it.needs} job${it.needs === 1 ? "" : "s"})`}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
  return (
    <div className="space-y-6">
      <div>
        <label htmlFor="drone-name" className="mb-2 block font-bold">
          Drone name
        </label>
        <select id="drone-name" value={save.drone.name} onChange={(e) => set("name", Number(e.target.value))} className="min-h-12 w-full rounded-xl bg-white px-3 font-semibold text-[var(--ink)]">
          {DRONE_NAMES.map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
      </div>
      {row("Body", "body", DRONE_BODIES)}
      {row("Color", "color", DRONE_COLORS)}
      {row("Lights", "glow", DRONE_GLOWS)}
      {row("How it flies", "prop", DRONE_PROPS)}
      {row("On top", "topper", DRONE_TOPPERS)}
      <p className="text-sm text-[var(--soft)]">You&apos;ve finished {done} of 10 jobs at the Outpost. New parts open as you finish more.</p>
    </div>
  );
}

export function Closet({ start = "me", onMall }: { start?: "me" | "drone"; onMall?: () => void }) {
  const [tab, setTab] = useState(start);
  return (
    <>
      <div className="mb-5 flex gap-2" role="tablist" aria-label="What to change">
        {([["me", "You"], ["drone", "Your drone"]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("min-h-11 flex-1 rounded-xl bg-[var(--panel)] font-bold", tab === id && "bg-white text-[var(--ink)]")}>
            {label}
          </button>
        ))}
      </div>
      {tab === "me" ? <Me onMall={onMall} /> : <Drone />}
    </>
  );
}
