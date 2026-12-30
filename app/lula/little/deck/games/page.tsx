import Link from "next/link";
import { Printer } from "lucide-react";
import { GameCards } from "@/components/lula/little/deck/game-cards";
import { BuildArt } from "@/components/lula/little/deck/icons";
import { SHEETS, WHOLE } from "@/lib/lula/little/activities";
import { BUILDS } from "@/lib/lula/little/deck/builds";
import { DECK } from "@/lib/lula/little/deck/deck";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/deck/games");
const wide = "mx-auto max-w-7xl px-4 sm:px-6";
const JUMP: [string, string][] = [["#games", "Games"], ["#comic", "Comic studio"], ["#builds", "Build lab"], ["#print", "Puzzles to print"]];

/** Games and things to make, all on one page. */
export default function PlayAndMakePage() {
  return (
    <div className="deck">
      <div className={`${wide} pt-10 sm:pt-14`}>
        <h1 className="text-5xl sm:text-7xl">Play and make</h1>
        <p className="mt-3 max-w-2xl text-xl text-[#cfd8f5]">No clock and no lives. Get stuck, try something, try something else.</p>
        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-2.5">{JUMP.map(([h, t]) => <a key={h} href={h} className="bot-add">{t}</a>)}</nav>
        <section id="games" className="scroll-mt-20 pt-8" aria-label="Games"><GameCards /></section>
      </div>
      <div id="comic" className={`${wide} scroll-mt-16 pt-14 sm:pt-20`}>
        <h2 className="mb-7 text-4xl sm:text-6xl">Make a comic</h2>
        <Link href={`${DECK}/make/comic`} className="comic-door comic-door-wide group">
          <span className="comic-door-art" aria-hidden>
            {[["center-plaza", "zai-action"], ["tram-stop", "nari-action"], ["arcade-hall", "omarian-action"], ["campus-day", "kairon-action"]].map(([bg, who]) => (
              <span key={who} style={{ backgroundImage: `url(/images/lula/${bg}.webp)` }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/lula/players/${who}.webp`} alt="" />
              </span>
            ))}
          </span>
          <span className="block p-6 text-[#101d38] sm:p-8">
            <span className="block font-[family-name:var(--font-pop)] text-4xl font-bold sm:text-5xl">Comic studio</span>
            <span className="mt-1 block text-xl">Four panels, your story. Drag everybody in, make them talk, then print it.</span>
          </span>
        </Link>
      </div>
      <section id="builds" className={`${wide} scroll-mt-16 py-14 sm:py-20`} aria-labelledby="builds-t">
        <h2 id="builds-t" className="text-4xl sm:text-6xl">The build lab</h2>
        <p className="mb-7 mt-3 max-w-2xl text-xl text-[#cfd8f5]">Build it, test it, change one thing, test it again. Write down your numbers and we&apos;ll draw the chart.</p>
        <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {BUILDS.map((b) => (
            <li key={b.id}>
              <Link href={`${DECK}/make/${b.id}`} className="build-card build-card-big" style={{ background: b.color }}>
                <BuildArt icon={b.icon} className="h-32 w-32 shrink-0" />
                <span>
                  <span className="block font-[family-name:var(--font-pop)] text-3xl font-bold leading-tight">{b.name}</span>
                  <span className="mt-1.5 block text-lg leading-snug">{b.line}</span>
                  <span className="mt-2 block text-base font-bold">{b.mins}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section className="bg-[#22316a] py-14 sm:py-20" aria-labelledby="print">
        <div className={wide}>
          <h2 id="print" className="text-4xl sm:text-5xl">Puzzles to print</h2>
          <p className="mb-6 mt-3 max-w-2xl text-xl text-[#dbe3ff]">For the car, the waiting room or a grown-up who says they&apos;re good at mazes.</p>
          <ul className="flex flex-wrap gap-3">
            {SHEETS.filter((s) => s.bands.includes("g35")).map((s) => (
              <li key={s.id}><Link href={`/lula/little/activities/workbook/${s.id}?grade=3-5`} className="bot-add !min-h-14 !text-lg">{s.name}</Link></li>
            ))}
            <li><Link href={`/lula/little/activities/workbook/${WHOLE}?grade=3-5`} className="deck-btn !min-h-14"><Printer className="h-5 w-5" aria-hidden /> All of them</Link></li>
          </ul>
        </div>
      </section>
    </div>
  );
}
