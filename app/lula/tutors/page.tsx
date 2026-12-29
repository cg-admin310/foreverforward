import Link from "next/link";
import { AskForm } from "@/components/lula/ask-form";
import { TutorFeed } from "@/components/lula/tutor-feed";
import { SchoolTabs } from "@/components/lula/school-tabs";
import { getLulaPlayer, getSchool } from "@/lib/lula/server";
import { getTutorFeed } from "@/lib/lula/tutors";
import { LulaTop } from "@/components/lula/top";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/tutors");

export default async function TutorsPage() {
  const [player, picked] = await Promise.all([getLulaPlayer(), getSchool()]);
  const school = picked ?? "middle";
  const feed = await getTutorFeed(undefined, school);
  return (
    <>
      <LulaTop title="Lula educators" color="#FF8FC0" />
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="flex justify-end">
        {player?.canTeach && (
          <Link href="/lula/studio" className="lula-btn lula-btn-quiet">
            Your studio
          </Link>
        )}
      </div>
      {!player?.school && <SchoolTabs now={school} to="tutors" />}
      {feed.tutors.length ? (
        <>
          <p className="mt-4 max-w-xl text-lg text-[var(--soft)]">Watch them, try what they post, and follow the ones you like. Want to work with one? Get a grown-up to ask.</p>
          <div className="mt-8">
            <TutorFeed {...feed} canCheer={!!player?.isMember} />
          </div>
        </>
      ) : (
        <p className="mt-5 max-w-xl text-xl leading-relaxed text-[var(--soft)]">We&apos;re choosing our first educators now. Each one gets a background check before their page goes up, so this fills in slowly, on purpose.</p>
      )}
      <section id="ask" className="mt-16 max-w-3xl scroll-mt-32">
        <h2 className="lula-shout text-3xl sm:text-4xl">Grown-ups: ask for a tutor</h2>
        <p className="mb-6 mt-3 text-lg text-[var(--soft)]">Tell us what your kid is working on. We&apos;ll set it up with you, not with them.</p>
        <AskForm about="tutor" />
      </section>
      </div>
    </>
  );
}
