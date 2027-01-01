"use client";

/**
 * Donate — fund the mission.
 * Pick an area and amount, then pay in the same card on this page
 * (components/payments/pay-form.tsx). ?fund= links preselect an area.
 * Every fund in DONATION_FUNDS is listed. Tutoring gifts also count toward the
 * educator fund on the LULA tutoring desk (lib/actions/lula-fund.ts).
 */

import { PrivacyLine } from "@/components/site/privacy-line";
import { Suspense, useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowRight,
  ArrowUpRight,
  Building2,
  CheckCircle2,
  CreditCard,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FFIcon, type FFIconName } from "@/components/shared/ff-icons";
import { EASE, Eyebrow, Reveal, SectionHeading } from "@/components/marketing/blocks";
import { CONTACT_INFO, IMPACT_GOALS, DONATION_FUNDS, type DonationFundId } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { usd } from "@/lib/gifts";

const PayForm = dynamic(() => import("@/components/payments/pay-form").then((m) => m.PayForm), { ssr: false });

/**
 * IMPACT_GOALS labels live in lib/constants.ts. The adult training goal is
 * displayed community-wide here (the course serves all adults).
 */
const GOAL_LABELS: Record<string, string> = {
  "Fathers to Train": "Adults to Train",
};

/**
 * One goal, shown as a plain static figure. These are targets, not results,
 * so nothing counts up or animates.
 */
