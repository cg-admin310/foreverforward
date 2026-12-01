// "Pick up where you left off" on the member home page: their most recent
// course in progress, and the step to open it at. Renders nothing when
// nothing is in progress.

import { ArrowRight } from "lucide-react";
import { orgPath } from "@/lib/network/constants";
import type { ResumePoint } from "@/lib/network/learning-rules";
import { LinkButton, Panel, ProgressBar } from "@/components/network/ui";

export function ResumeCard({ slug, point }: { slug: string; point: ResumePoint | null }) {
  if (!point) return null;
  const href = orgPath(slug, `learn/${point.enrollmentId}${point.stepKey ? `#${encodeURIComponent(point.stepKey)}` : ""}`);
  const where = [point.chapterTitle, point.stepTitle].filter(Boolean).join(": ");
  return (
    <Panel className="mb-6 p-5">
      <p className="text-sm text-[var(--ff-muted)]">Your course in progress</p>
      <p className="mt-1 text-lg font-semibold leading-snug">{point.courseTitle}</p>
      {where && <p className="mt-0.5 text-[15px] text-[#26345F]">Next: {where}</p>}
      <div className="mt-3 flex items-center gap-3">
        <ProgressBar percent={point.percent} />
        <span className="w-9 text-right text-xs tabular-nums text-[var(--ff-subtle)]">{point.percent}%</span>
      </div>
      <LinkButton href={href} className="mt-4">
        Pick up where you left off
        <ArrowRight className="h-4 w-4" aria-hidden />
      </LinkButton>
    </Panel>
  );
}
