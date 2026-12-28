"use client";

// The conversation, as the real thing on a desk under a lamp. A phone call is
// a call screen in a phone (the other person's initials, name, role and a call
// timer); a text thread is a Messages screen; an in-person talk is a chat
// across a table, with the other person seated on the far side. They're on the
// left, you're on the right, and every group of bubbles carries the speaker's
// name. Under each of your replies: "Worked" or "Didn't work", with an icon
// and the why (never color alone). A reply that didn't work stays on screen
// with what it led to until the learner tries the turn again. At the end: how
// it went, and the words that worked, on a card you'd keep in your wallet.
//
// Heavy Days settings pin the 988 note to the top of the stage, calm and
// always in view while you scroll.

import { useEffect, useRef, useState } from "react";
import { Check, ChevronLeft, CircleAlert, HeartHandshake, Info, Phone, Scale, Stethoscope, Users } from "lucide-react";
import type { ScenePalette } from "../theme";
import { Desk, EASE_OUT, FONT, INK, PAPER, Paper, PhoneFrame, RADIUS, SHADOW, Stamp, TABULAR, withAlpha } from "../flat-kit";
import { workingReply, type SayNote, type SaySetting } from "./model";
import { COPY } from "./copy";

export interface OwnReply {
  text: string;
  why: string;
  /** What they say back, for a line that didn't work. */
  then?: string;
  /** False when nobody checked it: it sat next to ours. */
  checked: boolean;
}
export interface SayViewProps {
  setting: SaySetting;
  palette: ScenePalette;
  /** The turn being played; equal to the number of turns once the talk is over. */
  at: number;
  /** Turns that got a reply that didn't work before the one that did. */
  missed: Record<string, boolean>;
  /** Turns the learner answered in their own words. */
  own?: Record<string, OwnReply>;
  /** On the current turn: their own line that didn't work, waiting for another try. */
  ownWeak?: OwnReply | null;
  /** On the current turn: the index of a reply that didn't work, waiting for a retry. */
  pending: number | null;
  words: string[];
  /** Bumped on "Start over" and "Prove it": a new call starts its timer at 0:00. */
  run?: number;
}

/** How far below the top of the window the 988 note sticks (clears a page's own sticky menu). */
const STICKY_TOP = "var(--lab-sticky-top, 3rem)";
/** The call screen: a phone's dark in-call background. */
const CALL_SCREEN = "#15171D";

type Kind = "call" | "text" | "table";

function kindOf(channel: string): Kind {
  if (/phone|call/i.test(channel)) return "call";
  if (/message|text/i.test(channel)) return "text";
  return "table";
}

/** How bubbles and their verdicts look on each surface. */
interface Skin {
  them: React.CSSProperties;
  you: React.CSSProperties;
  /** Your reply that didn't work: an outline, not a filled bubble. */
  faded: React.CSSProperties;
  /** Speaker names and stage directions. */
  meta: string;
  text: string;
  ok: string;
  danger: string;
}

function skinFor(kind: Kind, palette: ScenePalette): Skin {
  if (kind === "call")
    return {
      them: { background: "#2B2E37", color: "#F2F4F8" },
      you: { background: "#E9EBF0", color: PAPER.ink },
      faded: { background: "transparent", color: "#E2E5EC", border: "1.5px dashed #8A90A0" },
      meta: "#A9AFBD",
      text: "#E2E5EC",
      ok: palette.ok,
      danger: palette.danger,
    };
  if (kind === "text")
    return {
      them: { background: "#ECECEF", color: PAPER.ink },
      you: { background: "#2B3040", color: "#FFFFFF" },
      faded: { background: "transparent", color: PAPER.ink, border: "1.5px dashed #8A8F9C" },
      meta: "#636878",
      text: PAPER.ink,
      ok: INK.ok,
      danger: INK.danger,
    };
  return {
    them: { background: PAPER.sheet, color: PAPER.ink, boxShadow: SHADOW.rest },
    you: { background: PAPER.under, color: PAPER.ink, boxShadow: SHADOW.rest },
    faded: { background: "transparent", color: palette.text, border: `1.5px dashed ${palette.muted}` },
    meta: palette.muted,
    text: palette.text,
    ok: palette.ok,
    danger: palette.danger,
  };
}

