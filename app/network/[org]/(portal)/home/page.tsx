import type { Metadata } from "next";
import Link from "next/link";
import { requireOrgMember } from "@/lib/network/access";
import { getWall, listUpcomingEvents } from "@/lib/actions/network/community";
import { getCatalog, getResumePoint } from "@/lib/actions/network/learning";
import { canReplyIn, orgPath } from "@/lib/network/constants";
import { Wall } from "@/components/network/wall";
import { EventList } from "@/components/network/event-list";
import { ResumeCard } from "@/components/network/resume-card";
import { ClassInvite } from "@/components/network/class-invite";
import { CLASS_CODE_COOKIE } from "@/lib/network/class-invite";
import { cookies } from "next/headers";
import { LinkButton, Notice, Panel, ProgressBar } from "@/components/network/ui";
import { ArrowRight, Headset } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { practiceApplies } from "@/lib/network/xr-server";
import { currentClient, loadDesk } from "@/lib/travis/client";
import { whenLA } from "@/lib/travis/labels";

export const metadata: Metadata = { title: "Home" };

/** The one next thing with their case manager, for adults in our own programs. */
async function myPlan(): Promise<{ title: string; detail: string; open?: "intake" | "book" } | null> {
  try {
    const db = createAdminClient();
    const client = await currentClient("account", db);
    if (!client) return null;
    const d = await loadDesk(db, client);
    const next = d.appointments[0];
    if (next) return { title: `${whenLA(next.startsAt)} with ${next.with}`, detail: "Your next appointment. Move it or see the details." };
    if (!d.intake.sent) return { title: Object.keys(d.intake.answers).length ? "Finish your intake" : "Tell us where you're headed", detail: "About 10 minutes. Travis can help you fill it in.", open: "intake" };
    const todo = d.steps.filter((s) => !s.doneAt);
    if (todo.length) return { title: todo[0].text, detail: todo.length === 1 ? "Your next step" : `Your next step, and ${todo.length - 1} more` };
    if (d.booking.openings.length) return { title: "Pick a time to talk", detail: `${d.caseManager ?? "Your case manager"} has openings.`, open: "book" };
    return null;
  } catch (err) {
    // A bonus on this page: it never keeps someone from their courses.
    console.error("My plan card failed:", err);
    return null;
  }
}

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
  // Classes with headsets: a shortcut to Proving Ground (agreement, headset, results).
  let practiceFor: string | null = null;
  for (const c of inProgress) {
    if (await practiceApplies(createAdminClient(), org, c.enrollment!.id)) {
      practiceFor = c.enrollment!.id;
      break;
    }
  }

  const plan = slug === "forever-forward" ? await myPlan() : null;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section aria-label="Wall">
        <h1 className="mb-5 text-2xl font-bold tracking-tight sm:text-[28px]">
          {firstName ? `Welcome, ${firstName}` : `Welcome to ${org.name}`}
        </h1>
        {classError && (
          <div className="mb-5">
            <Notice>{classError.slice(0, 200)}</Notice>
          </div>
        )}
        {classCode && /^[A-Za-z0-9-]{3,20}$/.test(classCode) && <ClassInvite slug={slug} orgId={org.id} code={classCode} />}
        {plan && (
          <Link href={orgPath(slug, `travis${plan.open ? `?open=${plan.open}` : ""}`)} className="mb-5 flex items-center justify-between gap-4 rounded-2xl bg-[#0F1E45] p-5 text-white ff-dark hover:bg-[#1B2D5C]">
            <span>
              <span className="block text-lg font-semibold">{plan.title}</span>
              <span className="mt-0.5 block text-[15px] text-[#D6DCEC]">{plan.detail}</span>
            </span>
            <ArrowRight className="h-5 w-5 shrink-0 text-[#F2A93B]" aria-hidden />
          </Link>
        )}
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
            canReply: canReplyIn(slug, access.canTeach),
          }}
        />
      </section>

      <aside className="space-y-6 lg:pt-[52px]">
        {practiceFor && (
          <Panel className="flex items-start gap-3 border-[#0F1E45] bg-[#0F1E45] p-5 text-white">
            <Headset className="mt-0.5 h-6 w-6 shrink-0 text-[#F2A93B]" aria-hidden />
            <div>
              <h2 className="font-semibold">Proving Ground</h2>
              <p className="mt-1 text-sm text-white/80">
                Rack, cable and fix servers in a virtual data center, in class. Sign the headset agreement first.
              </p>
              <Link
                href={orgPath(slug, `learn/${practiceFor}/practice`)}
                className="mt-3 inline-flex min-h-10 items-center rounded-lg bg-[#F2A93B] px-4 text-sm font-semibold text-[#0F1E45] hover:bg-[#FFC85C]"
              >
                Open Proving Ground
              </Link>
            </div>
          </Panel>
        )}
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
          {mine.some((c) => c.hasCertificate) && (
            <ul className="mt-3 space-y-2">
              {mine
                .filter((c) => c.hasCertificate)
                .map((c) => (
                  <li key={c.offeringId}>
                    <a
                      href={`/api/network/certificate/${c.enrollment!.id}`}
                      className="flex items-center justify-between gap-3 rounded-lg border border-[var(--ff-line)] px-3 py-2 text-sm font-medium text-[var(--ff-ink)] hover:border-[var(--ff-ink)]/40"
                    >
                      <span className="min-w-0 truncate">{c.title}</span>
                      <span className="flex-none text-xs font-semibold text-[var(--ff-muted)]">Certificate (PDF)</span>
                    </a>
                  </li>
                ))}
            </ul>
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
