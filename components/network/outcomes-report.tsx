// The outcomes report, shown the same way on an organization's outcomes page
// and on Forever Forward's staff outcomes page. Server component: plain
// markup, no browser code. The filter bar is a GET form, so filters live in
// the URL and every download link carries the same filters.

import { Download, FileText } from "lucide-react";
import { Panel, Pill } from "@/components/network/ui";
import {
  FEWER_THAN_5,
  OUTCOME_DEFINITIONS,
  type CountItem,
  type FilterOptions,
  type OutcomeFilters,
  type OutcomesReport,
} from "@/lib/network/outcomes-core";
import { WeekChart } from "@/components/network/progress/week-chart";
import { cn } from "@/lib/utils";

const count = (n: number) => n.toLocaleString("en-US");
const pct = (n: number | null) => (n === null ? "–" : `${Math.round(n)}%`);
const pts = (n: number | null) => (n === null ? "–" : `${n > 0 ? "+" : ""}${Math.round(n)} pts`);
const hrs = (n: number) => (Math.round(n * 10) / 10).toLocaleString("en-US");
const group = (n: number | null) => (n === null ? FEWER_THAN_5 : count(n));

/* --------------------------------------------------------------------------
 * Filters
 * ------------------------------------------------------------------------ */

const selectClass =
  "w-full rounded-lg border border-[#C2CADD] bg-white ff-light px-3 py-2 text-[15px] text-[#0F1E45] focus:border-[#0F1E45] focus:outline-none";

