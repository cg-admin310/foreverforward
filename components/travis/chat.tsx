"use client";

// The chat both sides share: messages, what Travis is doing, a box to type in.
// Drafts (staff) and saved answers (intake) are drawn by whoever uses it.

import { useEffect, useImperativeHandle, useRef, useState, type Ref } from "react";
import { ArrowUp } from "lucide-react";
import { Markdown } from "@/components/network/markdown";
import type { ChatMessage, TravisEvent } from "@/lib/travis/types";
import { streamTravis } from "./stream";

export interface TravisChatHandle {
  /** Sends this as if they'd typed it. */
  send: (text: string) => void;
}

export function TravisChat({
  ref,
  draft: startWith = "",
  endpoint,
  body,
  initial,
  suggestions,
  intro,
  placeholder,
  onEvent,
  below,
  sendHistory = false,
  maxLength = 5000,
  name = "Travis",
}: {
  ref?: Ref<TravisChatHandle>;
  /** Put in the box to start with. They still press send. */
  draft?: string;
  endpoint: string;
  body?: object;
  initial: ChatMessage[];
  suggestions: string[];
  /** What the empty chat says. */
  intro: React.ReactNode;
  placeholder: string;
  onEvent?: (e: TravisEvent) => void;
  /** Drawn under the last message, inside the scroll area. */
  below?: React.ReactNode;
  /** Send the conversation along, for a chat the server doesn't keep. */
  sendHistory?: boolean;
  maxLength?: number;
  /** Who they're talking with. */
  name?: string;
}) {
  const [messages, setMessages] = useState<ChatMessage[]>(initial);
  const [draft, setDraft] = useState(startWith);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, status, error, below]);

  async function send(text: string) {
    const message = text.trim();
    if (!message || busy) return;
    setBusy(true);
    setError(null);
    setDraft("");
    setStatus("Thinking");
    const before = messages;
    setMessages([...before, { role: "user", content: message }]);
    let reply = "";
    await streamTravis(endpoint, { ...body, message, ...(sendHistory && { history: before.slice(-12).map((m) => ({ role: m.role, content: m.content.slice(0, 4000) })) }) }, (e) => {
      if (e.t === "text") {
        reply += e.d;
        setStatus(null);
        setMessages([...before, { role: "user", content: message }, { role: "assistant", content: reply }]);
      } else if (e.t === "status") setStatus(e.d);
      else if (e.t === "error") {
        setError(e.d);
        // Nothing came back: give them their words to try again.
        if (!reply) {
          setMessages(before);
          setDraft(message);
        }
      }
      onEvent?.(e);
    }, name);
    setStatus(null);
    setBusy(false);
    box.current?.focus();
  }

  useImperativeHandle(ref, () => ({ send }));

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div ref={scroller} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4" role="log" aria-label={`Chat with ${name}`}>
        {messages.length === 0 && (
          <div>
            <div className="text-[15px] leading-relaxed text-[#0F1E45]">{intro}</div>
            <ul className="mt-4 space-y-2">
              {suggestions.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    onClick={() => send(s)}
                    disabled={busy}
                    className="min-h-11 w-full rounded-lg border border-[#CBD2E3] bg-white px-3 py-2 text-left text-sm text-[#0F1E45] hover:border-[#F2A93B] hover:bg-[#FEF4E2]"
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <p key={i} className="w-fit max-w-[calc(100%-2rem)] whitespace-pre-wrap [overflow-wrap:anywhere] rounded-2xl rounded-br-sm bg-[#0F1E45] px-4 py-2.5 text-[15px] leading-relaxed text-white [margin-inline-start:auto]">
              {m.content}
            </p>
          ) : (
            <div key={i} className="mr-4 text-[15px] leading-relaxed text-[#0F1E45]">
              <Markdown text={m.content} />
            </div>
          )
        )}
        {below}
        <div aria-live="polite">
          {status && (
            <p className="flex items-center gap-2 text-sm text-[var(--ff-muted)]">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[#F2A93B] motion-reduce:animate-none" />
              {status}…
            </p>
          )}
          {error && <p className="rounded-lg bg-[#FDECEA] px-3 py-2 text-sm text-[#8C1D18]">{error}</p>}
        </div>
      </div>
      <form method="post"
        onSubmit={(e) => {
          e.preventDefault();
          send(draft);
        }}
        className="flex items-end gap-2 border-t border-[#CBD2E3] p-3"
      >
        <label className="sr-only" htmlFor="travis-message">
          Message {name}
        </label>
        <textarea
          id="travis-message"
          ref={box}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault();
              send(draft);
            }
          }}
          rows={Math.min(6, Math.max(1, draft.split("\n").length, Math.ceil(draft.length / 42)))}
          maxLength={maxLength}
          placeholder={placeholder}
          className="min-h-11 flex-1 resize-none rounded-lg border border-[#CBD2E3] bg-white px-3 py-2.5 text-[15px] text-[#0F1E45] placeholder:text-[var(--ff-subtle)] focus:border-[#0F1E45] focus:outline-none focus:ring-2 focus:ring-[#0F1E45]/20"
        />
        <button
          type="submit"
          disabled={busy || !draft.trim()}
          aria-label="Send"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#F2A93B] text-[#0F1E45] hover:bg-[#FFC85C] disabled:opacity-40"
        >
          <ArrowUp className="h-5 w-5" />
        </button>
      </form>
    </div>
  );
}
