"use client";

// The shelves in the game's mall, and the asking part every reward page shares.

import Link from "next/link";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { askForReward } from "@/lib/actions/lula-rewards";
import { setGoal, useGoal } from "@/lib/lula/goal";
import { syncNow, updateLula, useLula } from "@/lib/lula/progress";
import type { Side } from "@/lib/lula/school";
import { FRESH_DAYS, KINDS, kindArt, twin, type CanAsk, type Kind, type Reward } from "@/lib/lula/rewards";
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
  const [size, setSize] = useState<string | null>(null);
  const [how, setHow] = useState<"ship" | "pickup">(r.ships ? "ship" : "pickup");
  const [step, setStep] = useState<"idle" | "sure" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  // Fixed when it first shows, so the server and the browser agree on "new".
  const [fresh] = useState(() => Date.now() - Date.parse(r.at) < FRESH_DAYS * 86_400_000);
  const need = r.points - have;
  const sized = r.sizes.some(Boolean);
  /** Null until they pick one, so nobody gets the wrong size by not looking. */
  const picked = !sized ? (r.sizes[0] ?? "") : size !== null && r.sizes.includes(size) ? size : null;
  const pinned = goal?.id === r.id;
  async function ask() {
    if (picked === null) return;
    setStep("busy");
    setError(null);
    // The account's own count decides, so bring it up to date first.
    await syncNow();
    const a = await askForReward(r.id, picked, r.digital ? null : how).catch(() => ({ success: false as const, error: "That didn't go through. Check your connection." }));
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
  return { r, have, need, sized, picked, setSize, how, setHow, step, setStep, error, fresh, pinned, pin, ask };
}

/** How to be sure of a size. */
const CHECK: Partial<Record<Kind, string>> = { shoes: "Look inside a pair that fits you now. Between two sizes? Go bigger.", clothes: "Look at the tag in something that fits you now. Between two sizes? Go bigger.", hats: "Look at the tag in a hat that fits you now." };

