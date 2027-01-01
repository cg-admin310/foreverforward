"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import {
  FileText,
  Download,
  Calendar,
  Users,
  DollarSign,
  TrendingUp,
  GraduationCap,
  Building2,
  Heart,
  Ticket,
  BarChart3,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  ProgramOutcomesReport,
  FinancialSummaryReport,
  MspServiceReport,
  DonationSummaryReport,
  EventAttendanceReport,
} from "@/lib/actions/reports";

type ReportType =
  | "program_outcomes"
  | "financial_summary"
  | "msp_service"
  | "donation_summary"
  | "event_attendance"
  | "workforce_utilization";

interface ReportConfig {
  id: ReportType;
  name: string;
  description: string;
  icon: typeof FileText;
  color: string;
  bg: string;
}

const reportTypes: ReportConfig[] = [
  {
    id: "program_outcomes",
    name: "Program Outcomes",
    description: "Enrollment, completion rates, certifications, demographics",
    icon: GraduationCap,
    color: "text-[var(--ff-secondary)]",
    bg: "bg-[#E8EEFB] ff-light",
  },
  {
    id: "financial_summary",
    name: "Financial Summary",
    description: "Revenue by source, monthly trends, outstanding receivables",
    icon: DollarSign,
    color: "text-green-600",
    bg: "bg-green-50",
  },
  {
    id: "msp_service",
    name: "MSP Service Report",
    description: "Clients served, revenue per client, SLA performance",
    icon: Building2,
    color: "text-blue-600",
    bg: "bg-blue-50",
  },
  {
    id: "donation_summary",
    name: "Donation Summary",
    description: "Donor stats, gift history, recurring vs one-time",
    icon: Heart,
    color: "text-pink-600",
    bg: "bg-pink-50",
  },
  {
    id: "event_attendance",
    name: "Event Attendance",
    description: "Event stats, ticket sales, check-in rates",
    icon: Ticket,
    color: "text-purple-600",
    bg: "bg-purple-50",
  },
  {
    id: "workforce_utilization",
    name: "Workforce Utilization",
    description: "Technician assignments, hours logged, availability",
    icon: Users,
    color: "text-[var(--ff-accent)]",
    bg: "bg-[#FEF4E2] ff-light",
  },
];

interface ReportsClientProps {
  /** The report to open first, from a link. */
  startWith?: string;
  programOutcomes: ProgramOutcomesReport | null;
  financialSummary: FinancialSummaryReport | null;
  mspService: MspServiceReport | null;
  donationSummary: DonationSummaryReport | null;
  eventAttendance: EventAttendanceReport | null;
}

