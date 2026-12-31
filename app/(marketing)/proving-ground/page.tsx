import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, ClipboardCheck, EyeOff, FileSignature, Glasses, Play, UserRound } from "lucide-react";
import { CtaBand, Eyebrow, PrimaryButton, SecondaryButton } from "@/components/marketing/blocks";
import { LabGallery } from "@/components/network/lab-gallery";
import { LoopVideo } from "@/components/site/loop-video";
import { PROVING_GROUND } from "@/lib/data/learning-network";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/proving-ground");

// Proving Ground (formerly "Headset practice"): the job simulators inside every
// Learning Network course, plus the virtual data center on Meta Quest 3
// headsets that an instructor runs in class, with trade simulators being
// built. The lab list comes from lib/data/learning-network.ts (PROVING_GROUND)
// and the stills from LAB_STILLS, so every lab named here is one that exists.
// Keep every claim to what the simulators actually do.


/** Loops recorded from the real labs (public/videos/proving-ground). */
const LAB_CLIPS = [
  { src: "/videos/proving-ground/gaming-pc", name: "Build a gaming PC", subject: "Hardware", alt: "Footage from the gaming PC lab: the case pulls apart into its parts" },
  { src: "/videos/proving-ground/subnet-it", name: "Run the LAN party", subject: "Networks", alt: "Footage from the LAN lab: rigs, a switch and a guest network, color-coded by network" },
  { src: "/videos/proving-ground/go-live", name: "Stream the tournament", subject: "Streaming", alt: "Footage from the streaming lab: packets flow from the stream desk to viewers" },
  { src: "/videos/proving-ground/orbit", name: "Connect from space", subject: "Satellites", alt: "Footage from the satellite lab: satellites circle Earth in low and high orbit" },
];
const HEAR_FIRST = "/network#join";

/** Jobs in the headset data center. */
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
    title: "Pair the headsets",
    body: "Headsets are paired to the organization once. After that they're ready for every class.",
  },
  {
    Icon: FileSignature,
    title: "Sign the agreement",
    body: "Before the first job, each learner reads and signs a plain-language headset agreement.",
  },
  {
    Icon: Play,
    title: "Start a job",
    body: "The instructor hands a learner a headset and starts a job from the class page.",
  },
  {
    Icon: UserRound,
    title: "Stay in charge",
    body: "The instructor can pause, resume or stop the job at any time, and watch the learner's view of the lab.",
  },
  {
    Icon: ClipboardCheck,
    title: "Confirm the result",
    body: "When the job ends, the instructor sees whether it got done, the slips, the hints used and the time, and confirms it.",
  },
];

const PRIVACY = [
  "Only the virtual lab is watched.",
  "Nothing is recorded.",
  "Only the learner's first name goes to the headset.",
  "Each learner signs a plain-language headset agreement first.",
];

