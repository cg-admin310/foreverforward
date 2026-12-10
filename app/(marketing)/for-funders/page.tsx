import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CtaBand, Eyebrow, PrimaryButton, SecondaryButton } from "@/components/marketing/blocks";
import { CHANGE, CURRICULUM, MEASURES, MEASURES_NOTE, STORY, STORY_TAKEAWAY, WHO_WE_SERVE, type SourcedFigure } from "@/lib/data/funders";
import { PUBLISHED_WORK } from "@/lib/data/work";
import { CONTACT_INFO, MISSION } from "@/lib/constants";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/for-funders");

const LINK =
  "font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4 hover:decoration-[#0F1E45]";

function SectionTitle({ id, children, intro }: { id: string; children: React.ReactNode; intro?: string }) {
  return (
    <div className="max-w-3xl">
      <h2 id={id} className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
        {children}
      </h2>
      {intro && <p className="mt-3 text-[var(--ff-muted)]">{intro}</p>}
    </div>
  );
}

function Figure({ f }: { f: SourcedFigure }) {
  const max = f.bars ? Math.max(...f.bars.map((b) => b.value)) : 0;
  return (
    <>
      <p className="text-5xl font-semibold tracking-tight text-[#0F1E45] tabular-nums">{f.value}</p>
      <p className="mt-2 text-[15px] leading-relaxed text-[#0F1E45]">{f.label}</p>
      {f.bars && (
        <ul className="mt-4 space-y-2">
          {f.bars.map((b) => (
            <li key={b.label} className="grid grid-cols-[8.5rem_1fr_3.75rem] items-center gap-3 text-sm">
              <span className={b.ours ? "font-semibold text-[#0F1E45]" : "text-[var(--ff-muted)]"}>{b.label}</span>
              <span className="h-2.5 rounded-full bg-[#0F1E45]/10" aria-hidden>
                <span
                  className={`block h-full rounded-full ${b.ours ? "bg-[#F2A93B]" : "bg-[#0F1E45]/45"}`}
                  style={{ width: `${(b.value / max) * 100}%` }}
                />
              </span>
              <span className="text-right font-semibold tabular-nums text-[#0F1E45]">{b.display}</span>
            </li>
          ))}
        </ul>
      )}
      {f.compare && <p className="mt-3 text-sm text-[var(--ff-muted)]">{f.compare}</p>}
      <a
        href={f.url}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-start gap-1 text-sm text-[var(--ff-muted)] underline underline-offset-4 hover:text-[#0F1E45]"
      >
        <span>
          {f.source}, {f.year}
        </span>
        <ArrowUpRight className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        <span className="sr-only">(opens in a new tab)</span>
      </a>
    </>
  );
}

export default function ForFundersPage() {
  const partners = PUBLISHED_WORK.filter((w) => w.kind === "partner");

  return (
    <>
      <section className="relative overflow-hidden bg-[#0A1533] ff-dark pb-16 pt-32 sm:pb-20 sm:pt-40">
        <div className="absolute inset-0 bg-starfield opacity-40" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <Eyebrow light>For funders and public agencies</Eyebrow>
          <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl">
            Fund tech skills in South LA. <span className="text-[#FFC85C]">See what they open up.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80">{MISSION.statement}</p>
          <p className="mt-3 max-w-2xl leading-relaxed text-white/70">{MISSION.vision}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="/api/funders-summary"
              download
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-6 py-3.5 font-semibold text-[#0F1E45]"
            >
              Download the one-page summary (PDF)
            </a>
          </div>
          <nav aria-label="On this page" className="mt-8">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/85">
              {[
                ["#why", "Why technology, why here"],
                ["#who", "Who we serve"],
                ["#change", "How change happens"],
                ["#measure", "What we measure"],
                ["#curriculum", "Curriculum and standards"],
                ["#partners", "Partners"],
                ["#accountable", "Who's accountable"],
              ].map(([href, label]) => (
                <li key={href}>
                  <a href={href} className="underline decoration-white/40 underline-offset-4 hover:decoration-white">
                    {label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </section>

      <section className="scroll-mt-24 bg-[#F5F7FC] ff-light py-16 sm:py-24" aria-labelledby="why">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionTitle
            id="why"
            intro="Technology is changing how people work, learn and run a business. When the people of South LA learn it, use it and help shape it, the payoff stays in the neighborhood. Three moves, each figure linked to its source."
          >
            Why technology, and why here
          </SectionTitle>

          <div className="mt-12 space-y-14 sm:space-y-16">
            {STORY.map((part) => (
              <div
                key={part.id}
                className="grid gap-8 border-t-2 border-[#0F1E45] pt-8 lg:grid-cols-[19rem_1fr] lg:gap-12"
              >
                <div>
                  <h3 className="text-2xl font-semibold leading-snug tracking-tight text-[#0F1E45]">{part.title}</h3>
                  <p className="mt-3 leading-relaxed text-[#1B2D5C]">{part.point}</p>
                </div>
                <ul className="grid gap-x-10 gap-y-10 md:grid-cols-2">
                  {part.figures.map((f) => (
                    <li key={f.label}>
                      <Figure f={f} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          <p className="mt-14 max-w-3xl border-l-4 border-[#F2A93B] pl-5 text-xl font-medium leading-relaxed text-[#0F1E45] sm:text-2xl">
            {STORY_TAKEAWAY}
          </p>
        </div>
      </section>

      <section className="scroll-mt-24 bg-white ff-light py-16 sm:py-24" aria-labelledby="who">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionTitle id="who" intro="South Los Angeles, Compton, Inglewood and Carson first. Every program is open to anyone who meets its age and program rules.">
            Who we serve
          </SectionTitle>
          <dl className="mt-10 border-b border-[#0F1E45]/12">
            {WHO_WE_SERVE.map((w) => (
              <div key={w.group} className="grid gap-2 border-t border-[#0F1E45]/12 py-5 sm:grid-cols-[16rem_1fr]">
                <dt className="font-semibold text-[#0F1E45]">{w.group}</dt>
                <dd className="leading-relaxed text-[var(--ff-muted)]">{w.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="scroll-mt-24 bg-[#0A1533] ff-dark py-16 sm:py-24" aria-labelledby="change">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="change" className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            How change happens
          </h2>
          <p className="mt-3 max-w-2xl text-white/75">
            Our logic model, in four steps. Each course has a full logic model and evaluation plan; ask us for them.
          </p>
          <ol className="mt-10 grid gap-8 md:grid-cols-4">
            {CHANGE.map((c, i) => (
              <li key={c.step} className="border-t-2 border-[#FFC85C] pt-5">
                <span className="font-mono text-sm text-white/70">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-lg font-semibold text-white">{c.step}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{c.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="scroll-mt-24 bg-[#F5F7FC] ff-light py-16 sm:py-24" aria-labelledby="measure">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionTitle
            id="measure"
            intro="Our courses produce these numbers automatically, for each class and date range, as a spreadsheet or a one-page PDF. Groups of fewer than five are hidden, and we never collect demographics from anyone under 18."
          >
            What we measure
          </SectionTitle>
          <div
            className="mt-10 overflow-x-auto rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#F2A93B]/60"
            tabIndex={0}
            role="region"
            aria-label="What we measure (scrolls sideways on small screens)"
          >
            <table className="w-full min-w-[52rem] border-collapse text-left text-[15px]">
              <caption className="sr-only">
                Outcomes, how each is measured, the report it comes from, when it&apos;s collected and who collects it
              </caption>
              <thead>
                <tr className="border-b-2 border-[#0F1E45]">
                  <th scope="col" className="py-3 pr-5 font-semibold text-[#0F1E45]">Outcome</th>
                  <th scope="col" className="py-3 pr-5 font-semibold text-[#0F1E45]">How we measure it</th>
                  <th scope="col" className="py-3 pr-5 font-semibold text-[#0F1E45]">Where it comes from</th>
                  <th scope="col" className="py-3 pr-5 font-semibold text-[#0F1E45]">When</th>
                  <th scope="col" className="py-3 font-semibold text-[#0F1E45]">Who collects it</th>
                </tr>
              </thead>
              <tbody>
                {MEASURES.map((m) => (
                  <tr key={m.outcome} className="border-b border-[#0F1E45]/12 align-top">
                    <th scope="row" className="py-4 pr-5 font-semibold text-[#0F1E45]">{m.outcome}</th>
                    <td className="py-4 pr-5 leading-relaxed text-[#0F1E45]">{m.measure}</td>
                    <td className="py-4 pr-5 leading-relaxed text-[var(--ff-muted)]">{m.source}</td>
                    <td className="py-4 pr-5 leading-relaxed text-[var(--ff-muted)]">{m.when}</td>
                    <td className="py-4 leading-relaxed text-[var(--ff-muted)]">{m.who}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-5 max-w-3xl text-[15px] leading-relaxed text-[var(--ff-muted)]">{MEASURES_NOTE}</p>
        </div>
      </section>

      <section className="scroll-mt-24 bg-white ff-light py-16 sm:py-24" aria-labelledby="curriculum">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionTitle
            id="curriculum"
            intro="Each course has a public syllabus with objectives, class sessions and hours, a facilitator guide and learner worksheets. Objectives are aligned with the objectives validated by CompTIA Tech+ and with California's career technical education standards; a credentialed reviewer is checking the alignment."
          >
            Curriculum and standards
          </SectionTitle>
          <ul className="mt-10 grid gap-6 md:grid-cols-2">
            {CURRICULUM.map((c) => (
              <li key={c.href} className="border-t-2 border-[#0F1E45] pt-5">
                <h3 className="text-xl font-semibold text-[#0F1E45]">{c.name}</h3>
                <p className="mt-2 leading-relaxed text-[var(--ff-muted)]">{c.detail}</p>
                <Link href={c.href} className={`mt-3 inline-block ${LINK}`}>
                  Read the syllabus<span className="sr-only">: {c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-2xl leading-relaxed text-[var(--ff-muted)]">
            The courses introduce all six CompTIA Tech+ exam areas. They aren&apos;t exam preparation on their own:
            a learner who wants the certificate needs a separate CompTIA Tech+ prep course after this one. Any
            organization can join the Learning Network and run the courses with its own members, and learners never
            pay: <Link href="/network/join-the-network" className={LINK}>courses for organizations</Link>. CompTIA and
            CompTIA Tech+ are trademarks of CompTIA, Inc.; Forever Forward is not affiliated with or endorsed by
            CompTIA.
          </p>
          <p className="mt-4 max-w-2xl leading-relaxed text-[var(--ff-muted)]">
            In classes whose organization has headsets switched on, learners also practice IT jobs in a virtual data
            center on Meta Quest 3 headsets, and the instructor confirms each result:{" "}
            <Link href="/proving-ground" className={LINK}>Proving Ground</Link>.
          </p>
        </div>
      </section>

      <section className="scroll-mt-24 bg-[#F5F7FC] ff-light py-16 sm:py-24" aria-labelledby="partners">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionTitle id="partners" intro="Organizations we build with now. What we built for each, and what changed, is on our work page.">
            Partners
          </SectionTitle>
          <ul className="mt-8 flex flex-wrap gap-3">
            {partners.map((p) => (
              <li key={p.slug} className="rounded-full border border-[#0F1E45]/20 px-4 py-2 text-sm font-semibold text-[#0F1E45]">
                {p.org}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <SecondaryButton href="/our-work">See what we built with partners</SecondaryButton>
          </div>
        </div>
      </section>

      <section className="scroll-mt-24 bg-white ff-light py-16 sm:py-24" aria-labelledby="accountable">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionTitle id="accountable">Who&apos;s accountable</SectionTitle>
          <dl className="mt-8 border-b border-[#0F1E45]/12">
            {[
              ["Organization", "Forever Forward Foundation, a 501(c)(3) nonprofit founded in 2023"],
              ["EIN", CONTACT_INFO.ein],
              ["Leadership", "Thomas “TJ” Wilform, founder and CEO"],
              ["Address", CONTACT_INFO.address],
            ].map(([k, v]) => (
              <div key={k} className="grid gap-2 border-t border-[#0F1E45]/12 py-4 sm:grid-cols-[12rem_1fr]">
                <dt className="font-semibold text-[#0F1E45]">{k}</dt>
                <dd className="text-[#0F1E45]">{v}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <PrimaryButton href="/accountability">Accountability, safety and privacy</PrimaryButton>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Fund the work"
        title="Ask us for the full grant packet."
        body="Logic models, evaluation plan, a sample outcomes report, partner and data-sharing templates, and an employer advisory review form."
        primary={{ href: "/get-involved/sponsor?for=grant#request", label: "Request the grant packet" }}
        secondary={{ href: "/get-involved/donate", label: "Give online" }}
      />
    </>
  );
}
