"use client";

// Talking out loud with friends. Who may: two teens in the same room who both
// said yes to being friends, and whose parents or guardians both switched voice
// on. The database checks that again before each channel opens.
//
// - Each pair of friends has its own channel, so somebody in the room who isn't
//   your friend can't hear you and can't join in.
// - Your mic stays off until you press Talk, and turns off when you leave.
// - Sound goes between the players' browsers, scrambled. It's never recorded
//   and never reaches our servers.
// - Inside a theater, you only hear friends in that theater, and only they
//   hear you. Your mic isn't sent to anyone else.
// - It always goes through a relay, so nobody can see anyone's address. If the
//   relay isn't set up, voice stays off.

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { whileAllowed } from "@/lib/lula/allowed";
import { voicePass } from "@/lib/actions/lula";

export type VoiceStatus = "off" | "joining" | "on" | "failed";
interface Call {
  /** Opens and closes channels to match who your friends here are. */
  match: (pairs: string[]) => void;
  /** Works out who can hear whom, and tells friends which place you're in. */
  sort: () => void;
  stop: () => void;
}
interface Peer {
  who: string;
  pc: RTCPeerConnection;
  audio: HTMLAudioElement;
  mic: RTCRtpSender;
  making: boolean;
}

/** `place`: a theater's name while you're in one, or empty everywhere else. `pairs`: the friendships you may talk in. `may`: false once voice is switched off for them, which hangs up. */
export function useVoice(code: string | null, place: string, pairs: string[], may: boolean | null) {
  const [status, setStatus] = useState<VoiceStatus>("off");
  const [error, setError] = useState<string | null>(null);
  const [talking, setTalking] = useState(false);
  const [count, setCount] = useState(0);
  const [hushed, setHushed] = useState(false);
  const call = useRef<Call | null>(null);
  const mic = useRef<MediaStreamTrack | null>(null);
  const placeRef = useRef(place);
  const pairsRef = useRef(pairs);
  const hushRef = useRef(false);
  const turn = useRef(0);
  useEffect(() => {
    placeRef.current = place;
    call.current?.sort();
  }, [place]);
  useEffect(() => {
    pairsRef.current = pairs;
    call.current?.match(pairs);
  }, [pairs]);

  const leave = useCallback(() => {
    turn.current++;
    call.current?.stop();
    call.current = null;
    setStatus("off");
    setTalking(false);
    setCount(0);
  }, []);
  // Leaving the room, or the page, always hangs up.
  useEffect(() => leave, [code, leave]);
  useEffect(() => {
    if (may === false && call.current) leave();
  }, [may, leave]);

  const join = useCallback(async () => {
    if (!code) return;
    const mine = ++turn.current;
    const gone = () => mine !== turn.current;
    setError(null);
    setStatus("joining");
    const fail = (e: string) => {
      setStatus("failed");
      setError(e);
    };
    const pass = await voicePass(code).catch(() => null);
    if (gone()) return;
    if (!pass) return fail("Voice didn't connect. Check your internet.");
    if (!pass.success) return fail(pass.error);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    } catch {
      return gone() ? undefined : fail("Your browser didn't allow the microphone.");
    }
    const track = stream.getAudioTracks()[0];
    track.enabled = false;
    const db = createClient();
    await db.realtime.setAuth();
    if (gone()) return stream.getTracks().forEach((t) => t.stop());
    mic.current = track;

    const lines = new Map<string, { sort: () => boolean; close: () => void }>();
    const tally = () => setCount([...lines.values()].filter((l) => l.sort()).length);

    /** Tells each friend which place you're in now. */
    const moved = new Map<string, () => void>();

    /** One friend, on a channel only the two of you can open. */
    const open = (pair: string) => {
      const id = crypto.randomUUID();
      const topic = `lulatalk:${pair}`;
      const ch = db.channel(topic, { config: { private: true, presence: { key: id }, broadcast: { self: false } } });
      let peer: Peer | null = null;
      let live = false;
      const hang = () => {
        peer?.pc.close();
        if (peer) peer.audio.srcObject = null;
        peer = null;
      };
      const send = (data: object) => void ch.send({ type: "broadcast", event: "sig", payload: { i: id, to: peer?.who, ...data } });
      /** True when they can hear you and you can hear them. */
      const sort = () => {
        if (!peer) return false;
        const rows = (ch.presenceState() as unknown as Record<string, { v?: unknown }[]>)[peer.who];
        const same = !!rows?.length && String(rows[rows.length - 1].v ?? "") === placeRef.current;
        peer.audio.muted = hushRef.current || !same;
        const want = same ? track : null;
        if (peer.mic.track !== want) void peer.mic.replaceTrack(want).catch(() => {});
        return same;
      };
      const dial = (who: string): Peer => {
        if (peer?.who === who) return peer;
        hang();
        const pc = new RTCPeerConnection({ iceServers: pass.data.ice, iceTransportPolicy: pass.data.relayOnly ? "relay" : "all" });
        const audio = new Audio();
        audio.autoplay = true;
        const p: Peer = { who, pc, audio, mic: pc.addTrack(track, stream), making: false };
        peer = p;
        pc.ontrack = (e) => {
          // Sound only, whatever the other side tries to send.
          if (e.track.kind !== "audio") return;
          audio.srcObject = new MediaStream([e.track]);
          void audio.play().catch(() => {});
        };
        pc.onicecandidate = (e) => e.candidate && peer === p && send({ c: e.candidate.toJSON() });
        pc.onnegotiationneeded = async () => {
          try {
            p.making = true;
            await pc.setLocalDescription();
            if (peer === p) send({ d: pc.localDescription?.toJSON() });
          } catch {
          } finally {
            p.making = false;
          }
        };
        pc.onconnectionstatechange = () => pc.connectionState === "failed" && pc.restartIce();
        return p;
      };
      ch.on("presence", { event: "sync" }, () => {
        // A friend with two tabs open is still one friend.
        const here = Object.keys(ch.presenceState()).filter((k) => k !== id).sort();
        if (peer && !here.includes(peer.who)) hang();
        // One side starts, so two calls don't cross.
        if (!peer && here.length && id > here[0]) dial(here[0]);
        tally();
      });
      ch.on("broadcast", { event: "sig" }, async ({ payload: m }) => {
        if (m.to !== id || typeof m.i !== "string" || !(m.i in ch.presenceState())) return;
        const p = dial(m.i);
        tally();
        try {
          if (m.d) {
            if (typeof m.d.sdp !== "string" || /^m=(video|application)/m.test(m.d.sdp)) return;
            const clash = m.d.type === "offer" && (p.making || p.pc.signalingState !== "stable");
            if (clash && id > p.who) return;
            await p.pc.setRemoteDescription(m.d);
            if (m.d.type === "offer") {
              await p.pc.setLocalDescription();
              send({ d: p.pc.localDescription?.toJSON() });
            }
          } else if (m.c) await p.pc.addIceCandidate(m.c);
        } catch {
          // A late or doubled message. The connection settles on its own.
        }
      });
      const close = () => {
        if (lines.get(pair) !== line) return;
        lines.delete(pair);
        moved.delete(pair);
        live = false;
        stopAsking();
        hang();
        void db.removeChannel(ch);
        tally();
      };
      const line = { close, sort };
      // Not friends any more, a switch went off, or somebody left the room.
      const stopAsking = whileAllowed(db, "lula_in_talk", topic, close);
      lines.set(pair, line);
      ch.subscribe((s) => {
        if (lines.get(pair) !== line) return;
        live = s === "SUBSCRIBED";
        if (live) void ch.track({ v: placeRef.current });
        // It opens again the next time the friends list comes in.
        else close();
      });
      moved.set(pair, () => void (live && ch.track({ v: placeRef.current })));
    };
    const match = (now: string[]) => {
      for (const [pair, l] of [...lines]) if (!now.includes(pair)) l.close();
      for (const pair of now.slice(0, 7)) if (!lines.has(pair)) open(pair);
    };
    call.current = {
      match,
      sort: () => {
        moved.forEach((tell) => tell());
        tally();
      },
      stop: () => {
        for (const l of [...lines.values()]) l.close();
        stream.getTracks().forEach((t) => t.stop());
        mic.current = null;
      },
    };
    setStatus("on");
    match(pairsRef.current);
  }, [code]);

  const talk = useCallback((on: boolean) => {
    if (!mic.current) return;
    mic.current.enabled = on;
    setTalking(on);
  }, []);
  const hush = useCallback((on: boolean) => {
    hushRef.current = on;
    setHushed(on);
    call.current?.sort();
  }, []);
  return { status, error, talking, count, hushed, join, leave, talk, hush };
}
export type Voice = ReturnType<typeof useVoice>;
