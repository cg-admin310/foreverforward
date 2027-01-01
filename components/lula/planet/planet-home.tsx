"use client";

// My Planet: each kid's own dashboard in Littles. Their planet fills the top,
// with what every subject has grown on it. Under that is what they were in the
// middle of, today's stars, and things to add. No two kids see the same one.

import Link from "next/link";
import { ArrowRight, Hand, Star } from "lucide-react";
import { Today, useDay } from "@/components/lula/levels";
import { DeckCover } from "@/components/lula/little/deck/book-covers";
import { CaseScene } from "@/components/lula/little/deck/case-art";
import { GameCover } from "@/components/lula/little/deck/covers";
import { Pic } from "@/components/lula/little/pics";
import { SayButton } from "@/components/lula/little/say-button";
import { StageBox } from "@/components/lula/stage-box";
import { TrackStrip } from "@/components/lula/tracks/strip";
import { BUCKETS, type BucketId } from "@/lib/lula/buckets";
import { playerName } from "@/lib/lula/catalog";
import { levelOf, levelPoints } from "@/lib/lula/level";
import { CLUB } from "@/lib/lula/little/club";
import { bookKey, BOOKS, chapterKey } from "@/lib/lula/little/deck/books";
import { CASES } from "@/lib/lula/little/deck/cases";
import { DECK, DECK_GAMES, levelsDone } from "@/lib/lula/little/deck/deck";
import { FACTORY } from "@/lib/lula/little/factory";
import { LITTLE } from "@/lib/lula/little/games";
import type { PicId } from "@/lib/lula/little/pics";
import { RESCUE } from "@/lib/lula/little/rescue";
import { STORE } from "@/lib/lula/little/store";
import { WEATHER } from "@/lib/lula/little/weather";
import { countPlants, GROWS, quietest } from "@/lib/lula/planet";
import { balance } from "@/lib/lula/wallet";
import { cn } from "@/lib/utils";
import { LivesHere, usePlanet } from "./my-planet";
import { PlanetShop } from "./planet-shop";

const PLANT: Partial<Record<BucketId, PicId>> = { words: "flower", science: "tree", talk: "house", mind: "cloud" };
const Crystal = () => (
  <svg viewBox="0 0 100 100" aria-hidden>
    <path d="M50 6 72 34 62 92H38L28 34z" fill="#ff9d86" /><path d="M50 6 72 34H28z" fill="#ffd2c6" /><path d="M50 34h22L62 92H50z" fill="#ff6b4a" />
    <path d="M20 48 32 62 29 92H12L8 62z" fill="#ffb9a8" /><path d="m80 42 12 16-5 34H70l-3-34z" fill="#ff8266" /><path d="M80 42 92 58H67z" fill="#ffd2c6" />
  </svg>
);
interface Quest { to: string; kind: string; name: string; art: React.ReactNode }

