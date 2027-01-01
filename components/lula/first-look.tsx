"use client";

// The first time a kid signs in: three quick cards about their planet, what
// there is to do and what points are for. They can skip it from any card. Then
// they make their player. The planet here is for trying out. Nothing counts yet.

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { NO_POINTS, type BucketId } from "@/lib/lula/buckets";
import { hush, say } from "@/lib/lula/little/say";
import { GROWS } from "@/lib/lula/planet";
import { useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { SayButton } from "./little/say-button";
import { StageBox, useCanDraw } from "./stage-box";

const PlanetStage = dynamic(() => import("./planet/planet-stage"), { ssr: false });

/** Kindergarten to 2nd, 3rd to 5th, and everybody older. */
export type Band = "k2" | "g35" | "teen";
interface Card {
  title: string;
  line: string;
  /** A picture, or the planet: one to grow, or one with things on it. */
  show: "grow" | "things" | { art: string; alt: string };
}
const ART = "/images/lula";
const GROW: Card = { title: "This planet is yours", line: "When you learn, it grows. Tap one and see!", show: "grow" };
const CARDS: Record<Band, Card[]> = {
  k2: [
    GROW,
    { title: "Go on missions", line: "Save lost robots. Solve mysteries. Stop the Seekers!", show: { art: `${ART}/rescue/door.webp`, alt: "A lost robot waiting between the trees" } },
    { title: "Get cool stuff", line: "You start with 100 points. Learn to earn more. Spend them on your planet!", show: "things" },
  ],
  g35: [
    GROW,
    { title: "Take on missions", line: "Solve mysteries, program robots and crack secret codes. Finish one and you earn points.", show: { art: `${ART}/deck/deck-hero.webp`, alt: "Three kids building a robot car on a deck above the city" } },
    { title: "Fly into LULA Center", line: "Race, look around and hit the mall. You start with 100 points for clothes and flight trails.", show: { art: `${ART}/center-flight.webp`, alt: "A kid flying over the city plaza with a SOLO" } },
  ],
  teen: [
    { ...GROW, line: "Everything you learn grows it. Tap one and see." },
    { title: "Fly into the Center", line: "It has an arcade, a mall, a museum and a theater. You start with 100 points for games, clothes and flight trails.", show: { art: `${ART}/center-flight.webp`, alt: "A player flying over the Center's plaza with a SOLO" } },
    { title: "Take on jobs", line: "Things break out in the valley. Fly out, fix them and earn points.", show: { art: `${ART}/high-outpost-small.webp`, alt: "Two players in work suits looking over the valley's solar panels" } },
  ],
};
const TRY: { id: BucketId; name: string; color: string }[] = [
  { id: "words", name: "Read", color: "#ffb3d1" },
  { id: "math", name: "Do math", color: "#a9dce8" },
  { id: "science", name: "Try science", color: "#bfe8a6" },
];
const MOST = 3;
/** Enough of each subject that the planet looks lived on. */
const LUSH = { ...NO_POINTS, words: 480, math: 270, science: 480, talk: 120 };

export function FirstLook({ band, first, onDone }: { band: Band; /** They haven't made their player yet. */ first: boolean; onDone: () => void }) {
  const { land } = useLula();
  const [at, setAt] = useState(0);
  const [taps, setTaps] = useState<Partial<Record<BucketId, number>>>({});
  const [last, setLast] = useState<BucketId | null>(null);
  const canDraw = useCanDraw();
  const title = useRef<HTMLHeadingElement>(null);
  const little = band !== "teen";
  const cards = CARDS[band];
  const { title: t, line, show } = cards[at];
  const end = at === cards.length - 1;
  useEffect(() => hush, []);
  const go = (to: number) => {
    setAt(to);
    if (little) say(`${cards[to].title}. ${cards[to].line}`);
    requestAnimationFrame(() => title.current?.focus());
  };
  const points = show === "things" ? LUSH : { ...NO_POINTS, ...Object.fromEntries(TRY.map((s) => [s.id, 120 * (taps[s.id] ?? 0) ** 2])) };
  const grew = last && `${GROWS[last].many[0].toUpperCase()}${GROWS[last].many.slice(1)}!`;
  return (
    <div className="mx-auto max-w-5xl px-4 py-3 sm:px-6 sm:py-5">
      <div className="flex items-center justify-between gap-4">
        <ol className="flex gap-2" role="img" aria-label={`${at + 1} of ${cards.length}`}>
          {cards.map((c, i) => (
            <li key={c.title} className="h-3 w-9 rounded-full" style={{ background: i <= at ? "var(--gold)" : "var(--line)" }} />
          ))}
        </ol>
        <button type="button" className="min-h-12 rounded-full px-4 text-lg font-bold underline underline-offset-4" onClick={onDone}>
          Skip
        </button>
      </div>
      <div className={cn("lula-space relative mt-3 overflow-hidden rounded-3xl", show === "grow" ? "h-[clamp(11rem,34svh,24rem)]" : "h-[clamp(11rem,46svh,30rem)]")}>
        {typeof show === "object" ? (
          <Image key={show.art} src={show.art} alt={show.alt} fill unoptimized sizes="(max-width: 1024px) 100vw, 1024px" className="object-cover object-[50%_25%]" />
        ) : canDraw === false ? (
          <Image src={`${ART}/tessel-orbit.webp`} alt="A small planet in space" fill unoptimized className="object-cover" />
        ) : (
          <StageBox label="Your planet, floating in space" scene={PlanetStage} with={{ seed: land, points, credits: 0, health: 1, owned: show === "things" ? ["world:0", "world:3", "world:4"] : [], pokes: Object.values(taps).reduce((a, b) => a + b, 0) }} />
        )}
      </div>
      <div className="mt-4 flex items-start gap-4">
        <div className="flex-1">
          <h1 ref={title} tabIndex={-1} className="lula-shout text-4xl outline-none sm:text-5xl">
            {t}
          </h1>
          <p className="mt-2 max-w-2xl text-xl">{line}</p>
        </div>
        {little && <SayButton text={`${t}. ${line}`} label="Read this to me" />}
      </div>
      {show === "grow" && (
        <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-3">
          {TRY.map((s) => (
            <button
              key={s.id}
              type="button"
              className="min-h-14 rounded-2xl px-3 font-bold text-[#0b1230] sm:px-5 sm:text-lg active:translate-y-0.5"
              style={{ background: s.color }}
              onClick={() => {
                sfx.right();
                setLast(s.id);
                setTaps((n) => ({ ...n, [s.id]: Math.min(MOST, (n[s.id] ?? 0) + 1) }));
                if (little) say(GROWS[s.id].many);
              }}
            >
              {s.name}
            </button>
          ))}
          <p className="text-xl font-bold" role="status">
            {grew}
          </p>
        </div>
      )}
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" className="lula-btn !min-h-14 text-lg" onClick={() => (end ? onDone() : go(at + 1))}>
          {!end ? "Next" : first ? "Make my player" : "Got it"}
        </button>
        {at > 0 && (
          <button type="button" className="min-h-12 font-semibold underline underline-offset-4" onClick={() => go(at - 1)}>
            Back
          </button>
        )}
      </div>
    </div>
  );
}
