"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Award, UserPlus } from "lucide-react";
import { removeFromClass } from "@/lib/actions/network/cohorts";
import { attempt } from "@/lib/network/report-error";
import { orgPath } from "@/lib/network/constants";
import { WAITING_LABEL, type ChapterState, type ClassDashboard, type LearnerRow } from "@/lib/network/cohorts";
import { Button, EmptyState, Notice, Pill, buttonClass, formatDay, useConfirm } from "@/components/network/ui";
import { LearnerAccess } from "@/components/network/cohorts/learner-access";
import { useXrState } from "@/components/network/cohorts/use-xr-state";
import { LearnerSteps } from "@/components/network/cohorts/learner-steps";
import { PaperPretest } from "@/components/network/cohorts/paper-pretest";
import { cn } from "@/lib/utils";

const STATE_LABEL: Record<ChapterState, string> = {
  done: "Done",
  in_progress: "In progress",
  not_started: "Not started",
  locked: "Locked",
};

const STATE_CLASS: Record<ChapterState, string> = {
  done: "bg-[#2F7A36] border-[#2F7A36]",
  in_progress: "bg-[#E8C766] border-[#F2A93B]",
  not_started: "bg-white ff-light border-[#CFCBC0]",
  locked: "bg-[#E3E8F3] ff-light border-[#E3E8F3] [background-image:repeating-linear-gradient(45deg,transparent,transparent_3px,#C2CADD_3px,#C2CADD_4px)]",
};

function Cell({ state, chapter }: { state: ChapterState; chapter: string }) {
  return (
    <span
      className={cn("inline-block h-4 w-4 rounded-[4px] border", STATE_CLASS[state])}
      title={`${chapter}: ${STATE_LABEL[state]}`}
      role="img"
      aria-label={`${chapter}: ${STATE_LABEL[state]}`}
    />
  );
}

const pctText = (v: number | null) => (v === null ? "–" : `${v}%`);
const hours = (minutes: number) => (minutes ? `${Math.round((minutes / 60) * 10) / 10}` : "–");

/** How often the Learners tab rechecks headsets and agreements (the Headsets tab is live). */
const XR_POLL_MS = 15000;

