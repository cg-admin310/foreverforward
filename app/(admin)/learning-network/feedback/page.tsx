import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getStepFeedbackReport } from "@/lib/actions/network/outcomes";
import { EmptyState, Notice, PageHeader, Panel, Pill } from "@/components/network/ui";
import { FeedbackToggle } from "./feedback-toggle";

export const dynamic = "force-dynamic";

// Staff only (getStepFeedbackReport checks). Comments shown here are only
// from learners who were 18 or older when they wrote them.
export default async function StepFeedbackPage() {
  const res = await getStepFeedbackReport();
  const courses = res.data ?? [];
  const withAnswers = courses.filter((c) => c.answers > 0);

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/learning-network/outcomes"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Network outcomes
        </Link>
        <div className="mt-3">
          <PageHeader
            title="Step feedback"
            description={`"Was this step clear?" after each step, for pilot courses. Worst steps first. Comments are from adult learners only.`}
          />
        </div>
      </div>

      {!res.success && <Notice>{res.error ?? "Could not load step feedback."}</Notice>}

      {res.success && (
        <section aria-labelledby="switches" className="space-y-3">
          <div>
            <h2 id="switches" className="text-lg font-bold text-[#0F1E45]">
              Ask after each step
            </h2>
            <p className="text-sm text-[var(--ff-muted)]">Turn it on for a course while you pilot it, then off again.</p>
          </div>
          <Panel className="divide-y divide-[#E9EDF6]">
            {courses.length === 0 && <p className="p-4 text-sm text-[var(--ff-subtle)]">No courses yet.</p>}
            {courses.map((c) => (
              <div key={c.courseId} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="font-semibold">{c.title}</p>
                  <p className="text-sm text-[var(--ff-subtle)]">
                    {[c.ownerName ? `by ${c.ownerName}` : null, `${c.answers.toLocaleString("en-US")} answers`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <FeedbackToggle courseId={c.courseId} title={c.title} enabled={c.collecting} />
              </div>
            ))}
          </Panel>
        </section>
      )}

      {res.success && withAnswers.length === 0 && (
        <EmptyState title="No answers yet" body="Turn feedback on for a course above. Answers show up here as learners go." />
      )}

      {withAnswers.map((c) => (
        <section key={c.courseId} aria-labelledby={`fb-${c.courseId}`} className="space-y-3">
          <h2 id={`fb-${c.courseId}`} className="text-lg font-bold text-[#0F1E45]">
            {c.title}
          </h2>
          <Panel className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-[15px]">
              <caption className="sr-only">Step feedback for {c.title}, worst first</caption>
              <thead>
                <tr className="border-b border-[#D5DBEA] text-sm text-[var(--ff-subtle)]">
                  <th scope="col" className="px-4 py-2.5 text-left font-medium">
                    Step
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    Clear
                  </th>
                  <th scope="col" className="px-3 py-2.5 text-right font-medium">
                    Answers
                  </th>
                </tr>
              </thead>
              <tbody>
                {c.steps.map((s) => (
                  <tr key={s.itemId} className="border-b border-[#E9EDF6] align-top last:border-0">
                    <th scope="row" className="px-4 py-2.5 text-left font-normal">
                      <span className="block font-medium">{s.title}</span>
                      {s.chapter && <span className="block text-xs text-[var(--ff-subtle)]">{s.chapter}</span>}
                      {s.comments.length > 0 && (
                        <ul className="mt-2 space-y-1.5">
                          {s.comments.map((n, i) => (
                            <li key={i} className="flex gap-2 text-sm">
                              <Pill tone={n.clear ? "good" : "bad"}>{n.clear ? "Clear" : "Not clear"}</Pill>
                              <span className="whitespace-pre-line text-[#26345F]">{n.comment}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </th>
                    <td className="px-3 py-2.5 text-right tabular-nums">
                      <span className={s.clearShare < 70 ? "font-semibold text-[#96291A]" : undefined}>
                        {Math.round(s.clearShare)}%
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{s.answers.toLocaleString("en-US")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Panel>
        </section>
      ))}
    </div>
  );
}
