"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { markImpactUpdateSent } from "@/lib/actions/donations";
import { motion } from "framer-motion";
import {
  Heart,
  Search,
  Download,
  DollarSign,
  TrendingUp,
  RefreshCw,
  Gift,
  ExternalLink,
  Users,
  Award,
  Star,
  Crown,
  AlertCircle,
  Calendar,
  BarChart3,
  PieChart,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { dayLabel } from "@/lib/day";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { exportGifts } from "@/lib/actions/donors";
import { downloadCsv } from "./download-csv";
import { TestBanner } from "./test-banner";
import { donorTier } from "@/lib/donor-tier";
import type { AllocationSummary } from "@/lib/actions/donations";
import { AllocationType, Donation, DonorTier, ImpactMetric } from "@/types/database";

interface DonorSummary {
  id: string;
  name: string;
  email: string;
  totalGiven: number;
  donationCount: number;
  lastDonation: string;
  type: "one_time" | "recurring";
  recurringAmount: number | null;
  acknowledged: boolean;
  tier?: DonorTier;
}

interface DonorTierStats {
  founding: number;
  champion: number;
  supporter: number;
  friend: number;
  total: number;
}

interface DonationStats {
  totalThisMonth: number;
  totalThisYear: number;
  recurringDonors: number;
  pendingAcknowledgments: number;
  totalDonors?: number;
  averageDonation?: number;
}

interface PendingAction {
  type: "thank_you" | "impact_update" | "milestone" | "tier_upgrade" | "statement";
  href?: string;
  donorId?: string;
  donationId?: string;
  email: string;
  name: string;
  description: string;
  dueDate?: string;
}

interface DonationsClientProps {
  stats: DonationStats;
  donors: DonorSummary[];
  recentDonations: Donation[];
  tierStats?: DonorTierStats;
  impactMetrics?: ImpactMetric[];
  allocation?: AllocationSummary | null;
  pendingActions?: PendingAction[];
  testing: boolean;
}

const tierConfig: Record<
  DonorTier,
  { label: string; color: string; bg: string; icon: typeof Crown; threshold: string }
> = {
  founding: {
    label: "Founding Partner",
    color: "text-purple-700",
    bg: "bg-purple-100",
    icon: Crown,
    threshold: "$10,000+ given",
  },
  champion: {
    label: "Champion",
    color: "text-[var(--ff-accent)]",
    bg: "bg-[#FEF4E2] ff-light",
    icon: Award,
    threshold: "$2,500+ given",
  },
  supporter: {
    label: "Supporter",
    color: "text-[var(--ff-secondary)]",
    bg: "bg-[#E8EEFB] ff-light",
    icon: Star,
    threshold: "$500+ given",
  },
  friend: {
    label: "Friend",
    color: "text-blue-600",
    bg: "bg-blue-50",
    icon: Heart,
    threshold: "Under $500",
  },
};

const allocationConfig: Record<AllocationType, { label: string; color: string }> = {
  program: { label: "Programs", color: "bg-[#2B4C9B]" },
  services: { label: "Services", color: "bg-[#5B7FD1]" },
  events: { label: "Events", color: "bg-blue-500" },
  operations: { label: "Operations", color: "bg-[#F2A93B]" },
  general: { label: "General", color: "bg-gray-400" },
};

export function DonationsClient({
  stats,
  donors,
  recentDonations,
  tierStats,
  impactMetrics,
  allocation,
  pendingActions,
  testing,
}: DonationsClientProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [tierFilter, setTierFilter] = useState("all");
  const [isExporting, setIsExporting] = useState(false);
  const [showAllActions, setShowAllActions] = useState(false);
  const router = useRouter();
  const [markingDone, setMarkingDone] = useState<string | null>(null);
  const handleImpactDone = async (donationId: string, name: string) => {
    setMarkingDone(donationId);
    try {
      const result = await markImpactUpdateSent(donationId);
      if (result.success) {
        toast.success(`Marked done for ${name}.`);
        router.refresh();
      } else {
        toast.error(result.error || "That didn't save. Try again.");
      }
    } catch {
      toast.error("That didn't save. Refresh the page and try again.");
    } finally {
      setMarkingDone(null);
    }
  };

  const handleExport = async () => {
    setIsExporting(true);
    const result = await exportGifts(null).catch(() => null);
    setIsExporting(false);
    if (result?.success) downloadCsv(`gifts-${new Date().toISOString().slice(0, 10)}.csv`, result.csv);
    else alert(result?.error ?? "The export didn't work. Please try again.");
  };

  // Add tier to donors based on totalGiven
  const donorsWithTier = donors.map((donor) => ({
    ...donor,
    tier: donor.tier || donorTier(donor.totalGiven),
  }));

  const filteredDonors = donorsWithTier.filter((donor) => {
    const matchesSearch =
      donor.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      donor.email.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType = typeFilter === "all" || donor.type === typeFilter;
    const matchesTier = tierFilter === "all" || donor.tier === tierFilter;
    return matchesSearch && matchesType && matchesTier;
  });

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const displayedActions = showAllActions
    ? pendingActions
    : pendingActions?.slice(0, 3);

  return (
    <div className="space-y-6">
      {testing && <TestBanner />}
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E45]">Donations</h1>
          <p className="text-[var(--ff-muted)]">
            Manage donors, track contributions, and demonstrate impact
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Button asChild>
            <Link className="inline-flex items-center" href="/donations/record">
              <Gift className="h-4 w-4 mr-2" />
              Record a gift
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link className="inline-flex items-center" href="/donations/giving-list">
              <Gift className="h-4 w-4 mr-2" />
              Giving list
            </Link>
          </Button>
          <Button asChild variant="outline">
            <Link className="inline-flex items-center" href="/donations/donors">
              <Users className="h-4 w-4 mr-2" />
              Donor list
            </Link>
          </Button>
          <Button variant="outline" onClick={handleExport} disabled={isExporting}>
            <Download className="h-4 w-4 mr-2" />
            {isExporting ? "Exporting..." : "Export gifts"}
          </Button>
          <Button asChild variant="outline">
            <Link className="inline-flex items-center" href="/reports?report=program_outcomes">
              <BarChart3 className="h-4 w-4 mr-2" />
              Impact report
            </Link>
          </Button>
          <Button asChild variant="outline">
            <a className="inline-flex items-center" href="/get-involved/donate" target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4 mr-2" />
              Donate Page
            </a>
          </Button>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
        {[
          {
            label: "This Month",
            value: `$${stats.totalThisMonth.toLocaleString()}`,
            icon: DollarSign,
            color: "text-[var(--ff-secondary)]",
            bg: "bg-[#E8EEFB] ff-light",
          },
          {
            label: "Year to Date",
            value: `$${stats.totalThisYear.toLocaleString()}`,
            icon: TrendingUp,
            color: "text-[var(--ff-accent)]",
            bg: "bg-[#FEF4E2] ff-light",
          },
          {
            label: "Recurring",
            value: stats.recurringDonors,
            icon: RefreshCw,
            color: "text-blue-600",
            bg: "bg-blue-50",
          },
          {
            label: "Total Donors",
            value: stats.totalDonors || donorsWithTier.length,
            icon: Users,
            color: "text-purple-600",
            bg: "bg-purple-50",
          },
          {
            label: "Avg Donation",
            value: `$${(stats.averageDonation || 0).toLocaleString()}`,
            icon: BarChart3,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
          },
          {
            label: "Receipts Owed",
            value: stats.pendingAcknowledgments,
            icon: Heart,
            color: "text-pink-600",
            bg: "bg-pink-50",
          },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
            className="bg-white ff-light rounded-xl p-4 border border-[#CBD2E3]"
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-[var(--ff-subtle)]">{stat.label}</p>
                <p className="text-xl font-bold text-[#0F1E45] mt-1">{stat.value}</p>
              </div>
              <div className={`p-2 rounded-lg ${stat.bg}`}>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Donor Tiers & Allocation Row */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Donor Tiers Pyramid */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-[#0F1E45]">Donor Tiers</h2>
            <Users className="h-5 w-5 text-[var(--ff-subtle)]" />
          </div>
          <div className="space-y-3">
            {(["founding", "champion", "supporter", "friend"] as DonorTier[]).map((tier) => {
              const config = tierConfig[tier];
              const count = tierStats?.[tier] || 0;
              const percentage = tierStats?.total
                ? Math.round((count / tierStats.total) * 100)
                : 0;
              const IconComponent = config.icon;

              return (
                <div key={tier} className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-lg ${config.bg} flex items-center justify-center`}>
                    <IconComponent className={`h-4 w-4 ${config.color}`} />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-[#0F1E45]">
                        {config.label}
                      </span>
                      <span className="text-sm text-[var(--ff-subtle)]">{count}</span>
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full ${config.bg} transition-all`}
                        style={{ width: `${Math.max(percentage, 5)}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
          <p className="text-xs text-[var(--ff-subtle)] mt-4 text-center">
            Total: {tierStats?.total || donorsWithTier.length} donors
          </p>
        </motion.div>

        {/* Fund Allocation */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-[#0F1E45]">Fund Allocation</h2>
            <PieChart className="h-5 w-5 text-[var(--ff-subtle)]" />
          </div>
          {allocation ? (
            <div className="space-y-3">
              {allocation.items.map((item) => (
                <div key={item.type}>
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm text-[var(--ff-muted)]">{allocationConfig[item.type].label}</span>
                    <span className="text-sm font-medium text-[#0F1E45]">
                      {item.percent}%
                    </span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full ${allocationConfig[item.type].color} transition-all`}
                      style={{ width: `${item.percent}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <PieChart className="h-8 w-8 text-[#CBD2E3] mb-2" />
              <p className="text-sm text-[var(--ff-subtle)]">No allocation data</p>
              <p className="text-xs text-[var(--ff-subtle)]">Set up fund allocation to show donors</p>
            </div>
          )}
          <p className="text-xs text-[var(--ff-subtle)] mt-4 text-center">
            {allocation ? `Period: ${dayLabel(allocation.period_start)} - ${dayLabel(allocation.period_end)}` : "Configure in settings"}
          </p>
        </motion.div>

        {/* Pending Actions */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6"
        >
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-semibold text-[#0F1E45]">Pending Actions</h2>
            <AlertCircle className="h-5 w-5 text-[var(--ff-accent)]" />
          </div>
          {pendingActions && pendingActions.length > 0 ? (
            <>
              <div className="space-y-3">
                {displayedActions?.map((action, index) => {
                  const actionIcons = {
                    thank_you: { icon: Heart, color: "text-pink-600", bg: "bg-pink-50" },
                    impact_update: { icon: BarChart3, color: "text-blue-600", bg: "bg-blue-50" },
                    milestone: { icon: Award, color: "text-[var(--ff-accent)]", bg: "bg-[#FEF4E2] ff-light" },
                    tier_upgrade: { icon: TrendingUp, color: "text-[var(--ff-secondary)]", bg: "bg-[#E8EEFB] ff-light" },
                    statement: { icon: BarChart3, color: "text-[var(--ff-secondary)]", bg: "bg-[#E8EEFB] ff-light" },
                  };
                  const config = actionIcons[action.type];
                  const IconComponent = config.icon;

                  return (
                    <div key={index}>
                      <Link href={action.href ?? `/donations/donors/${action.donationId}`} className="flex min-w-0 items-start gap-3 p-2 rounded-lg hover:bg-[#F5F7FC] transition-colors">
                        <div className={`w-8 h-8 rounded-lg ${config.bg} flex items-center justify-center shrink-0`}>
                          <IconComponent className={`h-4 w-4 ${config.color}`} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[#0F1E45] truncate">
                            {action.name}
                          </p>
                          <p className="text-xs text-[var(--ff-subtle)]">
                            {action.description}
                          </p>
                        </div>
                      </Link>
                      {action.type === "impact_update" && action.donationId && (
                        <button
                          type="button"
                          disabled={markingDone !== null}
                          onClick={() => handleImpactDone(action.donationId!, action.name)}
                          className="mb-1 ml-[3.25rem] rounded-lg border border-[#CBD2E3] bg-white px-2.5 py-1 text-xs font-medium text-[#0F1E45] hover:border-[#2B4C9B] disabled:opacity-60"
                        >
                          {markingDone === action.donationId ? "Saving..." : "Done"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
              {pendingActions.length > 3 && (
                <button
                  onClick={() => setShowAllActions(!showAllActions)}
                  className="flex items-center justify-center w-full gap-1 mt-3 text-sm text-[var(--ff-accent)] hover:underline"
                >
                  {showAllActions ? (
                    <>
                      Show less <ChevronUp className="h-4 w-4" />
                    </>
                  ) : (
                    <>
                      Show all {pendingActions.length} <ChevronDown className="h-4 w-4" />
                    </>
                  )}
                </button>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center py-8 text-center">
              <CheckCircle2 className="h-8 w-8 text-[var(--ff-secondary)] mb-2" />
              <p className="text-sm text-[var(--ff-subtle)]">All caught up!</p>
              <p className="text-xs text-[var(--ff-subtle)]">No pending donor actions</p>
            </div>
          )}
        </motion.div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Donors List */}
        <div className="lg:col-span-2 space-y-4">
          {/* Filters */}
          <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--ff-subtle)]" />
                <Input
                  placeholder="Search donors..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                {/* Type filter */}
                {["all", "one_time", "recurring"].map((type) => (
                  <button
                    key={type}
                    onClick={() => setTypeFilter(type)}
                    className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                      typeFilter === type
                        ? "bg-[#F2A93B] text-[#0F1E45]"
                        : "bg-white ff-light text-[var(--ff-muted)] border border-[#CBD2E3] hover:border-[#F2A93B]"
                    }`}
                  >
                    {type === "all" ? "All" : type === "one_time" ? "One-time" : "Recurring"}
                  </button>
                ))}
                {/* Tier filter */}
                <select
                  value={tierFilter}
                  onChange={(e) => setTierFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-lg text-sm border border-[#CBD2E3] bg-white ff-light text-[var(--ff-muted)] focus:outline-none focus:border-[var(--ff-ring)]"
                >
                  <option value="all">All Tiers</option>
                  <option value="founding">Founding</option>
                  <option value="champion">Champion</option>
                  <option value="supporter">Supporter</option>
                  <option value="friend">Friend</option>
                </select>
              </div>
            </div>
          </div>

          {/* Donors Table */}
          <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="bg-[#F5F7FC] ff-light border-b border-[#CBD2E3]">
                    <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">
                      Donor
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">
                      Tier
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">
                      Total Given
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">
                      Type
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">
                      Last Gift
                    </th>
                    <th className="text-left px-4 py-3 text-sm font-semibold text-[var(--ff-muted)]">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredDonors.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-12 text-center">
                        <Gift className="h-8 w-8 text-[#CBD2E3] mx-auto mb-2" />
                        <p className="text-[var(--ff-subtle)]">
                          {donors.length === 0
                            ? "No donations yet. Share your donate page to get started!"
                            : "No donors match your search."}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    filteredDonors.map((donor) => {
                      const tierCfg = tierConfig[donor.tier];
                      const TierIcon = tierCfg.icon;

                      return (
                        <motion.tr
                          key={donor.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          className="border-b border-[#CBD2E3] hover:bg-[#F5F7FC]"
                        >
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-[#FEF4E2] ff-light flex items-center justify-center text-[var(--ff-accent)] font-semibold">
                                {donor.name
                                  .split(" ")
                                  .map((n) => n.charAt(0))
                                  .join("")
                                  .slice(0, 2)}
                              </div>
                              <div>
                                <p className="font-medium text-sm text-[#0F1E45]">{donor.name}</p>
                                <p className="text-xs text-[var(--ff-subtle)]">{donor.email}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${tierCfg.bg} ${tierCfg.color}`}
                            >
                              <TierIcon className="h-3 w-3" />
                              {tierCfg.label}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <p className="font-semibold text-[var(--ff-secondary)]">
                              ${donor.totalGiven.toLocaleString()}
                            </p>
                            <p className="text-xs text-[var(--ff-subtle)]">
                              {donor.donationCount} gift{donor.donationCount !== 1 ? "s" : ""}
                            </p>
                          </td>
                          <td className="px-4 py-4">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-1 text-xs font-medium rounded-full ${
                                donor.type === "recurring"
                                  ? "bg-blue-100 text-blue-700"
                                  : "bg-gray-100 text-gray-700"
                              }`}
                            >
                              {donor.type === "recurring" && <RefreshCw className="h-3 w-3" />}
                              {donor.type === "recurring" ? "Recurring" : "One-time"}
                            </span>
                            {donor.recurringAmount && (
                              <p className="text-xs text-[var(--ff-subtle)] mt-0.5">
                                ${donor.recurringAmount}/mo
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-4">
                            <span className="text-sm text-[var(--ff-subtle)]">
                              {formatDate(donor.lastDonation)}
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <div className="flex items-center gap-1">
                              <Button asChild size="sm" variant="outline">
                                <Link href={`/donations/donors/${donor.id}`}>
                                  {donor.acknowledged ? "Open" : "Receipt owed"}
                                </Link>
                              </Button>
                            </div>
                          </td>
                        </motion.tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="p-4 border-t border-[#CBD2E3] flex items-center justify-between">
              <p className="text-sm text-[var(--ff-subtle)]">
                Showing {filteredDonors.length} of {donors.length} donors
              </p>
              <Link href="/donations/donors" className="text-sm font-medium text-[var(--ff-accent)] hover:underline">
                See everyone
              </Link>
            </div>
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Recent Donations */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white ff-light rounded-xl border border-[#CBD2E3]"
          >
            <div className="p-4 border-b border-[#CBD2E3]">
              <h2 className="font-semibold text-[#0F1E45]">Recent Donations</h2>
            </div>
            <div className="divide-y divide-[#CBD2E3]">
              {recentDonations.length === 0 ? (
                <div className="p-8 text-center">
                  <Heart className="h-8 w-8 text-[#CBD2E3] mx-auto mb-2" />
                  <p className="text-sm text-[var(--ff-subtle)]">No donations yet</p>
                </div>
              ) : (
                recentDonations.slice(0, 8).map((donation) => (
                  <div key={donation.id} className="p-4">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-sm text-[#0F1E45]">
                        {donation.donor_first_name} {donation.donor_last_name}
                      </span>
                      <span className="font-semibold text-[var(--ff-secondary)]">${donation.amount}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-[var(--ff-subtle)]">
                        {formatDate(donation.paid_at ?? donation.created_at)}
                      </span>
                      <span
                        className={`px-2 py-0.5 text-xs rounded-full ${
                          donation.frequency === "monthly"
                            ? "bg-blue-100 text-blue-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        {donation.frequency === "monthly" ? "recurring" : "one-time"}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>
            {recentDonations.length > 0 && (
              <div className="p-3 border-t border-[#CBD2E3]">
                <Button asChild variant="ghost" className="w-full text-sm text-[var(--ff-accent)]">
                  <Link href="/donations/donors">See every donor</Link>
                </Button>
              </div>
            )}
          </motion.div>

          {/* Quick Impact Stats */}
          {impactMetrics && impactMetrics.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.55 }}
              className="bg-gradient-to-br from-[#0F1E45] to-[#1B2D5C] rounded-xl p-6 text-white"
            >
              <h2 className="font-semibold mb-4">Impact at a Glance</h2>
              <div className="grid grid-cols-2 gap-4">
                {impactMetrics.filter((m) => m.category === "programs").slice(0, 4).map((metric) => (
                  <div key={metric.id}>
                    <p className="text-2xl font-bold text-[var(--ff-accent)]">
                      {metric.current_value.toLocaleString()}
                      {metric.suffix}
                    </p>
                    <p className="text-xs text-white/70 capitalize">
                      {metric.metric_name}
                    </p>
                  </div>
                ))}
              </div>
              <Link
                href="/reports?report=program_outcomes"
                className="inline-flex items-center gap-1 mt-4 text-sm text-[var(--ff-accent)] hover:underline"
              >
                View Full Impact Report
                <ExternalLink className="h-3 w-3" />
              </Link>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
