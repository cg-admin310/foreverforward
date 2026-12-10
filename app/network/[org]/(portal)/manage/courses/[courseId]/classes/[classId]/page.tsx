import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { requireOrgTeacher } from "@/lib/network/access";
import { getClassDashboard } from "@/lib/actions/network/cohorts";
import { getHandsOnCheck } from "@/lib/actions/network/hands-on";
import { listNextStepRequests } from "@/lib/actions/network/interest";
import { getClassProgress } from "@/lib/actions/network/progress";
import { orgPath } from "@/lib/network/constants";
import { ClassDashboardView, type ClassTab } from "@/components/network/cohorts/class-dashboard";
import { classDates } from "@/components/network/cohorts/format";
import { xrEnabled } from "@/lib/network/xr";
import { EmptyState, LinkButton, PageHeader } from "@/components/network/ui";

export const metadata: Metadata = { title: "Class" };

const TABS: ClassTab[] = ["overview", "learners", "sessions", "add", "download", "headsets"];

/** One class: who's where, sessions and attendance, adding learners, the report. Admins, staff and the class's instructor. */
export default async function ClassPage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string; courseId: string; classId: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const [{ org: slug, courseId, classId }, query] = await Promise.all([params, searchParams]);
  const access = await requireOrgTeacher(slug);
  // getClassDashboard refuses anyone who doesn't run this class.
  const res = await getClassDashboard(access.org.id, classId);
  if (!res.success || !res.data || res.data.course.id !== courseId) {
    return (
      <EmptyState
        title="Class not found"
        body="It may have been removed, or it isn't one of your classes."
        action={
          <LinkButton href={orgPath(slug, "manage/courses")} variant="outline">
            Back to courses
          </LinkButton>
        }
      />
    );
  }
  const data = res.data;
  // The course's hands-on check (none: no panel) and who asked for the next step.
  // And the class's numbers together, for the Overview.
  const [handsOn, nextSteps, progress] = await Promise.all([
    getHandsOnCheck(access.org.id, classId),
    listNextStepRequests(access.org.id, classId),
    getClassProgress(access.org.id, classId),
  ]);
  // The Headsets tab exists only while the org has XR practice switched on.
  const xr = xrEnabled(access.org);
  const tabs = xr ? TABS : TABS.filter((t) => t !== "headsets");
  const tab = typeof query.tab === "string" && (tabs as string[]).includes(query.tab) ? (query.tab as ClassTab) : "overview";

  return (
    <>
      <PageHeader
        title={data.cohort.name}
        description={`${data.course.title}. ${classDates(data.cohort.starts_on, data.cohort.ends_on)}.`}
        actions={
          <LinkButton href={orgPath(slug, "manage/classes")} variant="ghost" size="sm">
            <ArrowLeft className="h-4 w-4" aria-hidden />
            All classes
          </LinkButton>
        }
      />
      <ClassDashboardView
        key={data.cohort.id}
        orgId={access.org.id}
        data={data}
        initialTab={tab}
        xrEnabled={xr}
        handsOn={handsOn.data ?? null}
        nextSteps={nextSteps.data ?? []}
        progress={progress.data ?? null}
      />
    </>
  );
}
