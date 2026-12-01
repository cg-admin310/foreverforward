// The public syllabus of a Forever Forward signature course: what it teaches,
// how, how it's measured, what it lines up with and where it leads. No
// sign-in. Only published host-owned signature courses with public_syllabus
// set; everything else is a 404.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowUpRight, Download, Mail } from "lucide-react";
import { ffDisplay } from "@/lib/network/fonts";
import { orgPath } from "@/lib/network/constants";
import {
  aboutHours,
  checkedDate,
  getPublicSyllabus,
  leadsToCareers,
  measurement,
  sessionCount,
  stepChip,
  type StageLook,
} from "@/components/network/syllabus/data";
import { SampleScene } from "@/components/network/syllabus/sample-scene";
import { CAREER_ROLES, LA_HELP_DESK, TECH_PLUS } from "@/scripts/network-content/career-facts";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const loaded = await getPublicSyllabus(slug);
  if (!loaded) return { title: "Course not found", robots: { index: false } };
  const { course } = loaded.syllabus;
  const title = `${course.title} syllabus`;
  const description =
    course.tagline || course.summary || `What ${course.title} teaches, how it's taught, and how it's measured.`;
  return {
    title,
    description,
    alternates: { canonical: `/network/courses/${course.slug}` },
    openGraph: {
      title,
      description,
      type: "website",
      url: `/network/courses/${course.slug}`,
      siteName: "Forever Forward Learning Network",
    },
  };
}

const display = "font-[family-name:var(--font-ff-display)]";

function SectionTitle({ id, children }: { id: string; children: React.ReactNode }) {
  return (
    <h2 id={id} className={`${display} text-4xl font-extrabold leading-none tracking-tight sm:text-5xl`}>
      {children}
    </h2>
  );
}

// Learners start on Forever Forward's own member site (the host org). Its
// join page runs the age check and, for under-18s, the parent-consent email.
const LEARNER_JOIN = orgPath("forever-forward", "join");

/** The learner's way in: a "Start free" button and one plain line under it. */
function StartFree({ look, note }: { look: StageLook; note: string }) {
  return (
    <div>
      <Link
        href={LEARNER_JOIN}
        className="inline-flex min-h-12 items-center gap-2 rounded-lg px-6 text-lg font-bold hover:opacity-90"
        style={{ background: look.signal, color: look.stage }}
      >
        Start free
        <ArrowUpRight className="h-5 w-5" aria-hidden />
      </Link>
      <p className="mt-3 max-w-xl text-[15px] leading-relaxed" style={{ color: look.mutedOnStage }}>
        {note}
      </p>
    </div>
  );
}