export function SayFlat({ setting, palette, at, missed, pending, words, run = 0, own = {}, ownWeak = null }: SayViewProps) {
  const finished = at >= setting.turns.length;
  const kind = kindOf(setting.channel);
  const skin = skinFor(kind, palette);
  const latest = useRef<HTMLDivElement>(null);
  const seen = useRef({ at, pending, ownWeak });

  // Bring the newest message into view after each reply (not on first load),
  // above the action bar of replies, however tall that bar is right now.
  useEffect(() => {
    if (seen.current.at === at && seen.current.pending === pending && seen.current.ownWeak === ownWeak) return;
    seen.current = { at, pending, ownWeak };
    const el = latest.current;
    if (!el) return;
    const hud = el.closest("[data-stage]")?.querySelector<HTMLElement>("[data-stage-hud]");
    el.style.scrollMarginBottom = `${(hud?.offsetHeight ?? 0) + 16}px`;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ block: "nearest", behavior: still ? "auto" : "smooth" });
  }, [at, pending, ownWeak]);

  const talk = (
    <ol className="space-y-3" aria-label={COPY.stage.conversation}>
      {setting.turns.slice(0, Math.min(at + 1, setting.turns.length)).map((turn, i) => {
        const from = turn.from ?? setting.who.name;
        const done = i < at;
        const current = i === at;
        const weak = current && pending !== null ? turn.replies[pending] : null;
        const mine = own[turn.id];
        const good = done ? (mine ?? workingReply(turn)) : null;
        return (
          <li key={turn.id} className="space-y-2">
            <Lines lines={turn.say} speaker={from} skin={skin} />
            {good && (
              <>
                <Bubble side="you" speaker={COPY.you} text={good.text} skin={skin} />
                <Verdict works label={mine && !mine.checked ? COPY.own.side : missed[turn.id] ? COPY.verdict.workedRetry : COPY.verdict.worked} why={good.why} skin={skin} />
              </>
            )}
            {weak && (
              <>
                <Bubble side="you" speaker={COPY.you} text={weak.text} skin={skin} faded />
                <Verdict works={false} label={COPY.verdict.didnt} why={weak.why} skin={skin} />
                <Lines lines={weak.then ?? []} speaker={from} skin={skin} />
              </>
            )}
            {current && ownWeak && (
              <>
                <Bubble side="you" speaker={COPY.you} text={ownWeak.text} skin={skin} faded />
                <Verdict works={false} label={COPY.verdict.didnt} why={ownWeak.why} skin={skin} />
                {ownWeak.then && <Lines lines={[ownWeak.then]} speaker={from} skin={skin} />}
              </>
            )}
            {current && <div ref={latest} aria-hidden />}
          </li>
        );
      })}
      {finished && (
        <li className="space-y-2">
          <Lines
            lines={setting.end}
            speaker={setting.endFrom ?? setting.turns[setting.turns.length - 1].from ?? setting.who.name}
            skin={skin}
          />
        </li>
      )}
    </ol>
  );

  const label = `${setting.channel}: ${setting.who.name}, ${setting.who.role}`;

  return (
    <Desk palette={palette}>
      <div className="mx-auto max-w-2xl">
        {setting.note?.kind === "help" && <HelpNote note={setting.note} palette={palette} />}
        {setting.note && setting.note.kind !== "help" && <NoteLine note={setting.note} palette={palette} />}

        {kind === "table" ? (
          <Table setting={setting} palette={palette} label={label}>
            {talk}
          </Table>
        ) : (
          <PhoneFrame
            label={label}
            screen={kind === "call" ? CALL_SCREEN : "#FFFFFF"}
            header={
              kind === "call" ? (
                <CallHeader setting={setting} finished={finished} run={run} />
              ) : (
                <ThreadHeader setting={setting} />
              )
            }
          >
            <div className="min-h-[20rem] px-3 pb-5 pt-4">{talk}</div>
          </PhoneFrame>
        )}

        {finished && (
          <>
            <Result setting={setting} />
            <WalletCard setting={setting} words={words} />
            <div ref={latest} aria-hidden />
          </>
        )}
      </div>
    </Desk>
  );
}

/* The other person ---------------------------------------------------------- */

