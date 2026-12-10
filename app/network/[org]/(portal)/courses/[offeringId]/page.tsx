import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock, Target, Users } from "lucide-react";
import { requireOrgMember } from "@/lib/network/access";
import { getOfferingDetail, getPresentation } from "@/lib/actions/network/learning";
import { getMyProgress } from "@/lib/actions/network/progress";
import { MyProgress } from "@/components/network/progress/my-progress";
import { formatPrice, orgPath } from "@/lib/network/constants";
import { ClassCodeField, ClassOptions, SignatureCoursePage } from "@/components/network/signature/course-page";
import { hoursText } from "@/lib/network/learning-rules";
import { PresentPreview } from "@/components/network/signature/present-mode";
import { signatureFontVars } from "@/lib/network/fonts";
import { EmptyState, LinkButton, Notice, Panel, ProgressBar, formatDay } from "@/components/network/ui";

export const metadata: Metadata = { title: "Course details" };

export default async function OfferingPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; offeringId: string }>;
  searchParams: Promise<{ present?: string | string[] }>;
}) {
  const [{ org: slug, offeringId }, query] = await Promise.all([params, searchParams]);
  const access = await requireOrgMember(slug);

  // ?present=1 (from the class tools): admins and instructors present the
  // course. Enrolled, they get their own player in present mode; not
  // enrolled, present mode runs on its own and no enrollment is made.
  // Anyone else just sees the course page.
  if (query.present === "1" && access.canTeach) {
    const show = await getPresentation(access.org.id, offeringId);
    if (show.success && show.data) {
      if (show.data.enrollmentId) redirect(orgPath(slug, `learn/${show.data.enrollmentId}?present=1`));
      if (show.data.tier === "signature") {
        return (
          <div className={signatureFontVars}>
            <PresentPreview
              data={show.data}
              backHref={orgPath(slug, `courses/${offeringId}`)}
              className={signatureFontVars}
            />
          </div>
        );
      }
    }
  }

  const res = await getOfferingDetail(access.org.id, offeringId);
  const back = (
    <Link
      href={orgPath(slug, "courses")}
      className="mb-5 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]"
    >
      <ArrowLeft className="h-4 w-4" aria-hidden />
      Courses
    </Link>
  );
  if (!res.success || !res.data) {
    return (
      <div className="mx-auto max-w-3xl">
        {back}
        <EmptyState title="This course isn't available" body={res.error} />
      </div>
    );
  }
  const c = res.data;
  // Once they have started: what they have done so far, on this page.
  const mine =
    c.enrollment && c.enrollment.access === "active" ? (await getMyProgress(access.org.id, c.enrollment.id)).data ?? null : null;
  if (c.tier === "signature") {
    return (
      <div className={signatureFontVars}>
        <SignatureCoursePage
          course={c}
          slug={slug}
          orgId={access.org.id}
          orgName={access.org.name}
          madeBy={c.providedBy}
          progress={mine}
        />
      </div>
    );
  }
  const e = c.enrollment;
  const lessons = c.outline.filter((o) => o.kind === "lesson").length;
  const waiting = e?.access === "awaiting_payment";

  return (
    <div className="mx-auto max-w-5xl">
      {back}
      <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <h1 className="text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{c.title}</h1>
          {c.summary && <p className="mt-3 max-w-2xl text-lg leading-relaxed text-[#26345F]">{c.summary}</p>}
          <p className="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-[var(--ff-muted)]">
            {c.audience && (
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4" aria-hidden />
                For {c.audience.toLowerCase()}
              </span>
            )}
            <span className="inline-flex items-center gap-2">
              <Clock className="h-4 w-4" aria-hidden />
              {c.delivery === "instructor_led" ? "With an instructor" : "At your own pace"}
              {c.selfPacedMinutes ? `, ${hoursText(c.selfPacedMinutes)}` : ""}
            </span>
            {c.objectiveCount > 0 && (
              <span className="inline-flex items-center gap-2">
                <Target className="h-4 w-4" aria-hidden />
                <span>{c.objectiveCount} things you&apos;ll be able to do</span>
              </span>
            )}
            {c.startsOn && (
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4" aria-hidden />
                {formatDay(c.startsOn)}
                {c.endsOn ? ` to ${formatDay(c.endsOn)}` : ""}
              </span>
            )}
          </p>
          {c.syllabusSlug && (
            <p className="mt-3 text-[15px]">
              <Link
                href={`/network/courses/${c.syllabusSlug}`}
                className="font-semibold text-[#0F1E45] underline underline-offset-4"
              >
                Read the full syllabus
              </Link>
            </p>
          )}

          <h2 className="mt-10 text-xl font-bold tracking-tight">What you&apos;ll go through</h2>
          <p className="mt-1 text-[15px] text-[var(--ff-muted)]">
            {lessons} lesson{lessons === 1 ? "" : "s"}. On each one, you choose how it&apos;s explained to you.
          </p>
          <ol className="mt-5 border-l-2 border-[#D5DBEA]">
            {c.hasPretest && <OutlineRow kind="test" title="A few questions before you start" />}
            {c.outline.map((o, i) => (
              <OutlineRow key={i} kind={o.kind} title={o.title} />
            ))}
            {c.hasFinal && <OutlineRow kind="test" title={`Final exam (pass with ${c.passThreshold}%)`} />}
            {c.hasPosttest && <OutlineRow kind="test" title="See how far you've come" />}
          </ol>

          {mine && e && (
            <div className="mt-10">
              <MyProgress data={mine} tone="light" learnHref={orgPath(slug, `learn/${e.id}`)} />
            </div>
          )}
        </div>

        <aside>
          <Panel className="p-6 lg:sticky lg:top-24">
            {e && !waiting ? (
              <>
                <p className="font-semibold">{e.status === "completed" ? "You finished this course" : "You're taking this course"}</p>
                <div className="mt-3 flex items-center gap-3">
                  <ProgressBar percent={e.percent} />
                  <span className="text-xs tabular-nums text-[var(--ff-subtle)]">{e.percent}%</span>
                </div>
                <LinkButton href={orgPath(slug, `learn/${e.id}`)} size="lg" className="mt-5 w-full">
                  {e.status === "completed" ? "Review the course" : e.percent > 0 ? "Continue" : "Start the course"}
                </LinkButton>
                {c.myClass ? (
                  <p className="mt-4 text-[15px] text-[#26345F]">
                    You&apos;re in <span className="font-semibold">{c.myClass.name}</span>.
                    {c.myClass.scheduleNote ? ` ${c.myClass.scheduleNote}` : ""}
                  </p>
                ) : (
                  c.classes.length > 0 && (
                    <div className="mt-5 border-t border-[#E9EDF6] pt-4">
                      <ClassCodeField tone="light" orgId={access.org.id} slug={slug} enrolled />
                    </div>
                  )
                )}
              </>
            ) : (
              <>
                <p className="text-3xl font-bold tracking-tight">{formatPrice(c.priceCents)}</p>
                {c.scheduleNote && <p className="mt-2 text-[15px] text-[#26345F]">{c.scheduleNote}</p>}
                {waiting ? (
                  <div className="mt-4">
                    <Notice tone="warn">
                      You&apos;re signed up. The course opens once {access.org.name} confirms your payment.
                    </Notice>
                  </div>
                ) : (
                  <>
                    <div className="mt-5">
                      <ClassOptions
                        tone="light"
                        orgId={access.org.id}
                        slug={slug}
                        offeringId={c.offeringId}
                        classes={c.classes}
                        paid={c.priceCents > 0}
                      />
                    </div>
                    {c.priceCents > 0 && (
                      <p className="mt-3 text-sm text-[var(--ff-muted)]">
                        Signing up saves your spot. {access.org.name} will collect payment and open the course for you.
                      </p>
                    )}
                  </>
                )}
              </>
            )}
            {c.providedBy && (
              <p className="mt-5 border-t border-[#E9EDF6] pt-4 text-sm text-[var(--ff-muted)]">Course by {c.providedBy}</p>
            )}
          </Panel>
        </aside>
      </div>
    </div>
  );
}

function OutlineRow({ kind, title }: { kind: "segment" | "lesson" | "test"; title: string }) {
  return (
    <li className="relative py-2.5 pl-6">
      {kind === "lesson" ? (
        <span className="absolute -left-[9px] top-[13px] h-4 w-4 rounded-[5px] bg-[var(--org-ink)]" aria-hidden />
      ) : (
        <span
          className="absolute -left-[6px] top-[16px] h-2.5 w-2.5 rounded-full border-2 border-[#A9A598] bg-[#F5F7FC] ff-light"
          aria-hidden
        />
      )}
      <span className={kind === "lesson" ? "font-semibold text-[#0F1E45]" : "text-[var(--ff-muted)]"}>{title}</span>
    </li>
  );
}
