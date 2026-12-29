import Image from "next/image";
import Link from "next/link";
import { BestScore } from "@/components/lula/best-score";
import { BucketRow } from "@/components/lula/bucket-row";
import { GameFace } from "@/components/lula/game-card";
import { PlayerCard, PlayerView } from "@/components/lula/player-select";
import { TEEN_CLASSES } from "@/lib/data/learning-network";
import { GAMES } from "@/lib/lula/catalog";
import { PLANET } from "@/lib/lula/outpost/world";
import { SCHOOLS, type School } from "@/lib/lula/school";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula");

const MODES = [
  { href: "/lula/outpost", t: "Outpost", d: `Fix a base on ${PLANET}`, color: "#19C3A6" },
  { href: "/lula/arcade", t: "Arcade", d: "Learn, or just play", color: "#FF6B4A" },
  { href: "/lula/center", t: "The Center", d: "Fly in and meet up", color: "#FF8FC0" },
  { href: "/lula/make", t: "Game Lab", d: "Build your own game", color: "#FFC93C" },
  { href: "/lula/courses", t: "Courses", d: "Learn it, get points", color: "#6F9BFF" },
];

const SCHOOL_LOOK: Record<School, { color: string; short: string; line: string }> = {
  elementary: { color: "#FFC93C", short: "K-5", line: "Paper Hill: a storybook world that reads out loud." },
  middle: { color: "#19C3A6", short: "6-8", line: "The Outpost, the arcade and the Game Lab." },
  high: { color: "#6F9BFF", short: "9-12", line: "The same Outpost, with courses on money and making your case." },
};

const press = TEEN_CLASSES.find((c) => c.slug === "press-start")!;
const learning = GAMES.filter((g) => !g.fun);
const GAME_ROW = [...learning, ...GAMES.filter((g) => g.fun)];
/** The buckets above link to the first game that fills them. */
const anchor = (id: string, bucket: string) => (learning.find((g) => g.bucket === bucket)?.id === id ? bucket : undefined);

