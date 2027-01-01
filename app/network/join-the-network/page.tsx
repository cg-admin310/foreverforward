// For organizations: run your own Learning Network. A partner gets its team
// trained to lead Forever Forward's courses (or has our instructors lead
// them), the materials, its own branded member site, Proving Ground, and
// laptops and headsets if it needs them. This is the one public page with the
// whole catalog, as a compact list a partner picks from.
//
// Kept short on purpose: the details a partner wants before asking (terms,
// staff time, safety) are folded into "Good to know", and the form sits at the
// end with what happens next beside it.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUpRight,
  BarChart3,
  ClipboardList,
  FileText,
  GraduationCap,
  Laptop,
  LayoutDashboard,
  Plus,
  Sparkles,
} from "lucide-react";
import { PARTNER_TERMS, REQUEST_COURSES, type LeadPreference } from "@/lib/network/org-requests";
import { CONTACT_INFO } from "@/lib/constants";
import { ffDisplay } from "@/lib/network/fonts";
import { NetworkFooter, NetworkHeader } from "@/components/network/public-chrome";
import { CourseCatalog } from "@/components/network/course-catalog";
import { LabGallery } from "@/components/network/lab-gallery";
import { AddCourseLink } from "@/components/network/add-course-link";
import { CATALOG_COURSES } from "@/lib/data/learning-network";
import { JoinNetworkForm } from "./join-form";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/network/join-the-network");

const display = "font-[family-name:var(--font-ff-display)]";
const eyebrow = "text-[13px] font-bold uppercase tracking-[0.16em]";
const linkClass = "font-semibold text-[#0F1E45] underline underline-offset-4";

const STEPS = [
  { title: "Pick your courses", body: "From the catalog, for the people you serve." },
  { title: "We train your team", body: "A short facilitator course, then a plan for every session." },
  { title: "Open your site", body: "Your own branded member site, with classes and sign-up." },
  { title: "Teach and report", body: "Attendance, skill gain and completions for your funders." },
];

const GETS: { icon: React.ComponentType<{ className?: string }>; title: string; body: string }[] = [
  { icon: GraduationCap, title: "Instructor training", body: "A short course for whoever leads, then they're ready." },
  { icon: ClipboardList, title: "Ready-to-teach sessions", body: "Session plans, talking points and printable worksheets." },
  { icon: LayoutDashboard, title: "Your branded site", body: "Members, classes, a calendar and a wall, in your colors." },
  { icon: Sparkles, title: "Proving Ground", body: "Job simulators in every course: run a data center, fix an outage, build a PC." },
  { icon: Laptop, title: "Gear on loan", body: "Laptops and Meta Quest 3 headsets, when you need them." },
  { icon: BarChart3, title: "Funder reports", body: "Hours, pre- to post-test gain, completions, certificates." },
];

const TWO_WAYS = [
  {
    title: "Your instructor",
    tag: "Lower cost",
    body: "Someone on your team takes our facilitator course and leads every session from a ready-made plan.",
    href: "?lead=own#ask-to-join",
    cta: "Choose this",
  },
  {
    title: "Our instructor",
    tag: "Most hands-on",
    body: "A Forever Forward instructor teaches at your site. Includes a visit to a real data center.",
    href: "?lead=forever_forward#ask-to-join",
    cta: "Choose this",
  },
];

/** What an organization can read before it asks. */
const LOOK_FIRST: { title: string; href: string; pdf?: boolean }[] = [
  { title: "Facilitator guide: Father Forward, chapter 1", href: "/api/network/sample-guide/father-forward-project", pdf: true },
  { title: "Facilitator guide: Tech Ready Youth, chapter 1", href: "/api/network/sample-guide/tech-ready-youth", pdf: true },
  { title: "Sample partner agreement", href: "/network/join-the-network/sample-agreement" },
  { title: "Safety and data, on one page", href: "/network/join-the-network/safety" },
];

