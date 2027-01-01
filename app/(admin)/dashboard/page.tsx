export const dynamic = "force-dynamic";

// Staff home. It leads with what's waiting on this person, and shows only the
// numbers and lists their role can open (lib/staff/areas.ts).

import Link from "next/link";
import { redirect } from "next/navigation";
import { AlertTriangle, ArrowRight, CheckCircle2, ChevronRight } from "lucide-react";
import { getStaffUser } from "@/lib/auth";
import { getDashboardMetrics, getRecentActivity, getUpcomingEvents } from "@/lib/actions/dashboard";
import { canOpen, menuFor, ROLE_NAMES } from "@/lib/staff/areas";
import { getWaiting } from "@/lib/staff/queue";

export const metadata = { title: "Staff home" };

const money = (amount: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);
const LA = "America/Los_Angeles";
const day = (iso: string) => new Date(iso).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: LA });

function ago(iso: string): string {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60_000);
  if (mins < 60) return `${Math.max(mins, 1)}m ago`;
  if (mins < 1440) return `${Math.floor(mins / 60)}h ago`;
  if (mins < 10_080) return `${Math.floor(mins / 1440)}d ago`;
  return day(iso);
}

const card = "rounded-2xl border border-[#CBD2E3] bg-white ff-light";

export default async function StaffHomePage() {
  const staff = await getStaffUser();
  // Case managers start on their cases.
  if (staff.role === "case_worker") redirect("/travis");
  const can = (href: string) => canOpen(staff.role, href);
  const [waiting, metricsResult, eventsResult, activityResult] = await Promise.all([
    getWaiting(staff),
    can("/leads") || can("/clients") || can("/billing") ? getDashboardMetrics() : null,
    can("/events-admin") ? getUpcomingEvents(4) : null,
    staff.role === "super_admin" ? getRecentActivity(6) : null,
  ]);
  const m = metricsResult?.data;
  const events = eventsResult?.data ?? [];
  const activities = activityResult?.data ?? [];
  const first = (staff.full_name ?? "").trim().split(" ")[0];
  const today = new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric", timeZone: LA });
  const numbers = m
    ? [
        can("/leads") && { label: "Leads this month", value: String(m.newLeads), href: "/leads" },
        can("/program-management/participants") && { label: "Active participants", value: String(m.activeParticipants), href: "/program-management/participants" },
        can("/clients") && { label: "IT service clients", value: String(m.mspClients), href: "/clients" },
        can("/billing") && { label: "Monthly revenue", value: money(m.monthlyRevenue), href: "/billing" },
      ].filter((x): x is { label: string; value: string; href: string } => !!x)
    : [];
  const menu = menuFor(staff.role).flatMap((g) => g.items).filter((i) => i.href !== "/dashboard");

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <header>
        <p className="text-sm font-semibold text-[var(--ff-subtle)]">
          {today} · {ROLE_NAMES[staff.role] ?? staff.role}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-[#0F1E45]">{first ? `Hi, ${first}.` : "Welcome back."}</h1>
      </header>

      <section aria-labelledby="waiting" className={card}>
        <div className="flex items-baseline justify-between gap-4 border-b border-[#E3E8F3] px-5 py-4 sm:px-6">
          <h2 id="waiting" className="text-lg font-bold text-[#0F1E45]">
            Waiting on you
          </h2>
          {waiting.length > 0 && <p className="text-sm text-[var(--ff-subtle)]">{waiting.reduce((sum, w) => sum + w.count, 0)} in all</p>}
        </div>
        {waiting.length === 0 ? (
          <p className="flex items-center gap-3 px-5 py-8 text-[var(--ff-muted)] sm:px-6">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-[#2E7D5B]" aria-hidden />
            Nothing is waiting on you right now.
          </p>
        ) : (
          <ul className="divide-y divide-[#E3E8F3]">
            {waiting.map((w) => (
              <li key={w.key}>
                <Link href={w.href} className="group flex min-h-16 items-center gap-4 px-5 py-3 transition-colors hover:bg-[#F5F7FC] sm:px-6">
                  <span className={`flex h-11 min-w-11 items-center justify-center rounded-xl px-2 text-lg font-bold tabular-nums ${w.urgent ? "bg-[#FDECEC] text-[#B42318]" : "bg-[#FEF4E2] text-[#8A5A00]"}`}>{w.count}</span>
                  <span className="flex-1 font-medium text-[#0F1E45]">
                    {w.count === 1 ? w.one : w.many}
                    {w.urgent && (
                      <span className="ml-2 inline-flex items-center gap-1 align-middle text-xs font-bold uppercase tracking-wide text-[#B42318]">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden /> First
                      </span>
                    )}
                  </span>
                  <ChevronRight className="h-5 w-5 text-[var(--ff-subtle)] transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {numbers.length > 0 && (
        <section aria-label="Numbers" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {numbers.map((n) => (
            <Link key={n.label} href={n.href} className={`${card} p-5 transition-shadow hover:shadow-md`}>
              <p className="text-sm text-[var(--ff-subtle)]">{n.label}</p>
              <p className="mt-1 text-3xl font-bold tabular-nums text-[#0F1E45]">{n.value}</p>
            </Link>
          ))}
        </section>
      )}

      {(eventsResult || activityResult) && (
        <div className="grid gap-6 lg:grid-cols-2">
          {eventsResult && (
            <section aria-labelledby="events" className={card}>
              <div className="flex items-center justify-between border-b border-[#E3E8F3] px-5 py-4">
                <h2 id="events" className="font-bold text-[#0F1E45]">
                  Coming up
                </h2>
                <Link href="/events-admin" className="inline-flex items-center gap-1 text-sm font-semibold text-[var(--ff-secondary)] hover:underline">
                  All events <ArrowRight className="h-4 w-4" aria-hidden />
                </Link>
              </div>
              {events.length === 0 ? (
                <p className="px-5 py-8 text-sm text-[var(--ff-subtle)]">
                  No events on the calendar.{" "}
                  <Link href="/events-admin/new" className="font-semibold text-[var(--ff-secondary)] underline underline-offset-4">
                    Add one
                  </Link>
                </p>
              ) : (
                <ul className="divide-y divide-[#E3E8F3]">
                  {events.map((e) => (
                    <li key={e.id}>
                      <Link href={`/events-admin/${e.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-[#F5F7FC]">
                        <span className="min-w-0">
                          <span className="block truncate font-medium text-[#0F1E45]">{e.title}</span>
                          <span className="block text-sm text-[var(--ff-subtle)]">{day(e.start_datetime)}</span>
                        </span>
                        <span className="shrink-0 text-right text-sm text-[var(--ff-subtle)]">
                          <span className="block font-semibold tabular-nums text-[#0F1E45]">
                            {e.tickets_sold}/{e.capacity}
                          </span>
                          signed up
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
          {activityResult && (
            <section aria-labelledby="activity" className={card}>
              <h2 id="activity" className="border-b border-[#E3E8F3] px-5 py-4 font-bold text-[#0F1E45]">
                Lately
              </h2>
              {activities.length === 0 ? (
                <p className="px-5 py-8 text-sm text-[var(--ff-subtle)]">Nothing logged yet.</p>
              ) : (
                <ul className="divide-y divide-[#E3E8F3]">
                  {activities.map((a) => (
                    <li key={a.id} className="flex items-baseline justify-between gap-4 px-5 py-3">
                      <span className="text-sm text-[#0F1E45]">{a.description}</span>
                      <span className="shrink-0 text-xs text-[var(--ff-subtle)]">{ago(a.created_at)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </div>
      )}

      {menu.length === 0 && (
        <p className={`${card} p-6 text-[var(--ff-muted)]`}>
          Your account is on the staff list, but no pages are set up for the {(ROLE_NAMES[staff.role] ?? staff.role).toLowerCase()} role yet. Ask an admin what you need.
        </p>
      )}
    </div>
  );
}
