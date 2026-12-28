"use client";

// The mall's stores. Trying something on is free, and only you see it.

import { Check, Gift } from "lucide-react";
import { cn } from "@/lib/utils";
import { owns, WARDROBE, type Look, type Slot } from "@/lib/lula/catalog";
import { buy, updateLula, useLula } from "@/lib/lula/progress";
import { wearOf, type Reward } from "@/lib/lula/rewards";
import { sfx } from "@/lib/lula/sound";
import { balance } from "@/lib/lula/wallet";

export const STORES: Record<string, { name: string; slots: [Slot, string][] }> = {
  top: { name: "Tops and pants", slots: [["top", "Tops"], ["bottom", "Pants and shorts"]] },
  shoes: { name: "Shoes", slots: [["shoes", "Shoes"]] },
  extra: { name: "Extras", slots: [["extra", "Extras"]] },
  jet: { name: "Jet packs", slots: [["jet", "Jet packs"]] },
};
export interface Trying {
  slot: Slot;
  i: number;
}
const pts = (n: number) => `${n.toLocaleString("en-US")} points`;

export function Store({ id, trying, setTrying, rewards, onReal }: { id: string; trying: Trying | null; setTrying: (t: Trying | null) => void; rewards: Reward[]; onReal: () => void }) {
  const save = useLula();
  const have = balance(save);
  const real = (slot: Slot, i: number) =>
    rewards.some((r) => {
      const w = wearOf(r.wear);
      return w?.slot === slot && w.i === i;
    });
  const on = (slot: Slot, i: number) => (trying?.slot === slot ? trying.i === i : save.look[slot] === i);
  function pick(slot: Slot, i: number) {
    if (!owns(save, slot, i)) return setTrying({ slot, i });
    setTrying(null);
    updateLula((s) => ({ ...s, look: { ...s.look, [slot]: i } as Look }));
  }
  const item = trying && WARDROBE[trying.slot][trying.i];
  return (
    <div className="space-y-6">
      <p className="text-lg">
        You have <strong className="text-[var(--gold)]">{pts(have)}</strong>. Try on anything you like.
      </p>
      {STORES[id].slots.map(([slot, label]) => (
        <section key={slot}>
          {STORES[id].slots.length > 1 && <h3 className="mb-2 text-lg font-extrabold">{label}</h3>}
          <ul className="grid gap-2">
            {(WARDROBE[slot] as { name: string; price: number; color?: string }[]).map((w, i) => {
              const mine = owns(save, slot, i);
              return (
                <li key={w.name}>
                  <button type="button" aria-pressed={on(slot, i)} onClick={() => pick(slot, i)} className={cn("flex min-h-14 w-full items-center gap-3 rounded-xl border-4 border-transparent bg-[var(--panel)] px-3 py-1.5 text-left", on(slot, i) && "border-[var(--gold)]")}>
                    {w.color && <span aria-hidden className="h-9 w-9 shrink-0 rounded-lg" style={{ background: w.color }} />}
                    <span className="flex-1">
                      <span className="block font-bold leading-tight">{w.name}</span>
                      {real(slot, i) && (
                        <span className="mt-0.5 flex items-center gap-1 text-sm font-semibold text-[#8FF5E2]">
                          <Gift className="h-4 w-4" aria-hidden /> There&apos;s a real one
                        </span>
                      )}
                    </span>
                    {mine ? (
                      <span className="flex items-center gap-1 text-sm font-bold text-[var(--soft)]">
                        <Check className="h-4 w-4" aria-hidden /> Yours
                      </span>
                    ) : (
                      <span className="font-extrabold tabular-nums text-[var(--gold)]">{w.price}</span>
                    )}
                  </button>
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
              Get it for {pts(item.price)}
            </button>
          ) : (
            <p className="mt-1 font-semibold">{pts(item.price - have)} to go. Lessons, projects and jobs add up fast.</p>
          )}
          {real(trying.slot, trying.i) && (
            <button type="button" className="mt-2 min-h-11 font-bold underline underline-offset-4" onClick={onReal}>
              See the real one in the Reward Center
            </button>
          )}
        </div>
      )}
    </div>
  );
}
