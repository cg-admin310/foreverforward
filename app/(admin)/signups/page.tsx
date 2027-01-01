// Sign-ups by where they happened: forms, the email list and course starts,
// counted from what the site already stores (no trackers). Pair it with page
// visits from Vercel Web Analytics to see what converts.

import { getStaffFor } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sign-ups" };

type Row = { label: string; d30: number; d90: number };

const DAY = 86_400_000;

/** Count rows by a key over the last 30 and 90 days. */
function tally(rows: { key: string; at: string }[], now: number): Row[] {
  const by = new Map<string, Row>();
  for (const r of rows) {
    const age = now - Date.parse(r.at);
    if (age > 90 * DAY) continue;
    const row = by.get(r.key) ?? { label: r.key, d30: 0, d90: 0 };
    row.d90++;
    if (age <= 30 * DAY) row.d30++;
    by.set(r.key, row);
  }
  return [...by.values()].sort((a, b) => b.d90 - a.d90);
}

// Friendlier names for the sources the forms record.
const SOURCE: Record<string, string> = {
  // forms (leads.source is the form type)
  contact: "Contact form",
  partner: "Partner form",
  volunteer: "Volunteer form",
  program_enrollment: "Program interest form",
  program_assessment: "Fit quiz",
  it_assessment: "Tech help assessment",
  donation: "Donation",
  newsletter: "Newsletter",
  event_ticket: "Event sign-up",
  // email list (newsletter_subscribers.source is the page)
  footer: "Footer (every page)",
  events: "Events page",
  travis: "Travis page",
  get_started: "Get started, phone only",
  "teen-classes": "Families page, teen classes",
  "crown-work": "Crown Work page",
  website: "Website (no page recorded)",
};
const nice = (k: string | null) => (k ? (SOURCE[k] ?? k.replace(/[_-]/g, " ")) : "Not recorded");

function Table({ title, note, rows }: { title: string; note: string; rows: Row[] }) {
  const t30 = rows.reduce((n, r) => n + r.d30, 0);
  const t90 = rows.reduce((n, r) => n + r.d90, 0);
  return (
    <section className="rounded-2xl border border-[#D5DBEA] bg-white ff-light p-6">
      <h2 className="text-lg font-semibold text-[#0F1E45]">{title}</h2>
      <p className="mt-1 text-sm text-[#4A5677]">{note}</p>
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-[#4A5677]">None in the last 90 days.</p>
      ) : (
        <table className="mt-4 w-full text-left text-sm">
          <thead>
            <tr className="border-b border-[#D5DBEA] text-[#4A5677]">
              <th scope="col" className="py-2 font-medium">Where</th>
              <th scope="col" className="w-24 py-2 text-right font-medium">30 days</th>
              <th scope="col" className="w-24 py-2 text-right font-medium">90 days</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label} className="border-b border-[#EEF1F8] last:border-0">
                <td className="py-2 text-[#0F1E45]">{r.label}</td>
                <td className="py-2 text-right tabular-nums">{r.d30}</td>
                <td className="py-2 text-right tabular-nums">{r.d90}</td>
              </tr>
            ))}
            <tr className="font-semibold text-[#0F1E45]">
              <td className="pt-3">Total</td>
              <td className="pt-3 text-right tabular-nums">{t30}</td>
              <td className="pt-3 text-right tabular-nums">{t90}</td>
            </tr>
          </tbody>
        </table>
      )}
    </section>
  );
}

/** Everything the page shows, counted as of now. */
async function loadCounts() {
  const db = createAdminClient();
  const now = Date.now();
  const since = new Date(now - 90 * DAY).toISOString();

  const [leads, subs, enrolls] = await Promise.all([
    db.from("leads").select("source, created_at").gte("created_at", since),
    db.from("newsletter_subscribers").select("source, created_at").gte("created_at", since),
    db
      .from("net_enrollments")
      .select("created_at, net_offerings(net_courses(title))")
      .gte("created_at", since),
  ]);

  return {
    leadRows: tally(
      (leads.data ?? []).map((r) => ({ key: nice(r.source), at: r.created_at })),
      now,
    ),
    subRows: tally(
      (subs.data ?? []).map((r) => ({ key: nice(r.source), at: r.created_at })),
      now,
    ),
    courseRows: tally(
      (enrolls.data ?? []).map((r) => {
        const off = r.net_offerings as unknown as { net_courses?: { title?: string } | null } | null;
        return { key: off?.net_courses?.title ?? "Unknown course", at: r.created_at as string };
      }),
      now,
    ),
    failed: [leads.error, subs.error, enrolls.error].filter(Boolean),
  };
}

export default async function SignupsPage() {
  await getStaffFor("/signups");
  const { leadRows, subRows, courseRows, failed } = await loadCounts();

  return (
    <div className="mx-auto max-w-5xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-bold text-[#0F1E45]">Sign-ups</h1>
        <p className="mt-1 max-w-3xl text-sm text-[#4A5677]">
          Where people raised their hand, from what the site already stores. For visits per page, open Web Analytics in
          the Vercel dashboard; dividing sign-ups by visits for the same page shows what converts. No ad trackers either
          way.
        </p>
      </div>
      {failed.length > 0 && (
        <p role="alert" className="rounded-xl border border-[#B42318]/30 bg-[#FEF3F2] px-4 py-3 text-sm text-[#B42318]">
          Some counts couldn&apos;t load: {failed.map((e) => e?.message).join("; ")}
        </p>
      )}
      <div className="grid gap-6 lg:grid-cols-2">
        <Table title="Forms" note="Contact, partner, volunteer and program interest forms, by form." rows={leadRows} />
        <Table title="Email list" note="Newsletter and notify-me sign-ups, by the page they came from." rows={subRows} />
      </div>
      <Table title="Course starts" note="Learning Network enrollments, by course." rows={courseRows} />
    </div>
  );
}
