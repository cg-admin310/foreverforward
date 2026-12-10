// The class's numbers together, on the class Overview: completion, test
// gain, attendance, labs, the hands-on check, headset jobs, and a
// week-by-week line. No names. Plain markup: works in a client component.

import { Download, FileText } from "lucide-react";
import { Panel, buttonClass } from "@/components/network/ui";
import type { ClassProgress } from "@/lib/actions/network/progress";
import { WeekChart } from "@/components/network/progress/week-chart";

const pct = (n: number | null) => (n === null ? "–" : `${Math.round(n)}%`);
const pts = (n: number | null) => (n === null ? "–" : `${n > 0 ? "+" : ""}${Math.round(n)} pts`);
const hrs = (n: number) => (Math.round(n * 10) / 10).toLocaleString("en-US");

function Stat({ value, label, detail }: { value: string; label: string; detail?: string }) {
  return (
    <div className="rounded-lg border border-[var(--ff-line,#D5DBEA)] px-3.5 py-3">
      <p className="text-2xl font-bold tabular-nums tracking-tight">{value}</p>
      <p className="mt-0.5 text-sm font-medium">{label}</p>
      {detail && <p className="mt-0.5 text-xs text-[var(--ff-muted)]">{detail}</p>}
    </div>
  );
}

export function ClassRollupPanel({
  classId,
  progress,
  canDownloadCsv,
}: {
  classId: string;
  progress: ClassProgress;
  /** Org admins (and staff): the per-learner file. */
  canDownloadCsv: boolean;
}) {
  const r = progress.rollup;
  const tests = progress.hasPretest && progress.hasPosttest;
  return (
    <Panel className="p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-semibold">Class progress</h2>
          <p className="mt-1 text-sm text-[var(--ff-muted)]">The class together, as of now. No names, so it is safe to share.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a href={`/api/network/class-progress/${classId}?format=pdf`} download className={buttonClass("outline", "sm")}>
            <FileText className="h-4 w-4" aria-hidden />
            Summary (PDF)
          </a>
          {canDownloadCsv && (
            <a href={`/api/network/class-progress/${classId}?format=csv`} download className={buttonClass("outline", "sm")}>
              <Download className="h-4 w-4" aria-hidden />
              Learners (CSV)
            </a>
          )}
        </div>
      </div>

      {r.learners === 0 ? (
        <p className="mt-4 text-sm text-[var(--ff-muted)]">No learners yet. The numbers fill in once people join and start.</p>
      ) : (
        <>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            <Stat value={pct(r.completionRate)} label="Finished the course" detail={`${r.completed} of ${r.learners} learners. Average ${pct(r.avgPercent)} done.`} />
            {tests && (
              <Stat
                value={pts(r.avgGain)}
                label="Average gain, pre to post"
                detail={
                  r.paired
                    ? `${pct(r.avgPre)} before, ${pct(r.avgPost)} after. ${r.paired} took both tests.`
                    : "Nobody has taken both tests yet."
                }
              />
            )}
            <Stat
              value={pct(r.attendanceRate)}
              label="Attendance"
              detail={
                r.sessionsHeld
                  ? `Present or late for ${r.attendancePresent} of ${r.attendanceMarks} marks, over ${r.sessionsHeld} ${r.sessionsHeld === 1 ? "session" : "sessions"}.`
                  : "No attendance taken yet."
              }
            />
            <Stat
              value={pct(r.labsFinishedRate)}
              label="Labs finished"
              detail={r.labsTotal ? `${r.labsFinished} of ${r.labsTotal}. ${r.labsSkipped} skipped.` : "This course has no labs."}
            />
            {r.handsOnPassed !== null && (
              <Stat value={`${r.handsOnPassed} of ${r.learners}`} label="Passed the hands-on check" />
            )}
            <Stat
              value={String(r.headsetJobs)}
              label="Headset jobs confirmed"
              detail={`${r.headsetLearners} ${r.headsetLearners === 1 ? "learner" : "learners"}.`}
            />
            <Stat value={hrs(r.attendedHours + r.taskHours)} label="Hours of learning" detail={`${hrs(r.attendedHours)} in class, ${hrs(r.taskHours)} on their own.`} />
            <Stat value={String(r.certificates)} label="Certificates" detail={r.nextStepAsked ? `${r.nextStepAsked} asked for the next step.` : undefined} />
            <Stat value={String(r.inactive14)} label="Quiet for two weeks" detail="Not finished, and no activity in 14 days." />
          </div>

          <h3 className="mb-3 mt-6 text-sm font-semibold">Week by week</h3>
          <WeekChart weeks={r.weeks} />
        </>
      )}
    </Panel>
  );
}
