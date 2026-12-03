"use client";

// The inbox as a plain, keyboard-friendly list and reader. Same messages,
// same checks, same sorting as the 3D phone.

import { AtSign, ChevronLeft, Link2, ShieldCheck, Trash2, Zap } from "lucide-react";
import { SceneButton } from "../shared";
import type { ScenePalette, SceneBrand } from "../theme";
import { channelLabel, markPressure, pressureResult, type Channel, type Message } from "./model";
import { COPY } from "./copy";
import type { FakeViewProps } from "./index";

export function channelColor(channel: Channel, palette: ScenePalette, brand: SceneBrand): string {
  return channel === "text" ? palette.ok : channel === "dm" ? palette.signal : brand.primary;
}

export function initialOf(m: Message): string {
  return m.from.startsWith("+") ? "#" : m.from.charAt(0).toUpperCase();
}

export function FakeFlat(props: FakeViewProps) {
  const { messages, openId, sorted, palette, brand, locked, clockShown, onOpen } = props;
  const open = openId ? messages.find((m) => m.id === openId) ?? null : null;

  return (
    <div
      // Room at the top for the challenge clock, which sits in the stage's top-right corner.
      className={`grid gap-4 p-3 sm:p-4 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] ${clockShown ? "pt-24 sm:pt-24" : ""}`}
      style={{ background: palette.bg }}
    >
      <div
        className={`rounded-2xl border p-2 ${open ? "hidden md:block" : ""}`}
        style={{ borderColor: palette.line, background: palette.panel }}
      >
        <p className="px-2 pb-2 pt-1 text-base font-bold" style={{ color: palette.text }}>
          Inbox
        </p>
        <ul className="space-y-1">
          {messages.map((m) => {
            const v = sorted[m.id];
            const on = m.id === openId;
            return (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => onOpen(m.id)}
                  disabled={locked}
                  aria-current={on ? "true" : undefined}
                  className="flex w-full items-start gap-2.5 rounded-xl px-2 py-2 text-left disabled:cursor-not-allowed"
                  style={{ background: on ? palette.raised : "transparent", opacity: v && !on ? 0.6 : 1 }}
                >
                  <span
                    className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold"
                    style={{ borderColor: channelColor(m.channel, palette, brand), color: palette.text }}
                    aria-hidden
                  >
                    {initialOf(m)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline gap-2">
                      <span className="min-w-0 flex-1 truncate text-sm font-semibold" style={{ color: palette.text }}>
                        {m.from}
                      </span>
                      <span className="shrink-0 text-xs" style={{ color: palette.muted }}>
                        {m.time}
                      </span>
                    </span>
                    <span className="block truncate text-xs" style={{ color: palette.muted }}>
                      <span className="sr-only">{channelLabel(m)}. </span>
                      {m.subject ?? m.body}
                    </span>
                    {v && (
                      <span
                        className="mt-1 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={{ background: palette.raised, color: v === "fake" ? palette.danger : palette.ok }}
                      >
                        Sorted as {v}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div
        className={`min-w-0 rounded-2xl border p-4 ${open ? "" : "hidden md:block"}`}
        style={{ borderColor: palette.line, background: palette.panel }}
      >
        {open ? (
          <Reader {...props} message={open} />
        ) : (
          <p className="text-sm" style={{ color: palette.muted }}>
            {locked ? "Start the clock to open your inbox." : "Pick a message to open it."}
          </p>
        )}
      </div>
    </div>
  );
}

function Reader({
  message: m,
  messages,
  sorted,
  senderShown,
  linkShown,
  pressureShown,
  palette,
  brand,
  locked,
  sortHeld,
  challenge,
  missed,
  onOpen,
  onSender,
  onLink,
  onPressure,
  onSort,
  onNext,
}: FakeViewProps & { message: Message }) {
  const v = sorted[m.id];
  const showPressure = !!pressureShown[m.id] || !!v;
  const parts = showPressure ? markPressure(m.body, m.pressure) : [{ text: m.body, hot: false }];
  // A message sorted wrong first on a challenge run still reads "Not quite".
  const right = v ? (v === "fake") === m.fake && !missed[m.id] : null;
  const chat = m.channel !== "email";
  const left = messages.filter((x) => !sorted[x.id]).length;

  return (
    <article aria-labelledby={`msg-${m.id}`} className="space-y-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onOpen(null)}
          className="inline-flex items-center gap-1 rounded-md px-1.5 py-1 text-sm font-semibold"
          style={{ color: palette.signal }}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
          Inbox
        </button>
        <span className="ml-auto text-xs" style={{ color: palette.muted }}>
          {channelLabel(m)}, {m.time}
        </span>
      </div>

      <div className="flex items-start gap-3">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 font-bold"
          style={{ borderColor: channelColor(m.channel, palette, brand), color: palette.text }}
          aria-hidden
        >
          {initialOf(m)}
        </span>
        <div className="min-w-0">
          <h4 id={`msg-${m.id}`} className="text-lg font-bold leading-tight" style={{ color: palette.text }}>
            {m.from}
          </h4>
          {senderShown[m.id] ? (
            <p className="mt-0.5 break-words font-mono text-sm" style={{ color: palette.signal }}>
              {m.address}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => onSender(m.id)}
              disabled={locked}
              className="mt-0.5 inline-flex items-center gap-1 text-sm underline underline-offset-2"
              style={{ color: palette.muted }}
            >
              <AtSign className="h-3.5 w-3.5" aria-hidden />
              Check the real address
            </button>
          )}
        </div>
      </div>

      {m.subject && (
        <p className="text-base font-bold" style={{ color: palette.text }}>
          {m.subject}
        </p>
      )}

      <p
        className={chat ? "max-w-[46ch] rounded-2xl rounded-tl-sm px-3.5 py-2.5 text-[15px] leading-relaxed" : "text-[15px] leading-relaxed"}
        style={{ background: chat ? palette.raised : "transparent", color: palette.text }}
      >
        {parts.map((p, i) =>
          p.hot ? (
            <mark
              key={i}
              className="rounded px-0.5"
              style={{ background: palette.danger, color: palette.bg }}
            >
              {p.text}
            </mark>
          ) : (
            <span key={i}>{p.text}</span>
          )
        )}
      </p>

      {m.link && (
        <div className="space-y-1">
          <button
            type="button"
            onMouseEnter={() => onLink(m.id)}
            onFocus={() => onLink(m.id)}
            onClick={() => onLink(m.id)}
            disabled={locked}
            className="inline-flex max-w-full items-center gap-1.5 break-all rounded-lg border px-3 py-1.5 text-left text-sm font-semibold underline underline-offset-2"
            style={{ borderColor: palette.signal, color: palette.signal }}
          >
            <Link2 className="h-4 w-4 shrink-0" aria-hidden />
            {m.link.text}
          </button>
          {linkShown[m.id] ? (
            <p className="text-sm" style={{ color: palette.muted }}>
              Really goes to{" "}
              <span className="break-all font-mono" style={{ color: palette.text }}>
                {m.link.goesTo}
              </span>
            </p>
          ) : (
            <p className="text-xs" style={{ color: palette.muted }}>
              On a real phone, hover or press and hold a link to preview it. Here, it&apos;s safe to tap.
            </p>
          )}
        </div>
      )}

      {!v && (
        <div className="space-y-3 border-t pt-3" style={{ borderColor: palette.line }}>
          {/* Left out of a challenge run, where the member reads the message cold. */}
          {!challenge && (
            <div>
              <SceneButton palette={palette} onClick={() => onPressure(m.id)} disabled={locked || pressureShown[m.id]}>
                <Zap className="h-4 w-4" aria-hidden />
                Spot the pressure
              </SceneButton>
              {pressureShown[m.id] && (
                <p className="mt-1.5 text-sm" style={{ color: palette.muted }}>
                  {pressureResult(m)}
                </p>
              )}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-semibold" style={{ color: palette.text }}>
              Sort it:
            </span>
            <SceneButton palette={palette} onClick={() => onSort(m.id, "real")} disabled={locked || sortHeld}>
              <ShieldCheck className="h-4 w-4" aria-hidden />
              Real
            </SceneButton>
            <SceneButton palette={palette} onClick={() => onSort(m.id, "fake")} disabled={locked || sortHeld}>
              <Trash2 className="h-4 w-4" aria-hidden />
              Fake
            </SceneButton>
          </div>
          {sortHeld && (
            <p className="text-sm" style={{ color: palette.muted }}>
              {COPY.predictFirst}
            </p>
          )}
        </div>
      )}

      {v && (
        <div className="space-y-2 border-t pt-3" style={{ borderColor: palette.line }}>
          <p className="font-bold" style={{ color: right ? palette.ok : palette.danger }}>
            {right ? "Good call" : "Not quite"}: it&apos;s {m.fake ? "fake" : "real"}.
          </p>
          <p className="text-sm" style={{ color: palette.muted }}>
            {m.safeMove}
          </p>
          {!locked && (
            <SceneButton palette={palette} tone="primary" onClick={onNext}>
              {left > 0 ? "Next message" : "See how you did"}
            </SceneButton>
          )}
        </div>
      )}
    </article>
  );
}
