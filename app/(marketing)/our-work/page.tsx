import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CtaBand, Eyebrow, Highlight, PrimaryButton, SecondaryButton, Steps } from "@/components/marketing/blocks";
import { PUBLISHED_WORK, STATUS_LABEL, type WorkStory } from "@/lib/data/work";
import { JsonLd, generateBreadcrumbSchema } from "@/lib/seo/jsonld";

const DESCRIPTION =
  "Websites, member systems, AI tools and free courses Forever Forward has built with nonprofits and community organizations around Los Angeles: the problem, what we built, and what changed.";

export const metadata: Metadata = {
  title: "Our work",
  description: DESCRIPTION,
  alternates: { canonical: "/our-work" },
  openGraph: { title: "Our work | Forever Forward", description: DESCRIPTION, url: "/our-work", type: "website" },
};

const HOW = [
  {
    title: "Start with one real task",
    body: "We sit down with you and pick one thing that eats your week: intake, sign-ups, reporting, a website that doesn't work for you.",
  },
  {
    title: "Build it with you",
    body: "We build it alongside your team, with the tools you already use where we can, and AI where it saves real time.",
  },
  {
    title: "Leave you running it",
    body: "We show your people how it works and how to change it, so you're not stuck waiting on anybody.",
  },
] as const;

function StatusTag({ status }: { status: WorkStory["status"] }) {
  const live = status === "live";
  return (
    <span
      className={
        live
          ? "inline-flex items-center gap-1.5 rounded-full bg-[#0F1E45] ff-dark px-2.5 py-1 text-xs font-semibold text-white"
          : "inline-flex items-center gap-1.5 rounded-full border border-[#0F1E45]/20 px-2.5 py-1 text-xs font-semibold text-[#0F1E45]"
      }
    >
      <span aria-hidden className={live ? "h-1.5 w-1.5 rounded-full bg-[#FFC85C]" : "h-1.5 w-1.5 rounded-full bg-[#4A5677]"} />
      {STATUS_LABEL[status]}
    </span>
  );
}

function StoryRow({ story, index }: { story: WorkStory; index: number }) {
  const external = story.url?.startsWith("http");
  return (
    <li className="grid gap-6 border-t border-[#0F1E45]/12 py-10 lg:grid-cols-[5rem_minmax(0,18rem)_minmax(0,1fr)] lg:gap-10">
      <span aria-hidden className="font-mono text-sm text-[var(--ff-muted)]">
        {String(index + 1).padStart(2, "0")}
      </span>
      <div>
        <h3 className="text-2xl font-semibold leading-tight tracking-tight text-[#0F1E45]">{story.org}</h3>
        <p className="mt-2 text-sm text-[var(--ff-muted)]">{story.where}</p>
        <p className="mt-3 text-sm leading-relaxed text-[#0F1E45]">{story.serves}</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <StatusTag status={story.status} />
          {story.url &&
            (external ? (
              <a
                href={story.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:decoration-[#0F1E45]"
              >
                Visit {story.kind === "ours" ? story.org : "their site"}
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                <span className="sr-only">(opens in a new tab)</span>
              </a>
            ) : (
              <Link
                href={story.url}
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:decoration-[#0F1E45]"
              >
                See {story.org}
              </Link>
            ))}
        </div>
      </div>
      <dl className="grid gap-5 sm:grid-cols-3">
        <div>
          <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ff-muted)]">The problem</dt>
          <dd className="mt-2 text-[15px] leading-relaxed text-[#0F1E45]">{story.problem}</dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ff-muted)]">What we did</dt>
          <dd className="mt-2">
            <ul className="space-y-1.5 text-[15px] leading-relaxed text-[#0F1E45]">
              {story.did.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </dd>
        </div>
        <div>
          <dt className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--ff-muted)]">What changed</dt>
          <dd className="mt-2 text-[15px] leading-relaxed text-[#0F1E45]">{story.changed}</dd>
        </div>
      </dl>
    </li>
  );
}

