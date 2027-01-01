"use client";

// One book from the Library. Sprig reads it, or the kid does, and any word can
// be tapped to hear it. Finishing it plants a flower, the same as a game.

import Image from "next/image";
import Link from "next/link";
import { Mic, Square } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { missedOf } from "@/lib/lula/learning";
import { bare, isName, namesIn, wordsOn } from "@/lib/lula/little/heard";
import { useListen, useWay, type Way } from "@/lib/lula/little/listen";
import { hush, say } from "@/lib/lula/little/say";
import { wordId, type WordId, type WordNote } from "@/lib/lula/little/word-list";
import { littleGame, POINTS_EACH } from "@/lib/lula/little/games";
import { book, LIBRARY, STORY_GAME, type Book } from "@/lib/lula/little/library";
import { award, finishReading, countPlay, markStart, noteWords, saveBest, useSaveStatus, syncNow } from "@/lib/lula/progress";
import { sfx } from "@/lib/lula/sound";
import { cn } from "@/lib/utils";
import { Dots } from "./play";
import { Pic } from "./pics";
import { SayButton } from "./say-button";
import { PaperScene } from "./scene";
import { Question } from "./story";
import { useTop } from "./use-top";

/** Every name in every book. In some books a name only starts sentences, so one book can't tell. */
const NAMES = namesIn(LIBRARY.flatMap((b) => [...b.pages, ...(b.easy ?? []), ...(b.long ?? [])]));

type Level = "easy" | "pages" | "long";
const LEVELS: [Level, string][] = [["easy", "Shorter words"], ["pages", "Just right"], ["long", "Bigger words"]];
type Who = "sprig" | "me";

/** One page read out loud: every word on it, which were heard, and which weren't the first time. */
type Aloud = { of: number; heard: number; tricky: string[] };

