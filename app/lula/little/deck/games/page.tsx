import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Printer } from "lucide-react";
import { BuildBelt } from "@/components/lula/little/deck/build-belt";
import { OpenCase } from "@/components/lula/little/deck/case-files";
import { CityDoor } from "@/components/lula/little/deck/city-door";
import { ComicDoor } from "@/components/lula/little/deck/comic-door";
import { GameReel } from "@/components/lula/little/deck/game-reel";
import { SkyMap } from "@/components/lula/little/deck/sky-map";
import { SHEETS, WHOLE } from "@/lib/lula/little/activities";
import { DECK } from "@/lib/lula/little/deck/deck";
import { HOP } from "@/lib/lula/little/hop";
import { ZOOM } from "@/lib/lula/little/zoom";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/deck/games");
const wide = "mx-auto max-w-7xl px-4 sm:px-6";
/** The two 3D games from Paper Hill, with a 3rd grade setting of their own. */
const RUNS = [
  { ...HOP, art: "/images/lula/hop/door.webp", line: "Run, jump and beat the Grump King. Times tables open the way." },
  { ...ZOOM, art: "/images/lula/zoom/door.webp", line: "Race a kart. Every right answer is a boost." },
];

/** Activities: everything there is to do on Sky Deck, mysteries included. */
export default function ActivitiesPage() {
  return (
    <div className="deck">
      <SkyMap />
      <section id="games" className="reel-room scroll-mt-16" aria-labelledby="games-t">
        <div className={wide}>
          <h2 id="games-t" className="sync-in mb-8 text-5xl sm:text-7xl">Play a game</h2>
          <GameReel />
          <h3 id="runs" className="mt-14 scroll-mt-20 text-4xl sm:text-5xl">Run and race</h3>
          <p className="mt-3 max-w-2xl text-xl text-[#cfd8f5]">Two 3D games with 3rd grade math and reading: multiplying, dividing, rounding and bigger words.</p>
          <ul className="mt-7 grid gap-5 sm:grid-cols-2">
            {RUNS.map((g) => (
              <li key={g.id}>
                <Link href={g.href} className="deck-tile flex h-full flex-col">
                  <Image src={g.art} alt="" width={1200} height={750} unoptimized className="aspect-[2/1] w-full object-cover" />
                  <span className="flex flex-1 flex-col p-5">
                    <span className="font-[family-name:var(--font-pop)] text-3xl font-bold leading-tight">{g.name}</span>
                    <span className="mt-1.5 text-lg leading-snug text-[#cfd8f5]">{g.line}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="case-room" aria-label="Mystery Room">
        <div className={`${wide} sync-in`}>
          <OpenCase h="h2" />
          <Link href={`${DECK}/mystery`} className="deck-btn deck-btn-navy mt-7">See every case <ArrowRight className="h-5 w-5" aria-hidden /></Link>
        </div>
      </section>
      <section id="builds" className="lab-room scroll-mt-16" aria-labelledby="builds-t">
        <div className={`${wide} sync-in mb-8`}>
          <h2 id="builds-t" className="text-5xl sm:text-7xl">The Build Lab</h2>
          <p className="mt-3 max-w-2xl text-xl sm:text-2xl">Grab one off the belt. Build it, test it, then change one thing.</p>
        </div>
        <BuildBelt />
      </section>
      <CityDoor />
      <div id="comic" className={`${wide} sync-in scroll-mt-16 py-14 sm:py-20`}>
        <ComicDoor wide />
      </div>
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
