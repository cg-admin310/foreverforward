"use client";

// Friends you've made: who's asking, who's here, and your messages. Typing and
// voice are only for two teens who both said yes. Everyone else has the set phrases.

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { answerFriend, askFriend, endFriend, readMessages, reportFriend, sendMessage, type Message, type Pal } from "@/lib/actions/lula-chat";
import type { PalsHook } from "@/lib/lula/pals";
import type { Friend } from "@/lib/lula/room";
import { useDeck } from "./side";
import { cleanMessage, MAX_MESSAGE, sounding, stopMessage } from "@/lib/lula/words";

const LOST = "That didn't work. Check your connection.";
const quiet = "min-h-11 font-bold underline underline-offset-4";
const small = "min-h-11 rounded-xl px-4 font-bold";
export const REASONS = [["mean", "Being mean"], ["private", "Asked for private info"], ["unsafe", "Made me feel unsafe"], ["other", "Something else"]] as const;

/** Beside a player in your room. */
export function AddFriend({ who, pals, nudge }: { who: Friend; pals: PalsHook; nudge: (h: string) => void }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pal = pals.list.find((p) => p.handle && p.handle === who.handle);
  if (!who.handle || !pals.me) return null;
  if (pal?.kind === "friends") return <span className="font-bold text-[#45F0A0]">Friend</span>;
  if (pal?.kind === "blocked") return <span className="text-[var(--soft)]">Blocked</span>;
  if (pal?.kind !== "asking" && (pal?.kind === "sent" || pals.asked.includes(who.handle))) return <span className="text-[var(--soft)]">Asked</span>;
  return (
    <span className="text-right">
      <button
        type="button"
        disabled={busy}
        className={cn(small, "whitespace-nowrap bg-white text-[var(--ink)]")}
        onClick={async () => {
          setBusy(true);
          const r = await askFriend(who.handle).catch(() => ({ success: false as const, error: LOST }));
          setBusy(false);
          setError(r.success ? null : r.error);
          if (!r.success) return;
          pals.markAsked(who.handle);
          nudge(who.handle);
          void pals.refresh();
        }}
      >
        {pal ? "Say yes" : "Add friend"}
      </button>
      {error && (
        <span role="alert" className="mt-1 block text-sm font-semibold text-[#FFB3A1]">
          {error}
        </span>
      )}
    </span>
  );
}

function useRun(pals: PalsHook, nudge: (h: string) => void) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function run(p: Pal, go: () => Promise<{ success: true } | { success: false; error: string }>) {
    setBusy(true);
    const r = await go().catch(() => ({ success: false as const, error: LOST }));
    setError(r.success ? null : r.error);
    if (p.handle) nudge(p.handle);
    await pals.refresh();
    setBusy(false);
  }
  const alert = error && (
    <p role="alert" className="mt-3 font-semibold text-[#FFB3A1]">
      {error}
    </p>
  );
  return { busy, run, alert };
}

/** Who wants to be friends. It goes first, so it can't be missed. */
export function Asking({ pals, nudge }: { pals: PalsHook; nudge: (h: string) => void }) {
  const { busy, run, alert } = useRun(pals, nudge);
  return (
    <>
      {pals.list.filter((p) => p.kind === "asking").map((p) => (
        <div key={p.id} className="mb-3 rounded-xl border-2 border-[var(--gold)] p-4">
          <p className="text-lg font-bold">{p.name} wants to be friends.</p>
          <p className="mt-1 leading-snug text-[var(--soft)]">Say yes only if you know who they are.</p>
          <div className="mt-3 flex gap-2">
            <button type="button" className="lula-btn" disabled={busy} onClick={() => run(p, () => answerFriend(p.id, true))}>
              Yes
            </button>
            <button type="button" className="lula-btn lula-btn-quiet" disabled={busy} onClick={() => run(p, () => answerFriend(p.id, false))}>
              Not now
            </button>
          </div>
        </div>
      ))}
      {alert}
    </>
  );
}

