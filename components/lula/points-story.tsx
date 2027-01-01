"use client";

// Where a kid's points and level came from, in plain words, with the numbers.

import { useEffect, useRef } from "react";
import { laDate } from "@/lib/lula/day";
import { totalPoints } from "@/lib/lula/buckets";
import { levelPoints, levelStart, standing } from "@/lib/lula/level";
import type { LulaSave } from "@/lib/lula/save";
import { balance, DAILY_MAX, START_POINTS, today } from "@/lib/lula/wallet";
import { HowLevels, useDay } from "./levels";
import { SayButton } from "./little/say-button";

const fmt = (n: number) => n.toLocaleString("en-US");
const SHOW = 8;

export function PointsStory({ save, little }: { save: LulaSave; little: boolean }) {
  // The page above it is still loading when the link opens, so the browser gives up on it too early.
  const box = useRef<HTMLElement>(null);
  useEffect(() => {
    if (window.location.hash === "#points") box.current?.scrollIntoView();
  }, []);
  const all = totalPoints(save.points), at = standing(save, useDay() || "2027-01-01"), { level, into, need } = at;
  const have = balance(save), learned = Math.max(0, save.earned - START_POINTS);
  const wallet: [string, number][] = [
    ["A gift to get you started", Math.min(save.earned, START_POINTS)],
    ["Learning and playing", learned],
    ["Tutoring, classes and book reports", save.credits],
    ["Spent", -save.spent],
    ["Saved for a prize you asked for", -save.held],
  ];
  // The list keeps the latest things. Anything older is added up in one line.
  const paid = save.history.filter((a) => (a.paid ?? a.points) > 0);
  const latest = [...paid].sort((a, b) => b.at - a.at).slice(0, SHOW);
  const older = learned - latest.reduce((n, a) => n + (a.paid ?? a.points), 0);
  const levels = `You are level ${level}. ${fmt(need - into)} more points to level ${level + 1}.`;
  return (
    <section ref={box} id="points" tabIndex={-1} className="scroll-mt-24 rounded-2xl bg-[var(--panel)] p-5 outline-none sm:p-7">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-2xl font-extrabold">Where your points came from</h2>
        {little && <SayButton text={`You have ${have} points to spend. ${START_POINTS} were a gift to get you started. ${learned} came from learning and playing. ${levels}`} label="Read this to me" />}
      </div>
      <div className="mt-4 grid gap-x-10 gap-y-7 lg:grid-cols-2">
        <div>
          <dl className="text-lg">
            {wallet.filter(([, n]) => n).map(([what, n]) => (
              <div key={what} className="flex justify-between gap-4 border-b border-[var(--line)] py-2.5">
                <dt>{what}</dt>
                <dd className="font-bold tabular-nums">{n < 0 ? `−${fmt(-n)}` : fmt(n)}</dd>
              </div>
            ))}
            <div className="flex justify-between gap-4 py-2.5 text-xl font-extrabold">
              <dt>Points to spend</dt>
              <dd className="tabular-nums">{fmt(have)}</dd>
            </div>
          </dl>
          {save.day === today() && save.dayEarned >= DAILY_MAX && <p className="mt-3 text-lg">That&apos;s all the points you can earn on your own today. Your planet still grows, and points start over tomorrow.</p>}
          <p className="mt-3 text-lg">{levels} Level {level} starts at {fmt(levelStart(level))}, and you&apos;ve earned {fmt(levelPoints(save))} since your gift.</p>
        </div>
        <div>
          <h3 className="text-xl font-extrabold">What you did</h3>
          {all === 0 ? (
            <p className="mt-2 text-lg">Nothing yet. Finish a game, a book or a lesson and it shows up here.</p>
          ) : (
            <ul className="mt-1 divide-y divide-[var(--line)]">
              {latest.map((a) => (
                <li key={a.id} className="flex justify-between gap-4 py-2.5">
                  <span>
                    <span className="font-semibold">{a.title}</span> <span className="whitespace-nowrap text-[var(--soft)]">{laDate(a.at)}</span>
                  </span>
                  <span className="font-bold tabular-nums">+{fmt(a.paid ?? a.points)}</span>
                </li>
              ))}
              {older > 0 && (
                <li className="flex justify-between gap-4 py-2.5">
                  <span>{latest.length ? "Everything before that" : "Games and activities you finished earlier"}</span>
                  <span className="font-bold tabular-nums">+{fmt(older)}</span>
                </li>
              )}
            </ul>
          )}
        </div>
      </div>
      <div className="mt-8"><HowLevels at={at} little={little} /></div>
    </section>
  );
}
