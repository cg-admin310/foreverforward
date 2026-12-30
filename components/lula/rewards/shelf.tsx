"use client";

// The shelves in the game's mall, and the asking part every reward page shares.

import Link from "next/link";
import { useState } from "react";
import { Bookmark } from "lucide-react";
import { cn } from "@/lib/utils";
import { askForReward } from "@/lib/actions/lula-rewards";
import { setGoal, useGoal } from "@/lib/lula/goal";
import { syncNow, updateLula, useLula } from "@/lib/lula/progress";
import type { Side } from "@/lib/lula/school";
import { FRESH_DAYS, KINDS, kindArt, type Kind, type Reward } from "@/lib/lula/rewards";
import { balance } from "@/lib/lula/wallet";

/** The real thing when there's a photo, or our drawing of one. */
export function RewardPicture({ r, className }: { r: Reward; className?: string }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={r.photo ?? kindArt(r.kind)} alt="" className={cn(r.photo ? "reward-photo object-contain" : "object-contain p-5", className)} />;
}

/** Everything one reward knows: whether you can get it, your size, and where the asking is up to. */
export function useReward(r: Reward, side: Side, onAsked: () => void) {
  const have = balance(useLula());
  const goal = useGoal(side);
  const [size, setSize] = useState(r.sizes[0] ?? "");
  const [step, setStep] = useState<"idle" | "sure" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  // Fixed when it first shows, so the server and the browser agree on "new".
  const [fresh] = useState(() => Date.now() - Date.parse(r.at) < FRESH_DAYS * 86_400_000);
  const need = r.points - have;
  const sized = r.sizes.some(Boolean);
  const picked = r.sizes.includes(size) ? size : (r.sizes[0] ?? "");
  const pinned = goal?.id === r.id;
  async function ask() {
    setStep("busy");
    setError(null);
    // The account's own count decides, so bring it up to date first.
    await syncNow();
    const a = await askForReward(r.id, picked).catch(() => ({ success: false as const, error: "That didn't go through. Check your connection." }));
    if (!a.success) {
      setStep("idle");
      setError(a.error);
      return;
    }
    updateLula((s) => (a.wallet ? { ...s, held: a.wallet.held, credits: a.wallet.credits } : { ...s, held: s.held + r.points }));
    if (pinned) setGoal(null, side);
    setStep("sent");
    onAsked();
  }
  const pin = () => setGoal(pinned ? null : r, side);
  return { r, have, need, sized, picked, setSize, step, setStep, error, fresh, pinned, pin, ask };
}

