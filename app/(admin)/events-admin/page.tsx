export const dynamic = "force-dynamic";

import Link from "next/link";
import {
  Calendar,
  Plus,
  Users,
  Ticket,
  DollarSign,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAdminEventsDisplay, getEventsStats } from "@/lib/actions/events";
import { LoadFailed } from "@/components/admin/record-page";
import { EventsGrid } from "./events-grid";

export default async function EventsAdminPage() {
  // Fetch events and stats in parallel
  const [eventsResult, statsResult] = await Promise.all([
    getAdminEventsDisplay(),
    getEventsStats(),
  ]);

  const events = eventsResult.data || [];
  const stats = statsResult.data;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-[#0F1E45]">Events Manager</h1>
          <p className="text-[var(--ff-muted)]">
            Manage events, track registrations, and check-ins
          </p>
        </div>
        <Button asChild>
          <Link href="/events-admin/new">
            <Plus className="h-4 w-4 mr-2" />
            Create Event
          </Link>
        </Button>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: "Upcoming Events",
            value: stats ? stats.upcoming : "Didn't load",
            icon: Calendar,
            color: "text-[var(--ff-accent)]",
            bg: "bg-[#FEF4E2] ff-light",
          },
          {
            label: "Total Registered",
            value: stats ? stats.totalRegistered : "Didn't load",
            icon: Users,
            color: "text-[var(--ff-secondary)]",
            bg: "bg-[#E8EEFB] ff-light",
          },
          {
            label: "Ticket money, less refunds",
            value: stats && stats.totalRevenue !== null ? `$${stats.totalRevenue.toLocaleString()}` : "Didn't load",
            icon: DollarSign,
            color: "text-green-600",
            bg: "bg-green-50",
          },
          {
            label: "Avg seats filled, past events",
            value: stats ? `${stats.avgAttendance}%` : "Didn't load",
            icon: Ticket,
            color: "text-blue-600",
            bg: "bg-blue-50",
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

      {!eventsResult.success && <LoadFailed what="The events" />}

      {/* Events Grid (Client Component for interactivity) */}
      {eventsResult.success && <EventsGrid initialEvents={events} />}
    </div>
  );
}
