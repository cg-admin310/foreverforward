import type { Metadata } from "next";
import Link from "next/link";
import { Eyebrow } from "@/components/marketing/blocks";
import { CONTACT_INFO } from "@/lib/constants";
import { PROGRAM_TO_OPTION, SPONSOR_GROUPS, SPONSOR_OPTIONS } from "@/lib/data/sponsorship";
import { pageMetadata } from "@/lib/seo/pages";
import { SponsorRequestForm } from "./sponsor-form";

export const metadata: Metadata = pageMetadata("/get-involved/sponsor");

// Sponsorship is asked for, not bought off a price list: this page explains
// what can be sponsored and takes a request for the packet (amounts, what each
// one covers, what sponsors get back), which Forever Forward sends privately.

const WHO = [
  {
    title: "Donors and families",
    body: "Sponsor a seat for a father or a teen you'll never meet, or for someone in your family or a classmate. One learner is a real place to start.",
  },
  {
    title: "Foundations and grant writers",
    body: "Fund a cohort with a logic model, an evaluation plan and an outcomes report behind it: attendance, hours, skill gain and who finished.",
  },
  {
    title: "Companies and congregations",
    body: "Name a class, host a data center or workplace visit, send a team to mentor, or stand behind the work for a whole year. One request covers all of it.",
  },
];

const BACK = [
  "A report when the class ends: attendance, hours, the skill gain from the first check to the last, and who finished and earned a certificate.",
  "Credit the way you want it: your brand in a chapter's labs, your name on a class, a thank-you in public, or no mention at all.",
  `A tax-deductible gift, to the extent the law allows. Forever Forward is a 501(c)(3) nonprofit, EIN ${CONTACT_INFO.ein}. Paying for your own child's or family member's seat is generally not a deductible gift; ask your tax adviser.`,
];

// How sponsors are recognized. A chapter "presented by" a sponsor is built
// into the Learning Network (sponsor slots on a course; see Manage > Sponsors).
const RECOGNITION = [
  {
    title: "Your brand in the labs",
    body: "Present a chapter and, for a year, its 3D labs carry your logo, colors and font, and the business learners fix and explore is yours.",
  },
  {
    title: "A page in the course",
    body: "Learners meet you inside the course: your message, a link to you, and a sponsorship video of up to about 90 seconds, with captions.",
  },
  {
    title: "Our sponsors page",
    body: "Your logo, message and video on our public sponsors page, with the chapter you present.",
  },
  {
    title: "Your name on a class",
    body: "Sponsor a class and it can carry your name or your company's, with a visit to a session if you'd like.",
  },
];

const STEPS = [
  { title: "Ask for the packet", body: "Tell us who you are and what you'd like to make happen. We email the packet within two business days." },
  { title: "Talk it through", body: "A short call to match what you want to fund with a class or a night that needs it." },
  { title: "We run it, you see it", body: "You fund it, we run it, and you get the report when it ends." },
];