/** The questions a church, school or youth group asks first. Folded, so the page stays short. */
const GOOD_TO_KNOW: { title: string; body: React.ReactNode }[] = [
  {
    title: "What does it cost?",
    body: "We send a quote built from the courses you pick, who leads, how many classes and learners, the schedule, and any gear. A sponsor can cover it. Your learners never pay.",
  },
  {
    title: "How much staff time?",
    body: "Your facilitator takes a short online course first, about 50 minutes for Father Forward and Tech Ready Youth. Each new course adds its own short training. Self-paced courses need no training, just their helper notes.",
  },
  {
    title: "How long do the courses run?",
    body: "Father Forward runs as 6 class sessions and Tech Ready Youth as 7, each 60 or 90 minutes. Every course in the catalog lists its own length.",
  },
  {
    title: "Who can join a class?",
    body: "Father Forward is for fathers and other adults. Tech Ready Youth is for ages 13 to 18, and a teen needs a parent or guardian's OK, by email or a signed paper slip; your \"Start here\" checklist has the letter. Courses for younger children are taken with a grown-up beside them.",
  },
  {
    title: "Whose name is on it?",
    body: "Your members sign up on your own branded site, and certificates name your organization as the one that ran the class. The courses keep Forever Forward's name.",
  },
  {
    title: "We're short on screens.",
    body: "Ask for laptops in your request. Learners can also share devices, and the printable worksheets cover the same skills without a screen.",
  },
  {
    title: "What can we report?",
    body: (
      <>
        Hours, skill gain from pre-test to post-test, completions and certificates.{" "}
        <Link href="/for-funders#measure" className={linkClass}>
          See the outcomes report
        </Link>
        . We never collect demographics from anyone under 18, and groups smaller than 5 are hidden.
      </>
    ),
  },
];

const LEADS: LeadPreference[] = ["own", "forever_forward", "not_sure"];

