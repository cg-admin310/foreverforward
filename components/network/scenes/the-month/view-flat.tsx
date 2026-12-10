"use client";

// The month on a desk under a lamp: a wall calendar page (today circled, past
// days crossed off, paydays and due dates inked in), envelopes for the two
// pots with a jar for fees, and each day's event landing on the desk as a
// note or a bill. At the end, a short bank statement: the bills, the fees,
// what moved on payday beside what was saved from what was left, and (in the
// cushion months) the same surprise handled with and without the cushion,
// from this run's own numbers. Every mark pairs an icon with a word (never
// color alone). Choices sit in the bar along the bottom of the stage, passed
// as `actions` by the controller.

import { useEffect, useRef } from "react";
import { Ban, Briefcase, Check, CircleAlert, Coins, Flag, PiggyBank, Receipt, ShoppingBag, Wallet, Zap } from "lucide-react";
import type { ScenePalette } from "../theme";
import { CountUp, Desk, EASE_OUT, FONT, INK, PAPER, Paper, RADIUS, SHADOW, Stamp, TABULAR, useReducedMotion, withAlpha } from "../flat-kit";
import {
  calendarMarks,
  choose,
  fill,
  isOver,
  lockedBy,
  money,
  replayTo,
  stopAt,
  totalFees,
  type Choice,
  type ChooseResult,
  type LogEntry,
  type MonthSetting,
  type MonthState,
  type RunSummary,
  type Stop,
  type StopKind,
} from "./model";
import { COPY } from "./copy";

export interface MonthViewProps {
  setting: MonthSetting;
  palette: ScenePalette;
  st: MonthState;
  last: RunSummary | null;
  /** Room at the bottom for the action bar: tall while choices show (long labels wrap), short for one button. */
  room?: "pick" | "next" | null;
}

const KIND_ICON: Record<StopKind, typeof Wallet> = {
  pay: Wallet,
  bill: Receipt,
  surprise: Zap,
  want: ShoppingBag,
  money: Coins,
  work: Briefcase,
  end: Flag,
};

/** Months where the end shows the surprise handled with and without the cushion. */
const CUSHION_MONTHS = new Set(["money-forward-cushion", "money-moves-system"]);

/** A manila envelope: a fixed object color, like paper. */
const ENVELOPE = { face: "#EADFC6", flap: "#DDCFB0", edge: "#C9B994" } as const;

/** Keeps the thing you're deciding about clear of the sticky header and the action bar. */
const SCROLL_CLEAR: React.CSSProperties = { scrollMarginTop: 96, scrollMarginBottom: 300 };

export function weekOf(day: number) {
  return Math.ceil(day / 7);
}

/** Whether fees can happen in this setting (overdraft on, or a bill with a late fee). */
export function hasFees(s: MonthSetting) {
  return s.overdraftFee !== null || s.bills.some((b) => b.lateFee > 0);
}

export function MonthFlat({ setting, palette, st, last, room }: MonthViewProps) {
  const over = isOver(setting, st);
  const stop = stopAt(setting, st);
  const today = stop?.day ?? setting.days + 1;
  // Follow the month once it's moving; don't pull the page on first load.
  const follow = st.at > 0 || Object.keys(st.picks).length > 0;
  return (
    <Desk palette={palette}>
      <div className="mx-auto max-w-5xl space-y-5">
        <p className="text-lg font-bold uppercase leading-tight tracking-wide sm:text-xl" style={{ fontFamily: FONT.display, color: palette.text }}>
          {setting.who}
        </p>
        <div className="grid items-start gap-5 @3xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <WallCalendar setting={setting} palette={palette} today={today} />
          <MoneyOnDesk setting={setting} palette={palette} st={st} />
        </div>
        {over ? (
          <Statement setting={setting} palette={palette} st={st} last={last} />
        ) : (
          stop && <EventSlip key={stop.id} stop={stop} st={st} follow={follow} />
        )}
        <details className="rounded-lg border px-3 py-2" style={{ borderColor: palette.line, background: withAlpha(palette.panel, 0.7) }}>
          <summary
            className="cursor-pointer rounded text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 [@media(pointer:coarse)]:py-2.5"
            style={{ color: palette.text, outlineColor: palette.signal }}
          >
            {COPY.stage.all(st.log.length)}
          </summary>
          {st.log.length === 0 ? (
            <p className="mt-2 text-sm" style={{ color: palette.muted }}>
              {COPY.stage.nothingYet}
            </p>
          ) : (
            <ul className="mt-2 space-y-1">
              {st.log.map((e, i) => (
                <LogRow key={i} entry={e} ink={deskInk(palette)} showDay />
              ))}
            </ul>
          )}
        </details>
      </div>
      {/* Room for the action bar, so it never covers the end of the month. Choices can wrap tall on a phone. */}
      {room && <div aria-hidden className={room === "pick" ? "h-64 sm:h-36" : "h-24"} />}
    </Desk>
  );
}

