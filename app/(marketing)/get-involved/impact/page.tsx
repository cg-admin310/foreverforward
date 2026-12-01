import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { ArrowRight, Sparkles } from "lucide-react";
import { getImpactMetrics, getCurrentAllocation, getDonorTierStats } from "@/lib/actions/donations";
import { CtaBand, Eyebrow } from "@/components/marketing/blocks";
import { ImpactContent } from "./impact-content";

export const metadata: Metadata = {
  title: "Impact Dashboard | Forever Forward",
  description:
    "See where your support goes. Track Forever Forward's goals and real-world impact across Greater Los Angeles: free career training for adults, future tech for kids and youth, and events for the whole community.",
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

export default async function ImpactDashboardPage() {
  const [metricsResult, allocationResult, tierStatsResult] = await Promise.all([
    getImpactMetrics(),
    getCurrentAllocation(),
    getDonorTierStats(),
  ]);

  const metrics = metricsResult.data || [];
  const allocation = allocationResult.data || null;
  const tierStats = tierStatsResult.data || { founding: 0, champion: 0, supporter: 0, friend: 0, total: 0 };

  return (
    <>
      {/* Hero: light, human, transparent */}
      <section className="relative overflow-hidden bg-[#F5F7FC] ff-light bg-warm-glow py-20 lg:py-28">
        <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
        <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex justify-center">
            <Eyebrow>Transparency Report</Eyebrow>
          </div>
          <h1 className="mt-5 text-4xl sm:text-5xl lg:text-6xl font-bold text-[#0F1E45] leading-tight tracking-tight">
            Your impact,{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D98A1C] via-[#F2A93B] to-[#D98A1C]">
              measured.
            </span>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-[var(--ff-muted)] max-w-3xl mx-auto leading-relaxed">
            Every dollar you give moves the community forward: adults training for
            new careers, kids building with AI and robots, and neighbors gathering
            around the tech shaping tomorrow. See exactly where your support goes.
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
        eyebrow="Join the Community"
        title={`Join ${tierStats.total > 0 ? tierStats.total : "our"} donors making a difference.`}
        body="Your gift trains adults for careers in tech and the trades, puts future tech in kids' hands, and brings the whole community together."
        primary={{ href: "/get-involved/donate", label: "Donate Now" }}
        secondary={{ href: "/get-involved/partner", label: "Become a Partner" }}
      />

      {/* Transparency Commitment */}
      <section className="py-16 lg:py-20 bg-[#FEF4E2] ff-light">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div>
            <Sparkles className="h-8 w-8 text-[var(--ff-accent)] mx-auto mb-4" />
            <h2 className="text-2xl sm:text-3xl font-bold text-[#0F1E45] mb-4">
              Our Transparency Commitment
            </h2>
            <p className="text-[var(--ff-muted)] leading-relaxed">
              As a 501(c)(3) nonprofit, we believe in complete financial transparency.
              This dashboard is updated with real data from our programs as it comes in.
              Have questions? We&apos;re always happy to provide additional details about
              how your contributions are being used.
            </p>
            <div className="mt-6">
              <Link
                href="/contact"
                className="text-[var(--ff-accent)] hover:text-[var(--ff-accent)] font-semibold inline-flex items-center gap-1"
              >
                Contact us for more details
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
