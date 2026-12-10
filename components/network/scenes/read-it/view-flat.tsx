"use client";

// The document, a sheet of paper on a desk under a lamp. Every line is a
// button: tap it to open it, then make the call in the bar along the bottom
// of the stage. A called line gets a pen mark in the margin (a check, or a
// circled problem) with a word beside it, never color alone; a mistake that's
// been fixed is struck through with what it should say written below, and
// stamped. The AI letters setting lays its drafts side by side (stacked on a
// phone), each with its own "I'd sign this one".

import { useEffect, useRef } from "react";
import { PenLine } from "lucide-react";
import type { ScenePalette } from "../theme";
import { Desk, FONT, INK, PAPER, Paper, Stamp, withAlpha } from "../flat-kit";
import { allLines, isCalled, reasonLabel, type DocLine, type DocSection, type ReadSetting } from "./model";
import { COPY } from "./copy";

export interface ReadViewProps {
  setting: ReadSetting;
  palette: ScenePalette;
  openId: string | null;
  /** The reason each line was finally called with (only once called right). */
  called: Record<string, string>;
  /** Lines that got a wrong call first. */
  missed: Record<string, boolean>;
  /** The draft chosen to sign, if any. */
  picked: string | null;
  /** A line "Show me" pointed at. */
  hinted: string | null;
  onOpen: (id: string) => void;
  /** Choose a draft to sign (settings with drafts). Omit to hide the sign buttons. */
  onPick?: (sectionId: string) => void;
  /** Leave room at the bottom for the action bar, so it never covers the last line. */
  room?: boolean;
}

/** How far below the top of the window section labels stick (clears a page's own sticky menu). */
const STICKY_TOP = "var(--lab-sticky-top, 3rem)";
/** A document this long shows a second page behind it. */
const LONG = 8;

export function ReadFlat(props: ReadViewProps) {
  const { setting, palette, room } = props;
  const drafts = setting.sections.length > 1 && setting.sections.every((s) => !!s.pick);
  return (
    <Desk palette={palette} style={room ? { paddingBottom: "9rem" } : undefined}>
      {drafts ? <Drafts {...props} /> : <Sheet {...props} />}
    </Desk>
  );
}

/* One document on one sheet ----------------------------------------------- */

function Sheet(props: ReadViewProps) {
  const { setting } = props;
  const many = setting.sections.length > 1;
  return (
    <Paper
      className="mx-auto max-w-2xl"
      label={setting.docTitle}
      edge={allLines(setting).length > LONG}
      letterhead={<Letterhead title={setting.docTitle} subtitle={setting.docSubtitle} />}
    >
      <div className="pb-5 sm:pb-7">
        {setting.sections.map((sec, i) => (
          <section key={sec.id} aria-label={sec.heading} className={i > 0 ? "mt-3" : undefined}>
            {/* Sticks while you read its lines, so a long document always says where you are. */}
            <h3
              className="sticky z-10 flex items-baseline justify-between gap-3 px-4 py-2 text-[13px] font-bold uppercase tracking-wide sm:px-8"
              style={{
                top: STICKY_TOP,
                color: PAPER.faint,
                background: PAPER.sheet,
                borderTop: i > 0 ? `1px solid ${PAPER.rule}` : undefined,
                boxShadow: `0 1px 0 ${PAPER.rule}`,
              }}
            >
              <span>{sec.heading}</span>
              {many && (
                <span className="shrink-0 text-[12px] font-semibold normal-case tracking-normal" style={{ fontVariantNumeric: "tabular-nums" }}>
                  {COPY.part(i + 1, setting.sections.length)}
                </span>
              )}
            </h3>
            <Lines {...props} section={sec} />
          </section>
        ))}
      </div>
    </Paper>
  );
}

