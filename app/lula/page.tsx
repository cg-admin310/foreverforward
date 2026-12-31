import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { GrowJar } from "@/components/lula/grow/jar";
import { Flight } from "@/components/lula/home/flight";
import { PressPc } from "@/components/lula/home/pc";
import { LittlesMark } from "@/components/lula/logos";
import { PlayerLineup } from "@/components/lula/player-lineup";
import { TEEN_CLASSES } from "@/lib/data/learning-network";
import { PROJECT_POINTS, PROJECTS } from "@/lib/lula/catalog";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula");

const press = TEEN_CLASSES.find((c) => c.slug === "press-start")!;
const wide = "mx-auto max-w-7xl px-4 sm:px-6";

/** Everywhere a teen can go, with a picture where there is one. */
const PLACES = [
  { href: "/lula/center?go=valley", t: "Fix-it jobs", d: "The Center goes dark if nobody fixes it. Fly out to the valley with your SOLO, a drone you build yourself.", art: "solar-gardens", big: true },
  { href: "/lula/arcade", t: "Nova’s Arcade", d: "Play the games. Then go in the back and build your own.", art: "nova-arcade" },
  { href: "/lula/projects", t: "Projects", d: `${PROJECTS.length} things to make with your hands. No kit to buy.`, art: "campus-day" },
  { href: "/lula/courses", t: "Courses", d: "How AI works. Where your paycheck goes. Four short lessons each.", art: "tram-stop" },
];

