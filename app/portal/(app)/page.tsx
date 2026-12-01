import Link from "next/link";
import { ArrowRight, BookOpen, GraduationCap, Clock, CheckCircle2 } from "lucide-react";
import { getMemberUser } from "@/lib/auth";
import { getPortalDashboard } from "@/lib/actions/portal";

export const dynamic = "force-dynamic";

const MEMBERSHIP_STYLES: Record<string, string> = {
  approved: "bg-[#E8EEFB] ff-light text-[var(--ff-secondary)] border-[#5B7FD1]/40",
  pending: "bg-[#FEF4E2] ff-light text-[var(--ff-accent)] border-[#F2A93B]/40",
  waitlisted: "bg-[#F0F4F8] text-[#3B5B78] border-[#93b0c8]/40",
  denied: "bg-[#FBEBEB] text-[#9B3B3B] border-[#d99]/40",
};

export default async function PortalHome() {
  const member = await getMemberUser();
  const res = await getPortalDashboard();
  const data = res.success && res.data ? res.data : { memberships: [], courses: [] };
  const firstName = (member.full_name || "there").split(" ")[0];

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-bold text-[#0F1E45]">Welcome back, {firstName}.</h1>
        <p className="text-[var(--ff-muted)] mt-1">Pick up where you left off, or explore something new.</p>
      </div>

      {/* Memberships */}
      <section>
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--ff-accent)]">
            Your Programs
          </h2>
          <Link
            href="/portal/programs"
            className="text-sm font-semibold text-[var(--ff-secondary)] hover:text-[var(--ff-secondary)] inline-flex items-center gap-1"
          >
            Join a program <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        {data.memberships.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#F2A93B]/40 bg-white ff-light p-8 text-center">
            <GraduationCap className="mx-auto h-8 w-8 text-[var(--ff-accent)]/60" />
            <p className="mt-3 text-[var(--ff-muted)]">
              You&rsquo;re not in any programs yet.
            </p>
            <Link
              href="/portal/programs"
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-4 py-2.5 text-sm font-semibold text-[#0F1E45]"
            >
              Browse programs <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        ) : (
          <div className="mt-4 flex flex-wrap gap-2">
            {data.memberships.map((m) => (
              <span
                key={m.program}
                className={`rounded-full border px-3 py-1.5 text-sm font-semibold ${
                  MEMBERSHIP_STYLES[m.status]
                }`}
              >
                {m.label} · {m.status}
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Courses */}
      <section>
        <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--ff-accent)]">
          Your Courses
        </h2>
        {data.courses.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-[#CBD2E3] bg-white ff-light p-8 text-center text-[var(--ff-subtle)]">
            <BookOpen className="mx-auto h-8 w-8 text-[var(--ff-accent)]/50" />
            <p className="mt-3">
              Courses show up here once you&rsquo;re approved in a program that has them.
            </p>
          </div>
        ) : (
          <div className="mt-4 grid sm:grid-cols-2 gap-4">
            {data.courses.map((c) => (
              <Link
                key={c.assignmentId}
                href={`/portal/learn/${c.assignmentId}`}
                className="group rounded-2xl border border-[#CBD2E3] bg-white ff-light overflow-hidden hover:border-[#F2A93B]/60 hover:shadow-[0_10px_30px_rgba(242,169,59,0.12)] transition-all"
              >
                <div className="relative h-32 bg-gradient-to-br from-[#0F1E45] to-[#1B2D5C] overflow-hidden">
                  {c.coverImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.coverImageUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <div className="absolute inset-0 bg-starfield opacity-70" />
                  )}
                  <span className="absolute top-3 left-3 rounded-full bg-[#0F1E45]/70 backdrop-blur px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide text-[#FFC85C] border border-white/10">
                    {c.programLabel}
                  </span>
                  {c.progressStatus === "completed" && (
                    <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full bg-[#5B7FD1] px-2.5 py-1 text-[10px] font-bold uppercase text-white">
                      <CheckCircle2 className="h-3 w-3" /> Done
                    </span>
                  )}
                </div>
                <div className="p-4">
                  <h3 className="font-semibold text-[#0F1E45] group-hover:text-[var(--ff-accent)] transition-colors">
                    {c.title}
                  </h3>
                  {c.summary && (
                    <p className="mt-1 text-sm text-[var(--ff-subtle)] line-clamp-2">{c.summary}</p>
                  )}
                  <div className="mt-3 flex items-center gap-3 text-xs text-[var(--ff-subtle)]">
                    {c.estimatedMinutes ? (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" /> {c.estimatedMinutes} min
                      </span>
                    ) : null}
                    <span className="capitalize">{c.level}</span>
                  </div>
                  <div className="mt-3">
                    <div className="h-1.5 w-full rounded-full bg-[#EEEEEE] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#F2A93B] to-[#FFC85C]"
                        style={{ width: `${c.percent}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-xs text-[var(--ff-subtle)]">
                      {c.percent === 0
                        ? "Not started"
                        : c.percent >= 100
                        ? "Completed"
                        : `${c.percent}% complete`}
                    </p>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
