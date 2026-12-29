"use client";

/**
 * A small "give toward" picker: choose an area, choose an amount, go to the
 * donate page with that area preselected (?fund=).
 *
 * Deliberately no "this amount buys X" lines: the site shows no prices and makes
 * no per-dollar outcome claims (TJ, 2026-12-03). Preset amounts are fine; what
 * a gift does is described by area, never by dollar figure.
 *
 * Not used on any page today. The old tiered "impact calculator" (with invented
 * per-dollar outcomes) was retired; the names below are kept so any future
 * import still works.
 */

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import { cn } from "@/lib/utils";
import type { DonationFundId } from "@/lib/constants";

const AREAS: { fund: DonationFundId; label: string; text: string }[] = [
  {
    fund: "general",
    label: "Where it's needed most",
    text: "We put it where the need is that week: a class waiting on funding, a session, a family night.",
  },
  {
    fund: "tutoring",
    label: "Free tutoring",
    text: "Pays educators for the hours they tutor kids, so families pay nothing.",
  },
  {
    fund: "father-forward",
    label: "Adults",
    text: "The Father Forward Project and the trade courses coming next to the Learning Network.",
  },
  {
    fund: "tech-ready-youth",
    label: "Youth",
    text: "Tech Ready Youth and Press Start for teens, and Stories from My Future for kids.",
  },
  {
    fund: "making-moments",
    label: "Families & community",
    text: "Making Moments nights and Future Tech Sessions in the neighborhood.",
  },
];

const PRESETS = [50, 200, 500, 1000];

function donateHref(fund: DonationFundId) {
  return fund === "general" ? "/get-involved/donate" : `/get-involved/donate?fund=${fund}`;
}

export function ImpactCalculator() {
  const [fund, setFund] = useState<DonationFundId>("general");
  const [amount, setAmount] = useState(200);
  const area = AREAS.find((a) => a.fund === fund) ?? AREAS[0];

  return (
    <section className="relative bg-[#F5F7FC] ff-light py-20 sm:py-24">
      <div className="mx-auto max-w-3xl px-5 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-semibold tracking-tight text-[#0F1E45] sm:text-4xl">Give toward what you care about</h2>
        <p className="mt-3 text-[var(--ff-muted)]">
          Pick an area and an amount. Any size helps keep classes free for the people in them.
        </p>

        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-4" role="group" aria-label="Where your gift goes">
          {AREAS.map((a) => (
            <button
              key={a.fund}
              type="button"
              aria-pressed={fund === a.fund}
              onClick={() => setFund(a.fund)}
              className={cn(
                "rounded-2xl border-2 p-4 text-left text-sm font-semibold text-[#0F1E45] transition-colors",
                fund === a.fund ? "border-[#F2A93B] bg-[#FEF4E2] ff-light" : "border-[#CBD2E3] bg-white ff-light hover:border-[#F2A93B]/50"
              )}
            >
              {a.label}
            </button>
          ))}
        </div>
        <p className="mt-3 text-sm text-[var(--ff-muted)]">{area.text}</p>

        <div className="mt-8 flex flex-wrap gap-2" role="group" aria-label="Amount">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={amount === p}
              onClick={() => setAmount(p)}
              className={cn(
                "rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors",
                amount === p ? "bg-[#F2A93B] text-[#0F1E45]" : "bg-white ff-light text-[#0F1E45] border border-[#CBD2E3] hover:border-[#F2A93B]/50"
              )}
            >
              ${p.toLocaleString()}
            </button>
          ))}
        </div>

        <Link
          href={donateHref(fund)}
          className="group mt-8 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-7 py-4 font-semibold text-[#0F1E45]"
        >
          <Heart className="h-5 w-5" aria-hidden />
          Give ${amount.toLocaleString()}
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden />
        </Link>
        <p className="mt-3 text-sm text-[var(--ff-subtle)]">
          You can change the amount on the next page. Forever Forward is a 501(c)(3) nonprofit; gifts are tax-deductible
          to the extent the law allows.
        </p>
      </div>
    </section>
  );
}

/** Compact version for a sidebar or card. */
export function ImpactCalculatorCompact() {
  const [fund, setFund] = useState<DonationFundId>("general");

  return (
    <div className="rounded-2xl border border-[#F2A93B]/30 bg-white ff-light p-6">
      <h3 className="text-lg font-semibold text-[#0F1E45]">Give toward what you care about</h3>
      <label htmlFor="ic-area" className="mt-4 block text-sm font-semibold text-[#0F1E45]">
        Where your gift goes
      </label>
      <select
        id="ic-area"
        value={fund}
        onChange={(e) => setFund(e.target.value as DonationFundId)}
        className="mt-1.5 w-full rounded-xl border border-[#CBD2E3] bg-white ff-light px-3 py-2.5 text-sm text-[#0F1E45]"
      >
        {AREAS.map((a) => (
          <option key={a.fund} value={a.fund}>
            {a.label}
          </option>
        ))}
      </select>
      <Link
        href={donateHref(fund)}
        className="mt-4 block w-full rounded-xl bg-[#F2A93B] py-3 text-center font-semibold text-[#0F1E45] hover:bg-[#FFC85C]"
      >
        Give any amount
      </Link>
    </div>
  );
}

export default ImpactCalculator;
