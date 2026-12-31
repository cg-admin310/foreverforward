// One way in for everybody: say who you're here for, then see only what fits.
// ?for=child, ?for=me and ?for=organization open that answer directly.

import type { Metadata } from "next";
import Link from "next/link";
import { DoorsHero, LinkRows } from "@/components/site/doors";
import { GetStartedForm } from "./form";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/get-started");

const WHO = [
  { id: "child", href: "/get-started?for=child", name: "My child or teen", line: "LULA, classes and programs, kindergarten to 12th grade." },
  { id: "me", href: "/get-started?for=me", name: "Me", line: "A class, a new career, or someone to help me plan. For adults." },
  { id: "organization", href: "/get-started?for=organization", name: "My organization", line: "Bring a program to your site, teach our courses or get tech help." },
] as const;
type Who = (typeof WHO)[number]["id"];

const ELSEWHERE = [
  { href: "/events", name: "A family event", line: "See what's coming up and save a seat." },
  { href: "/get-involved/donate", name: "To give", line: "Any amount helps pay for classes and tutoring." },
  { href: "/work-with-us", name: "To work here", line: "Tutors, trainers and case workers." },
  { href: "/get-involved/volunteer", name: "To volunteer", line: "Teach, mentor or crew an event." },
];

const CHILD = [
  { href: "/lula", name: "Play and learn on LULA", line: "Every grade. Free, and no sign-in to start." },
  { href: "/lula/family#set-up", name: "Set up a family account", line: "For tutoring, classes with an educator, and seeing how they're doing." },
  { href: "/lula/courses/tech-ready-youth", name: "Tech Ready Youth", line: "Ages 13 to 18. Laptops, robots and 3D printing, taught as a class." },
  { href: "/lula/courses/press-start", name: "Press Start", line: "Ages 13 to 18. Build a gaming PC and run a real tournament." },
  { href: "/get-involved/enroll?program=stories-from-my-future", name: "Stories from My Future", line: "Ages 6 to 12. Write a story and 3D-print the hero." },
  { href: "/get-involved/enroll?program=future-tech-lab", name: "Future Tech Lab", line: "Ages 16 and up. Eight weeks of robots, AI and satellites." },
  { href: "/programs/marigold", name: "Marigold", line: "Free help reading your child's IEP." },
];

const ME = [
  { href: "/network#join", name: "Hear about classes first", line: "Join the Learning Network. It's free." },
  { href: "/network/courses/father-forward-project", name: "The Father Forward Project", line: "Six sessions for fathers and other adults." },
  { href: "/get-involved/enroll?program=future-tech-sessions", name: "Future Tech Sessions", line: "Ninety minutes with AI, robots or 3D printing." },
  { href: "/reentry", name: "Coming home from jail or prison", line: "What's here for you. We don't ask about your record." },
];

const ORGANIZATION = [
  { href: "/experiences/proving-ground", name: "Proving Ground at your place", line: "Our data center simulation. Four hours, up to 10 people." },
  { href: "/experiences/story-time-with-sprig", name: "Story Time with Sprig", line: "Grades 1 to 3. An interactive story with reading, math and coloring." },
  { href: "/experiences/escape-room-tower", name: "Escape Room Tower", line: "4th grade and up. Escape rooms built on your lessons." },
  { href: "/network/join-the-network", name: "Teach our courses", line: "Join the Learning Network. We train your instructors." },
  { href: "/programs/tech-for-organizations", name: "Get tech help", line: "Bring us the one task that eats your week." },
  { href: "/get-involved/partner", name: "Host or partner", line: "A program, a session or an event with your people." },
];

const HERO: Record<Who, { title: string; gold: string; body: string }> = {
  child: { title: "For your", gold: "child or teen.", body: "Start with LULA today. A parent or guardian signs up for anything with a class or a tutor." },
  me: { title: "Let's figure out", gold: "what's next.", body: "Tell us who you are. We'll email you a private page where you can pick a time to talk and start your plan. No account needed." },
  organization: { title: "For your", gold: "organization.", body: "Nonprofits, churches, schools, community groups and small businesses." },
};

function Call() {
  return (
    <p className="mt-6 text-[#4A5677]">
      Rather call? <a href="tel:+13239707083" className="font-semibold text-[#0F1E45] underline underline-offset-4">(323) 970-7083</a>
    </p>
  );
}

export default async function GetStartedPage({ searchParams }: { searchParams: Promise<{ for?: string | string[] }> }) {
  const asked = (await searchParams).for;
  const who = WHO.find((w) => w.id === asked)?.id;

  if (!who) {
    return (
      <>
        <DoorsHero title="Who are you" gold="here for?" body="Pick one, and we'll show you where to start." />
        <section className="bg-[#F5F7FC] py-12 ff-light sm:py-16">
          <div className="mx-auto max-w-3xl px-5 sm:px-6">
            <ul className="grid gap-4">
              {WHO.map((w) => (
                <li key={w.id}>
                  <Link href={w.href} className="group block rounded-2xl border border-[#CBD2E3] bg-white p-6 hover:border-[#0F1E45]">
                    <span className="block text-2xl font-bold tracking-tight text-[#0F1E45] underline-offset-4 group-hover:underline">{w.name}</span>
                    <span className="mt-1 block text-[#4A5677]">{w.line}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <h2 className="mb-3 mt-12 text-lg font-bold text-[#0F1E45]">Here for something else?</h2>
            <LinkRows links={ELSEWHERE} />
            <Call />
          </div>
        </section>
      </>
    );
  }

  const back = (
    <p className="mt-6">
      <Link href="/get-started" className="font-semibold text-[#F5F7FC] underline decoration-[#F2A93B] decoration-2 underline-offset-4">Here for someone else?</Link>
    </p>
  );

  return (
    <>
      <DoorsHero {...HERO[who]}>{back}</DoorsHero>
      <section className="bg-[#F5F7FC] py-12 ff-light sm:py-16">
        {who === "me" ? (
          <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)] lg:px-8">
            <div className="rounded-2xl border border-[#CBD2E3] bg-white p-6 sm:p-8">
              <GetStartedForm />
            </div>
            <nav aria-labelledby="just-a-class">
              <h2 id="just-a-class" className="mb-3 text-lg font-bold text-[#0F1E45]">Just want a class?</h2>
              <LinkRows links={ME} />
              <Call />
            </nav>
          </div>
        ) : (
          <div className="mx-auto max-w-3xl px-5 sm:px-6">
            <LinkRows links={who === "child" ? CHILD : ORGANIZATION} />
            <Call />
          </div>
        )}
      </section>
    </>
  );
}
