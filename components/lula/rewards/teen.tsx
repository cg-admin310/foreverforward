"use client";

// Rewards for teens. It's laid out like a lookbook: big pictures, few words, and
// one panel that opens when you want something. Littles have their own page.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Bookmark, X } from "lucide-react";
import { cn } from "@/lib/utils";
import { setGoal, useGoal } from "@/lib/lula/goal";
import { SUITS } from "@/lib/lula/players";
import { FRESH_DAYS, type Kind, type Reward } from "@/lib/lula/rewards";
import { DAILY_MAX, WAYS } from "@/lib/lula/wallet";
import { Count, Credits, fmt, Orders, usePoints, type Mine } from "./parts";
import { AskBox, RewardPicture, useReward } from "./shelf";

const ROOMS: { id: string; name: string; line: string; kinds: Kind[] }[] = [
  { id: "shoes", name: "Shoes", line: "New, in the box, in your size.", kinds: ["shoes"] },
  { id: "fits", name: "Fits", line: "Clothes, hats and bags.", kinds: ["clothes", "hats", "bags"] },
  { id: "setup", name: "Your setup", line: "For your desk, your ears and your console.", kinds: ["tech"] },
  { id: "cards", name: "Gift cards", line: "The code goes to your grown-up.", kinds: ["cards", "deals"] },
  { id: "out", name: "Going out", line: "Bring somebody.", kinds: ["tickets"] },
  { id: "game", name: "Get outside", line: "Good for the court, the park or the driveway.", kinds: ["sports"] },
  { id: "care", name: "Take care", line: "Slow down. You earned that too.", kinds: ["care"] },
  { id: "more", name: "More", line: "Books, art and everything else.", kinds: ["books", "art", "other"] },
];
/** What one of each pays. `most` is how many of these there are to do; past that a count would be a promise we can't keep. */
const PATHS = [
  { pays: 150, one: "book report", many: "book reports", href: "/lula/reports", account: true, most: 12 },
  { pays: 100, one: "course finished", many: "courses finished", href: "/lula/courses", most: 4 },
  { pays: 80, one: "real-life project", many: "real-life projects", href: "/lula/projects", most: 6 },
  { pays: 60, one: "great game", many: "great games", href: "/lula/arcade", most: 40 },
];