function GoalCard({ value, suffix, label }: { value: number; suffix: string; label: string }) {
  return (
    <div className="rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 text-center">
      <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[var(--ff-secondary)]">Goal</div>
      <div className="mt-1 font-bold text-4xl sm:text-5xl text-transparent bg-clip-text bg-gradient-to-b from-[#F2A93B] to-[#D98A1C] tabular-nums">
        {value.toLocaleString()}
        {suffix}
      </div>
      <div className="mt-2 text-xs sm:text-sm tracking-[0.16em] uppercase text-[var(--ff-muted)]">{label}</div>
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Content data
 * ------------------------------------------------------------------------- */

const AMOUNT_TIERS: {
  amount: number;
  icon: FFIconName;
  title: string;
  popular?: boolean;
}[] = [
  {
    amount: 50,
    icon: "robot",
    title: "The Spark",
  },
  {
    amount: 200,
    icon: "certificate",
    title: "The Builder",
  },
  {
    amount: 500,
    icon: "spark",
    title: "The Moment",
  },
  {
    amount: 1000,
    icon: "route",
    title: "The Launch",
  },
];

/** Everything a gift can go to. One per fund, in the order of DONATION_FUNDS, with the name donors see on their receipt. */
const FUND_CARDS: Record<DonationFundId, { icon: FFIconName; who: string; blurb: string; includes: string }> = {
  general: {
    icon: "compass",
    who: "The whole community",
    blurb: "We put it where the need is that week: a class waiting on funding, a session that needs equipment, a family night. The most flexible way to give.",
    includes: "Adults · Youth · Families & Community",
  },
  tutoring: {
    icon: "book",
    who: "Kindergarten through age 17",
    blurb: "Your gift pays educators for the hours they tutor, so families pay nothing. Every educator passes a background check, and a parent says yes to each match.",
    includes: "Tutoring hours through LULA, our learning site for kids",
  },
  "father-forward": {
    icon: "briefcase",
    who: "Fathers and other adults",
    blurb: "A class that walks adults into IT careers, plus the trade courses coming next to the Learning Network.",
    includes: "Father Forward · IT careers · Trade courses to come",
  },
  "tech-ready-youth": {
    icon: "chip",
    who: "Teens, and parents of kids with IEPs",
    blurb: "Tech Ready Youth and Press Start for teens, and Marigold, our free tool for parents working through an IEP.",
    includes: "Tech Ready Youth · Press Start · Marigold",
  },
  "stories-from-my-future": {
    icon: "rocket",
    who: "Kids 6 to 12",
    blurb: "Kids invent a hero, write a full story with an AI partner, and 3D-print their character to keep.",
    includes: "Story writing · 3D printing",
  },
  "making-moments": {
    icon: "crew",
    who: "Everybody, all ages",
    blurb: "Movie nights, hair days and outings, Future Tech Sessions in the neighborhood, and CommonGround, a co-parenting app we partner with.",
    includes: "Making Moments · Future Tech Sessions · CommonGround",
  },
};
const GIVING_AREAS = DONATION_FUNDS.map((f) => ({ id: f.id, label: f.label, ...FUND_CARDS[f.id] }));

const PROOF: { icon: FFIconName; title: string; text: string }[] = [
  {
    icon: "briefcase",
    title: "Free for the people in them",
    text: "Father Forward, Tech Ready Youth and Stories from My Future cost nothing for the people in them. Gifts are why.",
  },
  {
    icon: "spark",
    title: "Free tech tools",
    text: "Marigold explains a child's IEP in plain language, free for families. We also partner with CommonGround, a co-parenting app.",
  },
  {
    icon: "crew",
    title: "Community moments",
    text: "Movies on the Menu, Off the Clock, and Family Takeovers bring neighbors, families, and kids into the same room.",
  },
  {
    icon: "network",
    title: "Help for local organizations",
    text: "Tech help and courses for fellow nonprofits, churches and schools, like A New Day Foundation and Jaden's Place, so the good work around us runs better too.",
  },
];

const MAJOR_GIFTS: { title: string; text: string; href?: string; cta?: string }[] = [
  {
    title: "Sponsor a cohort or a learner",
    text: "Back a Father Forward class, one learner's seat, or a class of teens. A class can carry your name, and you get a report when it ends.",
    href: "/get-involved/sponsor",
    cta: "Request our sponsorship packet",
  },
  {
    title: "Sponsor Future Tech Sessions",
    text: "Bring hands-on AI, robotics, and 3D printing sessions to a church hall, school, or community center, with your company's support named.",
    href: "/get-involved/sponsor?interest=future-tech-session",
    cta: "Request our sponsorship packet",
  },
  {
    title: "Corporate partnership & matching",
    text: "Match your team's giving, fund an event series, or stand behind the work for a year. We'll shape it around your goals.",
  },
  {
    title: "Foundation & major gifts",
    text: "Multi-year grants move whole programs forward. Ask and we'll send the grant packet: logic model, evaluation plan and measures.",
    href: "/get-involved/sponsor?for=grant#request",
    cta: "Request the grant packet",
  },
];

const OTHER_WAYS: { title: string; text: string; href?: string; cta?: string }[] = [
  {
    title: "Corporate matching",
    text: "Many employers match gifts. One email to HR could double yours. What their form needs is at the bottom of this page.",
  },
  {
    title: "Your time",
    text: "Teach a session, mentor a learner or crew a family night.",
    href: "/get-involved/volunteer",
    cta: "Volunteer with us",
  },
  {
    title: "In-kind donations",
    text: "Laptops, robotics kits, 3D printers, tools, skills. If it helps, we put it to work.",
    href: "/get-involved/give-products",
    cta: "Give products",
  },
  {
    title: "Planned giving",
    text: "Legacy is kind of our whole thing. Include Forever Forward in your estate plans.",
  },
];

/* ----------------------------------------------------------------------------
 * Page
 * ------------------------------------------------------------------------- */

/**
 * Picks the fund from ?fund= (e.g. sponsor links pass making-moments). On its
 * own because reading the address waits for scripts, and the page shouldn't.
 */
function FundFromLink({ onFund }: { onFund: (fund: DonationFundId) => void }) {
  const requested = useSearchParams().get("fund");
  useEffect(() => {
    if (requested && DONATION_FUNDS.some((f) => f.id === requested)) onFund(requested as DonationFundId);
  }, [requested, onFund]);
  return null;
}

export function DonateContent() {
  const [donationType, setDonationType] = useState<"one_time" | "monthly">("one_time");
  const [selectedAmount, setSelectedAmount] = useState<number | null>(200);
  const [customAmount, setCustomAmount] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [donorEmail, setDonorEmail] = useState("");
  const [donorFirstName, setDonorFirstName] = useState("");
  const [donorLastName, setDonorLastName] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [isCompany, setIsCompany] = useState(false);
  const [company, setCompany] = useState("");
  const [clientSecret, setClientSecret] = useState<string | null>(null);
  const [fund, setFund] = useState<DonationFundId>("general");

  // Scroll to top on mount
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // To the cent
  const currentAmount = customAmount ? Math.round(Number(customAmount) * 100) / 100 : selectedAmount;
  const money = currentAmount ? usd(currentAmount).replace(/\.00$/, "") : "";

  const handleDonate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    setError(null);

    const amount = currentAmount;

    if (!amount || amount < 1) {
      setError("Please select or enter a valid donation amount.");
      setIsProcessing(false);
      return;
    }

    try {
      const response = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount,
          frequency: donationType,
          designation: fund,
          donorEmail,
          donorFirstName,
          company: isCompany ? company : undefined,
          donorLastName: donorLastName || undefined,
          isAnonymous,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create checkout session");
      }

      setClientSecret(data.clientSecret);
      setIsProcessing(false);
      document.getElementById("give-card")?.scrollIntoView({ behavior: "smooth" });
    } catch (err) {
      console.error("Donation error:", err);
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setIsProcessing(false);
    }
  };


  const scrollToGive = (monthly: boolean) => {
    if (monthly) setDonationType("monthly");
    document.getElementById("give")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <>
      <Suspense fallback={null}>
        <FundFromLink onFund={setFund} />
      </Suspense>
      {/* 1. Hero — light, human, the ask */}
      <section className="relative overflow-hidden bg-[#F5F7FC] ff-light bg-warm-glow">
        <div className="absolute inset-0 bg-dots opacity-60" aria-hidden />
        <div className="relative z-10 mx-auto grid max-w-7xl items-center gap-10 px-5 py-20 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:px-8 lg:py-28">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <Eyebrow>Donate</Eyebrow>
            <h1 className="mt-5 text-4xl sm:text-5xl lg:text-[4rem] font-bold text-[#0F1E45] leading-[1.04] tracking-tight">
              Invest in what{" "}
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D98A1C] via-[#F2A93B] to-[#D98A1C]">
                Los Angeles builds next.
              </span>
            </h1>
            <p className="mt-6 text-lg sm:text-xl text-[var(--ff-muted)] leading-relaxed max-w-xl">
              A father in class for a new career. A teen wiring her first robot.
              A family night where the whole block tries the tech that&apos;s
              coming. Your gift, any size, keeps all of it free for the people
              in it. Pick where it goes, or let us put it where the need is.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-4">
              <a
                href="#give"
                className="group inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] text-[#0F1E45] font-semibold shadow-[0_8px_30px_rgba(242,169,59,0.25)] hover:shadow-[0_10px_40px_rgba(242,169,59,0.45)] transition-shadow"
              >
                Give now
                <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
              </a>
              <a
                href="#major-gifts"
                className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl border border-[#0F1E45]/15 text-[#0F1E45] font-semibold hover:border-[#F2A93B] hover:bg-[#FEF4E2] transition-colors"
              >
                <Building2 className="h-4 w-4 text-[var(--ff-accent)]" />
                Corporate & major gifts
              </a>
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-[var(--ff-muted)]">
              {["501(c)(3) nonprofit", "EIN 87-0944016", "Tax-deductible", "Receipt by email"].map((chip) => (
                <span key={chip} className="inline-flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#F2A93B]" aria-hidden />
                  {chip}
                </span>
              ))}
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, delay: 0.1, ease: EASE }}
            className="relative"
          >
            <div className="relative aspect-[4/3] overflow-hidden rounded-[2rem] border border-[#D5DBEA] shadow-[0_24px_70px_rgba(15,30,69,0.12)]">
              <Image
                src="/images/community/home-hero.jpg"
                alt="A multigenerational Black family and neighbors gathered around a robot arm, laptops, and a 3D printer"
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="absolute -bottom-5 left-5 right-5 sm:left-auto sm:right-6 sm:max-w-xs rounded-2xl border border-[#D5DBEA] bg-white/95 ff-light backdrop-blur p-4 shadow-[0_14px_40px_rgba(15,30,69,0.10)]">
              <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[var(--ff-accent)]">Your gift reaches</p>
              <p className="mt-1 text-sm font-medium text-[#0F1E45]">
                Adults in training, kids building with tech, and families across Greater Los Angeles.
              </p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* 2. The give — untouched checkout logic in a premium shell */}
      <section id="give" className="relative py-20 lg:py-24 bg-white ff-light scroll-mt-20">
        <div className="max-w-4xl mx-auto px-5 sm:px-6 lg:px-8">
          <SectionHeading
            eyebrow="Give in a minute"
            title="Choose the area. Pick the amount."
            highlight="Done."
            intro="Any amount, one time or monthly. No account needed."
            align="center"
            className="mb-10"
          />
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, ease: EASE }}
            id="give-card"
            className="relative scroll-mt-28 bg-white ff-light rounded-3xl p-6 sm:p-8 lg:p-12 shadow-[0_20px_60px_rgba(15,30,69,0.08)] border border-[#D5DBEA] overflow-hidden"
          >
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#F2A93B] via-[#FFC85C] to-[#F2A93B]" aria-hidden />

            {/* Error Message */}
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                role="alert"
                className="mb-6 p-4 rounded-lg bg-red-50 border border-red-200 flex items-start gap-3"
              >
                <AlertCircle className="h-5 w-5 text-red-500 shrink-0 mt-0.5" />
                <p className="text-red-700 text-sm">{error}</p>
              </motion.div>
            )}

            {clientSecret ? (
              <>
                <div className="mb-6 rounded-2xl border border-[#F2A93B]/40 bg-[#FEF4E2] ff-light p-5">
                  <p className="text-2xl font-bold text-[#0F1E45]">
                    {money}{donationType === "monthly" ? " a month" : ""}
                  </p>
                  <p className="text-sm text-[#33406A]">
                    For {GIVING_AREAS.find((a) => a.id === fund)?.label}. Your receipt goes to {donorEmail}.
                  </p>
                </div>
                <PayForm
                  clientSecret={clientSecret}
                  name={`${donorFirstName} ${donorLastName}`.trim()}
                  payLabel={`Give ${money}${donationType === "monthly" ? " a month" : ""}`}
                  note={
                    donationType === "monthly" ? (
                      <>
                        By giving, you agree that we&apos;ll charge you {money} today and every month after, until
                        you cancel. You can{" "}
                        <a href="/get-involved/donate/manage" target="_blank" rel="noopener" className="font-semibold underline">cancel or change it online</a> any time.
                      </>
                    ) : undefined
                  }
                  onBack={() => setClientSecret(null)}
                />
              </>
            ) : (
            <form method="post" onSubmit={handleDonate}>
            {/* Step 1: Direct your gift — every fund */}
            <div className="mb-8">
              <p className="text-sm font-semibold text-[#0F1E45] mb-1">
                1. Choose where your gift goes
              </p>
              <p className="text-xs text-[var(--ff-subtle)] mb-4">
                Your gift goes to the one you pick.
              </p>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
                {GIVING_AREAS.map((area) => {
                  const active = fund === area.id;
                  return (
                    <button
                      key={area.id}
                      type="button"
                      onClick={() => setFund(area.id)}
                      aria-pressed={active}
                      className={cn(
                        "relative flex flex-col rounded-2xl p-4 text-left border-2 transition-all",
                        active
                          ? "border-[#F2A93B] bg-[#FEF4E2] ff-light shadow-[0_8px_30px_rgba(242,169,59,0.22)]"
                          : "border-[#CBD2E3] bg-[#F5F7FC] ff-light hover:border-[#F2A93B]/50"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-10 w-10 items-center justify-center rounded-xl border transition-colors",
                          active
                            ? "bg-[#F2A93B] border-[#D98A1C] text-[#0F1E45]"
                            : "bg-[#F2A93B]/10 border-[#F2A93B]/30 text-[var(--ff-accent)]"
                        )}
                      >
                        <FFIcon name={area.icon} className="h-5 w-5" />
                      </span>
                      <span className="mt-3 block font-semibold text-[#0F1E45] text-sm leading-tight">
                        {area.label}
                      </span>
                      <span className="mt-1 block text-xs text-[var(--ff-subtle)] leading-snug">
                        {area.who}
                      </span>
                    </button>
                  );
                })}
              </div>
              <p className="mt-3 text-sm text-[var(--ff-muted)]">
                {GIVING_AREAS.find((a) => a.id === fund)?.blurb}
              </p>
            </div>

            {/* Donation Type Toggle */}
            <div className="flex justify-center mb-8">
              <div className="inline-flex rounded-xl bg-[#ECEFF7] ff-light p-1.5 border border-[#CBD2E3]">
                <button
                  type="button"
                  aria-pressed={donationType === "one_time"}
                  onClick={() => setDonationType("one_time")}
                  className={cn(
                    "px-6 sm:px-8 py-3 rounded-lg text-sm font-semibold transition-all",
                    donationType === "one_time"
                      ? "bg-[#F2A93B] text-[#0F1E45] shadow-sm"
                      : "text-[var(--ff-muted)] hover:text-[#0F1E45]"
                  )}
                >
                  One-Time Gift
                </button>
                <button
                  type="button"
                  aria-pressed={donationType === "monthly"}
                  onClick={() => setDonationType("monthly")}
                  className={cn(
                    "px-6 sm:px-8 py-3 rounded-lg text-sm font-semibold transition-all",
                    donationType === "monthly"
                      ? "bg-[#F2A93B] text-[#0F1E45] shadow-sm"
                      : "text-[var(--ff-muted)] hover:text-[#0F1E45]"
                  )}
                >
                  Monthly giving
                </button>
              </div>
            </div>

            {/* Amount Tiles */}
            <div className="mb-8">
              <p className="text-center text-sm font-medium text-[var(--ff-muted)] mb-6">
                2. Pick an amount
                {donationType === "monthly" && (
                  <span className="text-[var(--ff-subtle)]"> (charged monthly)</span>
                )}
              </p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {AMOUNT_TIERS.map((tier) => {
                  const active = selectedAmount === tier.amount && !customAmount;
                  return (
                    <button
                      key={tier.amount}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        setSelectedAmount(tier.amount);
                        setCustomAmount("");
                      }}
                      className={cn(
                        "relative rounded-2xl p-5 text-left border-2 transition-all",
                        active
                          ? "border-[#F2A93B] bg-[#FEF4E2] ff-light shadow-[0_8px_30px_rgba(242,169,59,0.25)]"
                          : "border-[#CBD2E3] bg-[#F5F7FC] ff-light hover:border-[#F2A93B]/50"
                      )}
                    >
                      {tier.popular && (
                        <span className="absolute -top-3 left-5 px-3 py-1 bg-[#F2A93B] text-[#0F1E45] text-[11px] font-semibold uppercase tracking-wide rounded-full">
                          Most popular
                        </span>
                      )}
                      <span
                        className={cn(
                          "flex h-11 w-11 items-center justify-center rounded-xl border transition-colors",
                          active
                            ? "bg-[#F2A93B] border-[#D98A1C] text-[#0F1E45]"
                            : "bg-[#F2A93B]/10 border-[#F2A93B]/30 text-[var(--ff-accent)]"
                        )}
                      >
                        <FFIcon name={tier.icon} className="h-5.5 w-5.5" />
                      </span>
                      <span className="mt-4 block text-3xl font-bold text-[#0F1E45]">
                        ${tier.amount.toLocaleString()}
                      </span>
                      <span className="mt-0.5 block text-xs font-semibold tracking-[0.18em] uppercase text-[var(--ff-accent)]">
                        {tier.title}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Custom Amount */}
              <div className="mt-4">
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--ff-subtle)] text-lg">
                    $
                  </span>
                  <Input
                    type="number"
                    min={1}
                    step="0.01"
                    aria-label="Your own amount, in dollars"
                    placeholder="Or name your own amount"
                    value={customAmount}
                    onChange={(e) => {
                      setCustomAmount(e.target.value);
                      setSelectedAmount(null);
                    }}
                    className={cn(
                      "pl-8 text-center text-lg h-14 rounded-xl",
                      customAmount && "border-[#F2A93B] bg-[#FEF4E2] ff-light"
                    )}
                  />
                </div>
                <p className="mt-2 text-center text-xs text-[var(--ff-subtle)]">
                  No ceiling here. Planning a larger gift?{" "}
                  <a href="#major-gifts" className="text-[var(--ff-accent)] font-semibold hover:underline">
                    See major & corporate giving.
                  </a>
                </p>
              </div>
            </div>

            <div className="mb-6 space-y-4">
              <p className="text-center text-sm font-medium text-[var(--ff-muted)]">
                3. Tell us where to send your receipt
              </p>
              <div className="grid sm:grid-cols-2 gap-4">
                <label className="block text-left">
                  <span className="mb-1.5 block text-sm font-semibold text-[#0F1E45]">First name</span>
                  <Input
                    type="text"
                    autoComplete="given-name"
                    required
                    value={donorFirstName}
                    onChange={(e) => setDonorFirstName(e.target.value)}
                  />
                </label>
                <label className="block text-left">
                  <span className="mb-1.5 block text-sm font-semibold text-[#0F1E45]">Last name <span className="font-normal text-[var(--ff-muted)]">(optional)</span></span>
                  <Input
                    type="text"
                    autoComplete="family-name"
                    value={donorLastName}
                    onChange={(e) => setDonorLastName(e.target.value)}
                  />
                </label>
              </div>
              <label className="block text-left">
                <span className="mb-1.5 block text-sm font-semibold text-[#0F1E45]">Email address</span>
                <Input
                  type="email"
                  autoComplete="email"
                  required
                  value={donorEmail}
                  onChange={(e) => setDonorEmail(e.target.value)}
                />
              </label>
            </div>

            <label className="mb-3 flex cursor-pointer items-start gap-3 text-sm text-[var(--ff-muted)]">
              <input
                type="checkbox"
                checked={isCompany}
                onChange={(e) => setIsCompany(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#2B4C9B]"
              />
              This gift is from a company
            </label>
            {isCompany && (
              <Input
                className="mb-3"
                aria-label="Company name"
                autoComplete="organization"
                placeholder="Company name, for the receipt"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                required
              />
            )}
            <label className="mb-6 flex cursor-pointer items-start gap-3 text-sm text-[var(--ff-muted)]">
              <input
                type="checkbox"
                checked={isAnonymous}
                onChange={(e) => setIsAnonymous(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#2B4C9B]"
              />
              Keep my name private. You&apos;ll still get a receipt.
            </label>

            {/* Donate Button */}
            <Button
              type="submit"
              disabled={!currentAmount || currentAmount < 1 || isProcessing}
              size="lg"
              className="w-full h-14 text-lg"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-5 w-5 mr-2 animate-spin" />
                  One moment...
                </>
              ) : (
                <>
                  <CreditCard className="h-5 w-5 mr-2" />
                  Continue{money ? ` with ${money}` : ""}
                  {donationType === "monthly" && money ? " a month" : ""}
                </>
              )}
            </Button>
            <PrivacyLine className="text-center">We use this for your gift and your receipt.</PrivacyLine>
            </form>
            )}

            {/* Security Note */}
            <p className="text-center text-sm text-[var(--ff-subtle)] mt-4">
              Forever Forward Foundation is a 501(c)(3)
              public charity, EIN {CONTACT_INFO.ein}. Gifts are tax-deductible to the
              extent the law allows.{" "}
              <a href="/get-involved/donate/manage" className="font-semibold text-[var(--ff-accent)] hover:underline">
                Already give monthly? Manage it here.
              </a>
            </p>
          </motion.div>
        </div>
      </section>

      {/* 3. Everything we raise money for */}
      <section className="relative py-20 lg:py-28 bg-[#ECEFF7] ff-light overflow-hidden">
        <div className="absolute inset-0 bg-dots opacity-50" aria-hidden />
        <div className="relative max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="Where your gift goes"
              title="Everything we"
              highlight="raise money for."
              intro="We like receipts as much as you do. Pick one and we track your gift to it."
            />
          </Reveal>

          <div className="mt-12 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {GIVING_AREAS.map((area, i) => (
              <Reveal key={area.id} delay={i * 0.08}>
                <button
                  type="button"
                  onClick={() => {
                    setFund(area.id);
                    document.getElementById("give")?.scrollIntoView({ behavior: "smooth" });
                  }}
                  className="group flex h-full w-full flex-col rounded-3xl border border-[#D5DBEA] bg-white ff-light p-7 text-left transition-all hover:border-[#F2A93B]/60 hover:shadow-[0_18px_50px_rgba(15,30,69,0.08)]"
                >
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FEF4E2] ff-light border border-[#F2A93B]/30 text-[var(--ff-accent)] group-hover:bg-[#F2A93B] group-hover:text-[#0F1E45] transition-colors">
                    <FFIcon name={area.icon} className="h-6 w-6" />
                  </span>
                  <h3 className="mt-5 text-xl font-semibold text-[#0F1E45]">{area.label}</h3>
                  <p className="mt-1 text-sm">
                    <span className="font-semibold text-[var(--ff-secondary)]">Who it&apos;s for:</span>{" "}
                    <span className="text-[var(--ff-subtle)]">{area.who}</span>
                  </p>
                  <p className="mt-3 text-[var(--ff-muted)] text-sm leading-relaxed flex-1">{area.blurb}</p>
                  <p className="mt-5 pt-4 border-t border-[#D5DBEA] text-[11px] font-semibold tracking-[0.12em] uppercase text-[var(--ff-accent)]">
                    {area.includes}
                  </p>
                  <span className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#0F1E45] group-hover:text-[var(--ff-accent)] transition-colors">
                    {area.id === "general" ? "Give where it's needed" : `Give to ${area.label}`}
                    <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                  </span>
                </button>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 4. What a gift pays for */}
      <section className="relative py-20 lg:py-28 bg-[#F5F7FC] ff-light overflow-hidden">
        <div className="relative max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="What it keeps going"
              title="What your gift"
              highlight="pays for."
              intro="We're young, and we move fast. This is the work your gift keeps open to everyone."
            />
          </Reveal>

          <div className="mt-12 grid sm:grid-cols-2 gap-5">
            {PROOF.map((item, i) => (
              <Reveal key={item.title} delay={i * 0.06}>
                <div className="group flex h-full items-start gap-4 p-6 rounded-3xl bg-white ff-light border border-[#D5DBEA] hover:border-[#F2A93B]/60 hover:shadow-[0_14px_40px_rgba(15,30,69,0.07)] transition-all">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FEF4E2] ff-light border border-[#F2A93B]/30 text-[var(--ff-accent)] group-hover:bg-[#F2A93B] group-hover:text-[#0F1E45] transition-colors">
                    <FFIcon name={item.icon} className="h-6 w-6" />
                  </span>
                  <div>
                    <h3 className="font-semibold text-[#0F1E45]">{item.title}</h3>
                    <p className="mt-1.5 text-[var(--ff-muted)] text-sm leading-relaxed">{item.text}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Our goals (targets, shown as static figures; not results) */}
      <section className="relative py-20 lg:py-28 bg-[#ECEFF7] ff-light bg-warm-glow overflow-hidden">
        <div className="relative max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
          <Reveal>
            <SectionHeading
              eyebrow="Our goals"
              title="This is what we're"
              highlight="building toward."
              intro="These are goals, not results. We'll report real numbers as we count them."
              align="center"
            />
          </Reveal>

          <div className="mt-12 grid grid-cols-2 lg:grid-cols-4 gap-4">
            {IMPACT_GOALS.map((goal) => (
              <GoalCard
                key={goal.label}
                value={goal.value}
                suffix={goal.suffix}
                label={GOAL_LABELS[goal.label] ?? goal.label}
              />
            ))}
          </div>
        </div>
      </section>

      {/* 6. Major gifts & corporate partnership */}
      <section
        id="major-gifts"
        className="relative py-20 lg:py-28 bg-[#F5F7FC] ff-light overflow-hidden scroll-mt-20"
      >
        <div className="relative max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-10 lg:gap-16 items-start">
            <motion.div
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              <Eyebrow>Major & corporate giving</Eyebrow>
              <h2 className="mt-5 font-semibold text-[#0F1E45] text-3xl sm:text-4xl lg:text-[2.75rem] leading-[1.12] tracking-tight">
                Thinking bigger?{" "}
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D98A1C] to-[#F2A93B]">
                  Fund a whole class.
                </span>
              </h2>
              <p className="mt-5 text-[var(--ff-muted)] text-base sm:text-lg leading-relaxed">
                Companies, foundations and major donors open whole classes, not
                single seats. Sponsor a cohort of fathers or teens, bring Future
                Tech Sessions to a neighborhood, or stand behind the work for a
                year. The packet has what each one covers and what you get back.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row gap-4">
                <Link
                  href="/get-involved/sponsor"
                  className="group inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl bg-[#0F1E45] ff-dark text-[#FFC85C] font-semibold hover:bg-[#1B2D5C] transition-colors"
                >
                  Request our sponsorship packet
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </Link>
                <a
                  href="mailto:hello@4everforward.net"
                  className="inline-flex items-center justify-center gap-2 px-7 py-4 rounded-xl border-2 border-[#0F1E45]/20 text-[#0F1E45] font-semibold hover:border-[#0F1E45] transition-colors"
                >
                  Email our team
                </a>
              </div>
            </motion.div>

            <div className="space-y-4">
              {MAJOR_GIFTS.map((gift, i) => (
                <motion.div
                  key={gift.title}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: "-10%" }}
                  transition={{ duration: 0.7, delay: i * 0.1, ease: EASE }}
                  className="group flex items-start gap-4 p-6 rounded-3xl bg-white ff-light border border-[#D5DBEA] hover:border-[#F2A93B]/60 hover:shadow-[0_12px_40px_rgba(15,30,69,0.08)] transition-all"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F2A93B]/10 border border-[#F2A93B]/30 text-[var(--ff-accent)] group-hover:bg-[#F2A93B] group-hover:text-[#0F1E45] transition-colors">
                    <Building2 className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold text-[#0F1E45]">{gift.title}</h3>
                    <p className="mt-1.5 text-[var(--ff-muted)] text-sm leading-relaxed">{gift.text}</p>
                    {gift.href && gift.cta && (
                      <Link
                        href={gift.href}
                        className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ff-accent)] hover:underline"
                      >
                        {gift.cta}
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. Other ways to give */}
      <section className="py-20 lg:py-28 bg-[#ECEFF7] ff-light">
        <div className="max-w-6xl mx-auto px-5 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-10%" }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <Eyebrow>Other ways in</Eyebrow>
            <h2 className="mt-5 font-semibold text-[#0F1E45] text-3xl sm:text-4xl tracking-tight">
              More ways to give.
            </h2>
          </motion.div>

          <div className="mt-10 grid sm:grid-cols-2 gap-5">
            {OTHER_WAYS.map((item, i) => (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-10%" }}
                transition={{ duration: 0.6, delay: i * 0.08, ease: EASE }}
                className="flex items-start gap-4 p-5 rounded-3xl bg-white ff-light border border-[#D5DBEA] hover:border-[#F2A93B]/50 transition-colors"
              >
                <CheckCircle2 className="h-5 w-5 text-[var(--ff-secondary)] shrink-0 mt-0.5" />
                <div>
                  <h3 className="font-semibold text-[#0F1E45]">{item.title}</h3>
                  <p className="mt-1 text-[var(--ff-muted)] text-sm leading-relaxed">{item.text}</p>
                  {item.href && (
                    <Link
                      href={item.href}
                      className="mt-2 inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--ff-accent)] hover:underline"
                    >
                      {item.cta}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  )}
                </div>
              </motion.div>
            ))}
          </div>

          <motion.p
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="mt-8 text-sm text-[var(--ff-subtle)]"
          >
            A gift of equipment, a planned gift, or something else in mind?{" "}
            <Link href="/contact" className="text-[var(--ff-accent)] font-semibold hover:underline">
              Ask us.
            </Link>{" "}
            We&apos;re easy to talk to.
          </motion.p>
        </div>
      </section>

      {/* 8. Closing dual CTA */}
      <section className="relative bg-[#0A1533] ff-dark py-24 sm:py-28 overflow-hidden">
        <div className="absolute inset-0 bg-starfield" aria-hidden />
        <div
          className="aurora-blob absolute -top-32 right-1/4 w-[30rem] h-[30rem] rounded-full bg-[#F2A93B]/12"
          aria-hidden
        />
        <div className="relative max-w-7xl mx-auto px-5 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-6">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ duration: 0.8, ease: EASE }}
            >
              <button
                type="button"
                onClick={() => scrollToGive(true)}
                className="group relative block w-full text-left rounded-3xl overflow-hidden border border-[#F2A93B]/30 bg-gradient-to-br from-[#F2A93B] to-[#D98A1C] p-8 sm:p-10 min-h-[15rem] hover:shadow-[0_0_80px_rgba(242,169,59,0.35)] transition-shadow"
              >
                <p className="text-[#0F1E45]/70 text-xs font-semibold tracking-[0.3em] uppercase">
                  Keep it going
                </p>
                <h3 className="mt-3 font-bold text-[#0F1E45] text-2xl sm:text-3xl leading-tight max-w-md">
                  Give monthly. Build steady.
                </h3>
                <p className="mt-2 text-[#0F1E45]/75 max-w-md">
                  A monthly gift lets us plan: classes funded ahead of time,
                  sessions booked, family nights on the calendar all year.
                  Change or cancel anytime.
                </p>
                <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#0F1E45]">
                  Start a monthly gift
                  <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
                </span>
              </button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-10%" }}
              transition={{ duration: 0.8, delay: 0.1, ease: EASE }}
            >
              <Link
                href="/get-involved/sponsor"
                className="group relative block rounded-3xl overflow-hidden border border-white/15 bg-white/[0.04] backdrop-blur p-8 sm:p-10 min-h-[15rem] hover:border-[#F2A93B]/50 transition-colors"
              >
                <p className="text-[var(--ff-accent)] text-xs font-semibold tracking-[0.3em] uppercase">
                  Go bigger
                </p>
                <h3 className="mt-3 font-bold text-white text-2xl sm:text-3xl leading-tight max-w-md">
                  Bring your company to the table.
                </h3>
                <p className="mt-2 text-white/60 max-w-md">
                  Name a class, present a chapter of a course, send a team to
                  mentor, or host a visit to your workplace. One request covers
                  all of it.
                </p>
                <span className="mt-5 inline-flex items-center gap-2 font-semibold text-[#FFC85C]">
                  Request our sponsorship packet
                  <ArrowUpRight className="h-4 w-4 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                </span>
              </Link>
            </motion.div>
          </div>
        </div>
      </section>

      {/* 9. Tax info */}
      <section className="py-12 bg-[#FEF4E2] ff-light">
        <div className="max-w-3xl mx-auto px-5 sm:px-6 lg:px-8 text-center">
          <p className="text-[var(--ff-muted)]">
            Forever Forward Foundation is a registered 501(c)(3) nonprofit
            organization. Gifts are tax-deductible to the extent the law allows.
          </p>
          <p className="text-[var(--ff-subtle)] text-sm mt-2">EIN: {CONTACT_INFO.ein}</p>

          <div
            id="matching"
            className="mt-8 scroll-mt-24 rounded-2xl border border-[#F2A93B]/40 bg-white ff-light p-6 text-left"
          >
            <h2 className="text-lg font-semibold text-[#0F1E45]">Get your gift matched</h2>
            <p className="mt-2 text-sm leading-relaxed text-[var(--ff-muted)]">
              If your employer matches gifts, here&apos;s what to put on its
              matching form:
            </p>
            <dl className="mt-3 grid gap-1 text-sm text-[#0F1E45] sm:grid-cols-[auto_1fr] sm:gap-x-4">
              <dt className="font-semibold">Legal name</dt>
              <dd>Forever Forward Foundation</dd>
              <dt className="font-semibold">EIN</dt>
              <dd>{CONTACT_INFO.ein}</dd>
              <dt className="font-semibold">Mailing address</dt>
              <dd>{CONTACT_INFO.address}</dd>
            </dl>
            <p className="mt-3 text-sm leading-relaxed text-[var(--ff-muted)]">
              Then{" "}
              <a
                href={`mailto:${CONTACT_INFO.email}`}
                className="font-semibold text-[var(--ff-accent)] underline underline-offset-2"
              >
                email us
              </a>{" "}
              and we&apos;ll confirm the match.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
