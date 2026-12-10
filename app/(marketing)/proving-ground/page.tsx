import type { Metadata } from "next";
import Link from "next/link";
import { EyeOff, FileSignature, Glasses, Play, ClipboardCheck, UserRound } from "lucide-react";
import { CtaBand, Eyebrow, PrimaryButton, SecondaryButton } from "@/components/marketing/blocks";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/proving-ground");

// Proving Ground (formerly "Headset practice"): job simulators for tech and
// the trades. This page covers the virtual data center on Meta Quest 3
// headsets; the course labs and the coming trade simulators are listed on
// /network#proving-ground (lib/data/learning-network.ts). No
// footage exists yet, so the page is drawn in type and icons. Keep every
// claim here to what the simulator actually does.

const ASK_TO_JOIN = "/network/join-the-network#ask-to-join";

const JOBS = [
  "Power up the rack",
  "Cable the network",
  "Helpdesk tickets",
  "Patch the office drops",
  "Hardware swap",
  "Console: guest VLAN",
  "The drive swap",
  "Server out, fix it, rack it",
  "Storage: replace a failed drive",
];

const STEPS = [
  {
    Icon: Glasses,
    title: "The instructor pairs the headsets",
    body: "Headsets are paired to the organization once. After that they're ready for every class.",
  },
  {
    Icon: FileSignature,
    title: "The learner signs the headset agreement",
    body: "Before the first job, each learner reads and signs a plain-language headset agreement.",
  },
  {
    Icon: Play,
    title: "The instructor starts a job",
    body: "The instructor hands a headset to a learner and starts a job from the class page.",
  },
  {
    Icon: UserRound,
    title: "The instructor stays in charge",
    body: "Pause, resume or stop the job at any time, and watch the learner's view of the lab.",
  },
  {
    Icon: ClipboardCheck,
    title: "The instructor confirms the result",
    body: "When the job ends, the result goes back to the instructor: done or not, slips, hints used and time. The instructor confirms it.",
  },
];

const PRIVACY = [
  "Only the virtual lab is watched.",
  "Nothing is recorded.",
  "Only the learner's first name goes to the headset.",
  "Each learner signs a plain-language headset agreement first.",
];

export default function HeadsetPracticePage() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-[#0A1533] ff-dark pb-16 pt-32 sm:pb-20 sm:pt-40">
        <div className="absolute inset-0 bg-starfield opacity-40" aria-hidden />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #F2A93B 1px, transparent 1px), linear-gradient(to bottom, #F2A93B 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        <div className="relative mx-auto grid max-w-6xl gap-12 px-5 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:items-center lg:px-8">
          <div>
            <Eyebrow light>Proving Ground · Job simulators</Eyebrow>
            <h1 className="mt-5 text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl">
              Practice the job <span className="text-[#FFC85C]">before you get the job.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80">
              Proving Ground is our line of job simulators for tech and the trades. First up: a virtual data center on
              Meta Quest 3 headsets, in mixed reality, right in the classroom. Learners rack and cable servers, swap parts
              and fix problems. Their instructor starts each job and confirms the result from the class page. HVAC,
              electrical and auto simulators are next.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <PrimaryButton href={ASK_TO_JOIN}>Bring it to your organization</PrimaryButton>
              <SecondaryButton href="/network#upcoming" light>
                Find a class
              </SecondaryButton>
            </div>
          </div>

          {/* A job card, drawn in type (not a screenshot) */}
          <figure className="rounded-2xl border border-[#33447A] bg-[#0F1E45] ff-dark p-6">
            <figcaption className="font-mono text-xs uppercase tracking-[0.14em] text-[#B8C2DC]">
              What the instructor sees after a job
            </figcaption>
            <dl className="mt-4 divide-y divide-[#1B2D5C]">
              {[
                ["Job", "Hardware swap"],
                ["Done", "Yes or no"],
                ["Slips", "How many"],
                ["Hints used", "How many"],
                ["Time", "Minutes on the job"],
              ].map(([k, v]) => (
                <div key={k} className="flex items-baseline justify-between gap-4 py-3">
                  <dt className="font-semibold text-[#FFC85C]">{k}</dt>
                  <dd className="text-right font-mono text-sm text-[#F5F7FC]">{v}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 rounded-lg border border-[#F2A93B]/40 bg-[#F2A93B]/10 px-3 py-2 text-sm font-semibold text-[#F5F7FC]">
              The instructor confirms the result.
            </p>
          </figure>
        </div>
      </section>

      {/* The jobs */}
      <section aria-labelledby="jobs" className="bg-[#F5F7FC] ff-light py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h2 id="jobs" className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
              The jobs
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-[var(--ff-muted)]">
              Each job is a hands-on IT task in the virtual data center.
            </p>
          </div>
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {JOBS.map((job, i) => (
              <li key={job} className="flex items-baseline gap-4 border-t-2 border-[#0F1E45] pt-4">
                <span className="font-mono text-sm text-[var(--ff-muted)]">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-lg font-semibold text-[#0F1E45]">{job}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* How a session runs */}
      <section aria-labelledby="how" className="bg-white ff-light py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h2 id="how" className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
              How a session runs
            </h2>
            <p className="mt-3 text-lg leading-relaxed text-[var(--ff-muted)]">
              The instructor runs everything from the class page. The learner just puts on the headset and works.
            </p>
          </div>
          <ol className="mt-10 grid gap-8 md:grid-cols-2 lg:grid-cols-5">
            {STEPS.map(({ Icon, title, body }, i) => (
              <li key={title} className="border-t-2 border-[#F2A93B] pt-5">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm text-[var(--ff-muted)]">{String(i + 1).padStart(2, "0")}</span>
                  <Icon className="h-5 w-5 text-[#0F1E45]" aria-hidden />
                </div>
                <h3 className="mt-3 text-lg font-semibold text-[#0F1E45]">{title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[var(--ff-muted)]">{body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Privacy and availability */}
      <section aria-labelledby="privacy" className="bg-[#0A1533] ff-dark py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-6 lg:grid-cols-2 lg:px-8">
          <div>
            <div className="flex items-center gap-3">
              <EyeOff className="h-6 w-6 text-[#FFC85C]" aria-hidden />
              <h2 id="privacy" className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                What&apos;s watched, and what isn&apos;t
              </h2>
            </div>
            <ul className="mt-8 space-y-4">
              {PRIVACY.map((line) => (
                <li key={line} className="border-l-4 border-[#F2A93B] pl-4 text-lg leading-relaxed text-white/85">
                  {line}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Where it&apos;s available</h2>
            <p className="mt-6 text-lg leading-relaxed text-white/80">
              Proving Ground is part of classes in the Learning Network whose organization has headsets switched on.
            </p>
            <p className="mt-4 leading-relaxed text-white/70">
              Run a class at your organization? Ask to join the Learning Network and tell us whether Forever Forward
              leads the class or you lead your own.{" "}
              <Link
                href={ASK_TO_JOIN}
                className="font-semibold text-white underline decoration-[#F2A93B] decoration-2 underline-offset-4"
              >
                Ask to join
              </Link>
            </p>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="For organizations"
        title="Bring Proving Ground to your class."
        body="Ask to join the Learning Network. Forever Forward can lead the class, or you can lead your own."
        primary={{ href: ASK_TO_JOIN, label: "Ask to join" }}
        secondary={{ href: "/network#proving-ground", label: "See every simulator" }}
      />
    </>
  );
}