function Avatar({ name, size, style }: { name: string; size: number; style: React.CSSProperties }) {
  return (
    <span
      aria-hidden
      className="flex shrink-0 select-none items-center justify-center rounded-full font-semibold"
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38), letterSpacing: "0.02em", ...style }}
    >
      {initials(name)}
    </span>
  );
}

/** A call screen's top: their initials, name, role, and how long you've been on. */
function CallHeader({ setting, finished, run }: { setting: SaySetting; finished: boolean; run: number }) {
  return (
    <div className="flex flex-col items-center px-4 pb-4 pt-3 text-center">
      <Avatar
        name={setting.who.name}
        size={64}
        style={{ background: "linear-gradient(160deg, #4A4F5C, #2C2F38)", color: "#F2F4F8", boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.1)" }}
      />
      <p className="mt-2 text-[19px] font-semibold leading-tight" style={{ color: "#F5F7FC" }}>
        {setting.who.name}
      </p>
      <p className="mt-0.5 text-[13px] leading-snug" style={{ color: "#A9AFBD" }}>
        {setting.who.role}
      </p>
      <p className="mt-1.5 inline-flex items-center gap-1.5 text-[13px]" style={{ color: "#C9CEDA", ...TABULAR }}>
        <Phone className="h-3.5 w-3.5" aria-hidden />
        {finished ? COPY.stage.callEnded : setting.channel}
        <span aria-hidden>·</span>
        <CallTimer key={run} running={!finished} />
      </p>
    </div>
  );
}

/** Counts up from 0:00 while the call is on; stops when it ends. Only this re-renders each second. */
function CallTimer({ running }: { running: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(id);
  }, [running]);
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return (
    <span aria-hidden style={TABULAR}>
      {m}:{String(s).padStart(2, "0")}
    </span>
  );
}

/** A Messages thread's top bar. */
function ThreadHeader({ setting }: { setting: SaySetting }) {
  return (
    <div className="flex items-center gap-2.5 px-3 pb-2.5 pt-1.5">
      <ChevronLeft className="h-5 w-5 shrink-0" style={{ color: "#8A8F9C" }} aria-hidden />
      <Avatar name={setting.who.name} size={38} style={{ background: "linear-gradient(160deg, #B9BDC8, #8E93A0)", color: "#FFFFFF" }} />
      <span className="min-w-0">
        <span className="block text-[15px] font-semibold leading-tight" style={{ color: PAPER.ink }}>
          {setting.who.name}
        </span>
        <span className="block text-[12px] leading-snug" style={{ color: "#636878" }}>
          {setting.who.role} · {setting.channel}
        </span>
      </span>
    </div>
  );
}

/** In person: they sit across the table from you; the talk happens on it. */
function Table({ setting, palette, label, children }: { setting: SaySetting; palette: ScenePalette; label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label}>
      {/* Across the table. */}
      <div className="relative z-10 flex flex-col items-center text-center">
        <Avatar
          name={setting.who.name}
          size={60}
          style={{ background: palette.raised, color: palette.text, boxShadow: `${SHADOW.rest}, inset 0 0 0 1px ${palette.line}` }}
        />
        <p className="mt-2 text-[19px] font-semibold leading-tight" style={{ color: palette.text }}>
          {setting.who.name}
        </p>
        <p className="mt-0.5 text-[13px] leading-snug" style={{ color: palette.muted }}>
          {setting.who.role}
        </p>
        <p className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wide" style={{ color: palette.muted }}>
          <Users className="h-3.5 w-3.5" aria-hidden />
          {setting.channel}
        </p>
      </div>
      {/* The table top: lit from above, its near edge in shadow. */}
      <div
        className="mt-3 px-3 pb-5 pt-5 sm:px-5"
        style={{
          background: `linear-gradient(180deg, ${withAlpha(palette.text, 0.07)} 0%, ${withAlpha(palette.text, 0.035)} 55%, ${withAlpha("#000000", 0.18)} 100%), ${palette.panel}`,
          borderRadius: 22,
          boxShadow: `${SHADOW.lifted}, inset 0 1px 0 ${withAlpha(palette.text, 0.12)}, inset 0 -6px 0 ${withAlpha("#000000", 0.22)}`,
        }}
      >
        {children}
      </div>
      {/* Your side of the table. */}
      <p className="mt-3 flex items-center justify-center gap-2 text-[13px] font-semibold" style={{ color: palette.muted }}>
        <Avatar name={COPY.you} size={28} style={{ background: palette.raised, color: palette.text }} />
        {COPY.you}
      </p>
    </div>
  );
}

