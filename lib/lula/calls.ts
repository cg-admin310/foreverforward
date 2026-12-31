"use client";

// Calling friends over, and going to them. A call goes through the database
// (migration 051), so it only reaches friends, wherever in LULA's world they
// are. Whoever says yes lands right beside the friend, not where they were
// when they called.

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { leaveRoom, openRoom } from "@/lib/actions/lula";
import { answerCall, callFriends, type Call } from "@/lib/actions/lula-chat";
import type { PalsHook } from "./pals";
import type { CrewJob, Pose, useRoom } from "./room";

interface Going {
  pal: string;
  name: string;
  code: string;
  place: string;
  job: CrewJob | null;
  since: number;
}
/** Going to the valley or back loads another page, so the trip is remembered in this tab. */
const KEY = "lula:going";
const GIVE_UP = 15_000;
const keep = (g: Going | null) => {
  try {
    if (g) sessionStorage.setItem(KEY, JSON.stringify(g));
    else sessionStorage.removeItem(KEY);
  } catch {}
};
function kept(): Going | null {
  try {
    const g = JSON.parse(sessionStorage.getItem(KEY) ?? "null") as Going | null;
    return g && Date.now() - g.since < GIVE_UP ? g : null;
  } catch {
    return null;
  }
}

/** A clear spot next to a friend, with them in view to one side. `step` is how you walk in that place, so nobody lands in a wall. */
export function beside(p: Pose, step: (x: number, z: number, dx: number, dz: number, up: number) => [number, number]) {
  const up = p.fly ? (p.y ?? 0) : 0;
  for (const a of [Math.PI / 2, -Math.PI / 2, Math.PI, 0]) {
    const [x, z] = step(p.x, p.z, Math.sin(p.r + a) * 1.8, Math.cos(p.r + a) * 1.8, up);
    if (Math.hypot(x - p.x, z - p.z) > 1.3) return { x, z, face: Math.atan2(p.x - x, p.z - z) + 0.7, up, glow: true };
  }
  return { x: p.x, z: p.z, face: p.r, up, glow: true };
}
/** The valley is big enough to be far apart in. */
export const roomy = (place: string) => place === "outpost";

export interface CallsHook {
  /** The call to show, if there is one. */
  incoming: (Call & { name: string }) | null;
  yes: () => void;
  notNow: () => void;
  /** Pair ids of friends you just called. */
  called: string[];
  call: (ids: string[]) => Promise<void>;
  busy: boolean;
  error: string | null;
  /** "Kind Otter is here." */
  note: string | null;
  /** Shows a line for a few seconds. */
  tell: (s: string) => void;
  /** On the way to a friend, by name. */
  going: string | null;
}

