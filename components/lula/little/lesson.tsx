"use client";

// One class in LULA Littles: pick a lesson, turn a few pages, answer one
// question, then go and do it for real.

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check } from "lucide-react";
import { CLASS_POINTS, lessonKey, littleClass, type LittleClass } from "@/lib/lula/little/classes";
import { hush, say } from "@/lib/lula/little/say";
import { missedOf } from "@/lib/lula/learning";
import { award, doneOnce, markStart, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { shuffle } from "@/lib/lula/little/games";
import { ClassArt } from "./class-art";
import { Pic } from "./pics";
import { SayButton } from "./say-button";
import { Solo } from "./solo";
import { After, Ask, useTries } from "./turns";
import { useTop } from "./use-top";

export function LittleClassPage({ id }: { id: string }) {
  const c = littleClass(id)!;
  const { done } = useLula();
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => hush, []);
  if (at !== null) return <Lesson key={at} c={c} i={at} onLeave={() => setAt(null)} onNext={at < c.lessons.length - 1 ? () => setAt(at + 1) : undefined} />;
  const next = c.lessons.findIndex((_, i) => !done.includes(lessonKey(c.id, i)));
  return (
    <div className="mx-auto max-w-4xl px-4 py-6 sm:px-6 sm:py-10">
      <Link href="/lula/little/activities#learn" className="little-btn little-btn-plain">
        All activities
      </Link>
      <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3 rounded-[2rem] p-6 sm:p-9" style={{ background: c.color }}>
        <Pic id={c.pic} className="h-28 w-28 shrink-0 sm:h-40 sm:w-40" />
        <div className="min-w-60 flex-1">
          <h1 className="text-4xl sm:text-6xl">{c.name}</h1>
          <p className="mt-2 flex items-center gap-3 text-xl">
            {c.line} <SayButton text={`${c.name}. ${c.line} Pick a lesson.`} label="Hear about these lessons" />
          </p>
        </div>
      </div>
      <ol className="mt-6 space-y-4">
        {c.lessons.map((l, i) => {
          const did = done.includes(lessonKey(c.id, i));
          return (
            <li key={l.t}>
              <button type="button" onClick={() => (sfx.tick(), setAt(i))} className="little-card flex min-h-20 w-full items-center gap-5 p-4 text-left sm:p-5">
                <span className={cn("flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl font-bold", did ? "bg-[#2F9E57] text-white" : i === next ? "bg-[var(--gold)]" : "bg-[#F3E6C4]")}>{did ? <Check className="h-8 w-8" strokeWidth={3.5} aria-label="Done" /> : i + 1}</span>
                <span className="flex-1 font-[family-name:var(--font-pop)] text-2xl font-bold leading-tight sm:text-3xl">{l.t}</span>
              </button>
            </li>
          );
        })}
      </ol>
      {next === -1 && <p className="mt-6 rounded-3xl bg-[var(--gold)] p-6 text-center text-2xl font-bold">You finished all three! Your planet loved that.</p>}
    </div>
  );
}

