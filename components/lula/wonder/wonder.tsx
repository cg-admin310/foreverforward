"use client";

// One question, start to finish: guess, try it, find out, use it. The middle
// part is different for each. Everything around it is here.

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { hush, say } from "@/lib/lula/little/say";
import { countPlants, GROWS } from "@/lib/lula/planet";
import { missedOf } from "@/lib/lula/learning";
import { award, countPlay, doneOnce, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { AGAIN_POINTS, LITTLE_WONDERS, TEEN_WONDERS, wonder, WONDER_POINTS, wonderHref, wonderKey } from "@/lib/lula/wonder";
import { Solo } from "@/components/lula/little/solo";
import { SayButton } from "@/components/lula/little/say-button";
import { CarPool } from "./car-pool";
import { CrossingTry } from "./crossing";
import { Odds } from "./odds";
import { PennyBank } from "./penny-bank";
import { Rent } from "./rent";
import { Seeds } from "./seeds";

const TRY = { seed: Seeds, odds: Odds, rent: Rent, turn: CrossingTry, change: CarPool, bank: PennyBank };
const STEPS = ["Guess", "Try it", "Find out", "Use it"];

export function WonderPlay({ id }: { id: string }) {
  const w = wonder(id)!;
  const little = w.school === "elementary";
  // One gold on both sides. Littles sit it on their sky.
  const hero = little ? "var(--deep)" : "var(--gold)";
  const { points } = useLula();
  const [step, setStep] = useState(0);
  const [guess, setGuess] = useState<number | null>(null);
  const [used, setUsed] = useState<number | null>(null);
  const [paid, setPaid] = useState<{ points: number; grew: boolean } | null>(null);
  const top = useRef<HTMLHeadingElement>(null);
  const Try = TRY[w.id];
  useEffect(() => hush, []);

  function go(to: number, words?: string) {
    setStep(to);
    sfx.tick();
    if (little && words) say(words);
    // Somebody using a keyboard or a screen reader lands on the new part.
    requestAnimationFrame(() => {
      top.current?.focus({ preventScroll: true });
      top.current?.scrollIntoView({ block: "start" });
    });
  }
  function use(i: number) {
    setUsed(i);
    if (little) say(w.use.options[i].say);
    if (i !== w.use.right) return sfx.wrong();
    sfx.win();
    if (paid) return;
    const n = doneOnce(wonderKey(w.id)) ? WONDER_POINTS : AGAIN_POINTS;
    const grew = countPlants(points[w.bucket] + n) > countPlants(points[w.bucket]);
    countPlay(wonderKey(w.id));
    award(w.bucket, n, { title: w.q, skill: w.skill, mode:"First try", right:Number(used===null), of:1, ...missedOf(used===null ? [] : [w.use.ask]) });
    setPaid({ points: n, grew });
  }

  const title = [w.guess.ask, w.tryLine, w.found.title, w.use.ask][step];
  const heading = (
    <div className="flex items-start gap-3">
      <h2 ref={top} tabIndex={-1} className={cn("max-w-3xl flex-1 scroll-mt-32 font-extrabold leading-tight outline-none", little ? "text-3xl sm:text-4xl" : "text-2xl sm:text-4xl")}>
        {title}
      </h2>
      {little && <SayButton text={[title, step === 0 ? w.guess.options.join(". Or: ") : step === 2 ? w.found.lines.join(" ") : step === 3 ? w.use.options.map((o) => o.t).join(". Or: ") : ""].join(" ")} label="Hear it" />}
    </div>
  );
  const choice = "flex min-h-16 w-full items-center gap-4 rounded-xl border-2 px-5 py-4 text-left text-lg font-bold leading-snug sm:text-xl";
  const more = (little ? LITTLE_WONDERS : TEEN_WONDERS).filter((x) => x.id !== w.id);

  return (
    <div>
      <div className="text-[#0F1E45]" style={{ background: hero }}>
        <div className="mx-auto flex max-w-6xl items-center gap-5 px-4 py-9 sm:px-6 sm:py-14">
          {little && <Solo className="h-24 w-24 shrink-0 sm:h-40 sm:w-40" hop={step === 0} />}
          <div>
            <h1 className={cn("lula-shout max-w-4xl", little ? "text-4xl sm:text-6xl" : "text-5xl sm:text-7xl")}>{w.q}</h1>
            <p className={cn("mt-4 max-w-2xl text-lg font-semibold leading-snug sm:text-xl", step > 0 && "max-sm:hidden")}>{w.setup}</p>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
        <ol className="grid grid-cols-4 gap-1.5 text-sm font-bold sm:gap-3 sm:text-base" aria-label="Steps">
          {STEPS.map((s, i) => (
            <li key={s} aria-current={i === step ? "step" : undefined} className={cn("border-t-8 pt-2", i > step && "text-[var(--soft)]")} style={{ borderColor: i <= step ? "var(--gold)" : "var(--line)" }}>
              {s}
              {i < step && <span className="sr-only">, done</span>}
            </li>
          ))}
        </ol>

        <div className="mt-8 sm:mt-10">
          {heading}
          {step === 0 && (
            <>
              <div className="mt-6 grid max-w-3xl gap-3">
                {w.guess.options.map((o, i) => (
                  <button
                    key={o}
                    type="button"
                    className={cn(choice, "border-[var(--line)] bg-[var(--panel)] hover:border-current")}
                    onClick={() => {
                      setGuess(i);
                      go(1, `Good guess! ${w.tryLine}`);
                    }}
                  >
                    {o}
                  </button>
                ))}
              </div>
              <p className="mt-5 text-lg text-[var(--soft)]">Just guess. You can&apos;t get this part wrong.</p>
            </>
          )}

          {step === 1 && (
            <div className="mt-6">
              <Try onDone={() => go(2, `${w.found.title} ${w.found.lines.join(" ")}`)} />
            </div>
          )}

          {step === 2 && (
            <>
              <div className="mt-6 max-w-3xl space-y-4 text-lg leading-relaxed sm:text-xl">
                {w.found.lines.map((l) => (
                  <p key={l}>{l}</p>
                ))}
              </div>
              {guess !== null && (
                <p className="mt-7 max-w-3xl text-lg">
                  You guessed <strong>&ldquo;{w.guess.options[guess]}&rdquo;</strong>. {guess === w.guess.right ? "You had it from the start." : "Now you know something you didn't a few minutes ago."}
                </p>
              )}
              <button type="button" className="lula-btn mt-7 text-lg" onClick={() => go(3, `${w.use.ask} ${w.use.options.map((o) => o.t).join(". Or: ")}`)}>
                Try it on a new one
              </button>
            </>
          )}

          {step === 3 && (
            <>
              <div className="mt-6 grid max-w-3xl gap-3">
                {w.use.options.map((o, i) => {
                  const right = !!paid && i === w.use.right;
                  return (
                    <button key={o.t} type="button" disabled={!!paid} onClick={() => use(i)} className={cn(choice, right ? "border-transparent text-[#0F1E45]" : "border-[var(--line)] bg-[var(--panel)] enabled:hover:border-current", paid && !right && "opacity-50")} style={right ? { background: "var(--gold)" } : undefined}>
                      {right && <Check className="h-6 w-6 shrink-0" strokeWidth={3} aria-hidden />}
                      {o.t}
                    </button>
                  );
                })}
              </div>
              <p className="mt-5 max-w-3xl text-lg font-semibold sm:text-xl" aria-live="polite">
                {used !== null && w.use.options[used].say}
              </p>
              {paid && (
                <div className="mt-10 grid gap-10 border-t-2 border-[var(--line)] pt-10 lg:grid-cols-[1fr_1.3fr]">
                  <div>
                    <p className={cn("lula-pop lula-shout", little ? "text-5xl" : "text-6xl")}>+{paid.points} points</p>
                    <p className="mt-3 text-lg">
                      {paid.grew ? `A new ${GROWS[w.bucket].one} just came up on your planet.` : `Your planet's ${GROWS[w.bucket].many} got a little bigger.`}{" "}
                      <Link href={little ? "/lula/little/planet" : "/lula/base"} className="font-bold underline underline-offset-4">
                        See it
                      </Link>
                    </p>
                    <p className="mt-5 text-lg leading-relaxed">{w.called}</p>
                    <Link href={little ? "/lula/little" : "/lula/wonder"} className="lula-btn mt-7">
                      {little ? "Back to the hill" : "Ask another question"}
                    </Link>
                  </div>
                  <section aria-labelledby="real">
                    <h3 id="real" className="lula-shout text-3xl sm:text-4xl">
                      {w.real.title}
                    </h3>
                    <ol className="mt-5 space-y-4">
                      {w.real.steps.map((s, i) => (
                        <li key={s} className="flex gap-4 text-lg leading-snug">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-extrabold text-[#0F1E45]" style={{ background: "var(--gold)" }}>
                            {i + 1}
                          </span>
                          <span className="pt-0.5">{s}</span>
                        </li>
                      ))}
                    </ol>
                    {w.real.careful && <p className="mt-5 text-lg font-bold">{w.real.careful}</p>}
                    {w.sources && (
                      <p className="mt-6 text-[var(--soft)]">
                        {little ? "For grown-ups, where this comes from: " : "Read more: "}
                        {w.sources.map((s, i) => (
                          <span key={s.href}>
                            {i > 0 && ", "}
                            <a href={s.href} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                              {s.name}
                            </a>
                          </span>
                        ))}
                        .
                      </p>
                    )}
                  </section>
                </div>
              )}
            </>
          )}
        </div>
        {paid && more.length > 0 && (
          <section className="mt-14">
            <h3 className="text-xl font-extrabold">Other people are wondering</h3>
            <ul className="mt-3 divide-y-2 divide-[var(--line)] border-y-2 border-[var(--line)]">
              {more.map((x) => (
                <li key={x.id}>
                  <Link href={wonderHref(x)} className="lula-shout block py-5 text-2xl underline-offset-8 hover:underline sm:text-3xl">
                    {x.q}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
