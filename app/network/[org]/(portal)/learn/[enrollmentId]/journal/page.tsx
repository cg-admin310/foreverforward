import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Check, Lock } from "lucide-react";
import { requireOrgMember } from "@/lib/network/access";
import { getJournal } from "@/lib/actions/network/learning";
import { orgPath } from "@/lib/network/constants";
import { EmptyState, LinkButton } from "@/components/network/ui";

export const metadata: Metadata = { title: "Journal" };

/** Everything a member wrote and committed to in one course. Only they can see it. */
export default async function JournalPage({
  params,
}: {
  params: Promise<{ org: string; enrollmentId: string }>;
}) {
  const { org: slug, enrollmentId } = await params;
  const access = await requireOrgMember(slug);
  const res = await getJournal(access.org.id, enrollmentId);
  const back = orgPath(slug, `learn/${enrollmentId}`);
  if (!res.success || !res.data) {
    return (
      <div className="mx-auto max-w-xl">
        <EmptyState title="We couldn't open that journal" body={res.error} action={<LinkButton href={back} variant="outline">Back to the course</LinkButton>} />
      </div>
    );
  }
  const j = res.data;
  const written = j.chapters.flatMap((c) => c.entries).filter((e) => e.answer || e.accepted).length;

  return (
    <article className="mx-auto max-w-3xl">
      <Link href={back} className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-[var(--ff-muted)] hover:text-[#0F1E45]">
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Back to {j.courseTitle}
      </Link>
      <header className="border-b border-[#D5DBEA] pb-8">
        <p className="text-sm text-[var(--ff-subtle)]">{j.memberName}</p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight sm:text-5xl">{j.planTitle}</h1>
        <p className="mt-3 flex items-center gap-1.5 text-[15px] text-[var(--ff-muted)]">
          <Lock className="h-4 w-4" aria-hidden />
          Private to you. Not even your organization&apos;s admins can read it.
        </p>
        {written > 0 && (
          <div className="mt-5">
            <LinkButton href={`/api/network/plan/${j.enrollmentId}`} variant="outline">
              Download as a PDF
            </LinkButton>
          </div>
        )}
      </header>

      {written === 0 ? (
        <p className="py-12 text-[17px] text-[var(--ff-muted)]">
          Nothing here yet. As you go through {j.courseTitle}, your answers and missions will collect here.
        </p>
      ) : (
        j.chapters.map((chapter) => (
          <section key={chapter.title} className="border-b border-[#D5DBEA] py-8 last:border-0">
            <h2 className="text-2xl font-bold tracking-tight">{chapter.title}</h2>
            <div className="mt-5 space-y-7">
              {chapter.entries.map((e) =>
                e.type === "reflection" ? (
                  <div key={e.itemId}>
                    <p className="text-[15px] font-medium text-[var(--ff-subtle)]">{e.prompt}</p>
                    {e.answer ? (
                      <p className="mt-2 whitespace-pre-line border-l-2 border-[var(--org-accent)] pl-4 text-[18px] leading-relaxed text-[#0F1E45]">
                        {e.answer}
                      </p>
                    ) : (
                      <p className="mt-2 text-[15px] italic text-[var(--ff-subtle)]">Not answered yet.</p>
                    )}
                  </div>
                ) : (
                  <div key={e.itemId} className="rounded-xl border border-[#D5DBEA] bg-white ff-light p-5">
                    <p className="text-sm font-semibold text-[var(--ff-subtle)]">Mission</p>
                    <p className="mt-0.5 text-lg font-bold">{e.title}</p>
                    {e.checklist.length > 0 && (
                      <ul className="mt-3 space-y-1.5">
                        {e.checklist.map((item, i) => (
                          <li key={i} className="flex items-start gap-2 text-[15px]">
                            <span
                              className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${e.checked.includes(i) ? "border-[#2F7A36] bg-[#2F7A36] text-white" : "border-[#C9C5BA]"}`}
                              aria-hidden
                            >
                              {e.checked.includes(i) && <Check className="h-3 w-3" strokeWidth={3} />}
                            </span>
                            <span className={e.checked.includes(i) ? "text-[var(--ff-subtle)] line-through" : ""}>
                              {item}
                              <span className="sr-only">{e.checked.includes(i) ? " (done)" : ""}</span>
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                    {!e.accepted && <p className="mt-3 text-sm text-[var(--ff-subtle)]">Not started yet.</p>}
                  </div>
                )
              )}
            </div>
          </section>
        ))
      )}
    </article>
  );
}