/* Bubbles ------------------------------------------------------------------- */

/** A stage direction ("[He hangs up.]") reads as narration, not speech. */
function isDirection(text: string) {
  return /^\[[^\]]*\]$/.test(text.trim());
}

/** Their lines, one bubble each; the speaker's name on the first spoken one. */
function Lines({ lines, speaker, skin }: { lines: string[]; speaker: string; skin: Skin }) {
  const named = lines.findIndex((l) => !isDirection(l));
  return (
    <>
      {lines.map((line, k) => (
        <Bubble key={k} side="them" speaker={k === named ? speaker : null} text={line} skin={skin} />
      ))}
    </>
  );
}

/** Slides up into place when it first appears (end state only with reduced motion). */
function useLand<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof el.animate !== "function" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate(
      [
        { opacity: 0, transform: "translateY(8px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 260, easing: EASE_OUT }
    );
  }, []);
  return ref;
}

function Bubble({
  side,
  speaker,
  text,
  skin,
  faded = false,
}: {
  side: "them" | "you";
  speaker: string | null;
  text: string;
  skin: Skin;
  faded?: boolean;
}) {
  const ref = useLand<HTMLDivElement>();
  const you = side === "you";
  const direction = isDirection(text);
  if (direction && !you) {
    return (
      <div ref={ref}>
        <p className="mx-auto max-w-[90%] py-1 text-center text-[13px] italic leading-snug" style={{ color: skin.meta }}>
          {text.trim().slice(1, -1)}
        </p>
      </div>
    );
  }
  return (
    <div ref={ref} className={`flex flex-col ${you ? "items-end" : "items-start"}`}>
      {speaker && (
        <span className="mb-0.5 px-1.5 text-[12px] font-semibold" style={{ color: skin.meta }}>
          {speaker}
        </span>
      )}
      <p
        className={`max-w-[85%] rounded-[18px] px-3.5 py-2 text-[15px] leading-snug ${you ? "rounded-br-[6px]" : "rounded-bl-[6px]"} ${direction ? "italic" : ""}`}
        style={you ? (faded ? skin.faded : skin.you) : skin.them}
      >
        {direction ? text.trim().slice(1, -1) : text}
      </p>
    </div>
  );
}

function Verdict({ works, label, why, skin }: { works: boolean; label: string; why: string; skin: Skin }) {
  const color = works ? skin.ok : skin.danger;
  return (
    <p className="ml-auto flex max-w-[85%] items-start justify-end gap-1.5 text-right text-[13px] leading-snug" style={{ color: skin.text }}>
      {works ? (
        <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color }} strokeWidth={3} aria-hidden />
      ) : (
        <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color }} aria-hidden />
      )}
      <span>
        <span className="font-bold" style={{ color }}>
          {label}:
        </span>{" "}
        {why}
      </span>
    </p>
  );
}

/* Notes --------------------------------------------------------------------- */

/**
 * The 988 note on Heavy Days settings: always in view (it sticks to the top of
 * the stage as you scroll), and calm. Quiet colors, no alarm, no motion.
 */
function HelpNote({ note, palette }: { note: SayNote; palette: ScenePalette }) {
  const parts = note.text.split(/(988|911)/);
  return (
    <aside
      aria-label={COPY.stage.note.help}
      className="sticky z-30 mb-4 flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 text-[13px] leading-snug backdrop-blur-md sm:text-[14px]"
      style={{
        top: STICKY_TOP,
        background: withAlpha(palette.panel, 0.9),
        border: `1px solid ${palette.line}`,
        boxShadow: SHADOW.rest,
        color: palette.text,
      }}
    >
      <HeartHandshake className="mt-0.5 h-4 w-4 shrink-0" style={{ color: palette.muted }} aria-hidden />
      <p>
        {parts.map((p, k) =>
          p === "988" || p === "911" ? (
            <strong key={k} className="font-bold" style={TABULAR}>
              {p}
            </strong>
          ) : (
            <span key={k}>{p}</span>
          )
        )}
      </p>
    </aside>
  );
}

