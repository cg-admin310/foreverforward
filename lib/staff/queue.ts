import "server-only";
// What's waiting on staff, across every desk, as plain counts. The home page
// and the side menu show each person only the rows their role can act on.

import { cache } from "react";
import type { StaffUser } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { todayInLA } from "@/lib/day";
import { TEEN_WAITING } from "@/lib/teen-waitlist";
import { getCaseload } from "@/lib/travis/cases";
import type { UserRole } from "@/types/database";
import { canOpen, menuFor } from "./areas";

export interface Waiting {
  key: string;
  /** "3 new leads": the words after the number, for one and for many. */
  one: string;
  many: string;
  count: number;
  href: string;
  /** Someone's safety or a person waiting on us, so it goes first and stands out. */
  urgent?: boolean;
  /** When the one that has waited longest started waiting. Left out when we can't tell. */
  oldest?: string | null;
}

export interface WaitingList {
  rows: Waiting[];
  /** Lists we could not read just now, in plain words. Never shown as "nothing waiting". */
  unread: string[];
}

type Db = ReturnType<typeof createAdminClient>;
// The database client is untyped (lib/supabase/admin.ts), so a filter is too.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Query = any;
type Row = Omit<Waiting, "count" | "oldest">;
type Read = { count: number; oldest: string | null } | "off" | "failed";

// A table or column that isn't in this database yet (its migration hasn't run).
// That desk isn't in use, so its row is left off. Any other error is a real one.
const NOT_SET_UP = new Set(["42P01", "42703", "PGRST204", "PGRST205"]);

/** How many rows match, and when the oldest of them started waiting, in one read. */
async function read(db: Db, table: string, since: string, where: (q: Query) => Query): Promise<Read> {
  try {
    const { data, count, error } = await where(db.from(table).select(since, { count: "exact" })).order(since, { ascending: true }).limit(1);
    if (error) return NOT_SET_UP.has(error.code) ? "off" : "failed";
    return { count: count ?? 0, oldest: (data?.[0]?.[since] as string | null | undefined) ?? null };
  } catch {
    return "failed";
  }
}