export default async function SponsorPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
  const asked = one(q.interest);
  const program = one(q.program);
  const forGrant = one(q.for) === "grant";
  const initial = [asked, program ? PROGRAM_TO_OPTION[program] : undefined, forGrant ? "grant" : undefined].filter(
    (id): id is string => !!id && SPONSOR_OPTIONS.some((o) => o.id === id)
  );

  return (
    <>
      <section className="relative overflow-hidden bg-[#0A1533] ff-dark pb-16 pt-32 sm:pb-20 sm:pt-40">
        <div className="absolute inset-0 bg-starfield opacity-40" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <Eyebrow light>Sponsor a class</Eyebrow>
          <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl">
            Put a father or a teen <span className="text-[#FFC85C]">in the room.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80">
            Our classes are free for the people in them. Sponsors are the reason: we open a class when it&apos;s funded,
            starting with fathers and young people from underserved neighborhoods. Fund one learner&apos;s seat, a whole
            class or a night for families, and see what it made happen.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <a
              href="#request"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-6 py-3.5 font-semibold text-[#0F1E45]"
            >
              Request the sponsorship packet
            </a>
            <Link
              href="/get-involved/donate"
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/30 px-6 py-3.5 font-semibold text-white hover:bg-white/10"
            >
              Give any amount instead
            </Link>
          </div>
        </div>
      </section>

      <section className="bg-[#F5F7FC] ff-light py-16 sm:py-20" aria-labelledby="who">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="who" className="max-w-3xl text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
            Who sponsors
          </h2>
          <ul className="mt-10 grid gap-8 border-t border-[#0F1E45]/12 pt-8 md:grid-cols-3">
            {WHO.map((w) => (
              <li key={w.title}>
                <h3 className="text-lg font-semibold text-[#0F1E45]">{w.title}</h3>
                <p className="mt-2 leading-relaxed text-[var(--ff-muted)]">{w.body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-white ff-light py-16 sm:py-24" aria-labelledby="ways">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="ways" className="max-w-3xl text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
            What you can sponsor
          </h2>
          <p className="mt-3 max-w-2xl text-[var(--ff-muted)]">
            The packet has what each one covers, what it takes to fund it, and what you get back. Rather give toward a
            seat right now, any amount?{" "}
            <Link href="/get-involved/donate?fund=father-forward" className="font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4">
              Give to adult training
            </Link>{" "}
            or{" "}
            <Link href="/get-involved/donate?fund=tech-ready-youth" className="font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4">
              to youth programs
            </Link>
            .
          </p>
          <div className="mt-10 space-y-12">
            {SPONSOR_GROUPS.map((g) => (
              <div key={g.id} className="grid gap-6 border-t border-[#0F1E45]/12 pt-8 lg:grid-cols-[16rem_1fr]">
                <div>
                  <h3 className="text-xl font-semibold text-[#0F1E45]">{g.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">{g.intro}</p>
                </div>
                <ul className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                  {SPONSOR_OPTIONS.filter((o) => o.group === g.id).map((o) => (
                    <li key={o.id}>
                      <p className="font-semibold text-[#0F1E45]">{o.name}</p>
                      <p className="mt-1 leading-relaxed text-[var(--ff-muted)]">{o.blurb}</p>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-[#0A1533] ff-dark py-16 sm:py-20" aria-labelledby="recognition">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="recognition" className="max-w-3xl text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            How we recognize sponsors
          </h2>
          <p className="mt-3 max-w-2xl text-white/75">
            Every sponsor chooses how they&apos;re credited, from all of this to no mention at all.
          </p>
          <ul className="mt-10 grid gap-8 border-t border-white/15 pt-8 md:grid-cols-2 lg:grid-cols-4">
            {RECOGNITION.map((r) => (
              <li key={r.title}>
                <h3 className="text-lg font-semibold text-[#FFC85C]">{r.title}</h3>
                <p className="mt-2 leading-relaxed text-white/80">{r.body}</p>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-sm text-white/75">
            <Link href="/sponsors" className="font-semibold text-white underline decoration-[#F2A93B] decoration-2 underline-offset-4">
              See our sponsors
            </Link>
          </p>
        </div>
      </section>

      <section className="bg-[#F5F7FC] ff-light py-16 sm:py-20" aria-labelledby="back">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <h2 id="back" className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
              What you get back
            </h2>
            <ul className="mt-8 space-y-4">
              {BACK.map((b) => (
                <li key={b} className="flex gap-3 leading-relaxed text-[#0F1E45]">
                  <span className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F2A93B]" aria-hidden />
                  {b}
                </li>
              ))}
            </ul>
            <p className="mt-6 text-sm text-[var(--ff-muted)]">
              Writing a grant? The{" "}
              <Link href="/for-funders" className="font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4">
                For funders
              </Link>{" "}
              page has our measures, curriculum and standards, and a one-page summary.
            </p>
          </div>
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">How it works</h2>
            <ol className="mt-8 space-y-6">
              {STEPS.map((s, i) => (
                <li key={s.title} className="flex gap-4">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0F1E45] ff-dark text-sm font-semibold text-[#FFC85C]"
                    aria-hidden
                  >
                    {i + 1}
                  </span>
                  <div>
                    <p className="font-semibold text-[#0F1E45]">{s.title}</p>
                    <p className="mt-1 leading-relaxed text-[var(--ff-muted)]">{s.body}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      <section id="request" className="scroll-mt-24 bg-white ff-light py-16 sm:py-24" aria-labelledby="request-heading">
        <div className="mx-auto max-w-3xl px-5 sm:px-6 lg:px-8">
          <h2 id="request-heading" className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
            Request the sponsorship packet
          </h2>
          <p className="mt-3 text-[var(--ff-muted)]">
            It comes from TJ and the Forever Forward team, by email, usually within two business days. Nothing is charged
            and nothing is committed by asking.
          </p>
          <SponsorRequestForm initial={initial} initialRole={forGrant ? "foundation" : ""} />
          <p className="mt-8 text-sm text-[var(--ff-muted)]">
            Rather give now, any amount?{" "}
            <Link href="/get-involved/donate" className="font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4">
              Donate online
            </Link>
            .
          </p>
        </div>
      </section>
    </>
  );
}
