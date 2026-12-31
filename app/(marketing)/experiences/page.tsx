// Programs we bring to schools and organizations: we carry it in, set it up
// and run it. Facts live in lib/data/experiences.ts.

import type { Metadata } from "next";
import Link from "next/link";
import { ExperienceCards } from "@/components/experiences/cards";
import { CheckList, GoldLink, H2, PageHero, StepList, TEXT_LINK, TEXT_LINK_LIGHT, WRAP } from "@/components/site/page-parts";
import { VisitForm } from "@/components/site/request-forms";
import { EXPERIENCES } from "@/lib/data/experiences";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/experiences");

const HOW = [
  { title: "Tell us about your group", body: "How many, how old, and what they're learning. It takes a couple of minutes." },
  { title: "We plan it together", body: "A short call about your space and your dates, then a quote and a plan." },
  { title: "We come to you", body: "We bring the equipment, set up the room and run it from start to finish." },
  { title: "Your people take part", body: "Hands-on, in a room they already know. Then we pack it all up." },
];

const GOOD_FOR = ["Schools and after-school programs", "Libraries, camps and community centers", "Churches", "Job training and workforce programs", "Reentry programs", "Family days and community events"];

export default async function ExperiencesPage({ searchParams }: { searchParams: Promise<{ program?: string | string[] }> }) {
  const asked = (await searchParams).program;
  const program = EXPERIENCES.find((e) => e.slug === asked)?.id ?? "";
  return (
    <>
      <PageHero
        title="We bring the experience to you."
        body="Virtual reality job training, a story kids step into, and escape rooms built on real lessons. We carry it in, set it up and run it at your school or organization."
        actions={
          <>
            <GoldLink href="#ask">Ask for a visit</GoldLink>
            <Link href="#programs" className={`${TEXT_LINK_LIGHT} inline-flex min-h-11 items-center`}>
              See the three programs
            </Link>
          </>
        }
      />

      <section id="programs" className="scroll-mt-20 bg-[#F5F7FC] py-16 ff-light sm:py-20" aria-label="The three programs">
        <div className={WRAP}>
          <ExperienceCards />
        </div>
      </section>

      <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="how">
        <div className={WRAP}>
          <h2 id="how" className={H2}>How a visit works</h2>
          <div className="mt-10">
            <StepList steps={HOW} />
          </div>
          <div className="mt-16 grid gap-8 lg:grid-cols-[1fr_1.6fr]">
            <h2 className={H2}>Good for</h2>
            <CheckList items={GOOD_FOR} className="sm:grid-cols-2" />
          </div>
        </div>
      </section>

      <section id="ask" className="scroll-mt-20 bg-[#ECEFF7] py-16 ff-light sm:py-20" aria-labelledby="ask-title">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
          <div>
            <h2 id="ask-title" className={H2}>Ask for a visit</h2>
            <p className="mt-4 text-lg leading-relaxed text-[#4A5677]">The people who take part never pay. We send your organization a quote, and a sponsor can cover it.</p>
            <p className="mt-4 text-[#4A5677]">
              Rather talk? Call <a href="tel:+13239707083" className={TEXT_LINK}>(323) 970-7083</a>.
            </p>
          </div>
          <VisitForm program={program} />
        </div>
      </section>
    </>
  );
}