function Letterhead({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <>
      <div aria-hidden className="-mx-4 -mt-4 mb-4 h-1.5 sm:-mx-8 sm:-mt-6" style={{ background: PAPER.ink, borderRadius: "3px 3px 0 0" }} />
      <p className="text-2xl font-bold uppercase leading-none tracking-wide sm:text-[28px]" style={{ fontFamily: FONT.display }}>
        {title}
      </p>
      <p className="mt-1.5 text-[13px] leading-snug" style={{ color: PAPER.faint }}>
        {subtitle}
      </p>
    </>
  );
}

/* Drafts side by side ----------------------------------------------------- */

function Drafts(props: ReadViewProps) {
  const { setting, picked, onPick } = props;
  return (
    <div role="group" aria-label={setting.docTitle} className="mx-auto max-w-6xl">
      {/* The fact to check every draft against, on a slip of paper. */}
      <Paper as="div" className="mx-auto mb-6 max-w-xl" style={{ transform: "rotate(-0.6deg)" }}>
        <div className="px-4 py-3 sm:px-6">
          <p className="text-lg font-bold uppercase leading-tight tracking-wide" style={{ fontFamily: FONT.display }}>
            {setting.docTitle}
          </p>
          <p className="mt-1 text-[14px] leading-snug" style={{ color: PAPER.ink }}>
            {setting.docSubtitle}
          </p>
        </div>
      </Paper>
      <div className="grid items-start gap-6 @3xl:grid-cols-3 @3xl:gap-4">
        {setting.sections.map((sec) => {
          const chosen = picked === sec.id;
          return (
            <Paper
              key={sec.id}
              label={sec.heading}
              style={chosen ? { boxShadow: `0 0 0 3px ${INK.ok}, 0 18px 40px rgba(0,0,0,0.32)` } : undefined}
              letterhead={
                <h3 className="text-xl font-bold uppercase leading-none tracking-wide" style={{ fontFamily: FONT.display }}>
                  {sec.heading}
                </h3>
              }
            >
              <Lines {...props} section={sec} />
              {/* The signature line: sign here, or signed. */}
              <div className="mx-4 mb-4 mt-2 border-t pt-3 sm:mx-6" style={{ borderColor: PAPER.ink }}>
                {chosen ? (
                  <p className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[15px] font-semibold italic" style={{ color: INK.ok }}>
                      <PenLine className="h-4 w-4" aria-hidden />
                      {COPY.signed}
                    </span>
                    <Stamp text={COPY.signedStamp} tone="ok" size="sm" />
                  </p>
                ) : !picked && onPick ? (
                  <button
                    type="button"
                    onClick={() => onPick(sec.id)}
                    aria-label={COPY.actions.sign(sec.heading)}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-md border-2 px-3 py-2 text-[15px] font-semibold transition-colors hover:bg-black/[0.05] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{ borderColor: PAPER.ink, color: PAPER.ink, outlineColor: PAPER.ink }}
                  >
                    <PenLine className="h-4 w-4" aria-hidden />
                    {COPY.actions.signThis}
                  </button>
                ) : (
                  <p className="text-[13px] italic" style={{ color: PAPER.faint }}>
                    {COPY.signature}
                  </p>
                )}
              </div>
            </Paper>
          );
        })}
      </div>
    </div>
  );
}

/* Lines ------------------------------------------------------------------- */

function Lines({ setting, palette, openId, called, missed, hinted, onOpen, section }: ReadViewProps & { section: DocSection }) {
  return (
    <ul className="mt-1 space-y-0.5 px-1 sm:px-3">
      {section.lines.map((line) => (
        <li key={line.id}>
          <LineButton
            line={line}
            reason={reasonLabel(setting, line.answer)}
            open={openId === line.id}
            done={isCalled(line, called)}
            missed={!!missed[line.id] || (!!line.same && !!missed[line.same])}
            hinted={hinted === line.id}
            palette={palette}
            onOpen={onOpen}
          />
        </li>
      ))}
    </ul>
  );
}