export function BookPlayer({ id, mayListen }: { id: string; /** Their parent said yes to the browser's own speech service. */ mayListen: boolean }) {
  const b = book(id)!;
  const [helps, setHelps] = useState(0);
  const [who, setWho] = useState<Who | null>(null);
  const [level, setLevel] = useState<Level>("pages");
  const [page, setPage] = useState(0);
  const [ask, setAsk] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const [done, setDone] = useState(false);
  useEffect(() => hush, []);
  const top = useTop<HTMLDivElement>(done ? "done" : ask);
  const pages = b[level] ?? b.pages;
  const names = namesIn(pages);
  const way = useWay();
  const aloud = useRef<Record<number, Aloud>>({});
  const onAloud = (p: number, a: Aloud) => {
    const had = aloud.current[p];
    aloud.current[p] = { of: a.of, heard: Math.max(a.heard, had?.heard ?? 0), tricky: had?.tricky ?? a.tricky };
  };
  /** Words noted in this reading. Once one is tapped or missed, getting it right after that isn't "without help". */
  const noted = useRef(new Map<WordId, WordNote>());
  const onWords = (list: [string, WordNote][]) => {
    const fresh = list.flatMap(([w, note]): [WordId, WordNote][] => {
      const id = wordId("r", bare(w));
      const had = noted.current.get(id);
      if (isName(w, NAMES) || (had && (had !== "right" || note === "right"))) return [];
      noted.current.set(id, note);
      return [[id, note]];
    });
    noteWords(fresh);
  };
  const [missed, setMissed] = useState<string[]>([]);
  const turn = (p: number) => {
    if (p > page) markStart(`b:${id}`, p + 1, pages.length);
    setPage(p);
  };

  function open(w: Who) {
    sfx.tick();
    setHelps(0);
    aloud.current = {};
    noted.current = new Map();
    setMissed([]);
    setWho(w);
    setPage(0);
    setAsk(null);
    setRight(0);
    setDone(false);
  }
  function answered(first: boolean) {
    const n = right + (first ? 1 : 0);
    setRight(n);
    const wrong = first ? missed : [...missed, b.asks[ask!].say];
    setMissed(wrong);
    if (ask! < b.asks.length - 1) return setAsk(ask! + 1);
    const points = n * POINTS_EACH + 5;
    const work = {title:b.title, skill:"Reading comprehension", level:b.practice ? (b.shelf==="second"?"Grade 2":"Grade 1") : level, mode:who === "me" ? "Read by me" : "Sprig read", hints:helps, right:n, of:b.asks.length, ...readAloud(Object.values(aloud.current), pages.length), ...missedOf(wrong)};
    markStart(`b:${id}`, 0, pages.length);
    if (b.practice && who) finishReading(id, who, n, points, work);
    else {
      award(littleGame(STORY_GAME)!.bucket, points, work);
      countPlay(STORY_GAME);
      saveBest(STORY_GAME, n);
    }
    sfx.win();
    say("The end! A flower grew.");
    setDone(true);
  }
  const shelf = LIBRARY.filter((x) => x.shelf !== "g35");
  const next = shelf[(shelf.indexOf(b) + 1) % shelf.length];

  return (
    <div ref={top} className="story-room scroll-mt-24">
      <div className="mx-auto flex min-h-[calc(100svh-5rem)] max-w-6xl flex-col px-4 py-5 sm:px-6 sm:py-8">
        <div className="flex items-center gap-4">
          <Link href="/lula/little/library" className="little-btn little-btn-plain shrink-0" onClick={hush}>
            All books
          </Link>
          {who && !done && (
            <button type="button" className="ml-auto min-h-12 px-2 text-lg font-bold underline underline-offset-4" onClick={() => (hush(), setWho(null))}>
              {who === "sprig" ? "Sprig is reading" : "I'm reading"}. Change
            </button>
          )}
        </div>
        <div className="flex flex-1 flex-col justify-center py-6">
          {done ? (
            <div className="text-center">
              <div className="flex items-end justify-center">
                <Sprig className="pip-hop h-36 w-36" />
                <Pic id="flower" className="little-grow h-44 w-44" />
              </div>
              <h1 className="mt-4 text-5xl sm:text-6xl">The end!</h1>
              <p className="mt-2 text-2xl">A new flower grew at the Library.</p>
              {b.practice && <p className="mt-3 text-xl font-bold">+{right * POINTS_EACH + 5} planet points • {right} of {b.asks.length} right on the first try</p>}
              {b.practice && <ReadingSaved />}
              {b.practice && <p className="mx-auto mt-4 max-w-lg text-xl">{b.practice}</p>}
              <div className="mt-8 flex flex-wrap justify-center gap-4">
                <Link href={`/lula/little/library/${next.id}`} className="little-btn">Next: {next.title}</Link>
                <button type="button" className="little-btn little-btn-plain" onClick={() => (setWho(null), setDone(false))}>Read it again</button>
              </div>
            </div>
          ) : who === null ? (
            <Cover b={b} level={level} setLevel={setLevel} onOpen={open} />
          ) : ask !== null ? (
            <>
              <Dots at={ask} of={b.asks.length} />
              <Question key={ask} a={b.asks[ask]} last={ask === b.asks.length - 1} onNext={answered} />
            </>
          ) : (
            <Page key={`${page}${level}`} b={b} text={pages[page]} page={page} of={pages.length} who={who} way={way} mayListen={mayListen} names={names} onAloud={onAloud} onWords={onWords} onHelp={() => setHelps(h=>h+1)} onPage={turn} onAsk={() => (setRight(0), setAsk(0))} />
          )}
        </div>
      </div>
    </div>
  );
}

/** What goes on the record: counts, and a few of the book's own words to practice. */
function readAloud(pages: Aloud[], all: number) {
  if (!pages.length) return {};
  const sum = (k: "of" | "heard") => pages.reduce((n, p) => n + p[k], 0);
  const tricky = [...new Set(pages.flatMap((p) => p.tricky.map((w) => w.toLowerCase())))].slice(0, 6).join(", ").slice(0, 96);
  return { heard: sum("heard"), heardOf: sum("of"), aloud: pages.length, pages: all, ...(tricky ? { tricky } : {}) };
}