/* The wall calendar --------------------------------------------------------- */

function WallCalendar({ setting, palette, today }: { setting: MonthSetting; palette: ScenePalette; today: number }) {
  const marks = calendarMarks(setting);
  const used = Array.from(new Set(Object.values(marks)));
  const days = Array.from({ length: setting.days }, (_, i) => i + 1);
  const weeks = Math.ceil(setting.days / 7);
  const blanks = weeks * 7 - setting.days;
  const nowWeek = today <= setting.days ? weekOf(today) : null;
  return (
    <section aria-label={COPY.stage.calendar} className="relative pt-3">
      {/* The hanger: two rings through the top of the page. */}
      <div aria-hidden className="absolute inset-x-0 top-0 z-10 flex justify-around px-16">
        {[0, 1].map((i) => (
          <span key={i} className="block h-6 w-2.5 rounded-full" style={{ background: "linear-gradient(90deg, #6B6F7A, #C9CCD3 45%, #55585F)", boxShadow: "0 2px 3px rgba(0,0,0,0.35)" }} />
        ))}
      </div>
      <Paper as="div" style={{ borderTop: `10px solid ${PAPER.ink}` }}>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-3 pb-2 pt-3 sm:px-4">
          <p className="text-2xl font-bold uppercase leading-none tracking-wide sm:text-3xl" style={{ fontFamily: FONT.display }}>
            {COPY.stage.monthName}
          </p>
          {nowWeek && (
            <p className="text-[13px] font-semibold" style={{ ...TABULAR, color: PAPER.faint }}>
              {COPY.stage.day(today)} · {COPY.stage.weekOf(nowWeek, weeks)}
            </p>
          )}
        </div>

        {/* Wide: the whole page, a row per week. */}
        <ol className="mx-3 mb-2 hidden grid-cols-7 border-l border-t @md:grid sm:mx-4" style={{ borderColor: PAPER.rule }}>
          {days.map((d) => (
            <DayCell key={d} d={d} kind={marks[d]} now={d === today} past={d < today} palette={palette} />
          ))}
          {Array.from({ length: blanks }, (_, i) => (
            <li key={`b${i}`} aria-hidden className="min-h-11 border-b border-r" style={{ borderColor: PAPER.rule, background: PAPER.under }} />
          ))}
        </ol>

        {/* Narrow (a phone): one strip of days, today in the middle. */}
        <DayStrip days={days} marks={marks} today={today} palette={palette} />

        <p className="flex flex-wrap gap-x-3 gap-y-1 px-3 pb-3 text-[12px] sm:px-4" style={{ color: PAPER.faint }} aria-hidden>
          {used.map((k) => {
            const Icon = KIND_ICON[k];
            return (
              <span key={k} className="inline-flex items-center gap-1">
                <Icon className="h-3.5 w-3.5" />
                {COPY.kinds[k]}
              </span>
            );
          })}
        </p>
      </Paper>
    </section>
  );
}

function DayStrip({ days, marks, today, palette }: { days: number[]; marks: Record<number, StopKind>; today: number; palette: ScenePalette }) {
  const ref = useRef<HTMLOListElement>(null);
  // Center today in the strip without moving the page.
  useEffect(() => {
    const strip = ref.current;
    const cell = strip?.querySelector<HTMLElement>(`[data-day="${today}"]`);
    if (!strip || !cell) return;
    strip.scrollLeft = Math.max(0, cell.offsetLeft - (strip.clientWidth - cell.offsetWidth) / 2);
  }, [today]);
  return (
    <ol
      ref={ref}
      tabIndex={0}
      aria-label={COPY.stage.stripHelp}
      className="relative mx-3 mb-2 flex snap-x overflow-x-auto border-l border-t focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 @md:hidden"
      style={{ borderColor: PAPER.rule, outlineColor: PAPER.ink, scrollbarWidth: "thin" }}
    >
      {days.map((d) => (
        <DayCell key={d} d={d} kind={marks[d]} now={d === today} past={d < today} palette={palette} strip />
      ))}
    </ol>
  );
}

