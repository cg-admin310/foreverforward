"use client";

// The inbox as a plain, keyboard-friendly list and reader. Same messages,
// same checks, same sorting as the 3D phone. The sorting buttons sit in the
// bar on the stage (SceneFrame's actions), so they're in the same place in
// both views; the reader keeps the checks that belong to the message itself
// (the sender, the link) and says the verdict once.

import { AtSign, Check, ChevronLeft, Link2, X } from "lucide-react";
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

const coarse = "[@media(pointer:coarse)]:min-h-11";

export function FakeFlat(props: FakeViewProps) {
  const { messages, openId, palette, locked, clockShown } = props;
  const open = openId ? messages.find((m) => m.id === openId) ?? null : null;

  return (
    <div
      // Room at the top for the challenge clock, which sits in the stage's top-right corner.
      className={`grid gap-4 p-3 sm:p-4 md:grid-cols-[minmax(0,300px)_minmax(0,1fr)] ${clockShown ? "pt-36 sm:pt-28" : ""}`}
      style={{ background: palette.bg }}
    >
      <div
        className={`rounded-2xl border p-2 ${open ? "hidden md:block" : ""}`}
        style={{ borderColor: palette.line, background: palette.panel }}
      >
        <p className="px-2 pb-2 pt-1 text-base font-bold" style={{ color: palette.text }}>
          Inbox
        </p>
        <MessageList {...props} />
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

/** The inbox as buttons: the Diagram's list, and the 3D view's list beside the phone. */
export function MessageList({ messages, openId, sorted, missed, palette, brand, locked, onOpen }: FakeViewProps) {
  return (
    <ul className="space-y-1">
      {messages.map((m) => {
        const v = sorted[m.id];
        const on = m.id === openId;
        const firstTry = v && !missed[m.id];
        return (
          <li key={m.id}>
            <button
              type="button"
              onClick={() => onOpen(m.id)}
              disabled={locked}
              aria-current={on ? "true" : undefined}
              className="flex w-full items-start gap-2.5 rounded-xl px-2 py-2 text-left focus-visible:outline focus-visible:outline-2 disabled:cursor-not-allowed"
              style={{ background: on ? palette.raised : "transparent", opacity: v && !on ? 0.7 : 1, outlineColor: palette.signal }}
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
                <span className="line-clamp-2 text-[13px] leading-snug" style={{ color: palette.muted }}>
                  <span className="sr-only">{channelLabel(m)}. </span>
                  {m.subject ?? m.body}
                </span>
                {v && (
                  <span
                    className="mt-1 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold"
                    style={{ background: palette.raised, color: v === "fake" ? palette.danger : palette.ok }}
                  >
                    {v === "fake" ? <X className="h-3 w-3" aria-hidden /> : <Check className="h-3 w-3" aria-hidden />}
                    Sorted as {v}
                    {firstTry ? "" : ", second look"}
                  </span>
                )}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

/** One message, readable at any size: who sent it (and who really did), the words, the link and where it goes. */
export function Reader({
  message: m,
  sorted,
  senderShown,
  linkShown,
  pressureShown,
  palette,
  brand,
  locked,
  missed,
  onOpen,
  onSender,
  onLink,
}: FakeViewProps & { message: Message }) {
  const v = sorted[m.id];
  const showPressure = !!pressureShown[m.id] || !!v;
  const parts = showPressure ? markPressure(m.body, m.pressure) : [{ text: m.body, hot: false }];
  // A message sorted wrong first still says so.
  const right = v ? (v === "fake") === m.fake && !missed[m.id] : null;
  const chat = m.channel !== "email";

  return (
    <article aria-labelledby={`msg-${m.id}`} className="space-y-4">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onOpen(null)}
          className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-sm font-semibold focus-visible:outline focus-visible:outline-2 ${coarse}`}
          style={{ color: palette.signal, borderColor: palette.line, outlineColor: palette.signal }}
        >
          <ChevronLeft className="h-4 w-4" aria-hidden />
          Back to the inbox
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
              <span className="sr-only">Real address: </span>
              {m.address}
            </p>
          ) : (
            <button
              type="button"
              onClick={() => onSender(m.id)}
              disabled={locked}
              className={`mt-0.5 inline-flex items-center gap-1 text-sm underline underline-offset-2 focus-visible:outline focus-visible:outline-2 ${coarse}`}
              style={{ color: palette.text, outlineColor: palette.signal }}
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
            <mark key={i} className="rounded px-0.5 font-semibold underline decoration-2 underline-offset-2" style={{ background: palette.danger, color: palette.bg }}>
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
            onClick={() => onLink(m.id)}
            disabled={locked}
            className={`inline-flex max-w-full items-center gap-1.5 break-all rounded-lg border px-3 py-1.5 text-left text-sm font-semibold underline underline-offset-2 focus-visible:outline focus-visible:outline-2 ${coarse}`}
            style={{ borderColor: palette.signal, color: palette.signal, outlineColor: palette.signal }}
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
            <p className="text-sm" style={{ color: palette.muted }}>
              On a real phone, press and hold a link to preview it. Here, it&apos;s safe to tap.
            </p>
          )}
        </div>
      )}

      {!v && pressureShown[m.id] && (
        <p className="text-sm" style={{ color: palette.muted }}>
          {pressureResult(m)}
        </p>
      )}

      {v && (
        <p className="flex items-center gap-1.5 border-t pt-3 font-bold" style={{ borderColor: palette.line, color: right ? palette.ok : palette.danger }}>
          {right ? <Check className="h-4 w-4" aria-hidden /> : <X className="h-4 w-4" aria-hidden />}
          {right ? `Good call: ${COPY.verdict.right(m.fake)}` : COPY.verdict.later(m.fake)}
        </p>
      )}
    </article>
  );
}
