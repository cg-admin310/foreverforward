"use client";

// Rewards for Littles: a prize wall in three shelves, from quick to big, with
// every prize read out loud. Teens have their own page and their own prizes.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { cn } from "@/lib/utils";
import { SayButton } from "@/components/lula/little/say-button";
import { setGoal, useGoal } from "@/lib/lula/goal";
import { COOL } from "@/lib/lula/little/full-sync";
import { say } from "@/lib/lula/little/say";
import { canAskFor, type CanAsk, type Reward } from "@/lib/lula/rewards";
import { sfx } from "@/lib/lula/sound";
import { Count, Credits, fmt, Orders, usePoints, type Mine } from "./parts";
import { AskBox, RewardPicture, useReward } from "./shelf";

const SHELVES = [
  { name: "Quick to get", line: "A few good days gets you one.", color: "#2fae9e", upTo: 1200 },
  { name: "Save up a little", line: "Keep learning. You'll get there.", color: "#e8703a", upTo: 2100 },
  { name: "The big ones", line: "These take a while. That's what makes them great.", color: "#7a3fd0", upTo: Infinity },
];
const EARN = [
  { what: "Finish a lesson", pays: 20, href: "/lula/little/activities#learn", go: "Pick a lesson", color: "#8fd8f2" },
  { what: `Win at ${COOL.name}`, pays: COOL.points, href: COOL.href, go: "Play", color: "#a7dc8a" },
  { what: "Turn in a book report", pays: 150, href: "/lula/reports", go: "Tell us about a book", color: "#ffc94f" },
];
const STEPS = 10;

/** Ten stepping stones to the thing they picked. */
function Path({ r, have }: { r: Reward; have: number }) {
  const need = Math.max(0, r.points - have);
  const at = Math.min(STEPS, Math.floor((have / r.points) * STEPS));
  const lessons = Math.ceil(need / 20);
  const text = need ? `You're saving for ${r.title}. ${fmt(need)} more points to go. That's like ${lessons} ${lessons === 1 ? "lesson" : "lessons"}.` : `You have enough for ${r.title}! Find it on the shelf and ask your grown-up.`;
  return (
    <div className="prize-path">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-4">
          <h2 className="flex-1 text-3xl sm:text-4xl">{need ? `Saving for: ${r.title}` : `You did it! ${r.title}`}</h2>
          <SayButton text={text} label="Read this to me" />
        </div>
        <ol className="prize-stones" role="img" aria-label={`${at} of ${STEPS} steps there`}>
          {Array.from({ length: STEPS }, (_, i) => (
            <li key={i} data-on={i < at} data-me={i === Math.min(at, STEPS - 1)} style={{ "--i": i } as React.CSSProperties}>
              {i + 1}
            </li>
          ))}
        </ol>
        <p className="mt-4 text-xl font-bold">{need ? `${fmt(need)} more points to go` : "You have enough points!"}</p>
        <button type="button" className="min-h-11 text-lg font-bold underline underline-offset-4" onClick={() => setGoal(null, "little")}>
          Pick something else
        </button>
      </div>
      <RewardPicture r={r} className="mx-auto aspect-square w-52 rounded-[2rem] bg-white !p-3 sm:w-72" />
    </div>
  );
}

function Prize({ r, canAsk, onAsked }: { r: Reward; canAsk: CanAsk | "got"; onAsked: () => void }) {
  const a = useReward(r, "little", onAsked);
  return (
    <li id={`prize-${r.id}`} className="prize" data-ready={a.need <= 0 || undefined}>
      <div className="relative">
        <RewardPicture r={r} className="aspect-[4/3] w-full rounded-[1.6rem] bg-white" />
        <span className="absolute right-2 top-2">
          <SayButton text={`${r.title}. ${r.about} It costs ${r.points} points. ${a.need > 0 ? `You need ${a.need} more.` : "You have enough!"}`} label={`Read about ${r.title}`} />
        </span>
      </div>
      <h3 className="mt-3 text-2xl">{r.title}</h3>
      <p className="mt-1 text-lg leading-snug">{r.about}</p>
      <p className="prize-cost">{fmt(r.points)} points</p>
      <div className="mt-auto flex flex-col text-lg">
        <AskBox a={a} canAsk={canAsk} />
      </div>
      {a.need > 0 && canAsk !== "got" && (
        <button
          type="button"
          aria-pressed={a.pinned}
          className={cn("little-btn little-btn-plain mt-4 w-full", a.pinned && "!bg-[#ffc94f]")}
          onClick={() => {
            a.pin();
            sfx.tick();
            if (a.pinned) return;
            say(`OK! You're saving for ${r.title}.`);
            document.getElementById("saving")?.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
          }}
        >
          {a.pinned ? "I'm saving for this" : "I want this one!"}
        </button>
      )}
    </li>
  );
}

