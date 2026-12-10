"use client";

// Guess first, on a sticky note: pick a guess and it's written on the note;
// when the answer comes, it's stamped beside it, right or not, with the why.
// Same behavior as the shared PredictCard (never graded, a sound when the
// answer lands, a "you found out first" note), drawn as an object on the desk.

import { useContext, useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { ScenePresentContext, type PredictOption } from "../shared";
import { cue } from "../feedback";
import type { ScenePalette } from "../theme";
import { FONT, INK, PAPER, SHADOW, Stamp, withAlpha } from "../flat-kit";
import { COPY } from "./copy";

/** A sticky note's paper: a fixed object color, like a printed page. */
const NOTE = { face: "#FBF0B4", glue: "#F2E39A", edge: "#B8A85E" } as const;

export function GuessNote({
  palette,
  question,
  options,
  picked,
  onPick,
  answer = null,
  explain,
  missed = false,
  next,
}: {
  palette: ScenePalette;
  question: string;
  options: PredictOption[];
  picked: string | null;
  onPick: (id: string) => void;
  /** The right option's id, once the learner has seen the result. */
  answer?: string | null;
  explain?: string;
  /** The learner saw the result before guessing. */
  missed?: boolean;
  /** What to do to find out, after the guess. */
  next?: string;
}) {
  const present = useContext(ScenePresentContext);
  const label = (id: string | null) => options.find((o) => o.id === id)?.label ?? "";
  const [changing, setChanging] = useState(false);
  const shown = useRef(answer !== null);
  useEffect(() => {
    if (answer === null || shown.current || !picked) return;
    shown.current = true;
    cue(picked === answer ? "right" : "wrong");
  }, [answer, picked]);
  const choosing = (!picked || changing) && answer === null && !missed;
  const headId = `ff-guess-${question.length}`;
  const right = !!picked && picked === answer;
  const big = present ? "text-xl" : "text-[15px]";

  return (
    <div
      className="relative mx-auto max-w-md"
      style={{
        background: NOTE.face,
        color: PAPER.ink,
        borderRadius: 2,
        boxShadow: SHADOW.rest,
        transform: "rotate(-0.8deg)",
        fontFamily: FONT.text,
      }}
    >
      {/* The sticky strip along the top */}
      <div aria-hidden className="h-3" style={{ background: NOTE.glue, borderBottom: `1px solid ${withAlpha(NOTE.edge, 0.35)}` }} />
      <div className="px-4 pb-4 pt-2.5">
        <p className="text-[13px] font-bold uppercase tracking-wider" style={{ fontFamily: FONT.display, color: PAPER.faint }}>
          {missed && !picked ? COPY.guess.found : picked && !changing ? COPY.guess.yours : COPY.guess.first}
        </p>
        <p id={headId} className={`mt-1 font-semibold leading-snug ${big}`}>
          {question}
        </p>

        {choosing ? (
          <div role="radiogroup" aria-labelledby={headId} className="mt-2.5 flex flex-col gap-1.5">
            {options.map((o) => {
              const on = picked === o.id;
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => {
                    setChanging(false);
                    onPick(o.id);
                  }}
                  className="flex min-h-11 w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-[15px] font-medium transition duration-150 hover:bg-black/[0.06] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1"
                  style={{ outlineColor: PAPER.ink, background: on ? withAlpha(palette.signal, 0.35) : undefined }}
                >
                  {/* A box to tick, drawn in pen */}
                  <span aria-hidden className="flex h-5 w-5 shrink-0 items-center justify-center rounded-[3px] border-2" style={{ borderColor: PAPER.ink }}>
                    {on && <Check className="h-3.5 w-3.5" strokeWidth={3.5} />}
                  </span>
                  {o.label}
                </button>
              );
            })}
          </div>
        ) : missed && !picked ? (
          <div className="mt-2 space-y-1 text-[14px] leading-relaxed">
            <p className="font-semibold">{COPY.guess.sawFirst(label(answer))}</p>
            {explain && <p style={{ color: PAPER.faint }}>{explain}</p>}
          </div>
        ) : (
          <>
            {/* The guess, written on the note */}
            <p className="mt-2 text-[20px] font-semibold italic leading-snug" style={{ borderBottom: `1px solid ${withAlpha(NOTE.edge, 0.6)}` }}>
              {label(picked)}
            </p>
            {answer === null ? (
              <p className="mt-2 text-[14px] leading-snug" style={{ color: PAPER.faint }}>
                {next ?? COPY.guess.then}{" "}
                <button
                  type="button"
                  onClick={() => setChanging(true)}
                  className="font-semibold underline underline-offset-2 focus-visible:outline focus-visible:outline-2 [@media(pointer:coarse)]:py-2"
                  style={{ color: PAPER.ink, outlineColor: PAPER.ink }}
                >
                  {COPY.guess.change}
                </button>
              </p>
            ) : (
              <div className="mt-2.5 space-y-1.5 text-[14px] leading-relaxed">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
                  <Stamp
                    text={right ? COPY.guess.right : COPY.guess.wrong}
                    tone={right ? "ok" : "danger"}
                    size="sm"
                    icon={right ? <Check className="h-3.5 w-3.5" strokeWidth={3} /> : <X className="h-3.5 w-3.5" strokeWidth={3} />}
                  />
                  <p className="font-semibold" style={{ color: right ? INK.ok : PAPER.ink }}>
                    {right ? COPY.guess.rightLine(label(answer)) : COPY.guess.wrongLine(label(picked), label(answer))}
                  </p>
                </div>
                {explain && <p style={{ color: PAPER.faint }}>{explain}</p>}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
