"use client";

// A room friends share. Everything that crosses it is a number: where you're
// standing, what you and your drone look like, which phrase you picked, which
// job you're on. There's no way to send text or pictures here. What friends type
// goes another way, through the server: see pals.ts and words.ts. The database decides
// who gets in. Talking out loud is separate: see voice.ts.

import { useCallback, useEffect, useRef, useState } from "react";
import { whileAllowed } from "./allowed";
import { createClient } from "@/lib/supabase/client";
import type { Look } from "./catalog";
import { PHRASES, playerName } from "./catalog";
import type { DroneLook } from "./drone";
import type { RacePose } from "@/components/lula/games/types";
import { JOB_IDS } from "./outpost/jobs";
import { gapFor, newPacer, type Pose } from "./pace";
import { cleanSave } from "./save";

export type { Pose };

export interface Friend {
  id: string;
  name: string;
  look: Look;
  drone: DroneLook;
  /** Which place they're in: an area of the Center, or "outpost". */
  at: string;
  /** What you point at to ask them to be friends. Not to be trusted: the database decides who it is. */
  handle: string;
}
/** A job a crew is on together. Same job, same seed, same faults. */
export interface CrewJob {
  job: string;
  seed: number;
  /** When it started, by the clock, so everyone sees the robots in the same spots. */
  at: number;
}
/** How far apart friends stand when they show up in the same spot. */
const APART = 1.5;
/** Everybody comes in at the same place, so whoever just got here slides sideways out of a friend who's standing there. */
export function stepAside(poses: Map<string, Pose>, x: number, z: number, face: number, dt: number): [number, number] {
  for (const p of poses.values()) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (p.walking || p.fly || p.sit || d > APART) continue;
    const a = d > 0.05 ? Math.atan2(x - p.x, z - p.z) : face + (Math.random() < 0.5 ? 1 : -1) * (Math.PI / 2);
    return [Math.sin(a) * dt * 3, Math.cos(a) * dt * 3];
  }
  return [0, 0];
}
/** Names shrink up close, so eight of them don't cover the people. Give it how far the camera is. */
export const nameSize = (far: number) => Math.max(0.18, Math.min(1, far / 18));
/** Friends' names are green, everybody else's are white. */
export const nameColor = (mate: boolean) => (mate ? "#45F0A0" : "#FFFFFF");
/** How wide a name's sign is. */
export const nameWidth = (name: string) => Math.min(2.8, 0.4 + name.length * 0.155);
/** Two players can have the same name. You and your friends keep yours, and anybody else gets a number. */
function tell(all: Friend[], me: { id: string; name: string }, mates: string[]): Friend[] {
  const first = (f: Friend) => (mates.includes(f.handle) ? 0 : 1);
  const ids = [me, ...[...all].sort((a, b) => first(a) - first(b) || (a.id < b.id ? -1 : 1))];
  return all.map((f) => {
    const n = ids.filter((o) => o.name === f.name).findIndex((o) => o.id === f.id);
    return n ? { ...f, name: `${f.name} ${n + 1}` } : f;
  });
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
  /** Someone finished an arcade floor game. `game` is its place in that list. */
  score?: (from: string, game: number, score: number) => void;
  /** Something changed on your friends list, or somebody wrote to you. It says to go look, and nothing else. */
  nudge?: () => void;
}

