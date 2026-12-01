import type { Metadata } from "next";
import { requireOrgTeacher } from "@/lib/network/access";
import { getManageCourses } from "@/lib/actions/network/builder";
import { CoursesManager } from "@/components/network/courses-manager";
import { PageHeader } from "@/components/network/ui";

export const metadata: Metadata = { title: "Courses" };

export default async function ManageCoursesPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await requireOrgTeacher(slug);
  const res = await getManageCourses(access.org.id);
  return (
    <>
      <PageHeader
        title="Courses"
        description="Choose what your members can take, set the price and schedule, and build your own."
      />
      <CoursesManager
        orgId={access.org.id}
        slug={slug}
        data={res.data ?? { mine: [], adopted: [], available: [], isAdmin: access.isAdmin }}
      />
    </>
  );
}
