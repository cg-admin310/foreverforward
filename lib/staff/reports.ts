// Which reports each role can open. A report belongs to the roles that own
// that part of the work, the same way the menu does.

import { canOpen } from "@/lib/staff/areas";

export type ReportId = "program_outcomes" | "financial_summary" | "msp_service" | "donation_summary" | "event_attendance";

/** The page whose roles may read each report. */
const OWNER: Record<ReportId, string> = {
  program_outcomes: "/program-management/participants",
  // Every kind of money together: admins only, like Donations.
  financial_summary: "/donations",
  msp_service: "/clients",
  donation_summary: "/donations",
  event_attendance: "/events-admin",
};

export const REPORT_IDS = Object.keys(OWNER) as ReportId[];

export function reportsFor(role: string): ReportId[] {
  return REPORT_IDS.filter((id) => canOpen(role, OWNER[id]));
}
