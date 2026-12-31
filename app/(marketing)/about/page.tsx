// Who we are: the story, the founder, what we believe and who we serve.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { LinkRows } from "@/components/site/doors";
import { ClosingAsk, GoldLink, H2, H2_LIGHT, HeroPhoto, PageHero, TEXT_LINK, TEXT_LINK_LIGHT, WRAP } from "@/components/site/page-parts";
import { MISSION } from "@/lib/constants";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/about");

const STORY = [
  { when: "2023", title: "It started with fathers", text: "The first Father Forward group began: career training, coaching, and dads who showed up for each other." },
  { when: "2024", title: "Then the families came", text: "Movies on the Menu turned dinner and a movie into a night for everybody." },
  { when: "2025", title: "Then the kids got their hands on it", text: "Robots, 3D printing, AI and satellites, all over Greater Los Angeles." },
  { when: "Today", title: "Now it's the whole community", text: "Kids learn on LULA. Adults take classes in the Learning Network. Organizations bring us in. Father Forward is still here." },
];

const BELIEFS = [
  { title: "Technology is freedom.", text: "When you understand the tools, nobody can shut you out of the room." },
  { title: "Making beats scrolling.", text: "We want our community designing, coding, printing and fixing." },
  { title: "Community first.", text: "Black and brown neighborhoods first. What one person learns, they bring home." },
  { title: "Meet people where they are.", text: "Churches, schools and community centers. Plain words. Hours that fit real life." },
  { title: "Progress over perfection.", text: "Nobody starts as an expert. Take the first step, then the next one." },
];

const SERVE = [
  { href: "/families", name: "Kids and families", line: "LULA, classes for teens, help for parents and family nights." },
  { href: "/adults", name: "Adults", line: "Classes, job simulators and a case manager." },
  { href: "/reentry", name: "People coming home", line: "Your record doesn't keep you out, and we don't ask about it." },
  { href: "/experiences", name: "Schools and organizations", line: "Training, story time and escape rooms, brought to your site." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        title="It started with fathers. Now it's the whole community."
        body="Forever Forward is an LA nonprofit. We teach people to use new technology, train them for careers in it, and help local organizations run on it."
        media={<HeroPhoto src="/images/community/about-hero.jpg" alt="Kids, parents and elders working on laptops and hands-on projects together on a Saturday" />}
        actions={
          <>
            <GoldLink href="/get-started">Get started</GoldLink>
            <Link href="#our-story" className={`${TEXT_LINK_LIGHT} inline-flex min-h-11 items-center`}>Read our story</Link>
          </>
        }
      >
        <p className="mt-8 text-[#B8C2DC]">A 501(c)(3) nonprofit, founded in 2023.</p>
      </PageHero>

      <section id="our-story" className="scroll-mt-20 bg-[#F5F7FC] py-16 ff-light sm:py-20" aria-labelledby="story-title">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
          <div>
            <h2 id="story-title" className={H2}>How we got here</h2>
            <p className="mt-4 text-lg leading-relaxed text-[#4A5677]">We helped fathers into better careers. Then mothers, elders, young people and the groups that serve them wanted in too.</p>
          </div>
          <ol className="border-l-2 border-[#F2A93B]">
            {STORY.map((s) => (
              <li key={s.when} className="pb-8 pl-6 last:pb-0 sm:grid sm:grid-cols-[5rem_1fr] sm:gap-4">
                <p className="text-lg font-bold text-[#8A5300]">{s.when}</p>
                <div>
                  <h3 className="text-xl font-bold text-[#0F1E45]">{s.title}</h3>
                  <p className="mt-1 leading-relaxed text-[#4A5677]">{s.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="founder-title">
        <div className={`${WRAP} grid gap-10 md:grid-cols-[18rem_1fr] md:items-center lg:gap-14`}>
          <div className="relative aspect-[4/5] w-full max-w-xs overflow-hidden rounded-3xl bg-[#ECEFF7]">
            <Image src="/images/brand/founderpic.jpg" alt="Thomas TJ Wilform, founder of Forever Forward, smiling in a playground selfie with two kids" fill sizes="20rem" className="object-cover object-right" />
          </div>
          <div>
            <h2 id="founder-title" className={H2}>Thomas &ldquo;TJ&rdquo; Wilform, founder</h2>
            <div className="mt-4 max-w-2xl space-y-4 text-lg leading-relaxed text-[#33405F]">
              <p>TJ was born in Compton. He&apos;s a father who built and ran data center and IT systems for a living. He knew what one close look at what&apos;s possible can do for a life, so he started where he stood: helping fathers into careers that change a household.</p>
              <p>He still does the work himself. He teaches in the neighborhood, makes our courses, and builds the websites and tools our partner organizations run on.</p>
            </div>
            <blockquote className="mt-6 max-w-2xl border-l-4 border-[#F2A93B] pl-5 text-xl font-bold leading-snug text-[#0F1E45]">&ldquo;{MISSION.founderNote}&rdquo;</blockquote>
            <Link href="/our-work" className={`${TEXT_LINK} mt-6 inline-block`}>See what we&apos;ve built with LA organizations</Link>
          </div>
        </div>
      </section>

      <section className="bg-[#0F1E45] py-16 ff-dark sm:py-20" aria-labelledby="beliefs-title">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
          <h2 id="beliefs-title" className={H2_LIGHT}>What we believe</h2>
          <dl className="divide-y divide-[#33447A] border-y border-[#33447A]">
            {BELIEFS.map((b) => (
              <div key={b.title} className="py-5">
                <dt className="text-xl font-bold text-[#F5F7FC]">{b.title}</dt>
                <dd className="mt-1 text-lg leading-relaxed text-[#B8C2DC]">{b.text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-[#F5F7FC] py-16 ff-light sm:py-20" aria-labelledby="serve-title">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
          <div>
            <h2 id="serve-title" className={H2}>Who we&apos;re here for</h2>
            <p className="mt-4 text-lg leading-relaxed text-[#4A5677]">In person across Greater Los Angeles, including Compton, Inglewood, Carson and Long Beach.</p>
          </div>
          <LinkRows links={SERVE} />
        </div>
      </section>

      <ClosingAsk title="Come build it with us." body="We're looking for educators, trainers and case workers. We also need volunteers, partners and people who give." action={{ href: "/work-with-us", label: "Work with us" }} other={{ href: "/get-involved/volunteer", label: "Volunteer" }} />
    </>
  );
}
