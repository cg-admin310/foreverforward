"use client";

// One visit to a place on Paper Hill: pick a start, six turns, plant a flower.
// Nobody runs out of tries, and a miss only makes the next one a little easier.

import Link from "next/link";
import { useEffect, useState } from "react";
import { hush, say } from "@/lib/lula/little/say";
import { littleGame, nextStep, POINTS_EACH, ROUNDS, type LittleGame, type Step } from "@/lib/lula/little/games";
import type { PicId } from "@/lib/lula/little/pics";
import { missedOf } from "@/lib/lula/learning";
import { CLUES, TRAINS } from "@/lib/lula/little/reading-games";
import { wordId } from "@/lib/lula/little/word-list";
import { award, countPlay, markStart, noteWords, saveBest } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { Frog, Picks, Pizza, Words, type TurnProps } from "./turns";
import { BirdBand, PutIt, ShapeShop } from "./more-turns";
import { ClueCave, MonsterMail, StoryTrain } from "./reading-turns";
import { Pic } from "./pics";
import { Solo } from "./solo";
import { SayButton } from "./say-button";
import { Breathe } from "./story";
import { useTop } from "./use-top";

const TURN: Record<string, React.ComponentType<TurnProps>> = { "frog-hop": Frog, "cookie-words": Words, "pizza-party": Pizza, "bug-garden": Picks, "feelings-tree": Picks, "shape-shop": ShapeShop, "put-it-there": PutIt, "bird-band": BirdBand, "monster-mail": MonsterMail, "story-train": StoryTrain, "clue-cave": ClueCave };

/** A turn in words, for the list of what was missed. Empty when it's a tune or something else you can't read. */
function turnText(game: string, what: string): string {
  if (game === "cookie-words") return `Spell ${what}`;
  if (game === "bird-band") return "";
  if (game === "monster-mail") return "Make the monster in the letter";
  if (game === "story-train") return `Put this story in order: ${TRAINS.find((t) => t.id === what)?.name ?? ""}`;
  if (game === "clue-cave") return CLUES.find((c) => c.id === what)?.ask ?? "";
  return what;
}

export function LittlePlay({ id }: { id: string }) {
  const g = littleGame(id)!;
  const [start, setStart] = useState<Step | null>(null);
  const [firsts, setFirsts] = useState<number | null>(null);
  const [calm, setCalm] = useState(false);
  useEffect(() => hush, []);

  function finish(right: number, of: number, help: number, missed: string[]) {
    const points = right * POINTS_EACH + 5;
    award(g.bucket, points, { title: g.name, skill: g.skill, right, of, level: g.early ? "Grade " + start : "Start " + start, mode: "First tries", ...(help ? { hints: help } : {}), ...missedOf(missed) });
    markStart(`g:${g.id}`, 0, of);
    countPlay(g.id);
    saveBest(g.id, right);
    sfx.win();
    say(right === of ? "You got every one! Your planet got points." : "You did it! Your planet got points.");
    setFirsts(right);
  }
  const again = () => (setStart(null), setFirsts(null), setCalm(false));

  return (
    <div className="mx-auto flex min-h-[calc(100svh-5rem)] max-w-5xl flex-col px-4 py-5 sm:px-6 sm:py-8">
      <div className="flex items-center gap-4">
        <Link href="/lula/little" className="little-btn little-btn-plain" onClick={hush}>
          Back to the hill
        </Link>
        <p className="ml-auto text-right text-xl font-bold sm:text-3xl">{g.name}</p>
      </div>
      <div className="flex flex-1 flex-col justify-center py-6">
        {firsts !== null ? (
          g.id === "feelings-tree" && !calm ? (
            <Breathe onDone={() => setCalm(true)} />
          ) : (
            <div className="text-center">
              <div className="flex items-end justify-center">
                <Solo className="h-32 w-32" hop />
                <Pic id="flower" className="little-grow h-44 w-44" />
              </div>
              <h1 className="mt-4 text-5xl font-bold">You did it!</h1>
              <p className="mt-2 text-2xl">Your planet earned points at {g.name}.</p>
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <button type="button" className="little-btn" onClick={again}>
                  Play again
                </button>
                <Link href="/lula/little" className="little-btn little-btn-plain">
                  See my flowers
                </Link>
              </div>
            </div>
          )
        ) : start === null ? (
          <Start g={g} onStart={(s) => (sfx.tick(), setStart(s))} />
        ) : (
          <Turns g={g} start={start} onDone={(n, help, missed) => finish(n, g.turns ?? ROUNDS, help, missed)} />
        )}
      </div>
    </div>
  );
}