function DayCell({
  d,
  kind,
  now,
  past,
  palette,
  strip = false,
}: {
  d: number;
  kind: StopKind | undefined;
  now: boolean;
  past: boolean;
  palette: ScenePalette;
  strip?: boolean;
}) {
  const Icon = kind ? KIND_ICON[kind] : null;
  const label = `${COPY.stage.day(d)}${kind ? `: ${COPY.kinds[kind]}` : ""}${now ? `, ${COPY.stage.today}` : past ? `, ${COPY.stage.done.toLowerCase()}` : ""}`;
  return (
    <li
      data-day={d}
      className={`relative flex min-h-11 flex-col items-center justify-start border-b border-r pb-1 pt-1 ${strip ? "w-12 shrink-0 snap-center" : ""}`}
      style={{ borderColor: PAPER.rule, background: now ? withAlpha(palette.signal, 0.14) : undefined }}
    >
      <span className="sr-only">{label}</span>
      <span aria-hidden className="relative grid h-6 w-7 place-items-center text-[13px] font-semibold leading-none" style={{ ...TABULAR, color: past ? PAPER.faint : PAPER.ink }}>
        {d}
        {now && <PenCircle color={palette.signal} />}
      </span>
      {Icon && <Icon aria-hidden className="mt-0.5 h-3.5 w-3.5" style={{ color: kind === "bill" ? INK.danger : PAPER.ink }} />}
      {kind === "pay" && (
        // Paydays get a tab on the edge of the page, as you'd mark one by hand.
        <span aria-hidden className="absolute right-0 top-0 h-2.5 w-2.5" style={{ background: PAPER.ink, clipPath: "polygon(0 0, 100% 0, 100% 100%)" }} />
      )}
      {now && (
        <span aria-hidden className="mt-0.5 text-[12px] font-bold leading-none" style={{ color: PAPER.ink }}>
          {COPY.stage.today}
        </span>
      )}
      {past && <CrossOff />}
    </li>
  );
}

/* Pen marks, drawn a little loose, as a hand would. */

function PenCircle({ color }: { color: string }) {
  return (
    <svg aria-hidden className="pointer-events-none absolute -inset-1.5" viewBox="0 0 40 36" fill="none" preserveAspectRatio="none">
      <path d="M22 3.5c9 .4 15 5.6 14.6 13.4-.4 8-8 15-17.4 14.6C10.5 31.1 3.6 25 3.9 17.6 4.3 9.6 11 3.7 20.5 3.6c2.6 0 5 .6 7 1.8" stroke={color} strokeWidth="2.8" strokeLinecap="round" />
    </svg>
  );
}