function LineButton({
  line,
  reason,
  open,
  done,
  missed,
  hinted,
  palette,
  onOpen,
}: {
  line: DocLine;
  /** The right call, in words: written in the margin once it's called. */
  reason: string;
  open: boolean;
  done: boolean;
  missed: boolean;
  hinted: boolean;
  palette: ScenePalette;
  onOpen: (id: string) => void;
}) {
  const problem = line.answer !== "right";
  const status = done ? (problem ? COPY.status.found : COPY.status.right) : null;
  const fixed = done && !!line.fix;
  const pen = problem ? INK.danger : INK.ok;
  // Keep the open line above the sticky bar of reasons (tall on a phone) and below the sticky section label.
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open || !ref.current) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    ref.current.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  }, [open]);
  const lit = open || hinted;
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => onOpen(line.id)}
      aria-pressed={open}
      aria-label={`${line.text}${line.detail ? `. ${line.detail}` : ""}${status ? `. ${status}` : ""}${missed ? `. ${COPY.status.missed}` : ""}`}
      className="relative grid w-full grid-cols-[2rem_1fr] items-start gap-x-1 rounded-[3px] border-2 py-2 pr-3 text-left transition-colors duration-150 hover:bg-black/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 sm:grid-cols-[2.75rem_1fr] sm:pr-4 [@media(pointer:coarse)]:min-h-11"
      style={{
        borderColor: lit ? palette.signal : "transparent",
        borderStyle: hinted && !open ? "dashed" : "solid",
        background: open ? withAlpha(palette.signal, 0.2) : undefined,
        boxShadow: open ? `inset 4px 0 0 ${palette.signal}` : undefined,
        scrollMarginTop: 120,
        scrollMarginBottom: 300,
        outlineColor: PAPER.ink,
      }}
    >
      {/* The margin: where the pen marks go. */}
      <span className="flex justify-center pt-0.5" aria-hidden>
        {done ? problem ? <CircleMark color={pen} /> : <CheckMark color={pen} /> : null}
      </span>
      <span className="min-w-0">
        <span
          className="block text-[15px] font-medium leading-snug"
          style={
            fixed
              ? { textDecoration: "line-through", textDecorationColor: INK.danger, textDecorationThickness: 2, color: PAPER.faint }
              : undefined
          }
        >
          {line.text}
        </span>
        {fixed && (
          <span className="mt-1 flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
            <span className="min-w-0 flex-1 text-[15px] font-semibold italic leading-snug" style={{ color: INK.ok }}>
              {line.fix}
            </span>
            <Stamp text={COPY.status.fixed} tone="ok" size="sm" tilt={-6} />
          </span>
        )}
        {line.detail && (
          <span className="mt-0.5 block text-[13px] leading-snug" style={{ color: PAPER.faint }}>
            {line.detail}
          </span>
        )}
        {(status || missed) && (
          <span className="mt-1 flex flex-wrap gap-x-3 text-[13px] italic leading-snug" aria-hidden>
            {status && (
              <span className="font-semibold" style={{ color: pen }}>
                {problem ? `${status}: ${reason}` : status}
              </span>
            )}
            {missed && <span style={{ color: PAPER.faint }}>{COPY.status.missed.toLowerCase()}</span>}
          </span>
        )}
      </span>
    </button>
  );
}

/* Pen marks, drawn a little loose, as a hand would. */

function CheckMark({ color }: { color: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M3.5 12.8c1.7 1.3 3.1 2.9 4.5 5.1C11 12.2 14.6 7.4 20.8 3.6" />
    </svg>
  );
}

function CircleMark({ color }: { color: string }) {
  return (
    <svg width="26" height="26" viewBox="0 0 26 26" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round">
      <path d="M14.5 3.4c5.3.2 8.6 4 8.3 9.2-.3 5.3-4.6 9.3-10 9.1-5.1-.2-9-4.2-8.8-9.2.2-4.8 4-8.7 9.6-8.6 1.6 0 3 .4 4.2 1" />
      <path d="M13 8.2v6.4" strokeWidth="2.4" />
      <circle cx="13" cy="18" r="0.9" fill={color} stroke="none" />
    </svg>
  );
}
