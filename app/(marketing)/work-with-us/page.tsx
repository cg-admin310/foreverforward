// The people we're looking for: LULA Educators, trainers and case workers.
// Roles live in lib/data/team-roles.ts. ?role=<id> picks one in the form.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { CheckList, GoldLink, H2, H2_LIGHT, HeroPhoto, NavyLink, PageHero, Questions, TEXT_LINK, TEXT_LINK_LIGHT, WRAP } from "@/components/site/page-parts";
import { TeamForm } from "@/components/site/request-forms";
import { TEAM_ROLES } from "@/lib/data/team-roles";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/work-with-us");

const QUESTIONS = [
  { q: "Can I apply if I have a record?", a: "Yes. We don't ask about it on this form or in our first talks. The one rule: anyone who works with people under 18 completes a Live Scan background check first, because the law and our families expect it. If that's a problem, tell us you'd rather work with adults." },
  { q: "Do I need a teaching credential or a degree?", a: "Tell us what you know and how you learned it. We care about whether you can help someone else get it." },
  { q: "What does it pay?", a: "We talk about pay and hours on our first call, before you decide anything." },
  { q: "I'd rather volunteer. Can I?", a: "Yes. Mentors, guest speakers and event crew give their time all year. Look for the volunteer page." },
];

export default async function WorkWithUsPage({ searchParams }: { searchParams: Promise<{ role?: string | string[] }> }) {
  const asked = (await searchParams).role;
  const role = TEAM_ROLES.find((r) => r.id === asked)?.id ?? "";
  return (
    <>
      <PageHero
        title="Teach it. Train it. Help someone through it."
        body="We're looking for LULA Educators, trainers and case workers around Los Angeles. If you know something and you're good with people, we want to meet you."
        media={<HeroPhoto src="/images/community/career-forward.jpg" alt="Two adults putting a memory stick into an open computer together while others work at tables behind them" />}
        actions={
          <>
            <GoldLink href="#apply">Tell us about you</GoldLink>
            <Link href="#roles" className={`${TEXT_LINK_LIGHT} inline-flex min-h-11 items-center`}>
              See the roles
            </Link>
          </>
        }
      />

      <div id="roles" className="scroll-mt-20 bg-[#F5F7FC] py-16 ff-light sm:py-20">
        <div className={`${WRAP} space-y-16 sm:space-y-24`}>
          {TEAM_ROLES.map((r, i) => (
            <section key={r.id} id={r.id} aria-labelledby={`${r.id}-title`} className="grid scroll-mt-24 gap-8 lg:grid-cols-2 lg:items-center lg:gap-14">
              <div className={`relative aspect-[4/3] overflow-hidden rounded-3xl bg-[#DCE2EF] ${i % 2 ? "lg:order-2" : ""}`}>
                <Image src={r.image} alt={r.alt} fill sizes="(min-width: 1024px) 34rem, 100vw" className="object-cover" />
              </div>
              <div>
                <h2 id={`${r.id}-title`} className={H2}>{r.name}</h2>
                <p className="mt-3 text-lg leading-relaxed text-[#33405F]">{r.line}</p>
                <div className="mt-6 grid gap-6 sm:grid-cols-2">
                  <div>
                    <h3 className="font-bold text-[#0F1E45]">What you&apos;ll do</h3>
                    <CheckList items={r.youll} className="mt-3" />
                  </div>
                  <div>
                    <h3 className="font-bold text-[#0F1E45]">You might be a fit if</h3>
                    <CheckList items={r.fit} className="mt-3" />
                  </div>
                </div>
                <p className="mt-6 border-l-4 border-[#F2A93B] pl-4 leading-relaxed text-[#33405F]">{r.good}</p>
                <NavyLink href={`/work-with-us?role=${r.id}#apply`} className="mt-6">I&apos;m interested</NavyLink>
              </div>
            </section>
          ))}
        </div>
      </div>

      <section id="apply" className="scroll-mt-20 bg-[#ECEFF7] py-16 ff-light sm:py-20" aria-labelledby="apply-title">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
          <div>
            <h2 id="apply-title" className={H2}>Tell us about you</h2>
            <p className="mt-4 text-lg leading-relaxed text-[#4A5677]">No resume needed to start. If it looks like a fit, we&apos;ll set up a short call.</p>
          </div>
          <TeamForm key={role} role={role} />
        </div>
      </section>

      <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="questions">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
          <div>
            <h2 id="questions" className={H2}>Good questions</h2>
            <Link href="/get-involved/volunteer" className={`${TEXT_LINK} mt-5 inline-block`}>Volunteer instead</Link>
          </div>
          <Questions items={QUESTIONS} />
        </div>
      </section>

      <section className="bg-[#0F1E45] py-16 ff-dark sm:py-20">
        <div className={WRAP}>
          <h2 className={`${H2_LIGHT} max-w-2xl`}>Been through it yourself? That counts here.</h2>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#B8C2DC]">Changed careers, came home, raised kids on a night shift. The people we serve listen to someone who knows.</p>
          <Link href="/reentry" className={`${TEXT_LINK_LIGHT} mt-6 inline-flex min-h-11 items-center`}>How we work with people coming home</Link>
        </div>
      </section>
    </>
  );
}
