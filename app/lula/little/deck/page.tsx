import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { DeckBooks } from "@/components/lula/little/deck/book-shelf-big";
import { CaseFiles, OpenCase } from "@/components/lula/little/deck/case-files";
import { CityDoor } from "@/components/lula/little/deck/city-door";
import { KeepGoing } from "@/components/lula/little/deck/game-cards";
import { GameReel } from "@/components/lula/little/deck/game-reel";
import { Today } from "@/components/lula/levels";
import { GradeTabs } from "@/components/lula/little/grade-tabs";
import { DECK } from "@/lib/lula/little/deck/deck";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/deck");
const wide = "mx-auto max-w-7xl px-4 sm:px-6";

export default function DeckPage() {
  return (
    <div className="deck">
      <section className="deck-hero">
        {/* Three layers: the sky, what flies through it, and everything on the deck in front. */}
        {/* eslint-disable @next/next/no-img-element */}
        <div className="deck-hero-art">
          <Image src="/images/lula/deck/deck-hero-sky.webp" alt="" width={1672} height={941} unoptimized priority />
          <span aria-hidden className="sky-cross is-airship"><img src="/images/lula/deck/sky/airship.webp" alt="" /></span>
          <span aria-hidden className="sky-cross is-drone"><img src="/images/lula/deck/sky/drone.webp" alt="" /></span>
          <span aria-hidden className="deck-throw"><img src="/images/lula/deck/sky/plane.webp" alt="" /></span>
          <Image src="/images/lula/deck/deck-hero-front.webp" alt="Three kids on a deck high over the city: one throws a paper plane, one follows a map and one fixes a robot car" width={1672} height={941} unoptimized priority className="absolute inset-0" />
        </div>
        {/* eslint-enable @next/next/no-img-element */}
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

      <section className="reel-room" aria-labelledby="play">
        <div className={wide}>
          <div className="sync-in mb-8 flex flex-wrap items-end justify-between gap-5">
            <h2 id="play" className="text-5xl sm:text-7xl">Play a game</h2>
            <Link href={`${DECK}/games`} className="deck-btn">See all activities <ArrowRight className="h-5 w-5" aria-hidden /></Link>
          </div>
          <GameReel />
        </div>
      </section>

      <CityDoor />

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

      <section className={`${wide} py-12 text-lg leading-relaxed`} aria-labelledby="grown">
        <h2 id="grown" className="text-2xl">For the grown-up</h2>
        <p className="mt-2 max-w-3xl">
          Sky Deck is free, with no ads. An account keeps your kid&apos;s planet and points, and opens LULA Center. 3rd graders who want to catch up can also do daily tracks: one short reading, spelling or math lesson a day. Those show up on My Planet once your kid signs in.{" "}
          <Link href="/lula/grown-ups#tracks" className="font-bold underline underline-offset-4">How tracks work</Link>
        </p>
      </section>
    </div>
  );
}