export function OutcomesFilterBar({
  action,
  filters,
  options,
  showOrg,
  hidden = {},
}: {
  action: string;
  filters: OutcomeFilters;
  options: FilterOptions;
  showOrg: boolean;
  hidden?: Record<string, string>;
}) {
  return (
    <form method="get" action={action} className="rounded-xl border border-[#D5DBEA] bg-white ff-light p-4">
      {Object.entries(hidden).map(([k, v]) => (
        <input key={k} type="hidden" name={k} value={v} />
      ))}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[repeat(auto-fit,minmax(160px,1fr))]">
        {showOrg && (
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Organization</span>
            <select name="org" defaultValue={filters.orgId ?? ""} className={selectClass}>
              <option value="">All organizations</option>
              {options.orgs.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Course</span>
          <select name="course" defaultValue={filters.courseId ?? ""} className={selectClass}>
            <option value="">All courses</option>
            {options.courses.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">Class</span>
          <select
            name="class"
            defaultValue={filters.cohortId ?? ""}
            className={selectClass}
            disabled={options.classes.length === 0}
          >
            <option value="">{options.classes.length ? "All classes" : showOrg ? "Pick an org or course first" : "No classes yet"}</option>
            {options.classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">From</span>
          <input type="date" name="from" defaultValue={filters.from ?? ""} className={selectClass} />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium">To</span>
          <input type="date" name="to" defaultValue={filters.to ?? ""} className={selectClass} />
        </label>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="submit"
          className="inline-flex items-center rounded-lg bg-[#0F1E45] ff-dark px-4 py-2 text-sm font-semibold text-white hover:opacity-90"
        >
          Show
        </button>
        <a href={action + (hidden.tab ? `?tab=${encodeURIComponent(hidden.tab)}` : "")} className="px-2 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]">
          Clear
        </a>
        <span className="text-xs text-[var(--ff-subtle)]">Dates are UTC days and include both ends.</span>
      </div>
    </form>
  );
}

export function OutcomesDownloads({ csvHref, pdfHref }: { csvHref: string; pdfHref: string }) {
  const cls =
    "inline-flex items-center gap-1.5 rounded-lg border border-[#C2CADD] bg-white ff-light px-3.5 py-2 text-sm font-semibold text-[#0F1E45] hover:border-[#0F1E45]/50";
  return (
    <div className="flex flex-wrap gap-2">
      <a href={csvHref} className={cls} download>
        <Download className="h-4 w-4" aria-hidden />
        Download CSV
      </a>
      <a href={pdfHref} className={cls} download>
        <FileText className="h-4 w-4" aria-hidden />
        Download summary (PDF)
      </a>
    </div>
  );
}

/* --------------------------------------------------------------------------
 * Pieces
 * ------------------------------------------------------------------------ */

function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <Panel className="p-4">
      <p className="text-sm text-[var(--ff-subtle)]">{label}</p>
      <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F1E45]">{value}</p>
      {note && <p className="mt-0.5 text-xs text-[var(--ff-subtle)]">{note}</p>}
    </Panel>
  );
}

function Section({ id, title, blurb, children }: { id: string; title: string; blurb?: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-3">
      <div>
        <h2 id={id} className="text-lg font-bold text-[#0F1E45]">
          {title}
        </h2>
        {blurb && <p className="text-sm text-[var(--ff-muted)]">{blurb}</p>}
      </div>
      {children}
    </section>
  );
}

function Lines({ rows }: { rows: { label: string; value: string; muted?: boolean }[] }) {
  return (
    <dl className="divide-y divide-[#E9EDF6]">
      {rows.map((r) => (
        <div key={r.label} className="flex items-baseline justify-between gap-4 py-1.5 text-[15px]">
          <dt className={cn("text-[#26345F]", r.muted && "text-[var(--ff-subtle)]")}>{r.label}</dt>
          <dd className={cn("shrink-0 tabular-nums font-semibold", r.muted && "font-normal italic text-[var(--ff-subtle)]")}>{r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function CountList({ items }: { items: CountItem[] }) {
  if (items.length === 0) return <p className="text-sm text-[var(--ff-subtle)]">No answers yet.</p>;
  return <Lines rows={items.map((i) => ({ label: i.label, value: group(i.count), muted: i.count === null }))} />;
}

/* --------------------------------------------------------------------------
 * The report
 * ------------------------------------------------------------------------ */

export function OutcomesReportView({
  report: r,
  comments,
  demographicsOff,
}: {
  report: OutcomesReport;
  /** Org view only: adult survey comments. Leave undefined in the staff view. */
  comments?: { courseTitle: string; comment: string; createdAt: string }[];
  /** Org view: the org doesn't ask the optional questions. */
  demographicsOff?: boolean;
}) {
  const objectives = r.objectives.filter((o) => o.paired > 0 || o.finalTakers > 0);
  const multiCourse = new Set(objectives.map((o) => o.courseId)).size > 1;

  return (
    <div className="space-y-10">
      <Section id="summary" title="Summary">
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          <Stat label="Learners in this report" value={count(r.learners.inReport)} note={`${count(r.learners.people)} people`} />
          <Stat label="Enrolled" value={count(r.learners.enrolled)} />
          <Stat label="Active, 30 days" value={count(r.learners.active30)} />
          <Stat label="Finished" value={count(r.learners.completed)} />
          <Stat label="Completion rate" value={pct(r.learners.completionRate)} />
          <Stat label="Certificates" value={count(r.learners.certificates)} />
        </div>
      </Section>

      <Section
        id="tests"
        title="Skill gain"
        blurb="Pre-test and post-test, for learners who took both. Each person is compared with themselves."
      >
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <Stat label="Took both tests" value={count(r.tests.paired)} />
          <Stat label="Avg. pre-test" value={pct(r.tests.avgPre)} />
          <Stat label="Avg. post-test" value={pct(r.tests.avgPost)} />
          <Stat label="Avg. gain" value={pts(r.tests.avgGain)} />
          <Stat label="Gained" value={pct(r.tests.gainedShare)} note="Share who scored higher" />
        </div>
        {objectives.length > 0 ? (
          <Panel className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-[15px]">
              <caption className="sr-only">Skill gain by objective</caption>
              <thead>
                <tr className="border-b border-[#D5DBEA] text-sm text-[var(--ff-subtle)]">
                  <th scope="col" className="px-4 py-2.5 text-left font-medium">
                    Objective
                  </th>
                  {["Took both", "Pre", "Post", "Gain", "Final exam", "Final"].map((h) => (
                    <th key={h} scope="col" className="whitespace-nowrap px-3 py-2.5 text-right font-medium">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {objectives.map((o) => (
                  <tr key={`${o.courseId}:${o.key}`} className="border-b border-[#E9EDF6] last:border-0">
                    <th scope="row" className="max-w-[420px] px-4 py-2.5 text-left font-normal">
                      <span className="block">{o.text ?? o.key}</span>
                      <span className="block text-xs text-[var(--ff-subtle)]">
                        {[multiCourse ? o.courseTitle : null, o.chapter, o.key].filter(Boolean).join(" · ")}
                      </span>
                    </th>
                    <td className="px-3 py-2.5 text-right tabular-nums">{count(o.paired)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{pct(o.pre)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{pct(o.post)}</td>
                    <td className="px-3 py-2.5 text-right font-semibold tabular-nums">{pts(o.gain)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{count(o.finalTakers)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{pct(o.final)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        ) : (
          <p className="text-sm text-[var(--ff-subtle)]">Per-objective numbers show up once learners take tests tagged to objectives.</p>
        )}
      </Section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Section id="final" title="Final exam">
          <Panel className="p-4">
            <Lines
              rows={[
                { label: "Took it", value: count(r.finalExam.takers) },
                { label: "Passed", value: pct(r.finalExam.passRate) },
                {
                  label: "Average tries",
                  value: r.finalExam.avgAttempts === null ? "–" : (Math.round(r.finalExam.avgAttempts * 10) / 10).toString(),
                },
              ]}
            />
          </Panel>
        </Section>
        <Section id="hours" title="Hours" blurb="Class time and self-paced time are kept apart.">
          <Panel className="p-4">
            <Lines
              rows={[
                { label: "Attended hours (classes)", value: hrs(r.hours.attendedHours) },
                { label: "Sessions held", value: count(r.hours.sessionsHeld) },
                { label: "Learners who attended a session", value: count(r.hours.learnersAttended) },
                ...(r.trend
                  ? [
                      {
                        label: "Attendance rate",
                        value: r.trend.attendanceMarks
                          ? `${pct(r.trend.attendanceRate)} (${count(r.trend.attendancePresent)} of ${count(r.trend.attendanceMarks)} marks)`
                          : "–",
                      },
                    ]
                  : []),
                { label: "Time on task (self-paced hours)", value: hrs(r.hours.taskHours) },
              ]}
            />
          </Panel>
        </Section>
      </div>

      {r.trend?.weeks && r.trend.weeks.length > 0 && (
        <Section
          id="weeks"
          title="Week by week"
          blurb="Learners active each week, and the weeks a class session was held. The latest weeks in the dates you picked."
        >
          <Panel className="p-4">
            <WeekChart weeks={r.trend.weeks} />
          </Panel>
        </Section>
      )}

      {r.practice && (
        <Section
          id="practice"
          title="Practice and proof"
          blurb="What learners did beyond finishing steps: labs, headset jobs, the hands-on check, and who wants to keep going."
        >
          <Panel className="p-4">
            <Lines
              rows={[
                {
                  label: "Labs finished",
                  value: r.practice.labsTotal ? `${count(r.practice.labsFinished)} of ${count(r.practice.labsTotal)}` : "–",
                },
                { label: "Labs skipped", value: count(r.practice.labsSkipped) },
                {
                  label: "Headset jobs confirmed",
                  value: `${count(r.practice.headsetJobs)} (${count(r.practice.headsetLearners)} ${
                    r.practice.headsetLearners === 1 ? "learner" : "learners"
                  })`,
                },
                {
                  label: "Hands-on check passed",
                  value: r.practice.handsOnOffered
                    ? `${count(r.practice.handsOnPassed)} of ${count(r.practice.handsOnOffered)}`
                    : "–",
                },
                { label: "Asked for the next step", value: count(r.practice.nextStepAsked) },
              ]}
            />
          </Panel>
        </Section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <Section id="survey" title="Survey" blurb="End-of-course ratings, 1 to 5.">
          <Panel className="p-4">
            <Lines
              rows={[
                { label: "Responses", value: count(r.survey.responses) },
                ...r.survey.items.map((i) => ({
                  label: i.label,
                  value: i.average === null ? "–" : `${i.average.toFixed(1)} of 5`,
                })),
              ]}
            />
          </Panel>
          {comments && (
            <Panel className="p-4">
              <p className="text-sm font-semibold">Comments</p>
              <p className="text-xs text-[var(--ff-subtle)]">From adult learners only. Names are never shown.</p>
              {comments.length === 0 ? (
                <p className="mt-2 text-sm text-[var(--ff-subtle)]">No comments yet.</p>
              ) : (
                <ul className="mt-2 max-h-[360px] space-y-2 overflow-y-auto">
                  {comments.map((c, i) => (
                    <li key={i} className="rounded-lg bg-[#F0F3FA] ff-light px-3 py-2 text-[15px]">
                      <span className="block whitespace-pre-line">{c.comment}</span>
                      <span className="mt-1 block text-xs text-[var(--ff-subtle)]">
                        {c.courseTitle},{" "}
                        {new Date(c.createdAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Panel>
          )}
        </Section>

        <Section id="followups" title="Follow-ups" blurb="What happened next, 30 and 90 days after finishing.">
          <Panel className="overflow-x-auto">
            <table className="w-full min-w-[460px] text-[15px]">
              <caption className="sr-only">Follow-up answers</caption>
              <thead>
                <tr className="border-b border-[#D5DBEA] text-sm text-[var(--ff-subtle)]">
                  <th scope="col" className="px-4 py-2.5 text-left font-medium" />
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    30 days
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    90 days
                  </th>
                </tr>
              </thead>
              <tbody>
                {(
                  [
                    ["Due", "due"],
                    ["Recorded", "recorded"],
                    ["In more training", "inTraining"],
                    ["Earned a credential", "credential"],
                    ["Working in IT", "employedIt"],
                    ["In school", "inSchool"],
                  ] as const
                ).map(([label, key]) => (
                  <tr key={key} className="border-b border-[#E9EDF6] last:border-0">
                    <th scope="row" className="px-4 py-2 text-left font-normal">
                      {label}
                    </th>
                    {r.followups.map((f) => (
                      <td key={f.checkpoint} className="px-3 py-2 text-right tabular-nums">
                        {count(f[key])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </Section>
      </div>

      <Section
        id="served"
        title="Who was served"
        blurb="Each person counted once. Groups of fewer than 5 are never shown as a number."
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <Panel className="p-4">
            <p className="mb-1 text-sm font-semibold">Age when they signed up</p>
            <CountList items={r.ageBands} />
          </Panel>
          {r.demographics ? (
            <>
              <Panel className="p-4 lg:col-span-2">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold">Adults who chose to answer</p>
                  <Pill>{group(r.demographics.respondents)}</Pill>
                </div>
                <div className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
                  {r.demographics.questions.map((q) => (
                    <div key={q.key}>
                      <p className="mb-0.5 text-sm text-[var(--ff-subtle)]">{q.label}</p>
                      <CountList items={q.items} />
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs text-[var(--ff-subtle)]">
                  Optional answers from members 18 and over. Some people pick more than one race or group, so those lists
                  add up to more than the people who answered.
                </p>
              </Panel>
            </>
          ) : (
            <Panel className="p-4 text-sm text-[var(--ff-muted)] lg:col-span-2">
              {demographicsOff
                ? "Your organization doesn't ask the optional demographic questions. Turn them on in Site & branding if your funders need them. Only members 18 and over are asked."
                : "No organization in this report asks the optional demographic questions."}
            </Panel>
          )}
        </div>
      </Section>

      {(r.undated.completions > 0 || r.undated.steps > 0) && (
        <Section id="undated" title="Before dates were kept">
          <Panel className="p-4">
            <Lines
              rows={[
                { label: "Finished courses with no finish date", value: count(r.undated.completions) },
                { label: "Finished steps with no date", value: count(r.undated.steps) },
              ]}
            />
            <p className="mt-2 text-xs text-[var(--ff-subtle)]">Left out of time-based numbers. They still count as finished with no dates chosen.</p>
          </Panel>
        </Section>
      )}

      <Section id="explained" title="What the numbers mean">
        <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2">
          {OUTCOME_DEFINITIONS.map((d) => (
            <div key={d.term}>
              <dt className="font-semibold text-[#0F1E45]">{d.term}</dt>
              <dd className="mt-0.5 text-sm text-[var(--ff-muted)]">{d.body}</dd>
            </div>
          ))}
        </dl>
        <p className="text-sm text-[var(--ff-subtle)]">
          A dash means there&apos;s nothing to average yet. Small groups swing a lot, so read a class with a handful of
          learners as a signal, not a result.
        </p>
      </Section>
    </div>
  );
}
