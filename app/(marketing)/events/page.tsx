import { Suspense } from "react";
import Link from "next/link";
import { getPublishedEvents } from "@/lib/actions/events";
import { ClosingAsk, GoldLink, H2, HeroPhoto, PageHero, Questions, TEXT_LINK_LIGHT, WRAP } from "@/components/site/page-parts";
import { EventsContent } from "./events-content";
import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo/pages";

// Always fresh: a saved copy would keep showing old times, prices and seats.
export const dynamic = "force-dynamic";

export const metadata: Metadata = pageMetadata("/events");

const BEFORE = [
  { q: "Is it really free?", a: "Our family nights are free. If an event ever has a ticket price, you'll see it on that event before you sign up." },
  { q: "Do I need to sign up?", a: "Yes, even when it's free. It saves your seat and tells us how much food to bring." },
  { q: "Can I come by myself?", a: "Please do. Come solo, with a partner, with a friend, or with every cousin you've got." },
  { q: "Can kids come?", a: "Movie nights and family takeovers are for all ages. Crown Work is for dads and their kids. Off the Clock is for grown folks only." },
];

const eventTypeLabels: Record<string, string> = {
  movies_on_the_menu: "Movies on the Menu",
  orientation: "Info Session",
  workshop: "Workshop",
  job_fair: "Job Fair",
  community: "Community Event",
  graduation: "Graduation",
  fundraiser: "Fundraiser",
};

// Loading skeleton
function EventsSkeleton() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
      <div className="animate-pulse space-y-8">
        <div className="h-64 bg-[#E6EBF5] ff-light rounded-3xl" />
        <div className="grid sm:grid-cols-2 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 bg-[#E6EBF5] ff-light rounded-3xl" />
          ))}
        </div>
      </div>
    </div>
  );
}

export default async function EventsPage() {
  const result = await getPublishedEvents();

  const featured = result.data?.featured;
  const upcoming = result.data?.upcoming || [];
  const past = result.data?.past || [];

  const hasEvents = Boolean(featured) || upcoming.length > 0;

  return (
    <>
      <PageHero
        title="Free nights out for the whole family."
        body="Dinner and a movie, hair days for dads and their kids, fishing trips, bowling alleys we rent out. Come with your people or come solo."
        media={<HeroPhoto src="/images/future/events-scene.jpg" alt="Neighbors at an evening community festival, with kids racing robot cars while grown-ups cheer" />}
        actions={
          <>
            <GoldLink href="#calendar">{hasEvents ? "Save a seat" : "Hear the next date first"}</GoldLink>
            <Link href="#series" className={`${TEXT_LINK_LIGHT} inline-flex min-h-11 items-center`}>
              What the nights are like
            </Link>
          </>
        }
      />

      {/* Series grid + upcoming events + registration */}
      <Suspense fallback={<EventsSkeleton />}>
        <EventsContent
          featured={featured ?? null}
          upcoming={upcoming}
          past={past}
          hasEvents={hasEvents}
          eventTypeLabels={eventTypeLabels}
        />
      </Suspense>

      <section className="bg-white py-16 ff-light sm:py-20" aria-labelledby="know">
        <div className={`${WRAP} grid gap-8 lg:grid-cols-[1fr_1.6fr]`}>
          <h2 id="know" className={H2}>Before you come</h2>
          <Questions items={BEFORE} />
        </div>
      </section>

      <ClosingAsk
        title="Put a night on your block."
        body="Host one at your place, or sponsor one and put a family in the front row. We'll plan it with you."
        action={{ href: "/get-involved/partner", label: "Host with us" }}
        other={{ href: "/get-involved/sponsor?interest=movie-night", label: "Sponsor a night" }}
      />
    </>
  );
}
