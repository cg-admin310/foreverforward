import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { CtaBand, Eyebrow, PrimaryButton, SecondaryButton } from "@/components/marketing/blocks";
import { CHANGE, CURRICULUM, MEASURES, NEED, WHO_WE_SERVE } from "@/lib/data/funders";
import { PUBLISHED_WORK } from "@/lib/data/work";
import { CONTACT_INFO, MISSION } from "@/lib/constants";

const DESCRIPTION =
  "For funders and public agencies: the need in South Los Angeles, who Forever Forward serves, how change happens, what we measure, our curriculum and standards alignment, and who is accountable.";

export const metadata: Metadata = {
  title: "For funders",
  description: DESCRIPTION,
  alternates: { canonical: "/for-funders" },
  openGraph: { title: "For funders | Forever Forward", description: DESCRIPTION, url: "/for-funders", type: "website" },
};

const LINK =
  "font-semibold text-[#1A1A1A] underline decoration-[#C9A84C] decoration-2 underline-offset-4 hover:decoration-[#1A1A1A]";

function SectionTitle({ id, children, intro }: { id: string; children: React.ReactNode; intro?: string }) {
  return (
    <div className="max-w-3xl">
      <h2 id={id} className="text-3xl font-semibold tracking-tight text-[#1A1A1A] sm:text-4xl">
        {children}
      </h2>
      {intro && <p className="mt-3 text-[#555555]">{intro}</p>}
    </div>
  );
}