export function LittleRewards({ rewards, mine, signedIn, open }: { /** Real-life prizes are open on LULA. */ open: boolean; rewards: Reward[]; mine: Mine; signedIn: boolean }) {
  const router = useRouter();
  const have = usePoints(mine);
  const goal = useGoal("little");
  const saving = rewards.find((r) => r.id === goal?.id);
  useEffect(() => {
    if (saving && goal && saving.points !== goal.points) setGoal(saving, "little");
  }, [saving, goal]);
  const shelves = SHELVES.map((s, i) => ({ ...s, list: rewards.filter((r) => r.points <= s.upTo && r.points > (SHELVES[i - 1]?.upTo ?? 0)) })).filter((s) => s.list.length);
  return (
    <div className="prize-room">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-wrap items-center justify-between gap-x-10 gap-y-6">
          <div className="max-w-2xl">
            <h1 className="text-5xl sm:text-7xl">The prize wall</h1>
            <p className="mt-3 flex items-center gap-4 text-xl leading-snug sm:text-2xl">
              Learn and play to get points. Then trade them for real prizes!
              <SayButton text="This is the prize wall. Learn and play to get points. Then trade them for real prizes!" label="Read this to me" />
            </p>
          </div>
          {signedIn ? (
            <p className="prize-have">
              <span className="text-6xl sm:text-7xl">
                <Count to={have} />
              </span>
              my points
              <Link href="/lula/me#points" className="flex min-h-11 items-center text-lg font-bold underline underline-offset-4">
                Where did I get them?
              </Link>
            </p>
          ) : (
            <Link href="/lula/sign-in" className="little-btn little-btn-gold">
              Sign in to see my points
            </Link>
          )}
        </div>
        <div id="saving" className="mt-8 scroll-mt-24">
          {saving ? <Path r={saving} have={have} /> : rewards.length > 0 && <p className="prize-path text-2xl font-bold">Look around. When you see one you love, tap &quot;I want this one!&quot;</p>}
        </div>
        <div className="mt-12">
          <Orders mine={mine} title="Prizes I asked for" />
        </div>
        {!rewards.length && <p className="little-card p-6 text-xl">The shelves are empty today. New prizes land here when somebody gives them. Your points will wait for you.</p>}
        {shelves.map((s) => (
          <section key={s.name} className="mt-12" style={{ "--c": s.color } as React.CSSProperties} aria-labelledby={s.color.slice(1)}>
            <div className="prize-sign">
              <h2 id={s.color.slice(1)} className="text-3xl sm:text-4xl">
                {s.name}
              </h2>
              <p className="text-lg">{s.line}</p>
            </div>
            <ul className="prize-shelf">
              {s.list.map((r) => (
                <Prize key={r.id} r={r} canAsk={canAskFor(r, mine, open)} onAsked={() => router.refresh()} />
              ))}
            </ul>
          </section>
        ))}
        <section className="mt-16">
          <h2 className="text-4xl sm:text-5xl">How to get more points</h2>
          <ul className="mt-6 grid gap-5 md:grid-cols-3">
            {EARN.map((e) => (
              <li key={e.what}>
                <Link href={e.href} className="prize-way" style={{ background: e.color }}>
                  <strong className="text-5xl">+{e.pays}</strong>
                  <span className="mt-1 text-2xl font-bold">{e.what}</span>
                  <span className="little-btn little-btn-plain mt-5">{e.go}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section className="little-card mt-14 flex flex-wrap items-center gap-x-10 gap-y-4 p-6 sm:p-8">
          <div className="flex-1 basis-80">
            <h2 className="text-3xl">Grown-ups say yes first</h2>
            <p className="mt-2 text-lg leading-relaxed">
              {mine?.canAsk === "yes"
                ? "When your child picks a prize, you get an email. If you say yes, we ship it, hand it over at an event, or email you the ticket or code."
                : !open
                ? "Asking for prizes is closed for everyone right now. Your child can still learn, play and save up, and points don't expire."
                : "Prizes are free, and points can't be bought. A parent or guardian sets up an account and talks with us, and then a child can ask for one."}
            </p>
          </div>
          {open && mine?.canAsk !== "yes" && (
            <Link href="/lula/family" className="little-btn little-btn-gold">
              Show my grown-up
            </Link>
          )}
        </section>
        <div className="mt-12">
          <Credits mine={mine} />
        </div>
      </div>
    </div>
  );
}
