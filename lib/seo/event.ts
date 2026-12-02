// Search and link-preview details for a single event page (/events/[slug]):
// metadata with a picture every time (the event's own, or its series'), and
// schema.org Event data so search results can show the date and place.

import type { Metadata } from "next";
import { SITE_URL } from "@/lib/site";

export interface SeoEvent {
  slug: string;
  title: string;
  event_type: string;
  short_description: string | null;
  description: string | null;
  start_datetime: string;
  end_datetime: string | null;
  timezone: string | null;
  venue_name: string | null;
  address_line1: string | null;
  city: string | null;
  state: string | null;
  zip_code: string | null;
  is_virtual: boolean | null;
  is_free: boolean | null;
  ticket_price: number | null;
  featured_image_url: string | null;
  is_cancelled: boolean | null;
}

const abs = (u: string) => (u.startsWith("http") ? u : `${SITE_URL}${u}`);

/** The event's own picture, or its series' link-preview picture. */
export function eventImage(e: SeoEvent): string {
  if (e.featured_image_url) return abs(e.featured_image_url);
  const t = e.title.toLowerCase();
  if (e.event_type === "movies_on_the_menu" || t.includes("movies on the menu")) return abs("/images/share/movies-on-the-menu.jpg");
  if (t.includes("crown work")) return abs("/images/events/crown-work-share.jpg");
  if (t.includes("off the clock")) return abs("/images/share/off-the-clock.jpg");
  if (t.includes("takeover")) return abs("/images/share/family-takeovers.jpg");
  return abs("/images/share/events.jpg");
}

function when(e: SeoEvent): string {
  return new Intl.DateTimeFormat("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    timeZone: e.timezone || "America/Los_Angeles",
  }).format(new Date(e.start_datetime));
}

/** "Sat, Dec 13 in Los Angeles. Free. <what it is>", cut at a word under 160 characters. */
export function eventDescription(e: SeoEvent): string {
  const where = e.is_virtual ? "online" : e.city ? `in ${e.city}` : "";
  const price = e.is_free || !e.ticket_price ? "Free." : "";
  const about = (e.short_description || e.description || "").replace(/\s+/g, " ").trim();
  const full = [`${when(e)}${where ? ` ${where}` : ""}.`, price, about].filter(Boolean).join(" ");
  return full.length <= 158 ? full : `${full.slice(0, 155).replace(/\s+\S*$/, "")}…`;
}

export function eventMetadata(e: SeoEvent): Metadata {
  const url = `${SITE_URL}/events/${e.slug}`;
  const description = eventDescription(e);
  const image = eventImage(e);
  const title = `${e.title} | Forever Forward`;
  return {
    title: e.title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: "website",
      siteName: "Forever Forward",
      locale: "en_US",
      images: [{ url: image, width: 1200, height: 630, alt: e.title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

/** schema.org Event, for search results. */
export function eventJsonLd(e: SeoEvent): Record<string, unknown> {
  const address = [e.address_line1, e.city, e.state, e.zip_code].some(Boolean)
    ? {
        "@type": "PostalAddress",
        streetAddress: e.address_line1 ?? undefined,
        addressLocality: e.city ?? undefined,
        addressRegion: e.state ?? undefined,
        postalCode: e.zip_code ?? undefined,
        addressCountry: "US",
      }
    : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "Event",
    name: e.title,
    description: (e.short_description || e.description || "").trim() || undefined,
    startDate: e.start_datetime,
    endDate: e.end_datetime ?? undefined,
    eventStatus: e.is_cancelled ? "https://schema.org/EventCancelled" : "https://schema.org/EventScheduled",
    eventAttendanceMode: e.is_virtual
      ? "https://schema.org/OnlineEventAttendanceMode"
      : "https://schema.org/OfflineEventAttendanceMode",
    location: e.is_virtual
      ? { "@type": "VirtualLocation", url: `${SITE_URL}/events/${e.slug}` }
      : { "@type": "Place", name: e.venue_name ?? "Los Angeles", address },
    image: [eventImage(e)],
    url: `${SITE_URL}/events/${e.slug}`,
    isAccessibleForFree: Boolean(e.is_free || !e.ticket_price),
    offers: {
      "@type": "Offer",
      price: e.ticket_price ?? 0,
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: `${SITE_URL}/events/${e.slug}`,
    },
    organizer: { "@type": "Organization", name: "Forever Forward", url: SITE_URL },
  };
}
