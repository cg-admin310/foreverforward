// For people coming home from jail or prison, their families, and the
// organizations beside them. Say only what we do: classes, job simulators, a
// case manager, family events. No promises of a job, and no legal advice.

import type { Metadata } from "next";
import Link from "next/link";
import { LinkRows } from "@/components/site/doors";
import { CheckList, ClosingAsk, GoldLink, H2, H2_LIGHT, HeroPhoto, PageHero, Questions, TEXT_LINK_LIGHT, WRAP } from "@/components/site/page-parts";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/reentry");

const START = [
  { href: "/get-started?for=me", name: "Talk with a case manager", line: "Pick a time. Make a plan for work, family and what's in the way." },
  { href: "/network/courses/father-forward-project", name: "Take The Father Forward Project", line: "Six sessions on technology, what IT work asks and pays, and a plan for your money and your family." },
  { href: "/proving-ground", name: "Practice on Proving Ground", line: "Do a real tech job in a simulator, where mistakes are safe." },
  { href: "/events", name: "Bring your people out", line: "Movie nights, hair days and family days. Free, and nobody asks where you've been." },
];

const PARTNER = ["Bring Proving Ground to your site: four hours, up to 10 people, equipment included", "Have our instructor teach The Father Forward Project to your group", "Send someone our way, and we'll set up a first talk", "Train your own staff to lead our courses"];

const QUESTIONS = [
  { q: "Will you ask about my record?", a: "No. People with records are welcome in every adult program we run, and we don't ask. If you want to bring it up so we can plan around it, that's your choice." },
  { q: "Can I get a tech job with a record?", a: "Some employers run background checks and some jobs have rules. Others don't. We can't promise a job, but a case manager will be honest with you and help you look for work that fits." },
  { q: "I haven't touched a computer in years.", a: "Good place to start. The Father Forward Project begins with the technology already in your house and your phone." },
  { q: "Does it cost anything?", a: "No. Classes, case management and events are free for the people in them." },
  { q: "Can you help with my case, parole or probation?", a: "We don't give legal advice. A case manager can help you plan your classes around your appointments and look for a legal aid group." },
];

export default function ReentryPage() {
  return (
    <>
      <PageHero
        title="Coming home? There's a seat for you here."
        body="Free classes, real practice for tech jobs, and a person to help you plan. Your record doesn't keep you out, and we don't ask about it."
        media={<HeroPhoto src="/images/programs/ff-orientation.jpg" alt="Adults taking notes around a table at an evening class while an instructor draws on a whiteboard" />}
        actions={
          <>
            <GoldLink href="/get-started?for=me">Start my plan</GoldLink>
            <Link href="#organizations" className={`${TEXT_LINK_LIGHT} inline-flex min-h-11 items-center`}>
              I work with a reentry program
            </Link>
          </>
        }
      />

      <section className="bg-[#F5F7FC] py-16 ff-light sm:py-20" aria-labelledby="start">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
          <div>
            <h2 id="start" className={H2}>Start wherever you are</h2>
            <p className="mt-4 text-lg leading-relaxed text-[#4A5677]">One of these is enough for this week.</p>
          </div>
          <LinkRows links={START} />
        </div>
      </section>

      <section id="organizations" className="scroll-mt-20 bg-[#0F1E45] py-16 ff-dark sm:py-20" aria-labelledby="org">
        <div className={`${WRAP} grid gap-10 lg:grid-cols-2 lg:items-start`}>
          <div>
            <h2 id="org" className={H2_LIGHT}>For reentry programs</h2>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-[#B8C2DC]">We come to transitional housing, workforce centers, churches and community groups. You know your people. We bring the training.</p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <GoldLink href="/experiences?program=proving-ground#ask">Bring it to our site</GoldLink>
              <Link href="/get-involved/partner?interest=refer#partner-form" className={`${TEXT_LINK_LIGHT} inline-flex min-h-11 items-center`}>
                Refer someone
              </Link>
            </div>
          </div>
          <div className="rounded-2xl bg-white p-6 ff-light sm:p-8">
            <CheckList items={PARTNER} />
          </div>
        </div>
      </section>

      <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="questions">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
          <h2 id="questions" className={H2}>Straight answers</h2>
          <Questions items={QUESTIONS} />
        </div>
      </section>

      <ClosingAsk
        title="Tell us what you want next."
        body="We'll email you a private page where you can pick a time to talk and keep your plan in one place. No account needed."
        action={{ href: "/get-started?for=me", label: "Start my plan" }}
        other={{ href: "tel:+13239707083", label: "Call (323) 970-7083" }}
      />
    </>
  );
}
