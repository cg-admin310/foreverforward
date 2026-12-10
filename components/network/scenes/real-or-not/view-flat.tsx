"use client";

// The stack of cards on a desk under a lamp. Each card is the real thing it
// pretends to be: a text in Messages, an email in Mail, a post in a feed, a
// call written out on a call screen, a letter or flyer on paper, a pop-up in
// a browser window. Open one and it shows on the phone (or the paper); the
// checks show what they find right on it (who's really behind it, where a
// link goes, the pressure words marked). The sorting buttons sit in the bar
// along the bottom of the stage, and the open card is always scrolled clear
// of that bar. A sorted card is stamped "Real" or "Not real", says its tell
// on a slip, and slides into the Real tray or the Not real tray. Words and
// icons always say how it was sorted, never color alone.

import { useEffect, useRef } from "react";
import {
  AppWindow,
  AtSign,
  Bell,
  Briefcase,
  Check,
  ChevronLeft,
  FileText,
  Gamepad2,
  Gauge,
  Link2,
  Mail,
  Megaphone,
  MessageCircle,
  MessageSquare,
  Phone,
  Smartphone,
  Voicemail,
  X,
  type LucideIcon,
} from "lucide-react";
import type { ScenePalette } from "../theme";
import { Desk, EASE_OUT, FONT, INK, PAPER, Paper, PhoneFrame, RADIUS, SHADOW, Stamp, TABULAR, withAlpha } from "../flat-kit";
import { markPressure, tellLabel, type Card, type CardKind, type RealSetting } from "./model";
import { COPY } from "./copy";

export interface RealViewProps {
  setting: RealSetting;
  /** The cards in the order dealt. */
  cards: Card[];
  palette: ScenePalette;
  openId: string | null;
  /** How each card was finally sorted (only once sorted right): "real" or the tell's id. */
  sorted: Record<string, string>;
  /** Cards that got a wrong call first. */
  missed: Record<string, boolean>;
  whoShown: Record<string, boolean>;
  linkShown: Record<string, boolean>;
  pressureShown: Record<string, boolean>;
  /** False during "Prove it": the card is read cold, with no pressure check. */
  pressureOffered: boolean;
  /** What "Show me" pointed at: a card id, or "<card id>:who" / ":link". */
  hinted: string | null;
  /** "Not real" was pressed: the bar below is taller, with the tells. */
  pendingNot: boolean;
  /** The action bar is showing: leave room for it at the bottom. */
  room: boolean;
  onOpen: (id: string | null) => void;
  onWho: (id: string) => void;
  onLink: (id: string) => void;
  onPressure: (id: string) => void;
}

const ICONS: Record<CardKind, LucideIcon> = {
  text: MessageSquare,
  email: Mail,
  call: Phone,
  voicemail: Voicemail,
  dm: MessageCircle,
  post: Megaphone,
  ad: Megaphone,
  letter: FileText,
  popup: AppWindow,
  app: Smartphone,
  jobpost: Briefcase,
  game: Gamepad2,
};

/** Fixed object colors for the phone's own screens, like PAPER for paper. */
const SCREEN = {
  light: "#FFFFFF",
  dark: "#111318",
  bubble: "#E9E9EE",
  darkBubble: "#262A33",
  line: "rgba(0,0,0,0.1)",
  darkLine: "rgba(255,255,255,0.12)",
  sub: "#5B6175",
  darkSub: "#A7ADBD",
  text: "#111318",
  darkText: "#F5F7FC",
  link: "#1A5FD0",
  darkLink: "#8CB8FF",
  hot: "#FF8A7A",
} as const;

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";
const coarse = "[@media(pointer:coarse)]:min-h-11";

/* How each card looks -------------------------------------------------------- */

type Look = "messages" | "mail" | "call" | "voicemail" | "feed" | "dm" | "notification" | "jobsite" | "game" | "paper" | "browser";

function lookOf(c: Card): Look {
  if (c.kind === "letter" || /^(flyer|postcard|notice|invoice)/i.test(c.where)) return "paper";
  switch (c.kind) {
    case "text":
      return "messages";
    case "email":
      return "mail";
    case "call":
      return "call";
    case "voicemail":
      return "voicemail";
    case "dm":
      return "dm";
    case "post":
    case "ad":
      return /game/i.test(c.where) ? "game" : "feed";
    case "popup":
      return "browser";
    case "app":
      return "notification";
    case "jobpost":
      return "jobsite";
    case "game":
      return "game";
    default:
      return "paper";
  }
}

