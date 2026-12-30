import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { AskForm } from "@/components/lula/ask-form";
import { TutorFace, VideoCard } from "@/components/lula/educators/bits";
import { SayButton } from "@/components/lula/little/say-button";
import { TryIt } from "@/components/lula/little/try-it";
import { bucket } from "@/lib/lula/buckets";
import { gradeName, inSide } from "@/lib/lula/school";
import { getLulaPlayer } from "@/lib/lula/server";
import { slotText } from "@/lib/lula/tutor-style";
import { getTutorFeed } from "@/lib/lula/tutors";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ slug: string }> };
const find = cache(async (slug: string) => {
  const f = await getTutorFeed(slug);
  return f.tutors[0] ? { ...f, t: f.tutors[0] } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await find((await params).slug);
  return f ? generateSiteMetadata({ title: `${f.t.display_name}, LULA Littles teacher`, description: f.t.headline, path: `/lula/little/teachers/${f.t.slug}` }) : {};
}

export default async function TeacherPage({ params }: Props) {
  const f = await find((await params).slug);
  if (!f) notFound();
  const { t } = f;
  if (t.schools?.length && !inSide(t.schools, "little")) redirect(`/lula/educators/${t.slug}`);
  const player = await getLulaPlayer();
  const hello = `Hi! I'm ${t.display_name}. ${t.headline} ${t.how_i_teach}`;
  return (
    <div style={{ "--c": t.color } as React.CSSProperties}>
      {t.sample && <p className="bg-white px-4 py-2.5 text-center font-bold">This is a sample page. {t.display_name} isn&apos;t a real person.</p>}
      <section className="teach-hero">
        <div className="mx-auto grid max-w-6xl items-center gap-x-12 gap-y-8 px-4 py-10 sm:px-6 sm:py-14 md:grid-cols-[22rem_1fr]">
          <span className="teach-pic is-big">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {t.photo ? <img src={t.photo} alt={t.sample ? "A made-up teacher, smiling" : t.display_name} /> : <TutorFace tutor={t} size={280} />}
          </span>
          <div className="little-card p-6 sm:p-8">
            <h1 className="text-4xl sm:text-6xl">Hi! I&apos;m {t.display_name}.</h1>
            <p className="mt-3 text-2xl font-bold leading-snug">{t.headline}</p>
            <p className="mt-3 text-xl leading-relaxed">{t.how_i_teach}</p>
            <p className="mt-5 flex items-center gap-4 text-lg font-bold">
              <SayButton text={hello} label={`Hear ${t.display_name} say hi`} />
              {t.subjects.map((s) => bucket(s).name).join(" and ")}
              {t.grade !== undefined && `, ${gradeName(t.grade)}`}
            </p>
          </div>
        </div>
      </section>
      <div className="mx-auto max-w-6xl space-y-14 px-4 py-12 sm:px-6 sm:py-16">
        {f.posts.filter((p) => p.answer).slice(0, 2).map((p) => (
          <TryIt key={p.id} title={p.title} body={p.body} answer={p.answer!} image={p.image} />
        ))}
        {t.interests.length > 0 && (
          <section>
            <h2 className="text-4xl">Things I love</h2>
            <ul className="mt-5 flex flex-wrap gap-3">
              {t.interests.map((x) => (
                <li key={x} className="rounded-full bg-[var(--c)] px-6 py-2.5 text-xl font-bold">
                  {x}
                </li>
              ))}
            </ul>
          </section>
        )}
        {f.videos.map((v) => (
          <VideoCard key={v.id} video={v} canCheer={!!player?.isMember} />
        ))}
        <section id="ask" className="little-card scroll-mt-24 p-6 sm:p-9">
          <h2 className="text-3xl sm:text-4xl">Grown-ups: ask for a time with {t.display_name}</h2>
          <p className="mb-5 mt-2 max-w-2xl text-lg leading-relaxed">
            {t.hours.length > 0 && `Teaches ${t.hours.map((h) => slotText(h)).join("; ")}, Los Angeles time. `}
            We set up every session with you. Children and teachers can&apos;t message each other here.
          </p>
          {t.sample ? <p className="text-lg font-bold">On a real teacher&apos;s page, a parent or guardian asks for a time right here.</p> : <AskForm little about="tutor" tutor={t.display_name} subject={bucket(t.subjects[0]).name} times={t.hours.map((h) => `${slotText(h)} (${h.kind === "one" ? "one on one" : "group"})`)} />}
        </section>
        <Link href="/lula/little/teachers" className="little-btn">
          All the teachers
        </Link>
      </div>
    </div>
  );
}