/** Health, legal and practice notes: one quiet line above the scene. */
function NoteLine({ note, palette }: { note: SayNote; palette: ScenePalette }) {
  const Icon = note.kind === "health" ? Stethoscope : note.kind === "legal" ? Scale : Info;
  return (
    <p className="mx-auto mb-4 flex max-w-xl items-start justify-center gap-2 text-center text-[13px] leading-snug" style={{ color: palette.muted }}>
      <Icon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
      <span>
        <span className="font-semibold" style={{ color: palette.text }}>
          {COPY.stage.note[note.kind]}:
        </span>{" "}
        {note.text}
      </span>
    </p>
  );
}

/* The end ------------------------------------------------------------------- */

/** How it went: a slip of paper on the desk, stamped. */
function Result({ setting }: { setting: SaySetting }) {
  const ref = useLand<HTMLDivElement>();
  return (
    <div ref={ref} className="mx-auto mt-6 max-w-xl">
      <Paper as="section" label={COPY.stage.resultTitle} style={{ transform: "rotate(0.4deg)" }}>
        <div className="flex items-start justify-between gap-3 px-4 py-3.5 sm:px-6">
          <div className="min-w-0">
            <p className="flex items-center gap-1.5 text-[13px] font-bold uppercase tracking-wide" style={{ color: INK.ok }}>
              <Check className="h-4 w-4 shrink-0" strokeWidth={3} aria-hidden />
              {COPY.stage.resultTitle}
            </p>
            <p className="mt-1 text-[15px] leading-snug" style={{ color: PAPER.ink }}>
              {setting.result}
            </p>
          </div>
          <Stamp text={COPY.stage.resultStamp} tone="ok" size="sm" tilt={-7} className="mt-1 shrink-0" />
        </div>
      </Paper>
    </div>
  );
}

/** The words that worked, on a card cut to keep in your wallet. */
function WalletCard({ setting, words }: { setting: SaySetting; words: string[] }) {
  const ref = useLand<HTMLElement>();
  return (
    <figure ref={ref} className="mx-auto mt-6 w-full max-w-[26rem]" aria-label={COPY.stage.wordsTitle}>
      <div
        className="p-1.5"
        style={{
          background: `linear-gradient(135deg, #FFFFFF 0%, ${PAPER.sheet} 55%, ${PAPER.under} 100%)`,
          color: PAPER.ink,
          borderRadius: 16,
          boxShadow: SHADOW.lifted,
          transform: "rotate(-1deg)",
          fontFamily: FONT.text,
        }}
      >
        {/* The cut line: a card you could trim out and keep. */}
        <div className="px-4 pb-3.5 pt-3" style={{ border: `1.5px dashed ${PAPER.rule}`, borderRadius: RADIUS.card + 1 }}>
          <figcaption className="flex items-baseline justify-between gap-3 pb-2" style={{ borderBottom: `1px solid ${PAPER.rule}` }}>
            <span className="text-[17px] font-bold uppercase leading-none tracking-wide" style={{ fontFamily: FONT.display }}>
              {COPY.stage.wordsTitle}
            </span>
            <span className="min-w-0 text-right text-[12px] leading-snug" style={{ color: PAPER.faint }}>
              {setting.title.replace(/^Say It:\s*/i, "")}
            </span>
          </figcaption>
          <ol className="mt-2.5 space-y-2">
            {words.map((w, k) => (
              <li key={k} className="grid grid-cols-[1.25rem_1fr] gap-x-1.5 text-[14px] leading-snug">
                <span className="text-[12px] font-semibold leading-[1.45]" style={{ color: PAPER.faint, ...TABULAR }} aria-hidden>
                  {k + 1}
                </span>
                <span>&ldquo;{w}&rdquo;</span>
              </li>
            ))}
          </ol>
          <p className="mt-3 text-[12px] italic" style={{ color: PAPER.faint }}>
            {COPY.stage.keep}
          </p>
        </div>
      </div>
    </figure>
  );
}

function initials(name: string): string {
  const parts = name.replace(/[^A-Za-z\s.]/g, "").split(/\s+/).filter(Boolean);
  const letters = parts.filter((p) => !/^(Mr|Mrs|Ms|Dr)\.?$/.test(p)).map((p) => p[0]);
  return (letters.slice(0, 2).join("") || name.slice(0, 1)).toUpperCase();
}
