import {
  getProgramOutcomesReport,
  getFinancialSummaryReport,
  getMspServiceReport,
  getDonationSummaryReport,
  getEventAttendanceReport,
} from "@/lib/actions/reports";
import { RecordEmpty, RecordPage } from "@/components/admin/record-page";
import { getStaffFor } from "@/lib/auth";
import { reportsFor, type ReportId } from "@/lib/staff/reports";
import { ReportsClient } from "./reports-client";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reports" };

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ report?: string }>;
}) {
  const { report } = await searchParams;
  const staff = await getStaffFor("/reports");
  // Only the reports this role owns are asked for at all.
  const mine = reportsFor(staff.role);
  if (mine.length === 0) {
    return (
      <RecordPage title="Reports" intro="Numbers from the records on file.">
        <RecordEmpty title="There are no reports for your role yet" />
      </RecordPage>
    );
  }
  const ask = <T,>(id: ReportId, run: () => Promise<{ success: boolean; data?: T }>) =>
    mine.includes(id) ? run().then((r) => (r.success ? r.data ?? null : null), () => null) : Promise.resolve(null);

  const [programOutcomes, financialSummary, mspService, donationSummary, eventAttendance] = await Promise.all([
    ask("program_outcomes", () => getProgramOutcomesReport()),
    ask("financial_summary", () => getFinancialSummaryReport()),
    ask("msp_service", () => getMspServiceReport()),
    ask("donation_summary", () => getDonationSummaryReport()),
    ask("event_attendance", () => getEventAttendanceReport()),
  ]);

  return (
    <ReportsClient
      startWith={report}
      mine={mine}
      programOutcomes={programOutcomes}
      financialSummary={financialSummary}
      mspService={mspService}
      donationSummary={donationSummary}
      eventAttendance={eventAttendance}
    />
  );
}
