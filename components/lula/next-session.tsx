"use client";

import { useRun } from "./use-run";
import { sayThanks, type KidTutoring } from "@/lib/actions/lula-tutoring-family";
import { THANKS, whenText } from "@/lib/lula/tutoring-shared";

/** What a kid sees about tutoring: when it is, how to get there, and four ways to say thanks. */
export function NextSession({ next, last }: KidTutoring) {
  const { busy, run, note } = useRun();
  return (
    <section className="mt-8 rounded-2xl bg-[var(--panel)] p-6">
      {next && (
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div>
            <h2 className="text-2xl font-extrabold">Tutoring with {next.from}</h2>
            <p className="mt-1 text-lg">
              {whenText(next.when)}
              {next.place === "in_person" && `, at ${next.where}`}
            </p>
          </div>
          {next.place === "video" && (
            <a href={next.where} target="_blank" rel="noopener noreferrer" className="lula-btn">
              Join
            </a>
          )}
        </div>
      )}
      {last && (
        <div className={next ? "mt-5 border-t border-[var(--line)] pt-5" : ""}>
          <p className="text-lg font-bold">{last.thanks === null ? `How was it with ${last.from}?` : `You told ${last.from}: ${THANKS[last.thanks]}`}</p>
          {last.thanks === null && (
            <div className="mt-3 flex flex-wrap gap-3">
              {THANKS.map((t, i) => (
                <button key={t} type="button" className="min-h-12 rounded-xl bg-[var(--deep)] px-4 font-semibold hover:brightness-110" disabled={busy} onClick={() => run(() => sayThanks(last.id, i))}>
                  {t}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
      {note}
    </section>
  );
}
