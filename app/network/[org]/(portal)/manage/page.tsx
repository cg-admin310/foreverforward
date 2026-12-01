import type { Metadata } from "next";
import Link from "next/link";
import { requireOrgTeacher } from "@/lib/network/access";
import { getOrgOverview } from "@/lib/actions/network/overview";
import { orgPath } from "@/lib/network/constants";
import { loadStartChecklist } from "@/lib/network/partner-start";
import { createAdminClient } from "@/lib/supabase/admin";
import { CopyField } from "@/components/network/copy-field";
import { LinkButton, Notice, PageHeader, Panel } from "@/components/network/ui";

export const metadata: Metadata = { title: "Manage" };

export default async function ManageOverviewPage({ params }: { params: Promise<{ org: string }> }) {
  const { org: slug } = await params;
  const access = await requireOrgTeacher(slug);
  const { org } = access;
  const [res, start] = await Promise.all([getOrgOverview(org.id), loadStartChecklist(createAdminClient(), org)]);
  const o = res.data;

  const stats = o
    ? [
        { label: "Active members", value: o.activeMembers, href: access.isAdmin ? "manage/members" : null },
        { label: "Courses offered", value: o.offeredCourses, href: "manage/courses" },
        { label: "Enrollments", value: o.enrollments, href: "manage/courses" },
        { label: "Courses completed", value: o.completions, href: "manage/courses" },
      ]
    : [];

  return (
    <>
      <PageHeader title={`Manage ${org.name}`} description="Your members, your courses, and how your site looks." />

      <div className="space-y-3">
        {start.done < start.total && (
          <Notice tone="good">
            {start.done} of {start.total} steps to your first class are done.{" "}
            <Link href={orgPath(slug, "manage/start")} className="font-semibold underline underline-offset-2">
              Open Start here
            </Link>
          </Notice>
        )}
        {o && o.pendingMembers > 0 && access.isAdmin && (
          <Notice tone="warn">
            {o.pendingMembers} {o.pendingMembers === 1 ? "person is" : "people are"} waiting for approval.{" "}
            <Link href={orgPath(slug, "manage/members")} className="font-semibold underline underline-offset-2">
              Review requests
            </Link>
          </Notice>
        )}
        {o && o.awaitingPayment > 0 && access.isAdmin && (
          <Notice tone="warn">
            {o.awaitingPayment} paid enrollment{o.awaitingPayment === 1 ? " is" : "s are"} waiting for you to confirm payment.{" "}
            <Link href={orgPath(slug, "manage/courses")} className="font-semibold underline underline-offset-2">
              Open courses
            </Link>
          </Notice>
        )}
      </div>

      <dl className="mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[#D5DBEA] bg-[#D5DBEA] lg:grid-cols-4">
        {stats.map((s) => (
          <div key={s.label} className="bg-white ff-light p-5">
            <dt className="text-sm text-[var(--ff-muted)]">{s.label}</dt>
            <dd className="mt-1 text-3xl font-bold tabular-nums tracking-tight">
              {s.href ? (
                <Link href={orgPath(slug, s.href)} className="underline-offset-4 hover:underline">
                  {s.value}
                </Link>
              ) : (
                s.value
              )}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        <Panel className="p-6">
          <h2 className="text-lg font-bold tracking-tight">Bring members in</h2>
          <p className="mt-1.5 text-[15px] text-[var(--ff-muted)]">
            Put the sign-up link on your own website, in an email, or on a flyer. Members land on a sign-up window with
            your name and colors, then go straight into your member home.
          </p>
          <div className="mt-5 space-y-4">
            <CopyField label="Sign-up link" path={orgPath(slug, "join")} />
            <CopyField label="Sign-in link" path={orgPath(slug, "sign-in")} />
            <CopyField label="Your landing page" path={orgPath(slug)} />
          </div>
        </Panel>

        <Panel className="p-6">
          <h2 className="text-lg font-bold tracking-tight">Build something</h2>
          <ul className="mt-4 divide-y divide-[#E9EDF6]">
            <li className="flex items-center justify-between gap-4 py-3.5 first:pt-0">
              <div>
                <p className="font-semibold">Courses</p>
                <p className="text-sm text-[var(--ff-muted)]">
                  {o?.ownCourses ?? 0} of your own. Add ready-made courses from Forever Forward, or build one.
                </p>
              </div>
              <LinkButton href={orgPath(slug, "manage/courses")} variant="outline" size="sm">
                Open
              </LinkButton>
            </li>
            <li className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="font-semibold">Lesson library</p>
                <p className="text-sm text-[var(--ff-muted)]">
                  {o?.ownLessons ?? 0} of your own lessons, plus every lesson shared with the network.
                </p>
              </div>
              <LinkButton href={orgPath(slug, "manage/lessons")} variant="outline" size="sm">
                Open
              </LinkButton>
            </li>
            <li className="flex items-center justify-between gap-4 py-3.5 last:pb-0">
              <div>
                <p className="font-semibold">Calendar</p>
                <p className="text-sm text-[var(--ff-muted)]">Post class times and events for your members.</p>
              </div>
              <LinkButton href={orgPath(slug, "calendar")} variant="outline" size="sm">
                Open
              </LinkButton>
            </li>
          </ul>
        </Panel>
      </div>
    </>
  );
}
