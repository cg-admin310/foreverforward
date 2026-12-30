import type { Metadata } from "next";
import Link from "next/link";
import { cache } from "react";
import { notFound, redirect } from "next/navigation";
import { AskForm } from "@/components/lula/ask-form";
import { Banner } from "@/components/lula/banner";
import { FollowButton, VideoCard } from "@/components/lula/educators/bits";
import { FeedPost, Guess } from "@/components/lula/educators/post";
import { TutorWorld } from "@/components/lula/tutor/world";
import { cn } from "@/lib/utils";
import { bucket } from "@/lib/lula/buckets";
import { gradeName, inSide } from "@/lib/lula/school";
import { getLulaPlayer } from "@/lib/lula/server";
import { clock, DAYS, slotText } from "@/lib/lula/tutor-style";
import { getFans, getTutorFeed } from "@/lib/lula/tutors";
import { generateSiteMetadata } from "@/lib/seo/metadata";

type Props = { params: Promise<{ slug: string }> };
const find = cache(async (slug: string) => {
  const { tutors, posts, videos } = await getTutorFeed(slug);
  return tutors[0] ? { tutor: tutors[0], posts, videos } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const f = await find((await params).slug);
  return f ? generateSiteMetadata({ title: `${f.tutor.display_name}, LULA educator`, description: f.tutor.headline, path: `/lula/educators/${f.tutor.slug}` }) : {};
}

export default async function EducatorPage({ params }: Props) {
  const f = await find((await params).slug);
  if (!f) notFound();
  const { tutor: t } = f;
  // Somebody who only teaches Littles has a page over there.
  if (t.schools?.length && !inSide(t.schools, "teen")) redirect(`/lula/little/teachers/${t.slug}`);
  const player = await getLulaPlayer();
  const fans = await getFans(t.member_id, player?.isMember ? player.memberId : null);
  const canCheer = !!player?.isMember;
  const intro = f.videos.find((v) => v.is_intro);
  const videos = f.videos.filter((v) => v !== intro);
  const puzzle = f.posts.find((p) => p.kind === "challenge" && p.answer);
  const posts = f.posts.filter((p) => p !== puzzle);
  const names = t.display_name.split(/\s+/).filter((w) => !/^(mr|ms|mrs|mx|dr|coach)\.?$/i.test(w));
  const call = names[0] ?? t.display_name;
  const letters = names.map((w) => w[0].toUpperCase()).join("").slice(0, 2);
  const lit = { background: t.color, color: "#0b1230" };
  return (
    <div className="edu" style={{ "--c": t.color, "--b": t.color2 } as React.CSSProperties}>
      {t.sample && <p className="bg-white px-4 py-2.5 text-center font-bold text-[#0b1230]">This is a sample page. {t.display_name} isn&apos;t a real person.</p>}
      <section className="edu-hero">
        <Banner color={t.color} back="transparent" pattern={t.pattern} className="absolute inset-0 -z-10 h-full w-full opacity-[0.16]" />
        <div className="edu-hero-pic">
          {t.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={t.photo} alt={t.sample ? "A made-up educator, smiling" : t.display_name} />
          ) : (
            <TutorWorld subject={t.subjects[0]} pattern={t.pattern} color={t.color} letters={letters} />
          )}
        </div>
        <div className="edu-hero-words">
          <Link href="/lula/educators" className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">
            All educators
          </Link>
          <p className="mt-4 flex flex-wrap gap-2 text-lg font-extrabold">
            {t.subjects.map((s) => (
              <span key={s} className="rounded-md px-3 py-1" style={lit}>
                {bucket(s).name}
              </span>
            ))}
            {t.grade !== undefined && <span className="rounded-md bg-white px-3 py-1 text-[#0b1230]">{gradeName(t.grade)}</span>}
          </p>
          <h1 className="lula-shout mt-4 text-[clamp(3.4rem,8.4vw,8.6rem)]">{t.display_name}</h1>
          <p className="mt-5 max-w-2xl text-2xl font-semibold leading-snug sm:text-4xl sm:leading-snug">{t.headline}</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <a href="#ask" className="inline-flex min-h-14 items-center rounded-xl px-7 text-lg font-extrabold" style={lit}>
              Work with {call}
            </a>
            <FollowButton tutorId={t.member_id} {...fans} canFollow={canCheer} />
          </div>
        </div>
      </section>

      <div className="edu-board">
        <section className="edu-box" style={{ gridArea: "how" }}>
          <h2 className="lula-shout text-3xl sm:text-5xl">How it goes with me</h2>
          <p className="mt-5 whitespace-pre-wrap text-xl font-medium leading-relaxed sm:text-2xl sm:leading-relaxed">{t.how_i_teach}</p>
          {t.bio && <p className="mt-5 whitespace-pre-wrap text-lg leading-relaxed opacity-90">{t.bio}</p>}
        </section>
        {t.ask_me && (
          <section className="edu-box" style={{ gridArea: "ask", ...lit }}>
            <h2 className="text-xl font-extrabold">Ask me</h2>
            <p className="lula-shout mt-3 text-3xl sm:text-4xl">{t.ask_me}</p>
          </section>
        )}
        <section className="edu-box !p-0" style={{ gridArea: "toy" }}>
          <div className="relative h-64 lg:h-full">
            <TutorWorld subject={t.subjects[0]} pattern={t.pattern} color={t.color} letters={letters} />
          </div>
        </section>
        {t.interests.length > 0 && (
          <section className="edu-box" style={{ gridArea: "into", background: "#fbf1e3", color: "#0b1230" }}>
            <h2 className="text-xl font-extrabold">I&apos;m into</h2>
            <ul className="mt-4 flex flex-wrap gap-2">
              {t.interests.map((x) => (
                <li key={x} className="rounded-full border-2 border-[#0b1230] px-4 py-1.5 text-lg font-bold">
                  {x}
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="edu-box" style={{ gridArea: "when" }}>
          <h2 className="text-xl font-extrabold">My week</h2>
          <ul className="mt-4 grid grid-cols-7 gap-1.5">
            {DAYS.map((d, i) => (
              <li key={d} className={cn("grid h-14 place-items-center rounded-lg text-lg font-extrabold", !t.hours.some((h) => h.day === i) && "bg-[#ffffff14]")} style={t.hours.some((h) => h.day === i) ? lit : undefined}>
                <span aria-hidden>{d[0]}</span>
                <span className="sr-only">
                  {d}: {t.hours.some((h) => h.day === i) ? "teaching" : "off"}
                </span>
              </li>
            ))}
          </ul>
          <ul className="mt-4 space-y-1.5 text-lg">
            {[...t.hours].sort((a, b) => a.day - b.day || a.from.localeCompare(b.from)).map((h) => (
              <li key={`${h.day}${h.from}`}>
                <strong>{DAYS[h.day]}</strong>, {clock(h.from)} to {clock(h.to)}, {h.kind === "one" ? "one on one" : "small group"}
              </li>
            ))}
          </ul>
          <p className="mt-3 opacity-80">Los Angeles time</p>
        </section>
        {t.credentials.length > 0 && (
          <section className="edu-box" style={{ gridArea: "bring" }}>
            <h2 className="text-xl font-extrabold">What I bring</h2>
            <ul className="mt-3 space-y-2 text-lg leading-snug">
              {t.credentials.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
          </section>
        )}
      </div>

      {puzzle && (
        <section className="mx-auto max-w-[96rem] px-4 pb-16 sm:px-8" aria-labelledby="puzzle">
          <div className="edu-puzzle">
            <h2 id="puzzle" className="lula-shout text-4xl sm:text-7xl">
              {puzzle.title}
            </h2>
            <div>
              <p className="text-xl font-medium leading-relaxed sm:text-2xl sm:leading-relaxed">{puzzle.body}</p>
              <Guess answer={puzzle.answer!} color={t.color} big />
            </div>
          </div>
        </section>
      )}

      {(intro || videos.length > 0 || posts.length > 0) && (
        <section className="mx-auto max-w-[44rem] px-4 pb-20" aria-labelledby="posts">
          <h2 id="posts" className="lula-shout text-4xl sm:text-6xl">
            From {call}
          </h2>
          <div className="mt-8 space-y-7">
            {[...(intro ? [intro] : []), ...videos].map((v, i) => (
              <VideoCard key={v.id} video={v} canCheer={canCheer} cheered={fans.cheered.includes(v.id)} tall={!i} />
            ))}
            {posts.map((p) => (
              <FeedPost key={p.id} post={p} tutor={t} />
            ))}
          </div>
        </section>
      )}

      <section id="ask" className="scroll-mt-20 bg-[var(--deep)] py-12 sm:py-16">
        <div className="mx-auto grid max-w-[96rem] gap-10 px-4 sm:px-8 lg:grid-cols-[1fr_1.5fr]">
          <div>
            <h2 className="lula-shout text-4xl sm:text-5xl">Grown-ups: work with {call}</h2>
            <p className="mt-4 max-w-xl text-lg leading-relaxed">
              Ask for a time and we&apos;ll set it up with you. Teens and educators can&apos;t message each other here. Already have a parent account?{" "}
              <Link href="/lula/family" className="font-semibold underline underline-offset-4">
                Ask from your family page
              </Link>
            </p>
          </div>
          {t.sample ? (
            <p className="self-start rounded-2xl bg-[var(--panel)] p-6 text-lg leading-relaxed">On a real educator&apos;s page, a parent or guardian asks for a time right here.</p>
          ) : (
            <AskForm about="tutor" tutor={t.display_name} subject={bucket(t.subjects[0]).name} times={t.hours.map((h) => `${slotText(h)} (${h.kind === "one" ? "one on one" : "group"})`)} />
          )}
        </div>
      </section>
    </div>
  );
}
