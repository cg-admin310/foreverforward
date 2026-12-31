import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExperienceArt } from "@/components/experiences/art";
import { ExperienceCards } from "@/components/experiences/cards";
import { Tower } from "@/components/experiences/tower";
import { CheckList, GoldLink, H2, H2_LIGHT, PageHero, Questions, StepList, TEXT_LINK, TEXT_LINK_LIGHT, WRAP } from "@/components/site/page-parts";
import { VisitForm } from "@/components/site/request-forms";
import { EXPERIENCES, experienceBySlug, experienceHref } from "@/lib/data/experiences";
import { pageMetadata } from "@/lib/seo/pages";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => EXPERIENCES.map((e) => ({ slug: e.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const e = experienceBySlug((await params).slug);
  return e ? pageMetadata(experienceHref(e)) : {};
}

const JOBS = ["Power up the rack", "Cable the network", "Answer a helpdesk ticket", "Swap a failed drive", "Pull a server, fix it, rack it"];
const ROOMS = [
  { title: "Pick a ready-made room", body: "Choose the subject and the grade. We bring the room that fits, map it to your space and run it." },
  { title: "Have one made for you", body: "Tell us the lesson. We design the story and the puzzles around it, with up to four character models included." },
];

export default async function ExperiencePage({ params }: Props) {
  const e = experienceBySlug((await params).slug);
  if (!e) notFound();
  return (
    <>
      <PageHero
        title={e.title}
        body={e.body}
        media={<ExperienceArt id={e.id} className="aspect-[4/3] rounded-3xl" />}
        actions={
          <>
            <GoldLink href="#ask">Ask for a visit</GoldLink>
            <Link href="#visit" className={`${TEXT_LINK_LIGHT} inline-flex min-h-11 items-center`}>
              How it goes
            </Link>
          </>
        }
      >
        <p className="mt-8 font-semibold text-[#FFC85C]">{e.name}</p>
        <dl className="mt-2 flex flex-wrap gap-x-8 gap-y-3">
          {e.facts.map((f) => (
            <div key={f.label}>
              <dt className="text-sm text-[#B8C2DC]">{f.label}</dt>
              <dd className="font-bold text-[#F5F7FC]">{f.value}</dd>
            </div>
          ))}
        </dl>
      </PageHero>

      <section id="visit" className="scroll-mt-20 bg-[#F5F7FC] py-16 ff-light sm:py-20" aria-labelledby="visit-title">
        <div className={WRAP}>
          <h2 id="visit-title" className={H2}>How it goes</h2>
          <div className="mt-10">
            <StepList steps={e.visit} />
          </div>
        </div>
      </section>

      {e.slug === "escape-room-tower" && (
        <>
          <section className="bg-[#0F1E45] py-16 ff-dark sm:py-20" aria-labelledby="try">
            <div className={WRAP}>
              <h2 id="try" className={H2_LIGHT}>Can you get out?</h2>
              <p className="mb-10 mt-3 max-w-xl text-lg leading-relaxed text-[#B8C2DC]">Four floors, four subjects. Here&apos;s a small taste of how a lesson turns into a key.</p>
              <Tower askHref="#ask" />
            </div>
          </section>
          <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="rooms">
            <div className={WRAP}>
              <h2 id="rooms" className={H2}>Two ways to do it</h2>
              <ul className="mt-8 grid gap-8 md:grid-cols-2">
                {ROOMS.map((r) => (
                  <li key={r.title} className="border-l-4 border-[#F2A93B] pl-5">
                    <h3 className="text-xl font-bold text-[#0F1E45]">{r.title}</h3>
                    <p className="mt-2 text-lg leading-relaxed text-[#4A5677]">{r.body}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </>
      )}

      {e.slug === "proving-ground" && (
        <section className="bg-[#0F1E45] py-16 ff-dark sm:py-20" aria-labelledby="jobs">
          <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
            <div>
              <h2 id="jobs" className={H2_LIGHT}>Some of the jobs they can do</h2>
              <p className="mt-4 text-lg leading-relaxed text-[#B8C2DC]">Our trainer starts each job, helps along the way and checks the result.</p>
              <Link href="/proving-ground" className={`${TEXT_LINK_LIGHT} mt-5 inline-flex min-h-11 items-center`}>
                See all of Proving Ground
              </Link>
            </div>
            <ul className="divide-y divide-[#33447A] border-y border-[#33447A]">
              {JOBS.map((j) => (
                <li key={j} className="py-4 text-xl font-bold text-[#F5F7FC]">{j}</li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="bg-white py-16 ff-light sm:py-20" aria-label="What we bring and what you need">
        <div className={`${WRAP} grid gap-12 md:grid-cols-2`}>
          <div>
            <h2 className={H2}>We bring</h2>
            <CheckList items={e.weBring} className="mt-6" />
          </div>
          <div>
            <h2 className={H2}>You have</h2>
            <CheckList items={e.youProvide} className="mt-6" />
          </div>
        </div>
      </section>

      <section id="ask" className="scroll-mt-20 bg-[#ECEFF7] py-16 ff-light sm:py-20" aria-labelledby="ask-title">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
          <div>
            <h2 id="ask-title" className={H2}>Ask for a visit</h2>
            <p className="mt-4 text-lg leading-relaxed text-[#4A5677]">Tell us about your group, and we&apos;ll plan it with you.</p>
            <p className="mt-4 text-[#4A5677]">
              Rather talk? Call <a href="tel:+13239707083" className={TEXT_LINK}>(323) 970-7083</a>.
            </p>
          </div>
          <VisitForm program={e.id} />
        </div>
      </section>

      <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="questions">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
          <h2 id="questions" className={H2}>Good questions</h2>
          <Questions items={e.faqs} />
        </div>
      </section>

      <section className="bg-[#F5F7FC] py-16 ff-light sm:py-20" aria-labelledby="more">
        <div className={WRAP}>
          <h2 id="more" className={`${H2} mb-8`}>We can also bring</h2>
          <ExperienceCards skip={e.slug} />
        </div>
      </section>
    </>
  );
}