export default function ProvingGroundPage() {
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
        <div className="relative mx-auto grid max-w-6xl gap-12 px-5 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:px-8">
          <div>
            <p className="font-semibold text-[#FFC85C]">Proving Ground: job simulators for tech and the trades</p>
            <h1 className="mt-3 text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl">
              Practice the job <span className="text-[#FFC85C]">before you get the job.</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-white/80">
              Keep a data center running through a power cut. Bring a dead office network back online. Guess what will
              happen, do the work, and see proof it worked. Mistakes are safe here.
            </p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <PrimaryButton href={HEAR_FIRST}>Join the network</PrimaryButton>
              <SecondaryButton href="/experiences/proving-ground" light>
                Bring it to your site
              </SecondaryButton>
            </div>
          </div>

          {/* Hero: a loop recorded from the real data center lab. */}
          <figure className="relative">
            <div className="overflow-hidden rounded-2xl bg-[#0F1E45] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.6)] ring-1 ring-white/15">
              <div className="flex items-center gap-1.5 border-b border-white/10 px-3 py-2">
                <span className="h-2 w-2 rounded-full bg-white/25" />
                <span className="h-2 w-2 rounded-full bg-white/25" />
                <span className="h-2 w-2 rounded-full bg-[#F2A93B]" />
                <span className="ml-2 truncate text-[11px] font-semibold text-[#B8C2DC]">Proving Ground · Data center</span>
              </div>
              <LoopVideo
                src="/videos/proving-ground/data-center"
                poster="/videos/proving-ground/data-center.jpg"
                label="Footage from the data center lab: the camera circles the racks, cooling and backup power as a power cut hits"
                className="aspect-[16/10]"
              />
            </div>
            <figcaption className="mt-3 text-sm text-[#9AA6C4]">Recorded in the data center lab, the way a learner sees it.</figcaption>
          </figure>
        </div>
      </section>

      {/* Clips: recorded from the real labs. */}
      <section aria-labelledby="clips" className="bg-[#0A1533] ff-dark pb-4 pt-12 sm:pt-16">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <h2 id="clips" className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
            Inside the labs
          </h2>
          <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {LAB_CLIPS.map((clip) => (
              <li key={clip.src} className="overflow-hidden rounded-2xl ring-1 ring-white/10">
                <LoopVideo src={clip.src} poster={`${clip.src}.jpg`} label={clip.alt} className="aspect-[4/3]" />
                <div className="bg-white/[0.04] px-4 py-3">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#FFC85C]">{clip.subject}</p>
                  <p className="font-semibold text-white">{clip.name}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* The labs */}
      <section aria-labelledby="labs" className="relative overflow-hidden bg-[#0F1E45] ff-dark py-16 sm:py-24">
        <div className="relative mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <Eyebrow light>Inside every course</Eyebrow>
            <h2 id="labs" className="mt-4 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              Hands-on tech labs
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-white/75">
              Each lab is a shift on a real job, built into a Learning Network course. These are real screens, not drawings
              of them.
            </p>
          </div>
          <LabGallery className="mt-10" />
          <ul className="mt-12 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {PROVING_GROUND.live.map((lab) => (
              <li key={lab.name} className="border-t border-white/15 pt-4">
                <p className="flex items-center gap-2 text-lg font-semibold text-white">
                  {lab.name}
                  {"isNew" in lab && lab.isNew && (
                    <span className="rounded-full bg-[#F2A93B] px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[#0F1E45]">
                      New
                    </span>
                  )}
                </p>
                <p className="mt-1 text-[15px] leading-relaxed text-white/70">{lab.detail}</p>
              </li>
            ))}
          </ul>
          <p className="mt-8 text-[15px] text-white/70">
            The gaming PC, LAN and stream labs come with{" "}
            <Link href="/lula/courses/press-start" className="font-semibold text-white underline decoration-[#F2A93B] decoration-2 underline-offset-4">
              Press Start, our new esports course for teens
            </Link>
            .
          </p>
        </div>
      </section>

      {/* The headset data center */}
      <section aria-labelledby="headset" className="bg-[#F5F7FC] ff-light py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:items-start lg:px-8">
          <div>
            <Eyebrow>In class, on a headset</Eyebrow>
            <h2 id="headset" className="mt-4 text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
              Step into the data center
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-[var(--ff-muted)]">
              In class, learners put on a Meta Quest 3 and the data center appears in the room, in mixed reality. They rack
              and cable servers, swap parts and fix what breaks, one job at a time.
            </p>
            <ol className="mt-10 grid gap-4 sm:grid-cols-2">
              {JOBS.map((job, i) => (
                <li key={job} className="flex items-baseline gap-4 border-t-2 border-[#0F1E45] pt-4">
                  <span className="font-mono text-sm text-[var(--ff-muted)]">{String(i + 1).padStart(2, "0")}</span>
                  <span className="text-lg font-semibold text-[#0F1E45]">{job}</span>
                </li>
              ))}
            </ol>
          </div>

          {/* A job card, drawn in type (not a screenshot) */}
          <figure className="rounded-2xl border border-[#33447A] bg-[#0F1E45] ff-dark p-6 lg:mt-16">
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

      {/* The trades, on the way */}
      <section aria-labelledby="visit" className="bg-[#0F1E45] ff-dark py-16 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 sm:px-6 lg:grid-cols-2 lg:items-center lg:px-8">
          <div>
            <h2 id="visit" className="text-3xl font-extrabold tracking-tight text-white sm:text-5xl">We&apos;ll set it up at your place.</h2>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#B8C2DC]">
              Run a training, workforce or reentry program? We bring the headsets, set up the room, teach the lesson and
              handle the tech support. You bring the people.
            </p>
            <div className="mt-7">
              <PrimaryButton href="/experiences/proving-ground">See how a visit works</PrimaryButton>
            </div>
          </div>
          <dl className="divide-y divide-[#33447A] border-y border-[#33447A]">
            {[
              ["How long", "4 hours"],
              ["Group size", "Up to 10 people"],
              ["What you need", "A room with space to move, and power"],
            ].map(([k, v]) => (
              <div key={k} className="grid gap-1 py-5 sm:grid-cols-[10rem_1fr]">
                <dt className="text-[#B8C2DC]">{k}</dt>
                <dd className="text-xl font-bold text-white">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section aria-labelledby="trades" className="border-t border-[#D5DBEA] bg-[#F5F7FC] ff-light py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-3xl">
              <Eyebrow>Being built</Eyebrow>
              <h2 id="trades" className="mt-4 text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">
                The trades are next
              </h2>
              <p className="mt-3 text-lg leading-relaxed text-[var(--ff-muted)]">
                Simulators for the trade courses, so you can work a service call before you ever climb onto a roof.
              </p>
            </div>
            <Link
              href="/network/courses#careers"
              className="inline-flex min-h-11 items-center gap-1.5 font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4"
            >
              See the career tracks
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </Link>
          </div>
          <ul className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PROVING_GROUND.coming.map((sim) => (
              <li key={sim.name} className="overflow-hidden rounded-2xl border border-[#D5DBEA] bg-white ff-light">
                <LoopVideo src={sim.clip} poster={`${sim.clip}.jpg`} label={`Illustrative footage: ${sim.name}`} className="aspect-video" />
                <div className="p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#8A5A0F]">Coming</p>
                  <p className="mt-1 text-lg font-semibold text-[#0F1E45]">{sim.name}</p>
                  <p className="mt-1 text-[15px] leading-relaxed text-[var(--ff-muted)]">{sim.detail}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-[var(--ff-muted)]">
            Footage shows the real work each simulator is being built around. The simulators themselves are on the way.
          </p>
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
            <h2 className="text-3xl font-semibold tracking-tight text-white sm:text-4xl">Where to find it</h2>
            <p className="mt-6 text-lg leading-relaxed text-white/80">
              The labs come with every{" "}
              <Link
                href="/network/courses"
                className="font-semibold text-white underline decoration-[#F2A93B] decoration-2 underline-offset-4"
              >
                Learning Network course
              </Link>
              . The headset data center runs in classes at organizations that have headsets switched on, their own or ones
              we lend.
            </p>
          </div>
        </div>
      </section>

      <CtaBand
        eyebrow="Step inside"
        title="Be first in the room."
        body="Join the Learning Network and hear first when the next class opens. Free for everyone in the class."
        primary={{ href: HEAR_FIRST, label: "Join the network" }}
        secondary={{ href: "/experiences/proving-ground", label: "Bring it to your site" }}
      />
    </>
  );
}
