import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Heart, Handshake } from "lucide-react";
import { getPublishedEvents } from "@/lib/actions/events";
import { PILLARS } from "@/lib/constants";
import { OutcomeStrip, Reveal, SectionHeading } from "@/components/marketing/blocks";
import { EventsContent } from "./events-content";

export const metadata = {
  title: "Making Moments",
  description:
    "Making Moments is how Forever Forward turns joy into a strategy: Movies on the Menu dinner-and-a-movie nights, Off the Clock grown-folks outings, and Family Takeovers of the fun spots. Free community events for families, couples, grown folks, and neighbors across Greater Los Angeles, all year long.",
  keywords: [
    "Making Moments",
    "community events Los Angeles",
    "Movies on the Menu",
    "free family events LA",
    "grown folks events Los Angeles",
    "South LA community events",
    "free events Los Angeles",
  ],
  openGraph: {
    title: "Making Moments | Forever Forward",
    description:
      "Movie nights, grown-folks outings, and takeovers of the fun spots. Free community events, and joy is the whole point.",
    type: "website",
    url: "/events",
    images: [{ url: "/images/motm/motm-hero.jpg", width: 1200, height: 630 }],
  },
  alternates: { canonical: "/events" },
};

// Who Making Moments is for, in plain words.
const AUDIENCES = [
  { name: "Families", line: "Bring the kids, the cousins, and grandma." },
  { name: "Couples", line: "A night out that's already planned for you." },
  { name: "Grown Folks", line: "Moms, dads, and adults who need a day off the clock." },
  { name: "Neighbors", line: "Come solo. Leave with new people in your corner." },
] as const;

