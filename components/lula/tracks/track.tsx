"use client";

// One track: today's lesson, and the trail of days behind and ahead.

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Check, Flag } from "lucide-react";
import { SayButton } from "@/components/lula/little/say-button";
import { useWay } from "@/lib/lula/little/listen";
import { beginTrack, changeTrack, syncNow, useLula } from "@/lib/lula/progress";
import { bigCheck, dayPlan, extra, findStart, weekName, type Lesson } from "@/lib/lula/tracks/plan";
import { LENGTHS, phaseOf, STAGE, trackName, WEEK, weekOf, type Length, type Score, type Track, type TrackId } from "@/lib/lula/tracks/track";
import { today } from "@/lib/lula/wallet";
import { cn } from "@/lib/utils";
import { Day, isCheckDay, type Result } from "./day";
import { btn } from "./steps";

const never = () => () => {};
/** False while the server draws the page, so a day never flashes the wrong lesson. */
export const useHere = () => useSyncExternalStore(never, () => true, () => false);
export const of = ([r, n]: Score) => `${r} of ${n}`;
export const LONG: Record<Length, string> = { 30: "About 6 school weeks", 60: "About 12 school weeks", 90: "About 18 school weeks", 180: "A whole school year" };

export function Lengths({ onPick }: { onPick: (n: Length) => void }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {LENGTHS.map((n) => (
        <button key={n} type="button" className="trk-pick !text-center" onClick={() => onPick(n)}>
          <span className="block text-4xl font-extrabold">{n}</span> days
          <span className="mt-1 block text-sm font-semibold">{LONG[n]}</span>
        </button>
      ))}
    </div>
  );
}

