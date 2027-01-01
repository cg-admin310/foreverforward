"use client";

// A chapter book the kid reads on their own. Sprig stays out of the way until a
// word is tapped, then says that word and, if it's a hard one, what it means.

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, Volume2, X } from "lucide-react";
import { bookKey, BOOKS, chapterKey, deckBook, minutes, type Ask, type DeckBook } from "@/lib/lula/little/deck/books";
import { DECK } from "@/lib/lula/little/deck/deck";
import { hush, say } from "@/lib/lula/little/say";
import { missedOf } from "@/lib/lula/learning";
import { isName, namesIn } from "@/lib/lula/little/heard";
import { wordId } from "@/lib/lula/little/word-list";
import { award, doneOnce, markStart, noteWords, useLula } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { DeckCover } from "./book-covers";

const SIZES = ["text-lg sm:text-xl", "text-xl sm:text-2xl", "text-2xl sm:text-3xl"];
const bare = (w: string) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, "");
/** In a fixed order that doesn't give the answer away. */
const mix = (list: string[]) => list.map((t, i) => ({ t, right: i === 0 })).sort((a, b) => ((a.t.length * 7) % 11) - ((b.t.length * 7) % 11));

export function BookReader({ id }: { id: string }) {
  const b = deckBook(id)!;
  const { done } = useLula();
  /** null is the cover. */
  const [at, setAt] = useState<number | null>(null);
  const [size, setSize] = useState(1);
  const top = useRef<HTMLDivElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) top.current?.scrollIntoView({ block: "start" });
    moved.current = true;
    return hush;
  }, [at]);
  const go = (i: number | null) => (sfx.tick(), setAt(i));
  const next = b.choose ? 0 : Math.max(0, b.chapters.findIndex((_, i) => !done.includes(chapterKey(id, i))));
  const started = !b.choose && next > 0;
  return (
    <div className="deck book-room" ref={top}>
      <div className="mx-auto max-w-6xl scroll-mt-20 px-4 pb-24 pt-5 sm:px-6">
        <div className="flex items-center gap-3">
          {at === null ? (
            <Link href={`${DECK}/library`} className="deck-round" aria-label="All books"><ArrowLeft className="h-5 w-5" aria-hidden /></Link>
          ) : (
            <button type="button" onClick={() => go(null)} className="deck-round" aria-label="Back to the cover"><ArrowLeft className="h-5 w-5" aria-hidden /></button>
          )}
          {at !== null && (
            <>
              <p className="min-w-0 flex-1 truncate font-[family-name:var(--font-pop)] text-xl font-bold sm:text-2xl">{b.title}</p>
              <button type="button" disabled={size === 0} onClick={() => setSize(size - 1)} className="deck-round text-base font-bold" aria-label="Smaller words">A</button>
              <button type="button" disabled={size === 2} onClick={() => setSize(size + 1)} className="deck-round text-2xl font-bold" aria-label="Bigger words">A</button>
            </>
          )}
        </div>
        {at === null ? (
          <div className="mt-6 grid items-start gap-8 sm:grid-cols-[minmax(0,20rem)_1fr] lg:gap-14">
            <DeckCover b={b} className="max-sm:mx-auto max-sm:max-w-64" />
            <div>
              <p className="text-lg font-bold text-[#ffc542]">{b.kind}</p>
              <h1 className="mt-1 text-4xl sm:text-6xl">{b.title}</h1>
              <p className="mt-3 max-w-xl text-xl leading-snug text-[#dbe3ff] sm:text-2xl">{b.about}</p>
              <button type="button" className="deck-btn mt-6" onClick={() => go(next)}>{started ? `Keep reading: chapter ${next + 1}` : "Start reading"} <ArrowRight className="h-5 w-5" aria-hidden /></button>
              <p className="mt-4 text-lg text-[#cfd8f5]">About {minutes(b)} minutes{b.choose ? " each time. It has three endings." : "."}</p>
              {b.chapters.length > 1 && !b.choose && (
                <ol className="mt-7 max-w-xl divide-y-2 divide-[#2b3b70] border-y-2 border-[#2b3b70]" aria-label="Chapters">
                  {b.chapters.map((c, i) => (
                    <li key={c.t}>
                      <button type="button" onClick={() => go(i)} className="flex min-h-14 w-full items-center gap-4 rounded-lg px-2 py-2 text-left text-xl font-semibold hover:bg-[#1f2d61]">
                        <span className="w-6 shrink-0 text-[#ffc542] tabular-nums">{i + 1}</span><span className="flex-1">{c.t}</span>
                        {done.includes(chapterKey(id, i)) && <Check className="h-6 w-6 text-[#4fd8c4]" strokeWidth={3.5} aria-label="Read" />}
                      </button>
                    </li>
                  ))}
                </ol>
              )}
              <SprigNote className="mt-7" />
            </div>
          </div>
        ) : (
          <Chapter key={at} b={b} i={at} size={SIZES[size]} go={go} />
        )}
      </div>
    </div>
  );
}

