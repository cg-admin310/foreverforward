import type { Metadata } from "next";
import Link from "next/link";
import { PARTNER_TERMS } from "@/lib/network/org-requests";
import { JoinNetworkForm } from "./join-form";

export const metadata: Metadata = {
  title: "Bring these courses to your organization",
  description:
    "Free technology courses your organization can run with its own members: The Father Forward Project for fathers and Tech Ready Youth for ages 13 to 18, with a facilitator guide, worksheets and reports for funders.",
};

const INCLUDED = [
  "Your own branded member site: sign-up, wall, calendar and courses",
  "The Father Forward Project and Tech Ready Youth, free for your members",
  "A facilitator guide with 60 and 90-minute session plans, and printable worksheets",
  "A short training course for whoever leads your classes",
  "Classes with join codes, attendance and a dashboard that shows who's stuck",
  "Reports for funders: hours, skill gain from pre-test to post-test, completions, certificates",
];

export default function JoinTheNetworkPage() {
  return (
    <div className="min-h-screen bg-[#F0F3FA] ff-light">
      <header className="bg-[#0F1E45] ff-dark text-white">
        <div className="mx-auto max-w-5xl px-4 pb-14 pt-6 sm:px-6">
          <Link href="/network" className="text-lg font-bold">
            <span className="text-[var(--ff-accent)]">Forever</span>Forward Learning Network
          </Link>
          <h1 className="mt-12 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
            Bring these courses to your organization.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/75">
            Run Forever Forward&apos;s technology courses with your own members, under your own name, at no cost. You bring the
            people and the room. We bring the courses, the training and the reports.
          </p>
          <div className="mt-7 flex flex-wrap gap-3 text-sm">
            <Link href="/network/courses/father-forward-project" className="rounded-full border border-white/30 px-4 py-2 hover:bg-white/10">
              See The Father Forward Project
            </Link>
            <Link href="/network/courses/tech-ready-youth" className="rounded-full border border-white/30 px-4 py-2 hover:bg-white/10">
              See Tech Ready Youth
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_420px]">
        <div className="space-y-10">
          <section>
            <h2 className="text-2xl font-bold tracking-tight">What you get</h2>
            <ul className="mt-4 space-y-2.5 text-[16px] leading-relaxed text-[#1B2D5C]">
              {INCLUDED.map((line) => (
                <li key={line} className="flex gap-3">
                  <span aria-hidden className="mt-2.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F2A93B]" />
                  {line}
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="text-2xl font-bold tracking-tight">The partner terms, in plain words</h2>
            <dl className="mt-4 divide-y divide-[#D5DBEA] rounded-xl border border-[#D5DBEA] bg-white ff-light">
              {PARTNER_TERMS.map((t) => (
                <div key={t.title} className="p-5">
                  <dt className="font-semibold">{t.title}</dt>
                  <dd className="mt-1 text-[15px] leading-relaxed text-[var(--ff-muted)]">{t.body}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-[var(--ff-muted)]">
              Once you&apos;re approved, we&apos;ll send the full partner agreement for both organizations to sign.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold tracking-tight">What happens next</h2>
            <ol className="mt-4 list-decimal space-y-2 pl-6 text-[16px] leading-relaxed text-[#1B2D5C] marker:font-semibold">
              <li>We read your request, usually within a week, and may email you a question or two.</li>
              <li>When you&apos;re approved, you get an email to set your password and open your organization&apos;s site.</li>
              <li>Your Manage area has a &quot;Start here&quot; checklist that walks you to your first class.</li>
            </ol>
          </section>
        </div>

        <aside className="lg:sticky lg:top-6 lg:self-start">
          <JoinNetworkForm />
        </aside>
      </main>
    </div>
  );
}
