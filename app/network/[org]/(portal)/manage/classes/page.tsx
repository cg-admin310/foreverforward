// Manage > Classes: the instructor's home base. Every class they run, the
// people waiting for the next one, and a quick way to start a class.

import type { Metadata } from "next";
import Link from "next/link";
import { CalendarClock, ChevronRight, Users } from "lucide-react";
import { requireOrgTeacher } from "@/lib/network/access";
import { listMyClasses, type MyClass } from "@/lib/actions/network/classes";
import { listInterest, listNextStepRequests } from "@/lib/actions/network/interest";
import { orgPath } from "@/lib/network/constants";
import { CopyField } from "@/components/network/copy-field";
import { WaitingList } from "@/components/network/interest/waiting-list";
import { NextStepList } from "@/components/network/interest/next-step-list";
import { CLASS_STATUS_LABEL, classDates } from "@/components/network/cohorts/format";
import { EmptyState, LinkButton, Notice, PageHeader, Panel, Pill } from "@/components/network/ui";

export const metadata: Metadata = { title: "Classes" };

export default async function ManageClassesPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await requireOrgTeacher(slug);
  const { org } = access;
  const [mine, interest, nextSteps] = await Promise.all([
    listMyClasses(org.id),
    listInterest(org.id),
    // The whole org's next-step requests are for its admins; instructors see their class's on the class page.
    access.isAdmin ? listNextStepRequests(org.id) : Promise.resolve(null),
  ]);
  const asked = nextSteps?.data ?? [];
  const classes = mine.data?.classes ?? [];
  const courses = mine.data?.courses ?? [];
  const waiting = (interest.data ?? []).filter((r) => r.status === "waiting");
  const open = classes.filter((c) => c.status !== "closed");
  const closed = classes.filter((c) => c.status === "closed");

  return (
    <>
      <PageHeader
        title="Classes"
        description={access.isAdmin ? "Every class in your organization, and who's waiting for the next one." : "The classes you teach, and who's waiting for the next one."}
      />
      {(mine.error || interest.error) && <Notice>{mine.error ?? interest.error}</Notice>}

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="space-y-8">
          <section aria-labelledby="open-classes">
            <h2 id="open-classes" className="text-lg font-bold tracking-tight text-[#0F1E45]">
              Running and coming up
            </h2>
            {open.length === 0 ? (
              <div className="mt-3">
                <EmptyState
                  icon={CalendarClock}
                  title="No classes yet"
                  body="Pick a course under Start a class to make one. Leave the date empty if it isn't set yet: it shows as “date to be announced” and people can get on the list for it."
                />
              </div>
            ) : (
              <ClassList slug={slug} classes={open} />
            )}
          </section>

          <section aria-labelledby="waiting">
            <h2 id="waiting" className="flex items-center gap-2 text-lg font-bold tracking-tight text-[#0F1E45]">
              Waiting list
              {waiting.length > 0 && <Pill tone="accent">{waiting.length}</Pill>}
            </h2>
            <p className="mb-3 mt-1 text-sm text-[var(--ff-muted)]">
              People who asked to be in the next class. Adding someone sends them an invitation to sign in.
            </p>
            <WaitingList orgId={org.id} rows={interest.data ?? []} classes={classes} />
          </section>

          {access.isAdmin && (
            <section aria-labelledby="next-step">
              <h2 id="next-step" className="flex items-center gap-2 text-lg font-bold tracking-tight text-[#0F1E45]">
                Asked for the next step
                {asked.some((r) => !r.followedUp) && <Pill tone="accent">{asked.filter((r) => !r.followedUp).length}</Pill>}
              </h2>
              <p className="mb-3 mt-1 text-sm text-[var(--ff-muted)]">
                Learners who finished a course and pressed “I want the next step”. Get in touch, then mark them followed up.
              </p>
              <NextStepList orgId={org.id} rows={asked} showClass />
            </section>
          )}

          {closed.length > 0 && (
            <details className="group">
              <summary className="cursor-pointer text-sm font-semibold text-[var(--ff-subtle)] hover:text-[#0F1E45]">
                Closed classes ({closed.length})
              </summary>
              <ClassList slug={slug} classes={closed} />
            </details>
          )}
        </div>

        <aside className="space-y-4">
          <Panel className="p-5">
            <h2 className="font-bold tracking-tight text-[#0F1E45]">Start a class</h2>
            <p className="mt-1 text-sm text-[var(--ff-muted)]">Pick the course. You set the name, instructor and dates next.</p>
            {courses.length === 0 ? (
              <p className="mt-3 text-sm text-[var(--ff-muted)]">
                Add a course first on{" "}
                <Link href={orgPath(slug, "manage/courses")} className="font-semibold underline underline-offset-2">
                  Courses
                </Link>
                .
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {courses.map((c) => (
                  <li key={c.offeringId}>
                    <LinkButton
                      href={orgPath(slug, `manage/courses/${c.courseId}/classes`)}
                      variant="outline"
                      size="sm"
                      className="w-full justify-between"
                    >
                      {c.title}
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    </LinkButton>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
          <Panel className="p-5">
            <h2 className="font-bold tracking-tight text-[#0F1E45]">Your waiting list link</h2>
            <p className="mt-1 text-sm text-[var(--ff-muted)]">Share it on a flyer, your website or an email.</p>
            <div className="mt-3">
              <CopyField label="Get on the list" path={orgPath(slug, "next-class")} />
            </div>
          </Panel>
        </aside>
      </div>
    </>
  );
}

function ClassList({ slug, classes }: { slug: string; classes: MyClass[] }) {
  return (
    <ul className="mt-3 divide-y divide-[#E4E8F2] overflow-hidden rounded-xl border border-[#D5DBEA] bg-white ff-light">
      {classes.map((c) => (
        <li key={c.id}>
          <Link
            href={orgPath(slug, `manage/courses/${c.courseId}/classes/${c.id}`)}
            className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3.5 hover:bg-[#F5F7FC] focus-visible:outline-2 focus-visible:outline-[var(--org-ink)]"
          >
            <div className="min-w-0 flex-1">
              <p className="flex flex-wrap items-center gap-2 font-semibold text-[#0F1E45]">
                {c.name}
                <Pill tone={c.status === "active" ? "good" : "neutral"}>{CLASS_STATUS_LABEL[c.status]}</Pill>
                {c.isTest && <Pill tone="warn">Test</Pill>}
              </p>
              <p className="mt-0.5 text-sm text-[var(--ff-muted)]">
                {c.courseTitle} · {classDates(c.startsOn, c.endsOn)}
                {c.instructorName ? ` · ${c.instructorName}` : ""}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-sm text-[var(--ff-muted)]">
              <Users className="h-4 w-4" aria-hidden />
              {c.learners} {c.learners === 1 ? "learner" : "learners"}
            </span>
            <ChevronRight className="h-4 w-4 text-[var(--ff-subtle)]" aria-hidden />
          </Link>
        </li>
      ))}
    </ul>
  );
}
