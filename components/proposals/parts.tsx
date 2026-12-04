"use client";

// Pieces both private pages use: the printer proposals (/proposals/<key>) and
// the personal sponsorship packets (/packet/<key>).

import { useEffect, useState, type RefObject } from "react";
import Image from "next/image";
import { Check, ChevronDown, Copy, Mail } from "lucide-react";
import { proposalOpened } from "@/lib/actions/proposals";
import { NOTE_FROM_TJ, WHO_WE_ARE } from "@/lib/proposals/shared";
import { cn } from "@/lib/utils";

export const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FFC85C]";
export const PRIMARY = `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#F2A93B] to-[#FFC85C] px-6 font-semibold text-[#0F1E45] ${FOCUS}`;
export const SECONDARY = `inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/25 px-6 font-semibold text-white hover:border-white/60 ${FOCUS}`;

export function SectionHead({ id, kicker, title, intro }: { id: string; kicker?: string; title: string; intro?: string }) {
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

/** True once the element has scrolled out of view: when the slim bar should show. */
export function usePastElement(ref: RefObject<HTMLElement | null>): boolean {
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setPast(!e.isIntersecting), { threshold: 0 });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return past;
}

/**
 * Counts a real open: the page visible for 8 seconds and a sign of a person
 * (a scroll, a tap, a key). The first one emails the inbox. Off in preview.
 */
export function useRealOpen(key: string, preview: boolean) {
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
        void proposalOpened(key);
        window.clearInterval(timer);
      }
    }, 1000);
    return () => {
      window.clearInterval(timer);
      events.forEach((e) => window.removeEventListener(e, mark));
    };
  }, [key, preview]);
}

export function SlimBar({ show, label, mail }: { show: boolean; label: React.ReactNode; mail: string }) {
  return (
    <div
      className={cn(
        "fixed inset-x-0 top-0 z-40 border-b border-white/10 bg-[#0A1533]/95 ff-dark backdrop-blur transition-transform duration-300 motion-reduce:transition-none",
        show ? "translate-y-0" : "-translate-y-full"
      )}
      aria-hidden={!show}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 py-2.5 sm:px-6 lg:px-8">
        <p className="hidden truncate text-sm text-white/75 sm:block">{label}</p>
        <a href={mail} tabIndex={show ? 0 : -1} className={cn(PRIMARY, "min-h-10 px-4 text-sm")}>
          <Mail className="h-4 w-4" aria-hidden />
          Reply to TJ
        </a>
      </div>
    </div>
  );
}

export function StraightAnswers({ status, answers }: { status: string; answers: { q: string; a: string }[] }) {
  return (
    <div>
      <h2 id="answers" className="text-3xl font-semibold tracking-tight sm:text-4xl">
        Straight answers
      </h2>
      <p className="mt-4 rounded-xl border-l-4 border-[#F2A93B] bg-white ff-light px-5 py-4 font-semibold">{status}</p>
      <div className="mt-6 divide-y divide-[#0F1E45]/12 border-y border-[#0F1E45]/12">
        {answers.map((qa) => (
          <details key={qa.q} className="group py-1">
            <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 py-3 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F1E45] [&::-webkit-details-marker]:hidden">
              {qa.q}
              <ChevronDown className="h-5 w-5 shrink-0 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
            </summary>
            <p className="pb-4 leading-relaxed text-[var(--ff-muted)]">{qa.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

export function WhoIsAsking({ note }: { note?: string }) {
  return (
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
          <blockquote className="leading-relaxed">{note ?? NOTE_FROM_TJ}</blockquote>
          <figcaption className="mt-3 text-sm text-[var(--ff-muted)]">Thomas &ldquo;TJ&rdquo; Wilform, founder and CEO</figcaption>
        </div>
      </figure>
    </div>
  );
}

export function PasteBlock({ text, rounded = "rounded-2xl" }: { text: string; rounded?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className={cn("border border-white/15 bg-white/[0.03] p-5", rounded)}>
      <p className="text-sm font-semibold text-white">Sharing this with someone? Paste this:</p>
      <p className="mt-3 text-sm leading-relaxed text-white/80">{text}</p>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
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
  );
}
