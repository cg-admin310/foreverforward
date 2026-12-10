// One learner's progress, in plain words: chapters, time and attendance,
// tests by objective, labs, missions, the hands-on check, headset jobs and
// the certificate. Shown to the people who run their class (the record page)
// and to the learner (My progress on their course page). Plain markup, no
// browser code. Reflections and journals are never part of it.

import Link from "next/link";
import type { LearnerRecord } from "@/lib/actions/network/progress";
import { LAB_STATE_LABEL, type LabState } from "@/lib/network/progress-shared";
import { cn } from "@/lib/utils";

type Tone = "light" | "stage";

const TONE = {
  light: {
    muted: "text-[var(--ff-muted)]",
    subtle: "text-[var(--ff-subtle)]",
    line: "border-[var(--ff-line,#D5DBEA)]",
    card: "rounded-lg border border-[var(--ff-line,#D5DBEA)] bg-white ff-light",
    track: "bg-[#E3E8F3]",
    fill: "bg-[#2F7A36]",
    link: "font-semibold text-[#0F1E45] underline underline-offset-4",
    good: "bg-[#E6F2E4] text-[#27562A]",
    warn: "bg-[#FBF0D6] text-[#6B4F0A]",
    plain: "bg-[#EEF1F8] text-[#26345F]",
  },
  stage: {
    muted: "text-[var(--stage-muted)]",
    subtle: "text-[var(--stage-muted)]",
    line: "border-[var(--stage-line)]",
    card: "rounded-xl border border-[var(--stage-line)] bg-[var(--stage-panel)]",
    track: "bg-[var(--stage-line)]",
    fill: "bg-[var(--stage-signal)]",
    link: "font-semibold text-[var(--stage-signal)] underline-offset-4 hover:underline",
    good: "border border-[var(--stage-signal)] text-[var(--stage-signal)]",
    warn: "border border-[var(--stage-line)] text-[var(--stage-text)]",
    plain: "border border-[var(--stage-line)] text-[var(--stage-muted)]",
  },
} as const;

const pct = (n: number | null) => (n === null ? "–" : `${n}%`);
const pts = (n: number | null) => (n === null ? "–" : `${n > 0 ? "+" : ""}${n} points`);
const hours = (minutes: number) => `${Math.round((minutes / 60) * 10) / 10}`;
const ratio = (a: { score: number; total: number } | null) => (a ? `${a.score} of ${a.total}` : "–");
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

const LAB_TONE: Record<LabState, "good" | "warn" | "plain"> = {
  finished: "good",
  headset: "good",
  passed: "good",
  skipped: "warn",
  not_done: "plain",
};

function Tag({ tone, kind, children }: { tone: Tone; kind: "good" | "warn" | "plain"; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium", TONE[tone][kind])}>{children}</span>
  );
}

function Row({ tone, label, children }: { tone: Tone; label: string; children: React.ReactNode }) {
  return (
    <div className={cn("flex items-baseline justify-between gap-4 border-b py-1.5 text-sm last:border-0", TONE[tone].line)}>
      <dt className={TONE[tone].muted}>{label}</dt>
      <dd className="text-right font-medium tabular-nums">{children}</dd>
    </div>
  );
}

function Section({ tone, title, children }: { tone: Tone; title: string; children: React.ReactNode }) {
  return (
    <section className={cn("break-inside-avoid p-4 sm:p-5", TONE[tone].card)}>
      <h3 className="mb-2 font-semibold">{title}</h3>
      {children}
    </section>
  );
}

