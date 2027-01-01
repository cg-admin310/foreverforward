import Link from "next/link";
import { AskForm } from "@/components/lula/ask-form";
import { TutorFace } from "@/components/lula/educators/bits";
import { SayButton } from "@/components/lula/little/say-button";
import { bucket } from "@/lib/lula/buckets";
import { gradeName } from "@/lib/lula/school";
import { getLulaWho } from "@/lib/lula/server";
import { getTutorFeed } from "@/lib/lula/tutors";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata = pageMetadata("/lula/little/teachers");

/** Littles only: a wall of faces, one row for each grade. */
export default async function TeachersPage() {
  const [{ tutors }, who] = await Promise.all([getTutorFeed(undefined, "little"), getLulaWho()]);
  const rows = [...new Set(tutors.map((t) => t.grade))].map((g) => ({ g, list: tutors.filter((t) => t.grade === g) }));
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="text-5xl sm:text-7xl">Meet the teachers</h1>
      <p className="mt-3 flex max-w-3xl items-center gap-4 text-xl sm:text-2xl">
        Tap a face to say hi. Each one has something fun to try!
        <SayButton text="Meet the teachers. Tap a face to say hi. Each one has something fun to try!" label="Read this to me" />
      </p>
      {who === "parent" && (
        <p className="mt-4 text-lg">
          These teach kindergarten to 5th grade.{" "}
          <Link href="/lula/educators" className="font-bold underline underline-offset-4">
            See the educators for middle and high school
          </Link>
        </p>
      )}
      {!tutors.length && <p className="little-card mt-8 p-6 text-xl">We&apos;re choosing our first teachers now. Each one gets a background check first.</p>}
      {rows.map(({ g, list }) => (
        <section key={g ?? "any"} className="mt-12">
          {g !== undefined && <h2 className="text-4xl">{gradeName(g)}</h2>}
          <ul className="mt-5 grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {list.map((t) => (
              <li key={t.member_id}>
                <Link href={`/lula/little/teachers/${t.slug}`} className="teach-card" style={{ "--c": t.color } as React.CSSProperties}>
                  <span className="teach-pic">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    {t.photo ? <img src={t.photo} alt="" loading="lazy" /> : <TutorFace tutor={t} size={150} />}
                  </span>
                  <span className="mt-3 text-xl leading-tight font-bold sm:mt-4 sm:text-3xl font-[family-name:var(--font-pop)]">{t.display_name}</span>
                  <span className="mt-1 text-lg font-bold">{t.subjects.map((s) => bucket(s).name).join(" and ")}</span>
                  <span className="mt-1 text-lg leading-snug">{t.headline}</span>
                  {t.sample && <span className="mt-2 text-base text-[var(--soft)]">Sample, not a real person</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <section id="ask" className="little-card mt-16 scroll-mt-24 p-6 sm:p-9">
        <h2 className="text-3xl sm:text-4xl">Grown-ups: ask for a teacher</h2>
        <p className="mb-6 mt-2 max-w-2xl text-lg">Tell us what your child is working on. We&apos;ll set it up with you, not with them.</p>
        <AskForm about="tutor" little />
      </section>
    </div>
  );
}