export function ReportsClient({
  startWith,
  programOutcomes,
  financialSummary,
  mspService,
  donationSummary,
  eventAttendance,
}: ReportsClientProps) {
  const [selectedReport, setSelectedReport] = useState<ReportType>(
    (reportTypes.find((r) => r.id === startWith)?.id ?? "program_outcomes") as ReportType
  );
  const [dateRange, setDateRange] = useState("all_time");
  const [isGenerating, setIsGenerating] = useState(false);

  const handleGenerate = () => {
    setIsGenerating(true);
    // In production, this would re-fetch data with the selected date range
    setTimeout(() => setIsGenerating(false), 1500);
  };

  const handleExportPDF = () => {
    // In production, this would generate a PDF of the current report
    alert("PDF export coming soon!");
  };

  const handleExportCSV = () => {
    // In production, this would export data as CSV
    alert("CSV export coming soon!");
  };

  const renderReportContent = () => {
    switch (selectedReport) {
      case "program_outcomes":
        if (!programOutcomes) {
          return <EmptyState message="No program data available" />;
        }
        return (
          <div className="space-y-6">
            {/* Enrollment by Program */}
            <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
              <h3 className="font-semibold text-[#0F1E45] mb-4">Enrollment by Program</h3>
              {programOutcomes.enrollmentByProgram.length > 0 ? (
                <div className="space-y-4">
                  {programOutcomes.enrollmentByProgram.map((program) => (
                    <div key={program.program} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-[var(--ff-muted)]">{program.programName}</span>
                        <span className="text-sm text-[var(--ff-subtle)]">
                          {program.completed}/{program.enrolled} completed ({program.rate}%)
                        </span>
                      </div>
                      <div className="h-3 bg-[#CBD2E3] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#2B4C9B] rounded-full transition-all"
                          style={{ width: `${program.rate}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--ff-subtle)]">No enrollment data yet</p>
              )}
            </div>

            {/* Stats Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
                <p className="text-sm text-[var(--ff-subtle)]">Total Enrolled</p>
                <p className="text-2xl font-bold text-[#0F1E45]">
                  {programOutcomes.totalEnrolled}
                </p>
              </div>
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
                <p className="text-sm text-[var(--ff-subtle)]">Total Completed</p>
                <p className="text-2xl font-bold text-[var(--ff-secondary)]">
                  {programOutcomes.totalCompleted}
                </p>
              </div>
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
                <p className="text-sm text-[var(--ff-subtle)]">Currently Active</p>
                <p className="text-2xl font-bold text-[var(--ff-accent)]">{programOutcomes.totalActive}</p>
              </div>
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
                <p className="text-sm text-[var(--ff-subtle)]">Certifications Passed</p>
                <p className="text-2xl font-bold text-[#0F1E45]">
                  {programOutcomes.certificationsPassed}
                </p>
              </div>
            </div>

            {/* Certification Stats */}
            <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
              <h3 className="font-semibold text-[#0F1E45] mb-4">Certification Performance</h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <p className="text-3xl font-bold text-green-600">{programOutcomes.certificationsPassed}</p>
                  <p className="text-sm text-[var(--ff-subtle)]">Passed</p>
                </div>
                <div className="text-center p-4 bg-red-50 rounded-lg">
                  <p className="text-3xl font-bold text-red-600">{programOutcomes.certificationsFailed}</p>
                  <p className="text-sm text-[var(--ff-subtle)]">Failed</p>
                </div>
                <div className="text-center p-4 bg-yellow-50 rounded-lg">
                  <p className="text-3xl font-bold text-yellow-600">{programOutcomes.certificationsPending}</p>
                  <p className="text-sm text-[var(--ff-subtle)]">Pending</p>
                </div>
                <div className="text-center p-4 bg-[#FEF4E2] ff-light rounded-lg">
                  <p className="text-3xl font-bold text-[var(--ff-accent)]">{programOutcomes.passRate}%</p>
                  <p className="text-sm text-[var(--ff-subtle)]">Pass Rate</p>
                </div>
              </div>
            </div>
          </div>
        );

      case "financial_summary":
        if (!financialSummary) {
          return <EmptyState message="No financial data available" />;
        }
        return (
          <div className="space-y-6">
            {/* Revenue Overview */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "MSP Revenue", value: financialSummary.revenue.msp, color: "text-blue-600" },
                { label: "Donations", value: financialSummary.revenue.donations, color: "text-pink-600" },
                { label: "Events", value: financialSummary.revenue.events, color: "text-purple-600" },
                { label: "Total Revenue", value: financialSummary.revenue.total, color: "text-[var(--ff-accent)]" },
              ].map((item) => (
                <motion.div
                  key={item.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4"
                >
                  <p className="text-sm text-[var(--ff-subtle)]">{item.label}</p>
                  <p className={`text-2xl font-bold ${item.color}`}>
                    ${item.value.toLocaleString()}
                  </p>
                </motion.div>
              ))}
            </div>

            {/* Revenue by Source Chart */}
            <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
              <h3 className="font-semibold text-[#0F1E45] mb-4">Revenue by Source</h3>
              {financialSummary.revenue.total > 0 ? (
                <div className="flex items-end justify-around h-48 gap-4">
                  {[
                    { label: "MSP", value: financialSummary.revenue.msp, color: "bg-blue-500" },
                    { label: "Donations", value: financialSummary.revenue.donations, color: "bg-pink-500" },
                    { label: "Events", value: financialSummary.revenue.events, color: "bg-purple-500" },
                  ].map((item) => {
                    const maxValue = Math.max(
                      financialSummary.revenue.msp,
                      financialSummary.revenue.donations,
                      financialSummary.revenue.events
                    );
                    const height = maxValue > 0 ? (item.value / maxValue) * 100 : 0;
                    return (
                      <div key={item.label} className="flex flex-col items-center gap-2 flex-1">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${height}%` }}
                          transition={{ duration: 0.5 }}
                          className={`w-full max-w-16 ${item.color} rounded-t`}
                        />
                        <span className="text-xs text-[var(--ff-subtle)]">{item.label}</span>
                        <span className="text-sm font-semibold">${(item.value / 1000).toFixed(1)}k</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[var(--ff-subtle)] text-center py-8">No revenue data yet</p>
              )}
            </div>

            {/* Monthly Trend */}
            <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
              <h3 className="font-semibold text-[#0F1E45] mb-4">Monthly Revenue Trend</h3>
              {financialSummary.monthlyTrend.some((m) => m.amount > 0) ? (
                <div className="flex items-end justify-around h-32 gap-4">
                  {financialSummary.monthlyTrend.map((month, i) => {
                    const maxAmount = Math.max(...financialSummary.monthlyTrend.map((m) => m.amount));
                    const height = maxAmount > 0 ? (month.amount / maxAmount) * 100 : 0;
                    return (
                      <div key={month.month} className="flex flex-col items-center gap-2 flex-1">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${height}%` }}
                          transition={{ duration: 0.5, delay: i * 0.1 }}
                          className="w-full max-w-20 bg-[#F2A93B] rounded-t"
                        />
                        <span className="text-sm text-[var(--ff-subtle)]">{month.month}</span>
                        <span className="text-sm font-semibold">${(month.amount / 1000).toFixed(1)}k</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[var(--ff-subtle)] text-center py-8">No monthly data yet</p>
              )}
            </div>

            {/* Outstanding & Donors */}
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="bg-[#FEF4E2] ff-light rounded-xl border border-[#F2A93B]/30 p-4">
                <p className="text-sm text-[var(--ff-muted)]">Outstanding Receivables</p>
                <p className="text-2xl font-bold text-[var(--ff-accent)]">
                  ${financialSummary.outstanding.toLocaleString()}
                </p>
              </div>
              <div className="bg-[#E8EEFB] ff-light rounded-xl border border-[#2B4C9B]/30 p-4">
                <p className="text-sm text-[var(--ff-muted)]">Recurring Donors</p>
                <p className="text-2xl font-bold text-[var(--ff-secondary)]">
                  {financialSummary.recurringDonors}
                </p>
              </div>
            </div>
          </div>
        );

      case "msp_service":
        if (!mspService) {
          return <EmptyState message="No MSP service data available" />;
        }
        return (
          <div className="space-y-6">
            {/* MSP Stats */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: "Active Clients", value: mspService.activeClients, icon: Building2, color: "text-blue-600", bg: "bg-blue-50" },
                { label: "Monthly Recurring", value: `$${mspService.mrr.toLocaleString()}`, icon: DollarSign, color: "text-green-600", bg: "bg-green-50" },
                { label: "Avg Revenue/Client", value: `$${mspService.avgRevenuePerClient.toLocaleString()}`, icon: TrendingUp, color: "text-[var(--ff-accent)]", bg: "bg-[#FEF4E2] ff-light" },
                { label: "Pipeline Value", value: `$${mspService.pipelineValue.toLocaleString()}`, icon: BarChart3, color: "text-[var(--ff-secondary)]", bg: "bg-[#E8EEFB] ff-light" },
              ].map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm text-[var(--ff-subtle)]">{stat.label}</p>
                      <p className="text-2xl font-bold text-[#0F1E45] mt-1">{stat.value}</p>
                    </div>
                    <div className={`p-2 rounded-lg ${stat.bg}`}>
                      <stat.icon className={`h-5 w-5 ${stat.color}`} />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Client Revenue Breakdown */}
            <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
              <h3 className="font-semibold text-[#0F1E45] mb-4">Revenue by Client</h3>
              {mspService.clientsByRevenue.length > 0 ? (
                <div className="space-y-4">
                  {mspService.clientsByRevenue.map((client, i) => {
                    const maxRevenue = Math.max(...mspService.clientsByRevenue.map((c) => c.revenue));
                    return (
                      <div key={client.name} className="flex items-center justify-between">
                        <span className="text-sm text-[var(--ff-muted)]">{client.name}</span>
                        <div className="flex items-center gap-4">
                          <div className="w-32 h-2 bg-[#CBD2E3] rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${(client.revenue / maxRevenue) * 100}%` }}
                              transition={{ duration: 0.5, delay: i * 0.1 }}
                              className="h-full bg-[#2B4C9B] rounded-full"
                            />
                          </div>
                          <span className="text-sm font-semibold w-20 text-right">
                            ${client.revenue.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[var(--ff-subtle)]">No client revenue data yet</p>
              )}
            </div>

            {/* Pipeline Stats */}
            <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-[var(--ff-muted)]">Leads in Pipeline</p>
                  <p className="text-xl font-bold text-[#0F1E45]">{mspService.leadsInPipeline}</p>
                </div>
                <div>
                  <p className="text-sm text-[var(--ff-muted)]">Estimated Pipeline Value</p>
                  <p className="text-xl font-bold text-[var(--ff-accent)]">${mspService.pipelineValue.toLocaleString()}</p>
                </div>
              </div>
            </div>
          </div>
        );

      case "donation_summary":
        if (!donationSummary) {
          return <EmptyState message="No donation data available" />;
        }
        return (
          <div className="space-y-6">
            {/* Donation Stats */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
                <p className="text-sm text-[var(--ff-subtle)]">Total Donations</p>
                <p className="text-2xl font-bold text-[#0F1E45]">{donationSummary.totalDonations}</p>
              </div>
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
                <p className="text-sm text-[var(--ff-subtle)]">Total Amount</p>
                <p className="text-2xl font-bold text-[var(--ff-accent)]">${donationSummary.totalAmount.toLocaleString()}</p>
              </div>
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
                <p className="text-sm text-[var(--ff-subtle)]">Recurring Donors</p>
                <p className="text-2xl font-bold text-pink-600">{donationSummary.recurringDonors}</p>
              </div>
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
                <p className="text-sm text-[var(--ff-subtle)]">Average Donation</p>
                <p className="text-2xl font-bold text-[var(--ff-secondary)]">${donationSummary.avgDonation.toLocaleString()}</p>
              </div>
            </div>

            {/* Monthly Breakdown */}
            <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
              <h3 className="font-semibold text-[#0F1E45] mb-4">Monthly Donations</h3>
              {donationSummary.donationsByMonth.some((m) => m.amount > 0) ? (
                <div className="flex items-end justify-around h-32 gap-4">
                  {donationSummary.donationsByMonth.map((month, i) => {
                    const maxAmount = Math.max(...donationSummary.donationsByMonth.map((m) => m.amount));
                    const height = maxAmount > 0 ? (month.amount / maxAmount) * 100 : 0;
                    return (
                      <div key={month.month} className="flex flex-col items-center gap-2 flex-1">
                        <motion.div
                          initial={{ height: 0 }}
                          animate={{ height: `${height}%` }}
                          transition={{ duration: 0.5, delay: i * 0.1 }}
                          className="w-full max-w-20 bg-pink-500 rounded-t"
                        />
                        <span className="text-sm text-[var(--ff-subtle)]">{month.month}</span>
                        <span className="text-xs font-semibold">${(month.amount / 1000).toFixed(1)}k ({month.count})</span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-sm text-[var(--ff-subtle)] text-center py-8">No donation data yet</p>
              )}
            </div>

            {/* Top Donors */}
            <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
              <h3 className="font-semibold text-[#0F1E45] mb-4">Top Donors</h3>
              {donationSummary.topDonors.length > 0 ? (
                <div className="space-y-4">
                  {donationSummary.topDonors.map((donor, i) => (
                    <div key={donor.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="w-6 h-6 rounded-full bg-pink-100 flex items-center justify-center text-xs font-bold text-pink-600">
                          {i + 1}
                        </span>
                        <span className="text-sm text-[var(--ff-muted)]">{donor.name}</span>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-xs text-[var(--ff-subtle)]">{donor.count} gifts</span>
                        <span className="text-sm font-semibold text-[var(--ff-accent)]">
                          ${donor.total.toLocaleString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--ff-subtle)]">No donor data yet</p>
              )}
            </div>
          </div>
        );

      case "event_attendance":
        if (!eventAttendance) {
          return <EmptyState message="No event data available" />;
        }
        return (
          <div className="space-y-6">
            {/* Event Stats */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
                <p className="text-sm text-[var(--ff-subtle)]">Total Events</p>
                <p className="text-2xl font-bold text-[#0F1E45]">{eventAttendance.totalEvents}</p>
              </div>
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
                <p className="text-sm text-[var(--ff-subtle)]">Total Attendees</p>
                <p className="text-2xl font-bold text-purple-600">{eventAttendance.totalAttendees}</p>
              </div>
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
                <p className="text-sm text-[var(--ff-subtle)]">Ticket Revenue</p>
                <p className="text-2xl font-bold text-[var(--ff-accent)]">${eventAttendance.totalRevenue.toLocaleString()}</p>
              </div>
              <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
                <p className="text-sm text-[var(--ff-subtle)]">Avg Attendance</p>
                <p className="text-2xl font-bold text-[var(--ff-secondary)]">{eventAttendance.avgAttendance}</p>
              </div>
            </div>

            {/* Event List */}
            <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
              <h3 className="font-semibold text-[#0F1E45] mb-4">Recent Events</h3>
              {eventAttendance.eventStats.length > 0 ? (
                <div className="space-y-4">
                  {eventAttendance.eventStats.map((event) => (
                    <div key={event.name} className="flex items-center justify-between py-2 border-b border-[#CBD2E3] last:border-0">
                      <div>
                        <p className="font-medium text-[#0F1E45]">{event.name}</p>
                        <p className="text-sm text-[var(--ff-subtle)]">
                          {new Date(event.date).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-sm font-semibold text-purple-600">{event.attendees}</p>
                          <p className="text-xs text-[var(--ff-subtle)]">attendees</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-semibold text-[var(--ff-accent)]">${event.revenue.toLocaleString()}</p>
                          <p className="text-xs text-[var(--ff-subtle)]">revenue</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-[var(--ff-subtle)]">No event data yet</p>
              )}
            </div>
          </div>
        );

      default:
        return (
          <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-12 text-center">
            <FileText className="h-12 w-12 text-[var(--ff-subtle)] mx-auto mb-4" />
            <h3 className="font-semibold text-[#0F1E45] mb-2">Report Coming Soon</h3>
            <p className="text-[var(--ff-subtle)]">
              This report type is under development. Check back soon!
            </p>
          </div>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E45]">Reports</h1>
          <p className="text-[var(--ff-muted)]">Generate and export organizational reports</p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={handleGenerate} disabled={isGenerating}>
            {isGenerating ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <RefreshCw className="h-4 w-4 mr-2" />
            )}
            Refresh Data
          </Button>
          <Button onClick={handleExportPDF}>
            <Download className="h-4 w-4 mr-2" />
            Export PDF
          </Button>
        </div>
      </div>

      {/* Report Type Selection */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {reportTypes.map((report, index) => (
          <motion.button
            key={report.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            onClick={() => setSelectedReport(report.id)}
            className={`text-left p-4 rounded-xl border transition-all ${
              selectedReport === report.id
                ? "border-[#F2A93B] bg-[#FEF4E2] ff-light shadow-md"
                : "border-[#CBD2E3] bg-white ff-light hover:border-[#F2A93B]"
            }`}
          >
            <div className="flex items-start gap-3">
              <div className={`p-2 rounded-lg ${report.bg}`}>
                <report.icon className={`h-5 w-5 ${report.color}`} />
              </div>
              <div>
                <h3 className="font-semibold text-[#0F1E45]">{report.name}</h3>
                <p className="text-sm text-[var(--ff-subtle)] mt-1">{report.description}</p>
              </div>
            </div>
          </motion.button>
        ))}
      </div>

      {/* Date Range Filter */}
      <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2 text-sm text-[var(--ff-subtle)]">
            <Calendar className="h-4 w-4" />
            <span>Date Range:</span>
          </div>
          <div className="flex gap-2">
            {[
              { value: "this_month", label: "This Month" },
              { value: "last_month", label: "Last Month" },
              { value: "this_quarter", label: "This Quarter" },
              { value: "this_year", label: "This Year" },
              { value: "all_time", label: "All Time" },
            ].map((range) => (
              <button
                key={range.value}
                onClick={() => setDateRange(range.value)}
                className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                  dateRange === range.value
                    ? "bg-[#F2A93B] text-[#0F1E45]"
                    : "bg-white ff-light text-[var(--ff-muted)] border border-[#CBD2E3] hover:border-[#F2A93B]"
                }`}
              >
                {range.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Report Content */}
      <motion.div
        key={selectedReport}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
      >
        {renderReportContent()}
      </motion.div>

      {/* Export Options */}
      <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="text-sm text-[var(--ff-subtle)]">Export as:</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handleExportPDF}>
                <FileText className="h-4 w-4 mr-1" />
                PDF
              </Button>
              <Button variant="outline" size="sm" onClick={handleExportCSV}>
                <BarChart3 className="h-4 w-4 mr-1" />
                CSV
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm">
              Schedule Report
            </Button>
            <Button variant="outline" size="sm">
              Email Report
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-12 text-center">
      <FileText className="h-12 w-12 text-[var(--ff-subtle)] mx-auto mb-4" />
      <h3 className="font-semibold text-[#0F1E45] mb-2">No Data Yet</h3>
      <p className="text-[var(--ff-subtle)]">{message}</p>
    </div>
  );
}
