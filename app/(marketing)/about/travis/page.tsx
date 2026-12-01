import type { Metadata } from "next";
import { CtaBand, Eyebrow, SecondaryButton } from "@/components/marketing/blocks";
import { NotifyForm } from "@/components/marketing/notify-form";

const DESCRIPTION =
  "Travis is an AI resource manager Forever Forward is building: it will answer calls and match people in Los Angeles to local help for housing, food, jobs, child care and more.";

export const metadata: Metadata = {
  title: "Travis, our AI resource manager (in development)",
  description: DESCRIPTION,
  alternates: { canonical: "/about/travis" },
  openGraph: { title: "Travis (in development) | Forever Forward", description: DESCRIPTION, url: "/about/travis" },
};

const PROBLEM = [
  "Help exists, but it's spread across hundreds of programs, each with its own rules, hours and forms.",
  "People call around for days, explain their situation over and over, and still end up at the wrong door.",
  "Caseworkers and front desks spend their time on the same first questions instead of the hard cases.",
] as const;

const PLAN = [
  {
    title: "Answer the call",
    body: "Travis picks up, day or night, and asks what's going on in plain language, in a calm voice.",
  },
  {
    title: "Match to local help",
    body: "It checks the person's situation against local programs and their rules, and names the few that actually fit.",
  },
  {
    title: "Hand off to a person",
    body: "Anything urgent or complicated goes to a real person. Travis is the front door, not the whole house.",
  },
] as const;

const STATUS = [
  { label: "Working today", body: "A text chat prototype our team uses with people in our programs." },
  { label: "Building now", body: "Phone calls, and a directory of local resources with their eligibility rules." },
  { label: "Before launch", body: "Testing with real people, privacy and safety review, and clear rules for when a human takes over." },
] as const;

export default function TravisPage() {
  return (
    <>
      <section className="relative overflow-hidden bg-[#0A1533] ff-dark pb-16 pt-32 sm:pb-20 sm:pt-40">
        <div className="absolute inset-0 bg-starfield opacity-40" aria-hidden />
        <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <Eyebrow light>In development</Eyebrow>
          <h1 className="mt-5 max-w-4xl text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl">
            Travis: one call to find the help <span className="text-[#FFC85C]">that fits.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80">
            We&apos;re building an AI resource manager that answers calls and matches people in Los Angeles to local help
            for housing, food, jobs, child care and more. It isn&apos;t live yet. Here&apos;s what it will do and where
            it stands.
          </p>
          <div className="mt-8">
            <NotifyForm source="travis" light label="Get an email when Travis is ready" />
          </div>
        </div>
      </section>

      <section className="bg-[#F5F7FC] ff-light py-16 sm:py-24" aria-labelledby="problem-heading">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-6 lg:grid-cols-[minmax(0,22rem)_1fr] lg:px-8">
          <h2 id="problem-heading" className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
            The problem
          </h2>
          <ol className="border-b border-[#0F1E45]/12">
            {PROBLEM.map((p, i) => (
              <li key={p} className="flex gap-6 border-t border-[#0F1E45]/12 py-5">
                <span aria-hidden className="font-mono text-sm text-[var(--ff-muted)]">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="text-lg leading-relaxed text-[#0F1E45]">{p}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-white ff-light py-16 sm:py-24" aria-labelledby="plan-heading">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="plan-heading" className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
            What Travis will do
          </h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {PLAN.map((s, i) => (
              <li key={s.title} className="border-t-2 border-[#0F1E45] pt-5">
                <span className="font-mono text-sm text-[var(--ff-muted)]">Step {i + 1}</span>
                <h3 className="mt-2 text-xl font-semibold text-[#0F1E45]">{s.title}</h3>
                <p className="mt-2 leading-relaxed text-[var(--ff-muted)]">{s.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="bg-[#F5F7FC] ff-light py-16 sm:py-24" aria-labelledby="status-heading">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="status-heading" className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
            Where it stands
          </h2>
          <dl className="mt-10 border-b border-[#0F1E45]/12">
            {STATUS.map((s) => (
              <div key={s.label} className="grid gap-2 border-t border-[#0F1E45]/12 py-5 sm:grid-cols-[14rem_1fr]">
                <dt className="font-semibold text-[#0F1E45]">{s.label}</dt>
                <dd className="leading-relaxed text-[var(--ff-muted)]">{s.body}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-8 max-w-2xl leading-relaxed text-[var(--ff-muted)]">
            Travis won&apos;t give legal, medical or financial advice, and it won&apos;t replace a caseworker. We&apos;ll
            publish how it handles your information before it takes its first call.
          </p>
          <div className="mt-6">
            <SecondaryButton href="/our-work">See what else we&apos;ve built</SecondaryButton>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Help us build it"
        title="Run a program people should be able to find?"
        body="If your organization helps people with housing, food, jobs or child care, tell us. Travis is only as good as the programs it knows."
        primary={{ href: "/get-involved/partner#partner-form", label: "Tell us about your program" }}
        secondary={{ href: "/contact", label: "Ask a question" }}
      />
    </>
  );
}