export function SprigNote({ className }: { className?: string }) {
  return (
    <p className={cn("flex max-w-xl items-center gap-4 text-lg leading-snug", className)}>
      <Image src="/images/lula/solo/sprig.webp" alt="" width={420} height={420} unoptimized className="h-16 w-16 shrink-0 object-contain" />
      <span><strong>Stuck on a word? Tap it.</strong> Sprig will say it for you.</span>
    </p>
  );
}

function Chapter({ b, i, size, go }: { b: DeckBook; i: number; size: string; go: (i: number | null) => void }) {
  const c = b.chapters[i];
  const last = b.choose ? !c.pick : i === b.chapters.length - 1;
  /** Which word Sprig is helping with: its place in the chapter. */
  const [on, setOn] = useState(-1);
  const [firsts,setFirsts] = useState(0);
  const [missed,setMissed] = useState<string[]>([]);
  const { done } = useLula();
  const tapped = useRef(new Set<string>());
  const [helps,setHelps] = useState(0);
  const [asked, setAsked] = useState(0);
  const [over, setOver] = useState(false);
  const words = useMemo(() => {
    let n = 0;
    return c.text.map((p) => p.split(/\s+/).map((w) => ({ w, n: n++ })));
  }, [c]);
  const flat = useMemo(() => words.flat(), [words]);
  const page = useRef<HTMLDivElement>(null);
  const word = on < 0 ? "" : bare(flat[on].w);
  const help = useCallback((n: number) => {
    const w = bare(flat[n]?.w ?? "");
    if (!w) return;
    setHelps(x=>x+1);
    setOn(n);
    say(w, true);
  }, [flat]);
  // Arrow keys walk from word to word, so it works without a mouse.
  const keys = (e: React.KeyboardEvent) => {
    if (e.key === "Escape") return setOn(-1);
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step && e.key !== "Enter") return;
    e.preventDefault();
    if (!step) return help(Math.max(0, on));
    let n = on < 0 ? (step > 0 ? 0 : flat.length - 1) : on + step;
    while (n >= 0 && n < flat.length && !bare(flat[n].w)) n += step;
    if (n < 0 || n >= flat.length) return;
    help(n);
    page.current?.querySelector(`[data-n="${n}"]`)?.scrollIntoView({ block: "nearest" });
  };
  /** A tap says they want this word. Walking past it with the arrow keys doesn't. */
  const tap = (n: number) => {
    const w = bare(flat[n]?.w ?? "");
    if (w && !tapped.current.has(w) && !isName(w, namesIn(c.text))) noteWords([[wordId("r", w), "help"]]);
    tapped.current.add(w);
    help(n);
  };
  const finish = (right:number, wrong:string[]) => {
    const read = b.chapters.filter((_, k) => k === i || done.includes(chapterKey(b.id, k))).length;
    markStart(`c:${b.id}`, read === b.chapters.length ? 0 : read, b.chapters.length);
    award("words", doneOnce(chapterKey(b.id, i)) ? 10 : 0, { title: b.title, skill: "Reading comprehension", level:"Grades 3–5 · Chapter "+(i+1), mode:"First tries", right, of:c.asks?.length, hints:helps, ...missedOf(wrong) });
    if (last && doneOnce(bookKey(b.id))) award("words", 20, { title: b.title, skill: "Book finished", mode:"Bonus" });
    if (last) sfx.win();
    setOver(true);
  };
  useEffect(() => {
    // An ending has no question, so reaching it counts.
    if (!b.choose) return;
    doneOnce(chapterKey(b.id, i));
    if (last && doneOnce(bookKey(b.id))) award("words", 40, { title: b.title, skill: "Book finished" });
  }, [b, i, last]);
  const more = BOOKS[(BOOKS.indexOf(b) + 1) % BOOKS.length];
  const ask = c.asks?.[asked];
  return (
    <article className="mx-auto mt-5 max-w-3xl">
      <div className="book-page">
        {!b.choose && b.chapters.length > 1 && <p className="text-lg font-bold text-[#a4501f]">Chapter {i + 1} of {b.chapters.length}</p>}
        <h1 className="mt-1 text-4xl sm:text-5xl">{c.t}</h1>
        <div ref={page} role="group" tabIndex={0} aria-label="The story. Tap a word, or move with the arrow keys, to hear it." onKeyDown={keys} onClick={(e) => { const n = (e.target as HTMLElement).closest<HTMLElement>("[data-n]")?.dataset.n; if (n) tap(Number(n)); }} className={cn("book-words mt-6", size)}>
          {words.map((p, k) => <p key={k}>{p.map(({ w, n }) => <span key={n}><span data-n={n} className={on === n ? "is-on" : undefined}>{w}</span> </span>)}</p>)}
        </div>
      </div>
      {c.pick ? (
        <div className="mt-6 grid gap-3" role="group" aria-label="What do you do?">
          <p className="font-[family-name:var(--font-pop)] text-2xl font-bold sm:text-3xl">What do you do?</p>
          {c.pick.map((o) => <button key={o.t} type="button" className="book-choice" onClick={() => go(o.to)}>{o.t} <ArrowRight className="h-6 w-6 shrink-0" aria-hidden /></button>)}
        </div>
      ) : b.choose ? (
        <div className="mt-6 flex flex-wrap gap-3">
          <button type="button" className="deck-btn" onClick={() => go(0)}>Find another ending</button>
          <Link href={`${DECK}/library`} className="deck-btn deck-btn-line">Pick another book</Link>
        </div>
      ) : over ? (
        <div className="deck-won lula-pop mt-6" role="status">
          <p className="font-[family-name:var(--font-pop)] text-3xl font-bold">{last ? "You finished it" : "Nice reading"}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            {last ? (
              <><Link href={`${DECK}/library/${more.id}`} className="deck-btn deck-btn-navy">Next book: {more.title}</Link><Link href={`${DECK}/library`} className="deck-btn deck-btn-line">All books</Link></>
            ) : (
              <button type="button" className="deck-btn deck-btn-navy" onClick={() => go(i + 1)}>Chapter {i + 2}: {b.chapters[i + 1].t} <ArrowRight className="h-5 w-5" aria-hidden /></button>
            )}
          </div>
        </div>
      ) : (
        ask && <Question key={asked} a={ask} last={asked === c.asks!.length - 1} onNext={first => {
          const score = firsts + Number(first);
          const wrong = first ? missed : [...missed, ask.q];
          if (asked < c.asks!.length - 1) { setFirsts(score); setMissed(wrong); setAsked(asked + 1); }
          else finish(score, wrong);
        }} />
      )}
      {word && (
        <div className="sprig-help lula-pop" key={on} role="status">
          <Image src="/images/lula/solo/sprig.webp" alt="" width={420} height={420} unoptimized className="h-20 w-20 shrink-0 object-contain" />
          <p className="min-w-0 flex-1"><strong className="block break-words font-[family-name:var(--font-pop)] text-3xl leading-tight">{word}</strong>{b.words[word.toLowerCase()] && <span className="mt-0.5 block text-lg leading-snug">{b.words[word.toLowerCase()]}</span>}</p>
          <button type="button" className="deck-round" aria-label="Say it again" onClick={() => say(word, true)}><Volume2 className="h-6 w-6" aria-hidden /></button>
          <button type="button" className="deck-round !bg-transparent !text-[#101d38]" aria-label="Thanks, Sprig" onClick={() => setOn(-1)}><X className="h-6 w-6" aria-hidden /></button>
        </div>
      )}
    </article>
  );
}

function Question({ a, last, onNext }: { a: Ask; last: boolean; onNext: (first:boolean) => void }) {
  const [out, setOut] = useState<string[]>([]);
  const [got, setGot] = useState(false);
  return (
    <section className="case-page mt-6 p-5 sm:p-8" aria-live="polite">
      <h2 className="text-2xl sm:text-3xl">{a.q}</h2>
      <ul className="mt-4 grid gap-2.5">
        {mix(a.options).map((o) => <li key={o.t}><button type="button" disabled={got || out.includes(o.t)} onClick={() => (o.right ? (sfx.right(), setGot(true)) : (sfx.wrong(), setOut([...out, o.t])))} className={cn("case-pick", got && o.right && "is-right")}>{o.t}</button></li>)}
      </ul>
      {got ? <><p className="lula-pop mt-4 text-xl">{a.why}</p><button type="button" className="deck-btn deck-btn-navy mt-5" onClick={()=>onNext(out.length===0)}>{last ? "Done" : "Next question"}</button></> : out.length > 0 && <p className="mt-4 text-lg font-semibold">Not that one. It&apos;s fine to scroll up and look.</p>}
    </section>
  );
}
