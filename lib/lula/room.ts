"use client";

// A room friends share. Everything that crosses it is a number: where you're
// standing, what you and your drone look like, which phrase you picked, which
// job you're on. There's no way to send text or pictures. The database decides
// who gets in. Talking out loud is separate: see voice.ts.

import { useCallback, useEffect, useRef, useState } from "react";
import { whileAllowed } from "./allowed";
import { createClient } from "@/lib/supabase/client";
import type { Look } from "./catalog";
import { PHRASES, playerName } from "./catalog";
import type { DroneLook } from "./drone";
import { JOB_IDS } from "./outpost/jobs";
import { cleanSave } from "./save";

export interface Friend {
  id: string;
  name: string;
  look: Look;
  drone: DroneLook;
}
export type Zone = "center" | "outpost";
/** A job a crew is on together. Same job, same seed, same faults. */
export interface CrewJob {
  job: string;
  seed: number;
  /** When it started, by the clock, so everyone sees the robots in the same spots. */
  at: number;
}
/** Where a friend is. Read every frame, so it lives outside React state. */
export interface Pose {
  x: number;
  z: number;
  r: number;
  walking: boolean;
  board?: boolean;
}
export type RoomStatus = "off" | "joining" | "in" | "lost" | "ended";
type Num = Record<string, unknown>;
const num = (v: unknown, lo: number, hi: number) => (typeof v === "number" && Number.isFinite(v) ? Math.max(lo, Math.min(hi, v)) : lo);

const CODE_KEY = "lula:room";
/** The room you're in follows you between the Outpost and the Center, in this tab. */
export function savedRoom(): string | null {
  try {
    const c = sessionStorage.getItem(CODE_KEY);
    return c && /^[A-HJ-NP-Z2-9]{6}$/.test(c) ? c : null;
  } catch {
    return null;
  }
}
export function rememberRoom(code: string | null) {
  try {
    if (code) sessionStorage.setItem(CODE_KEY, code);
    else sessionStorage.removeItem(CODE_KEY);
  } catch {}
}

export interface RoomEvents {
  say: (from: string, phrase: number) => void;
  /** Same game, same seed. `game` is a place in the arcade's list. */
  race: (from: string, seed: number, game: number) => void;
  job?: (from: string, j: CrewJob) => void;
  /** Someone on your job finished step `n`. */
  step?: (seed: number, n: number) => void;
  /** Someone hit robot `bot`, and what it has left. */
  hit?: (seed: number, bot: number, left: number) => void;
}

