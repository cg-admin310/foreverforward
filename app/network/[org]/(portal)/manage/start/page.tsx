import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, Circle, Download, FileText } from "lucide-react";
import { requireOrgTeacher } from "@/lib/network/access";
import { createAdminClient } from "@/lib/supabase/admin";
import { loadStartChecklist } from "@/lib/network/partner-start";
import { orgPath } from "@/lib/network/constants";
import { LinkButton, PageHeader, Panel, ProgressBar } from "@/components/network/ui";

export const metadata: Metadata = { title: "Start here" };
export const dynamic = "force-dynamic";

/** A partner's launch checklist: from joining the network to a first class. */
export default async function StartHerePage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const { org, isAdmin } = await requireOrgTeacher(slug);
  // Steps only an admin can do. An instructor sees who to ask instead of a button that turns them away.
  const adminOnly = (href: string) => /^manage\/(settings|members|sponsors|outcomes|reports)/.test(href);
  const list = await loadStartChecklist(createAdminClient(), org);
  const percent = Math.round((list.done / Math.max(1, list.total)) * 100);

  return (
    <>
      <PageHeader
        title="Start here"
        description="Everything between joining the network and your first class. Each step ticks itself off when it's done."
      />

      <Panel className="p-6">
        <div className="flex items-baseline justify-between gap-4">
          <p className="font-semibold">
            {list.done} of {list.total} done
          </p>
          {list.done === list.total && <p className="text-sm font-semibold text-[#27562A]">You&apos;re ready to run a class.</p>}
        </div>
        <ProgressBar percent={percent} className="mt-3" />
        <ol className="mt-6 divide-y divide-[#E9EDF6]">
          {list.steps.map((step, i) => (
            <li key={step.key} className="flex flex-wrap items-start gap-4 py-4 first:pt-0 last:pb-0 sm:flex-nowrap">
              {step.done ? (
                <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-[#2E7D5B]" aria-label="Done" />
              ) : (
                <Circle className="mt-0.5 h-6 w-6 shrink-0 text-[#B9B5AC]" aria-label="Not done yet" />
              )}
              <div className="min-w-0 flex-1">
                <p className={step.done ? "font-semibold text-[var(--ff-muted)]" : "font-semibold"}>
                  {i + 1}. {step.title}
                </p>
                <p className="mt-0.5 text-[15px] text-[var(--ff-muted)]">{step.detail}</p>
              </div>
              {!step.done &&
                (isAdmin || !adminOnly(step.href) ? (
                  <LinkButton href={orgPath(slug, step.href)} variant="outline" size="sm" className="shrink-0">
                    {step.action}
                  </LinkButton>
                ) : (
                  <span className="shrink-0 text-sm text-[var(--ff-muted)]">An admin does this</span>
                ))}
            </li>
          ))}
        </ol>
      </Panel>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel className="p-6">
          <h2 className="text-lg font-bold tracking-tight">For your facilitators</h2>
          <p className="mt-1.5 text-[15px] text-[var(--ff-muted)]">
            Session plans, talking points, what to ask after each lab, and printable worksheets for rooms short on devices.
          </p>
          {list.courses.length === 0 ? (
            <p className="mt-4 text-[15px] text-[var(--ff-muted)]">Add a course first and its guide shows up here.</p>
          ) : (
            <ul className="mt-4 space-y-2">
              {list.courses.map((c) => (
                <li key={c.courseId}>
                  <Link
                    href={orgPath(slug, `manage/courses/${c.courseId}/guide`)}
                    className="inline-flex items-center gap-2 font-semibold underline-offset-4 hover:underline"
                  >
                    <FileText className="h-4 w-4" aria-hidden />
                    {c.title}: facilitator guide
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel className="p-6">
          <h2 className="text-lg font-bold tracking-tight">To bring people in</h2>
          <p className="mt-1.5 text-[15px] text-[var(--ff-muted)]">
            A one-page flyer, and a letter for parents and guardians that explains the youth course
            and how consent works. Each comes in English and Spanish.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <LinkButton
              href={`/api/network/partner-kit/${org.slug}/flyer`}
              variant="outline"
              size="sm"
              className="[@media(pointer:coarse)]:min-h-11"
            >
              <Download className="h-4 w-4" aria-hidden />
              Flyer (PDF)
            </LinkButton>
            <LinkButton
              href={`/api/network/partner-kit/${org.slug}/flyer?lang=es`}
              variant="outline"
              size="sm"
              className="[@media(pointer:coarse)]:min-h-11"
              hrefLang="es"
              aria-label="Flyer en español (PDF)"
            >
              <Download className="h-4 w-4" aria-hidden />
              <span lang="es">En español</span>
            </LinkButton>
            <LinkButton
              href={`/api/network/partner-kit/${org.slug}/parent-letter`}
              variant="outline"
              size="sm"
              className="[@media(pointer:coarse)]:min-h-11"
            >
              <Download className="h-4 w-4" aria-hidden />
              Parent letter (PDF)
            </LinkButton>
            <LinkButton
              href={`/api/network/partner-kit/${org.slug}/parent-letter?lang=es`}
              variant="outline"
              size="sm"
              className="[@media(pointer:coarse)]:min-h-11"
              hrefLang="es"
              aria-label="Carta para padres en español (PDF)"
            >
              <Download className="h-4 w-4" aria-hidden />
              <span lang="es">En español</span>
            </LinkButton>
          </div>
        </Panel>
      </div>
    </>
  );
}
