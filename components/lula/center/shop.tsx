"use client";

// The mall's stores. Trying something on is free, and only you see it.

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { owns, WARDROBE, type Slot } from "@/lib/lula/catalog";
import { buy, restyle, useLula, wear } from "@/lib/lula/progress";
import { wearOf, type Reward } from "@/lib/lula/rewards";
import { sfx } from "@/lib/lula/sound";
import { balance } from "@/lib/lula/wallet";

export const STORES: Record<string, { name: string; slots: [Slot, string][] }> = {
  top: { name: "Tops and pants", slots: [["top", "Tops"], ["bottom", "Pants and shorts"]] },
  shoes: { name: "Shoes", slots: [["shoes", "Shoes"]] },
  extra: { name: "Extras", slots: [["extra", "Extras"]] },
  jet: { name: "Flight trails", slots: [["jet", "Flight trails"]] },
};
export interface Trying {
  slot: Slot;
  i: number;
}
const pts = (n: number) => `${n.toLocaleString("en-US")} points`;

export function Store({ id, trying, setTrying, rewards, onReal }: { id: string; trying: Trying | null; setTrying: (t: Trying | null) => void; rewards: Reward[]; onReal: (r: Reward) => void }) {
  const save = useLula();
  const have = balance(save);
  const real = (slot: Slot, i: number) =>
    rewards.find((r) => {
      const w = wearOf(r.wear);
      return w?.slot === slot && w.i === i;
    });
  const on = (slot: Slot, i: number) => (trying?.slot === slot ? trying.i === i : save.look[slot] === i);
  function pick(slot: Slot, i: number) {
    if (!owns(save, slot, i)) return setTrying({ slot, i });
    setTrying(null);
    restyle((s) => ({ look: wear(s.look, slot, i) }));
  }
  const item = trying && WARDROBE[trying.slot][trying.i];
  const tried = trying && real(trying.slot, trying.i);
  return (
    <div className="space-y-6">
      <p className="text-lg">
        You have <strong className="text-[var(--gold)]">{pts(have)}</strong>. Try on anything you like.
      </p>
      {STORES[id].slots.some(([slot]) => WARDROBE[slot].some((_, i) => real(slot, i))) && (
        <p className="!mt-2 leading-snug text-[var(--soft)]">
          <strong className="text-white">IRL</strong> means in real life: one for your avatar, and one for you.{save.look.teen > 0 && id !== "jet" && " Mall clothes go on the player you build, so trying something on switches you to that one. Switch back any time in Your look."}
        </p>
      )}
      {STORES[id].slots.map(([slot, label]) => (
        <section key={slot}>
          {STORES[id].slots.length > 1 && <h3 className="mb-2 text-lg font-extrabold">{label}</h3>}
          <ul className="grid gap-2">
            {(WARDROBE[slot] as { name: string; price: number; color?: string }[]).map((w, i) => ({ w, i })).sort((a, b) => Number(!!real(slot, b.i)) - Number(!!real(slot, a.i))).map(({ w, i }) => {
              const mine = owns(save, slot, i);
              const irl = real(slot, i);
              return (
                <li key={w.name} className="flex gap-2">
                  <button type="button" aria-pressed={on(slot, i)} onClick={() => pick(slot, i)} className={cn("flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl border-4 border-transparent bg-[var(--panel)] px-3 py-1.5 text-left", on(slot, i) && "border-[var(--gold)]")}>
                    {w.color && <span aria-hidden className="h-9 w-9 shrink-0 rounded-lg" style={{ background: w.color }} />}
                    <span className="flex-1">
                      <span className="block font-bold leading-tight">{w.name}</span>
                    </span>
                    {mine ? (
                      <span className="flex items-center gap-1 text-sm font-bold text-[var(--soft)]">
                        <Check className="h-4 w-4" aria-hidden /> Yours
                      </span>
                    ) : (
                      <span className="font-extrabold tabular-nums text-[var(--gold)]">{w.price}</span>
                    )}
                  </button>
                  {irl && (
                    <button type="button" onClick={() => onReal(irl)} aria-label={`${w.name} in real life, ${pts(irl.points)}`} className="flex w-[4.75rem] shrink-0 flex-col items-center justify-center rounded-xl bg-[var(--gold)] leading-none text-[var(--ink)] hover:brightness-110">
                      <span className="text-lg font-extrabold">IRL</span>
                      <span className="mt-0.5 text-sm font-bold tabular-nums">{irl.points.toLocaleString("en-US")}</span>
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
      {trying && item && (
        <div className="sticky -bottom-6 -mx-5 -mb-6 bg-white px-5 py-4 text-[var(--ink)]" aria-live="polite">
          <p className="text-lg font-extrabold">Trying on: {item.name}</p>
          {have >= item.price ? (
            <button
              type="button"
              className="lula-btn mt-2 w-full"
              onClick={() => {
                if (!buy(trying.slot, trying.i, item.price)) return;
                sfx.win();
                setTrying(null);
              }}
            >
              Get it for your avatar, {pts(item.price)}
            </button>
          ) : (
            <p className="mt-1 font-semibold">{pts(item.price - have)} to go. Lessons, projects and jobs add up fast.</p>
          )}
          {tried && (
            <button type="button" className="lula-btn mt-3 w-full" style={{ "--face": "#0F1E45", "--edge": "#050B1E", color: "#fff" } as React.CSSProperties} onClick={() => onReal(tried)}>
              Get it IRL too, {pts(tried.points)}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
