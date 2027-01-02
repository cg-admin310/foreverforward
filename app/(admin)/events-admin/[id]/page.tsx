export const dynamic = "force-dynamic";

import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Calendar,
  MapPin,
  Users,
  DollarSign,
  Edit,
  Trash2,
  Globe,
  Clock,
  CheckCircle,
  XCircle,
  Radio,
  UserCheck,
  UserPlus,
  Crown,
  Heart,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getEventById, getEventAttendees, getLiveEventDashboard, getEventTicketMoney } from "@/lib/actions/events";
import { getEventTicketTypes, getEventAddons } from "@/lib/actions/event-tickets";
import { eventZone } from "@/lib/event-time";
import { DeleteEventButton } from "./delete-button";
import { TicketTypesManager } from "./ticket-types-manager";

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function EventDetailPage({ params }: PageProps) {
  const { id } = await params;

  const [eventResult, attendeesResult, ticketTypesResult, addonsResult, liveDashboardResult, ticketMoney] = await Promise.all([
    getEventById(id),
    getEventAttendees(id),
    getEventTicketTypes(id),
    getEventAddons(id),
    getLiveEventDashboard(id),
    getEventTicketMoney(id),
  ]);

  if (!eventResult.success || !eventResult.data) {
    notFound();
  }

  const event = eventResult.data;
  const attendees = attendeesResult.data || [];
  const ticketTypes = ticketTypesResult.data || [];
  const addons = addonsResult.data || [];
  const liveDashboard = liveDashboardResult.data;

  // Determine if event is live or upcoming
  const now = new Date();
  const eventStart = new Date(event.start_datetime);
  const eventEnd = event.end_datetime ? new Date(event.end_datetime) : null;
  const isLive = !event.is_cancelled && eventStart <= now && (!eventEnd || now < eventEnd);
  const isUpcoming = !event.is_cancelled && eventStart > now;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
      timeZone: eventZone(event.timezone),
    });
  };

  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      timeZone: eventZone(event.timezone),
    });
  };

  const eventTypeLabels: Record<string, string> = {
    movies_on_the_menu: "Movies on the Menu",
    workshop: "Workshop",
    graduation: "Graduation",
    community: "Community Event",
    fundraiser: "Fundraiser",
    other: "Other",
  };

  const getStatusBadge = () => {
    if (event.is_cancelled) {
      return (
        <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full text-sm font-medium">
          Cancelled
        </span>
      );
    }
    if (!event.is_published) {
      return (
        <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium">
          Draft
        </span>
      );
    }
    const now = new Date();
    const start = new Date(event.start_datetime);
    const end = event.end_datetime ? new Date(event.end_datetime) : null;

    if (start > now) {
      return (
        <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
          Upcoming
        </span>
      );
    }
    if (end && now < end) {
      return (
        <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-sm font-medium">
          Live Now
        </span>
      );
    }
    return (
      <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium">
        Completed
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <Link
          href="/events-admin"
          className="flex items-center gap-2 text-sm text-[var(--ff-subtle)] hover:text-[var(--ff-accent)] transition-colors w-fit"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Events
        </Link>

        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className="text-2xl font-bold text-[#0F1E45]">{event.title}</h1>
              {getStatusBadge()}
            </div>
            <p className="text-[var(--ff-subtle)]">
              {eventTypeLabels[event.event_type] || event.event_type}
            </p>
          </div>

          <div className="flex gap-2">
            {(isLive || isUpcoming) && (
              <Link href={`/events-admin/${id}/attendees`}>
                <Button size="sm" className={isLive ? "bg-green-600 hover:bg-green-700" : ""}>
                  {isLive ? (
                    <>
                      <Radio className="h-4 w-4 mr-2 animate-pulse" />
                      Live Check-In
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-4 w-4 mr-2" />
                      Check-In Mode
                    </>
                  )}
                </Button>
              </Link>
            )}
            <Link href={`/events-admin/${id}/edit`}>
              <Button variant="outline" size="sm">
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
            </Link>
            <DeleteEventButton
              eventId={id}
              eventTitle={event.title}
              cancelled={!!event.is_cancelled}
              signUps={attendeesResult.success ? attendees.length : null}
            />
          </div>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Main Content */}
        <div className="lg:col-span-2 space-y-6">
          {/* Event Details */}
          <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-6">
            <h2 className="font-semibold text-[#0F1E45] mb-4">Event Details</h2>
            <div className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
                  <Calendar className="h-4 w-4 text-[var(--ff-accent)]" />
                </div>
                <div>
                  <p className="text-sm text-[var(--ff-subtle)]">Date & Time</p>
                  <p className="text-[#0F1E45]">
                    {formatDate(event.start_datetime)}
                  </p>
                  <p className="text-sm text-[var(--ff-muted)]">
                    {formatTime(event.start_datetime)}
                    {event.end_datetime &&
                      ` - ${formatTime(event.end_datetime)}`}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="p-2 rounded-lg bg-[#FEF4E2] ff-light">
                  {event.is_virtual ? (
                    <Globe className="h-4 w-4 text-[var(--ff-accent)]" />
                  ) : (
                    <MapPin className="h-4 w-4 text-[var(--ff-accent)]" />
                  )}
                </div>
                <div>
                  <p className="text-sm text-[var(--ff-subtle)]">Location</p>
                  {event.is_virtual ? (
                    <>
                      <p className="text-[#0F1E45]">Virtual Event</p>
                      {event.virtual_link && (
                        <a
                          href={event.virtual_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm text-[var(--ff-accent)] hover:underline"
                        >
                          Join Link
                        </a>
                      )}
                    </>
                  ) : (
                    <>
                      <p className="text-[#0F1E45]">
                        {event.venue_name || "Venue TBD"}
                      </p>
                      {event.address_line1 && (
                        <p className="text-sm text-[var(--ff-muted)]">
                          {event.address_line1}
                          {event.city && `, ${event.city}`}
                          {event.state && `, ${event.state}`}
                        </p>
                      )}
                    </>
                  )}
                </div>
              </div>

              {event.description && (
                <div className="pt-4 border-t border-[#CBD2E3]">
                  <p className="text-sm text-[var(--ff-subtle)] mb-2">Description</p>
                  <p className="text-[var(--ff-muted)] whitespace-pre-wrap">
                    {event.description}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Ticket Types and Add-ons Manager */}
          <TicketTypesManager
            eventId={id}
            ticketTypes={ticketTypes}
            addons={addons}
          />

          {/* Attendees */}
          <div className="bg-white ff-light rounded-xl border border-[#CBD2E3]">
            <div className="p-4 border-b border-[#CBD2E3] flex items-center justify-between">
              <h2 className="font-semibold text-[#0F1E45]">
                Registered Attendees ({attendees.length})
              </h2>
              <Link href={`/events-admin/${id}/attendees`}>
                <Button variant="outline" size="sm">
                  <Users className="h-4 w-4 mr-2" />
                  Manage Attendees
                </Button>
              </Link>
            </div>
            {attendees.length > 0 ? (
              <div className="divide-y divide-[#CBD2E3]">
                {attendees.map((attendee) => (
                  <div
                    key={attendee.id}
                    className="p-4 flex items-center justify-between"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-[#E8EEFB] ff-light flex items-center justify-center text-[var(--ff-secondary)] font-semibold">
                        {attendee.first_name.charAt(0)}
                        {attendee.last_name.charAt(0)}
                      </div>
                      <div>
                        <p className="font-medium text-[#0F1E45]">
                          {attendee.first_name} {attendee.last_name}
                        </p>
                        <p className="text-sm text-[var(--ff-subtle)]">
                          {attendee.email}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-sm text-[var(--ff-muted)]">
                        {attendee.ticket_quantity || 1} ticket
                        {(attendee.ticket_quantity || 1) !== 1 ? "s" : ""}
                      </span>
                      <span
                        className={`px-2 py-1 text-xs rounded-full ${
                          attendee.checked_in
                            ? "bg-green-100 text-green-700"
                            : attendee.payment_status === "cancelled"
                            ? "bg-red-100 text-red-700"
                            : "bg-blue-100 text-blue-700"
                        }`}
                      >
                        {attendee.checked_in
                          ? "Checked In"
                          : attendee.payment_status === "cancelled"
                          ? "Cancelled"
                          : "Registered"}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center">
                <Users className="h-8 w-8 text-[#CBD2E3] mx-auto mb-2" />
                <p className="text-sm text-[var(--ff-subtle)]">No registrations yet</p>
              </div>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Live Check-In Stats - Only show for live or recent events */}
          {liveDashboard && (isLive || isUpcoming) && (
            <div className={`rounded-xl border p-4 ${isLive ? "bg-green-50 border-green-200" : "bg-white ff-light border-[#CBD2E3]"}`}>
              <div className="flex items-center gap-2 mb-4">
                {isLive && <Radio className="h-4 w-4 text-green-600 animate-pulse" />}
                <h3 className="font-semibold text-[#0F1E45]">
                  {isLive ? "Live Attendance" : "Check-In Preview"}
                </h3>
              </div>
              <div className="space-y-4">
                {/* Check-in progress */}
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-[var(--ff-muted)]">Checked In</span>
                    <span className="font-semibold">
                      {liveDashboard.checkedInCount} / {liveDashboard.totalRegistered}
                    </span>
                  </div>
                  <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-green-500 rounded-full transition-all"
                      style={{ width: `${liveDashboard.checkInRate}%` }}
                    />
                  </div>
                  <p className="text-xs text-[var(--ff-subtle)] mt-1">{liveDashboard.checkInRate}% attendance rate</p>
                </div>

                {/* Quick stats grid */}
                <div className="grid grid-cols-2 gap-3">
                  <div className="text-center p-2 bg-white ff-light rounded-lg border border-[#CBD2E3]">
                    <p className="text-lg font-bold text-[#0F1E45]">{liveDashboard.walkUps}</p>
                    <p className="text-xs text-[var(--ff-subtle)]">Walk-ups</p>
                  </div>
                  <div className="text-center p-2 bg-white ff-light rounded-lg border border-[#CBD2E3]">
                    <p className="text-lg font-bold text-[#0F1E45]">{liveDashboard.guestsCheckedIn}</p>
                    <p className="text-xs text-[var(--ff-subtle)]">Guests</p>
                  </div>
                </div>

                {/* VIP & Donor badges */}
                {(liveDashboard.vipCount > 0 || liveDashboard.donorCount > 0) && (
                  <div className="flex gap-2 flex-wrap">
                    {liveDashboard.vipCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-[#FEF4E2] ff-light text-[var(--ff-accent)] text-xs font-medium rounded-full">
                        <Crown className="h-3 w-3" />
                        {liveDashboard.vipCount} VIP
                      </span>
                    )}
                    {liveDashboard.donorCount > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-pink-50 text-pink-600 text-xs font-medium rounded-full">
                        <Heart className="h-3 w-3" />
                        {liveDashboard.donorCount} Donors
                      </span>
                    )}
                  </div>
                )}

                {liveDashboard.spotsRemaining !== null && (
                  <div className="pt-3 border-t border-[#CBD2E3]">
                    <p className="text-sm">
                      <span className="text-[var(--ff-subtle)]">Spots remaining: </span>
                      <span className={`font-semibold ${liveDashboard.spotsRemaining < 10 ? "text-red-600" : "text-[#0F1E45]"}`}>
                        {liveDashboard.spotsRemaining}
                      </span>
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Stats */}
          <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
            <h3 className="font-semibold text-[#0F1E45] mb-4">Event Stats</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--ff-subtle)]">Registered</span>
                <span className="font-medium text-[#0F1E45]">
                  {event.tickets_sold || 0}
                  {event.capacity && ` / ${event.capacity}`}
                </span>
              </div>
              {(ticketMoney === null || ticketMoney > 0 || (event.ticket_price !== null && event.ticket_price > 0)) && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[var(--ff-subtle)]">Paid, less refunds</span>
                  <span className="font-medium text-[var(--ff-secondary)]">
                    {ticketMoney === null ? "Didn't load" : `$${ticketMoney.toLocaleString()}`}
                  </span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--ff-subtle)]">Ticket Price</span>
                <span className="font-medium text-[#0F1E45]">
                  {event.ticket_price && event.ticket_price > 0
                    ? `$${event.ticket_price}`
                    : "Free"}
                </span>
              </div>
            </div>
          </div>

          {/* Status */}
          <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
            <h3 className="font-semibold text-[#0F1E45] mb-4">Status</h3>
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                {event.is_published ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <XCircle className="h-4 w-4 text-gray-400" />
                )}
                <span className="text-sm text-[var(--ff-muted)]">
                  {event.is_published ? "Published" : "Draft"}
                </span>
              </div>
              <div className="flex items-center gap-2">
                {!event.is_cancelled ? (
                  <CheckCircle className="h-4 w-4 text-green-600" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
                <span className="text-sm text-[var(--ff-muted)]">
                  {event.is_cancelled ? "Cancelled" : "Active"}
                </span>
              </div>
            </div>
          </div>

          {/* Quick Info */}
          <div className="bg-white ff-light rounded-xl border border-[#CBD2E3] p-4">
            <h3 className="font-semibold text-[#0F1E45] mb-4">Quick Info</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-[var(--ff-subtle)]">Created</span>
                <span className="text-[#0F1E45]">
                  {new Date(event.created_at).toLocaleDateString()}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--ff-subtle)]">Slug</span>
                <span className="text-[#0F1E45] font-mono text-xs">
                  {event.slug}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