const MOMENTS_PILLAR = PILLARS.find((p) => p.id === "moments");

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
      {/* Hero: Making Moments, observatory accent */}
      <section className="relative bg-[#0A1533] ff-dark overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
        {/* Full-bleed festival night */}
        <div className="absolute inset-0">
          <Image
            src="/images/future/events-scene.jpg"
            alt="Neighbors at a golden-hour community festival, kids racing robot cars while grown-ups cheer and a drone flies overhead"
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#0A1533] via-[#0A1533]/75 to-[#0A1533]/35" />
          <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-[#0A1533] to-transparent" />
        </div>
        <div className="absolute inset-0 bg-starfield opacity-40" aria-hidden />
        <div
          className="aurora-blob absolute -top-40 right-[-10%] w-[36rem] h-[36rem] rounded-full bg-[#F2A93B]/10"
          aria-hidden
        />

        <div className="relative z-10 max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-[0.28em] uppercase text-[var(--ff-accent)]">
            <span className="inline-block h-px w-8 bg-current opacity-60" />
            Our Events · For Everybody · Greater LA
          </div>

          <h1 className="mt-6 font-bold leading-[0.95] tracking-tight max-w-4xl">
            <span className="block text-outline-gold text-[13vw] sm:text-7xl lg:text-[6rem]">
              MAKING
            </span>
            <span className="block text-transparent bg-clip-text bg-gradient-to-r from-[#F2A93B] via-[#FFC85C] to-[#F2A93B] animate-gradient text-[13vw] sm:text-7xl lg:text-[6rem] pb-2">
              MOMENTS
            </span>
          </h1>

          <p className="mt-6 max-w-xl text-lg sm:text-xl text-white/75 leading-relaxed">
            Joy is a strategy, and we plan it like one. Movie nights with dinner
            on us, grown-folks outings, and takeovers of the fun spots, on the
            calendar all year long.
          </p>

          <div className="mt-8 flex flex-col sm:flex-row gap-3">
            <a
              href="#series"
              className="group inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] text-[#0F1E45] shadow-[0_8px_30px_rgba(242,169,59,0.25)] hover:shadow-[0_10px_40px_rgba(242,169,59,0.45)] transition-shadow"
            >
              See What&apos;s Coming Up
              <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </a>
            <Link
              href="/get-involved/donate?fund=making-moments"
              className="inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold border border-white/25 text-white hover:border-[#F2A93B]/70 hover:bg-white/5 transition-colors"
            >
              Sponsor a Moment
            </Link>
          </div>

          <p className="mt-6 text-sm text-white/50">
            Free community events from a 501(c)(3) nonprofit.
          </p>
        </div>
      </section>

      {/* Who it's for + what you get */}
      <section className="relative bg-[#F5F7FC] ff-light py-16 sm:py-20 overflow-hidden">
        <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="Who It's For"
              title="Bring whoever you call"
              highlight="your people."
              intro="Making Moments is for the whole community. Strong neighborhoods are built in moments, so we make them on purpose."
            />
          </Reveal>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {AUDIENCES.map((a, i) => (
              <Reveal key={a.name} delay={i * 0.06}>
                <div className="h-full rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6">
                  <h3 className="text-lg font-semibold text-[#0F1E45]">{a.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">{a.line}</p>
                </div>
              </Reveal>
            ))}
          </div>
          {MOMENTS_PILLAR && (
            <Reveal delay={0.1}>
              <OutcomeStrip
                title="Every moment comes with"
                items={MOMENTS_PILLAR.outcomes}
                className="mt-6"
              />
            </Reveal>
          )}
        </div>
      </section>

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

      {/* Sponsor / host CTA */}
      <section className="relative bg-[#ECEFF7] ff-light py-20 sm:py-24 overflow-hidden">
        <div className="absolute inset-0 bg-warm-glow" aria-hidden />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-6">
            <Link
              href="/get-involved/donate?fund=making-moments"
              className="group relative block rounded-3xl overflow-hidden border border-[#F2A93B]/40 bg-gradient-to-br from-[#F2A93B] to-[#FFC85C] p-8 sm:p-10 min-h-[14rem] hover:shadow-[0_18px_50px_rgba(242,169,59,0.35)] transition-shadow"
            >
              <div className="absolute top-6 right-6 w-11 h-11 rounded-full bg-[#0F1E45]/10 flex items-center justify-center text-[#0F1E45] group-hover:bg-[#0F1E45] group-hover:text-[var(--ff-accent)] transition-colors">
                <Heart className="h-5 w-5" />
              </div>
              <p className="text-[#0F1E45]/70 text-xs font-semibold tracking-[0.3em] uppercase">
                Sponsor a Night
              </p>
              <h2 className="mt-3 font-bold text-[#0F1E45] text-2xl sm:text-3xl leading-tight max-w-md">
                Put a family in the front row.
              </h2>
              <p className="mt-2 text-[#0F1E45]/80 max-w-md">
                $500 covers a full Movies on the Menu night: dinner, seats, and a
                memory people carry for years. You can be the reason it happens.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0F1E45]">
                Sponsor a night
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>

            <Link
              href="/get-involved/partner"
              className="group relative block rounded-3xl overflow-hidden border border-[#D5DBEA] bg-white ff-light p-8 sm:p-10 min-h-[14rem] hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)] transition-all"
            >
              <div className="absolute top-6 right-6 w-11 h-11 rounded-full bg-[#FEF4E2] ff-light border border-[#F2A93B]/30 flex items-center justify-center text-[var(--ff-accent)] group-hover:bg-[#F2A93B] group-hover:text-[#0F1E45] transition-colors">
                <Handshake className="h-5 w-5" />
              </div>
              <p className="text-[var(--ff-accent)] text-xs font-semibold tracking-[0.3em] uppercase">
                Host With Us
              </p>
              <h2 className="mt-3 font-bold text-[#0F1E45] text-2xl sm:text-3xl leading-tight max-w-md">
                Bring a moment to your block.
              </h2>
              <p className="mt-2 text-[var(--ff-muted)] max-w-md">
                Organizations, venues, churches, and community leaders: partner
                with us and let&apos;s put joy on your neighborhood&apos;s
                calendar together.
              </p>
              <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0F1E45] group-hover:text-[var(--ff-accent)] transition-colors">
                Start the conversation
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </span>
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
