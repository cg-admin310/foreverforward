// "My progress" on a learner's course page: what they have done so far, in
// their own course, with ways back to a lab they skipped and a PDF to keep or
// show someone (a parent, a caseworker, an employer).

import { FileText } from "lucide-react";
import type { LearnerRecord } from "@/lib/actions/network/progress";
import { ProgressRecordView } from "@/components/network/progress/record-view";
import { cn } from "@/lib/utils";

export function MyProgress({
  data,
  tone,
  learnHref,
}: {
  data: LearnerRecord;
  tone: "light" | "stage";
  /** The course player for this enrollment. */
  learnHref: string;
}) {
  const stage = tone === "stage";
  return (
    <section aria-labelledby="my-progress">
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2
            id="my-progress"
            className={
              stage
                ? "font-[family-name:var(--font-ff-display)] text-4xl font-extrabold tracking-tight sm:text-5xl"
                : "text-xl font-bold tracking-tight"
            }
          >
            My progress
          </h2>
          <p className={cn("mt-1 text-[15px]", stage ? "text-[var(--stage-muted)]" : "text-[var(--ff-muted)]")}>
            What you have done so far. Your journal and reflections are private and are not part of this.
          </p>
        </div>
        <a
          href={`/api/network/progress/${data.record.enrollmentId}`}
          download
          className={cn(
            "inline-flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-semibold",
            stage
              ? "border border-[var(--stage-line)] text-[var(--stage-text)] hover:bg-white/5"
              : "border border-[#C2CADD] bg-white ff-light text-[#0F1E45] hover:border-[#0F1E45]/50"
          )}
        >
          <FileText className="h-4 w-4" aria-hidden />
          Save as PDF
        </a>
      </div>
      <ProgressRecordView data={data} audience="learner" tone={tone} learnHref={learnHref} />
    </section>
  );
}