export function PlanetHome({ big, tracks }: { big: boolean; /** Their grade has daily tracks. */ tracks: boolean }) {
  const p = usePlanet();
  const { save } = p;
  // The real numbers are on the device. Nothing shows until they load.
  const known = useDay() ? "" : "invisible";
  const { level, into, need } = levelOf(levelPoints(save));
  const games: { id: string; name: string; bucket: BucketId; href: string }[] = big ? DECK_GAMES.map((g) => ({ ...g, href: `${DECK}/games/${g.id}` })) : LITTLE.map((g) => ({ ...g, href: `/lula/little/${g.id}` }));
  const first = (id: BucketId) => games.find((g) => g.bucket === id);
  const next = first(quietest(save.points, games.map((g) => g.bucket)))!;
  const quests = big ? bigQuests(save.done, save.plays, next.id) : littleQuests(p);
  const title = `${playerName(save.name)}'s planet`;
  return (
    <>
      <section className="my-world" aria-labelledby="my-world">
        <div className="my-world-stage"><StageBox {...p.stage} onTap={p.hi} /></div>
        <div className="my-world-in">
          <div className={cn("my-world-words", known)}>
            <h1 id="my-world" className="text-5xl sm:text-7xl">{title}</h1>
            <p className="mt-3 flex items-center gap-4 text-xl font-semibold leading-snug sm:text-2xl">
              <span>{p.says.title}. {p.says.line}</span>
              {!big && <SayButton text={`${title}. ${p.says.title}. ${p.says.line}`} label="Read this to me" />}
            </p>
            <div className="mt-5 flex items-center gap-4">
              <span className="my-world-level"><small>Level</small>{level}</span>
              <div className="min-w-0 flex-1">
                <div className="h-5 overflow-hidden rounded-full bg-[#33457f]" aria-hidden><span className="my-world-fill" style={{ width: `${(100 * into) / need}%` }} /></div>
                <p className="mt-1.5 text-lg">{(need - into).toLocaleString("en-US")} points to level {level + 1}{p.around > 0 && `. ${p.around} ${p.around === 1 ? "moon" : "moons"} so far`}</p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <Link href={next.href} className="deck-btn !min-h-16 !text-2xl">{p.mood === "thirsty" || p.mood === "wilting" ? "Bring it back" : `Grow a ${GROWS[next.bucket].one}`} <ArrowRight className="h-6 w-6" aria-hidden /></Link>
              <button type="button" onClick={p.hi} className="deck-btn deck-btn-line !min-h-16"><Hand className="h-5 w-5" aria-hidden /> Say hi</button>
            </div>
          </div>
          <ul className={cn("pods", known)} aria-label="What you've grown">
            {BUCKETS.map((b, i) => {
              const n = countPlants(save.points[b.id]);
              const g = first(b.id);
              const pod = (
                <>
                  <span className={cn("pod-glass", !n && "is-empty")}>{PLANT[b.id] ? <Pic id={PLANT[b.id]!} /> : <Crystal />}</span>
                  <span className="pod-name"><b>{n ? `${n} ${n === 1 ? GROWS[b.id].one : GROWS[b.id].many}` : b.name}</b><small>{n ? b.name : `Grows ${GROWS[b.id].many}`}</small></span>
                </>
              );
              return (
                <li key={b.id} style={{ ["--c" as string]: b.color, ["--t" as string]: `${-i * 1.1}s` }}>
                  {g ? <Link href={g.href} className="pod">{pod}<span className="sr-only">. Play {g.name}</span></Link> : <div className="pod">{pod}</div>}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <div className="day-sky">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <section aria-labelledby="next-up">
            <h2 id="next-up" className="sync-in text-4xl sm:text-6xl">Up next for you</h2>
            <ul className="quests">
              {quests.map((q) => (
                <li key={q.to}>
                  <Link href={q.to} className="quest">
                    <span className="quest-art">{q.art}</span>
                    <span className="quest-words"><small>{q.kind}</small><b>{q.name}</b></span>
                    <span className="quest-go" aria-hidden><ArrowRight className="h-7 w-7" /></span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <div className="mt-14 space-y-6 sm:mt-20"><Today little />{tracks && <TrackStrip little />}</div>
          <div className="mt-12"><LivesHere p={p} /></div>
          <div className="mt-10 rounded-[2.4rem] bg-[#fffdf5] p-5 sm:p-8"><PlanetShop /></div>
          <p className="mt-8 flex flex-wrap gap-3">
            <Link href="/lula/me" className="little-btn">Change how I look</Link>
            <Link href="/lula/little/rewards" className="little-btn little-btn-plain"><Star className="h-5 w-5 fill-[#ffb92e]" aria-hidden /> <span className={known}>{balance(save).toLocaleString("en-US")} points to spend</span></Link>
          </p>
        </div>
      </div>
    </>
  );
}

/** What a 3rd to 5th grader was doing: a game, a case and a book. */
function bigQuests(done: string[], plays: Record<string, number>, next: string): Quest[] {
  const g = DECK_GAMES.find((x) => plays[x.id] && levelsDone(done, x) < x.levels) ?? DECK_GAMES.find((x) => x.id === next)!;
  const n = levelsDone(done, g);
  const c = CASES.find((x) => !done.includes(x.key));
  const started = (id: string, chapters: unknown[]) => !done.includes(bookKey(id)) && chapters.some((_, i) => done.includes(chapterKey(id, i)));
  const b = BOOKS.find((x) => started(x.id, x.chapters)) ?? BOOKS.find((x) => !done.includes(bookKey(x.id))) ?? BOOKS[0];
  return [
    { to: `${DECK}/games/${g.id}`, kind: n ? `Level ${Math.min(g.levels, n + 1)}` : "New game", name: g.name, art: <GameCover id={g.id} className="h-full w-full" /> },
    c ? { to: `${DECK}/mystery/${c.id}`, kind: "Open case", name: c.title, art: <CaseScene id={c.start[0].art} className="h-full w-full" /> } : { to: `${DECK}/make/comic`, kind: "You solved every case", name: "Draw a comic about it", art: <Door src="/images/lula/deck/comic-studio.webp" /> },
    { to: `${DECK}/library/${b.id}`, kind: started(b.id, b.chapters) ? "Finish your book" : "Your next book", name: b.title, art: <span className="quest-book"><DeckCover b={b} /></span> },
  ];
}
// eslint-disable-next-line @next/next/no-img-element
const Door = ({ src }: { src: string }) => <img src={src} alt="" className="h-full w-full object-cover" />;
/** For kindergarten to 2nd: the three places they've done the least. */
function littleQuests({ robots, rescued, shop, cases, grown }: ReturnType<typeof usePlanet>): Quest[] {
  const at = "/images/lula";
  const all: (Quest & { n: number })[] = [
    { to: FACTORY.href, kind: "Robot Factory", name: robots.length ? "Build another robot" : "Build a robot to live here", art: <Door src={`${at}/factory/door.webp`} />, n: robots.length },
    { to: RESCUE.href, kind: "Mango Rescue", name: rescued.length ? "Rescue another one" : "Rescue a lost robot", art: <Door src={`${at}/rescue/door.webp`} />, n: rescued.length },
    { to: STORE.href, kind: "My store", name: shop ? "Run my store" : "Open a store", art: <Door src={`${at}/store/door.webp`} />, n: shop ? 1 : 0 },
    { to: CLUB.href, kind: "Detective Club", name: cases ? "Solve another case" : "Solve a mystery", art: <Door src={`${at}/club/door.webp`} />, n: cases },
    { to: WEATHER.href, kind: "Weather Machine", name: grown.length ? "Change the weather" : "Make it rain", art: <Door src={`${at}/weather/door.webp`} />, n: grown.length },
  ];
  return all.sort((a, b) => a.n - b.n).slice(0, 3);
}