/** Pick a size, ask, or see how far you've got. It sits on a light card. */
export function AskBox({ a, canAsk, bar = true }: { a: ReturnType<typeof useReward>; canAsk: boolean; bar?: boolean }) {
  const { r, have, need, sized, picked, setSize, step, setStep, error, ask } = a;
  return (
    <>
      {sized && need <= 0 && step !== "sent" && (
        <fieldset className="mt-3">
          <legend className="font-semibold">Size</legend>
          <div className="mt-1.5 flex flex-wrap gap-2">
            {r.sizes.map((s) => (
              <button key={s} type="button" aria-pressed={picked === s} onClick={() => setSize(s)} className={cn("min-h-11 min-w-11 rounded-lg border-2 border-[#C4CEE8] px-3 font-bold", picked === s && "border-[#0b1230] bg-[#0b1230] !text-white")}>
                {s || "One size"}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <div className="mt-auto pt-4" aria-live="polite">
        {step === "sent" ? (
          <p className="lula-pop rounded-xl bg-[#DDF7EC] p-3 font-semibold">You earned that. We told your grown-up, and once they say yes it&apos;s yours.</p>
        ) : need > 0 ? (
          <p className="font-semibold">
            {need.toLocaleString("en-US")} more to go
            {bar && <span aria-hidden className="mt-1.5 block h-3 overflow-hidden rounded-full bg-[#D5DDF0]">
              <span className="block h-full rounded-full bg-[#ffb92e]" style={{ width: `${(100 * have) / r.points}%` }} />
            </span>}
          </p>
        ) : !canAsk ? (
          <p className="font-semibold">
            You have enough!{" "}
            <Link href="/lula/family" className="underline underline-offset-4">
              Show a grown-up
            </Link>{" "}
            so they can say yes.
          </p>
        ) : step === "sure" ? (
          <div>
            <p className="font-semibold">
              Use {r.points.toLocaleString("en-US")} points{sized && picked ? ` for size ${picked}` : ""}? You&apos;ll have {(have - r.points).toLocaleString("en-US")} left.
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
          <button type="button" className="lula-btn w-full" disabled={step === "busy"} onClick={() => setStep("sure")}>
            {step === "busy" ? "Asking…" : "Get this"}
          </button>
        )}
        {error && (
          <p role="alert" className="mt-2 font-semibold text-[#A3271A]">
            {error}
          </p>
        )}
      </div>
    </>
  );
}

export function RewardCard({ r, canAsk, onAsked }: { r: Reward; canAsk: boolean; onAsked: () => void }) {
  const a = useReward(r, "teen", onAsked);
  const { need, pinned, fresh, pin } = a;
  return (
    <li className="reward-card flex flex-col overflow-hidden rounded-2xl bg-white text-[#0b1230]" data-ready={need <= 0 || undefined}>
      <div className="reward-stand relative">
        <RewardPicture r={r} className="reward-pic aspect-[4/3] w-full" />
        {fresh && <span className="absolute left-3 top-3 rounded-md bg-[#0b1230] px-2.5 py-1 text-sm font-bold !text-white">New</span>}
        <button type="button" aria-pressed={pinned} aria-label={pinned ? `Stop saving for ${r.title}` : `Save up for ${r.title}`} title={pinned ? "You're saving for this" : "Save up for this"} onClick={pin} className={cn("absolute right-2 top-2 flex h-12 w-12 items-center justify-center rounded-full", pinned ? "bg-[#0b1230] text-[#ffb92e]" : "bg-white/80 hover:bg-white")}>
          <Bookmark className="h-6 w-6" fill={pinned ? "currentColor" : "none"} aria-hidden />
        </button>
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-4">
          <h3 className="text-xl font-extrabold leading-tight">{r.title}</h3>
          <p className="shrink-0 text-right text-xl font-extrabold leading-tight tabular-nums">
            {r.points.toLocaleString("en-US")}
            <span className="block text-sm font-semibold text-[#4A5677]">points</span>
          </p>
        </div>
        {r.about && <p className="mt-2 leading-relaxed">{r.about}</p>}
        <p className="mt-2 text-sm font-medium text-[#4A5677]">
          {r.left < 6 ? `${r.left} left` : "In stock"}
          {r.from && `. Given by ${r.from}`}
        </p>
        <AskBox a={a} canAsk={canAsk} />
      </div>
    </li>
  );
}

type Show = Kind | "all" | "mine";
export function Shelf({ rewards, canAsk, narrow, onAsked = () => {} }: { rewards: Reward[]; canAsk: boolean; narrow?: boolean; onAsked?: () => void }) {
  const have = balance(useLula());
  const [show, setShow] = useState<Show>("all");
  const kinds = [...new Set(rewards.map((r) => r.kind))];
  const mine = rewards.filter((r) => r.points <= have);
  const list = show === "all" ? rewards : show === "mine" ? mine : rewards.filter((r) => r.kind === show);
  if (!rewards.length)
    return (
      <p className="max-w-xl rounded-2xl bg-[var(--panel)] p-5 text-lg leading-relaxed">
        Nothing&apos;s on the shelves today. When somebody donates something, it lands right here. Your points don&apos;t expire, so they&apos;ll be waiting.
      </p>
    );
  const chips: [Show, string][] = [["all", "Everything"], ["mine", `I can get (${mine.length})`], ...kinds.map((k): [Show, string] => [k, KINDS[k]])];
  return (
    <>
      {kinds.length > 1 && (
        <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Show">
          {chips.map(([k, name]) => (
            <button key={k} type="button" aria-pressed={show === k} onClick={() => setShow(k)} className={cn("min-h-11 rounded-xl bg-[var(--panel)] px-4 font-bold", show === k && "bg-[var(--gold)] text-[#0b1230]")}>
              {name}
            </button>
          ))}
        </div>
      )}
      {!list.length && <p className="max-w-xl text-lg leading-relaxed">Not yet. Pick something to save up for, and we&apos;ll show you how to get there.</p>}
      <ul className={cn("grid gap-5", !narrow && "sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4")}>
        {list.map((r) => (
          <RewardCard key={r.id} r={r} canAsk={canAsk} onAsked={onAsked} />
        ))}
      </ul>
    </>
  );
}
