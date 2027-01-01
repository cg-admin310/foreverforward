"use client";

// Teens see every track and pick their own. Little kids see only the ones
// their grown-up picked.

import Link from "next/link";
import { BookOpen, Calculator, SpellCheck } from "lucide-react";
import { SayButton } from "@/components/lula/little/say-button";
import { useLula } from "@/lib/lula/progress";
import { weekName } from "@/lib/lula/tracks/plan";
import { AREAS, LEVELS, live, phaseOf, weekOf, type Area, type Level, type TrackId } from "@/lib/lula/tracks/track";
import { today } from "@/lib/lula/wallet";
import { cn } from "@/lib/utils";
import { useHere } from "./track";

const ICON = { reading: BookOpen, spelling: SpellCheck, math: Calculator };
const COLOR: Record<Area, [light: string, dark: string]> = { reading: ["#ffb3d1", "#ff8fbf"], spelling: ["#ffd98a", "#ffc93c"], math: ["#a9dce8", "#6fd3ec"] };
const LINE: Record<Area, [little: string, teen: string]> = {
  reading: ["Learn a sound. Read words and a story.", "Break big words apart. Read something worth talking about."],
  spelling: ["Hear it, build it, or spell it out loud.", "The words everybody gets wrong, and how to get them right."],
  math: ["See it, solve it, beat your best.", "The skills algebra stands on, and then algebra."],
};

const NONE = "No lessons to do right now. Your grown-up can pick one for you.";

export function Hub({ little, levels }: { little: boolean; levels: Level[] }) {
  const save = useLula();
  const here = useHere();
  const base = little ? "/lula/little/tracks" : "/lula/tracks";
  const line = little ? "Your grown-up picked these for you. Do one short lesson a day." : "One short lesson a day. What you miss comes back until you've got it.";
  const list = (l: Level) => AREAS.filter((a) => !little || (here && live(save.tracks[`${a.id}-${l}`])));
  const shown = little ? levels.filter((l) => list(l).length) : levels;
  const title = little ? "My lessons" : "Tracks";
  const waiting = here ? levels.flatMap((l) => AREAS.map((a): TrackId => `${a.id}-${l}`)).filter((id) => { const t = save.tracks[id]; return t && !["rest", "done", "off"].includes(phaseOf(t, today())); }) : [];
  return (
    <div className="trk mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-14">
      <h1 className={cn("text-5xl sm:text-7xl", !little && "lula-shout")}>{title}</h1>
      <p className={cn("mt-3 flex max-w-2xl items-center gap-4 text-xl sm:text-2xl", little && !shown.length && "hidden")}>
        <span>{line}</span>
        {little && shown.length > 0 && <SayButton text={`${title}. ${line}`} label="Read this to me" />}
      </p>
      {waiting.length > 0 && <p className="mt-4 text-xl font-bold">{waiting.length === 1 ? "One is" : `${waiting.length} are`} ready for you today.</p>}
      {little && here && shown.length === 0 && (
        <div className="trk-card mt-8 max-w-2xl p-6 sm:p-8">
          <p className="flex items-center gap-4 text-2xl font-bold"><span className="flex-1">{NONE}</span><SayButton text={NONE} label="Read this to me" /></p>
          <Link href="/lula/little/library" className="little-btn mt-5">Read a story</Link>
        </div>
      )}
      {!little && levels.length === 0 && <p className="trk-card mt-8 max-w-2xl p-6 text-xl">Tracks are for 1st, 2nd and 9th grade right now. <Link href="/lula/courses" className="font-bold underline underline-offset-4">Try a course</Link> instead.</p>}
      {shown.map((l) => (
        <section key={l} className="mt-10" aria-labelledby={`g${l}`}>
          {shown.length > 1 && <h2 id={`g${l}`} className="mb-4 text-3xl font-bold sm:text-4xl">{LEVELS.find((x) => x.id === l)!.name}</h2>}
          <ul className="grid gap-5 md:grid-cols-3">
            {list(l).map((a) => {
              const id: TrackId = `${a.id}-${l}`, t = here ? save.tracks[id] : undefined, Icon = ICON[a.id];
              const phase = t && phaseOf(t, today()), going = t && phase !== "off" && phase !== "done";
              return (
                <li key={id}>
                  <Link href={`${base}/${id}`} className={cn("trk-card flex h-full flex-col overflow-hidden", little && "little-lift")}>
                    <span className="flex items-center gap-4 p-5 text-[#101d38]" style={{ background: COLOR[a.id][little ? 0 : 1] }}>
                      <Icon className="h-11 w-11" strokeWidth={2.4} aria-hidden />
                      <span className="text-3xl font-extrabold">{a.name}</span>
                    </span>
                    <span className="flex flex-1 flex-col p-5">
                      <span className="flex-1 text-lg leading-snug">{going && t.days.length < t.len && t.from >= 0 ? <><strong className="block">Day {Math.min(t.len, t.days.length + (phase === "rest" ? 0 : 1))} of {t.len}</strong><span className="inline-block first-letter:uppercase">{weekName(id, weekOf(t, Math.max(0, t.days.length - (phase === "rest" ? 1 : 0))))}</span></> : LINE[a.id][little ? 0 : 1]}</span>
                      {going && <span className="mt-4 block h-3 overflow-hidden rounded-full bg-[var(--well)]" aria-hidden><span className="block h-full rounded-full bg-[var(--good)]" style={{ width: `${(100 * t.days.length) / t.len}%` }} /></span>}
                      <span className="mt-4 font-extrabold underline underline-offset-4">{!going ? (phase === "done" ? "Do another" : "Pick 30, 60, 90 or 180 days") : phase === "rest" ? "Done for today" : t.days.length ? "Keep going" : "Start"}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