export default async function SyllabusPage({ params }: Props) {
  const { slug } = await params;
  const loaded = await getPublicSyllabus(slug);
  if (!loaded) notFound();
  const { syllabus: sy, extras } = loaded;
  const { course } = sy;
  const look = extras.look;
  const sessions = sessionCount(sy);
  const selfPaced = aboutHours(course.selfPacedMinutes);
  const led = aboutHours(course.ledMinutes);
  const measures = measurement(sy);
  const careers = leadsToCareers(look);
  const pdfHref = `/api/network/syllabus/${course.slug}`;
  const careerSources = [
    ...new Map(
      [...CAREER_ROLES.flatMap((r) => (r.outlook ? [r.pay, r.outlook] : [r.pay])), LA_HELP_DESK].map(
        (x) => [x.source, x] as const
      )
    ).values(),
  ];
  const facts = [
    selfPaced && { big: selfPaced.charAt(0).toUpperCase() + selfPaced.slice(1), small: "at your own pace" },
    sessions > 0 && { big: `${sessions} sessions`, small: led ? `if led, ${led} in all` : "if led by a facilitator" },
    { big: "Free", small: "for every partner organization" },
  ].filter((x): x is { big: string; small: string } => !!x);
  // Tech Ready Youth (orbit) is for teens; Father Forward (ember) is for dads
  // and is also read by funders, so it keeps the objective codes.
  const forTeens = !leadsToCareers(look);
  const learnerNote = forTeens
    ? "Ages 13 to 18. Under 18? A parent or guardian says yes by email before you start."
    : selfPaced
      ? `Free. ${selfPaced.charAt(0).toUpperCase() + selfPaced.slice(1)} at your own pace.`
      : "Free, at your own pace.";

  return (
    <div className={`${ffDisplay.variable} syllabus-page`}>
      <style>{`
        @media print {
          @page { margin: 16mm; }
          .syllabus-page { background: #fff !important; }
          .syllabus-cover { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          .syllabus-page section { break-inside: auto; }
          .syllabus-page h2, .syllabus-page h3 { break-after: avoid; }
          .syllabus-page li, .syllabus-page tr { break-inside: avoid; }
        }
      `}</style>

      {/* Cover */}
      <header className="syllabus-cover" style={{ background: look.stage, color: look.onStage }}>
        <div className="mx-auto max-w-5xl px-4 pb-14 pt-6 sm:px-6 sm:pb-20">
          <nav className="flex flex-wrap items-center justify-between gap-3 print:hidden" aria-label="Syllabus">
            <Link href="/network" className="text-sm font-semibold" style={{ color: look.mutedOnStage }}>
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
          <p className="mt-12 text-sm font-semibold sm:mt-16" style={{ color: look.signal }}>
            Syllabus
          </p>
          <h1 className={`${display} mt-2 text-6xl font-extrabold leading-[0.9] tracking-tight sm:text-8xl`}>
            {course.title}
          </h1>
          {course.tagline && (
            <p className="mt-5 max-w-2xl text-lg leading-relaxed sm:text-xl" style={{ color: look.onStage }}>
              {course.tagline}
            </p>
          )}
          <div className="mt-6 h-[3px] w-20" style={{ background: look.signal }} aria-hidden />
          {course.audience && (
            <p className="mt-6 max-w-2xl text-[15px] leading-relaxed" style={{ color: look.mutedOnStage }}>
              <span className="font-semibold" style={{ color: look.onStage }}>
                For:{" "}
              </span>
              {course.audience}
            </p>
          )}
          <div className="mt-8 flex flex-wrap items-start gap-x-6 gap-y-4 print:hidden">
            <StartFree look={look} note={learnerNote} />
            <a
              href="#bring"
              className="inline-flex min-h-12 items-center text-[15px] font-semibold underline underline-offset-4 hover:opacity-90"
              style={{ color: look.onStage }}
            >
              Run it with your group
            </a>
          </div>
          <dl className="mt-10 grid gap-6 border-t pt-6 sm:grid-cols-3" style={{ borderColor: look.mutedOnStage }}>
            {facts.map((x) => (
              <div key={x.small}>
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

      <main className="mx-auto max-w-5xl space-y-20 px-4 py-14 sm:px-6 sm:py-20">
        {course.summary && <p className="max-w-3xl text-lg leading-relaxed text-[#1B2D5C]">{course.summary}</p>}

        {/* Objectives */}
        <section aria-labelledby="objectives">
          <SectionTitle id="objectives">What you&apos;ll be able to do</SectionTitle>
          <div className="mt-8 grid gap-8 md:grid-cols-2">
            {sy.chapters.map((ch, i) => (
              <div key={ch.id}>
                <h3 className="text-lg font-semibold">
                  <span className="text-[var(--ff-subtle)]">Chapter {i + 1}.</span> {ch.title}
                </h3>
                {ch.objectives.length ? (
                  <ol className="mt-3 list-decimal space-y-2 pl-5 text-[15px] leading-relaxed text-[#1B2D5C] marker:text-[var(--ff-subtle)]">
                    {ch.objectives.map((o) => (
                      <li key={o.key}>
                        {o.text}
                        {/* Codes like "future.1" read as jargon to teens; funders reading Father Forward use them. */}
                        {!forTeens && (
                          <>
                            {" "}
                            <span className="whitespace-nowrap font-mono text-xs text-[var(--ff-subtle)]">{o.key}</span>
                          </>
                        )}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <p className="mt-2 text-sm text-[var(--ff-subtle)]">Objectives for this chapter are being written.</p>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* How it's taught */}
        <section aria-labelledby="taught">
          <SectionTitle id="taught">How it&apos;s taught</SectionTitle>
          <p className="mt-4 max-w-3xl text-[17px] leading-relaxed text-[#26345F]">
            Learners take each chapter on their own, at their own pace, or as a class with a facilitator. The steps are the
            same either way.
          </p>
          <ol className="mt-8 grid gap-4 md:grid-cols-2">
            {sy.chapters.map((ch, i) => {
              const chips = ch.steps.map(stepChip).filter((x): x is string => !!x);
              return (
                <li key={ch.id} className="flex flex-col rounded-xl border border-[#D5DBEA] bg-white ff-light p-5">
                  <p className="text-sm font-semibold text-[var(--ff-subtle)]">Chapter {i + 1}</p>
                  <h3 className={`${display} mt-1 text-3xl font-extrabold leading-none`}>{ch.title}</h3>
                  {ch.summary && <p className="mt-3 text-[15px] leading-relaxed text-[#26345F]">{ch.summary}</p>}
                  <p className="mt-3 text-sm text-[var(--ff-muted)]">
                    {[
                      ch.contactMinutes ? `${ch.contactMinutes} min self-paced` : null,
                      ch.ledMinutes ? `${ch.ledMinutes} min led` : null,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Time to be set"}
                  </p>
                  {chips.length > 0 && (
                    <ul className="mt-4 flex flex-wrap gap-1.5" aria-label="Steps">
                      {chips.map((c, n) => (
                        <li key={n} className="rounded-full bg-[#EBEFF8] ff-light px-2.5 py-1 text-xs font-medium text-[#26345F]">
                          {c}
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ol>
        </section>

        {/* How we measure it */}
        <section aria-labelledby="measure">
          <SectionTitle id="measure">How we measure it</SectionTitle>
          {measures.length ? (
            <dl className="mt-8 divide-y divide-[#D5DBEA] border-y border-[#D5DBEA]">
              {measures.map((m) => (
                <div key={m.label} className="grid gap-1 py-4 sm:grid-cols-[180px_1fr] sm:gap-6">
                  <dt className="font-semibold">{m.label}</dt>
                  <dd className="text-[15px] leading-relaxed text-[#26345F]">{m.text}</dd>
                </div>
              ))}
            </dl>
          ) : (
            <p className="mt-4 text-[var(--ff-muted)]">This course has no tests yet.</p>
          )}
        </section>

        {/* Standards */}
        <section aria-labelledby="aligned">
          <SectionTitle id="aligned">Aligned to</SectionTitle>
          <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-[#26345F]">
            Which objective maps to which code is Forever Forward&apos;s own judgment. The course is aligned to these
            frameworks; it is not approved or certified by their publishers.
          </p>
          {sy.standards.length === 0 && <p className="mt-4 text-[var(--ff-muted)]">No standards are mapped yet.</p>}
          <div className="mt-8 space-y-10">
            {sy.standards.map((fw) => (
              <div key={fw.id}>
                <h3 className="text-lg font-semibold">{fw.name}</h3>
                <p className="mt-1 text-sm text-[var(--ff-muted)]">
                  {[fw.publisher, fw.checked ? `checked ${checkedDate(fw.checked)}` : null].filter(Boolean).join(", ")}
                  {fw.sourceUrl && (
                    <>
                      {". "}
                      <a
                        href={fw.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-[#0F1E45] underline underline-offset-4"
                      >
                        Source
                      </a>
                    </>
                  )}
                </p>
                {fw.note && <p className="mt-1 text-sm text-[var(--ff-muted)]">{fw.note}</p>}
                {fw.rows.length ? (
                  <div className="mt-4 overflow-x-auto rounded-xl border border-[#D5DBEA] bg-white ff-light">
                    <table className="w-full min-w-[520px] text-left text-[15px]">
                      <thead>
                        <tr className="border-b border-[#D5DBEA] text-sm text-[var(--ff-subtle)]">
                          <th scope="col" className="px-4 py-3 font-medium">Code</th>
                          <th scope="col" className="px-4 py-3 font-medium">What it covers</th>
                          <th scope="col" className="px-4 py-3 font-medium">Objectives</th>
                        </tr>
                      </thead>
                      <tbody>
                        {fw.rows.map((r) => (
                          <tr key={r.fullCode} className="border-b border-[#E9EDF6] align-top last:border-0">
                            <td className="whitespace-nowrap px-4 py-3 font-mono text-sm">{r.code}</td>
                            <td className="px-4 py-3">{r.label}</td>
                            <td className="px-4 py-3 font-mono text-xs leading-relaxed text-[var(--ff-muted)]">
                              {r.objectives.join(", ")}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-[var(--ff-subtle)]">No objectives mapped to this framework yet.</p>
                )}
              </div>
            ))}
          </div>
          <p className="mt-8 text-[15px]">
            <span className="font-semibold">Mapping reviewed by:</span> {extras.reviewer}
          </p>
        </section>

        {/* Where this leads */}
        <section aria-labelledby="leads">
          <SectionTitle id="leads">Where this leads</SectionTitle>
          {careers ? (
            <>
              <p className="mt-4 max-w-3xl text-[15px] leading-relaxed text-[#26345F]">
                A common path into IT work. Figures are medians or averages from public sources, not a promise of pay.
              </p>
              <ol className="mt-8 grid gap-4 md:grid-cols-3">
                {CAREER_ROLES.map((r, i) => (
                  <li key={r.key} className="flex flex-col rounded-xl border border-[#D5DBEA] bg-white ff-light p-5">
                    <p className="text-sm font-semibold text-[var(--ff-subtle)]">Rung {i + 1}</p>
                    <h3 className={`${display} mt-1 text-3xl font-extrabold leading-none`}>{r.rung}</h3>
                    <p className="mt-2 text-xs text-[var(--ff-subtle)]">
                      {r.socTitle} ({r.soc})
                    </p>
                    <p className={`${display} mt-4 text-3xl font-extrabold tabular-nums`}>{r.pay.value}</p>
                    <p className="text-sm text-[var(--ff-muted)]">{r.pay.label}</p>
                    {r.outlook && (
                      <p className="mt-2 text-sm text-[var(--ff-muted)]">
                        {r.outlook.label}: <span className="font-semibold text-[#0F1E45]">{r.outlook.value}</span>
                      </p>
                    )}
                    <p className="mt-3 text-sm leading-relaxed text-[#26345F]">{r.entry}</p>
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-sm text-[var(--ff-muted)]">
                {LA_HELP_DESK.label}: <span className="font-semibold text-[#0F1E45]">{LA_HELP_DESK.value}</span>.
              </p>
              <p className="mt-4 max-w-3xl text-sm leading-relaxed text-[var(--ff-muted)]">{TECH_PLUS.next}</p>
              <details className="mt-4 text-sm text-[var(--ff-muted)]">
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
            <p className="mt-4 max-w-3xl text-[17px] leading-relaxed text-[#26345F]">
              Finishing is a start. Learners leave with a certificate, a plan in their own words, and a next step to take.
            </p>
          )}
          {course.alignment?.credential && (
            <p className="mt-6 max-w-3xl text-[15px] leading-relaxed text-[#26345F]">
              <span className="font-semibold text-[#0F1E45]">{course.alignment.credential.name}.</span>{" "}
              {course.alignment.credential.note}
            </p>
          )}
          {extras.nextStepLabel && extras.nextStepUrl && (
            <Link
              href={extras.nextStepUrl}
              className="mt-6 inline-flex min-h-11 items-center gap-2 rounded-lg px-5 font-semibold hover:opacity-90"
              style={{ background: look.stage, color: look.onStage }}
            >
              {extras.nextStepLabel}
              <ArrowUpRight className="h-4 w-4" aria-hidden />
            </Link>
          )}
        </section>

        {/* Glossary */}
        {sy.glossary.length > 0 && (
          <section aria-labelledby="glossary">
            <SectionTitle id="glossary">Glossary</SectionTitle>
            <details className="mt-6 rounded-xl border border-[#D5DBEA] bg-white ff-light print:hidden">
              <summary className="cursor-pointer px-5 py-4 font-semibold">
                {sy.glossary.length} terms, A to Z
              </summary>
              <dl className="divide-y divide-[#E9EDF6] border-t border-[#D5DBEA]">
                {sy.glossary.map((g) => (
                  <div key={g.term} className="grid gap-1 px-5 py-3 sm:grid-cols-[200px_1fr] sm:gap-6">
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

        {/* Bring it to your organization */}
        <section aria-labelledby="bring" className="rounded-2xl border border-[#D5DBEA] bg-white ff-light p-6 sm:p-10">
          <SectionTitle id="bring">Bring it to your organization</SectionTitle>
          <ul className="mt-6 max-w-3xl list-disc space-y-2 pl-5 text-[17px] leading-relaxed text-[#1B2D5C]">
            <li>Free for every partner organization on the Forever Forward Learning Network.</li>
            <li>A facilitator guide and printable worksheets come with it.</li>
            <li>
              Your members sign up on your organization&apos;s own page. You see their progress and outcomes in your
              reports.
            </li>
          </ul>
          <div className="mt-8 flex flex-wrap items-center gap-3 print:hidden">
            <Link
              href="/network/join-the-network"
              className="inline-flex min-h-11 items-center rounded-lg border border-[#0F1E45] bg-white ff-light px-5 font-semibold text-[#0F1E45] hover:bg-[#EBEFF8]"
            >
              Run it with your group
            </Link>
            {extras.ownerContactEmail && (
              <a
                href={`mailto:${extras.ownerContactEmail}?subject=${encodeURIComponent(course.title)}`}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-[#C2CADD] bg-white ff-light px-5 font-semibold hover:border-[#0F1E45]/50"
              >
                <Mail className="h-4 w-4" aria-hidden />
                Email {extras.ownerName}
              </a>
            )}
          </div>
          {extras.ownerContactEmail && (
            <p className="mt-4 hidden text-sm print:block">Questions: {extras.ownerContactEmail}</p>
          )}
        </section>

        {/* Sample interactive */}
        {extras.sample && (
          <section aria-labelledby="sample" className="print:hidden">
            <SectionTitle id="sample">Try one</SectionTitle>
            <p className="mt-4 mb-6 max-w-3xl text-[15px] leading-relaxed text-[#26345F]">
              Every chapter has hands-on steps like this one. It opens as a diagram; switch to 3D to walk around it.
            </p>
            <SampleScene
              scene={extras.sample.scene}
              label={extras.sample.label}
              theme={look.theme}
              config={extras.sample.config}
            />
          </section>
        )}

        {/* Start free, again at the end */}
        <section
          aria-labelledby="start"
          className="rounded-2xl p-6 sm:p-10 print:hidden"
          style={{ background: look.stage, color: look.onStage }}
        >
          <SectionTitle id="start">Take it yourself</SectionTitle>
          <div className="mt-6">
            <StartFree look={look} note={learnerNote} />
          </div>
        </section>

        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#D5DBEA] pt-8 text-sm text-[var(--ff-subtle)]">
          <span>
            {course.title}
            {course.version ? `, version ${course.version}` : ""}. Made by {extras.ownerName}.
          </span>
          <a href={pdfHref} className="font-medium text-[#0F1E45] underline-offset-4 hover:underline print:hidden">
            Download as PDF
          </a>
        </footer>
      </main>
    </div>
  );
}
