import type { Metadata } from "next";
import { ArrowLeft, FileText } from "lucide-react";
import { requireOrgTeacher } from "@/lib/network/access";
import { getLearnerRecord } from "@/lib/actions/network/progress";
import { orgPath } from "@/lib/network/constants";
import { PrintButton } from "@/components/network/progress/print-button";
import { ProgressRecordView } from "@/components/network/progress/record-view";
import { EmptyState, LinkButton, PageHeader, buttonClass } from "@/components/network/ui";

export const metadata: Metadata = { title: "Progress record" };

/**
 * One learner's progress record, to read, print or save as a PDF. For the
 * people who run the learner's class: getLearnerRecord refuses anyone else.
 */
export default async function LearnerRecordPage({
  params,
}: {
  params: Promise<{ org: string; courseId: string; classId: string; enrollmentId: string }>;
}) {
  const { org: slug, courseId, classId, enrollmentId } = await params;
  const access = await requireOrgTeacher(slug);
  const classHref = `${orgPath(slug, `manage/courses/${courseId}/classes/${classId}`)}?tab=learners`;
  const res = await getLearnerRecord(access.org.id, classId, enrollmentId);
  if (!res.success || !res.data || res.data.course.id !== courseId) {
    return (
      <EmptyState
        title="Record not found"
        body="They may have left the class, or it isn't one of your classes."
        action={
          <LinkButton href={orgPath(slug, "manage/classes")} variant="outline">
            Back to classes
          </LinkButton>
        }
      />
    );
  }
  const data = res.data;
  const made = new Date(data.generatedAt).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <>
      {/* On paper: only the record, without the site around it. */}
      <style>{`@media print {
  body * { visibility: hidden !important; }
  #ff-progress-record, #ff-progress-record * { visibility: visible !important; }
  #ff-progress-record { position: absolute; left: 0; top: 0; width: 100%; padding: 0 !important; }
  .ff-no-print { display: none !important; }
}`}</style>
      <div className="ff-no-print">
        <PageHeader
          title={`Progress record: ${data.record.name}`}
          description="Everything this learner has done so far, on one page. Journals and reflections stay private and aren't here."
          actions={
            <>
              <LinkButton href={classHref} variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" aria-hidden />
                Back to the class
              </LinkButton>
              <PrintButton />
              <a href={`/api/network/progress/${enrollmentId}`} download className={buttonClass("primary", "sm")}>
                <FileText className="h-4 w-4" aria-hidden />
                Save as PDF
              </a>
            </>
          }
        />
      </div>
      <div id="ff-progress-record" className="bg-white ff-light">
        <div className="mb-4 hidden print:block">
          <p className="text-2xl font-bold">{data.record.name}</p>
          <p className="text-sm">
            {[data.course.title, data.className, data.orgName].filter(Boolean).join(" · ")}. Progress as of {made}.
          </p>
        </div>
        <p className="ff-no-print mb-4 text-sm text-[var(--ff-muted)]">
          {[data.course.title, data.className].filter(Boolean).join(" · ")}. As of {made}.
          {data.record.minor ? " Under 18: named by first name and last initial here and in the PDF." : ""}
        </p>
        <ProgressRecordView data={data} audience="staff" />
      </div>
    </>
  );
}