export default async function JoinTheNetworkPage({
  searchParams,
}: {
  searchParams: Promise<{ lead?: string; course?: string }>;
}) {
  const { lead, course } = await searchParams;
  const initialLead = LEADS.find((l) => l === lead);
  const initialCourse = REQUEST_COURSES.find((c) => c.slug === course)?.slug;
  const catalogCount = CATALOG_COURSES.filter((c) => !c.ffOnly).length + 2;

  return (
    <div className={`${ffDisplay.variable} min-h-screen bg-[#F5F7FC] ff-light`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2 focus:font-semibold">
        Skip to content
      </a>
      <NetworkHeader cta={{ href: "#ask-to-join", label: "Ask to join" }} />

      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden bg-[#0F1E45] ff-dark text-white">
          <div aria-hidden className="pointer-events-none absolute -left-40 -top-40 h-[34rem] w-[34rem] rounded-full bg-[radial-gradient(circle,rgba(255,200,92,0.18),transparent_65%)]" />
          <div className="relative mx-auto grid max-w-6xl gap-12 px-5 pb-20 pt-14 sm:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:pb-24 lg:pt-20">
            <div>
              {/* The eyebrow is part of the H1, so the heading carries the search phrase. */}
              <h1>
                <span className={`${eyebrow} block font-sans [font-stretch:100%] text-[#FFC85C]`}>For organizations · Become a Learning Network partner</span>
                <span className={`${display} mt-4 block text-[48px] font-extrabold leading-[0.95] tracking-tight sm:text-[68px]`}>
                  Your own Learning Network.
                </span>
              </h1>
              <p className="mt-6 max-w-md text-lg leading-relaxed text-[#D6DCEC]">
                We train your team to teach our courses and hand you every session, a site with your name on it, and
                Proving Ground. Need gear? We lend it. You run the class, and your learners never pay.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <a href="#ask-to-join" className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#F2A93B] px-6 text-lg font-bold text-[#0F1E45] hover:bg-[#FFC85C]">
                  Ask to join
                </a>
                <a href="#catalog" className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-white/30 px-6 text-lg font-semibold text-white hover:bg-white/10">
                  Browse the catalog
                  <ArrowDown className="h-5 w-5" aria-hidden />
                </a>
              </div>
              <p className="mt-6 text-sm text-[#B8C2DC]">For churches, schools, job centers and community groups in LA and beyond.</p>
            </div>

            <div className="relative">
              <div className="relative aspect-[3/2] overflow-hidden rounded-3xl ring-1 ring-white/10">
                <Image
                  src="/images/network/partner-classroom.jpg"
                  alt="A community center classroom set up for class: rows of laptops facing a screen, Quest headsets ready at the front"
                  fill
                  priority
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover"
                />
              </div>
              {/* What a partner's members see: their own site, our labs. */}
              <div className="absolute -bottom-8 right-3 w-[52%] rounded-2xl bg-white ff-light p-3 text-[#0F1E45] shadow-[0_24px_60px_-12px_rgba(0,0,0,0.55)] sm:right-6">
                <div className="flex items-center gap-2 px-1 pb-2">
                  <span className="h-6 w-6 rounded-md bg-[#2B4C9B]" aria-hidden />
                  <span className="text-xs font-bold">Your Organization</span>
                  <span className="ml-auto rounded-full bg-[#ECEFF7] px-2 py-0.5 text-[10px] font-semibold text-[#4A5677]">Learning Network</span>
                </div>
                <div className="relative aspect-[16/10] overflow-hidden rounded-lg">
                  <Image src="/images/network/labs/network-map.jpg" alt="" fill sizes="280px" className="object-cover" />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="border-b border-[#D5DBEA] bg-white ff-light">
          <ol className="mx-auto grid max-w-6xl gap-px px-5 pb-12 pt-20 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
            {STEPS.map((s, i) => (
              <li key={s.title} className="relative py-4 pr-6">
                <span className={`${display} text-5xl font-extrabold leading-none text-[#7A5F1A]`} aria-hidden>
                  {String(i + 1).padStart(2, "0")}
                </span>
                <p className="mt-3 text-lg font-bold">{s.title}</p>
                <p className="mt-1 text-[15px] leading-relaxed text-[#33405F]">{s.body}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* What you get */}
        <section className="mx-auto max-w-6xl px-5 py-24 sm:px-6">
          <p className={`${eyebrow} text-[#2B4C9B]`}>What you get</p>
          <h2 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl`}>Everything to run it.</h2>
          <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {GETS.map((g) => (
              <li key={g.title} className="rounded-2xl border border-[#D5DBEA] bg-white ff-light p-6">
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#0F1E45] ff-dark text-[#FFC85C]">
                  <g.icon className="h-6 w-6" />
                </span>
                <p className="mt-5 text-lg font-bold">{g.title}</p>
                <p className="mt-1 text-[15px] leading-relaxed text-[#33405F]">{g.body}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* Who teaches + gear */}
        <section className="mx-auto grid max-w-6xl gap-6 px-5 pb-24 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className={`${display} text-4xl font-extrabold leading-[1] tracking-tight sm:text-5xl`}>Who teaches.</h2>
            <div className="mt-8 grid gap-4">
              {TWO_WAYS.map((w) => (
                <div key={w.title} className="rounded-2xl border border-[#D5DBEA] bg-white ff-light p-6">
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-xl font-bold">{w.title}</p>
                    <span className="rounded-full bg-[#FEF4E2] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[#8A5A0F]">{w.tag}</span>
                  </div>
                  <p className="mt-2 text-[15px] leading-relaxed text-[#33405F]">{w.body}</p>
                  <Link href={w.href} className={`${linkClass} mt-4 inline-block text-[15px]`}>
                    {w.cta}
                  </Link>
                </div>
              ))}
              <p className="text-sm text-[#4A5677]">Self-paced courses need no instructor. Your staff get helper notes.</p>
            </div>
          </div>
          <div className="relative overflow-hidden rounded-3xl bg-[#0F1E45] ff-dark text-white">
            <Image src="/images/network/gear-case.jpg" alt="An open equipment case holding Quest headsets and a laptop, ready for class" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#0A1533] via-[#0A1533]/40 to-transparent" />
            <div className="relative flex h-full min-h-[26rem] flex-col justify-end p-7 sm:p-8">
              <h2 className={`${display} text-4xl font-extrabold leading-[1] tracking-tight`}>Short on gear?</h2>
              <p className="mt-3 max-w-sm text-[15px] leading-relaxed text-[#D6DCEC]">
                We can bring laptops, and Meta Quest 3 headsets for the Proving Ground data center. Ask for them in your request.
              </p>
            </div>
          </div>
        </section>

        {/* Catalog */}
        <section id="catalog" className="scroll-mt-6 border-y border-[#D5DBEA] bg-[#ECEFF7] ff-light">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className={`${eyebrow} text-[#2B4C9B]`}>{catalogCount} courses</p>
                <h2 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl`}>The catalog.</h2>
              </div>
              <p className="max-w-md text-[15px] leading-relaxed text-[#33405F]">
                Father Forward and Tech Ready Youth are ready now. The rest are in the works, and partners get each one first.
                Open a course to see what learners walk out with.
              </p>
            </div>
            <div className="mt-8 grid gap-3 sm:grid-cols-2">
              {[
                { href: "/network/courses/father-forward-project", name: "The Father Forward Project", who: "Fathers and other adults · 6 sessions" },
                { href: "/network/courses/tech-ready-youth", name: "Tech Ready Youth", who: "Teens 13 to 18 · 7 sessions" },
              ].map((c) => (
                <div key={c.href} className="flex items-center justify-between gap-4 rounded-2xl bg-[#0F1E45] ff-dark p-5 text-white">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#FFC85C]">Ready now</p>
                    <p className={`${display} mt-1 text-xl font-extrabold`}>{c.name}</p>
                    <p className="text-sm text-[#B8C2DC]">{c.who}</p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-2 text-sm font-semibold">
                    <Link href={c.href} className="underline decoration-[#F2A93B] decoration-2 underline-offset-4">
                      Syllabus
                    </Link>
                    <AddCourseLink slug={c.href.split("/").pop()!} className="inline-flex items-center gap-1 text-[#FFC85C]">
                      <Plus className="h-4 w-4" aria-hidden />
                      Add<span className="sr-only"> {c.name} to my request</span>
                    </AddCourseLink>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-10">
              <CourseCatalog audience="partner" variant="list" />
            </div>
          </div>
        </section>

        {/* Proving Ground */}
        <section className="bg-[#0A1533] ff-dark text-white">
          <div className="mx-auto max-w-6xl px-5 py-24 sm:px-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className={`${eyebrow} text-[#FFC85C]`}>Built into every course</p>
                <h2 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl`}>Proving Ground.</h2>
                <p className="mt-4 max-w-xl text-lg leading-relaxed text-[#D6DCEC]">
                  Your members practice the job with their own hands, and their progress shows up in your reports.
                </p>
              </div>
              <Link href="/proving-ground" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/25 px-5 font-semibold hover:bg-white/10">
                Step inside
                <span className="sr-only"> Proving Ground</span>
                <ArrowUpRight className="h-5 w-5" aria-hidden />
              </Link>
            </div>
            <LabGallery className="mt-12" />
          </div>
        </section>

        {/* Look first + good to know */}
        <section className="mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
          <div>
            <h2 className={`${display} text-4xl font-extrabold leading-[1] tracking-tight sm:text-5xl`}>Look first.</h2>
            <ul className="mt-8 space-y-3">
              {LOOK_FIRST.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    {...(l.pdf ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="flex min-h-14 items-center gap-3 rounded-xl border border-[#D5DBEA] bg-white ff-light px-4 py-3 font-semibold hover:border-[#0F1E45]/40"
                  >
                    <FileText className="h-5 w-5 shrink-0 text-[#2B4C9B]" aria-hidden />
                    <span className="flex-1">{l.title}</span>
                    {l.pdf && <span className="text-xs font-bold text-[#5B6785]">PDF<span className="sr-only">, opens in a new tab</span></span>}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className={`${display} text-4xl font-extrabold leading-[1] tracking-tight sm:text-5xl`}>Good to know.</h2>
            <div className="mt-8 divide-y divide-[#D5DBEA] rounded-2xl border border-[#D5DBEA] bg-white ff-light">
              {GOOD_TO_KNOW.map((t) => (
                <details key={t.title} className="group px-5">
                  <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                    {t.title}
                    <Plus className="h-5 w-5 shrink-0 text-[#5B6785] transition-transform group-open:rotate-45" aria-hidden />
                  </summary>
                  <div className="pb-5 text-[15px] leading-relaxed text-[#33405F]">{t.body}</div>
                </details>
              ))}
              <details id="terms" className="group px-5">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold [&::-webkit-details-marker]:hidden">
                  The partner terms, in plain words
                  <Plus className="h-5 w-5 shrink-0 text-[#5B6785] transition-transform group-open:rotate-45" aria-hidden />
                </summary>
                <dl className="space-y-4 pb-5">
                  {PARTNER_TERMS.map((t) => (
                    <div key={t.title}>
                      <dt className="font-semibold">{t.title}</dt>
                      <dd className="mt-1 text-[15px] leading-relaxed text-[#33405F]">{t.body}</dd>
                    </div>
                  ))}
                  <p className="text-sm text-[#4A5677]">
                    Once you&apos;re approved, we send the full agreement for both organizations to sign.{" "}
                    <Link href="/network/join-the-network/sample-agreement" className={linkClass}>
                      Read the sample
                    </Link>
                    .
                  </p>
                </dl>
              </details>
            </div>
          </div>
        </section>

        {/* Ask to join */}
        <section id="ask-to-join" className="scroll-mt-4 bg-[#0F1E45] ff-dark text-white">
          <div className="mx-auto grid max-w-6xl gap-12 px-5 py-24 sm:px-6 lg:grid-cols-[0.8fr_1.2fr]">
            <div className="lg:sticky lg:top-8 lg:self-start">
              <p className={`${eyebrow} text-[#FFC85C]`}>Free to ask</p>
              <h2 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl`}>Ask to join.</h2>
              <ol className="mt-10 space-y-6">
                {[
                  ["We read it", "Usually within a week. We may email a question or two."],
                  ["You get a quote", "Built from what you ask for. A sponsor can cover it."],
                  ["You open your site", "A \"Start here\" checklist walks you to your first class."],
                ].map(([t, b], i) => (
                  <li key={t} className="flex gap-4">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#F2A93B]/60 font-bold text-[#FFC85C]">
                      {i + 1}
                    </span>
                    <div>
                      <p className="font-bold">{t}</p>
                      <p className="text-[15px] text-[#D6DCEC]">{b}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-10 text-sm leading-relaxed text-[#B8C2DC]">
                Questions? Call{" "}
                <a href={`tel:+1${CONTACT_INFO.phone.replace(/\D/g, "")}`} className="font-semibold text-white underline underline-offset-4">
                  {CONTACT_INFO.phone}
                </a>{" "}
                or email{" "}
                <a href={`mailto:${CONTACT_INFO.email}`} className="break-all font-semibold text-white underline underline-offset-4">
                  {CONTACT_INFO.email}
                </a>
                .
              </p>
            </div>
            <div className="text-[#0F1E45]">
              <JoinNetworkForm key={initialLead ?? "none"} initialLead={initialLead} course={initialCourse} />
            </div>
          </div>
        </section>
      </main>

      <NetworkFooter />
    </div>
  );
}
