import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Sparkles } from "lucide-react";
import { getImpactMetrics, getCurrentAllocation, getDonorTierStats } from "@/lib/actions/donations";
import { CtaBand, Eyebrow } from "@/components/marketing/blocks";
import { ImpactContent } from "./impact-content";

// Rebuilt hourly, so new gifts and figures show without a deploy.
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Impact report",
  description:
    "Forever Forward's impact report: where donations go, what they open up for learners and families in Los Angeles, and only real, counted numbers.",
  keywords: [
    "nonprofit impact",
    "donation transparency",
    "community impact",
    "workforce development",
    "tech education Los Angeles",
  ],
  alternates: {
    canonical: "/get-involved/impact",
  },
};

// Loading skeleton
function ImpactSkeleton() {
  return (
    <div className="animate-pulse space-y-8 py-20">
      <div className="max-w-6xl mx-auto px-4">
        <div className="grid md:grid-cols-4 gap-6">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-32 bg-[#E6EBF5] ff-light rounded-3xl" />
          ))}
        </div>
        <div className="mt-12 h-64 bg-[#E6EBF5] ff-light rounded-3xl" />
      </div>
    </div>
  );
}

// Donor counts stay off the page until there are enough to be worth showing.
const MIN_DONORS_TO_SHOW = 10;

export default async function ImpactDashboardPage() {
  const [metricsResult, allocationResult, tierStatsResult] = await Promise.all([
    getImpactMetrics(),
    getCurrentAllocation(),
    getDonorTierStats(),
  ]);

  const metrics = metricsResult.data || [];
  const allocation = allocationResult.data || null;
  const counted = tierStatsResult.data;
  const tierStats =
    counted && counted.total >= MIN_DONORS_TO_SHOW
      ? counted
      : { founding: 0, champion: 0, supporter: 0, friend: 0, total: 0 };

  return (
    <>
      {/* Hero: light, human, transparent */}
      <section className="relative overflow-hidden bg-[#F5F7FC] ff-light bg-warm-glow py-20 lg:py-28">
        <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex justify-center">
            <Eyebrow>Transparency report</Eyebrow>
          </div>
          <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-bold text-[#0F1E45] leading-tight tracking-tight">
            Impact report.{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D98A1C] via-[#F2A93B] to-[#D98A1C]">
              Real numbers only.
            </span>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-[var(--ff-muted)] max-w-3xl mx-auto leading-relaxed">
            Where support for Forever Forward goes and what it opens up: adults in
            class for new careers, kids building with AI and robots, and neighbors
            trying tomorrow&apos;s tech together. We publish a figure only once
            we&apos;ve counted it. No estimates, no projections.
          </p>
        </div>
      </section>

      {/* Impact Content */}
      <Suspense fallback={<ImpactSkeleton />}>
        <ImpactContent
          metrics={metrics}
          allocation={allocation}
          tierStats={tierStats}
        />
      </Suspense>

      {/* Join our donor community (the page's one dark accent) */}
      <CtaBand
        eyebrow="Join the community"
        title={tierStats.total > 0 ? `Join ${tierStats.total} donors building what's next.` : "Be one of our first donors."}
        body="Any amount keeps classes free for the people in them, puts tomorrow's tech in kids' hands, and brings neighbors to the same table."
        primary={{ href: "/get-involved/donate", label: "Donate now" }}
        secondary={{ href: "/get-involved/partner", label: "Become a partner" }}
      />

      {/* Transparency Commitment */}
      <section className="py-16 lg:py-20 bg-[#FEF4E2] ff-light">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div>
            <Sparkles className="h-8 w-8 text-[var(--ff-accent)] mx-auto mb-4" />
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F1E45] mb-4">
              Our transparency commitment
            </h2>
            <p className="text-[var(--ff-muted)] leading-relaxed">
              We&apos;re a 501(c)(3) nonprofit, and you should be able to see where
              your money goes. This page updates with real data from our programs
              as it comes in. Want more detail on how a gift was used? Ask, and
              we&apos;ll tell you.
            </p>
            <div className="mt-6">
              <Link
                href="/contact"
                className="text-[var(--ff-accent)] hover:text-[var(--ff-accent)] font-semibold inline-flex items-center gap-1"
              >
                Ask us about a gift
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
