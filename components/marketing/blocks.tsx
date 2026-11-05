"use client";

/**
 * Forever Forward — shared marketing blocks for the community redesign.
 * Light-first, utility-forward building blocks. Every page composes these so
 * the site reads as one system: clear "who it's for", clear "what you get",
 * one clear next step. Gold gradient text is the single signature flourish.
 */

import Link from "next/link";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { FFIcon, isFFIconName } from "@/components/shared/ff-icons";
import { cn } from "@/lib/utils";

export const EASE = [0.16, 1, 0.3, 1] as const;

/* -------------------------------------------------------------------------- */
/* Typography                                                                  */
/* -------------------------------------------------------------------------- */

export function Eyebrow({
  children,
  light = false,
  className,
}: {
  children: React.ReactNode;
  light?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "inline-flex items-center gap-2 text-[11px] sm:text-xs font-semibold tracking-[0.24em] uppercase",
        light ? "text-[#E8D48B]" : "text-[#A68A2E]",
        className
      )}
    >
      <span className="inline-block h-px w-7 bg-current opacity-60" />
      {children}
    </div>
  );
}

/** Gold-gradient emphasis for one phrase inside a heading. */
export function Highlight({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#A68A2E] via-[#C9A84C] to-[#A68A2E]">
      {children}
    </span>
  );
}

