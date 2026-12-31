// The front door for young adults and adults: classes in the Learning Network,
// and a person to help them plan.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { DoorsHero, LinkRows } from "@/components/site/doors";
import { UPCOMING_ENROLLMENTS } from "@/lib/data/learning-network";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/adults");

const LEARN = [
  { href: "/network#upcoming", name: "Classes coming up", line: "What's opening next, and how to hear first." },
  { href: "/network/courses", name: "All courses", line: "Work, money, family and health. See what's ready and what's on the way." },
  { href: "/proving-ground", name: "Proving Ground", line: "Practice the job before you get the job, in hands-on simulators." },
  { href: "/reentry", name: "Coming home from jail or prison", line: "There's a seat for you. We don't ask about your record." },
  { href: "/programs/future-tech", name: "Future Tech", line: "Try AI, robots and 3D printing in person. No experience needed." },
  { href: "/events", name: "Events", line: "Movie nights, outings and game nights for grown folks." },
];

const FATHER_FORWARD = UPCOMING_ENROLLMENTS[0];

export default function AdultsPage() {
  return (
    <>
      <DoorsHero title="For adults" gold="ready for what's next." body="Free classes for young adults and adults, and a real person to help you make a plan.">
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
          <Link href="/network#upcoming" className="inline-flex min-h-12 items-center rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]">
            Find a class
          </Link>
          <Link href="/get-started?for=me" className="inline-flex min-h-11 items-center font-semibold text-[#F5F7FC] underline decoration-[#F2A93B] decoration-2 underline-offset-4">
            Talk with someone
          </Link>
        </div>
      </DoorsHero>

      <section className="bg-[#F5F7FC] py-16 ff-light sm:py-20" aria-labelledby="ff">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="grid overflow-hidden rounded-3xl border border-[#CBD2E3] bg-white lg:grid-cols-2">
            <div className="relative min-h-64">
              <Image src={FATHER_FORWARD.image} alt="A father helping his daughter on a laptop at the kitchen table in the evening" fill sizes="(min-width: 1024px) 36rem, 100vw" className="object-cover" />
            </div>
            <div className="p-6 sm:p-10">
              <p className="text-[#4A5677]">{FATHER_FORWARD.who}. {FATHER_FORWARD.length}.</p>
              <h2 id="ff" className="mt-1 text-3xl font-extrabold tracking-tight text-[#0F1E45] sm:text-4xl">{FATHER_FORWARD.name}</h2>
              <p className="mt-4 text-lg leading-relaxed text-[#33405F]">{FATHER_FORWARD.line}</p>
              <Link href={FATHER_FORWARD.href!} className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-[#0F1E45] px-6 font-semibold text-white ff-dark hover:bg-[#1B2D5C]">
                See what&apos;s in it
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="learn">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 sm:px-6 lg:grid-cols-[1fr_1.6fr] lg:px-8">
          <h2 id="learn" className="text-3xl font-extrabold tracking-tight text-[#0F1E45] sm:text-4xl">Learn and try things</h2>
          <LinkRows links={LEARN} />
        </div>
      </section>

      <section className="bg-[#0F1E45] py-16 ff-dark sm:py-20" aria-labelledby="plan">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="plan" className="max-w-2xl text-3xl font-extrabold tracking-tight text-[#F5F7FC] sm:text-4xl">Not sure which way to go? Talk with a case manager.</h2>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#B8C2DC]">
            Tell us a little about you, and we&apos;ll email you a private page. Pick a time to talk, and keep your plan and your next steps in one place.
          </p>
          <Link href="/get-started?for=me" className="mt-7 inline-flex min-h-12 items-center rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]">
            Start my plan
          </Link>
        </div>
      </section>
    </>
  );
}