function Trail({ id, t, now }: { id: TrackId; t: Track; /** They can do a day right now. */ now: boolean }) {
  const done = t.days.length, stages = t.len / STAGE;
  const [stage, setStage] = useState(Math.min(stages - 1, Math.floor(done / STAGE)));
  return (
    <section aria-labelledby="trail" className="mt-12">
      <h2 id="trail" className="text-3xl font-bold sm:text-4xl">Your trail</h2>
      {stages > 1 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {Array.from({ length: stages }, (_, i) => (
            <button key={i} type="button" aria-pressed={i === stage} className="trk-key !min-h-12 px-4 !text-base aria-pressed:!bg-[var(--now)] aria-pressed:!text-[var(--now-ink)]" onClick={() => setStage(i)}>Days {i * STAGE + 1} to {(i + 1) * STAGE}</button>
          ))}
        </div>
      )}
      <ol className="mx-auto mt-7 max-w-2xl px-3">
        {Array.from({ length: STAGE / WEEK }, (_, w) => {
          const first = stage * STAGE + w * WEEK, week = weekOf(t, first), score = t.weeks[week];
          return (
            <li key={first} className="trk-week" data-back={w % 2 === 1}>
              <p className="text-xl font-bold first-letter:uppercase">
                {weekName(id, week)}
                {score && <span className="ml-3 font-semibold text-[var(--soft)]">{of(score)} on the check</span>}
              </p>
              <ol className="trk-stones">
                {Array.from({ length: WEEK }, (_, d) => {
                  const n = first + d, s = n < done ? "done" : n === done && now ? "now" : "next", flag = isCheckDay(n);
                  return (
                    <li key={n} className="trk-stone" data-s={s} data-check={flag} aria-current={s === "now" ? "step" : undefined}>
                      <span><span className="sr-only">Day {n + 1}{flag ? ", a check" : ""}{s === "done" ? ", done" : ""}</span><span aria-hidden>{s === "done" ? <Check className="h-7 w-7" strokeWidth={4} /> : flag ? <Flag className="h-6 w-6" /> : n + 1}</span></span>
                    </li>
                  );
                })}
              </ol>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

const cheer = (r: Result) => (r.of && r.right / r.of >= 0.8 ? "You've got this one." : "You did the work. What you missed comes back another day.");
export function TrackPage({ id, little, mayListen, back }: { id: TrackId; little: boolean; /** Their grown-up said yes to the kind that uses the browser's maker. */ mayListen: boolean; back: string }) {
  const save = useLula();
  const here = useHere();
  const way = useWay();
  const ears = way && (way !== "service" || mayListen) ? way : null;
  const t = save.tracks[id];
  // Held still while they work, so saving in the middle doesn't change the questions.
  const [going, setGoing] = useState<{ t: Track; lesson: Lesson; practice?: number } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [sure, setSure] = useState(false);
  const name = trackName(id);
  if (!here) return <div className="min-h-[70svh]" />;
  if (going)
    return <Day key={going.lesson.name + going.lesson.about} id={id} {...going} little={little} way={ears} onLeave={() => setGoing(null)} onDone={(r) => { setResult(r.kind === "find" ? null : r); setGoing(null); window.scrollTo(0, 0); }} />;

  const phase = t ? phaseOf(t, today()) : null;
  const open = (lesson: Lesson, practice?: number) => { setResult(null); setGoing({ t: t!, lesson, practice }); };
  const start = (n: Length) => { setResult(null); beginTrack(id, n); };
  const day = t?.days.length ?? 0;
  const finished = t ? Math.floor(day / WEEK) : 0;
  const say =
    little && (!t || phase === "off" || phase === "done") ? (phase === "done" ? "Your grown-up can pick what's next." : "Your grown-up picks your lessons. Ask them for this one.")
      : !t || phase === "off" || phase === "done" ? "How long do you want to go? It's one short lesson a day. Miss a day? It waits for you."
      : phase === "find" ? "First, a quick look to find the right place to start."
        : phase === "before" ? "You're in the right place. Ten questions, then day 1."
          : phase === "day" ? (isCheckDay(day) ? "Today is a check. No hints, just what you know." : `Today: ${weekName(id, weekOf(t, day))}.`)
            : phase === "after" ? "You did every day! One last check to see how much you grew."
              : "That's it for today. The next day opens tomorrow.";
  const go = !t ? null : phase === "find" ? { text: "Find my start", to: () => open(findStart(id, t)) } : phase === "before" ? { text: "Take the first check", to: () => open(bigCheck(id, t, "before")) } : phase === "day" ? { text: `Start day ${day + 1}`, to: () => open(dayPlan(id, t, day)) } : phase === "after" ? { text: "Take the last check", to: () => open(bigCheck(id, t, "after")) } : null;
  const last = phase === "done" ? t : null;
  return (
    <div className="trk">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <Link href={back} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">{little ? "My lessons" : "All tracks"}</Link>
        <div className="mt-2 flex items-start gap-4">
          <h1 className={cn("flex-1 text-4xl sm:text-6xl", !little && "lula-shout")}>{name}</h1>
          {little && <SayButton text={`${name}. ${say}`} label="Read this to me" />}
        </div>
        {result && (
          <div className="trk-card mt-6 p-5 sm:p-7" role="status">
            <h2 className="text-3xl font-bold">{result.kind === "before" ? "First check done" : result.kind === "after" ? "You finished your track!" : result.of && result.right / result.of < 0.5 ? "You finished the day" : "Nice work!"}</h2>
            <p className="mt-2 text-xl">{result.right} of {result.of} right{result.kind === "day" ? " on the first try" : ""}. {result.kind === "before" ? "Now we know where you're starting." : result.kind === "after" ? "" : cheer(result)}</p>
            {result.kind === "check" && result.missed.length > 0 && <p className="mt-2 text-lg">To practice: {result.missed.join(", ")}</p>}
          </div>
        )}
        {last?.before && last.after && (
          <p className="mt-5 text-2xl font-bold">First check: {of(last.before)}. Last check: {of(last.after)}.{last.after[0] > last.before[0] ? " Look how far you came." : ""}</p>
        )}
        <div className="trk-card mt-6 p-5 sm:p-7">
          {t && day > 0 && <p className="text-lg font-bold text-[var(--soft)]">{day} of {t.len} days done</p>}
          <p className="mt-1 text-2xl font-bold leading-snug first-letter:uppercase">{phase === "done" && !little ? "Ready for the next one? " : ""}{say}</p>
          <div className="mt-5">{go ? <button type="button" className={btn(little)} onClick={go.to}>{go.text}</button> : phase !== "rest" && !little && <Lengths onPick={start} />}</div>
          {phase === "rest" && finished === 0 && <p className="text-lg">Your first stones are on the trail.</p>}
        </div>
        {t && finished > 0 && phase !== "off" && (
          <section className="mt-10" aria-labelledby="more">
            <h2 id="more" className="text-2xl font-bold">Want more? Practice one you&apos;ve done</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {Array.from({ length: finished }, (_, w) => weekOf(t, w * WEEK)).slice(-6).map((w) => (
                <button key={w} type="button" className="trk-key !min-h-12 px-4 !text-lg first-letter:uppercase" onClick={() => open(extra(id, t, w, Date.now()), w)}>{weekName(id, w)}</button>
              ))}
            </div>
          </section>
        )}
        {t && t.from >= 0 && phase !== "off" && <Trail key={t.at} id={id} t={t} now={phase === "day"} />}
        {t && !little && phase !== "off" && phase !== "done" && (
          <p className="mt-10">
            {sure ? (
              <span className="flex flex-wrap items-center gap-3 text-lg">Stop this track? You keep what you did.
                <button type="button" className={btn(little, true)} onClick={() => { changeTrack(id, (x) => ({ ...x, off: Date.now() })); void syncNow(); setSure(false); }}>Yes, stop it</button>
                <button type="button" className={btn(little, true)} onClick={() => setSure(false)}>Keep going</button>
              </span>
            ) : <button type="button" className="min-h-11 font-semibold text-[var(--soft)] underline underline-offset-4" onClick={() => setSure(true)}>Stop this track</button>}
          </p>
        )}
      </div>
    </div>
  );
}
