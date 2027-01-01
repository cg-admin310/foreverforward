"use client";

// Meeting friends: the room code, the set phrases, voice, and asking for help.
// What two friends type to each other is in chat.tsx.

import Link from "next/link";
import { useEffect, useState } from "react";
import { Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { joinRoom, leaveRoom, openRoom, reportRoom } from "@/lib/actions/lula";
import { PHRASES } from "@/lib/lula/catalog";
import { AddFriend, Asking, Chat, FriendList, REASONS } from "@/components/lula/center/chat";
import type { PalsHook } from "@/lib/lula/pals";
import { rememberRoom, savedRoom, type Friend, type RoomStatus } from "@/lib/lula/room";
import { MEET_TEXT, type Meet } from "@/lib/lula/family";
import type { Pal } from "@/lib/actions/lula-chat";
import type { Voice } from "@/lib/lula/voice";
import { WHERE } from "@/lib/lula/world";
import { useDeck } from "./side";

export function useRoomCode(): [string | null, (c: string | null) => void] {
  const [code, setCode] = useState<string | null>(null);
  // Read after the page loads: the server can't see this tab's storage.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => setCode(savedRoom()), []);
  return [code, (c) => (rememberRoom(c), setCode(c))];
}

export function Phrases({ onPick }: { onPick: (k: number) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      {PHRASES.map((p, k) => (
        <button key={p} type="button" className="min-h-14 rounded-xl bg-white px-3 font-bold text-[var(--ink)]" onClick={() => onPick(k)}>
          {p}
        </button>
      ))}
    </div>
  );
}

/** Your mic, one tap away. It only shows once you've joined voice. */
export function TalkButton({ voice }: { voice: Voice }) {
  if (voice.status !== "on") return null;
  return (
    <button type="button" aria-pressed={voice.talking} onClick={() => voice.talk(!voice.talking)} className={cn("inline-flex min-h-11 items-center gap-2 rounded-xl bg-[var(--deep)] px-3.5 text-sm font-bold", voice.talking && "bg-[#45F0A0] text-[var(--ink)]")}>
      {voice.talking ? <Mic className="h-5 w-5" aria-hidden /> : <MicOff className="h-5 w-5" aria-hidden />}
      {voice.talking ? "Mic on" : "Mic off"}
    </button>
  );
}

function VoiceBox({ voice, canTalk, pals, here }: { voice: Voice; canTalk: boolean; pals: PalsHook; here: string[] }) {
  if (pals.open?.voice === false) return <p className="mt-6 rounded-xl bg-[var(--panel)] p-4 leading-relaxed">Voice is closed for everyone right now. You still have the set phrases.</p>;
  if (!canTalk)
    return (
      <p className="mt-6 rounded-xl bg-[var(--panel)] p-4 leading-relaxed">
        Voice is off for you. Your parent or guardian can switch it on from their account.
      </p>
    );
  // Staying on the line while a friend steps out is fine. Starting needs somebody to talk to.
  if (!pals.list.some((p) => pals.talkers.includes(p.id) && here.includes(p.handle!)) && voice.status === "off")
    return <p className="mt-6 rounded-xl bg-[var(--panel)] p-4 leading-relaxed">Voice is for friends. When a friend with voice switched on is in this room, you can talk.</p>;
  return (
    <section className="mt-6 rounded-xl bg-[var(--panel)] p-4">
      <h3 className="text-lg font-extrabold">Voice with friends</h3>
      {voice.status === "on" ? (
        <>
          <p className="mt-1 text-[var(--soft)]" aria-live="polite">
            {voice.count ? `${voice.count} friend${voice.count === 1 ? "" : "s"} can hear you when your mic is on.` : "None of your friends here have joined voice yet."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={cn("lula-btn", voice.talking && "[--edge:#1f9a63] [--face:#45F0A0]")} aria-pressed={voice.talking} onClick={() => voice.talk(!voice.talking)}>
              {voice.talking ? <Mic className="h-5 w-5" aria-hidden /> : <MicOff className="h-5 w-5" aria-hidden />}
              {voice.talking ? "Mic is on" : "Turn mic on"}
            </button>
            <button type="button" className="lula-btn lula-btn-quiet" aria-pressed={voice.hushed} onClick={() => voice.hush(!voice.hushed)}>
              {voice.hushed ? <VolumeX className="h-5 w-5" aria-hidden /> : <Volume2 className="h-5 w-5" aria-hidden />}
              {voice.hushed ? "Hear them" : "Mute everyone"}
            </button>
            <button type="button" className="lula-btn lula-btn-quiet" onClick={voice.leave}>
              Leave voice
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="mt-1 leading-relaxed text-[var(--soft)]">Only your friends in this room hear you. Your mic starts off. Nothing is recorded. Keep your real name, school and address to yourself.</p>
          <button type="button" className="lula-btn mt-3" disabled={voice.status === "joining"} onClick={voice.join}>
            {voice.status === "joining" ? "Joining…" : "Join voice"}
          </button>
        </>
      )}
      {voice.error && (
        <p role="alert" className="mt-3 font-semibold text-[#FFB3A1]">
          {voice.error}
        </p>
      )}
    </section>
  );
}

function Report({ code, friends, onSent }: { code: string; friends: Friend[]; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [who, setWho] = useState("");
  // Kept from when they picked, in case that player leaves before this is sent.
  const [one, setOne] = useState<Friend | null>(null);
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  if (state === "sent")
    return (
      <p role="status" className="mt-6 rounded-xl bg-white p-4 font-semibold text-[var(--ink)]">
        We got it, and a grown-up at Forever Forward will look. You did the right thing. If you&apos;re in danger right now, call 911.
      </p>
    );
  if (!open)
    return (
      <button type="button" className="mt-6 min-h-11 font-bold text-[#FFB3A1] underline underline-offset-4" onClick={() => setOpen(true)}>
        Report a problem
      </button>
    );
  return (
    <section className="mt-6 rounded-xl border-2 border-[#FFB3A1] p-4">
      <h3 className="text-lg font-extrabold">What happened?</h3>
      <label htmlFor="report-who" className="mt-3 block font-semibold">
        Who?
      </label>
      <select id="report-who" value={who} onChange={(e) => (setWho(e.target.value), setOne(friends.find((f) => f.id === e.target.value) ?? null))} className="mt-1 min-h-12 w-full rounded-xl bg-white px-3 font-semibold text-[var(--ink)]">
        <option value="">Everyone</option>
        {(one && !friends.some((f) => f.id === one.id) ? [...friends, one] : friends).map((f) => (
          <option key={f.id} value={f.id}>
            {f.name}
          </option>
        ))}
      </select>
      <div className="mt-3 grid gap-2">
        {REASONS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            disabled={state === "busy"}
            className="min-h-12 rounded-xl bg-white px-4 text-left font-bold text-[var(--ink)]"
            onClick={async () => {
              setState("busy");
              const r = await reportRoom(code, id, one?.name ?? "Everyone", one?.handle).catch(() => ({ success: false as const, error: "That didn't send. Please tell a grown-up you trust." }));
              if (r.success) {
                setState("sent");
                onSent();
              } else {
                setState("idle");
                setError(r.error);
              }
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-3 font-semibold text-[#FFB3A1]">
          {error}
        </p>
      )}
    </section>
  );
}

/** One conversation. It holds on to who it's with, for when they're gone from the list. */
function Conversation({ pal, ...rest }: { pal: Pal | undefined; pals: PalsHook; nudge: (h: string) => void; onBack: () => void }) {
  const [was] = useState(pal);
  const who = pal ?? (was && { ...was, canType: false, handle: null });
  return who ? <Chat pal={who} gone={!pal} {...rest} /> : null;
}

/** On the button that opens friends: something's waiting. */
export const Waiting = ({ n }: { n: number }) => (n ? <span className="rounded-full bg-[var(--gold)] px-2 text-[var(--ink)]">{n} new</span> : null);

export function FriendsPanel({ meet: atFirst, canTalk, code, setCode, status, friends, here, voice, pals: every, nudge }: { meet: Meet; canTalk: boolean; code: string | null; setCode: (c: string | null) => void; status: RoomStatus; friends: Friend[]; here: string; voice: Voice; pals: PalsHook; nudge: (h: string) => void }) {
  const deck = useDeck();
  // The same names here as over their heads.
  const pals = { ...every, list: every.list.map((p) => ({ ...p, name: friends.find((f) => f.handle && f.handle === p.handle)?.name ?? p.name })) };
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const meet = pals.meet ?? atFirst;
  const handles = friends.map((f) => f.handle);
  const pal = pals.list.find((p) => p.id === open && p.kind === "friends");
  async function enter(run: () => Promise<{ success: true; data: string } | { success: false; error: string }>) {
    setBusy(true);
    setError(null);
    const r = await run().catch(() => ({ success: false as const, error: "That didn't work. Check your connection." }));
    setBusy(false);
    if (r.success) setCode(r.data);
    else setError(r.error);
  }
  if (meet !== "ok")
    return (
      <div className="space-y-4 text-lg leading-relaxed">
        <p>{MEET_TEXT[meet]}</p>
        <p>Everything else here is yours to explore, no account needed.</p>
        {meet === "account" && (
          <Link href="/lula/family" className="lula-btn">
            Show a grown-up
          </Link>
        )}
      </div>
    );
  // The key keeps "We got it" on screen after a report takes them off the list.
  if (open) return <Conversation key={open} pal={pal} pals={pals} nudge={nudge} onBack={() => setOpen(null)} />;
  if (code)
    return (
      <div>
        <Asking pals={pals} nudge={nudge} />
        <p className="text-[var(--soft)]">Room code. Only share it with people you know.</p>
        <p className="lula-shout mt-2 select-text rounded-xl bg-white py-4 text-center text-4xl tracking-widest text-[var(--ink)]">{code}</p>
        <p className="mt-3 font-semibold" aria-live="polite">
          {status === "in" ? (friends.length ? "In the room:" : "You're in. Nobody else is here yet.") : status === "lost" ? "Lost the connection. Trying again…" : status === "ended" ? "This room is closed for you now. It ran out of time, your place went to someone else while you were away, or your parent or guardian switched friends off." : "Connecting…"}
        </p>
        <ul className="mt-2 space-y-1 text-lg">
          {friends.map((f) => (
            <li key={f.id} className="flex min-h-11 items-center justify-between gap-3">
              <span>
                {f.name}
                {f.at !== here && WHERE[f.at] && <span className="text-[var(--soft)]"> is {WHERE[f.at]}</span>}
              </span>
              <AddFriend who={f} pals={pals} nudge={nudge} />
            </li>
          ))}
        </ul>
        {status !== "ended" && !deck && <VoiceBox voice={voice} canTalk={pals.canTalk ?? canTalk} pals={pals} here={handles} />}
        <div className="mt-6">
          <FriendList pals={pals} here={handles} nudge={nudge} onOpen={setOpen} />
        </div>
        <div className="flex flex-wrap items-center gap-x-6">
          <button type="button" className="lula-btn lula-btn-quiet mt-6" onClick={() => (void leaveRoom(code).catch(() => {}), setCode(null))}>
            Leave the room
          </button>
          <Report code={code} friends={friends} onSent={voice.leave} />
        </div>
        <p className="mt-5 text-sm leading-relaxed text-[var(--soft)]">The room follows you everywhere in {deck ? "the city" : "the Center"}.{deck && " Everybody here is a Sky Deck kid."} It closes after 4 hours.</p>
      </div>
    );
  return (
    <div className="space-y-6">
      <Asking pals={pals} nudge={nudge} />
      <button type="button" className="lula-btn w-full" disabled={busy} onClick={() => enter(openRoom)}>
        Open a room
      </button>
      <form method="post"
        onSubmit={(e) => {
          e.preventDefault();
          void enter(() => joinRoom(typed));
        }}
      >
        <label className="font-bold" htmlFor="room-code">
          Got a code?
        </label>
        <div className="mt-2 flex gap-2">
          <input id="room-code" value={typed} onChange={(e) => setTyped(e.target.value.toUpperCase())} maxLength={7} autoComplete="off" autoCapitalize="characters" className="min-h-12 min-w-0 flex-1 rounded-xl bg-white px-4 text-xl font-bold uppercase tracking-widest text-[var(--ink)]" />
          <button type="submit" className="lula-btn" disabled={busy || typed.length < 6}>
            Join
          </button>
        </div>
      </form>
      {error && (
        <p role="alert" className="font-semibold text-[#FFB3A1]">
          {error}
        </p>
      )}
      <p className="text-sm leading-relaxed text-[var(--soft)]">Friends see your player name, your look and your SOLO. Never your real name.{deck && " Only Sky Deck kids can join your room."}</p>
      <FriendList pals={pals} here={handles} nudge={nudge} onOpen={setOpen} />
    </div>
  );
}
