// Travis: what our AI helper does today, and the phone line we're building.

import type { Metadata } from "next";
import Link from "next/link";
import { NotifyForm } from "@/components/marketing/notify-form";
import { CheckList, ClosingAsk, H2, H2_LIGHT, PageHero, TEXT_LINK, WRAP } from "@/components/site/page-parts";
import { AskTravisButton } from "@/components/travis/ask-travis";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/about/travis");

const ASK = [
  "What events are coming up, and how do I save a seat?",
  "Which program fits my 9-year-old?",
  "How do I bring an escape room to my school?",
  "I want a better job. What do I do first?",
  "How do I become a LULA Educator?",
  "Can I take a class if I have a record?",
];

const TODAY = [
  { title: "On this site", body: "Answers questions about our programs, classes and events, and sends you to the right page. Short answers, and more if you ask. We don't save that chat." },
  { title: "For people in our programs", body: "Adults can go through their intake with Travis, book time with their case manager and keep up with their next steps." },
  { title: "For our case managers", body: "Looks up case details and drafts notes, emails and appointments. A person approves each one before it goes out." },
];

const RULES = ["Travis tells you it's AI.", "It doesn't give legal, medical or financial advice.", "It can't sign you up or take a payment. It shows you where.", "It doesn't replace a person. You can always call us."];

export default function TravisPage() {
  return (
    <>
      <PageHero
        title="Meet Travis. Ask about anything we do."
        body="Travis is our AI helper. Ask in your own words, day or night, and get a straight answer and the right page."
        actions={
          <>
            <AskTravisButton className="inline-flex min-h-12 items-center rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]">Ask Travis</AskTravisButton>
            <a href="tel:+13239707083" className="inline-flex min-h-11 items-center font-semibold text-[#F5F7FC] underline decoration-[#F2A93B] decoration-2 underline-offset-4">Talk to a person</a>
          </>
        }
      />

      <section className="bg-[#F5F7FC] py-16 ff-light sm:py-20" aria-labelledby="ask">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
          <h2 id="ask" className={H2}>Things to ask</h2>
          <ul className="grid gap-x-8 sm:grid-cols-2">
            {ASK.map((q) => (
              <li key={q} className="border-t border-[#CBD2E3] py-4 text-lg font-semibold leading-snug text-[#0F1E45]">{q}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="today">
        <div className={WRAP}>
          <h2 id="today" className={H2}>What Travis does today</h2>
          <ul className="mt-8 grid gap-8 md:grid-cols-3">
            {TODAY.map((t) => (
              <li key={t.title} className="border-t-2 border-[#0F1E45] pt-4">
                <h3 className="text-xl font-bold text-[#0F1E45]">{t.title}</h3>
                <p className="mt-2 leading-relaxed text-[#4A5677]">{t.body}</p>
              </li>
            ))}
          </ul>
          <div className="mt-14 grid gap-8 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <h2 className={H2}>Ground rules</h2>
              <Link href="/privacy" className={`${TEXT_LINK} mt-4 inline-block`}>How we handle your information</Link>
              <p className="mt-6 leading-relaxed text-[#4A5677]">
                Have a kid on LULA? Sprig, a small robot, is the helper for parents there. <Link href="/lula/grown-ups#ask-sprig" className={TEXT_LINK}>Ask Sprig</Link>
              </p>
            </div>
            <CheckList items={RULES} className="text-lg" />
          </div>
        </div>
      </section>

      <section className="bg-[#0F1E45] py-16 ff-dark sm:py-20" aria-labelledby="next">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-2 lg:items-center lg:gap-14`}>
          <div>
            <h2 id="next" className={H2_LIGHT}>Next: a phone line</h2>
            <p className="mt-4 text-lg leading-relaxed text-[#B8C2DC]">
              Help with housing, food, jobs and child care is spread across hundreds of programs. We&apos;re building Travis to answer the phone, ask what&apos;s going on, and name the few local programs that fit. It isn&apos;t live yet. We&apos;ll test it with real people and publish how it handles your information first.
            </p>
          </div>
          <NotifyForm source="travis" light label="Get an email when the phone line is ready" />
        </div>
      </section>

      <ClosingAsk title="Run a program people should be able to find?" body="Travis's phone line will only be as good as the programs it knows. Tell us about yours." action={{ href: "/get-involved/partner#partner-form", label: "Tell us about it" }} other={{ href: "/contact", label: "Ask a question" }} />
    </>
  );
}
