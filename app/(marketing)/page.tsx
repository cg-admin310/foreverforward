import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import { CtaBand } from "@/components/marketing/blocks";
import { NeighborhoodBlock } from "@/components/home/block";
import { WhatsNext } from "@/components/home/whats-next";
import { BLOCK } from "@/lib/data/block";
import { phaseAt } from "@/lib/block/sun";
import { PUBLISHED_WORK } from "@/lib/data/work";
import { MISSION } from "@/lib/constants";

// The "What's next" strip reads the events calendar; refresh it every 30 minutes.
export const revalidate = 1800;

const TITLE = "Forever Forward | The Future Belongs to Our Community";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: MISSION.meta,
  openGraph: { title: TITLE, description: MISSION.short, type: "website", url: "/" },
  twitter: { card: "summary_large_image", title: TITLE, description: MISSION.short },
  alternates: { canonical: "/" },
};

const FEATURED_WORK = ["a-new-day-foundation", "eves-garden-of-wellness", "carson-arts-foundation"];

const LINK = "font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:decoration-[#0F1E45]";

export default function HomePage() {
  const work = FEATURED_WORK.map((slug) => PUBLISHED_WORK.find((w) => w.slug === slug)).filter((w) => w !== undefined);

  return (
    <>
      {/* Hero: the headline paints first; the block draws under it */}
      <section className="relative overflow-hidden bg-[#0F1E45] ff-dark pb-12 pt-28 sm:pt-36">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr] lg:items-end">
            <h1 className="text-[2.6rem] font-extrabold leading-[0.98] tracking-tight text-[#F5F7FC] sm:text-6xl lg:text-7xl">
              The future belongs to <span className="text-[#F2A93B]">our community.</span>
            </h1>
            <div>
              <p className="text-lg leading-relaxed text-[#B8C2DC]">{MISSION.short}</p>
              <div className="mt-6 flex flex-col gap-3 sm:flex-row">
                <Link
                  href="/programs"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]"
                >
                  Find your program <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
                <Link
                  href="/programs/tech-for-organizations"
                  className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#B8C2DC]/50 px-6 font-semibold text-[#F5F7FC] hover:border-[#F5F7FC]"
                >
                  Get tech help
                </Link>
              </div>
            </div>
          </div>
          <div className="mt-10 sm:mt-12">
            <NeighborhoodBlock serverPhase={phaseAt(new Date())} />
          </div>
        </div>
      </section>

      <WhatsNext />

      {/* The five things, in the same order as the lit places */}
      <section aria-labelledby="what-we-do" className="bg-[#F5F7FC] ff-light py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="what-we-do" className="max-w-3xl text-3xl font-extrabold tracking-tight text-[#0F1E45] sm:text-5xl">
            Five things we do, all in the neighborhood.
          </h2>
          <ol className="mt-10 border-b border-[#CBD2E3]">
            {BLOCK.map((p) => (
              <li key={p.id} className="grid gap-4 border-t border-[#CBD2E3] py-7 md:grid-cols-[4.5rem_minmax(0,16rem)_minmax(0,1fr)_auto] md:items-baseline md:gap-8">
                <span aria-hidden className="text-4xl font-extrabold tabular-nums text-[#8A5300]">
                  {p.n}
                </span>
                <div>
                  <h3 className="text-xl font-extrabold text-[#0F1E45]">{p.name}</h3>
                  <p className="mt-1 text-sm text-[#4A5677]">{p.who}</p>
                </div>
                <p className="leading-relaxed text-[#0F1E45]">{p.line}</p>
                <Link href={p.links[0].href} className={`${LINK} whitespace-nowrap`}>
                  {p.links[0].label}
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Proof: organizations we're already building with */}
      <section aria-labelledby="our-work" className="bg-white ff-light py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 id="our-work" className="max-w-2xl text-3xl font-extrabold tracking-tight text-[#0F1E45] sm:text-4xl">
              Already building with organizations around LA.
            </h2>
            <Link href="/our-work" className={LINK}>
              See all our work
            </Link>
          </div>
          <ul className="mt-10 grid gap-8 md:grid-cols-3">
            {work.map((w) => (
              <li key={w.slug} className="border-t-2 border-[#0F1E45] pt-5">
                <h3 className="text-lg font-extrabold text-[#0F1E45]">{w.org}</h3>
                <p className="mt-1 text-sm text-[#4A5677]">{w.where}</p>
                <p className="mt-3 leading-relaxed text-[#0F1E45]">{w.did.join(" ")}</p>
                <p className="mt-3 text-sm leading-relaxed text-[#4A5677]">{w.changed}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Free tools we built */}
      <section aria-labelledby="tools" className="bg-[#0F1E45] ff-dark py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:px-8">
          <div>
            <p className="font-semibold text-[#FFC85C]">Free for parents</p>
            <h2 id="tools" className="mt-2 text-3xl font-extrabold tracking-tight text-[#F5F7FC] sm:text-5xl">
              Marigold reads your child&apos;s IEP with you.
            </h2>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#B8C2DC]">
              Upload the plan your school gave you. Marigold explains it in plain language: what services your child
              gets, how often, and what to ask at the next meeting. Free, always.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <Link
                href="/programs/marigold"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]"
              >
                Meet Marigold <ArrowRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
            <p className="mt-4 text-sm text-[#B8C2DC]">It explains; it isn&apos;t legal or educational advice.</p>
          </div>
          {/* An example of what Marigold shows, drawn in markup (not a screenshot) */}
          <figure className="rounded-2xl border border-[#33447A] bg-[#0A1533] ff-dark p-5 sm:p-6">
            <figcaption className="text-xs font-semibold text-[#B8C2DC]">Example of a plain-language summary</figcaption>
            <dl className="mt-4 divide-y divide-[#1B2D5C]">
              {[
                ["Speech therapy", "30 minutes, twice a week, in a small group."],
                ["Reading goal", "Read a short grade-level passage and retell it in order."],
                ["Ask at the meeting", "How will you measure progress, and when will I see it?"],
              ].map(([k, v]) => (
                <div key={k} className="py-3">
                  <dt className="font-semibold text-[#FFC85C]">{k}</dt>
                  <dd className="mt-1 text-[#F5F7FC]">{v}</dd>
                </div>
              ))}
            </dl>
          </figure>
          <div className="lg:col-span-2">
            <div className="flex flex-col gap-3 rounded-2xl border border-[#33447A] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
              <p className="text-[#F5F7FC]">
                <span className="font-semibold text-[#FFC85C]">In development: Travis.</span>{" "}
                <span className="text-[#B8C2DC]">
                  An AI resource manager that will answer calls and match people to local help.
                </span>
              </p>
              <Link
                href="/about/travis"
                className="inline-flex min-h-11 shrink-0 items-center gap-1.5 font-semibold text-[#F5F7FC] underline decoration-[#F2A93B] decoration-2 underline-offset-4"
              >
                Meet Travis <ArrowUpRight className="h-4 w-4" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* TJ's own words (MISSION.founderNote) */}
      <section aria-labelledby="founder" className="bg-[#F5F7FC] ff-light py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 sm:px-6 md:grid-cols-[14rem_1fr] lg:px-8">
          <div className="relative aspect-square w-full max-w-[14rem] overflow-hidden rounded-3xl bg-[#ECEFF7] ff-light">
            <Image
              src="/images/brand/founderpic.jpg"
              alt="Thomas TJ Wilform, founder of Forever Forward, holding a smiling child"
              fill
              sizes="14rem"
              className="object-cover"
            />
          </div>
          <div>
            <h2 id="founder" className="sr-only">
              From our founder
            </h2>
            <blockquote>
              <p className="max-w-3xl text-2xl font-extrabold leading-snug tracking-tight text-[#0F1E45] sm:text-3xl">
                &ldquo;{MISSION.founderNote}&rdquo;
              </p>
              <footer className="mt-4 text-[#4A5677]">
                Thomas &ldquo;TJ&rdquo; Wilform, founder. <span className="font-semibold text-[#0F1E45]">{MISSION.mantra}</span>
              </footer>
            </blockquote>
            <Link href="/about" className={`mt-5 inline-block ${LINK}`}>
              Our story
            </Link>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Your move"
        title="Start something free today, or help someone else start."
        body="Find a program or a free course for you or your kids. Or put your gift where the future gets built."
        primary={{ href: "/programs", label: "Find your program" }}
        secondary={{ href: "/get-involved/donate", label: "Donate" }}
      />
    </>
  );
}