export function ProgressRecordView({
  data,
  audience,
  tone = "light",
  learnHref,
}: {
  data: LearnerRecord;
  /** "learner": their own page, in "you" words, with ways back to skipped labs. */
  audience: "staff" | "learner";
  tone?: Tone;
  /** The learner's course player, for links back to a lab (learner only). */
  learnHref?: string;
}) {
  const t = TONE[tone];
  const r = data.record;
  const own = audience === "learner";
  const attended = r.attendance.present + r.attendance.late;
  const bothTests = r.tests.pre !== null && r.tests.post !== null;

  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { value: `${r.percent}%`, label: "of the course done" },
          { value: `${r.chaptersDone} of ${r.chapters.length}`, label: "chapters finished" },
          {
            value: hours(r.attendedMinutes + r.taskMinutes),
            label: r.attendedMinutes ? `hours: ${hours(r.attendedMinutes)} in class, ${hours(r.taskMinutes)} on ${own ? "your" : "their"} own` : "hours of learning",
          },
          r.attendance.held > 0
            ? { value: `${attended} of ${r.attendance.held}`, label: "class sessions attended" }
            : { value: r.labs.length ? `${r.labsFinished} of ${r.labs.length}` : "–", label: "labs finished" },
        ].map((s) => (
          <div key={s.label} className={cn("px-4 py-3", t.card)}>
            <p className="text-2xl font-bold tabular-nums tracking-tight">{s.value}</p>
            <p className={cn("mt-0.5 text-sm", t.muted)}>{s.label}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Section tone={tone} title="Chapters">
          <ol className="space-y-2.5">
            {r.chapters.map((c, i) => (
              <li key={c.id}>
                <div className="flex items-baseline justify-between gap-3 text-sm">
                  <span>
                    {i + 1}. {c.title}
                  </span>
                  <span className={cn("shrink-0 tabular-nums", t.muted)}>
                    {c.done} of {c.total}
                  </span>
                </div>
                <div
                  className={cn("mt-1 h-1.5 overflow-hidden rounded-full", t.track)}
                  role="progressbar"
                  aria-label={`${c.title}: ${c.done} of ${c.total} steps`}
                  aria-valuemin={0}
                  aria-valuemax={c.total}
                  aria-valuenow={c.done}
                >
                  <div className={cn("h-full rounded-full", t.fill)} style={{ width: `${c.total ? Math.round((c.done / c.total) * 100) : 0}%` }} />
                </div>
              </li>
            ))}
          </ol>
        </Section>

        <Section tone={tone} title="Tests">
          {!data.hasPretest && !data.hasPosttest && !data.hasFinal ? (
            <p className={cn("text-sm", t.muted)}>This course has no tests.</p>
          ) : (
            <>
              {bothTests ? (
                <div className="mb-3 space-y-2">
                  {(
                    [
                      ["Before the course", r.tests.pre as number],
                      ["After the course", r.tests.post as number],
                    ] as const
                  ).map(([label, value]) => (
                    <div key={label}>
                      <div className="flex items-baseline justify-between text-sm">
                        <span className={t.muted}>{label}</span>
                        <span className="font-semibold tabular-nums">{value}%</span>
                      </div>
                      <div className={cn("mt-1 h-2.5 overflow-hidden rounded-full", t.track)} aria-hidden>
                        <div className={cn("h-full rounded-full", t.fill)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
                      </div>
                    </div>
                  ))}
                  <p className="text-sm font-semibold">
                    {(r.tests.gain as number) > 0
                      ? `Up ${r.tests.gain} points from before the course.`
                      : (r.tests.gain as number) === 0
                        ? "The same score before and after."
                        : `${pts(r.tests.gain)} from before the course.`}
                  </p>
                </div>
              ) : (
                <dl className="mb-1">
                  {data.hasPretest && (
                    <Row tone={tone} label="Before the course (pre-test)">
                      {r.tests.pre === null ? "Not taken yet" : pct(r.tests.pre)}
                    </Row>
                  )}
                  {data.hasPosttest && (
                    <Row tone={tone} label="After the course (post-test)">
                      {r.tests.post === null ? "Not taken yet" : pct(r.tests.post)}
                    </Row>
                  )}
                </dl>
              )}
              {data.hasFinal && (
                <dl>
                  <Row tone={tone} label="Final exam">
                    {r.tests.final
                      ? `${pct(r.tests.final.best)}, ${r.tests.final.passed ? "passed" : "not passed yet"} (${r.tests.final.attempts} ${
                          r.tests.final.attempts === 1 ? "try" : "tries"
                        })`
                      : "Not taken yet"}
                  </Row>
                </dl>
              )}
            </>
          )}
        </Section>
      </div>

      {r.objectives.length > 0 && (
        <Section tone={tone} title={own ? "What you can do now" : "What they can do: right answers by objective"}>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className={cn("border-b", t.line, t.subtle)}>
                  <th className="py-1.5 pr-3 font-medium">Objective</th>
                  <th className="px-2 py-1.5 text-right font-medium">Before</th>
                  <th className="py-1.5 pl-2 text-right font-medium">After</th>
                </tr>
              </thead>
              <tbody>
                {r.objectives.map((o) => (
                  <tr key={o.key} className={cn("border-b align-top last:border-0", t.line)}>
                    <td className="py-1.5 pr-3">
                      {o.text}
                      {o.chapter && <span className={cn("block text-xs", t.subtle)}>{o.chapter}</span>}
                    </td>
                    <td className="whitespace-nowrap px-2 py-1.5 text-right tabular-nums">{ratio(o.pre)}</td>
                    <td className="whitespace-nowrap py-1.5 pl-2 text-right font-semibold tabular-nums">{ratio(o.post)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={cn("mt-2 text-xs", t.subtle)}>Questions answered right, out of the questions asked about each one.</p>
        </Section>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Section tone={tone} title={`Labs: ${r.labsFinished} of ${r.labs.length} finished${r.labsSkipped ? `, ${r.labsSkipped} skipped` : ""}`}>
          {r.labs.length === 0 ? (
            <p className={cn("text-sm", t.muted)}>This course has no labs.</p>
          ) : (
            <ul className="space-y-2 text-sm">
              {r.labs.map((l) => (
                <li key={l.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <span className="min-w-0">{l.title}</span>
                  <span className="flex items-center gap-2">
                    <Tag tone={tone} kind={LAB_TONE[l.state]}>
                      {LAB_STATE_LABEL[l.state]}
                    </Tag>
                    {own && learnHref && l.state === "skipped" && (
                      <Link href={`${learnHref}#${encodeURIComponent(l.id)}`} className={cn("text-sm", t.link)}>
                        Do this lab<span className="sr-only">: {l.title}</span>
                      </Link>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
          {own && r.labsSkipped > 0 && (
            <p className={cn("mt-3 text-xs", t.subtle)}>A lab you skipped and finish later counts as finished.</p>
          )}
        </Section>

        <Section tone={tone} title={`Missions: ${r.missionsDone} of ${r.missions.length} done`}>
          {r.missions.length === 0 ? (
            <p className={cn("text-sm", t.muted)}>This course has no missions.</p>
          ) : (
            <ul className="space-y-2.5 text-sm">
              {r.missions.map((m) => (
                <li key={m.id}>
                  <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="min-w-0">{m.title}</span>
                    <Tag tone={tone} kind={m.done ? "good" : "plain"}>
                      {m.done ? "Done" : m.ticked > 0 || m.answer ? "Started" : "Not done yet"}
                    </Tag>
                  </div>
                  {(m.of > 0 || m.proofPrompt) && (m.done || m.ticked > 0 || m.answer) && (
                    <p className={cn("mt-0.5", t.muted)}>
                      {m.of > 0 && `Ticked ${m.ticked} of ${m.of}. `}
                      {m.proofPrompt && (
                        <>
                          {m.proofPrompt} <span className="font-medium">{m.answer ? `“${m.answer}”` : "No answer yet."}</span>
                        </>
                      )}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Section>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        {r.handsOn && (
          <Section tone={tone} title={r.handsOn.title}>
            <p className="mb-2 text-sm font-semibold">
              {r.handsOn.allPassed
                ? "Passed: every task done in front of an instructor."
                : `${r.handsOn.passed} of ${r.handsOn.tasks.length} tasks passed so far.`}
            </p>
            <ul className="space-y-2 text-sm">
              {r.handsOn.tasks.map((task) => (
                <li key={task.key} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                  <span className="min-w-0 flex-1">{task.text}</span>
                  <Tag tone={tone} kind={task.passed ? "good" : "plain"}>
                    {task.passed === null ? "Not checked yet" : task.passed ? `Passed${task.by ? ` (${task.by})` : ""}` : "Not yet"}
                  </Tag>
                </li>
              ))}
            </ul>
          </Section>
        )}

        {r.headset.jobs.length > 0 && (
          <Section tone={tone} title="Proving Ground headset practice">
            {(
              <>
                <p className="mb-2 text-sm font-semibold">
                  {r.headset.jobs.length} {r.headset.jobs.length === 1 ? "job" : "jobs"} confirmed by an instructor, {r.headset.finished} finished,{" "}
                  {Math.round(r.headset.seconds / 60)} minutes in all.
                </p>
                <ul className="space-y-2 text-sm">
                  {r.headset.jobs.map((j, i) => (
                    <li key={i}>
                      <span className="font-medium">{j.label}</span>
                      <span className={cn("block", t.muted)}>
                        {day(j.at)}. {j.finished ? "Finished" : "Not finished"} in {Math.max(1, Math.round(j.seconds / 60))} min.{" "}
                        {j.mistakes.length ? `Mistakes: ${j.mistakes.join("; ")}.` : "No mistakes."} {j.hints} {j.hints === 1 ? "hint" : "hints"}.
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </Section>
        )}

        <Section tone={tone} title="Time, attendance and certificate">
          <dl>
            <Row tone={tone} label="Started">
              {day(r.enrolledAt)}
            </Row>
            <Row tone={tone} label="Last active">
              {r.lastActivityAt ? day(r.lastActivityAt) : "Not yet"}
            </Row>
            <Row tone={tone} label="Finished">
              {r.completedAt ? day(r.completedAt) : "Not yet"}
            </Row>
            {r.attendance.held > 0 && (
              <Row tone={tone} label="Present / late / excused / absent">
                {r.attendance.present} / {r.attendance.late} / {r.attendance.excused} / {r.attendance.absent}
                {r.attendance.notMarked ? ` (${r.attendance.notMarked} not marked)` : ""}
              </Row>
            )}
            <Row tone={tone} label="Hours in class">
              {hours(r.attendedMinutes)}
            </Row>
            <Row tone={tone} label={own ? "Hours on your own" : "Hours on their own"}>
              {hours(r.taskMinutes)}
            </Row>
            <Row tone={tone} label="Certificate">
              {r.certificate ? (
                <a href={`/api/network/certificate/${r.enrollmentId}`} download className={t.link}>
                  Download ({r.certificate.code})
                </a>
              ) : own ? (
                "When you finish the course"
              ) : (
                "Not yet"
              )}
            </Row>
            {r.nextStepAsked && (
              <Row tone={tone} label="Asked for the next step">
                Yes
              </Row>
            )}
          </dl>
        </Section>
      </div>
    </div>
  );
}