type StartCard = [step: Step, pic: PicId, name: string, about: string];
const STARTS: StartCard[] = [[1, "sprout", "Start easy", "Kindergarten to 2nd grade"], [3, "tree", "Start harder", "3rd to 5th grade"]];
const EARLY: StartCard[] = [[1, "sprout", "1st grade", "Short sentences"], [2, "flower", "2nd grade", "Longer sentences, trickier clues"]];
function Start({ g, onStart }: { g: LittleGame; onStart: (s: Step) => void }) {
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-3">
        <Solo className="h-24 w-24 shrink-0" />
        <h1 className="max-w-lg text-left text-3xl font-bold leading-tight sm:text-5xl">{g.line}</h1>
        <SayButton text={`${g.line} ${g.early ? "Pick the little sprout for first grade, or the flower for second grade." : "Pick the little sprout to start easy, or the big tree to start harder."}`} label="Hear it" />
      </div>
      <div className="mx-auto mt-8 grid max-w-2xl grid-cols-2 gap-4 sm:gap-6">
        {(g.early ? EARLY : STARTS).map(([s, pic, name, about]) => (
          <button key={s} type="button" className="little-card flex flex-col items-center p-4 sm:p-6" onClick={() => onStart(s)}>
            <Pic id={pic} className="h-28 w-28 sm:h-36 sm:w-36" />
            <span className="mt-3 text-2xl font-bold">{name}</span>
            <span className="text-base sm:text-lg">{about}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

function Turns({ g, start, onDone }: { g: LittleGame; start: Step; onDone: (right: number, help: number, missed: string[]) => void }) {
  const [i, setI] = useState(0);
  const [step, setStep] = useState<Step>(start);
  const [streak, setStreak] = useState(0);
  const [right, setRight] = useState(0);
  const [used, setUsed] = useState<string[]>([]);
  const [help, setHelp] = useState(0);
  const [missed, setMissed] = useState<string[]>([]);
  const Turn = TURN[g.id];
  const of = g.turns ?? ROUNDS;
  const top = useTop<HTMLDivElement>(i);
  return (
    <>
      <div ref={top} className="scroll-mt-24" />
      <Dots at={i} of={of} />
      <Turn
        key={i}
        id={g.id}
        step={step}
        used={used}
        last={i === of - 1}
        onNext={(first, what, asked = 0) => {
          const s = first ? streak + 1 : 0;
          const n = right + (first ? 1 : 0);
          const text = first ? "" : turnText(g.id, what);
          const all = text ? [...missed, text] : missed;
          // Filling in one or three letters isn't spelling the whole word yet.
          if (g.id === "cookie-words" && (!first || (step !== 1 && step !== 3))) noteWords([[wordId("s", what), first ? "right" : "miss"]]);
          if (i === of - 1) return onDone(n, help + asked, all);
          markStart(`g:${g.id}`, i + 1, of);
          setMissed(all);
          setHelp(help + asked);
          setRight(n);
          setStreak(s);
          if (!g.early) setStep(nextStep(step, s, !first));
          setUsed([...used, what]);
          setI(i + 1);
        }}
      />
    </>
  );
}

export function Dots({ at, of }: { at: number; of: number }) {
  return (
    <div className="mb-5 flex justify-center gap-2" role="img" aria-label={`Turn ${at + 1} of ${of}`}>
      {Array.from({ length: of }, (_, k) => (
        <span key={k} className={`h-4 w-4 rounded-full border-2 border-[#24315E] ${k < at ? "bg-[#5E9E4A]" : k === at ? "bg-[#F2B93B]" : "bg-[#FFFDF5]"}`} />
      ))}
    </div>
  );
}
