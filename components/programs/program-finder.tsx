"use client";

/**
 * "Say it in your own words": a box where someone describes themselves and
 * gets up to three real programs back (lib/actions/program-finder.ts).
 */

import { useId, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Loader2 } from "lucide-react";
import { findPrograms, type FinderMatch } from "@/lib/actions/program-finder";

const EXAMPLES = [
  "I'm a dad working nights and want a better-paying job",
  "My daughter is 14 and loves video games",
  "I run a small church and our computers are a mess",
];

export function ProgramFinder() {
  const id = useId();
  const [text, setText] = useState("");
  const [matches, setMatches] = useState<FinderMatch[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const run = (value: string) => {
    setError(null);
    start(async () => {
      const res = await findPrograms(value);
      if (!res.ok) {
        setMatches(null);
        setError(res.error);
      } else {
        setMatches(res.matches);
      }
    });
  };

  return (
    <section aria-labelledby={`${id}-title`} className="rounded-3xl border border-[#D5DBEA] bg-white ff-light p-6 shadow-[0_14px_40px_rgba(15,30,69,0.06)] sm:p-8">
      <h2 id={`${id}-title`} className="text-2xl font-semibold tracking-tight text-[#0F1E45] sm:text-3xl">
        Say it in your own words.
      </h2>
      <p className="mt-2 max-w-2xl text-[var(--ff-muted)]">Tell us who you are and what you&apos;re after. We&apos;ll point you to what fits.</p>

      <form method="post"
        className="mt-5"
        onSubmit={(e) => {
          e.preventDefault();
          run(text);
        }}
      >
        <label htmlFor={`${id}-text`} className="sr-only">
          Describe yourself and what you&apos;re looking for
        </label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <textarea
            id={`${id}-text`}
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={400}
            rows={2}
            placeholder={EXAMPLES[0]}
            className="min-h-14 flex-1 resize-y rounded-xl border border-[#CBD2E3] bg-white ff-light px-4 py-3 text-[15px] text-[#0F1E45] placeholder:text-[var(--ff-subtle)] focus:border-[var(--ff-ring)] focus:outline-none focus:ring-2 focus:ring-[var(--ff-ring)]/25"
          />
          <button
            type="submit"
            disabled={pending || text.trim().length < 3}
            className="inline-flex min-h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[#0F1E45] ff-dark px-6 font-semibold text-[#F5F7FC] hover:bg-[#1B2D5C] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {pending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : null}
            {pending ? "Finding" : "Find my program"}
          </button>
        </div>
        <p className="mt-2 text-xs text-[var(--ff-subtle)]">
          What you type goes to our AI to find a match and isn&apos;t saved.
        </p>
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => {
              setText(ex);
              run(ex);
            }}
            className="rounded-full border border-[#D5DBEA] px-3 py-1.5 text-left text-xs font-medium text-[#33405F] hover:border-[#0F1E45]/40 hover:text-[#0F1E45]"
          >
            {ex}
          </button>
        ))}
      </div>

      <div aria-live="polite" className="mt-6 empty:mt-0">
        {error && <p className="text-sm font-medium text-[#B42318]">{error}</p>}
        {matches && matches.length > 0 && (
          <ul className="grid gap-3 md:grid-cols-3">
            {matches.map((m) => (
              <li key={m.id}>
                <Link
                  href={m.href}
                  className="group flex h-full flex-col rounded-2xl border border-[#D5DBEA] bg-[#F5F7FC] ff-light p-5 transition-colors hover:border-[#F2A93B]/70 hover:bg-white"
                >
                  <span className="font-semibold text-[#0F1E45]">{m.name}</span>
                  <span className="mt-0.5 text-xs font-semibold text-[#8A5300]">{m.who}</span>
                  <span className="mt-2 text-sm leading-relaxed text-[#33405F]">{m.why}</span>
                  <span className="mt-auto inline-flex items-center gap-1.5 pt-3 text-sm font-semibold text-[#0F1E45]">
                    Take a look <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {matches && matches.length === 0 && (
          <p className="text-[15px] text-[#33405F]">
            Nothing on our list fits that yet. Have a look at everything below, or{" "}
            <Link href="/contact" className="font-semibold text-[#0F1E45] underline decoration-[#F2A93B] decoration-2 underline-offset-4">
              ask us
            </Link>
            .
          </p>
        )}
      </div>
    </section>
  );
}
