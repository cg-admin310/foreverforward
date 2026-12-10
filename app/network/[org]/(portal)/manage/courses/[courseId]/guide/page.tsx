// The facilitator guide for one course: how to run each chapter with a group.
// For Forever Forward staff, and admins and instructors of this organization
// when it owns or offers the course. No enrollment needed. Answer keys for the
// pre-test, post-test and final are never shown here.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Download, FileText } from "lucide-react";
import { requireOrgTeacher } from "@/lib/network/access";
import { orgPath } from "@/lib/network/constants";
import { ffDisplay } from "@/lib/network/fonts";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SyllabusChapter } from "@/lib/network/syllabus";
import type { ChapterGuide, GuidePlanRow } from "@/lib/network/types";
import {
  FIRST_SESSION_CHECKLIST,
  ROOM_TECH_CHECK,
  TROUBLESHOOTING,
  aboutHours,
  canReadGuide,
  groupTesting,
  isCourseId,
  loadGuideCourse,
  sessionCount,
  stepChip,
} from "@/components/network/syllabus/data";
import { PlanToggle, type PlanRowView } from "@/components/network/syllabus/plan-toggle";

export const metadata: Metadata = { title: "Facilitator guide", robots: { index: false } };

const display = "font-[family-name:var(--font-ff-display)]";

function stepName(ch: SyllabusChapter, key: string): string | null {
  const step = ch.steps.find((s) => s.key === key);
  return step ? stepChip(step) ?? step.title : null;
}

function planView(ch: SyllabusChapter, plan: GuidePlanRow[] | undefined): PlanRowView[] {
  return (plan ?? []).map((r) => ({
    minutes: r.minutes,
    label: r.label,
    steps: (r.stepKeys ?? []).map((k) => stepName(ch, k)).filter((x): x is string => !!x),
    how: r.how ?? null,
  }));
}

function List({ title, items, ordered = false }: { title: string; items: string[] | undefined; ordered?: boolean }) {
  if (!items?.length) return null;
  const Tag = ordered ? "ol" : "ul";
  return (
    <div>
      <h3 className="font-semibold">{title}</h3>
      <Tag className={`mt-2 space-y-1.5 pl-5 text-[15px] leading-relaxed text-[#1B2D5C] ${ordered ? "list-decimal" : "list-disc"}`}>
        {items.map((item, i) => (
          <li key={i}>{item}</li>
        ))}
      </Tag>
    </div>
  );
}

