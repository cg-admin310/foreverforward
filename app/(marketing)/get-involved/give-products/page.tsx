import type { Metadata } from "next";
import { Eyebrow } from "@/components/marketing/blocks";
import { SAMPLE } from "@/lib/lula/sample/mode";
import { pageMetadata } from "@/lib/seo/pages";
import { GiveProductsForm } from "./form";

export const metadata: Metadata = pageMetadata("/get-involved/give-products");

const STEPS = [
  { title: "You tell us what you have", body: "What it is, how many, and how it can get here. It takes about three minutes." },
  { title: "A person says yes", body: "We write back before you send anything, and settle the where and when." },
  { title: "It goes on the shelf", body: "We count it, set how many points it takes, and put it in the LULA Reward Center." },
  { title: "A kid earns it", body: "They learn, save up points and pick it. Their parent or guardian says yes, and we hand it over or ship it." },
];
const WANTED = [
  { art: "shoes", name: "Shoes and clothes", note: "Kids' to adult sizes" },
  { art: "tickets", name: "Tickets", note: "Movies, games, museums" },
  { art: "tech", name: "Tech", note: "Headphones, keyboards, tablets" },
  { art: "books", name: "Books", note: "Any age, any subject" },
  { art: "art", name: "Art and sports", note: "Things to make and play with" },
  { art: "deals", name: "Discounts", note: "Codes for things families need" },
];

export default function GiveProductsPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-[#0A1533] ff-dark pb-14 pt-32 sm:pb-20 sm:pt-40">
        <div className="absolute inset-0 bg-starfield opacity-40" aria-hidden />
        <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-5 sm:px-6 lg:grid-cols-[1.25fr_1fr] lg:px-8">
          <div>
            <Eyebrow light>Give products</Eyebrow>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl">
              Give a kid something <span className="text-[#FFC85C]">worth studying for.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80">Kids on LULA earn points by reading, building, and showing up for tutoring. They trade those points for real things. Your company can be where those things come from.</p>
            <a href="#offer" className="mt-8 inline-flex items-center justify-center rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-6 py-3.5 font-semibold text-[#0F1E45]">
              Offer products
            </a>
          </div>
          <ul className="grid grid-cols-3 gap-3">
            {WANTED.map((w) => (
              <li key={w.art} className="ff-light rounded-2xl bg-[#FBF1E3] p-3 text-[#0F1E45]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/images/lula/rewards/${w.art}.svg`} alt="" width={400} height={300} className="h-auto w-full" />
                <p className="mt-2 text-sm font-semibold leading-tight">{w.name}</p>
                <p className="mt-0.5 text-xs leading-snug text-[#4A5677]">{w.note}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-white ff-light py-14 sm:py-20" aria-labelledby="how">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="how" className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
            From your stockroom to their hands
          </h2>
          <ol className="mt-8 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="border-t-4 border-[#F2A93B] pt-4">
                <p className="text-2xl font-semibold tabular-nums text-[#0F1E45]">{i + 1}</p>
                <h3 className="mt-1 text-lg font-semibold text-[#0F1E45]">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-[var(--ff-muted)]">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section id="offer" className="scroll-mt-24 bg-[#F5F7FC] ff-light py-14 sm:py-20" aria-labelledby="offer-title">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-6 lg:grid-cols-[1fr_1.9fr] lg:px-8">
          <div>
            <h2 id="offer-title" className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
              What would you like to give?
            </h2>
            <p className="mt-4 leading-relaxed text-[var(--ff-muted)]">Please don&apos;t send anything until we write back.</p>
            <h3 className="mt-8 font-semibold text-[#0F1E45]">We can take</h3>
            <p className="mt-1 leading-relaxed text-[var(--ff-muted)]">New things, or like new with nothing missing. Tickets and codes that still have at least 60 days on them.</p>
            <h3 className="mt-6 font-semibold text-[#0F1E45]">We can&apos;t take</h3>
            <p className="mt-1 leading-relaxed text-[var(--ff-muted)]">Food, medicine, recalled products, toy weapons, or codes that make a family sign up or pay first.</p>
            <h3 className="mt-6 font-semibold text-[#0F1E45]">For your records</h3>
            <p className="mt-1 leading-relaxed text-[var(--ff-muted)]">Forever Forward is a 501(c)(3). You&apos;ll get a written thank-you that lists what you gave. What it&apos;s worth on your taxes is up to you and your accountant.</p>
          </div>
          <GiveProductsForm test={SAMPLE} />
        </div>
      </section>
    </>
  );
}
