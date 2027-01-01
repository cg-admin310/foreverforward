"use client";

// Today's three stars, the week, the level and what comes next. The home pages,
// the kid's own page and the bar that says what they just earned.

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { Star } from "lucide-react";
import { laDay } from "@/lib/lula/day";
import { GIFTS, levelStart, PAID_TIMES, STAR_BONUS, STARS, standing, type Standing } from "@/lib/lula/level";
import { closeNotice, useLula, useNotice, useSaveStatus } from "@/lib/lula/progress";
import { cn } from "@/lib/utils";
import { SayButton } from "./little/say-button";

const fmt = (n: number) => n.toLocaleString("en-US");
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const never = () => () => {};
/** The day, once the page is on a device. Empty while the server draws it. */
export const useDay = () => useSyncExternalStore(never, () => laDay(Date.now()), () => "");

export function Stars({ n, className }: { n: number; className?: string }) {
  return (
    <span role="img" aria-label={`${n} of ${STARS} stars today`} className={cn("flex gap-1.5", className)}>
      {Array.from({ length: STARS }, (_, i) => <Star key={i} className={cn("h-9 w-9", i < n ? "fill-[#ffb92e] text-[#ffb92e]" : "opacity-45")} strokeWidth={2.2} aria-hidden />)}
    </span>
  );
}
export function Week({ week, now }: { week: boolean[]; now: number }) {
  const days = week.filter(Boolean).length;
  return (
    <ol role="img" aria-label={`Learned on ${days} ${days === 1 ? "day" : "days"} this week${days ? `: ${DAYS.filter((_, i) => week[i]).join(", ")}` : ""}`} className="flex gap-1.5">
      {DAYS.map((d, i) => (
        <li key={d} aria-hidden className={cn("flex h-9 w-9 items-center justify-center rounded-full text-sm font-extrabold", week[i] ? "bg-[#ffb92e] text-[#101d38]" : "border-2 border-current opacity-60", i === now && "outline-2 outline-offset-2 outline-current")}>
          {d[0]}
        </li>
      ))}
    </ol>
  );
}
export const starLine = (n: number) => (n >= STARS ? "All three stars! Come back tomorrow for three more." : n ? `${STARS - n} more ${STARS - n === 1 ? "star" : "stars"} today. Try something different.` : "Finish a book, a game or a lesson to light your first star.");
export const giftLine = (at: Standing) => (at.gift ? `${at.gift.name} at level ${at.gift.level}` : "Every gift is on your planet");

/** On the home pages. */
export function Today({ little }: { little: boolean }) {
  const save = useLula(), day = useDay(), signedIn = useSaveStatus() !== "guest";
  const at = standing(save, day || "2027-01-01");
  const stars = day ? at.stars : 0;
  return (
    <section aria-label="Today" className={cn("grid gap-x-10 gap-y-5 rounded-[2rem] p-5 sm:p-7 md:grid-cols-[1.1fr_1fr]", little ? "bg-[#22316a] text-[#fff]" : "bg-[var(--panel)]")}>
      <div>
        <div className="flex items-center gap-4">
          <h2 className={cn("text-3xl sm:text-4xl", !little && "lula-shout")}>Today</h2>
          <Stars n={stars} />
          {little && <SayButton text={`${starLine(stars)} You are level ${at.level}. Your next gift is ${giftLine(at)}.`} label="Read this to me" />}
        </div>
        <p className="mt-2 text-lg font-semibold" aria-live="polite">{starLine(stars)}</p>
        <div className="mt-4">{day ? <Week week={at.week} now={at.now} /> : <div className="h-9" />}</div>
      </div>
      <div>
        <p className="text-2xl font-extrabold">Level {at.level}: {at.stage}</p>
        <div className="mt-2 h-4 overflow-hidden rounded-full bg-black/35" aria-hidden>
          <span className="block h-full bg-[#ffb92e] transition-[width] duration-700" style={{ width: `${(100 * at.into) / at.need}%` }} />
        </div>
        <p className="mt-2 text-lg">{fmt(at.need - at.into)} points to level {at.level + 1}</p>
        <p className="text-lg">{at.gift && "Next gift: "}<strong>{giftLine(at)}</strong></p>
        {signedIn && <Link href="/lula/me#points" className="mt-1 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">How levels work</Link>}
      </div>
    </section>
  );
}

/** On their own page, under where the points came from. */
export function HowLevels({ at, little }: { at: Standing; little: boolean }) {
  const rules = [
    "Every point you earn fills your level. Spending points never takes it away.",
    `Finish ${STARS} different things in a day to get ${STARS} stars and ${STAR_BONUS} extra points.`,
    `The same thing pays ${PAID_TIMES} times a day. Then pick something new.`,
    "Miss a day? You keep everything.",
  ];
  return (
    <div>
      <div className="flex items-start justify-between gap-4">
        <h3 className="text-xl font-extrabold">How levels work</h3>
        {little && <SayButton text={rules.join(" ")} label="Read this to me" />}
      </div>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-lg">{rules.map((r) => <li key={r}>{r}</li>)}</ul>
      <h3 className="mt-6 text-xl font-extrabold">Free gifts for your planet</h3>
      <ul className="mt-1 grid gap-x-10 sm:grid-cols-2">
        {GIFTS.map((g) => (
          <li key={g.level} className="flex justify-between gap-4 border-b border-[var(--line)] py-2.5">
            <span className={cn(at.level >= g.level && "font-bold")}>{g.name}</span>
            <span className="text-right">{at.level >= g.level ? "On your planet" : `Level ${g.level}, ${fmt(levelStart(g.level))} points`}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Says what they just earned, and why it didn't all count when it didn't. */
export function EarnedBar() {
  const n = useNotice();
  useEffect(() => {
    if (!n) return;
    const t = setTimeout(closeNotice, n.level ? 9000 : 6000);
    return () => clearTimeout(t);
  }, [n]);
  const head = n && (n.level ? `Level ${n.level}!` : n.bonus ? "All three stars!" : n.stars ? `Star ${n.stars} of ${STARS}!` : n.paid ? `+${n.paid} points` : "Nice work!");
  const rest = n && [
    n.paid > 0 && head !== `+${n.paid} points` && `+${n.paid} points${n.bonus ? `, with ${STAR_BONUS} extra for all three stars` : ""}.`,
    n.gifts.length > 0 && `${n.gifts.join(" and ")} just moved onto your planet.`,
    n.why === "full" && "That's all the points for today. Your planet still grows.",
    n.why === "again" && "You've done this one a lot today. Try something new for more points.",
  ].filter(Boolean).join(" ");
  return (
    <div role="status" className="pointer-events-none fixed inset-x-3 top-20 z-50 flex justify-center">
      {n && (
        <button key={n.id} type="button" onClick={closeNotice} className="lula-pop pointer-events-auto max-w-md rounded-2xl bg-[#ffb92e] px-5 py-3 text-left text-[#101d38] shadow-[0_6px_0_#0005]">
          <strong className="block text-xl">{head}</strong>
          {rest && <span className="block text-lg leading-snug">{rest}</span>}
          <span className="sr-only">Close</span>
        </button>
      )}
    </div>
  );
}
