// The teen classes, for teens and their families. The same courses partner
// organizations teach in the Learning Network; what's in each one is read from
// the course itself, so the two never drift apart.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPublicSyllabus } from "@/components/network/syllabus/data";
import { TEEN_CLASSES } from "@/lib/data/learning-network";
import { isLulaOrg, orgOf } from "@/lib/lula/school";
import { getLulaPlayer, hasFamily } from "@/lib/lula/server";
import { getOpenClasses } from "@/lib/network/open-classes";
import { pageMetadata } from "@/lib/seo/pages";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return TEEN_CLASSES.some((c) => c.slug === slug) ? pageMetadata(`/lula/courses/${slug}`) : { title: "Course not found", robots: { index: false } };
}

export default async function LulaClassPage({ params }: Props) {
  const { slug } = await params;
  const c = TEEN_CLASSES.find((x) => x.slug === slug);
  if (!c) notFound();
  const [player, loaded, open, family] = await Promise.all([getLulaPlayer(), getPublicSyllabus(slug).catch(() => null), getOpenClasses("teens"), hasFamily()]);
  // A grown-up reading it before signing a teen up. The course list is on the kids' side.
  const grownUp = family && !player;
  // Classes partner organizations opened to the public. Ours fill from LULA accounts.
  const nearby = open.filter((x) => x.courseSlug === slug && !x.isHost && !isLulaOrg(x.orgSlug));
  const chapters = loaded?.syllabus.chapters.map((x) => x.title) ?? [];
  const inSchool = !!player?.school && player.inClasses;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <Link href={grownUp ? "/lula/family" : "/lula/courses"} className="font-semibold text-[var(--soft)] underline underline-offset-4 hover:text-white">
        {grownUp ? "My family" : "All courses"}
      </Link>
      <div className="mt-6 grid gap-8 lg:grid-cols-[1.1fr_1fr] lg:items-center">
        <div>
          <h1 className="lula-shout text-6xl sm:text-8xl">{c.name}</h1>
          <p className="mt-5 max-w-xl text-xl leading-relaxed text-[var(--soft)]">{c.line}</p>
          <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
            {[
              ["For", "Ages 13 to 18"],
              ["How long", c.length],
              ["Costs", "Nothing"],
            ].map(([t, d]) => (
              <div key={t}>
                <dt className="text-[var(--soft)]">{t}</dt>
                <dd className="text-lg font-bold">{d}</dd>
              </div>
            ))}
          </dl>
          <Link href={inSchool ? `/network/${orgOf(player!.school!)}/courses` : family ? "/lula/family" : "/lula/family#set-up"} className="lula-btn mt-8">
            {inSchool ? "Go to your classes" : family ? "Open my family page" : "Set up a family account"}
          </Link>
          {!inSchool && !family && <p className="mt-3 text-[var(--soft)]">A parent or guardian does this part.</p>}
        </div>
        <div className="relative aspect-[4/3] overflow-hidden rounded-3xl bg-[var(--panel)]">
          <Image src={c.image} alt="" fill priority sizes="(min-width: 1024px) 34rem, 100vw" className="object-cover" />
        </div>
      </div>

      {chapters.length > 0 && (
        <section className="mt-16" aria-labelledby="inside">
          <h2 id="inside" className="lula-shout text-4xl">What you do</h2>
          <ol className="mt-6 grid gap-x-10 sm:grid-cols-2">
            {chapters.map((title, i) => (
              <li key={title} className="flex items-baseline gap-4 border-t border-[var(--line)] py-4 text-lg font-bold">
                <span className="w-6 tabular-nums text-[var(--gold)]">{i + 1}</span>
                {title}
              </li>
            ))}
          </ol>
        </section>
      )}

      {nearby.length > 0 && (
        <section className="mt-16" aria-labelledby="open">
          <h2 id="open" className="lula-shout text-4xl">Open at our partners</h2>
          <ul className="mt-6 grid gap-4 md:grid-cols-2">
            {nearby.map((x) => (
              <li key={x.id} className="rounded-2xl bg-[var(--panel)] p-6">
                <p className="text-xl font-bold">{x.orgName}</p>
                <p className="mt-1 text-[var(--soft)]">
                  {x.running ? "Running now" : x.startsOn ? `Starts ${new Date(`${x.startsOn}T12:00:00`).toLocaleDateString("en-US", { month: "long", day: "numeric" })}` : "Dates coming soon"}
                  {x.scheduleNote ? `. ${x.scheduleNote}` : ""}
                </p>
                <Link href={x.joinHref} className="lula-btn-quiet mt-4">
                  Ask to join
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-16 max-w-3xl" aria-labelledby="join">
        <h2 id="join" className="lula-shout text-4xl">How to get in</h2>
        <ol className="mt-6 space-y-4 text-lg leading-relaxed text-[var(--soft)]">
          <li><strong className="text-white">Your parent or guardian makes a free account,</strong> then adds you to it.</li>
          <li><strong className="text-white">We talk with them once,</strong> so we know it&apos;s really them.</li>
          <li><strong className="text-white">We put you in a class</strong> when the next one opens. It&apos;s taught in person in Los Angeles by a trained instructor.</li>
        </ol>
        <p className="mt-8 text-[var(--soft)]">
          Run a school or a teen program?{" "}
          <Link href="/network/join-the-network" className="font-semibold text-white underline underline-offset-4">
            Teach our courses to your teens
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
