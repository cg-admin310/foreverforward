export const dynamic = "force-dynamic";

// Staff home. It leads with what's waiting on this person, and shows only the
// numbers and lists their role can open (lib/staff/areas.ts).

import Link from "next/link";
import { AlertTriangle, ArrowRight, CheckCircle2, ChevronRight, CircleHelp } from "lucide-react";
import { getStaffUser } from "@/lib/auth";
import { getDashboardMetrics, getRecentActivity, getUpcomingEvents } from "@/lib/actions/dashboard";
import { canOpen, menuFor, ROLE_NAMES } from "@/lib/staff/areas";
import { daysWaiting, getWaiting } from "@/lib/staff/queue";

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
/** A week without an answer is late, and shows in a stronger color. */
const LATE_DAYS = 7;
/** "Longest wait: 5 days." Left out for the first day, when there's nothing to say yet. */
function longest(iso: string | null | undefined): { words: string; late: boolean } | null {
  if (!iso) return null;
  const days = daysWaiting(iso);
  if (days < 1) return null;
  return { words: `Longest wait: ${days} ${days === 1 ? "day" : "days"}`, late: days >= LATE_DAYS };
}
const list = (words: string[]) => (words.length < 2 ? words.join("") : `${words.slice(0, -1).join(", ")} and ${words.at(-1)}`);

export default async function StaffHomePage() {
  const staff = await getStaffUser();
  const can = (href: string) => canOpen(staff.role, href);
  const [{ rows: waiting, unread }, metricsResult, eventsResult, activityResult] = await Promise.all([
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
  // A number we couldn't read shows as a dash with a note. It is never shown as 0.
  const show = (n: number | null, as: (n: number) => string = String) => (n === null ? null : as(n));
  const numbers = m
    ? [
        can("/leads") && { label: "Leads this month", value: show(m.newLeads), href: "/leads" },
        can("/program-management/participants") && { label: "Active participants", value: show(m.activeParticipants), href: "/program-management/participants" },
        can("/clients") && { label: "IT service clients", value: show(m.mspClients), href: "/clients" },
        can("/billing") && { label: "Monthly contracts", note: "What active clients are signed up to pay. Not money received.", value: show(m.monthlyContracts, money), href: "/billing" },
      ].filter((x): x is { label: string; value: string | null; href: string; note?: string } => !!x)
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
        {unread.length > 0 && (
          <p role="alert" className="flex items-start gap-3 border-b border-[#E3E8F3] bg-[#FFF8EC] px-5 py-4 text-[#6B4500] sm:px-6">
            <CircleHelp className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
            <span>
              {unread.length > 5 ? (
                <>
                  <strong className="font-semibold">We couldn&apos;t check what&apos;s waiting just now.</strong> {unread.length} lists didn&apos;t load, so the database may be having trouble. Don&apos;t read this as &quot;nothing is waiting&quot;. Load this page again in a minute.
                </>
              ) : (
                <>
                  <strong className="font-semibold">We couldn&apos;t check {unread.length === 1 ? "one list" : `${unread.length} lists`} just now:</strong> {list(unread)}. Something may be waiting there. Load this page again, and if it keeps happening, open that page to look.
                </>
              )}
            </span>
          </p>
        )}
        {waiting.length === 0 ? (
          unread.length === 0 && (
            <p className="flex items-center gap-3 px-5 py-8 text-[var(--ff-muted)] sm:px-6">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-[#2E7D5B]" aria-hidden />
              Nothing is waiting on you right now.
            </p>
          )
        ) : (
          <ul className="divide-y divide-[#E3E8F3]">
            {waiting.map((w) => {
              const wait = longest(w.oldest);
              return (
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
                    {wait && <span className={`block text-sm font-normal ${wait.late ? "font-semibold text-[#B42318]" : "text-[var(--ff-subtle)]"}`}>{wait.words}</span>}
                  </span>
                  <ChevronRight className="h-5 w-5 text-[var(--ff-subtle)] transition-transform group-hover:translate-x-0.5" aria-hidden />
                </Link>
              </li>
              );
            })}
          </ul>
        )}
      </section>

      {numbers.length > 0 && (
        <section aria-label="Numbers" className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {numbers.map((n) => (
            <Link key={n.label} href={n.href} className={`${card} p-5 transition-shadow hover:shadow-md`}>
              <p className="text-sm text-[var(--ff-subtle)]">{n.label}</p>
              {n.value === null ? (
                <p className="mt-1 text-sm font-semibold text-[#8A5A00]">
                  <span className="block text-3xl font-bold text-[var(--ff-subtle)]" aria-hidden>
                    –
                  </span>
                  Didn&apos;t load
                </p>
              ) : (
                <p className="mt-1 text-3xl font-bold tabular-nums text-[#0F1E45]">{n.value}</p>
              )}
              {n.note && <p className="mt-1 text-xs text-[var(--ff-subtle)]">{n.note}</p>}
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
              {!eventsResult.success ? (
                <p role="alert" className="px-5 py-8 text-sm font-semibold text-[#8A5A00]">The events didn&apos;t load. Load this page again.</p>
              ) : events.length === 0 ? (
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
              {!activityResult.success ? (
                <p role="alert" className="px-5 py-8 text-sm font-semibold text-[#8A5A00]">The activity log didn&apos;t load. Load this page again.</p>
              ) : activities.length === 0 ? (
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
