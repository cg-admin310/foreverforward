import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, Download } from "lucide-react";
import { NotifyForm } from "@/components/marketing/notify-form";

// Crown Work: a Making Moments hair day for dads and their kids. The date is
// TBA, so the page collects "tell me when" sign-ups. When there's a date, add
// it as an event in /events-admin and it shows on /events and the home page.

const TITLE = "Crown Work: a hair day for dads and their kids";
const DESCRIPTION =
  "A barber and a stylist show dads, granddads and uncles how to wash, keep up and style their kids' hair. Free line-ups and ponytails for the kids, games for everybody. Free, from Forever Forward.";

export const metadata: Metadata = {
  title: "Crown Work",
  description: DESCRIPTION,
  alternates: { canonical: "/events/crown-work" },
  openGraph: {
    title: `${TITLE} | Forever Forward`,
    description: DESCRIPTION,
    type: "website",
    url: "/events/crown-work",
    images: [{ url: "/images/events/crown-work-share.jpg", width: 1200, height: 630, alt: "A dad doing his daughter's hair at home" }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} | Forever Forward`,
    description: DESCRIPTION,
    images: ["/images/events/crown-work-share.jpg"],
  },
};

const LEARN = [
  {
    title: "Wash day, done right",
    text: "How to wash, condition and detangle their hair, step by step, without the fight.",
  },
  {
    title: "Keep his cut fresh",
    text: "What to do between barber visits so his cut stays sharp longer.",
  },
  {
    title: "Simple styles for her",
    text: "Ponytails and other easy styles you can do in a few minutes before school.",
  },
];

function CombCrown({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 360 170" aria-hidden="true">
      <g fill="none" stroke="#F2A93B" strokeWidth={14} strokeLinecap="round">
        <rect x={18} y={128} width={324} height={30} rx={15} fill="#F2A93B" stroke="none" />
        {[
          [44, 70],
          [82, 96],
          [120, 44],
          [158, 96],
          [180, 18],
          [202, 96],
          [240, 44],
          [278, 96],
          [316, 70],
        ].map(([x, top]) => (
          <path key={x} d={`M${x} 128 V${top}`} />
        ))}
      </g>
      <g fill="#C27A12">
        {[
          [44, 62],
          [120, 36],
          [180, 10],
          [240, 36],
          [316, 62],
        ].map(([cx, cy]) => (
          <circle key={cx} cx={cx} cy={cy} r={12} />
        ))}
      </g>
    </svg>
  );
}

export default function CrownWorkPage() {
  return (
    <>
      {/* Hero */}
      <section className="bg-[#F5F7FC] ff-light pb-16 pt-28 sm:pb-20 sm:pt-36">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-5 sm:px-6 lg:grid-cols-[1fr_1.05fr] lg:gap-14 lg:px-8">
          <div>
            <Link href="/events" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#4A5677] hover:text-[#0F1E45]">
              <ArrowLeft className="h-4 w-4" aria-hidden /> Making Moments
            </Link>
            <p className="mt-6 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#FFC85C] px-3.5 py-1.5 text-sm font-bold text-[#0F1E45]">Free</span>
              <span className="rounded-full bg-[#0F1E45] ff-dark px-3.5 py-1.5 text-sm font-bold text-[#F5F7FC]">Date coming soon</span>
            </p>
            <CombCrown className="mt-8 w-28" />
            <h1 className="mt-4 text-6xl font-extrabold leading-[0.95] tracking-tight text-[#0F1E45] sm:text-7xl">
              Crown <span className="text-[#C27A12]">work.</span>
            </h1>
            <p className="mt-5 text-xl font-semibold text-[#0F1E45] sm:text-2xl">
              A hair day for dads, granddads, uncles and their kids.
            </p>
            <p className="mt-3 max-w-xl text-lg leading-relaxed text-[#4A5677]">
              A barber and a stylist show you the basics of your kids&apos; hair, hands on. Then the kids get fresh, and
              everybody stays and plays.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a
                href="#get-the-date"
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#F2A93B] px-6 font-semibold text-[#0F1E45] hover:bg-[#FFC85C]"
              >
                Get the date first <ArrowRight className="h-4 w-4" aria-hidden />
              </a>
              <a
                href="/flyers/crown-work-instagram.png"
                download
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#C2CADD] bg-white ff-light px-6 font-semibold text-[#0F1E45] hover:border-[#0F1E45]/50"
              >
                <Download className="h-4 w-4" aria-hidden /> Share the flyer
              </a>
            </div>
          </div>
          <div className="relative aspect-[4/5] overflow-hidden rounded-[2rem] border border-[#D5DBEA] shadow-[0_24px_70px_rgba(15,30,69,0.12)]">
            <Image
              src="/images/events/crown-work-hero.jpg"
              alt="A dad on the couch putting his daughter's hair into two puffs, with a comb, hair ties and a spray bottle on the table"
              fill
              priority
              sizes="(min-width: 1024px) 34rem, 100vw"
              className="object-cover object-[50%_35%]"
            />
          </div>
        </div>
      </section>

      {/* What you'll learn */}
      <section aria-labelledby="learn" className="bg-white ff-light py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="learn" className="max-w-3xl text-3xl font-bold tracking-tight text-[#0F1E45] sm:text-5xl">
            A barber and a stylist show you how.
          </h2>
          <p className="mt-4 max-w-2xl text-lg leading-relaxed text-[#4A5677]">
            Quick, hands-on lessons. Ask anything.
          </p>
          <ul className="mt-10 grid gap-5 md:grid-cols-3">
            {LEARN.map((l) => (
              <li key={l.title} className="rounded-3xl border border-[#D5DBEA] bg-[#F5F7FC] ff-light p-7">
                <span aria-hidden className="block h-1.5 w-12 rounded-full bg-[#F2A93B]" />
                <h3 className="mt-5 text-xl font-semibold text-[#0F1E45]">{l.title}</h3>
                <p className="mt-2 leading-relaxed text-[#4A5677]">{l.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* For the kids, for everybody */}
      <section className="bg-[#0F1E45] ff-dark py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-5 px-5 sm:px-6 md:grid-cols-2 lg:px-8">
          <div className="rounded-3xl bg-[#FFC85C] p-8 text-[#0F1E45] sm:p-10">
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">For the kids</h2>
            <p className="mt-3 text-lg leading-relaxed">
              Free line-ups from the barber and ponytails from the stylist. They leave looking fresh.
            </p>
          </div>
          <div className="rounded-3xl border border-[#33447A] p-8 sm:p-10">
            <h2 className="text-3xl font-bold tracking-tight text-[#F5F7FC] sm:text-4xl">For everybody</h2>
            <p className="mt-3 text-lg leading-relaxed text-[#B8C2DC]">
              Games and fun for parents and kids. Mostly, it&apos;s a chance to spend some time together.
            </p>
          </div>
        </div>
      </section>

      {/* Get the date */}
      <section id="get-the-date" aria-labelledby="date" className="scroll-mt-24 bg-[#F5F7FC] ff-light py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:px-8">
          <div>
            <h2 id="date" className="text-3xl font-bold tracking-tight text-[#0F1E45] sm:text-5xl">
              The date is coming soon.
            </h2>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#4A5677]">
              Leave your email and you&apos;ll be the first to know the date and place. It&apos;s free, and the whole
              family is welcome.
            </p>
            <div className="mt-6 max-w-md">
              <NotifyForm source="crown-work" label="Your email" button="Notify me" />
            </div>
          </div>
          <div className="rounded-3xl border border-[#D5DBEA] bg-white ff-light p-7">
            <h3 className="text-lg font-semibold text-[#0F1E45]">Spread the word</h3>
            <p className="mt-2 text-[#4A5677]">Share the flyer with the dads in your life, or print one for the barbershop.</p>
            <ul className="mt-5 space-y-3">
              <li>
                <a
                  href="/flyers/crown-work-instagram.png"
                  download
                  className="inline-flex min-h-11 items-center gap-2 font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4"
                >
                  <Download className="h-4 w-4" aria-hidden /> Flyer for phones and social (PNG)
                </a>
              </li>
              <li>
                <a
                  href="/flyers/crown-work-print.pdf"
                  download
                  className="inline-flex min-h-11 items-center gap-2 font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4"
                >
                  <Download className="h-4 w-4" aria-hidden /> Printable flyer, 8.5 by 11 (PDF)
                </a>
              </li>
            </ul>
          </div>
        </div>
      </section>
    </>
  );
}
