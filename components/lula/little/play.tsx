"use client";

// One visit to a place on Paper Hill: pick a start, six turns, plant a flower.
// Nobody runs out of tries, and a miss only makes the next one a little easier.

import Link from "next/link";
import { useEffect, useState } from "react";
import { hush, say } from "@/lib/lula/little/say";
import { littleGame, nextStep, POINTS_EACH, ROUNDS, STORIES, type LittleGame, type Step, type Story } from "@/lib/lula/little/games";
import { award, countPlay, saveBest } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { Frog, Picks, Pizza, Words, type TurnProps } from "./turns";
import { Pic } from "./pics";
import { Solo } from "./solo";
import { SayButton } from "./say-button";
import { Breathe, StoryTime } from "./story";

const TURN: Record<string, React.ComponentType<TurnProps>> = { "frog-hop": Frog, "cookie-words": Words, "pizza-party": Pizza, "bug-garden": Picks, "feelings-tree": Picks };

export function LittlePlay({ id }: { id: string }) {
  const g = littleGame(id)!;
  const [start, setStart] = useState<Step | null>(null);
  const [story, setStory] = useState<Story | null>(null);
  const [firsts, setFirsts] = useState<number | null>(null);
  const [calm, setCalm] = useState(false);
  useEffect(() => hush, []);

  function finish(right: number, of: number) {
    const points = right * POINTS_EACH + 5;
    award(g.bucket, points);
    countPlay(g.id);
    saveBest(g.id, right);
    sfx.win();
    say(right === of ? "You got every one! A flower grew." : "You did it! A flower grew.");
    setFirsts(right);
  }
  const again = () => (setStart(null), setStory(null), setFirsts(null), setCalm(false));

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
              <p className="mt-2 text-2xl">A new flower grew at the {g.name}.</p>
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
        ) : g.id === "story-nook" ? (
          story ? <StoryTime key={story.id} story={story} onDone={finish} /> : <Shelf onPick={setStory} line={g.line} />
        ) : start === null ? (
          <Start g={g} onStart={(s) => (sfx.tick(), setStart(s))} />
        ) : (
          <Turns g={g} start={start} onDone={(n) => finish(n, ROUNDS)} />
        )}
      </div>
    </div>
  );
}

function Start({ g, onStart }: { g: LittleGame; onStart: (s: Step) => void }) {
  return (
    <div className="text-center">
      <div className="flex items-center justify-center gap-3">
        <Solo className="h-24 w-24 shrink-0" />
        <h1 className="max-w-lg text-left text-3xl font-bold leading-tight sm:text-5xl">{g.line}</h1>
        <SayButton text={`${g.line} Pick the little sprout to start easy, or the big tree to start harder.`} label="Hear it" />
      </div>
      <div className="mx-auto mt-8 grid max-w-2xl grid-cols-2 gap-4 sm:gap-6">
        {([[1, "sprout", "Start easy", "Kindergarten to 2nd grade"], [3, "tree", "Start harder", "3rd to 5th grade"]] as const).map(([s, pic, name, about]) => (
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

function Shelf({ onPick, line }: { onPick: (s: Story) => void; line: string }) {
  return (
    <div>
      <div className="flex items-center gap-3">
        <Solo className="h-20 w-20 shrink-0" />
        <h1 className="text-3xl font-bold leading-tight sm:text-4xl">{line}</h1>
        <SayButton text={`${line} Pick a story.`} label="Hear it" />
      </div>
      {([1, 2] as const).map((band) => (
        <section key={band} className="mt-7">
          <h2 className="text-2xl font-bold">{band === 1 ? "Short stories" : "Longer stories"}</h2>
          <ul className="mt-3 grid grid-cols-3 gap-3 sm:gap-5">
            {STORIES.filter((s) => s.band === band).map((s) => (
              <li key={s.id}>
                <button type="button" className="little-card flex h-full w-full flex-col items-center p-3 sm:p-5" onClick={() => (sfx.tick(), onPick(s))}>
                  <Pic id={s.pic} className="h-16 w-16 sm:h-28 sm:w-28" />
                  <span className="mt-2 text-lg font-bold leading-tight sm:text-2xl">{s.title}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Turns({ g, start, onDone }: { g: LittleGame; start: Step; onDone: (right: number) => void }) {
  const [i, setI] = useState(0);
  const [step, setStep] = useState<Step>(start);
  const [streak, setStreak] = useState(0);
  const [right, setRight] = useState(0);
  const [used, setUsed] = useState<string[]>([]);
  const Turn = TURN[g.id];
  return (
    <>
      <Dots at={i} of={ROUNDS} />
      <Turn
        key={i}
        id={g.id}
        step={step}
        used={used}
        last={i === ROUNDS - 1}
        onNext={(first, what) => {
          const s = first ? streak + 1 : 0;
          const n = right + (first ? 1 : 0);
          if (i === ROUNDS - 1) return onDone(n);
          setRight(n);
          setStreak(s);
          setStep(nextStep(step, s, !first));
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