/** Pick a size, say how it should get to you, ask, or see how far you've got. It sits on a light card. */
export function AskBox({ a, canAsk, bar = true }: { a: ReturnType<typeof useReward>; canAsk: CanAsk | "got"; bar?: boolean }) {
  const { r, have, need, sized, picked, setSize, how, setHow, step, setStep, error, ask } = a;
  const ready = need <= 0 && canAsk === "yes" && step !== "sent";
  const choice = "flex min-h-12 cursor-pointer items-center gap-3 rounded-lg border-2 border-[#C4CEE8] px-3 py-2 font-bold has-[:checked]:border-[#0b1230] has-[:checked]:bg-[#EEF2FC]";
  return (
    <>
      {ready && sized && (
        <fieldset className="mt-3">
          <legend className="font-bold">Check your size</legend>
          {CHECK[r.kind] && <p className="text-base leading-snug text-[#4A5677]">{CHECK[r.kind]}</p>}
          <div className="mt-1.5 flex flex-wrap gap-2">
            {r.sizes.map((s) => (
              <button key={s} type="button" aria-pressed={picked === s} onClick={() => {
                setSize(s);
                setStep("idle");
              }} className={cn("min-h-11 min-w-11 rounded-lg border-2 border-[#C4CEE8] px-3 font-bold", picked === s && "border-[#0b1230] bg-[#0b1230] !text-white")}>
                {s || "One size"}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {ready && (
        <fieldset className="mt-4">
          <legend className="font-bold">How it gets to you</legend>
          {r.digital ? (
            <p className="leading-snug">It&apos;s a ticket or a code. We email it to your grown-up.</p>
          ) : (
            <>
              <div className="mt-1.5 grid gap-2">
                {(["ship", "pickup"] as const).map(
                  (h) =>
                    (h === "ship" ? r.ships : r.pickup) && (
                      <label key={h} className={choice}>
                        <input type="radio" name={`how-${r.id}`} checked={how === h} onChange={() => setHow(h)} className="h-5 w-5 accent-[#0b1230]" />
                        {h === "ship" ? "Ship it to my home" : "I'll pick it up at an event"}
                      </label>
                    )
                )}
              </div>
              {how === "ship" && <p className="mt-1.5 text-base leading-snug text-[#4A5677]">Your grown-up adds the address when they say yes. You never type it here.</p>}
            </>
          )}
        </fieldset>
      )}
      <div className="mt-auto pt-4" aria-live="polite">
        {step === "sent" ? (
          <p className="lula-pop rounded-xl bg-[#DDF7EC] p-3 font-semibold">You earned that. We asked your grown-up. {twin(r.wear) ? "When they say yes, your avatar gets one and so do you." : "When they say yes, it's yours."}</p>
        ) : canAsk === "got" ? (
          <p className="font-semibold">You already got this one, and it&apos;s one each. See where it is under &quot;What you asked for&quot; in the Reward Center.</p>
        ) : need > 0 ? (
          <p className="font-semibold">
            {need.toLocaleString("en-US")} more to go
            {bar && <span aria-hidden className="mt-1.5 block h-3 overflow-hidden rounded-full bg-[#D5DDF0]">
              <span className="block h-full rounded-full bg-[#ffb92e]" style={{ width: `${(100 * have) / r.points}%` }} />
            </span>}
          </p>
        ) : canAsk === "closed" ? (
          <p className="font-semibold">You have enough! Asking is closed for everyone right now. Your points are still yours.</p>
        ) : canAsk === "off" ? (
          <p className="font-semibold">You have enough! Real-life prizes are off for you right now. Your parent or guardian can switch them on from their family page, under Rewards.</p>
        ) : canAsk === "family" ? (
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
              Use {r.points.toLocaleString("en-US")} points{sized && picked ? ` for size ${picked}` : ""}{r.digital ? "" : how === "ship" ? ", shipped to your home" : ", picked up at an event"}? You&apos;ll have {(have - r.points).toLocaleString("en-US")} left.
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
          <button type="button" className="lula-btn w-full" disabled={step === "busy" || picked === null} onClick={() => setStep("sure")}>
            {step === "busy" ? "Asking…" : picked === null ? "Pick your size first" : "Get this"}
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

/** On the mall's shelf. Tapping it opens the reward up close. */
export function RewardCard({ r, onOpen }: { r: Reward; onOpen: (r: Reward) => void }) {
  const have = balance(useLula());
  const [fresh] = useState(() => Date.now() - Date.parse(r.at) < FRESH_DAYS * 86_400_000);
  const need = r.points - have;
  const pair = twin(r.wear);
  return (
    <li>
      <button type="button" onClick={() => onOpen(r)} className="reward-card block w-full overflow-hidden rounded-2xl bg-white text-left text-[#0b1230]" data-ready={need <= 0 || undefined}>
        <span className="reward-stand relative block">
          <RewardPicture r={r} className="reward-pic aspect-[4/3] w-full" />
          {fresh && <span className="absolute left-3 top-3 rounded-md bg-[#0b1230] px-2.5 py-1 text-sm font-bold !text-white">New</span>}
        </span>
        <span className="flex items-start justify-between gap-4 p-5">
          <span>
            <span className="block text-xl font-extrabold leading-tight">{r.title}</span>
            <span className="mt-1 block font-medium text-[#4A5677]">{pair ? "One for you, one for your avatar" : r.left < 6 ? `${r.left} left` : "In stock"}</span>
            <span className="mt-1 block font-bold">{need <= 0 ? "You have enough" : `${need.toLocaleString("en-US")} to go`}</span>
          </span>
          <span className="shrink-0 text-right text-xl font-extrabold leading-tight tabular-nums">
            {r.points.toLocaleString("en-US")}
            <span className="block text-sm font-semibold text-[#4A5677]">points</span>
          </span>
        </span>
      </button>
    </li>
  );
}

type Show = Kind | "all" | "mine";
export function Shelf({ rewards, narrow, onOpen }: { rewards: Reward[]; narrow?: boolean; onOpen: (r: Reward) => void }) {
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
          <RewardCard key={r.id} r={r} onOpen={onOpen} />
        ))}
      </ul>
    </>
  );
}
