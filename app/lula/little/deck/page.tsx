import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DeckBooks } from "@/components/lula/little/deck/book-shelf-big";
import { CaseFiles, OpenCase } from "@/components/lula/little/deck/case-files";
import { CityDoor } from "@/components/lula/little/deck/city-door";
import { ComicDoor } from "@/components/lula/little/deck/comic-door";
import { GameCards, KeepGoing } from "@/components/lula/little/deck/game-cards";
import { BuildArt } from "@/components/lula/little/deck/icons";
import { Today } from "@/components/lula/levels";
import { GradeTabs } from "@/components/lula/little/grade-tabs";
import { BUILDS } from "@/lib/lula/little/deck/builds";
import { DECK } from "@/lib/lula/little/deck/deck";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/deck");
const wide = "mx-auto max-w-7xl px-4 sm:px-6";

export default function DeckPage() {
  return (
    <div className="deck">
      <section className="deck-hero">
        <Image src="/images/lula/deck/deck-hero.webp" alt="Three kids on a deck high over the city: one throws a paper plane, one follows a map and one fixes a robot car" width={1672} height={941} unoptimized priority className="deck-hero-art" />
        <div className={`${wide} deck-hero-words`}>
          <GradeTabs big />
          <h1 className="max-w-2xl text-5xl sm:text-7xl">Sky Deck</h1>
          <p className="mt-4 max-w-lg text-xl font-medium sm:text-2xl">Crack a case. Write code that moves a robot. Read a book where you pick the ending.</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href={`${DECK}/mystery`} className="deck-btn">Solve a mystery <ArrowRight className="h-5 w-5" aria-hidden /></Link>
            <KeepGoing line />
          </div>
        </div>
      </section>

      <div className={`${wide} py-8`}><Today little /></div>

      <section className="case-room" aria-labelledby="mystery">
        <div className={wide}>
          <OpenCase h="h2" />
          <CaseFiles rest />
        </div>
      </section>

      <section className="py-14 sm:py-20" aria-labelledby="city">
        <div className={wide}><CityDoor /></div>
      </section>

      <section className="bg-[#22316a]/50 pt-14 sm:pt-20" aria-labelledby="play">
        <div className={wide}>
          <h2 id="play" className="mb-7 text-4xl sm:text-6xl">Play and make</h2>
          <GameCards />
        </div>
        <div className={`${wide} pb-14 pt-6 sm:pb-20`}>
        <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
            <ComicDoor />
            <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3">
              {[6, 7, 8, 0, 1, 2].map((i) => BUILDS[i]).map((b) => (
                <li key={b.id}>
                  <Link href={`${DECK}/make/${b.id}`} className="build-card" style={{ background: b.color }}>
                    <BuildArt icon={b.icon} className="h-24 w-24 sm:h-28 sm:w-28" />
                    <span className="font-[family-name:var(--font-pop)] text-xl font-bold leading-tight">{b.name}</span>
                  </Link>
                </li>
              ))}
              <li className="col-span-full"><Link href={`${DECK}/games#builds`} className="bot-add w-full justify-center">All {BUILDS.length} things to build</Link></li>
            </ul>
          </div>
        </div>
      </section>

      <section className="bg-[#fff6de] py-14 text-[#101d38] sm:py-20" aria-labelledby="read">
        <div className={wide}>
          <h2 id="read" className="text-4xl sm:text-6xl">Get into a book</h2>
          <p className="mb-9 mt-3 max-w-2xl text-xl">You read it. If a word stops you, tap it, and Sprig will say it.</p>
          <DeckBooks most={6} />
          <Link href={`${DECK}/library`} className="deck-btn deck-btn-navy mt-10">See every book <ArrowRight className="h-5 w-5" aria-hidden /></Link>
        </div>
      </section>

      <section className="know-hero py-14 sm:py-20" aria-labelledby="know">
        <div className={`${wide} grid items-center gap-8 lg:grid-cols-[1fr_1.15fr]`}>
          <div>
            <h2 id="know" className="text-4xl sm:text-6xl">Know before you go</h2>
            <p className="mt-4 max-w-md text-xl leading-snug">Lockers, schedules, group chats. Practice the tricky parts of middle school before you get there.</p>
            <Link href={`${DECK}/know`} className="deck-btn mt-6">Try it out <ArrowRight className="h-5 w-5" aria-hidden /></Link>
          </div>
          <Image src="/images/lula/deck/know-before-you-go.webp" alt="A boy tries a locker while his friend laughs at an upside-down map" width={1280} height={720} unoptimized className="w-full rounded-[1.8rem]" />
        </div>
      </section>
    </div>
  );
}