export default function ForFundersPage() {
  const partners = PUBLISHED_WORK.filter((w) => w.kind === "partner");

  return (
    <>
      <section className="relative overflow-hidden bg-[#141413] pb-16 pt-32 sm:pb-20 sm:pt-40">
        <div className="absolute inset-0 bg-starfield opacity-40" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <Eyebrow light>For funders and public agencies</Eyebrow>
          <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl">
            What we do, who it&apos;s for, and how we <span className="text-[#E8D48B]">measure it.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80">{MISSION.statement}</p>
          <p className="mt-3 max-w-2xl leading-relaxed text-white/70">{MISSION.vision}</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="/api/funders-summary"
              download
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#C9A84C] to-[#E8D48B] px-6 py-3.5 font-semibold text-[#1A1A1A]"
            >
              Download the one-page summary (PDF)
            </a>
          </div>
          <nav aria-label="On this page" className="mt-8">
            <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/85">
              {[
                ["#need", "The need"],
                ["#who", "Who we serve"],
                ["#change", "How change happens"],
                ["#measure", "What we measure"],
                ["#curriculum", "Curriculum and standards"],
                ["#partners", "Partners"],
                ["#accountable", "Who's accountable"],
              ]
                .filter(([href]) => href !== "#need" || NEED.length > 0)
                .map(([href, label]) => (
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

      {NEED.length > 0 && (
        <section className="scroll-mt-24 bg-[#FAFAF8] py-16 sm:py-24" aria-labelledby="need">
          <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
            <SectionTitle id="need" intro="Public figures for South Los Angeles. Each one links to its source.">
              The need
            </SectionTitle>
            <dl className="mt-10 grid gap-x-10 gap-y-8 border-t border-[#1A1A1A]/12 pt-8 md:grid-cols-2">
              {NEED.map((f) => (
                <div key={f.label}>
                  <dt className="text-[15px] leading-relaxed text-[#1A1A1A]">{f.label}</dt>
                  <dd className="mt-2">
                    <span className="block text-4xl font-semibold tracking-tight text-[#1A1A1A] tabular-nums">{f.value}</span>
                    {f.compare && <span className="mt-1 block text-sm text-[#555555]">{f.compare}</span>}
                    <a
                      href={f.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-sm text-[#555555] underline underline-offset-4 hover:text-[#1A1A1A]"
                    >
                      {f.source}, {f.year}
                      <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                      <span className="sr-only">(opens in a new tab)</span>
                    </a>
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
      )}

      <section className="scroll-mt-24 bg-white py-16 sm:py-24" aria-labelledby="who">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionTitle id="who" intro="South Los Angeles, Compton, Inglewood and Carson first. Every program is open to anyone who meets its age and program rules.">
            Who we serve
          </SectionTitle>
          <dl className="mt-10 border-b border-[#1A1A1A]/12">
            {WHO_WE_SERVE.map((w) => (
              <div key={w.group} className="grid gap-2 border-t border-[#1A1A1A]/12 py-5 sm:grid-cols-[16rem_1fr]">
                <dt className="font-semibold text-[#1A1A1A]">{w.group}</dt>
                <dd className="leading-relaxed text-[#555555]">{w.detail}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="scroll-mt-24 bg-[#141413] py-16 sm:py-24" aria-labelledby="change">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="change" className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            How change happens
          </h2>
          <p className="mt-3 max-w-2xl text-white/75">
            Our logic model, in four steps. Each course has a full logic model and evaluation plan; ask us for them.
          </p>
          <ol className="mt-10 grid gap-8 md:grid-cols-4">
            {CHANGE.map((c, i) => (
              <li key={c.step} className="border-t-2 border-[#E8D48B] pt-5">
                <span className="font-mono text-sm text-white/70">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="mt-2 text-lg font-semibold text-white">{c.step}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{c.detail}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="scroll-mt-24 bg-[#FAFAF8] py-16 sm:py-24" aria-labelledby="measure">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionTitle
            id="measure"
            intro="Our courses produce these numbers automatically, for each class and date range, as a spreadsheet or a one-page PDF. Groups of fewer than five are hidden, and we never collect demographics from anyone under 18."
          >
            What we measure
          </SectionTitle>
          <div className="mt-10 overflow-x-auto">
            <table className="w-full min-w-[36rem] border-collapse text-left text-[15px]">
              <caption className="sr-only">Outcomes, how each is measured, and the report it comes from</caption>
              <thead>
                <tr className="border-b-2 border-[#1A1A1A]">
                  <th scope="col" className="py-3 pr-6 font-semibold text-[#1A1A1A]">Outcome</th>
                  <th scope="col" className="py-3 pr-6 font-semibold text-[#1A1A1A]">How we measure it</th>
                  <th scope="col" className="py-3 font-semibold text-[#1A1A1A]">Where it comes from</th>
                </tr>
              </thead>
              <tbody>
                {MEASURES.map((m) => (
                  <tr key={m.outcome} className="border-b border-[#1A1A1A]/12 align-top">
                    <th scope="row" className="py-4 pr-6 font-semibold text-[#1A1A1A]">{m.outcome}</th>
                    <td className="py-4 pr-6 leading-relaxed text-[#1A1A1A]">{m.measure}</td>
                    <td className="py-4 leading-relaxed text-[#555555]">{m.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="scroll-mt-24 bg-white py-16 sm:py-24" aria-labelledby="curriculum">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionTitle
            id="curriculum"
            intro="Each course has a public syllabus with objectives, hours (self-paced and instructor-led), a facilitator guide and learner worksheets. Objectives are aligned to the CompTIA Tech+ exam objectives and California's career technical education standards; a credentialed reviewer is checking the alignment."
          >
            Curriculum and standards
          </SectionTitle>
          <ul className="mt-10 grid gap-6 md:grid-cols-2">
            {CURRICULUM.map((c) => (
              <li key={c.href} className="border-t-2 border-[#1A1A1A] pt-5">
                <h3 className="text-xl font-semibold text-[#1A1A1A]">{c.name}</h3>
                <p className="mt-2 leading-relaxed text-[#555555]">{c.detail}</p>
                <Link href={c.href} className={`mt-3 inline-block ${LINK}`}>
                  Read the syllabus<span className="sr-only">: {c.name}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-8 max-w-2xl leading-relaxed text-[#555555]">
            The courses introduce the CompTIA Tech+ exam areas. They aren&apos;t exam preparation on their own; our
            in-person IT program prepares adults to sit for the exam. Any organization can run the courses free with
            its own members: <Link href="/network/join-the-network" className={LINK}>courses for organizations</Link>.
          </p>
        </div>
      </section>

      <section className="scroll-mt-24 bg-[#FAFAF8] py-16 sm:py-24" aria-labelledby="partners">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionTitle id="partners" intro="Organizations we build with now. The full stories, with what changed for each, are on our work page.">
            Partners
          </SectionTitle>
          <ul className="mt-8 flex flex-wrap gap-3">
            {partners.map((p) => (
              <li key={p.slug} className="rounded-full border border-[#1A1A1A]/20 px-4 py-2 text-sm font-semibold text-[#1A1A1A]">
                {p.org}
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <SecondaryButton href="/our-work">See our work</SecondaryButton>
          </div>
        </div>
      </section>

      <section className="scroll-mt-24 bg-white py-16 sm:py-24" aria-labelledby="accountable">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionTitle id="accountable">Who&apos;s accountable</SectionTitle>
          <dl className="mt-8 border-b border-[#1A1A1A]/12">
            {[
              ["Organization", "Forever Forward Foundation, a 501(c)(3) nonprofit founded in 2023"],
              ["EIN", CONTACT_INFO.ein],
              ["Leadership", "Thomas “TJ” Wilform, founder and CEO"],
              ["Address", CONTACT_INFO.address],
            ].map(([k, v]) => (
              <div key={k} className="grid gap-2 border-t border-[#1A1A1A]/12 py-4 sm:grid-cols-[12rem_1fr]">
                <dt className="font-semibold text-[#1A1A1A]">{k}</dt>
                <dd className="text-[#1A1A1A]">{v}</dd>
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
        primary={{ href: "/contact", label: "Request the packet" }}
        secondary={{ href: "/get-involved/donate", label: "Give online" }}
      />
    </>
  );
}
