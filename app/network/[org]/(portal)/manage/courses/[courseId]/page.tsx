import type { Metadata } from "next";
import { requireOrgTeacher } from "@/lib/network/access";
import { getCourseBuilder } from "@/lib/actions/network/builder";
import { orgPath } from "@/lib/network/constants";
import { CourseBuilder } from "@/components/network/course-builder";
import { EmptyState, LinkButton } from "@/components/network/ui";

export const metadata: Metadata = { title: "Course builder" };

export default async function CourseBuilderPage({
  params,
}: {
  params: Promise<{ org: string; courseId: string }>;
}) {
  const { org: slug, courseId } = await params;
  const access = await requireOrgTeacher(slug);
  const res = await getCourseBuilder(access.org.id, courseId);
  if (!res.success || !res.data) {
    return (
      <EmptyState
        title="Course not found"
        body="It may have been deleted, or it belongs to another organization."
        action={<LinkButton href={orgPath(slug, "manage/courses")} variant="outline">Back to courses</LinkButton>}
      />
    );
  }
  if (res.data.isSignature) {
    return (
      <EmptyState
        title="This is a Forever Forward signature course"
        body="Its chapters, scenes and missions are managed by Forever Forward and can't be changed in this builder. You can still offer it to members and set its schedule from the Courses page."
        action={<LinkButton href={orgPath(slug, "manage/courses")} variant="outline">Back to courses</LinkButton>}
      />
    );
  }
  return <CourseBuilder key={res.data.course.id} orgId={access.org.id} slug={slug} data={res.data} />;
}
