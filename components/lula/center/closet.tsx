"use client";

// Your look, and your SOLO's.

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { HAIR, NAME_A, NAME_B, owns, SKIN, WARDROBE, type Look, type Slot } from "@/lib/lula/catalog";
import { DRONE_BODIES, DRONE_COLORS, DRONE_GLOWS, DRONE_NAMES, type DroneLook } from "@/lib/lula/drone";
import { pickHero, restyle, useLula } from "@/lib/lula/progress";
import { deckPicture, PICKS, playerPicture } from "@/lib/lula/players";
import { jobsDone } from "@/lib/lula/save";
import { useDeck } from "./side";

/** The twelve teens they can be. */
function Avatars() {
  const save = useLula();
  const picture = useDeck() ? deckPicture : playerPicture;
  const box = "relative min-w-0 overflow-hidden rounded-xl border-4 border-transparent bg-[var(--panel)] hover:bg-white/20";
  const on = "border-[var(--gold)]";
  return (
    <fieldset>
      <legend className="mb-2 font-bold">Who you are</legend>
      <div className="grid grid-cols-4 gap-2">
        {PICKS.map((p) => (
            <button key={p.id} type="button" aria-pressed={save.look.teen === p.i + 1} aria-label={p.about} onClick={() => pickHero(p.i)} className={cn(box, "h-32", save.look.teen === p.i + 1 && on)}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={picture(p.i)} alt="" width={p.w} height={p.h} loading="lazy" className="absolute inset-0 h-full w-full object-contain p-1" />
            </button>
          ))}
        <button type="button" aria-pressed={!save.look.teen} onClick={() => restyle((s) => ({ look: { ...s.look, teen: 0 } }))} className={cn(box, "col-span-4 min-h-12 px-3 font-bold", !save.look.teen && on)}>
          Build your own
        </button>
      </div>
    </fieldset>
  );
}

function Me({ onMall }: { onMall?: () => void }) {
  const save = useLula();
  const set = (k: keyof Look, v: number) => restyle((s) => ({ look: { ...s.look, [k]: v } }));
  const rename = (i: 0 | 1, v: number) => restyle((s) => ({ name: i ? [s.name[0], v] : [v, s.name[1]] }));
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
      <Avatars />
      {!save.look.teen && (
        <>
      {row("Skin", "skin", SKIN.map((color, i) => ({ name: `Skin tone ${i + 1}`, color, i })))}
      {row("Hair", "hair", HAIR.map((name, i) => ({ name, i })))}
      {row("Top", "top", mine("top"))}
      {row("Bottoms", "bottom", mine("bottom"))}
      {row("Shoes", "shoes", mine("shoes"))}
      {row("Extra", "extra", mine("extra"))}
        </>
      )}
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
  const deck = useDeck();
  const done = jobsDone(save);
  const set = (k: keyof DroneLook, v: number) => restyle((s) => ({ drone: { ...s.drone, [k]: v } }));
  const row = (label: string, k: keyof DroneLook, items: { name: string; needs: number; color?: string }[]) => (
    <fieldset>
      <legend className="mb-2 font-bold">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {items.map((it, i) => {
          const shut = it.needs > done;
          const on = save.drone[k] === i;
          // Fix-it jobs are on the teens' side, so Sky Deck isn't shown what they open.
          if (shut && deck) return null;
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
          Name
        </label>
        <select id="drone-name" value={save.drone.name} onChange={(e) => set("name", Number(e.target.value))} className="min-h-12 w-full rounded-xl bg-white px-3 font-semibold text-[var(--ink)]">
          {DRONE_NAMES.map((n, i) => (
            <option key={n} value={i}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <fieldset>
        <legend className="mb-2 font-bold">Which SOLO</legend>
        <div className="grid grid-cols-4 gap-2">
          {DRONE_BODIES.map((b, i) => (
            <button key={b.id} type="button" aria-pressed={save.drone.body === i} onClick={() => set("body", i)} className={cn("rounded-xl border-4 border-transparent bg-[var(--panel)] p-1 pb-1.5 text-sm font-bold hover:brightness-125", save.drone.body === i && "border-[var(--gold)]")}>
              <Image src={`/images/lula/solo/${b.id}.webp`} alt="" width={96} height={96} className="mx-auto h-16 w-16 object-contain" />
              {b.name}
            </button>
          ))}
        </div>
      </fieldset>
      {row("Color", "color", DRONE_COLORS.map((c, i) => (i ? c : { ...c, color: DRONE_BODIES[save.drone.body].color })))}
      {row("Lights", "glow", DRONE_GLOWS)}
      <p hidden={deck} className="text-sm text-[var(--soft)]">You&apos;ve finished {done} of 10 fix-it jobs at the Center. New colors open as you finish more.</p>
    </div>
  );
}

export function Closet({ start = "me", onMall }: { start?: "me" | "drone"; onMall?: () => void }) {
  const [tab, setTab] = useState(start);
  return (
    <>
      <div className="mb-5 flex gap-2" role="tablist" aria-label="What to change">
        {([["me", "You"], ["drone", "Your SOLO"]] as const).map(([id, label]) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)} className={cn("min-h-11 flex-1 rounded-xl bg-[var(--panel)] font-bold", tab === id && "bg-white text-[var(--ink)]")}>
            {label}
          </button>
        ))}
      </div>
      {tab === "me" ? <Me onMall={onMall} /> : <Drone />}
    </>
  );
}
