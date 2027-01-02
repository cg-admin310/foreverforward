export const dynamic = "force-dynamic";

import Link from "next/link";
import {
  GraduationCap,
  Users,
  TrendingUp,
  Calendar,
  ArrowRight,
  Plus,
  CheckCircle,
  Clock,
} from "lucide-react";
import { dayLabel } from "@/lib/day";
import { Button } from "@/components/ui/button";
import {
  getProgramsOverview,
  getProgramStats,
  getRecentApplications,
  getUpcomingCohorts,
} from "@/lib/actions/participants";
import { LoadFailed } from "@/components/admin/record-page";

export default async function ProgramsPage() {
  // Fetch all data in parallel
  const [programsResult, statsResult, applicationsResult, cohortsResult] = await Promise.all([
    getProgramsOverview(),
    getProgramStats(),
    getRecentApplications(5),
    getUpcomingCohorts(),
  ]);

  const programs = programsResult.data || [];
  const stats = statsResult.data;
  const recentApplications = applicationsResult.data || [];
  const upcomingCohorts = cohortsResult.data || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E45]">Programs</h1>
          <p className="text-[var(--ff-muted)]">
            Manage workforce development programs and participants
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" asChild>
            <Link href="/program-management/cohorts">Manage Cohorts</Link>
          </Button>
          <Button asChild>
            <Link href="/program-management/participants">
              <Users className="h-4 w-4 mr-2" />
              View Participants
            </Link>
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Total Enrolled",
            value: stats ? stats.totalEnrolled : "Didn't load",
            icon: Users,
            color: "text-[var(--ff-accent)]",
            bg: "bg-[#FEF4E2] ff-light",
          },
          {
            label: "Active Programs",
            value: stats ? stats.activePrograms : "Didn't load",
            icon: GraduationCap,
            color: "text-[var(--ff-secondary)]",
            bg: "bg-[#E8EEFB] ff-light",
          },
          {
            label: "Pending Applications",
            value: stats ? stats.pendingApplications : "Didn't load",
            icon: Clock,
            color: "text-yellow-600",
            bg: "bg-yellow-50",
          },
          {
            label: "This Month Graduates",
            value: stats ? stats.thisMonthGraduates : "Didn't load",
            icon: CheckCircle,
            color: "text-green-600",
            bg: "bg-green-50",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="bg-white ff-light rounded-xl p-4 border border-[#CBD2E3]"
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
          </div>
        ))}
      </div>

      {!programsResult.success && <LoadFailed what="The programs" />}

      {/* Programs Grid */}
      <div>
        <h2 className="font-semibold text-[#0F1E45] mb-4">Programs Overview</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {programs.map((program) => (
            <div
              key={program.slug}
              className="bg-white ff-light rounded-xl border border-[#CBD2E3] overflow-hidden hover:border-[#F2A93B] hover:shadow-md transition-all group"
            >
              <div className={`h-2 ${program.color}`} />
              <div className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="font-semibold text-[#0F1E45]">{program.name}</h3>
                    <p className="text-sm text-[var(--ff-subtle)]">{program.audience}</p>
                  </div>
                  <span className="px-2 py-1 bg-[#FEF4E2] ff-light text-[var(--ff-accent)] text-sm font-semibold rounded-full">
                    {program.enrolled}
                  </span>
                </div>

                {program.active_cohort && (
                  <div className="mb-3 p-2 bg-[#F5F7FC] ff-light rounded-lg">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-[var(--ff-muted)]">{program.active_cohort}</span>
                      {program.cohort_week && (
                        <span className="text-[var(--ff-subtle)]">Week {program.cohort_week}/8</span>
                      )}
                    </div>
                    {program.cohort_week && (
                      <div className="mt-2 h-1.5 bg-[#CBD2E3] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#2B4C9B] rounded-full transition-all"
                          style={{ width: `${(program.cohort_week / 8) * 100}%` }}
                        />
                      </div>
                    )}
                  </div>
                )}

                {program.completion_rate !== null && (
                  <div className="flex items-center gap-2 text-sm text-[var(--ff-subtle)]">
                    <TrendingUp className="h-4 w-4 text-[var(--ff-secondary)]" />
                    <span>{program.completion_rate}% completion rate</span>
                  </div>
                )}

                <Link
                  href={`/program-management/participants?program=${program.slug}`}
                  className="mt-3 flex items-center gap-1 text-sm text-[var(--ff-accent)] group-hover:underline"
                >
                  View Participants
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Grid */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Applications */}
        <div className="bg-white ff-light rounded-xl border border-[#CBD2E3]">
          <div className="p-4 border-b border-[#CBD2E3] flex items-center justify-between">
            <h2 className="font-semibold text-[#0F1E45]">Recent Applications</h2>
            <Link href="/leads?type=program" className="text-sm text-[var(--ff-accent)] hover:underline">
              View all
            </Link>
          </div>
          <div className="divide-y divide-[#CBD2E3]">
            {recentApplications.length === 0 ? (
              <div className="p-8 text-center text-[var(--ff-subtle)]">
                <p>No pending applications</p>
              </div>
            ) : (
              recentApplications.map((app) => (
                <div key={app.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-[#FEF4E2] ff-light flex items-center justify-center text-[var(--ff-accent)] font-semibold">
                      {app.name.charAt(0)}
                    </div>
                    <div>
                      <p className="font-medium text-sm text-[#0F1E45]">{app.name}</p>
                      <p className="text-xs text-[var(--ff-subtle)]">
                        {app.program} &bull; {app.applied}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`px-2 py-1 text-xs rounded-full ${
                      app.status === "approved"
                        ? "bg-green-100 text-green-700"
                        : "bg-yellow-100 text-yellow-700"
                    }`}
                  >
                    {app.status}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Upcoming Cohorts */}
        <div className="bg-white ff-light rounded-xl border border-[#CBD2E3]">
          <div className="p-4 border-b border-[#CBD2E3] flex items-center justify-between">
            <h2 className="font-semibold text-[#0F1E45]">Upcoming Cohorts</h2>
            <Button variant="outline" size="sm" asChild>
              <Link href="/program-management/cohorts?new=1">
                <Plus className="h-4 w-4 mr-1" />
                New Cohort
              </Link>
            </Button>
          </div>
          <div className="divide-y divide-[#CBD2E3]">
            {upcomingCohorts.length === 0 ? (
              <div className="p-8 text-center text-[var(--ff-subtle)]">
                <p>No upcoming cohorts scheduled</p>
                <Link href="/program-management/cohorts?new=1" className="text-sm text-[var(--ff-accent)] hover:underline">
                  Schedule a cohort
                </Link>
              </div>
            ) : (
              upcomingCohorts.map((cohort) => (
                <div key={cohort.id} className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div>
                      <p className="font-medium text-sm text-[#0F1E45]">{cohort.name}</p>
                      <p className="text-xs text-[var(--ff-subtle)]">{cohort.program_name}</p>
                    </div>
                    <div className="flex items-center gap-1 text-sm text-[var(--ff-subtle)]">
                      <Calendar className="h-4 w-4" />
                      {dayLabel(cohort.start_date)}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 bg-[#CBD2E3] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#F2A93B] rounded-full"
                        style={{ width: `${(cohort.enrolled / cohort.capacity) * 100}%` }}
                      />
                    </div>
                    <span className="text-xs text-[var(--ff-subtle)]">
                      {cohort.enrolled}/{cohort.capacity}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
