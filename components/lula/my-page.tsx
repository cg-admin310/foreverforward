"use client";

// A kid's own page. The first time, they make their player and pick their SOLO.
// After that it's what they've earned, finished and played.

import { SignOutCard } from "@/components/lula/sign-out";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { levelOf, levelPoints, stageOf } from "@/lib/lula/level";
import { playerName } from "@/lib/lula/catalog";
import { droneName } from "@/lib/lula/drone";
import { DECK } from "@/lib/lula/little/deck/deck";
import { doneOnce, restyle, syncNow, useEarlierPlay, useLula } from "@/lib/lula/progress";
import { trackRecord, type RecordCourse } from "@/lib/lula/record";
import { balance } from "@/lib/lula/wallet";
import { SayButton } from "./little/say-button";
import { MyPlanet } from "./planet/my-planet";
import { HeroPicture, PlayerLineup } from "./player-lineup";
import { FirstLook, type Band } from "./first-look";
import { DronePicks, NamePicks, PlayerPicks, PlayerView } from "./player-select";
import { LearningReport } from "@/components/lula/learning-report";
import { PointsStory } from "./points-story";
import { TrackReport } from "./tracks/report";
import { WasItYou } from "./was-it-you";
import { CourseRecord, GameRecord, SkillRecord } from "./track-record";

type Step = "player" | "drone";
const SAY: Record<Step, { title: string; line: string }> = {
  player: { title: "Make your player", line: "Tap the arrows to change how you look. You can change it again any time." },
  drone: { title: "Pick your SOLO", line: "Choose one, then give it a name and a color." },
};
const card = "rounded-2xl bg-[var(--panel)] p-5 sm:p-7";
const stage = "paper-room overflow-hidden rounded-2xl";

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
  // Teens pick somebody from the lineup. Littles build theirs piece by piece.
  if (step === "player" && !little)
    return (
      <div className="paper-room pb-16 pt-10 sm:pt-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h1 ref={title} tabIndex={-1} className="lula-shout text-5xl outline-none sm:text-7xl">
            Pick your player
          </h1>
          <p className="mb-7 mt-3 max-w-xl text-lg font-medium">Twelve players. Switch any time.</p>
        </div>
        <PlayerLineup />
        <div className="mx-auto mt-8 flex max-w-7xl flex-wrap items-end gap-6 px-4 sm:px-6">
          <div className="w-full max-w-md text-white">
            <p className="mb-2 text-lg font-bold text-[#0b1230]">Your name in here</p>
            <NamePicks />
          </div>
          <button type="button" className="lula-btn !min-h-14 text-lg" onClick={() => {
            void syncNow();
            setStep("drone");
          }}>
            Next: your SOLO
          </button>
        </div>
      </div>
    );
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
          {step === "player" ? <PlayerPicks /> : <DronePicks />}
          {step === "drone" && !little && <p className="mt-3 text-sm text-[var(--soft)]">More colors open as you fix things at the Center.</p>}
          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            {step === "player" ? (
              <button type="button" className="lula-btn !min-h-14 text-lg" onClick={() => {
            void syncNow();
            setStep("drone");
          }}>
                Next: your SOLO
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

/** In their save once they've seen the quick look, or skipped it. */
const SEEN = "first-look";

export function MyPage({ made, seen, band, classes }: { made: boolean; seen: boolean; band: Band; classes: RecordCourse[] }) {
  const little = band !== "teen";
  const save = useLula();
  const router = useRouter();
  const [making, setMaking] = useState(!made);
  const [looking, setLooking] = useState(!made && !seen);
  const earlier = useEarlierPlay();
  if (earlier) return <WasItYou points={earlier} little={little} />;
  if (looking)
    return (
      <FirstLook
        band={band}
        first={!made}
        onDone={() => {
          if (doneOnce(SEEN)) void syncNow();
          setLooking(false);
          window.scrollTo(0, 0);
        }}
      />
    );
  if (making)
    return (
      <Maker
        first={!made}
        little={little}
        onDone={() => {
          if (made) setMaking(false);
          else router.push(band === "k2" ? "/lula/little" : band === "g35" ? DECK : "/lula/base");
        }}
      />
    );
  const { level, into, need } = levelOf(levelPoints(save));
  const record = trackRecord(save, classes);
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="grid gap-6 lg:grid-cols-[1fr_1.15fr] lg:items-center">
        <div className={`${stage} h-[21rem] sm:h-[25rem]`}>
          {little ? <PlayerView /> : <HeroPicture className="mx-auto h-full w-auto pt-5" />}
        </div>
        <div>
          <h1 className="lula-shout text-5xl sm:text-7xl">{playerName(save.name)}</h1>
          <p className="mt-3 text-lg">With {droneName(save.drone)}, your SOLO.</p>
          <p className="mt-6 text-2xl font-extrabold">Level {level}: {stageOf(level)}</p>
          <div className="mt-2 h-4 overflow-hidden rounded-full bg-[var(--deep)]" aria-hidden>
            <span className="block h-full bg-[var(--gold)]" style={{ width: `${(100 * into) / need}%` }} />
          </div>
          <p className="mt-2 text-[var(--soft)]">
            {(need - into).toLocaleString("en-US")} more points to level {level + 1}. You have {balance(save).toLocaleString("en-US")} points to spend.{" "}
            <a href="#points" className="font-semibold text-white underline underline-offset-4">
              Where they came from
            </a>
          </p>
          <button type="button" className="lula-btn mt-6" onClick={() => setMaking(true)}>
            Change your player or SOLO
          </button>
          <button type="button" className="ml-5 mt-4 min-h-11 font-semibold underline underline-offset-4" onClick={() => setLooking(true)}>
            See how it works
          </button>
        </div>
      </div>
      <section className="mt-12">
        <h2 className="lula-shout mb-5 text-4xl sm:text-6xl">Your planet</h2>
        <MyPlanet little={little} />
      </section>
      <div className="mt-12">
        <PointsStory save={save} little={little} />
      </div>
      {Object.keys(save.tracks).length > 0 && (
        <section className={`${card} mt-6`}>
          <h2 className="mb-4 text-2xl font-extrabold">Your daily tracks</h2>
          <TrackReport tracks={save.tracks} name="you" />
          <Link href={little ? "/lula/little/tracks" : "/lula/tracks"} className="mt-5 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            {little ? "Go to my lessons" : "Go to your tracks"}
          </Link>
        </section>
      )}
      <div className="mt-12 grid items-start gap-6 lg:grid-cols-2">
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
          {!little && <p className="mt-3">Fix-it jobs done: {record.jobs} of 10</p>}
          <Link href={little ? "/lula/little" : "/lula/arcade"} className="mt-3 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
            Pick a game
          </Link>
        </section>
        <LearningReport record={record} />
        {record.skills.length > 0 && (
          <section className={card}>
            <SkillRecord skills={record.skills} you />
          </section>
        )}
      </div>
      <div className="mt-12">
        <SignOutCard little={little} />
      </div>
      <p className="mt-8 text-[var(--soft)]">Your grown-up, and anyone they invite, can see your courses, games, points, what you can do and how your planet is doing. So can a tutor your grown-up said yes to.</p>
    </div>
  );
}
