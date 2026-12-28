"use client";

// The Reward Center's shelves. The page and the game's mall both show these.

import { useState } from "react";
import { BookOpen, Dumbbell, Gift, Laptop, Palette, Shirt } from "lucide-react";
import { cn } from "@/lib/utils";
import { askForReward } from "@/lib/actions/lula-rewards";
import { syncNow, updateLula, useLula } from "@/lib/lula/progress";
import { KINDS, type Kind, type Reward } from "@/lib/lula/rewards";
import { balance } from "@/lib/lula/wallet";

const ICON: Record<Kind, typeof Gift> = { clothes: Shirt, tech: Laptop, books: BookOpen, art: Palette, sports: Dumbbell, other: Gift };

function Card({ r, canAsk, onAsked }: { r: Reward; canAsk: boolean; onAsked: () => void }) {
  const have = balance(useLula());
  const [size, setSize] = useState(r.sizes[0] ?? "");
  const [step, setStep] = useState<"idle" | "sure" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const Icon = ICON[r.kind];
  const need = r.points - have;
  const sized = r.sizes.some(Boolean);
  async function ask() {
    setStep("busy");
    setError(null);
    // The account's own count decides, so bring it up to date first.
    await syncNow();
    const a = await askForReward(r.id, size).catch(() => ({ success: false as const, error: "That didn't go through. Check your connection." }));
    if (!a.success) {
      setStep("idle");
      setError(a.error);
      return;
    }
    if (a.wallet) updateLula((s) => ({ ...s, held: a.wallet!.held, credits: a.wallet!.credits }));
    setStep("sent");
    onAsked();
  }
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl bg-white text-[var(--ink)]">
      <div className="flex aspect-[4/3] items-center justify-center bg-[#E8EEFB]">
        {r.photo ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={r.photo} alt={r.title} className="h-full w-full object-cover" />
        ) : (
          <Icon className="h-16 w-16 text-[#24407F]" aria-hidden />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-xl font-extrabold leading-tight">{r.title}</h3>
        <p className="mt-1 text-lg font-extrabold tabular-nums">{r.points.toLocaleString("en-US")} points</p>
        {r.about && <p className="mt-2 leading-relaxed">{r.about}</p>}
        <p className="mt-2 text-sm font-medium text-[#4A5677]">
          {r.left < 6 ? `${r.left} left` : "In stock"}
          {r.from && `. Donated by ${r.from}`}
        </p>
        {sized && (
          <fieldset className="mt-3">
            <legend className="font-semibold">Size</legend>
            <div className="mt-1.5 flex flex-wrap gap-2">
              {r.sizes.map((s) => (
                <button key={s} type="button" aria-pressed={size === s} onClick={() => setSize(s)} className={cn("min-h-11 min-w-11 rounded-lg border-2 border-[#C4CEE8] px-3 font-bold", size === s && "border-[var(--ink)] bg-[var(--ink)] text-white")}>
                  {s || "One size"}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        <div className="mt-auto pt-4" aria-live="polite">
          {step === "sent" ? (
            <p className="rounded-xl bg-[#DDF7EC] p-3 font-semibold">Asked. We emailed your grown-up. Once they say yes, we pack it.</p>
          ) : !canAsk ? null : need > 0 ? (
            <p className="font-semibold">
              {need.toLocaleString("en-US")} more to go
              <span aria-hidden className="mt-1.5 block h-3 overflow-hidden rounded-full bg-[#D5DDF0]">
                <span className="block h-full rounded-full bg-[#F2A93B]" style={{ width: `${(100 * have) / r.points}%` }} />
              </span>
            </p>
          ) : step === "sure" ? (
            <div>
              <p className="font-semibold">
                Use {r.points.toLocaleString("en-US")} points{sized && size ? ` for size ${size}` : ""}? You&apos;ll have {(have - r.points).toLocaleString("en-US")} left.
              </p>
              <div className="mt-2 flex flex-wrap gap-3">
                <button type="button" className="lula-btn" onClick={ask}>
                  Yes, ask
                </button>
                <button type="button" className="min-h-12 px-2 font-bold underline underline-offset-4" onClick={() => setStep("idle")}>
                  Not yet
                </button>
              </div>
            </div>
          ) : (
            <button type="button" className="lula-btn" disabled={step === "busy"} onClick={() => setStep("sure")}>
              {step === "busy" ? "Asking…" : "Get this"}
            </button>
          )}
          {error && (
            <p role="alert" className="mt-2 font-semibold text-[#A3271A]">
              {error}
            </p>
          )}
        </div>
      </div>
    </li>
  );
}

export function Shelf({ rewards, canAsk, narrow, onAsked = () => {} }: { rewards: Reward[]; canAsk: boolean; narrow?: boolean; onAsked?: () => void }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const kinds = [...new Set(rewards.map((r) => r.kind))];
  const list = kind ? rewards.filter((r) => r.kind === kind) : rewards;
  if (!rewards.length)
    return (
      <p className="max-w-xl rounded-2xl bg-[var(--panel)] p-5 text-lg leading-relaxed">
        The shelves are empty right now. We&apos;re asking companies to donate things worth saving up for. Your points don&apos;t run out, so keep stacking them.
      </p>
    );
  return (
    <>
      {kinds.length > 1 && (
        <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Show">
          {[null, ...kinds].map((k) => (
            <button key={k ?? "all"} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={cn("min-h-11 rounded-xl bg-[var(--panel)] px-4 font-bold", kind === k && "bg-[var(--gold)] text-[var(--ink)]")}>
              {k ? KINDS[k] : "Everything"}
            </button>
          ))}
        </div>
      )}
      <ul className={cn("grid gap-5", !narrow && "sm:grid-cols-2 lg:grid-cols-3")}>
        {list.map((r) => (
          <Card key={r.id} r={r} canAsk={canAsk} onAsked={onAsked} />
        ))}
      </ul>
    </>
  );
}