export default async function GuidePage({ params }: { params: Promise<{ org: string; courseId: string }> }) {
  const { org: slug, courseId } = await params;
  const access = await requireOrgTeacher(slug);
  if (!isCourseId(courseId)) notFound();
  const db = createAdminClient();
  if (!(await canReadGuide(db, access.viewer, courseId, access.org.id))) notFound();
  const loaded = await loadGuideCourse(db, courseId);
  if (!loaded) notFound();
  const { syllabus: sy, extras } = loaded;
  const { course } = sy;
  const look = extras.look;
  const guideHref = `/api/network/guide/${course.id}`;
  const worksheetHref = `/api/network/worksheet/${course.id}`;
  const sessions = sessionCount(sy);
  const selfPaced = aboutHours(course.selfPacedMinutes);
  const led = aboutHours(course.ledMinutes);

  return (
    <div className={`${ffDisplay.variable} space-y-10`}>
      <Link
        href={orgPath(slug, "manage/courses")}
        className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Courses
      </Link>

      <header className="overflow-hidden rounded-2xl" style={{ background: look.stage, color: look.onStage }}>
        <div className="p-6 sm:p-9">
          <p className="text-sm font-semibold" style={{ color: look.signal }}>
            Facilitator guide
          </p>
          <h1 className={`${display} mt-2 text-5xl font-extrabold leading-[1] tracking-tight sm:text-6xl`}>
            {course.title}
          </h1>
          <p className="mt-4 text-[15px]" style={{ color: look.mutedOnStage }}>
            {[
              `${sy.chapters.length} chapters`,
              selfPaced ? `${selfPaced} self-paced` : null,
              sessions ? `${sessions} sessions if led${led ? `, ${led} in all` : ""}` : null,
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={guideHref}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg px-4 text-sm font-semibold hover:opacity-90"
              style={{ background: look.signal, color: look.stage }}
            >
              <Download className="h-4 w-4" aria-hidden />
              Download guide (PDF)
            </a>
            <a
              href={worksheetHref}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold hover:opacity-90"
              style={{ borderColor: look.mutedOnStage, color: look.onStage }}
            >
              <FileText className="h-4 w-4" aria-hidden />
              Download worksheets (PDF)
            </a>
            <a
              href={`${worksheetHref}?key=1`}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold hover:opacity-90"
              style={{ borderColor: look.mutedOnStage, color: look.onStage }}
            >
              <FileText className="h-4 w-4" aria-hidden />
              Worksheet answer key
            </a>
            <a
              href={`/api/network/pretest/${course.id}`}
              className="inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm font-semibold hover:opacity-90"
              style={{ borderColor: look.mutedOnStage, color: look.onStage }}
            >
              <FileText className="h-4 w-4" aria-hidden />
              Pre-test on paper
            </a>
          </div>
        </div>
        <div className="h-1" style={{ background: look.signal }} aria-hidden />
      </header>

      <section aria-labelledby="group" className="grid gap-8 lg:grid-cols-2">
        <div>
          <h2 id="group" className={`${display} text-3xl font-extrabold`}>
            Running it with a group
          </h2>
          <dl className="mt-4 divide-y divide-[#D5DBEA] border-y border-[#D5DBEA]">
            {groupTesting(sy).map((m) => (
              <div key={m.label} className="py-3">
                <dt className="font-semibold">{m.label}</dt>
                <dd className="mt-0.5 text-[15px] leading-relaxed text-[#26345F]">{m.text}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <h2 className={`${display} text-3xl font-extrabold`}>Before your first session</h2>
          <ul className="mt-4 space-y-2.5">
            {FIRST_SESSION_CHECKLIST.map((item) => (
              <li key={item} className="flex gap-3 text-[15px] leading-relaxed">
                <span className="mt-1 h-4 w-4 shrink-0 rounded border-2 border-[#0F1E45]" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
          <h2 className={`${display} mt-8 text-3xl font-extrabold`}>Room tech check</h2>
          <ul className="mt-4 space-y-2.5">
            {ROOM_TECH_CHECK.map((item) => (
              <li key={item} className="flex gap-3 text-[15px] leading-relaxed">
                <span className="mt-1 h-4 w-4 shrink-0 rounded border-2 border-[#0F1E45]" aria-hidden />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section aria-labelledby="trouble">
        <h2 id="trouble" className={`${display} text-3xl font-extrabold`}>
          When something goes wrong
        </h2>
        <dl className="mt-4 grid gap-x-8 divide-y divide-[#D5DBEA] border-y border-[#D5DBEA] md:grid-cols-2 md:divide-y-0">
          {TROUBLESHOOTING.map((t) => (
            <div key={t.problem} className="py-3 md:border-b md:border-[#D5DBEA]">
              <dt className="font-semibold">{t.problem}</dt>
              <dd className="mt-0.5 text-[15px] leading-relaxed text-[#26345F]">{t.fix}</dd>
            </div>
          ))}
        </dl>
      </section>

      {sy.chapters.length > 1 && (
        <nav aria-label="Chapters" className="rounded-xl border border-[#D5DBEA] bg-white ff-light p-5">
          <p className="text-sm font-semibold text-[var(--ff-subtle)]">Chapters</p>
          <ol className="mt-2 grid gap-x-6 gap-y-1.5 text-[15px] sm:grid-cols-2">
            {sy.chapters.map((ch, i) => (
              <li key={ch.id}>
                <a href={`#chapter-${ch.id}`} className="underline-offset-4 hover:underline">
                  {i + 1}. {ch.title}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      {sy.chapters.length === 0 && (
        <p className="rounded-xl border border-dashed border-[#C2CADD] px-6 py-10 text-center text-[var(--ff-muted)]">
          This course has no chapters yet.
        </p>
      )}

      {sy.chapters.map((ch, i) => {
        const g: ChapterGuide = ch.guide ?? {};
        const debriefs = (g.debriefs ?? []).map((d) => ({ d, name: stepName(ch, d.stepKey) ?? d.stepKey }));
        const coaching = (g.labCoaching ?? [])
          .filter((c) => c.commonMistakes?.length)
          .map((c) => ({ c, name: stepName(ch, c.stepKey) ?? c.stepKey }));
        const moreNotes = [g.notes, ch.facilitatorNotes].filter((x): x is string => !!x && !!x.trim());
        return (
          <section
            key={ch.id}
            id={`chapter-${ch.id}`}
            aria-labelledby={`chapter-title-${ch.id}`}
            className="scroll-mt-6 space-y-7 rounded-2xl border border-[#D5DBEA] bg-white ff-light p-5 sm:p-8"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[var(--ff-subtle)]">Chapter {i + 1}</p>
                <h2 id={`chapter-title-${ch.id}`} className={`${display} mt-1 text-4xl font-extrabold leading-none`}>
                  {ch.title}
                </h2>
                <p className="mt-2 text-sm text-[var(--ff-muted)]">
                  {[
                    ch.contactMinutes ? `${ch.contactMinutes} min self-paced` : null,
                    ch.ledMinutes ? `${ch.ledMinutes} min session when led` : null,
                  ]
                    .filter(Boolean)
                    .join(" · ") || "Time not set yet"}
                </p>
              </div>
              <div className="flex flex-wrap gap-2 text-sm">
                <a
                  href={`${guideHref}?chapter=${ch.id}`}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#C2CADD] px-3 font-semibold hover:border-[#0F1E45]/50"
                >
                  <Download className="h-4 w-4" aria-hidden />
                  Chapter guide
                </a>
                {g.worksheet && (
                  <a
                    href={`${worksheetHref}?chapter=${ch.id}`}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#C2CADD] px-3 font-semibold hover:border-[#0F1E45]/50"
                  >
                    <FileText className="h-4 w-4" aria-hidden />
                    Worksheet
                  </a>
                )}
              </div>
            </div>

            {ch.objectives.length > 0 && (
              <div>
                <h3 className="font-semibold">Objectives</h3>
                <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[15px] leading-relaxed text-[#1B2D5C]">
                  {ch.objectives.map((o) => (
                    <li key={o.key}>
                      {o.text} <span className="whitespace-nowrap font-mono text-xs text-[var(--ff-subtle)]">{o.key}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div>
              <h3 className="mb-3 font-semibold">Session plan</h3>
              <PlanToggle plan60={planView(ch, g.plan60)} plan90={planView(ch, g.plan90)} chapterTitle={ch.title} />
            </div>

            <div className="grid gap-7 md:grid-cols-2">
              <List title="Materials" items={g.materials} />
              <List title="Talking points" items={g.talkingPoints} />
              <List title="Discussion questions" items={g.discussion} ordered />
            </div>

            {debriefs.length > 0 && (
              <div>
                <h3 className="font-semibold">Scene debriefs</h3>
                <div className="mt-3 space-y-3">
                  {debriefs.map(({ d, name }, n) => (
                    <div key={n} className="rounded-xl bg-[#F7F6F2] p-4">
                      <p className="font-semibold">{name}</p>
                      <ul className="mt-2 list-disc space-y-1 pl-5 text-[15px] leading-relaxed text-[#1B2D5C]">
                        {d.ask.map((a, k) => (
                          <li key={k}>{a}</li>
                        ))}
                      </ul>
                      <p className="mt-2 text-[15px] leading-relaxed text-[#26345F]">
                        <span className="font-semibold text-[#0F1E45]">A good answer sounds like: </span>
                        {d.lookFor}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {coaching.length > 0 && (
              <div>
                <h3 className="font-semibold">Lab coaching</h3>
                <div className="mt-3 space-y-3">
                  {coaching.map(({ c, name }, n) => (
                    <div key={n} className="rounded-xl border border-[#E4E8F2] p-4">
                      <p className="font-semibold">{name}</p>
                      <p className="mt-2 text-sm font-semibold text-[var(--ff-subtle)]">Common wrong moves</p>
                      <ul className="mt-1.5 space-y-2.5 text-[15px] leading-relaxed text-[#1B2D5C]">
                        {c.commonMistakes.map((m, k) => (
                          <li key={k}>
                            <p>{m.mistake}</p>
                            <p className="text-[#26345F]">
                              <span className="font-semibold text-[#0F1E45]">What to say: </span>
                              {m.say}
                            </p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {g.sensitive?.length ? (
              <div className="rounded-xl border-2 border-[#E2C46B] bg-[#FBF6E6] p-4">
                <h3 className="font-semibold">Handle with care</h3>
                <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-relaxed text-[#1B2D5C]">
                  {g.sensitive.map((s, k) => (
                    <li key={k}>{s}</li>
                  ))}
                </ul>
              </div>
            ) : null}

            {g.followUp && (
              <div>
                <h3 className="font-semibold">Follow-up</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-[#1B2D5C]">{g.followUp}</p>
              </div>
            )}

            {moreNotes.length > 0 && (
              <details className="rounded-xl border border-[#D5DBEA]">
                <summary className="cursor-pointer px-4 py-3 font-semibold">More notes</summary>
                <div className="space-y-3 border-t border-[#D5DBEA] px-4 py-3 text-[15px] leading-relaxed text-[#1B2D5C]">
                  {moreNotes.map((note, k) => (
                    <p key={k} className="whitespace-pre-line">
                      {note}
                    </p>
                  ))}
                </div>
              </details>
            )}
          </section>
        );
      })}
    </div>
  );
}
