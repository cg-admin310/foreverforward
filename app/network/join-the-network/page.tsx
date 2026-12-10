import type { Metadata } from "next";
import Link from "next/link";
import { PARTNER_TERMS, REQUEST_COURSES, type LeadPreference } from "@/lib/network/org-requests";
import { CONTACT_INFO } from "@/lib/constants";
import { NetworkFooter } from "@/components/network/public-chrome";
import { JoinNetworkForm } from "./join-form";
import { CourseCatalog } from "@/components/network/course-catalog";
import { CATALOG_COURSES } from "@/lib/data/learning-network";
import { pageMetadata } from "@/lib/seo/pages";

export const metadata: Metadata = pageMetadata("/network/join-the-network");

const INCLUDED = [
  "Training for whoever leads your classes: a short facilitator course, then session plans for every chapter",
  "The Father Forward Project and Tech Ready Youth, with Proving Ground job simulators, free for your learners",
  "First access to every new course as it opens: money, family and youth, health, and work, plus On Post for security careers, HVAC, auto and EV, and electrical",
  "Self-paced courses to hand your members, with helper notes so your staff can help anyone who gets stuck",
  "Your own branded Learning Network site: courses, a member wall and a calendar",
  "Classes with join codes, attendance and a dashboard that shows who's stuck",
  "A waiting list: people say they're interested in your next class, and you add them when it's set",
  "The choice to list a class in the Learning Network's \"Find a class\", so neighbors can find it",
  "Proving Ground headsets, on request: a virtual data center on Quest headsets that the instructor runs from the class page",
  "Reports for funders: hours, skill gain from pre-test to post-test, completions, certificates",
];

/** The catalog, split by how each course is mainly taught. */
const LED = CATALOG_COURSES.filter((c) => c.format === "led");
const SELF = CATALOG_COURSES.filter((c) => c.format === "self");

const linkClass = "font-semibold text-[#0F1E45] underline underline-offset-4";

/** What an organization can read before it applies. */
const LOOK_FIRST: { title: string; body: string; href: string; pdf?: boolean }[] = [
  {
    title: "Facilitator guide, chapter 1: The Father Forward Project",
    body: "The 60- and 90-minute session plans, talking points, debriefs and care notes your facilitator gets.",
    href: "/api/network/sample-guide/father-forward-project",
    pdf: true,
  },
  {
    title: "Facilitator guide, chapter 1: Tech Ready Youth",
    body: "The same for the teen course, with its lab debriefs and the notes for working with young people.",
    href: "/api/network/sample-guide/tech-ready-youth",
    pdf: true,
  },
  {
    title: "Sample partner agreement",
    body: "What each side provides, how the courses can be used, learner data and how a partnership ends.",
    href: "/network/join-the-network/sample-agreement",
  },
  {
    title: "Safety and data, on one page",
    body: "Background checks, parent consent, private journals, how long data is kept and headset safety. Prints on one sheet.",
    href: "/network/join-the-network/safety",
  },
  {
    title: "Course syllabi",
    body: "Every chapter's objectives, session lengths, the tests and the standards each course lines up with.",
    href: "/network#courses",
  },
];

/** What drives the price, without a price: there are none in public. */
const QUOTE_BUILT =
  "A quote depends on which courses you want, who leads the classes (your trained staff, or a Forever Forward instructor at your site), how many classes and learners you plan for, the schedule, and whether you want headsets for Proving Ground. Tell us those in your request and we build your quote from them. A sponsor can cover it, and your learners never pay.";

/** The two ways an organization can bring a course to its group. Both are quoted privately. */
const TWO_WAYS: { title: string; body: string; link: { label: string; href: string } }[] = [
  {
    title: "We train your instructor",
    body: "Someone on your team takes our short facilitator course, then leads each session from a ready-made plan with worksheets. This is the lower-cost option.",
    link: { label: "Ask to lead your own class", href: "?lead=own#ask-to-join" },
  },
  {
    title: "We send an instructor",
    body: "A Forever Forward instructor teaches the class at your site. More hands-on time, and it includes a visit to a real data center.",
    link: { label: "Ask for a Forever Forward instructor", href: "?lead=forever_forward#ask-to-join" },
  },
];

