import Link from "next/link";
import { redirect } from "next/navigation";
import { AskForm } from "@/components/lula/ask-form";
import { TutorFace } from "@/components/lula/educators/bits";
import { Discover } from "@/components/lula/educators/discover";
import { Guess } from "@/components/lula/educators/post";
import { EducatorTabs } from "@/components/lula/educators/top";
import { getLulaPlayer, getLulaWho } from "@/lib/lula/server";
import { getTutorFeed } from "@/lib/lula/tutors";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/educators");

/** Teens only. Littles meet their teachers at /lula/little/teachers. */
export default async function EducatorsPage() {
  const [player, who] = await Promise.all([getLulaPlayer(), getLulaWho()]);
  if (player?.school === "elementary") redirect("/lula/little/teachers");
  const { tutors, posts } = await getTutorFeed(undefined, player?.school ?? "teen");
  // One question a day, the same one for everybody.
  const puzzles = posts.filter((p) => p.kind === "challenge" && p.answer).sort((a, b) => (a.id < b.id ? -1 : 1));
  // eslint-disable-next-line react-hooks/purity -- this page is drawn fresh on the server for each visit
  const today = puzzles[Math.floor(Date.now() / 86_400_000) % (puzzles.length || 1)];
  const asker = tutors.find((t) => t.member_id === today?.tutor_id);
  return (
    <>
      <div className="mx-auto max-w-[96rem] px-4 pb-10 pt-8 sm:px-8 sm:pt-12">
        <EducatorTabs now="find" studio={!!player?.canTeach} />
        <h1 className="lula-shout mt-8 text-[clamp(3rem,8.6vw,8.5rem)]">LULA Educators</h1>
        <p className="mt-4 max-w-2xl text-xl font-medium leading-relaxed sm:text-2xl">Real people who teach the way they&apos;d want to be taught. Look around, try what they post, and get a grown-up to set up a time.</p>
        {who === "parent" && (
          <p className="mt-5 text-lg">
            These teach middle and high school.{" "}
            <Link href="/lula/little/teachers" className="font-semibold underline underline-offset-4">
              See the teachers for kindergarten to 5th grade
            </Link>
          </p>
        )}
      </div>
      {today && asker && (
        <section className="edu-today" style={{ "--c": asker.color, "--b": asker.color2 } as React.CSSProperties} aria-labelledby="today">
          <div className="mx-auto grid max-w-[96rem] lg:grid-cols-[26rem_1fr]">
            <Link href={`/lula/educators/${asker.slug}`} className="edu-today-pic group" aria-label={`Meet ${asker.display_name}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {asker.photo ? <img src={asker.photo} alt="" /> : <TutorFace tutor={asker} size={220} />}
            </Link>
            <div className="px-4 py-10 sm:px-10 sm:py-14">
              <p className="text-xl font-bold text-[color:var(--c)]">Today {asker.display_name} wants to know</p>
              <h2 id="today" className="lula-shout mt-3 text-4xl sm:text-6xl">
                {today.title}
              </h2>
              <p className="mt-4 max-w-3xl text-xl leading-relaxed sm:text-2xl sm:leading-relaxed">{today.body}</p>
              <div className="max-w-3xl">
                <Guess answer={today.answer!} color={asker.color} big />
              </div>
            </div>
          </div>
        </section>
      )}
      <div className="mx-auto max-w-[96rem] px-4 py-14 sm:px-8 sm:py-20">
        {tutors.length ? (
          <Discover tutors={tutors} school={player?.school ?? null} />
        ) : (
          <p className="max-w-xl text-xl leading-relaxed text-[var(--soft)]">We&apos;re choosing our first educators now. Each one gets a background check before their page goes up, so this fills in slowly, on purpose.</p>
        )}
        <section id="ask" className="mt-20 grid scroll-mt-32 gap-x-14 gap-y-6 rounded-2xl bg-[var(--deep)] p-6 sm:p-10 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <h2 className="lula-shout text-3xl sm:text-5xl">Grown-ups: ask for an educator</h2>
            <p className="mt-4 text-lg leading-relaxed text-[var(--soft)]">Tell us what your teen is working on. We&apos;ll set it up with you, not with them.</p>
          </div>
          <AskForm about="tutor" />
        </section>
      </div>
    </>
  );
}
