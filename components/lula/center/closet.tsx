"use client";

// Your look, and your drone's.

import { useState } from "react";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { levelOf, totalPoints } from "@/lib/lula/buckets";
import { BOTTOMS, EXTRAS, HAIR, NAME_A, NAME_B, SHOES, SKIN, TOPS, type Look } from "@/lib/lula/catalog";
import { DRONE_BODIES, DRONE_COLORS, DRONE_GLOWS, DRONE_NAMES, DRONE_PROPS, DRONE_TOPPERS, type DroneLook } from "@/lib/lula/drone";
import { updateLula, useLula } from "@/lib/lula/progress";
import { jobsDone } from "@/lib/lula/save";

function Me() {
  const save = useLula();
  const { level } = levelOf(totalPoints(save.points));
  const set = (k: keyof Look, v: number) => updateLula((s) => ({ ...s, look: { ...s.look, [k]: v } }));
  const rename = (i: 0 | 1, v: number) => updateLula((s) => ({ ...s, name: i ? [s.name[0], v] : [v, s.name[1]] }));
  const swatches = (label: string, k: keyof Look, items: { name: string; color: string; level: number }[]) => (
    <fieldset>
      <legend className="mb-2 font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map((it, i) => {
          const shut = it.level > level;
          return (
            <button
              key={it.name}
              type="button"
              disabled={shut}
              aria-pressed={save.look[k] === i}
              aria-label={shut ? `${it.name}, opens at level ${it.level}` : it.name}
              title={shut ? `Level ${it.level}` : it.name}
              onClick={() => set(k, i)}
              className={cn("relative h-12 w-12 rounded-xl border-4 border-transparent", save.look[k] === i && "border-[var(--gold)]")}
              style={{ background: it.color }}
            >
              {shut && (
                <span className="absolute inset-0 flex flex-col items-center justify-center rounded-lg bg-[#0A1533]/75 text-[11px] font-bold">
                  <Lock className="h-4 w-4" aria-hidden />
                  {it.level}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
  const words = (label: string, k: keyof Look, items: { name: string; level: number }[]) => (
    <fieldset>
      <legend className="mb-2 font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map((it, i) => (
          <button key={it.name} type="button" disabled={it.level > level} aria-pressed={save.look[k] === i} onClick={() => set(k, i)} className={cn("min-h-11 rounded-xl bg-[var(--panel)] px-3.5 font-semibold disabled:opacity-60", save.look[k] === i && "bg-[var(--gold)] text-[var(--ink)]")}>
            {it.name}
            {it.level > level && ` (level ${it.level})`}
          </button>
        ))}
      </div>
    </fieldset>
  );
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
      {swatches("Skin", "skin", SKIN.map((color, i) => ({ name: `Skin tone ${i + 1}`, color, level: 1 })))}
      {words("Hair", "hair", HAIR.map((name) => ({ name, level: 1 })))}
      {swatches("Top", "top", TOPS)}
      {swatches("Bottoms", "bottom", BOTTOMS)}
      {swatches("Shoes", "shoes", SHOES)}
      {words("Extra", "extra", EXTRAS)}
      <p className="text-sm text-[var(--soft)]">You&apos;re level {level}. Locked things open as you level up. Nothing here costs money.</p>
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

export function Closet({ start = "me" }: { start?: "me" | "drone" }) {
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
      {tab === "me" ? <Me /> : <Drone />}
    </>
  );
}
