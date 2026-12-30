import Image from "next/image";
import Link from "next/link";
import { ClassCards } from "@/components/lula/little/class-cards";
import { Crew } from "@/components/lula/little/crew";
import { Hill } from "@/components/lula/little/hill";
import { SayButton } from "@/components/lula/little/say-button";
import { Welcome } from "@/components/lula/little/welcome";
import { MyPlanet } from "@/components/lula/planet/my-planet";
import { COOL } from "@/lib/lula/little/full-sync";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little");

export default function LittlePage() {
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
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 sm:py-20" aria-labelledby="classes">
        <h2 id="classes" className="text-4xl sm:text-6xl">
          Learn it. Then go do it.
        </h2>
        <p className="mb-8 mt-3 flex max-w-2xl items-center gap-4 text-xl">Turn a few pages, answer one question, then go try it for real. <SayButton text="Learn it. Then go do it! Turn a few pages, answer one question, then go try it for real." label="Read this to me" /></p>
        <ClassCards />
      </section>
      <section id="planet" className="day-sky scroll-mt-20 py-14 sm:py-20" aria-labelledby="mine">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 id="mine" className="text-4xl sm:text-6xl">
            This planet is yours
          </h2>
          <p className="mb-8 mt-3 flex max-w-2xl items-center gap-4 text-xl">There&apos;s a light inside it. Tap it to say hi! When you learn something, it grows. <SayButton text="This planet is yours! There's a light inside it. Tap it to say hi. When you learn something, it grows." label="Read this to me" /></p>
          <MyPlanet little />
        </div>
      </section>
      <section className="mx-auto max-w-7xl px-4 py-12 text-lg leading-relaxed sm:px-6">
        <h2 className="text-2xl">For the grown-up next to them</h2>
        <p className="mt-2 max-w-3xl">
          Everything here is free, for kindergarten to 5th grade. Paper Hill and the classes read out loud, nothing there is timed, and a wrong answer just means another try. No sign-in and no ads.{" "}
          <Link href="/lula/grown-ups" className="font-bold underline underline-offset-4">
            How LULA works
          </Link>
        </p>
      </section>
    </>
  );
}
