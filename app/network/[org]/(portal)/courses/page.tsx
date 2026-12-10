import type { Metadata } from "next";
import Link from "next/link";
import { Award, BookOpen, CalendarDays, Clock, Users } from "lucide-react";
import { requireOrgMember } from "@/lib/network/access";
import { getCatalog, type CatalogCourse } from "@/lib/actions/network/learning";
import { formatPrice, orgPath } from "@/lib/network/constants";
import { EmptyState, LinkButton, PageHeader, Pill, ProgressBar, formatDay } from "@/components/network/ui";

export const metadata: Metadata = { title: "Courses" };

function CourseRow({ slug, course }: { slug: string; course: CatalogCourse }) {
  const e = course.enrollment;
  const detail = orgPath(slug, `courses/${course.offeringId}`);
  const waiting = e?.access === "awaiting_payment";
  return (
    <li className="grid gap-4 py-6 sm:grid-cols-[minmax(0,1fr)_220px] sm:gap-8">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="text-xl font-bold tracking-tight">
            <Link href={detail} className="underline-offset-4 hover:underline">
              {course.title}
            </Link>
          </h3>
          {e?.status === "completed" && <Pill tone="good">Finished</Pill>}
          {waiting && <Pill tone="warn">Waiting for payment</Pill>}
        </div>
        {course.summary && <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-[var(--ff-muted)]">{course.summary}</p>}
        <p className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-[var(--ff-muted)]">
          {course.audience && (
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-4 w-4" aria-hidden />
              {course.audience}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5">
            <Clock className="h-4 w-4" aria-hidden />
            {course.delivery === "instructor_led" ? "With an instructor" : "At your own pace"}
          </span>
          {course.startsOn && (
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays className="h-4 w-4" aria-hidden />
              Starts {formatDay(course.startsOn)}
            </span>
          )}
          {course.providedBy && <span>From {course.providedBy}</span>}
        </p>
      </div>
      <div className="flex flex-col justify-center gap-2.5">
        {e && !waiting ? (
          <>
            {e.status !== "completed" && (
              <div className="flex items-center gap-3">
                <ProgressBar percent={e.percent} />
                <span className="text-xs tabular-nums text-[var(--ff-subtle)]">{e.percent}%</span>
              </div>
            )}
            {course.hasCertificate && (
              <a
                href={`/api/network/certificate/${e.id}`}
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--org-accent,#F2A93B)] px-4 py-2.5 text-sm font-semibold text-[var(--org-on-accent,#0F1E45)] hover:brightness-95"
              >
                <Award className="h-4 w-4" aria-hidden /> Your certificate
              </a>
            )}
            <LinkButton href={orgPath(slug, `learn/${e.id}`)} variant={e.status === "completed" ? "outline" : "accent"}>
              {e.status === "completed" ? "Review" : e.percent > 0 ? "Continue" : "Start"}
            </LinkButton>
          </>
        ) : (
          <>
            <p className="text-lg font-bold sm:text-right">{formatPrice(course.priceCents)}</p>
            <LinkButton href={detail} variant={waiting ? "outline" : "accent"}>
              {waiting ? "See details" : "View course"}
            </LinkButton>
          </>
        )}
      </div>
    </li>
  );
}

export default async function CoursesPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await requireOrgMember(slug);
  const res = await getCatalog(access.org.id);
  const courses = res.data ?? [];
  const mine = courses.filter((c) => c.enrollment);
  const open = courses.filter((c) => !c.enrollment);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Courses"
        description="Every lesson can be rewritten around how you learn and what you already know."
      />
      {courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses yet"
          body={`${access.org.name} hasn't opened any courses to members yet. Courses appear here when they're added.`}
          action={
            access.canTeach ? <LinkButton href={orgPath(slug, "manage/courses")}>Add courses</LinkButton> : undefined
          }
        />
      ) : (
        <>
          {mine.length > 0 && (
            <section aria-labelledby="mine">
              <h2 id="mine" className="font-semibold text-[var(--ff-muted)]">
                My courses
              </h2>
              <ul className="mt-1 divide-y divide-[#D5DBEA] border-y border-[#D5DBEA]">
                {mine.map((c) => (
                  <CourseRow key={c.offeringId} slug={slug} course={c} />
                ))}
              </ul>
            </section>
          )}
          {open.length > 0 && (
            <section aria-labelledby="open" className={mine.length > 0 ? "mt-10" : undefined}>
              <h2 id="open" className="font-semibold text-[var(--ff-muted)]">
                {mine.length > 0 ? "More courses open to you" : "Open to you"}
              </h2>
              <ul className="mt-1 divide-y divide-[#D5DBEA] border-y border-[#D5DBEA]">
                {open.map((c) => (
                  <CourseRow key={c.offeringId} slug={slug} course={c} />
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