/** The thing you're saving for, and what gets you there. */
function Saving({ r, have, hasAccount, onOpen }: { r: Reward; have: number; hasAccount: boolean; onOpen: () => void }) {
  const need = Math.max(0, r.points - have);
  const days = Math.ceil(need / DAILY_MAX);
  return (
    <section className="look-save" aria-label="What you're saving for">
      <div className="mx-auto grid max-w-7xl items-center gap-x-12 gap-y-6 px-4 py-8 sm:px-6 sm:py-10 lg:grid-cols-[16rem_1fr]">
        <RewardPicture r={r} className="aspect-square w-40 rounded-xl !p-3 sm:w-64" />
        <div>
          <p className="text-lg font-bold">You&apos;re saving for</p>
          <h2 className="lula-shout mt-1 text-4xl sm:text-5xl">{r.title}</h2>
          <div role="progressbar" aria-label={`Points toward ${r.title}`} aria-valuemin={0} aria-valuemax={r.points} aria-valuenow={Math.min(have, r.points)} className="mt-5 h-5 overflow-hidden bg-[#0b123026]">
            <span className="block h-full bg-[#0b1230]" style={{ width: `${Math.max(2, (100 * Math.min(have, r.points)) / r.points)}%` }} />
          </div>
          <p className="mt-2 flex flex-wrap justify-between gap-x-6 text-lg font-bold tabular-nums">
            <span>{need ? `${fmt(need)} to go` : "You have enough"}</span>
            <span>
              {fmt(Math.min(have, r.points))} of {fmt(r.points)}
            </span>
          </p>
          {need > 0 ? (
            <ul className="mt-5 flex flex-wrap gap-x-7 gap-y-1">
              {PATHS.filter((p) => hasAccount || !p.account).map((p) => {
                const n = Math.ceil(need / p.pays);
                return (
                  <li key={p.href}>
                    <Link href={p.href} className="group flex min-h-11 items-center gap-1.5 text-lg font-semibold underline-offset-4 hover:underline">
                      {n <= p.most ? `${n} ${n === 1 ? p.one : p.many}` : `+${p.pays} each ${p.one}`}
                      <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden />
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : null}
          <div className="mt-2 flex flex-wrap items-center gap-x-6 gap-y-2">
            {!need && (
              <button type="button" onClick={onOpen} className="min-h-14 rounded-xl bg-[#0b1230] px-7 text-lg font-extrabold !text-white">
                Go get it
              </button>
            )}
            <button type="button" onClick={() => setGoal(null)} className="min-h-11 font-bold underline underline-offset-4">
              Save for something else
            </button>
            {days > 1 && <span className="font-medium">Playing and learning on your own pays up to {fmt(DAILY_MAX)} a day.</span>}
          </div>
        </div>
      </div>
    </section>
  );
}

function Panel({ r, canAsk, onAsked, onClose }: { r: Reward; canAsk: boolean; onAsked: () => void; onClose: () => void }) {
  const box = useRef<HTMLDialogElement>(null);
  const a = useReward(r, "teen", onAsked);
  useEffect(() => {
    const el = box.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={box} aria-labelledby="look-title" className="look-panel" onClose={onClose} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="grid md:grid-cols-[1.1fr_1fr]">
        <div className="look-panel-pic">
          <RewardPicture r={r} className="w-full !p-6" />
        </div>
        <div className="flex flex-col p-6 sm:p-9">
          <button type="button" onClick={onClose} aria-label="Close" className="absolute right-3 top-3 grid h-12 w-12 place-items-center rounded-full bg-[#0b1230] !text-white">
            <X className="h-6 w-6" aria-hidden />
          </button>
          <h2 id="look-title" className="lula-shout pr-14 text-4xl sm:text-5xl">
            {r.title}
          </h2>
          <p className="mt-3 text-3xl font-extrabold tabular-nums">{fmt(r.points)} points</p>
          {r.about && <p className="mt-4 text-lg leading-relaxed">{r.about}</p>}
          <p className="mt-3 font-medium text-[#4A5677]">
            {r.left < 6 ? `${r.left} left` : "In stock"}
            {r.sizes.some(Boolean) && `. Sizes ${r.sizes.join(", ")}`}
            {r.from && `. Given by ${r.from}`}
          </p>
          <div className="mt-6 flex flex-1 flex-col text-lg">
            <AskBox a={a} canAsk={canAsk} />
          </div>
          <button type="button" aria-pressed={a.pinned} onClick={a.pin} className="mt-4 flex min-h-12 items-center gap-2 self-start font-bold underline-offset-4 hover:underline">
            <Bookmark className="h-6 w-6" fill={a.pinned ? "currentColor" : "none"} aria-hidden />
            {a.pinned ? "You're saving for this" : "Save up for this"}
          </button>
        </div>
      </div>
    </dialog>
  );
}

function Tile({ r, have, big, saving, onOpen }: { r: Reward; have: number; big: boolean; saving: boolean; onOpen: () => void }) {
  // Fixed when it first shows, so the server and the browser agree on "new".
  const [fresh] = useState(() => Date.now() - Date.parse(r.at) < FRESH_DAYS * 86_400_000);
  const need = r.points - have;
  return (
    <li className={cn("look-tile", big && "is-big")}>
      <button type="button" onClick={onOpen} className="group flex h-full w-full flex-col text-left">
        <span className="look-pic">
          <RewardPicture r={r} />
          {(fresh || saving) && <span className="look-tag">{saving ? "Saving" : "New"}</span>}
        </span>
        <span className="flex items-start justify-between gap-4 pt-3">
          <span className={cn("font-bold leading-snug underline-offset-4 group-hover:underline", big ? "text-2xl" : "text-lg")}>{r.title}</span>
          <span className={cn("shrink-0 font-extrabold tabular-nums text-[var(--gold)]", big ? "text-2xl" : "text-lg")}>{fmt(r.points)}</span>
        </span>
        <span className="text-[var(--soft)]">{need <= 0 ? "You have enough" : `${fmt(need)} to go`}</span>
      </button>
    </li>
  );
}

export function TeenRewards({ rewards, mine, signedIn }: { rewards: Reward[]; mine: Mine; signedIn: boolean }) {
  const router = useRouter();
  const have = usePoints(mine);
  const goal = useGoal();
  const [open, setOpen] = useState<Reward | null>(null);
  const [only, setOnly] = useState(false);
  const saving = rewards.find((r) => r.id === goal?.id);
  // If its points changed since they picked it, the strip on the other pages should know.
  useEffect(() => {
    if (saving && goal && saving.points !== goal.points) setGoal(saving);
  }, [saving, goal]);
  const list = only ? rewards.filter((r) => r.points <= have) : rewards;
  const rooms = ROOMS.map((x) => ({ ...x, list: list.filter((r) => x.kinds.includes(r.kind)).sort((a, b) => b.points - a.points) })).filter((x) => x.list.length);
  const star = rewards.reduce<Reward | null>((a, r) => (!a || r.points > a.points ? r : a), null);
  return (
    <div className="look">
      <section className="look-hero">
        <div className="mx-auto grid max-w-[96rem] items-stretch lg:grid-cols-[1fr_1.05fr]">
          <div className="flex flex-col justify-between gap-10 px-4 py-10 sm:px-8 sm:py-14 lg:pl-12">
            <h1 className="lula-shout text-[clamp(3rem,7.2vw,7rem)]">Learn it. Then go get the shoes.</h1>
            <div className="flex flex-wrap items-end justify-between gap-6">
              {signedIn ? (
                <p>
                  <span className="lula-shout reward-count block text-6xl tabular-nums sm:text-8xl">
                    <Count to={have} />
                  </span>
                  <span className="text-lg font-bold">points to spend</span>
                </p>
              ) : (
                <Link href="/lula/sign-in" className="lula-btn !min-h-14 text-lg">
                  Sign in to see your points
                </Link>
              )}
              <p className="max-w-xs text-lg font-medium leading-relaxed text-[var(--soft)]">Everything here costs points, and points only come from learning and playing. Money doesn&apos;t work.</p>
            </div>
          </div>
          {star && (
            <button type="button" onClick={() => setOpen(star)} className="look-star group" aria-label={`${star.title}, ${fmt(star.points)} points`}>
              <RewardPicture r={star} className="h-full w-full !p-4" />
              <span className="look-star-name">
                {star.title}
                <span className="tabular-nums">{fmt(star.points)}</span>
              </span>
            </button>
          )}
        </div>
      </section>
      {saving && <Saving r={saving} have={have} hasAccount={!!mine} onOpen={() => setOpen(saving)} />}
      {rewards.length > 0 && (
        <nav aria-label="Rewards" className="look-nav">
          <div className="mx-auto flex max-w-[96rem] items-center gap-1 overflow-x-auto px-2 sm:px-6">
            {rooms.map((x) => (
              <a key={x.id} href={`#${x.id}`} className="flex min-h-14 items-center whitespace-nowrap px-3 text-lg font-bold underline-offset-8 hover:underline">
                {x.name}
              </a>
            ))}
            <button type="button" aria-pressed={only} onClick={() => setOnly(!only)} className={cn("ml-auto min-h-11 whitespace-nowrap rounded-xl border-2 border-[var(--gold)] px-4 font-bold", only && "bg-[var(--gold)] text-[#0b1230]")}>
              What I can get now
            </button>
          </div>
        </nav>
      )}
      <div className="mx-auto max-w-[96rem] space-y-20 px-4 py-14 sm:px-8 sm:py-20">
        <Orders mine={mine} />
        {!rewards.length && <p className="max-w-xl text-xl leading-relaxed">Nothing&apos;s in stock today. When somebody donates something, it lands right here. Your points don&apos;t expire, so they&apos;ll be waiting.</p>}
        {only && !list.length && <p className="max-w-xl text-xl leading-relaxed">Not yet. Turn that off, pick something to save for, and we&apos;ll show you how to get there.</p>}
        {rooms.map((x) => (
          <section key={x.id} id={x.id} className="scroll-mt-36" aria-labelledby={`${x.id}-t`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-8 gap-y-1">
              <h2 id={`${x.id}-t`} className="lula-shout text-5xl sm:text-7xl">
                {x.name}
              </h2>
              <p className="text-lg text-[var(--soft)]">{x.line}</p>
            </div>
            <ul className="look-grid mt-7" data-n={Math.min(x.list.length, 5)}>
              {x.list.map((r, i) => (
                <Tile key={r.id} r={r} have={have} big={i === 0 && x.list.length > 2} saving={saving?.id === r.id} onOpen={() => setOpen(r)} />
              ))}
            </ul>
          </section>
        ))}

        <section className="paper-room overflow-hidden rounded-2xl p-6 sm:p-9">
          <div className="grid items-end gap-8 lg:grid-cols-[1fr_1.3fr]">
            <div className="lg:self-center">
              <h2 className="lula-shout text-4xl sm:text-5xl">Yours today</h2>
              <p className="mt-4 max-w-md text-lg font-medium leading-relaxed">Your points work inside LULA too. Suit up your player, or add a lighthouse to your planet.</p>
              <p className="mt-6 flex flex-wrap gap-3">
                <Link href="/lula/me" className="lula-btn">See the suits</Link>
                <Link href="/lula/base" className="lula-btn lula-btn-quiet">Shop for my planet</Link>
              </p>
            </div>
            <ul className="-mb-6 grid grid-cols-4 items-end sm:-mb-9">
              {SUITS.map((s) => (
                <li key={s.id} className="text-center">
                  <p className="mb-3 font-bold">
                    {s.name}
                    <span className="block font-medium">{s.price}</span>
                  </p>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/images/lula/players/${s.id}.webp`} alt="" width={s.w} height={s.h} className="mx-auto h-44 w-auto max-w-none object-cover object-top sm:h-72" style={{ aspectRatio: `${s.w} / ${Math.round(s.h * 0.8)}` }} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[1.3fr_1fr]">
          <section>
            <h2 className="lula-shout text-3xl sm:text-4xl">Ways to earn</h2>
            <ul className="mt-5">
              {WAYS.map((w) => (
                <li key={w.what}>
                  <Link href={w.href} className="group flex min-h-14 items-baseline justify-between gap-4 border-t border-[var(--line)] py-3.5 text-lg">
                    <span className="font-bold underline-offset-4 group-hover:underline">{w.what}</span>
                    <span className="text-right text-[var(--soft)]">{w.points}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-4 text-[var(--soft)]">Points never expire, and nobody can buy them.</p>
          </section>
          <section>
            <h2 className="lula-shout text-3xl sm:text-4xl">Your grown-up says yes first</h2>
            <p className="mt-5 text-lg leading-relaxed">
              {mine?.canAsk
                ? "When you pick something, your parent or guardian gets an email. If they say yes, we ship it, hand it over at an event, or email it to them if it's a ticket or a code."
                : mine
                  ? "To get something, your parent or guardian needs an account that we've talked with. Your points are saved until then."
                  : "You're playing without an account. To get something, a parent or guardian sets one up with you, and your points come along."}
            </p>
            {!mine?.canAsk && (
              <Link href="/lula/family" className="lula-btn mt-5">
                Show a grown-up
              </Link>
            )}
          </section>
        </div>
        <Credits mine={mine} />
        <p className="border-t border-[var(--line)] pt-6 text-[var(--soft)]">
          Grown-ups: does your company make something teens would love?{" "}
          <Link href="/get-involved/give-products" className="font-bold underline underline-offset-4">
            Give some to LULA
          </Link>
        </p>
      </div>
      {open && <Panel key={open.id} r={open} canAsk={!!mine?.canAsk} onAsked={() => router.refresh()} onClose={() => setOpen(null)} />}
    </div>
  );
}