export default function LulaHome() {
  return (
    <>
      <Flight />

      {/* Two separate front doors. Neither side has to walk through the other's. */}
      <section id="schools" className="scroll-mt-16 py-16 sm:py-24" aria-labelledby="sides">
        <div className={wide}>
          <h2 id="sides" className="lula-shout text-5xl sm:text-7xl">Pick your side</h2>
        </div>
        <div className="mt-9 grid gap-4 px-4 sm:px-6 lg:mx-auto lg:max-w-[96rem] lg:grid-cols-[1.45fr_1fr]">
          <div className="door p-6 sm:p-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/lula/nova-arcade.webp" alt="" className="object-[22%_30%] lg:object-[70%_30%]" />
            <span aria-hidden className="absolute inset-0 -z-[1] bg-[linear-gradient(0deg,#070b20_6%,#070b20b0_38%,transparent_70%)]" />
            <h3 className="lula-shout text-5xl sm:text-7xl">LULA</h3>
            <p className="mt-3 max-w-lg text-lg font-medium leading-relaxed sm:text-xl">6th to 12th grade. An open world to fix, an arcade where you build the games, a base of your own, and classes where you build the real thing.</p>
            {/* Plain links: the route remembers the choice, so it can't be fetched ahead of time. */}
            <p className="mt-6 flex flex-wrap gap-3">
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/lula/go/middle" className="lula-btn !min-h-14 text-lg">Middle school</a>
              {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
              <a href="/lula/go/high" className="lula-btn !min-h-14 text-lg">High school</a>
            </p>
          </div>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
          <a href="/lula/go/elementary" className="door group p-6 text-[#101d38] sm:p-10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/lula/elementary-arrival.webp" alt="" className="object-[62%_20%]" />
            <span aria-hidden className="absolute inset-0 -z-[1] bg-[linear-gradient(0deg,#ffb92e_24%,#ffb92e00_56%)]" />
            <span className="flex items-center gap-3 font-[family-name:var(--font-pop)] text-5xl font-bold sm:text-6xl">
              <LittlesMark className="h-16 w-16 shrink-0" />
              Littles
            </span>
            <span className="mt-3 max-w-md text-lg font-semibold leading-relaxed">Kindergarten to 5th grade. Games that read out loud, robot buddies and a whole planet to help.</span>
            <span className="mt-6 inline-flex min-h-14 w-fit items-center gap-2 rounded-full bg-[#101d38] px-7 text-lg font-bold text-white">
              Go to Littles <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" aria-hidden />
            </span>
          </a>
        </div>
        <p className="mx-auto mt-7 max-w-[96rem] px-4 text-lg sm:px-6">
          Parent or teacher?{" "}
          <Link href="/lula/grown-ups#safe" className="font-bold underline underline-offset-4">
            Here&apos;s how we keep it safe
          </Link>
        </p>
      </section>

      <section className="paper-room py-16 sm:py-24" aria-labelledby="player">
        <div className={wide}>
          <h2 id="player" className="lula-shout text-5xl sm:text-7xl">Pick your player</h2>
          <p className="mb-7 mt-4 max-w-xl text-lg font-medium">Eight ways to walk in. Four suits you earn.</p>
        </div>
        <PlayerLineup home />
      </section>

      <section className="py-16 sm:py-24" aria-labelledby="places">
        <div className={wide}>
          <h2 id="places" className="lula-shout max-w-3xl text-5xl sm:text-7xl">School never had this</h2>
          <ul className="mt-9 grid gap-4 lg:grid-cols-3 lg:grid-rows-[25rem_19rem]">
            {PLACES.map((p) => (
              <li key={p.href} className={p.big ? "lg:col-span-2" : p.href === "/lula/courses" ? "lg:col-span-2" : undefined}>
                <Link href={p.href} className="door group h-full !min-h-72 p-6 sm:p-8">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`/images/lula/${p.art}.webp`} alt="" loading="lazy" />
                  <span aria-hidden className="absolute inset-0 -z-[1] bg-[linear-gradient(0deg,#070b20f2_8%,#070b2080_42%,transparent_78%)]" />
                  <span className="lula-shout text-3xl group-hover:text-[var(--gold)] sm:text-4xl">{p.t}</span>
                  <span className="mt-2 max-w-md text-lg font-medium leading-snug">{p.d}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="paper-room py-16 sm:py-24" aria-labelledby="grow">
        <div className={`${wide} grid gap-10 lg:grid-cols-[1fr_1.05fr] lg:items-center lg:gap-16`}>
          <div>
            <h2 id="grow" className="lula-shout text-5xl sm:text-7xl">Grow your own dinner</h2>
            <p className="mt-5 max-w-lg text-xl font-medium leading-relaxed">No yard. No dirt. A jar, some water and a window. In about five weeks you’re eating salad you grew yourself.</p>
            <p className="mt-4 max-w-lg text-lg leading-relaxed">It’s called hydroponics. Farms use it on city rooftops, and astronauts have grown lettuce on the Space Station.</p>
            <Link href="/lula/projects#jar-garden" className="lula-btn mt-7 !min-h-14 text-lg">
              Get the steps, +{PROJECT_POINTS} points
            </Link>
          </div>
          <GrowJar />
        </div>
      </section>

      <section className="overflow-hidden bg-[var(--gold)] text-[#0b1230]" aria-labelledby="press">
        <div className={`${wide} grid items-center lg:grid-cols-[1fr_1.2fr]`}>
          <div className="pb-4 pt-14 lg:py-20">
            <h2 id="press" className="lula-shout text-6xl sm:text-8xl">{press.name}</h2>
            <p className="mt-5 max-w-lg text-xl font-semibold leading-relaxed">{press.line}</p>
            <p className="mt-4 text-lg font-semibold">In person in Los Angeles, with a real team. Ages 13 to 18. {press.length}.</p>
            <Link href={`/lula/courses/${press.slug}`} className="lula-btn lula-btn-quiet mt-7 !min-h-14 text-lg">
              See the class
            </Link>
          </div>
          <PressPc />
        </div>
      </section>

      <section className="relative isolate overflow-hidden" aria-labelledby="center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/lula/center-flight.webp" alt="A student and a SOLO fly toward the glass planet at the Center" width={1672} height={941} loading="lazy" className="fly-in -z-10 w-full object-cover object-[30%_50%]" />
        <div className={`${wide} lg:flex lg:min-h-[46rem] lg:items-center`}>
          <div className="py-10 lg:max-w-[23rem] lg:py-32">
            <h2 id="center" className="lula-shout text-5xl sm:text-6xl">Meet at The Center</h2>
            <p className="mt-5 text-lg font-medium leading-relaxed sm:text-xl">Strap on a jet pack and drop in. Bowl, shop, catch a show, or find out who invented the stuff in your pocket.</p>
            <Link href="/lula/center" className="lula-btn mt-7 !min-h-14 text-lg">
              Fly in
            </Link>
          </div>
        </div>
      </section>

      <section className="paper-room py-16 sm:py-24" aria-labelledby="real">
        <div className={`${wide} grid gap-x-16 gap-y-10 lg:grid-cols-[1.25fr_1fr] lg:items-center`}>
          <div>
            <h2 id="real" className="lula-shout text-5xl sm:text-8xl">Points you can’t buy</h2>
            <p className="mt-6 max-w-xl text-xl font-medium leading-relaxed">You earn them by learning, and that’s the only way. Not even your parents can pay for them. Spend them on suits, games and your planet. When somebody donates something real, it goes in the Reward Center.</p>
            <Link href="/lula/rewards" className="lula-btn mt-7 !min-h-14 text-lg">
              See the Reward Center
            </Link>
          </div>
          <ul className="border-t-2 border-[#0b1230]">
            {[
              { href: "/lula/wonder", t: "Find out for real", d: "Can somebody your age change a law? What are your odds on a mystery box?" },
              { href: "/lula/makers", t: "They built it, you run it", d: "Seven Black inventors. Swap a cartridge, land a capsule, find a lost phone." },
              { href: "/lula/explore", t: "Take it apart", d: "Open up a rocket, a drone and an electric car." },
              { href: "/lula/projects", t: "Make it real", d: `${PROJECTS.length} projects you do with your hands.` },
              { href: "/lula/reports", t: "Read a book", d: "Tell us what you thought. Somebody here reads every report." },
            ].map((x) => (
              <li key={x.href} className="border-b-2 border-[#0b1230]">
                <Link href={x.href} className="group flex items-center gap-5 py-5">
                  <span className="flex-1">
                    <span className="block text-2xl font-bold underline-offset-4 group-hover:underline">{x.t}</span>
                    <span className="mt-1 block text-lg leading-snug">{x.d}</span>
                  </span>
                  <ArrowRight className="h-7 w-7 shrink-0 transition-transform group-hover:translate-x-1.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
