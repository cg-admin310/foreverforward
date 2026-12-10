"use client";

// The offers, as the real things laid side by side on a desk under a lamp: a
// dealer's quote sheet, an aid letter, a Loan Estimate, a card in an app, a
// handwritten note. Each leads big with what the seller wants you to see; its
// small print looks like small print until you tap a line. Tap a line, then
// say whether it's the catch in the bar along the bottom of the stage. A found
// catch gets a circled pen mark and the word "Catch", never color alone.
//
// Once the catch is found, the three ways to work the number out are written
// on the paper as A, B and C; the bar's buttons stay short. The real number
// lands as a stamp on the paper, counting up. Under the offers, a worksheet
// sets the real numbers side by side; on a phone the offers stack, and a
// sticky strip along the top keeps every number in view.

import { useEffect, useRef } from "react";
import { Equal, Star } from "lucide-react";
import type { ScenePalette } from "../theme";
import {
  CountUp,
  Desk,
  EASE_OUT,
  FONT,
  INK,
  PAPER,
  Paper,
  PhoneFrame,
  RADIUS,
  SHADOW,
  Stamp,
  TABULAR,
  useReducedMotion,
  withAlpha,
} from "../flat-kit";
import {
  bestMarks,
  catchLines,
  catchStep,
  pickStep,
  workLetter,
  workOptions,
  workStep,
  type DocKind,
  type FineLine,
  type Offer,
  type SbsSetting,
} from "./model";
import { COPY } from "./copy";

export interface SbsViewProps {
  setting: SbsSetting;
  palette: ScenePalette;
  /** The offer being looked at. */
  focus: string | null;
  /** The selected small-print line, as "offer:line". */
  sel: string | null;
  /** Catch lines found, by "offer:line". */
  found: Record<string, boolean>;
  /** Steps done ("catch:a", "work:a", "pick:x"). */
  done: Record<string, boolean>;
  /** Steps that got a wrong try first. */
  missed: Record<string, boolean>;
  /** An offer "Show me" pointed at. */
  hinted: string | null;
  /** The pick being asked now, if the picks have started. */
  pickId: string | null;
  onFocus: (offer: string) => void;
  onLine: (offer: string, line: string) => void;
  /** Leave room at the bottom for the action bar, so it never covers the last paper. */
  room?: boolean;
}

/** How far below the top of the window sticky things sit (clears a page's own sticky menu). */
const STICKY_TOP = "var(--lab-sticky-top, 3rem)";
/** Keep what you're deciding about clear of the sticky strip above and the action bar below. */
const MARGIN_TOP = `calc(${STICKY_TOP} + 7.5rem)`;
const MARGIN_BOTTOM = 300;
const coarse = "[@media(pointer:coarse)]:min-h-11";
const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

type Mark = { text: string; tied: boolean } | null;

