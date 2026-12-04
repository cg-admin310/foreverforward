"use client";

// A private sponsor proposal: one template, filled from the company's entry
// in the database. The order converts: the offer on one screen, why them,
// what they'd get to see, the ask they build themselves, what they get and
// what it takes, the program, straight answers, who's asking, and the reply.
// A slim bar with the reply button follows the reader once the offer has
// scrolled away. Written in plain English that reads well after translation.

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { ArrowUpRight, Check, ChevronDown, Copy, FileDown, Mail } from "lucide-react";
import { HeroForge } from "./hero-forge";
import { ProposalLab } from "./proposal-lab";
import { TalkForm } from "./talk-form";
import { proposalOpened } from "@/lib/actions/proposals";
import { CONTACT_INFO } from "@/lib/constants";
import {
  CATEGORY_LINE,
  DEFAULT_ADD_ONS,
  FIRST_90_DAYS,
  NOTE_FROM_TJ,
  SESSIONS,
  SHIP_TO,
  STATUS_LINE,
  STRAIGHT_ANSWERS,
  TIERS,
  WHAT_IT_TAKES,
  WHAT_YOU_APPROVE,
  WHAT_YOU_GET,
  WHO_WE_ARE,
  notEndorsed,
} from "@/lib/proposals/shared";
import type { Proposal, TierId } from "@/lib/proposals/types";
import { cn } from "@/lib/utils";

/** Shared illustrations (AI-made, tagged as such in the files): places, tools and hands, never a printed result. */
const PHOTOS = {
  strip: [
    { src: "/images/proposals/hero-sketch.webp", alt: "A child's hands drawing a caped hero with markers, a grown-up's hand pointing at the drawing" },
    { src: "/images/proposals/loading-filament.webp", alt: "A father's hands and a child's hand loading a spool of orange filament onto a 3D printer" },
    { src: "/images/proposals/watching-the-print.webp", alt: "A father and his young child, seen from behind, watching a 3D printer work" },
  ],
  room: { src: "/images/proposals/family-print-room.webp", alt: "An empty community room set up with three enclosed 3D printers, filament on a shelf and kids' drawings of heroes and dragons on the wall" },
  bench: { src: "/images/proposals/printer-bench.webp", alt: "An enclosed 3D printer on a workbench with spools of marigold and white filament beside it" },
};
const PHOTO_NOTE = "Illustrations made with AI. Photos of real families come after the first group, with their OK.";

const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC85C]";
const PRIMARY = `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-6 font-semibold text-[#0F1E45] ${FOCUS}`;
const SECONDARY = `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 px-6 font-semibold text-white hover:border-white/60 ${FOCUS}`;

/** A color mixed toward white, for a brand color too dark to see on midnight. */
function tint(hex: string, amount: number): string {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `#${c.map((v) => Math.round(v + (255 - v) * amount).toString(16).padStart(2, "0")).join("")}`;
}

/** The company's name in our typeface, with a bar of their color beside it. */
function CoBrand({ p, size = "md" }: { p: Proposal; size?: "md" | "lg" }) {
  const plate = p.look === "plate";
  return (
    <span className={cn("inline-flex items-center gap-2.5", plate && "rounded-lg bg-white/[0.06] px-3 py-1.5 ring-1 ring-white/10")}>
      <span className={cn("rounded-full", size === "lg" ? "h-7 w-1.5" : "h-5 w-1")} style={{ background: p.color }} aria-hidden />
      <span className={cn("font-semibold tracking-tight text-white", size === "lg" ? "text-2xl" : "text-base")}>{p.company}</span>
    </span>
  );
}

function SectionHead({ id, kicker, title, intro }: { id: string; kicker?: string; title: string; intro?: string }) {
  return (
    <div className="max-w-3xl">
      {kicker && <p className="text-sm font-semibold text-[#FFC85C]">{kicker}</p>}
      <h2 id={id} className="mt-2 text-3xl font-semibold leading-tight tracking-tight text-white sm:text-4xl">
        {title}
      </h2>
      {intro && <p className="mt-4 text-lg leading-relaxed text-white/75">{intro}</p>}
    </div>
  );
}

