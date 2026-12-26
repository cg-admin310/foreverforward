import Link from "next/link";
import { schoolInfo } from "@/lib/lula/school";
import type { GrowthRow } from "@/lib/actions/lula-courses";

function Bar({ label, before, after }: { label: string; before: number; after: number }) {
  const up = after - before;
  return (
    <div>
      <p className="font-semibold">
        {label}: {before} to {after} out of 100{" "}
        <strong className="text-[var(--gold)]">
          ({up >= 0 ? "up" : "down"} {Math.abs(up)})
        </strong>
      </p>
      <div className="relative mt-1.5 h-4 rounded-full bg-[var(--deep)]" aria-hidden>
        <span className="absolute inset-y-0 left-0 rounded-full bg-[var(--gold)]" style={{ width: `${Math.max(before, after)}%` }} />
        <span className="absolute inset-y-0 left-0 rounded-full bg-[#6F9BFF]" style={{ width: `${Math.min(before, after)}%` }} />
      </div>
    </div>
  );
}

export function Growth({ rows }: { rows: GrowthRow[] }) {
  const fresh = rows.filter((r) => r.thisQuarter).length;
  return (
    <section className="mt-20">
      <h2 className="lula-shout text-4xl">How far they came</h2>
      <p className="mt-3 max-w-2xl text-lg text-[var(--soft)]">
        Every course has a check before and after. What we watch most is the kids who started lowest. {fresh ? `You've made ${fresh} course${fresh === 1 ? "" : "s"} this quarter.` : "You haven't made a course this quarter yet."}
      </p>
      <ul className="mt-6 grid gap-4 lg:grid-cols-2">
        {rows.map((r) => (
          <li key={r.id} className="rounded-2xl bg-[var(--panel)] p-6">
            <Link href={`/network/${r.org}/manage/courses/${r.id}`} className="text-xl font-extrabold underline-offset-4 hover:underline">
              {r.title}
            </Link>{" "}
            <span className="text-[var(--soft)]">({schoolInfo(r.school).name}, {r.status === "published" ? "open" : "draft"})</span>
            <div className="mt-4 space-y-4">
              {r.low && <Bar label={`The ${r.low.count} who started lowest`} before={r.low.before} after={r.low.after} />}
              {r.all && <Bar label="Everyone" before={r.all.before} after={r.all.after} />}
              {!r.all && <p className="text-[var(--soft)]">{r.both ? `${r.both} finished both checks. ` : ""}Scores show once five kids finish, so nobody can be picked out.</p>}
              {r.all && !r.low && <p className="text-[var(--soft)]">The lowest-starting group shows once nine kids finish.</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
