"use client";

// "Build your sponsorship" on a packet page: every option, grouped, with its
// suggested gift and what it makes possible. Seats and laptops take a number;
// the rest are picked or not. A live total and a plain line of what the picks
// add up to. With no amounts set, it shows the options without numbers.

import { Minus, Plus } from "lucide-react";
import { SPONSOR_GROUPS, SPONSOR_OPTIONS } from "@/lib/data/sponsorship";
import { STEPPED, addsUpTo, amountLabel, giftFor } from "@/lib/proposals/packet-copy";
import type { PacketAmounts } from "@/lib/proposals/types";
import { cn } from "@/lib/utils";

export type Picks = Record<string, number>;

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC85C]";
const money = (v: number) => `$${v.toLocaleString("en-US")}`;

/** The total of the picks, and whether any part is "and up" or a conversation. */
export function totalOf(picks: Picks, amounts: PacketAmounts) {
  let sum = 0;
  let open = false;
  let up = false;
  for (const [id, qty] of Object.entries(picks)) {
    if (qty < 1) continue;
    const g = giftFor(amounts[id], qty);
    if (g == null) open = true;
    else sum += g;
    if (amounts[id]?.note === "and up") up = true;
  }
  return { sum, open, up };
}

export function totalLabel(picks: Picks, amounts: PacketAmounts): string | null {
  if (!Object.keys(amounts).length) return null;
  const { sum, open, up } = totalOf(picks, amounts);
  if (!sum && !open) return null;
  if (!sum) return "Let's talk";
  return `${money(sum)}${up ? "+" : ""}${open ? ", plus what we work out together" : ""}`;
}

export function addsUpLine(picks: Picks): string[] {
  return Object.entries(picks)
    .filter(([, q]) => q > 0)
    .map(([id, q]) => addsUpTo(id, q))
    .filter((x): x is string => !!x);
}

export function PacketBuilder({
  picks,
  onChange,
  amounts,
  rounded = "rounded-2xl",
}: {
  picks: Picks;
  onChange: (p: Picks) => void;
  amounts: PacketAmounts;
  rounded?: string;
}) {
  const hasAmounts = Object.keys(amounts).length > 0;
  const set = (id: string, qty: number) => {
    const next = { ...picks };
    if (qty <= 0) delete next[id];
    else next[id] = qty;
    onChange(next);
  };
  const total = totalLabel(picks, amounts);
  const lines = addsUpLine(picks);

  return (
    <div className="grid gap-10 lg:grid-cols-[1fr_20rem]">
      <div className="space-y-10">
        {SPONSOR_GROUPS.map((g) => (
          <fieldset key={g.id}>
            <legend className="text-xl font-semibold text-white">{g.title}</legend>
            <p className="mt-1 text-white/70">{g.intro}</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              {SPONSOR_OPTIONS.filter((o) => o.group === g.id).map((o) => {
                const qty = picks[o.id] ?? 0;
                const step = STEPPED[o.id];
                const price = hasAmounts ? amountLabel(amounts[o.id]) : null;
                const on = qty > 0;
                return (
                  <div
                    key={o.id}
                    className={cn("flex flex-col border p-4 transition-colors", rounded, on ? "border-[#FFC85C] bg-[#FFC85C]/[0.07]" : "border-white/15 bg-white/[0.03]")}
                  >
                    <div className="flex items-start justify-between gap-3">
                      {step ? (
                        <p className="font-semibold text-white">{o.name}</p>
                      ) : (
                        <label className="flex cursor-pointer items-start gap-3">
                          <input type="checkbox" checked={on} onChange={() => set(o.id, on ? 0 : 1)} className="mt-1 h-4 w-4 shrink-0 accent-[#F2A93B]" />
                          <span className="font-semibold text-white">{o.name}</span>
                        </label>
                      )}
                      {price && <span className="shrink-0 text-right text-sm font-semibold text-[#FFC85C]">{price}</span>}
                    </div>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-white/70">{o.blurb}</p>
                    {step && (
                      <div className="mt-3 flex items-center gap-3" role="group" aria-label={`How many: ${o.name}`}>
                        <button
                          type="button"
                          onClick={() => set(o.id, qty - 1)}
                          disabled={qty === 0}
                          aria-label={`One fewer ${step.noun[0]}`}
                          className={cn("inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/25 text-white disabled:opacity-40", FOCUS)}
                        >
                          <Minus className="h-4 w-4" aria-hidden />
                        </button>
                        <span className="min-w-[5.5rem] text-center text-sm font-semibold text-white" aria-live="polite">
                          {qty} {qty === 1 ? step.noun[0] : step.noun[1]}
                        </span>
                        <button
                          type="button"
                          onClick={() => set(o.id, Math.min(step.max, qty + 1))}
                          disabled={qty >= step.max}
                          aria-label={`One more ${step.noun[0]}`}
                          className={cn("inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/25 text-white disabled:opacity-40", FOCUS)}
                        >
                          <Plus className="h-4 w-4" aria-hidden />
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </fieldset>
        ))}
      </div>

      {/* The running summary, kept in view on wide screens */}
      <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Your sponsorship so far">
        <div className={cn("border border-white/15 bg-[#13254F] ff-dark p-5", rounded)}>
          <p className="text-sm font-semibold text-white/70">Your sponsorship</p>
          {lines.length ? (
            <>
              {total && (
                <p className="mt-2 text-3xl font-semibold tracking-tight text-white" aria-live="polite">
                  {total}
                </p>
              )}
              {total && <p className="text-xs text-white/55">Suggested gifts. Any amount helps.</p>}
              <p className="mt-4 text-sm font-semibold text-white">It adds up to:</p>
              <ul className="mt-2 space-y-2">
                {lines.map((l) => (
                  <li key={l} className="text-sm leading-relaxed text-white/80">
                    {l.charAt(0).toUpperCase() + l.slice(1)}
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-2 text-white/75">Pick anything on the left to see what it adds up to.</p>
          )}
          <a href="#talk" className={cn("mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-4 font-semibold text-[#0F1E45]", FOCUS)}>
            Use this in my reply
          </a>
        </div>
      </aside>
    </div>
  );
}
