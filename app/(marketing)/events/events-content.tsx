"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import Image from "next/image";
import {
  Calendar,
  MapPin,
  Clock,
  Users,
  Ticket,
  Film,
  Utensils,
  Star,
  CalendarPlus,
  X,
  Loader2,
  CheckCircle,
  ArrowRight,
  Plus,
  Minus,
  Package,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NotifyForm } from "@/components/marketing/notify-form";
import { EVENT_SERIES } from "@/lib/constants";
import { EASE, SectionHeading } from "@/components/marketing/blocks";
import { eventZone } from "@/lib/event-time";
import type { Event, EventTicketType, EventAddon } from "@/types/database";
import dynamic from "next/dynamic";

const PayForm = dynamic(() => import("@/components/payments/pay-form").then((m) => m.PayForm), { ssr: false });


interface EventWithDetails extends Event {
  ticket_types?: EventTicketType[];
  addons?: EventAddon[];
}

interface EventsContentProps {
  featured: EventWithDetails | null;
  upcoming: EventWithDetails[];
  past: EventWithDetails[];
  hasEvents: boolean;
  eventTypeLabels: Record<string, string>;
}

interface TicketSelection {
  ticketTypeId: string;
  quantity: number;
}

interface AddonSelection {
  addonId: string;
  quantity: number;
}

function formatDate(dateString: string, timezone?: string | null): string {
  return new Date(dateString).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: eventZone(timezone),
  });
}

function formatTime(dateString: string, timezone?: string | null): string {
  return new Date(dateString).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone: eventZone(timezone),
  });
}

function formatDateParts(dateString: string, timezone?: string | null): { month: string; day: string; weekday: string } {
  const date = new Date(dateString);
  const timeZone = eventZone(timezone);
  return {
    month: date.toLocaleDateString("en-US", { month: "short", timeZone }).toUpperCase(),
    day: date.toLocaleDateString("en-US", { day: "numeric", timeZone }),
    weekday: date.toLocaleDateString("en-US", { weekday: "short", timeZone }),
  };
}

// Stagger animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0 },
};

// The Making Moments series, driven by EVENT_SERIES in lib/constants. The
// signature series and a new one get a full-width card.
// Light cards: photo on top, who it's for + what it is underneath.
function SeriesGrid() {
  return (
    <div className="grid sm:grid-cols-2 gap-6">
      {EVENT_SERIES.map((series, i) => {
        const isFlagship = series.flagship;
        const wide = isFlagship || series.isNew;
        return (
          <motion.div
            key={series.id}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: i * 0.1, ease: EASE }}
            className={wide ? "sm:col-span-2" : ""}
          >
            <Link
              href={series.href}
              className={`group flex h-full flex-col overflow-hidden rounded-3xl border border-[#D5DBEA] bg-white ff-light hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)] transition-all duration-300 ${
                isFlagship ? "lg:flex-row" : series.isNew ? "lg:flex-row-reverse" : ""
              }`}
            >
              <div
                className={`relative overflow-hidden ${
                  wide ? "aspect-[16/9] lg:aspect-auto lg:w-[55%] lg:min-h-[320px]" : "aspect-[16/10]"
                }`}
              >
                <Image
                  src={series.image}
                  alt={`${series.name}: ${series.tagline}`}
                  fill
                  sizes={wide ? "(max-width: 1024px) 100vw, 55vw" : "(max-width: 640px) 100vw, 50vw"}
                  className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0A1533]/45 via-transparent to-transparent" />
                <div className="absolute left-4 top-4 flex items-center gap-2">
                  <span className="rounded-full bg-white/90 ff-light backdrop-blur px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F1E45]">
                    {series.audience}
                  </span>
                  {isFlagship && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#F2A93B] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F1E45]">
                      <Star className="h-3 w-3 fill-current" />
                      Signature
                    </span>
                  )}
                  {series.isNew && (
                    <span className="rounded-full bg-[#F2A93B] px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#0F1E45]">
                      New · Date soon
                    </span>
                  )}
                </div>
              </div>
              <div className={`flex flex-1 flex-col p-6 sm:p-7 ${wide ? "lg:p-10 lg:justify-center" : ""}`}>
                <h3
                  className={`font-semibold tracking-tight text-[#0F1E45] group-hover:text-[var(--ff-accent)] transition-colors ${
                    wide ? "text-2xl sm:text-3xl lg:text-4xl" : "text-2xl"
                  }`}
                >
                  {series.name}
                </h3>
                <p className="mt-2 font-medium text-[var(--ff-accent)]">{series.tagline}</p>
                <p className="mt-2 text-sm sm:text-base text-[var(--ff-muted)] leading-relaxed max-w-lg">
                  {series.description}
                </p>
                <span className="mt-auto pt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#0F1E45] group-hover:text-[var(--ff-accent)] transition-colors">
                  See what it&apos;s like
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </div>
            </Link>
          </motion.div>
        );
      })}
    </div>
  );
}

