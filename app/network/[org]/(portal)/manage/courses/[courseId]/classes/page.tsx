import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { requireOrgTeacher } from "@/lib/network/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { orgPath } from "@/lib/network/constants";
import { ClassesPanel } from "@/components/network/cohorts/class-list";
import { EmptyState, LinkButton, PageHeader } from "@/components/network/ui";

export const metadata: Metadata = { title: "Classes" };

/**
 * Every class of one course this organization offers. The "Start here"
 * checklist links here; Manage > Courses shows the same list under each row.
 */
export default async function CourseClassesPage({ params }: { params: Promise<{ org: string; courseId: string }> }) {
  const { org: slug, courseId } = await params;
  const access = await requireOrgTeacher(slug);
  const db = createAdminClient();
  const { data: offering } = await db
    .from("net_offerings")
    .select("id, net_courses!inner(title)")
    .eq("org_id", access.org.id)
    .eq("course_id", courseId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const back = (
    <LinkButton href={orgPath(slug, "manage/courses")} variant="ghost" size="sm">
      <ArrowLeft className="h-4 w-4" aria-hidden />
      All courses
    </LinkButton>
  );
  if (!offering) {
    return (
      <EmptyState
        title="This course isn't in your catalog yet"
        body="Add it from the Courses page, then come back to open a class."
        action={back}
      />
    );
  }
  const title = (offering.net_courses as unknown as { title: string }).title;
  return (
    <>
      <PageHeader title={`Classes: ${title}`} description="Open a class, give learners its join code, and plan its sessions." actions={back} />
      <ClassesPanel orgId={access.org.id} slug={slug} offeringId={offering.id as string} />
    </>
  );
}
