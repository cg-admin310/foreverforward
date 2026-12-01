import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen, Plus } from "lucide-react";
import { requireOrgTeacher } from "@/lib/network/access";
import { listLessons, type LessonRow } from "@/lib/actions/network/builder";
import { orgPath, topicLabel } from "@/lib/network/constants";
import { EmptyState, LinkButton, PageHeader, Panel, Pill } from "@/components/network/ui";

export const metadata: Metadata = { title: "Lesson library" };

function LessonList({ slug, lessons }: { slug: string; lessons: LessonRow[] }) {
  return (
    <Panel className="divide-y divide-[#E9EDF6]">
      {lessons.map((l) => (
        <Link
          key={l.id}
          href={orgPath(slug, `manage/lessons/${l.id}`)}
          className="flex flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3.5 hover:bg-[#F0F3FA] sm:px-5"
        >
          <span className="min-w-0 flex-1 basis-72">
            <span className="block font-semibold leading-snug">{l.title}</span>
            {l.summary && <span className="mt-0.5 block truncate text-sm text-[var(--ff-muted)]">{l.summary}</span>}
          </span>
          <span className="flex flex-wrap items-center gap-2 text-sm text-[var(--ff-muted)]">
            <Pill>{topicLabel(l.topic)}</Pill>
            {l.questionCount > 0 && <span>{l.questionCount} quiz questions</span>}
            <span>
              In {l.usedIn} course step{l.usedIn === 1 ? "" : "s"}
            </span>
            {l.owned && l.isShared && <Pill tone="good">Shared</Pill>}
          </span>
        </Link>
      ))}
    </Panel>
  );
}

export default async function LessonsPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await requireOrgTeacher(slug);
  const res = await listLessons(access.org.id);
  const lessons = res.data ?? [];
  const mine = lessons.filter((l) => l.owned);
  const shared = lessons.filter((l) => !l.owned);

  return (
    <>
      <PageHeader
        title="Lesson library"
        description="Lessons teach one idea and can go into any course. Members can have each one rewritten around how they learn."
        actions={
          <LinkButton href={orgPath(slug, "manage/lessons/new")}>
            <Plus className="h-4 w-4" aria-hidden />
            New lesson
          </LinkButton>
        }
      />
      <section aria-labelledby="mine">
        <h2 id="mine" className="mb-3 text-lg font-bold tracking-tight">
          Your lessons
        </h2>
        {mine.length === 0 ? (
          <EmptyState
            icon={BookOpen}
            title="You haven't written any lessons yet"
            body="You don't have to. Every lesson shared with the network is ready to drop into your courses."
          />
        ) : (
          <LessonList slug={slug} lessons={mine} />
        )}
      </section>
      {shared.length > 0 && (
        <section aria-labelledby="shared" className="mt-10">
          <h2 id="shared" className="mb-1 text-lg font-bold tracking-tight">
            Shared with the network
          </h2>
          <p className="mb-3 text-sm text-[var(--ff-muted)]">Use these in your courses as they are.</p>
          <LessonList slug={slug} lessons={shared} />
        </section>
      )}
    </>
  );
}