function ReadingSaved() {
  const status = useSaveStatus();
  return <p role="status" className="mt-3 text-lg">
    {status === "guest" ? "Reading as a guest. Sign in before reading to save to your account."
      : status === "saving" ? "Saving to your account…"
      : status === "saved" ? "Saved to your account."
      : <>We’ll try to save again. <button type="button" className="font-bold underline" onClick={() => void syncNow()}>Try now</button></>}
  </p>;
}

const Sprig = ({ className }: { className?: string }) => <Image src="/images/lula/solo/sprig.webp" alt="" width={420} height={420} unoptimized className={cn("object-contain", className)} />;

function Cover({ b, level, setLevel, onOpen }: { b: Book; level: Level; setLevel: (l: Level) => void; onOpen: (w: Who) => void }) {
  return (
    <div className="grid items-center gap-8 lg:grid-cols-[1.25fr_1fr] lg:gap-12">
      <div className="book-cover" style={{ background: b.color }}>
        <PaperScene art={b.cover} className="block w-full rounded-2xl" />
      </div>
      <div>
        <h1 className="text-5xl sm:text-6xl">{b.title}</h1>
        <p className="mt-3 flex items-center gap-4 text-2xl leading-snug">
          <span className="flex-1">{b.about}</span>
          <SayButton text={`${b.title}. ${b.about} Do you want Sprig to read it, or do you want to read it?`} label="Hear about this book" />
        </p>
        {b.easy && b.long && (
          <div role="group" aria-label="Pick your words" className="mt-6 grid grid-cols-3 gap-1.5 rounded-3xl bg-[#fffdf5] p-1.5">
            {LEVELS.map(([l, name]) => (
              <button key={l} type="button" aria-pressed={level === l} onClick={() => (setLevel(l), say(name))} className={cn("min-h-14 rounded-[1.2rem] px-2 text-lg font-bold leading-tight", level === l ? "bg-[#101d38] !text-white" : "hover:bg-[#ffe9b8]")}>
                {name}
              </button>
            ))}
          </div>
        )}
        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
          <button type="button" className="little-btn little-btn-gold" onClick={() => onOpen("sprig")}>Sprig reads it</button>
          <button type="button" className="little-btn" onClick={() => onOpen("me")}>I&apos;ll read it</button>
        </div>
        {b.practice && <p className="mt-4 text-xl">Finish for 5 planet points. Get {POINTS_EACH} more for each answer you get right on the first try.</p>}
        <p className="mt-4 text-lg">{b.pages.length} pages. Stuck on a word? Tap it.</p>
      </div>
    </div>
  );
}