/** Your friends. `onOpen` starts a conversation. */
export function FriendList({ pals, here, nudge, onOpen }: { pals: PalsHook; /** Handles of who's in the room right now. */ here: string[]; nudge: (h: string) => void; onOpen: (id: string) => void }) {
  const { busy, run, alert } = useRun(pals, nudge);
  const deck = useDeck();
  const of = (k: Pal["kind"]) => pals.list.filter((p) => p.kind === k);
  const friends = of("friends");
  const blocked = of("blocked");
  return (
    <section>
      <h3 className="text-lg font-extrabold">Your friends</h3>
      {friends.length ? (
        <ul className="mt-2 space-y-2">
          {friends.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => onOpen(p.id)} className="flex min-h-14 w-full items-center justify-between gap-3 rounded-xl bg-[var(--panel)] px-4 py-2 text-left">
                <span>
                  <span className="block text-lg font-bold">{p.name}</span>
                  {p.handle && here.includes(p.handle) && <span className="block text-sm text-[#45F0A0]">In this room</span>}
                </span>
                {p.unread > 0 ? <span className="shrink-0 rounded-full bg-[var(--gold)] px-3 py-1 font-extrabold text-[var(--ink)]">{p.unread} new</span> : <span className="shrink-0 text-[var(--soft)]">{p.canType ? "Message" : "Open"}</span>}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-1 leading-relaxed text-[var(--soft)]">Nobody yet. Get in a room together, then press Add friend. {deck ? "Once you're friends, you can call each other over." : "Once you're friends, you can type and talk."}</p>
      )}
      {of("sent").map((p) => (
        <p key={p.id} className="mt-2 flex items-center justify-between gap-3 text-[var(--soft)]">
          Waiting for {p.name} to say yes.
          <button type="button" className={quiet} disabled={busy} onClick={() => run(p, () => endFriend(p.id, false))}>
            Take it back
          </button>
        </p>
      ))}
      {blocked.length > 0 && (
        <details className="mt-3">
          <summary className="min-h-11 cursor-pointer content-center text-[var(--soft)]">Blocked ({blocked.length})</summary>
          {blocked.map((p) => (
            <p key={p.id} className="flex items-center justify-between gap-3">
              {p.name}
              <button type="button" className={quiet} disabled={busy} onClick={() => run(p, () => endFriend(p.id, false))}>
                Unblock
              </button>
            </p>
          ))}
        </details>
      )}
      {alert}
    </section>
  );
}

