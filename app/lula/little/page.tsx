import Image from "next/image";
import Link from "next/link";
import { BookCard } from "@/components/lula/little/book-shelf";
import { Crew } from "@/components/lula/little/crew";
import { Pic } from "@/components/lula/little/pics";
import { Hill } from "@/components/lula/little/hill";
import { SayButton } from "@/components/lula/little/say-button";
import { Welcome } from "@/components/lula/little/welcome";
import { MyPlanet } from "@/components/lula/planet/my-planet";
import { Today } from "@/components/lula/levels";
import { SignInFirst } from "@/components/lula/sign-in-first";
import { COOL } from "@/lib/lula/little/full-sync";
import { LIBRARY } from "@/lib/lula/little/library";
import type { PicId } from "@/lib/lula/little/pics";
import { getLulaWho, isSignedIn } from "@/lib/lula/server";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little");

const DO: [string, string, PicId, string][] = [
  ["Color", "color", "rainbow", "#ffd9a0"],
  ["Workbook", "workbook", "star", "#d9c8f7"],
  ["Learn and do", "learn", "sprout", "#bfe8a6"],
  ["With a grown-up", "together", "house", "#f7c1b4"],
];

export default async function LittlePage() {
  const [signedIn, who] = await Promise.all([isSignedIn(), getLulaWho()]);
  return (
    <>
      <Welcome />
      {/* The biggest thing in Littles, but still a room in Littles. */}
      <section className="sync-hero overflow-hidden" aria-labelledby="sync">
        <div className="mx-auto grid max-w-7xl items-center gap-x-8 gap-y-6 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <Image src="/images/lula/full-sync-logo.png" unoptimized width={330} height={167} alt="" className="w-56 rounded-3xl bg-[#101d38] p-5 sm:w-80" />
            <h2 id="sync" className="mt-6 text-4xl sm:text-6xl">
              Suit up with the <span className="whitespace-nowrap">Full Sync</span> crew
            </h2>
            <p className="mt-3 max-w-md text-xl">Four kids. One city in the sky. Something is always breaking, and they always show up.</p>
            <p className="mt-4"><SayButton text="Suit up with the Full Sync crew! Four kids. One city in the sky. Something is always breaking, and they always show up." label="Read this to me" /></p>
            <Link href="/lula/little/full-sync" className="little-btn mt-6">
              Go to Full Sync
            </Link>{" "}
            <Link href={COOL.href} className="little-btn little-btn-plain mt-3">
              Play {COOL.name}
            </Link>
          </div>
          <Crew />
        </div>
      </section>
      <Hill />
      <div className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-16"><Today little /></div>
      <section className="story-room py-14 sm:py-20" aria-labelledby="library">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <div className="flex items-end gap-4">
            <div className="flex-1">
              <h2 id="library" className="text-4xl sm:text-6xl">Story Time with Sprig</h2>
              <p className="mt-3 flex max-w-2xl items-center gap-4 text-xl">
                <span>Sprig can read to you, or you can read to Sprig.</span>
                <SayButton text="Story Time with Sprig! Sprig can read to you, or you can read to Sprig." label="Read this to me" />
              </p>
              <Link href="/lula/little/library" className="little-btn mt-5">Go to the Library</Link>
            </div>
            <Image src="/images/lula/solo/sprig.webp" alt="" width={420} height={420} unoptimized className="pip-hop h-28 w-28 object-contain sm:h-52 sm:w-52" />
          </div>
          <ul className="mt-9 grid gap-x-7 gap-y-9 md:grid-cols-3">
            {LIBRARY.slice(0, 3).map((b) => <li key={b.id}><BookCard b={b} /></li>)}
          </ul>
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20" aria-labelledby="do">
        <h2 id="do" className="text-4xl sm:text-6xl">Make something</h2>
        <p className="mb-8 mt-3 max-w-2xl text-xl">Color it, solve it, plant it or build it. Lots of these are more fun off the screen.</p>
        <ul className="grid grid-cols-2 gap-4 sm:gap-5 lg:grid-cols-4">
          {DO.map(([name, to, pic, color]) => (
            <li key={to}>
              <Link href={`/lula/little/activities#${to}`} className="little-lift flex h-full flex-col items-center gap-3 rounded-[2rem] p-6 text-center" style={{ background: color }}>
                <Pic id={pic} className="h-24 w-24 sm:h-36 sm:w-36" />
                <span className="font-[family-name:var(--font-pop)] text-2xl font-bold leading-tight sm:text-3xl">{name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <section id="planet" className="day-sky scroll-mt-20 py-14 sm:py-20" aria-labelledby="mine">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="mine" className="text-4xl sm:text-6xl">
            {signedIn ? "This planet is yours" : "Get your own planet"}
          </h2>
          {signedIn ? <><p className="mb-8 mt-3 flex max-w-2xl items-center gap-4 text-xl">There&apos;s a light inside it. Tap it to say hi! When you learn something, it grows. <SayButton text="This planet is yours! There's a light inside it. Tap it to say hi. When you learn something, it grows." label="Read this to me" /></p>
          <MyPlanet little /></> : <SignInFirst little parent={who === "parent"} />}
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-12 text-lg leading-relaxed sm:px-6">
        <h2 className="text-2xl">For the grown-up next to them</h2>
        <p className="mt-2 max-w-3xl">
          Everything here is free, for kindergarten to 5th grade. Games, stories and lessons read out loud, Paper Hill is never timed, and a wrong answer just means another try. No ads. Kids can try it for five minutes a day without signing in. To keep going, set up a free account. It also keeps their planet and their points.
        </p>
        <p className="mt-3 max-w-3xl">
          <b>Want more practice?</b> Daily tracks are free too. Pick reading, spelling or math, and your kid gets one short lesson a day for 30, 60, 90 or 180 days. They&apos;re made for 1st and 2nd grade, and they show up on My Planet once your kid signs in.{" "}
          <Link href="/lula/grown-ups#tracks" className="font-bold underline underline-offset-4">How tracks work</Link>{" · "}
          <Link href="/lula/grown-ups" className="font-bold underline underline-offset-4">
            How LULA works
          </Link>
        </p>
      </section>
    </>
  );
}