/** The practical questions a church, school or youth group asks before applying. */
const GOOD_TO_KNOW: { title: string; body: React.ReactNode }[] = [
  {
    title: "Staff time",
    body: "Your facilitator takes a short online course, about 50 minutes, first. After that, each class session follows a ready-made plan. Each new course adds its own short training. Self-paced courses need no training, just their helper notes.",
  },
  {
    title: "How long the courses run",
    body: (
      <>
        The Father Forward Project runs as 6 class sessions. Tech Ready Youth runs as 7. Each session is 60 or 90 minutes,
        following the facilitator guide. Every course in the catalog above lists its own length.
      </>
    ),
  },
  {
    title: "Who can join",
    body: "Father Forward and Tech Ready Youth are for ages 13 and up. Courses in the works for younger children are taken with a parent or caregiver beside them. A teen needs a parent or guardian's OK, by email or on a signed paper slip. Your \"Start here\" checklist has a ready-made parent letter with the slip on it, and you can record a paper OK yourself.",
  },
  {
    title: "Short on screens",
    body: "Learners can share devices. Project the lab, pair people up and hand out the printable worksheets, which cover the same skills without a screen.",
  },
  {
    title: "Whose name is on it",
    body: "The courses keep Forever Forward's name. Your members sign up on your own branded site, and certificates name your organization as the one that ran the class.",
  },
  {
    title: "What you can report",
    body: (
      <>
        Hours, skill gain from pre-test to post-test, completions and certificates.{" "}
        <Link href="/for-funders#measure" className={linkClass}>
          See what the outcomes report contains
        </Link>
        . We never collect demographics from anyone under 18. Adults can choose to answer a few questions, so you can report on
        the people you serve. Groups smaller than 5 are hidden.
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
  return (
    <div className="min-h-screen bg-[#F0F3FA] ff-light">
      <header className="bg-[#0F1E45] ff-dark text-white">
        <div className="mx-auto max-w-5xl px-4 pb-14 pt-6 sm:px-6">
          <Link href="/network" className="text-lg font-bold">
            <span className="text-[var(--ff-accent)]">Forever</span>Forward Learning Network
          </Link>
          <h1 className="mt-12 max-w-3xl text-4xl font-bold leading-[1.08] tracking-tight sm:text-5xl">
            Join the Learning Network. Teach what we teach.
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-white/75">
            Get your staff trained to lead Father Forward and Tech Ready Youth today, and more courses
            as they open: money, family, health and work. Programs your people lead as a class, and short self-paced courses
            you hand to anyone who needs one tonight, with helper notes for your staff. You bring the people and the room. We bring the courses, the
            training and the reports. Your learners never pay.
          </p>
          <div className="mt-7 flex flex-wrap gap-3 text-sm">
            <Link href="/network/courses/father-forward-project" className="rounded-full border border-white/30 px-4 py-2 hover:bg-white/10">
              See The Father Forward Project
            </Link>
            <Link href="/network/courses/tech-ready-youth" className="rounded-full border border-white/30 px-4 py-2 hover:bg-white/10">
              See Tech Ready Youth
            </Link>
            <a href="#catalog" className="rounded-full bg-[var(--ff-accent)] px-4 py-2 font-semibold text-[#0F1E45] hover:opacity-90">
              See the full catalog
            </a>
          </div>
        </div>
      </header>

      <section id="catalog" className="scroll-mt-6 border-b border-[#D5DBEA] bg-white ff-light">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <p className="text-[15px] font-semibold text-[#2B4C9B]">The full catalog</p>
          <h2 className="mt-2 max-w-3xl text-3xl font-bold leading-[1.1] tracking-tight sm:text-4xl">
            One partnership. More to offer every season.
          </h2>
          <p className="mt-4 max-w-3xl text-[17px] leading-relaxed text-[#33405F]">
            Your people don&apos;t only need tech skills. They need the tax appointment booked, the lease read before they
            sign, the credit report fixed, the school meeting planned. As each course opens, your partnership grows with it,
            and you choose which ones fit your people.
          </p>
          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <div className="rounded-2xl bg-[#0F1E45] ff-dark p-6 text-white">
              <p className="text-sm font-semibold text-[#FFC85C]">Get trained to lead</p>
              <p className="mt-1 text-2xl font-bold">
                Programs taught as a class
              </p>
              <p className="mt-2 text-[15px] leading-relaxed text-white/75">
                Like Father Forward: a short facilitator course for your instructor, then a ready-made plan for every
                session. Or we send one of ours.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-white/90">
                Father Forward, Tech Ready Youth, {LED.map((c) => c.name).join(", ")}.
              </p>
            </div>
            <div className="rounded-2xl border border-[#F2A93B]/50 bg-[#FEF4E2] ff-light p-6 text-[#0F1E45]">
              <p className="text-sm font-semibold text-[#8A5A0F]">Hand to your members</p>
              <p className="mt-1 text-2xl font-bold">Self-paced courses</p>
              <p className="mt-2 text-[15px] leading-relaxed text-[#33405F]">
                An hour or less, done alone with their own papers, the night they need it. No class and no instructor.
                Your staff get short helper notes for when someone gets stuck.
              </p>
              <p className="mt-4 text-sm leading-relaxed text-[#1B2D5C]">{SELF.map((c) => c.name).join(", ")}.</p>
            </div>
          </div>
          <div className="mt-12">
            <CourseCatalog audience="partner" />
          </div>
          <p className="mt-8 max-w-3xl text-[15px] leading-relaxed text-[#33405F]">
            Father Forward and Tech Ready Youth are open now. The rest are in the works, and partners get each one first.
            Pick the ones your people need in the request form, and choose whether your staff lead them or a Forever
            Forward instructor does. We build your quote around them. Already a partner? Ask from Manage, then Courses,
            on your organization&apos;s site.
          </p>
        </div>
      </section>

      <main className="mx-auto grid max-w-5xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_420px]">
        <div className="space-y-10">
          <section>
            <h2 className="text-2xl font-bold tracking-tight">For courses taught as a class, two ways to get an instructor.</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {TWO_WAYS.map((w) => (
                <div key={w.title} className="flex flex-col rounded-xl border border-[#D5DBEA] bg-white ff-light p-5">
                  <h3 className="text-lg font-semibold">{w.title}</h3>
                  <p className="mt-2 flex-1 text-[15px] leading-relaxed text-[var(--ff-muted)]">{w.body}</p>
                  <Link href={w.link.href} className={`${linkClass} mt-4 text-[15px]`}>
                    {w.link.label}
                  </Link>
                </div>
              ))}
            </div>
            <p className="mt-4 text-[16px] leading-relaxed text-[#1B2D5C]">
              Either way, we&apos;ll send you a quote, and a sponsor can cover it. Your learners never pay.
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold tracking-tight">Look before you apply</h2>
            <ul className="mt-4 grid gap-3 sm:grid-cols-2">
              {LOOK_FIRST.map((l) => (
                <li key={l.href}>
                  <a
                    href={l.href}
                    {...(l.pdf ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    className="flex h-full min-h-11 flex-col rounded-xl border border-[#D5DBEA] bg-white ff-light p-4 hover:border-[#0F1E45]/40"
                  >
                    <span className="font-semibold text-[#0F1E45]">{l.title}</span>
                    <span className="mt-1 text-[15px] leading-relaxed text-[var(--ff-muted)]">{l.body}</span>
                    {l.pdf && <span className="sr-only"> (PDF, opens in a new tab)</span>}
                  </a>
                </li>
              ))}
            </ul>
            <h3 className="mt-6 text-lg font-semibold">How your quote is built</h3>
            <p className="mt-2 text-[16px] leading-relaxed text-[#1B2D5C]">
              {QUOTE_BUILT}
            </p>
          </section>

          <section>
            <h2 className="text-2xl font-bold tracking-tight">What partners get</h2>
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
            <h2 className="text-2xl font-bold tracking-tight">Good to know before you apply</h2>
            <dl className="mt-4 grid gap-x-8 gap-y-5 sm:grid-cols-2">
              {GOOD_TO_KNOW.map((t) => (
                <div key={t.title}>
                  <dt className="font-semibold">{t.title}</dt>
                  <dd className="mt-1 text-[15px] leading-relaxed text-[var(--ff-muted)]">{t.body}</dd>
                </div>
              ))}
            </dl>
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
              Once you&apos;re approved, we&apos;ll send the full partner agreement for both organizations to sign.{" "}
              <Link href="/network/join-the-network/sample-agreement" className={linkClass}>
                Read the sample agreement
              </Link>
              .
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

        <aside id="ask-to-join" className="scroll-mt-6 lg:sticky lg:top-6 lg:self-start">
          <JoinNetworkForm key={initialLead ?? "none"} initialLead={initialLead} course={initialCourse} />
          <p className="mt-4 text-sm leading-relaxed text-[var(--ff-muted)]">
            Questions? Call{" "}
            <a href={`tel:+1${CONTACT_INFO.phone.replace(/\D/g, "")}`} className={linkClass}>
              {CONTACT_INFO.phone}
            </a>{" "}
            or email{" "}
            <a href={`mailto:${CONTACT_INFO.email}`} className={`${linkClass} break-all`}>
              {CONTACT_INFO.email}
            </a>
            .
          </p>
        </aside>
      </main>

      <NetworkFooter />
    </div>
  );
}
