"use client";

import { Bot, Check, MessageSquare, X } from "lucide-react";
import { SceneButton } from "../shared";
import { percent, type Statement } from "./model";
import type { SceneProps } from "../theme";
import type { NextWordViewProps } from "./index";
import { COPY } from "./copy";

export const EXAMPLE_NOTE = COPY.bars.example;

/** The question and the answer so far. */
export function SentenceCard({
  prompt,
  words,
  finished,
  palette,
  onTrim,
  compact = false,
}: NextWordViewProps & { compact?: boolean }) {
  return (
    <div className={compact ? "space-y-2" : "space-y-3"}>
      <div>
        <p className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: palette.muted }}>
          <MessageSquare className="h-3.5 w-3.5" aria-hidden />
          {COPY.sentence.youAsked}
        </p>
        <p className={compact ? "text-sm" : "text-base"} style={{ color: palette.text }}>
          {prompt.ask}
        </p>
      </div>
      <div>
        <p className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: palette.muted }}>
          <Bot className="h-3.5 w-3.5" aria-hidden />
          {COPY.sentence.soFar}
        </p>
        <p
          className={`flex flex-wrap items-baseline gap-x-1.5 gap-y-1 font-semibold ${compact ? "text-base" : "text-xl"}`}
          aria-live="polite"
        >
          {words.map((w, i) =>
            onTrim ? (
              <button
                key={i}
                type="button"
                onClick={() => onTrim(i)}
                aria-label={COPY.sentence.trim(w.word)}
                title={COPY.sentence.trim(w.word)}
                className="rounded px-0.5 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{ color: w.by === "auto" ? palette.signal : palette.text }}
              >
                {w.word}
              </button>
            ) : (
              <span key={i} style={{ color: w.by === "auto" ? palette.signal : palette.text }}>
                {w.word}
              </span>
            )
          )}
          {!finished && (
            <span
              className="inline-block h-[1em] w-2 translate-y-[0.15em] rounded-sm"
              style={{ background: palette.muted, opacity: 0.6 }}
              aria-hidden
            />
          )}
        </p>
        {words.some((w) => w.by === "auto") && (
          <p className="mt-1 text-[11px]" style={{ color: palette.muted }}>
            {COPY.sentence.legendBefore}
            <span style={{ color: palette.signal }}>{COPY.sentence.legendColor}</span>
            {COPY.sentence.legendAfter}
          </p>
        )}
      </div>
    </div>
  );
}

/** One row per candidate, plus the long tail of everything else. */
export function Bars({ options, shaped, finished, palette, onPick }: NextWordViewProps) {
  if (finished) {
    return (
      <p className="text-sm" style={{ color: palette.muted }}>
        {COPY.bars.finished}
      </p>
    );
  }
  const top = Math.max(...shaped.named, shaped.other);
  return (
    <div>
      <p className="mb-2 text-sm font-semibold" style={{ color: palette.muted }}>
        {COPY.bars.heading}
      </p>
      <ul className="space-y-1.5">
        {options.map((o, i) => {
          const p = shaped.named[i];
          return (
            <li key={o.word + i}>
              <button
                type="button"
                onClick={() => onPick(i)}
                aria-label={COPY.bars.pick(o.word, percent(p))}
                className="grid w-full grid-cols-[7.5rem_minmax(0,1fr)_3rem] items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-sm transition-opacity hover:opacity-90"
                style={{ borderColor: palette.line, color: palette.text }}
              >
                <span className="truncate font-semibold">{o.word}</span>
                <span className="h-3 overflow-hidden rounded-full" style={{ background: palette.raised }}>
                  <span
                    className="block h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
                    style={{ width: `${(p / (top || 1)) * 100}%`, background: palette.signal }}
                  />
                </span>
                <span className="text-right tabular-nums" style={{ color: palette.muted }}>
                  {percent(p)}
                </span>
              </button>
            </li>
          );
        })}
        {shaped.other > 0.0005 && (
          <li
            className="grid grid-cols-[7.5rem_minmax(0,1fr)_3rem] items-center gap-2 px-2.5 py-1 text-sm"
            style={{ color: palette.muted }}
          >
            <span>{COPY.bars.other}</span>
            <span className="h-3 overflow-hidden rounded-full" style={{ background: palette.raised }}>
              <span
                className="block h-full rounded-full transition-[width] duration-300 motion-reduce:transition-none"
                style={{ width: `${(shaped.other / (top || 1)) * 100}%`, background: palette.line }}
              />
            </span>
            <span className="text-right tabular-nums">{percent(shaped.other)}</span>
          </li>
        )}
      </ul>
      <p className="mt-2 text-xs" style={{ color: palette.muted }}>
        {EXAMPLE_NOTE} {COPY.bars.exampleMore}
      </p>
    </div>
  );
}

