import type { Metadata } from "next";
import { requireOrgTeacher } from "@/lib/network/access";
import { getLesson } from "@/lib/actions/network/builder";
import { NETWORK_BASE, orgPath } from "@/lib/network/constants";
import { LessonEditor } from "@/components/network/lesson-editor";
import { EmptyState, LinkButton } from "@/components/network/ui";

export const metadata: Metadata = { title: "Lesson editor" };

export default async function LessonPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; lessonId: string }>;
  searchParams: Promise<{ from?: string }>;
}) {
  const { org: slug, lessonId } = await params;
  const { from } = await searchParams;
  const access = await requireOrgTeacher(slug);
  // Only ever link back inside this org's own pages.
  const returnTo = from && from.startsWith(`${NETWORK_BASE}/${slug}/`) ? from : undefined;

  if (lessonId === "new") {
    return (
      <LessonEditor
        orgId={access.org.id}
        slug={slug}
        detail={null}
        returnTo={returnTo}
        canShare={access.org.is_host}
      />
    );
  }
  const res = await getLesson(access.org.id, lessonId);
  if (!res.success || !res.data) {
    return (
      <EmptyState
        title="Lesson not found"
        action={<LinkButton href={orgPath(slug, "manage/lessons")} variant="outline">Back to the library</LinkButton>}
      />
    );
  }
  return (
    <LessonEditor
      key={res.data.lesson.id}
      orgId={access.org.id}
      slug={slug}
      detail={res.data}
      returnTo={returnTo}
      canShare={res.data.canShare}
    />
  );
}
