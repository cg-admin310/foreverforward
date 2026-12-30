"use client";

// A kid's own page. The first time, they make their player and their drone.
// After that it's what they've earned, finished and played.

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { BUCKETS, levelOf, totalPoints } from "@/lib/lula/buckets";
import { playerName } from "@/lib/lula/catalog";
import { droneName } from "@/lib/lula/drone";
import { restyle, syncNow, useLula } from "@/lib/lula/progress";
import { trackRecord, type RecordCourse } from "@/lib/lula/record";
import { balance } from "@/lib/lula/wallet";
import { SayButton } from "./little/say-button";
import { DronePicks, PlayerPicks, PlayerView } from "./player-select";
import { CourseRecord, GameRecord } from "./track-record";

type Step = "player" | "drone";
const SAY: Record<Step, { title: string; line: string }> = {
  player: { title: "Make your player", line: "Tap the arrows to change how you look. You can change it again any time." },
  drone: { title: "Build your drone", line: "Pick a name, a shape and a color." },
};
const card = "rounded-2xl bg-[var(--panel)] p-5 sm:p-7";
const stage = "overflow-hidden rounded-2xl bg-[linear-gradient(102deg,#2a3cff_0_30%,#ffc93c_30%_33%,#ff4d3d_33%_100%)]";

function Maker({ first, little, onDone }: { first: boolean; little: boolean; onDone: () => void }) {
  const save = useLula();
  const [step, setStep] = useState<Step>("player");
  const [busy, setBusy] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) title.current?.focus();
    moved.current = true;
  }, [step]);
  const { title: t, line } = SAY[step];
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex items-start gap-4">
        <div>
          <h1 ref={title} tabIndex={-1} className="lula-shout text-5xl outline-none sm:text-7xl">
            {t}
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-[var(--soft)]">{line}</p>
        </div>
        {little && <SayButton text={`${t}. ${line}`} label="Read this to me" />}
      </div>
      <div className="mt-7 grid gap-6 lg:grid-cols-[1.25fr_1fr] lg:items-start">
        <div className={`${stage} h-[21rem] sm:h-[26rem] lg:h-[30rem]`}>
          <PlayerView show={step} />
        </div>
        <div>
          <p className="lula-shout mb-4 text-3xl" aria-live="polite">
            {step === "player" ? playerName(save.name) : droneName(save.drone)}
          </p>
          {step === "player" ? <PlayerPicks names /> : <DronePicks />}
          {step === "drone" && !little && <p className="mt-3 text-sm text-[var(--soft)]">More parts open as you fix things at the Outpost.</p>}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            {step === "player" ? (
              <button type="button" className="lula-btn !min-h-14 text-lg" onClick={() => setStep("drone")}>
                Next: your drone
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="lula-btn !min-h-14 text-lg"
                  disabled={busy}
                  onClick={async () => {
                    setBusy(true);
                    restyle(() => ({ made: true }));
                    await syncNow();
                    onDone();
                    setBusy(false);
                  }}
                >
                  {first ? "That's me. Let's go" : "Save it"}
                </button>
                <button type="button" className="min-h-11 font-semibold underline underline-offset-4" onClick={() => setStep("player")}>
                  Back to your player
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function MyPage({ made, little, classes }: { made: boolean; little: boolean; classes: RecordCourse[] }) {
  const save = useLula();
  const router = useRouter();
  const [making, setMaking] = useState(!made);
  if (making)
    return (
      <Maker
        first={!made}
        little={little}
        onDone={() => {
          if (made) setMaking(false);
          else router.push(little ? "/lula/little" : "/lula/outpost");
        }}
      />
    );
  const { level, into, need } = levelOf(totalPoints(save.points));
  const record = trackRecord(save, classes);
  const most = Math.max(1, ...BUCKETS.map((b) => save.points[b.id]));
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-center">
        <div className={`${stage} h-[21rem] sm:h-[25rem]`}>
          <PlayerView />
        </div>
        <div>
          <h1 className="lula-shout text-5xl sm:text-7xl">{playerName(save.name)}</h1>
          <p className="mt-3 text-lg">With {droneName(save.drone)}, your drone.</p>
          <p className="mt-6 text-2xl font-extrabold">Level {level}</p>
          <div className="mt-2 h-4 overflow-hidden rounded-full bg-[var(--deep)]" aria-hidden>
            <span className="block h-full bg-[var(--gold)]" style={{ width: `${(100 * into) / need}%` }} />
          </div>
          <p className="mt-2 text-[var(--soft)]">
            {(need - into).toLocaleString("en-US")} more points to level {level + 1}. You have {balance(save).toLocaleString("en-US")} points to spend.
          </p>
          <button type="button" className="lula-btn mt-6" onClick={() => setMaking(true)}>
            Change your player or drone
          </button>
        </div>
      </div>
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-2">
        <section className={card}>
          <h2 className="mb-4 text-2xl font-extrabold">Your courses</h2>
          <CourseRecord courses={record.courses} empty="Nothing started yet." />
          <Link href="/lula/courses" className="mt-5 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            Find a course
          </Link>
        </section>
        <section className={card}>
          <h2 className="mb-1 text-2xl font-extrabold">Learning games</h2>
          <GameRecord games={record.games} empty="Finish a game and it shows up here." />
          {!little && <p className="mt-3">Outpost jobs fixed: {record.jobs} of 10</p>}
          <Link href={little ? "/lula/little" : "/lula/arcade"} className="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            Pick a game
          </Link>
        </section>
        <section className={`${card} lg:col-span-2`}>
          <h2 className="text-2xl font-extrabold">Your points</h2>
          <dl className="mt-4 space-y-2.5">
            {BUCKETS.map((b) => (
              <div key={b.id} className="grid grid-cols-[5rem_1fr_4rem] items-center gap-3">
                <dt className="font-semibold">{b.name}</dt>
                <dd aria-hidden className="h-3 overflow-hidden rounded-full bg-[var(--deep)]">
                  <span className="block h-full rounded-full" style={{ width: `${(100 * save.points[b.id]) / most}%`, background: b.color }} />
                </dd>
                <dd className="text-right font-bold tabular-nums">{save.points[b.id].toLocaleString("en-US")}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-5 text-[var(--soft)]">Your grown-up can see this page&apos;s courses, games and points. So can a tutor your grown-up said yes to.</p>
        </section>
      </div>
    </div>
  );
}