export default function LulaHome() {
  return (
    <>
      <section className="lula-arena relative isolate overflow-hidden">
        <div aria-hidden className="lula-slash absolute inset-0 -z-10 max-lg:hidden" />
        <div className="mx-auto grid max-w-7xl px-4 sm:px-6 lg:min-h-[32rem] lg:grid-cols-[1.12fr_0.9fr_19rem] lg:items-center">
          <div className="relative z-10 pb-2 pt-9 lg:py-10">
            <h1 className="lula-shout whitespace-nowrap text-[clamp(3.6rem,18.5vw,7rem)] lg:text-[clamp(5.2rem,8.2vw,6.7rem)]">
              You&apos;re <br />
              the tech.
            </h1>
            <p className="mt-5 max-w-md text-lg font-medium leading-relaxed lg:max-xl:max-w-sm">
              Pick your player and land on {PLANET}. The solar field is down, the servers are hot, and some of the robots glitched.
            </p>
            <Link href="/lula/outpost" className="lula-btn mt-6 !min-h-14 text-xl">
              Land on {PLANET}
            </Link>
            <p className="mt-4 font-medium">Free. No sign-in, no ads.</p>
          </div>
          <div className="relative max-lg:-mx-4 max-lg:mt-8 max-lg:h-[23rem] max-lg:sm:-mx-6 lg:-mx-16 lg:h-full lg:min-h-[32rem]">
            <div aria-hidden className="lula-slash absolute inset-0 -z-10 lg:hidden" />
            <PlayerView />
          </div>
          <div className="relative z-10 max-lg:-mx-4 max-lg:bg-[var(--ink)] max-lg:px-4 max-lg:py-8 max-lg:sm:-mx-6 max-lg:sm:px-6 lg:py-8 lg:pl-2">
            <PlayerCard />
          </div>
        </div>
      </section>

      <nav aria-label="Ways to play" className="bg-[var(--ink)]">
        <ul className="mx-auto grid max-w-7xl grid-cols-2 lg:grid-cols-5 lg:px-6 lg:pr-10">
          {MODES.map((m, i) => (
            <li key={m.href} className={i === 0 ? "max-lg:col-span-2" : undefined}>
              <Link href={m.href} className="lula-mode flex min-h-28 flex-col justify-center px-5 text-[var(--ink)] lg:min-h-36 lg:px-9" style={{ background: m.color }}>
                <span className="lula-shout text-3xl lg:text-[2rem]">{m.t}</span>
                <span className="mt-1.5 font-semibold leading-snug">{m.d}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <section id="games" className="scroll-mt-28 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="lula-shout text-5xl sm:text-7xl">Pick a game</h2>
          <p className="mt-4 max-w-xl text-lg text-[var(--soft)]">The ones that teach are free, and they pay you points. Spend the points on the ones that are just for fun.</p>
          <ul className="mt-9 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {GAME_ROW.map((g) => (
              <li key={g.id} id={anchor(g.id, g.bucket)} className="scroll-mt-32">
                <Link href={`/lula/play/${g.id}`} className="lula-cut group flex h-full flex-col bg-[var(--panel)]">
                  <GameFace game={g} extra={<BestScore id={g.id} />} />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-[var(--coral)] text-[var(--ink)]">
        <div className="mx-auto grid max-w-7xl lg:grid-cols-2">
          <div className="px-4 py-14 sm:px-6 lg:py-24 lg:pr-16">
            <h2 className="lula-shout text-6xl sm:text-8xl">{press.name}</h2>
            <p className="mt-5 max-w-lg text-xl font-semibold leading-relaxed">{press.line}</p>
            <p className="mt-4 text-lg font-semibold">In person, with a real team. Ages 13 to 18. {press.length}.</p>
            <Link href={`/lula/courses/${press.slug}`} className="lula-btn mt-7 text-lg">
              See the class
            </Link>
          </div>
          <div className="relative min-h-72 lg:-mr-[max(0px,calc((100vw-80rem)/2))] lg:[clip-path:polygon(14%_0,100%_0,100%_100%,0_100%)]">
            <Image src={press.image} alt="A gaming PC with its parts pulled apart, ready to build" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        </div>
      </section>

      <section className="bg-[var(--cobalt)] py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="lula-shout text-5xl sm:text-7xl">Five buckets. Fill them up.</h2>
          <p className="mt-4 max-w-xl text-lg font-medium">Everything you learn fills one, and every bucket has its own level.</p>
          <div className="mt-10 sm:mt-14">
            <BucketRow />
          </div>
        </div>
      </section>

      <section id="schools" className="scroll-mt-28 py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="lula-shout text-5xl sm:text-7xl">Pick your school</h2>
          <p className="mt-4 max-w-xl text-lg text-[var(--soft)]">Each one has its own courses and educators, with kids your age.</p>
          <ul className="mt-9 grid gap-5 md:grid-cols-3">
            {SCHOOLS.map((s) => (
              <li key={s.id}>
                {/* A plain link: the route remembers the choice, so it can't be fetched ahead of time. */}
                <a href={`/lula/go/${s.id}`} className="lula-cut group flex h-full flex-col px-6 pb-9 pt-7 text-[var(--ink)] transition-[filter] hover:brightness-110" style={{ background: SCHOOL_LOOK[s.id].color }}>
                  <span aria-hidden className="lula-shout text-8xl">
                    {SCHOOL_LOOK[s.id].short}
                  </span>
                  <span className="mt-4 text-2xl font-extrabold underline-offset-4 group-hover:underline">{s.name}</span>
                  <span className="font-semibold">{s.grades}</span>
                  <span className="mt-3 text-lg font-medium leading-snug">{SCHOOL_LOOK[s.id].line}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="relative isolate overflow-hidden">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/lula/center.jpg" alt="The Lula Center: a player on a jet pack over a plaza at dusk, with a theater, a museum, an arcade and city lights behind" width={1200} height={700} loading="lazy" className="w-full object-cover lg:absolute lg:inset-0 lg:-z-10 lg:h-full" />
        <div className="mx-auto max-w-7xl lg:px-6 lg:py-32">
          <div className="bg-[var(--ink)] px-4 py-12 sm:px-6 lg:max-w-lg lg:p-10">
            <h2 className="lula-shout text-5xl sm:text-6xl">Meet at the Center</h2>
            <p className="mt-4 text-lg text-[var(--soft)]">Fly over the plaza in your jet pack. Then walk into the arcade, the mall, a theater with four screens and a museum.</p>
            <Link href="/lula/center" className="lula-btn mt-7">
              Fly in
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-[var(--gold)] py-16 text-[var(--ink)] sm:py-24">
        <div className="mx-auto grid max-w-7xl gap-x-14 gap-y-10 px-4 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:items-center">
          <div>
            <h2 className="lula-shout text-6xl sm:text-8xl">Play here. Get real things.</h2>
            <p className="mt-5 max-w-lg text-xl font-medium leading-relaxed">Lessons, book reports and tutoring pay points. Save them up and trade them for something you can hold.</p>
            <Link href="/lula/rewards" className="lula-btn lula-btn-quiet mt-7">
              See the rewards
            </Link>
          </div>
          <ul>
            {[
              { href: "/lula/explore", t: "Take it apart", d: "Spin a drone, a rover and a wind turbine, and find out what each part does." },
              { href: "/lula/projects", t: "Make it real", d: "Projects you do off the screen. They count for the most points." },
              { href: "/lula/tutors", t: "Meet the educators", d: "Watch their videos, try what they post, and follow the ones you like." },
            ].map((x) => (
              <li key={x.href} className="border-t-4 border-[var(--ink)] last:border-b-4">
                <Link href={x.href} className="group block py-5 focus-visible:!outline-[var(--ink)]">
                  <span className="lula-shout block text-3xl underline-offset-4 group-hover:underline">{x.t}</span>
                  <span className="mt-1.5 block text-lg font-medium leading-snug">{x.d}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </>
  );
}