export function SbsFlat(props: SbsViewProps) {
  const { setting, palette, focus, done, pickId, room, onFocus, onLine } = props;
  const n = setting.offers.length;
  const cols = n === 2 ? "@lg:grid-cols-2" : n === 3 ? "@xl:grid-cols-3" : "@lg:grid-cols-2 @4xl:grid-cols-3";
  const picksStarted = !!pickId || setting.picks.some((p) => done[pickStep(p.id)]);
  const allWorked = setting.offers.every((o) => done[workStep(o.id)]);
  const marks = bestMarks(setting);
  const markFor = (id: string): Mark => (allWorked && marks.ids.includes(id) ? { text: marks.text, tied: marks.tied } : null);

  // When the offer in focus changes from outside the paper (Next offer, Show me,
  // the strip), bring it into view. A tap on the paper itself leaves the page be.
  const papers = useRef<Record<string, HTMLDivElement | null>>({});
  const fromPaper = useRef(false);
  const still = useReducedMotion();
  useEffect(() => {
    if (!focus) return;
    if (fromPaper.current) {
      fromPaper.current = false;
      return;
    }
    papers.current[focus]?.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
    // Only a change of focus moves the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus]);

  // Note when a tap will move the focus itself, so the effect above leaves the page be.
  const willMove = (id: string) => {
    if (focus !== id && !pickId) fromPaper.current = true;
  };
  const paperFocus = (id: string) => {
    willMove(id);
    onFocus(id);
  };
  const paperLine = (offer: string, line: string) => {
    willMove(offer);
    onLine(offer, line);
  };
  const jump = (id: string) => {
    papers.current[id]?.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
    willMove(id);
    onFocus(id);
  };

  return (
    <Desk palette={palette} style={room ? { paddingBottom: "10rem" } : undefined}>
      <div className="mx-auto max-w-6xl">
        <WhoSlip setting={setting} />
        <CompareStrip {...props} onJump={jump} />

        <div className={`mt-5 grid items-start gap-6 @xl:gap-3 ${cols}`}>
          {setting.offers.map((o, i) => (
            <div
              key={o.id}
              ref={(el) => {
                papers.current[o.id] = el;
              }}
              style={{ scrollMarginTop: MARGIN_TOP, scrollMarginBottom: MARGIN_BOTTOM }}
            >
              <OfferDoc {...props} offer={o} index={i} mark={markFor(o.id)} onFocus={paperFocus} onLine={paperLine} />
            </div>
          ))}
        </div>

        <Ledger {...props} />
        {picksStarted && <CallSheet {...props} />}
      </div>
    </Desk>
  );
}

/* Who it's for: a slip of paper on the desk -------------------------------- */

function WhoSlip({ setting }: { setting: SbsSetting }) {
  return (
    <Paper as="section" label={COPY.panel.whoTitle} className="mx-auto max-w-xl" style={{ transform: "rotate(-0.6deg)" }}>
      <div className="px-4 py-3 @lg:px-6">
        <p className="text-[12px] font-bold uppercase tracking-wide" style={{ color: PAPER.faint }}>
          {COPY.panel.whoTitle}
        </p>
        <p className="mt-0.5 text-[15px] leading-snug">
          <span className="text-lg font-bold uppercase tracking-wide" style={{ fontFamily: FONT.display }}>
            {setting.who.name}.{" "}
          </span>
          {setting.who.text}
        </p>
      </div>
    </Paper>
  );
}

/* The sticky strip: every offer and its number, on a phone ---------------- */

function CompareStrip({ setting, palette, focus, done, hinted, onJump }: SbsViewProps & { onJump: (id: string) => void }) {
  const { offers, measure } = setting;
  const cols = offers.length === 2 ? "grid-cols-2" : "grid-cols-3";
  return (
    <nav
      aria-label={COPY.strip.title}
      className="sticky z-20 -mx-3 mt-4 px-3 py-2 @xl:hidden"
      style={{ top: STICKY_TOP, background: withAlpha(palette.bg, 0.9), backdropFilter: "blur(8px)", WebkitBackdropFilter: "blur(8px)" }}
    >
      <p className="mb-1 text-[12px] font-semibold" style={{ color: palette.muted }}>
        {measure.label}
      </p>
      <ul className={`grid gap-1.5 ${cols}`}>
        {offers.map((o) => {
          const worked = !!done[workStep(o.id)];
          const value = worked ? measure.format(o.right.value) : null;
          const lit = focus === o.id || hinted === o.id;
          return (
            <li key={o.id} className="min-w-0">
              <button
                type="button"
                onClick={() => onJump(o.id)}
                aria-current={focus === o.id ? "true" : undefined}
                aria-label={COPY.strip.jump(o.name, value ?? COPY.table.notYet)}
                className="flex min-h-11 w-full flex-col items-start justify-center rounded-md px-2 py-1 text-left transition-transform duration-150 hover:-translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  background: PAPER.sheet,
                  color: PAPER.ink,
                  boxShadow: lit ? `0 0 0 2px ${palette.signal}, ${SHADOW.rest}` : SHADOW.rest,
                  outlineColor: palette.signal,
                }}
              >
                <span className="block w-full truncate text-[12px] font-semibold leading-tight" style={{ color: PAPER.faint }}>
                  {o.kind}
                </span>
                <span className="block w-full truncate text-[14px] font-bold leading-tight" style={TABULAR}>
                  {value ?? <span style={{ color: PAPER.faint }}>?</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

/* One offer, as the thing it is ------------------------------------------- */

type DocProps = SbsViewProps & { offer: Offer; index: number; mark: Mark };

function OfferDoc(props: DocProps) {
  const { offer: o, palette, focus, hinted } = props;
  const doc: DocKind = o.doc ?? "letter";
  const isFocus = focus === o.id;
  const isHint = hinted === o.id;
  // Lifted when you're looking at it; dashed when "Show me" points at it.
  const ring: React.CSSProperties = {
    borderRadius: doc === "app" ? RADIUS.phone : RADIUS.paper,
    outline: isFocus || isHint ? `3px ${isHint && !isFocus ? "dashed" : "solid"} ${palette.signal}` : "none",
    outlineOffset: 4,
    transform: isFocus ? "translateY(-3px)" : undefined,
    transition: `transform 200ms ${EASE_OUT}`,
  };

  if (doc === "app") {
    return (
      <div style={ring}>
        <PhoneFrame label={o.name} header={<AppBar offer={o} />}>
          <div className="px-4 pb-5 pt-3">
            <Body {...props} doc={doc} />
          </div>
        </PhoneFrame>
      </div>
    );
  }

  if (doc === "note") {
    return (
      <div style={ring}>
        <Paper label={o.name} style={{ transform: `rotate(${props.index % 2 ? 0.8 : -0.8}deg)` }}>
          {/* A strip of tape holding it to the desk. */}
          <span
            aria-hidden
            className="absolute -top-2.5 left-1/2 h-5 w-20 -translate-x-1/2 rotate-[-3deg]"
            style={{ background: "rgba(255,255,255,0.55)", boxShadow: "0 1px 2px rgba(0,0,0,0.15)" }}
          />
          <div className="px-4 pb-5 pt-5 @lg:px-6">
            <p className="text-[12px] font-bold uppercase tracking-wide" style={{ color: PAPER.faint }}>
              {o.kind}
            </p>
            <p className="text-[19px] font-semibold italic leading-snug">{o.name}</p>
            <Body {...props} doc={doc} />
          </div>
        </Paper>
      </div>
    );
  }

  return (
    <div className="@container/offer" style={ring}>
      <Paper label={o.name} edge={doc === "letter" && o.lines.length > 3} letterhead={<Letterhead offer={o} doc={doc} index={props.index} />}>
        <div className="px-3 pb-5 pt-3 @[17rem]/offer:px-5">
          <Body {...props} doc={doc} />
        </div>
      </Paper>
    </div>
  );
}

function Letterhead({ offer: o, doc, index }: { offer: Offer; doc: DocKind; index: number }) {
  if (doc === "quote") {
    return (
      <div className="flex flex-wrap-reverse items-start justify-between gap-x-3 gap-y-1 pb-1" style={{ borderBottom: `3px double ${PAPER.ink}` }}>
        <div className="min-w-[9rem] flex-1">
          <p className="text-[12px] font-bold uppercase tracking-wide" style={{ color: PAPER.faint }}>
            {o.kind}
          </p>
          <p className="text-lg font-bold uppercase leading-tight tracking-wide @[17rem]/offer:text-xl" style={{ fontFamily: FONT.display }}>
            {o.name}
          </p>
        </div>
        <p className="shrink-0 text-right text-[12px] font-semibold leading-tight" style={{ color: PAPER.faint, ...TABULAR }}>
          <span className="block text-[15px] font-bold uppercase tracking-widest" style={{ color: PAPER.ink, fontFamily: FONT.display }}>
            {COPY.card.quote}
          </span>
          No. {String(2041 + index * 17)}
        </p>
      </div>
    );
  }
  if (doc === "form") {
    return (
      <div className="flex flex-wrap items-end justify-between gap-x-3">
        <p className="text-2xl font-bold uppercase leading-none tracking-wide" style={{ fontFamily: FONT.display }}>
          {COPY.card.form}
        </p>
        <p className="text-[13px] font-semibold leading-snug">
          {o.name}
          <span className="block text-[12px] font-normal" style={{ color: PAPER.faint }}>
            {o.kind}
          </span>
        </p>
      </div>
    );
  }
  // A letter: an ink band across the top, the sender's name, and "Sample".
  return (
    <>
      <div aria-hidden className="-mx-4 -mt-4 mb-3 h-1.5 sm:-mx-8 sm:-mt-6" style={{ background: PAPER.ink, borderRadius: "3px 3px 0 0" }} />
      <p className="text-[12px] font-bold uppercase tracking-wide" style={{ color: PAPER.faint }}>
        {o.kind}
      </p>
      <p className="text-xl font-bold uppercase leading-tight tracking-wide" style={{ fontFamily: FONT.display }}>
        {o.name}
      </p>
      <p className="mt-0.5 text-[12px] italic" style={{ color: PAPER.faint }}>
        {COPY.card.sample}
      </p>
    </>
  );
}

function AppBar({ offer: o }: { offer: Offer }) {
  return (
    <div className="flex items-center gap-2.5 px-4 py-2.5" style={{ color: PAPER.ink }}>
      <span
        aria-hidden
        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[14px] font-bold"
        style={{ background: PAPER.ink, color: PAPER.sheet, fontFamily: FONT.display }}
      >
        {o.name.charAt(0)}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[15px] font-bold leading-tight">{o.name}</span>
        <span className="block truncate text-[12px] leading-tight" style={{ color: PAPER.faint }}>
          {o.kind}
        </span>
      </span>
    </div>
  );
}

/* What every offer has: the lead, the small print, the math, the stamp ---- */

function Body(props: DocProps & { doc: DocKind }) {
  const { offer: o, doc, palette, focus, sel, found, done, missed, setting, mark, onFocus, onLine } = props;
  const isFocus = focus === o.id;
  const catchDone = !!done[catchStep(o.id)];
  const workDone = !!done[workStep(o.id)];
  const straight = catchLines(o).length === 0;
  const status = [
    catchDone ? (straight ? COPY.card.noCatch : `${COPY.card.catchFound}: ${COPY.status.done}`) : null,
    workDone ? `${COPY.card.real}: ${o.right.how}` : null,
  ]
    .filter(Boolean)
    .join(". ");

  // The lead, framed the way this kind of paper frames its big number.
  const frame: React.CSSProperties =
    doc === "quote"
      ? { border: `2px solid ${PAPER.ink}`, borderRadius: 2 }
      : doc === "form"
        ? { border: `1px solid ${PAPER.ink}` }
        : doc === "app"
          ? { background: withAlpha(PAPER.ink, 0.05), borderRadius: RADIUS.card }
          : {};
  const boxed = doc === "quote" || doc === "form" || doc === "app";

  return (
    <>
      <button
        type="button"
        onClick={() => onFocus(o.id)}
        aria-pressed={isFocus}
        aria-label={`${COPY.card.focus(o.name)}. ${COPY.card.leads}: ${o.lead}.${status ? ` ${status}.` : ""}`}
        className={`mt-2 block w-full text-left transition-colors duration-150 hover:bg-black/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${boxed ? "px-3 py-2.5" : "rounded-md px-1 py-1"} ${coarse}`}
        style={{ ...frame, outlineColor: PAPER.ink }}
      >
        <span className="block text-[12px] font-semibold" style={{ color: PAPER.faint }}>
          {COPY.card.leads}
        </span>
        <span
          className={`block font-bold leading-tight ${doc === "note" ? "text-[20px] italic @[17rem]/offer:text-[24px]" : "text-[22px] @[17rem]/offer:text-[26px]"}`}
          style={{ fontFamily: doc === "note" ? FONT.text : FONT.display, ...TABULAR }}
        >
          {o.lead}
        </span>
        {o.leadNote && (
          <span className="mt-0.5 block text-[13px] leading-snug" style={{ color: PAPER.faint }}>
            {o.leadNote}
          </span>
        )}
      </button>

      <p
        className="mt-4 border-t pt-2 text-[12px] font-bold uppercase tracking-wide"
        style={{ borderColor: PAPER.rule, color: PAPER.faint }}
      >
        {doc === "app" ? COPY.card.terms : COPY.card.small}
      </p>
      <ul className="mt-1 space-y-0.5">
        {o.lines.map((l) => (
          <li key={l.id}>
            <SmallPrint
              line={l}
              offerId={o.id}
              selected={sel === `${o.id}:${l.id}`}
              isFound={!!found[`${o.id}:${l.id}`]}
              locked={catchDone}
              palette={palette}
              onLine={onLine}
            />
          </li>
        ))}
      </ul>

      {catchDone && straight && (
        <p className="mt-2 flex items-center gap-1.5 text-[14px] font-semibold italic" style={{ color: INK.ok }}>
          <CheckMark color={INK.ok} />
          {COPY.card.noCatch}
          {missed[catchStep(o.id)] && (
            <span className="font-normal" style={{ color: PAPER.faint }}>
              · {COPY.card.missedFirst}
            </span>
          )}
        </p>
      )}

      {isFocus && catchDone && !workDone && <WorkBox offer={o} setting={setting} />}

      {workDone && <TotalStamp offer={o} setting={setting} mark={mark} missed={!!missed[workStep(o.id)]} />}
    </>
  );
}

/** One line of small print: small until you tap it, then full size and highlighted. */
function SmallPrint({
  line: l,
  offerId,
  selected,
  isFound,
  locked,
  palette,
  onLine,
}: {
  line: FineLine;
  offerId: string;
  selected: boolean;
  isFound: boolean;
  locked: boolean;
  palette: ScenePalette;
  onLine: (offer: string, line: string) => void;
}) {
  // Keep the chosen line above the action bar.
  const ref = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!selected || !ref.current) return;
    ref.current.scrollIntoView({ block: "nearest", behavior: window.matchMedia(MOTION_QUERY).matches ? "auto" : "smooth" });
  }, [selected]);

  const big = selected || isFound;
  const text = (
    <span className="min-w-0">
      <span
        className={`block leading-snug transition-[font-size] duration-150 ${big ? "text-[15px] font-semibold" : "text-[12.5px]"}`}
        style={{ color: big ? PAPER.ink : PAPER.faint }}
      >
        {l.text}
      </span>
      {isFound && (
        <span className="mt-0.5 block text-[13px] font-semibold italic" style={{ color: INK.danger }}>
          {COPY.card.catchFound}
        </span>
      )}
    </span>
  );
  const grid = "grid w-full grid-cols-[1.75rem_1fr] items-start gap-x-1 py-1.5 pr-2 text-left";
  const margin = (
    <span className="flex justify-center pt-0.5" aria-hidden>
      {isFound ? <CircleMark color={INK.danger} /> : null}
    </span>
  );

  if (locked) {
    return (
      <div className={grid}>
        {margin}
        {text}
      </div>
    );
  }
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => onLine(offerId, l.id)}
      aria-pressed={selected}
      aria-label={`${l.text}${isFound ? `. ${COPY.card.catchFound}` : ""}`}
      className={`${grid} rounded-[3px] border-2 transition-colors duration-150 hover:bg-black/[0.04] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 ${coarse}`}
      style={{
        borderColor: selected ? palette.signal : "transparent",
        background: selected ? withAlpha(palette.signal, 0.2) : undefined,
        boxShadow: selected ? `inset 4px 0 0 ${palette.signal}` : undefined,
        scrollMarginTop: MARGIN_TOP,
        scrollMarginBottom: MARGIN_BOTTOM,
        outlineColor: PAPER.ink,
      }}
    >
      {margin}
      {text}
    </button>
  );
}

/** The three ways to work it out, written on the paper in pencil. The bar's buttons name them A, B, C. */
function WorkBox({ offer, setting }: { offer: Offer; setting: SbsSetting }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", behavior: window.matchMedia(MOTION_QUERY).matches ? "auto" : "smooth" });
  }, []);
  return (
    <div
      ref={ref}
      role="group"
      aria-label={COPY.card.workTitle}
      className="mt-4 px-3 py-2.5"
      style={{
        border: `1px dashed ${PAPER.faint}`,
        borderRadius: 2,
        background: `repeating-linear-gradient(180deg, transparent 0 23px, ${PAPER.rule} 23px 24px)`,
        scrollMarginTop: MARGIN_TOP,
        scrollMarginBottom: MARGIN_BOTTOM,
      }}
    >
      <p className="text-[12px] font-bold uppercase tracking-wide" style={{ color: PAPER.faint }}>
        {COPY.card.workTitle}
      </p>
      <p className="text-[13px] italic" style={{ color: PAPER.faint }}>
        {COPY.card.workNote(setting.measure.label)}
      </p>
      <ol className="mt-1.5 space-y-1.5">
        {workOptions(offer).map((w, i) => (
          <li key={w.id} className="grid grid-cols-[1.5rem_1fr] items-baseline gap-x-1 text-[14px] leading-snug" style={TABULAR}>
            <span className="font-bold" style={{ fontFamily: FONT.display }}>
              {workLetter(i)}
            </span>
            <span>{w.how}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The real number, stamped on the paper: it lands, and the number counts up. */
function TotalStamp({ offer: o, setting, mark, missed }: { offer: Offer; setting: SbsSetting; mark: Mark; missed: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function" || window.matchMedia(MOTION_QUERY).matches) return;
    el.animate(
      [
        { transform: "rotate(-4deg) scale(1.5)", opacity: 0 },
        { transform: "rotate(-4deg) scale(1)", opacity: 1 },
      ],
      { duration: 320, easing: EASE_OUT }
    );
  }, []);
  const { measure } = setting;
  return (
    <div className="mt-4 border-t pt-3" style={{ borderColor: PAPER.rule }}>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <div
          ref={ref}
          className="inline-block max-w-full px-2 py-1.5 @[17rem]/offer:px-3"
          style={{
            color: PAPER.ink,
            border: `2px solid ${PAPER.ink}`,
            outline: `1px solid ${PAPER.ink}`,
            outlineOffset: 2,
            borderRadius: 4,
            transform: "rotate(-4deg)",
            mixBlendMode: "multiply",
          }}
        >
          <span className="block text-[12px] font-bold uppercase leading-tight tracking-wider" style={{ fontFamily: FONT.display }}>
            {measure.label}
          </span>
          <CountUp
            value={o.right.value}
            from={0}
            format={measure.format}
            className="block text-[22px] font-bold leading-none @[17rem]/offer:text-[28px]"
            style={{ fontFamily: FONT.display }}
          />
        </div>
        {mark && (
          <Stamp
            text={mark.tied ? `${mark.text}, ${COPY.table.tied}` : mark.text}
            icon={mark.tied ? <Equal className="h-4 w-4" aria-hidden /> : <Star className="h-4 w-4" aria-hidden />}
            tone="ink"
            size="sm"
            tilt={5}
            label={mark.tied ? `${mark.text}, ${COPY.table.tied}` : mark.text}
          />
        )}
      </div>
      <p className="mt-2 text-[13px] italic leading-snug" style={{ color: PAPER.faint, ...TABULAR }}>
        {o.right.how}
        {missed && <span> · {COPY.card.missedFirst}</span>}
      </p>
    </div>
  );
}

/* The worksheet: the real numbers side by side ---------------------------- */

function Ledger({ setting, done }: SbsViewProps) {
  const { offers, measure, columns } = setting;
  const worked = offers.filter((o) => done[workStep(o.id)]);
  const all = worked.length === offers.length;
  const marks = bestMarks(setting);
  const max = Math.max(1, ...worked.map((o) => Math.abs(o.right.value)));
  const tiedNames = all && marks.tied ? offers.filter((o) => marks.ids.includes(o.id)).map((o) => o.name) : [];

  const value = (o: Offer) => {
    if (!done[workStep(o.id)]) return <Unknown />;
    const marked = all && marks.ids.includes(o.id);
    const pct = Math.max(2, (Math.abs(o.right.value) / max) * 100);
    return (
      <>
        <span className="flex flex-wrap items-baseline gap-x-2">
          <span className="text-[16px] font-bold" style={TABULAR}>
            {measure.format(o.right.value)}
          </span>
          {marked && (
            <span className="inline-flex items-center gap-1 text-[12px] font-bold uppercase tracking-wide">
              {marks.tied ? <Equal className="h-3.5 w-3.5" aria-hidden /> : <Star className="h-3.5 w-3.5" aria-hidden />}
              {marks.tied ? `${marks.text}, ${COPY.table.tied}` : marks.text}
            </span>
          )}
        </span>
        <span className="mt-1 block h-1.5 w-full rounded-full" style={{ background: PAPER.rule }} aria-hidden>
          <span className="block h-1.5 rounded-full" style={{ width: `${pct}%`, background: withAlpha(PAPER.ink, 0.7) }} />
        </span>
      </>
    );
  };

  return (
    <Paper
      as="section"
      label={COPY.table.title}
      className="mx-auto mt-8 max-w-4xl"
      letterhead={
        <>
          <p className="text-xl font-bold uppercase leading-none tracking-wide" style={{ fontFamily: FONT.display }}>
            {COPY.table.title}
          </p>
          <p className="mt-1 text-[13px]" style={{ color: PAPER.faint }}>
            {measure.label}: {measure.better === "lower" ? COPY.table.lower : COPY.table.higher}
            {measure.note ? ` ${measure.note}` : ""}
          </p>
        </>
      }
    >
      <div className="px-4 pb-5 pt-2 sm:px-8">
        {/* Wide: a table, every column in view. */}
        <table className="hidden w-full border-collapse text-left text-[14px] @xl:table">
          <thead>
            <tr style={{ color: PAPER.faint }}>
              <th scope="col" className="border-b py-2 pr-3 text-[12px] font-bold uppercase tracking-wide" style={{ borderColor: PAPER.rule }}>
                {COPY.table.offer}
              </th>
              {columns.map((c) => (
                <th key={c} scope="col" className="border-b py-2 pr-3 text-[12px] font-bold uppercase tracking-wide" style={{ borderColor: PAPER.rule }}>
                  {c}
                </th>
              ))}
              <th
                scope="col"
                className="w-[30%] border-b py-2 text-[12px] font-bold uppercase tracking-wide"
                style={{ borderColor: PAPER.rule, color: PAPER.ink }}
              >
                {measure.label}
              </th>
            </tr>
          </thead>
          <tbody>
            {offers.map((o) => {
              const w = !!done[workStep(o.id)];
              return (
                <tr key={o.id}>
                  <th scope="row" className="border-b py-2 pr-3 align-top font-semibold" style={{ borderColor: PAPER.rule }}>
                    {o.name}
                  </th>
                  {o.cells.map((c, i) => (
                    <td key={i} className="border-b py-2 pr-3 align-top" style={{ borderColor: PAPER.rule, ...TABULAR }}>
                      {w ? c : <Unknown />}
                    </td>
                  ))}
                  <td className="border-b py-2 align-top" style={{ borderColor: PAPER.rule }}>
                    {value(o)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Narrow: one block per offer, stacked. Nothing scrolls sideways. */}
        <ul className="space-y-3 @xl:hidden">
          {offers.map((o) => {
            const w = !!done[workStep(o.id)];
            return (
              <li key={o.id} className="border-b pb-3" style={{ borderColor: PAPER.rule }}>
                <p className="text-[15px] font-semibold leading-snug">{o.name}</p>
                <dl className="mt-1 grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-x-3 gap-y-0.5 text-[13px]">
                  {columns.map((c, i) => (
                    <div key={c} className="contents">
                      <dt style={{ color: PAPER.faint }}>{c}</dt>
                      <dd style={TABULAR}>{w ? o.cells[i] : <Unknown />}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-1.5 text-[12px] font-bold uppercase tracking-wide" style={{ color: PAPER.faint }}>
                  {measure.label}
                </p>
                <div>{value(o)}</div>
              </li>
            );
          })}
        </ul>

        {tiedNames.length > 0 && (
          <p className="mt-3 flex items-start gap-1.5 text-[14px] font-semibold italic leading-snug">
            <Equal className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            {COPY.table.tiedLine(tiedNames.join(" and "))}
          </p>
        )}
      </div>
    </Paper>
  );
}

/* Your call: a notepad, with a pen check by each pick made ---------------- */

function CallSheet({ setting, done, pickId }: SbsViewProps) {
  return (
    <Paper as="section" label={COPY.panel.callTitle} className="mx-auto mt-8 max-w-2xl" style={{ transform: "rotate(0.4deg)" }}>
      <div className="px-4 py-4 sm:px-8">
        <p className="text-xl font-bold uppercase leading-none tracking-wide" style={{ fontFamily: FONT.display }}>
          {COPY.panel.callTitle}
        </p>
        <ul className="mt-3 space-y-3">
          {setting.picks.map((p) => {
            const isDone = !!done[pickStep(p.id)];
            const now = p.id === pickId;
            if (!isDone && !now) return null;
            const chosen = setting.offers.find((o) => o.id === p.right);
            return (
              <li key={p.id} className="grid grid-cols-[1.75rem_1fr] gap-x-1 text-[15px] leading-snug" aria-current={now ? "step" : undefined}>
                <span className="pt-0.5" aria-hidden>
                  {isDone ? <CheckMark color={INK.ok} /> : null}
                </span>
                <span>
                  {p.about && (
                    <span className="block" style={{ color: PAPER.faint }}>
                      {p.about}
                    </span>
                  )}
                  <span className={now ? "font-bold" : undefined}>{p.ask}</span>
                  {isDone && chosen && (
                    <span className="mt-0.5 block text-[14px] font-semibold italic" style={{ color: INK.ok }}>
                      {COPY.card.pickedFor}: {chosen.name}. {p.rightWhy}
                    </span>
                  )}
                </span>
              </li>
            );
          })}
        </ul>
      </div>
    </Paper>
  );
}

function Unknown() {
  return (
    <span style={{ color: PAPER.faint }}>
      <span aria-hidden>?</span>
      <span className="sr-only">{COPY.table.notYet}</span>
    </span>
  );
}

/* Pen marks, drawn a little loose, as a hand would. */

function CheckMark({ color }: { color: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M3.5 12.8c1.7 1.3 3.1 2.9 4.5 5.1C11 12.2 14.6 7.4 20.8 3.6" />
    </svg>
  );
}

function CircleMark({ color }: { color: string }) {
  return (
    <svg width="24" height="24" viewBox="0 0 26 26" fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" aria-hidden>
      <path d="M14.5 3.4c5.3.2 8.6 4 8.3 9.2-.3 5.3-4.6 9.3-10 9.1-5.1-.2-9-4.2-8.8-9.2.2-4.8 4-8.7 9.6-8.6 1.6 0 3 .4 4.2 1" />
      <path d="M13 8.2v6.4" strokeWidth="2.4" />
      <circle cx="13" cy="18" r="0.9" fill={color} stroke="none" />
    </svg>
  );
}