export function LearnersTab({
  orgId,
  data,
  onAdd,
  xrEnabled = false,
  onGiveHeadset,
}: {
  orgId: string;
  data: ClassDashboard;
  onAdd: () => void;
  /** The org has headsets on: show the Headset column. */
  xrEnabled?: boolean;
  /** Opens the Headsets tab with this learner picked to get a headset. */
  onGiveHeadset?: (enrollmentId: string) => void;
}) {
  const router = useRouter();
  const [confirm, confirmDialog] = useConfirm();
  const xr = useXrState(orgId, data.cohort.id, { pollMs: XR_POLL_MS, enabled: xrEnabled });
  const signed = new Set(xr.state?.signed ?? []);
  const needsGuardian = new Set(xr.state?.needsGuardian ?? []);
  const headsetOf = new Map((xr.state?.devices ?? []).map((d) => [d.assignedEnrollmentId, d.name]));
  const [onlyStuck, setOnlyStuck] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [stepsFor, setStepsFor] = useState<string | null>(null);
  const [paperOpen, setPaperOpen] = useState(false);

  const stuck = data.learners.filter((l) => l.stuck);
  const rows = onlyStuck ? stuck : data.learners;
  const { course } = data;

  const remove = async (l: LearnerRow) => {
    const ok = await confirm({
      title: `Take ${l.name} out of this class?`,
      body: "They keep their progress and can finish at their own pace.",
      confirmLabel: "Take out of class",
      tone: "danger",
    });
    if (!ok) return;
    setBusyId(l.enrollmentId);
    setError(null);
    const res = await attempt(() => removeFromClass(orgId, data.cohort.id, l.enrollmentId));
    setBusyId(null);
    if (!res.success) {
      setError(res.error ?? "Could not take them out of the class. Check your connection and try again.");
      return;
    }
    router.refresh();
  };

  if (data.learners.length === 0) {
    return (
      <EmptyState
        title="No learners yet"
        body="Paste a class list, or share the join code from the Overview."
        icon={UserPlus}
        action={<Button onClick={onAdd}>Add learners</Button>}
      />
    );
  }

  return (
    <div className="space-y-4">
      {confirmDialog}
      {stepsFor && (
        <LearnerSteps orgId={orgId} classId={data.cohort.id} enrollmentId={stepsFor} onClose={() => setStepsFor(null)} />
      )}
      {paperOpen && (
        <PaperPretest orgId={orgId} classId={data.cohort.id} courseId={course.id} onClose={() => setPaperOpen(false)} />
      )}
      {error && <Notice>{error}</Notice>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--ff-muted)]">
          {(Object.keys(STATE_LABEL) as ChapterState[])
            .filter((s) => s !== "locked" || data.cohort.pacing === "by_session")
            .map((s) => (
              <span key={s} className="flex items-center gap-1.5">
                <Cell state={s} chapter="Key" />
                {STATE_LABEL[s]}
              </span>
            ))}
        </div>
        <label className="flex cursor-pointer items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={onlyStuck}
            onChange={(e) => setOnlyStuck(e.target.checked)}
            className="h-4 w-4 accent-[var(--org-ink)]"
          />
          Only stuck learners ({stuck.length})
        </label>
      </div>
      <p className="text-sm text-[var(--ff-subtle)]">
        Stuck means no activity for a week while in progress, or two tries at the final without a pass. Journals and
        reflections stay private and aren&apos;t shown here.
        Learners who can&apos;t sign in yet show why instead. Record opens one learner&apos;s whole progress on a page
        you can print or save as a PDF.
        {course.hasPretest && data.learners.some((l) => l.pretest === null) && (
          <>
            {" "}
            Some took the pre-test on paper?{" "}
            <button
              type="button"
              onClick={() => setPaperOpen(true)}
              className="font-semibold text-[#0F1E45] underline underline-offset-4 [@media(pointer:coarse)]:min-h-11"
            >
              Enter paper pre-tests
            </button>
          </>
        )}
      </p>

      {rows.length === 0 ? (
        <p className="text-sm text-[var(--ff-muted)]">Nobody is stuck right now.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[var(--ff-line)] bg-white ff-light">
          <table className="w-full min-w-[860px] text-left text-sm">
            <thead>
              <tr className="border-b border-[var(--ff-line)] text-[var(--ff-subtle)]">
                <th className="sticky left-0 z-10 bg-white ff-light px-4 py-2.5 font-medium">Learner</th>
                <th className="px-2 py-2.5 font-medium">
                  <span className="sr-only">Chapters</span>
                  <span className="flex gap-1" aria-hidden>
                    {data.chapters.map((c, i) => (
                      <span key={c.id} title={c.title} className="w-4 text-center text-xs tabular-nums">
                        {i + 1}
                      </span>
                    ))}
                  </span>
                </th>
                <th className="px-3 py-2.5 text-right font-medium">Done</th>
                {course.hasPretest && <th className="px-3 py-2.5 text-right font-medium">Pre</th>}
                {course.hasPosttest && <th className="px-3 py-2.5 text-right font-medium">Post</th>}
                {course.hasPretest && course.hasPosttest && <th className="px-3 py-2.5 text-right font-medium">Gain</th>}
                {course.hasFinal && <th className="px-3 py-2.5 font-medium">Final</th>}
                <th className="px-3 py-2.5 text-right font-medium">Hours</th>
                <th className="px-3 py-2.5 font-medium">Last active</th>
                {xrEnabled && <th className="px-3 py-2.5 font-medium">Headset</th>}
                <th className="px-3 py-2.5">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((l) => (
                <tr key={l.enrollmentId} className="border-b border-[var(--ff-line-soft)] align-top last:border-0">
                  <td className="sticky left-0 z-10 bg-white ff-light px-4 py-2.5">
                    <p className="font-medium">{l.name}</p>
                    <p className="text-[var(--ff-muted)]">{l.email}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {l.stuck && (
                        <Pill tone="bad" className="whitespace-normal">
                          Stuck: {l.stuckReason}
                        </Pill>
                      )}
                      {!l.memberActive && (
                        <Pill tone={l.waiting === "off" || l.waiting === "guardian_declined" ? "bad" : "warn"}>
                          {l.waiting ? WAITING_LABEL[l.waiting] : "Hasn't joined yet"}
                        </Pill>
                      )}
                      {l.access === "awaiting_payment" && <Pill tone="warn">Waiting for payment</Pill>}
                      {l.status === "completed" && <Pill tone="good">Finished</Pill>}
                    </div>
                    {!l.memberActive && <LearnerAccess orgId={orgId} classId={data.cohort.id} learner={l} />}
                  </td>
                  <td className="px-2 py-3">
                    <span className="flex gap-1">
                      {l.chapters.map((state, i) => (
                        <Cell key={data.chapters[i]?.id ?? i} state={state} chapter={data.chapters[i]?.title ?? `Chapter ${i + 1}`} />
                      ))}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{l.percent}%</td>
                  {course.hasPretest && <td className="px-3 py-2.5 text-right tabular-nums">{pctText(l.pretest)}</td>}
                  {course.hasPosttest && <td className="px-3 py-2.5 text-right tabular-nums">{pctText(l.posttest)}</td>}
                  {course.hasPretest && course.hasPosttest && (
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      {l.gain === null ? "–" : `${l.gain > 0 ? "+" : ""}${l.gain}`}
                    </td>
                  )}
                  {course.hasFinal && (
                    <td className="px-3 py-2.5">
                      {l.final ? (
                        <span className="whitespace-nowrap">
                          <span className="tabular-nums">{pctText(l.final.best)}</span>{" "}
                          <span className={l.final.passed ? "text-[#27562A]" : "text-[#96291A]"}>
                            {l.final.passed ? "passed" : "not yet"}
                          </span>
                          <span className="block text-xs text-[var(--ff-subtle)]">
                            {l.final.attempts} {l.final.attempts === 1 ? "try" : "tries"}
                          </span>
                        </span>
                      ) : (
                        "–"
                      )}
                    </td>
                  )}
                  <td className="px-3 py-2.5 text-right tabular-nums">{hours(l.attendedMinutes)}</td>
                  <td className="whitespace-nowrap px-3 py-2.5 text-[var(--ff-muted)]">
                    {l.lastActivityAt ? formatDay(l.lastActivityAt) : "Not yet"}
                  </td>
                  {xrEnabled && (
                    <td className="px-3 py-2.5">
                      <HeadsetCell
                        loading={!xr.state}
                        signed={signed.has(l.enrollmentId)}
                        needsGuardian={needsGuardian.has(l.enrollmentId)}
                        headset={headsetOf.get(l.enrollmentId) ?? null}
                        name={l.name}
                        onGive={onGiveHeadset ? () => onGiveHeadset(l.enrollmentId) : undefined}
                      />
                    </td>
                  )}
                  <td className="whitespace-nowrap px-3 py-2 text-right">
                    {l.status === "completed" && (
                      <a
                        href={`/api/network/certificate/${l.enrollmentId}`}
                        download
                        className={buttonClass("ghost", "sm")}
                      >
                        <Award className="h-4 w-4" aria-hidden />
                        Certificate<span className="sr-only"> for {l.name}</span>
                      </a>
                    )}{" "}
                    <Link
                      href={orgPath(
                        data.orgSlug,
                        `manage/courses/${data.course.id}/classes/${data.cohort.id}/learners/${l.enrollmentId}`
                      )}
                      className={buttonClass("outline", "sm")}
                    >
                      Record<span className="sr-only"> for {l.name}</span>
                    </Link>{" "}
                    <Button variant="outline" size="sm" onClick={() => setStepsFor(l.enrollmentId)}>
                      Steps
                    </Button>{" "}
                    <Button variant="ghost" size="sm" busy={busyId === l.enrollmentId} onClick={() => remove(l)}>
                      Remove
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

/** Headset agreement and the headset they have, if any. */
function HeadsetCell({
  loading,
  signed,
  needsGuardian,
  headset,
  name,
  onGive,
}: {
  loading: boolean;
  signed: boolean;
  /** Under 18 without a guardian's OK yet: no headset until they say yes. */
  needsGuardian: boolean;
  headset: string | null;
  name: string;
  onGive?: () => void;
}) {
  if (loading) return <span className="text-[var(--ff-subtle)]">–</span>;
  return (
    <div className="flex flex-col items-start gap-1">
      {signed ? <Pill tone="good">Signed</Pill> : <Pill>Not signed</Pill>}
      {headset ? (
        <span className="whitespace-nowrap text-[var(--ff-muted)]">Has {headset}</span>
      ) : signed && needsGuardian ? (
        <span className="whitespace-nowrap text-xs text-[#6B4F0A]">Needs a guardian&apos;s OK</span>
      ) : (
        signed &&
        onGive && (
          <Button variant="ghost" size="sm" className="-ml-3" onClick={onGive}>
            Give headset<span className="sr-only"> to {name}</span>
          </Button>
        )
      )}
    </div>
  );
}
