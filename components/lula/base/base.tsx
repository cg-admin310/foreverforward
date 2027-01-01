"use client";

// Home base for middle and high school: your planet and what it wants today,
// the next job, a map of everywhere you can go, and the way into the arcade.

import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { Check } from "lucide-react";
import { finishedMaker, makerLessons, PASS, passedMaker, wishes } from "@/lib/lula/base";
import { bucket } from "@/lib/lula/buckets";
import { playerName, PROJECT_POINTS, PROJECTS } from "@/lib/lula/catalog";
import { droneName } from "@/lib/lula/drone";
import { JOBS, rankOf } from "@/lib/lula/outpost/jobs";
import { useLula } from "@/lib/lula/progress";
import { jobsDone } from "@/lib/lula/save";
import { today } from "@/lib/lula/wallet";
import { HeroPicture } from "@/components/lula/player-lineup";
import { Today } from "@/components/lula/levels";
import { TrackStrip } from "@/components/lula/tracks/strip";
import { MyPlanet } from "@/components/lula/planet/my-planet";
import { cn } from "@/lib/utils";

/** Where things are on the campus picture, in percent. */
const PLACES = [
  { t: "The Center", d: "Meet friends on the plaza", href: "/lula/center", x: 50, y: 33 },
  { t: "The mall", d: "Spend points on your look", href: "/lula/center?go=mall", x: 20, y: 52 },
  { t: "Museum", d: "People who built what you use", href: "/lula/center?go=museum", x: 80, y: 24 },
  { t: "Theater", d: "Four screens", href: "/lula/center?go=theater", x: 88, y: 62 },
  { t: "Nova’s Arcade", d: "Play games, or build your own", href: "/lula/arcade", x: 28, y: 84 },
  { t: "Fix-it jobs", d: "Fly out to the valley and fix things", href: "/lula/center?go=valley", x: 13, y: 22 },
];

const never = () => () => {};
const MORNING = "lula:morning";
/** How many times each game had been played when today began on this device. */
let morning: { day: number; plays: Record<string, number> } | null = null;
function sinceMorning(plays: Record<string, number>, day: number) {
  if (morning?.day !== day) {
    try {
      const kept = JSON.parse(localStorage.getItem(MORNING) ?? "null");
      morning = kept?.day === day && kept.plays ? kept : { day, plays };
      localStorage.setItem(MORNING, JSON.stringify(morning));
    } catch {
      morning = { day, plays };
    }
  }
  return (id: string) => (plays[id] ?? 0) > (morning!.plays[id] ?? 0);
}