function CrossOff() {
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 h-full w-full" viewBox="0 0 40 40" preserveAspectRatio="none" fill="none">
      <path d="M8 33 L33 8" stroke={PAPER.ink} strokeOpacity="0.28" strokeWidth="1.6" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

/* Money on the desk: envelopes, a jar, a card -------------------------------- */

function MoneyOnDesk({ setting, palette, st }: { setting: MonthSetting; palette: ScenePalette; st: MonthState }) {
  const below = st.main < 0;
  const fees = totalFees(st);
  const showDeclined = setting.overdraftFee === null && !setting.kid;
  return (
    <section aria-label={COPY.stage.wallet}>
      <dl className="grid grid-cols-2 gap-3 @3xl:grid-cols-1">
        <Envelope
          label={setting.pots.main}
          value={st.main}
          icon={below ? <CircleAlert className="h-4 w-4" aria-hidden /> : <Wallet className="h-4 w-4" aria-hidden />}
          note={below ? COPY.stage.belowZero : undefined}
          danger={below}
        />
        {setting.kid ? (
          <Jar palette={palette} label={setting.pots.save} value={st.save} tone="save" icon={<PiggyBank className="h-4 w-4" aria-hidden />} />
        ) : (
          <Envelope label={setting.pots.save} value={st.save} icon={<PiggyBank className="h-4 w-4" aria-hidden />} />
        )}
        {hasFees(setting) && <Jar palette={palette} label={COPY.stage.fees} value={fees} tone="fees" icon={<CircleAlert className="h-4 w-4" aria-hidden />} />}
        {showDeclined && (
          <Slip label={COPY.stage.declined} danger={st.declined > 0} icon={<Ban className="h-4 w-4" aria-hidden />}>
            <CountUp value={st.declined} />
          </Slip>
        )}
        {!!setting.start.owed && <CardObject label={COPY.stage.owed} value={st.owed} />}
      </dl>
    </section>
  );
}

function Envelope({ label, value, icon, note, danger = false }: { label: string; value: number; icon: React.ReactNode; note?: string; danger?: boolean }) {
  return (
    <div
      className="relative overflow-hidden px-3 pb-2.5 pt-7"
      style={{ background: ENVELOPE.face, color: PAPER.ink, borderRadius: RADIUS.paper + 1, boxShadow: `${SHADOW.rest}, inset 0 0 0 1px ${ENVELOPE.edge}` }}
    >
      {/* The flap. */}
      <svg aria-hidden className="absolute inset-x-0 top-0 h-6 w-full" viewBox="0 0 100 24" preserveAspectRatio="none">
        <path d="M0 0 H100 L54 21 Q50 23 46 21 Z" fill={ENVELOPE.flap} stroke={ENVELOPE.edge} strokeWidth="0.6" vectorEffect="non-scaling-stroke" />
      </svg>
      <dt className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wide" style={{ fontFamily: FONT.display, color: danger ? INK.danger : PAPER.ink }}>
        {icon}
        {label}
      </dt>
      <dd className="mt-0.5 leading-tight">
        <CountUp value={value} format={money} className="text-xl font-bold @lg:text-2xl" style={{ color: danger ? INK.danger : PAPER.ink }} />
        {note && (
          <span className="ml-1.5 text-[12px] font-bold" style={{ color: INK.danger }}>
            {note}
          </span>
        )}
      </dd>
    </div>
  );
}

function Jar({ palette, label, value, tone, icon }: { palette: ScenePalette; label: string; value: number; tone: "save" | "fees"; icon: React.ReactNode }) {
  const bad = tone === "fees" && value > 0;
  // A few coins, more as it fills: fees at about one per $15, a goal jar at one per $2. Never more than eight.
  const coins = value <= 0 ? 0 : Math.min(8, Math.max(1, Math.ceil(value / (tone === "fees" ? 15 : 2))));
  return (
    <div
      className="flex items-center gap-3 px-3 py-2.5"
      style={{ color: palette.text, background: withAlpha(palette.raised, 0.55), borderRadius: RADIUS.card, boxShadow: `inset 0 0 0 1px ${palette.line}` }}
    >
      <svg aria-hidden width="44" height="52" viewBox="0 0 44 52" className="shrink-0" style={{ filter: "drop-shadow(0 3px 4px rgba(0,0,0,0.35))" }}>
        <rect x="9" y="2" width="26" height="7" rx="2" fill="#8A8F9C" />
        <path d="M8 10 H36 Q41 14 41 22 V44 Q41 50 35 50 H9 Q3 50 3 44 V22 Q3 14 8 10 Z" fill="rgba(220,235,245,0.16)" stroke="rgba(235,242,250,0.7)" strokeWidth="1.5" />
        {Array.from({ length: coins }, (_, i) => (
          <ellipse key={i} cx={i % 2 ? 24 : 20} cy={46 - i * 4} rx="11" ry="3" fill="#C9A24A" stroke="#8C6E28" strokeWidth="0.8" />
        ))}
      </svg>
      <div className="min-w-0">
        <dt className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wide" style={{ fontFamily: FONT.display, color: bad ? palette.danger : palette.text }}>
          {icon}
          {label}
        </dt>
        <dd className="leading-tight">
          <CountUp value={value} format={money} className="text-xl font-bold @lg:text-2xl" style={{ color: bad ? palette.danger : palette.text }} />
        </dd>
      </div>
    </div>
  );
}

function Slip({ label, danger, icon, children }: { label: string; danger: boolean; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="px-3 py-2.5" style={{ background: PAPER.sheet, color: PAPER.ink, borderRadius: RADIUS.paper, boxShadow: SHADOW.rest, transform: "rotate(0.8deg)" }}>
      <dt className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wide" style={{ fontFamily: FONT.display, color: danger ? INK.danger : PAPER.ink }}>
        {icon}
        {label}
      </dt>
      <dd className="text-xl font-bold leading-tight" style={{ color: danger ? INK.danger : PAPER.ink }}>
        {children}
      </dd>
    </div>
  );
}

function CardObject({ label, value }: { label: string; value: number }) {
  return (
    <div
      className="relative px-3 py-2.5"
      style={{ background: "linear-gradient(135deg, #3A3F4B 0%, #1B1E25 70%)", color: "#F5F7FC", borderRadius: RADIUS.card, boxShadow: SHADOW.rest }}
    >
      <span aria-hidden className="absolute right-3 top-3 h-4 w-6 rounded-sm" style={{ background: "linear-gradient(135deg, #D8C07A, #A88B3D)" }} />
      <dt className="text-[13px] font-bold uppercase tracking-wide" style={{ fontFamily: FONT.display }}>
        {label}
      </dt>
      <dd className="leading-tight">
        <CountUp value={value} format={money} className="text-xl font-bold @lg:text-2xl" />
      </dd>
    </div>
  );
}

/* Today's event, landing on the desk ----------------------------------------- */

function EventSlip({ stop, st, follow }: { stop: Stop; st: MonthState; follow: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  const entries = st.log.slice(st.arrival.from);
  const isBill = stop.kind === "bill";
  const tilt = isBill ? 0.4 : stop.kind === "surprise" ? -1.1 : -0.5;

  // It drops onto the desk when the day arrives (end state only with reduced motion).
  useEffect(() => {
    const el = ref.current;
    if (!el || still || typeof el.animate !== "function") return;
    el.animate(
      [
        { transform: "translateY(-18px)", opacity: 0 },
        { transform: "translateY(0)", opacity: 1 },
      ],
      { duration: 300, easing: EASE_OUT }
    );
    // Lands once, when the day arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the event clear of the action bar (its long choices can wrap tall on a phone).
  useEffect(() => {
    if (!follow || !ref.current) return;
    ref.current.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [entries.length, st.picks[stop.id]]);

  const Icon = KIND_ICON[stop.kind];
  return (
    <div ref={ref} className="mx-auto max-w-2xl" style={SCROLL_CLEAR}>
      <section aria-label={`${COPY.stage.day(stop.day)}: ${stop.title}`} aria-live="polite">
        <Paper
          as="div"
          edge={isBill}
          style={{ transform: `rotate(${tilt}deg)`, ...(isBill ? { borderTop: `6px solid ${PAPER.ink}` } : null) }}
        >
          {/* Tape holds a note down; a bill has its own header. */}
          {!isBill && (
            <span
              aria-hidden
              className="absolute -top-2.5 left-1/2 h-5 w-20 -translate-x-1/2"
              style={{ background: "rgba(235,228,205,0.75)", boxShadow: "0 1px 2px rgba(0,0,0,0.15)", transform: "translateX(-50%) rotate(-2deg)" }}
            />
          )}
          <div className="px-4 pb-4 pt-4 sm:px-6 sm:pt-5">
            <p className="flex flex-wrap items-center justify-between gap-2 text-[13px] font-semibold" style={{ color: PAPER.faint }}>
              <span
                className="inline-flex items-center gap-1 rounded-sm border px-2 py-0.5 text-[12px] font-bold uppercase tracking-wide"
                style={{ borderColor: isBill ? INK.danger : PAPER.ink, color: isBill ? INK.danger : PAPER.ink }}
              >
                <Icon className="h-3.5 w-3.5" aria-hidden />
                {COPY.kinds[stop.kind]}
              </span>
              <span style={TABULAR}>
                {COPY.stage.day(stop.day)} · {COPY.stage.week(weekOf(stop.day))}
              </span>
            </p>
            <p className="mt-2 text-xl font-bold uppercase leading-tight tracking-wide sm:text-2xl" style={{ fontFamily: FONT.display }}>
              {stop.title}
            </p>
            <p className="mt-1.5 text-[15px] leading-relaxed">{fill(stop.text, st)}</p>
            {entries.length > 0 && (
              <div className="mt-3 border-t border-dashed pt-2" style={{ borderColor: PAPER.faint }}>
                <p className="text-[12px] font-bold uppercase tracking-wide" style={{ color: PAPER.faint }}>
                  {COPY.stage.todayLog}
                </p>
                <ul className="mt-1 space-y-1">
                  {entries.map((e, i) => (
                    <LogRow key={i} entry={e} ink={PAPER_INK} />
                  ))}
                </ul>
              </div>
            )}
            </div>
        </Paper>
      </section>
    </div>
  );
}

/* Ledger rows (on paper or on the desk) -------------------------------------- */

interface InkSet {
  text: string;
  muted: string;
  ok: string;
  danger: string;
}

const PAPER_INK: InkSet = { text: PAPER.ink, muted: PAPER.faint, ok: INK.ok, danger: INK.danger };

function deskInk(p: ScenePalette): InkSet {
  return { text: p.text, muted: p.muted, ok: p.ok, danger: p.danger };
}

function LogRow({ entry, ink, showDay = false }: { entry: LogEntry; ink: InkSet; showDay?: boolean }) {
  const tag = entry.kind === "fee" ? COPY.stage.fees : entry.kind === "declined" ? COPY.stage.declined : null;
  const bad = entry.kind === "fee" || entry.kind === "declined";
  const amount =
    entry.kind === "note" || entry.kind === "declined"
      ? ""
      : entry.kind === "save"
        ? `→ ${money(entry.amount)}`
        : entry.amount > 0
          ? `+${money(entry.amount)}`
          : money(entry.amount);
  return (
    <li className="flex items-start gap-2 text-sm leading-snug">
      {showDay && (
        <span className="w-12 shrink-0" style={{ ...TABULAR, color: ink.muted }}>
          {COPY.stage.day(entry.day)}
        </span>
      )}
      <span className="min-w-0 flex-1" style={{ color: bad ? ink.danger : ink.text }}>
        {tag && (
          <span className="mr-1.5 inline-flex items-center gap-1 text-[12px] font-bold uppercase">
            {entry.kind === "declined" ? <Ban className="h-3.5 w-3.5" aria-hidden /> : <CircleAlert className="h-3.5 w-3.5" aria-hidden />}
            {tag}
          </span>
        )}
        {entry.text}
      </span>
      <span className="shrink-0 font-semibold" style={{ ...TABULAR, color: bad ? ink.danger : entry.amount > 0 ? ink.ok : ink.text }}>
        {amount}
      </span>
    </li>
  );
}

/* The statement -------------------------------------------------------------- */

function Statement({ setting, palette, st, last }: { setting: MonthSetting; palette: ScenePalette; st: MonthState; last: RunSummary | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const still = useReducedMotion();
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" });
    // Once, when the month ends.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const fees = totalFees(st);
  const kid = !!setting.kid;
  const notes: string[] = [];
  if (setting.business) notes.push(COPY.summary.business(money(st.moneyIn), money(st.costs), money(st.moneyIn - st.costs)));
  if (st.paidYouTimes > 0) notes.push(COPY.summary.paidYou(money(st.paidYou), st.paidYouTimes));
  if (st.usedSave > 0 && fees === 0 && !kid) notes.push(COPY.summary.cushion(money(st.usedSave)));
  if (st.declined > 0) notes.push(COPY.summary.declined(st.declined));
  if (last) notes.push(COPY.summary.last(money(last.fees), setting.pots.save, money(last.save)));

  const accounts: { name: string; start: number; end: number }[] = [
    { name: setting.pots.main, start: setting.start.main, end: st.main },
    { name: setting.pots.save, start: setting.start.save, end: st.save },
  ];
  if (setting.start.owed) accounts.push({ name: COPY.stage.owed, start: setting.start.owed, end: st.owed });

  return (
    <div ref={ref} className="mx-auto max-w-2xl" style={SCROLL_CLEAR}>
      <Paper
        label={COPY.summary.title}
        edge
        letterhead={
          <div aria-live="polite">
            <div aria-hidden className="-mx-4 -mt-4 mb-4 h-1.5 sm:-mx-8 sm:-mt-6" style={{ background: PAPER.ink, borderRadius: "3px 3px 0 0" }} />
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-2xl font-bold uppercase leading-none tracking-wide sm:text-[28px]" style={{ fontFamily: FONT.display }}>
                  {kid ? COPY.statement.kidTitle : COPY.statement.title}
                </p>
                <p className="mt-1.5 text-[13px] leading-snug" style={{ color: PAPER.faint }}>
                  {setting.who} · {COPY.statement.period(setting.days)}
                </p>
              </div>
              {hasFees(setting) &&
                (fees === 0 ? (
                  <Stamp text={COPY.statement.noFeesStamp} tone="ok" icon={<Check className="h-4 w-4" aria-hidden />} />
                ) : (
                  <Stamp text={COPY.statement.feesStamp(money(fees))} tone="danger" icon={<CircleAlert className="h-4 w-4" aria-hidden />} />
                ))}
            </div>
          </div>
        }
      >
        <div className="space-y-5 px-4 pb-6 pt-4 sm:px-8">
          {/* Accounts: start and end. */}
          <table className="w-full text-[15px]" style={TABULAR}>
            <thead>
              <tr className="text-left text-[12px] font-bold uppercase tracking-wide" style={{ color: PAPER.faint }}>
                <th className="pb-1 font-bold">{COPY.statement.account}</th>
                <th className="pb-1 text-right font-bold">{COPY.statement.start}</th>
                <th className="pb-1 text-right font-bold">{COPY.statement.end}</th>
              </tr>
            </thead>
            <tbody>
              {accounts.map((a) => (
                <tr key={a.name} className="border-t" style={{ borderColor: PAPER.rule }}>
                  <th scope="row" className="py-1.5 text-left font-semibold">
                    {a.name}
                  </th>
                  <td className="py-1.5 text-right" style={{ color: PAPER.faint }}>
                    {money(a.start)}
                  </td>
                  <td className="py-1.5 text-right text-lg font-bold" style={{ color: a.end < 0 ? INK.danger : PAPER.ink }}>
                    <CountUp value={a.end} from={a.start} format={money} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {!setting.business && <PaydayLesson setting={setting} st={st} />}

          {CUSHION_MONTHS.has(setting.id) && <TwoWays setting={setting} st={st} palette={palette} />}

          {setting.bills.length > 0 && (
            <div>
              <SectionHead>{COPY.summary.bills}</SectionHead>
              <ul className="mt-1">
                {setting.bills.map((b) => {
                  const status = st.bills[b.id];
                  const good = status === "paid" || status === "paid-moved";
                  return (
                    <li key={b.id} className="flex items-start justify-between gap-3 border-t py-1.5 text-sm" style={{ borderColor: PAPER.rule }}>
                      <span>
                        {b.name}{" "}
                        <span style={{ ...TABULAR, color: PAPER.faint }}>
                          ({money(b.amount)}, {COPY.panel.due(b.due)})
                        </span>
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-1 text-right font-semibold" style={{ color: good ? INK.ok : INK.danger }}>
                        {good ? <Check className="h-3.5 w-3.5" aria-hidden /> : <CircleAlert className="h-3.5 w-3.5" aria-hidden />}
                        {COPY.status[status]}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {hasFees(setting) && (
            <div>
              <SectionHead>{COPY.summary.fees}</SectionHead>
              {fees === 0 ? (
                <p className="mt-1 inline-flex items-center gap-1 text-sm font-semibold" style={{ color: INK.ok }}>
                  <Check className="h-4 w-4" aria-hidden />
                  {COPY.summary.noFees}
                </p>
              ) : (
                <>
                  <ul className="mt-1">
                    {st.fees.map((f, i) => (
                      <li key={i} className="flex justify-between gap-2 border-t py-1 text-sm" style={{ borderColor: PAPER.rule, color: INK.danger }}>
                        <span>{f.label}</span>
                        <span style={TABULAR}>{money(f.amount)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-1 inline-flex items-center gap-1 text-sm font-semibold" style={{ color: INK.danger }}>
                    <CircleAlert className="h-4 w-4" aria-hidden />
                    {COPY.summary.feesTook(money(fees))}
                  </p>
                </>
              )}
            </div>
          )}

          {notes.length > 0 && (
            <div>
              <SectionHead>{COPY.statement.notes}</SectionHead>
              <ul className="mt-1 space-y-1 text-[15px] leading-snug">
                {notes.map((l, i) => (
                  <li key={i}>{l}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </Paper>
    </div>
  );
}

function SectionHead({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-[12px] font-bold uppercase tracking-wide" style={{ color: PAPER.faint }}>
      {children}
    </p>
  );
}

/** What moved on payday, beside what was saved from what was left: two amounts, two bars, same scale. */
function PaydayLesson({ setting, st }: { setting: MonthSetting; st: MonthState }) {
  const kid = !!setting.kid;
  const items = [
    { key: "first", label: kid ? COPY.statement.kidMoved : COPY.statement.moved, value: st.movedFirst },
    { key: "last", label: kid ? COPY.statement.kidLeft : COPY.statement.left, value: st.savedLast },
  ];
  const max = Math.max(1, st.movedFirst, st.savedLast);
  const sentence = kid ? COPY.summary.kidSplit(money(st.movedFirst), money(st.savedLast)) : COPY.summary.split(money(st.movedFirst), money(st.savedLast));
  return (
    <div>
      <SectionHead>{COPY.statement.lesson}</SectionHead>
      <p className="sr-only">{sentence}</p>
      <div aria-hidden className="mt-2 grid grid-cols-2 gap-3">
        {items.map((it) => (
          <div key={it.key} className="rounded-[3px] border px-3 py-2.5" style={{ borderColor: PAPER.rule, background: "#FFFFFF" }}>
            <p className="text-[13px] font-semibold leading-snug">{it.label}</p>
            <CountUp value={it.value} from={0} format={money} className="mt-1 block text-2xl font-bold leading-none sm:text-3xl" />
            <span className="mt-2 block h-2 w-full rounded-full" style={{ background: PAPER.rule }}>
              <span
                className="block h-2 rounded-full"
                style={{ width: `${Math.round((it.value / max) * 100)}%`, minWidth: it.value > 0 ? 6 : 0, background: PAPER.ink }}
              />
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** The cushion months: the run's own surprise, paid from the cushion and from the main pot, from where this run stood that day. */
function TwoWays({ setting, st, palette }: { setting: MonthSetting; st: MonthState; palette: ScenePalette }) {
  const pair = surprisePair(setting);
  if (!pair) return null;
  const { stop, withC, without } = pair;
  const before = replayTo(setting, st, stop.id);
  if (!before) return null;
  const amount = withC.fromSave?.amount ?? 0;
  const picked = st.picks[stop.id];
  const ways: { key: string; head: string; c: Choice }[] = [
    { key: "with", head: COPY.statement.withCushion, c: withC },
    { key: "without", head: COPY.statement.without, c: without },
  ];
  return (
    <div>
      <SectionHead>{COPY.statement.twoWays(stop.title, money(amount))}</SectionHead>
      <div className="mt-2 grid gap-3 sm:grid-cols-2">
        {ways.map((w) => {
          const locked = lockedBy(setting, before, w.c);
          const res: ChooseResult | null = locked === null ? choose(setting, before, w.c.id) : null;
          const pot = w.c.fromSave ? setting.pots.save : setting.pots.main;
          const mine = picked === w.c.id;
          return (
            <div
              key={w.key}
              className="rounded-[3px] border px-3 py-2.5"
              style={{ borderColor: mine ? palette.signal : PAPER.rule, borderWidth: mine ? 2 : 1, background: "#FFFFFF" }}
            >
              <p className="flex flex-wrap items-baseline justify-between gap-x-2">
                <span className="text-[15px] font-bold">{w.head}</span>
                {mine && (
                  <span className="text-[12px] font-bold uppercase tracking-wide" style={{ color: PAPER.ink }}>
                    {COPY.statement.youPicked}
                  </span>
                )}
              </p>
              <p className="text-[13px]" style={{ color: PAPER.faint }}>
                {COPY.statement.paidFrom(pot)}
              </p>
              <WayOutcome setting={setting} before={before} res={res} locked={locked} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function WayOutcome({ setting, before, res, locked }: { setting: MonthSetting; before: MonthState; res: ChooseResult | null; locked: number | null }) {
  if (locked !== null) return <Outcome bad text={COPY.statement.locked(setting.pots.save, money(locked))} />;
  if (!res || res.kind === "locked") return null;
  if (res.kind === "declined") return <Outcome bad text={COPY.statement.declined(setting.pots.main, money(res.had))} />;
  const after = res.st;
  const rows = [
    { name: setting.pots.main, from: before.main, to: after.main },
    { name: setting.pots.save, from: before.save, to: after.save },
  ];
  return (
    <>
      <ul className="mt-1.5 space-y-0.5 text-sm" style={TABULAR}>
        {rows.map((r) => (
          <li key={r.name} className="flex justify-between gap-2">
            <span>{r.name}</span>
            <span className="font-semibold" style={{ color: r.to < 0 ? INK.danger : PAPER.ink }}>
              {money(r.from)} → {money(r.to)}
            </span>
          </li>
        ))}
      </ul>
      {res.fees > 0 ? <Outcome bad text={COPY.statement.overdraft(money(res.fees))} /> : <Outcome text={COPY.statement.noFee} />}
    </>
  );
}

function Outcome({ text, bad = false }: { text: string; bad?: boolean }) {
  return (
    <p className="mt-1.5 inline-flex items-center gap-1 text-sm font-semibold" style={{ color: bad ? INK.danger : INK.ok }}>
      {bad ? <CircleAlert className="h-4 w-4" aria-hidden /> : <Check className="h-4 w-4" aria-hidden />}
      {text}
    </p>
  );
}

/** The surprise, its pay-from-savings choice, and the same amount paid from the main pot. */
function surprisePair(s: MonthSetting): { stop: Stop; withC: Choice; without: Choice } | null {
  for (const stop of s.stops) {
    if (stop.kind !== "surprise") continue;
    const withC = stop.choices.find((c) => !!c.fromSave);
    const without = withC && stop.choices.find((c) => !!c.spend && !c.spend.transfer && c.spend.amount === withC.fromSave?.amount);
    if (withC && without) return { stop, withC, without };
  }
  return null;
}