export function EventsContent({
  featured,
  upcoming,
  past,
  hasEvents,
  eventTypeLabels,
}: EventsContentProps) {
  const [selectedEvent, setSelectedEvent] = useState<EventWithDetails | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [registrationSuccess, setRegistrationSuccess] = useState(false);
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    dietaryRestrictions: "",
    accessibilityNeeds: "",
  });
  const [ticketSelections, setTicketSelections] = useState<TicketSelection[]>([]);
  const [addonSelections, setAddonSelections] = useState<AddonSelection[]>([]);

  // Combine featured with upcoming for display (featured first if exists)
  const allUpcoming = featured
    ? [featured, ...upcoming.filter(e => e.id !== featured.id)]
    : upcoming;

  // Check if event has ticket types configured
  const hasTicketTypes = selectedEvent?.ticket_types && selectedEvent.ticket_types.length > 0;
  const hasAddons = selectedEvent?.addons && selectedEvent.addons.length > 0;

  // Calculate totals
  const ticketTotal = useMemo(() => {
    if (!selectedEvent) return 0;

    if (hasTicketTypes) {
      return ticketSelections.reduce((sum, selection) => {
        const ticketType = selectedEvent.ticket_types?.find(tt => tt.id === selection.ticketTypeId);
        return sum + (ticketType?.price || 0) * selection.quantity;
      }, 0);
    }

    // Legacy: use event's ticket_price
    const quantity = ticketSelections[0]?.quantity || 1;
    return (selectedEvent.ticket_price || 0) * quantity;
  }, [selectedEvent, ticketSelections, hasTicketTypes]);

  const addonTotal = useMemo(() => {
    if (!selectedEvent?.addons) return 0;
    return addonSelections.reduce((sum, selection) => {
      const addon = selectedEvent.addons?.find(a => a.id === selection.addonId);
      return sum + (addon?.price || 0) * selection.quantity;
    }, 0);
  }, [selectedEvent, addonSelections]);

  const grandTotal = ticketTotal + addonTotal;

  const totalTickets = useMemo(() => {
    return ticketSelections.reduce((sum, s) => sum + s.quantity, 0);
  }, [ticketSelections]);

  const handleGetTickets = (event: EventWithDetails) => {
    setSelectedEvent(event);
    setIsModalOpen(true);
    setRegistrationSuccess(false);
    setClientSecret(null);
    setFormData({
      firstName: "",
      lastName: "",
      email: "",
      phone: "",
      dietaryRestrictions: "",
      accessibilityNeeds: "",
    });

    // Initialize ticket selections
    if (event.ticket_types && event.ticket_types.length > 0) {
      // Default to 1 of the first ticket type
      setTicketSelections([{ ticketTypeId: event.ticket_types[0].id, quantity: 1 }]);
    } else {
      // Legacy mode: just track quantity
      setTicketSelections([{ ticketTypeId: "default", quantity: 1 }]);
    }
    setAddonSelections([]);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedEvent(null);
    setRegistrationSuccess(false);
    setClientSecret(null);
    setFormError(null);
  };

  // The sign-up window is a real dialog: focus moves into it, Tab stays inside,
  // Escape closes it, and focus goes back to the button that opened it.
  useEffect(() => {
    if (!isModalOpen) return;
    const opener = document.activeElement as HTMLElement | null;
    const dialog = dialogRef.current;
    dialog?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setIsModalOpen(false);
        setSelectedEvent(null);
        setRegistrationSuccess(false);
        setClientSecret(null);
        setFormError(null);
        return;
      }
      if (e.key !== "Tab" || !dialog) return;
      const focusable = [...dialog.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [isModalOpen]);

  const updateTicketQuantity = (ticketTypeId: string, delta: number) => {
    setTicketSelections(prev => {
      const existing = prev.find(s => s.ticketTypeId === ticketTypeId);
      const ticketType = selectedEvent?.ticket_types?.find(tt => tt.id === ticketTypeId);
      const maxPerOrder = ticketType?.max_per_order || 10;
      const availableQty = ticketType?.quantity_available !== null && ticketType?.quantity_available !== undefined
        ? ticketType.quantity_available - (ticketType.quantity_sold || 0)
        : Infinity;
      const maxAllowed = Math.min(maxPerOrder, availableQty);

      if (existing) {
        const newQty = Math.max(0, Math.min(maxAllowed, existing.quantity + delta));
        if (newQty === 0) {
          return prev.filter(s => s.ticketTypeId !== ticketTypeId);
        }
        return prev.map(s => s.ticketTypeId === ticketTypeId ? { ...s, quantity: newQty } : s);
      } else if (delta > 0) {
        return [...prev, { ticketTypeId, quantity: Math.min(delta, maxAllowed) }];
      }
      return prev;
    });
  };

  const updateAddonQuantity = (addonId: string, delta: number) => {
    setAddonSelections(prev => {
      const existing = prev.find(s => s.addonId === addonId);
      const addon = selectedEvent?.addons?.find(a => a.id === addonId);
      const maxPerOrder = addon?.max_per_order || 5;
      const availableQty = addon?.quantity_available !== null && addon?.quantity_available !== undefined
        ? addon.quantity_available - (addon.quantity_sold || 0)
        : Infinity;
      const maxAllowed = Math.min(maxPerOrder, availableQty);

      if (existing) {
        const newQty = Math.max(0, Math.min(maxAllowed, existing.quantity + delta));
        if (newQty === 0) {
          return prev.filter(s => s.addonId !== addonId);
        }
        return prev.map(s => s.addonId === addonId ? { ...s, quantity: newQty } : s);
      } else if (delta > 0) {
        return [...prev, { addonId, quantity: Math.min(delta, maxAllowed) }];
      }
      return prev;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedEvent) return;
    if (totalTickets === 0) {
      setFormError("Pick at least one ticket.");
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/stripe/event-checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventId: selectedEvent.id,
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone || undefined,
          // Send either ticket type selections or legacy quantity
          ticketQuantity: hasTicketTypes ? totalTickets : ticketSelections[0]?.quantity || 1,
          ticketSelections: hasTicketTypes ? ticketSelections.filter(s => s.quantity > 0) : undefined,
          addonSelections: addonSelections.filter(s => s.quantity > 0),
          dietaryRestrictions: formData.dietaryRestrictions || undefined,
          accessibilityNeeds: formData.accessibilityNeeds || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to process registration");
      }

      if (data.isFree) {
        setRegistrationSuccess(true);
      } else {
        setClientSecret(data.clientSecret);
      }
    } catch (error) {
      console.error("Registration error:", error);
      setFormError(
        error instanceof Error ? error.message : "That didn't go through, and nothing was charged. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  // Empty state
  if (!hasEvents) {
    return (
      <section className="py-20 lg:py-32 bg-gradient-to-b from-[#F5F7FC] to-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="relative"
          >
            {/* Decorative background */}
            <div className="absolute inset-0 bg-[#0F1E45] ff-dark rounded-3xl transform rotate-1" />
            <div className="relative bg-white ff-light rounded-3xl p-12 lg:p-16 border border-[#CBD2E3] shadow-xl">
              <div className="text-center">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2, type: "spring", stiffness: 200 }}
                  className="w-24 h-24 rounded-full bg-gradient-to-br from-[#F2A93B] to-[#D98A1C] flex items-center justify-center mx-auto mb-8"
                >
                  <CalendarPlus className="h-12 w-12 text-white" />
                </motion.div>

                <h2 className="text-3xl lg:text-4xl font-bold text-[#0F1E45] mb-4">
                  The next moment is in the works
                </h2>
                <p className="text-lg text-[var(--ff-muted)] mb-8 max-w-lg mx-auto leading-relaxed">
                  The next movie night, hair day, grown-folks outing or family
                  takeover is coming together right now. Leave your email and
                  you&apos;ll hear the date before anyone else.
                </p>

                <div className="mx-auto max-w-md text-left">
                  <NotifyForm source="events" label="Your email" button="Notify me" />
                </div>
                <p className="mt-5 text-sm text-[var(--ff-muted)]">
                  Questions?{" "}
                  <Link href="/contact" className="font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4">
                    Contact us
                  </Link>
                </p>
              </div>
            </div>
          </motion.div>

          {/* The Series — always visible */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.25 }}
            className="mt-14 scroll-mt-24"
            id="series"
          >
            <SectionHeading
              eyebrow="The series"
              title="Four ways we"
              highlight="make moments."
              className="mb-8"
            />
            <SeriesGrid />
          </motion.div>
        </div>
      </section>
    );
  }

  return (
    <>
      {/* Series + Upcoming Events */}
      <section className="relative py-16 lg:py-24 bg-[#F5F7FC] ff-light">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* The Series grid */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-16 scroll-mt-24"
            id="series"
          >
            <SectionHeading
              eyebrow="The series"
              title="Four ways we"
              highlight="make moments."
              intro="Pick the one that fits your crew. Every one is built around showing up together."
              className="mb-8"
            />
            <SeriesGrid />
          </motion.div>

          {/* Upcoming Events */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-8"
          >
            <SectionHeading
              eyebrow="On the calendar"
              title="Upcoming"
              highlight="events."
              intro="Grab your spot. Free events still need a quick registration so we save you a seat."
            />
          </motion.div>

          {/* Events Grid */}
          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
            className="grid gap-8"
          >
            {allUpcoming.map((event, index) => {
              const dateParts = formatDateParts(event.start_datetime, event.timezone);
              const isMoviesOnMenu = event.event_type === "movies_on_the_menu";
              const isFeatured = index === 0 && featured?.id === event.id;
              const spotsLeft = event.capacity ? Math.max(0, event.capacity - (event.tickets_sold || 0)) : null;

              return (
                <motion.div
                  key={event.id}
                  variants={itemVariants}
                  className={`group relative ${isFeatured ? 'lg:col-span-full' : ''}`}
                >
                  <div
                    className={`
                      relative overflow-hidden rounded-2xl border transition-all duration-300
                      ${isMoviesOnMenu
                        ? 'bg-[#0F1E45] ff-dark border-[#333] hover:border-[#F2A93B]'
                        : 'bg-white ff-light border-[#CBD2E3] hover:border-[#F2A93B] hover:shadow-xl'
                      }
                      ${isFeatured ? 'lg:grid lg:grid-cols-2' : ''}
                    `}
                  >
                    {/* Image Section */}
                    <div className={`
                      relative overflow-hidden
                      ${isFeatured ? 'aspect-[16/10] lg:aspect-auto lg:min-h-[400px]' : 'aspect-[16/9]'}
                    `}>
                      {event.featured_image_url ? (
                        <Image
                          src={event.featured_image_url}
                          alt={event.title}
                          fill
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                          sizes={isFeatured ? "(max-width: 1024px) 100vw, 50vw" : "(max-width: 768px) 100vw, 50vw"}
                        />
                      ) : (
                        <div className={`
                          absolute inset-0 flex items-center justify-center
                          ${isMoviesOnMenu
                            ? 'bg-gradient-to-br from-[#F2A93B] via-[#D98A1C] to-[#8B7225]'
                            : 'bg-gradient-to-br from-[#2B4C9B] via-[#4A6139] to-[#1F3A7A]'
                          }
                        `}>
                          <div className="text-center text-white/90">
                            {isMoviesOnMenu ? (
                              <>
                                <Film className="h-16 w-16 mx-auto mb-3 opacity-80" />
                                <span className="text-lg font-semibold">Movies on the Menu</span>
                              </>
                            ) : (
                              <>
                                <Users className="h-16 w-16 mx-auto mb-3 opacity-80" />
                                <span className="text-lg font-semibold">Community Event</span>
                              </>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Date Badge - Floating */}
                      <div className="absolute top-4 left-4 z-10">
                        <div className="bg-white ff-light rounded-xl p-3 shadow-lg text-center min-w-[70px]">
                          <span className="block text-xs font-bold text-[var(--ff-accent)] tracking-wider">
                            {dateParts.month}
                          </span>
                          <span className="block text-2xl font-bold text-[#0F1E45] leading-none">
                            {dateParts.day}
                          </span>
                        </div>
                      </div>

                      {/* Featured Badge */}
                      {isFeatured && (
                        <div className="absolute top-4 right-4 z-10">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2A93B] text-[#0F1E45] text-xs font-bold uppercase tracking-wider">
                            <Star className="h-3 w-3 fill-current" />
                            Featured
                          </span>
                        </div>
                      )}

                      {/* Movies on Menu Badge */}
                      {isMoviesOnMenu && !isFeatured && (
                        <div className="absolute top-4 right-4 z-10">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F2A93B] text-[#0F1E45] text-xs font-bold">
                            <Utensils className="h-3 w-3" />
                            Dinner + Movie
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Content Section */}
                    <div className={`p-6 lg:p-8 ${isMoviesOnMenu ? 'text-white' : ''}`}>
                      {/* Event Type Tag */}
                      <div className="flex items-center gap-2 mb-3">
                        <span className={`
                          inline-block px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider
                          ${isMoviesOnMenu
                            ? 'bg-[#F2A93B]/20 text-[var(--ff-accent)]'
                            : 'bg-[#E8EEFB] ff-light text-[var(--ff-secondary)]'
                          }
                        `}>
                          {eventTypeLabels[event.event_type] || event.event_type}
                        </span>
                        {event.is_free || !event.ticket_price ? (
                          <span className="inline-block px-3 py-1 rounded-full text-xs font-semibold bg-[#2B4C9B] text-white">
                            FREE
                          </span>
                        ) : null}
                      </div>

                      {/* Title */}
                      <h3 className={`
                        text-2xl lg:text-3xl font-bold mb-4 leading-tight
                        ${isMoviesOnMenu ? 'text-white' : 'text-[#0F1E45]'}
                      `}>
                        {event.title}
                      </h3>

                      {/* Description */}
                      {event.description && (
                        <p className={`
                          mb-6 leading-relaxed line-clamp-2
                          ${isMoviesOnMenu ? 'text-white/70' : 'text-[var(--ff-muted)]'}
                        `}>
                          {event.description}
                        </p>
                      )}

                      {/* Event Details */}
                      <div className={`
                        flex flex-wrap gap-4 mb-6 text-sm
                        ${isMoviesOnMenu ? 'text-white/60' : 'text-[var(--ff-subtle)]'}
                      `}>
                        <span className="flex items-center gap-2">
                          <Clock className={`h-4 w-4 ${isMoviesOnMenu ? 'text-[var(--ff-accent)]' : 'text-[var(--ff-accent)]'}`} />
                          {formatTime(event.start_datetime, event.timezone)}
                        </span>
                        {event.venue_name && (
                          <span className="flex items-center gap-2">
                            <MapPin className={`h-4 w-4 ${isMoviesOnMenu ? 'text-[var(--ff-accent)]' : 'text-[var(--ff-accent)]'}`} />
                            {event.venue_name}
                          </span>
                        )}
                        {spotsLeft !== null && (
                          <span className="flex items-center gap-2">
                            <Users className={`h-4 w-4 ${isMoviesOnMenu ? 'text-[var(--ff-accent)]' : 'text-[var(--ff-accent)]'}`} />
                            {spotsLeft > 0 ? `${spotsLeft} spots left` : 'Sold Out'}
                          </span>
                        )}
                      </div>

                      {/* Price & CTA */}
                      <div className="flex items-center justify-between gap-4">
                        <div>
                          {event.ticket_price && event.ticket_price > 0 ? (
                            <div>
                              <span className={`text-3xl font-bold ${isMoviesOnMenu ? 'text-white' : 'text-[#0F1E45]'}`}>
                                ${event.ticket_price}
                              </span>
                              <span className={`text-sm ml-1 ${isMoviesOnMenu ? 'text-white/60' : 'text-[var(--ff-subtle)]'}`}>
                                /person
                              </span>
                            </div>
                          ) : (
                            <span className="text-2xl font-bold text-[var(--ff-secondary)]">
                              Free event
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="lg"
                            asChild
                            className={`
                              ${isMoviesOnMenu
                                ? 'border-white/20 text-white hover:bg-white/10'
                                : ''
                              }
                            `}
                          >
                            <Link href={`/events/${event.slug}`}>
                              View details
                            </Link>
                          </Button>
                          <Button
                            size="lg"
                            onClick={() => handleGetTickets(event)}
                            disabled={spotsLeft === 0}
                            className={`
                              ${isMoviesOnMenu
                                ? 'bg-[#F2A93B] hover:bg-[#D98A1C] text-[#0F1E45]'
                                : ''
                              }
                            `}
                          >
                            {spotsLeft === 0 ? (
                              'Sold Out'
                            ) : (
                              <>
                                <Ticket className="h-5 w-5 mr-2" />
                                {event.ticket_price ? 'Get Tickets' : 'Register'}
                              </>
                            )}
                          </Button>
                        </div>
                      </div>

                      {/* Movies on the Menu Extra Info */}
                      {isMoviesOnMenu && event.movie_title && (
                        <div className="mt-6 pt-6 border-t border-white/10">
                          <div className="flex items-center gap-3 text-white/70">
                            <Film className="h-5 w-5 text-[var(--ff-accent)]" />
                            <span>Featuring: <strong className="text-white">{event.movie_title}</strong></span>
                          </div>
                          {event.food_pairing && (
                            <div className="flex items-center gap-3 text-white/70 mt-2">
                              <Utensils className="h-5 w-5 text-[var(--ff-accent)]" />
                              <span>Menu: <strong className="text-white">{event.food_pairing}</strong></span>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* Past Events - Compact Grid */}
      {past.length > 0 && (
        <section className="py-16 lg:py-20 bg-white ff-light border-t border-[#EEEEEE]">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="text-center mb-12"
            >
              <h2 className="text-2xl lg:text-3xl font-bold text-[#0F1E45] mb-2">
                Moments we&apos;ve made
              </h2>
              <p className="text-[var(--ff-subtle)]">
                A look back at recent gatherings, and the neighbors who showed up
                and made them real
              </p>
            </motion.div>

            <motion.div
              variants={containerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
              className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {past.slice(0, 6).map((event) => {
                const dateParts = formatDateParts(event.start_datetime, event.timezone);
                return (
                  <motion.div
                    key={event.id}
                    variants={itemVariants}
                    className="group bg-[#F5F7FC] ff-light rounded-xl p-5 border border-[#EEEEEE] hover:border-[#CBD2E3] transition-all"
                  >
                    <div className="flex items-start gap-4">
                      {/* Date */}
                      <div className="shrink-0 w-14 h-14 rounded-lg bg-[#0F1E45] ff-dark flex flex-col items-center justify-center text-center">
                        <span className="text-[10px] font-bold text-[var(--ff-accent)] tracking-wider">
                          {dateParts.month}
                        </span>
                        <span className="text-lg font-bold text-white leading-none">
                          {dateParts.day}
                        </span>
                      </div>

                      {/* Info */}
                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-[#0F1E45] truncate group-hover:text-[var(--ff-accent)] transition-colors">
                          {event.title}
                        </h3>
                        <p className="text-sm text-[var(--ff-subtle)] mt-1">
                          {eventTypeLabels[event.event_type] || event.event_type}
                        </p>
                        {event.tickets_sold && event.tickets_sold > 0 && (
                          <p className="text-sm text-[var(--ff-secondary)] font-medium mt-2">
                            {event.tickets_sold} attended
                          </p>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          </div>
        </section>
      )}

      {/* Ticket Purchase Modal */}
      {isModalOpen && selectedEvent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 bg-black/70 backdrop-blur-sm"
            onClick={handleCloseModal}
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="ev-dialog-title"
            tabIndex={-1}
            className="relative bg-white ff-light rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-hidden focus:outline-none"
          >
            {/* Modal Header */}
            <div className="relative bg-[#0F1E45] ff-dark text-white p-6">
              <button
                type="button"
                onClick={handleCloseModal}
                aria-label="Close"
                className="absolute top-4 right-4 p-2 hover:bg-white/10 rounded-lg transition-colors"
              >
                <X className="h-5 w-5" aria-hidden />
              </button>
              <div className="pr-8">
                <span className="inline-block px-2 py-1 rounded bg-[#F2A93B]/20 text-[var(--ff-accent)] text-xs font-semibold uppercase tracking-wider mb-2">
                  {eventTypeLabels[selectedEvent.event_type] || selectedEvent.event_type}
                </span>
                <h2 id="ev-dialog-title" className="text-xl font-bold mb-2">{selectedEvent.title}</h2>
                <div className="flex flex-wrap gap-3 text-sm text-white/70">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="h-4 w-4 text-[var(--ff-accent)]" />
                    {formatDate(selectedEvent.start_datetime, selectedEvent.timezone)}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-[var(--ff-accent)]" />
                    {formatTime(selectedEvent.start_datetime, selectedEvent.timezone)}
                  </span>
                </div>
              </div>
            </div>

            {/* Modal Content */}
            <div className="p-6 overflow-y-auto max-h-[60vh]">
              {registrationSuccess ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="text-center py-8"
                >
                  <div className="w-20 h-20 rounded-full bg-[#E8EEFB] ff-light flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="h-10 w-10 text-[var(--ff-secondary)]" />
                  </div>
                  <h3 className="text-2xl font-bold text-[#0F1E45] mb-2">
                    You&apos;re in
                  </h3>
                  <p className="text-[var(--ff-muted)] mb-6">
                    The details are on their way to your inbox. Your only job now
                    is to show up and be present. We&apos;ve got the rest.
                  </p>
                  <Button onClick={handleCloseModal} size="lg">
                    Done
                  </Button>
                </motion.div>
              ) : clientSecret ? (
                <PayForm
                  clientSecret={clientSecret}
                  name={`${formData.firstName} ${formData.lastName}`.trim()}
                  payLabel={`Pay $${grandTotal.toFixed(2)}`}
                  note={`${totalTickets} ticket${totalTickets === 1 ? "" : "s"} for ${selectedEvent.title}. The confirmation goes to ${formData.email}.`}
                  onBack={() => setClientSecret(null)}
                />
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {/* Ticket Types Selection */}
                  {hasTicketTypes ? (
                    <div>
                      <p className="block text-sm font-semibold text-[#0F1E45] mb-3">
                        <Ticket className="h-4 w-4 inline-block mr-2 text-[var(--ff-accent)]" aria-hidden />
                        Select tickets <span className="text-red-500" aria-hidden>*</span>
                      </p>
                      <div className="space-y-3">
                        {selectedEvent.ticket_types?.map((ticketType) => {
                          const selection = ticketSelections.find(s => s.ticketTypeId === ticketType.id);
                          const quantity = selection?.quantity || 0;
                          const available = ticketType.quantity_available !== null
                            ? ticketType.quantity_available - (ticketType.quantity_sold || 0)
                            : null;
                          const isSoldOut = available !== null && available <= 0;

                          return (
                            <div
                              key={ticketType.id}
                              className={`
                                p-4 rounded-xl border-2 transition-all
                                ${quantity > 0 ? 'border-[#F2A93B] bg-[#FEF4E2] ff-light' : 'border-[#CBD2E3] bg-white ff-light'}
                                ${isSoldOut ? 'opacity-60' : ''}
                              `}
                            >
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-semibold text-[#0F1E45]">{ticketType.name}</h4>
                                    {isSoldOut && (
                                      <span className="text-xs px-2 py-0.5 rounded bg-red-100 text-red-600 font-medium">
                                        Sold out
                                      </span>
                                    )}
                                  </div>
                                  {ticketType.description && (
                                    <p className="text-sm text-[var(--ff-muted)] mt-1">{ticketType.description}</p>
                                  )}
                                  {available !== null && !isSoldOut && (
                                    <p className="text-xs text-[var(--ff-subtle)] mt-1">{available} remaining</p>
                                  )}
                                </div>
                                <div className="text-right shrink-0">
                                  <p className="font-bold text-lg text-[#0F1E45]">
                                    {ticketType.price > 0 ? `$${ticketType.price}` : 'Free'}
                                  </p>
                                  {!isSoldOut && (
                                    <div className="flex items-center gap-2 mt-2">
                                      <button
                                        type="button"
                                        onClick={() => updateTicketQuantity(ticketType.id, -1)}
                                        aria-label={`One fewer ${ticketType.name} ticket`}
                                        className="w-8 h-8 rounded-lg bg-[#EEEEEE] hover:bg-[#CBD2E3] flex items-center justify-center transition-colors"
                                        disabled={quantity === 0}
                                      >
                                        <Minus className="h-4 w-4 text-[var(--ff-muted)]" />
                                      </button>
                                      <span aria-live="polite" className="w-8 text-center font-semibold">{quantity}</span>
                                      <button
                                        type="button"
                                        onClick={() => updateTicketQuantity(ticketType.id, 1)}
                                        aria-label={`One more ${ticketType.name} ticket`}
                                        className="w-8 h-8 rounded-lg bg-[#F2A93B] hover:bg-[#D98A1C] flex items-center justify-center transition-colors"
                                      >
                                        <Plus className="h-4 w-4 text-white" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : (
                    /* Legacy: Simple ticket quantity selector */
                    <div>
                      <div className="flex items-center justify-between p-4 rounded-xl bg-[#FEF4E2] ff-light border border-[#FFC85C]">
                        <span className="font-medium text-[#0F1E45]">Price per ticket</span>
                        {selectedEvent.ticket_price && selectedEvent.ticket_price > 0 ? (
                          <span className="text-2xl font-bold text-[#0F1E45]">
                            ${selectedEvent.ticket_price}
                          </span>
                        ) : (
                          <span className="text-xl font-bold text-[var(--ff-secondary)]">FREE</span>
                        )}
                      </div>
                      <div className="mt-4">
                        <label htmlFor="ev-ticket-count" className="block text-sm font-medium text-[#0F1E45] mb-1.5">
                          Number of tickets <span className="text-red-500" aria-hidden>*</span>
                        </label>
                        <select
                          id="ev-ticket-count"
                          value={ticketSelections[0]?.quantity || 1}
                          onChange={(e) => setTicketSelections([{ ticketTypeId: "default", quantity: parseInt(e.target.value) }])}
                          className="w-full rounded-lg border border-[#CBD2E3] bg-white ff-light px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--ff-ring)] focus:border-transparent"
                        >
                          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                            <option key={n} value={n}>
                              {n} {n === 1 ? "ticket" : "tickets"}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  )}

                  {/* Add-ons Section */}
                  {hasAddons && totalTickets > 0 && (
                    <div>
                      <p className="block text-sm font-semibold text-[#0F1E45] mb-3">
                        <Package className="h-4 w-4 inline-block mr-2 text-[var(--ff-secondary)]" aria-hidden />
                        Add-ons <span className="text-[var(--ff-subtle)] font-normal">(optional)</span>
                      </p>
                      <div className="space-y-3">
                        {selectedEvent.addons?.map((addon) => {
                          const selection = addonSelections.find(s => s.addonId === addon.id);
                          const quantity = selection?.quantity || 0;
                          const available = addon.quantity_available !== null
                            ? addon.quantity_available - (addon.quantity_sold || 0)
                            : null;
                          const isSoldOut = available !== null && available <= 0;

                          return (
                            <div
                              key={addon.id}
                              className={`
                                p-4 rounded-xl border-2 transition-all
                                ${quantity > 0 ? 'border-[#2B4C9B] bg-[#E8EEFB] ff-light' : 'border-[#CBD2E3] bg-white ff-light'}
                                ${isSoldOut ? 'opacity-60' : ''}
                              `}
                            >
                              <div className="flex items-start justify-between gap-4">
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <h4 className="font-semibold text-[#0F1E45]">{addon.name}</h4>
                                    {addon.category && (
                                      <span className="text-xs px-2 py-0.5 rounded bg-[#EEEEEE] text-[var(--ff-muted)] capitalize">
                                        {addon.category}
                                      </span>
                                    )}
                                    {isSoldOut && (
                                      <span className="text-xs px-2 py-0.5 rounded bg-red-100 text-red-600 font-medium">
                                        Sold out
                                      </span>
                                    )}
                                  </div>
                                  {addon.description && (
                                    <p className="text-sm text-[var(--ff-muted)] mt-1">{addon.description}</p>
                                  )}
                                </div>
                                <div className="text-right shrink-0">
                                  <p className="font-bold text-[#0F1E45]">
                                    +${addon.price}
                                  </p>
                                  {!isSoldOut && (
                                    <div className="flex items-center gap-2 mt-2">
                                      <button
                                        type="button"
                                        onClick={() => updateAddonQuantity(addon.id, -1)}
                                        aria-label={`One fewer ${addon.name}`}
                                        className="w-8 h-8 rounded-lg bg-[#EEEEEE] hover:bg-[#CBD2E3] flex items-center justify-center transition-colors"
                                        disabled={quantity === 0}
                                      >
                                        <Minus className="h-4 w-4 text-[var(--ff-muted)]" />
                                      </button>
                                      <span aria-live="polite" className="w-8 text-center font-semibold">{quantity}</span>
                                      <button
                                        type="button"
                                        onClick={() => updateAddonQuantity(addon.id, 1)}
                                        aria-label={`One more ${addon.name}`}
                                        className="w-8 h-8 rounded-lg bg-[#2B4C9B] hover:bg-[#1F3A7A] flex items-center justify-center transition-colors"
                                      >
                                        <Plus className="h-4 w-4 text-white" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Name Fields */}
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="ev-first-name" className="block text-sm font-medium text-[#0F1E45] mb-1.5">
                        First Name <span className="text-red-500">*</span>
                      </label>
                      <Input
 id="ev-first-name"
                        value={formData.firstName}
                        onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                        placeholder="John"
                        required
                      />
                    </div>
                    <div>
                      <label htmlFor="ev-last-name" className="block text-sm font-medium text-[#0F1E45] mb-1.5">
                        Last Name <span className="text-red-500">*</span>
                      </label>
                      <Input
 id="ev-last-name"
                        value={formData.lastName}
                        onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                        placeholder="Doe"
                        required
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label htmlFor="ev-email" className="block text-sm font-medium text-[#0F1E45] mb-1.5">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <Input
 id="ev-email"
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="john@example.com"
                      required
                    />
                  </div>

                  {/* Phone */}
                  <div>
                    <label htmlFor="ev-phone" className="block text-sm font-medium text-[#0F1E45] mb-1.5">
                      Phone <span className="text-[var(--ff-subtle)] font-normal">(optional)</span>
                    </label>
                    <Input
 id="ev-phone"
                      type="tel"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                      placeholder="(555) 123-4567"
                    />
                  </div>

                  {/* Dietary Restrictions for Movies on the Menu */}
                  {selectedEvent.event_type === "movies_on_the_menu" && (
                    <div>
                      <label htmlFor="ev-dietary-restrictions" className="block text-sm font-medium text-[#0F1E45] mb-1.5">
                        Dietary Restrictions <span className="text-[var(--ff-subtle)] font-normal">(optional)</span>
                      </label>
                      <Input
 id="ev-dietary-restrictions"
                        value={formData.dietaryRestrictions}
                        onChange={(e) => setFormData({ ...formData, dietaryRestrictions: e.target.value })}
                        placeholder="Vegetarian, allergies, etc."
                      />
                    </div>
                  )}

                  {/* Accessibility */}
                  <div>
                    <label htmlFor="ev-accessibility-needs" className="block text-sm font-medium text-[#0F1E45] mb-1.5">
                      Accessibility Needs <span className="text-[var(--ff-subtle)] font-normal">(optional)</span>
                    </label>
                    <Input
 id="ev-accessibility-needs"
                      value={formData.accessibilityNeeds}
                      onChange={(e) => setFormData({ ...formData, accessibilityNeeds: e.target.value })}
                      placeholder="Tell us what you need and we'll make it work"
                    />
                  </div>

                  {/* Order Summary / Total */}
                  {grandTotal > 0 && (
                    <div className="rounded-xl bg-[#0F1E45] ff-dark text-white p-4 space-y-2">
                      {ticketTotal > 0 && (
                        <div className="flex justify-between text-sm text-white/70">
                          <span>Tickets ({totalTickets})</span>
                          <span>${ticketTotal.toFixed(2)}</span>
                        </div>
                      )}
                      {addonTotal > 0 && (
                        <div className="flex justify-between text-sm text-white/70">
                          <span>Add-ons</span>
                          <span>${addonTotal.toFixed(2)}</span>
                        </div>
                      )}
                      <div className="flex justify-between pt-2 border-t border-white/20">
                        <span className="font-medium">Total</span>
                        <span className="text-2xl font-bold">${grandTotal.toFixed(2)}</span>
                      </div>
                    </div>
                  )}

                  {/* Free event indicator */}
                  {grandTotal === 0 && totalTickets > 0 && (
                    <div className="flex items-center justify-center p-4 rounded-xl bg-[#E8EEFB] ff-light border border-[#2B4C9B]">
                      <CheckCircle className="h-5 w-5 text-[var(--ff-secondary)] mr-2" />
                      <span className="font-semibold text-[var(--ff-secondary)]">Free event. No payment required.</span>
                    </div>
                  )}

                  {formError && (
                    <p role="alert" className="rounded-lg border border-[#B42318]/30 bg-[#FEF3F2] ff-light px-4 py-3 text-sm font-medium text-[#B42318]">
                      {formError}
                    </p>
                  )}

                  {/* Submit */}
                  <Button
                    type="submit"
                    disabled={isSubmitting || totalTickets === 0}
                    className="w-full"
                    size="lg"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : grandTotal > 0 ? (
                      <>
                        <ArrowRight className="h-5 w-5 mr-2" />
                        Continue to payment
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-5 w-5 mr-2" />
                        Complete registration
                      </>
                    )}
                  </Button>
                </form>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </>
  );
}