export function useRoom(code: string | null, zone: Zone, edge: number, me: { name: [number, number]; look: Look; drone: DroneLook }, on: RoomEvents) {
  const [status, setStatus] = useState<RoomStatus>("off");
  const [friends, setFriends] = useState<Friend[]>([]);
  const poses = useRef(new Map<string, Pose>());
  const dists = useRef(new Map<string, number>());
  const channel = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);
  const meRef = useRef(me);
  const onRef = useRef(on);
  const known = useRef<Friend[]>([]);
  const sendRef = useRef<(event: string, data: object) => void>(() => {});
  useEffect(() => {
    meRef.current = me;
    onRef.current = on;
  });
  const card = JSON.stringify([me.name, me.look, me.drone]);
  const pack = () => ({ n: meRef.current.name, l: meRef.current.look, d: meRef.current.drone, z: zone });

  useEffect(() => {
    if (!code) return;
    const db = createClient();
    // A new random id each visit. It never leads back to an account.
    const id = crypto.randomUUID();
    let dead = false;
    const ch = db.channel(`lula:${code}`, { config: { private: true, presence: { key: id }, broadcast: { self: false } } });
    const from = (p: Num) => known.current.find((f) => f.id === p.i);
    ch.on("presence", { event: "sync" }, () => {
      const list = Object.entries(ch.presenceState())
        .filter(([k, v]) => k !== id && (v[0] as unknown as Num)?.z === zone)
        .slice(0, 7)
        .map(([k, v]) => {
          const p = v[0] as unknown as Num;
          const s = cleanSave({ name: p.n, look: p.l, drone: p.d });
          return { id: k, name: playerName(s.name), look: s.look, drone: s.drone };
        });
      known.current = list;
      for (const k of poses.current.keys()) if (!list.some((f) => f.id === k)) poses.current.delete(k);
      setFriends(list);
    });
    ch.on("broadcast", { event: "p" }, ({ payload: p }) => {
      if (from(p)) poses.current.set(p.i, { x: num(p.x, -edge, edge), z: num(p.z, -edge, edge), r: num(p.r, -10, 10), walking: p.w === 1, board: p.w === 2 });
    });
    ch.on("broadcast", { event: "say" }, ({ payload: p }) => {
      const f = from(p);
      if (f && Number.isInteger(p.k) && PHRASES[p.k]) onRef.current.say(f.id, p.k);
    });
    ch.on("broadcast", { event: "race" }, ({ payload: p }) => {
      const f = from(p);
      if (f) onRef.current.race(f.name, Math.floor(num(p.s, 0, 2 ** 31)), Math.floor(num(p.g, 0, 50)));
    });
    ch.on("broadcast", { event: "job" }, ({ payload: p }) => {
      const f = from(p);
      const job = JOB_IDS[Math.floor(num(p.j, 0, JOB_IDS.length - 1))];
      if (f) onRef.current.job?.(f.name, { job, seed: Math.floor(num(p.s, 0, 2 ** 31)), at: num(p.t, 0, Date.now() + 60_000) });
    });
    ch.on("broadcast", { event: "step" }, ({ payload: p }) => {
      if (from(p)) onRef.current.step?.(num(p.s, 0, 2 ** 31), Math.floor(num(p.n, 0, 30)));
    });
    ch.on("broadcast", { event: "hit" }, ({ payload: p }) => {
      if (from(p)) onRef.current.hit?.(num(p.s, 0, 2 ** 31), Math.floor(num(p.b, 0, 20)), num(p.h, 0, 20));
    });
    ch.on("broadcast", { event: "d" }, ({ payload: p }) => {
      if (from(p)) dists.current.set(p.i, num(p.d, 0, 10_000));
    });
     
    setStatus("joining");
    void (async () => {
      await db.realtime.setAuth();
      if (dead) return;
      ch.subscribe((s) => {
        if (dead) return;
        if (s === "SUBSCRIBED") {
          setStatus("in");
          void ch.track(pack());
        } else if (s === "CHANNEL_ERROR" || s === "TIMED_OUT" || s === "CLOSED") setStatus("lost");
      });
    })();
    const stopAsking = whileAllowed(db, "lula_in_room", `lula:${code}`, () => {
      dead = true;
      known.current = [];
      setFriends([]);
      sendRef.current = () => {};
      setStatus("ended");
      void db.removeChannel(ch);
    });
    channel.current = ch;
    sendRef.current = (event, data) => void ch.send({ type: "broadcast", event, payload: { i: id, ...data } });
    const [p, d] = [poses.current, dists.current];
    return () => {
      dead = true;
      stopAsking();
      channel.current = null;
      sendRef.current = () => {};
      known.current = [];
      p.clear();
      d.clear();
      setFriends([]);
      setStatus("off");
      void db.removeChannel(ch);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- pack() only reads refs and zone
  }, [code, zone, edge]);

  useEffect(() => {
    if (status === "in") void channel.current?.track(pack());
    // eslint-disable-next-line react-hooks/exhaustive-deps -- card is everything pack() reads
  }, [card, status]);

  return {
    status,
    friends,
    poses,
    dists,
    move: useCallback((p: Pose) => sendRef.current("p", { x: +p.x.toFixed(2), z: +p.z.toFixed(2), r: +p.r.toFixed(2), w: p.board ? 2 : p.walking ? 1 : 0 }), []),
    say: useCallback((k: number) => sendRef.current("say", { k }), []),
    race: useCallback((s: number, g: number) => sendRef.current("race", { s, g }), []),
    job: useCallback((j: CrewJob) => sendRef.current("job", { j: (JOB_IDS as string[]).indexOf(j.job), s: j.seed, t: j.at }), []),
    step: useCallback((s: number, n: number) => sendRef.current("step", { s, n }), []),
    hit: useCallback((s: number, b: number, h: number) => sendRef.current("hit", { s, b, h }), []),
    dist: useCallback((d: number) => sendRef.current("d", { d: Math.round(d) }), []),
  };
}