export function SectionHeading({
  eyebrow,
  title,
  highlight,
  intro,
  light = false,
  align = "left",
  className,
}: {
  eyebrow?: string;
  title: string;
  highlight?: string;
  intro?: React.ReactNode;
  light?: boolean;
  align?: "left" | "center";
  className?: string;
}) {
  return (
    <div className={cn(align === "center" ? "mx-auto text-center" : "", "max-w-3xl", className)}>
      {eyebrow && (
        <div className={align === "center" ? "flex justify-center" : ""}>
          <Eyebrow light={light}>{eyebrow}</Eyebrow>
        </div>
      )}
      <h2
        className={cn(
          "mt-4 font-semibold tracking-tight leading-[1.08] text-3xl sm:text-4xl lg:text-[2.75rem]",
          light ? "text-white" : "text-[#1A1A1A]"
        )}
      >
        {title}
        {highlight && (
          <>
            {" "}
            {light ? (
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#C9A84C] to-[#E8D48B]">
                {highlight}
              </span>
            ) : (
              <Highlight>{highlight}</Highlight>
            )}
          </>
        )}
      </h2>
      {intro && (
        <p
          className={cn(
            "mt-4 text-base sm:text-lg leading-relaxed",
            light ? "text-white/65" : "text-[#555555]"
          )}
        >
          {intro}
        </p>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Motion                                                                      */
/* -------------------------------------------------------------------------- */

export function Reveal({
  children,
  delay = 0,
  className,
  y = 22,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  y?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-8%" }}
      transition={{ duration: 0.65, delay, ease: EASE }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* Buttons                                                                     */
/* -------------------------------------------------------------------------- */

export function PrimaryButton({
  href,
  children,
  className,
}: {
  href: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold",
        "bg-gradient-to-r from-[#C9A84C] to-[#E8D48B] text-[#1A1A1A]",
        "shadow-[0_8px_30px_rgba(201,168,76,0.25)] hover:shadow-[0_10px_40px_rgba(201,168,76,0.45)] transition-shadow",
        className
      )}
    >
      {children}
      <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
    </Link>
  );
}

export function SecondaryButton({
  href,
  children,
  light = false,
  className,
}: {
  href: string;
  children: React.ReactNode;
  light?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex items-center justify-center gap-2 rounded-xl px-6 py-3.5 font-semibold transition-colors",
        light
          ? "border border-white/25 text-white hover:border-[#C9A84C]/70 hover:bg-white/5"
          : "border border-[#1A1A1A]/15 text-[#1A1A1A] hover:border-[#C9A84C] hover:bg-[#FBF6E9]",
        className
      )}
    >
      {children}
    </Link>
  );
}

/* -------------------------------------------------------------------------- */
/* Icon chip                                                                   */
/* -------------------------------------------------------------------------- */

export function IconChip({
  icon,
  light = false,
  className,
}: {
  icon: string;
  light?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border",
        light
          ? "bg-white/5 border-[#C9A84C]/40 text-[#E8D48B]"
          : "bg-[#FBF6E9] border-[#C9A84C]/30 text-[#A68A2E]",
        className
      )}
    >
      <FFIcon name={isFFIconName(icon) ? icon : "spark"} className="h-6 w-6" />
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* Pillar card — who it's for, the promise, what you get, one next step        */
/* -------------------------------------------------------------------------- */

export interface PillarLike {
  kicker: string;
  name: string;
  headline: string;
  who: string;
  description?: string;
  outcomes: readonly string[];
  icon: string;
  image: string;
  href: string;
}

export function PillarCard({
  pillar,
  showDescription = false,
  className,
}: {
  pillar: PillarLike;
  showDescription?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={pillar.href}
      className={cn(
        "group flex h-full flex-col overflow-hidden rounded-3xl border border-[#E6E1D6] bg-white",
        "hover:border-[#C9A84C]/60 hover:shadow-[0_18px_50px_rgba(26,26,26,0.08)] transition-all duration-300",
        className
      )}
    >
      <div className="relative aspect-[16/10] overflow-hidden">
        <Image
          src={pillar.image}
          alt={pillar.name}
          fill
          sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
          className="object-cover transition-transform duration-700 group-hover:scale-[1.04]"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#141413]/55 via-transparent to-transparent" />
        <span className="absolute left-4 top-4 rounded-full bg-white/90 backdrop-blur px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-[#1A1A1A]">
          {pillar.kicker}
        </span>
      </div>
      <div className="flex flex-1 flex-col p-6 sm:p-7">
        <div className="flex items-center gap-3">
          <IconChip icon={pillar.icon} className="h-10 w-10 rounded-xl" />
          <h3 className="text-xl font-semibold text-[#1A1A1A] group-hover:text-[#A68A2E] transition-colors">
            {pillar.name}
          </h3>
        </div>
        <p className="mt-3 font-medium text-[#1A1A1A] leading-snug">{pillar.headline}</p>
        {showDescription && pillar.description && (
          <p className="mt-2 text-sm text-[#555555] leading-relaxed">{pillar.description}</p>
        )}
        <p className="mt-3 text-sm text-[#888888]">
          <span className="font-semibold text-[#5A7247]">Who it&rsquo;s for:</span> {pillar.who}
        </p>
        <ul className="mt-4 space-y-2">
          {pillar.outcomes.map((o) => (
            <li key={o} className="flex items-start gap-2.5 text-sm text-[#333333]">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#A68A2E]" strokeWidth={3} />
              {o}
            </li>
          ))}
        </ul>
        <span className="mt-auto pt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#1A1A1A] group-hover:text-[#A68A2E] transition-colors">
          Explore {pillar.name}
          <ArrowRight className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
        </span>
      </div>
    </Link>
  );
}

/* -------------------------------------------------------------------------- */
/* Outcome strip — "You walk away with..."                                     */
/* -------------------------------------------------------------------------- */

export function OutcomeStrip({
  title = "You walk away with",
  items,
  light = false,
  className,
}: {
  title?: string;
  items: readonly string[];
  light?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "rounded-3xl border p-6 sm:p-8",
        light ? "border-white/10 bg-white/[0.04]" : "border-[#C9A84C]/30 bg-[#FBF6E9]",
        className
      )}
    >
      <p
        className={cn(
          "text-[11px] font-semibold uppercase tracking-[0.24em]",
          light ? "text-[#E8D48B]" : "text-[#A68A2E]"
        )}
      >
        {title}
      </p>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((item) => (
          <li key={item} className="flex items-start gap-3">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C9A84C] text-[#1A1A1A]">
              <Check className="h-3.5 w-3.5" strokeWidth={3} />
            </span>
            <span className={cn("text-sm sm:text-base leading-snug", light ? "text-white/85" : "text-[#1A1A1A]")}>
              {item}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Utility grid — the technologies, and what you'll actually be able to do     */
/* -------------------------------------------------------------------------- */

export interface UtilityItem {
  id: string;
  name: string;
  icon: string;
  line: string;
  learn: string;
}

export function UtilityGrid({
  items,
  light = false,
  className,
}: {
  items: readonly UtilityItem[];
  light?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("grid gap-4 sm:grid-cols-2 lg:grid-cols-3", className)}>
      {items.map((t, i) => (
        <Reveal key={t.id} delay={(i % 3) * 0.06}>
          <div
            className={cn(
              "group h-full rounded-3xl border p-6 transition-all duration-300",
              light
                ? "border-white/10 bg-white/[0.04] hover:border-[#C9A84C]/50 hover:bg-white/[0.07]"
                : "border-[#E6E1D6] bg-white hover:border-[#C9A84C]/60 hover:shadow-[0_14px_40px_rgba(26,26,26,0.07)]"
            )}
          >
            <IconChip icon={t.icon} light={light} />
            <h3 className={cn("mt-4 text-lg font-semibold", light ? "text-white" : "text-[#1A1A1A]")}>
              {t.name}
            </h3>
            <p className={cn("mt-1 text-sm font-medium", light ? "text-[#E8D48B]" : "text-[#A68A2E]")}>
              {t.line}
            </p>
            <p className={cn("mt-3 text-sm leading-relaxed", light ? "text-white/65" : "text-[#555555]")}>
              <span className={cn("font-semibold", light ? "text-white/85" : "text-[#1A1A1A]")}>
                You&rsquo;ll learn to:
              </span>{" "}
              {t.learn}
            </p>
          </div>
        </Reveal>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Steps — a simple numbered "how it works"                                    */
/* -------------------------------------------------------------------------- */

export function Steps({
  steps,
  light = false,
}: {
  steps: readonly { title: string; body: string }[];
  light?: boolean;
}) {
  return (
    <ol className="grid gap-4 md:grid-cols-3">
      {steps.map((s, i) => (
        <motion.li
          key={s.title}
          initial={{ opacity: 0, y: 22 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-8%" }}
          transition={{ duration: 0.65, delay: i * 0.08, ease: EASE }}
          className={cn(
            "h-full rounded-3xl border p-6",
            light ? "border-white/10 bg-white/[0.04]" : "border-[#E6E1D6] bg-white"
          )}
        >
          <span className="text-outline-gold text-4xl font-bold leading-none select-none">
            {String(i + 1).padStart(2, "0")}
          </span>
          <h3 className={cn("mt-3 text-lg font-semibold", light ? "text-white" : "text-[#1A1A1A]")}>
            {s.title}
          </h3>
          <p className={cn("mt-2 text-sm leading-relaxed", light ? "text-white/65" : "text-[#555555]")}>
            {s.body}
          </p>
        </motion.li>
      ))}
    </ol>
  );
}

/* -------------------------------------------------------------------------- */
/* CTA band — the closing ask                                                  */
/* -------------------------------------------------------------------------- */

export function CtaBand({
  eyebrow,
  title,
  body,
  primary,
  secondary,
}: {
  eyebrow?: string;
  title: string;
  body?: string;
  primary: { href: string; label: string };
  secondary?: { href: string; label: string };
}) {
  return (
    <section className="relative bg-[#FAFAF8] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-[#141413] p-8 sm:p-12 lg:p-14">
            <div className="absolute inset-0 bg-starfield opacity-50" aria-hidden />
            <div
              className="aurora-blob absolute -right-24 -top-24 h-[26rem] w-[26rem] rounded-full bg-[#C9A84C]/20"
              aria-hidden
            />
            <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_auto]">
              <div>
                {eyebrow && <Eyebrow light>{eyebrow}</Eyebrow>}
                <h2 className="mt-3 max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
                  {title}
                </h2>
                {body && <p className="mt-3 max-w-xl text-white/65">{body}</p>}
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
                <PrimaryButton href={primary.href}>{primary.label}</PrimaryButton>
                {secondary && (
                  <SecondaryButton href={secondary.href} light>
                    {secondary.label}
                  </SecondaryButton>
                )}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
