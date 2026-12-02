import type { Metadata } from "next";
import Link from "next/link";
import { requireOrgMember } from "@/lib/network/access";
import { getWall, listUpcomingEvents } from "@/lib/actions/network/community";
import { getCatalog, getResumePoint } from "@/lib/actions/network/learning";
import { orgPath } from "@/lib/network/constants";
import { Wall } from "@/components/network/wall";
import { EventList } from "@/components/network/event-list";
import { ResumeCard } from "@/components/network/resume-card";
import { ClassInvite } from "@/components/network/class-invite";
import { CLASS_CODE_COOKIE } from "@/lib/network/class-invite";
import { cookies } from "next/headers";
import { LinkButton, Notice, Panel, ProgressBar } from "@/components/network/ui";

export const metadata: Metadata = { title: "Home" };

export default async function OrgHomePage({
  params,
  searchParams,
}: {
  params: Promise<{ org: string }>;
  searchParams: Promise<{ class_error?: string }>;
}) {
  const { org: slug } = await params;
  const { class_error: classError } = await searchParams;
  const classCode = (await cookies()).get(CLASS_CODE_COOKIE)?.value ?? null;
  const access = await requireOrgMember(slug);
  const { org, viewer } = access;
  const [wall, events, catalog, resume] = await Promise.all([
    getWall(org.id),
    listUpcomingEvents(org.id),
    getCatalog(org.id),
    getResumePoint(org.id),
  ]);

  const firstName = (viewer.member.full_name || "").trim().split(/\s+/)[0];
  const mine = (catalog.data ?? []).filter((c) => c.enrollment);
  const inProgress = mine.filter((c) => c.enrollment!.status !== "completed");
  const open = (catalog.data ?? []).filter((c) => !c.enrollment);
  const upcoming = events.data ?? [];

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section aria-label="Wall">
        <h1 className="mb-5 text-2xl font-bold tracking-tight sm:text-[28px]">
          {firstName ? `Welcome back, ${firstName}` : `Welcome to ${org.name}`}
        </h1>
        {classError && (
          <div className="mb-5">
            <Notice>{classError.slice(0, 200)}</Notice>
          </div>
        )}
        {classCode && /^[A-Za-z0-9-]{3,20}$/.test(classCode) && <ClassInvite slug={slug} orgId={org.id} code={classCode} />}
        <ResumeCard slug={slug} point={resume.data ?? null} />
        <Wall
          orgId={org.id}
          orgName={org.name}
          posts={wall.data ?? []}
          me={{
            id: viewer.member.id,
            name: viewer.member.full_name || viewer.member.email,
            canTeach: access.canTeach,
            canPost: access.org.who_can_post !== "leaders" || access.canTeach,
          }}
        />
      </section>

      <aside className="space-y-6 lg:pt-[52px]">
        <Panel className="p-5">
          <h2 className="font-semibold">My learning</h2>
          {inProgress.length > 0 ? (
            <ul className="mt-4 space-y-4">
              {inProgress.slice(0, 3).map((c) => (
                <li key={c.offeringId}>
                  <Link
                    href={orgPath(slug, `learn/${c.enrollment!.id}`)}
                    className="block text-[15px] font-medium leading-snug underline-offset-4 hover:underline"
                  >
                    {c.title}
                  </Link>
                  <div className="mt-2 flex items-center gap-3">
                    <ProgressBar percent={c.enrollment!.percent} />
                    <span className="w-9 text-right text-xs tabular-nums text-[var(--ff-subtle)]">{c.enrollment!.percent}%</span>
                  </div>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-[var(--ff-muted)]">
              {mine.length > 0
                ? "You've finished everything you started. Nice work."
                : open.length > 0
                  ? `${open.length} course${open.length === 1 ? " is" : "s are"} open to you.`
                  : "Courses will show up here once your organization adds them."}
            </p>
          )}
          <LinkButton href={orgPath(slug, "courses")} variant="outline" size="sm" className="mt-4 w-full">
            {inProgress.length > 0 ? "All courses" : "Browse courses"}
          </LinkButton>
        </Panel>

        <Panel className="p-5">
          <div className="flex items-baseline justify-between">
            <h2 className="font-semibold">Coming up</h2>
            <Link href={orgPath(slug, "calendar")} className="text-sm text-[var(--ff-muted)] underline-offset-4 hover:underline">
              Calendar
            </Link>
          </div>
          <div className="mt-3">
            <EventList events={upcoming} empty="Nothing on the calendar yet." compact />
          </div>
        </Panel>
      </aside>
    </div>
  );
}
