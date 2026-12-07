"use client";

import { Bot, Check, MessageSquare, X } from "lucide-react";
import { percent, type Statement } from "./model";
import type { SceneProps } from "../theme";
import type { ChallengePhase } from "../challenge";
import type { NextWordViewProps } from "./index";
import { COPY } from "./copy";

export const EXAMPLE_NOTE = COPY.bars.example;

/** The question and the answer so far. */
export function SentenceCard({
  prompt,
  words,
  finished,
  palette,
  compact = false,
}: NextWordViewProps & { compact?: boolean }) {
  return (
    <div className={compact ? "space-y-2" : "space-y-3"}>
      <div>
        <p className="flex items-center gap-1.5 text-[13px] font-semibold" style={{ color: palette.muted }}>
          <MessageSquare className="h-3.5 w-3.5" aria-hidden />
          {COPY.sentence.youAsked}
        </p>
        <p className={compact ? "text-sm" : "text-base"} style={{ color: palette.text }}>
          {prompt.ask}
        </p>
      </div>
      <div>
        <p className="flex items-center gap-1.5 text-[13px] font-semibold" style={{ color: palette.muted }}>
          <Bot className="h-3.5 w-3.5" aria-hidden />
          {COPY.sentence.soFar}
        </p>
        <p
          className={`flex flex-wrap items-baseline gap-x-1.5 gap-y-1 font-semibold ${compact ? "text-base" : "text-xl"}`}
          aria-live="polite"
        >
          {/* Who chose each word: color, and an underline for the chatbot's, so color isn't the only sign. */}
          {words.map((w, i) => (
            <span
              key={i}
              className={w.by === "auto" ? "underline decoration-dotted decoration-2 underline-offset-4" : undefined}
              style={{ color: w.by === "auto" ? palette.signal : palette.text }}
            >
              {w.word}
            </span>
          ))}
          {!finished && (
            <span
              className="inline-block h-[1em] w-2 translate-y-[0.15em] rounded-sm"
              style={{ background: palette.muted, opacity: 0.6 }}
              aria-hidden
            />
          )}
        </p>
        {words.some((w) => w.by === "auto") && (
          <p className="mt-1 text-[13px]" style={{ color: palette.muted }}>
            {COPY.sentence.legendBefore}
            <span className="underline decoration-dotted decoration-2 underline-offset-4" style={{ color: palette.signal }}>
              {COPY.sentence.legendColor}
            </span>
            {COPY.sentence.legendAfter}
          </p>
        )}
      </div>
    </div>
  );
}

/** One row per candidate. The percentages add up to 100, and they are the odds "Let it choose" uses. */
export function Bars({ options, shaped, finished, palette, onPick }: NextWordViewProps) {
  if (finished) {
    return (
      <p className="text-sm" style={{ color: palette.muted }}>
        {COPY.bars.finished}
      </p>
    );
  }
  const top = Math.max(...shaped.named);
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
                className="grid w-full grid-cols-[7.5rem_minmax(0,1fr)_3rem] items-center gap-2 rounded-lg border px-2.5 py-1.5 text-left text-sm transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 [@media(pointer:coarse)]:min-h-11"
                style={{ borderColor: palette.line, color: palette.text, outlineColor: palette.signal }}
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
      </ul>
      <p className="mt-2 text-[13px]" style={{ color: palette.muted }}>
        {EXAMPLE_NOTE} {COPY.bars.exampleMore}
      </p>
    </div>
  );
}

export function NextWordFlat(props: NextWordViewProps) {
  return (
    // Room at the bottom for the bar of buttons the frame lays over the stage.
    <div className="grid gap-5 p-4 pb-40" style={{ background: props.palette.bg }}>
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
  lookAgain,
  palette,
  onToggle,
  clock = true,
}: {
  statements: Statement[];
  marks: Record<string, boolean>;
  phase: ChallengePhase;
  /** The challenge clock sits top-right on the stage while a round runs ("Prove it" has none). */
  clock?: boolean;
  /** The answer the hint points at, while the mark on it is still off. */
  lookAgain: string | null;
  palette: SceneProps["palette"];
  onToggle: (id: string) => void;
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
    // Room at the bottom for the bar of buttons the frame lays over the stage.
    <div className="grid gap-4 p-4 pb-24" style={{ background: palette.bg }}>
      {/* While a round runs, the clock sits top-right on the stage: this row keeps the cards below it. */}
      <p
        className={`flex gap-1.5 text-[13px] font-semibold ${phase === "running" && clock ? "min-h-[4.5rem] items-start pr-40" : "items-center"}`}
        style={{ color: palette.muted }}
      >
        <Bot className="h-3.5 w-3.5" aria-hidden />
        {COPY.challenge.boardHeading}
      </p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {statements.map((s) => {
          const marked = !!marks[s.id];
          const glow = !reveal && lookAgain === s.id;
          const edge = reveal
            ? s.wrong
              ? palette.danger
              : palette.ok
            : glow
              ? palette.signal
              : marked
                ? palette.danger
                : palette.line;
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => onToggle(s.id)}
                disabled={reveal}
                aria-pressed={marked}
                className="flex h-full w-full flex-col gap-1.5 rounded-xl border px-3 py-2.5 text-left text-[15px] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-default"
                style={{
                  borderColor: edge,
                  outlineColor: palette.signal,
                  background: marked && !reveal ? palette.raised : "transparent",
                  color: palette.text,
                  boxShadow: glow ? `0 0 0 2px ${palette.signal}, 0 0 18px ${palette.signal}` : undefined,
                }}
              >
                <span className="text-[13px] leading-snug" style={{ color: palette.muted }}>
                  <span className="font-semibold">{COPY.challenge.asked}</span> {s.ask}
                  {s.note && (
                    <span className="mt-0.5 block text-[13px] font-semibold" style={{ color: palette.signal }}>
                      {s.note}
                    </span>
                  )}
                </span>
                <span>
                  <span className="text-[13px] font-semibold" style={{ color: palette.muted }}>
                    {COPY.challenge.said}
                  </span>{" "}
                  {s.text}
                </span>
                {!reveal && (
                  <span className="inline-flex items-center gap-1 text-[13px] font-semibold" style={{ color: marked ? palette.danger : palette.muted }}>
                    {marked ? <X className="h-3.5 w-3.5" aria-hidden /> : null}
                    {marked ? COPY.challenge.marked : COPY.challenge.tapIfWrong}
                  </span>
                )}
                {glow && (
                  <span className="text-[13px] font-semibold" style={{ color: palette.signal }}>
                    {COPY.challenge.lookAgain}
                  </span>
                )}
                {reveal && (
                  <span className="text-[13px]" style={{ color: palette.muted }}>
                    <span className="mr-1 inline-flex items-center gap-1 font-semibold" style={{ color: s.wrong ? palette.danger : palette.ok }}>
                      {s.wrong ? <X className="h-3.5 w-3.5" aria-hidden /> : <Check className="h-3.5 w-3.5" aria-hidden />}
                      {s.wrong ? COPY.challenge.wrong : COPY.challenge.right}
                    </span>
                    {s.why}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
