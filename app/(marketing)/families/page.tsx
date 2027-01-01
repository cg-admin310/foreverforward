// The front door for kids, teens and the grown-ups raising them. LULA first,
// then the classes and programs, then what's here for parents.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { NotifyForm } from "@/components/marketing/notify-form";
import { DoorsHero, LinkRows, PhotoDoor } from "@/components/site/doors";
import { TEEN_CLASSES } from "@/lib/data/learning-network";
import { SCHOOLS } from "@/lib/lula/school";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/families");

const IN_PERSON = [
  {
    href: "/programs/stories-from-my-future",
    image: "/images/programs/sfmf-figure.jpg",
    who: "Kids 6 to 12",
    name: "Stories from My Future",
    line: "Write a story with an AI partner, draw the hero and take home a 3D print of them.",
  },
  {
    href: "/programs/future-tech",
    image: "/images/programs/try-3dprint.jpg",
    who: "Every age",
    name: "Future Tech",
    line: "Try AI, robots, 3D printing and satellites with your own hands, in the neighborhood.",
  },
];

const FOR_PARENTS = [
  { href: "/lula/grown-ups", name: "How LULA works", line: "What kids can do, what you control and how we keep it safe." },
  { href: "/lula/family", name: "Set up a family account", line: "Free. Add your kids, and see how they're doing." },
  { href: "/lula/educators", name: "Tutors and educators", line: "Watch how they teach. You set up every session." },
  { href: "/programs/marigold", name: "Marigold", line: "Free help reading your child's IEP." },
  { href: "/programs/commonground", name: "CommonGround", line: "A calmer app for raising kids across two homes." },
  { href: "/events", name: "Family events", line: "Movie nights, hair days and days out." },
];

const H2 = "text-3xl font-extrabold tracking-tight text-[#0F1E45] sm:text-4xl";

export default function FamiliesPage() {
  return (
    <>
      <DoorsHero title="For kids, teens" gold="and their grown&#8209;ups." body="Kindergarten to 12th grade. Play, build, learn something real, and get help with school. Free for families." />

      <section className="-mt-px bg-[#0F1E45] pb-16 ff-dark sm:pb-24" aria-labelledby="lula">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="grid overflow-hidden rounded-3xl bg-[#1B2D5C] lg:grid-cols-[1.1fr_1fr]">
            <div className="relative min-h-60 lg:min-h-[26rem]">
              <Image src="/images/lula/outpost.jpg" alt="The Center in LULA: a 3D base on a new planet" fill priority sizes="(min-width: 1024px) 40rem, 100vw" className="object-cover" />
            </div>
            <div className="p-6 sm:p-10">
              <h2 id="lula" className="text-4xl font-extrabold tracking-tight text-[#F2A93B] sm:text-5xl">LULA</h2>
              <p className="mt-3 text-lg leading-relaxed text-[#D6DCEC]">Worlds to explore, games to play and build, and courses. Free to try with no sign-in, and no ads.</p>
              <p className="mt-6 font-semibold text-[#F5F7FC]">Pick a school</p>
              <ul className="mt-2 grid gap-2">
                {SCHOOLS.map((s) => (
                  <li key={s.id}>
                    {/* A plain link: this address sets which school they picked, so it must not load early. */}
                    <a href={`/lula/go/${s.id}`} className="flex min-h-12 flex-wrap items-center justify-between gap-x-4 rounded-xl bg-[#0F1E45] px-4 py-2.5 hover:bg-[#0A1533]">
                      <span className="font-bold text-[#F5F7FC]">{s.name}</span>
                      <span className="text-sm text-[#B8C2DC]">{s.grades}</span>
                    </a>
                  </li>
                ))}
              </ul>
              <Link href="/lula" className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]">
                Go to LULA
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-[#F5F7FC] py-16 ff-light sm:py-20" aria-labelledby="classes">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="classes" className={H2}>Classes for teens</h2>
          <p className="mt-3 max-w-xl text-lg text-[#4A5677]">Taught in person by a trained instructor. A parent or guardian signs up first.</p>
          <ul className="mt-8 grid gap-5 md:grid-cols-2">
            {TEEN_CLASSES.map((c) => (
              <li key={c.slug}>
                <PhotoDoor href={c.href!} image={c.image} who={`${c.who}. ${c.length}`} name={c.name} line={c.line} />
              </li>
            ))}
          </ul>
          <div className="mt-8">
            <NotifyForm source="teen-classes" label="Parents: get an email when the next class opens" button="Tell me first" />
          </div>
          <h2 className={`${H2} mt-8`}>In the neighborhood</h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-2">
            {IN_PERSON.map((c) => (
              <li key={c.href}>
                <PhotoDoor {...c} />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="parents">
        <div className="mx-auto grid max-w-6xl gap-8 px-5 sm:px-6 lg:grid-cols-[1fr_1.6fr] lg:px-8">
          <h2 id="parents" className={H2}>For parents and guardians</h2>
          <LinkRows links={FOR_PARENTS} />
        </div>
      </section>
    </>
  );
}