function Lesson({ c, i, onLeave, onNext }: { c: LittleClass; i: number; onLeave: () => void; onNext?: () => void }) {
  const l = c.lessons[i];
  const [first,setFirst] = useState(false);
  const [page, setPage] = useState(0);
  const p = l.pages[page];
  const step = page < l.pages.length ? "read" : page === l.pages.length ? "ask" : "go";
  useEffect(() => {
    if (step === "read") say(page === 0 ? `${l.t}. ${p.say}` : p.say);
    if (step === "go") say(`Now you! ${l.go}`);
  }, [l, p, page, step]);
  const of = l.pages.length + 2;
  const top = useTop<HTMLDivElement>(page);
  return (
    <div ref={top} className="scroll-mt-24 mx-auto flex min-h-[calc(100svh-5rem)] max-w-4xl flex-col px-4 py-5 sm:px-6 sm:py-8">
      <div className="flex items-center gap-4">
        <button type="button" className="little-btn little-btn-plain" onClick={() => (hush(), onLeave())}>
          Back
        </button>
        <div className="flex flex-1 gap-2" role="img" aria-label={`Page ${page + 1} of ${of}`}>
          {Array.from({ length: of }, (_, k) => (
            <span key={k} className={cn("h-4 flex-1 rounded-full", k <= page ? "bg-[var(--gold)]" : "bg-[#F0DFB4]")} />
          ))}
        </div>
      </div>
      <div className="flex flex-1 flex-col justify-center py-6">
        {step === "read" && (
          <article className="little-book" key={page}>
            <div className="flex justify-center rounded-t-3xl px-4 py-7 sm:py-10" style={{ background: c.color }}>
              {p.show ? <ClassArt art={p.show} grow className="h-44 max-w-full sm:h-64" /> : p.solo ? <Solo className="h-40 w-40 sm:h-60 sm:w-60" hop /> : <Pic id={p.pic!} className="little-grow h-40 w-40 sm:h-60 sm:w-60" />}
            </div>
            <div className="p-6 sm:p-10">
              <h1 className={page === 0 ? "mb-2 text-3xl sm:text-4xl" : "sr-only"}>{l.t}</h1>
              <p className="min-h-24 text-2xl leading-relaxed sm:text-3xl sm:leading-relaxed">{p.say}</p>
              <div className="mt-5 flex items-center justify-between gap-3">
                <SayButton text={p.say} label="Read this page to me" />
                <button type="button" className="little-btn" onClick={() => (sfx.tick(), markStart(`l:${c.id}:${i}`, page + 2, of), setPage(page + 1))}>
                  Next
                </button>
              </div>
            </div>
          </article>
        )}
        {step === "ask" && <Question l={l} onNext={correct => { setFirst(correct); markStart(`l:${c.id}:${i}`, page + 2, of); setPage(page + 1); }} />}
        {step === "go" && (
          <div className="little-card p-6 text-center sm:p-10">
            <Solo className="mx-auto h-36 w-36 sm:h-48 sm:w-48" hop />
            <h1 className="mt-3 text-4xl sm:text-5xl">Now you!</h1>
            <p className="mx-auto mt-4 max-w-2xl text-2xl leading-relaxed">{l.go}</p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
              <SayButton text={l.go} label="Hear what to do" />
              <button
                type="button"
                className="little-btn little-btn-gold"
                onClick={() => {
                  award(c.bucket, doneOnce(lessonKey(c.id, i)) ? CLASS_POINTS : 0, { title:l.t, skill:c.name, mode:"First try", right:Number(first), of:1, ...missedOf(first ? [] : [l.ask]) });
                  markStart(`l:${c.id}:${i}`, 0, of);
                  sfx.win();
                  hush();
                  if (onNext) onNext();
                  else onLeave();
                }}
              >
                {onNext ? "I'm on it! Next lesson" : "I'm on it! All done"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function Question({ l, onNext }: { l: LittleClass["lessons"][number]; onNext: (first:boolean) => void }) {
  const [shown] = useState(() => shuffle(Math.random, l.options.map((text, i) => ({ text, right: i === 0, art: l.art?.[i] }))));
  const [out, setOut] = useState<string[]>([]);
  const t = useTries();
  return (
    <div>
      {l.see && (
        <div className="mb-5 flex justify-center">
          <ClassArt art={l.see} className="h-36 max-w-full sm:h-48" />
        </div>
      )}
      <Ask text={l.ask} />
      <ul className={cn("mx-auto mt-7 grid gap-4", l.art ? "max-w-4xl sm:grid-cols-3" : "max-w-2xl")}>
        {shown.map((o) => (
          <li key={o.text} className="relative">
            <button
              type="button"
              disabled={!!t.good || out.includes(o.text)}
              onClick={() => {
                if (o.right) return t.answer(true, l.why);
                setOut([...out, o.text]);
                t.answer(false, "Not that one. Try again!");
              }}
              className={cn("little-card min-h-20 w-full text-left text-xl font-bold leading-tight sm:text-2xl", o.art ? "flex h-full items-center gap-4 p-4 pr-20 sm:flex-col sm:items-stretch sm:p-5 sm:pb-16 sm:text-center" : "p-5 pr-24", out.includes(o.text) && "opacity-40", t.good && o.right && "!bg-[var(--gold)]")}
            >
              {o.art && <ClassArt art={o.art} className="h-24 w-36 shrink-0 sm:mx-auto sm:h-32 sm:w-full" />}
              <span>{o.text}</span>
            </button>
            <span className={cn("absolute right-3", o.art ? "top-1/2 -translate-y-1/2 sm:bottom-3 sm:left-1/2 sm:right-auto sm:top-auto sm:-translate-x-1/2 sm:translate-y-0" : "top-1/2 -translate-y-1/2")}>
              <SayButton text={o.text} label={`Hear: ${o.text}`} />
            </span>
          </li>
        ))}
      </ul>
      <After good={t.good} text={t.text} last={false} onNext={()=>onNext(out.length===0)} />
    </div>
  );
}