const isDark = (look: Look) => look === "call" || look === "voicemail" || look === "game";

/** The app named in "Post on Pixl", "DM on Pixl"; else a plain word. */
function appName(c: Card, fallback: string): string {
  const m = /\bon ([A-Z][\w]+)/.exec(c.where);
  return m ? m[1] : fallback;
}

function initials(from: string): string {
  if (/^[+(\d]/.test(from)) return "#";
  if (/^unknown/i.test(from)) return "?";
  const words = from.replace(/[^A-Za-z ]/g, " ").split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

/** A clock time for the status bar, when the card has one. */
const clock = (t?: string) => (t && /^\d{1,2}:\d{2}$/.test(t) ? t : "9:41");

/* Keeping the open card clear of the action bar ----------------------------- */

/**
 * Scrolls `target` into view above the stage's action bar (and below a page's
 * sticky menu) whenever `key` changes, and again if the bar grows while it
 * stays (the tells appear, a notice lands). The bar is measured, not guessed,
 * so it works on a 375px phone where the bar wraps to three rows.
 */
function useKeepClear(target: React.RefObject<HTMLElement | null>, key: string) {
  useEffect(() => {
    const el = target.current;
    if (!el) return;
    const bar = el.closest("[data-stage]")?.querySelector<HTMLElement>("[data-stage-hud]") ?? null;
    const still = window.matchMedia(MOTION_QUERY).matches;
    const clear = () => {
      el.style.scrollMarginTop = "4.5rem";
      el.style.scrollMarginBottom = `${(bar?.offsetHeight ?? 0) + 16}px`;
      el.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
    };
    const raf = requestAnimationFrame(clear);
    let ro: ResizeObserver | undefined;
    if (bar && typeof ResizeObserver !== "undefined") {
      let first = true;
      ro = new ResizeObserver(() => {
        if (first) {
          first = false;
          return;
        }
        clear();
      });
      ro.observe(bar);
    }
    return () => {
      cancelAnimationFrame(raf);
      ro?.disconnect();
    };
  }, [target, key]);
}

/** A sorted card sliding into its tray (end state only with reduced motion). */
function useLand(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function" || window.matchMedia(MOTION_QUERY).matches) return;
    el.animate(
      [
        { transform: "translate(24px, -14px) rotate(2deg)", opacity: 0 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 320, easing: EASE_OUT }
    );
    // Slides in once, when it lands in the tray.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

/* The desk ------------------------------------------------------------------ */

export function RealFlat(props: RealViewProps) {
  const { cards, openId, palette, room } = props;
  const open = openId ? (cards.find((c) => c.id === openId) ?? null) : null;
  return (
    <Desk palette={palette} style={room ? { paddingBottom: "7rem" } : undefined}>
      <div className="mx-auto grid max-w-5xl items-start gap-6 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,400px)] @3xl:gap-8">
        <div className={open ? "hidden @3xl:block" : undefined}>
          <Piles {...props} />
        </div>
        <div className={`min-w-0 ${open ? "" : "hidden @3xl:block"}`}>
          {open ? <Viewer {...props} card={open} /> : <IdlePhone />}
        </div>
      </div>
    </Desk>
  );
}

function IdlePhone() {
  return (
    <PhoneFrame screen={SCREEN.dark}>
      <div className="flex min-h-[360px] flex-col items-center justify-center gap-3 px-8 text-center">
        <Bell className="h-6 w-6" style={{ color: SCREEN.darkSub }} aria-hidden />
        <p className="text-[15px] leading-snug" style={{ color: SCREEN.darkText }}>
          {COPY.desk.pickPhone}
        </p>
      </div>
    </PhoneFrame>
  );
}

/* The stack and the two trays ------------------------------------------------ */

function Piles(props: RealViewProps) {
  const { cards, sorted, palette } = props;
  const toSort = cards.filter((c) => !sorted[c.id]);
  const real = cards.filter((c) => sorted[c.id] === "real");
  const notReal = cards.filter((c) => sorted[c.id] && sorted[c.id] !== "real");
  return (
    <div className="space-y-6">
      <section aria-labelledby="ron-stack">
        <PileHeading id="ron-stack" palette={palette} count={toSort.length}>
          {COPY.desk.toSort}
        </PileHeading>
        {toSort.length ? (
          <ul className="space-y-2.5">
            {toSort.map((c, i) => (
              <li key={c.id} style={{ transform: `rotate(${i % 2 ? 0.4 : -0.4}deg)` }}>
                <StackCard {...props} card={c} />
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm" style={{ color: palette.muted }}>
            {COPY.desk.allSorted}
          </p>
        )}
      </section>
      <div className="grid gap-4 @lg:grid-cols-2">
        <Tray {...props} tone="ok" title={COPY.desk.real} items={real} />
        <Tray {...props} tone="danger" title={COPY.desk.notReal} items={notReal} />
      </div>
    </div>
  );
}

function PileHeading({ id, palette, count, children }: { id: string; palette: ScenePalette; count: number; children: React.ReactNode }) {
  return (
    <h3 id={id} className="mb-2.5 flex items-baseline gap-2 text-lg font-bold uppercase tracking-wide" style={{ color: palette.text, fontFamily: FONT.display }}>
      {children}
      <span className="text-[13px] font-semibold" style={{ ...TABULAR, color: palette.muted, fontFamily: FONT.text }}>
        {count}
      </span>
    </h3>
  );
}

/** An unsorted card in the stack: a notification-sized slip you can open. */
function StackCard({ card: c, openId, hinted, palette, onOpen }: RealViewProps & { card: Card }) {
  const Icon = ICONS[c.kind];
  const on = c.id === openId;
  const pointed = hinted === c.id;
  return (
    <button
      type="button"
      onClick={() => onOpen(c.id)}
      aria-current={on ? "true" : undefined}
      className="flex w-full items-start gap-3 border-2 px-3 py-2.5 text-left transition-[transform,box-shadow] duration-150 hover:-translate-y-0.5 focus-visible:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      style={{
        background: PAPER.sheet,
        color: PAPER.ink,
        borderRadius: RADIUS.card,
        borderColor: on || pointed ? palette.signal : "transparent",
        borderStyle: pointed && !on ? "dashed" : "solid",
        boxShadow: on ? SHADOW.raised : SHADOW.rest,
        outlineColor: palette.signal,
      }}
    >
      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full" style={{ background: PAPER.ink, color: PAPER.sheet }} aria-hidden>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-baseline gap-2">
          <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{c.from}</span>
          {c.time && (
            <span className="shrink-0 text-[12px]" style={{ ...TABULAR, color: PAPER.faint }}>
              {c.time}
            </span>
          )}
        </span>
        <span className="block text-[12px]" style={{ color: PAPER.faint }}>
          {c.where}
        </span>
        <span className="mt-0.5 line-clamp-2 text-[13px] leading-snug" style={{ color: PAPER.ink }}>
          {c.subject ?? c.body?.[0] ?? c.script?.[0]?.says}
        </span>
      </span>
    </button>
  );
}

function Tray({
  setting,
  palette,
  missed,
  openId,
  onOpen,
  sorted,
  tone,
  title,
  items,
}: RealViewProps & { tone: "ok" | "danger"; title: string; items: Card[] }) {
  const TrayIcon = tone === "ok" ? Check : X;
  const color = tone === "ok" ? palette.ok : palette.danger;
  const headId = `ron-tray-${tone}`;
  return (
    <section
      aria-labelledby={headId}
      className="rounded-xl border p-3"
      style={{
        borderColor: palette.line,
        background: withAlpha(palette.panel, 0.7),
        boxShadow: "inset 0 2px 8px rgba(0,0,0,0.35), inset 0 0 0 1px rgba(255,255,255,0.03)",
      }}
    >
      <h3 id={headId} className="mb-2 flex items-center gap-1.5 text-base font-bold uppercase tracking-wide" style={{ color: palette.text, fontFamily: FONT.display }}>
        <TrayIcon className="h-4 w-4" style={{ color }} aria-hidden />
        {title}
        <span className="ml-auto text-[13px] font-semibold" style={{ ...TABULAR, color: palette.muted, fontFamily: FONT.text }}>
          {items.length}
        </span>
      </h3>
      {items.length ? (
        <ul className="space-y-2">
          {items.map((c) => (
            <li key={c.id}>
              <TraySlip card={c} setting={setting} verdict={sorted[c.id]} missed={!!missed[c.id]} on={c.id === openId} palette={palette} onOpen={onOpen} />
            </li>
          ))}
        </ul>
      ) : (
        <p className="py-2 text-[13px] italic" style={{ color: palette.muted }}>
          {COPY.desk.empty}
        </p>
      )}
    </section>
  );
}

function TraySlip({
  card: c,
  setting,
  verdict,
  missed,
  on,
  palette,
  onOpen,
}: {
  card: Card;
  setting: RealSetting;
  verdict: string;
  missed: boolean;
  on: boolean;
  palette: ScenePalette;
  onOpen: (id: string) => void;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  useLand(ref);
  const real = verdict === "real";
  const said = real ? COPY.list.real : `${COPY.list.notReal}. ${COPY.desk.theTell}: ${tellLabel(setting, verdict)}`;
  return (
    <button
      ref={ref}
      type="button"
      onClick={() => onOpen(c.id)}
      aria-current={on ? "true" : undefined}
      aria-label={`${c.from}, ${c.where}. ${said}${missed ? COPY.list.second : ""}`}
      className={`relative block w-full border-2 px-3 py-2 text-left transition-transform duration-150 hover:-translate-y-0.5 focus-visible:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${coarse}`}
      style={{
        background: PAPER.sheet,
        color: PAPER.ink,
        borderRadius: 6,
        borderColor: on ? palette.signal : "transparent",
        boxShadow: SHADOW.rest,
        outlineColor: palette.signal,
      }}
    >
      <span className="block truncate pr-16 text-[14px] font-semibold">{c.from}</span>
      {!real && (
        <span className="mt-0.5 block text-[13px] italic leading-snug" style={{ color: INK.danger }}>
          {tellLabel(setting, verdict)}
        </span>
      )}
      {missed && (
        <span className="mt-0.5 block text-[12px] italic" style={{ color: PAPER.faint }}>
          {COPY.list.secondLook}
        </span>
      )}
      <Stamp
        text={real ? COPY.desk.real : COPY.desk.notReal}
        tone={real ? "ok" : "danger"}
        size="sm"
        tilt={-10}
        className="absolute right-2 top-2"
      />
    </button>
  );
}

/* The open card ------------------------------------------------------------- */

function Viewer(props: RealViewProps & { card: Card }) {
  const { setting, card: c, sorted, missed, whoShown, linkShown, pressureShown, pressureOffered, pendingNot, palette, onOpen, onPressure } = props;
  const Icon = ICONS[c.kind];
  const v = sorted[c.id];
  const look = lookOf(c);
  const dark = isDark(look);
  const ref = useRef<HTMLDivElement>(null);
  useKeepClear(ref, `${c.id}|${pendingNot}|${!!whoShown[c.id]}|${!!linkShown[c.id]}|${!!pressureShown[c.id]}|${v ?? ""}`);

  const stamp = v ? (
    <div className="pointer-events-none absolute inset-x-0 top-[38%] z-10 flex justify-center" aria-hidden>
      <Stamp
        text={v === "real" ? COPY.desk.real : COPY.desk.notReal}
        tone={v === "real" ? "ok" : "danger"}
        surface={dark ? "desk" : "paper"}
        palette={palette}
        size="lg"
        tilt={-12}
        icon={v === "real" ? <Check className="h-6 w-6" /> : <X className="h-6 w-6" />}
      />
    </div>
  ) : null;

  return (
    <div ref={ref} className="space-y-3">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onOpen(null)}
          className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 @3xl:hidden ${coarse}`}
          style={{ color: palette.text, borderColor: palette.line, background: palette.panel, outlineColor: palette.signal }}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
          {COPY.actions.backToCards}
        </button>
        <span className="ml-auto inline-flex items-center gap-1.5 text-[13px]" style={{ color: palette.muted }}>
          <Icon className="h-3.5 w-3.5" aria-hidden />
          {c.where}
          {c.time ? `, ${c.time}` : ""}
        </span>
      </div>

      <article aria-labelledby={`card-${c.id}`} className="relative">
        {look === "paper" ? (
          <PaperCard {...props} />
        ) : look === "browser" ? (
          <BrowserCard {...props} />
        ) : (
          <PhoneFrame screen={dark ? SCREEN.dark : SCREEN.light} time={clock(c.time)} header={<AppHeader card={c} look={look} />}>
            <ScreenBody {...props} look={look} dark={dark} />
          </PhoneFrame>
        )}
        {stamp}
      </article>

      {/* The verdict, on a slip beside the card: in words, never color alone. */}
      {v && (
        <Paper as="div" className="mx-auto max-w-[380px]" style={{ transform: "rotate(-0.8deg)" }}>
          <p className="flex items-start gap-2 px-4 py-3 text-[15px] font-semibold leading-snug" style={{ color: v === "real" ? INK.ok : INK.danger }}>
            {v === "real" ? <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden /> : <X className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />}
            <span>
              {v === "real" ? COPY.verdict.real : COPY.verdict.notReal(tellLabel(setting, v))}
              {missed[c.id] && (
                <span className="ml-1.5 text-[13px] font-normal italic" style={{ color: PAPER.faint }}>
                  ({COPY.list.secondLook})
                </span>
              )}
            </span>
          </p>
        </Paper>
      )}

      {!v && pressureOffered && (
        <div className="mx-auto max-w-[380px]">
          {!pressureShown[c.id] ? (
            <button
              type="button"
              onClick={() => onPressure(c.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold transition-transform hover:-translate-y-0.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${coarse}`}
              style={{ borderColor: palette.line, color: palette.text, background: palette.panel, outlineColor: palette.signal }}
            >
              <Gauge className="h-4 w-4" aria-hidden />
              {COPY.checks.pressure}
            </button>
          ) : (
            <p className="text-sm leading-snug" style={{ color: palette.muted }}>
              <Gauge className="mr-1.5 inline h-4 w-4 align-[-3px]" aria-hidden />
              {c.pressure.length ? COPY.pressure.some : COPY.pressure.none}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/* App headers ---------------------------------------------------------------- */

function Avatar({ text, dark, size = 32 }: { text: string; dark?: boolean; size?: number }) {
  return (
    <span
      aria-hidden
      className="flex shrink-0 items-center justify-center rounded-full text-[12px] font-bold"
      style={{ width: size, height: size, background: dark ? "#3A3F4B" : "#C9CDD8", color: dark ? SCREEN.darkText : SCREEN.text }}
    >
      {initials(dash(text))}
    </span>
  );
}

/** A name without its role ("Ms. Ruiz, College Counselor" → "Ms. Ruiz"). */
const dash = (from: string) => from.split(",")[0];

function AppHeader({ card: c, look }: { card: Card; look: Look }) {
  const sub = isDark(look) ? SCREEN.darkSub : SCREEN.sub;
  const title = (text: string) => (
    <span id={`card-${c.id}`} className="block truncate text-[15px] font-semibold">
      {text}
    </span>
  );
  switch (look) {
    case "messages":
      return (
        <div className="flex flex-col items-center gap-1 px-4 pb-2 pt-1">
          <Avatar text={c.from} size={40} />
          {title(c.from)}
          <span className="text-[12px]" style={{ color: sub }}>
            {c.where}
          </span>
        </div>
      );
    case "dm":
      return (
        <div className="flex items-center gap-2.5 px-4 pb-2 pt-1">
          <ChevronLeft className="h-5 w-5" style={{ color: SCREEN.link }} aria-hidden />
          <Avatar text={c.from} />
          <span className="min-w-0">
            {title(c.from)}
            <span className="block text-[12px]" style={{ color: sub }}>
              {c.where}
            </span>
          </span>
        </div>
      );
    case "mail":
      return (
        <div className="flex items-center gap-1 px-3 pb-2 pt-1 text-[15px]" style={{ color: SCREEN.link }}>
          <ChevronLeft className="h-5 w-5" aria-hidden />
          {COPY.desk.inbox}
        </div>
      );
    case "call":
    case "voicemail":
      return (
        <div className="flex flex-col items-center gap-1 px-4 pb-3 pt-2 text-center">
          <span className="text-[12px] uppercase tracking-wide" style={{ color: sub }}>
            {look === "call" ? COPY.desk.transcript.call : COPY.desk.transcript.voicemail}
          </span>
          <Avatar text={c.from} dark size={48} />
          <span id={`card-${c.id}`} className="block text-xl font-semibold leading-tight">
            {c.from}
          </span>
          {c.time && (
            <span className="text-[13px]" style={{ ...TABULAR, color: sub }}>
              {c.time}
            </span>
          )}
        </div>
      );
    case "feed":
      return (
        <div className="flex items-center justify-between px-4 pb-2 pt-1">
          <span className="text-lg font-bold tracking-tight" style={{ fontFamily: FONT.display }}>
            {appName(c, "Feed")}
          </span>
          <Bell className="h-4 w-4" style={{ color: sub }} aria-hidden />
        </div>
      );
    case "notification":
      return (
        <div className="px-4 pb-2 pt-1 text-[15px] font-semibold">{COPY.desk.notifications}</div>
      );
    case "jobsite":
      return (
        <div className="flex items-center gap-2 px-4 pb-2 pt-1">
          <Briefcase className="h-4 w-4" style={{ color: sub }} aria-hidden />
          <span id={`card-${c.id}`} className="truncate text-[14px] font-semibold">
            {c.from}
          </span>
        </div>
      );
    case "game":
      return (
        <div className="flex items-center gap-2 px-4 pb-2 pt-1">
          <Gamepad2 className="h-4 w-4 shrink-0" style={{ color: SCREEN.darkSub }} aria-hidden />
          <span className="min-w-0">
            <span id={`card-${c.id}`} className="block truncate text-[14px] font-semibold">
              {c.from}
            </span>
            <span className="block text-[12px]" style={{ color: SCREEN.darkSub }}>
              {c.where}
            </span>
          </span>
        </div>
      );
    default:
      return null;
  }
}

/* What's on the screen -------------------------------------------------------- */

interface Surface {
  dark: boolean;
}

function ScreenBody(props: RealViewProps & { card: Card; look: Look; dark: boolean }) {
  const { card: c, look, dark } = props;
  const text = dark ? SCREEN.darkText : SCREEN.text;
  const sub = dark ? SCREEN.darkSub : SCREEN.sub;
  const showHot = !!props.pressureShown[c.id] || !!props.sorted[c.id];
  const hot = (t: string) => <Hot text={t} phrases={c.pressure} show={showHot} dark={dark} />;
  const bubbles = look === "messages" || look === "dm" || (look === "game" && !c.subject);

  return (
    <div className="min-h-[220px] pb-5" style={{ color: text }}>
      {/* Who's behind it: on the sender, as tapping a contact shows. Mail shows it under the subject. */}
      {look !== "mail" && look !== "feed" && look !== "notification" && <WhoRow {...props} dark={dark} />}

      {look === "mail" && (
        <div className="px-4 pt-3">
          {c.subject && <h4 className="text-[19px] font-bold leading-snug">{hot(c.subject)}</h4>}
          <div className="mt-3 flex items-center gap-2.5">
            <Avatar text={c.from} />
            <span className="min-w-0 flex-1">
              <span id={`card-${c.id}`} className="block truncate text-[15px] font-semibold">
                {c.from}
              </span>
              <span className="block text-[12px]" style={{ color: sub }}>
                {COPY.desk.toMe}
              </span>
            </span>
            {c.time && (
              <span className="shrink-0 text-[12px]" style={{ ...TABULAR, color: sub }}>
                {c.time}
              </span>
            )}
          </div>
        </div>
      )}
      {look === "mail" && <WhoRow {...props} dark={dark} />}

      {(look === "feed" || look === "notification") && (
        <div className="px-3 pt-3">
          <div className="rounded-2xl border p-3" style={{ borderColor: SCREEN.line, boxShadow: look === "notification" ? SHADOW.rest : undefined }}>
            <div className="flex items-center gap-2.5">
              <Avatar text={c.from} />
              <span className="min-w-0 flex-1">
                <span id={`card-${c.id}`} className="block truncate text-[15px] font-semibold">
                  {c.from}
                </span>
                <span className="block text-[12px]" style={{ ...TABULAR, color: sub }}>
                  {c.kind === "ad" ? COPY.desk.sponsored : (c.time ?? c.where)}
                </span>
              </span>
            </div>
            <WhoRow {...props} dark={false} inset />
            {c.subject && <p className="mt-2 text-[16px] font-bold leading-snug">{hot(c.subject)}</p>}
            {c.body?.map((p, i) => (
              <p key={i} className="mt-2 text-[15px] leading-relaxed">
                {hot(p)}
              </p>
            ))}
            <LinkPart {...props} dark={false} />
          </div>
        </div>
      )}

      {look !== "feed" && look !== "notification" && (
        <div className="px-4 pt-3">
          {c.time && bubbles && (
            <p className="mb-2 text-center text-[12px]" style={{ ...TABULAR, color: sub }}>
              {c.time}
            </p>
          )}
          {look !== "mail" && c.subject && (
            <p className={`mb-2 font-bold leading-snug ${look === "jobsite" ? "text-[19px]" : "text-[16px]"}`}>{hot(c.subject)}</p>
          )}
          {bubbles
            ? c.body?.map((p, i) => (
                <p
                  key={i}
                  className="mb-1.5 max-w-[88%] rounded-2xl rounded-bl-md px-3.5 py-2 text-[15px] leading-snug"
                  style={{ background: dark ? SCREEN.darkBubble : SCREEN.bubble }}
                >
                  {hot(p)}
                </p>
              ))
            : c.body?.map((p, i) => (
                <p key={i} className="mt-2 text-[15px] leading-relaxed first:mt-0">
                  {hot(p)}
                </p>
              ))}
          {c.script && (
            <dl className="space-y-3">
              {c.script.map((line, i) => (
                <div key={i} className="rounded-xl px-3 py-2" style={{ background: dark ? SCREEN.darkBubble : SCREEN.bubble }}>
                  <dt className="text-[12px] font-bold uppercase tracking-wide" style={{ color: sub }}>
                    {line.who}
                  </dt>
                  <dd className="text-[15px] leading-relaxed">{hot(line.says)}</dd>
                </div>
              ))}
            </dl>
          )}
          <LinkPart {...props} dark={dark} />
        </div>
      )}
    </div>
  );
}

/** "Who's behind it?": a button until checked, then what checking shows. */
function WhoRow({
  setting,
  card: c,
  whoShown,
  hinted,
  palette,
  onWho,
  dark,
  inset = false,
}: RealViewProps & { card: Card; inset?: boolean } & Surface) {
  const kid = setting.audience === "kid";
  const pointed = hinted === `${c.id}:who`;
  const pad = inset ? "mt-2" : "mx-4 mt-3";
  if (whoShown[c.id]) {
    return (
      <p
        className={`${pad} flex items-start gap-1.5 rounded-lg px-2.5 py-1.5 text-[14px] leading-snug`}
        style={{ background: withAlpha(palette.signal, dark ? 0.2 : 0.22), color: dark ? SCREEN.darkText : SCREEN.text }}
      >
        <AtSign className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
        <span className="min-w-0 break-words">
          <span className="font-semibold">{COPY.checks.realIs}: </span>
          {c.who.shows}
        </span>
      </p>
    );
  }
  return (
    <div className={pad}>
      <button
        type="button"
        onClick={() => onWho(c.id)}
        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[14px] font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${coarse}`}
        style={{
          color: dark ? SCREEN.darkText : SCREEN.text,
          borderColor: pointed ? palette.signal : dark ? SCREEN.darkLine : "rgba(0,0,0,0.25)",
          borderStyle: pointed ? "dashed" : "solid",
          borderWidth: pointed ? 2 : 1,
          background: pointed ? withAlpha(palette.signal, 0.18) : "transparent",
          outlineColor: dark ? palette.signal : PAPER.ink,
        }}
      >
        <AtSign className="h-3.5 w-3.5" aria-hidden />
        {kid ? COPY.checks.whoKid : COPY.checks.who}
      </button>
    </div>
  );
}

/** The link or number it wants you to use: tap it to see where it really goes. */
function LinkPart({ card: c, linkShown, hinted, palette, onLink, dark }: RealViewProps & { card: Card } & Surface) {
  if (!c.link) return null;
  const pointed = hinted === `${c.id}:link`;
  const shown = !!linkShown[c.id];
  return (
    <div className="mt-3 space-y-1.5">
      <button
        type="button"
        onClick={() => onLink(c.id)}
        className={`inline-flex max-w-full items-center gap-1.5 break-all rounded-lg border px-3 py-1.5 text-left text-[14px] font-semibold underline underline-offset-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${coarse}`}
        style={{
          color: dark ? SCREEN.darkLink : SCREEN.link,
          borderColor: pointed ? palette.signal : dark ? SCREEN.darkLine : SCREEN.line,
          borderStyle: pointed ? "dashed" : "solid",
          borderWidth: pointed ? 2 : 1,
          background: pointed ? withAlpha(palette.signal, 0.18) : "transparent",
          outlineColor: dark ? palette.signal : PAPER.ink,
        }}
      >
        <Link2 className="h-4 w-4 shrink-0" aria-hidden />
        {c.link.text}
      </button>
      {shown ? (
        <p
          className="rounded-lg px-2.5 py-1.5 text-[13px] leading-snug"
          style={{ background: withAlpha(palette.signal, dark ? 0.2 : 0.22), color: dark ? SCREEN.darkText : SCREEN.text }}
        >
          {c.link.prefix ?? COPY.checks.goesTo}: <span className="break-all font-semibold">{c.link.goesTo}</span>
        </p>
      ) : (
        <p className="text-[12px] leading-snug" style={{ color: dark ? SCREEN.darkSub : SCREEN.sub }}>
          {COPY.checks.linkHint}
        </p>
      )}
    </div>
  );
}

/* Letters and flyers: paper. Pop-ups: a browser window. ----------------------- */

function PaperCard(props: RealViewProps & { card: Card }) {
  const { card: c, pressureShown, sorted } = props;
  const showHot = !!pressureShown[c.id] || !!sorted[c.id];
  const hot = (t: string) => <Hot text={t} phrases={c.pressure} show={showHot} dark={false} />;
  return (
    <Paper
      as="div"
      className="mx-auto max-w-[420px]"
      letterhead={
        <>
          <div aria-hidden className="-mx-4 -mt-4 mb-3 h-1.5 sm:-mx-8 sm:-mt-6" style={{ background: PAPER.ink, borderRadius: "3px 3px 0 0" }} />
          <h4 id={`card-${c.id}`} className="text-xl font-bold uppercase leading-tight tracking-wide" style={{ fontFamily: FONT.display }}>
            {c.from}
          </h4>
          {c.time && (
            <p className="mt-1 text-[13px]" style={{ ...TABULAR, color: PAPER.faint }}>
              {c.time}
            </p>
          )}
        </>
      }
    >
      <div className="px-4 pb-6 pt-1 sm:px-8">
        <WhoRow {...props} dark={false} inset />
        {c.subject && <p className="mt-3 text-[17px] font-bold leading-snug">{hot(c.subject)}</p>}
        {c.body?.map((p, i) => (
          <p key={i} className="mt-2 text-[15px] leading-relaxed">
            {hot(p)}
          </p>
        ))}
        {c.script?.map((l, i) => (
          <p key={i} className="mt-2 text-[15px] leading-relaxed">
            {hot(l.says)}
          </p>
        ))}
        <LinkPart {...props} dark={false} />
      </div>
    </Paper>
  );
}

function BrowserCard(props: RealViewProps & { card: Card }) {
  const { card: c, pressureShown, sorted } = props;
  const showHot = !!pressureShown[c.id] || !!sorted[c.id];
  const hot = (t: string) => <Hot text={t} phrases={c.pressure} show={showHot} dark={false} />;
  return (
    <div className="mx-auto max-w-[460px] overflow-hidden" style={{ borderRadius: RADIUS.card, boxShadow: SHADOW.lifted, background: SCREEN.light, color: SCREEN.text }}>
      <div className="flex items-center gap-1.5 px-3 py-2" style={{ background: "#E4E6EC", borderBottom: `1px solid ${SCREEN.line}` }} aria-hidden>
        <span className="h-3 w-3 rounded-full" style={{ background: "#B9BDC8" }} />
        <span className="h-3 w-3 rounded-full" style={{ background: "#B9BDC8" }} />
        <span className="h-3 w-3 rounded-full" style={{ background: "#B9BDC8" }} />
        <span className="ml-2 h-5 flex-1 rounded-md" style={{ background: "#FFFFFF" }} />
      </div>
      <div className="px-4 pb-6 pt-3">
        <div className="flex items-center gap-2">
          <AppWindow className="h-4 w-4" style={{ color: SCREEN.sub }} aria-hidden />
          <h4 id={`card-${c.id}`} className="text-[15px] font-semibold">
            {c.from}
          </h4>
        </div>
        <WhoRow {...props} dark={false} inset />
        {c.subject && <p className="mt-3 text-[19px] font-bold uppercase leading-snug" style={{ fontFamily: FONT.display }}>{hot(c.subject)}</p>}
        {c.body?.map((p, i) => (
          <p key={i} className="mt-2 text-[15px] leading-relaxed">
            {hot(p)}
          </p>
        ))}
        <LinkPart {...props} dark={false} />
      </div>
    </div>
  );
}

/* Pressure words, marked as a pen would: underlined, with a light wash. */

function Hot({ text, phrases, show, dark }: { text: string; phrases: string[]; show: boolean; dark: boolean }) {
  const parts = show ? markPressure(text, phrases) : [{ text, hot: false }];
  return (
    <>
      {parts.map((p, i) =>
        p.hot ? (
          <mark
            key={i}
            className="rounded-sm px-0.5 font-semibold"
            style={{
              background: dark ? "rgba(255,138,122,0.22)" : withAlpha(INK.danger, 0.12),
              color: "inherit",
              textDecorationLine: "underline",
              textDecorationStyle: "wavy",
              textDecorationColor: dark ? SCREEN.hot : INK.danger,
              textUnderlineOffset: 3,
            }}
          >
            {p.text}
          </mark>
        ) : (
          <span key={i}>{p.text}</span>
        )
      )}
    </>
  );
}
