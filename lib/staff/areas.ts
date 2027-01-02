// Who on staff can open what. The menu and the check on each area both read
// this one list, so a page is never in someone's menu and closed to them, or
// open to them and missing from their menu.

import type { UserRole } from "@/types/database";

const CASES: UserRole[] = ["super_admin", "case_worker"];
const SALES: UserRole[] = ["super_admin", "sales_lead"];
const EVERYONE: UserRole[] = ["super_admin", "case_worker", "sales_lead", "technician", "event_coordinator"];

export interface StaffArea {
  href: string;
  name: string;
  roles: UserRole[];
  /** The menu heading it sits under. Left out: it works, but isn't in the menu. */
  group?: string;
}

export const STAFF_AREAS: StaffArea[] = [
  // Everyone has Home, for what's waiting on them. Case managers still land on their cases (homeFor).
  { href: "/dashboard", name: "Home", roles: EVERYONE, group: "" },
  { href: "/travis", name: "My cases", roles: CASES, group: "" },
  // Each report shows only to the roles that own that work (lib/staff/reports.ts).
  { href: "/reports", name: "Reports", roles: ["super_admin", "sales_lead", "case_worker", "event_coordinator"], group: "" },

  { href: "/leads", name: "Leads", roles: ["super_admin", "sales_lead", "case_worker"], group: "People" },
  { href: "/program-management/participants", name: "Participants", roles: CASES, group: "People" },
  { href: "/program-management/cohorts", name: "Cohorts", roles: CASES, group: "People" },
  { href: "/program-requests", name: "Program requests", roles: CASES, group: "People" },
  { href: "/teen-waitlist", name: "Teen waiting list", roles: CASES, group: "People" },
  { href: "/resources", name: "Resources", roles: CASES, group: "People" },
  { href: "/emails", name: "Emails", roles: ["super_admin", "case_worker", "sales_lead"], group: "People" },
  { href: "/documents", name: "Documents", roles: ["super_admin", "case_worker", "sales_lead"], group: "People" },

  { href: "/learning-network/lula", name: "LULA desk", roles: CASES, group: "LULA" },
  { href: "/learning-network/lula/tutoring", name: "Tutoring", roles: CASES, group: "LULA" },
  { href: "/learning-network/lula/rewards", name: "Rewards", roles: CASES, group: "LULA" },

  { href: "/learning-network", name: "Partner sites", roles: CASES, group: "Learning Network" },
  { href: "/learning-network/requests", name: "Requests to join", roles: CASES, group: "Learning Network" },
  { href: "/learning-network/outcomes", name: "Outcomes", roles: CASES, group: "Learning Network" },

  { href: "/clients", name: "IT service clients", roles: SALES, group: "Business" },
  { href: "/billing", name: "Billing", roles: SALES, group: "Business" },
  { href: "/signups", name: "Sign-up numbers", roles: SALES, group: "Business" },
  { href: "/workforce", name: "Workforce", roles: SALES, group: "Business" },

  { href: "/donations", name: "Donations", roles: ["super_admin"], group: "Giving and events" },
  { href: "/events-admin", name: "Events", roles: ["super_admin", "event_coordinator"], group: "Giving and events" },

  // The courses on the old participant portal, and blog posts (the public blog is off, so these stay with staff).
  { href: "/courses", name: "Old portal courses", roles: CASES, group: "More" },
  { href: "/blog-manager", name: "Blog drafts", roles: ["super_admin"], group: "More" },

  // Everyone's own account. It lives in the menu under their name.
  { href: "/settings", name: "Settings", roles: EVERYONE },
  // The programs overview: reached from Participants and Cohorts.
  { href: "/program-management", name: "Programs", roles: CASES },
];

const under = (path: string, href: string) => path === href || path.startsWith(`${href}/`);

/** The area a page belongs to: the longest one its address sits under. */
export function areaOf(path: string): StaffArea | null {
  const clean = path.split(/[?#]/)[0];
  return STAFF_AREAS.filter((a) => under(clean, a.href)).sort((a, b) => b.href.length - a.href.length)[0] ?? null;
}

export const isStaffPath = (path: string) => !!areaOf(path);

export function canOpen(role: string, path: string): boolean {
  const area = areaOf(path);
  return !!area && area.roles.includes(role as UserRole);
}

/** Where someone lands after signing in. */
export const homeFor = (role: string) => (role === "case_worker" ? "/travis" : "/dashboard");

export interface StaffMenuGroup {
  title: string;
  items: StaffArea[];
}
/** The menu for one role, in order, with empty headings left out. */
export function menuFor(role: string): StaffMenuGroup[] {
  const groups: StaffMenuGroup[] = [];
  for (const a of STAFF_AREAS) {
    if (a.group === undefined || !a.roles.includes(role as UserRole)) continue;
    const g = groups.find((x) => x.title === a.group) ?? groups[groups.push({ title: a.group, items: [] }) - 1];
    g.items.push(a);
  }
  return groups;
}

export const ROLE_NAMES: Record<string, string> = {
  super_admin: "Admin",
  case_worker: "Case manager",
  sales_lead: "Sales lead",
  technician: "Technician",
  event_coordinator: "Event coordinator",
};