export function useRoom(code: string | null, zone: string, edge: number, me: { name: [number, number]; look: Look; drone: DroneLook; handle?: string | null; /** Handles you blocked. You don't hear from them. */ blocked?: string[]; mates?: string[] }, on: RoomEvents) {
  const [status, setStatus] = useState<RoomStatus>("off");
  // Counts up each time a dropped room is opened again from scratch.
  const [again, setAgain] = useState(0);
  const misses = useRef(0);
  const [friends, setFriends] = useState<Friend[]>([]);
  const poses = useRef(new Map<string, Pose>());
  const dists = useRef(new Map<string, number>());
  const racers = useRef(new Map<string, RacePose>());
  const channel = useRef<ReturnType<ReturnType<typeof createClient>["channel"]> | null>(null);
  const meRef = useRef(me);
  const onRef = useRef(on);
  const known = useRef<Friend[]>([]);
  const [everyone, setEveryone] = useState<Friend[]>([]);
  const zoneRef = useRef(zone);
  const mine = useRef("");
  const sort = useRef<() => void>(() => {});
  const sendRef = useRef<(event: string, data: object) => void>(() => {});
  const pacer = useRef(newPacer());
  /** Who can see you, and whether somebody just got here and hasn't yet. */
  const near = useRef({ ids: "", fresh: false });
  /** Your newest spot in a race, waiting for its turn. */
  const racing = useRef<{ last: number; mode?: number; next?: object; timer?: ReturnType<typeof setTimeout> }>({ last: 0 });
  useEffect(() => {
    meRef.current = me;
    onRef.current = on;
    zoneRef.current = zone;
  });
  const card = JSON.stringify([me.name, me.look, me.drone, zone, me.handle]);
  const pack = () => ({ n: meRef.current.name, l: meRef.current.look, d: meRef.current.drone, z: zoneRef.current, h: meRef.current.handle ?? "" });

  useEffect(() => {
    if (!code) return;
    const db = createClient();
    // A new random id each visit. It never leads back to an account.
    const id = crypto.randomUUID();
    mine.current = id;
    let dead = false;
    // Nothing goes out while the line is down: each step would turn into its own web request.
    let live = false;
    let retry: ReturnType<typeof setTimeout> | undefined;
    // The library tries again after some drops but not all of them, so this starts over: 5 seconds, 10, 20, then every 30.
    const startOver = () => {
      if (retry) return;
      retry = setTimeout(async () => {
        await db.removeChannel(ch).catch(() => {});
        await new Promise((ok) => setTimeout(ok, 500));
        if (!dead) setAgain((n) => n + 1);
      }, Math.min(30_000, 5_000 * 2 ** misses.current++));
    };
    const ch = db.channel(`lula:${code}`, { config: { private: true, presence: { key: id }, broadcast: { self: false } } });
    const from = (p: Num) => known.current.find((f) => f.id === p.i);
    /** For things people send you on purpose. Nothing comes through from somebody you blocked. */
    const sent = (p: Num) => {
      const f = from(p);
      return f && !meRef.current.blocked?.includes(f.handle) ? f : undefined;
    };
    const sync = () => {
      const all = tell(Object.entries(ch.presenceState())
        .filter(([k]) => k !== id)
        .slice(0, 7)
        .map(([k, v]) => {
          const p = v[v.length - 1] as unknown as Num;
          const s = cleanSave({ name: p.n, look: p.l, drone: p.d });
          return { id: k, name: playerName(s.name), look: s.look, drone: s.drone, at: typeof p.z === "string" && /^[a-z0-9]{2,12}$/.test(p.z) ? p.z : "", handle: typeof p.h === "string" && /^[0-9a-f-]{36}$/.test(p.h) ? p.h : "" };
        }), { id, name: playerName(meRef.current.name) }, meRef.current.mates ?? []);
      const list = all.filter((f) => f.at === zoneRef.current);
      known.current = all;
      // Somebody who left this place shouldn't be standing where they were.
      for (const k of poses.current.keys()) if (!list.some((f) => f.id === k)) poses.current.delete(k);
      const ids = list.map((f) => f.id);
      near.current = { ids: ids.join(), fresh: near.current.fresh || ids.some((k) => !near.current.ids.includes(k)) };
      setEveryone(all);
      setFriends(list);
    };
    sort.current = sync;
    ch.on("presence", { event: "sync" }, sync);
    ch.on("broadcast", { event: "p" }, ({ payload: p }) => {
      if (from(p)?.at === zoneRef.current) poses.current.set(p.i, { x: num(p.x, -edge, edge), z: num(p.z, -edge, edge), r: num(p.r, -10, 10), walking: p.w === 1, fly: p.w === 2, sit: p.w === 3, y: num(p.y, 0, 60), act: Math.floor(num(p.k ?? 0, 0, 30)), go: num(p.g ?? 0, 0, 40), turn: num(p.q ?? 0, -3, 3), up: num(p.v ?? 0, -25, 25), dir: num(p.a ?? p.r, -10, 10), at: performance.now() });
    });
    ch.on("broadcast", { event: "say" }, ({ payload: p }) => {
      const f = sent(p);
      if (f && Number.isInteger(p.k) && PHRASES[p.k]) onRef.current.say(f.id, p.k);
    });
    ch.on("broadcast", { event: "race" }, ({ payload: p }) => {
      const f = sent(p);
      if (f) onRef.current.race(f.name, Math.floor(num(p.s, 0, 2 ** 31)), Math.floor(num(p.g, 0, 50)));
    });
    ch.on("broadcast", { event: "job" }, ({ payload: p }) => {
      const f = sent(p);
      const job = JOB_IDS[Math.floor(num(p.j, 0, JOB_IDS.length - 1))];
      if (f) onRef.current.job?.(f.name, { job, seed: Math.floor(num(p.s, 0, 2 ** 31)), at: num(p.t, 0, Date.now() + 60_000) });
    });
    ch.on("broadcast", { event: "step" }, ({ payload: p }) => {
      if (from(p)) onRef.current.step?.(num(p.s, 0, 2 ** 31), Math.floor(num(p.n, 0, 30)));
    });
    ch.on("broadcast", { event: "hit" }, ({ payload: p }) => {
      if (from(p)) onRef.current.hit?.(num(p.s, 0, 2 ** 31), Math.floor(num(p.b, 0, 20)), num(p.h, 0, 20));
    });
    ch.on("broadcast", { event: "score" }, ({ payload: p }) => {
      const f = sent(p);
      if (f) onRef.current.score?.(f.name, Math.floor(num(p.g, 0, 50)), Math.floor(num(p.s, 0, 10_000)));
    });
    ch.on("broadcast", { event: "nudge" }, ({ payload: p }) => {
      if (from(p) && p.h && p.h === meRef.current.handle) onRef.current.nudge?.();
    });
    ch.on("broadcast", { event: "d" }, ({ payload: p }) => {
      if (!from(p)) return;
      dists.current.set(p.i, num(p.d, 0, 10_000));
      if (typeof p.u === "number") racers.current.set(p.i, { u: num(p.u, -20, 20), h: num(p.h, -20, 40), m: Math.floor(num(p.m, 0, 20)), t: num(p.t, -9, 3600) });
    });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the room is opening
    setStatus(misses.current ? "lost" : "joining");
    void (async () => {
      await db.realtime.setAuth();
      if (dead) return;
      ch.subscribe((s) => {
        if (dead) return;
        live = s === "SUBSCRIBED";
        if (live) {
          clearTimeout(retry);
          retry = undefined;
          misses.current = 0;
          setStatus("in");
          void ch.track(pack());
        } else {
          setStatus("lost");
          startOver();
        }
      });
    })();
    const stopAsking = whileAllowed(db, "lula_in_room", `lula:${code}`, () => {
      dead = true;
      clearTimeout(retry);
      known.current = [];
      setEveryone([]);
      setFriends([]);
      sendRef.current = () => {};
      setStatus("ended");
      void db.removeChannel(ch);
    });
    channel.current = ch;
    sendRef.current = (event, data) => void (live && ch.send({ type: "broadcast", event, payload: { i: id, ...data } }));
    const [p, d, r, turn] = [poses.current, dists.current, racers.current, racing.current];
    return () => {
      dead = true;
      clearTimeout(turn.timer);
      turn.timer = turn.next = undefined;
      near.current = { ids: "", fresh: false };
      pacer.current = newPacer();
      clearTimeout(retry);
      stopAsking();
      channel.current = null;
      sort.current = () => {};
      sendRef.current = () => {};
      known.current = [];
      p.clear();
      d.clear();
      r.clear();
      setFriends([]);
      setStatus("off");
      void db.removeChannel(ch);
    };
     
  }, [code, edge, again]);
  useEffect(() => () => void (misses.current = 0), [code]);

  useEffect(() => {
    sort.current();
    if (status === "in") void channel.current?.track(pack());
     
  }, [card, status]);

  // Who your friends are decides who keeps their name.
  const mates = me.mates?.join() ?? "";
  useEffect(() => sort.current(), [mates]);

  return {
    status,
    /** Friends in the same place as you. */
    friends,
    /** Everyone in the room, wherever they are. */
    everyone,
    poses,
    dists,
    racers,
    /** Your place in the row at a start line. Everybody works out the same order. */
    lane: useCallback(() => known.current.filter((f) => f.id < mine.current).length, []),
/** Call it every frame. It only sends when friends' pages would draw you in the wrong spot: see pace.ts. */
    move: useCallback((p: Pose) => {
      const { ids, fresh } = near.current;
      if (!ids) return;
      const s = pacer.current.next(p, performance.now(), known.current.length, fresh);
      if (!s) return;
      near.current.fresh = false;
      sendRef.current("p", { x: +s.x.toFixed(2), z: +s.z.toFixed(2), r: +s.r.toFixed(2), w: s.sit ? 3 : s.fly ? 2 : s.walking ? 1 : 0, y: +(s.y ?? 0).toFixed(1), g: +s.go!.toFixed(1), q: +s.turn!.toFixed(2), v: +s.up!.toFixed(1), a: +s.dir!.toFixed(2), ...(s.act ? { k: s.act } : {}) });
    }, []),
    score: useCallback((g: number, s: number) => sendRef.current("score", { g, s }), []),
    nudge: useCallback((h: string | null) => void (h && sendRef.current("nudge", { h })), []),
    say: useCallback((k: number) => sendRef.current("say", { k }), []),
    race: useCallback((s: number, g: number) => sendRef.current("race", { s, g }), []),
    job: useCallback((j: CrewJob) => sendRef.current("job", { j: (JOB_IDS as string[]).indexOf(j.job), s: j.seed, t: j.at }), []),
    step: useCallback((s: number, n: number) => sendRef.current("step", { s, n }), []),
    hit: useCallback((s: number, b: number, h: number) => sendRef.current("hit", { s, b, h }), []),
    /** Sent less often the more people there are. The newest always gets through. */
    dist: useCallback((d: number, p?: RacePose) => {
      const w = racing.current;
      w.next = p ? { d: +d.toFixed(1), u: +p.u.toFixed(2), h: +p.h.toFixed(2), m: p.m, t: +p.t.toFixed(2) } : { d: Math.round(d) };
      const go = () => {
        clearTimeout(w.timer);
        if (w.next) sendRef.current("d", w.next);
        w.last = performance.now();
        w.next = w.timer = undefined;
      };
      const changed = p?.m !== w.mode;
      w.mode = p?.m;
      const wait = w.last + gapFor(known.current.length) - performance.now();
      // A jump or a slide is over fast, so it goes right away.
      if (wait <= 0 || changed) go();
      else w.timer ??= setTimeout(go, wait);
    }, []),
  };
}
