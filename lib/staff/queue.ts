import "server-only";
// What's waiting on staff, across every desk, as plain counts. The home page
// shows each person only the rows their role can act on.

import type { StaffUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { TEEN_WAITING } from "@/lib/teen-waitlist";
import { canOpen } from "./areas";

export interface Waiting {
  key: string;
  /** "3 new leads": the words after the number, for one and for many. */
  one: string;
  many: string;
  count: number;
  href: string;
  /** Someone's safety or a person waiting on us, so it goes first and stands out. */
  urgent?: boolean;
}

type Db = ReturnType<typeof createAdminClient>;
type Count = PromiseLike<{ count: number | null; error: unknown }>;
/** A count that can't be read (a table that isn't there yet) is left off rather than shown as zero. */
const n = async (q: Count): Promise<number | null> => {
  try {
    const { count, error } = await q;
    return error ? null : count ?? 0;
  } catch {
    return null;
  }
};
const head = (db: Db, table: string) => db.from(table).select("*", { count: "exact", head: true });

export async function getWaiting(staff: StaffUser): Promise<Waiting[]> {
  const db = createAdminClient();
  const can = (href: string) => canOpen(staff.role, href);
  const rows: (Omit<Waiting, "count"> & { q: Promise<number | null> })[] = [];
  const add = (row: Omit<Waiting, "count">, q: () => Count) => {
    if (can(row.href)) rows.push({ ...row, q: n(q()) });
  };

  add({ key: "reports", one: "report from a LULA player", many: "reports from LULA players", href: "/learning-network/lula", urgent: true }, () => head(db, "lula_reports").is("handled_at", null));
  add({ key: "cases", one: "case flagged by Travis", many: "cases flagged by Travis", href: "/travis", urgent: true }, () => {
    const q = head(db, "participants").in("status", ["enrolled", "active"]).not("travis_escalation_flags", "is", null).neq("travis_escalation_flags", "{}");
    // A case manager's own cases, and the ones nobody has yet.
    return staff.role === "case_worker" ? q.or(`assigned_case_worker.is.null,assigned_case_worker.eq.${staff.id}`) : q;
  });
  add({ key: "leads", one: "new lead", many: "new leads", href: "/leads" }, () => head(db, "leads").eq("status", "new"));
  add({ key: "requests", one: "program request to answer", many: "program requests to answer", href: "/program-requests" }, () => head(db, "program_memberships").eq("status", "pending"));
  add({ key: "teens", one: "parent on the teen waiting list", many: "parents on the teen waiting list", href: "/teen-waitlist" }, () =>
    head(db, "newsletter_subscribers").eq("is_active", true).contains("interests", [TEEN_WAITING])
  );
  add({ key: "families", one: "LULA family waiting to talk", many: "LULA families waiting to talk", href: "/learning-network/lula" }, () => head(db, "lula_parents").not("verified_at", "is", null).is("checked_at", null));
  for (const [table, one, many] of [
    ["lula_tutors", "educator page to read", "educator pages to read"],
    ["lula_tutor_posts", "educator post to read", "educator posts to read"],
    ["lula_videos", "educator video to watch", "educator videos to watch"],
    ["lula_games", "kid-made game to play", "kid-made games to play"],
  ] as const)
    add({ key: table, one, many, href: "/learning-network/lula" }, () => head(db, table).eq("status", "review"));
  add({ key: "hours", one: "tutoring session to check", many: "tutoring sessions to check", href: "/learning-network/lula/tutoring" }, () => head(db, "lula_sessions").eq("status", "done").eq("counted", "waiting"));
  add({ key: "courses", one: "LULA course to read", many: "LULA courses to read", href: "/learning-network/lula/tutoring" }, () => head(db, "lula_course_checks").eq("status", "review"));
  add({ key: "orders", one: "reward to send", many: "rewards to send", href: "/learning-network/lula/rewards" }, () => head(db, "lula_orders").eq("status", "yes"));
  add({ key: "books", one: "book report to read", many: "book reports to read", href: "/learning-network/lula/rewards#reports" }, () => head(db, "lula_book_reports").eq("status", "review"));
  add({ key: "orgs", one: "organization asking to join", many: "organizations asking to join", href: "/learning-network/requests" }, () => head(db, "net_org_requests").eq("status", "new"));

  const counts = await Promise.all(rows.map((r) => r.q));
  return rows
    .map(({ q: _q, ...r }, i) => ({ ...r, count: counts[i] ?? 0 }))
    .filter((r) => r.count > 0)
    .sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent));
}