export function Base({ high }: { high: boolean }) {
  const save = useLula();
  // The day and the save only exist in the browser, so the server draws an empty base.
  const day = useSyncExternalStore(never, today, () => 0);
  const list = day ? wishes(day) : [];
  const did = day ? sinceMorning(save.plays, day) : () => false;
  const met = list.filter((w) => did(w.id)).length;
  const solo = droneName(save.drone);
  const fixed = jobsDone(save);
  const job = JOBS.find((j) => !save.jobs[j.id] && j.needs <= fixed) ?? JOBS[0];
  const project = PROJECTS.find((p) => !save.done.includes(`p:${p.id}`)) ?? PROJECTS[0];
  return (
    <>
      <section className="base-sky" data-school={high ? "high" : "middle"}>
        <div className="mx-auto max-w-7xl px-4 pb-14 pt-9 sm:px-6 sm:pt-12">
          <div className="flex items-end gap-5">
            <div className="flex-1 pb-8">
              <h1 className="lula-shout text-5xl sm:text-7xl">Hey, {playerName(save.name).split(" ")[1]}</h1>
              <p className="mt-3 max-w-xl text-lg font-medium">{solo} kept an eye on things while you were out.</p>
            </div>
            <Link href="/lula/me" aria-label="Change your player" className="group relative block h-44 w-32 shrink-0 overflow-hidden sm:h-60 sm:w-56">
              <HeroPicture className="absolute left-1/2 top-2 h-[25rem] w-auto max-w-none -translate-x-1/2 transition-transform group-hover:scale-105 sm:h-[34rem]" />
            </Link>
          </div>
          <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
            <div className="rounded-2xl bg-[var(--deep)] p-4 sm:p-6">
              <MyPlanet home />
            </div>
            <div className="grid gap-6">
              <section className="rounded-2xl bg-[var(--deep)] p-5 sm:p-6" aria-labelledby="wishes">
                <h2 id="wishes" className="lula-shout text-3xl">What it wants today</h2>
                <p className="mt-2 text-[var(--soft)]">{met === 3 ? "All three done. New list tomorrow." : "Do one, two or all three. It changes tomorrow."}</p>
                <ul className="mt-4 min-h-60 space-y-3">
                  {list.map((w) => {
                    const done = did(w.id);
                    return (
                      <li key={w.id}>
                        <Link href={w.href} className="flex min-h-16 items-center gap-4 rounded-xl bg-[var(--panel)] px-4 py-3 hover:bg-[var(--line)]">
                          <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[var(--ink)]" style={{ background: bucket(w.bucket).color }}>
                            {done && <Check className="h-6 w-6" strokeWidth={3} />}
                          </span>
                          <span className="leading-snug">
                            <span className="block text-lg font-bold">It {w.wants}</span>
                            <span className="block text-[var(--soft)]">{done ? "Done. That counted." : `Play ${w.name}`}</span>
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
              <section className="rounded-2xl bg-[var(--coral)] p-5 text-[var(--ink)] sm:p-6" aria-labelledby="job">
                <h2 id="job" className="lula-shout text-3xl">{save.jobs[job.id] ? "All ten fixed" : job.name}</h2>
                <p className="mt-2 text-lg font-medium leading-snug">{save.jobs[job.id] ? "Every machine out there is running because of you. They still like visitors." : job.call}</p>
                <p className="mt-3 font-bold">
                  {rankOf(fixed).name}, {fixed} of {JOBS.length} fixed{!save.jobs[job.id] && `. Pays ${job.points}`}
                </p>
                <Link href="/lula/center?go=valley" className="lula-btn mt-5">
                  Fly out with {solo}
                </Link>
              </section>
            </div>
          </div>
          <div className="mt-6 space-y-6"><Today little={false} />{high && <TrackStrip little={false} />}</div>
        </div>
      </section>

      <Campus />
      <Road />

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Link href="/lula/courses" className="base-door bg-[var(--cream)]">
            <span className="lula-shout text-4xl sm:text-5xl">Courses</span>
            <span className="mt-3 block max-w-md text-lg font-medium leading-snug">Four short lessons each. Read it straight, as a story or step by step.</span>
          </Link>
          <Link href={`/lula/projects#${project.id}`} className="base-door bg-[var(--gold)]">
            <span className="lula-shout text-4xl sm:text-5xl">{project.name}</span>
            <span className="mt-3 block max-w-md text-lg font-medium leading-snug">{project.why}</span>
            <span className="mt-3 block font-bold">
              A real project, {project.time}, +{PROJECT_POINTS}
            </span>
          </Link>
        </div>
      </section>
    </>
  );
}

function Campus() {
  const [at, setAt] = useState<number | null>(null);
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="map">
      <h2 id="map" className="lula-shout text-5xl sm:text-6xl">Where to?</h2>
      <div className="relative mt-7 overflow-hidden rounded-2xl">
        <Image src="/images/lula/campus-aerial.webp" alt="" width={1672} height={941} unoptimized className="w-full" />
        <ul className="grid gap-px bg-[var(--line)] max-lg:sm:grid-cols-2 lg:absolute lg:inset-0 lg:block lg:bg-transparent">
          {PLACES.map((p, i) => (
            <li key={p.href} className={cn("lg:absolute lg:-translate-x-1/2 lg:-translate-y-1/2", at === i && "lg:z-10")} style={{ left: `${p.x}%`, top: `${p.y}%` }}>
              <Link href={p.href} className="base-pin" onPointerEnter={() => setAt(i)} onFocus={() => setAt(i)}>
                <span className="block text-lg font-extrabold leading-tight">{p.t}</span>
                <span className={cn("block text-[15px] leading-snug", at !== i && "lg:sr-only")}>{p.d}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Course, build, review, arcade: the four stops on the way to your own cabinet. */
function Road() {
  const save = useLula();
  const lessons = makerLessons(save);
  const passed = passedMaker(save);
  const steps = [
    { t: "Take the course", d: lessons.did === lessons.of ? "All four lessons done" : `Make a Game, ${lessons.did} of ${lessons.of} lessons`, ok: lessons.did === lessons.of },
    { t: "Pass the last check", d: passed ? "You passed" : finishedMaker(save) ? `You need ${PASS} out of 100. Try it again any time` : `Score ${PASS} out of 100 or better`, ok: passed },
    { t: "Build it and beat it", d: "Send it in from the Game Lab", ok: save.done.includes("made:first") },
    { t: "Get your cabinet", d: "We play it first. If it’s good to go, everybody can play it", ok: false },
  ];
  return (
    <section className="bg-[var(--deep)] py-16 sm:py-20" aria-labelledby="road">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <h2 id="road" className="lula-shout text-5xl sm:text-6xl">Put your game in the arcade</h2>
        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.t} className={cn("rounded-2xl p-5", s.ok ? "bg-[var(--coral)] text-[var(--ink)]" : "bg-[var(--panel)]")}>
              <span className="lula-shout text-4xl" aria-hidden>
                {s.ok ? "✓" : i + 1}
              </span>
              <h3 className="mt-3 text-xl font-extrabold leading-tight">
                {s.t}
                {s.ok && <span className="sr-only">, done</span>}
              </h3>
              <p className="mt-1.5 leading-snug">{s.d}</p>
            </li>
          ))}
        </ol>
        <Link href={passed ? "/lula/arcade?tab=lab" : "/lula/learn/make-game"} className="lula-btn mt-8 text-lg">
          {passed ? "Open the Game Lab" : lessons.did ? "Keep going" : "Start the course"}
        </Link>
      </div>
    </section>
  );
}