/** Waiting counts for one person. Read once for a page, however many parts of it ask. */
export const getWaiting = cache(async (staff: StaffUser): Promise<WaitingList> => {
  const db = createAdminClient();
  const can = (href: string) => canOpen(staff.role, href.split("#")[0]);
  const rows: (Row & { q: Promise<Read> })[] = [];
  /** `only`: roles that can finish this one, when that is fewer than can open the page. */
  const add = (row: Row, table: string, since: string, where: (q: Query) => Query, only?: UserRole[]) => {
    if (can(row.href) && (!only || only.includes(staff.role))) rows.push({ ...row, q: read(db, table, since, where) });
  };
  const LULA = "/learning-network/lula";

  add({ key: "reports", one: "report from a LULA player", many: "reports from LULA players", href: `${LULA}#reports`, urgent: true }, "lula_reports", "created_at", (q) => q.is("handled_at", null));

  // Cases come from the case list itself, so the home page and My cases can never disagree:
  // the same people, the same rules for whose case is whose, and applicants included.
  if (can("/travis")) {
    const cases = getCaseload(db, staff).then(
      (list) => list,
      () => null
    );
    const from = (key: string): Promise<Read> => cases.then((list) => (list ? { count: list.filter((c) => c.attention.some((a) => a.key === key)).length, oldest: null } : "failed"));
    rows.push({ key: "cases", one: "case flagged by Travis", many: "cases flagged by Travis", href: "/travis", urgent: true, q: from("flag") });
    rows.push({ key: "followups", one: "follow-up that is overdue", many: "follow-ups that are overdue", href: "/travis", urgent: true, q: from("followup") });
    rows.push({ key: "outcomes", one: "past appointment with no outcome", many: "past appointments with no outcome", href: "/travis", q: from("outcome") });
  }
  add({ key: "drafts", one: "draft from Travis to approve", many: "drafts from Travis to approve", href: "/travis" }, "travis_actions", "created_at", (q) => q.eq("status", "proposed").eq("staff_id", staff.id));

  // Case managers only see program leads, so they are only counted program leads.
  const myLeads = (q: Query) => (staff.role === "case_worker" ? q.eq("lead_type", "program") : q);
  const weekAgo = new Date(Date.now() - 7 * 86_400_000).toISOString();
  add({ key: "leads", one: "new lead", many: "new leads", href: "/leads?status=new" }, "leads", "created_at", (q) => myLeads(q.eq("status", "new")));
  // Someone reached out once and the lead has sat since. Nothing else ever brings it back up.
  add({ key: "quiet_leads", one: "lead contacted over a week ago and not moved on", many: "leads contacted over a week ago and not moved on", href: "/leads?status=contacted" }, "leads", "contacted_at", (q) => myLeads(q.eq("status", "contacted").lt("contacted_at", weekAgo)));
  // A day someone set to get back to a lead, now here or past. Left out until database file 056 is run.
  add({ key: "lead_followups", one: "lead follow-up that is due", many: "lead follow-ups that are due", href: "/leads?due=1" }, "leads", "follow_up_date", (q) => myLeads(q.lte("follow_up_date", todayInLA()).in("status", ["new", "contacted", "qualified"])));
  add({ key: "requests", one: "program request to answer", many: "program requests to answer", href: "/program-requests" }, "program_memberships", "created_at", (q) => q.eq("status", "pending"));
  // A waitlisted person is still waiting on us. They used to drop out of sight once waitlisted.
  add({ key: "waitlisted", one: "person on a program waitlist", many: "people on a program waitlist", href: "/program-requests" }, "program_memberships", "decided_at", (q) => q.eq("status", "waitlisted"));
  add({ key: "teens", one: "parent on the teen waiting list", many: "parents on the teen waiting list", href: "/teen-waitlist" }, "newsletter_subscribers", "created_at", (q) => q.eq("is_active", true).contains("interests", [TEEN_WAITING]));

  // A family waits for a talk once a parent has confirmed their email AND has a kid (their own, or one
  // they help manage). A parent with no kid yet can't be cleared from the desk, so they are not counted.
  if (can(LULA)) {
    type Parent = { member_id: string; verified_at: string; kids: { id: string }[] | null };
    const families: Promise<Read> = Promise.all([
      db.from("lula_parents").select("member_id, verified_at, kids:lula_kids(id)").not("verified_at", "is", null).is("checked_at", null).order("verified_at").limit(1000),
      db.from("lula_kid_adults").select("adult_id").eq("status", "yes").eq("can", "manage").limit(2000),
    ]).then(
      ([parents, helpers]) => {
        const error = parents.error ?? helpers.error;
        if (error) return NOT_SET_UP.has(error.code) ? "off" : "failed";
        const manages = new Set(((helpers.data ?? []) as { adult_id: string }[]).map((h) => h.adult_id));
        const waiting = ((parents.data ?? []) as unknown as Parent[]).filter((p) => (p.kids?.length ?? 0) > 0 || manages.has(p.member_id));
        return { count: waiting.length, oldest: waiting[0]?.verified_at ?? null };
      },
      () => "failed" as const
    );
    rows.push({ key: "families", one: "LULA family waiting to talk", many: "LULA families waiting to talk", href: `${LULA}#families`, q: families });
  }
  add({ key: "lula_tutors", one: "educator page to read", many: "educator pages to read", href: `${LULA}#profiles` }, "lula_tutors", "updated_at", (q) => q.eq("status", "review"));
  add({ key: "lula_tutor_posts", one: "educator post to read", many: "educator posts to read", href: `${LULA}#posts` }, "lula_tutor_posts", "created_at", (q) => q.eq("status", "review"));
  add({ key: "lula_videos", one: "educator video to watch", many: "educator videos to watch", href: `${LULA}#videos` }, "lula_videos", "created_at", (q) => q.eq("status", "review"));
  add({ key: "lula_games", one: "kid-made game to play", many: "kid-made games to play", href: `${LULA}#games` }, "lula_games", "updated_at", (q) => q.eq("status", "review"));
  add({ key: "hours", one: "tutoring session to check", many: "tutoring sessions to check", href: `${LULA}/tutoring#hours` }, "lula_sessions", "starts_at", (q) => q.eq("status", "done").eq("counted", "waiting"));
  add({ key: "courses", one: "LULA course to read", many: "LULA courses to read", href: `${LULA}/tutoring#courses` }, "lula_course_checks", "asked_at", (q) => q.eq("status", "review"));
  // An educator chose pay or gift for a month and nobody has marked it finished. Only an admin can.
  add({ key: "pay", one: "educator month to finish", many: "educator months to finish", href: `${LULA}/tutoring#months` }, "lula_pay", "chose_at", (q) => q.is("settled_at", null).not("choice", "is", null), ["super_admin"]);
  add({ key: "orders", one: "reward to send", many: "rewards to send", href: `${LULA}/rewards#orders` }, "lula_orders", "asked_at", (q) => q.eq("status", "yes"));
  add({ key: "books", one: "book report to read", many: "book reports to read", href: `${LULA}/rewards#reports` }, "lula_book_reports", "updated_at", (q) => q.eq("status", "review"));
  add({ key: "offers", one: "gift offer to answer", many: "gift offers to answer", href: `${LULA}/rewards#gifts` }, "lula_offers", "created_at", (q) => q.eq("status", "new"));

  add({ key: "orgs", one: "organization asking to join", many: "organizations asking to join", href: "/learning-network/requests" }, "net_org_requests", "created_at", (q) => q.eq("status", "new"));

  // A saved draft, or an older invoice that was finalized and never emailed: the client has not seen it.
  add({ key: "unsent", one: "invoice made but not sent", many: "invoices made but not sent", href: "/billing" }, "invoices", "created_at", (q) => q.in("status", ["draft", "open"]).is("sent_at", null));
  add({ key: "invoices", one: "invoice past its due date", many: "invoices past their due date", href: "/billing" }, "invoices", "due_date", (q) => q.eq("status", "open").lt("due_date", new Date().toISOString()));
  // A monthly donor whose card was declined. Every gift row of the plan carries the mark, so count plans.
  if (can("/donations")) {
    const declined: Promise<Read> = Promise.resolve(
      db.from("donations").select("stripe_subscription_id, created_at").eq("subscription_status", "past_due").eq("test_mode", false).not("stripe_subscription_id", "is", null).limit(1000)
    ).then(
      ({ data, error }: { data: { stripe_subscription_id: string }[] | null; error: { code: string } | null }) =>
        error ? (NOT_SET_UP.has(error.code) ? "off" : "failed") : { count: new Set((data ?? []).map((g) => g.stripe_subscription_id)).size, oldest: null },
      () => "failed" as const
    );
    rows.push({ key: "declined", one: "monthly gift with a declined card", many: "monthly gifts with a declined card", href: "/donations/donors", q: declined });
  }
  add({ key: "thanks", one: "gift with no thank-you sent", many: "gifts with no thank-you sent", href: "/donations" }, "donations", "created_at", (q) => q.eq("payment_status", "succeeded").eq("acknowledgment_sent", false).eq("test_mode", false));

  const reads = await Promise.all(rows.map((r) => r.q));
  const out: WaitingList = { rows: [], unread: [] };
  rows.forEach(({ q: _q, ...row }, i) => {
    const r = reads[i];
    if (r === "failed") out.unread.push(row.many);
    else if (r !== "off" && r.count > 0) out.rows.push({ ...row, count: r.count, oldest: r.oldest });
  });
  out.rows.sort((a, b) => Number(!!b.urgent) - Number(!!a.urgent));
  return out;
});

/** Whole days since a moment. */
export const daysWaiting = (iso: string) => Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 86_400_000));

export interface MenuBadge {
  count: number;
  urgent: boolean;
}
/** What's waiting under each menu item: the item a row's page sits under, closest match first. */
export function menuBadges(role: string, rows: Waiting[]): Record<string, MenuBadge> {
  const items = menuFor(role).flatMap((g) => g.items.map((i) => i.href)).sort((a, b) => b.length - a.length);
  const out: Record<string, MenuBadge> = {};
  for (const w of rows) {
    const path = w.href.split("#")[0];
    const item = items.find((href) => path === href || path.startsWith(`${href}/`));
    if (!item) continue;
    const b = (out[item] ??= { count: 0, urgent: false });
    b.count += w.count;
    b.urgent ||= !!w.urgent;
  }
  return out;
}
