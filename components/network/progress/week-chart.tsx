// Week by week: learners active (bars) and whether a class session was held
// that week (dark bar, with the count under it). Plain markup and CSS, with a
// table for screen readers. Works in server and client components.

import type { WeekPoint } from "@/lib/network/progress-shared";

function shortDay(date: string): string {
  const [y, m, d] = date.slice(0, 10).split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1).toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function WeekChart({ weeks, sessionsLabel = "Sessions held" }: { weeks: WeekPoint[]; sessionsLabel?: string }) {
  if (weeks.length === 0) {
    return <p className="text-sm text-[var(--ff-muted)]">Nothing to show yet. This fills in as learners finish steps and sessions are held.</p>;
  }
  const top = Math.max(1, ...weeks.map((w) => w.learnersActive));
  return (
    <div>
      <div className="flex items-end gap-1.5" style={{ height: 112 }} aria-hidden>
        {weeks.map((w) => (
          <div key={w.week} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
            <span className="text-[11px] tabular-nums text-[var(--ff-muted)]">{w.learnersActive}</span>
            <div
              className={w.sessionsHeld > 0 ? "w-full max-w-[28px] rounded-t bg-[#0F1E45] ff-dark" : "w-full max-w-[28px] rounded-t bg-[#9AA6C4]"}
              style={{ height: `${Math.max(2, Math.round((w.learnersActive / top) * 84))}px` }}
              title={`Week of ${shortDay(w.week)}: ${w.learnersActive} active, ${w.sessionsHeld} ${w.sessionsHeld === 1 ? "session" : "sessions"} held, ${w.stepsDone} steps done`}
            />
          </div>
        ))}
      </div>
      <div className="mt-1 flex gap-1.5 border-t border-[var(--ff-line,#D5DBEA)] pt-1" aria-hidden>
        {weeks.map((w, i) => (
          <span key={w.week} className="min-w-0 flex-1 truncate text-center text-[10px] text-[var(--ff-subtle)]">
            {weeks.length <= 8 || i % 2 === 0 ? shortDay(w.week) : ""}
          </span>
        ))}
      </div>
      <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-[var(--ff-muted)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#0F1E45] ff-dark" aria-hidden />
          Learners active, week with a session
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-2.5 w-2.5 rounded-sm bg-[#9AA6C4]" aria-hidden />
          Learners active, week without one
        </span>
      </p>
      <table className="sr-only">
        <caption>Week by week</caption>
        <thead>
          <tr>
            <th scope="col">Week of</th>
            <th scope="col">{sessionsLabel}</th>
            <th scope="col">Learners active</th>
            <th scope="col">Steps done</th>
          </tr>
        </thead>
        <tbody>
          {weeks.map((w) => (
            <tr key={w.week}>
              <th scope="row">{shortDay(w.week)}</th>
              <td>{w.sessionsHeld}</td>
              <td>{w.learnersActive}</td>
              <td>{w.stepsDone}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