export function NextWordFlat(props: NextWordViewProps) {
  return (
    <div className="grid gap-5 p-4" style={{ background: props.palette.bg }}>
      <SentenceCard {...props} />
      <Bars {...props} />
    </div>
  );
}

/* ----------------------------------------------------------------------------
 * Challenge
 * ------------------------------------------------------------------------- */

export function ChallengeBoard({
  statements,
  marks,
  phase,
  wrongChecks,
  maxWrongChecks,
  penalty,
  palette,
  onToggle,
  onSubmit,
}: {
  statements: Statement[];
  marks: Record<string, boolean>;
  phase: "ready" | "running" | "won" | "lost";
  /** Checks that came back wrong this run, and how many end it. */
  wrongChecks: number;
  maxWrongChecks: number;
  /** Seconds those wrong checks have added to the time. */
  penalty: number;
  palette: SceneProps["palette"];
  onToggle: (id: string) => void;
  onSubmit: () => void;
}) {
  if (phase === "ready") {
    return (
      <div className="flex min-h-[280px] items-center justify-center p-6 text-center text-sm" style={{ color: palette.muted }}>
        {COPY.challenge.boardReady}
      </div>
    );
  }
  const reveal = phase !== "running";
  return (
    <div className="grid gap-4 p-4" style={{ background: palette.bg }}>
      <p className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: palette.muted }}>
        <Bot className="h-3.5 w-3.5" aria-hidden />
        {COPY.challenge.boardHeading}
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {statements.map((s) => {
          const marked = !!marks[s.id];
          const edge = reveal ? (s.wrong ? palette.danger : palette.ok) : marked ? palette.danger : palette.line;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onToggle(s.id)}
                disabled={reveal}
                aria-pressed={marked}
                className="flex h-full w-full flex-col gap-1.5 rounded-xl border px-3 py-2.5 text-left text-[15px] disabled:cursor-default"
                style={{ borderColor: edge, background: marked && !reveal ? palette.raised : "transparent", color: palette.text }}
              >
                <span>{s.text}</span>
                {!reveal && (
                  <span className="inline-flex items-center gap-1 text-xs font-semibold" style={{ color: marked ? palette.danger : palette.muted }}>
                    {marked ? <X className="h-3.5 w-3.5" aria-hidden /> : null}
                    {marked ? COPY.challenge.marked : COPY.challenge.tapIfWrong}
                  </span>
                )}
                {reveal && (
                  <span className="text-xs" style={{ color: palette.muted }}>
                    <span className="mr-1 inline-flex items-center gap-1 font-semibold" style={{ color: s.wrong ? palette.danger : palette.ok }}>
                      {s.wrong ? <X className="h-3.5 w-3.5" aria-hidden /> : <Check className="h-3.5 w-3.5" aria-hidden />}
                      {s.wrong ? COPY.challenge.wrong : COPY.challenge.true}
                    </span>
                    {s.why}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
      {phase === "running" && (
        <div className="flex flex-wrap items-center gap-3">
          <SceneButton palette={palette} tone="primary" onClick={onSubmit}>
            <Check className="h-4 w-4" aria-hidden />
            {COPY.challenge.checkMarks}
          </SceneButton>
          {wrongChecks > 0 && (
            <span className="text-sm font-semibold tabular-nums" style={{ color: palette.danger }}>
              {COPY.challenge.wrongChecks(wrongChecks, maxWrongChecks, penalty)}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
