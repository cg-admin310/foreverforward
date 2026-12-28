import Link from "next/link";
import { BucketRow } from "@/components/lula/bucket-row";
import { GameArt } from "@/components/lula/game-art";
import { BestScore } from "@/components/lula/best-score";
import { BUCKETS } from "@/lib/lula/buckets";
import { GAMES } from "@/lib/lula/catalog";
import { PLANET } from "@/lib/lula/outpost/world";
import { SCHOOLS, type School } from "@/lib/lula/school";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula");

const SCHOOL_LOOK: Record<School, { color: string; line: string }> = {
  elementary: { color: "#FBF0DA", line: "Paper Hill: a storybook world that reads out loud." },
  middle: { color: "#19C3A6", line: "The Outpost, the arcade and the Game Lab." },
  high: { color: "#6F9BFF", line: "The same Outpost, with courses on money and making your case." },
};

export default function LulaHome() {
  return (
    <>
      <section className="relative isolate overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/lula/outpost.jpg" alt="" width={1920} height={1080} className="absolute inset-0 -z-10 h-96 w-full object-cover object-[72%_0] sm:h-full" />
        <div className="mx-auto flex min-h-[78svh] max-w-7xl flex-col justify-end px-4 pb-10 pt-[19.5rem] sm:pt-52 sm:px-6 sm:pb-16">
          <div className="max-w-xl rounded-2xl bg-[var(--ink)] p-6 sm:p-8">
            <h1 className="lula-shout text-[clamp(2.6rem,6vw,4.5rem)]">You&apos;re the tech.</h1>
            <p className="mt-4 text-lg leading-relaxed sm:text-xl">
              You just landed an internship on {PLANET}, a green new world. Fix the solar field, the servers and the satellite dish with your drone pal. Watch out for the robots that glitched.
            </p>
            <Link href="/lula/outpost" className="lula-btn mt-6 text-xl">
              Land on {PLANET}
            </Link>
            <p className="mt-5 text-lg">
              In kindergarten to 5th grade?{" "}
              <Link href="/lula/go/elementary" prefetch={false} className="font-bold underline underline-offset-4">
                Go to Paper Hill
              </Link>
            </p>
            <p className="mt-2 text-[var(--soft)]">Free. No sign-in, no ads.</p>
          </div>
        </div>
      </section>

      <section id="schools" className="scroll-mt-28 bg-[var(--deep)] py-14 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="lula-shout text-4xl sm:text-6xl">Pick your school.</h2>
          <p className="mt-3 max-w-xl text-lg text-[var(--soft)]">Each one has its own courses and educators, with kids your age.</p>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {SCHOOLS.map((s) => (
              <li key={s.id}>
                {/* A plain link: the route remembers the choice, so it can't be fetched ahead of time. */}
                <a href={`/lula/go/${s.id}`} className="group flex h-full items-center gap-5 rounded-2xl p-5 text-[var(--ink)]" style={{ background: SCHOOL_LOOK[s.id].color }}>
                  <span className="flex-1">
                    <span className="lula-shout block text-2xl underline-offset-8 group-hover:underline sm:text-3xl">{s.name}</span>
                    <span className="mt-1 block font-semibold">{s.grades}</span>
                    <span className="mt-3 block font-medium leading-snug">{SCHOOL_LOOK[s.id].line}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-x-8 gap-y-12 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-3">
        {[
          { href: "/lula/arcade", t: "Hit the arcade", d: "Some games teach. Some are just fun. Learning earns the points you play the fun ones with." },
          { href: "/lula/make", t: "Make your own", d: "Build a game with tiles and rules. If it's good, it goes in the arcade with your player name on it." },
          { href: "/lula/rewards", t: "Earn real things", d: "Lessons, book reports and tutoring pay points. Save them up and trade them for something you can hold." },
        ].map((x) => (
          <Link key={x.href} href={x.href} className="group border-t-4 border-[var(--gold)] pt-5">
            <h2 className="lula-shout text-3xl underline-offset-8 group-hover:underline sm:text-4xl">{x.t}</h2>
            <p className="mt-3 text-lg leading-relaxed text-[var(--soft)]">{x.d}</p>
          </Link>
        ))}
      </section>

      <section className="bg-[var(--deep)] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="lula-shout text-4xl sm:text-6xl">Five buckets. Fill them up.</h2>
          <p className="mt-4 max-w-xl text-lg text-[var(--soft)]">Everything you learn fills one.</p>
          <div className="mt-10 sm:mt-14">
            <BucketRow />
          </div>
        </div>
      </section>

      <section aria-label="Games" className="bg-[#F3F6FF] py-14 text-[var(--ink)] sm:py-20">
        <div className="mx-auto max-w-7xl space-y-12 px-4 sm:px-6">
          {BUCKETS.map((b) => (
            <div key={b.id} id={b.id} className="scroll-mt-32">
              <div className="flex flex-wrap items-baseline gap-x-4">
                <h2 className="lula-shout text-3xl sm:text-4xl">{b.name}</h2>
                <p className="text-[#4A5677]">{b.about}</p>
              </div>
              <ul className="mt-5 grid gap-5 lg:grid-cols-2">
                {GAMES.filter((g) => g.bucket === b.id && !g.fun).map((g, _i, all) => (
                  <li key={g.id} className={all.length === 1 ? "lg:col-span-2" : undefined}>
                    <Link href={`/lula/play/${g.id}`} className="group grid min-h-44 overflow-hidden rounded-2xl sm:grid-cols-2" style={{ background: b.color }}>
                      <span className="flex flex-col justify-center p-6">
                        <span className="lula-shout text-2xl sm:text-3xl">{g.name}</span>
                        <span className="mt-2 font-medium leading-snug">{g.line}</span>
                        <span className="mt-3 text-sm font-semibold">
                          {g.minutes}
                          <BestScore id={g.id} />
                        </span>
                      </span>
                      <span className="block h-40 transition-transform duration-300 group-hover:scale-105 sm:h-full">
                        <GameArt id={g.id} />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl items-center gap-8 px-4 py-16 sm:px-6 sm:py-24 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <h2 className="lula-shout text-4xl sm:text-5xl">Meet at the Center.</h2>
          <p className="mt-4 max-w-md text-lg text-[var(--soft)]">Fly over the plaza in your jet pack. Then walk into the arcade, the mall, a theater with four screens and a museum.</p>
          <Link href="/lula/center" className="lula-btn mt-7">
            Walk in
          </Link>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/lula/center.jpg" alt="The Lula Center: a player on a jet pack over a plaza at dusk, with a theater, a museum, an arcade and city lights behind" width={1200} height={700} className="w-full rounded-2xl" />
      </section>

      <section className="bg-[var(--gold)] py-14 text-[var(--ink)] sm:py-20">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { href: "/lula/courses", t: "Take a course", d: "Teach a machine, make a game, or read like a detective. Go at your own speed." },
            { href: "/lula/explore", t: "Take it apart", d: "Spin a drone, a rover and a wind turbine, and find out what each part does." },
            { href: "/lula/projects", t: "Make it real", d: "Projects you do off the screen. They count for the most points." },
            { href: "/lula/tutors", t: "Meet the educators", d: "Watch their videos, try what they post, and follow the ones you like." },
          ].map((x) => (
            <Link key={x.href} href={x.href} className="group border-t-4 border-[var(--ink)] pt-5">
              <h2 className="lula-shout text-3xl underline-offset-8 group-hover:underline">{x.t}</h2>
              <p className="mt-3 text-lg leading-snug">{x.d}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