function Page({ b, text, page, of, who, way, mayListen, names, onAloud, onWords, onHelp, onPage, onAsk }: { way: Way | null | undefined; mayListen: boolean; names: Set<string>; onAloud: (page: number, a: Aloud) => void; onWords: (list: [string, WordNote][]) => void; onHelp:()=>void; b: Book; text: string; page: number; of: number; who: Who; onPage: (p: number) => void; onAsk: () => void }) {
  // Where the voice is, in letters. Some devices don't say, and then nothing lights up.
  const [at, setAt] = useState(-1);
  /** Sprig read the page first, so saying it back isn't reading it without help. */
  const modeled = useRef(false);
  const read = () => { modeled.current = true; onHelp(); say(text, true, setAt); };
  useEffect(() => {
    if (who === "sprig") say(text, true, setAt);
    return hush;
  }, [text, who]);
  const last = page === of - 1;
  /** They tapped a word while it was listening, so the word is what they want to hear. */
  const tapping = useRef(false);
  const words = useMemo(() => wordsOn(text), [text]);
  const told = useCallback((got: boolean[], upTo: number, left: boolean) => {
    const real = words.filter((w) => w.sound);
    const heard = words.filter((w, i) => w.sound && got[i]);
    const missed = words.filter((_, i) => i < upTo && !got[i]);
    if (!heard.length) return;
    onAloud(page, { of: real.length, heard: heard.length, tricky: missed.map((w) => bare(w.text)) });
    onWords([...missed.map((w): [string, WordNote] => [w.text, "miss"]), ...(modeled.current ? [] : heard.map((w): [string, WordNote] => [w.text, "right"]))]);
    if (left || tapping.current) return void (tapping.current = false);
    const all = heard.length === real.length;
    if (all) sfx.win();
    say(all ? "You read every word!" : missed.length ? "Good reading! Try the words with dots." : "Good reading! Keep going.");
  }, [words, page, onAloud, onWords]);
  const ears = useListen(words, names, way, told);
  const missing = ears.got.filter((x, i) => !x && i < ears.upTo).length;
  const all = ears.got.every(Boolean);
  return (
    <article className="little-book mx-auto grid w-full overflow-hidden lg:grid-cols-[1.35fr_1fr]">
      <PaperScene art={b.art[page]} cover className="h-full w-full max-lg:aspect-[5/3] lg:min-h-[30rem]" />
      <div className="flex flex-col p-5 sm:p-8">
        <h1 className="sr-only">{b.title}</h1>
        <p className="flex-1 content-center text-[1.7rem] leading-relaxed sm:text-4xl sm:leading-relaxed">
          {words.map((m, i) => {
            const lit = at >= m.at && at < m.at + m.text.length;
            const mark = ears.state === "off" || ears.state === "getting" ? null : ears.got[i] ? "is-heard" : ears.state === "done" && i < ears.upTo ? "is-missed" : null;
            return (
              <span key={m.at}>
                <button type="button" aria-label={mark === "is-missed" ? `${m.text} (try this one)` : undefined} className={cn("story-word", mark, lit && "is-lit")} onClick={() => { onHelp(); if (mark !== "is-heard") onWords([[m.text, "help"]]); tapping.current = ears.state === "on"; ears.stop(); say(m.text.replace(/[^\w'-]/g, ""), true); }}>
                  {m.text}
                </button>{" "}
              </span>
            );
          })}
        </p>
        {who === "me" && way && (way !== "service" || mayListen) && (
          <div className="mt-6">
            {ears.state === "on" ? (
              <button type="button" className="little-btn ears-on w-full gap-3" onClick={ears.finish}>
                <Square className="h-6 w-6 fill-current" aria-hidden /> I&apos;m done
              </button>
            ) : (
              <button type="button" className="little-btn little-btn-gold w-full gap-3" disabled={ears.state === "getting"} onClick={() => (setAt(-1), void ears.start())}>
                <Mic className="h-7 w-7" aria-hidden /> {ears.state === "getting" ? "Getting ready…" : ears.state === "done" ? (all ? "Read it again" : missing ? "Try again" : "Keep reading") : "Read it to Sprig"}
              </button>
            )}
            <p role="status" className="mt-3 min-h-8 text-center text-xl font-bold">
              {ears.trouble ?? (ears.state === "on" ? "I'm listening. Read out loud!" : ears.state === "getting" ? "Sprig is learning to listen. This can take a minute." : ears.state === "done" ? (missing ? `Good reading! Tap ${missing === 1 ? "the word" : "the words"} with dots to hear ${missing === 1 ? "it" : "them"}.` : all ? "You read every word!" : "Good reading! Keep going.") : "")}
            </p>
          </div>
        )}
        {who === "me" && way === "service" && !mayListen && <p className="mt-6 text-center text-lg">Want Sprig to listen? Ask your grown-up to switch it on.</p>}
        <div className="mt-6 flex items-center justify-between">
          <button type="button" disabled={ears.state === "on"} onClick={read} className="flex min-h-14 items-center gap-2 text-lg font-bold">
            <Sprig className="h-14 w-14" /> Read this page
          </button>
          <span className="text-lg font-bold tabular-nums">{page + 1} of {of}</span>
        </div>
        <div className="mt-4 grid grid-cols-[auto_1fr] gap-3">
          <button type="button" className="little-btn little-btn-plain !min-h-[60px]" disabled={page === 0} onClick={() => onPage(page - 1)}>Back</button>
          <button type="button" className="little-btn" onClick={() => (last ? onAsk() : onPage(page + 1))}>{last ? "Talk about it" : "Next page"}</button>
        </div>
      </div>
    </article>
  );
}
