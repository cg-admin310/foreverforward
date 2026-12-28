"use client";

// Meeting friends: the room code, the set phrases, voice, and asking for help.

import { useEffect, useState } from "react";
import { Mic, MicOff, Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";
import { joinRoom, openRoom, reportRoom } from "@/lib/actions/lula";
import { PHRASES } from "@/lib/lula/catalog";
import { rememberRoom, savedRoom, type Friend, type RoomStatus } from "@/lib/lula/room";
import { MEET_TEXT, type Meet } from "@/lib/lula/family";
import type { Voice } from "@/lib/lula/voice";
import { WHERE } from "@/lib/lula/world";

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

function VoiceBox({ voice, canTalk }: { voice: Voice; canTalk: boolean }) {
  if (!canTalk)
    return (
      <p className="mt-6 rounded-xl bg-[var(--panel)] p-4 leading-relaxed">
        Voice is off for you. Your parent or guardian can switch it on from their account.
      </p>
    );
  return (
    <section className="mt-6 rounded-xl bg-[var(--panel)] p-4">
      <h3 className="text-lg font-extrabold">Voice</h3>
      {voice.status === "on" ? (
        <>
          <p className="mt-1 text-[var(--soft)]" aria-live="polite">
            {voice.count ? `${voice.count} other${voice.count === 1 ? "" : "s"} in voice.` : "Nobody else has joined voice yet."}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" className={cn("lula-btn", voice.talking && "bg-[#45F0A0]")} aria-pressed={voice.talking} onClick={() => voice.talk(!voice.talking)}>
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
          <p className="mt-1 leading-relaxed text-[var(--soft)]">Your mic starts off. Nothing is recorded. Keep your real name, school and address to yourself.</p>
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

const REASONS = [["mean", "Being mean"], ["private", "Asked for private info"], ["unsafe", "Made me feel unsafe"], ["other", "Something else"]] as const;
function Report({ code, friends, onSent }: { code: string; friends: Friend[]; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [who, setWho] = useState("Everyone");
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
      <select id="report-who" value={who} onChange={(e) => setWho(e.target.value)} className="mt-1 min-h-12 w-full rounded-xl bg-white px-3 font-semibold text-[var(--ink)]">
        {["Everyone", ...friends.map((f) => f.name)].map((n, i) => (
          <option key={`${n}${i}`}>{n}</option>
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
              const r = await reportRoom(code, id, who).catch(() => ({ success: false as const, error: "That didn't send. Please tell a grown-up you trust." }));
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

export function FriendsPanel({ meet, canTalk, code, setCode, status, friends, here, voice }: { meet: Meet; canTalk: boolean; code: string | null; setCode: (c: string | null) => void; status: RoomStatus; friends: Friend[]; here: string; voice: Voice }) {
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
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
          <a href="/lula/family" className="lula-btn">
            Show a grown-up
          </a>
        )}
      </div>
    );
  if (code)
    return (
      <div>
        <p className="text-[var(--soft)]">Room code. Only share it with people you know.</p>
        <p className="lula-shout mt-2 select-text rounded-xl bg-white py-4 text-center text-4xl tracking-widest text-[var(--ink)]">{code}</p>
        <p className="mt-3 font-semibold" aria-live="polite">
          {status === "in" ? (friends.length ? "In the room:" : "You're in. Nobody else is here yet.") : status === "lost" ? "Lost the connection. Trying again…" : status === "ended" ? "This room is closed for you now. It ran out of time, or your parent or guardian switched friends off." : "Connecting…"}
        </p>
        <ul className="mt-2 space-y-1 text-lg">
          {friends.map((f) => (
            <li key={f.id}>
              {f.name}
              {f.at !== here && WHERE[f.at] && <span className="text-[var(--soft)]"> is {WHERE[f.at]}</span>}
            </li>
          ))}
        </ul>
        {status !== "ended" && <VoiceBox voice={voice} canTalk={canTalk} />}
        <div className="flex flex-wrap items-center gap-x-6">
          <button type="button" className="lula-btn lula-btn-quiet mt-6" onClick={() => setCode(null)}>
            Leave the room
          </button>
          <Report code={code} friends={friends} onSent={voice.leave} />
        </div>
        <p className="mt-5 text-sm leading-relaxed text-[var(--soft)]">The room follows you between the Outpost and the Center. It closes after 4 hours.</p>
      </div>
    );
  return (
    <div className="space-y-6">
      <button type="button" className="lula-btn w-full" disabled={busy} onClick={() => enter(openRoom)}>
        Open a room
      </button>
      <form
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
      <p className="text-sm leading-relaxed text-[var(--soft)]">Friends see your player name, your look and your drone. Never your real name.</p>
    </div>
  );
}