const EVERY = 5000;
export function Chat({ pal, gone, pals, nudge, onBack }: { pal: Pal; gone: boolean; pals: PalsHook; nudge: (h: string) => void; onBack: () => void }) {
  const [list, setList] = useState<Message[] | null>(null);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [more, setMore] = useState<"" | "menu" | "report" | "sent">("");
  const end = useRef<HTMLDivElement>(null);
  const turn = useRef(0);
  const deck = useDeck();
  const { id, canType, handle } = pal;
  const { refresh, tick } = pals;

  const load = useCallback(async () => {
    const mine = ++turn.current;
    const got = await readMessages(id).catch(() => null);
    if (got && mine === turn.current) setList(got);
  }, [id]);
  // `tick` moves when a friend in the room says something changed.
  useEffect(() => {
    if (!canType) return;
    const go = () => document.visibilityState === "visible" && void load();
    go();
    const t = setInterval(go, EVERY);
    return () => clearInterval(t);
  }, [canType, load, tick]);
  const last = list?.at(-1)?.id ?? 0;
  useEffect(() => {
    const box = end.current?.closest(".overflow-y-auto");
    box?.scrollTo(0, box.scrollHeight);
    // Reading them clears the "new" count.
    if (last) void refresh();
  }, [last, refresh]);

  async function post() {
    const body = cleanMessage(typed);
    const stop = stopMessage(body);
    if (stop) return setError(stop);
    setBusy(true);
    const r = await sendMessage(id, body).catch(() => ({ success: false as const, error: LOST }));
    setBusy(false);
    setError(r.success ? null : r.error);
    // A parent may have just switched it off, or they ended it.
    if (!r.success) return void refresh();
    setTyped("");
    if (handle) nudge(handle);
    await load();
  }
  async function finish(go: () => Promise<{ success: true } | { success: false; error: string }>, then: () => void) {
    setBusy(true);
    const r = await go().catch(() => ({ success: false as const, error: LOST }));
    setBusy(false);
    if (!r.success) return setError(r.error);
    if (handle) nudge(handle);
    then();
    void refresh();
  }

  if (more === "sent")
    return (
      <div>
        <p role="status" className="rounded-xl bg-white p-4 font-semibold text-[var(--ink)]">
          {`We got it, and we blocked ${pal.name} for you. A grown-up at Forever Forward will look. You did the right thing. If you're in danger right now, call 911.`}
        </p>
        <button type="button" className="lula-btn mt-4" onClick={onBack}>
          Back to friends
        </button>
      </div>
    );
  return (
    <div className="flex min-h-full flex-col">
      {/* It stays put, so More is always one tap away. */}
      <div className="sticky top-0 z-10 -mx-1 bg-[var(--deep)] px-1 pb-2">
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="-ml-2 inline-flex min-h-11 items-center gap-2 rounded-lg px-2 text-lg font-extrabold" onClick={onBack}>
          <ArrowLeft className="h-5 w-5" aria-hidden />
          <span className="sr-only">Back to friends, from </span>
          {pal.name}
        </button>
        <button type="button" hidden={gone} className={quiet} aria-expanded={more !== ""} onClick={() => setMore(more ? "" : "menu")}>
          {more ? "Close" : "More"}
        </button>
      </div>
      {!gone && more === "menu" && (
        <div className="mt-2 grid gap-2">
          <button type="button" className={cn(small, "bg-[var(--panel)] text-left")} disabled={busy} onClick={() => finish(() => endFriend(id, false), onBack)}>
            Stop being friends
          </button>
          <button type="button" className={cn(small, "bg-[var(--panel)] text-left")} disabled={busy} onClick={() => finish(() => endFriend(id, true), onBack)}>
            Block {pal.name}
          </button>
          <button type="button" className={cn(small, "bg-[var(--panel)] text-left text-[#FFB3A1]")} onClick={() => setMore("report")}>
            Report a problem
          </button>
          <p className="text-sm text-[var(--soft)]">We don&apos;t tell them which one you picked.</p>
        </div>
      )}
      {!gone && more === "report" && (
        <section className="mt-2 rounded-xl border-2 border-[#FFB3A1] p-4">
          <h3 className="text-lg font-extrabold">What happened?</h3>
          <p className="mt-1 leading-snug text-[var(--soft)]">We&apos;ll get your last 40 messages with {pal.name}, block them, and tell your parent or guardian you reported a problem.</p>
          <div className="mt-3 grid gap-2">
            {REASONS.map(([why, label]) => (
              <button key={why} type="button" disabled={busy} className="min-h-12 rounded-xl bg-white px-4 text-left font-bold text-[var(--ink)]" onClick={() => finish(() => reportFriend(id, why, pal.name), () => setMore("sent"))}>
                {label}
              </button>
            ))}
          </div>
        </section>
      )}
      </div>
      {gone ? (
        <p className="mt-3 rounded-xl bg-[var(--panel)] p-4 leading-relaxed">You two aren&apos;t friends right now, {deck ? "so you can't call each other over." : "so you can't type or talk."}</p>
      ) : !canType ? (
        <p className="mt-3 rounded-xl bg-[var(--panel)] p-4 leading-relaxed">{deck ? "Send each other set phrases, race, or call each other over." : pals.open?.messages === false ? "Typing is closed for everyone right now." : pals.canType ? "You two can't type yet. Both of you need a parent or guardian to switch messages on." : "You two can't type yet. Your parent or guardian can switch messages on from their account."}{!deck && " You still have the set phrases when you're in a room."}</p>
      ) : (
        <>
          <ul className="mt-3 flex flex-1 flex-col justify-end gap-2" aria-live="polite" aria-label={`Messages with ${pal.name}`}>
            {list?.length === 0 && <li className="leading-relaxed text-[var(--soft)]">Say hi to {pal.name}. Keep your real name, school and address to yourself. Messages go away after 30 days. If one of you reports a problem, a grown-up here can read them.</li>}
            {list?.map((m) => (
              <li key={m.id} className={cn("max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-2 text-lg leading-snug [overflow-wrap:anywhere]", m.mine ? "self-end bg-white text-[var(--ink)]" : "self-start bg-[var(--panel)]")}>
                <span className="sr-only">{m.mine ? "You: " : `${pal.name}: `}</span>
                {m.body}
              </li>
            ))}
          </ul>
          {list?.slice(-12).some((m) => sounding(m.body)) && (
            <div role="note" className="mt-3 rounded-xl bg-[#45F0A0] p-4 text-[var(--ink)]">
              <p className="font-extrabold">If someone&apos;s hurting, you don&apos;t have to fix it alone.</p>
              <p className="mt-1 leading-snug">
                <a href="tel:988" className="font-bold underline">Call</a> or <a href="sms:988" className="font-bold underline">text 988</a> any time, free. Tell a grown-up you trust. In danger right now? Call 911.
              </p>
            </div>
          )}
          <form method="post"
            className="sticky bottom-0 mt-3 bg-[var(--deep)] pb-1 pt-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!busy) void post();
            }}
          >
            {error && (
              <p role="alert" className="mb-2 font-semibold text-[#FFB3A1]">
                {error}
              </p>
            )}
            <div className="flex gap-2">
              <input
                aria-label={`Message ${pal.name}`}
                placeholder="Message"
                value={typed}
                maxLength={MAX_MESSAGE}
                autoComplete="off"
                onChange={(e) => (setTyped(e.target.value), setError(null))}
                className="min-h-12 min-w-0 flex-1 rounded-xl bg-white px-4 text-lg text-[var(--ink)]"
              />
              <button type="submit" aria-label="Send" className="lula-btn" disabled={busy || !typed.trim()}>
                <Send className="h-5 w-5" aria-hidden />
              </button>
            </div>
          </form>
          <div ref={end} />
        </>
      )}
      {!canType && more && error && (
        <p role="alert" className="mt-3 font-semibold text-[#FFB3A1]">
          {error}
        </p>
      )}
    </div>
  );
}
