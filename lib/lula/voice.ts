"use client";

// Talking out loud with friends in a room. Who may: a teen who can already be
// in the room, and whose parent or guardian switched voice on.
// The database checks that again before this channel opens.
//
// - Your mic stays off until you press Talk, and turns off when you leave.
// - Sound goes between the players' browsers, scrambled. It's never recorded
//   and never reaches our servers.
// - It always goes through a relay, so nobody can see anyone's address. If the
//   relay isn't set up, voice stays off.

import { useCallback, useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { whileAllowed } from "@/lib/lula/allowed";
import { voicePass } from "@/lib/actions/lula";

export type VoiceStatus = "off" | "joining" | "on" | "failed";
interface Peer {
  pc: RTCPeerConnection;
  audio: HTMLAudioElement;
  polite: boolean;
  making: boolean;
}

export function useVoice(code: string | null) {
  const [status, setStatus] = useState<VoiceStatus>("off");
  const [error, setError] = useState<string | null>(null);
  const [talking, setTalking] = useState(false);
  const [count, setCount] = useState(0);
  const [hushed, setHushed] = useState(false);
  const stop = useRef<() => void>(() => {});
  const mic = useRef<MediaStreamTrack | null>(null);
  const peers = useRef(new Map<string, Peer>());

  const leave = useCallback(() => {
    stop.current();
    stop.current = () => {};
    setStatus("off");
    setTalking(false);
    setCount(0);
  }, []);
  // Leaving the room, or the page, always hangs up.
  useEffect(() => leave, [code, leave]);

  const join = useCallback(async () => {
    if (!code) return;
    setError(null);
    setStatus("joining");
    const fail = (e: string) => {
      stop.current();
      stop.current = () => {};
      setStatus("failed");
      setError(e);
    };
    const pass = await voicePass(code).catch(() => null);
    if (!pass) return fail("Voice didn't connect. Check your internet.");
    if (!pass.success) return fail(pass.error);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
    } catch {
      return fail("Your browser didn't allow the microphone.");
    }
    const track = stream.getAudioTracks()[0];
    track.enabled = false;
    mic.current = track;
    const db = createClient();
    const id = crypto.randomUUID();
    const map = peers.current;
    let dead = false;
    const ch = db.channel(`lulavoice:${code}`, { config: { private: true, presence: { key: id }, broadcast: { self: false } } });
    const drop = (who: string) => {
      const p = map.get(who);
      if (!p) return;
      p.pc.close();
      p.audio.srcObject = null;
      map.delete(who);
      setCount(map.size);
    };
    const send = (to: string, data: object) => void ch.send({ type: "broadcast", event: "sig", payload: { i: id, to, ...data } });
    const peer = (who: string): Peer => {
      const have = map.get(who);
      if (have) return have;
      const pc = new RTCPeerConnection({ iceServers: pass.data.ice, iceTransportPolicy: pass.data.relayOnly ? "relay" : "all" });
      const audio = new Audio();
      audio.autoplay = true;
      const p: Peer = { pc, audio, polite: id < who, making: false };
      map.set(who, p);
      setCount(map.size);
      pc.addTrack(track, stream);
      pc.ontrack = (e) => {
        // Sound only, whatever the other side tries to send.
        if (e.track.kind !== "audio") return;
        audio.srcObject = new MediaStream([e.track]);
        void audio.play().catch(() => {});
      };
      pc.onicecandidate = (e) => e.candidate && send(who, { c: e.candidate.toJSON() });
      pc.onnegotiationneeded = async () => {
        try {
          p.making = true;
          await pc.setLocalDescription();
          send(who, { d: pc.localDescription?.toJSON() });
        } catch {
        } finally {
          p.making = false;
        }
      };
      pc.onconnectionstatechange = () => pc.connectionState === "failed" && pc.restartIce();
      return p;
    };
    ch.on("presence", { event: "sync" }, () => {
      const here = Object.keys(ch.presenceState()).filter((k) => k !== id).slice(0, 7);
      for (const who of map.keys()) if (!here.includes(who)) drop(who);
      // One side starts, so two calls don't cross.
      for (const who of here) if (id > who) peer(who);
    });
    ch.on("broadcast", { event: "sig" }, async ({ payload: m }) => {
      if (m.to !== id || typeof m.i !== "string" || !(m.i in ch.presenceState())) return;
      const p = peer(m.i);
      try {
        if (m.d) {
          if (typeof m.d.sdp !== "string" || /^m=(video|application)/m.test(m.d.sdp)) return;
          const clash = m.d.type === "offer" && (p.making || p.pc.signalingState !== "stable");
          if (clash && !p.polite) return;
          await p.pc.setRemoteDescription(m.d);
          if (m.d.type === "offer") {
            await p.pc.setLocalDescription();
            send(m.i, { d: p.pc.localDescription?.toJSON() });
          }
        } else if (m.c) await p.pc.addIceCandidate(m.c);
      } catch {
        // A late or doubled message. The connection settles on its own.
      }
    });
    const stopAsking = whileAllowed(db, "lula_in_voice", `lulavoice:${code}`, () => fail("Voice is off now. Your parent or guardian has the switch, or the room closed."));
    stop.current = () => {
      dead = true;
      stopAsking();
      for (const who of [...map.keys()]) drop(who);
      stream.getTracks().forEach((t) => t.stop());
      mic.current = null;
      void db.removeChannel(ch);
    };
    await db.realtime.setAuth();
    if (dead) return;
    ch.subscribe((s) => {
      if (dead) return;
      if (s === "SUBSCRIBED") {
        setStatus("on");
        void ch.track({ v: 1 });
      } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT") fail("Voice didn't connect. Try again.");
    });
  }, [code]);

  const talk = useCallback((on: boolean) => {
    if (!mic.current) return;
    mic.current.enabled = on;
    setTalking(on);
  }, []);
  const hush = useCallback((on: boolean) => {
    for (const p of peers.current.values()) p.audio.muted = on;
    setHushed(on);
  }, []);
  return { status, error, talking, count, hushed, join, leave, talk, hush };
}
export type Voice = ReturnType<typeof useVoice>;