export function ProposalPage({ proposal: p, url, preview }: { proposal: Proposal; url: string; preview: boolean }) {
  const offer = useRef<HTMLElement>(null);
  const [showBar, setShowBar] = useState(false);
  const tiers = p.tiers.length ? p.tiers : (["pilot", "starter", "full"] as TierId[]);
  const [tier, setTier] = useState<TierId>(tiers[1] ?? tiers[0]);
  const addOns = p.addOns.length ? p.addOns : DEFAULT_ADD_ONS;
  const [picked, setPicked] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);
  const mail = `mailto:${CONTACT_INFO.email}?subject=${encodeURIComponent(p.replySubject)}`;
  const big = p.look === "big";
  const card = p.look === "warm" ? "rounded-3xl" : p.look === "plain" ? "rounded-lg" : "rounded-2xl";

  // The bar appears once the offer has scrolled out of view.
  useEffect(() => {
    const el = offer.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setShowBar(!e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // A real reader: the page visible for 8 seconds and some sign of a person (a scroll, a tap, a key).
  useEffect(() => {
    if (preview) return;
    let touched = false;
    let sent = false;
    const mark = () => {
      touched = true;
    };
    const events = ["scroll", "pointerdown", "pointermove", "keydown", "touchstart"] as const;
    events.forEach((e) => window.addEventListener(e, mark, { passive: true, once: true }));
    const timer = window.setInterval(() => {
      if (sent || document.visibilityState !== "visible") return;
      if (performance.now() > 8000 && touched) {
        sent = true;
        void proposalOpened(p.key);
        window.clearInterval(timer);
      }
    }, 1000);
    return () => {
      window.clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, mark));
    };
  }, [p.key, preview]);

  const paste = useMemo(() => {
    const t = TIERS[tier];
    return [
      `Forever Forward, a 501(c)(3) nonprofit in South Los Angeles, asks ${p.company} to be its 3D printing partner.`,
      `The ask: ${t.printers(p.printer.modelName)} and ${t.filament.charAt(0).toLowerCase()}${t.filament.slice(1)}.`,
      `In return: ${p.company}'s printer and name in every 3D-printing lab in its free online courses, a sponsor page with a short video, photos for ${p.company}'s channels, and a report after each group of 10 kids and their parents.`,
      `${STATUS_LINE}`,
      `The page: ${url}`,
    ].join(" ");
  }, [tier, p, url]);

  const leadFirst = p.lead === "family-path" || p.lead === "families" || p.lead === "curriculum";

  const programSection = (
    <section className="scroll-mt-24 bg-[#0F1E45] ff-dark py-20 sm:py-24" aria-labelledby="program">
      <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
        <SectionHead
          id="program"
          kicker="Stories from My Future"
          title={p.leadCopy && leadFirst ? p.leadCopy.title : "The program your printers power"}
          intro={
            p.leadCopy && leadFirst
              ? p.leadCopy.body
              : "Kids 6 to 12 invent a hero, write the story with an AI partner, and print the hero to take home. Their parents learn the printer beside them, session by session."
          }
        />
        <figure className="mt-10">
          <div className="grid gap-3 sm:grid-cols-3">
            {PHOTOS.strip.map((ph) => (
              <div key={ph.src} className={cn("relative aspect-[3/2] overflow-hidden", card)}>
                <Image src={ph.src} alt={ph.alt} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" />
              </div>
            ))}
          </div>
          <figcaption className="mt-3 text-sm text-white/55">{PHOTO_NOTE}</figcaption>
        </figure>
        <ol className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {SESSIONS.map((s, i) => {
            const tools = p.tools.filter((t) => t.session === s.id);
            return (
              <li key={s.id} className={cn("flex flex-col border border-white/10 bg-white/[0.03] p-6", card)}>
                <p className="text-sm font-semibold text-white/60">Session {i + 1}</p>
                <h3 className="mt-1 text-xl font-semibold text-white">{s.name}</h3>
                <p className="mt-3 text-[15px] leading-relaxed text-white/85">{s.kids}</p>
                <p className="mt-3 text-[15px] leading-relaxed text-white/70">{s.parents}</p>
                {tools.length > 0 && (
                  <ul className="mt-5 space-y-2 border-t border-white/10 pt-4">
                    {tools.map((t) => (
                      <li key={t.name} className="flex items-start gap-2 text-sm">
                        <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full" style={{ background: p.color }} aria-hidden />
                        <span>
                          <span className="font-semibold text-white">{t.name}</span>
                          <span className="text-white/70">: {t.use}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ol>
        {p.toolsIntro && p.tools.length > 0 && <p className="mt-6 max-w-3xl text-white/70">{p.toolsIntro}</p>}
      </div>
    </section>
  );

  const leadBand =
    p.leadCopy && !leadFirst ? (
      <section className="bg-[#0F1E45] ff-dark py-20 sm:py-24" aria-labelledby="lead">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionHead id="lead" title={p.leadCopy.title} intro={p.leadCopy.body} />
          <ol className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {tiers.map((id, i) => (
              <li key={id} className={cn("border-t-2 pt-4", i === 0 ? "border-[#FFC85C]" : "border-white/20")}>
                <p className="text-sm font-semibold text-white/60">Step {i + 1}</p>
                <p className="mt-1 font-semibold text-white">{TIERS[id].name}</p>
                <p className="mt-2 text-sm leading-relaxed text-white/70">{TIERS[id].unlocks}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>
    ) : null;

  return (
    <div className="bg-[#0A1533] ff-dark text-white">
      {/* Slim bar that follows the reader */}
      <div
        className={cn(
          "fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#0A1533]/95 ff-dark backdrop-blur transition-transform duration-300 motion-reduce:transition-none",
          showBar ? "translate-y-0" : "-translate-y-full"
        )}
        aria-hidden={!showBar}
      >
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-2.5 sm:px-6 lg:px-8">
          <p className="hidden truncate text-sm text-white/75 sm:block">
            A proposal for <span className="font-semibold text-white">{p.company}</span>, from Forever Forward
          </p>
          <a href={mail} tabIndex={showBar ? 0 : -1} className={cn(PRIMARY, "min-h-10 px-4 text-sm")}>
            <Mail className="h-4 w-4" aria-hidden />
            Reply to TJ
          </a>
        </div>
      </div>

      {/* 1. The offer, on one screen */}
      <section ref={offer} className="relative overflow-hidden pb-16 pt-28 sm:pb-20 sm:pt-32" aria-labelledby="offer">
        <div className="absolute inset-0 bg-starfield opacity-30" aria-hidden />
        {/* Phones: headline, then the printing hero, then the ask. Wide screens: text left, hero right. */}
        <div className="relative mx-auto grid max-w-6xl gap-x-12 gap-y-8 px-5 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:items-center lg:px-8">
          <div className="lg:col-start-1 lg:row-start-1 lg:self-end">
            <p className="flex flex-wrap items-center gap-3 text-sm text-white/75">
              <span>A proposal for</span>
              <CoBrand p={p} />
              <span>from Forever Forward</span>
            </p>
            <h1
              id="offer"
              className={cn(
                "mt-6 font-semibold leading-[1.05] tracking-tight text-white",
                big ? "text-[2.6rem] sm:text-6xl lg:text-[4.2rem]" : "text-4xl sm:text-5xl lg:text-[3.4rem]"
              )}
            >
              {p.headline}
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/80">{p.sub}</p>
          </div>
          <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <HeroForge
              color={p.look === "plate" ? tint(p.color, 0.35) : p.color}
              twist={p.twist}
              labels={{
                title: "A hero printing",
                note: p.heroNote ?? "Draw a hero, and watch it print. A simple version of the step where AI turns a child's drawing into a model they can hold.",
              }}
            />
          </div>
          <div className="lg:col-start-1 lg:row-start-2 lg:self-start">
            <dl className="grid gap-4 border-l-2 pl-5" style={{ borderColor: p.color }}>
              {(
                [
                  ["We ask", p.summary.ask],
                  ["You get", p.summary.get],
                  ["Why you", p.summary.why],
                ] as const
              ).map(([k, v]) => (
                <div key={k} className="grid gap-1 sm:grid-cols-[6rem_1fr]">
                  <dt className="text-sm font-semibold text-[#FFC85C]">{k}</dt>
                  <dd className="leading-relaxed text-white/90">{v}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <a href={mail} className={PRIMARY}>
                <Mail className="h-5 w-5" aria-hidden />
                Reply to TJ
              </a>
              <a href="#lab" className={SECONDARY}>
                See your printer in our lab
              </a>
            </div>
            <p className="mt-6 text-sm text-white/60">{notEndorsed(p.company)}</p>
          </div>
        </div>
      </section>

      {/* 2. Why you */}
      <section className="scroll-mt-24 border-t border-white/10 py-20 sm:py-24" aria-labelledby="why">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionHead id="why" kicker={`Why ${p.company}`} title="What you already do, and where it fits" />
          <ul className="mt-12 grid gap-5 lg:grid-cols-3">
            {p.matches.map((m) => (
              <li key={m.theirs} className={cn("flex flex-col border border-white/10 bg-white/[0.03] p-6", card)}>
                <p className="text-lg font-semibold text-white">{m.theirs}</p>
                {m.quote && (
                  <blockquote className="mt-3 border-l-2 pl-3 text-[15px] italic leading-relaxed text-white/85" style={{ borderColor: p.color }}>
                    &ldquo;{m.quote}&rdquo;
                  </blockquote>
                )}
                <p className="mt-4 flex-1 leading-relaxed text-white/75">{m.ours}</p>
                <a
                  href={m.source.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={cn("mt-5 inline-flex items-center gap-1 text-sm text-white/60 underline underline-offset-4 hover:text-white", FOCUS)}
                >
                  {m.source.label}
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden />
                  <span className="sr-only">(opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {leadFirst ? programSection : leadBand}

      {/* 3. See it with your name on it */}
      <section id="lab" className="scroll-mt-24 border-t border-white/10 py-20 sm:py-24" aria-labelledby="lab-title">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionHead
            id="lab-title"
            kicker="See it with your name on it"
            title={`Your ${p.printer.modelName} in our printer lab`}
            intro={`This is the real lab from our free course, running on this page. Switch between today's printer and yours, then print something. The printer is a concept: shaped like your ${p.printer.modelName}, not copied from it.`}
          />
          <div className="mt-10">
            <ProposalLab proposal={p} />
          </div>
          <div className="mt-12 grid gap-8 lg:grid-cols-[1fr_1.1fr]">
            <div>
              <h3 className="text-xl font-semibold text-white">Where your name appears</h3>
              <ul className="mt-4 space-y-3">
                {[
                  "Every 3D-printing lab in our free courses, starting with Tech Ready Youth, the course for teens 13 to 18.",
                  "The 3D printing lab on our Stories from My Future page.",
                  "A sponsor page inside the course, with your message and video.",
                  "Our public sponsors page, and our print days.",
                ].map((t) => (
                  <li key={t} className="flex gap-3 leading-relaxed text-white/85">
                    <Check className="mt-1 h-4 w-4 shrink-0" style={{ color: p.color }} aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            {/* What learners would see: the sponsor page, as it looks in the course */}
            <div className={cn("overflow-hidden border border-white/10 bg-[#13254F] ff-dark", card)}>
              <div className="h-2" style={{ background: `linear-gradient(90deg, ${p.color}, #F2A93B)` }} aria-hidden />
              <div className="p-6 sm:p-8">
                <p className="text-sm text-white/70">The maker chapter is presented by</p>
                <p className="mt-3 text-3xl font-extrabold tracking-tight text-white">{p.company}</p>
                <p className="mt-4 leading-relaxed text-white/80">Your message to learners goes here: a sentence or two, in your words.</p>
                <div className="mt-5 flex aspect-video items-center justify-center rounded-xl border border-dashed border-white/20 text-sm text-white/60">
                  Your video, up to about 90 seconds, with captions
                </div>
                <p className="mt-4 text-xs text-white/50">A preview. Nothing here goes live until you approve it.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Build the partnership */}
      <section className="scroll-mt-24 bg-[#0F1E45] ff-dark py-20 sm:py-24" aria-labelledby="build">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionHead
            id="build"
            kicker="Build the partnership"
            title="Pick what fits. Start small if you like."
            intro={`Every option is in kind: printers and filament, no money changes hands. ${SHIP_TO}`}
          />
          <fieldset className="mt-10">
            <legend className="sr-only">Choose a starting point</legend>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {tiers.map((id) => {
                const t = TIERS[id];
                const on = tier === id;
                return (
                  <label
                    key={id}
                    className={cn(
                      "relative flex cursor-pointer flex-col border p-5 transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#FFC85C]",
                      card,
                      on ? "border-[#FFC85C] bg-[#FFC85C]/[0.08]" : "border-white/15 bg-white/[0.03] hover:border-white/40"
                    )}
                  >
                    <input type="radio" name="tier" value={id} checked={on} onChange={() => setTier(id)} className="sr-only" />
                    <span className="flex items-center justify-between gap-2">
                      <span className="text-lg font-semibold text-white">{t.name}</span>
                      {id === (tiers[1] ?? tiers[0]) && <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-white/80">Suggested</span>}
                    </span>
                    <span className="mt-3 text-[15px] font-semibold text-white/90">{t.printers(p.printer.modelName)}</span>
                    <span className="text-sm text-white/70">{t.filament}</span>
                    <span className="mt-3 text-sm leading-relaxed text-white/75">{p.tierNotes?.[id] ?? t.unlocks}</span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <fieldset className="mt-8">
            <legend className="text-sm font-semibold text-white/80">Add if you like</legend>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              {addOns.map((a) => {
                const on = picked.includes(a.id);
                return (
                  <label
                    key={a.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 border p-4 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[#FFC85C]",
                      card,
                      on ? "border-[#FFC85C]/70 bg-[#FFC85C]/[0.06]" : "border-white/15 hover:border-white/40"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => setPicked((xs) => (on ? xs.filter((x) => x !== a.id) : [...xs, a.id]))}
                      className="mt-1 h-4 w-4 accent-[#F2A93B]"
                    />
                    <span>
                      <span className="block font-semibold text-white">{a.label}</span>
                      <span className="block text-sm leading-relaxed text-white/70">{a.unlocks}</span>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>
          <div className="mt-8">
            <a href="#talk" className={PRIMARY}>
              Use this in my reply
            </a>
          </div>
        </div>
      </section>

      <figure className="relative">
        <div className="relative aspect-[21/9] max-h-[560px] w-full overflow-hidden">
          <Image src={PHOTOS.room.src} alt={PHOTOS.room.alt} fill sizes="100vw" className="object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0A1533] via-transparent to-[#0A1533]/40" aria-hidden />
        </div>
        <figcaption className="mx-auto -mt-10 max-w-6xl px-5 text-sm text-white/70 sm:px-6 lg:px-8 relative">
          What a family print room could look like. {PHOTO_NOTE}
        </figcaption>
      </figure>

      {/* 5. What you get, and 6. what it takes */}
      <section className="scroll-mt-24 py-20 sm:py-24" aria-labelledby="get">
        <div className="mx-auto max-w-6xl px-5 sm:px-6 lg:px-8">
          <SectionHead id="get" kicker="What you get" title="Your name where new makers learn" />
          <ul className="mt-10 grid gap-x-10 gap-y-8 md:grid-cols-2 lg:grid-cols-3">
            {WHAT_YOU_GET.map((g) => (
              <li key={g.title} className="border-t border-white/15 pt-5">
                <p className="font-semibold text-white">{g.title}</p>
                <p className="mt-2 leading-relaxed text-white/75">{g.body}</p>
              </li>
            ))}
          </ul>

          <div className="mt-20 grid gap-12 lg:grid-cols-2">
            <div>
              <div className={cn("relative mb-8 aspect-[3/2] overflow-hidden", card)}>
                <Image src={PHOTOS.bench.src} alt={PHOTOS.bench.alt} fill sizes="(max-width: 1024px) 100vw, 50vw" className="object-cover" />
              </div>
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">What it takes from you</h2>
              <ul className="mt-6 space-y-3">
                {WHAT_IT_TAKES.map((t) => (
                  <li key={t} className="flex gap-3 leading-relaxed text-white/85">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-[#FFC85C]" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
              <h3 className="mt-10 text-lg font-semibold text-white">What you approve</h3>
              <ul className="mt-4 space-y-3">
                {WHAT_YOU_APPROVE.map((t) => (
                  <li key={t} className="flex gap-3 leading-relaxed text-white/85">
                    <Check className="mt-1 h-4 w-4 shrink-0 text-[#FFC85C]" aria-hidden />
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <h2 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">The first 90 days</h2>
              <ol className="mt-6 border-l border-white/15">
                {FIRST_90_DAYS.map((d) => (
                  <li key={d.when} className="relative pb-6 pl-6 last:pb-0">
                    <span className="absolute -left-[5px] top-1.5 h-2.5 w-2.5 rounded-full" style={{ background: p.color }} aria-hidden />
                    <p className="text-sm font-semibold text-[#FFC85C]">{d.when}</p>
                    <p className="mt-1 leading-relaxed text-white/85">{d.what}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </div>
      </section>

      {leadFirst ? leadBand : programSection}

      {/* 8. Straight answers, and 9. who's asking */}
      <section className="scroll-mt-24 bg-[#F5F7FC] ff-light py-20 text-[#0F1E45] sm:py-24" aria-labelledby="answers">
        <div className="mx-auto grid max-w-6xl gap-14 px-5 sm:px-6 lg:grid-cols-[1.2fr_1fr] lg:px-8">
          <div>
            <h2 id="answers" className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Straight answers
            </h2>
            <p className="mt-4 rounded-xl border-l-4 border-[#F2A93B] bg-white ff-light px-5 py-4 font-semibold">{STATUS_LINE}</p>
            <div className="mt-6 divide-y divide-[#0F1E45]/12 border-y border-[#0F1E45]/12">
              {STRAIGHT_ANSWERS(CONTACT_INFO.ein).map((qa) => (
                <details key={qa.q} className="group py-1">
                  <summary
                    className={cn(
                      "flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E45] [&::-webkit-details-marker]:hidden"
                    )}
                  >
                    {qa.q}
                    <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
                  </summary>
                  <p className="pb-4 leading-relaxed text-[var(--ff-muted)]">{qa.a}</p>
                </details>
              ))}
            </div>
          </div>
          <div aria-labelledby="who">
            <h2 id="who" className="text-3xl font-semibold tracking-tight sm:text-4xl">
              Who&apos;s asking
            </h2>
            <ul className="mt-6 space-y-3">
              {WHO_WE_ARE.map((t) => (
                <li key={t} className="flex gap-3 leading-relaxed">
                  <Check className="mt-1 h-4 w-4 shrink-0 text-[var(--ff-accent)]" aria-hidden />
                  {t}
                </li>
              ))}
            </ul>
            <figure className="mt-8 flex gap-5 rounded-2xl border border-[#D5DBEA] bg-white ff-light p-5">
              <div className="relative h-24 w-20 shrink-0 overflow-hidden rounded-xl">
                <Image src="/images/brand/founderpic.jpg" alt="Thomas TJ Wilform" fill sizes="80px" className="object-cover object-right" />
              </div>
              <div>
                <blockquote className="leading-relaxed">{p.note ?? NOTE_FROM_TJ}</blockquote>
                <figcaption className="mt-3 text-sm text-[var(--ff-muted)]">Thomas &ldquo;TJ&rdquo; Wilform, founder and CEO</figcaption>
              </div>
            </figure>
          </div>
        </div>
      </section>

      {/* 10. Next step */}
      <section id="talk" className="scroll-mt-24 py-20 sm:py-24" aria-labelledby="talk-title">
        <div className="mx-auto grid max-w-6xl gap-14 px-5 sm:px-6 lg:grid-cols-[1fr_1.1fr] lg:px-8">
          <div>
            <SectionHead id="talk-title" kicker="Next step" title="Let's talk about it" intro={CATEGORY_LINE} />
            <div className="mt-8 flex flex-col gap-3 sm:flex-row">
              <a href={mail} className={PRIMARY}>
                <Mail className="h-5 w-5" aria-hidden />
                Reply to TJ
              </a>
              <a href={`/api/proposals/${p.key}/summary`} className={SECONDARY}>
                <FileDown className="h-5 w-5" aria-hidden />
                One-page summary (PDF)
              </a>
            </div>
            <div className={cn("mt-10 border border-white/15 bg-white/[0.03] p-5", card)}>
              <p className="text-sm font-semibold text-white">Sharing this with your team? Paste this:</p>
              <p className="mt-3 text-sm leading-relaxed text-white/80">{paste}</p>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(paste);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2500);
                  } catch {
                    setCopied(false);
                  }
                }}
                className={cn("mt-4 inline-flex min-h-11 items-center gap-2 rounded-lg border border-white/25 px-4 text-sm font-semibold text-white hover:border-white/60", FOCUS)}
              >
                {copied ? <Check className="h-4 w-4" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                {copied ? "Copied" : "Copy the summary"}
              </button>
              <span className="sr-only" aria-live="polite">
                {copied ? "Copied" : ""}
              </span>
            </div>
          </div>
          <TalkForm proposal={p} tier={tier} picked={picked} addOns={addOns} onTier={setTier} tiers={tiers} />
        </div>
        <p className="mx-auto mt-16 max-w-6xl px-5 text-sm text-white/50 sm:px-6 lg:px-8">{notEndorsed(p.company)}</p>
      </section>
    </div>
  );
}