export default function OurWorkPage() {
  const partners = PUBLISHED_WORK.filter((w) => w.kind === "partner");
  const ours = PUBLISHED_WORK.filter((w) => w.kind === "ours");

  return (
    <>
      <JsonLd
        data={generateBreadcrumbSchema([
          { name: "Home", url: "/" },
          { name: "Our work", url: "/our-work" },
        ])}
      />

      <section className="relative overflow-hidden bg-[#0A1533] ff-dark pb-16 pt-32 sm:pb-20 sm:pt-40">
        <div className="absolute inset-0 bg-starfield opacity-40" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <Eyebrow light>Our work</Eyebrow>
          <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl">
            We build technology for the people <span className="text-[#FFC85C]">doing the work.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/75">
            Websites, member systems, AI tools and free courses for nonprofits and community organizations around Los
            Angeles. Here&apos;s what we&apos;ve built, what we&apos;re building, and what changed.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <PrimaryButton href="/programs/tech-for-organizations">Get tech help for your organization</PrimaryButton>
            <SecondaryButton href="#partners" light>
              See the work
            </SecondaryButton>
          </div>
        </div>
      </section>

      <section className="bg-[#F5F7FC] ff-light py-16 sm:py-20" aria-labelledby="how-heading">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="how-heading" className="max-w-2xl text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
            How we work with an <Highlight>organization</Highlight>
          </h2>
          <div className="mt-10">
            <Steps steps={HOW} />
          </div>
        </div>
      </section>

      <section id="partners" className="scroll-mt-24 bg-white ff-light py-16 sm:py-24" aria-labelledby="partners-heading">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="partners-heading" className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
            With organizations around LA
          </h2>
          <p className="mt-3 max-w-2xl text-[var(--ff-muted)]">
            Nonprofits and community groups that help people every day. We build with them, not just for them.
          </p>
          <ol className="mt-10 border-b border-[#0F1E45]/12">
            {partners.map((s, i) => (
              <StoryRow key={s.slug} story={s} index={i} />
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-[#F5F7FC] ff-light py-16 sm:py-24" aria-labelledby="ours-heading">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="ours-heading" className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
            Tools we built for the community
          </h2>
          <p className="mt-3 max-w-2xl text-[var(--ff-muted)]">Free to use. Built for the problems we kept seeing.</p>
          <ol className="mt-10 border-b border-[#0F1E45]/12">
            {ours.map((s, i) => (
              <StoryRow key={s.slug} story={s} index={partners.length + i} />
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-white ff-light py-16 sm:py-24" aria-labelledby="who-heading">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 sm:px-6 lg:grid-cols-[18rem_1fr] lg:px-8">
          <div className="relative aspect-square w-full max-w-xs overflow-hidden rounded-3xl bg-[#ECEFF7] ff-light">
            <Image
              src="/images/brand/founderpic.jpg"
              alt="Thomas TJ Wilform, founder of Forever Forward, smiling in a playground selfie with two kids"
              fill
              sizes="(min-width: 1024px) 18rem, 80vw"
              className="object-cover"
            />
          </div>
          <div>
            <h2 id="who-heading" className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
              Who does the work
            </h2>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#0F1E45]">
              Thomas &ldquo;TJ&rdquo; Wilform founded Forever Forward in 2023. A father from Compton, TJ built and ran
              data center and IT systems for a living, and now builds websites, member systems, AI tools and courses
              for the organizations that hold our community together.
            </p>
            <p className="mt-4 max-w-2xl leading-relaxed text-[var(--ff-muted)]">
              TJ also teaches: free Future Tech Sessions in the neighborhood, workshops for kids, and courses any
              organization can run with its own members.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <SecondaryButton href="/programs/future-tech-sessions">Future Tech Sessions</SecondaryButton>
              <SecondaryButton href="/network/join-the-network">Courses for organizations</SecondaryButton>
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Work with us"
        title="Bring us one task you'd like to make easier."
        body="Tell us about your organization and the thing that takes too much of your time. We'll tell you honestly whether we can help."
        primary={{ href: "/get-involved/partner#partner-form", label: "Start the conversation" }}
        secondary={{ href: "/programs/tech-for-organizations", label: "What we help with" }}
      />
    </>
  );
}
