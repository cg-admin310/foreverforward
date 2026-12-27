import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { notFound } from "next/navigation";
import { AskForm } from "@/components/lula/ask-form";
import { Banner } from "@/components/lula/banner";
import { FollowButton, PostCard, TutorFace, VideoCard } from "@/components/lula/tutor-feed";
import { bucket } from "@/lib/lula/buckets";
import { getLulaPlayer } from "@/lib/lula/server";
import { slotText } from "@/lib/lula/tutor-style";
import { getFans, getTutorFeed } from "@/lib/lula/tutors";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ slug: string }> };
const find = cache(async (slug: string) => {
  const { tutors, posts, videos } = await getTutorFeed(slug);
  return tutors[0] ? { tutor: tutors[0], posts, videos } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await find((await params).slug);
  return f ? generateSiteMetadata({ title: `${f.tutor.display_name}, Lula educator`, description: f.tutor.headline, path: `/lula/tutors/${f.tutor.slug}` }) : {};
}

export default async function TutorPage({ params }: Props) {
  const f = await find((await params).slug);
  if (!f) notFound();
  const { tutor: t, posts } = f;
  const player = await getLulaPlayer();
  const fans = await getFans(t.member_id, player?.isMember ? player.memberId : null);
  const canCheer = !!player?.isMember;
  const intro = f.videos.find((v) => v.is_intro);
  const videos = f.videos.filter((v) => v !== intro);
  const about = (
    <div className="space-y-5 text-xl leading-relaxed">
      {t.bio && <p className="whitespace-pre-wrap">{t.bio}</p>}
      <div>
        <h2 className="lula-shout text-3xl">How it goes with me</h2>
        <p className="mt-3 whitespace-pre-wrap">{t.how_i_teach}</p>
      </div>
    </div>
  );
  return (
    <div>
      <section className="relative overflow-hidden" style={{ background: t.color2 }}>
        <Banner color={t.color} back={t.color2} pattern={t.pattern} className="h-56 w-full sm:h-80" />
        <div className="relative mx-auto -mt-16 flex max-w-7xl flex-wrap items-end gap-x-8 gap-y-5 px-4 pb-10 sm:-mt-24 sm:px-6">
          <span className="inline-block rounded-full p-2" style={{ background: t.color }}>
            <TutorFace tutor={t} size={176} />
          </span>
          <div className="min-w-0 flex-1 basis-80">
            <h1 className="lula-shout text-5xl sm:text-7xl">{t.display_name}</h1>
            <p className="mt-3 text-xl font-semibold sm:text-2xl">{t.headline}</p>
          </div>
          <FollowButton tutorId={t.member_id} {...fans} canFollow={canCheer} />
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
        {intro ? (
          <div className="grid items-start gap-10 lg:grid-cols-[1.4fr_1fr]">
            <VideoCard video={intro} canCheer={canCheer} cheered={fans.cheered.includes(intro.id)} tall />
            {about}
          </div>
        ) : (
          <div className="max-w-3xl">{about}</div>
        )}
      </section>

      <section style={{ background: t.color }} className="py-12 text-[var(--ink)] sm:py-16">
        <dl className="mx-auto grid max-w-7xl gap-x-10 gap-y-8 px-4 text-lg sm:grid-cols-2 sm:px-6 lg:grid-cols-3">
          <div>
            <dt className="lula-shout text-2xl">I teach</dt>
            <dd className="mt-2 font-semibold">{t.subjects.map((s) => bucket(s).name).join(", ")}</dd>
          </div>
          {t.credentials.length > 0 && (
            <div>
              <dt className="lula-shout text-2xl">What I bring</dt>
              {t.credentials.map((c) => (
                <dd key={c} className="mt-2 font-semibold leading-snug">
                  {c}
                </dd>
              ))}
            </div>
          )}
          {t.interests.length > 0 && (
            <div>
              <dt className="lula-shout text-2xl">I&apos;m into</dt>
              <dd className="mt-2 font-semibold">{t.interests.join(", ")}</dd>
            </div>
          )}
          {t.ask_me && (
            <div>
              <dt className="lula-shout text-2xl">Ask me about</dt>
              <dd className="mt-2 font-semibold">{t.ask_me}</dd>
            </div>
          )}
        </dl>
      </section>

      {(videos.length > 0 || posts.length > 0) && (
        <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16">
          <h2 className="lula-shout text-4xl sm:text-5xl">Watch and try</h2>
          <div className="mt-8 grid items-start gap-6 md:grid-cols-2 xl:grid-cols-3">
            {videos.map((v) => (
              <VideoCard key={v.id} video={v} canCheer={canCheer} cheered={fans.cheered.includes(v.id)} />
            ))}
            {posts.map((p) => (
              <PostCard key={p.id} post={p} />
            ))}
          </div>
        </section>
      )}

      <section id="ask" className="scroll-mt-32 bg-[var(--deep)] py-12 sm:py-16">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <h2 className="lula-shout text-3xl sm:text-4xl">Grown-ups: work with {t.display_name}</h2>
            <p className="mt-4 text-lg leading-relaxed text-[var(--soft)]">Ask for a time and we&apos;ll set it up with you. Kids and educators can&apos;t message each other here.</p>
            <p className="mt-4 text-lg leading-relaxed">
              Already have a parent account?{" "}
              <Link href="/lula/family" className="font-semibold underline underline-offset-4">
                Ask from your family page
              </Link>
            </p>
            {(["one", "group"] as const).map((k) => {
              const times = t.hours.filter((h) => h.kind === k);
              return times.length ? (
                <div key={k} className="mt-6">
                  <h3 className="text-xl font-bold">{k === "one" ? "One on one" : "Small group"}</h3>
                  <ul className="mt-1.5 space-y-1 text-lg">
                    {times.map((h) => (
                      <li key={`${h.day}${h.from}`}>{slotText(h)}</li>
                    ))}
                  </ul>
                </div>
              ) : null;
            })}
            {t.hours.length > 0 && <p className="mt-4 text-[var(--soft)]">Los Angeles time.</p>}
          </div>
          <AskForm about="tutor" tutor={t.display_name} subject={bucket(t.subjects[0]).name} times={t.hours.map((h) => `${slotText(h)} (${h.kind === "one" ? "one on one" : "group"})`)} />
        </div>
      </section>
    </div>
  );
}