export function useCalls({ pals, room, code, setCode, here, busy: playing, job, arrive, travel }: {
  pals: PalsHook;
  room: ReturnType<typeof useRoom>;
  code: string | null;
  setCode: (c: string | null) => void;
  /** An area of the Center, or "outpost". */
  here: string;
  /** In the middle of a game. Calls wait. */
  busy: boolean;
  /** The job you're on, so friends can join it. */
  job: CrewJob | null;
  /** You're in the right place. Stand by them, if we know where they are. */
  arrive: (at: Pose | null, job: CrewJob | null) => void;
  /** Somewhere else on this page. False when it takes another page, which only the teens' side has. */
  travel: (place: string) => boolean;
}): CallsHook {
  const router = useRouter();
  const [calledAt, setCalledAt] = useState<{ id: string; spot: string; at: number }[]>([]);
  /** Move, or take a job, and you can call them again. */
  const spot = `${here}:${job?.seed ?? ""}`;
  const called = useMemo(() => calledAt.filter((c) => c.spot === spot).map((c) => c.id), [calledAt, spot]);
  /** Calls you already answered. */
  const [hidden, setHidden] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [going, setGoing] = useState<Going | null>(null);
  useEffect(() => setGoing(kept()), []);

  const friend = pals.list.find((c) => c.kind === "friends" && pals.calls.some((x) => x.id === c.id && !hidden.includes(x.id + x.at) && !(x.code === code && x.place === here && !roomy(here)) && !(x.job && x.job.seed === job?.seed)));
  const ring = friend && pals.calls.find((c) => c.id === friend.id);
  const incoming = ring && !playing && !going ? { ...ring, name: friend.name } : null;

  const { nudge, status } = room;
  /** Friends in your room hear it right away. The others see it the next time their page looks. */
  const call = useCallback(
    async (ids: string[]) => {
      setBusy(true);
      setError(null);
      const lost = { success: false as const, error: "That didn't work. Check your connection." };
      let c = status === "ended" ? null : code;
      if (!c) {
        const r = await openRoom().catch(() => lost);
        if (!r.success) return setBusy(false), setError(r.error);
        c = r.data;
        setCode(c);
      }
      const r = await callFriends(c, ids, here, job).catch(() => lost);
      setBusy(false);
      if (!r.success) return setError(r.error);
      const at = Date.now();
      setCalledAt((l) => [...l.filter((x) => !ids.includes(x.id)), ...ids.map((id) => ({ id, spot, at }))]);
      setTimeout(() => setCalledAt((l) => l.filter((x) => x.at !== at)), 90_000);
      for (const p of pals.list) if (ids.includes(p.id) && p.handle) nudge(p.handle);
    },
    [code, status, here, spot, job, pals.list, nudge, setCode]
  );

  const yes = async () => {
    if (!incoming || busy) return;
    const c = incoming;
    setBusy(true);
    setError(null);
    const r = await answerCall(c.id, true).catch(() => ({ success: false as const, error: "That didn't work. Check your connection." }));
    setBusy(false);
    if (!r.success) {
      setHidden((h) => [...h, c.id + c.at]);
      setNote(r.error);
      return;
    }
    if (code && code !== c.code) void leaveRoom(code).catch(() => {});
    const g = { pal: c.id, name: c.name, code: c.code, place: c.place, job: c.job, since: Date.now() };
    keep(g);
    setCode(c.code);
    setGoing(g);
    setHidden((h) => [...h, c.id + c.at]);
  };
  const notNow = () => {
    if (!incoming) return;
    setHidden((h) => [...h, incoming.id + incoming.at]);
    void answerCall(incoming.id, false).catch(() => {});
  };

  /* The trip: into their room, to their place, then beside them. */
  const live = useRef({ pals, room, code, here, arrive, travel });
  useEffect(() => void (live.current = { pals, room, code, here, arrive, travel }));
  useEffect(() => {
    if (!going) return;
    let sent = "";
    let sentAt = 0;
    let there = 0;
    const done = () => (keep(null), setGoing(null));
    const t = setInterval(() => {
      const { pals, room, code, here, arrive, travel } = live.current;
      const age = Date.now() - going.since;
      if (age > GIVE_UP) return done(), setNote("That took too long. Ask them to call again.");
      if (code !== going.code || room.status !== "in") return;
      const handle = pals.list.find((p) => p.id === going.pal)?.handle;
      const them = handle ? room.everyone.find((f) => f.handle === handle) : undefined;
      // They may have moved since they called. If they can't be found, go where they were.
      if (!them && age < 6000) return;
      const place = them?.at || going.place;
      if (place !== here) {
        if (sent === place && Date.now() - sentAt < 4000) return;
        [sent, sentAt] = [place, Date.now()];
        there = 0;
        if (!travel(place)) router.push(`/lula/center?go=${place === "outpost" ? "valley" : place}`);
        return;
      }
      there ||= Date.now();
      const at = them ? room.poses.current.get(them.id) : undefined;
      // Nothing comes from a friend who's in a game or at a workbench.
      if (!at && them && Date.now() - there < 1500) return;
      done();
      arrive(at ?? null, going.job);
    }, 100);
    return () => clearInterval(t);
  }, [going, router]);

  /* Somebody you called is here. */
  const hereNow = room.friends.map((f) => f.handle).join();
  const wereHere = useRef("");
  useEffect(() => {
    const was = wereHere.current;
    const came = pals.list.filter((p) => calledAt.some((x) => x.id === p.id) && p.handle && hereNow.includes(p.handle) && !was.includes(p.handle));
    // Somebody whose name isn't known yet gets checked again when the list comes.
    if (hereNow.split(",").every((h) => !h || was.includes(h) || pals.list.some((p) => p.handle === h))) wereHere.current = hereNow;
    if (!came.length) return;
    setNote(`${came.map((p) => p.name).join(" and ")} ${came.length > 1 ? "are" : "is"} here.`);
    setCalledAt((l) => l.filter((x) => !came.some((p) => p.id === x.id)));
  }, [hereNow, calledAt, pals.list]);
  useEffect(() => {
    if (!note) return;
    const t = setTimeout(() => setNote(null), 5000);
    return () => clearTimeout(t);
  }, [note]);

  return useMemo(() => ({ incoming, yes: () => void yes(), notNow, called, call, busy, error, note, tell: setNote, going: going?.name ?? null }), /* eslint-disable-line react-hooks/exhaustive-deps */ [incoming?.id, incoming?.at, incoming?.code, incoming?.place, incoming?.job?.seed, called, call, busy, error, note, going, code]);
}
