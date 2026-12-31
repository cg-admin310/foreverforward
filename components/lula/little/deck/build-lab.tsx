"use client";

// One thing to build: the steps to tick off, then a test log.

import Link from "next/link";
import { ArrowLeft, Check } from "lucide-react";
import { build, BUILD_POINTS } from "@/lib/lula/little/deck/builds";
import { buildKey, DECK } from "@/lib/lula/little/deck/deck";
import { award, doneOnce, updateLula, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { TestLog, useTries } from "../../test-log";
import { Listen } from "./frame";
import { BuildArt } from "./icons";

export function BuildLab({ id }: { id: string }) {
  const b = build(id)!;
  const { done, steps } = useLula();
  const key = `sd-${b.id}`;
  const ticked = steps[key] ?? [];
  const { tested } = useTries(b.id, b.test);
  const built = ticked.length === b.steps.length;
  const finished = done.includes(buildKey(b.id));
  return (
    <div className="deck" style={{ ["--c" as string]: b.color }}>
      <div className="mx-auto max-w-6xl px-4 pb-16 pt-5 sm:px-6">
        <Link href={`${DECK}/games#builds`} className="deck-round" aria-label="All builds"><ArrowLeft className="h-5 w-5" aria-hidden /></Link>
        <div className="mt-4 grid items-center gap-6 rounded-[2rem] bg-[var(--c)] p-6 text-[#101d38] sm:grid-cols-[1fr_auto] sm:p-9">
          <div>
            <h1 className="text-4xl sm:text-6xl">{b.name}</h1>
            <p className="mt-2 text-xl font-medium">{b.line}</p>
            <p className="mt-3 text-lg"><strong>Time:</strong> {b.mins}</p>
          </div>
          <BuildArt icon={b.icon} className="h-36 w-36 sm:h-52 sm:w-52" />
        </div>
        <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_1.8fr]">
          <section aria-labelledby="need">
            <h2 id="need" className="text-3xl">What you need</h2>
            <ul className="mt-3 grid gap-1.5 text-lg">{b.need.map((x) => <li key={x} className="border-b border-[#2b3b70] py-1.5">{x}</li>)}</ul>
            {b.careful && <p className="mt-4 rounded-2xl bg-[#ffd9cb] p-4 text-lg font-semibold text-[#101d38]">{b.careful}</p>}
          </section>
          <section aria-labelledby="steps">
            <div className="flex items-center gap-3"><h2 id="steps" className="text-3xl">Build it</h2><Listen text={b.steps.join(" ")} label="Read the steps to me" /></div>
            <ol className="mt-3 grid gap-2">
              {b.steps.map((x, i) => {
                const on = ticked.includes(i);
                return (
                  <li key={x}>
                    <button type="button" aria-pressed={on} onClick={() => (sfx.tick(), updateLula((s) => ({ ...s, steps: { ...s.steps, [key]: on ? ticked.filter((k) => k !== i) : [...ticked, i] } })))} className={cn("flex w-full items-start gap-4 rounded-2xl p-4 text-left text-lg", on ? "bg-[#22316a]" : "bg-[#1a2752] hover:bg-[#22316a]")}>
                      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-bold", on ? "bg-[var(--c)] text-[#101d38]" : "ring-2 ring-[#8fa3e6]")}>{on ? <Check className="h-5 w-5" strokeWidth={3.5} aria-label="Done" /> : i + 1}</span>
                      <span className="flex-1 pt-1">{x}</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>
        <section className="mt-12 rounded-[2rem] bg-[#1a2752] p-5 sm:p-8" aria-labelledby="test">
          <h2 id="test" className="text-3xl sm:text-4xl">Test it</h2>
          <TestLog id={b.id} test={b.test} />
        </section>
        <div className="mt-8 grid gap-5 text-lg md:grid-cols-2">
          <p><strong className="block text-xl text-[var(--c)]">Think about it</strong> {b.think}</p>
          <p><strong className="block text-xl text-[var(--c)]">Somebody&apos;s real job</strong> {b.job}</p>
        </div>
        <div className="mt-8" aria-live="polite">
          {finished ? (
            <p className="deck-won font-[family-name:var(--font-pop)] text-2xl font-bold">Built and tested. That&apos;s in your record now.</p>
          ) : (
            <>
              <button type="button" className="deck-btn" disabled={!built || !tested} onClick={() => { if (doneOnce(buildKey(b.id))) award(b.bucket, BUILD_POINTS, { title: b.name, skill: "Build and test" }); sfx.win(); }}>I built it and tested it</button>
              {(!built || !tested) && <p className="mt-3 text-lg text-[#cfd8f5]">Tick every step and test it both ways first.</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
