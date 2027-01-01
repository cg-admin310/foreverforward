// The public syllabus of a Forever Forward signature course: what it teaches,
// how, how it's measured, what it lines up with and where it leads. No
// sign-in. Only published host-owned signature courses with public_syllabus
// set; everything else is a 404.
//
// Layout: a cover with a photo, a short section menu, what you leave with, a
// simulator to try, one card per chapter, where it leads and a way to join.
// After that come the parts organizations and funders read: how it's measured,
// the standards, the glossary and how to teach it.

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Bell, Check, Download, Mail, Users } from "lucide-react";
import { ffDisplay } from "@/lib/network/fonts";
import { FIRST_NOTICE_OPTIONS, isTeenClass } from "@/lib/data/learning-network";
import { getOpenClasses } from "@/lib/network/open-classes";
import { FirstNoticeForm } from "@/components/network/first-notice-form";
import { SITE_URL } from "@/lib/site";
import {
  aboutHours,
  checkedDate,
  getPublicSyllabus,
  leadsToCareers,
  measurement,
  REVIEWER_PENDING,
  sessionCount,
  stepChip,
  type StageLook,
} from "@/components/network/syllabus/data";
import { FooterPremium } from "@/components/marketing/footer-premium";
import { MotionProvider } from "@/components/marketing/motion-provider";
import { Navbar } from "@/components/marketing/navbar";
import { AskTravis } from "@/components/travis/ask-travis";
import { SampleScene } from "@/components/network/syllabus/sample-scene";
import { CAREER_ROLES, LA_HELP_DESK, TECH_PLUS } from "@/scripts/network-content/career-facts";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const loaded = await getPublicSyllabus(slug);
  if (!loaded) return { title: "Course not found", robots: { index: false } };
  const { course } = loaded.syllabus;
  // Written out in full: the Learning Network's own title suffix would make it too long.
  const long = `${course.title}: a Learning Network course | Forever Forward`;
  const title = long.length <= 70 ? long : `${course.title} | Forever Forward Learning Network`;
  // Tagline, then the summary, cut at a word so search results show it whole.
  const full = [course.tagline, course.summary].filter(Boolean).join(" ").trim() ||
    `What ${course.title} teaches, how it's taught, and how it's measured.`;
  const description = full.length <= 158 ? full : `${full.slice(0, 155).replace(/\s+\S*$/, "")}…`;
  const image = `${SITE_URL}${SHARE_IMAGE[course.slug] ?? "/images/share/network.jpg"}`;
  const url = `/network/courses/${course.slug}`;
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      type: "website",
      url,
      siteName: "Forever Forward Learning Network",
      images: [{ url: image, width: 1200, height: 630, alt: course.title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

const display = "font-[family-name:var(--font-ff-display)]";

/** Link-preview images for the signature courses (scripts/art/share-images.ts). */
const SHARE_IMAGE: Record<string, string> = {
  "tech-ready-youth": "/images/share/course-tech-ready-youth.jpg",
  "father-forward-project": "/images/share/course-father-forward-project.jpg",
};

/** A documentary photo for the cover (illustrations, per the Accountability page). */
const COVER: Record<string, { src: string; alt: string }> = {
  "father-forward-project": {
    src: "/images/community/home-hero.jpg",
    alt: "A father helping his daughter on a laptop at the kitchen table in the evening",
  },
  "tech-ready-youth": {
    src: "/images/programs/try-robotics.jpg",
    alt: "Two teenagers' hands wiring a small wheeled robot on a classroom table",
  },
};

/** What a learner walks out with, for the courses where we can say it plainly. */
const LEAVE_WITH: Record<string, string[]> = {
  "father-forward-project": [
    "A plan for your career, your family and your money",
    "A clear picture of what IT work asks and what it pays",
    "Practice on real job simulators",
    "Someone from your class checking in on you every week",
  ],
};

// CompTIA's logo is for certified people and CompTIA partners only, so the
// course names CompTIA in text, in CompTIA's own "aligned with" wording. If
// Forever Forward joins CompTIA's Academy Partner Program, use the partner logo
// from CompTIA's portal under its guidelines.
const COMPTIA_TRADEMARK =
  "CompTIA and CompTIA Tech+ are trademarks of CompTIA, Inc. Forever Forward is not affiliated with or endorsed by CompTIA.";

function SectionTitle({ id, children, sub }: { id: string; children: React.ReactNode; sub?: React.ReactNode }) {
  return (
    <div className="max-w-3xl">
      <h2 id={id} className={`${display} scroll-mt-24 text-4xl font-extrabold leading-none tracking-tight sm:text-5xl`}>
        {children}
      </h2>
      {sub && <p className="mt-4 text-[17px] leading-relaxed text-[#33405F]">{sub}</p>}
    </div>
  );
}

// Courses are taught as classes, so the way in is the open-class list on the
// network home. Joining a class (at Forever Forward or a partner) runs the age
// check and, for under-18s, the parent-consent email.
const FIND_A_CLASS = "/network#upcoming";

// With no class open yet, the button goes to the short form on this page
// instead of a list with nothing in it.
const TELL_ME = "tell-me";

function StartFree({ look, teenHref, notify = false }: { look: StageLook; teenHref: string | null; notify?: boolean }) {
  const cls = "inline-flex min-h-12 items-center gap-2 rounded-xl px-6 text-lg font-bold hover:opacity-90";
  const style = { background: look.signal, color: look.stage };
  if (notify) {
    return (
      <a href={`#${TELL_ME}`} className={cls} style={style}>
        <Bell className="h-5 w-5" aria-hidden />
        Tell me when it opens
      </a>
    );
  }
  return (
    <Link href={teenHref ?? FIND_A_CLASS} className={cls} style={style}>
      {teenHref ? "See it in LULA" : "Find a class"}
      <ArrowUpRight className="h-5 w-5" aria-hidden />
    </Link>
  );
}

/** "Chapters 2 and 3" from objective keys, instead of raw codes. */
function chapterList(keys: string[], chapterOf: Map<string, number>) {
  const nums = [...new Set(keys.map((k) => chapterOf.get(k)).filter((n): n is number => !!n))].sort((a, b) => a - b);
  if (!nums.length) return "";
  if (nums.length === 1) return `Chapter ${nums[0]}`;
  return `Chapters ${nums.slice(0, -1).join(", ")} and ${nums[nums.length - 1]}`;
}

export default async function SyllabusPage({ params }: Props) {
  const { slug } = await params;
  const loaded = await getPublicSyllabus(slug);
  if (!loaded) notFound();
  const { syllabus: sy, extras } = loaded;
  const { course } = sy;
  const look = extras.look;
  const sessions = sessionCount(sy);
  const led = aboutHours(course.ledMinutes);
  const measures = measurement(sy);
  const careers = leadsToCareers(look);
  const pdfHref = `/api/network/syllabus/${course.slug}`;
  const cover = COVER[course.slug];
  const leaveWith = LEAVE_WITH[course.slug];
  const careerSources = [
    ...new Map(
      [...CAREER_ROLES.flatMap((r) => (r.outlook ? [r.pay, r.outlook] : [r.pay])), LA_HELP_DESK].map(
        (x) => [x.source, x] as const
      )
    ).values(),
  ];
  const facts = [
    sessions > 0 && { big: `${sessions} sessions`, small: led ? `with an instructor, ${led} in all` : "with an instructor" },
    { big: "Proving Ground", small: "job simulators built in" },
    { big: "Free", small: "for every learner" },
  ].filter((x): x is { big: string; small: string } => !!x);
  const forTeens = !careers;
  // Teens and their parents sign up in LULA. This page stays as the full syllabus, for organizations.
  const teenHref = isTeenClass(course.slug) ? `/lula/courses/${course.slug}` : null;
  // An adult course people can ask to hear about, with no class open right now.
  const notify =
    !teenHref &&
    FIRST_NOTICE_OPTIONS.some((o) => o.id === course.slug) &&
    !(await getOpenClasses("adults")).some((c) => c.courseSlug === course.slug);
  const learnerNote = forTeens
    ? "Free for teens 13 to 18, taught in person as a class. Under 18? A parent or guardian says yes before the first class."
    : "Free for everyone in the class. Taught in person by a trained instructor, at a partner organization or by Forever Forward.";

  const chapterOf = new Map<string, number>();
  sy.chapters.forEach((ch, i) => ch.objectives.forEach((o) => chapterOf.set(o.key, i + 1)));
  const comptia = sy.standards.find((fw) => /comptia/i.test(fw.name));
  const comptiaExam = comptia?.name.match(/\(([^)]+)\)/)?.[1];

  const sections = [
    extras.sample ? { id: "sample", label: "Try it now" } : null,
    { id: "chapters", label: "What you'll learn" },
    { id: "leads", label: "Where it leads" },
    measures.length ? { id: "measure", label: "How it's measured" } : null,
    sy.standards.length ? { id: "aligned", label: "Standards" } : null,
    { id: "bring", label: "For organizations" },
  ].filter((x): x is { id: string; label: string } => !!x);

  return (
    <div className={`${ffDisplay.variable} syllabus-page bg-[#F5F7FC] ff-light`}>
      <style>{`
        @media print {
          @page { margin: 16mm; }
          .syllabus-page { background: #fff !important; }
          .syllabus-cover { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .syllabus-page section { break-inside: auto; }
          .syllabus-page h2, .syllabus-page h3 { break-after: avoid; }
          .syllabus-page li, .syllabus-page tr { break-inside: avoid; }
          .syllabus-page details > *:not(summary) { display: block !important; }
          .syllabus-page details::details-content { content-visibility: visible !important; block-size: auto !important; }
        }
      `}</style>

      {/* The main site's menu. It's fixed: 4rem tall on phones, 5rem on wide screens. */}
      <a href="#main" className="skip-link print:hidden">
        Skip to main content
      </a>
      <div className="print:hidden">
        <MotionProvider>
          <Navbar />
        </MotionProvider>
      </div>

      {/* Cover */}
      <header className="syllabus-cover relative overflow-hidden" style={{ background: look.stage, color: look.onStage }}>
        <div className="mx-auto max-w-6xl px-4 pb-12 pt-22 sm:px-6 sm:pb-16 lg:pt-28 print:pt-6">
          <nav className="flex flex-wrap items-center justify-between gap-3 print:hidden" aria-label="Syllabus">
            <Link href="/network" className="text-sm font-semibold hover:underline" style={{ color: look.mutedOnStage }}>
              Forever Forward Learning Network
            </Link>
            <a
              href={pdfHref}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold hover:opacity-90"
              style={{ borderColor: look.mutedOnStage, color: look.onStage }}
            >
              <Download className="h-4 w-4" aria-hidden />
              Download as PDF
            </a>
          </nav>

          <div className="mt-10 grid gap-10 sm:mt-14 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:items-center">
            <div>
              <p className="text-sm font-semibold" style={{ color: look.signal }}>
                A free class, taught in person
              </p>
              <h1 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl lg:text-7xl`}>
                {course.title}
              </h1>
              {course.tagline && (
                <p className="mt-5 max-w-xl text-lg leading-relaxed sm:text-xl" style={{ color: look.onStage }}>
                  {course.tagline}
                </p>
              )}
              {course.audience && (
                <p className="mt-4 max-w-xl text-[15px] leading-relaxed" style={{ color: look.mutedOnStage }}>
                  <span className="font-semibold" style={{ color: look.onStage }}>
                    For:{" "}
                  </span>
                  {course.audience}
                </p>
              )}
              <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4 print:hidden">
                <StartFree look={look} teenHref={teenHref} notify={notify} />
                {course.shared && (
                  <a
                    href="#bring"
                    className="inline-flex min-h-12 items-center text-[15px] font-semibold underline underline-offset-4 hover:opacity-90"
                    style={{ color: look.onStage }}
                  >
                    Teach it at your organization
                  </a>
                )}
              </div>
              <p className="mt-3 max-w-xl text-sm leading-relaxed print:hidden" style={{ color: look.mutedOnStage }}>
                {learnerNote}
              </p>
            </div>

            {cover && (
              <figure className="relative print:hidden">
                <div className="relative aspect-[4/3] overflow-hidden rounded-3xl ring-1 ring-white/15">
                  <Image src={cover.src} alt={cover.alt} fill priority sizes="(min-width: 1024px) 34rem, 100vw" className="object-cover" />
                </div>
                {comptia && (
                  <div className="absolute -bottom-5 left-5 rounded-2xl bg-white ff-light px-4 py-3 leading-tight shadow-[0_12px_32px_rgba(7,15,38,0.35)] sm:left-auto sm:right-6">
                    <p className="text-xs font-semibold text-[#4A5677]">Aligned with the objectives validated by</p>
                    <p className="font-bold text-[#0F1E45]">
                      CompTIA Tech+{comptiaExam ? <span className="font-semibold text-[#4A5677]"> ({comptiaExam})</span> : null}
                    </p>
                  </div>
                )}
              </figure>
            )}
          </div>

          <dl className="mt-14 grid gap-px overflow-hidden rounded-2xl sm:grid-cols-3" style={{ background: `${look.mutedOnStage}55` }}>
            {facts.map((x) => (
              <div key={x.small} className="px-5 py-4" style={{ background: look.stage }}>
                <dt className="sr-only">{x.small}</dt>
                <dd>
                  <span className={`${display} block text-4xl font-extrabold leading-none`}>{x.big}</span>
                  <span className="mt-1.5 block text-sm" style={{ color: look.mutedOnStage }}>
                    {x.small}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </header>

      {/* Section menu */}
      <nav aria-label="On this page" className="sticky top-16 z-30 border-b border-[#D5DBEA] bg-[#F5F7FC]/95 ff-light backdrop-blur lg:top-20 print:hidden">
        <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 [scrollbar-width:none] sm:px-6">
          {sections.map((s) => (
            <li key={s.id} className="shrink-0">
              <a href={`#${s.id}`} className="inline-flex min-h-12 items-center px-3 text-sm font-semibold text-[#33405F] hover:text-[#0F1E45]">
                {s.label}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <main id="main" tabIndex={-1} className="outline-none mx-auto max-w-6xl space-y-24 px-4 py-14 sm:px-6 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-start">
          {course.summary && <p className="max-w-3xl text-xl leading-relaxed text-[#1B2D5C] sm:text-2xl">{course.summary}</p>}
          {leaveWith && (
            <div className="border-l-4 border-[#F2A93B] pl-6">
              <h2 className="text-lg font-bold text-[#0F1E45]">You leave with</h2>
              <ul className="mt-3 space-y-2.5">
                {leaveWith.map((t) => (
                  <li key={t} className="flex gap-2.5 leading-relaxed text-[#1B2D5C]">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-[#8A5300]" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Sample interactive */}
        {extras.sample && (
          <section aria-labelledby="sample" className="print:hidden">
            <SectionTitle
              id="sample"
              sub="Every chapter has job simulators like this one. Guess what will happen, do the job, and see proof it worked. It opens as a diagram; switch to 3D to walk around it."
            >
              Try it right now
            </SectionTitle>
            <div className="mt-8">
              <SampleScene scene={extras.sample.scene} label={extras.sample.label} theme={look.theme} config={extras.sample.config} />
            </div>
            <Link
              href="/proving-ground"
              className="mt-6 flex flex-col gap-3 rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 hover:border-[#0F1E45]/40 sm:flex-row sm:items-center sm:justify-between"
            >
              <span>
                <span className="block font-semibold text-[#0F1E45]">In class, on a headset too</span>
                <span className="mt-1 block text-[15px] leading-relaxed text-[#33405F]">
                  Where the organization has headsets, members also do the job in a virtual data center on Meta Quest 3: rack
                  a server, cable the network, swap a failed drive. The instructor starts each job and confirms the result.
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[#0F1E45]">
                How it works
                <ArrowUpRight className="h-4 w-4" aria-hidden />
              </span>
            </Link>
          </section>
        )}

        {/* Chapters: what you'll be able to do, with the lessons folded away */}
        <section aria-labelledby="chapters">
          <SectionTitle
            id="chapters"
            sub={
              course.tier === "signature"
                ? "Taught as a class, one chapter per session, by an instructor from a partner organization or from Forever Forward. Classes led by Forever Forward add a visit to a real data center."
                : "Taught as a class, one chapter per session, with a trained facilitator."
            }
          >
            What you&apos;ll learn
          </SectionTitle>
          <ol className="mt-10 grid gap-5 md:grid-cols-2">
            {sy.chapters.map((ch, i) => {
              const chips = ch.steps.map(stepChip).filter((x): x is string => !!x);
              const reflections = chips.filter((c) => c === "Reflection").length;
              const missions = chips.filter((c) => c === "Mission").length;
              const lessons = [...new Set(chips.filter((c) => c !== "Reflection" && c !== "Mission"))];
              const extra = [
                reflections ? `${reflections} ${reflections === 1 ? "reflection" : "reflections"}` : null,
                missions ? `${missions === 1 ? "a mission" : `${missions} missions`}` : null,
              ].filter(Boolean);
              return (
                <li key={ch.id} className="flex flex-col rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 sm:p-7">
                  <div className="flex items-start gap-4">
                    <span
                      aria-hidden
                      className={`${display} grid h-12 w-12 shrink-0 place-items-center rounded-2xl text-2xl font-extrabold`}
                      style={{ background: look.stage, color: look.signal }}
                    >
                      {i + 1}
                    </span>
                    <div>
                      <h3 className={`${display} text-3xl font-extrabold leading-none tracking-tight text-[#0F1E45]`}>
                        <span className="sr-only">Chapter {i + 1}: </span>
                        {ch.title}
                      </h3>
                      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-[#4A5677]">
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5" aria-hidden /> Session {i + 1}
                          {ch.ledMinutes ? `, ${ch.ledMinutes} min` : ""}
                        </span>
                      </p>
                    </div>
                  </div>
                  {ch.summary && <p className="mt-4 text-[15px] leading-relaxed text-[#33405F]">{ch.summary}</p>}

                  {ch.objectives.length > 0 && (
                    <details className="group mt-auto pt-5">
                      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4">You&apos;ll be able to</summary>
                      <ul className="mt-2 space-y-2">
                        {ch.objectives.map((o) => (
                          <li key={o.key} className="flex gap-2.5 text-[15px] leading-relaxed text-[#1B2D5C]">
                            <Check className="mt-1 h-4 w-4 shrink-0" style={{ color: look.stage }} aria-hidden />
                            <span>{o.text}</span>
                          </li>
                        ))}
                      </ul>
                    </details>
                  )}

                  {lessons.length > 0 && (
                    <details className="group pt-3">
                      <summary className="cursor-pointer list-none text-sm font-semibold text-[#0F1E45] underline decoration-[#C2CADD] underline-offset-4 hover:decoration-[#0F1E45] [&::-webkit-details-marker]:hidden">
                        <span className="group-open:hidden">See the {lessons.length} lessons and labs</span>
                        <span className="hidden group-open:inline">Hide the lessons</span>
                      </summary>
                      <ul className="mt-3 flex flex-wrap gap-1.5">
                        {lessons.map((c) => (
                          <li key={c} className="rounded-full bg-[#EBEFF8] ff-light px-2.5 py-1 text-xs font-medium text-[#26345F]">
                            {c}
                          </li>
                        ))}
                      </ul>
                      {extra.length > 0 && <p className="mt-2 text-xs text-[#4A5677]">Plus {extra.join(" and ")}.</p>}
                    </details>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        {/* Where this leads */}
        <section aria-labelledby="leads">
          <SectionTitle
            id="leads"
            sub={
              careers
                ? "A common path into IT work. Figures are medians or averages from public sources, not a promise of pay."
                : undefined
            }
          >
            Where it leads
          </SectionTitle>
          {careers ? (
            <>
              <ol className="mt-10 grid gap-4 md:grid-cols-3">
                {CAREER_ROLES.map((r, i) => (
                  <li key={r.key} className="relative flex flex-col rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6">
                    <p className="text-sm font-semibold text-[#4A5677]">Step {i + 1}</p>
                    <h3 className={`${display} mt-1 text-3xl font-extrabold leading-none text-[#0F1E45]`}>{r.rung}</h3>
                    <p className={`${display} mt-5 text-4xl font-extrabold tabular-nums`} style={{ color: look.stage }}>
                      {r.pay.value}
                    </p>
                    <p className="text-sm text-[#4A5677]">{r.pay.label}</p>
                    {r.outlook && (
                      <p className="mt-2 text-sm text-[#4A5677]">
                        {r.outlook.label}: <span className="font-semibold text-[#0F1E45]">{r.outlook.value}</span>
                      </p>
                    )}
                    <p className="mt-4 text-sm leading-relaxed text-[#33405F]">{r.entry}</p>
                    <p className="mt-auto pt-4 text-xs text-[#4A5677]">
                      {r.socTitle} ({r.soc})
                    </p>
                  </li>
                ))}
              </ol>
              <p className="mt-5 text-sm text-[#4A5677]">
                {LA_HELP_DESK.label}: <span className="font-semibold text-[#0F1E45]">{LA_HELP_DESK.value}</span>.
              </p>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[#4A5677]">{TECH_PLUS.next}</p>
              <details className="mt-3 text-sm text-[#4A5677]">
                <summary className="cursor-pointer font-semibold text-[#0F1E45]">Sources</summary>
                <ul className="mt-2 space-y-1.5">
                  {careerSources.map((x) => (
                    <li key={x.source}>
                      {x.publisher}, checked {checkedDate(x.checked)}.{" "}
                      <a href={x.source} target="_blank" rel="noopener noreferrer" className="break-all underline underline-offset-4">
                        {x.source}
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            </>
          ) : (
            <p className="mt-4 max-w-3xl text-[17px] leading-relaxed text-[#33405F]">
              Finishing is a start. Learners leave with a certificate, a plan in their own words, and a next step to take.
            </p>
          )}
          {course.alignment?.credential && (
            <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-[#33405F]">
              <span className="font-semibold text-[#0F1E45]">{course.alignment.credential.name}.</span>{" "}
              {course.alignment.credential.note}
            </p>
          )}
          {extras.nextStepLabel && extras.nextStepUrl && (
            <Link
              href={extras.nextStepUrl}
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-xl px-5 font-semibold hover:opacity-90"
              style={{ background: look.stage, color: look.onStage }}
            >
              {extras.nextStepLabel}
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </section>

        {/* Ready to join, before the parts organizations and funders read */}
        <section id={TELL_ME} aria-label="Join a class" className="flex scroll-mt-24 flex-col gap-5 rounded-3xl p-7 print:hidden sm:flex-row sm:items-center sm:justify-between sm:p-10" style={{ background: look.stage, color: look.onStage }}>
          <div>
            <p className={`${display} text-4xl font-extrabold leading-none tracking-tight`}>{teenHref ? "Ready to join?" : notify ? "Hear when it opens." : "Save your seat."}</p>
            <p className="mt-3 max-w-xl text-[15px] leading-relaxed" style={{ color: look.mutedOnStage }}>
              {learnerNote}
              {careers ? " People with records are welcome, and we don't ask." : ""}
            </p>
          </div>
          {notify ? (
            <div className="w-full sm:max-w-sm">
              <FirstNoticeForm initialInterest={course.slug} compact />
            </div>
          ) : (
            <StartFree look={look} teenHref={teenHref} />
          )}
        </section>

        {/* How we measure it */}
        {measures.length > 0 && (
          <section aria-labelledby="measure">
            <SectionTitle id="measure" sub="Every learner is measured the same way, so organizations can see real skill gain.">
              How it&apos;s measured
            </SectionTitle>
            <dl className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {measures.map((m) => (
                <div key={m.label} className="rounded-2xl border border-[#D5DBEA] bg-white ff-light p-5">
                  <dt className="font-semibold text-[#0F1E45]">{m.label}</dt>
                  <dd className="mt-1.5 text-[15px] leading-relaxed text-[#33405F]">{m.text}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* Standards */}
        {sy.standards.length > 0 && (
          <section aria-labelledby="aligned">
            <SectionTitle
              id="aligned"
              sub="Which lesson maps to which standard is Forever Forward's own judgment. The course is aligned to these frameworks; it is not approved or certified by their publishers."
            >
              Standards it lines up with
            </SectionTitle>
            <div className="mt-10 grid gap-5 lg:grid-cols-3">
              {sy.standards.map((fw) => (
                <article key={fw.id} className="flex flex-col rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6">
                  <h3 className="text-lg font-bold leading-snug text-[#0F1E45]">{fw.name}</h3>
                  <p className="mt-1 text-sm text-[#4A5677]">
                    {[fw.publisher, fw.checked ? `checked ${checkedDate(fw.checked)}` : null].filter(Boolean).join(", ")}
                  </p>
                  <p className={`${display} mt-5 text-4xl font-extrabold leading-none`} style={{ color: look.stage }}>
                    {fw.rows.length}
                  </p>
                  <p className="text-sm text-[#4A5677]">{fw.rows.length === 1 ? "standard introduced" : "standards introduced"}</p>
                  {fw.note && <p className="mt-4 text-sm leading-relaxed text-[#33405F]">{fw.note}</p>}
                  <div className="mt-auto pt-5">
                    {fw.rows.length > 0 && (
                      <details>
                        <summary className="cursor-pointer text-sm font-semibold text-[#0F1E45] underline decoration-[#C2CADD] underline-offset-4 hover:decoration-[#0F1E45]">
                          See the map
                        </summary>
                        <ul className="mt-3 divide-y divide-[#E9EDF6] text-sm">
                          {fw.rows.map((r) => (
                            <li key={r.fullCode} className="grid grid-cols-[3.25rem_1fr] gap-2 py-2.5">
                              <span className="font-semibold tabular-nums text-[#0F1E45]">{r.code}</span>
                              <span className="text-[#33405F]">
                                {r.label}
                                <span className="block text-xs text-[#4A5677]">{chapterList(r.objectives, chapterOf)}</span>
                              </span>
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                    {fw.sourceUrl && (
                      <a
                        href={fw.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-3 inline-block text-sm font-medium text-[#33405F] underline underline-offset-4"
                      >
                        Source
                      </a>
                    )}
                  </div>
                </article>
              ))}
            </div>
            <p className="mt-6 text-sm text-[#4A5677]">
              {extras.reviewer ? (
                <>
                  <span className="font-semibold text-[#0F1E45]">Mapping reviewed by:</span> {extras.reviewer}
                </>
              ) : (
                REVIEWER_PENDING
              )}
            </p>
            {comptia && <p className="mt-2 text-xs text-[#4A5677]">{COMPTIA_TRADEMARK}</p>}
          </section>
        )}

        {/* Glossary */}
        {sy.glossary.length > 0 && (
          <section aria-labelledby="glossary">
            <details className="rounded-3xl border border-[#D5DBEA] bg-white ff-light print:hidden">
              <summary className="flex cursor-pointer items-center justify-between gap-4 px-6 py-5">
                <h2 id="glossary" className={`${display} text-3xl font-extrabold leading-none tracking-tight`}>
                  Glossary
                </h2>
                <span className="text-sm font-semibold text-[#4A5677]">{sy.glossary.length} terms, A to Z</span>
              </summary>
              <dl className="divide-y divide-[#E9EDF6] border-t border-[#D5DBEA]">
                {sy.glossary.map((g) => (
                  <div key={g.term} className="grid gap-1 px-6 py-3 sm:grid-cols-[200px_1fr] sm:gap-6">
                    <dt className="font-semibold">{g.term}</dt>
                    <dd className="text-[15px] leading-relaxed text-[#26345F]">{g.meaning}</dd>
                  </div>
                ))}
              </dl>
            </details>
            {/* Closed <details> don't print, so print gets the open list. */}
            <dl className="mt-6 hidden print:block">
              {sy.glossary.map((g) => (
                <div key={g.term} className="py-1.5">
                  <dt className="inline font-semibold">{g.term}: </dt>
                  <dd className="inline">{g.meaning}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {/* Closing: for organizations */}
        <section aria-labelledby="bring">
          {course.shared ? (
            <div className="rounded-3xl border border-[#D5DBEA] bg-white ff-light p-7 sm:p-10">
              <h2 id="bring" className={`${display} scroll-mt-24 text-4xl font-extrabold leading-none tracking-tight text-[#0F1E45]`}>
                Teach it at your organization
              </h2>
              <ul className="mt-5 space-y-2.5 text-[15px] leading-relaxed text-[#1B2D5C]">
                {[
                  "Join the Learning Network: we train your instructor, or one of ours teaches it at your site.",
                  "We'll send you a quote, and a sponsor can cover it. Your learners never pay.",
                  "A facilitator guide and printable worksheets come with it, and we lend laptops and headsets if you need them.",
                  "Your members sign up on your organization's own page, and you see their progress and outcomes in your reports.",
                ].map((t) => (
                  <li key={t} className="flex gap-2.5">
                    <Check className="mt-1 h-4 w-4 shrink-0" style={{ color: look.stage }} aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
              <div className="mt-7 flex flex-wrap items-center gap-3 print:hidden">
                <Link
                  href="/network/join-the-network"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0F1E45] ff-dark px-5 font-semibold text-[#F5F7FC] hover:bg-[#1B2D5C]"
                >
                  Bring it to your organization
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </Link>
                {extras.ownerContactEmail && (
                  <a
                    href={`mailto:${extras.ownerContactEmail}?subject=${encodeURIComponent(course.title)}`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#C2CADD] px-5 font-semibold text-[#0F1E45] hover:border-[#0F1E45]/50"
                  >
                    <Mail className="h-4 w-4" aria-hidden />
                    Email {extras.ownerName}
                  </a>
                )}
              </div>
              {extras.ownerContactEmail && <p className="mt-4 hidden text-sm print:block">Questions: {extras.ownerContactEmail}</p>}
            </div>
          ) : (
            <div className="rounded-3xl border border-[#D5DBEA] bg-white ff-light p-7 sm:p-10">
              <h2 id="bring" className={`${display} scroll-mt-24 text-4xl font-extrabold leading-none tracking-tight text-[#0F1E45]`}>
                Taught by Forever Forward
              </h2>
              <p className="mt-5 max-w-md text-[15px] leading-relaxed text-[#1B2D5C]">
                We teach {course.title} ourselves first. Partner organizations can bring it in later. Join the Learning
                Network and you&apos;ll hear when it opens to partners.
              </p>
              <div className="mt-7 print:hidden">
                <Link
                  href="/network/join-the-network"
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#0F1E45] ff-dark px-5 font-semibold text-[#F5F7FC] hover:bg-[#1B2D5C]"
                >
                  See what partners get
                  <ArrowUpRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
            </div>
          )}
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D5DBEA] pt-8 text-sm text-[#4A5677]">
          <span>
            {course.title}
            {course.version ? `, version ${course.version}` : ""}. Made by {extras.ownerName}. Photos are illustrations.
          </span>
          <a href={pdfHref} className="font-medium text-[#0F1E45] underline-offset-4 hover:underline print:hidden">
            Download as PDF
          </a>
        </footer>
      </main>
      <div className="print:hidden">
        <FooterPremium />
      </div>
      <AskTravis />
    </div>
  );
}
